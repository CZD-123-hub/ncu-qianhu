import * as THREE from 'three';
import assert from 'node:assert/strict';
import {commute} from '../src/routines.js';
import {benches,seatPose} from '../src/seating.js';

for(const bench of benches){
  const seat=seatPose(bench,{getWalkHeight:()=>0},-.48);
  // 从靠背指向前沿的法向必须与人物局部 -Z 对齐。
  assert(-Math.sin(seat.yaw)*Math.sin(bench.rot)-Math.cos(seat.yaw)*Math.cos(bench.rot)>.999);
}
function traveler(returning){
  const c=commute({pedGroup:new THREE.Group(),createInstance:()=>({root:new THREE.Group(),setState(){}})},
    {terrain:{getWalkHeight:()=>0}},[{id:'dorm',yaw:0,x:0,z:0}],true);
  c.actors[0].visit={reader:true,id:'stairs',returning};
  return c;
}
// 在没有中间路点的长走廊离屏，立刻回到同一层时，不能瞬移回入口。
{
  const c=traveler(false),a=c.actors[0];
  a.visit.id='library';
  const room={activeId:'library',root:new THREE.Group(),interiorNpcs:[],
    exitDoor:{x:0,z:10.1},physics:{getInteriorFloorY:()=>0},
    map:{field:()=>0,path:()=>[[11,9.45]]}};
  for(let i=0;i<48;i++)c.syncRoom(room,.05);
  const start=a.inst.root.position.clone();
  assert(start.x>2);
  c.leaveRoom();
  assert.equal(room.interiorNpcs.length,0);
  c.syncRoom(room,0);
  assert(a.inst.root.position.distanceTo(start)<.001);
}
// 双向错峰，每侧六人，平台中途阻挡，再释放。高度由实际四跑方向近似。
for(const size of [12,24,36,48,72,100,120,150])for(const dt of [.05,1/60])for(const reverse of [false,true]){
  const room={activeId:'stairs',root:new THREE.Group(),interiorNpcs:[],
    physics:{getInteriorFloorY(x,z){
      const lane=THREE.MathUtils.clamp(Math.floor((x+5)/2.5),0,3);
      return 3.5*(lane+THREE.MathUtils.clamp(.5+(lane%2?z:-z)/6.4,0,1));
    }}};
  const queue=[];
  let min=Infinity,held=0;
  for(let frame=0;frame*dt<(size===150?195:165);frame++){
    const t=frame*dt;
    if(queue.length<size&&t>=queue.length*.95)queue.push(traveler(queue.length%2===1));
    room.playerPos=t>8&&t<14?new THREE.Vector3(-2.5,3.5,-3.96):null;
    for(const agent of reverse?[...queue].reverse():queue)agent.syncRoom(room,dt);
    for(const [i,a] of room.interiorNpcs.entries()){
      const p=a.inst.root.position;
      if(room.playerPos&&p.distanceTo(room.playerPos)<.8)held+=dt;
      for(let j=0;j<i;j++)min=Math.min(min,p.distanceTo(room.interiorNpcs[j].inst.root.position));
    }
    if(queue.length===size&&!room.interiorNpcs.length)break;
  }
  console.log({size,dt,reverse,min,held,unfinished:room.interiorNpcs.length});
  assert.equal(room.interiorNpcs.length,0);
  assert(held>1&&min>.62);
}