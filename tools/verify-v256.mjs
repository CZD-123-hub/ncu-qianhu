import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Group} from 'three';
import {commute} from '../src/routines.js';

function fixture(yaw){
 const model=()=>({root:new Group(),setState(){},advance(){}});
 const portal={id:'library',x:0,y:0,z:0,yaw,door:{slideMax:1.15}};
 const crowd=commute({pedGroup:new Group(),pedestrians:[],createInstance:model},
   {terrain:{getWalkHeight:()=>0}},[portal,{...portal,id:'dorm',z:20}],true);
 const sn=Math.sin(yaw),cs=Math.cos(yaw);
 const place=(actor,x,z)=>actor.inst.root.position.set(x*cs+z*sn,0,z*cs-x*sn);
 const reader={offset:0,inst:model(),transfer:{id:'library',enter:false,depth:.04,fresh:true}};
 reader.inst.root.visible=false;
 const waiting=[-1,1].map(side=>{
  const actor={offset:0,inst:model(),visit:{mounted:true}};
  place(actor,side*.85,1.7);
  return actor;
 });
 crowd.actors.splice(0,crowd.actors.length,reader,...waiting);
 return {reader,waiting,place,tick:()=>crowd.update(.04,23,{x:100,z:100},false)};
}

for(const yaw of [0,Math.PI/2,-Math.PI/2])for(const side of [-1,1]){
 test('双侧占用后从空出的一侧离馆 '+yaw+' / '+side,()=>{
  const {reader,waiting,place,tick}=fixture(yaw);
  for(let i=0;i<30;i++)tick();
  assert.ok(reader.transfer.fresh&&!reader.inst.root.visible);
  place(waiting[side===1?1:0],side*3,1.7);
  for(let i=0;i<80&&reader.transfer;i++){
   tick();
   const p=reader.inst.root.position;
   assert.ok(reader.inst.root.visible);
   for(const b of waiting)assert.ok(p.distanceTo(b.inst.root.position)>.9);
   assert.ok((p.x*Math.cos(yaw)-p.z*Math.sin(yaw))*side>.7);
  }
  assert.equal(reader.transfer,null);
 });
}
test('离馆后沿门廊散开，提前避开路边实体',()=>{
 const model=()=>({root:new Group(),setState(){},advance(){}});
 const portal={id:'library',x:0,y:1,z:0,yaw:0,door:{slideMax:1.15}};
 const crowd=commute({pedGroup:new Group(),pedestrians:[],createInstance:model},
   {terrain:{getWalkHeight:()=>1},_resolveHardBoxes:(x,y,z)=>[x,Math.min(3,z)]},
   [portal,{...portal,id:'dorm',z:20}],true);
 const a={offset:0,inst:model(),transfer:{id:'library',enter:false,depth:.04,fresh:true}};
 crowd.actors.splice(0,crowd.actors.length,a);
 const tick=()=>crowd.update(.04,23,{x:100,z:100},false);
 for(let i=0;i<60&&a.transfer;i++)tick();
 assert.ok(a.departure.length>1);
 for(let i=0;i<60&&a.departure;i++)tick();
 assert.ok(!a.departure&&!a.transfer);
 assert.ok(a.inst.root.position.z>2.5&&a.inst.root.position.z<=3);
 assert.ok(a.inst.root.position.x>1);
});
// 对录制轨迹按门局部坐标比较，不把根节点间距当作骨骼距离。
if(process.argv[2]){
 const {readFileSync}=await import('node:fs');
 const frames=readFileSync(process.argv[2],'utf8').trim().split('\n').map(s=>JSON.parse(s));
 let min=Infinity,close=0,pixels=0,budget=0;
 for(const row of frames){
  let gap=Infinity;
  for(const [i,[,x,z]] of row.crowd.entries()){

   for(const [,u,v] of row.crowd.slice(i+1))gap=Math.min(gap,Math.hypot(x-u,z-v));
  }
  if(gap<.7)close++;
  min=Math.min(min,gap);
  if(row.pixels){pixels+=row.pixels;budget+=row.buffer;}
 }
 assert.equal(frames.length,64);
 assert.equal(frames.filter(r=>r.cross).length,2);
 console.log({min,close,pixels,budget});
}
