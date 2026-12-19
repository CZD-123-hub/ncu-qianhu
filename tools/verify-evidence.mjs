import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {isWestBlock,readingWingBatch} from '../src/libraryFacade.js';
import {CAM_PRESETS} from '../src/config.js';
import {walks} from '../src/campusAxis.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const catalog=read('../catalog/index.json'),views=read('./survey-views.json');
const west=read('../public/world/world.json').buildings.filter(isWestBlock);
assert.equal(west.length,1);
const batch=readingWingBatch(),root=new THREE.Group();
batch.add({...west[0],west:true,H:16,rotY:0,baseY:0});
batch.finish(root,new THREE.MeshStandardMaterial(),{facadePbr:{glass_curtain:{map:null,emissiveMap:null}}},{registerBuildingMaterial(){}});
const [stone,glass]=root.children.map(n=>n.geometry.boundingBox);
assert(stone.containsBox(glass)&&stone.min.x===-193&&stone.max.x===-161);
assert(stone.min.z===-293&&stone.max.z===-236);
const seen=new Set();
for(const [t,cam,name,eye] of views){
  assert(CAM_PRESETS[cam],cam);
  assert(!seen.has(eye.join()),name);
  seen.add(eye.join());
  if(t===null)continue; // 仅模拟器复查，不推断实拍位置
  const clip=catalog.clips.find(c=>t>=c.start&&t<c.endExclusive);
  assert(clip&&![312,143].includes(clip.start),name);
}
for(const [a,b] of [['red_west','red_path'],['red_path','red_wall'],['red_wall','bend_0']]){
  const p=walks.find(w=>w.id===a),q=walks.find(w=>w.id===b);
  assert(Math.hypot(p.x2-q.x1,p.z2-q.z1)<.001);
}
console.log('机位',seen.size,'无对应原片',views.filter(v=>v[0]===null).length);
