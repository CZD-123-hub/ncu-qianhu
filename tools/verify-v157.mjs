import * as THREE from 'three';
import assert from 'node:assert/strict';
import {roomMap} from '../src/roomMap.js';
import {mountVisitor} from '../src/routines.js';
import {wingProfile,readingWingBatch} from '../src/libraryFacade.js';

for(const [name,w,d,H] of [['south podium wing',39,32,16.2],['south projecting bay',11,7,12.7]]){
  const profile=wingProfile('library '+name,15);
  assert.equal(profile.H,H);
  const batch=readingWingBatch(),root=new THREE.Group();
  batch.add({cx:0,cz:0,baseY:0,rotY:0,w,d,...profile});
  batch.finish(root,new THREE.MeshStandardMaterial(),{facadePbr:{glass_curtain:{map:null,emissiveMap:null}}},{registerBuildingMaterial(){}});
  const [frame,glass]=root.children.map(o=>o.geometry.boundingBox);
  assert.ok(frame.containsBox(glass)&&frame.max.x<=w/2+.09&&frame.max.z<=d/2+.09);
  assert.ok(frame.max.y>H&&frame.max.y<H+1.5);
}

const door={x:5,z:3.44,yaw:0};
const wall=(cx,cz,hx,hz)=>({cx,cz,hx,hz,maxY:4,minY:0,cos:1,sin:0});
const sides=[wall(6.75,6.5,.22,2),wall(6.75,-2.5,.22,6)];
const map=roomMap({width:24,depth:16},sides,door);
const sealed=roomMap({width:24,depth:16},[wall(6,5.5,10,1),wall(6,2.5,10,1)],door);
assert.deepEqual(sealed.pullAside({x:6,z:4},1,0,[]),[]);
for(const long of [false,true])for(const dt of [.05,1/60])for(const reverse of [false,true]){
  const bounds=long?[wall(6.5,6.5,.62,2),wall(6.5,-2.5,.62,6)]:sides;
  const room={root:new THREE.Group(),interiorNpcs:[],map:long?roomMap({width:24,depth:16},bounds,door):map,exitDoor:door,physics:{}};
  const actors=[8,5].map((x,i)=>{
    const root=new THREE.Group();new THREE.Group().add(root);
    const a={inst:{root,setState(){}},visit:{id:'gym',saved:[x,4,0],leaving:false}};
    mountVisitor(room,a,i);
    return a;
  });
  const [a,b]=actors.map(a=>a.inst.root.position);
  let gap=Infinity,side=0;
  const order=reverse?[...actors].reverse():actors;
  for(let t=0;t<18;t+=dt){
    const prev=[a.clone(),b.clone()];
    for(const actor of order)actor.visit.tick(dt);
    gap=Math.min(gap,a.distanceTo(b));
    side=Math.max(side,Math.abs(b.z-4));
    for(const [i,p] of [a,b].entries()){
      assert.ok(p.distanceTo(prev[i])<=1.251*dt);
      for(const w of bounds)assert.ok(Math.hypot(Math.max(0,Math.abs(p.x-w.cx)-w.hx),Math.max(0,Math.abs(p.z-w.cz)-w.hz))>.35);
    }
  }
  console.log({long,dt,reverse,gap,side,a:a.toArray(),b:b.toArray()});
  assert.ok(gap>.65&&side>1&&a.x<5.1&&b.x>7.9);
}

const lobby={x:6,z:1.44,yaw:0};
const room={root:new THREE.Group(),interiorNpcs:[],map:roomMap({width:24,depth:16},[],lobby),exitDoor:lobby,physics:{}};
const visitors=[0,1,2].map(i=>{
  const root=new THREE.Group();new THREE.Group().add(root);
  const actor={inst:{root,setState(){}},visit:{id:'gym',leaving:false}};
  mountVisitor(room,actor,i);
  return actor;
});
assert.equal(visitors.filter(a=>a.inst.root.visible).length,1);
let closest=Infinity;
for(let frame=0;frame<450;frame++){
  for(const a of visitors)a.visit.tick(.04);
  const visible=visitors.map(a=>a.inst.root).filter(o=>o.visible);
  visible.forEach((a,i)=>{
    for(const b of visible.slice(i+1))closest=Math.min(closest,a.position.distanceTo(b.position));
  });
}
console.log('三人入口',closest,visitors.map(a=>a.inst.root.position.toArray()));
for(const [i,[x,z]] of [[5,4],[8,4],[5,-4]].entries()){
  const root=visitors[i].inst.root;
  assert.ok(root.visible&&Math.hypot(root.position.x-x,root.position.z-z)<.05);
}
assert.ok(closest>.64);
