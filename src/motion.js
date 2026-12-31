import * as THREE from 'three';
import {turnPage} from './study.js';

// 重入跳跃、急停时从当前混合权重继续，走跑切换保留同一只支撑脚。
export function motionController(mixer,actions,model,bones,variant,scale){
  let current,elapsed=0,duration=0;
  const tracks=Object.values(actions);
  const weights=new Float32Array(tracks.length);
  const gait=name=>name==='Walk'||name==='Run';
  function setState(name,fade=.16,rate=1,restart=false){
    const next=actions[name];
    if(!next)return;
    if(name===current&&!restart){next.timeScale=rate;return;}
    const prev=actions[current];
    const phase=gait(name)&&gait(current)&&!restart?prev.time/prev.getClip().duration:0;
    tracks.forEach((a,i)=>{weights[i]=a.enabled&&a.isScheduled()?a.getEffectiveWeight():0});
    elapsed=0;
    duration=prev&&prev!==next?fade:0;
    current=name;
    next.reset().play();
    next.timeScale=rate;
    next.time=phase*next.getClip().duration;
    blend(0);
  }
  function blend(dt){
    elapsed+=dt;
    const t=duration?Math.min(1,elapsed/duration):1;
    const u=t*t*(3-2*t);
    tracks.forEach((a,i)=>{
      if(a===actions[current]) a.setEffectiveWeight(weights[i]*(1-u)+u);
      else if(a.isScheduled()){
        if(t===1)a.stop();
        else a.setEffectiveWeight(weights[i]*(1-u));
      }
    });
  }
  // Three.js 会跳过写回不变的关键帧。先还原上一帧的叠加姿势，避免累积偏转。
  const joints=Object.values(bones).map(b=>[b,b.quaternion.clone(),b.position.clone()]);
  let sampled=false;
  function advance(dt){
    if(sampled)for(const [b,q,p] of joints){b.quaternion.copy(q);b.position.copy(p)}
    if(elapsed<duration)blend(dt);
    mixer.update(dt);
    for(const [b,q,p] of joints){q.copy(b.quaternion);p.copy(b.position)}
    sampled=true;
    const seated=actions.Sit?.isScheduled()?actions.Sit.getEffectiveWeight():0;
    model.position.y=seated*((variant==='female'?.545:.54)-.49*scale);
  }
  return {setState,advance};
}

export function steer(root,target,dt,snap=false){
  const delta=target-root.rotation.y;
  const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
  root.rotation.y=snap?target:root.rotation.y+turn*(1-Math.exp(-10*dt));
  return snap?0:turn;
}

const v=new THREE.Vector3(),q=new THREE.Quaternion(),axis=new THREE.Vector3();
// 由肩、肘、腕绑定长度解双骨链。目标用角色局部坐标表示，避免缩放与转向改变手持位置。
function aim(bone,child,direction){
  bone.parent.getWorldQuaternion(q).invert();
  v.copy(direction).applyQuaternion(q).normalize();
  axis.copy(child.position).normalize().applyQuaternion(bone.quaternion);
  bone.quaternion.premultiply(q.setFromUnitVectors(axis,v));
}
// 固定中指指向后，绕腕到中指的轴旋转。食指靠近身体中线，握杯时虎口朝上。
const radial=new THREE.Vector3(),desired=new THREE.Vector3(),cross=new THREE.Vector3();
function alignPalm(hand,middle,b,model,side,grip,book=null){
  const index=(side>0?b.RightHandIndex2:b.LeftHandIndex2)?.parent;
  if(!index||index.parent!==hand)return;
  hand.parent.getWorldQuaternion(q).invert();
  axis.copy(middle.position).applyQuaternion(hand.quaternion).normalize();
  radial.copy(index.position).applyQuaternion(hand.quaternion).projectOnPlane(axis).normalize();
  desired.set(side*(1-grip),grip,0).transformDirection(book?book.matrixWorld:model.matrixWorld).applyQuaternion(q).projectOnPlane(axis).normalize();
  const roll=Math.atan2(axis.dot(cross.crossVectors(radial,desired)),radial.dot(desired));
  hand.quaternion.premultiply(q.setFromAxisAngle(axis,roll));
}
// 在杯子自身坐标系内求握持方向。抬杯时腕和指节随杯轴倾斜，放回时渐退到动画。
const gripPoint=new THREE.Vector3(),gripDir=new THREE.Vector3(),original=new THREE.Quaternion();
function wrapGrip(b,cup,weight,left=true,radius=.046){
  const prefix=left?'LeftHand':'RightHand';
  for(const name of ['Index','Middle','Ring','Pinky','Thumb']){
    const thumb=name==='Thumb';
    for(let j=1;j<=2;j++){
      const joint=b[prefix+name+j]||(j===1&&name==='Middle'?(left?b.lFinger:b.rFinger):null);
      const next=b[prefix+name+(j+1)];
      if(!joint||!next)continue;
      cup.worldToLocal(joint.getWorldPosition(gripPoint));
      const angle=Math.atan2(gripPoint.z,gripPoint.x)+(left?1:-1)*(thumb?-1:1)*(j===1?.82:.62);
      gripDir.set(radius*Math.cos(angle)-gripPoint.x,thumb?.007:0,radius*Math.sin(angle)-gripPoint.z);
      gripDir.transformDirection(cup.matrixWorld);
      original.copy(joint.quaternion);
      aim(joint,next,gripDir);
      joint.quaternion.slerp(original,1-weight);
    }
  }
}
const shoe=new THREE.Quaternion();
const shoulder=new THREE.Vector3(),elbow=new THREE.Vector3(),goal=new THREE.Vector3();
const reach=new THREE.Vector3(),pole=new THREE.Vector3();
function poseLimb(upper,lower,end,root,side,x,y,z,leg=false,bend=0){
  if(!upper||!lower||!end)return;
  upper.getWorldPosition(shoulder);
  goal.set(x,y,z).applyMatrix4(root.matrixWorld);
  reach.subVectors(goal,shoulder);
  const a=lower.position.length()*root.scale.x,b=end.position.length()*root.scale.x;
  if(a<.001||b<.001)return;
  const d=THREE.MathUtils.clamp(reach.length(),Math.abs(a-b)+.001,(a+b)*Math.cos(bend*.5)-.001);
  reach.normalize();
  const along=(a*a-b*b+d*d)/(2*d);
  pole.set(side*.28,leg?.4:-1,leg?1:-.38).transformDirection(root.matrixWorld);
  pole.addScaledVector(reach,-pole.dot(reach)).normalize();
  elbow.copy(reach).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
  aim(upper,lower,elbow);
  aim(lower,end,reach.multiplyScalar(d).sub(elbow));
}
// 仅在交会或持伞时调整手臂。目标在模型空间，正 X 是角色左手。
const wrist=new THREE.Vector3(),grip=new THREE.Vector3();
export function walkingArms(inst,mode='walk'){
  const {bones:b,model,umbrella}=inst;
  const guard=Math.max(inst.armGuard||0,Math.abs(inst.passTurn||0));
  const holding=umbrella?.visible;
  if(!b||(!holding&&guard<.015))return;
  const phone=mode==='phone_walk';
  if(holding){
    const hand=phone?1:-1;
    umbrella.position.x=hand*.18;
    umbrella.rotation.z=hand*(.12+.18*guard);
    umbrella.position.y=.005+.075*guard;
  }
  if(inst.farPose)return;
  for(const side of [-1,1]){
    if(phone&&side<0)continue;
    const upper=side>0?b.lArm:b.rArm,fore=side>0?b.lForeArm:b.rForeArm;
    const hand=side>0?b.lHand:b.rHand,mid=side>0?b.lFinger:b.rFinger;
    if(!upper||!fore||!hand)continue;
    if(holding&&side===(phone?1:-1)){
      umbrella.localToWorld(grip.set(0,.048,0));
      model.worldToLocal(wrist.copy(grip));
      poseLimb(upper,fore,hand,model,side,wrist.x+side*.034,wrist.y-.048,wrist.z-.076);
      if(mid){
        grip.sub(hand.getWorldPosition(wrist));
        aim(hand,mid,grip);
        alignPalm(hand,mid,b,model,-side,1,umbrella);
        if(inst.fineGrip!==false)wrapGrip(b,umbrella,.83,side>0,.024);
      }
    }else if(guard>.015){
      // 逐渐限制肘部外展和前后摆幅，保持骨长，退出交会后恢复原动画。
      const shoulderWidth=Math.abs(model.worldToLocal(upper.getWorldPosition(shoulder)).x);
      const limit=THREE.MathUtils.clamp(shoulderWidth+.04,.177,.225);
      const initial=Math.abs(model.worldToLocal(hand.getWorldPosition(wrist)).x);
      for(const joint of [upper,fore]){
        const end=joint===upper?fore:hand;
        model.worldToLocal(end.getWorldPosition(wrist));
        const bound=joint===upper?limit:Math.min(limit,Math.max(.155,initial));
        const x=side*THREE.MathUtils.clamp(side*wrist.x,.155,bound);
        wrist.x=THREE.MathUtils.lerp(wrist.x,x,guard);
        wrist.z=THREE.MathUtils.lerp(wrist.z,THREE.MathUtils.clamp(wrist.z,-.085,.18),guard);
        model.localToWorld(wrist).sub(joint.getWorldPosition(shoulder));
        aim(joint,end,wrist);
      }
    }
  }
}

export function activityPose(inst,mode,turn=0,talk=0){
  const {bones:b,model,mixer,prop}=inst;
  const t=mixer.time+inst.gesturePhase;
  const phone=inst.studyKind==='phone', book=inst.studyKind==='book';
  const writing=book&&inst.pen;
  // 每行有短暂停笔，抬笔后再换行，笔尖与手腕共用进度。
  const raw=(t%4)/4;
  const stroke=raw<.79?raw+.011*Math.sin(10*Math.PI*raw/.79):raw;
  const lineIndex=Math.floor(t/4)%6;
  const resetLine=THREE.MathUtils.smoothstep(stroke,.82,.99);
  const penRow=.011*THREE.MathUtils.lerp(lineIndex,(lineIndex+1)%6,resetLine);
  const nib=writing?.0024*Math.sin(t*31)*Math.sin(t*13)*(1-resetLine):0;
  const sweep=writing?.062*(THREE.MathUtils.smoothstep(stroke,0,.79)-THREE.MathUtils.smoothstep(stroke,.85,1)-.5):0;
  const turning=mode==='sit_study'&&book&&!writing;
  const flip=turning?THREE.MathUtils.smoothstep(t%8,6.42,7.45):0;
  const release=turning?THREE.MathUtils.smoothstep(t%8,7.45,8):0;
  if(inst.page)turnPage(inst.page,flip);
  inst.express(t, mode, turn,talk);
  if(!b.head)return;
  if(inst.reaching){
    const {grip,chair,pack}=inst.reaching;
    for(const side of [-1,1]){
      if(side>0?chair==null:!pack)continue;
      const hand=side>0?b.rHand:b.lHand;
      if(!hand)continue;
      hand.getWorldPosition(goal);model.worldToLocal(goal);
      const {x,y,z}=goal;
      if(side>0)inst.root.localToWorld(goal.set(.18,.91,chair));
      else pack.localToWorld(goal.set(0,.18,0));
      model.worldToLocal(goal);
      poseLimb(side>0?b.rArm:b.lArm,side>0?b.rForeArm:b.lForeArm,hand,model,side,
        x+(goal.x-x)*grip,y+(goal.y-y)*grip,z+(goal.z-z)*grip);
    }
  }
  if(mode==='Idle'&&!inst.reaching){
    const glance=THREE.MathUtils.smoothstep(Math.sin(.48*t),.71,.97);
    b.head.rotation.y+=.19*glance*Math.cos(.21*t);
    b.head.rotation.x+=.027*Math.sin(1.31*t);
    if(b.spine1)b.spine1.rotation.x+=.012*Math.sin(1.61*t);
  }
  // 近距离交会时收肩，视线保持在前方。变化叠加在每帧恢复的原始骨骼姿势上。
  if((mode==='walk'||mode==='Idle')&&!inst.reaching){
    const pass=inst.passTurn||0;
    if(b.spine2){
      b.spine2.rotation.y+=pass*.29;
      b.spine2.rotation.x+=.009*Math.sin(t*1.47);
    }
    if(b.neck)b.neck.rotation.y-=pass*.095;
    b.head.rotation.y-=pass*.13;
    if(b.lForeArm&&b.rForeArm){
      const tuck=.13*Math.abs(pass);
      b.lForeArm.rotation.y-=tuck;
      b.rForeArm.rotation.y+=tuck;
    }
  }
  if(talk<0)b.head.rotation.x+=.085*talk*talk*Math.sin(t*8);
  if(mode==='photo_pose'||mode==='phone_walk'||mode==='parcel_walk'||mode==='sit_study'){
    const reading=mode==='sit_study';
    // 左手从键盘移到杯侧，再把杯沿送到嘴边。杯具始终以桌面为初始坐标。
    const cycle=(t%27+27)%27;
    const ramp=(a,b,c,d)=>THREE.MathUtils.smoothstep(cycle,a,b)*(1-THREE.MathUtils.smoothstep(cycle,c,d));
    const drink=reading&&inst.cup&&inst.studyKind==='laptop'&&!inst.lid?.userData.opening;
    const grasp=drink?ramp(11,11.7,14.6,15.3):0;
    const sip=drink?ramp(11.7,12.8,13.5,14.6):0;
    if(inst.cup){
      inst.cup.position.copy(inst.cup.userData.rest);
      inst.cup.rotation.x=.98*sip;
      b.head.rotation.x-=.25*sip;
    }
    b.head.rotation.x+=reading?(phone?.43:book?.34:.24):mode==='phone_walk'?.32:mode==='photo_pose'?.04:.1;
    b.head.rotation.y+=.045*Math.sin(t*1.7);
    if(reading&&inst.studyKind){
      const pause=THREE.MathUtils.smoothstep(Math.cos(t*.65),.68,1);
      // 阅读时缓慢扫过一行，快速回到行首；翻页与低头喝水期间停止扫视。
      const beat=(t%8)%1.6/1.6;
      const line=THREE.MathUtils.smoothstep(beat,0,.86)-THREE.MathUtils.smoothstep(beat,.86,1);
      const scan=writing?sweep*2.6:book?.105*(2*line-1)*(1-flip):phone?.021*Math.sin(t*3):.053*Math.sin(t*1.2)*(1-sip);
      b.head.rotation.y+=scan*(1-pause);
      b.head.rotation.x-=pause*.17;
      // 上身随桌沿距离前倾，留出屈肘余量，抬头时仍保持手腕稳定。
      // 笔尖停下后先抬眼，再缓慢放松肩膀。
      b.head.rotation.x-=.042*pause*(1-sip);
      if(b.spine1)b.spine1.rotation.z+=.082*scan*(1-pause)*(1-sip);
      const lean=.113+Math.max(0,-inst.studyKit.position.z-.52)*1.24-.032*pause;
      if(b.spine)b.spine.rotation.x+=lean*.62;
      if(b.spine1)b.spine1.rotation.x+=lean*.38;
      b.head.rotation.x-=lean*.48;
    }
    if(sip){
      // 先求前倾之后的面部位置，再用近侧杯沿反推杯底。眼骨缺失时回退到头骨。
      if(b.leftEye&&b.rightEye){
        b.leftEye.getWorldPosition(goal);
        goal.lerp(b.rightEye.getWorldPosition(gripPoint),.5);
        inst.studyKit.worldToLocal(goal);
        goal.y-=.078;goal.z-=.024;
      }else{
        b.head.getWorldPosition(goal);
        inst.studyKit.worldToLocal(goal);
        goal.y+=.046;goal.z-=.132;
      }
      goal.sub(gripPoint.set(0,.162,.038).applyQuaternion(inst.cup.quaternion));
      inst.cup.position.lerp(goal,sip);
      inst.cup.position.y+=.055*Math.sin(sip*Math.PI);
    }
    // 手机平放时轻划屏幕，偶尔抬起阅读再放回。只移动手机套件，桌面锚点不漂移。
    const lift=reading&&phone&&inst.deskSeat?ramp(17.3,18.4,21.5,22.6):0;
    if(reading&&phone&&inst.deskSeat){
      const kit=inst.studyKit;
      kit.position.y=inst.deskSeat.top+.147*lift;
      kit.rotation.x=.37*lift;
      if(kit.userData.contactShade)kit.userData.contactShade.visible=lift<.01;
      b.head.rotation.x-=.16*lift;
    }
    if(!prop)return;
    prop.getWorldPosition(goal);
    model.worldToLocal(goal);
    const {x,y,z}=goal;
    const pause=reading?THREE.MathUtils.smoothstep(Math.cos(t*.65),.68,1):0;
    // 屏幕阅读、触控板与双手输入分开，拿杯时让出手腕。
    const typing=reading&&inst.studyKind==='laptop'&&!inst.lid?.userData.opening;
    const trackpad=typing?ramp(4.1,4.8,6.2,6.9):0;
    const keyBeat=typing?(1-grasp)*(1-pause)*(1-trackpad)*Math.sin(t*2.3):0;
    // 右手跟随纸页绕书脊运动，左手先退至页边，再回到压纸位置。
    const pageArc=book?Math.sin(flip*Math.PI):0;
    const returnLift=Math.sin(release*Math.PI);
    const clearPage=turning?THREE.MathUtils.smoothstep(t%8,6.38,7.07)*(1-release):0;
    const touchHeight=book ? .054 : phone ? .041 : .045;
    for(const side of [-1,1]){
      if(mode==='phone_walk'&&side===-1)continue;
      const span=reading?(phone?(side>0?.058:.19):book?.109:.105):mode==='parcel_walk'?.17:.05;
      poseLimb(side>0?b.rArm:b.lArm,side>0?b.rForeArm:b.lForeArm,side>0?b.rHand:b.lHand,
        model,side,x-side*span+.012*keyBeat+(side>0?trackpad*(.066+.012*Math.sin(t*5)):0)+(writing&&side>0?sweep+nib:0)+(side>0&&book ? .082*(1-Math.cos(flip*Math.PI))*(1-release):.091*clearPage),
        y+(reading?touchHeight+.005*(1-pause)*Math.sin((phone?3:8+side*.69)*t+side)+(side>0 ? .115*pageArc+.054*returnLift:0):-.03),
        z+(side>0?trackpad*(.052+.011*Math.cos(t*4)):0)+(writing&&side>0?penRow-.0275:0)-(reading?(phone?(side>0?.126+.033*(1-pause)*(1-lift)*Math.sin(3*t)-.055*lift:.171):book?.104:.129):.045),false,reading?.42:0);
      const hand=side>0?b.rHand:b.lHand;
      if(side<0&&grasp){
        inst.cup.localToWorld(goal.set(-.059,.079,.086));model.worldToLocal(goal);
        const {x:cx,y:cy,z:cz}=goal;
        b.lHand.getWorldPosition(goal);model.worldToLocal(goal);
        poseLimb(b.lArm,b.lForeArm,b.lHand,model,-1,
          THREE.MathUtils.lerp(goal.x,cx,grasp),THREE.MathUtils.lerp(goal.y,cy,grasp),
          THREE.MathUtils.lerp(goal.z,cz,grasp),false,.18);
      }
      const middle=side>0?b.rFinger:b.lFinger;
      if(hand&&middle){
        // 保留翻页的抬腕轨迹，平放时让末节指骨停在读物表面上方。
        const pitch=book?-.022:phone?.012+.16*lift:.016;
        pole.set(side*(reading&&inst.studyKind==='laptop'?.075:.3),reading?pitch:.6,1).transformDirection(model.matrixWorld);
        if(side<0&&grasp)pole.lerp(reach.set(.19,0,-1).transformDirection(inst.cup.matrixWorld),grasp).normalize();
        aim(hand,middle,pole);
        if(reading)alignPalm(hand,middle,b,model,side,side<0?grasp:0);
        if(writing&&side>0){
          const tip=inst.pen.position;
          tip.set(.078+sweep+nib,.028+.012*Math.sin(Math.PI*THREE.MathUtils.smoothstep(stroke,.82,.99)),
            .016+penRow+.002*Math.sin(38*t));
          const progress=THREE.MathUtils.smoothstep(stroke,0,.79);
          inst.pen.ink?.setDrawRange(0,2*(80*lineIndex+Math.floor(80*progress)));
          const joint=b.RightHandIndex2||middle;
          inst.studyKit.worldToLocal(joint.getWorldPosition(goal));
          goal.sub(tip);goal.y=Math.max(.018,goal.y);
          inst.pen.quaternion.setFromUnitVectors(axis.set(0,1,0),goal.normalize());
        }
        if(side<0&&grasp)wrapGrip(b,inst.cup,grasp);
      }
    }
  } else {
    const phase = t + inst.gesturePhase;
    const gaze = inst.glance;
    const walking = mode === 'walk' || mode === 'jog';
    b.head.rotation.y += gaze * (walking ? .45 : 1) * Math.sin(phase * .77)
      + THREE.MathUtils.clamp(turn * .44, -.35, .35);
    b.head.rotation.x += (mode === 'read' ? .20 : .022 * Math.sin(phase * 1.4));
    if (b.spine2) b.spine2.rotation.x += .014 * Math.sin(phase * 2);
    if(walking&&b.spine){
      // 减速时重心略后移，头部补偿倾角。双脚仍用原贴地约束。
      const stride=inst.actions?.Walk;
      const cycle=stride?stride.time/stride.getClip().duration*Math.PI*2:0;
      const weight=stride?.getEffectiveWeight()||0;
      const sway=Math.sin(cycle)*weight*(1-.6*(inst.armGuard||0));
      b.spine.rotation.z+=.022*sway;
      if(b.spine2)b.spine2.rotation.y-=.042*sway;
      b.head.rotation.z-=.018*sway;
      const lean=(inst.grade||0)*.21-.092*(inst.braking||0);
      b.spine.rotation.x+=lean;
      const twist=THREE.MathUtils.clamp(turn*.2,-.14,.14);
      b.spine.rotation.y+=twist;
      if(b.spine2)b.spine2.rotation.y+=twist*.36;
      b.head.rotation.y-=twist*.23;
      b.head.rotation.x-=lean*.64;
    }
    if (walking && b.spine) b.spine.rotation.z += THREE.MathUtils.clamp(turn * .08, -.10, .10);
  }
  if(!inst.reaching&&(mode==='walk'||mode==='Idle'||mode==='phone_walk'||mode==='jog'))walkingArms(inst,mode);
}

// 以封面左右边缘为握点。书从架上转到桌面时，掌根随封面法向转动，
// 取放的第一帧和最后一帧都与原有步态、坐姿平滑混合。
const upperRest=new THREE.Quaternion(),lowerRest=new THREE.Quaternion(),handRest=new THREE.Quaternion();
export function holdBook(inst,book,weight=1){
  if(!book||weight<=0)return;
  const {bones:b,model}=inst;
  const blend=THREE.MathUtils.smoothstep(weight,0,1);
  // 桌内侧的书比胸前远，先让肩膀随躯干前倾，避免伸直手臂仍碰不到封面。
  model.worldToLocal(book.getWorldPosition(goal));
  const lean=.34*blend*THREE.MathUtils.smoothstep(goal.z,.37,.58);
  if(b.spine)b.spine.rotation.x+=lean*.62;
  if(b.spine1)b.spine1.rotation.x+=lean*.38;
  if(b.head)b.head.rotation.x+=.08*blend+.2*lean;
  for(const side of [-1,1]){
    const upper=side>0?b.rArm:b.lArm,lower=side>0?b.rForeArm:b.lForeArm;
    const hand=side>0?b.rHand:b.lHand,middle=side>0?b.rFinger:b.lFinger;
    if(!upper||!lower||!hand||!middle)continue;
    upperRest.copy(upper.quaternion);lowerRest.copy(lower.quaternion);handRest.copy(hand.quaternion);
    book.localToWorld(gripPoint.set(side*.084,-.035,.01));
    model.worldToLocal(goal.copy(gripPoint));
    gripDir.set(side*.73,-.1,1).transformDirection(book.matrixWorld);
    gripDir.applyQuaternion(model.getWorldQuaternion(q).invert());
    goal.addScaledVector(gripDir,middle.position.length());
    poseLimb(upper,lower,hand,model,side,goal.x,goal.y,goal.z);
    gripPoint.sub(hand.getWorldPosition(goal));
    aim(hand,middle,gripPoint);
    alignPalm(hand,middle,b,model,side,1,book);
    if(blend<1){
      upper.quaternion.slerp(upperRest,1-blend);
      lower.quaternion.slerp(lowerRest,1-blend);
      hand.quaternion.slerp(handRest,1-blend);
    }
  }
}

export function vehiclePose(inst, contacts, mode, inertia = 0, {support, turn = 0, braking = false} = {}) {
  const {bones: b, model, mixer} = inst;
  const t = mixer.time + inst.gesturePhase;
  inst.express(mixer.time, mode, inertia);
  const cyclist = mode === 'cycle' || mode === 'scooter';
  const driver = mode === 'driver';
  if (b.spine) b.spine.rotation.x += (mode === 'cycle' ? .41 : cyclist ? .23 : driver ? .28 : .035) + inertia;
  if (b.spine2) b.spine2.rotation.z += .019 * Math.sin(t * 1.8) + (support?.weight ?? 0) * .045;
  if (b.head) {
    b.head.rotation.x -= (cyclist ? .09 : .025) + inertia * .6;
    b.head.rotation.y += (cyclist || driver ? .06 : .21) * Math.sin(t * .91) + inertia * .5 + THREE.MathUtils.clamp(turn*.38,-.31,.31);
  }
  for (const side of [-1, 1]) {
    const right = side > 0;
    const index = Number(right);
    const foot = right ? b.rFoot : b.lFoot;
    const footTarget = contacts.feet[index];
    if (foot && footTarget) {
      foot.getWorldQuaternion(shoe);
      footTarget.getWorldPosition(goal);
      if (!right && support?.weight) goal.lerp(support.point,support.weight);
      model.worldToLocal(goal);
      poseLimb(right ? b.rUpLeg : b.lUpLeg, right ? b.rLeg : b.lLeg, foot,
        model, -side, goal.x, goal.y, goal.z, true);
      foot.parent.getWorldQuaternion(q);
      foot.quaternion.copy(q.invert().multiply(shoe));
    }
    const hand = right ? b.rHand : b.lHand;
    const middle = right ? b.rFinger : b.lFinger;
    const grip = contacts.grips[index];
    if (!hand || !grip) continue;
    grip.getWorldPosition(goal);
    model.worldToLocal(goal);
    poseLimb(right ? b.rArm : b.lArm, right ? b.rForeArm : b.lForeArm, hand,
      model, side, goal.x, goal.y, goal.z);
    if (middle) {
      pole.set(side * .16, cyclist ? -.72 : driver ? -.24 : -.58, 1).transformDirection(model.matrixWorld);
      aim(hand, middle, pole);
    }
    if (cyclist || driver) {
      const prefix = right ? 'RightHand' : 'LeftHand';
      for (const finger of ['Index', 'Middle', 'Ring', 'Pinky']) {
        const reachingLever = braking && (finger === 'Index' || finger === 'Middle');
        b[prefix + finger + '2']?.rotateX(reachingLever ? .075 : .34);
        b[prefix + finger + '3']?.rotateX(reachingLever ? .075 : .24);
      }
    }
  }
}

export function shuttleStepPose(inst, rail, step, gripWeight, stepWeight, fromRight) {
  const {bones: b, model} = inst;
  const foot = fromRight ? b.rFoot : b.lFoot;
  if (foot && stepWeight > 0) {
    foot.getWorldPosition(goal).lerp(step, stepWeight);
    model.worldToLocal(goal);
    poseLimb(fromRight ? b.rUpLeg : b.lUpLeg, fromRight ? b.rLeg : b.lLeg, foot,
      model, fromRight ? -1 : 1, goal.x, goal.y, goal.z, true);
  }
  const hand = fromRight ? b.rHand : b.lHand;
  if (hand && gripWeight > 0) {
    hand.getWorldPosition(goal).lerp(rail, gripWeight);
    model.worldToLocal(goal);
    poseLimb(fromRight ? b.rArm : b.lArm, fromRight ? b.rForeArm : b.lForeArm, hand,
      model, fromRight ? 1 : -1, goal.x, goal.y, goal.z);
    const fingers = fromRight ? b.rFinger : b.lFinger;
    if (fingers) {
      hand.getWorldPosition(goal);
      pole.copy(rail).sub(goal);
      if (pole.lengthSq() > .0001) aim(hand,fingers,pole);
    }
  }
}

export function carryPose(inst,world,mode,seated,eating){
  const {model,bones:b}=inst;
  const point=model.worldToLocal(goal.copy(world));
  const {x,y,z}=point;
  const lift=eating?Math.sin(eating*Math.PI/1.8)**4:0;
  if(seated&&b.head)b.head.rotation.x+=.16+.12*lift;
  for(const side of [-1,1]){
    if(mode==='ball'&&side<0)continue;
    const right=side>0;
    const hand=right?b.rHand:b.lHand;
    const reach=mode==='tray'?.206:mode==='ball'?0:.105;
    const up=mode==='ball'?Math.max(y+.11,.78):y+.02;
    poseLimb(right?b.rArm:b.lArm,right?b.rForeArm:b.lForeArm,hand,model,side,
      x-side*reach*(right?1-lift:1),up+(right?.38*lift:0),z-.045-(right?.28*lift:0));
  }
}

// 从当前待机手势平滑过渡到柜机触屏位置，保留角色自身的臂长限制。
export function tapLocker(inst,weight){
  const {bones:b,model}=inst;
  if(!b.rHand||weight<=0)return;
  b.rHand.getWorldPosition(goal);
  v.set(-500.87,inst.root.getWorldPosition(pole).y+1.27,-141.50);
  goal.lerp(v,weight);
  model.worldToLocal(goal);
  poseLimb(b.rArm,b.rForeArm,b.rHand,model,1,goal.x,goal.y,goal.z);
}

// 按包裹左右两侧的位置解双臂，进出持物状态时从当前步态平滑过渡。
export function holdParcel(inst,parcel,weight){
  if(weight<=0)return;
  const {bones:b,model}=inst;
  for(const side of [-1,1]){
    const hand=side>0?b.rHand:b.lHand;
    if(!hand)continue;
    hand.getWorldPosition(goal);
    parcel.localToWorld(v.set(side*.119,-.025,.025));
    goal.lerp(v,weight);
    model.worldToLocal(goal);
    poseLimb(side>0?b.rArm:b.lArm,side>0?b.rForeArm:b.lForeArm,hand,model,side,goal.x,goal.y,goal.z);
  }
}

// 保留原片段的摆臂相位，只约束肘、腕的横向轨迹。依据动画混合权重渐入，避免起跳时突然收臂。
export function playerArms({model,bones:b,actions,umbrella}){
  const weight=a=>a?.isScheduled()?a.getEffectiveWeight():0;
  const run=weight(actions.Run), walk=weight(actions.Walk);
  const air=weight(actions.JumpStart)+weight(actions.JumpAir)+weight(actions.Fall)+weight(actions.Land);
  const idle=weight(actions.Idle);
  for(const side of [-1,1]){
    if(umbrella?.visible&&side<0)continue;
    const upper=side>0?b.lArm:b.rArm,fore=side>0?b.lForeArm:b.rForeArm;
    const hand=side>0?b.lHand:b.rHand;
    if(!upper||!fore||!hand)continue;
    model.worldToLocal(upper.getWorldPosition(shoulder));
    model.worldToLocal(fore.getWorldPosition(elbow));
    model.worldToLocal(hand.getWorldPosition(wrist));
    const swing=THREE.MathUtils.smoothstep(wrist.z,.07,.39);
    elbow.x=THREE.MathUtils.lerp(elbow.x,side*(.223+.047*air),.8*run+.68*walk+.85*air);

    elbow.z-=idle*.047+air*(.18-.09*side);
    elbow.y-=air*.155;
    wrist.x=THREE.MathUtils.lerp(wrist.x,side*(.229-.087*swing*run+.066*air),.86*run+.58*walk+.93*air);
    wrist.z-=idle*.105+walk*.032+air*(.162-.113*side);
    wrist.y-=idle*.04+air*(.222-.12*side);
    model.localToWorld(elbow).sub(model.localToWorld(shoulder));
    aim(upper,fore,elbow);
    model.localToWorld(wrist).sub(fore.getWorldPosition(elbow));
    aim(fore,hand,wrist);
    const middle=side>0?b.lFinger:b.rFinger;
    if(middle){
      original.copy(hand.quaternion);
      aim(hand,middle,wrist);
      hand.quaternion.slerp(original,1-.9*air-.57*run-.28*walk);
      const curl=.15*idle+.21*walk+.66*run+.31*air;
      const prefix=side>0?'LeftHand':'RightHand';
      for(const finger of ['Index','Middle','Ring','Pinky']){
        const first=finger==='Middle'?middle:b[prefix+finger+'1'];
        first?.rotateX(curl*.72);
        b[prefix+finger+'2']?.rotateX(curl);
        b[prefix+finger+'3']?.rotateX(curl*.51);
      }
    }
  }
}
