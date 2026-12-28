import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Box3,Vector3,Raycaster} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function load(name,height){
  const bytes=fs.readFileSync('public/models/'+name+'.glb');
  const {scene}=await loader.parseAsync(Uint8Array.from(bytes).buffer,'');
  const bounds=new Box3().setFromObject(scene,true);
  assert.ok(Math.abs(bounds.max.y-height)<.008,name+' height '+bounds.max.y);
  let tris=0;
  scene.traverse(m=>{
    if(!m.isMesh)return;
    assert.ok(m.geometry.attributes.color);
    tris+=m.geometry.index.count/3;
  });
  console.log(name,bytes.length,tris);
  return scene;
}
const exterior=await load('library',77.23);
const hall=await load('library-hall',7.96);
const reading=await load('library-reading',4.66);
for(const x of [-.68,0,.68])for(const y of [.08,1.5,2.25]){
  const ray=new Raycaster(new Vector3(x,y,9),new Vector3(0,0,1),0,3);
  assert.equal(ray.intersectObject(hall).length,0,'大厅门洞');
  ray.ray.origin.set(x,y+1.48,18);
  ray.ray.direction.z=-1;
  assert.equal(ray.intersectObject(exterior).length,0,'室外门洞');
}
for(let i=0;i<5;i++){
  const ray=new Raycaster(new Vector3(.46,2,23.9-i*1.1),new Vector3(0,-1,0));
  const hit=ray.intersectObject(exterior)[0];
  assert.ok(hit&&Math.abs(hit.point.y-(.36+.28*i))<.004,'台阶 '+i);
}
for(const room of [hall,reading]){
  const ray=new Raycaster(new Vector3(0,1.6,9),new Vector3(0,0,-1),0,17);
  assert.equal(ray.intersectObject(room).length,0,'中轴净空');
}
