import assert from 'node:assert/strict';
import {travelLedger} from '../src/travelLedger.js';

const blocked=(x,z)=>x>7&&x<13&&Math.abs(z)<3;
const physics={terrain:{getWalkHeight:()=>1,street:{height:()=>1}},
  _resolveHardBoxes:(x,y,z)=>blocked(x,z)?[30,z]:[x,z]};
const doors=new Map([['dorm',[0,0]],['classroom',[20,0]]]);
for(const count of [60,24]){
  const students=Array.from({length:count},(_,i)=>({destination:'classroom',pace:.8+i/count}));
  const ledger=travelLedger(physics,doors,students);
  for(let day=0;day<7;day++){
    for(const s of students)s.destination='classroom';
    const visited=new Set();
    for(let frame=0;frame<1200;frame++){
      ledger.update(.05);
      for(const s of students){
        assert(!blocked(s.location.x,s.location.z));
        if(s.activeStop==='classroom')visited.add(s);
        if(s.location.x>5)s.destination='dorm';
      }
    }
    assert.equal(visited.size,count);
    assert(students.every(s=>s.activeStop==='dorm'&&!s.trip));
    assert.equal(ledger.paths.size,2);
    for(const path of ledger.paths.values())assert(path.length>20);
  }
}
console.log('PASS 双档七日绕障、共享路径、途中改道与返宿');
