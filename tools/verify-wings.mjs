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
for(const [id] of campusWings.filter(([id])=>id!=='lib-west-wing')){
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

// 使用真实的移动和台面求解器，在水平地面隔离检查建筑几何。
import {Group} from 'three';
import {PhysicsWorld} from '../src/physics.js';
import {CampusTerrain} from '../src/terrain.js';
import {coreAnchor} from '../src/coreModels.js';
const terrain=Object.assign(Object.create(CampusTerrain.prototype),{
  getHeight:()=>3,street:{height:(x,z,h)=>h},bridgeDecks:[],flatDecks:[],circleDecks:[]
});
const physics=new PhysicsWorld();
await physics.init(terrain);
const root=new Group();
for(const b of buildings){
  const p=coreBlock(b);
  if(p&&(p.id==='information'||p.id.startsWith("teaching")||campusWings.some(([id])=>p.id===id)))coreAnchor(root,physics,b,p,2.65);
}
physics.syncWorld();
function walk(x,z,dx,dz,count){
  physics.teleport(x,undefined,z);
  let prev=terrain.getWalkHeight(x,z),q;
  for(let i=0;i<count;i++){
    q=physics.movePlayer(dx,-.22,dz);
    assert(Math.abs(q.y-prev)<.23 && q.grounded,JSON.stringify(q));
    prev=q.y;
  }
  return q;
}
assert(walk(-240,-632,-.1,0,300).x< -268,'材料楼首层贯通');
assert(walk(-240,-642,-.1,0,150).x> -250,'材料楼两翼');
assert(walk(506,-914.4,-.1,0,80).x>501.5,'信工楼入口立柱');
// 西区外廊：从前庭进入柱间，能走到内墙，不能穿柱或穿门。
const aisle=walk(-364,-419,0,-.1,80);
assert(aisle.z<-424&&aisle.z>-425,'外廊通行与内墙');
assert(walk(-361,-419,0,-.1,80).z>-423,'外廊立柱');
assert(walk(-373,-419,0,-.1,80).z>-423,'门厅');
assert(walk(-217,-865,0,-.1,100).z>-872,'北区长楼');
assert(walk(326,-1056,0,.1,80).z<-1052,'主教北翼');
assert(walk(628,-654,0,-.1,220).z<-675,'建工架空通道');
assert(walk(656,-655,0,-.1,200).z>-662,'塔楼外墙');
assert(walk(-335.5,-607,0,-.1,110).y>6,'圆厅上行');
assert(walk(-335.5,-616,0,.1,100).y<3.1,'圆厅下行');
assert(walk(-135.5,-125,0,-.1,100).z< -130,'音乐厅柱间');
console.log('架空净空、外墙、台阶上下行和柱间通行通过');
