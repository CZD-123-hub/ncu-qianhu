// 保留标准材质的环境探针和窗后房间。用世界反射方向补偿低分辨率探针缺失的天际亮带。
export function architecturalGlass(mat,env,masked=false){
  if(!env?.skyHorizon)return mat;
  const original=mat.onBeforeCompile, key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-skyReflection-'+masked;
  mat.onBeforeCompile=function(shader,renderer){
    original.call(this,shader,renderer);
    shader.uniforms.uGlassHorizon={value:env.skyHorizon};
    shader.uniforms.uGlassZenith={value:env.skyTop};
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform vec3 uGlassHorizon;
        uniform vec3 uGlassZenith;`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        vec3 reflectedRay=transformDirectionByInverseViewMatrix(reflect(-geometryViewDir,geometryNormal),viewMatrix);
        float skyPart=smoothstep(-.035,.12,reflectedRay.y);
        float glancing=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),4.);
        float paneWeight=${masked?'paneMask':'1.'}*(1.-smoothstep(.18,.52,material.roughness));
        vec3 skyRadiance=mix(uGlassHorizon,uGlassZenith,smoothstep(.0,.75,reflectedRay.y));
        reflectedLight.indirectSpecular*=1.+paneWeight*(.20+.35*glancing);
        reflectedLight.indirectSpecular+=paneWeight*skyPart*skyRadiance*(.052+.23*glancing);
      `);
  };
  return mat;
}
