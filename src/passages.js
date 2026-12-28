import { annexes, libraryLevels } from './publicRooms.js';
import { Vector3, MathUtils } from 'three';

// 两侧法向均指向可行走区域。通过时保持相对朝向、横向偏移与步速。
export function createPassages({player,interiors,doors,propLib,switchZone,changeRoom}) {
  const portals=doors.map(d=>{
    const p=d.portal.getWorldPosition(new Vector3());
    const n=d.portal.getWorldDirection(new Vector3());
    return {x:p.x,z:p.z,y:p.y+.16,yaw:Math.atan2(n.x,n.z),id:d.id,door:d};
  });
  interiors.portalFrames=new Map(portals.map(p=>[p.id,p]));
  let loading=null,ready=false,retryAt=0;
  function preload(){
    if(ready || loading || performance.now()<retryAt)return loading;
    loading=propLib.preloadInterior().then(()=>{ready=true;},()=>{
      retryAt=performance.now()+5000;
      loading=null;
    });
    return loading;
  }
  function cross(from,to,offset,id){
    const {velX,velZ,avatarYaw,targetYaw,yaw,pitch,targetPitch}=player;
    const depth=(player.pos.x-from.x)*Math.sin(from.yaw)+(player.pos.z-from.z)*Math.cos(from.yaw);
    const landing=(door,lateral,dist)=>({
      x:door.x+Math.sin(door.yaw)*dist+Math.cos(door.yaw)*lateral,
      z:door.z+Math.cos(door.yaw)*dist-Math.sin(door.yaw)*lateral,
      yaw:door.yaw+Math.PI
    });
    switchZone(id,landing(from,offset,1.4));
    const dest=id?interiors.exitDoor:to;
    const turn=dest.yaw+Math.PI-from.yaw;
    const delta=Math.atan2(Math.sin(turn),Math.cos(turn));
    const c=Math.cos(delta), s=Math.sin(delta);
    // 保留跨越碰撞边界的步幅余量，预留墙厚与角色半径。
    const pos=landing(dest,-offset,MathUtils.clamp(1.39-depth,.63,.86));
    player.teleport(pos.x,pos.z,yaw+delta,undefined,pitch,true);
    player.avatarYaw=avatarYaw+delta;
    player.targetYaw=targetYaw+delta;
    player.targetPitch=targetPitch;
    player.velX=velX*c+velZ*s;
    player.velZ=velZ*c-velX*s;
    if(id){
      dest.open=1;
      dest.leaves[0].position.x=-1;
      dest.leaves[1].position.x=1;
    }else dest.door.open=1;
    player.portalBehind=dest;
    // 角色已越过碰撞边界，第三人称镜头仍需穿过原来的门洞。
    if((id||to.id)==='library' && player.mode==='third')
      player.walkThrough={from,dest,delta,entering:!!id,span:depth+MathUtils.clamp(1.39-depth,.63,.86)};
  }
  // 接近轿厢即可选层。未操作时保持原来的首层与五楼往返。
  const panel=globalThis.document?.getElementById('library-lift');
  const callButton=panel?.querySelector('#lift-call');
  const floorOf=id=>Number(id.slice(7))||1;
  let shown=null;
  callButton?.addEventListener('click',()=>{
    const lift=interiors.link,car=interiors.borrowFleet?.car;
    if(!lift||!car||car.guest||lift.elapsed)return;
    if(car.call)car.call=null;
    else car.request(lift.level,floorOf(lift.id));
    shown=null;
  });
  function select(id){
    const lift=interiors.link;
    if(interiors.borrowFleet?.car.guest||!lift||!libraryLevels.includes(id)||id===interiors.activeId||lift.elapsed>.42)return;
    if(interiors.borrowFleet?.car.call)interiors.borrowFleet.car.request(lift.level,floorOf(id));
    lift.id=id;lift.armed=true;
    shown=null;
  }
  if(panel){
    panel.addEventListener('click',e=>select(e.target.dataset.level));
    document.addEventListener('keydown',e=>{
      if(panel.hidden||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
      const key=e.code==='BracketRight'?1:e.code==='BracketLeft'?-1:0;
      if(!key)return;
      const options=libraryLevels.filter(id=>id!==interiors.activeId);
      select(options[(options.indexOf(interiors.link.id)+key+options.length)%options.length]);
    });
  }
  function update(dt){
    const lift=interiors.link;
    const car=interiors.borrowFleet?.car;
    if(car?.guest&&(!lift||lift.level!==car.guest.from))car.guest=null;
    const joined=car?.guest;
    const near=lift&&!player.photoMode&&!player.sittingBench&&Math.abs(player.pos.x+11)<2.65&&player.pos.z>4.65;
    if(car?.call&&(!near||car.call.from!==lift?.level))car.call=null;
    const call=car?.call;
    const floor=car?Math.round(car.level):0;
    if(panel){
      panel.hidden=!near;
      const key=near?[interiors.activeId,lift.id,lift.elapsed>.42,lift.armed,joined?.to,car?.inMotion,call?.ready,call?floor:0,!!car,!!lift.elapsed].join('/'):null;
      if(key&&key!==shown){
        const busy=!!joined||lift.elapsed>.42;
        if(callButton){
          callButton.hidden=!car||!!joined||!!lift.elapsed||!lift.armed;
          callButton.setAttribute('aria-pressed',String(!!call));
          callButton.textContent=call?'取消呼叫':'呼叫电梯';
        }
        for(const btn of panel.querySelectorAll('[data-level]')){
          btn.disabled=busy||btn.dataset.level===interiors.activeId;
          btn.setAttribute('aria-pressed',String(lift.armed&&btn.dataset.level===lift.id));
        }
        panel.querySelector('small').textContent=call?
          (call.ready?'电梯已到 · 请进梯前往 '+call.to+'F':'已呼叫 · 电梯在 '+floor+'F · 请留出通道'):joined?
          '与读者同乘 · 前往 '+joined.to+'F · '+(car.inMotion?'运行中':lift.rider?'请让出梯口':'候梯中'):busy?'电梯运行中':!lift.armed?'已到达 · 走出或重新选层':'点击或按 [ ] 选层 · 走进电梯出发';
      }
      shown=key;
    }
    player.portalBehind=null;

    if(player.autoTour || player.photoMode || player.sittingBench || player.driving ||
       player.ridingShuttle || player.shuttleTransfer){
      if(lift){
        lift.open=MathUtils.damp(lift.open,lift.rider?1:0,8,dt);
        lift.leaves.forEach((mesh,i)=>mesh.position.x=-11+(i?1:-1)*(.455+.9*lift.open));
      }
      return;
    }
    const inside=interiors.activeId;
    const door=inside?interiors.exitDoor:null;
    if(inside==='lab'||inside==='laundry'){
      const lab=inside==='lab';
      const depth=door.z-player.pos.z;
      door.open=MathUtils.damp(door.open,depth<2.7?1:0,9,dt);
      door.leaves.forEach((m,i)=>m.position.x=(i?1:-1)*door.open);
      if(depth<.78&&Math.abs(player.pos.x)<.8&&player.velZ>.08){
        changeRoom(lab?'classroom':'dorm');
        player.teleport(lab?2.1:5.95,lab?6.64:3.55,0,0,-.06);
      }
      return;
    }
    const lab=inside==='classroom';
    if((lab||inside==='dorm')&&Math.abs(player.pos.x-(lab?2.1:5.95))<(lab?.9:.5)&&player.pos.z>(lab?7.1:4.06)&&player.velZ>.08){
      const next=lab?'lab':'laundry';
      changeRoom(next,annexes[next].label);
      player.teleport(0,4.5,0,0,-.06);
      return;
    }
    if(inside==='stairs'){
      const {x,z}=player.pos;
      if(z>4.93 && Math.abs(x)>2.7 && player.velZ>.05){
        const id=x<0?'library':'library5';
        changeRoom(id,annexes[id]?.label);
        player.teleport(11,9.25,0,0,-.06);
      }
      return;
    }
    if((inside==='library'||inside==='library5')&&Math.abs(player.pos.x-11)<1.08&&player.pos.z>9.95&&player.velZ>.05){
      changeRoom('stairs',annexes.stairs.label);
      const upper=inside==='library5';
      player.teleport(upper?3.75:-3.75,4.38,0,undefined,upper?-.42:.12);
      return;
    }
    if(lift){
      const dx=player.pos.x+11,z=player.pos.z;
      const inCabin=Math.abs(dx)<1.37 && z>9.08;
      if(z<8.6)lift.armed=true;
      if(call&&!call.ready){
        lift.open=MathUtils.damp(lift.open,lift.rider?1:0,8,dt);
        lift.leaves.forEach((m,i)=>m.position.x=-11+(i?1:-1)*(.455+.9*lift.open));
        lift.showFloor(car.level<5?Math.round(car.level-1):Math.round(4+(car.level-5)/4));
        if(Math.abs(dx)<1.52&&z>6.48){
          const q=player.physics.movePlayer(0,-.05,6.48-z);
          player.pos.set(q.x,q.y,q.z);player.velZ=0;
        }
        return;
      }
      if(inCabin&&lift.armed&&!lift.elapsed&&!joined)
        car?.join(lift.level,Number(lift.id.slice(7))||1);
      const guest=car?.guest;
      if(guest){
        // 读者站在两侧，玩家在后排。靠站后保留朝向，不强制转头。
        if(guest.arrival){
          const level=guest.arrival,id=level===1?'library':'library'+level;
          const yaw=player.yaw,pitch=player.pitch;
          guest.arrival=0;guest.from=level;
          if(level===guest.to)car.guest=null;
          changeRoom(id,annexes[id]?.label);
          interiors.link.armed=false;
          if(car.guest)interiors.link.id=guest.to===1?'library':'library'+guest.to;
          player.teleport(-11,10.43,yaw,0,pitch);
          shown=null;
          return;
        }
        if(!car.inMotion&&!inCabin){
          car.guest=null;shown=null;
        }else{
          const d=1-Math.exp(-8*dt);
          const stand=player.physics.movePlayer((-11-player.pos.x)*d,-.05,(10.43-player.pos.z)*d);
          player.pos.set(stand.x,stand.y,stand.z);
          player.velX=player.velZ=0;
          lift.showFloor(car.level<5?Math.round(car.level-1):Math.round(4+(car.level-5)/4));
          lift.open=MathUtils.damp(lift.open,car.inMotion?0:1,8,dt);
          lift.leaves.forEach((mesh,i)=>mesh.position.x=-11+(i?1:-1)*(.455+.9*lift.open));
          return;
        }
      }
      lift.elapsed=inCabin&&lift.armed?lift.elapsed+dt:0;
      const progress=MathUtils.clamp((lift.elapsed-.68)/.72,0,1);
      const lamp=id=>id==='library'?0:libraryLevels.indexOf(id)+3;
      const current=Math.round(MathUtils.lerp(lamp(inside),lamp(lift.id),progress));
      const indicator=car?.aboard.length&&!lift.elapsed?car.level<5?Math.round(car.level-1):Math.round(4+(car.level-5)/4):current;
      lift.showFloor(indicator);
      const show=(lift.rider||Math.abs(dx)<2.3 && z>5.1) && lift.elapsed<.42;
      lift.open=MathUtils.damp(lift.open,show?1:0,8,dt);
      lift.leaves.forEach((mesh,i)=>mesh.position.x=-11+(i?1:-1)*(.455+.9*lift.open));
      if(lift.elapsed>1.42){
        changeRoom(lift.id,annexes[lift.id]?.label);
        interiors.link.armed=false;
        player.teleport(-11,9.65,0,0,-.04);
        return;
      }
    }
    if(inside==='dorm'&&Math.abs(player.pos.x-8)<.55&&player.pos.z< -4.02&&player.velZ<-.15){
      changeRoom('sampleDorm',annexes.sampleDorm.label);
      player.teleport(0,3.6,0,0,-.04);
      return;
    }
    if(inside==='sampleDorm'){
      door.open=MathUtils.damp(door.open,Math.hypot(player.pos.x,player.pos.z-4.8)<2.8?1:0,9,dt);
      door.leaves.forEach((mesh,i)=>mesh.position.x=(i?1:-1)*door.open);
      if(Math.abs(player.pos.x)<.7&&player.pos.z>4.02&&player.velZ>.15){
        changeRoom('dorm');
        player.teleport(8,-3.56,Math.PI,0,-.04);
      }
      return;
    }
    for(const outside of portals){
      if(inside && outside.id!==inside) continue;
      const from=door || outside;
      if(door)door.portalId=outside.id;
      const dx=player.pos.x-from.x,dz=player.pos.z-from.z;
      const c=Math.cos(from.yaw),s=Math.sin(from.yaw);
      const depth=dx*s+dz*c, offset=dx*c-dz*s;
      if(door){
        if(!ready)preload();
        door.open=MathUtils.damp(door.open,outside.passing||Math.hypot(dx,dz)<4.8||interiors.interiorNpcs.some(n=>n.inst.root.visible&&Math.hypot(n.inst.root.position.x-from.x,n.inst.root.position.z-from.z)<2)?1:0,9,dt);
        door.leaves[0].position.x=-door.open;
        door.leaves[1].position.x=door.open;
      } else {
        const d=outside.door;
        const distance=Math.hypot(dx,dz);
        d.open=MathUtils.damp(d.open,outside.passing||distance<5.2 && depth>-.35?1:0,7,dt);
        const shift=d.baseX+d.slideMax*d.open;
        d.leafL.position.x=-shift;
        d.leafR.position.x=shift;
        d.ledMat.color.setHex(d.open>.25?0x22c55e:0xef4444);
        if(outside.id==='library'&&distance<30)propLib.libraryShell?.(true);
        if(distance>14) continue;
        preload();
        if(!ready || Math.abs(player.pos.y-from.y)>.69) continue;
      }
      if(depth>0 && depth<4.2 && Math.abs(offset)<1.15 && (door||outside.door).open>.55)
        player.portalBehind=from;
      if(!player.grounded || depth<-.12 || depth>.76 || Math.abs(offset)>.69 ||
         (door||outside.door).open<.58 || player.velX*s+player.velZ*c>-.16) continue;
      if(inside) cross(door,outside,offset,null);
      else cross(outside,null,offset,outside.id);
      break;
    }
  }
  return {portals,update,preload,ready:()=>ready};
}
