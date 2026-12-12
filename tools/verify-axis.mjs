import assert from 'node:assert/strict';
import {medianTrees,roadCentre,legalCrossing,onWalk} from '../src/campusAxis.js';
for(const x of [-103,150,0,130,-99,153]){
  const z=roadCentre(x),good=x===-103||x===150;
  for(const d of [-1,1]){
    assert.equal(legalCrossing([x,z-d*3],[x,z+d*3]),good);
    assert.equal(legalCrossing([x,z-d*3],[x,z])&&legalCrossing([x,z],[x,z+d*3]),good);
  }
  if(good)assert.ok(onWalk(x,z));
}
assert.ok(medianTrees.length>=20);
for(const {x,z} of medianTrees)assert.ok(!onWalk(x,z,.48)&&roadCentre(x)-z>4.8);
console.log('隆基路双向过街检查通过');
