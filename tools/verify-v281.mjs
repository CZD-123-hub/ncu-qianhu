import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Raycaster,DoubleSide} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {insideLawn} from '../src/meadow.js';
import {palmBeds} from '../src/entranceProfile.js';
import {alignAxisRoads} from '../src/campusAxis.js';

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const island={ring:true,x:0,z:5,radius:17};
for(const [x,z,expect] of [[0,-12,false],[16,0,true],[0,2,false],[21,6,false],[24,2,false]])assert.equal(insideLawn(island,x,z),expect);
for(const b of palmBeds){
  const bed={...b,palm:true,c:Math.cos(b.angle),s:Math.sin(b.angle),w:b.w-.42,d:b.d-.42};
  assert(!insideLawn(bed,b.x,b.z));
  assert(insideLawn(bed,b.x+3*bed.c,b.z+3*bed.s));
  assert(!insideLawn(bed,b.x-2*bed.s,b.z+2*bed.c));
}
const roads=alignAxisRoads(JSON.parse(readFileSync('public/world/world.json')).roads);
assert.equal(roads.filter(r=>r.gateExit).length,3);
for(const low of [false,true]){
  let bytes=0,tris=0,calls=0;
  for(const name of ['arcade','gate-verge']){
    const data=readFileSync('public/models/'+name+(low?'.lod':'')+'.glb');
    bytes+=data.length;
    const {scene}=await loader.parseAsync(Uint8Array.from(data).buffer,'');
    scene.updateMatrixWorld(true);
    scene.traverse(m=>{
      if(!m.isMesh)return;
      calls++;
      m.material.side=DoubleSide;
      const {attributes:a,index}=m.geometry;
      assert(a.color&&a.normal&&index);
      tris+=index.count/3;
      if(['Porcelain','Pearl'].includes(m.material.name)){
        for(let i=0;i<a.uv.count;i++)assert(Number.isFinite(a.uv.getX(i)+a.uv.getY(i)));
      }
    });
    // 门楼内侧以及岗亭中、侧三个通道全高采样。
    for(const x of name==='arcade'?[-10,-6,0,6,10]:[-17,-4,0,4,17]){
      for(const y of [.4,1,1.72,2.25]){
        const ray=new Raycaster(new Vector3(x,y,name==='arcade'?-72:-143),new Vector3(0,0,-1),0,25);
        assert.equal(ray.intersectObject(scene,true).length,0,name+' '+x+' '+y);
      }
    }
  }
  assert(bytes<(low?250000:700000)&&tris<(low?11500:33000)&&calls<=13);
  console.log(low?'轻量':'精细',{bytes,tris,calls});
}
