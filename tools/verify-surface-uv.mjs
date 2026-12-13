import assert from 'node:assert/strict';
import {BoxGeometry,Mesh,MeshStandardMaterial,Group,Texture} from 'three';
import {fitSurfaceUV,finishSurface} from '../src/surfaceFinish.js';
import {bakeArchitecturalVertexAO} from '../src/aoBaker.js';

// 宽度不同的两段墙在同一条竖缝上对齐，细分后仍保持每米纹理比例。
const scene=new Group(),group=new Group();
scene.add(group);
const mat=finishSurface(new MeshStandardMaterial({map:new Texture(),emissiveIntensity:0}),'brick');
for(const [w,x] of [[16,-8],[6,3]]){
  const mesh=new Mesh(new BoxGeometry(w,3,1),mat);
  mesh.position.x=x;
  group.add(mesh);
}
bakeArchitecturalVertexAO(scene);
for(const mesh of group.children){
  assert.equal(mesh.material.onBeforeCompile,mat.onBeforeCompile);
  fitSurfaceUV(mesh,mesh.material.userData.metricFinish);
  const {uv,normal,position}=mesh.geometry.attributes;
  for(let i=0;i<position.count;i++){
    if(normal.getZ(i)===1)assert.ok(Math.abs(uv.getX(i)*1.2-position.getX(i)-mesh.position.x)<.00001);
  }
}
for(const [kind,dims] of [['rail',[.13,1.08,.13]],['rail',[24,.14,.14]],['deck',[24,.48,12]],['pavers',[26,.44,118]],['concrete',[3.2,16,104]]]){
  const mesh=new Mesh(new BoxGeometry(...dims),mat);
  const {position,uv}=mesh.geometry.attributes;
  const before=position.array.slice();
  fitSurfaceUV(mesh,kind);
  assert.deepEqual(position.array,before);
  assert.ok(uv.array.every(Number.isFinite));
  for(let i=0;i<uv.count;i+=4){
    const area=(uv.getX(i+1)-uv.getX(i))*(uv.getY(i+2)-uv.getY(i))-
      (uv.getY(i+1)-uv.getY(i))*(uv.getX(i+2)-uv.getX(i));
    assert.ok(Math.abs(area)>1e-6,kind+' 纹理退化');
  }
}
console.log('墙体接缝、烘焙材质及五组构件六面纹理通过');
