import * as THREE from 'three';
import {bakeArchitecturalVertexAO} from '../src/aoBaker.js';
import assert from 'node:assert/strict';
import {PhysicsWorld} from '../src/physics.js';
import {CampusRoster} from '../src/campusRhythm.js';
import {advanceMeal,advanceVisitor} from '../src/routines.js';

const physics=new PhysicsWorld();
const seat={x:1,z:2,chair:{position:{z:0}}};
physics.mobileSeats=[seat];
for(const offset of [0,.05,.12,.19,.08,0]){
  seat.chair.position.z=offset;
  const [x,z]=physics._resolveHardBoxes(1,.86,2.46,true);
  assert.equal(x,1);
  assert.ok(Math.abs(z-(2.63+offset))<1e-6);
  assert.deepEqual(physics._resolveHardBoxes(1,.86,2.46,false),[1,2.46]);
}
const roster=new CampusRoster();
assert.equal(new Set(roster.people.map(p=>p.id)).size,512);
for(let minute=0;minute<1440;minute++)for(const rain of [false,true]){
  const c=roster.census(minute/60,rain);
  assert.equal(Object.values(c).reduce((a,b)=>a+b),512);
  if(rain)assert.equal(c.lake+c.track,0);
}
assert.equal(roster.census(2,false).residence,512);
assert.ok(roster.census(8.5,false).class>250);
for(const dt of [1/60,.1,.4,3.2]){
  const meal={};
  for(let t=0;t<90&&!meal.done;t+=dt)advanceMeal(meal,dt);
  assert.ok(meal.done&&meal.returned);
  assert.ok(Math.hypot(meal.position.x-.46,meal.position.z-9.54)<.001);
  const v={saved:[0,0,0],motion:{route:[[0,1],[2,1],[2,4]],history:[[0,0]]}};
  for(let i=0;i<Math.ceil(2.8/dt);i++)advanceVisitor(v,dt);
  assert.equal(v.saved[0],2);
  v.leaving=true;
  for(let i=0;i<Math.ceil(6/dt);i++)advanceVisitor(v,dt);
  assert.ok(v.finished);
  assert.deepEqual(v.saved.slice(0,2),[0,0]);
}
console.log('PASS 座椅跟随、512 人全天晴雨模拟、离屏中途折返');

const world=new THREE.Group(),portal=new THREE.Group();
world.add(portal);
const material=new THREE.MeshStandardMaterial();
for(let j=0;j<3;j++){
  const m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),j===2?new THREE.MeshStandardMaterial({emissive:'#ffeedd'}):material);
  m.position.y=j;
  m.userData.portalBake=true;
  portal.add(m);
}
const stats=bakeArchitecturalVertexAO(world);
assert.equal(stats.meshes,2);
assert.ok(!portal.children[2].geometry.attributes.color);
assert.ok(portal.children[0].geometry.attributes.color.array.some(c=>c<.95));
assert.equal(bakeArchitecturalVertexAO(world).meshes,0);
console.log('PASS 门厅顶点遮蔽、发光件排除和重复烘焙检查');
