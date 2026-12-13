import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readingWingBatch,libraryEntrance,readingSlabs,readingWindows,buildLibraryEnvelope} from '../src/libraryFacade.js';

for(const level of [1,2]){
  const slabs=readingSlabs(level);
  let left=-56.4;
  for(const {x,y,z,w,d} of slabs){
    assert.ok(Math.abs(x-w/2-left)<1e-6);
    left+=w;
    if(y-.525>libraryEntrance.y+libraryEntrance.height)continue;
    if(Math.abs(x)-w/2<libraryEntrance.width/2+.3)
      assert.ok(z+d/2<libraryEntrance.z-.5,'楼板侵入玻璃门');
  }
  assert.ok(Math.abs(left-28.4)<1e-6);
}
const boxes=[];
buildLibraryEnvelope(null,(_,mat,x,y,z,w,h,d)=>boxes.push({mat,x,y,z,w,h,d}),
  'stone','metal','glass','steel','light');
for(const {x,y,z,w,h,d} of boxes){
  assert.ok([x,y,z,w,h,d].every(Number.isFinite)&&Math.min(w,h,d)>0);
  if(y-h/2<libraryEntrance.y+3.1&&z+d/2>=libraryEntrance.z)
    assert.ok(Math.abs(x)-w/2>1.15,'自动门通行区有遮挡');
}
assert.equal(new Set(readingWindows.map(p=>p.x+','+p.y)).size,42);
for(const {x,y} of readingWindows){
  assert.ok(x-.61>.5&&x+.61<10.78&&y+.95<52.4);
}
console.log('入口净空、两层板带、42 扇窗与 '+boxes.length+' 个外立面构件通过');

// 验证主塔之外的独立裙房在无细节批次时仍有白框和内退的玻璃。
const wing=readingWingBatch(),root=new THREE.Group();
wing.add({cx:-119,cz:-225,w:10,d:18,baseY:2,H:13.2,rotY:0});
wing.finish(root,new THREE.MeshStandardMaterial(),{facadePbr:{glass_curtain:{map:new THREE.Texture(),emissiveMap:null}}},{registerBuildingMaterial(){}});
assert.equal(root.children.length,2);
const [frame,glass]=root.children.map(m=>m.geometry.boundingBox);
assert.ok(frame.containsBox(glass));
assert.ok(Math.abs(frame.max.x+114)<.1&&Math.abs(frame.min.z+234)<.1);
assert.ok(glass.max.x<frame.max.x-1&&glass.max.z<frame.max.z-1);
console.log('阅览翼轮廓、内退玻璃与两次合批通过');
