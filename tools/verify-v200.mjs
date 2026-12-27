import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DayPlan,waitForPartner} from '../src/dayPlan.js';
import {commute} from '../src/routines.js';
import {gardenFringe} from '../src/mottoGarden.js';
import {InteriorManager} from '../src/interiors.js';
import {doorQueue} from '../src/doorQueue.js';
import {readFileSync} from 'node:fs';

for(const low of [true,false]){
  test('跨三日连续日程 low='+low,()=>{
    const plan=new DayPlan(low),ids=plan.students.map(p=>p.id);
    assert.equal(ids.length,low?24:60);
    for(let minute=0;minute<=4320;minute++){
      plan.update(minute%1440/60,minute>=1440&&minute<2880);
      for(const p of plan.students){
        if(minute%1440===120)assert.equal(p.activity,'rest');
        if(minute%1440===735)assert.equal(p.activity,'meal');
        if(plan.rain)assert(!['lake','track'].includes(p.zone));
        assert.equal(plan.students[p.friend].friend,p.id);
      }
    }
    assert(plan.students.every(p=>p.day===3&&p.changes>20));
    assert.deepEqual(plan.students.map(p=>p.id),ids);
  });
  test('花坛边界与稳定复现 low='+low,()=>{
    const make=()=>gardenFringe(new THREE.Group(),1.05,low);
    const a=make(),b=make();
    assert.deepEqual(a.instanceMatrix.array,b.instanceMatrix.array);
    a.computeBoundingBox();
    assert(a.boundingBox.max.z<5.36&&a.boundingBox.min.z>0);
    assert(a.boundingBox.max.x<7.85&&a.boundingBox.min.x>-7.85);
  });
  test('家具缓冲回收且复访保留节点 low='+low,()=>{
    const r=new InteriorManager(new THREE.Scene(),{},{}),plan=new DayPlan(low);
    r.characters={dayPlan:plan};
    const n=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),1);
    n.userData.roomBatch=true;
    let count=0;
    n.addEventListener('dispose',()=>count++);
    r.rooms.set('library',{nodes:[n]});
    for(const id of ['library','canteen','dorm','gym','classroom'])r._touchRoom(id);
    assert.equal(r.residentRooms.size,low?2:4);
    assert.equal(count,1);r._touchRoom('library');
    assert.equal(r.rooms.get('library').nodes[0],n);
  });
}
test('同行者掉队与恢复',()=>{
  const p={wx:0,wz:0,partner:{wx:3,wz:0,headingReady:true,inst:{root:{visible:true}}}};
  assert.equal(waitForPartner(p),0);
  p.partner.wx=2;assert(waitForPartner(p)>0&&waitForPartner(p)<1);
  p.partner.wx=1;assert.equal(waitForPartner(p),1);
});
test('30 组原片对照含两侧独立复核视角',()=>{
  const v=JSON.parse(readFileSync(new URL('./survey-views.json',import.meta.url)));
  for(let i=0;i<30;i++){
    assert(Number.isInteger(v[i][0]));
    for(const j of [160+2*i,161+2*i]){
      assert.equal(v[j][0],null);assert.deepEqual(v[j][3].slice(3),v[i][3].slice(3));
    }
  }
});
test('撤销与轮换不抢占正在通行者',()=>{
  const q=doorQueue(),list=Array.from({length:10},(_,i)=>({transfer:{enter:i<8}}));
  for(const p of list)q.request(p,'dorm');
  q.release(list[5]);assert(q.request(list[0],'dorm'));
  for(let i=0;i<3;i++)q.release(list[i]);
  assert(q.request(list[8],'dorm'));
  assert.equal(q.waiting('dorm'),6);
});
// 使用实际门槛处理，入口外侧沿两列逐步补位，离场者走出测试段后移除。
for(const size of [30,60,100])for(const rain of [false,true]){
  test('窄门双向 '+size+' 人 rain='+rain,()=>{
    const model=()=>({root:new THREE.Group(),setState(){},advance(){}});
    const portal={id:'dorm',x:0,y:0,z:0,yaw:0};
    const c=commute({pedGroup:new THREE.Group(),pedestrians:[],createInstance:model},
      {terrain:{getWalkHeight:()=>0}},[portal],true);
    const q=c.actors;q.length=0;
    const spacing=rain?1.35:1.12;
    for(let i=0;i<size;i++){
      const enter=i<size/2,inst=model();
      inst.root.position.set(enter?-.49:.49,0,enter?1.7+i*spacing:.04-(i-size/2)*spacing);
      inst.root.visible=enter;
      q.push({offset:0,inst,transfer:{id:'dorm',enter,depth:enter?1.7:.04,fresh:!enter}});
    }
    let finished=0,min=Infinity;
    for(let frame=0;frame<size*45&&q.length;frame++){
      // 离门较远的等待者保持队列，只有队头进入 1.7 米范围。
      let rank=0;
      for(const a of q)if(a.transfer.enter){
        const p=a.inst.root.position;
        if(rank||p.z>1.7)p.z=Math.max(1.7+rank*spacing,p.z-.08);
        rank++;
      }
      const line=q.filter(a=>a.transfer.enter&&a.inst.root.position.z>1.7001);
      for(const a of line)q.splice(q.indexOf(a),1);
      c.update(.05,23,frame<40?{x:0,z:1.18}:{x:8,z:8},rain);
      q.push(...line);
      const active=q.filter(a=>a.inst.root.visible);
      for(let i=1;i<active.length;i++)min=Math.min(min,active[i].inst.root.position.distanceTo(active[i-1].inst.root.position));
      for(let i=q.length-1;i>=0;i--)if(!q[i].transfer){q.splice(i,1);finished++;}
    }
    assert.equal(finished,size);assert(min>.72,'间距 '+min);
  });
}

// 复现玩家站在图书馆门中间，通勤者迎面走出的画面。
for(const x of [-.35,0,.08,.35]){
  test('图书馆出门避让玩家 '+x,()=>{
    const model=()=>({root:new THREE.Group(),setState(){},advance(){}});
    const portal={id:'library',x:0,y:0,z:0,yaw:0,door:{slideMax:1.15}};
    const c=commute({pedGroup:new THREE.Group(),pedestrians:[],createInstance:model},
      {terrain:{getWalkHeight:()=>0}},[portal,{...portal,id:'dorm'}],true);
    const a={offset:0,inst:model(),transfer:{id:'library',enter:false,depth:.04,fresh:true}};
    c.actors.splice(0,c.actors.length,a);
    for(let i=0;i<60&&a.transfer;i++){
      c.update(.04,23,{x,z:1},false);
      const pos=a.inst.root.position;
      assert.ok(Math.hypot(pos.x-x,pos.z-1)>=.8);
      assert.ok(Math.abs(pos.x)<=.86);
    }
    assert.equal(a.transfer,null);
  });
}
