import assert from 'node:assert/strict';
import * as THREE from 'three';
import {treeDetail} from '../src/foliage.js';
import {DistanceCuller} from '../src/perfOptimizer.js';
import {doorViews} from '../src/doorViews.js';

const root=new THREE.Group(), geo=new THREE.BoxGeometry(), mat=new THREE.MeshBasicMaterial();
const xs=[92,160,390,500];
const make=()=>new THREE.InstancedMesh(geo,mat,xs.length);
const crowns=make(),trunks=make();
xs.forEach((x,i)=>{
  for(const mesh of [trunks,crowns])mesh.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,0,0));
  crowns.setColorAt(i,new THREE.Color(i/4,.2,.3));
});
root.updateDistanceDetail=treeDetail(root,[{trunks,crowns}],geo,mat,mat,true);
const cards=root.children[0];
const prop=new THREE.Group();
prop.userData.cullDist=100;
root.add(prop);
const c=new DistanceCuller();
let passes=0;
prop.updateDistanceDetail=()=>passes++;
c.collectFromScene(root);
const at=(x,force=false)=>c.update(.2,{x,z:0},force);
const positions=m=>Array.from({length:m.count},(_,i)=>m.instanceMatrix.array[16*i+12]);
function check(near,far){
  assert.deepEqual(positions(trunks),near);
  assert.deepEqual(positions(crowns),near);
  assert.deepEqual(positions(cards).sort((a,b)=>a-b),far);
  assert.equal(cards.visible,far.length>0);
  near.forEach((x,i)=>assert.equal(crowns.instanceColor.array[i*3],xs.indexOf(x)/4));
}
at(0);
check([92],[160,390]);
const versions=()=>[trunks,crowns,cards].map(m=>m.instanceMatrix.version);
const initial=versions();
for(let i=0;i<50;i++)at(0);
assert.equal(passes,1);
for(let i=0;i<20;i++){at(-6);at(0)}
assert.deepEqual(versions(),initial);
at(-8);
check([],[92,160,390]);
at(-15);
check([],[92,160]);
at(100);
check([92,160],[390]);
at(103);
assert.ok(prop.visible);
at(106);
assert.ok(!prop.visible);
at(103);
assert.ok(!prop.visible);
at(104,true);
check([92,160],[390]);
at(500);
check([500],[160,390]);
at(-900);
check([],[]);
at(0,true);
check([92],[160,390]);
console.log('静止 50 次仅首轮计算，边界往返 20 次无额外矩阵上传标记，传送、树色与远近景互斥通过');

// 多区块共用一组远树，反复交换末项。模拟 GPU 只收到声明的局部更新。
const forest=new THREE.Group();
const chunks=Array.from({length:8},(_,k)=>{
  const crowns=make(),trunks=make();
  for(let i=0;i<4;i++){
    crowns.setMatrixAt(i,new THREE.Matrix4().makeTranslation(k*98+i*14,0,k*4));
    crowns.setColorAt(i,new THREE.Color());
  }
  return {crowns,trunks};
});
const update=treeDetail(forest,chunks,geo,mat,mat,true);
const farMesh=forest.children[0],attr=farMesh.instanceMatrix;
const gpu=attr.array.slice();
for(let i=0;i<240;i++){
  const x=Math.round(560*Math.sin(i*.065))+340;
  update(x,0,true);
  if(i%3===0)continue;
  assert.ok(attr.updateRanges.length<=1);
  for(const {start,count} of attr.updateRanges)gpu.set(attr.array.subarray(start,start+count),start);
  attr.clearUpdateRanges();
  const expected=[];
  for(let k=0;k<8;k++){
    const near=[];
    for(let j=0;j<4;j++){
      const u=k*98+j*14,d=Math.hypot(x-u,k*4);
      if(d<=92)near.push(u);
      else if(d<=390)expected.push(u);
    }
    assert.deepEqual(positions(chunks[k].crowns),near);
  }
  const actual=Array.from({length:farMesh.count},(_,n)=>gpu[16*n+12]);
  assert.deepEqual(actual.sort((a,b)=>a-b),expected);
}
console.log('8 个林地区块、240 次移动和延迟局部上传通过');

// 远树数据量模型。逐米调用，模拟每次绘制后已上传，排除第一次缓冲创建。
const campus=new THREE.Group(),blocks=[];
for(let x=-4;x<6;x++)for(let z=-5;z<5;z++){
  const crowns=new THREE.InstancedMesh(geo,mat,120),trunks=new THREE.InstancedMesh(geo,mat,120);
  for(let i=0;i<120;i++){
    crowns.setMatrixAt(i,new THREE.Matrix4().makeTranslation(150*x+i*43%150,0,150*z+i*71%151));
    crowns.setColorAt(i,new THREE.Color());
  }
  blocks.push({crowns,trunks});
}
const walk=treeDetail(campus,blocks,geo,mat,mat,true);
walk(0,0);
const buffer=campus.children[0].instanceMatrix;
let bytes=0;
for(let i=1;i<=400;i++){
  buffer.clearUpdateRanges();
  const version=buffer.version;
  walk(i,0);
  if(version!==buffer.version)bytes+=4*(buffer.updateRanges[0]?.count??buffer.array.length);
}
const full=Math.floor(400/6)*buffer.array.byteLength;
assert.ok(bytes>0&&bytes<full/2);
console.log('模拟 12000 株直行 400 米，远景矩阵声明上传字节',bytes,'全量更新对照',full);

// 在室内朝外看。门在视野外时不提交绘制，返回时立即刷新。
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1,.1,100);
camera.position.set(0,1.5,2);
const interiors={activeId:'library',exitDoor:{x:0,z:0,yaw:0},root:new THREE.Group()};
let draws=0;
const renderer={getRenderTarget(){return null},setRenderTarget(){},shadowMap:{needsUpdate:true},render(){draws++}};
const env={timeHours:12,weather:'clear'};
const door=doorViews({scene,camera,renderer,env,player:{pos:camera.position},interiors,exteriorRoot:new THREE.Group(),quality:{id:'low'},
  passages:{ready:()=>true,portals:[{id:'library',x:10,y:2,z:20,yaw:0}]},culler:{update(){}}});
door.update();
assert.equal(draws,1);
camera.position.x=4;
door.update();
assert.equal(draws,1);
camera.position.x=0;
door.update();
assert.equal(draws,2);
env.weather='rain';
door.update();
assert.equal(draws,3);
assert.ok(renderer.shadowMap.needsUpdate&&interiors.root.visible);
console.log('门洞侧向裁剪、重新进入视野、雨天刷新与阴影恢复通过');
