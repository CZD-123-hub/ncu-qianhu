import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CharacterSystem} from '../src/characters.js';
import {CAM_PRESETS} from '../src/config.js';
import {nearbyInstances} from '../src/perfOptimizer.js';

const view=CAM_PRESETS.library_shore_photo;
const camera=new THREE.PerspectiveCamera(view.photoFov,1017/529,.25,1500);
camera.position.set(view.x,4.011,view.z);
camera.rotation.set(view.pitch,view.yaw,0,'YXZ');
camera.updateMatrixWorld();
const errors=[];
for(const [x,y,z,u,v] of [[-151.8,75.45,-246,494,116],[-117.2,75.45,-246,536,92],[-117.2,75.45,-283,643,115],[-117.2,15.75,-246,536,261],[-117,3,-283,643,318],[-117.2,60,-272,584,145],[-117,35,-276,615,214]]){
  const p=new THREE.Vector3(x,y,z).project(camera);
  errors.push(Math.hypot((1+p.x)*508.5-u,(1-p.y)*264.5-v));
}
console.log('湖岸照片估计点像素偏差',errors.map(Math.round));
assert.ok(Math.max(...errors)<22&&Math.sqrt(errors.reduce((s,v)=>s+v*v,0)/errors.length)<13);
const group=new THREE.Group(),mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial(),1);
group.add(mesh);
nearbyInstances(group,[[0,0,0]],125);
for(const [x,n,reset] of [[120,1],[129,1],[134,0],[129,0],[124,1],[127,0,true]]){
  group.updateDistanceDetail(x,0,reset);
  assert.equal(mesh.count,n);
}

function walker(x,z,dx,dz){
  const root=new THREE.Group();
  return {inst:{root,model:root,bones:{},mixer:{time:0},express(){},setState(){},advance(){}},
    pts:[[x,z],[x+dx*40,z+dz*40]],lens:[40,40],total:80,
    dist:0,speed:1.35,zone:'plaza',priority:0,behavior:'walk',
    wx:x,wz:z,avoidX:0,avoidZ:0,groundY:()=>0};
}
for(const dt of [.05,1/60])for(const rain of [false,true])for(const crossing of [false,true]){
  const c=Object.create(CharacterSystem.prototype);
  const list=c.pedestrians=[];
  for(let i=0;i<4;i++){
    const d=5+i*1.75;
    list.push(walker(-d,0,1,0),crossing?walker(0,-d,0,1):walker(d,0,-1,0));
  }
  let min=Infinity,jump=0;
  for(let t=0;t<16;t+=dt){
    const last=list.map(p=>[p.wx,p.wz]);
    c.update(dt,{x:0,z:20},false,8,rain?'rain':'clear');
    list.forEach((p,i)=>{
      jump=Math.max(jump,Math.hypot(p.wx-last[i][0],p.wz-last[i][1])/dt);
      for(const q of list.slice(i+1))min=Math.min(min,Math.hypot(p.wx-q.wx,p.wz-q.wz));
    });
  }
  const progress=Math.min(...list.map(p=>p.dist));
  console.log({dt,rain,crossing,min,jump,progress});
  assert.ok(min>.65&&jump<3.6&&progress>13);
}
