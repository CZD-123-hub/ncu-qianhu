import assert from 'node:assert/strict';
import {travelLedger} from '../src/travelLedger.js';
import {DayPlan} from '../src/dayPlan.js';
import {staticViewFilter} from '../src/perfOptimizer.js';
import * as THREE from 'three';

const plan=new DayPlan(false);
for(let i=0;i<7;i++){
  plan.update(0,false);
  plan.update(9,false);
  assert(plan.students.every(p=>i<5?p.destination==='classroom':p.destination!=='classroom'));
  plan.update(23,false);
}
let closed=true;
const road={terrain:{getWalkHeight:()=>closed?0:1,street:{height:()=>1}},_resolveHardBoxes:(x,y,z)=>[x,z]};
const p={destination:'library',pace:1};
const ledger=travelLedger(road,new Map([['dorm',[0,0]],['library',[10,0]]]),[p]);
for(let i=0;i<1000&&!p.trip?.failed;i++)ledger.update(.05);
assert(p.trip.failed);
closed=false;
for(let i=0;i<500;i++)ledger.update(.05);
assert.equal(p.lastStop,'library');

// 相机不动时更新实例矩阵，同帧移入视野，绘制后恢复可见性。
const root=new THREE.Group(),cam=new THREE.PerspectiveCamera(65,1,.1,100);
const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial(),2);
root.add(mesh);
const draw=staticViewFilter(root);
for(const x of [40,0,40]){
  mesh.setMatrixAt(0,new THREE.Matrix4().makeTranslation(x,0,-4));
  mesh.setMatrixAt(1,new THREE.Matrix4().makeTranslation(-40,0,-4));
  mesh.instanceMatrix.needsUpdate=true;
  draw(cam,()=>assert.equal(mesh.visible,x===0));
  assert(mesh.visible);
}
console.log('PASS 周末日程、道路重开、实例可见性恢复');
