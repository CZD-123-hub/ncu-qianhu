import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CampusTerrain } from '../src/terrain.js';
import { roadCentre, walks } from '../src/campusAxis.js';
import { axisKerbs, lipHeight, runxiHeight } from '../src/roadApproaches.js';

const terrain = new CampusTerrain();
terrain.getHeight = () => 0;
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-5, a+' 与 '+b+' 不符');
terrain.addBridgeDeck(340,-1218,373,-1218,2.2,2,0,t=>runxiHeight(33*t-16.5));
terrain.addFlatDeck(385,-1218,12,6,2.48);
close(runxiHeight(-16.5),.2);
close(runxiHeight(0),2.35);
close(runxiHeight(16.5),.48);
for(let i=0;i<3300;i++){
  const x=i/100-16.5, y=terrain.getWalkHeight(340+i/100,-1218);
  close(y,2+runxiHeight(x));
  assert.ok(Math.abs(terrain.getWalkHeight(340+(i+1)/100,-1218)-y)<.0027);
  const a=Math.floor(x*2)/2;
  assert.ok(Math.abs(runxiHeight(a)+(runxiHeight(a+.5)-runxiHeight(a))*(x-a)*2-runxiHeight(x))<.006);
}
const group=new THREE.Group();
const mat=new THREE.MeshStandardMaterial();
axisKerbs(group,{x:0,z:0},0,terrain,mat);
assert.equal(group.children.length,0);
terrain.street.add([-180,2,-330,200,2,-330,-180,2,-300,200,2,-300],[0,2,1,2,3,1]);
axisKerbs(group,{x:0,z:0},0,terrain,mat);
const g=group.children[0].geometry;
assert.ok(g.attributes.position.array.every(Number.isFinite));
for(const w of walks.filter(w=>w.kind==='crossing')){
  for(const side of [-1,1]){
    for(let x=w.x-w.width/2;x<=w.x+w.width/2;x+=.1){
      close(lipHeight(x),0);
      close(terrain.getWalkHeight(x,roadCentre(x)+side*4.29),2);
    }
    for(let i=-20;i<=20;i++){
      const x=w.x+6+i/100;
      assert.ok(terrain.getWalkHeight(x,roadCentre(x)+side*4.29)>2.098);
    }
  }
}
console.log('桥面 3300 点、东端接缝、过街开口和路缘石接缝通过');
