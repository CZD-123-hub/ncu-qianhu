import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {CampusTerrain} from '../src/terrain.js';
import {PhysicsWorld} from '../src/physics.js';
import {prepareSports,addCourts} from '../src/outdoorCourts.js';

const world=JSON.parse(fs.readFileSync('public/world/world.json'));
const terrain=new CampusTerrain(),physics=new PhysicsWorld(),root=new THREE.Group();
globalThis.fetch=async path=>new Response(fs.readFileSync(path));
await terrain.load('public/world/');
terrain.carveWaterPolygons(world.water);
const zones=prepareSports(terrain,world.fields),all=zones.flatMap(z=>z.items);
assert.deepEqual(all.filter(f=>f.pitch).map(f=>f.X).sort((a,b)=>a-b),[-958.5,-511.5,897]);
assert.equal(all.filter(f=>f.kind==='soccer').length,2);
assert(!all.some(f=>f.X===-278&&f.Z===427));
// 分离轴检验，避免相邻场地共面闪烁。
function extent(f,a){
  return (Math.abs(Math.cos(a-f.angle))*f.W+Math.abs(Math.sin(a-f.angle))*f.D)/2;
}
for(const [i,f] of all.entries()){
  for(const g of all.slice(0,i)){
    assert([f.angle,g.angle,f.angle+Math.PI/2,g.angle+Math.PI/2].some(a=>
      Math.abs((f.X-g.X)*Math.cos(a)+(f.Z-g.Z)*Math.sin(a))>=extent(f,a)+extent(g,a)-.001
    ),'场地重叠 '+[f.X,f.Z,g.X,g.Z]);
  }
}
await physics.init(terrain);
// 仅替换浏览器绘图上下文。几何、落脚和碰撞运行项目实现。
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
addCourts(root,zones,terrain,physics,{soccer:new THREE.Texture(),trackOval:new THREE.Texture()});
physics.syncWorld();
assert.equal(root.children.length,zones.length);
for(const {X,Z,pitch} of all){
  assert(Math.abs(terrain.getWalkHeight(X,Z)-terrain.getHeight(X,Z)-(pitch ? .08 : .055))<.001);
}
for(const f of all.filter(f=>f.kind==='tennis'||f.kind==='volleyball')){
  const s=Math.sin(f.angle),c=Math.cos(f.angle);
  physics.teleport(f.X-s*2,undefined,f.Z+c*2);
  let p;
  for(let i=0;i<20;i++)p=physics.movePlayer(.2*s,-.02,-.2*c);
  assert((p.z-f.Z)*c-(p.x-f.X)*s>0,'穿网 '+[f.X,f.Z]);
}
console.log('通过',all.length,'块场地的边界与地面检测，球网拦截通过，白帆独立保留');
