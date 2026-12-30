import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PerspectiveCamera,Vector3} from 'three';
import {CAM_PRESETS,LANDMARKS} from '../src/config.js';
import {bankDistance,bankMask,bankTree,imprint,promenade} from '../src/lakeGrove.js';
import {CampusTerrain} from '../src/terrain.js';
import {bankSamples} from '../src/bankPlanting.js';
import {buildShoreDetails} from '../src/shoreDetails.js';

const photo=CAM_PRESETS.library_shore_photo;
const cam=new PerspectiveCamera(photo.photoFov,1017/529,.1,2000);
cam.rotation.set(photo.pitch,photo.yaw,0,'YXZ');
cam.position.set(photo.x,4.011,photo.z);cam.updateMatrixWorld();
const corner=new Vector3(-117.2,75.45,-246).project(cam);
const x=(1+corner.x)*508.5,y=(1-corner.y)*264.5;
assert.ok(Math.hypot(x-536,y-92)<10);
console.log('相机模型屋顶投影',x,y);
for(const willow of [true,false]){
  const shapes=[0,1].map(form=>bankTree(willow,form));
  for(const {trunkGeo,crownGeo} of shapes){
    for(const g of [trunkGeo,crownGeo]){
      for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
      g.computeBoundingBox();
    }
    assert.ok(trunkGeo.boundingBox.min.y<0&&trunkGeo.boundingBox.max.y>4);
    assert.ok(crownGeo.boundingBox.min.y>.1);
    assert.equal(crownGeo.attributes.color.count,crownGeo.attributes.position.count);
  }
  assert.notEqual(shapes[0].trunkGeo.attributes.position.count,shapes[1].trunkGeo.attributes.position.count);
}
const mask=bankMask();
imprint(mask,[{x:-52,z:-177,scale:.9}]);
assert.ok(mask.image.data.some((v,i)=>i%2===0&&v>150));
for(const [a,b] of promenade){
  assert.ok(bankDistance(a,b)<.01);
  assert.ok(mask.image.data[2*(4*(a+128)+4*(b+224)*768)+1]>200);
}
const world=JSON.parse(fs.readFileSync('public/world/world.json'));
const t=new CampusTerrain(),fetch0=globalThis.fetch;
try{
  globalThis.fetch=async p=>new Response(fs.readFileSync(p));
  await t.load('public/world/');
}finally{globalThis.fetch=fetch0}
t.carveWaterPolygons(world.water);
t.addFlatPad(25,-281,228,51,16,2.35);
for(const lm of LANDMARKS)if(lm.pad)t.addFlatPad(lm.x,lm.z,...lm.pad.slice(0,2),24,lm.pad[2]??null);
for(const low of [true,false])for(const patch of bankSamples(t,low)){
  assert.ok([...patch.grass,...patch.shrubs].every(p=>bankDistance(p.x,p.z)>=1.63));
}
const shore=buildShoreDetails(world.water,t,{id:'high'});
const banks=shore.root.children.filter(m=>m.userData.cullDist===330);
assert.ok(banks.length>1);
const sizes=banks.map(m=>m.geometry.attributes.position.count);
shore.update(0,'clear',banks[0].boundingSphere.center);
assert.ok(banks[0].geometry.attributes.position.count>sizes[0]);
shore.update(1,'clear',new Vector3(1000,4,500));
assert.deepEqual(banks.map(m=>m.geometry.attributes.position.count),sizes);
console.log('四套树形、根部遮蔽、步道清草、岸石远近复访通过',banks.length);
