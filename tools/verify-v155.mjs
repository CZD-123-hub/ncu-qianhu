import assert from 'node:assert/strict';
import * as THREE from 'three';
import {nearbyInstances} from '../src/perfOptimizer.js';
import {roomMap} from '../src/roomMap.js';
import {followDiner} from '../src/routines.js';

const group=new THREE.Group(),pts=[[0,0,0],[67,0,0],[268,0,0]];
for(let j=0;j<3;j++){
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial(),3);
  pts.forEach(([x],i)=>{
    mesh.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,j,0));
    if(j===2)mesh.setColorAt(i,new THREE.Color(i/4,.5,1));
  });
  group.add(mesh);
}
nearbyInstances(group,pts,110);
for(const [x,ids] of [[0,[0,1]],[260,[2]],[500,[]],[120,[1]],[0,[0,1]]]){
  group.updateDistanceDetail(x,0,false);
  for(const m of group.children){
    assert.equal(m.count,ids.length);
    ids.forEach((id,k)=>{
      assert.equal(m.instanceMatrix.array[k*16+12],pts[id][0]);
      if(m.instanceColor)assert.equal(m.instanceColor.array[k*3],id/4);
    });
  }
}

for(const dt of [1/60,.05,.08]){
  const root=new THREE.Group(),outside=new THREE.Group();
  outside.add(root);
  const inst={root,bones:{},model:root,setState(){}};
  const meal={index:4,position:new THREE.Vector3(5.04,0,-5.6)};
  const seat={x:3.42,z:5.58};
  const room={root:new THREE.Group(),seats:[seat],commuter:{inst,meal},physics:{},
    map:roomMap({width:24,depth:20},[],{x:0,z:9}),interiorAnimators:[],interiorNpcs:[]};
  const others=[[5,0],[4,-1],[6,1]].map(([x,z])=>{
    const root=new THREE.Group();
    root.position.set(x,0,z);
    room.interiorNpcs.push({inst:{root}});
    return root.position;
  });
  const release=followDiner(room);
  const tick=room.interiorAnimators[0];
  room.playerPos={x:5.04,z:6.62,y:0};
  for(let t=0;t<20;t+=dt){
    const old=root.position.clone();
    tick(dt);
    assert.ok(old.distanceTo(root.position)<=dt*1.26+.0001);
    for(const q of others)assert.ok(q.distanceTo(root.position)>.8);
  }
  assert.equal(meal.index,4);
  room.playerPos=null;
  for(let t=0;t<75&&!meal.done;t+=dt)tick(dt);
  assert.ok(meal.done&&meal.returned&&!seat.reserved);
  release();
  assert.equal(root.parent,outside);
}
console.log('PASS 停车实例及颜色往返、三人交会、目的地占用与恢复、就餐回收');
