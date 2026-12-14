import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {duration,away} from '../src/readerClock.js';
import {plazaFold} from '../src/plazaFold.js';
const views=JSON.parse(readFileSync(new URL('./survey-views.json',import.meta.url)));
assert.equal(views.length,42);
assert.equal(new Set(views.map(v=>String(v[3]))).size,42);
for(const [t,,label,eye] of views){
  assert.ok(t>=0&&t<320&&label&&eye.length===6&&eye.every(Number.isFinite));
}
for(const low of [true,false]){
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
console.log('PASS 42 个机位、两档雕塑、跨区往返与中途折返');
