import assert from 'node:assert/strict';
import * as THREE from 'three';
import {batchStaticContainer,staticViewFilter} from '../src/perfOptimizer.js';
import {buildRedBend} from '../src/redBend.js';
import {bendPoints} from '../src/campusAxis.js';

// 低档不得把整排小窗当作远处零碎小物；着色器、贴图不可混入纯色合批。
const root=new THREE.Group();
const glass=new THREE.MeshStandardMaterial({map:new THREE.Texture()});
const custom=new THREE.MeshStandardMaterial();
custom.onBeforeCompile=()=>{};
for(const [i,mat] of [glass,glass,custom,...[0xff0000,0x00ff00].map(color=>new THREE.MeshStandardMaterial({color}))].entries()){
  const part=new THREE.Mesh(new THREE.BoxGeometry(.62,.62,.04),mat);
  part.position.set(i-2,0,-100);root.add(part);
}
batchStaticContainer(root,true);
assert.equal(root.children.length,3);
const panes=root.children.find(n=>n.material===glass);
const paint=root.children.find(n=>n.material.vertexColors);
assert(panes&&paint&&root.children.some(n=>n.material===custom));
const tint=paint.geometry.attributes.color;
assert.equal(tint.getX(0),1);
assert.equal(tint.getY(tint.count-1),1);
const cam=new THREE.PerspectiveCamera(60,1,.1,500);
const moving=new THREE.Group();
moving.userData.viewRadius=70;moving.position.z=-100;
root.add(moving);
const filter=staticViewFilter(root);
filter(cam,()=>{assert(panes.visible);assert(!paint.visible&&!moving.visible)});
assert(paint.visible);
cam.position.z=-65;
filter(cam,()=>assert(paint.visible&&panes.visible&&moving.visible));

// 用已登记的步行三角形检查弯道两边路肩，不依赖相机。
const decks=[];
const terrain={getHeight:()=>1,street:{add:(v,f)=>decks.push({v,f})}};
buildRedBend(new THREE.Group(),{x:0,z:0},.985,terrain,{}, {}, {});
assert.equal(decks.length,3);
const road=decks[0].v;
const xyz=(v,i)=>new THREE.Vector3().fromArray(v,i*3);
for(let i=0;i<road.length/12;i++){
  const a=xyz(road,4*i+1),b=xyz(road,4*i+2);
  assert(a.distanceTo(xyz(decks[1].v,3*i+2))<1e-5);
  assert(b.distanceTo(xyz(decks[2].v,3*i))<1e-5);
  assert(Math.abs(a.distanceTo(b)-4)<.03);
  if(i%8===0){
    const [x,z]=bendPoints[i/8];
    assert(a.lerp(b,.5).distanceTo(new THREE.Vector3(x,1.16,z))<1e-5);
  }
}
console.log('低档材质隔离及远景复位通过，弯道路肩断面',road.length/12);
