import {makeParcel,transferParcel} from './parcel.js';
import * as THREE from 'three';
import {activityPose,steer,tapLocker,vehiclePose} from './motion.js';

// 修贤园快递柜在 (-501,-142)。只在向东直行时停靠，局部 -X 朝向柜面。
export function lockerStop(vehicle){
  const stand=new THREE.Mesh(new THREE.CylinderGeometry(.018,.022,.37,7),
    new THREE.MeshStandardMaterial({color:0x414747}));
  vehicle.group.add(stand);
  stand.visible=false;
  const indicator=new THREE.Mesh(new THREE.BoxGeometry(.31,.052,.04),
    new THREE.MeshBasicMaterial({color:0xffac26}));
  indicator.position.set(0,.51,.714);
  indicator.visible=false;
  vehicle.group.add(indicator);
  return {...makeParcel(),x:-505.5,stand,indicator,locked:false,elapsed:null,served:false,point:new THREE.Vector3()};
}

export function stopDistance(c){
  const s=c.locker;
  if(!s||s.loaded||c.turnDistance)return Infinity;
  if(c.dir<0){s.served=false;return Infinity;}
  return s.served||c.wx>s.x+.01?Infinity:Math.max(0,s.x-c.wx);
}

const smooth=THREE.MathUtils.smoothstep;
const clamp=THREE.MathUtils.clamp;
const walk=3.6,depart=2.3,arrive=depart+walk,back=arrive+5.4,returnAt=back+walk,end=returnAt+2.25+depart;

// 同一套骨骼完成撑脚、跨出踏板、步行、回车。车辆和角色一直保留在原节点下。
export function visitLocker(c,dt,player,walkers){
  const s=c.locker,inst=c.inst,root=inst.root;
  const position=t=>{
    const off=smooth(Math.min(t,end-t),.45,1.62);
    const progress=clamp((t-depart)/walk,0,1)-clamp((t-back)/walk,0,1);
    const basket=clamp((t-back)/walk,0,1)*(1-smooth(t-returnAt,1.58,2.25));
    return s.point.set(-.87*off-.56*progress+.2*basket,0,.154-.18*off-4.47*progress-.65*basket);
  };
  let t=Math.min(end,s.elapsed+dt);
  const dest=c.root.localToWorld(position(t));
  const dx=dest.x-s.wx,dz=dest.z-s.wz;
  const blocks=(x,z)=>Math.hypot(dest.x-x,dest.z-z)<.76&&dx*(x-s.wx)+dz*(z-s.wz)>0;
  const blocked=blocks(player.x,player.z)||walkers.some(p=>blocks(p.wx,p.wz));
  if(blocked)t=s.elapsed;
  s.elapsed=t;
  const phase=Math.min(t,end-t);
  const off=smooth(phase,.45,1.62);
  c.root.rotation.z=THREE.MathUtils.damp(c.root.rotation.z,0,12,dt);
  c.vehicle.group.rotation.z=.085*off;
  s.locked=phase>=1.72;
  s.indicator.visible=s.locked&&(phase<1.88||phase>2.02&&phase<2.18);
  s.stand.visible=off>.02;
  s.stand.rotation.z=-.59;
  s.stand.position.set(-.23,.173,.16);
  root.position.copy(position(t));
  c.root.localToWorld(position(t));
  s.wx=s.point.x;s.wz=s.point.z;
  root.position.y=(1-off)*(c.vehicle.saddleY-.517)+off*(c.groundY(s.wx,s.wz)-c.root.position.y)+.08*Math.sin(off*Math.PI);
  inst.footShadow.visible=off>.92;
  const moving=!blocked&&((t>arrive+1.38&&t<arrive+2.22)||(t>arrive+4.12&&t<arrive+5.06)||(t>depart&&t<arrive)||(t>back&&t<returnAt)||(t>returnAt+1.58&&t<returnAt+2.25));
  const seated=phase<.82;
  inst.setState(seated?'Sit':moving?'Walk':'Idle',seated ? .4 : .26,moving ? .86 : 1);
  inst.advance(dt);
  if(seated){
    c.footSupport.weight=THREE.MathUtils.damp(c.footSupport.weight,1,15,dt);
    vehiclePose(inst,c.vehicle,'scooter',0,{support:c.footSupport});
  }else{
    // 转身前先缓慢改变视线，手中包裹跟随躯干走弧线。
    const faceSlot=Math.PI/2-.31*smooth(t-arrive,1.55,2.48);
    const leave=THREE.MathUtils.lerp(faceSlot,Math.PI+.22,smooth(t,back-1.03,back-.1));
    const basketYaw=THREE.MathUtils.lerp(leave,1.5*Math.PI,smooth(t,returnAt-.34,returnAt+.29));
    const yaw=t<arrive ? .125 :THREE.MathUtils.lerp(basketYaw,2*Math.PI,smooth(t,returnAt+1.5,returnAt+2.2));
    steer(root,yaw,dt,false);
    activityPose(inst,moving?'walk':'Idle');
    const {head,spine}=inst.bones;
    const check=smooth(phase,1.4,1.72)*(1-smooth(phase,1.94,2.25));
    if(head)head.rotation.x+=.28*check;
    if(spine)spine.rotation.x+=.22*check;
    if(t>=arrive&&t<back){
      const time=t-arrive;
      if(head)head.rotation.y+=.12*Math.sin(time*2);
      tapLocker(inst,smooth(time,.4,1.1)*(1-smooth(time,1.85,2.4)));
    }
  }
  transferParcel(c,t-arrive,t-returnAt);
  if(t>=end){
    s.elapsed=null;
    s.served=true;
    root.rotation.y=0;
    c.curSpeedScale=0;
  }
}
