import { fitFeet,soleGradient } from '../src/footing.js';
import { motionController } from '../src/motion.js';
import assert from 'node:assert/strict';
import * as T from 'three';
import fs from 'node:fs';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
// 横坡、错台和窄缝。台阶不应让脚踝按高度突变侧翻。
assert.equal(soleGradient(1,1.02,1,.11),0);
assert.equal(soleGradient(1,1.14,1.07,.11),0);
assert.equal(soleGradient(1,1,1,0),0);
assert.ok(Math.abs(soleGradient(1,1.022,1.011,.11)-.2)<1e-8);
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1});
for(const suffix of ['','_f']){
  const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(fs.readFileSync('public/props/character'+suffix+'.glb').buffer,'');
  const model=gltf.scene,mixer=new T.AnimationMixer(model);
  const get=n=>model.getObjectByName(n);
  const root=new T.Group(),bones={},actions={};
  root.add(model);
  model.rotation.y=Math.PI;
  model.scale.setScalar(suffix ? .94 : .97);
  let shoes;
  model.traverse(o=>{if(o.name.includes('Footwear'))shoes=o});
  for(const s of ['Left','Right'])for(const k of ['UpLeg','Leg','Foot'])bones[s[0].toLowerCase()+k]=get(s+k);
  for(const clip of gltf.animations)actions[clip.name]=mixer.clipAction(clip);
  const motion=motionController(mixer,actions,model,bones,suffix?'female':'male',model.scale.x);
  const inst={model,root,bones,shoes,footShadow:new T.Group()};
  const v=new T.Vector3();
  function gap(ground){
    root.updateMatrixWorld(true);
    let min=Infinity;
    for(let j=0;j<shoes.geometry.attributes.position.count;j++){
      shoes.getVertexPosition(j,v).applyMatrix4(shoes.matrixWorld);
      min=Math.min(min,v.y-ground(v.x,v.z));
    }
    return min;
  }
  for(const [cross,slope] of [[0,0],[0,.24],[0,-.24],[.2,0],[-.2,0],[.13,.16],[-.13,-.16]]){
    const ground=(x,z)=>1.5+slope*z+cross*x;
    root.rotation.y=.15;
    root.position.set(0,1.5,0);
    for(const state of ['Idle','Walk','Run']){
      motion.setState(state,0);
      const before=[],after=[];
      for(let i=0;i<60;i++){
        const dt=actions[state].getClip().duration/60;
        motion.advance(dt);
        before.push(gap(ground));
        fitFeet(inst,ground,dt);
        after.push(gap(ground));
        assert.ok(after.every(Number.isFinite));
      }
      // 输出依次为修正前最低点、修正后最低点、修正后双脚中较低一只的最高离地量，单位毫米。
      const mm=n=>Math.round(n*1000);
      assert.ok(Math.min(...after)>-.009,'鞋底穿地超出 9 毫米');
      if(state!=='Run')assert.ok(Math.max(...after)<.012,'支撑脚离地超过 12 毫米');
      const snapshot=bones.lFoot.quaternion.clone();
      fitFeet(inst,ground,0,0);
      assert.ok(snapshot.equals(bones.lFoot.quaternion));
      console.log(suffix||'m',cross,slope,state,...[Math.min(...before),Math.min(...after),Math.max(...after)].map(mm));
    }
  }
}
