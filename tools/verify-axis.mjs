import {nextInstruction} from '../src/walkGuide.js';
import assert from 'node:assert/strict';
import {redEdge,plazaTrees,roadCentre,legalCrossing,onWalk} from '../src/campusAxis.js';
for(const x of [-103,150,0,130,-99,153]){
  const z=roadCentre(x),good=x===-103||x===150;
  for(const d of [-1,1]){
    assert.equal(legalCrossing([x,z-d*3],[x,z+d*3]),good);
    assert.equal(legalCrossing([x,z-d*3],[x,z])&&legalCrossing([x,z],[x,z+d*3]),good);
  }
  if(good){
    assert.ok(onWalk(x,z));
    assert.ok(redEdge(x)<z-4.4);
  }
}
assert.ok(plazaTrees.length>=20);
for(const {x,z} of plazaTrees)assert.ok(!onWalk(x,z,.48)&&z-roadCentre(x)>6);
assert.match(nextInstruction([[0,5],[0,0],[5,0],[10,0]]),/右转/);
assert.match(nextInstruction([[0,5],[0,0],[-5,0],[-10,0]]),/左转/);
assert.match(nextInstruction([[-100,-322],[-103,-322],[-103,-318],[-103,-315]]),/过街/);
console.log('隆基路双向过街检查通过');
