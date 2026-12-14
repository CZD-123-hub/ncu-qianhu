import assert from 'node:assert/strict';
import {Group,Mesh,BoxGeometry,ShaderLib,MeshStandardMaterial} from 'three';
import {treeStem} from '../src/foliage.js';
import {exposedRoot} from '../src/axisGarden.js';
import {bakeArchitecturalVertexAO} from '../src/aoBaker.js';
import {applyGroundMacroShader,GROUND_ENV_UNIFORMS} from '../src/photoRealShader.js';

for(const [height,tip,segments] of [[11,.08,7],[3.9,.18,6],[4.4,.18,6]]){
  const geometry=treeStem(height,tip,segments);
  const {position,uv,normal}=geometry.attributes;
  assert.equal(position.count,segments*5*3);
  const sizes=[[],[],[]];
  for(let i=0;i<position.count;i++){
    const y=position.getY(i);
    const ring=y<.1?0:y<1?1:2;
    sizes[ring].push(Math.hypot(position.getX(i),position.getZ(i)));
    if(i<segments*12)assert.ok(Math.abs(uv.getY(i)*2.15-y)<.00001);
    else assert.ok(normal.getY(i)>.99);
  }
  assert.ok(Math.min(...sizes[0])>Math.max(...sizes[1]));
  assert.ok(Math.min(...sizes[1])>Math.max(...sizes[2]));
  assert.ok(Math.max(...sizes[0])<=.42001);
}
for(const options of [{pavingCells:6,cutStone:true},{asphalt:true},{finish:'deck'},{track:true}]){
  const mat=applyGroundMacroShader(new MeshStandardMaterial({emissiveIntensity:0}),options);
  const scene=new Group(),group=new Group();
  scene.add(group);
  const slab=new Mesh(new BoxGeometry(10,.25,10),mat);
  group.add(slab,new Mesh(new BoxGeometry(1,1,1),mat));
  bakeArchitecturalVertexAO(scene);
  assert.notEqual(slab.material,mat);
  const program={...ShaderLib.standard,uniforms:{}};
  slab.material.onBeforeCompile(program);
  assert.equal(program.uniforms.uWetness,GROUND_ENV_UNIFORMS.uWetness);
  assert.equal(program.fragmentShader.includes('vec3 prGradient'),Boolean(options.pavingCells));
  assert.ok(!program.fragmentShader.includes('NaN'));
}
for(let i=0;i<30;i++){
  const {position,uv}=exposedRoot(i*.43).attributes;
  for(let j=0;j<position.count;j++){
    if(uv.getY(j)===0)assert.ok(position.getY(j)+.624<.608);
    if(uv.getY(j)===1)assert.ok(Math.hypot(position.getX(j),position.getZ(j))<.18);
  }
}
console.log('树干根颈、顶盖、纹理比例及四种地面材质分支通过');
