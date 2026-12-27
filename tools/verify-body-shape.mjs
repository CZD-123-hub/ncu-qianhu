import {MeshStandardMaterial} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {torsoShape} from '../src/bodyShape.js';

globalThis.self=globalThis;
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(()=>({name:'geometryOnly',loadMaterial:async()=>new MeshStandardMaterial()}));
for(const name of ['character','character_f']){
  const data=readFileSync('public/props/'+name+'.glb');
  const {scene}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const invalid=n=>{
    let count=0;
    for(let i=0;i<n.count;i++){
      const len=Math.hypot(n.getX(i),n.getY(i),n.getZ(i));
      if(!(len>.9&&len<1.1))count++;
    }
    return count;
  };
  let total=0;
  scene.traverse(m=>{
    if(!m.isSkinnedMesh)return;
    const source=m.geometry;
    const old=source.clone();old.computeVertexNormals();
    const before=invalid(old.attributes.normal);
    for(let i=0;i<4;i++){
      m.geometry=source;torsoShape(m,i);
      const n=m.geometry.attributes.normal;
      assert.equal(invalid(n),0,m.name+' 体型 '+i);
      if(/Teeth|Eye/.test(m.name))assert.ok(m.geometry===source,m.name);
    }
    total+=source.attributes.normal.count;
    if(before)console.log(m.name,'旧算法异常法线',before);
  });
  assert.ok(total>1000);console.log('PASS',name,total,'vertices x 4');
}
