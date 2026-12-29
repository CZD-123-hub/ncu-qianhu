import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Box3,Group,Raycaster,Vector3} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {coreBlocks,coreTrim,coreBlock} from '../src/corePlan.js';
import {coreAnchor,registerTrim} from '../src/coreModels.js';
import {PhysicsWorld} from '../src/physics.js';
import {CustomModelManager} from '../src/modelLoader.js';
import {runxiHeight} from '../src/roadApproaches.js';

globalThis.navigator??={};
const world=JSON.parse(fs.readFileSync('public/world/world.json'));
const manifest=JSON.parse(fs.readFileSync('public/models/manifest.json')).landmarks;
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const models=new Map();
let bytes=0,phoneBytes=0;
async function read(file){
  const data=fs.readFileSync('public/models/'+file);
  const {scene}=await loader.parseAsync(Uint8Array.from(data).buffer,'');
  const box=new Box3().setFromObject(scene,true);
  let tris=0,calls=0;
  scene.traverse(m=>{
    if(!m.isMesh)return;
    assert.ok(m.geometry.attributes.color&&m.geometry.attributes.normal,file);
    tris+=m.geometry.index.count/3;
    calls++;
  });
  assert.ok(Number.isFinite(box.min.x+box.max.y+box.max.z)&&calls<=12,file);
  models.set(file,scene);
  return {box,tris,calls,size:data.length};
}
for(const p of [...coreBlocks,{id:'library',height:77.23}]){
  const {file,previewFile,enabled,preserveOrigin}=manifest[p.id];
  assert.ok(enabled&&preserveOrigin);
  const high=await read(file),low=await read(previewFile);
  assert.ok(low.size<high.size&&low.tris<high.tris,p.id);
  assert.ok(low.box.max.y>=p.height-.01&&high.box.max.distanceTo(low.box.max)<.08&&
    high.box.min.distanceTo(low.box.min)<.08,p.id+' LOD');
  bytes+=high.size;phoneBytes+=low.size;
  console.log(p.id,high.tris,low.tris,high.size,low.size);
  const manager=new CustomModelManager(),anchor=new Group(),pos={x:0,z:0};
  manager.manifest=manifest;
  manager.loader={loadAsync:async name=>({scene:models.get(name.split('/').pop()).clone()})};
  manager.registerSlot(p.id,{anchor,landmark:pos,fallbackGroup:new Group()});
  await manager.applyAllEnabled();
  const slot=manager.slots.get(p.id),renderer={shadowMap:{}};
  const step=(x,id='medium')=>manager.updateDetail({x,z:0},{id},renderer);
  step(0,'low');assert.ok(slot.preview.visible&&!slot.pending);
  step(80);await slot.pending;step(80);assert.ok(slot.full.visible&&!slot.preview.visible);
  step(140);assert.ok(slot.full.visible);
  step(155);assert.ok(!slot.full.visible&&slot.preview.visible);
  step(125);assert.ok(!slot.full.visible);
}
console.log('双档体积',bytes,phoneBytes);
const physics=new PhysicsWorld();
for(const p of coreBlocks){
  const matches=world.buildings.filter(b=>coreBlock(b)===p);
  assert.equal(matches.length,1);
  const b=matches[0],count=physics.exteriorBoxes.length;
  coreAnchor(new Group(),physics,b,p,0);
  assert.equal(physics.exteriorBoxes.length-count,b.poly?.length||1);
}
physics.syncWorld();
for(const [id,files] of Object.entries(coreTrim)){
  const loads=new Set(),inserts=[],root=new Group();
  for(const f of files){
    await read(f+'.glb');
    if(['arcade','gate-verge','gate-island','guard-kit'].includes(f))await read(f+'.lod.glb');
  }
  registerTrim({id,x:0,z:0},{add:o=>root.add(o)},{loadAsync:async path=>({scene:models.get(path.split('?')[0].split('/').pop())})},true,inserts,loads);
  for(const z of [0,-82,-156]){
    for(const f of inserts)f({x:0,z});
    await Promise.all([...loads]);
    for(const f of inserts)f({x:0,z});
  }
  assert.equal(root.children.length,files.length);
  for(const f of inserts)f({x:900,z:0});
  assert.ok(root.children.every(o=>!o.visible));
}
function clear(name,x,y,z,dx,dz,length){
  const ray=new Raycaster(new Vector3(x,y,z),new Vector3(dx,0,dz),0,length);
  assert.equal(ray.intersectObject(models.get(name+'.glb')).length,0,name);
}
for(const x of [-.64,0,.64]){
  clear('library-trim',x,3.04,25,0,-1,11);
  clear('library.lod',x,3.04,25,0,-1,10);
  clear('portal',x,1.7,-68,0,-1,25);
  clear('guard-kit',x,1.7,-145,0,-1,26);
  clear('guard-kit.lod',x,1.7,-145,0,-1,26);
  clear('checkpoint',x,1.7,-145,0,-1,26);
  clear('teaching',x,1.7,4,0,-1,8);
  for(let k=-16;k<16;k++)clear('waterfront',k-28.5,runxiHeight(k)+1.4,x,1,0,1);
}
console.log('通过：外壳、碰撞、精度切换、近景显示范围与净空');
