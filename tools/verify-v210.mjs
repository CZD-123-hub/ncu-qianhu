import {DayPlan} from '../src/dayPlan.js';
import {commute} from '../src/routines.js';
import * as THREE from 'three';
import assert from 'node:assert/strict';
const sites=['dorm','classroom','canteen','gym','library'];
for(const low of [true,false]){
  const dayPlan=new DayPlan(low);
  const stops=dayPlan.students.map(()=>new Set());
  for(let i=0;i<=10080;i++){
    dayPlan.update((i%1440)/60,Math.floor(i/1440)%2===1);
    for(const s of dayPlan.students){
      assert(sites.includes(s.destination));
      if(s.activity==='meal')assert.equal(s.destination,'canteen');
      if(s.sheltering)assert.equal(s.destination,'library');
      stops[s.id].add(s.destination);
    }
  }
  assert(dayPlan.students.every(p=>p.day===7));
  assert(stops.every(set=>set.size>=4));
  const characters={dayPlan,pedGroup:new THREE.Group(),pedestrians:[],
    createInstance:()=>({root:new THREE.Group(),setState(){},advance(){}})};
  const portals=sites.map((id,i)=>({id,x:i*20,z:0,y:0,yaw:0}));
  const system=commute(characters,{terrain:{getWalkHeight:()=>1,street:{height:()=>1}},_resolveHardBoxes:(x,y,z)=>[x,z]},portals,low);
  assert.equal(system.actors.length,low?24:60);
  assert.equal(new Set(system.actors.map(a=>a.profile.id)).size,system.actors.length);
  assert(system.actors.every(a=>sites.includes(a.inside)));
  // 无障碍场地验证实际门槛排队、分帧路径与到达。校园路网另由浏览器步行检验。
  const away={x:Infinity,z:Infinity};
  for(const [hour,destination] of [[9,'classroom'],[23,'dorm']]){
    for(let i=0;i<6500;i++){
      system.update(.05,hour,away,false);
      if(system.actors.every(a=>a.inside===destination))break;
    }
    assert(system.actors.every(a=>a.inside===destination),destination);
    assert(dayPlan.students.filter(s=>!s.embodied).every(s=>Number.isFinite(s.remaining)));
  }
  console.log({low,identities:stops.length,actors:system.actors.length});
}
