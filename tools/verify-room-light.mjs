import assert from 'node:assert/strict';
import * as THREE from 'three';
import {renderRoom,daylight} from '../src/roomLight.js';
import {deskFinish} from '../src/deskFinish.js';

const env={
  sunDir:new THREE.Vector3(-.8,.6,0),sunColor:new THREE.Color('#ffeacf'),
  sun:{intensity:3},macroSun:{intensity:1},nightFactor:0,weather:'clear'
};
const patch=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial());
patch.userData={daylight:'patch',center:2};
const lamp=new THREE.PointLight(0xffffff,10);
const room={nodes:[patch,lamp]};
const manager={rooms:new Map([['library',room]])};
const scene=new THREE.Scene();
scene.environmentIntensity=.93;
const renderer={render(){
  assert.ok(env.sun.intensity<1&&env.macroSun.intensity===0);
  assert.ok(scene.environmentIntensity<.93);
}};
const render=()=>renderRoom(renderer,scene,null,manager,'library',env);
assert.equal(daylight('library5',env).beam,0);
render();
assert.ok(patch.visible);
const lit=lamp.intensity;
for(const weather of ['overcast','rain','fog']){
  env.weather=weather;
  render();
  assert.ok(!patch.visible&&lamp.intensity>lit);
}
env.weather='clear';
env.nightFactor=1;
render();
assert.equal(patch.visible,false);
const probe={},sky={},bg={};
env.activeHdriTex=bg;
env._localEnvRT={texture:probe};
env.hdriCache={day:{bg,env:sky}};
scene.environment=probe;scene.environmentRotation.y=.25;scene.backgroundRotation.y=.82;
renderer.render=()=>{
  assert.equal(scene.environment,sky);
  assert.equal(scene.environmentRotation.y,.82);
  throw Error('模拟绘制中断');
};
assert.throws(render,/模拟绘制中断/);
assert.equal(scene.environment,probe);
assert.equal(scene.environmentRotation.y,.25);
assert.equal(env.sun.intensity,3);
assert.equal(env.macroSun.intensity,1);
assert.equal(scene.environmentIntensity,.93);
assert.equal(deskFinish('#cccccc').map,deskFinish('#ffffff').map);
const {facades}=await import('../src/windowViews.js');
const {readFileSync}=await import('node:fs');
const {buildings}=JSON.parse(readFileSync(new URL('../public/world/world.json',import.meta.url),'utf8'));
const [x,,z]=facades.library;
assert.ok(!buildings.some(b=>!b.rot&&Math.abs(z-b.cz)<b.d/2&&Math.abs(x-b.cx)<b.w/2+1),'一楼窗景取景面穿入楼体');
console.log('窗向、日夜、阴雨雾、补光、绘制中断恢复与共享木纹通过');
