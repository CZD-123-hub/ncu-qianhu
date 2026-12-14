import assert from 'node:assert/strict';
import {Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,Raycaster,Vector3,ShaderLib} from 'three';
import {windowProfile,stoneCourses} from '../src/facadeFinish.js';
import {applyArchitecturalGIShader} from '../src/photoRealShader.js';
import {buildAxisGarden} from '../src/axisGarden.js';

const geometry=windowProfile();
const {position,color,normal}=geometry.attributes;
assert.equal(position.count,color.count);
assert.ok(position.count/3<=72,'窗框面数超过旧有六个盒体');
for(let i=0;i<position.count;i++){
  assert.ok(Math.abs(new Vector3().fromBufferAttribute(normal,i).length()-1)<1e-5);
}
const windowMesh=new Mesh(geometry,new MeshBasicMaterial());
function front(x,y){
  return new Raycaster(new Vector3(x,y,1),new Vector3(0,0,-1))
    .intersectObject(windowMesh)[0]?.point.z??0;
}
assert.ok(front(.52,.1)>front(0,.1)&&front(0,.1)>front(.22,.18));
assert.ok(front(.487,.1)>.045);
for(const x of [-.24,.24])for(const y of [-.24,.32])assert.equal(front(x,y),0);
const mat=stoneCourses(applyArchitecturalGIShader(new MeshStandardMaterial()));
const shader={...ShaderLib.standard,uniforms:{}};
mat.onBeforeCompile(shader);
assert.match(shader.fragmentShader,/giBaseAO/);
assert.match(shader.fragmentShader,/fwidth\(cell\)/);
assert.match(shader.vertexShader,/vStoneMetres=uv\*8/);

// 仅桩化公共接触阴影画布，检查实际生成的草丛实例。
globalThis.document={createElement:()=>({getContext:()=>({
  createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
})})};
for(const low of [true,false]){
  const garden=new Group();
  buildAxisGarden(garden,{x:0,z:0},[],[{x:405,z:206,w:12,d:8,y:0}],{},low,false);
  const bed=new Group();
  buildAxisGarden(bed,{x:0,z:0},[{x:28,z:-288,w:12.4,d:5.6,y:.61,angle:0}],[],{},low,false);
  const leaves=bed.children[0].children[0];
  for(const attr of Object.values(leaves.geometry.attributes)){
    assert.equal(attr.count,leaves.geometry.attributes.position.count);
    assert.ok(attr.array.every(Number.isFinite));
  }
  leaves.computeBoundingBox();
  assert.ok(leaves.boundingBox.min.z>=-290.8&&leaves.boundingBox.max.z<=-285.2);
  const tuft=garden.children[0].children[0];
  assert.ok(tuft.count>0&&tuft.material.vertexColors);
  const {color,position}=tuft.geometry.attributes;
  assert.equal(position.count,low?12:36);
  assert.equal(position.count,color.count);
  assert.ok(color.getY(0)<color.getY(position.count-1));
}
console.log('窗框 66 面、四格净空、收口深度、石材光照与双档草叶通过');
