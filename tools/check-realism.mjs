import assert from 'node:assert/strict';
import fs from 'node:fs';
import { centre, StreetHeights, shoreField, sunVector } from '../src/survey.js';
import { LANDMARKS, CAM_PRESETS } from '../src/config.js';
import { toLatLon, toLocal, ORIGIN, lon2px, lat2px } from './geo.mjs';
import { DistanceCuller } from '../src/perfOptimizer.js';
import { Box3, Vector3, Group } from 'three';

assert.deepEqual(centre, ORIGIN);
for (const season of ['summer','autumn','winter','spring']) {
  assert.ok(sunVector(9,season).x > 0 && sunVector(17,season).x < 0);
  assert.ok(sunVector(12,season).y > 0 && sunVector(0,season).y < 0);
}
assert.ok(sunVector(12,'summer').y > sunVector(12,'winter').y);
const road=new StreetHeights();
road.add([-18,1,-2, 8,3,-2, -18,1,2],[0,1,2]);
assert.equal(road.height(-5,0,0),2);
assert.equal(road.height(-5,0,4),4);
assert.equal(road.height(7,1,0),0);
const lake=shoreField([{outer:[[-40,-40],[40,-40],[40,40],[-40,40]],holes:[[[0,0],[5,0],[0,5]]]}]);
const at=(x,z)=>lake.values[(lake.size/2+z/2)*lake.size+lake.size/2+x/2];
assert.ok(at(0,0)>180 && at(-40,0)>180 && at(-20,0)===0);
const culler=new DistanceCuller(), group=new Group();
group.userData.cullBounds=new Box3(new Vector3(50,0,0),new Vector3(410,20,50));
group.userData.cullDist=40;
culler.collectFromScene(group);
culler.update(1,{x:411,z:10}); assert.equal(group.visible,true);
culler.update(1,{x:500,z:10}); assert.equal(group.visible,false);

const world=JSON.parse(fs.readFileSync('public/world/world.json'));
const observations=JSON.parse(fs.readFileSync('data/viewpoints.json'));
const csv=['landmark,x,z,latitude,longitude,sat16_px,sat16_py'];
for(const p of LANDMARKS){
  const {lat,lon}=toLatLon(p.x,p.z);
  const {x,z}=toLocal(lat,lon);
  assert.ok(Math.hypot(x-p.x,z-p.z)<1e-5);
  csv.push([p.id,x.toFixed(2),z.toFixed(2),lat.toFixed(7),lon.toFixed(7),
    (lon2px(lon,16)-53844*256).toFixed(1),(lat2px(lat,16)-27315*256).toFixed(1)].join(','));
}
for (const [id,photo] of Object.entries(observations)) {
  assert.ok(CAM_PRESETS[id]);
  if (photo) assert.ok(fs.existsSync('ref/'+photo));
}
fs.mkdirSync('.ci-shots',{recursive:true});
fs.writeFileSync('.ci-shots/anchors.csv',csv.join('\n'));
console.log('PASS', LANDMARKS.length,'anchors,', world.roads.length,'road records,', world.water.length,'water polygons. Coordinate consistency only, field accuracy unmeasured.');

import { walks, onWalk, mapArrival, alignAxisRoads, court, beds } from '../src/campusAxis.js';
for (const w of walks) {
  assert.ok(onWalk(w.x,w.z) && w.width>0 && w.length>0);
  const cam=CAM_PRESETS[w.id];
  if(cam) assert.ok(onWalk(cam.x,cam.z), w.id);
}
assert.ok(!onWalk(490,-620));
for(const p of beds) assert.ok(!onWalk(p.x,p.z,2.8));
const aligned=alignAxisRoads(world.roads);
const retained=world.roads.filter((_,i)=>i!==85&&i!==90);
assert.equal(aligned.length,retained.length+4);
assert.deepEqual(aligned.slice(0,retained.length).flatMap((r,i)=>r!==retained[i]?[world.roads.indexOf(retained[i])]:[]),[19,20,21,82,83,89]);
assert.deepEqual(aligned.filter(r=>r.name==='公权路'),[world.roads[86]]);
assert.ok(aligned.includes(world.roads[88]));
for(const i of [85,90])assert.ok(alignAxisRoads([world.roads[i]]).includes(world.roads[i]));
assert.deepEqual(aligned.slice(retained.length).map(r=>r.id),['plaza-south','library-garden','runxi-north','west-court']);
assert.equal(aligned.filter(r=>r.pts.some(([x,z])=>x===-239.6&&z===-314.4) &&
  r.pts.some(([x,z])=>x===139.8&&z===-311.2)).length,1);
import {guardZ, gateWorld} from '../src/entranceProfile.js';
const [portalX,portalZ]=gateWorld(0,-82);
assert.equal(portalX,walks.find(w=>w.id==='causeway').x);
// 在 z18 原始拼图独立读数，容差约 4 米。
for(const [p,u,v] of [[LANDMARKS.find(p=>p.id==='motto_wall'),2998,2533],
    [{x:portalX,z:portalZ},2995,2992],[{x:portalX,z:guardZ},2996,2852],
    [court,2592,2673],[beds[0],2691,2635],[beds.at(-1),2867,2714]]) {
  const ll=toLatLon(p.x,p.z);
  const err=Math.hypot(lon2px(ll.lon,18)-215382*256-u,lat2px(ll.lat,18)-109263*256-v);
  assert.ok(err<8,'z18 image mismatch '+err);
}
for (const p of LANDMARKS.filter(l=>l.spawn)) assert.deepEqual(mapArrival(p.x,p.z,LANDMARKS,0),p.spawn);
assert.deepEqual(mapArrival(1000,1000,[],1),{x:1000,z:1000,yaw:1});
// Independently picked pixel centres in the z16 mosaic. Do not treat pixels as GPS.
for (const [id,u,v] of [['peace_plaza',1133,862],['library',979,863],['causeway',1133,902]]) {
  const p=[...LANDMARKS,...walks].find(p=>p.id===id);
  const ll=toLatLon(p.x,p.z);
  const dx=lon2px(ll.lon,16)-53844*256-u, dy=lat2px(ll.lat,16)-27315*256-v;
  // Bridge sample lies along the span, measure cross-track error.
  const error=id==='causeway' ? Math.hypot(dx,Math.max(0,Math.abs(dy)-p.rz*0.48)) : Math.hypot(dx,dy);
  assert.ok(error<5, id+' outside reference footprint');
}

import { breeze } from '../src/survey.js';
for(let t=0;t<60;t+=0.25) {
  assert.ok(breeze('fog',t)>0 && breeze('fog',t)<breeze('clear',t));
  assert.ok(breeze('rain',t)>breeze('clear',t) && breeze('rain',t)<2);
}

import { isRedBay,whiteTop,redTop,letters,panelTop,wallCrestAt } from '../src/entranceProfile.js';
import { gateAngle, gateRadius, palmBeds, redDepth, wingBays } from '../src/entranceProfile.js';
import { CampusTerrain } from '../src/terrain.js';
assert.ok(wingBays(1)<wingBays(-1) && gateRadius+2.5+redDepth+1.5<92);
for (const [i,bed] of palmBeds.entries()) {
  assert.ok(bed.angle<gateAngle(-1,2) && bed.angle>gateAngle(-1,wingBays(-1)));
  if (i) assert.ok(Math.hypot(bed.x-palmBeds[i-1].x,bed.z-palmBeds[i-1].z)>bed.w+2);
}
const island = new CampusTerrain();
island.addCircleDeck(0,0,23,3,11,0.55);
for (const r of [-17,0,9,17,25]) {
  assert.equal(island.getWalkHeight(-r*Math.sin(0.55),-r*Math.cos(0.55)),r===17 ? 3 : 2.35);
}
assert.deepEqual([0,1,2,3].map(i=>isRedBay(-1,i)),[false,false,true,true]);
assert.ok(!isRedBay(1,3) && redTop/whiteTop>0.84 && redTop/whiteTop<0.88);
for (const {x,y,sz} of letters) {
  assert.equal(wallCrestAt(x-sz/2),panelTop);
  assert.equal(wallCrestAt(x+sz/2),panelTop);
  assert.ok(y+sz/2<panelTop && y===letters[0].y && sz===letters[0].sz);
}
