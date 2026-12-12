import * as THREE from 'three';
import {search} from './walkGuide.js';
import {activityPose,carryPose,steer} from './motion.js';

// 模拟课表仅决定目的地。改变时间不会把可见人物直接移到另一栋楼。
export function timetable(h){
  if(h<6.5||h>=22)return 'dorm';
  if(h<7.6||h>=11.6&&h<12.65||h>=17.5&&h<18.6)return 'canteen';
  if(h<10||h>=14&&h<16)return 'classroom';
  if(h>=12.65&&h<14)return 'dorm';
  if(h>=16&&h<17.5)return 'gym';
  return 'library';
}
export function commute(characters,physics,portals,low){
  const stops=new Map(portals.map(p=>[p.id,[p.x+1.7*Math.sin(p.yaw),p.z+1.7*Math.cos(p.yaw)]]));
  const actors=(low?['dorm']:['dorm','library','canteen']).map((origin,i)=>{
    const inst=characters.createInstance({variant:i===1?'male':'female',scale:.96,appearance:30+i,
      backpackColor:'#284861',umbrellaColor:'#963728',topTint:['#bfcadf','#e5ceab','#b2c3b7'][i]});
    const [x,z]=stops.get(origin);
    inst.root.position.set(x,physics.terrain.getWalkHeight(x,z),z);
    characters.pedGroup.add(inst.root);
    inst.root.visible=false;
    return {inst,origin,offset:i*.35,step:3.5};
  });
  function update(dt,h,player,rain){
    const until=performance.now()+.85;
    for(const a of actors){
      const {inst}=a,pos=inst.root.position;
      const dest=timetable((h+a.offset)%24);
      if(a.dest!==dest){
        a.dest=dest;a.step=3.5;a.failed=false;
        a.path=null;a.task=null;
      }
      if(!a.path&&!a.failed&&Math.hypot(pos.x-stops.get(dest)[0],pos.z-stops.get(dest)[1])>.12){
        a.task??=search(physics,stops.get(dest),pos,a.step);
        while(performance.now()<until){
          const result=a.task.next();
          if(!result.done)continue;
          a.task=null;
          if(result.value){a.path=result.value;a.index=1;}
          else if(a.step>2)a.step=1.5;
          else a.failed=true;
          break;
        }
      }
      const d=Math.hypot(player.x-pos.x,player.z-pos.z);
      let speed=0;
      if(a.path){
        const [x,z]=a.path[a.index];
        const dx=x-pos.x,dz=z-pos.z,dist=Math.hypot(dx,dz);
        const blocked=q=>Math.hypot(pos.x-q.x,pos.z-q.z)<.89&&dx*(q.x-pos.x)+dz*(q.z-pos.z)>0;
        const wait=blocked(player)||characters.pedestrians.some(p=>p.inst.root.visible&&blocked(p.inst.root.position));
        if(!wait&&dist>.001){
          speed=rain?1.67:1.42;
          const t=Math.min(1,speed*dt/dist);
          pos.x+=dx*t;pos.z+=dz*t;
          pos.y=physics.terrain.getWalkHeight(pos.x,pos.z);
          steer(inst.root,Math.atan2(-dx,-dz),dt,!inst.root.visible);
        }
        if(dist<=speed*dt+.001&&++a.index===a.path.length){a.path=null;a.origin=dest;}
      }
      inst.root.visible=d<85&&(!!a.path||inst.root.visible&&d<35);
      if(inst.root.visible){
        if(inst.umbrella)inst.umbrella.visible=rain;
        inst.setState(speed?'Walk':'Idle',.23,speed?speed/1.55:1);
        inst.advance(dt);activityPose(inst,speed?'walk':'Idle');
      }
    }
  }
  return {actors,update};
}

// 两桌之间保留双向通道，依次到窗口停留，后方等前一人让开。
export function mealLine(room){
  const line=[];
  const route=[[-6.17,-6.35],[-5.02,-6.35],[-5.02,6.52],[-6.17,6.52]];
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
    line.push({inst,tray,next:0,hold:0,speed:0});
  }
  room.interiorAnimators.push(dt=>{
    for(const a of line){
      const {inst,tray}=a,p=inst.root.position;
      const [x,z]=route[a.next];
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
      const ahead=q=>q&&Math.hypot(q.x-p.x,q.z-p.z)<.96&&dx*(q.x-p.x)+dz*(q.z-p.z)>.001;
      const blocked=ahead(room.playerPos)||room.interiorNpcs.some(n=>n.inst!==inst&&ahead(n.inst.root.position));
      if(d<.045){
        a.hold+=dt;
        if(a.next===0&&a.hold>2.8)tray.visible=true;
        if(a.next===2)tray.visible=false;
        if(a.hold>(a.next===0?3.8:a.next===2?2:.12)){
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
        tray.position.set(p.x-.39*Math.sin(yaw),1.02,p.z-.39*Math.cos(yaw));
        tray.rotation.y=yaw;
        carryPose(inst,tray.position,'tray',false,0);
      }
    }
  });
}
