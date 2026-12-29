// 在浏览器之外检查 Meshopt 解码后的图集边界、接缝颜色和贴图降级。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Texture,DataTexture} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {registerTrim} from '../src/coreModels.js';

const data=Uint8Array.from(readFileSync('public/models/portal.glb'));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const stone={map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()};
for(const set of [stone,undefined,{map:new DataTexture()}]){
  const parent=new Group(),steps=[],loads=new Set();
  const mock={loadAsync:async path=>path.endsWith('/portal.glb')
    ?loader.parseAsync(data.buffer,''):{scene:new Group()}};
  registerTrim({id:'main_gate',x:0,z:0},parent,mock,true,steps,loads,set);
  const update=()=>steps.forEach(step=>step({x:0,z:-82}));
  update();
  await Promise.all(loads);
  update();
  const portal=parent.getObjectByName('detail-portal');
  assert.ok(portal.visible);
  const tiles=new Set();
  let surfaces=0,dark=0,light=0;
  portal.traverse(node=>{
    if(!node.isMesh)return;
    const mat=node.material;
    if(!['Pearl','Porcelain'].includes(mat.name)){
      assert.equal(mat.map,null);
      return;
    }
    surfaces++;
    if(set===stone){
      for(const key of Object.keys(stone))assert.equal(mat[key],stone[key]);
    }else assert.equal(mat.map,null);
    const {color,uv}=node.geometry.attributes;
    for(let i=0;i<uv.count;i++){
      const x=uv.getX(i)*4,y=uv.getY(i)*4;
      for(const t of [x,y])assert.ok(t>.09&&t<3.91&&Math.abs(t-Math.round(t))>.09);
      tiles.add(Math.floor(x)+4*Math.floor(y));
      if(color.getX(i)<.4)dark++;
      if(color.getX(i)>.6)light++;
    }
  });
  assert.equal(surfaces,2);
  assert.ok(tiles.size>=12&&dark>0&&light>0);
  console.log(set===stone?'贴图':'回退',{surfaces,tiles:tiles.size,dark,light});
}
