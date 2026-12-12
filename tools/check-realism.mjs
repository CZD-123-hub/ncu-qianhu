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
