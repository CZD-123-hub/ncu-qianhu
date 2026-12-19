import assert from 'node:assert/strict';
import {axisViews,courtArc,wallGrove,bendGrove} from '../src/axisSurvey.js';
import {lon2px,lat2px,toLatLon} from './geo.mjs';
import {bendPoints,beds,court,onWalk,walks,wallAnchor} from '../src/campusAxis.js';
import {CAM_PRESETS} from '../src/config.js';

// 对照镜头只参与截帧，不能成为玩家的空中出生点。
assert.deepEqual(axisViews.map(([t])=>t),[286,289,292,296,298,300,302]);
for(const [,eye] of axisViews)assert.ok(eye.length===6&&eye.every(Number.isFinite)&&eye[1]>eye[4]);
for(const id of ['axis_beds','court_arc'])assert.ok(CAM_PRESETS[id]);
for(const [i,p] of courtArc.entries()){
  const {x,z,w,d,angle}=p;
  if(i)assert.ok(Math.hypot(x-courtArc[i-1].x,z-courtArc[i-1].z)<w);
  for(const a of [-1,1])for(const b of [-1,1]){
    const u=x+a*(w+.13)*Math.cos(angle)/2+b*d*Math.sin(angle)/2;
    const v=z-a*(w+.13)*Math.sin(angle)/2+b*d*Math.cos(angle)/2;
    assert.ok(v<walks.find(w=>w.id==='century_north').z-1,'阻挡北侧通道');
    assert.ok(!onWalk(u,v,.5)&&Math.hypot(u-court.x,v-court.z)<22.6,'碰到既有路面或外圈花坛');
  }
}
assert.equal(beds.length,18);
for(const {x,z} of beds)for(const a of [-6.2,0,6.2])for(const b of [-2.8,0,2.8])
  assert.ok(!onWalk(x+a,z+b,.35),'花坛压到通道');
// ref/sat-z18.jpg 在校训墙东侧的红道中线读数，每像素约 0.52 米。
for(const [x,u,v] of [[233,3079,2574],[239,3091,2572],[251,3114,2561],
  [259,3129,2545],[270,3150,2523],[289,3186,2501],[307,3221,2488]]){
  const [,z]=bendPoints.find(p=>p[0]===x);
  const {lon,lat}=toLatLon(x,z);
  assert.ok(Math.hypot(lon2px(lon,18)-215382*256-u,lat2px(lat,18)-109263*256-v)<4,'弯道偏离底图 '+x);
}
const terrain={getHeight:()=>2,street:{height:()=>-Infinity}};
const edgeTrees=bendGrove(terrain);
assert(edgeTrees.length&&edgeTrees.every(t=>!onWalk(t.x,t.z,1.4)));
assert.equal(bendGrove({...terrain,getHeight:()=>0}).length,0);
assert.equal(bendGrove({...terrain,street:{height:()=>2}}).length,0);
const grove=wallGrove(terrain);
assert.ok(grove.length&&grove.every(t=>t.z<wallAnchor.z-5&&!onWalk(t.x,t.z,1)));
assert.equal(wallGrove({...terrain,getHeight:()=>0}).length,0);
assert.equal(wallGrove({...terrain,street:{height:()=>2}}).length,0);
console.log('7 个航拍机位、前庭转弯净空、三排花坛及墙后水面和道路排除通过');
