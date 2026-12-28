import {MathUtils} from 'three';

// 图书馆檐下提前合伞。相邻角色各自预留半个净距，给伞杆倾斜和肩部摆动留余量。
export function rainGear(inst,rain,doorRange,clearance,dt){
  const u=inst?.umbrella;
  if(!u)return;
  const shelter=MathUtils.smootherstep(doorRange,1.9,4.25);
  const room=MathUtils.smoothstep(clearance,.69,1.73);
  const target=rain?Math.min(shelter,room):0;
  const before=u.userData.open??(u.visible?1:0);
  let open=MathUtils.damp(before,target,target<before?16:6,dt);
  if(!rain||doorRange<1.16)open=0;
  u.userData.open=open;
  u.visible=open>.035;
  if(!u.visible)return;
  const rest=u.userData.restScale??=u.scale.clone();
  // 保持握柄高度和伞尖不动，折叠时伞沿随伞骨向下收。
  u.scale.copy(rest);
  u.scale.x*=open;u.scale.z*=open;
  const fabric=u.children[0];
  fabric.scale.y=1+(1-open)*.94;
  fabric.position.y=.865*(1-fabric.scale.y);
}

// 朝前跟随时为前一人的背包多留空间，侧向交会沿用原来的通行宽度。
export function packAllowance(other,x,z){
  if(!other.backpack?.visible)return 0;
  const q=other.root.position,yaw=other.root.rotation.y;
  const dx=q.x-x,dz=q.z-z;
  return .19*MathUtils.smoothstep(dx*Math.sin(yaw)+dz*Math.cos(yaw),.15,.74);
}