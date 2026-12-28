import {walkingArms,motionController} from '../src/motion.js';
import {CharacterSystem} from '../src/characters.js';
import {AnimationMixer,Vector3,MeshStandardMaterial} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {torsoShape} from '../src/bodyShape.js';

globalThis.self=globalThis;
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(()=>({name:'geometryOnly',loadMaterial:async()=>new MeshStandardMaterial()}));
for(const name of ['character','character_f']){
  const data=readFileSync('public/props/'+name+'.glb');
  const {scene,animations}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const invalid=n=>{
    let count=0;
    for(let i=0;i<n.count;i++){
      const len=Math.hypot(n.getX(i),n.getY(i),n.getZ(i));
      if(!(len>.9&&len<1.1))count++;
    }
    return count;
  };
  let total=0;
  scene.traverse(m=>{
    if(!m.isSkinnedMesh)return;
    const source=m.geometry;
    const old=source.clone();old.computeVertexNormals();
    const before=invalid(old.attributes.normal);
    for(let i=0;i<8;i++){
      m.geometry=source;torsoShape(m,i);
      const n=m.geometry.attributes.normal;
      assert.equal(invalid(n),0,m.name+' 体型 '+i);
      if(/Teeth|Eye/.test(m.name))assert.ok(m.geometry===source,m.name);
    }
    total+=source.attributes.normal.count;
    if(before)console.log(m.name,'旧算法异常法线',before);
  });
  // 在两套实际骨架上完整采样一步，比较正常摆臂、收臂、握伞三种状态。
  const bones={},walk=animations.find(clip=>clip.name==='Walk');
  scene.traverse(b=>{if(b.isBone)bones[b.name]=b;});
  for(const [prefix,short] of [['Left','l'],['Right','r']]){
    for(const key of ['Arm','ForeArm','Hand'])bones[short+key]=bones[prefix+key];
    bones[short+'Finger']=bones[prefix+'HandMiddle1'];
  }
  const mixer=new AnimationMixer(scene);
  const motion=motionController(mixer,{Walk:mixer.clipAction(walk)},scene,bones,name,1);
  const umbrella=CharacterSystem.prototype._createUmbrellaMesh.call({});
  bones.Spine2.add(umbrella);
  const actor={bones,model:scene,umbrella,armGuard:1};
  motion.setState('Walk',0);
  const point=new Vector3();
  const span=()=>Math.max(...[bones.lHand,bones.rHand].map(b=>Math.abs(scene.worldToLocal(b.getWorldPosition(point)).x)));
  let base=0,tucked=0,grip=0;
  for(let i=0;i<32;i++){
    motion.advance(walk.duration/32);
    base=Math.max(base,span());
    umbrella.visible=false;
    walkingArms(actor);
    tucked=Math.max(tucked,span());
    for(const mode of ['walk','phone_walk']){
      motion.advance(0);
      umbrella.visible=true;
      walkingArms(actor,mode);
      const knuckle=mode==='walk'?bones.rFinger:bones.lFinger;
      umbrella.worldToLocal(knuckle.getWorldPosition(point));
      grip=Math.max(grip,Math.hypot(point.x,point.z));
    }
  }
  console.log({base,tucked,grip});
  assert.ok(tucked<=base&&tucked<.31&&grip<.04);
  assert.ok(total>1000);console.log('PASS',name,total,'vertices x 8');
}
