import * as THREE from 'three';

// 重入跳跃、急停时从当前混合权重继续，走跑切换保留同一只支撑脚。
export function motionController(mixer,actions,model,bones,variant,scale){
  let current,elapsed=0,duration=0;
  const tracks=Object.values(actions);
  const weights=new Float32Array(tracks.length);
  const gait=name=>name==='Walk'||name==='Run';
  function setState(name,fade=.16,rate=1,restart=false){
    const next=actions[name];
    if(!next)return;
    next.timeScale=rate;
    if(name===current&&!restart)return;
    const prev=actions[current];
    const phase=gait(name)&&gait(current)&&!restart?prev.time/prev.getClip().duration:0;
    tracks.forEach((a,i)=>{weights[i]=a.enabled&&a.isScheduled()?a.getEffectiveWeight():0});
    elapsed=0;
    duration=prev&&prev!==next?fade:0;
    current=name;
    next.reset().play();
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
const shoe=new THREE.Quaternion();
const shoulder=new THREE.Vector3(),elbow=new THREE.Vector3(),goal=new THREE.Vector3();
const reach=new THREE.Vector3(),pole=new THREE.Vector3();
function poseLimb(upper,lower,end,root,side,x,y,z,leg=false){
  if(!upper||!lower||!end)return;
  upper.getWorldPosition(shoulder);
  goal.set(x,y,z).applyMatrix4(root.matrixWorld);
  reach.subVectors(goal,shoulder);
  const a=lower.position.length()*root.scale.x,b=end.position.length()*root.scale.x;
  if(a<.001||b<.001)return;
  const d=THREE.MathUtils.clamp(reach.length(),Math.abs(a-b)+.001,a+b-.001);
  reach.normalize();
  const along=(a*a-b*b+d*d)/(2*d);
  pole.set(side*.28,leg?.4:-1,leg?1:-.38).transformDirection(root.matrixWorld);
  pole.addScaledVector(reach,-pole.dot(reach)).normalize();
  elbow.copy(reach).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
  aim(upper,lower,elbow);
  aim(lower,end,reach.multiplyScalar(d).sub(elbow));
}
export function activityPose(inst,mode,phase=0){
  const {bones:b,model,mixer,prop}=inst;
  const t=mixer.time;
  if(!b.head)return;
  if(mode==='photo_pose'||mode==='phone_walk'||mode==='parcel_walk'||mode==='sit_study'){
    const reading=mode==='sit_study';
    b.head.rotation.x+=reading?.24:mode==='phone_walk'?.32:mode==='photo_pose'?.04:.1;
    b.head.rotation.y+=.045*Math.sin(t*1.7);
    if(!prop)return;
    prop.getWorldPosition(goal);
    model.worldToLocal(goal);
    const {x,y,z}=goal;
    for(const side of [-1,1]){
      if(mode==='phone_walk'&&side===-1)continue;
      const span=reading?.115:mode==='parcel_walk'?.17:.05;
      poseLimb(side>0?b.rArm:b.lArm,side>0?b.rForeArm:b.lForeArm,side>0?b.rHand:b.lHand,
        model,side,x-side*span,y+(reading?.062+.008*Math.sin(8*t+side):-.03),z-(reading?.105:.045));
      const hand=side>0?b.rHand:b.lHand;
      const middle=side>0?b.rFinger:b.lFinger;
      if(hand&&middle){
        pole.set(side*.3,reading?-.2:.6,1).transformDirection(model.matrixWorld);
        aim(hand,middle,pole);
      }
    }
  }else if(mode==='cycle'||mode==='scooter'){
    const pedal=mode==='cycle';
    if(b.spine)b.spine.rotation.x+=pedal?.24:.11;
    b.head.rotation.x-=pedal?.14:.06;
    for(const side of [-1,1]){
      const p=phase+(side>0?Math.PI:0);
      const foot=side>0?b.rFoot:b.lFoot;
      if(foot){
        // 膝盖沿模型正前方 (+Z) 弯曲，脚掌保持原有水平角度。
        foot.getWorldQuaternion(shoe);
        const y=pedal?.36+.14*Math.sin(p):.375;
        const z=pedal?.24+.14*Math.cos(p):.41;
        poseLimb(side>0?b.rUpLeg:b.lUpLeg,side>0?b.rLeg:b.lLeg,foot,
          model,-side,-side*.14,(y-inst.root.position.y-model.position.y)/model.scale.y,z/model.scale.z,true);
        foot.parent.getWorldQuaternion(q);
        foot.quaternion.copy(q.invert().multiply(shoe));
      }
      poseLimb(side>0?b.rArm:b.lArm,side>0?b.rForeArm:b.lForeArm,side>0?b.rHand:b.lHand,
        model,side,-side*.235,pedal?.60:.745,pedal?.55:.5);
      const hand=side>0?b.rHand:b.lHand;
      const middle=side>0?b.rFinger:b.lFinger;
      if(hand&&middle){
        pole.set(side*.2,-.5,1).transformDirection(model.matrixWorld);
        aim(hand,middle,pole);
      }
    }
  }else if(mode==='Idle'){
    b.head.rotation.y+=.18*Math.sin(.82*t);
    b.head.rotation.x+=.03*Math.sin(t*1.67);
  }
}
