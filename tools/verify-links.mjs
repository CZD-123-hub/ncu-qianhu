import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {CampusTerrain} from '../src/terrain.js';
import {PhysicsWorld} from '../src/physics.js';
import {districtLinks} from '../src/districtPaths.js';
import {buildDistrictLinks} from '../src/districtLinks.js';

const terrain=new CampusTerrain(),physics=new PhysicsWorld();
globalThis.fetch=async path=>new Response(fs.readFileSync(path));
await terrain.load('public/world/');
terrain.carveWaterPolygons(JSON.parse(fs.readFileSync('public/world/world.json')).water);
terrain.lawnHeight=(x,z)=>terrain.getHeight(x,z);
await physics.init(terrain);
buildDistrictLinks(new THREE.Group(),terrain,physics,{sidewalkPbr:{map:null}});
physics.syncWorld();
function walk(points){
  const [x,z]=points[0];
  physics.teleport(x,undefined,z);
  let height=terrain.getWalkHeight(x,z),step=0;
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-a,v-b)/.18);
    for(let j=1;j<=n;j++){
      const p=physics.movePlayer((u-a)/n,-.25,(v-b)/n);
      assert(Math.hypot(p.x-a-(u-a)*j/n,p.z-b-(v-b)*j/n)<.05,'路线受阻 '+[p.x,p.z]);
      step=Math.max(step,Math.abs(p.y-height));
      height=p.y;
    }
  }
  assert(step<.3,'步幅高差 '+step);
}
for(const path of [
  [[-493.5,688],[-493.5,711],...districtLinks[0].pts,[-502.3,878.7],...districtLinks[1].pts,districtLinks[2].pts[1]],
  ...districtLinks.slice(3).map(link=>link.pts)
]){
  walk(path);walk([...path].reverse());
}
const bridge=terrain.bridgeDecks[0];
const x=(bridge.x1+bridge.x2)/2,z=(bridge.z1+bridge.z2)/2;
for(const side of [-1,1]){
  physics.teleport(x,undefined,z);
  let p;
  for(let i=0;i<24;i++)p=physics.movePlayer(side*.1,-.1,side*.19);
  assert(Math.hypot(p.x-x,p.z-z)<2.4,'桥栏穿透');
}
console.log('五号门、湖心步桥、北区广场双向通过，桥栏双侧拦截通过');
