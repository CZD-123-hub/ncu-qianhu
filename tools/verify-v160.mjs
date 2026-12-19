import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CharacterSystem} from '../src/characters.js';
import {westWindows,buildTowerReturn} from '../src/libraryFacade.js';
import {batchStaticContainer,staticViewFilter} from '../src/perfOptimizer.js';

// 04:42 画面作透视近似，墙左右边界分别取 395 和 546。
const panes=westWindows();
assert.equal(panes.length,88);
for(let row=0;row<14;row++){
  // 高度由 verify-west-photo 的透视校正验证，此处保留 v160 横轴、分组与总量约束。
  const windows=panes.filter(p=>Math.abs(p[1]-(66.8-row*3.27))<.01);
  assert.equal(windows.length,row>=4&&row<10?8:5);
  const pixel=x=>395+(21.48-x)*151/40.2;
  assert.ok(Math.abs(pixel(windows[0][0])-418)<6);
  assert.ok(Math.abs(pixel(windows[1][0]+windows[1][2]/2)-450)<6);
  assert.ok(Math.abs(pixel(windows.at(-1)[0]-windows.at(-1)[2]/2)-516)<6);
}
const boxes=[];
buildTowerReturn((...args)=>boxes.push(args),'stone','metal','glass');
const north=boxes.find(([mat,x])=>mat==='glass'&&x>21);
assert.ok(north&&north[5]>52&&north[6]>32);
assert.equal(boxes.filter(([,x])=>x===21.98).length,30);

const group=new THREE.Group(),material=new THREE.MeshStandardMaterial();
for(const x of [-10,100,10]){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1,10,10,10),material);
  mesh.position.set(x,0,-50);group.add(mesh);
}
batchStaticContainer(group,true);
const draw=staticViewFilter(group),geo=group.children[0].geometry;
const camera=new THREE.PerspectiveCamera(55,1,.1,200);
let version;
for(const x of [0,0,100,0]){
  camera.position.x=x;
  draw(camera,()=>{
    if(x===100){assert.equal(geo.drawRange.count,3600);return;}
    assert.equal(geo.drawRange.count,7200);
    assert.equal(geo.index.array[3600],7200);
    if(version!==undefined)assert.equal(geo.index.version,version);
    version=geo.index.version;
  });
  assert.equal(geo.index,null);
  assert.equal(geo.drawRange.count,Infinity);
}

function walker(x,z,dx,dz){
  const root=new THREE.Group();
  return {inst:{root,model:root,bones:{},mixer:{time:0},express(){},setState(){},advance(){}},
    pts:[[x,z],[x+dx*90,z+dz*90]],lens:[90,90],total:180,
    dist:0,speed:1.35,zone:'plaza',priority:0,behavior:'walk',
    wx:x,wz:z,avoidX:0,avoidZ:0,groundY:()=>0};
}

for(const dt of [.05,1/60])for(const rain of [false,true])for(const angle of [60,75,90,115]){
  const c=Object.create(CharacterSystem.prototype);
  const a=angle*Math.PI/180,u=Math.cos(a),v=Math.sin(a);
  const list=c.pedestrians=[];
  for(let i=0;i<16;i++)list.push(walker(-5-i*1.82,0,1,0));
  const guest=walker(-5.2*u,-5.2*v,u,v);
  list.push(guest);
  let min=Infinity,passed=Infinity;
  for(let t=0;t<34;t+=dt){
    c.update(dt,{x:0,z:20},false,8,rain?'rain':'clear');
    if(guest.dist>7.5)passed=Math.min(passed,t);
    for(const q of list)if(q!==guest)min=Math.min(min,Math.hypot(guest.wx-q.wx,guest.wz-q.wz));
  }
  const last=list[15].wx;
  assert.ok(min>1.4&&passed<13&&last>10&&!guest.crossTicket);
  console.log(dt,rain,angle,min.toFixed(2),passed.toFixed(1),last.toFixed(1));
}
