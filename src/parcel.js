import * as THREE from 'three';
import {holdParcel} from './motion.js';

const smooth=THREE.MathUtils.smoothstep;
const target=new THREE.Vector3(),rotation=new THREE.Quaternion();

export function makeParcel(){
  function box(parent,color,w,h,d,x,y,z){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.76}));
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  // 覆盖柜面触屏右侧一格。铰链设在远离取件人的外侧。
  const slot=new THREE.Group(),hinge=new THREE.Group();
  box(slot,'#30291f',.424,.284,.018,0,0,0);
  box(slot,'#796444',.415,.02,.12,0,-.134,.06);
  hinge.position.set(.212,0,.025);
  slot.add(hinge);
  box(hinge,'#edb925',.418,.278,.022,-.21,0,0);
  box(hinge,'#382e22',.045,.022,.012,-.373,0,.016);
  const parcel=new THREE.Group();
  box(parcel,'#bf864f',.23,.152,.158,0,0,0);
  box(parcel,'#e6bb79',.045,.155,.16,0,0,0);
  box(parcel,'#faf3e3',.079,.003,.097,.058,.078,0);
  for(let i=0;i<5;i++)box(parcel,'#504338',.005,.002,.04,.034+i*.012,.080,0);
  parcel.visible=false;
  return {slot,hinge,parcel,loaded:false};
}

// 柜面、手中和车篮共用一个包裹，放稳后归入前叉，随车把一起转向。
export function transferParcel(c,time,atBike){
  const {slot,hinge,parcel,loaded}=c.locker;
  if(loaded)return;
  if(time>=1.35&&time<5){
    if(!slot.parent)c.root.add(slot);
    slot.visible=true;
    slot.position.set(-2.334,c.groundY(-501,-142)-c.root.position.y+1.13,-5.06);
    slot.rotation.y=Math.PI/2;
    hinge.rotation.y=1.78*smooth(time,1.4,2.04)*(1-smooth(time,3.92,4.82));
  }else slot.visible=false;
  if(time<1.55)return;
  if(!parcel.parent)c.root.add(parcel);
  parcel.visible=true;
  const lift=smooth(time,2.6,3.8),put=smooth(atBike,.38,1.36);
  const {root}=c.inst;
  root.localToWorld(target.set(0,1.02,-.36));
  c.root.worldToLocal(target);
  parcel.position.copy(slot.position);
  parcel.position.x+=.1;
  parcel.position.y+=.05*Math.sin(Math.PI*lift);
  parcel.position.lerp(target,lift);
  parcel.quaternion.copy(slot.quaternion).slerp(root.quaternion,lift);
  if(put>0){
    const fork=c.vehicle.fork;
    fork.localToWorld(target.set(0,.862,-.106));
    c.root.worldToLocal(target);
    parcel.position.lerp(target,put);
    parcel.position.y+=.13*Math.sin(Math.PI*put);
    rotation.copy(c.vehicle.group.quaternion).multiply(fork.quaternion);
    parcel.quaternion.slerp(rotation,put);
  }
  holdParcel(c.inst,parcel,smooth(time,2.05,2.68)*(1-smooth(atBike,1.19,1.54)));
  if(atBike>=1.55){
    c.vehicle.fork.attach(parcel);
    c.locker.loaded=true;
  }
}
