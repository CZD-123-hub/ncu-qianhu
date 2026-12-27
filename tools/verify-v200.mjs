import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DayPlan,waitForPartner} from '../src/dayPlan.js';
import {commute} from '../src/routines.js';
import {gardenFringe} from '../src/mottoGarden.js';
import {InteriorManager} from '../src/interiors.js';
import {windowViews} from '../src/windowViews.js';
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

// 从两侧斜穿门口，检查转肩不会导致突然转身或越过门框。
for(const sign of [-1,1])for(const speed of [.55,1.1]){
  test('图书馆斜向交会 '+sign+' / '+speed,()=>{
    const model=()=>({root:new THREE.Group(),setState(){},advance(){}});
    const portal={id:'library',x:0,y:0,z:0,yaw:0,door:{slideMax:1.15}};
    const c=commute({pedGroup:new THREE.Group(),pedestrians:[],createInstance:model},
      {terrain:{getWalkHeight:()=>0}},[portal,{...portal,id:'dorm'}],true);
    const a={offset:0,inst:model(),transfer:{id:'library',enter:false,depth:.04,fresh:true}};
    c.actors.splice(0,c.actors.length,a);
    let closest=Infinity,twist=0,last=null;
    for(let i=0;i<125&&a.transfer;i++){
      const t=i*.04;
      const player={x:sign*(.46-speed*t),z:1.86-.89*t};
      c.update(.04,23,player,false);
      const pos=a.inst.root.position;
      closest=Math.min(closest,Math.hypot(pos.x-player.x,pos.z-player.z));
      twist=Math.max(twist,Math.abs(a.inst.passTurn));
      if(last)assert.ok(last.distanceTo(pos)<.09);
      last=pos.clone();
    }
    assert.ok(closest>=.72,'间距 '+closest);
    assert.ok(twist>.1&&twist<=1);
    assert.equal(a.transfer,null);
  });
}

test('入馆落点被玩家占用时首位读者等候，离开后恢复原行程',()=>{
  const model=()=>({root:new THREE.Group(),setState(){},advance(){}});
  const portal={id:'library',x:0,y:0,z:0,yaw:0};
  const group=new THREE.Group(),inst=model();
  group.add(inst.root);
  const c=commute({pedGroup:group,pedestrians:[],createInstance:model},
    {terrain:{getWalkHeight:()=>0}},[portal,{...portal,id:'dorm'}],true);
  const visit={id:'library',reader:true,elapsed:0};
  c.actors.splice(0,c.actors.length,{inst,visit});
  const room={activeId:'library',root:new THREE.Group(),interiorNpcs:[],
    exitDoor:{x:0,z:11},playerPos:new THREE.Vector3(0,0,10.3),
    map:{field(){},path:()=>[[0,8]]},physics:{getInteriorFloorY:()=>0}};
  for(let i=0;i<30;i++)c.syncRoom(room,.04);
  assert.equal(inst.root.visible,false);
  assert.equal(room.interiorNpcs.length,1);
  assert.equal(inst.root.position.z,10.35);
  room.playerPos.x=2;
  c.syncRoom(room,.04);
  assert.equal(inst.root.visible,true);
  assert.ok(inst.root.position.z<10.35);
  assert.equal(room.interiorNpcs.length,1);
  c.leaveRoom();
  assert.equal(room.interiorNpcs.length,0);
  assert.equal(inst.root.parent,group);
});

for(const side of [false,true])test('快速横移共用连续窗景，侧墙='+side,t=>{
  let clock=0,draws=0,active=null;
  t.mock.method(performance,'now',()=>clock);
  const camera=new THREE.PerspectiveCamera(78,1,.1,500);
  const panes=[-1.2,1.2].map(u=>{
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2));
    mesh.position.set(side?0:u,1.5,side?u:0);
    if(side)mesh.rotation.y=-Math.PI/2;
    return {mesh,u,w:2,h:2,y:1.5,plane:0,side};
  });
  const renderer={shadowMap:{needsUpdate:true},getRenderTarget:()=>active,
    setRenderTarget(rt){active=rt;},render(){draws++;}};
  const exteriorRoot={visible:true},env={timeHours:12,weather:'clear',season:'spring'};
  const interiors={activeId:'library',root:{visible:false},panes};
  const views=windowViews({renderer,interiors,exteriorRoot,camera,env,scene:{},player:{},culler:{update(){}},quality:{id:'low'}});
  const move=(x,d=8)=>{
    camera.position.set(side?-d:x,1.55,side?x:d);
    camera.lookAt(0,1.55,0);
    views.update(camera,'library',interiors);
    assert.equal(active,null);
    assert.ok(renderer.shadowMap.needsUpdate&&exteriorRoot.visible&&!interiors.root.visible);
    const [a,b]=panes.map(p=>p.mesh.geometry.attributes.uv);
    assert.ok(a.getX(0)>=0&&a.getX(1)<b.getX(0)&&b.getX(1)<=1);
    return a.getX(0);
  };
  const start=move(0);
  const texture=panes[0].mesh.material.map;
  assert.equal(texture.image.width*texture.image.height,512*208);
  const delta=move(.18)-start;
  assert.ok(Math.abs(delta+.18*36/44/(4.4*1.24))<1e-6);
  assert.equal(draws,1);
  assert.equal(move(0),start);
  for(let i=1;i<=60;i++){
    clock+=1000/60;
    move(i*.045);
  }
  assert.ok(draws>=5&&draws<=10,'重绘次数 '+draws);
  console.log('每秒 2.7 米横移，首帧及 60 步总重绘',draws);
  const before=draws;
  move(2.7,1.3);
  assert.equal(draws,before+1);
  env.weather='rain';move(2.7,1.3);
  assert.equal(draws,before+2);
  move(0);views.update();
  assert.equal(texture.image.width*texture.image.height,768*320);
});
