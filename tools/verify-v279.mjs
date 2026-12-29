// 读取实际发布的网格，验证门洞净空和正面分缝。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {Vector3,Raycaster} from 'three';
import {gateRadius} from '../src/entranceProfile.js';

const bytes=readFileSync('public/models/portal.glb');
const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(Uint8Array.from(bytes).buffer,'');
scene.updateMatrixWorld(true);
let draws=0, triangles=0;
scene.traverse(m=>{
  if(!m.isMesh)return;
  draws++;
  triangles+=m.geometry.index.count/3;
  assert.ok(m.geometry.attributes.color);
});
assert.ok(draws<=6 && triangles<14000 && bytes.length<400*1024);
for(const face of [-1,1]){
  const depth=(x,y)=>new Raycaster(new Vector3(x,y,-gateRadius+face*4),
    new Vector3(0,0,-face),0,8).intersectObject(scene,true)[0]?.distance;
  for(const side of [-1,1]){
    const x=side*12.9;
    for(let j=0;j<6;j++){
      const y=.69+(j+.5)*1.62;
      for(const offset of [-1,1]){
        const d=depth(x+offset,y);
        assert.ok(Math.abs(d-2.518)<.003);
        assert.ok(depth(x,y)-d>.025);
        if(j<5)assert.ok(depth(x+offset,y+.81)-d>.025);
      }
    }
  }
  for(let x=-10.4;x<=10.4;x+=.2)
    for(const h of [.3,1.6,3,10.3,12.6])assert.equal(depth(x,h),undefined);
}
console.log({draws,triangles,bytes:bytes.length});
