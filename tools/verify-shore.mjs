import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { bankSamples } from '../src/bankPlanting.js';
import { refineBanks,shoreProfile } from '../src/shoreProfile.js';
import {CampusTerrain} from '../src/terrain.js';
import {LANDMARKS,CAM_PRESETS} from '../src/config.js';
import {walks} from '../src/campusAxis.js';
const w=JSON.parse(fs.readFileSync('public/world/world.json','utf8'));
const t=new CampusTerrain();
const originalFetch=globalThis.fetch;
globalThis.fetch=async path=>new Response(fs.readFileSync('public/world/'+path));
try{await t.load('')}finally{globalThis.fetch=originalFetch}
t.carveWaterPolygons(w.water);
t.addFlatPad(25,-281,228,51,16,2.35);
const c=walks.find(w=>w.id==='causeway');
t.addFlatPad(c.x,c.z,c.rx+3,c.rz+5,12,2.35);
for(const lm of LANDMARKS)if(lm.pad)t.addFlatPad(lm.x,lm.z,...lm.pad.slice(0,2),24,lm.pad[2]??null);

const lake=shoreProfile([{outer:[[-70,-175],[-10,-175],[-10,-130],[-70,-130]],holes:[
  [[-47,-157],[-33,-157],[-33,-143],[-47,-143]]
]}]);
assert.ok(lake(-69,-155,2)<0&&lake(-71,-155,-1)>0);
assert.ok(lake(-46,-150,-1)>0&&lake(-48,-150,2)<0);
assert.equal(lake(345,-1218,1.5),1.5);
// 卫星描线的坡脚为 8 厘米收边，两个公开观察点都应位于陆地。
const bank=w.water.find(p=>p.outer.some(([x,z])=>x===-58.7&&z===-160.4));
const vertices=bank.outer.filter(([x,z])=>x>=-83.3&&x<0&&z< -130);
assert.ok(vertices.length>=8);
for(const [x,z] of vertices)assert.ok(Math.abs(t.getHeight(x,z)-.08)<.001);
for(const {x,z} of [CAM_PRESETS.library_lakeside,CAM_PRESETS.library_slope]){
  assert.ok(t.getHeight(x,z)>1);
}
const before=t.bankHeight;
for(const [x,z] of [[330,-1218],[374,-1218],[-109,-264],[191,-143]]){
  const h=t.getHeight(x,z);
  t.bankHeight=null;
  assert.equal(h,t.getHeight(x,z));
  t.bankHeight=before;
}
for(const low of [true,false]){
  const p=bankSamples(t,low);
  assert.deepEqual(p,bankSamples(t,low));
  for(const {grass,stones,shrubs,litter} of p){
    assert.ok(grass.length&&stones.length&&shrubs.length&&litter.length);
    for(const {x,z} of [...grass,...stones,...shrubs,...litter]){
      assert.ok(Math.abs(z+1218)>=10);
      assert.ok(t.getHeight(x,z)>=-.12);
    }
  }
}
// 逐三角核对顶点、绕序、覆盖面积和两块地形的接缝。
function tile(cx){
  const geo=new THREE.PlaneGeometry(900,950,45,48);
  geo.rotateX(-Math.PI/2);
  geo.translate(cx,0,-475);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,t.getHeight(pos.getX(i),pos.getZ(i)));
  refineBanks(geo,45,48,(x,z)=>t.getHeight(x,z),5.6,-1800,-1900);
  const p=geo.attributes.position,index=geo.index.array,edge=[];
  let area=0;
  for(let i=0;i<p.count;i++){
    assert.ok(Number.isFinite(p.getY(i)));
    if(p.getX(i)===0)edge.push([p.getZ(i),p.getY(i)]);
  }
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    const cross=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a));
    assert.ok(cross>0);
    area+=cross/2;
  }
  assert.ok(Math.abs(area-900*950)<.02);
  return edge.sort((a,b)=>a[0]-b[0]);
}
assert.deepEqual(tile(-450),tile(450));
console.log('两档种植、岛洞、桥面、地块面积、绕序和跨块接缝通过');

const {meadowSites,meadowGeometry}=await import('../src/bankPlanting.js');
const {buildShoreDetails}=await import('../src/shoreDetails.js');
for(const low of [true,false]){
  const geo=meadowGeometry(low);
  assert.ok(geo.attributes.normal.array.every(Number.isFinite));
  assert.equal(geo.attributes.position.count,geo.attributes.color.count);
  let total=0;
  for(const {grass} of bankSamples(t,low)){
    const sites=meadowSites(grass,low);
    assert.ok(sites.length);
    total+=sites.length;
    for(const {x,z,y} of sites){
      assert.ok(Math.abs(z+1218)>=10);
      assert.ok(y>.3&&t.getWalkHeight(x,z)<=t.getHeight(x,z)+.015);
      assert.equal(t.street.height(x,z,-Infinity),-Infinity);
    }
  }
  const shore=buildShoreDetails(w.water,t,{id:low?'low':'medium'});
  function instances(season){
    shore.setSeason(season);
    let n=0;
    shore.root.traverse(m=>{if(m.isInstancedMesh)n+=m.count;});
    return n;
  }
  const summer=instances('summer');
  assert.equal(summer-instances('winter'),total);
  assert.equal(instances('spring'),summer);
  console.log(low?'低档':'中档',total,'组岸花，避让与冬春切换通过');
}
const {twigTexture}=await import('../src/bankPlanting.js');
const leaf=twigTexture().image.data;
const area=leaf.filter((v,i)=>i%4===3&&v===255).length/(leaf.length/4);
assert.ok(area>.15&&area<.75,'枝叶需要保留空隙');
