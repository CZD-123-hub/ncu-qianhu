import assert from 'node:assert/strict';
import {DirectionalLight,Vector3} from 'three';
import {apronShade} from '../src/apronShade.js';
import {alignShadow,targetExposure,adaptExposure,daylightBalance,renderOutside} from '../src/lighting.js';

let count=0;
for(const [range,size,distance] of [[24,2048,160],[28,2048,160],[168,1024,240]]){
  const light=new DirectionalLight();
  const {camera,mapSize}=light.shadow;
  mapSize.set(size,size);
  Object.assign(camera,{left:-range,right:range,top:range,bottom:-range});
  camera.updateProjectionMatrix();
  for(const direction of [[1,.08,.4],[-.1,.99,.03],[-.7,.4,-.8],[.18,.35,-.85]]){
    const dir=new Vector3(...direction).normalize();
    let prev;
    for(let i=0;i<40;i++){
      const pos=new Vector3(191+i*1.6,2.6+Math.sin(i),-64-i*8);
      alignShadow(light,pos,dir,distance);
      light.updateMatrixWorld();
      light.shadow.updateMatrices(light);
      const p=new Vector3(191,3,-102).project(camera).multiplyScalar(size/2);
      if(prev)for(const axis of ['x','y']){
        const delta=p[axis]-prev[axis];
        assert.ok(Math.abs(delta-Math.round(delta))<1e-7);
      }
      assert.ok(light.target.position.distanceTo(pos)<range*2/size);
      prev=p;
      count++;
    }
  }
}
const sunDir=new Vector3(0,.8,-.6),env={sunDir,weather:'clear',nightFactor:0};
const away=sunDir.clone().negate();
assert.ok(targetExposure(env,sunDir,false)<targetExposure(env,away,false));
assert.equal(targetExposure(env,sunDir,true),1.04);
env.nightFactor=1;
assert.equal(targetExposure(env,sunDir,false),targetExposure(env,away,false));
console.log(count,'个阴影位置和昼夜测光检查通过');

// 同一时段只解码一次。失败后应能重试，局部反射采集失败也应恢复主场景状态。
const {EnvironmentSystem}=await import('../src/environment.js');
const system=Object.create(EnvironmentSystem.prototype);
let requests=0;
system._loadHdri=async key=>{requests++;if(requests===1)throw Error('模拟首次加载失败');return key};
const first=system._ensureHdri('sunset');
assert.equal(system._ensureHdri('sunset'),first);
await assert.rejects(first);
assert.equal(await system._ensureHdri('sunset'),'sunset');
assert.equal(requests,2);
const sky={bg:{},env:{}},avatar={visible:true};
Object.assign(system,{
  renderer:{shadowMap:{needsUpdate:true}},quality:{id:'medium'},
  activeHdriTex:sky.bg,hdriCache:{day:sky},sunGlow:{visible:true},
  scene:{environmentRotation:{y:0},backgroundRotation:{y:1.4}},
  cubeCam:{position:new Vector3(),update(){throw Error('模拟采集失败')}},
  cubeRT:{texture:{}},pmrem:{fromCubemap:()=>({texture:'local',dispose(){}})}
});
system.captureLocalEnv(new Vector3(),false,avatar);
assert.equal(system.scene.environment,sky.env);
assert.equal(system.scene.environmentRotation.y,1.4);
assert.ok(system.renderer.shadowMap.needsUpdate&&avatar.visible&&system.sunGlow.visible);
system.cubeCam.update=()=>{};
system.captureLocalEnv(new Vector3(),false,avatar);
assert.equal(system.scene.environment,'local');
assert.equal(system.scene.environmentRotation.y,0);
assert.ok(system.renderer.shadowMap.needsUpdate&&avatar.visible&&system.sunGlow.visible);
console.log('天空加载去重、失败重试和反射方向检查通过');

Object.assign(system,{timeHours:12,nightFactor:0,season:'summer',weather:'clear'});
system.captureLocalEnv(new Vector3(),false,avatar);
system.timeHours+=1/360;
system._applyHdriEntry(sky,1,.8,1.45);
assert.equal(system.scene.environment,'local');
assert.equal(system.scene.environmentRotation.y,0);
system.timeHours=12.3;
system._applyHdriEntry(sky,1,.8,1.45);
assert.equal(system.scene.environment,sky.env);
assert.equal(system.scene.environmentRotation.y,1.45);
assert.equal(system._lastEnvX,Infinity);

const sun=daylightBalance(.8,0,'clear'),rain=daylightBalance(.8,0,'rain');
assert.ok(rain.sun<sun.sun && rain.softness>sun.softness);
for(const y of [-.051,-.049])assert.equal(daylightBalance(y,.7,'clear').sun,0);
for(const weather of ['clear','overcast','fog','rain','after_rain']){
  for(let i=0;i<1440;i++){
    const a=i*Math.PI/720,solarDirection=new Vector3(Math.sin(a),-Math.cos(a),0);
    const nightFactor=Math.max(0,Math.min(1,(.08-solarDirection.y)*5));
    const exposure=targetExposure({weather,solarDirection,nightFactor},solarDirection,false);
    assert.ok(exposure>.65 && exposure<1.2);
  }
}
for(const target of [.72,1.13]){
  const step=fps=>Array.from({length:fps}).reduce(x=>adaptExposure(x,target,1/fps),1);
  assert.ok(Math.abs(step(30)-step(60))<1e-10);
}

const geo=apronShade([{cx:0,cy:0,cz:0,w:55,d:20,rotY:.7}]).geometry;
geo.computeVertexNormals();
for(let i=0;i<16;i++){
  assert.ok(geo.attributes.normal.getY(i)>.99);
  if(i>=4)assert.ok(geo.attributes.color.getW(i)<geo.attributes.color.getW(i-4));
}
const cloudMesh={position:new Vector3(),visible:false};
const view={position:new Vector3(10,4,20)};
assert.throws(()=>renderOutside({render(){
  assert.ok(cloudMesh.visible && cloudMesh.position.equals(view.position));
  throw Error('模拟云层预览中断');
}}, {},view,{cloudMesh,weather:'clear'}),/模拟云层/);
assert.ok(!cloudMesh.visible && cloudMesh.position.length()===0);
console.log('反射保留与失效、天气光比、全天曝光、墙根阴影和云层恢复通过');
