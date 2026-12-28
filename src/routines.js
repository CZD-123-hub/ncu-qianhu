import {rainGear,packAllowance} from './rainGear.js';
import {travelLedger} from './travelLedger.js';
import {doorQueue} from './doorQueue.js';
import {stairRoute} from './stairRoute.js';
import {away,duration} from './readerClock.js';
import {studyDesk} from './study.js';
import { mealRush, dinerSeat } from './campusRhythm.js';
import { fitFeet } from './footing.js';
import * as THREE from 'three';
import {makeSignTexture} from './textures.js';
import {search} from './walkGuide.js';
import {activityPose,carryPose,steer} from './motion.js';

function mealPath(meal){
  const route=[[6.16,8.74],[6.16,-5.05],[6.16,-6.32],[5.04,-6.32],[5.04,6.62],
    [3.42,6.62],[3.42,5.58],[3.42,6.62],[8.1,7.77],[9.02,7.39],[8.04,8.96],[.68,8.96],[.46,9.54]];
  if(meal.seatX!=null)for(const j of [5,6,7])route[j][0]=meal.seatX;
  return route;
}
const dwell=i=>({1:1.7,2:3.2,6:17,9:1.5}[i]??.07);
// 离屏时复用同一路线与停留时长。再次进入的座位由可见房间重新分配。
export function advanceMeal(meal,dt){
  const route=meal.offscreen??=mealPath(meal);
  const p=meal.position??=new THREE.Vector3(.46,0,9.34);
  meal.index??=0;meal.time??=0;
  while(dt>0&&!meal.done){
    const i=meal.index,entry=i===0&&p.z>8.765;
    const [x,z]=entry?[.62,8.74]:route[i];
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    if(d>.001){
      const t=Math.min(dt,d/1.26);
      p.x+=dx*t*1.26/d;p.z+=dz*t*1.26/d;
      meal.yaw=Math.atan2(-dx,-dz);
      dt-=t;
      if(entry||dt<=0)continue;
    }
    if(i===6||i===2||i===9)meal.yaw=i===9?Math.PI:0;
    const wait=Math.max(0,dwell(i)-meal.time);
    if(dt<wait){meal.time+=dt;break;}
    dt-=wait;meal.time=0;
    if(i===9)meal.returned=true;
    meal.done=++meal.index===route.length;
  }
}

// 模拟课表仅决定目的地。改变时间不会把可见人物直接移到另一栋楼。
export function timetable(h){
  if(h<6.5||h>=22)return 'dorm';
  if(mealRush(h))return 'canteen';
  if(h<10||h>=14&&h<16)return 'classroom';
  if(h>=12.65&&h<14)return 'dorm';
  if(h>=16&&h<17.5)return 'gym';
  return 'library';
}
export function commute(characters,physics,portals,low){
  const ground=(x,z)=>physics.terrain.getWalkHeight(x,z);
  const exterior={
    terrain:physics.terrain,
    _resolveHardBoxes:(x,y,z)=>physics._resolveHardBoxes(x,y,z,false)
  };
  const queue=doorQueue();
  const doors=new Map(portals.map(p=>[p.id,p]));
  const stops=new Map(portals.map(p=>[p.id,[p.x+1.7*Math.sin(p.yaw),p.z+1.7*Math.cos(p.yaw)]]));
  const plan=characters.dayPlan;
  const ledger=travelLedger(exterior,stops,plan?.students||[]);
  const count=plan?.students.length||1, initial=low?10:24;
  const routes=new Map(); // 仅缓存相同门口、相同出发点的无临时障碍路线
  function materialize(a){
    if(!a.spawn)return;
    const prev=a.inst.root,inst=a.spawn();
    inst.root.position.copy(prev.position);inst.root.rotation.copy(prev.rotation);
    inst.root.visible=prev.visible;
    prev.removeFromParent();characters.pedGroup.add(inst.root);
    a.inst=inst;a.spawn=null;a.close=null;
  }
  const actors=Array.from({length:count},(_,i)=>{
    const profile=plan?.students[(count-initial+i)%count];
    if(profile)profile.embodied=true;
    const origin=['dorm','library','canteen','classroom','gym'][i%5];
    const create=()=>{const inst=characters.createInstance({variant:i%2===1?'male':'female',scale:.96,appearance:30+i,
      backpackColor:'#284861',umbrellaColor:'#963728',topTint:['#bfcadf','#e5ceab','#b2c3b7','#ca9982','#928bb2'][i%5]});

    if(low)inst.root.traverse(o=>{
      if(o.isSkinnedMesh&&/^(EyeLeft|EyeRight|Wolf3D_Teeth)/.test(o.name))
        o.userData.detailOnly=true;
    });
    return inst;};
    const spawn=i>=initial?create:null;
    const inst=spawn?{root:new THREE.Group(),setState(){},advance(){}}:create();
    const [x,z]=stops.get(origin);
    inst.root.position.set(x,physics.terrain.getWalkHeight(x,z),z);
    characters.pedGroup.add(inst.root);
    inst.root.visible=false;
    return {inst,spawn,origin,profile,studentId:'commuter-'+i,offset:i*.35,step:3.5,inside:origin};
  });
  const byStudent=new Map(actors.filter(a=>a.profile).map(a=>[a.profile.id,a]));
  // 门内外共用一个角色，沿门法线走完最后一段。进入后将室外位置保留到离场。
  let diningHere=false;
  let lastPlayerX,lastPlayerZ,velocityX=0,velocityZ=0;
  function threshold(a,dt,player,rain){
    const t=a.transfer,p=doors.get(t.id),root=a.inst.root;
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    const dir=t.enter?-1:1;
    // 外侧等待点与出门方向分开。队首和等候者共用同一条曲线。
    const lane=dir*.49*THREE.MathUtils.smoothstep(t.depth,.04,.84);
    if(!queue.request(a,t.id)){
      // 入场者留在门外，离场者在房内等候，不挪动到同一点。
      if(t.enter&&root.visible){
        const at=(root.position.x-p.x)*c-(root.position.z-p.z)*s;
        const delta=THREE.MathUtils.clamp(lane-at,-.92*dt,.92*dt);
        root.position.x+=delta*c;root.position.z-=delta*s;
        a.inst.setState(Math.abs(delta)>.001?'Walk':'Idle',.22,.65);a.inst.advance(dt);
      }
      return;
    }
    p.passing=true;
    // 在门框内提前选侧。玩家占据中线时给双臂留出宽度，窄门则等候。
    const across=(player.x-p.x)*c-(player.z-p.z)*s;
    const along=(player.x-p.x)*s+(player.z-p.z)*c;
    const near=Math.abs(across)<1.45&&Math.abs(along-t.depth)<2.15;
    const span=Math.max(.42,(p.door?.slideMax??1.15)-.29);
    const gap=dir*(along-t.depth);
    const closing=Math.max(.8,1.22-dir*(velocityX*s+velocityZ*c));
    const horizon=THREE.MathUtils.clamp(gap/closing,0,.85);
    const forecast=across+THREE.MathUtils.clamp((velocityX*c-velocityZ*s)*horizon,-1.3,1.3);
    if(near&&(!t.passSide||t.fresh||t.passSide*forecast>.14&&gap>.94))
      t.passSide=Math.abs(forecast)<.04?dir:-Math.sign(forecast);
    if(!near)t.passSide=0;
    // 图书馆门外的第一个路径点可能要等多帧才算出。出门前检查整条
    // 缓冲通道，而非只看队首是否释放了门锁。
    const leaving=t.id==='library'&&!t.enter;
    const aisle=Math.min(.85,span);
    if(leaving&&t.fresh){
      const preferred=near?t.passSide:1;
      const clear=sign=>{
        if(near&&sign!==preferred&&sign*across>.05)return false;
        for(const other of actors){
          if(other===a||other.inside||!other.inst.root.visible||other.transfer?.enter)continue;
          const q=other.inst.root.position,x=q.x-p.x,z=q.z-p.z;
          const along=x*s+z*c,across=x*c-z*s;
          if(along<-.2||along>2.7)continue;
          if(Math.hypot(across-sign*aisle,Math.max(0,along-1.7))<1.04)return false;
        }
        return true;
      };
      if(clear(preferred))t.exitSide=preferred;
      else if(clear(-preferred)){t.exitSide=-preferred;t.reserved=true;}
      else return;
    }
    if(leaving&&near&&!t.reserved)t.exitSide=t.passSide;
    const side=leaving?t.exitSide*aisle:
      near?t.passSide*aisle:lane;
    if(t.fresh){
      if(near&&Math.hypot(across-side,along-t.depth)<.8)return;
      root.position.set(p.x+t.depth*s+side*c,p.y,p.z+t.depth*c-side*s);
    }
    const at=(root.position.x-p.x)*c-(root.position.z-p.z)*s;
    const nextSide=at+THREE.MathUtils.clamp(side-at,-1.45*dt,1.45*dt);
    const blocked=near&&gap>=0&&(Math.abs(side-nextSide)>.32||
      Math.hypot(across-nextSide,along-t.depth-dir*dt*1.22)<.8);
    const before=t.depth;
    if(!blocked){
      t.speed=THREE.MathUtils.damp(t.speed??1,1,9,dt);
      t.depth=THREE.MathUtils.clamp(t.depth+dir*dt*1.22*t.speed,.04,1.7);
    }else t.speed=0;
    const target=dir*.49*THREE.MathUtils.smoothstep(t.depth,.04,.84);
    const offset=near||leaving?nextSide:at+THREE.MathUtils.clamp(target-at,-1.22*dt,1.22*dt);
    root.position.set(p.x+t.depth*s+offset*c,p.y,p.z+t.depth*c-offset*s);
    root.position.y=THREE.MathUtils.lerp(p.y,physics.terrain.getWalkHeight(root.position.x,root.position.z),
      THREE.MathUtils.smoothstep(t.depth,.15,1.65));
    root.visible=true;
    const lateral=offset-at,forward=Math.abs(t.depth-before);
    const yaw=THREE.MathUtils.clamp(Math.atan2(dir*lateral,Math.max(.01,forward)),-.57,.57);
    const turn=steer(root,p.yaw+(t.enter?0:Math.PI)+yaw,dt,t.fresh);
    t.fresh=false;
    if(t.id==='library')rainGear(a.inst,rain,t.depth,Infinity,dt);
    else if(a.inst.umbrella)a.inst.umbrella.visible=rain&&!t.enter&&t.depth>1.3;
    const pace=dt>0?Math.hypot(lateral,forward)/dt:0;
    const walking=pace>.08;
    a.inst.armGuard=THREE.MathUtils.damp(a.inst.armGuard||0,near?1-THREE.MathUtils.smoothstep(Math.hypot(across-offset,along-t.depth),.82,1.48):0,10,dt);
    a.inst.passTurn=THREE.MathUtils.damp(a.inst.passTurn||0,near?dir*(t.exitSide||t.passSide)*(1-THREE.MathUtils.smoothstep(Math.abs(along-t.depth),.3,1.55)):0,8,dt);
    a.inst.setState(walking?'Walk':'Idle',.16,walking?THREE.MathUtils.clamp(pace/1.49,.28,1.3):1);
    a.inst.advance(dt);
    if(a.inst.bones)activityPose(a.inst,walking?'walk':'Idle',turn);
    if(t.enter?t.depth>.04:t.depth<1.7)return;
    queue.release(a);
    // 先沿门廊散开，再从净空落点寻路，避免读者站在门口等长路径计算。
    if(leaving&&physics._resolveHardBoxes){
      let h=ground(root.position.x,root.position.z);
      for(let i=1;i<=9;i++){
        const forward=1.7+i*.24,across=offset+t.exitSide*(.055*i+.009*i*i);
        const x=p.x+forward*s+across*c,z=p.z+forward*c-across*s;
        const y=ground(x,z);
        if(y<.12||Math.abs(y-h)>.3)break;
        const [u,v]=exterior._resolveHardBoxes(x,y+.86,z);
        if(Math.hypot(u-x,v-z)>.001)break;
        (a.departure??=[[root.position.x,root.position.z]]).push([x,z]);
        h=y;
      }
    }
    a.lastPassage={id:t.id,enter:t.enter};
    a.transfer=null;
    if(t.enter){
      if(low){root.traverse(o=>{if(o.userData.detailOnly)o.visible=true;});a.close=true;}
      a.origin=t.id;
      a.inside=t.id;
      // 走完旧课表的路程后先在目的地停留。按仿真时间计时，离开房间也继续推进。
      a.arrivalRest=12+((a.profile?.id??0)*7%13);
      root.visible=false;
      if(t.id==='canteen')a.meal={remaining:110,done:false};
      else a.visit={id:t.id,reader:t.id==='library'&&(a===actors[0]||a.profile?.study&&a.profile.id%4===2)};
    }
  }
  // 岗亭内侧值守，远景不更新骨骼。位置使用门岗模型的室内半间。
  let guard,watch=0;
  function watchGate(dt,player,h,rain){
    const range=Math.hypot(player.x-199,player.z+175);
    if(!plan||range>(low?24:48)||h<6||h>=23){
      if(guard)guard.root.visible=false;
      return;
    }
    if(!guard){
      guard=characters.createInstance({variant:'male',appearance:77,topTint:'#314363',
        bottomTint:'#1c2b3f',capColor:'#253048',scale:1.01});
      characters.pedGroup.add(guard.root);
      guard.root.position.set(199,ground(191,-175)+.22,-175.33);
      guard.setState('Idle');
      if(low)guard.root.traverse(o=>{if(o.isSkinnedMesh&&/^(EyeLeft|EyeRight|Wolf3D_Teeth)/.test(o.name))o.userData.detailOnly=true;});
    }
    if(low&&guard.close!==(range<7)){
      guard.close=range<7;
      guard.root.traverse(o=>{if(o.userData.detailOnly)o.visible=guard.close;});
    }
    watch+=dt;
    guard.root.visible=true; // 只更新可见岗亭
    const phase=watch%28;
    const offset=THREE.MathUtils.smootherstep(phase,6,8)-THREE.MathUtils.smootherstep(phase,15,17);
    const dx=THREE.MathUtils.damp(guard.offset??0,rain?0:1.04*offset,6,dt);
    guard.offset=dx;
    guard.root.position.x=199-dx;
    const walking=!rain&&(phase>6&&phase<8||phase>15&&phase<17);
    guard.setState(walking?'Walk':'Idle',.32,.38);
    const look=range<7?Math.atan2(player.x-199,Math.max(1,player.z+175.33)):.6*Math.sin(watch*.63);
    steer(guard.root,walking?(phase<10?Math.PI/2:-Math.PI/2):Math.PI+look*.6,dt);
    guard.advance(dt);activityPose(guard,walking?'walk':'Idle',look);
  }
  let routeCursor=0;
  function update(dt,h,player,rain,observer=player){
    // 室内看向门外时，门口仍是有效观察点，不参与室外避让或排队。
    // 不把传送或室内外切换当作行人速度。
    const dx=player.x-lastPlayerX,dz=player.z-lastPlayerZ;
    if(dt>0&&Math.hypot(dx,dz)<dt*9){
      velocityX=THREE.MathUtils.damp(velocityX,dx/dt,12,dt);
      velocityZ=THREE.MathUtils.damp(velocityZ,dz/dt,12,dt);
    }else velocityX=velocityZ=0;
    lastPlayerX=player.x;lastPlayerZ=player.z;
    plan?.update(h,rain);
    ledger.update(dt);
    watchGate(dt,player,h,rain);
    for(const p of portals)p.passing=false;
    const until=performance.now()+.85;
    // 轮转寻路时间片，避免连续多个大范围搜索时末位学生得不到计算时间。
    const startSlot=routeCursor++%actors.length;
    for(let slot=0;slot<actors.length;slot++){
      const a=actors[(startSlot+slot)%actors.length];
      if(a.spawn&&(!a.inside||a.profile.destination!==a.inside)&&Math.hypot(a.inst.root.position.x-observer.x,a.inst.root.position.z-observer.z)<(low?60:90))materialize(a);
      const {inst}=a,pos=inst.root.position;
      // 首名学生保留跨五层阅览、用餐归还餐盘的专用作息。
      const scheduled=a===actors[0]||!a.profile?timetable((h+a.offset)%24):a.profile.destination;
      if(a.profile){
        a.profile.activeStop=a.inside;
        a.profile.plannedStop=scheduled;
      }
      if(a.transfer){threshold(a,dt,player,rain);continue;}
      if(a.meal){
        if(a.meal.done&&a.detachMeal){a.detachMeal();a.detachMeal=null;}
        // 在场的用餐者必须等通道空出来，不能一边等候一边在后台吃完。
        if(a.meal.mounted)continue;
        if(diningHere&&!a.meal.done){
          a.meal.queueTime=(a.meal.queueTime||0)+dt;
          continue;
        }
        if(!a.meal.done)advanceMeal(a.meal,dt);
        if(!a.meal.done){
          inst.root.visible=false;
          continue;
        }
        a.meal=null;
        a.returning=true;
      }
      if(scheduled!=='canteen')a.returning=false;
      let dest=a.returning?'dorm':scheduled;
      if(a.inside&&a.arrivalRest>0){
        a.arrivalRest=Math.max(0,a.arrivalRest-dt);
        if(!a.returning)dest=a.inside;
      }
      if(a.visit?.mounted){
        a.visit.leaving=dest!==a.inside;
        continue;
      }
      if(a.visit?.reader&&!a.visit.finished){
        away(a.visit,dt,dest!==a.inside);
        if(!a.visit.finished)continue;
      }
      if(a.visit&&!a.visit.reader&&!a.visit.finished){
        const v=a.visit;
        v.leaving=dest!==a.inside;
        if(!v.motion){
          // 未加载房间只累计时间，首次挂载后再按真实网格回放。
          v.elapsed=(v.elapsed||0)+dt;
          if(v.leaving)v.finished=true;
        }else{
          advanceVisitor(v,dt);
          if(v.leaving&&!v.finished)continue;
        }
      }
      if(a.inside){
        if(a.inside===dest){
          // 初始已在房内的学生也应能被玩家看到。
          if(!a.visit&&!a.meal&&a.profile){
            if(dest==='canteen')a.meal={remaining:110,done:false};
            else a.visit={id:dest,reader:dest==='library'&&a.profile.study&&a.profile.id%4===2};
          }
          continue;
        }
        a.visit=null;
        a.transfer={id:a.inside,enter:false,depth:.04,fresh:true};
        a.inside=null;
        threshold(a,dt,player,rain);
        continue;
      }
      // 远距离通勤可能跨过几个课表时段。走出门前缓冲区后沿已验证的路线
      // 完成本次入楼，再按最新课表出发，避免在两栋楼之间反复掉头。
      // 尚未离开门口、遇阻撤销路径或寻路失败时仍可立即改选目的地。
      if(a.path&&a.dest!==dest&&a.path!==a.departure){
        const [x,z]=stops.get(a.origin);
        if(Math.hypot(pos.x-x,pos.z-z)>3.5)dest=a.dest;
      }
      if(a.dest!==dest){
        a.failures=0;a.dest=dest;a.step=3.5;a.failed=false;a.avoid=null;a.wait=0;
        if(a.path!==a.departure)a.path=null;
        a.task=null;
      }
      if(a.departure&&a.path!==a.departure){
        a.path=a.departure;a.index=1;a.task=null;
      }
      if(a.failed&&(a.retry-=dt)<=0){
        a.failed=false;a.step=3.5;a.avoid=null;
      }
      if(!a.path&&!a.failed&&Math.hypot(pos.x-stops.get(dest)[0],pos.z-stops.get(dest)[1])>.12){
        const key=!a.avoid&&a.lastPassage&&!a.lastPassage.enter?[a.origin,dest,pos.x,pos.z].join(':'):null;
        if(key&&routes.has(key)){a.path=routes.get(key);a.index=1;a.task=null;}
        else a.task??=search(exterior,stops.get(dest),pos,a.step,a.avoid);
        while(a.task&&performance.now()<until){
          const result=a.task.next();
          if(!result.done)continue;
          a.task=null;
          if(result.value){
            a.path=result.value;a.index=1;a.failures=0;
            if(key&&routes.size<64)routes.set(key,a.path);

          }
          else if(a.step>2){
            // 粗网格搜索失败时下帧以细网格重试，不能当作已走到目的地。
            a.step=1.5;
            a.task=search(exterior,stops.get(dest),pos,a.step,a.avoid);
          }
          else {a.failed=true;a.failures=(a.failures||0)+1;
            a.retry=Math.min(24,2**Math.min(4,a.failures)+a.offset%3);
            a.reason=a.avoid?'临时障碍':'路径不可达';}
          break;
        }
      }
      if(!a.path&&!a.task&&!a.failed){
        if(queue.waiting(dest)&&actors.some(b=>b!==a&&b.transfer?.enter&&b.transfer.id===dest&&b.transfer.depth>1))continue;
        a.transfer={id:dest,enter:true,depth:1.7};
        continue;
      }
      const d=Math.hypot(observer.x-pos.x,observer.z-pos.z);
      let speed=0;
      const library=doors.get('library');
      const range=library&&d<25?Math.hypot(pos.x-library.x,pos.z-library.z):Infinity;
      let clearance=range<8?Math.hypot(pos.x-player.x,pos.z-player.z):d,turnAway=0;
      if(range<8){
        for(const other of actors){
          if(other===a||other.inside||!other.inst.root.visible)continue;
          const q=other.inst.root.position;
          const gap=Math.hypot(q.x-pos.x,q.z-pos.z);
          if(gap>1.9)continue;
          const free=gap-packAllowance(other.inst,pos.x,pos.z);
          if(free>=clearance)continue;
          clearance=free;
          const yaw=inst.root.rotation.y;
          turnAway=Math.sign((q.z-pos.z)*Math.sin(yaw)-(q.x-pos.x)*Math.cos(yaw))*
            (1-THREE.MathUtils.smoothstep(free,.78,1.45));
        }
      }
      if(a.path){
        const [x,z]=a.path[a.index];
        const dx=x-pos.x,dz=z-pos.z,dist=Math.hypot(dx,dz);
        const blocked=(q,extra=0)=> Math.hypot(pos.x-q.x,pos.z-q.z)<(rain?1.14:.89)+extra&&dx*(q.x-pos.x)+dz*(q.z-pos.z)>0;
        // 同行者跟随前方较慢的人，留出雨伞宽度。相向接近仍由原有绕行处理。
        let follow=1;
        for(const other of actors){
          if(other===a||other.inside||!other.path)continue;
          const q=other.inst.root.position;
          const gap=Math.hypot(q.x-pos.x,q.z-pos.z);
          if(gap<clearance&&gap<1.6){
            clearance=gap;
            turnAway=Math.sign(dx*(q.z-pos.z)-dz*(q.x-pos.x))*(1-THREE.MathUtils.smoothstep(gap,.72,1.38));
          }
          if(gap>3||dx*(q.x-pos.x)+dz*(q.z-pos.z)<dist*gap*.78)continue;
          follow=Math.min(follow,.45+.55*THREE.MathUtils.smoothstep(gap,1,rain?2.85:2.15));
        }
        const peer=actors.find(b=>b!==a&&!b.inside&&b.inst.root.visible&&blocked(b.inst.root.position,range<8?packAllowance(b.inst,pos.x,pos.z):0));
        const wait=blocked(player)?player:peer?.inst.root.position??characters.pedestrians.find(p=>p.inst.root.visible&&blocked(p.inst.root.position))?.inst.root.position;
        if(wait)a.startFactor=0;
        a.wait=wait?(a.wait||0)+dt:0;
        if(a.wait>(peer&&a.profile?.id>peer.profile?.id?1.05:2.05)){
          a.avoid={x:wait.x,z:wait.z};
          a.departure=null;a.path=null;a.wait=0;a.step=1.5;
          continue;
        }
        if(!wait&&dist>.001){
          const gap=Math.hypot(pos.x-player.x,pos.z-player.z);
          const approaching=dx*(player.x-pos.x)+dz*(player.z-pos.z)>0;
          a.startFactor=THREE.MathUtils.damp(a.startFactor??1,1,6,dt);
          speed=(a.profile&&a!==actors[0]?a.profile.pace:1)*a.startFactor*follow*(rain?1.67:1.42)*(approaching?.52+.48*THREE.MathUtils.smoothstep(gap,.86,2.1):1);
          const t=Math.min(1,speed*dt/dist);
          pos.x+=dx*t;pos.z+=dz*t;
          pos.y=physics.terrain.getWalkHeight(pos.x,pos.z);
          steer(inst.root,Math.atan2(-dx,-dz),dt,!inst.root.visible);
        }
        if(dist<=speed*dt+.001&&++a.index===a.path.length){
          if(a.path===a.departure)a.departure=null;
          else{
            a.transfer={id:dest,enter:true,depth:1.7};
            doors.get(dest).passing=true;
          }
          a.path=null;
        }
      }
      inst.root.visible=d<(low?55:85)&&(!!a.path||inst.root.visible&&d<35);
      if(inst.root.visible&&!a.spawn){
        if(low&&a.close!==(d<16)){
          a.close=d<16;
          inst.root.traverse(o=>{if(o.userData.detailOnly)o.visible=a.close;});
        }
        if(inst.umbrella){
          const wet=rain&&Math.hypot(pos.x-stops.get(dest)[0],pos.z-stops.get(dest)[1])>.85;
          rainGear(inst,wet,range,range<8?clearance:Infinity,dt);
          inst.fineGrip=!low||d<7;
        }
        inst.setState(speed?'Walk':'Idle',.23,speed?speed/1.55:1);
        a.animTime=(a.animTime||0)+dt;
        if(d<22||a.animTime>=.085){
          inst.advance(a.animTime);a.animTime=0;
          inst.armGuard=THREE.MathUtils.damp(inst.armGuard||0,1-THREE.MathUtils.smoothstep(clearance,.89,rain?1.64:1.4),12,dt);
          inst.passTurn=THREE.MathUtils.damp(inst.passTurn||0,turnAway,8,dt);
          // 同行好友靠近时短暂互看，过门、避障时先看路。
          const mate=a.profile&&byStudent.get(a.profile.friend);
          const q=mate?.inst.root.position;
          const chat=speed&&mate?.inst.root.visible&&!mate.inside&&mate.dest===dest&&
            Math.hypot(q.x-pos.x,q.z-pos.z)<1.85&&d<22&&!a.avoid;
          const lateral=chat?(q.x-pos.x)*Math.cos(inst.root.rotation.y)-(q.z-pos.z)*Math.sin(inst.root.rotation.y):0;
          a.gaze=THREE.MathUtils.damp(a.gaze||0,chat?Math.sign(lateral)*.46:0,5,dt);
          activityPose(inst,speed?'walk':'Idle',a.gaze,chat?Math.sin(inst.mixer.time*1.8)*.65:0);
        }
        if(d<24||inst.feet)fitFeet(inst,ground,dt,1-THREE.MathUtils.smoothstep(d,14,24));
      }
    }
  }
  function syncRoom(room,dt){
    diningHere=room.activeId==='canteen';
    // 房内只加载有限数量的动态访客。离开房间的角色必须继续完成退场。
    const lead=actors[0];
    const approaching=lead.dest==='canteen'&&!lead.returning&&!lead.failed&&
      (lead.transfer?.id==='canteen'||lead.path&&lead.index>=lead.path.length-14);
    // 按等待时间排队，出口正在使用时不抢占。
    let nextDiner=null;
    if(diningHere&&!approaching&&!room.eastMeal&&!lead.meal){
      for(const a of actors){
        const m=a.meal;
        if(!m||m.done||m.mounted)continue;
        if(!nextDiner||(m.queueTime||0)>(nextDiner.meal.queueTime||0))nextDiner=a;
      }
    }
    let visitors=actors.filter(a=>a.meal?.mounted||a.visit?.mounted).length;
    const capacity=room.activeId==='dorm'?3:room.activeId==='canteen'?5:low?5:9;
    for(const [i,a] of actors.entries()){
      if(i&&visitors>=capacity&&!a.meal?.mounted&&!a.visit?.mounted)continue;
      if(i&&a===nextDiner&&a.meal&&!a.meal.mounted&&!a.meal.done){
        // 东侧通道从取餐到回收共用，已入座的学生仍须沿原路退席。
        // 与主通勤者使用相同的占用判断，防止在退席前插入反向队伍。
        if(room.eastMeal&&!room.eastMeal.done||room.commuter?.meal&&!room.commuter.meal.done)continue;
        const point=a.meal.position||new THREE.Vector3(.46,0,9.34);
        if(!room.interiorNpcs.some(n=>n.inst.root.visible&&n.inst.root.position.distanceToSquared(point)<1))
          {materialize(a);a.detachMeal=followDiner(room,a);if(a.meal.mounted)visitors++;}
      }
      const visit=a.visit;
      if(!visit||visit.id!==room.activeId||visit.finished)continue;
      if(!visit.mounted){
        visit.counted=false;
        if(visit.reader){
          // 室内全程沿用同一个学生实例。
          // 共用楼梯和阅览桌，入口被占时先在上一段等候。
          const near=visit.id==='library5'?[11,9.45]:visit.id==='stairs'?
            (visit.returning?[4.25,4.65]:[-3.25,4.65]):(visit.returning?[11,9.45]:[room.exitDoor.x,room.exitDoor.z-.65]);
          if(i&&room.interiorNpcs.some(n=>n.inst.root.visible&&Math.hypot(n.inst.root.position.x-near[0],n.inst.root.position.z-near[1])<.8))continue;
          materialize(a);mountReader(room,a);
        }
        else {
          const door=room.exitDoor;
          if(i&&door&&room.interiorNpcs.some(n=>n.inst.root.visible&&Math.hypot(n.inst.root.position.x-door.x,n.inst.root.position.z-door.z+.65)<.86))continue;
          materialize(a);mountVisitor(room,a,i);
        }
      }
      if(visit.mounted&&!visit.counted){visitors++;visit.counted=true;}
      visit.tick?.(dt);
    }
  }
  function leaveRoom(){
    diningHere=false;
    for(const a of actors){a.visit?.release?.();a.detachMeal?.();a.detachMeal=null;}
  }
  // 只在门洞渲染期间借用原模型，防止预览室内缓存多存一名学生。
  function previewDiner(room){
    const {inst,meal}=actors[0];
    if(!meal?.position||meal.done||meal.mounted||meal.position.z<6.4)return;
    const root=inst.root,parent=root.parent,p=root.position.clone(),yaw=root.rotation.y;
    room.add(root);root.visible=true;
    root.position.copy(meal.position);root.rotation.y=meal.yaw;
    return ()=>{
      parent.add(root);root.visible=false;
      root.position.copy(p);root.rotation.y=yaw;
    };
  }
  function locate(id){
    const p=plan?.students[id];
    if(!p)return null;
    const a=actors.find(n=>n.profile===p);
    if(!a)return {id,room:p.activeStop,position:p.location,goal:p.destination,remaining:p.remaining,blocked:!!p.trip?.failed};
    const pos=a.inst.root.position;
    return {id,room:a.visit?.id||a.inside,goal:p.plannedStop,blocked:!!a.failed,reason:a.failed?a.reason:null,stage:a.transfer?'door':a.meal?'meal':a.inside?'inside':a.path?'walk':'wait',
      position:a.inside&&!a.visit?.mounted&&!a.meal?.mounted?null:{x:pos.x,z:pos.z},visible:a.inst.root.visible};
  }
  return {actors,update,syncRoom,leaveRoom,previewDiner,ledger,locate};
}

// 跨区后按实际落点检查占用，包括首个通勤者和离屏恢复的行程。
// 只在首次出现前等待，已在场的人仍然通过寻路让行。
function landingOccupied(room,inst){
  const p=inst.root.position,player=room.playerPos;
  return !!(player&&Math.abs(player.y-p.y)<1.5&&Math.hypot(player.x-p.x,player.z-p.z)<1.05)||
    room.interiorNpcs.some(n=>n.inst!==inst&&n.inst.root.visible&&n.inst.root.position.distanceToSquared(p)<.75**2);
}

// 首位通勤学生沿大厅、四段折返梯、五层阅览桌往返。分区卸载只保存坐标，不复制骨架。
function mountReader(room,actor){
  const {visit:v,inst}=actor,{root}=inst, p=root.position;
  const parent=root.parent, outside=p.clone(),yaw=root.rotation.y;
  const entry={inst},stairs=v.id==='stairs',upper=v.id==='library5';
  const ground=(x,z)=>room.physics.getInteriorFloorY(x,z);
  const lowerDoor=stairs?[-3.25,4.65]:[room.exitDoor.x,room.exitDoor.z-.65];
  const stairDoor=stairs?[4.25,4.65]:[11,9.45];
  const pack=inst.backpack,strap=pack?.parent;
  const start=upper&&v.returning&&v.desk? v.desk : upper||v.returning?stairDoor:lowerDoor;
  p.set(start[0],0,start[1]);p.y=ground(p.x,p.z);
  root.rotation.y=start[2]??0;
  room.root.add(root);room.interiorNpcs.push(entry);
  root.visible=v.mounted=true;
  if(inst.umbrella)inst.umbrella.visible=false;
  let seat,route=[],index=0;
  function releaseSeat(){
    inst.reaching=null;
    if(seat){
      seat.reserved=false;
      if(seat.chair)seat.chair.position.z=0;
    }
    if(pack&&pack.parent!==strap){
      strap.add(pack);pack.position.set(0,0,0);pack.quaternion.identity();pack.scale.setScalar(1);
    }
    if(inst.studyKit)inst.studyKit.visible=false;
    inst.propMode=null;
    if(inst.footShadow)inst.footShadow.visible=true;
    seat=null;
  }
  let target,stalled=0,routeLength=0,priorFraction=0;
  function remaining(){
    let length=0,x=p.x,z=p.z;
    for(let i=index;i<route.length;i++){
      const [u,v]=route[i];
      length+=Math.hypot(u-x,v-z);x=u;z=v;
    }
    return length;
  }
  function progress(){
    return routeLength ? THREE.MathUtils.clamp(1-(1-priorFraction)*remaining()/routeLength,0,1) : (seat&&v.sit?1:0);
  }
  function plan(){
    index=0;stalled=0;routeLength=priorFraction=0;
    if(upper&&!v.returning){
      const available=s=>s.study&&!s.reserved&&s.yaw===0&&s.z>6&&
        ![room.playerPos,...room.interiorNpcs.filter(n=>n!==entry).map(n=>n.inst.root.position)]
          .some(q=>q&&Math.hypot(q.x-s.x,q.z-s.z)<.66);
      seat=room.seats.find(s=>s.x===v.desk?.[0]&&available(s))??room.seats.find(available);
      if(!seat){route=[];return;}
      seat.reserved=true;
      v.desk=[seat.x,seat.z+.64,seat.yaw];
    }
    const goal=target=seat?[seat.x,seat.z+.64]:upper||!v.returning?stairDoor:lowerDoor;
    if(stairs){route=stairRoute(p,v.returning,true);routeLength=remaining();return;}
    route=upper?room.map.detour(p,goal,[],room.physics.mobileSeats):room.map.path(p.x,p.z,room.map.field(...goal));
    if(route.length)route.push(goal);
    routeLength=remaining();
  }
  plan();
  // 按路径弧长定位，避免直接插值穿过楼梯分隔墙。
  if(route.length&&v.elapsed>0){
    const fraction=Math.min(1,v.elapsed/duration[v.id]);
    const lengths=route.map(([x,z],i)=>Math.hypot(x-(i?route[i-1][0]:p.x),z-(i?route[i-1][1]:p.z)));
    let left=lengths.reduce((sum,l)=>sum+l,0)*fraction;
    while(index<route.length){
      const [x,z]=route[index],l=lengths[index];
      if(l>left+.00001){p.x+=(x-p.x)*left/l;p.z+=(z-p.z)*left/l;break;}
      p.x=x;p.z=z;left-=l;index++;
    }
    p.y=ground(p.x,p.z);
  }
  root.visible=!landingOccupied(room,inst);
  v.release=()=>{
    v.saved=null;v.mounted=false;
    // 与重新挂载的弧长定位互逆，停在长走廊中间时也保留行程。
    v.elapsed=duration[v.id]*progress();
    room.interiorNpcs.splice(room.interiorNpcs.indexOf(entry),1);
    releaseSeat();parent.add(root);root.visible=false;p.copy(outside);root.rotation.y=yaw;
    v.tick=v.release=null;
  };
  entry.floor=stairs?ground:null;
  v.tick=dt=>{
    if(!root.visible){
      if(landingOccupied(room,inst))return;
      root.visible=true;
    }
    dt=Math.min(dt,.05);
    if(v.leaving&&!v.returning&&!v.sit){v.returning=true;releaseSeat();plan();}
    if(!route.length){
      inst.setState('Idle',.2);
      if((v.retry=(v.retry??0)-dt)<=0){releaseSeat();plan();v.retry=1;}
      return;
    }
    if(index>=route.length){
      if(seat){
        v.sit=THREE.MathUtils.clamp((v.sit||0)+(v.leaving?-dt:dt),0,2);
        const t=THREE.MathUtils.smoothstep(v.sit,.28,1.12);
        steer(root,seat.yaw,dt);
        const pull=THREE.MathUtils.smoothstep(v.sit,0,.35)*(1-THREE.MathUtils.smoothstep(v.sit,.66,1.18));
        if(seat.chair)seat.chair.position.z=.19*pull;
        p.z=seat.z+.64*(1-t)+.19*t*pull;
        const grip=THREE.MathUtils.smoothstep(v.sit,0,.14)*(1-THREE.MathUtils.smoothstep(v.sit,.65,1.05));
        inst.reaching=grip?{grip,chair:seat.chair?seat.z+.22+.19*pull-p.z:null,pack}:null;
        if(pack){
          if(pack.parent===strap)root.attach(pack);
          const drop=THREE.MathUtils.smoothstep(v.sit,.08,.86);
          pack.position.set(-.44*drop-.18*Math.sin(drop*Math.PI),1.3-.99*drop,.16+.12*Math.sin(drop*Math.PI));
          pack.rotation.set(-.11,Math.PI*(1-drop),-.09*drop);
        }
        inst.setState(t>.45?'Sit':'Idle',.31);
        if(inst.footShadow)inst.footShadow.visible=t<.45;
        if(v.sit>1.28&&inst.deskSeat!==seat)studyDesk(inst,seat,actor.studentId==='commuter-0'||!actor.profile?'laptop':actor.profile.id%3===0?'phone':'book');
        if(inst.studyKit){
          inst.studyKit.visible=v.sit>1.28;
          inst.propMode=inst.studyKit.visible?'sit_study':null;
          if(inst.lid)inst.lid.userData.opening=v.sit<2;
          if(inst.lid)inst.lid.rotation.x=THREE.MathUtils.lerp(1.48,-.24,THREE.MathUtils.smoothstep(v.sit,1.28,2));
        }
        return;
      }
      v.release();v.saved=null;v.elapsed=0;
      if(stairs)v.id=v.returning?'library':'library5';
      else if(upper||!v.returning)v.id='stairs';
      else v.finished=true;
      return;
    }
    const [x,z]=route[index],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    const blocked=q=>q&&Math.abs(q.y-p.y)<1&&Math.hypot(q.x-p.x,q.z-p.z)<.71&&dx*(q.x-p.x)+dz*(q.z-p.z)>.001;
    const obstruction=room.interiorNpcs.some(n=>n!==entry&&n.inst.root.visible&&blocked(n.inst.root.position));
    if(blocked(room.playerPos)||obstruction){
      stalled+=dt;entry.speed=0;entry.credit=0;
      // 台阶上保持本侧，不用平面网格横切到另一跑。
      if(!stairs&&stalled>=.6){
        const people=[room.playerPos,...room.interiorNpcs.filter(n=>n!==entry&&n.inst.root.visible).map(n=>n.inst.root.position)];
        const next=room.map.detour(p,target,people,room.physics.mobileSeats||[]);
        if(next.length){
          priorFraction=progress();
          route=next;route.push(target);index=0;routeLength=remaining();
        }
        stalled=0;
      }
      inst.setState('Idle',.18);return;
    }
    stalled=0;
    // 从排队静止状态平滑起步，同行者沿同一跑保持距离。
    entry.speed=THREE.MathUtils.damp(entry.speed??1,1,8,dt);
    // 细分台阶末端的未用位移带至下一步，避免不同帧率下持续损失步长。
    const pace=(stairs?.96:1.29)*entry.speed;
    const budget=dt*pace+(stairs?entry.credit||0:0),step=Math.min(d,budget);
    entry.credit=stairs?Math.min(dt*pace,budget-step):0;
    if(d>.001){
      steer(root,Math.atan2(-dx,-dz),dt);
      p.x+=step*dx/d;p.z+=step*dz/d;
      p.y=THREE.MathUtils.damp(p.y,ground(p.x,p.z),22,dt);
      inst.setState('Walk',.18,pace/1.5);
    }
    if(step>=d-.001)index++;
  };
}

// 普通通勤者沿室内碰撞网格到达对应功能区，课表改变后从原门离开。
const destinations={
  gym:[[5,4],[8,4],[5,-4]],library:[[-.65,4.4],[.65,-6],[.65,5.6]],
  dorm:[[-4,1.5],[-3.2,3.3],[5,1.8]],canteen:[[-.8,6.7],[.8,-5.6],[-.8,-5.6]],
  classroom:[[-8.6,3.6],[-7.6,-5],[-8.8,2]]
};
// 保存纯坐标路径，离开缓存房间后不再引用场景或骨架。
export function advanceVisitor(v,dt){
  const m=v.motion;
  if(v.leaving&&!m.back){
    m.route=m.history.reverse();m.back=true;
  }
  let distance=dt*1.25;
  while(m.route.length&&distance>0){
    const [x,z]=m.route[0],p=v.saved;
    const dx=x-p[0],dz=z-p[1],d=Math.hypot(dx,dz);
    if(d>.001)p[2]=Math.atan2(-dx,-dz);
    if(d>distance){p[0]+=dx*distance/d;p[1]+=dz*distance/d;break;}
    p[0]=x;p[1]=z;distance-=d;
    if(!m.back)m.history.push([x,z]);
    m.route.shift();
  }
  if(m.back&&!m.route.length)v.finished=true;
}
export function mountVisitor(room,actor,i){
  const {inst,visit}=actor,{root}=inst,door=room.exitDoor;
  const entry={inst,lookDown:false},parent=root.parent;
  const outside=root.position.clone(),yaw=root.rotation.y;
  const start=[door.x+.56*Math.sin(door.yaw),door.z+.56*Math.cos(door.yaw)];
  const p=root.position;
  // 同一房内按可达格分配停留点，避免多人争抢同一访客位。
  const targets=destinations[visit.id],base=targets[i%targets.length];
  let area=visit.area||base;
  if(!visit.area){
    const occupied=room.interiorNpcs.map(n=>n.goal||[n.inst.root.position.x,n.inst.root.position.z]);
    const free=([u,v])=>occupied.every(([x,z])=>Math.hypot(x-u,z-v)>1);
    if(!free(base))for(const [u,v] of targets){
      const candidates=[[u,v],[u+1.25,v],[u-1.25,v],[u,v+1.25],[u,v-1.25]];
      const available=candidates.find(g=>{
        if(!free(g))return false;
        const last=room.map.path(...start,room.map.field(...g)).at(-1);
        return last&&Math.hypot(last[0]-g[0],last[1]-g[1])<.25;
      });
      if(available){area=available;break;}
    }
    visit.area=area;
  }
  // 教学楼仅从后排外侧接近，不在桌板中穿行。预约随退场或房间卸载释放。
  let chair=null;
  if(visit.id==='classroom'&&!visit.leaving&&room.seats){
    const free=s=>s.name==='听课座位'&&s.z>5&&!s.reserved&&
      ![room.playerPos,...room.interiorNpcs.map(n=>n.inst.root.position)].some(q=>q&&Math.hypot(q.x-s.x,q.z-s.z)<.86);
    const options=room.seats.filter(free).sort((a,b)=>Math.abs(a.x-(visit.chairX??0))-Math.abs(b.x-(visit.chairX??0)));
    for(const s of options){
      const target=[s.x,s.z+.6],end=room.map.path(...start,room.map.field(...target)).at(-1);
      if(!end||Math.hypot(end[0]-target[0],end[1]-target[1])>.19)continue;
      chair=s;chair.reserved=true;visit.chairX=s.x;area=target;break;
    }
  }
  function vacate(){
    if(chair)chair.reserved=false;
    chair=null;visit.sitting=0;entry.lookDown=false;
    if(inst.footShadow)inst.footShadow.visible=true;
  }
  // 体育馆仅在场地空闲时运球，击地事件驱动位置音效。
  let ball;
  if(visit.id==='gym'&&i%3===1&&room._getBasketballTex){
    ball=new THREE.Mesh(new THREE.SphereGeometry(.12,14,10),new THREE.MeshStandardMaterial({map:room._getBasketballTex(),roughness:.72}));
    entry.dribble=ball;ball.visible=false;room.root.add(ball);
  }
  entry.goal=area;
  const [x,z]=visit.saved||start;
  const path=out=>room.map.path(p.x,p.z,room.map.field(...(out?start:area)));
  p.set(x,0,z);
  let exiting=visit.leaving,route=path(exiting),j=0,aside=null;
  entry.order=i;
  if(visit.elapsed&&!exiting){
    visit.saved=[x,z,door.yaw+Math.PI];
    visit.motion={route:route.slice(),history:[start]};
    advanceVisitor(visit,visit.elapsed);
    p.set(visit.saved[0],0,visit.saved[1]);
    route=visit.motion.route;
    visit.elapsed=0;
  }
  root.rotation.y=visit.saved?.[2]??door.yaw+Math.PI;
  room.root.add(root);
  room.interiorNpcs.push(entry);
  visit.mounted=true;
  // 房间重新挂载时，两位访客可能在相同的入口格。先到者离开后第二人才显现。
  const taken=()=>landingOccupied(room,inst);
  root.visible=!taken();
  if(inst.umbrella)inst.umbrella.visible=false;
  visit.release=()=>{
    if(chair&&visit.sitting){p.x=area[0];p.z=area[1];}
    if(ball){ball.removeFromParent();ball.geometry.dispose();ball.material.dispose();}
    vacate();
    visit.saved=[p.x,p.z,root.rotation.y];
    const back=path(true);
    visit.motion={route:aside?path(exiting):route.slice(j),history:[...back.slice().reverse(),[p.x,p.z]],back:exiting};
    visit.mounted=false;
    room.interiorNpcs.splice(room.interiorNpcs.indexOf(entry),1);
    parent.add(root);
    p.copy(outside);root.rotation.y=yaw;root.visible=false;
    visit.release=visit.tick=null;
  };
  // 停留点紧贴窄道时，已到达的访客也能让出转弯空间，再回到原停留点。
  entry.clearFor=peer=>{
    if(chair||exiting||aside||j<route.length)return;
    const q=peer.inst.root.position;
    const people=[room.playerPos,...room.interiorNpcs.filter(n=>n!==entry&&n.inst.root.visible).map(n=>n.inst.root.position)];
    const retreat=room.map.pullAside(p,q.x-p.x,q.z-p.z,people,room.physics.mobileSeats||[]);
    if(!retreat.length)return;
    aside={peer,resting:true,time:0};
    route=retreat;j=0;
  };
  visit.tick=dt=>{
    if(ball)ball.visible=false;
    if(!root.visible){
      if(taken())return;
      root.visible=true;
    }
    if(chair&&j>=route.length&&!aside&&!exiting&&(!visit.leaving||visit.sitting)){
      const blocked=room.playerPos&&Math.hypot(room.playerPos.x-chair.x,room.playerPos.z-chair.z)<.77;
      if(!visit.sitting&&blocked){vacate();area=base;entry.goal=area;route=path(false);j=0;return;}
      visit.sitting=THREE.MathUtils.clamp((visit.sitting||0)+(visit.leaving?-dt:dt),0,1.6);
      const t=THREE.MathUtils.smootherstep(visit.sitting,.38,1.45);
      steer(root,chair.yaw,dt);
      p.x=THREE.MathUtils.damp(p.x,chair.x,10,dt);p.z=chair.z+.6*(1-t);
      inst.setState(t>.43?'Sit':'Idle',.28);
      entry.lookDown=t>.97&&Math.sin(inst.mixer.time*.53+i)>.38;
      if(inst.footShadow)inst.footShadow.visible=t<.43;
      if(visit.sitting)return;
      vacate();
    }
    if(exiting!==!!visit.leaving){exiting=!!visit.leaving;if(exiting)vacate();route=path(exiting);j=0;aside=null;}
    entry.dx=entry.dz=0;
    if(aside&&j>=route.length){
      const q=aside.peer.inst.root.position;
      const along=aside.resting?0:(q.x-p.x)*aside.ux+(q.z-p.z)*aside.uz;
      const wait=aside.resting?p.distanceToSquared(q)<2.1**2:along>-.85&&along<4;
      if(room.interiorNpcs.includes(aside.peer)&&wait&&aside.time<4){
        aside.time+=dt;inst.setState('Idle',.18);return;
      }
      aside=null;route=path(exiting);j=0;
    }
    if(j>=route.length){
      inst.setState('Idle',.22);
      if(!exiting){
        visit.dwell=(visit.dwell||0)+dt;
        // 到达后先观察室内活动，再自然转向经过的同伴，避免一直对着墙。
        const friend=room.interiorNpcs.find(n=>n!==entry&&n.inst.root.visible&&
          n.inst.root.position.distanceToSquared(p)<2.65**2);
        const cycle=(visit.dwell+i*2.31)%12;
        const chatting=friend&&cycle<3.6;
        if(ball&&!chatting&&cycle<10&&(!room.playerPos||p.distanceToSquared(room.playerPos)>2.25)){
          const yaw=root.rotation.y,beat=visit.dwell*1.55;
          const height=Math.abs(Math.sin(Math.PI*beat));
          ball.visible=true;
          ball.position.set(p.x-.38*Math.cos(yaw)-.28*Math.sin(yaw),.12+.81*height,p.z+.38*Math.sin(yaw)-.28*Math.cos(yaw));
          ball.rotation.x=beat;
          if(Math.floor(beat)>Math.floor(beat-dt*1.55))entry.bounce=true;
        }
        entry.lookDown=!chatting&&visit.id==='dorm'&&cycle>6;
        const focus=chatting?friend.inst.root.position:visit.id==='gym'?{x:3*Math.sin(visit.dwell),z:-2}:{x:0,z:0};
        if(Math.hypot(p.x-focus.x,p.z-focus.z)>.4)
          steer(root,Math.atan2(p.x-focus.x,p.z-focus.z),dt*.26);
      }
      if(exiting&&Math.hypot(p.x-start[0],p.z-start[1])<.48){
        visit.finished=true;visit.release();
      }
      return;
    }
    const [u,v]=route[j],dx=u-p.x,dz=v-p.z,d=Math.hypot(dx,dz);
    if(!aside&&d>.001){entry.dx=dx/d;entry.dz=dz/d;}

    const blocked=q=>q&&Math.abs((q.y??0)-p.y)<1&&Math.hypot(q.x-p.x,q.z-p.z)<.78&&(q.x-p.x)*dx+(q.z-p.z)*dz>.001;
    const other=room.interiorNpcs.find(n=>n!==entry&&n.inst.root.visible&&blocked(n.inst.root.position));
    if(blocked(room.playerPos)||other){
      visit.pace=0;
      visit.wait=(visit.wait||0)+dt;
      if(visit.wait>.7+.18*(i%3)){
        const people=[room.playerPos,...room.interiorNpcs.filter(n=>n!==entry&&n.inst.root.visible).map(n=>n.inst.root.position)];
        const detour=room.map.detour(p,exiting?start:area,people,room.physics.mobileSeats||[]);
        if(detour.length){route=detour;j=0;aside=null;}
        else if(!aside&&other?.clearFor&&!other.dx&&!other.dz)other.clearFor(entry);
        else if(!aside&&other&&(i>other.order||entry.defer===other)&&entry.dx*other.dx+entry.dz*other.dz<-.65){
          const retreat=room.map.pullAside(p,dx,dz,people,room.physics.mobileSeats||[]);
          if(!retreat.length)other.defer=entry;
          else{
            entry.defer=null;
            aside={peer:other,ux:entry.dx,uz:entry.dz,time:0};
            route=retreat;j=0;
          }
        }
        visit.wait=0;
      }
      inst.setState('Idle',.16);return;
    }
    entry.defer=null;visit.wait=0;
    visit.pace=THREE.MathUtils.damp(visit.pace??0,1,8,dt);
    const step=Math.min(d,dt*1.25*visit.pace);
    if(d>.001){
      steer(root,Math.atan2(-dx,-dz),dt);
      p.x+=dx*step/d;p.z+=dz*step/d;
      inst.setState('Walk',.17,.81*Math.max(.28,visit.pace));
    }
    if(d<=step+.001)j++;
  };
}

// 与室外共用同一骨骼、服装和背包。离开房间时保存进度，避免把人物写入预览缓存。
export function followDiner(room,actor=room.commuter){
  const meal=actor?.meal;
  if(!meal||meal.done||meal.mounted)return;
  if(room.eastMeal&&!room.eastMeal.done)return;
  room.eastMeal=meal;
  meal.mounted=true;meal.offscreen=null;
  const {inst}=actor, root=inst.root, parent=root.parent;
  const outside=root.position.clone(), yaw=root.rotation.y;
  const entry={inst,lookDown:false};
  room.interiorNpcs.push(entry);
  room.root.add(root);
  if(inst.umbrella)inst.umbrella.visible=false;
  root.position.copy(meal.position||new THREE.Vector3(.46,0,9.34));
  root.visible=!landingOccupied(room,inst);
  root.rotation.y=meal.yaw??0;
  const tray=new THREE.Group();
  const base=new THREE.Mesh(new THREE.BoxGeometry(.43,.025,.29),new THREE.MeshStandardMaterial({color:'#719399'}));
  const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.09,.065,.08,12),new THREE.MeshStandardMaterial({color:'#fff8dc'}));
  bowl.position.y=.055;
  tray.add(base,bowl);room.root.add(tray);tray.visible=false;
  const route=mealPath(meal);
  let bypass=[],cursor=0;
  meal.index??=0;meal.time??=0;
  let seat;
  function release(){
    if(seat)seat.reserved=false;
    seat=null;
  }
  function tick(dt){
    if(meal.done)return;
    if(!root.visible){
      if(landingOccupied(room,inst))return;
      root.visible=true;
    }
    const i=meal.index,p=root.position;
    if(i>=4&&i<=7&&!seat){
      // 两张餐桌共用同一条过道。避开访客常用位，优先恢复离场前的座位。
      for(const target of [meal.seatX??actor.preferredSeat??3.42,7.78,9.02,3.42]){
        seat=room.seats.find(s=>Math.abs(s.z-5.58)<.01&&Math.abs(s.x-target)<.01&&!s.reserved&&
          (!room.playerPos||Math.hypot(room.playerPos.x-s.x,room.playerPos.z-s.z)>.8)&&
          !room.interiorNpcs.some(n=>n!==entry&&Math.hypot(n.inst.root.position.x-s.x,n.inst.root.position.z-s.z)<.6));
        if(seat)break;
      }
      if(!seat){inst.setState('Idle');return;}
      actor.preferredSeat=meal.seatX=seat.x;
      for(const j of [5,6,7])route[j][0]=seat.x;
      seat.reserved=true;
    }
    const entering=i===0&&p.z>8.765;
    const goal=entering?[.62,8.74]:route[i];
    while(cursor<bypass.length&&Math.hypot(bypass[cursor][0]-p.x,bypass[cursor][1]-p.z)<.025)cursor++;
    const waypoint=bypass[cursor];
    const [x,z]=waypoint||goal,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    // 端盘留出前臂空间。短暂交会先让行，持续阻塞才搜索，不能跳过取餐和回收点。
    const carrying=i>=3&&i<=9;
    const ahead=q=>q&&Math.abs((q.y??0)-p.y)<1&&Math.hypot(q.x-p.x,q.z-p.z)<(carrying?.94:.81)
      &&dx*(q.x-p.x)+dz*(q.z-p.z)>.001;
    const obstruction=ahead(room.playerPos)||room.interiorNpcs.some(n=>n!==entry&&n.inst.root.visible&&ahead(n.inst.root.position));
    meal.blocked=obstruction?(meal.blocked||0)+dt:0;
    if(meal.blocked>=.55&&!entering&&i!==6){
      const people=[room.playerPos,...room.interiorNpcs.filter(n=>n!==entry&&n.inst.root.visible).map(n=>n.inst.root.position)];
      const next=room.map.detour(p,goal,people,room.physics.mobileSeats||[],carrying?1.02:.89);
      if(next.length){bypass=next;cursor=0;}
      else if(i===8){
        // 回收前拐点被人占住时可绕过该路点，但仍须到达回收台并完成放盘。
        const alternate=room.map.detour(p,route[9],people,room.physics.mobileSeats||[],.97);
        if(alternate.length){
          bypass=alternate;cursor=0;meal.index=9;meal.time=0;
          meal.blocked=0;inst.setState('Idle',.16);return;
        }
      }
      meal.blocked=0;
    }
    const walk=d>.02&&!obstruction;
    const seated=i===6&&!waypoint&&d<=.02;
    if(walk){
      steer(root,Math.atan2(-dx,-dz),dt);
      const step=Math.min(1,dt*(carrying?1.08:1.26)/d);
      p.x+=dx*step;p.z+=dz*step;
    }else if(!waypoint&&d<=.02){
      meal.time+=dt;
      if(i===2||i===6||i===9)steer(root,i===9?Math.PI:0,dt);
    }
    inst.setState(seated&&meal.time<16.5?'Sit':walk?'Walk':'Idle',.32,walk?.81:1);
    if(inst.footShadow)inst.footShadow.visible=!seated;
    tray.visible=i>2&&i<9||i===2&&meal.time>2.3||i===9&&meal.time<1;
    if(tray.visible){
      const weight=seated?THREE.MathUtils.smoothstep(Math.min(meal.time,17-meal.time),0,.7):0;
      const reach=.39+.13*weight;
      tray.rotation.y=root.rotation.y;
      const deposit=i===9?THREE.MathUtils.smoothstep(meal.time,.18,.94):0;
      tray.position.set(p.x-reach*Math.sin(root.rotation.y),1.02-.212*weight,p.z-reach*Math.cos(root.rotation.y));
      tray.position.x+=(9.36-tray.position.x)*deposit;
      tray.position.z+=(8.34-tray.position.z)*deposit;
      carryPose(inst,tray.position,'tray',seated,seated?meal.time:0);
    }
    if(!waypoint&&!entering&&d<=.02&&meal.time>dwell(i)){
      if(i===7)release();
      if(i===9)meal.returned=true;
      meal.time=0;meal.index++;
      if(meal.index===route.length){meal.done=true;root.visible=false;}
    }
  }
  room.interiorAnimators.push(tick);
  return ()=>{
    release();
    if(room.eastMeal===meal)room.eastMeal=null;
    meal.mounted=false;
    meal.position=root.position.clone();meal.yaw=root.rotation.y;
    room.interiorAnimators.splice(room.interiorAnimators.indexOf(tick),1);
    room.interiorNpcs.splice(room.interiorNpcs.indexOf(entry),1);
    tray.removeFromParent();
    for(const m of tray.children){m.geometry.dispose();m.material.dispose();}
    parent.add(root);root.position.copy(outside);root.rotation.y=yaw;root.visible=false;
    if(inst.footShadow)inst.footShadow.visible=true;
  };
}

// 两桌之间保留双向通道，依次到窗口停留，后方等前一人让开。
export function mealLine(room){
  const line=[];
  const steel=new THREE.MeshStandardMaterial({color:'#b3c3bf',metalness:.36});
  room._box(1.36,.93,.72,-5,.465,7.46,steel,true);
  for(let i=0;i<4;i++)room._box(.5,.042,.33,-5,.95+i*.044,7.46,steel);
  const returnSign=new THREE.Mesh(new THREE.PlaneGeometry(1.32,.35),new THREE.MeshBasicMaterial({
    map:makeSignTexture('餐盘回收',{w:320,h:80,fontSize:42,bg:'#17554c',fg:'#f8f2dc'})
  }));
  returnSign.position.set(-5,.65,7.09);returnSign.rotation.y=Math.PI;
  room.root.add(returnSign);
  for(let i=0;i<3;i++){
    const inst=room._spawnInteriorNpc({x:-6.17,z:-5.95+i*1.08,variant:i===1?'female':'male',
      topTint:['#9caabd','#eed8c2','#aac5bc'][i]});
    if(!inst)continue;
    const tray=new THREE.Group();
    const base=new THREE.Mesh(new THREE.BoxGeometry(.43,.025,.29),new THREE.MeshStandardMaterial({color:'#94abb4'}));
    const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.09,.065,.08,12),new THREE.MeshStandardMaterial({color:'#fff8dc'}));
    bowl.position.y=.055;tray.add(base,bowl);tray.visible=false;
    room.root.add(tray);
    inst.queued=true;
    const seat=room.seats.find(s=>Math.abs(s.x+3.42)<.02&&Math.abs(s.z-(5.58-4*i))<.02);
    const aisle=seat.z+1.01;
    const route=[[-6.17,-6.35],[-5.02,-6.35],[-5.02,aisle],[seat.x,aisle],
      [seat.x,seat.z],[seat.x,aisle],[-5.02,aisle],[-5.02,6.52],[-6.17,6.52]];
    line.push({inst,tray,seat,preferred:seat,route,next:0,hold:0});
  }
  room.interiorAnimators.push(dt=>{
    for(const a of line){
      const {inst,tray,route}=a,p=inst.root.position;
      const free=s=>!s.reserved&&(!room.playerPos||Math.hypot(room.playerPos.x-s.x,room.playerPos.z-s.z)>.76)
        && !room.interiorNpcs.some(n=>n.inst!==inst&&Math.hypot(n.inst.root.position.x-s.x,n.inst.root.position.z-s.z)<.55);
      // 在窗口确认可用座位再取餐，满座时保持队列，不端着餐盘堵在桌边。
      const [x,z]=route[a.next];
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
      const ahead=q=>q&&Math.hypot(q.x-p.x,q.z-p.z)<.96&&dx*(q.x-p.x)+dz*(q.z-p.z)>.001;
      const blocked=ahead(room.playerPos)||room.interiorNpcs.some(n=>n.inst!==inst&&ahead(n.inst.root.position));
      if(a.next===0&&d<.045&&!a.ownsSeat){
        const target=dinerSeat(room.seats,a.preferred,free);
        inst.waitingForSeat=!target;
        if(!target){
          steer(inst.root,0,dt);
          inst.setState('Idle',.2);
          continue;
        }
        a.service=mealRush(room.hour??10.2)?3.3:4.1;
        a.seat=target;
        target.reserved=true;
        a.ownsSeat=true;
        for(const i of [2,3,5,6])route[i][1]=target.z+1.01;
        for(const i of [3,4,5])route[i][0]=target.x;
        route[4][1]=target.z;
      }
      const seat=a.seat;
      const sitting=a.next===4&&d<.045;
      if(sitting){
        a.hold+=dt;
        const t=a.hold;
        const weight=THREE.MathUtils.smoothstep(Math.min(t,13-t),0,.68);
        steer(inst.root,seat.yaw,dt);
        inst.setState(t<12.62?'Sit':'Idle',.38);
        if(inst.footShadow)inst.footShadow.visible=weight<.5;
        tray.position.set(seat.x,1.02-.212*weight,seat.z-.39-.13*weight);
        tray.rotation.y=0;
        carryPose(inst,tray.position,'tray',true,t>.68&&t<12?t-.68:0);
        if(t>=13){a.hold=0;a.next=5;inst.meals=(inst.meals||0)+1;}
        continue;
      }
      if(d<.045){
        if(a.next===0||a.next===7)steer(inst.root,a.next===0?0:Math.PI,dt);
        a.hold+=dt;
        const service=a.service;
        if(a.next===0&&a.hold>service-.85)tray.visible=true;
        if(a.next===5&&a.ownsSeat){seat.reserved=false;a.ownsSeat=false;}
        if(a.next===7&&a.hold>1.13)tray.visible=false;
        if(a.hold>(a.next===0?service:a.next===7?1.3:.12)){
          a.next=(a.next+1)%route.length;a.hold=0;
        }
      }else if(!blocked){
        const f=Math.min(1,dt*1.12/d);
        p.x+=dx*f;p.z+=dz*f;
        steer(inst.root,Math.atan2(-dx,-dz),dt);
      }
      const walk=d>.045&&!blocked;
      inst.setState(walk?'Walk':'Idle',.18,walk?.75:1);
      if(tray.visible){
        const yaw=inst.root.rotation.y;
        // 转向取餐台和回收台后再伸手。回收台最上层托盘顶面约 1.103 米。
        const pickup=a.next===0 ? 1-THREE.MathUtils.smoothstep(a.hold,a.service-.85,a.service-.12) : 0;
        const deposit=a.next===7 ? THREE.MathUtils.smoothstep(a.hold,.38,1.12) : 0;
        const reach=.39+.27*pickup+.37*deposit;
        tray.position.set(p.x-reach*Math.sin(yaw),1.02+.05*pickup+.096*deposit+.065*Math.sin(Math.PI*deposit),p.z-reach*Math.cos(yaw));
        tray.rotation.y=yaw;
        carryPose(inst,tray.position,'tray',false,0);
      }
    }
  });
}
