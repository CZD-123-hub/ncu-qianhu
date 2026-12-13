import {Vector3, MathUtils} from 'three';

// 正交阴影相机以太阳方向为 Z 轴。沿相机的 X/Y 轴对齐纹素，避免移动后细线跳动。
const right=new Vector3(), up=new Vector3();
export function alignShadow(light, center, direction, distance){
  right.set(direction.z,0,-direction.x);
  if(right.lengthSq()<1e-12)right.set(1,0,0);
  right.normalize();
  up.crossVectors(direction,right);
  const target=light.target.position.copy(center);
  const {camera,mapSize}=light.shadow;
  const dx=(camera.right-camera.left)/mapSize.x;
  const dy=(camera.top-camera.bottom)/mapSize.y;
  const x=right.dot(center),y=up.dot(center);
  target.addScaledVector(right,Math.round(x/dx)*dx-x);
  target.addScaledVector(up,Math.round(y/dy)*dy-y);
  light.position.copy(target).addScaledVector(direction,distance);
  light.target.updateMatrixWorld();
}

// 同一套测光用于漫游和固定机位。只在晴天或雨后压低逆光高光。
export function targetExposure(env,view,interior){
  if(interior)return 1.04;
  const day=1-env.nightFactor;
  const clear=env.weather==='clear'||env.weather==='after_rain';
  const glare=clear?Math.max(0,view.dot(env.sunDir))**8*day:0;
  const sky=MathUtils.smoothstep(view.y,0,.68);
  const midday=MathUtils.smoothstep(env.sunDir.y,.35,.88);
  return 1.05+day*(.05-(clear ? .075*midday:0)-.10*sky)-.11*glare;
}
