import {plazaHedge} from '../src/axisGarden.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {duration,away} from '../src/readerClock.js';
import {plazaFold} from '../src/plazaFold.js';
const views=JSON.parse(readFileSync(new URL('./survey-views.json',import.meta.url)));
assert.equal(views.length,280);
assert.equal(new Set(views.map(v=>String(v[3]))).size,280);
for(const [t,,label,eye] of views){
  assert.ok((t===null||Number.isInteger(t)&&t>=0&&t<320)&&label&&eye.length===6&&eye.every(Number.isFinite));
}
for(const low of [true,false]){
  for(const [length,h] of [[8.6,.33],[13,.46],[6.8,.33]]){
    const geo=plazaHedge(3.36,length,h,h>.4,low,15);
    geo.computeBoundingBox();
    const {min,max}=geo.boundingBox;
    assert.ok(min.y>=-.001&&max.y<=h+.08&&max.y>=h);
    assert.ok(max.x<=1.681&&min.x>=-1.681&&max.z<=length/2+.001&&min.z>=-length/2-.001);
    assert.ok(15+min.x>10.4+2.65+.16);
    for(const attr of Object.values(geo.attributes))assert.ok(attr.array.every(Number.isFinite));
  }
  for(const mesh of plazaFold(low).children){
    const g=mesh.geometry;
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.y>=1.739&&g.boundingBox.max.y<6.6);
    for(const key of ['position','normal'])assert.ok(g.attributes[key].array.every(Number.isFinite));
    for(const i of g.index.array)assert.ok(i<g.attributes.position.count);
  }
}
for(const dt of [1/30,1/60,.1,2.1]){
 const v={id:'library'};
 for(let t=0;t<80;t+=dt)away(v,dt,false);
 assert.equal(v.id,'library5');assert.equal(v.sit,2);
 for(let t=0;t<80;t+=dt)away(v,dt,true);
 assert.ok(v.finished);
}
const v={id:'library'};
away(v,duration.library+6,false);
assert.equal(v.id,'stairs');
away(v,7,true);assert.equal(v.id,'library');
away(v,10,true);assert.ok(v.finished);
console.log('PASS 280 个机位、两档雕塑、跨区往返与中途折返');
