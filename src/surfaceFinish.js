import {GROUND_ENV_UNIFORMS} from './photoRealShader.js';

// 基于现有 WebP 的板块排列，尺寸为模型估值。按米铺贴，避免短墙与长墙砖宽不同。
const tiles={brick:[1.2,1.2],concrete:[4,4],pavers:[1.8,1.8],deck:[2.4,2.1],rail:[2.4,2.1]};
export function fitSurfaceUV(mesh,kind){
  if(!tiles[kind]||mesh.geometry.type!=='BoxGeometry')return;
  const {position:p,normal:n,uv}=mesh.geometry.attributes;
  const [w,h]=tiles[kind];
  const upright=kind==='rail'&&mesh.geometry.parameters.height>mesh.geometry.parameters.width;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const top=Math.abs(n.getY(i))>.5,side=Math.abs(n.getX(i))>.5;
    let u=side?-z*n.getX(i):top?x:x*n.getZ(i);
    let v=top?-z*n.getY(i):y;
    if(kind==='rail'){
      // 窄栏杆仅取一块板的内部，立柱木纹沿高度方向。
      if(upright&&!top)[u,v]=[v,-u];
      v+=h*.05;
    }else if(kind==='brick'||kind==='concrete'){
      u+=side?-mesh.position.z*n.getX(i):top?mesh.position.x:mesh.position.x*n.getZ(i);
      v+=top?-mesh.position.z*n.getY(i):mesh.position.y;
    }
    uv.setXY(i,u/w,v/h);
  }
  uv.needsUpdate=true;
}

const patterns={
  brick:`
    vec2 grid=vMapUv*vec2(4.,8.);
    grid.x+=.5*mod(floor(grid.y),2.);
    float unit=finishHash(floor(grid))-.5;
    vec2 side=abs(fract(grid+.5)-.5);
    float mortar=1.-smoothstep(.012,.068,min(side.x,side.y));
    float fade=1.-smoothstep(.05,.36,length(fwidth(vMapUv)*vec2(4.,8.)));
    diffuseColor.rgb*=1.+fade*(.23*unit-.17*mortar*finishWet);
    finishRough=fade*(.1*unit+.15*mortar);`,
  concrete:`
    vec2 wall=vec2(finishPos.x+finishPos.z,finishPos.y);
    float mask=1.-smoothstep(.002,.021,length(fwidth(wall)));
    float airHole=smoothstep(.83,.97,finishHash(floor(wall*92.)))*mask;
    float wash=sin(wall.x*8.+sin(wall.x*13.)+.18*wall.y);
    diffuseColor.rgb*=1.-.22*airHole-.046*(1.+wash)*finishWet;
    finishRough=.11*airHole+.036*wash;`,
  steel:`
    float band=finishPos.y*820.+(finishPos.x+finishPos.z)*12.;
    float grain=sin(band)*(1.-smoothstep(.6,3.,fwidth(band)));
    float polish=sin(dot(finishPos,vec3(6.2,2.7,4.1)));
    diffuseColor.rgb*=.98+.055*grain;
    finishRough=.055+.052*grain+.045*polish-.065*finishWet;`,
  rail:`
    float wave=sin(175.*vMapUv.y+sin(9.*vMapUv.x)*1.8);
    float lines=wave*(1.-smoothstep(.3,2.,fwidth(vMapUv.y)*175.));
    diffuseColor.rgb*=1.+.09*lines-.22*finishWet;
    finishRough=.06*lines-.17*finishWet;`
};

// 复用原有材质和环境湿度，不增加贴图采样或独立渲染通道。
export function finishSurface(mat,kind){
  if(tiles[kind])mat.userData.metricFinish=kind;
  if(!patterns[kind])return mat;
  const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'_'+kind;
  mat.onBeforeCompile=(shader,renderer)=>{
    compile.call(mat,shader,renderer);
    shader.uniforms.finishWet=GROUND_ENV_UNIFORMS.uWetness;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 finishPos;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nfinishPos=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform float finishWet;
        varying vec3 finishPos;
        float finishHash(vec2 p){
          vec3 a=fract(vec3(p.xyx)*.1031);
          a+=dot(a,a.yzx+33.33);
          return fract((a.x+a.y)*a.z);
        }`)
      .replace('#include <map_fragment>',`#include <map_fragment>
        float finishRough=0.;
        ${patterns[kind]}`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+finishRough,.1,.98);`);
  };
  return mat;
}
