import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DayPlan} from '../src/dayPlan.js';
import {commute} from '../src/routines.js';

// 两栋目的地在出发点两侧，课表在步行途中交替。使用正式通勤、门槛和避障，
// 只将校园替换成一块带花坛的短路段，独立于浏览器整周测试。
const portals=['dorm','library','canteen','classroom','gym'].map((id,i)=>({
  id,x:[0,80,120,-37,37][i],z:0,y:1,yaw:0
}));
const blocked=(x,z)=>x>15&&x<20&&Math.abs(z)<4;
const physics={
  terrain:{getWalkHeight:()=>1,street:{height:()=>1}},
  _resolveHardBoxes:(x,y,z)=>blocked(x,z)?[x+1,z]:[x,z]
};
for(const low of [true,false])for(const near of [false,true]){
  const dayPlan=new DayPlan(low);
  const characters={dayPlan,pedGroup:new THREE.Group(),pedestrians:[],
    createInstance:()=>({root:new THREE.Group(),setState(){},advance(){}})};
  const journeys=commute(characters,physics,portals,low);
  const student=journeys.actors[5];
  for(const actor of journeys.actors)actor.profile.destination=actor.origin;
  const player={x:Infinity,z:Infinity};
  const passed=[];
  const prev=student.inst.root.position.clone();
  let passage,enteredAt;
  dayPlan.update=()=>{};
  for(let i=0;i<1350;i++){
    const beforeChange=near?i<23:i<85||(i>=245&&i<405);
    student.profile.destination=beforeChange?'gym':'classroom';
    journeys.update(.1,0,player,false);
    const pos=student.inst.root.position;
    assert(!blocked(pos.x,pos.z),'穿过花坛');
    if(student.lastPassage!==passage){
      passage=student.lastPassage;
      if(passage?.enter){
        passed.push(passage.id);enteredAt=i;
      }else if(enteredAt!==undefined){
        assert(i-enteredAt>=120,'刚入楼就折返');
        enteredAt=undefined;
      }
    }
    if(i>0&&!student.inside)assert(prev.distanceTo(pos)<.21,'行程突跳');
    prev.copy(pos);
    if(passed.length>=(near?1:2))break;
  }
  if(near)assert.deepEqual(passed,['classroom'],'刚出门应允许改选目的地');
  else assert.deepEqual(passed,['gym','classroom'],'应完成当前行程，再前往最新课表目的地');
  console.log({low,near,passed});
}
