import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CharacterSystem} from '../src/characters.js';
import {galleryOffset,plaqueX,readingWindows} from '../src/libraryFacade.js';
import {CAM_PRESETS} from '../src/config.js';
import {staticViewFilter,batchStaticContainer} from '../src/perfOptimizer.js';

// 固定地面视角的特征点，对比 ref/ncu_library.jpg 的像素位置。
const view=CAM_PRESETS.library_shore_photo;
const cam=new THREE.PerspectiveCamera(view.photoFov,1017/529,.1,1500);
cam.position.set(view.x,4.011,view.z);
cam.rotation.set(view.pitch,view.yaw,0,'YXZ');
cam.updateMatrixWorld();
function error(offset,plaque,low,high){
  const anchors=[[7.7+offset,57.8,14,584,145],[plaque,61.4,16,639,143],
    [plaque,42.2,14,634,197],[low.x,low.y,14.2,575,234],[high.x,high.y,14.2,593,187]];
  return Math.sqrt(anchors.reduce((sum,[x,y,z,u,v])=>{
    const p=new THREE.Vector3(z-133,y+2.35,-264-x).project(cam);
    return sum+((1+p.x)*508.5-u)**2+((1-p.y)*264.5-v)**2;
  },0)/anchors.length);
}
const before=error(0,15.97,{x:2.05,y:19.2},{x:9.75,y:46.5});
const after=error(galleryOffset,plaqueX,readingWindows[0],readingWindows.at(-1));
console.log({before,after});
assert.ok(after<before*.75);

const root=new THREE.Group(),mat=new THREE.MeshStandardMaterial();
for(const x of [-40,0,40]){
  const m=new THREE.Mesh(new THREE.BoxGeometry(),mat);
  m.position.set(x,0,-10);root.add(m);
}
batchStaticContainer(root,true);
const filter=staticViewFilter(root),geo=root.children[0].geometry;
cam.rotation.set(0,0,0);
for(const [i,x] of [-40,0,40].entries()){
  cam.position.set(x,0,0);
  assert.throws(()=>filter(cam,()=>{
    assert.deepEqual(geo.drawRange,{start:i*36,count:36});
    throw Error('中断绘制');
  }),/中断绘制/);
  assert.deepEqual(geo.drawRange,{start:0,count:Infinity});
}

function walker(x,z,dx,dz){
  const root=new THREE.Group();
  return {inst:{root,model:root,bones:{},mixer:{time:0},express(){},setState(){},advance(){}},
    pts:[[x,z],[x+dx*40,z+dz*40]],lens:[40,40],total:80,
    dist:0,speed:1.35,zone:'plaza',priority:0,behavior:'walk',
    wx:x,wz:z,avoidX:0,avoidZ:0,groundY:()=>0};
}
for(const dt of [.05,1/60])for(const rain of [false,true])for(const reverse of [true,false]){
  const c=Object.create(CharacterSystem.prototype);
  const list=c.pedestrians=[];
  for(let i=0;i<4;i++){
    const d=5+i*1.75;
    list.push(walker(-d,0,1,0),walker(d,0,-1,0),walker(0,-d,0,1),walker(0,d,0,-1));
  }
  if(reverse)list.reverse();
  let min=Infinity,jump=0;
  for(let t=0;t<24;t+=dt){
    const last=list.map(p=>[p.wx,p.wz]);
    c.update(dt,{x:0,z:20},false,8,rain?'rain':'clear');
    list.forEach((p,i)=>{
      jump=Math.max(jump,Math.hypot(p.wx-last[i][0],p.wz-last[i][1])/dt);
      for(const q of list.slice(i+1))min=Math.min(min,Math.hypot(p.wx-q.wx,p.wz-q.wz));
    });
  }
  const progress=Math.min(...list.map(p=>p.dist));
  console.log({dt,rain,reverse,min,jump,progress});
  assert.ok(min>.72&&jump<3.6&&progress>21);
}
