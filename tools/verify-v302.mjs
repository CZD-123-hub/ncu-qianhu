import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CampusTerrain} from '../src/terrain.js';
import {lakeEdge} from '../src/lakeEdge.js';
const world=JSON.parse(fs.readFileSync('public/world/world.json'));
const terrain=new CampusTerrain();
const fetchOriginal=globalThis.fetch;
try{
  globalThis.fetch=async path=>new Response(fs.readFileSync(path));
  await terrain.load('public/world/');
}finally{ globalThis.fetch=fetchOriginal; }
terrain.carveWaterPolygons(world.water);
const {LANDMARKS}=await import('../src/config.js');
terrain.addFlatPad(25,-281,228,51,16,2.35);
for(const lm of LANDMARKS)if(lm.pad)terrain.addFlatPad(lm.x,lm.z,...lm.pad.slice(0,2),24,lm.pad[2]??null);
const edge=lakeEdge(world.water,terrain);
console.log(Object.fromEntries(Object.entries(edge).map(([key,a])=>[key,a.length])));
assert.deepEqual(edge,lakeEdge(world.water,terrain));
for(const [key,points] of Object.entries(edge)){
  assert(points.length>5,key);
  for(const {x,y,z} of points){
    assert(Number.isFinite(y)&&Math.abs(terrain.getHeight(x,z)-y)<.14);
    assert(!Number.isFinite(terrain.street.height(x,z,-Infinity)));
    if(key==='trees'){
      assert(y>=1.1&&Math.hypot(x+54,z+170)>=6);
      assert(points.every(p=>p.x===x&&p.z===z||Math.hypot(x-p.x,z-p.z)>=4.6));
    }
  }
}
console.log('图书馆水线、坡地接触、树距与道路退让通过');

const {treeDetail}=await import('../src/foliage.js');
const T=await import('three');
const geometry=new T.BoxGeometry(),material=new T.MeshBasicMaterial();
const group=new T.Group(),xs=[0,186,187,930,931];
const trunks=new T.InstancedMesh(geometry,material,xs.length);
const crowns=new T.InstancedMesh(geometry,material,xs.length);
xs.forEach((x,i)=>{
  crowns.setMatrixAt(i,new T.Matrix4().makeTranslation(x,0,0));
  crowns.setColorAt(i,new T.Color());
});
const update=treeDetail(group,[{trunks,crowns}],geometry,material,material,false,true);
const ids=m=>Array.from({length:m.count},(_,i)=>m.instanceMatrix.array[i*16+12]).sort((a,b)=>a-b);
for(const x of [0,200,970,-1050,0]){
  update(x,0,true);
  assert.deepEqual(ids(trunks),xs.filter(u=>Math.abs(u-x)<=186));
  assert.deepEqual(ids(crowns),ids(trunks));
  assert.deepEqual(ids(group.children[0]),xs.filter(u=>Math.abs(u-x)>186&&Math.abs(u-x)<=930));
}
console.log('高档近树、远景树片与视距外三组互斥，复访位置一致');
