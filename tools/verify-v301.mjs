import assert from 'node:assert/strict';
import {Group,Box3} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import fs from 'node:fs';
import {courts,courtTrees,depth} from '../src/teachingPlan.js';
import {CustomModelManager} from '../src/modelLoader.js';
import {coreAnchor} from '../src/coreModels.js';
import {coreBlock} from '../src/corePlan.js';
import {PhysicsWorld} from '../src/physics.js';
import {teachingCourt} from '../src/teachingCourt.js';
globalThis.navigator??={};
const world=JSON.parse(fs.readFileSync('public/world/world.json'));
const physics=new PhysicsWorld(),root=new Group(),renderer={shadowMap:{}};
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const decks=[];
teachingCourt(root,{getHeight:()=>3,addFlatDeck:(...args)=>decks.push(args)},{pbr:{granite_paving:{map:null,normalMap:null}}},null);
assert.equal(decks.length,6);
for(const court of courts){
  const b=world.buildings.find(b=>coreBlock(b)?.id===court.id);
  assert.equal(b.w,court.width);assert.equal(b.d,depth);
  assert(courtTrees(court).every(t=>Math.abs(t.x-court.x)>6&&t.z>court.z+12.3));
  const slot=coreAnchor(root,physics,b,coreBlock(b),2.65);
  const manager=new CustomModelManager();
  manager.manifest=JSON.parse(fs.readFileSync('public/models/manifest.json')).landmarks;
  const cfg=manager.manifest[court.id],calls=[];
  manager.loader={loadAsync:async url=>{
    assert(url.endsWith('?v=301'));
    calls.push(url.split('?')[0]);
    if(calls.length===1)throw Error('模拟断网');
    return loader.parseAsync(Uint8Array.from(fs.readFileSync('public/'+url.split('?')[0])).buffer,'');
  }};
  manager.registerSlot(court.id,slot);
  await manager.applyAllEnabled();
  const s=manager.slots.get(court.id);
  const step=(pos,id='low')=>manager.updateDetail(pos,{id},renderer);
  step({x:191,z:-64});assert.equal(calls.length,0);
  step(court);await s.pending;step(court);
  assert(s.fallbackGroup.visible&&calls.length===1&&s.retryAt>performance.now());
  s.retryAt=0;step(court);step(court);await s.pending;
  assert(s.preview.visible&&!s.fallbackGroup.visible&&calls.length===2);
  step(court,'medium');await s.pending;step(court,'medium');
  assert(s.full.visible&&!s.preview.visible&&calls[2].endsWith(cfg.file));
  root.updateMatrixWorld(true);
  for(const g of [s.full,s.preview]){
    const bounds=new Box3().setFromObject(g,true);
    assert(Math.abs(bounds.max.y-21.25)<.04);
    const meshes=[];g.traverse(n=>{if(n.isMesh)meshes.push(n)});
    assert(meshes.length<=4&&meshes.some(n=>n.material.name==='Room'));
  }
  step(court);assert(!s.full.visible&&s.preview.visible);
}
console.log('双楼占地、六块台面、树列净空、延迟请求、失败回退、重试、双档切换和材质批次通过');
