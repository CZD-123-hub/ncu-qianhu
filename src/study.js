import * as THREE from 'three';

// 桌面坐标以座位正前方为 -Z，整套物品独立于骨骼。
const block=new THREE.BoxGeometry();
const finishes=new Map();
function part(group,w,h,d,x,y,z,color){
  if(!finishes.has(color))finishes.set(color,new THREE.MeshStandardMaterial({color,roughness:.6}));
  const mesh=new THREE.Mesh(block,finishes.get(color));
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);group.add(mesh);
  return mesh;
}
export function studyDesk(inst,seat,kind){
  if(!inst||!seat?.study)return;
  inst.kits??={};
  inst.studyKit?.removeFromParent();
  if(inst.kits[kind]){
    Object.assign(inst,inst.kits[kind]);
    inst.root.add(inst.studyKit);
    inst.studyKit.position.y=seat.top;
    inst.studyKit.visible=true;
    return;
  }
  inst.page=null;
  const kit=inst.studyKit=new THREE.Group();
  inst.root.add(kit);
  kit.position.set(0,seat.top,-.52);
  inst.studyKind=kind;
  inst.propMode='sit_study';
  const box=(...a)=>part(kit,...a);
  if(kind==='book'){
    inst.prop=box(.342,.012,.23,0,.006,0,0x305568);
    for(const sign of [-1,1]){
      box(.163,.015,.22,.083*sign,.0195,0,0xfff4d9);
      box(.12,.001,.117,.083*sign,.0276,.009,0xd1c8b3);
    }
    const hinge=new THREE.Group();
    hinge.position.y=.029;kit.add(hinge);
    part(hinge,.162,.001,.217,.081,0,0,0xfff9ea);
    inst.page=hinge;
  }else if(kind==='phone'){
    inst.prop=box(.081,.009,.158,0,.0045,0,0x192330);
    box(.073,.001,.144,0,.0096,0,0xc5e2f3);
    box(.062,.001,.053,0,.0103,-.026,0x427da4);
  }else{
    inst.prop=box(.32,.016,.219,0,.008,0,0x89939e);
    box(.29,.002,.105,0,.017,-.037,0x25303a);
    box(.102,.001,.064,0,.0166,.063,0xb6bbc0);
    const lid=new THREE.Group();lid.position.set(0,.016,-.106);
    kit.add(lid);lid.rotation.x=-.24;
    part(lid,.32,.204,.011,0,.102,0,0x243342);
    part(lid,.302,.182,.002,0,.102,.006,0xa4cce6);
    part(lid,.18,.163,.001,0,.102,.0075,0xf3f5f2);
  }
  inst.kits[kind]={studyKit:kit,prop:inst.prop,studyKind:kind,page:inst.page};
}
