import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Box3} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {campusWings,coreBlock} from '../src/corePlan.js';

const {buildings}=JSON.parse(fs.readFileSync('public/world/world.json'));
const {landmarks}=JSON.parse(fs.readFileSync('public/models/manifest.json'));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const total=[0,0,0,0];
for(const [id] of campusWings){
  const matches=buildings.filter(b=>coreBlock(b)?.id===id);
  assert.equal(matches.length,1,id);
  const cfg=landmarks[id];
  assert(cfg.enabled&&cfg.preserveOrigin);
  const bounds=[];
  for(const [i,path] of [cfg.file,cfg.previewFile].entries()){
    const bytes=fs.readFileSync('public/models/'+path);
    assert(bytes.length<(i?320000:1200000));
    const {scene}=await loader.parseAsync(Uint8Array.from(bytes).buffer,'');
    let tris=0;
    scene.traverse(m=>{
      if(!m.isMesh)return;
      if(m.material.name==='Room')assert(m.geometry.attributes.uv);
      tris+=m.geometry.index.count/3;
    });
    const box=new Box3().setFromObject(scene,true);
    assert(box.min.y<.1 && box.max.y>=coreBlock(matches[0]).height-.1,path);
    bounds.push(box);
    total[i]+=bytes.length;
    total[i+2]+=tris;
    console.log(path,bytes.length,tris);
  }
  for(const key of ['min','max'])assert(bounds[0][key].distanceTo(bounds[1][key])<.35,id);
}
console.log('精细/轻量字节与三角形',total);
