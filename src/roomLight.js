import {MathUtils} from 'three';
import {renderWithSky} from './lighting.js';
import {facades} from './windowViews.js';

// 按窗外法线计算直射分量。夜间 sunDir 会切换为月光，不能直接用其高度。
export function daylight(id,env){
  const wall=facades[id],sun=env.solarDirection??env.sunDir;
  const day=(1-env.nightFactor)*MathUtils.smoothstep(sun.y,.075,.34);
  const incidence=wall?Math.max(0,wall[3]*sun.x+wall[4]*sun.z):0;
  const clear=env.weather==='clear'?1:env.weather==='after_rain' ? .72:0;
  const beam=day*clear*MathUtils.smoothstep(incidence,.025,.56);
  return {beam,day,fill:day*(.57+.43*clear)};
}

// 门洞预览与室内主画面共用同一套灯光。只在本次绘制时降低室外直射，避免窗景与下一帧跟着变暗。
export function renderRoom(renderer,scene,camera,interiors,id,env){
  const {sun,macroSun}=env;
  const {beam,day,fill}=daylight(id,env);
  const sunlight=sun.intensity,macro=macroSun.intensity,ambient=scene.environmentIntensity;
  const room=interiors.rooms.get(id);
  if(room){
    room.lighting??=room.nodes.filter(node=>node.userData.daylight||node.isPointLight||node.isHemisphereLight);
    for(const node of room.lighting){
      if(node.isHemisphereLight){
        node.userData.output??=node.intensity;
        node.intensity=node.userData.output*(.68+.24*fill+.08*beam);
      }else if(node.isPointLight){
        node.userData.output??=node.intensity;
        const windowSide=node.position.z<0&&!!facades[id];
        node.intensity=node.userData.output*(windowSide?(.85+.27*fill+.43*beam):(1.24-.53*fill));
      }else{
        const shaft=node.userData.daylight==='shaft';
        node.visible=beam>.001;
        node.material.opacity=beam*(shaft ? .019:.48);
        node.material.color.copy(env.sunColor);
        if(!shaft){
          const wall=facades[id];
          const offset=wall ? (wall[3]*env.sunDir.z-wall[4]*env.sunDir.x)*1.35 : 0;
          node.position[node.userData.side?'z':'x']=node.userData.center-offset;
        }
      }
    }
  }
  try{
    sun.intensity*=.1+.15*beam;
    macroSun.intensity=0;
    scene.environmentIntensity=ambient*(.49+.15*fill+.065*beam);
    renderWithSky(renderer,scene,camera,env);
  }finally{
    sun.intensity=sunlight;
    macroSun.intensity=macro;
    scene.environmentIntensity=ambient;
  }
}
