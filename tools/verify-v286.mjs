import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Group,Matrix4,Box3} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {registerTrim} from '../src/coreModels.js';

const decoder=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
for(const mode of ['full','low','fallback','switch','3g','saveData']){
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
  if(mode==='switch')navigator.connection.effectiveType='3g';
  for(let i=0;i<2;i++)updates.forEach(f=>f({x:0,z:-156}));
  await Promise.all([...loads]);
  assert.equal(calls.length,mode==='saveData'?0:mode==='fallback'?2:1);
  if(!calls.length)continue;
  assert.equal(calls.at(-1).includes('.lod.'),mode!=='full');
  // 三段屋面都要盖住原深色底板，中心雨棚与边亭的高度分开验证。
  const roof=root.getObjectByName('detail-guard-kit').children.find(n=>n.material?.name.startsWith('Shade'));
  roof.updateMatrix();
  const points=roof.geometry.attributes.position;
  const sections=[0,0,0];
  for(let i=0;i<points.count;i++){
    const vertex=roof.position.clone().fromBufferAttribute(points,i).applyMatrix4(roof.matrix);
    if(vertex.y<3.25)continue;
    const middle=Math.abs(vertex.x)<14;
    assert.ok(vertex.y<=(middle?4.36:3.33));
    if(vertex.y>(middle?4.28:3.25))sections[middle?1:vertex.x<0?0:2]++;
  }
  assert.ok(sections.every(n=>n>10),JSON.stringify(sections));
  const blinds=root.getObjectByName('gate-blinds');
  assert.equal(blinds.count,8);
  blinds.geometry.computeBoundingBox();
  for(let i=0;i<8;i++){
    const matrix=new Matrix4();
    blinds.getMatrixAt(i,matrix);
    const box=blinds.geometry.boundingBox.clone().applyMatrix4(matrix);
    const outer=Math.abs(box.min.x)>15;
    const center=outer?23:8, half=outer?3.5:2.5;
    for(const x of [box.min.x,box.max.x]){
      const offset=center-Math.abs(x);
      assert.ok(offset>.86&&offset<(outer?2.06:2.81));
    }
    for(const z of [box.min.z,box.max.z])assert.ok(Math.abs(z+156)<half-.1&&Math.abs(z+156)>half-.31);
    assert.ok(box.min.y>1.55&&box.max.y<2.45);
  }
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
