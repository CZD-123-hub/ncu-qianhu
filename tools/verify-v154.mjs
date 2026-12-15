import {refineBanks} from '../src/shoreProfile.js';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {roomMap} from '../src/roomMap.js';
import {batchStaticContainer,staticViewFilter,nearbyLamps} from '../src/perfOptimizer.js';

const map=roomMap({width:10,depth:8},[],{x:4,z:0});
const start={x:-4,z:0,y:0},goal=[4,0],obstacle={x:0,y:0,z:0};
const direct=map.path(-4,0);
for(const offset of [0,.09,.19]){
  const seat={x:1.5,z:.15,chair:{position:{z:offset}}};
  const route=map.detour(start,goal,[obstacle],[seat]);
  assert.deepEqual(route.at(-1),goal);
  assert.ok(route.length>direct.length);
  for(const [i,[x,z]] of route.entries()){
    assert.ok(Math.hypot(x,z)>=.82);
    assert.ok(Math.hypot(Math.max(0,Math.abs(x-1.5)-.245),Math.max(0,Math.abs(z-.15-offset)-.25))>=.38);
    if(i)assert.equal(Math.hypot(x-route[i-1][0],z-route[i-1][1]),.25);
  }
}
assert.deepEqual(map.detour(start,goal,[{...obstacle,y:3}]),direct);
assert.deepEqual(map.detour(start,goal,[{x:4,z:0}]),[]);
assert.deepEqual(map.path(-4,0),direct);
const wall={cx:0,cz:0,hx:.15,hz:4,minY:0,maxY:3,cos:1,sin:0};
assert.deepEqual(roomMap({width:10,depth:8},[wall],{x:4,z:0}).detour(start,goal),[]);

for(const compact of [false,true]){
 const group=new THREE.Group(),mat=new THREE.MeshStandardMaterial();
 for(let i=0;i<3;i++){
   const obj=new THREE.Mesh(new THREE.BoxGeometry(),mat);
   obj.position.x=i;obj.castShadow=i===1;obj.userData.noBatch=i===2;
   group.add(obj);
 }
 batchStaticContainer(group,compact);
 assert.equal(group.children.length,compact?2:3);
 assert.ok(group.children.some(c=>c.castShadow));
 assert.ok(group.children.some(c=>c.userData.noBatch));
}
const survey=JSON.parse(readFileSync(new URL('./survey-views.json',import.meta.url)));
const [,,,eye,fov]=survey[43];
const camera=new THREE.PerspectiveCamera(fov,960/544,.25,1100);
camera.position.set(...eye.slice(0,3));camera.lookAt(...eye.slice(3));camera.updateMatrixWorld();
function project(x,y,z){
 const p=new THREE.Vector3(x,y,z).project(camera);
 return [(1+p.x)*480,(1-p.y)*272];
}
const top=project(-135,75.45,-264.5);
assert.ok(Math.hypot(top[0]-831,top[1]-130)<18);
for(const x of [-152,-118])for(const z of [-282,-246]){
 const [u,v]=project(x,75.45,z);
 assert.ok(u>720&&u<950&&v>65&&v<190);
}
for(const [x,z,u,v] of [[200.3,-251.7,413,310],[179.7,-251.7,550,286],[179.7,-280.3,736,344],[200.3,-280.3,578,483]]){
 const [a,b]=project(x,2.83,z);
 assert.ok(Math.hypot(a-u,b-v)<40);
}
console.log('PASS 行人、活动椅、阻断、跨层、静态合批与广场投影，塔顶',top);

const lit=new THREE.Group();
const lights=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial(),3);
lit.add(lights);
const pts=[[0,0,0],[130,0,0],[400,0,0]];
pts.forEach(([x],i)=>lights.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,0,0)));
nearbyLamps(lit,pts);
for(const [x,expected] of [[0,[0,130]],[390,[400]],[850,[]],[0,[0,130]]]){
 lit.updateDistanceDetail(x,0,true);
 assert.deepEqual(Array.from({length:lights.count},(_,i)=>lights.instanceMatrix.array[i*16+12]),expected);
}
const root=new THREE.Group(),tile=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
tile.name='batched-3';tile.position.set(0,0,10);root.add(tile);
const filter=staticViewFilter(root),cam=new THREE.PerspectiveCamera();
assert.throws(()=>filter(cam,()=>{assert.equal(tile.visible,false);throw Error('restore')}),/restore/);
assert.ok(tile.visible);
cam.rotation.y=Math.PI;
filter(cam,()=>assert.ok(tile.visible));
for(const compact of [true,false]){
 const geo=new THREE.PlaneGeometry(10,10).rotateX(-Math.PI/2).translate(0,0,-100);
 refineBanks(geo,1,1,()=>0,10,0,0,compact);
 geo.computeVertexNormals();
 assert.equal(geo.index.count/3,compact?40:200);
 for(const i of geo.index.array)assert.ok(geo.attributes.normal.getY(i)>.99);
}
console.log('PASS 灯组往返、视锥剔除恢复、平地边界和法线');
