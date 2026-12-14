import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {fitFeet} from '../src/footing.js';
import {motionController} from '../src/motion.js';
import * as T from 'three';
import fs from 'node:fs';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1});
let frames=0,failures=0;
for(const female of [false,true]){
const buf=fs.readFileSync(female?'public/props/character_f.glb':'public/props/character.glb');
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
const stairs=Array.from({length:20},(_,j)=>({z:3.2-.32*(j+.5),y:.175*(j+1)}));

for(const speed of [.96,1.85])for(const hz of [24,30,45,60,90,120])for(const phase of [0,.25,.5,.75]) for(const mode of ['flat','up','down','turn','diagonal']){
 const model=clone(gltf.scene),mixer=new T.AnimationMixer(model),get=n=>model.getObjectByName(n);
 const root=new T.Group(),bones={},actions={};root.add(model);model.rotation.y=Math.PI;model.scale.setScalar((female?.94:.97));
 let shoes;model.traverse(o=>{if(o.name.includes('Footwear'))shoes=o});
 for(const s of ['Left','Right'])for(const k of ['UpLeg','Leg','Foot'])bones[s[0].toLowerCase()+k]=get(s+k);
 for(const clip of gltf.animations)actions[clip.name]=mixer.clipAction(clip);
 const inst={model,root,bones,shoes,footShadow:new T.Group()},motion=motionController(mixer,actions,model,bones,female?'female':'male',(female?.94:.97)),v=new T.Vector3();
 const down=mode==='down',flat=mode==='flat',dir=down?1:-1,dt=1/hz;
 const ground=(x,z)=>{if(flat)return 0;if(z< -3.2)return 3.5;let h=0;for(const s of stairs)if(Math.abs(z-s.z)<=.1601&&s.y>h)h=s.y;return h};
 const rate=speed/(1.55*(female?.94:.97));
 motion.setState('Walk',0,rate);actions.Walk.time=phase*actions.Walk.getClip().duration;
 root.rotation.y=down?Math.PI:0;
 let smooth=down?3.5:0,total=0,hit=0;
 for(let frame=0;frame<=(9/speed+1)*hz;frame++){
   const t=frame*dt;
   const hold=mode==='turn'?Math.min(1,Math.max(0,t-4.3/speed)):0;
   const z=dir*((t-hold)*speed-4.38);
   if(mode==='turn')root.rotation.y=Math.PI*Math.sin(hold*Math.PI);
   if(mode==='diagonal')root.rotation.y=.49*Math.cos(z*1.8);
   const h=ground(-3.75,z);smooth+=(h-smooth)*(1-Math.exp(-22*dt));
   root.position.set(-3.75+(mode==="diagonal"?.25*Math.sin(1.8*z):0),smooth,z);motion.advance(dt);fitFeet(inst,ground,dt);root.updateMatrixWorld(true);
   if(Math.abs(z)>3.2)continue;
   total++;frames++;let penetration=0;
   for(let j=0;j<shoes.geometry.attributes.position.count;j++){
     shoes.getVertexPosition(j,v).applyMatrix4(shoes.matrixWorld);
     if(Math.abs(v.x+3.75)>1.23)continue; const k=Math.floor((3.2-v.z)/.32);
     const step=stairs[k];
     if(!flat&&!step)continue;
     const y=flat?0:step.y,inside=flat?1:.16-Math.abs(v.z-step.z);
     const depth=Math.min(inside,y-v.y,v.y-y+.18);
     penetration=Math.max(penetration,depth);
   }
   if(penetration>.02)hit++;
 }
 if(hit)console.log(female,hz,speed,phase,mode,total,hit);
 failures+=hit;mixer.stopAllAction();
}
}
if(failures)throw Error(`穿入超过两厘米 ${failures} 帧`);
console.log('PASS 480 组，检测帧数',frames);
