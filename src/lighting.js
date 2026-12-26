import {Vector3, MathUtils, Color} from 'three';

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

// 以视野方向、天光占比及天气估计测光，不读取 GPU 像素。
export function targetExposure(env,view,interior){
  if(interior)return 1.04;
  const night=env.nightFactor,day=1-night;
  const open=env.weather==='clear'||env.weather==='after_rain';
  const solar=env.solarDirection??env.sunDir;
  const glare=open?Math.max(0,view.dot(solar))**6*day*MathUtils.smoothstep(solar.y,-.06,.09):0;
  const sky=MathUtils.smoothstep(view.y,-.05,.7);
  const midday=MathUtils.smoothstep(solar.y,.28,.88);
  const base=open?1.09-.115*midday:env.weather==='rain'?1.16:env.weather==='fog'?1.01:1.10;
  return MathUtils.lerp(base,1.13,night)-day*.105*sky-.145*glare;
}

export function adaptExposure(current,target,dt){
  // 光圈以曝光级数变化，切回前台不跳帧。
  const rate=target<current?3.6:1.8;
  return current*(target/current)**(-Math.expm1(-rate*Math.min(dt,.08)));
}

// 太阳落下后淡出直射光，再引入月光，避免低太阳高度时阴影突然掉头。
export function daylightBalance(elev,night,weather){
  const direct=MathUtils.smoothstep(elev,-.045,.32);
  const moon=MathUtils.smoothstep(-elev,.055,.23);
  const cover=({clear:0,after_rain:.13,overcast:.84,rain:.96,fog:.88})[weather]??0;
  return {
    sun:(4.45*direct+.18*moon)*(1-.93*cover),
    hemi:MathUtils.lerp(.56+.53*cover,.53,night),
    environment:MathUtils.lerp(.84+.14*cover,.205,night),
    fill:MathUtils.lerp(.21+.12*cover,.14,night),
    softness:1.12+cover*2.1+(1-direct)*.74,
    spread:.44+.06*(1-direct)
  };
}

// 门窗离屏视角和室内家具与玩家在室外采集的局部反射不在同一空间。
// 临时改用同一天气的 HDR 天空，避免采到门外暗面。主视角继续使用局部探针。
export function renderWithSky(renderer,scene,camera,env){
  const probe=scene.environment;
  if(!probe||probe!==env._localEnvRT?.texture)return renderer.render(scene,camera);
  const sky=Object.values(env.hdriCache).find(entry=>entry.bg===env.activeHdriTex);
  if(!sky?.env)return renderer.render(scene,camera);
  const rotation=scene.environmentRotation.y;
  try{
    scene.environment=sky.env;
    scene.environmentRotation.y=scene.backgroundRotation.y;
    renderer.render(scene,camera);
  }finally{
    scene.environment=probe;
    scene.environmentRotation.y=rotation;
  }
}

const white=new Color(0xffffff);
// 室内主视角隐藏了天际线和云层，门窗离屏绘制时临时切换到室外视角。
export function renderOutside(renderer,scene,view,env){
  const sky=env.cityHorizon,clouds=env.cloudMesh;
  const skyVisible=sky?.visible,cloudVisible=clouds?.visible;
  const skyline=sky?.position.clone(),tint=env.cityHorizonMat?.color.clone(),pos=clouds?.position.clone();
  try{
    if(sky){
      sky.visible=true;
      sky.position.set(view.position.x,84,view.position.z);
      env.cityHorizonMat.color.copy(env.skyHorizon).lerp(white,.35);
    }
    if(clouds){
      clouds.visible=env.weather!=='fog';
      clouds.position.copy(view.position);
    }
    renderWithSky(renderer,scene,view,env);
  }finally{
    if(sky){
      sky.visible=skyVisible;
      sky.position.copy(skyline);
      env.cityHorizonMat.color.copy(tint);
    }
    if(clouds){
      clouds.visible=cloudVisible;
      clouds.position.copy(pos);
    }
  }
}
