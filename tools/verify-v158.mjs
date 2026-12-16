import assert from 'node:assert/strict';
import * as THREE from 'three';
import {stairRoute} from '../src/stairRoute.js';
import {batchStaticContainer,staticViewFilter} from '../src/perfOptimizer.js';

const up=stairRoute({x:-3.75,z:4.65},false);
const down=stairRoute({x:3.75,z:4.65},true);
assert.deepEqual(up.at(-1),[3.75,4.65]);
assert.deepEqual(down.at(-1),[-3.75,4.65]);
for(const path of [up,down]){
  const flights=new Set();
  for(const [i,[x,z]] of path.entries()){
    assert.ok(Math.abs(z)<5.15);
    if(i)assert.ok(Math.hypot(x-path[i-1][0],z-path[i-1][1])<=.221);
    if(Math.abs(z)<3.25){
      const k=Math.floor((x+5)/2.5);
      flights.add(k);
      assert.ok(Math.abs(x-(-3.75+k*2.5))<=.51);
    }
    for(let j=0;j<3;j++){
      const offset=j%2?-1.2:1.2;
      assert.ok(Math.hypot(Math.max(0,Math.abs(x-(-2.5+j*2.5))-.07),Math.max(0,Math.abs(z-offset)-4.4))>.38);
    }
  }
  assert.equal(flights.size,4);
}
let gap=Infinity;
for(const [x,z] of up)for(const [a,b] of down){
  if(Math.abs(x)>2.5&&z>3.2)continue;
  gap=Math.min(gap,Math.hypot(x-a,z-b));
}
assert.ok(gap>.97);
const root=new THREE.Group(),mat=new THREE.MeshStandardMaterial();
for(const x of [-40,40]){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(),mat);
  mesh.position.set(x,0,-10);root.add(mesh);
}
batchStaticContainer(root,true);
const camera=new THREE.PerspectiveCamera(45,1,.1,100);
const draw=staticViewFilter(root),batch=root.children[0];
assert.equal(root.children.length,1);
for(const x of [0,-40,40,0]){
  camera.position.x=x;
  draw(camera,()=>assert.equal(batch.visible,x!==0));
  assert.ok(batch.visible);
}
console.log('四跑双向净距、平台边界、分区剔除及还原通过',gap);
