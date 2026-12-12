import assert from 'node:assert/strict';
import {straight,radius,laneWidth,runningLine} from '../src/athletics.js';
assert.ok(Math.abs(straight*2+2*Math.PI*(radius+.30)-400)<.01);
for(let i=0;i<8;i++){
  const line=runningLine(i);
  for(let j=0;j<line.length;j++){
    const [x,z]=line[j],[u,v]=line[(j+1)%line.length];
    for(let k=0;k<=10;k++){
      const a=x+(u-x)*k/10,b=z+(v-z)*k/10;
      const d=Math.hypot(a,Math.max(0,Math.abs(b)-straight/2));
      assert.ok(Math.abs(d-radius-(i+.5)*laneWidth)<.04);
      assert.ok(d<radius+8*laneWidth && Math.abs(a)<56.32 && Math.abs(b)<90.88);
    }
  }
}
console.log('8 条分道及弯道采样通过');
