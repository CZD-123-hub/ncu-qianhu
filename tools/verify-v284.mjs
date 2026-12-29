import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clippedCrown} from '../src/gateGarden.js';
import {Group,Vector3,IcosahedronGeometry} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {registerTrim} from '../src/coreModels.js';
import {forecourt,gateAnchor,islandShrubs} from '../src/entranceProfile.js';

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
for(const shrub of islandShrubs){
  const r=Math.hypot(shrub.x,shrub.z-forecourt.z);
  assert.ok(r>forecourt.inner+1.6&&r<forecourt.outer-1.6);
  assert.ok(Math.abs(shrub.x)>5.5);
}
for(const low of [true,false]){
  const base=new IcosahedronGeometry(.68,low?2:3);
  base.setAttribute('color',base.attributes.normal.clone());
  const crown=clippedCrown(base,low);
  for(const a of Object.values(crown.attributes)){
    assert.equal(a.count,crown.attributes.position.count);
    assert(a.array.every(Number.isFinite));
  }
  assert(crown.attributes.position.count*islandShrubs.length<base.attributes.position.count*30);
  const name='gate-island'+(low?'.lod':'')+'.glb';
  const bytes=readFileSync('public/models/'+name);
  const {scene}=await loader.parseAsync(Uint8Array.from(bytes).buffer,'');
  let tris=0,leaves=0,calls=0;
  scene.updateMatrixWorld(true);
  scene.traverse(o=>{
    if(!o.isMesh)return;
    calls++;
    tris+=o.geometry.index.count/3;
    const a=o.geometry.attributes.position,v=new Vector3();
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
      if(['Young','Laurel'].includes(o.material.name)){
        const r=Math.hypot(v.x,v.z-forecourt.z);
        assert(r>forecourt.inner+.2&&r<forecourt.outer-.2&&v.z<forecourt.z-.16);
        assert(v.y>.29&&v.y<.46);
        leaves++;
      }else assert(v.y>.152&&v.y<.34);
    }
  });
  assert(leaves>0&&calls<=5&&tris<=(low?1000:4000)&&bytes.length<(low?25000:80000));
  const root=new Group(),loads=new Set(),updates=[],requests=[];
  registerTrim({id:'main_gate',...gateAnchor},root,{async loadAsync(url){
    if(url.includes('gate-island')){
      requests.push(url);
      if(!low&&!url.includes('.lod.'))throw Error('高清资源缺失');
    }
    return {scene:new Group()};
  }},low,updates,loads);
  const tick=async z=>{
    for(const update of updates)update({x:191,z});
    await Promise.all([...loads]);
  };
  await tick(-64);
  if(low)assert.equal(requests.length,0);
  await tick(-25);await tick(-25);
  assert.equal(requests.length,low?1:2);
  assert(requests.every(url=>url.endsWith('?v=284')));
  assert(root.getObjectByName('detail-gate-island').visible);
  console.log(name,bytes.length,{calls,tris,leaves});
}
