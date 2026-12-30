import {PerformanceBoost} from '../src/perfBoost.js';
import assert from 'node:assert/strict';
import {PerfMonitor,integratedGraphics,pixelBudget} from '../src/perfHud.js';
import {CustomModelManager} from '../src/modelLoader.js';
import {batchStaticContainer,staticViewFilter} from '../src/perfOptimizer.js';
import * as T from 'three';
assert.equal(integratedGraphics({getExtension:()=>({}),getParameter:()=>'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)'}),true);
assert.equal(integratedGraphics({getExtension:()=>null}),false);
assert(pixelBudget(2560,1186)<.72&&pixelBudget(1139,784)>1);
const monitor=Object.create(PerfMonitor.prototype);
Object.assign(monitor,{frameTimes:[],maxSamples:120});
monitor.update(1);
assert.equal(monitor.frameTimes[0],1000);
assert.equal(monitor._statsFromFrameTimes([1000]).medianFps,1);
assert.equal(monitor._statsFromFrameTimes([10,12,200]).p95Ms,200);
const root=new T.Group(),mat=new T.MeshStandardMaterial();
for(const x of [0,80,-80]){
  const box=new T.Mesh(new T.BoxGeometry(),mat);
  box.position.set(x,0,-6);root.add(box);
}
batchStaticContainer(root,true);
const filter=staticViewFilter(root),camera=new T.PerspectiveCamera(60,1,.1,300);
const mesh=root.children[0];
for(const x of [0,80,-80,0]){
  camera.position.x=x;
  filter(camera,()=>assert.equal(mesh.geometry.drawRange.count,36));
  assert.equal(mesh.geometry.drawRange.count,Infinity);
  assert.equal(mesh.geometry.index,null);
}
globalThis.navigator??={};
const schedule=new PerformanceBoost();
for(const dt of [.02,.03,.04])schedule.tick(dt,{x:1,z:1},true,false);
assert.ok(Math.abs(schedule.takeMeadowDt()-.09)<1e-6);
schedule.tick(.03,{x:1,z:1},true,true);
schedule.tick(.01,{x:1,z:1},true,false);
assert.equal(schedule.takeMeadowDt(),.01);
assert(schedule.shouldUpdate('meadow'));
schedule.tick(.03,{x:30,z:10},true,false);
assert(schedule.shouldUpdate('worldBuilt'));
const ids=[],slots=new Map(),manifest={};
for(const x of [90,10]){
  slots.set(x,{landmark:{x,z:0},preview:{visible:true}});
  manifest[x]={file:x+'.glb'};
}
const manager=Object.assign(Object.create(CustomModelManager.prototype),{slots,manifest,
  loader:{loadAsync:path=>{ids.push(path);return new Promise(()=>{})}}});
const tick=id=>manager.updateDetail({x:0,z:0},{id},{shadowMap:{}});
tick('low');assert.deepEqual(ids,[]);
tick('medium');tick('medium');
assert.deepEqual(ids,['./models/10.glb']);
console.log('帧时间、核显、空间合批复访和高清队列通过');
