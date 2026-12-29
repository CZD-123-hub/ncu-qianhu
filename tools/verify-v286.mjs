import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Group,Matrix4,Box3} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {registerTrim} from '../src/coreModels.js';

const decoder=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
for(const mode of ['full','low','fallback','3g','saveData']){
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{
    connection:{saveData:mode==='saveData',effectiveType:mode==='3g'?'3g':'4g'}
  }});
  const root=new Group(), updates=[], loads=new Set(), calls=[];
  registerTrim({id:'main_gate',x:0,z:0},root,{async loadAsync(url){
    if(!url.includes('guard-kit'))return {scene:new Group()};
    calls.push(url);
    if(mode==='fallback'&&calls.length===1)throw Error('模拟高清文件断连');
    const bytes=fs.readFileSync('public/'+url.split('?')[0]);
    return decoder.parseAsync(Uint8Array.from(bytes).buffer,'');
  }},mode==='low',updates,loads);
  for(let i=0;i<2;i++)updates.forEach(f=>f({x:0,z:-156}));
  await Promise.all([...loads]);
  assert.equal(calls.length,mode==='saveData'?0:mode==='fallback'?2:1);
  if(!calls.length)continue;
  assert.equal(calls.at(-1).includes('.lod.'),mode!=='full');
  const desks=root.getObjectByName('gate-workstations');
  assert.equal(desks.count,8);
  desks.geometry.computeBoundingBox();
  const windows=new Set();
  for(let i=0;i<desks.count;i++){
    const matrix=new Matrix4();
    desks.getMatrixAt(i,matrix);
    const box=desks.geometry.boundingBox.clone().applyMatrix4(matrix);
    const x=(box.min.x+box.max.x)/2;
    const z=(box.min.z+box.max.z)/2;
    const center=Math.abs(x)>15?23:8;
    const face=Math.sign(z+156);
    const edge=center===23?3.5:2.5;
    assert.ok(Math.abs(Math.abs(x)-center)<.15);
    assert.ok(Math.abs(box.min.y-1.33)<.004&&box.max.y<1.65);
    for(const p of [box.min.z,box.max.z]){
      const inset=edge-face*(p+156);
      assert.ok(inset>.21&&inset<1.05);
    }
    windows.add([Math.sign(x)*center,face].join(','));
  }
  assert.equal(windows.size,8);
  const grass=root.getObjectByName('gate-bed-grass');
  assert.equal(grass.count,mode==='full'?60:24);
  const shrubs=root.getObjectByName('gate-bed-shrubs');
  assert.equal(shrubs.count,mode==='full'?48:20);
  for(const plants of [grass,shrubs]){
    const transform=new Matrix4(),bounds=new Box3();
    plants.geometry.computeBoundingBox();
    for(let i=0;i<plants.count;i++){
      plants.getMatrixAt(i,transform);
      bounds.copy(plants.geometry.boundingBox).applyMatrix4(transform);
      assert.ok(bounds.min.x>-13&&bounds.max.x<13&&bounds.min.z>-142&&bounds.max.z<-104);
      const level=Math.abs((bounds.min.x+bounds.max.x)/2)<5?.52:1.04;
      assert.ok(bounds.min.y<=level&&bounds.max.y>level,JSON.stringify(bounds));
    }
  }
  // 反复进出不应重复挂载或追加下载。
  const mounted=root.getObjectByName('detail-guard-kit');
  const count=calls.length;
  for(let i=0;i<30;i++){
    updates.forEach(f=>f({x:0,z:50}));
    assert.equal(mounted.visible,false);
    updates.forEach(f=>f({x:0,z:-156}));
    assert.equal(mounted.visible,true);
    assert.equal(calls.length,count);
    assert.equal(root.getObjectByName('gate-bed-shrubs'),shrubs);
    assert.equal(root.getObjectByName('gate-workstations'),desks);
  }
  console.log(mode,grass.count,shrubs.count);
}
