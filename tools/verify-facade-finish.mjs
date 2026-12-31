import assert from 'node:assert/strict';
import {Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,Raycaster,Vector3,ShaderLib} from 'three';
import {buildTreeTemplates,leafSunlight} from '../src/foliage.js';
import {Color} from 'three';
import {windowProfile,stoneCourses,photoWindows} from '../src/facadeFinish.js';
import {applyArchitecturalGIShader} from '../src/photoRealShader.js';
import {bedSurface,buildAxisGarden} from '../src/axisGarden.js';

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
  const top=bedSurface(12.4,5.6,4.1,false,low,12);
  top.computeBoundingBox();
  assert.ok(top.boundingBox.max.y<=.032 && top.boundingBox.min.y>-.097);
  assert.equal(top.index.count/3,low?408:1032);
  assert.ok(top.attributes.normal.getY(0)>.9);
  const garden=new Group();
  buildAxisGarden(garden,{x:0,z:0},[],[{x:405,z:206,w:12,d:8,y:0}],{},low,false);
  const bed=new Group();
  buildAxisGarden(bed,{x:0,z:0},[{x:28,z:-288,w:12.4,d:5.6,y:.61,angle:0}],[],{},low,false);
  const cover=bed.children[0].children.find(m=>m.geometry.attributes.position.count===(low?12:36));
  assert.ok(cover.count>=100 && cover.count<=(low?138:156));
  cover.computeBoundingBox();
  assert.ok(cover.boundingBox.min.z>=-290.8 && cover.boundingBox.max.z<=-285.2);
  assert.ok(cover.boundingBox.min.x>=21.8 && cover.boundingBox.max.x<=34.2);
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

for(const species of ['camphor','ginkgo']){
  const a=buildTreeTemplates(species).crownGeo,b=buildTreeTemplates(species).crownGeo;
  assert.equal(a.attributes.position.count,29*6); // 与 v310 相同的枝团预算
  a.computeBoundingBox();
  const {min,max}=a.boundingBox;
  const height=max.y-min.y,width=Math.max(max.x-min.x,max.z-min.z);
  assert.ok(species==='camphor'?width>height:height>width, species+' 冠幅与高度');
  for(const attr of ['position','color','normal']){
    assert.deepEqual(a.attributes[attr].array,b.attributes[attr].array);
    assert.ok(a.attributes[attr].array.every(Number.isFinite));
  }
}
const noon={solarDirection:{y:.8},sunDir:{y:.65},weather:'clear',nightFactor:0};
assert.equal(leafSunlight(noon),1);
assert.equal(leafSunlight({...noon,solarDirection:{y:-.3}}),0);
assert.equal(leafSunlight({...noon,nightFactor:1}),0);
assert.ok(leafSunlight({...noon,weather:'rain'})<.25);
const keys=new Set();
for(const kind of ['teaching','lab','dorm','canteen','gym']){
  const skyHorizon=new Color('#abcdee');
  const wall=photoWindows(applyArchitecturalGIShader(new MeshStandardMaterial()),kind,{skyHorizon});
  const shader={...ShaderLib.standard,uniforms:{}};
  wall.onBeforeCompile(shader);
  assert.equal(shader.uniforms.uPaneSky.value,skyHorizon);
  assert.match(shader.fragmentShader,/giBaseAO/);
  assert.match(shader.fragmentShader,/texelMetalness.b/);
  assert.doesNotMatch(shader.fragmentShader,/NaN|undefined/);
  keys.add(wall.customProgramCacheKey());
}
assert.equal(keys.size,5);
console.log('树冠复现、日月切换、雨天透光和五种低档窗面材质通过');
