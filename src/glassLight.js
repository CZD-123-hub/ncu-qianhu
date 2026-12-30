// 保留标准材质的环境探针和窗后房间。用世界反射方向补偿低分辨率探针缺失的天际亮带。
export function architecturalGlass(mat,env,masked=false,coated=false){
  if(!env?.skyHorizon)return mat;
  const original=mat.onBeforeCompile, key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-skyReflection303-'+masked+coated;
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
        // 长条玻璃轻微起伏，控制掠射高光，防止镜面变成单色亮板。
        float grazing=1.-saturate(dot(geometryNormal,geometryViewDir));
        float glancing=grazing*grazing;
        glancing*=glancing;
        float paneFresnel=glancing*grazing;
        // 以世界坐标分隔玻璃板，压低远处的细小差异。
        vec3 paneP=cameraPosition-transformDirectionByInverseViewMatrix(normalize(vViewPosition),viewMatrix)*length(vViewPosition);
        vec2 paneCell=floor(vec2((paneP.x+paneP.z)/2.6,paneP.y/3.52));
        float sheet=fract(sin(dot(paneCell,vec2(12.97,78.17)))*4368.5)-.5;
        float skyPart=smoothstep(-.035,.12,reflectedRay.y);

        float paneWeight=${masked?'paneMask':'1.'}*(1.-smoothstep(.18,.52,material.roughness));
        vec3 skyRadiance=mix(uGlassHorizon,uGlassZenith,smoothstep(.0,.75,reflectedRay.y));
        // 天际线以下由暗地面过渡至天光，斜视时保留局部环境贴图。
        // 第十三轮实验的玻璃分档，按窗片调节环境反射，保留整面幕墙的天空连续性。
        float surfaceVariation=clamp(.97+.065*sheet,.88,1.08);
        skyRadiance*=mix(1.,surfaceVariation,1.-smoothstep(35.,160.,length(vViewPosition)));
        float groundPart=1.-smoothstep(-.38,.025,reflectedRay.y);
        reflectedLight.indirectSpecular*=1.+.095*sheet*paneWeight*(1.-smoothstep(70.,225.,length(vViewPosition)))-.24*groundPart*paneWeight*(1.-glancing);
        reflectedLight.indirectSpecular+=paneWeight*groundPart*uGlassHorizon*vec3(.027,.036,.020);
        // 越靠近水平线，越多保留本地探针内的树冠和邻楼细节。
        // 近处保留探针，远处把孤立高亮窗格柔化为连续的天空反光。
        float facadeDistance=smoothstep(25.,145.,length(vViewPosition));
        reflectedLight.indirectDiffuse*=1.-paneWeight*(.09+.18*facadeDistance);
        reflectedLight.indirectSpecular+=skyRadiance*paneWeight*(.045+.075*facadeDistance)*smoothstep(-.16,.4,reflectedRay.y);
        float horizonBand=1.-smoothstep(.015,.26,abs(reflectedRay.y));
        reflectedLight.indirectSpecular*=1.+paneWeight*(.15+.26*glancing+.14*horizonBand);
        skyPart*=1.-.45*horizonBand;
        reflectedLight.indirectSpecular+=paneWeight*skyPart*skyRadiance*(.041+.17*glancing+.084*paneFresnel);
        ${coated?`// 图书馆吸热幕墙。压低重复的天光补偿，掠射仍保留环境反射。
        reflectedLight.indirectSpecular*=mix(vec3(.34,.38,.42),vec3(.88),paneFresnel);
        reflectedLight.indirectDiffuse*=.74;`:''}
      `);
  };
  return mat;
}
