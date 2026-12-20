import assert from 'node:assert/strict';
import * as THREE from 'three';
import {doorQueue} from '../src/doorQueue.js';
import {commute} from '../src/routines.js';
import {staticViewFilter} from '../src/perfOptimizer.js';

const queue=doorQueue(),people=Array.from({length:300},()=>({}));
for(const [i,p] of people.entries())assert.equal(queue.request(p,'gym'),i===0);
assert(queue.request(people[7],'library'));
assert.equal(queue.waiting('gym'),299);
for(const p of people){
  if(p===people[7])continue;
  assert(queue.request(p,'gym'));
  queue.release(p);
}
assert.equal(queue.waiting('gym'),0);
queue.release(people[7]);
assert.equal(queue.waiting('library'),0);

const doors=['dorm','library','canteen'].map((id,i)=>({id,x:i*10,y:0,z:0,yaw:0}));
const c=commute({pedGroup:new THREE.Group(),pedestrians:[],
  createInstance:()=>({root:new THREE.Group(),setState(){},advance(){}})},
  {terrain:{getWalkHeight:()=>0}},doors,false);
for(const a of c.actors){
  a.inside=null;
  a.transfer={id:'dorm',depth:1.7,enter:true};
  a.inst.root.position.set(0,0,1.7);
}
const tick=z=>c.update(.05,23,{x:0,z},true);
for(let i=0;i<80;i++)tick(1.2);
assert(c.actors.every(a=>a.transfer.depth===1.7));
const order=[];
for(let i=0;i<150;i++){
  tick(8);
  for(const a of c.actors)if(a.inside==='dorm'&&!order.includes(a))order.push(a);
}
assert.deepEqual(order.map(a=>a.studentId),c.actors.map(a=>a.studentId));
assert(!doors[0].passing);

const group=new THREE.Group(),cam=new THREE.PerspectiveCamera(55,1,.1,500);
const mesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial());
mesh.name='batched-trial';
mesh.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(5400*3),3));
mesh.geometry.boundingBox=new THREE.Box3(new THREE.Vector3(-2,-1,-30),new THREE.Vector3(200,1,-10));
mesh.userData.parts=[0,180,1].map((x,i)=>({
  start:i*1800,end:(i+1)*1800,
  box:new THREE.Box3(new THREE.Vector3(x,-1,-30),new THREE.Vector3(x+1,1,-10))
}));
group.add(mesh);
const filter=staticViewFilter(group);
for(const z of [0,0,-80,-80,0,0]){
  cam.position.z=z;
  filter(cam,()=>{
    assert.equal(mesh.visible,z===0);
    if(z===0){
      assert.equal(mesh.geometry.drawRange.count,3600);
      assert.equal(mesh.geometry.index.array[1800],3600);
    }
  });
  assert(mesh.visible);
  assert.equal(mesh.geometry.index,null);
  assert.equal(mesh.geometry.drawRange.count,Infinity);
}
console.log('300 个队列请求、换门、玩家挡门与三人依次进入、静止和移动镜头裁剪复位通过');
