import * as THREE from 'three';

/**
 * Ultra-lightweight world-space photographic shaders inspired by GTA 5 NaturalVision Evolved:
 * - Breaks up repeating tile grids across plazas & asphalt with multi-octave mineral/grime variation
 * - Renders physically motivated post-rain damp stone edges & glass-flat reflective puddles
 *   catching real Poly Haven HDRI clouds & golden afternoon sunlight at ZERO extra draw calls!
 * - Grounds monuments & 445 campus buildings with base-contact AO & rain-streak weathering
 */
const WORLD_NOISE_GLSL = /* glsl */ `
  float _prHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float _prNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(_prHash(i + vec2(0.0, 0.0)), _prHash(i + vec2(1.0, 0.0)), u.x),
      mix(_prHash(i + vec2(0.0, 1.0)), _prHash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float _prFbm(vec2 p) {
    float v = 0.0;
    v += 0.54 * _prNoise(p);
    v += 0.30 * _prNoise(p * 2.71 + vec2(13.7, 7.3));
    v += 0.16 * _prNoise(p * 7.33 + vec2(29.1, 19.4));
    return v;
  }
  float _prCloudShade(vec2 xz, float cTime, float cStrength) {
    if (cStrength <= 0.001) return 1.0;
    float c1 = _prNoise(xz * 0.0085 + vec2(cTime * 0.42, cTime * 0.19));
    float c2 = _prNoise(xz * 0.019 - vec2(cTime * 0.26, -cTime * 0.15));
    float mask = smoothstep(0.44, 0.78, c1 * 0.65 + c2 * 0.35);
    return 1.0 - mask * cStrength;
  }
`;

export const GROUND_ENV_UNIFORMS = {
  uWetness: { value: 0.0 },
  uCloudTime: { value: 0.0 },
  uCloudStrength: { value: 0.17 },
};

export function updateGroundEnvUniforms({ wetness, cloudTime, cloudStrength } = {}) {
  if (wetness !== undefined) GROUND_ENV_UNIFORMS.uWetness.value = wetness;
  if (cloudTime !== undefined) GROUND_ENV_UNIFORMS.uCloudTime.value = cloudTime;
  if (cloudStrength !== undefined) GROUND_ENV_UNIFORMS.uCloudStrength.value = cloudStrength;
}

/**
 * NaturalVision-style ground/plaza/asphalt shader:
 * - Organic macro mineral variation + tire/foot-traffic wear
 * - Sunlit post-rain damp capillary borders (darkened porous stone) + mirror-smooth reflective
 *   water puddles reflecting real HDRI clouds & golden sunlight!
 */
export function applyGroundMacroShader(mat, {
  asphalt = false,
  roadPaint = false,
  finish = 'default',
  track = false,
  cutStone = false,
  pavingCells = 0,
  street = false,
  macroScale = 0.045,
  colorStrength = 0.18,
  roughMin = 0.40,
  roughMax = 0.86,
  puddleStrength = 0.72,
  puddleScale = 0.058,
  warmTint = [1.05, 1.01, 0.95],
  coolTint = [0.85, 0.87, 0.91],
} = {}) {
  const prevCompile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => `ground122_${finish}_${roadPaint}_${pavingCells}_${asphalt}_${track}_${cutStone}_${street}_${puddleScale}_${warmTint}_${coolTint}_${macroScale}_${colorStrength}_${roughMin}_${roughMax}_${puddleStrength}`;
  // 路面和水均为非金属，湿润反射由粗糙度与法线控制。
  mat.userData.groundFinish=true;
  mat.metalness=0;
  mat.envMapIntensity=Math.min(mat.envMapIntensity??1,1.35);
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    shader.uniforms.uWetness = GROUND_ENV_UNIFORMS.uWetness;
    shader.uniforms.uCloudTime = GROUND_ENV_UNIFORMS.uCloudTime;
    shader.uniforms.uCloudStrength = GROUND_ENV_UNIFORMS.uCloudStrength;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPrWPos;' + (street ? '\nvarying float vRoadAcross;' : ''))
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vPrWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        ${street ? 'vRoadAcross = uv.x;' : ''}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uWetness;\nuniform float uCloudTime;\nuniform float uCloudStrength;\nvarying vec3 vPrWPos;\n${street ? 'varying float vRoadAcross;' : ''}\n${WORLD_NOISE_GLSL}`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // Weather-coherent stone & asphalt shader: dry sunlit multi-tone granite in clear weather, mirror puddles ONLY in rain/after_rain!
        float prN1 = _prNoise(vPrWPos.xz * ${macroScale.toFixed(4)});
        float prN2 = _prNoise(vPrWPos.xz * ${(puddleScale * 2.1).toFixed(4)} + vec2(7.4, 23.1));
        float prN3 = _prNoise(vPrWPos.xz * ${(macroScale * 7.2).toFixed(4)} + vec2(5.1, 11.7));
        float prMacro = prN1 * 0.68 + prN2 * 0.32;
        ${street ? `
        float prShoulder = smoothstep(.35,.49,abs(vRoadAcross-.5));
        float prLane = .5-abs(fract(vRoadAcross*2.0)-.5);
        float prWheel = 1.0-smoothstep(.024,.13,abs(prLane-.24));
        float prPuddleN = prN1*.39 + prN2*.40 + prShoulder*.24 + prN3*.07 - .1*prWheel;`
          : 'float prPuddleN = prN1 * .56 + prN2 * .44;'}
        float prWet = clamp(uWetness, 0.0, 1.0);
        float prDamp = smoothstep(0.45, 0.62, prPuddleN) * ${puddleStrength.toFixed(3)} * prWet;
        float prPuddle = smoothstep(0.58, 0.72, prPuddleN) * ${puddleStrength.toFixed(3)} * smoothstep(0.32, 0.82, prWet);
        float prWearRough = 0.0;
        float prRelief = 0.;
        ${finish==='deck' ? `
        // 木板沿纹理纵向吸水，十条板缝直接取自底图。
        float plank=vMapUv.y*10.;
        float clarity=1.-smoothstep(.12,.65,fwidth(plank));
        float plankTone=_prHash(vec2(floor(plank),1.))-.5;
        float rim=1.-smoothstep(.01,.10,abs(fract(plank+.5)-.5));
        float fibre=_prNoise(vPrWPos.xz*vec2(1.7,54.))-.5;
        float prSlabVar=1.+clarity*(.19*plankTone+.11*fibre);
        float prJointAO=1.-rim*clarity*(.06+.19*prWet);
        prDamp=max(prDamp,prWet*(.44+.18*prN3+.21*rim*clarity));
        prWearRough=clarity*(.12*plankTone+.12*fibre);
        ` : finish==='pavers' ? `
        // 错缝砖按六列十二行分色。原图已含灰缝，不再叠加网格。
        vec2 brickUV=vMapUv*vec2(6.,12.);
        float tileFade=1.-smoothstep(.07,.4,length(fwidth(brickUV)));
        brickUV.x+=.5*mod(floor(brickUV.y),2.);
        float tone=(_prHash(floor(brickUV))-.5)*tileFade;
        float prSlabVar=1.+tone*.22;
        float prJointAO=1.;
        prWearRough=.14*tone;
        prDamp=max(prDamp,prWet*(.25+.12*tone));
        ` : track ? `
        float prFine = (1.0 - smoothstep(0.19,0.7,max(fwidth(vPrWPos.x),fwidth(vPrWPos.z))*61.0));
        float prSlabVar = 0.97+0.18*(_prNoise(vPrWPos.xz * 61.0)-0.5)*prFine;
        float prJointAO = 1.0;
        ${finish==='rubber' ? `
        float rubber=smoothstep(.07,.24,diffuseColor.r-diffuseColor.g);
        float grain=(_prNoise(vPrWPos.xz*16.7)-.5)*(1.-smoothstep(.022,.10,max(fwidth(vPrWPos.x),fwidth(vPrWPos.z))));
        float scuff=rubber*smoothstep(.34,.74,prN3+grain*.25);
        prSlabVar+=rubber*grain*.14;
        prSlabVar*=1.-.09*scuff;
        prWearRough=rubber*(.12-.09*scuff+.45*(prSlabVar-.97)*prFine);
        prDamp=max(prDamp,.36*prWet*rubber);` : ''}` : asphalt ? `
        // Asphalt has aggregate and broad patches, no square granite joints.
        float prAggregate = _prNoise(vPrWPos.xz * 37.0) - 0.5;
        float prNear = 1.0-smoothstep(.25,1.35,37.0*max(fwidth(vPrWPos.x),fwidth(vPrWPos.z)));
        ${street ? `
        // 车轮磨光区在补丁处断开，路肩保留较粗的石粒。
        prWheel *= smoothstep(.16,.68,prN3*.62+prN2*.38);
        prWearRough = .08*prShoulder - .12*prWheel + .13*prAggregate*prNear;` : ''}
        float prSlabVar = 0.96 + 0.075 * smoothstep(0.35,0.63,prN2) + prAggregate*0.16*prNear ${street ? '- .052*prWheel + .028*prShoulder' : ''};
        ${street ? `
        // 局部修补的接缝随噪声偏移。按像素足迹抗锯齿，远景不画细缝。
        float sealNoise=prN2*.7+prN3*.3;
        float scar=abs(sealNoise-.51);
        float seam=(1.-smoothstep(.002,.006+fwidth(sealNoise),scar))*smoothstep(.54,.72,prN1);
        float patchTone=smoothstep(.50,.52,sealNoise)*smoothstep(.51,.76,prN1);
        prSlabVar*=1.-.18*patchTone-.36*seam*prNear;
        prWearRough-=.07*patchTone+.09*seam*prNear;` : ''}
        // 雨后粗糙路面也会吸水，不只在积水区改变光泽。
        prDamp=max(prDamp,prWet*(.32+.27*prN3));
        ${roadPaint ? `
        // 热熔标线局部露出深色骨料，细小缺口在远处淡出。
        float pigment=_prNoise(vPrWPos.xz*vec2(9.,14.));
        float abrasion=smoothstep(.59,.81,pigment+.46*prAggregate);
        prSlabVar*=1.-.59*abrasion*prNear;
        prWearRough+=.14*abrasion*prNear;` : ''}
        float prJointAO = 1.0;` : pavingCells ? `
        // 跟随原贴图分块，不在真实缝线上叠第二套网格。
        vec2 prTile=vMapUv*${pavingCells.toFixed(1)};
        vec2 prPixel=fwidth(prTile);
        float prVisible=1.0-smoothstep(.06,.38,max(prPixel.x,prPixel.y));
        vec2 prInside=abs(fract(prTile+.5)-.5);
        float prRim=1.0-smoothstep(.008,.054,min(prInside.x,prInside.y));
        float prBlock=_prHash(floor(prTile))-.5;
        float prGrain=(_prNoise(vPrWPos.xz*49.0)-.5)*
          (1.0-smoothstep(.24,1.0,49.0*max(fwidth(vPrWPos.x),fwidth(vPrWPos.z))));
        float prMineral=_prNoise(vPrWPos.xz*vec2(2.1,6.3)+prBlock*12.);
        float prSlabVar=1.0+.29*prBlock*prVisible+.15*prGrain+.14*(prMineral-.5)*prVisible;
        prSlabVar*=1.-prRim*prVisible*.12*smoothstep(.41,.72,prMineral);
        // 板边约 2 毫米落差。先滤掉不足一个像素的边，再由视空间导数求斜面法线。
        float prNearJoint=1.-smoothstep(.018,.085,max(prPixel.x,prPixel.y));
        float prBevel=1.-smoothstep(.003,.029+.009*prGrain,min(prInside.x,prInside.y));
        prRelief=prNearJoint*(.00042*prGrain-.0022*prBevel);
        float prJointAO=1.0-prRim*prVisible*(.08+.19*prWet);
        // 干燥石板整体偏哑光，保留磨损区与雨后水膜的镜面反射。
        prWearRough=.105+(.18*prBlock+.12*prRim)*prVisible+.12*prGrain;
        // 雨后非积水区也有连续水膜，石缝留水更久。阴天仅保留微弱环境湿度。
        float prFilm=smoothstep(.18,.95,prWet)*(.31+.19*prN3+.12*prBlock*prVisible);
        prDamp=max(prDamp,prFilm+prWet*prRim*prVisible*(.18+.12*prN3));
        prPuddle*=1.-prBevel*prNearJoint*.56;` : `
        // Stagger cut stone. Fade subpixel joints before the distant grid shimmers.
        vec2 prSlabUv = vPrWPos.xz * vec2(0.93,1.48);
        float prFootprint = max(fwidth(prSlabUv.x), fwidth(prSlabUv.y));
        prSlabUv.x += 0.5 * mod(floor(prSlabUv.y),2.0);
        vec2 prEdge = 0.5 - abs(fract(prSlabUv)-0.5);
        float prFade = 1.0-smoothstep(0.08,0.41,prFootprint);
        float prChips = ${cutStone ? '(_prNoise(vPrWPos.xz*43.0)-.5)*.093*prFade' : '0.0'};
        float prSlabVar = 1.0+(_prHash(floor(prSlabUv))-.5)*0.125*prFade + prChips;
        float prJointAO = 1.0 - ${cutStone ? '0.29' : '0.22'}*prFade*(1.0-smoothstep(0.0,0.018+prFootprint*0.45,min(prEdge.x,prEdge.y)));`}
        vec3 prTint = mix(vec3(${coolTint.join(',')}), vec3(${warmTint.join(',')}), prMacro);
        float prGrime = mix(1.0 - ${colorStrength.toFixed(3)}, 1.0 + ${(colorStrength * 0.55).toFixed(3)}, prMacro * 0.72 + prN3 * 0.28);
        float prWetDark = mix(1.0, 0.56, prDamp * 0.65 + prPuddle * 0.35 + max(0.0, prWet - 0.85) * 0.55);
        float prCloudLit = _prCloudShade(vPrWPos.xz, uCloudTime, uCloudStrength);
        diffuseColor.rgb *= prTint * prGrime * prWetDark * prSlabVar * prJointAO * prCloudLit;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float prSheen = mix(${roughMin.toFixed(3)}, ${roughMax.toFixed(3)}, smoothstep(0.22, 0.78, prN2 * 0.65 + prN3 * 0.35));
        float prDryRough = clamp(roughnessFactor * 0.48 + prSheen * 0.56 + prWearRough, 0.24, 0.97);
        roughnessFactor = mix(mix(prDryRough, 0.24, prDamp * 0.7), 0.032, prPuddle);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        ${pavingCells ? `
        vec3 prDx=dFdx(-vViewPosition),prDy=dFdy(-vViewPosition);
        vec3 prU=cross(prDy,nonPerturbedNormal),prV=cross(nonPerturbedNormal,prDx);
        float prDet=dot(prDx,prU);
        vec3 prGradient=(dFdx(prRelief)*prU+dFdy(prRelief)*prV)*sign(prDet)/max(abs(prDet),1e-9);
        normal=normalize(normal-prGradient/max(1.,length(prGradient)*2.5));` : ''}
        #ifdef USE_NORMALMAP
          // Calm standing water flattens rough granite/asphalt normal grain into crisp sky reflections!
          normal = normalize(mix(normal, nonPerturbedNormal, prPuddle * 0.88));
        #endif`,
      );
  };
  mat.needsUpdate = true;
  return mat;
}

/**
 * Adds architectural realism to stone monuments & 445 campus buildings:
 * - Ground-contact splash & ambient-occlusion darkening along base
 * - World-space masonry weathering & subtle rain-streak depth
 */
export function applyArchitectureWeatheringShader(mat, {
  baseY = 2.4,
  aoHeight = 2.6,
  aoDarken = 0.26,
  weatherStrength = 0.13,
  scale = 0.08,
  limestone = false,
} = {}) {
  const prevCompile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => `archWeatherNV_${limestone}_${scale}_${baseY}_${aoHeight}_${aoDarken}_${weatherStrength}`;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    shader.uniforms.uCloudTime = GROUND_ENV_UNIFORMS.uCloudTime;
    shader.uniforms.uCloudStrength = GROUND_ENV_UNIFORMS.uCloudStrength;
    shader.uniforms.uFacadeWet = GROUND_ENV_UNIFORMS.uWetness;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vArchWPos;\nvarying vec3 vArchWNrm;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vArchWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vArchWNrm = normalize(mat3(modelMatrix) * objectNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uCloudTime;\nuniform float uCloudStrength;\nuniform float uFacadeWet;\nvarying vec3 vArchWPos;\nvarying vec3 vArchWNrm;\n${WORLD_NOISE_GLSL}`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 archUv = vec2(vArchWPos.x + vArchWPos.z, vArchWPos.y * 0.65) * ${scale.toFixed(4)};
        float wN = _prFbm(archUv);
        float streak = _prNoise(vec2((vArchWPos.x + vArchWPos.z) * 0.45, vArchWPos.y * 0.08));
        float hAbove = max(0.0, vArchWPos.y - ${baseY.toFixed(2)});
        float baseAO = mix(1.0 - ${aoDarken.toFixed(3)}, 1.0, smoothstep(0.0, ${aoHeight.toFixed(2)}, hAbove));
        // Subtle 42cm damp curb-splash & micro-moss transition at vertical-to-ground stone junctions (v22 #2!)
        float curbGrime = mix(0.84, 1.0, smoothstep(0.0, 0.42, hAbove));
        vec3 mossTint = mix(vec3(0.92, 0.96, 0.90), vec3(1.0), smoothstep(0.0, 0.36, hAbove));
        float underAO = mix(0.80, 1.0, smoothstep(-0.6, 0.25, vArchWNrm.y));
        float stain = mix(1.0 - ${weatherStrength.toFixed(3)}, 1.0 + ${(weatherStrength * 0.45).toFixed(3)}, wN * 0.66 + streak * 0.34);
        float archCloud = _prCloudShade(vArchWPos.xz, uCloudTime, uCloudStrength * 0.72);
        float facadeRain=uFacadeWet*mix(0.28,1.0,smoothstep(0.26,0.77,streak));
        facadeRain*=mix(1.0,0.48,smoothstep(0.1,1.4,hAbove));
        ${limestone ? `
        // 石灰岩原贴图为四行四列，按板材变色，接缝下方保留细雨痕。
        vec2 blockUv=vMapUv*4.0;
        vec2 footprint=fwidth(blockUv);
        float clarity=1.0-smoothstep(.025,.32,max(footprint.x,footprint.y));
        float slab=(_prHash(floor(blockUv)+floor(vArchWPos.xz*.01+vec2(.11,.17)))-.5)*clarity;
        float runoff=_prNoise(vec2((vArchWPos.x+vArchWPos.z)*8.7,vArchWPos.y*.52));
        float drip=clarity*smoothstep(.56,.88,runoff)*pow(fract(blockUv.y),3.0);
        float pores=(_prNoise(vec2(vArchWPos.x+vArchWPos.z,vArchWPos.y)*92.)-.5)*
          (1.-smoothstep(.18,1.,max(footprint.x,footprint.y)*64.));
        stain*=1.+.105*slab+.18*pores-.09*drip;
        facadeRain=min(1.,facadeRain+.35*uFacadeWet*drip);` : ''}
        diffuseColor.rgb *= baseAO * curbGrime * underAO * stain * archCloud * mossTint * (1.0-0.23*facadeRain);`,
      )
      .replace('#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        ${limestone ? 'roughnessFactor=clamp(roughnessFactor+.14*slab+.15*pores+.06*drip,.38,.92);' : ''}
        roughnessFactor=mix(roughnessFactor,min(roughnessFactor,0.32),facadeRain*0.65);`,
      );
  };
  mat.needsUpdate = true;
  return mat;
}

/**
 * Zero-noise analytical Architectural GI & Crevice AO Shader (virtually 0ms GPU cost!):
 * - Ground-contact sky-occlusion darkening along building bases (eliminates "floating box" look)
 * - Deep underside soffit/cornice occlusion on downward-facing overhangs (UE5 lightmap depth!)
 * - Subtle multi-bounce sky-hemisphere vertical gradient (bright sunlit upper stories, cool shadow bounce below)
 * - Gentle grazing-angle Fresnel rim sheen on stone/concrete/glass edges (breaks flat Lambertian CG look!)
 */
export function applyArchitecturalGIShader(mat, {
  baseY = 2.35,
  aoHeight = 2.8,
  aoDarken = 0.26,
  underDarken = 0.38,
  fresnelBoost = 0.08,
} = {}) {
  const prevCompile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => `archGI_${baseY}_${aoHeight}_${aoDarken}_${underDarken}_${fresnelBoost}`;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    shader.uniforms.uCloudTime = GROUND_ENV_UNIFORMS.uCloudTime;
    shader.uniforms.uCloudStrength = GROUND_ENV_UNIFORMS.uCloudStrength;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGiWPos;\nvarying vec3 vGiWNrm;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vGiWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vGiWNrm = normalize(mat3(modelMatrix) * objectNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uCloudTime;\nuniform float uCloudStrength;\nvarying vec3 vGiWPos;\nvarying vec3 vGiWNrm;\n${WORLD_NOISE_GLSL}`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float giH = max(0.0, vGiWPos.y - ${baseY.toFixed(2)});
        float giBaseAO = mix(1.0 - ${aoDarken.toFixed(3)}, 1.0, smoothstep(0.0, ${aoHeight.toFixed(2)}, giH));
        float giUnderAO = mix(1.0 - ${underDarken.toFixed(3)}, 1.0, smoothstep(-0.65, 0.18, vGiWNrm.y));
        // Subtle multi-bounce sky-hemisphere gradient: cool bounce near ground -> crisp sunlit brilliance above
        vec3 giSkyGrad = mix(vec3(0.93, 0.96, 1.02), vec3(1.03, 1.02, 1.00), smoothstep(1.5, 18.0, giH));
        // Subtle vertical architectural corner/edge grazing Fresnel sheen (breaks matte plastic flatness)
        vec3 giV = normalize(cameraPosition - vGiWPos);
        float giFres = pow(max(0.,1.0 - abs(dot(normalize(vGiWNrm), giV))), 3.2) * ${fresnelBoost.toFixed(3)};
        float giCloud = _prCloudShade(vGiWPos.xz, uCloudTime, uCloudStrength * 0.72);
        diffuseColor.rgb = diffuseColor.rgb * (giBaseAO * giUnderAO * giCloud) * giSkyGrad + vec3(giFres * 0.72, giFres * 0.80, giFres * 0.92);`,
      );
  };
  mat.needsUpdate = true;
  return mat;
}

let _atmoInstalled = false;
/**
 * Installs global Zero-Pass Photorealistic Atmosphere & Filmic Color Grading into Three.js built-in shaders:
 * 1. Directional Rayleigh + Mie Sun-Scattering Aerial Perspective & Jiangnan Height Mist (replaces flat FogExp2!)
 * 2. Zero-Pass NaturalVision Filmic S-Curve + Cool Shadow / Warm Highlight Split-Tone on ALL tiers (0 extra passes!)
 */
export function installPhotorealAtmosphereShader() {
  if (_atmoInstalled) return;
  _atmoInstalled = true;

  THREE.ShaderChunk.fog_pars_vertex = /* glsl */ `
    #ifdef USE_FOG
      varying float vFogDepth;
      varying vec3 vFogViewPos;
      varying float vFogWorldY;
    #endif
  `;

  THREE.ShaderChunk.fog_vertex = /* glsl */ `
    #ifdef USE_FOG
      vFogDepth = - mvPosition.z;
      vFogViewPos = mvPosition.xyz;
      vFogWorldY = cameraPosition.y + dot( vec3( viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1] ), mvPosition.xyz );
    #endif
  `;

  THREE.ShaderChunk.fog_pars_fragment = /* glsl */ `
    #ifdef USE_FOG
      uniform vec3 fogColor;
      varying float vFogDepth;
      varying vec3 vFogViewPos;
      varying float vFogWorldY;
      #ifdef FOG_EXP2
        uniform float fogDensity;
      #else
        uniform float fogNear;
        uniform float fogFar;
      #endif
    #endif
  `;

  THREE.ShaderChunk.fog_fragment = /* glsl */ `
    #ifdef USE_FOG
      float _fDist = max( vFogDepth, 0.0 );
      // Low-elevation Jiangnan lake & lawn atmospheric moisture (soft mist near y=0..10m, crisp sky above!)
      float _hMist = exp( -max( vFogWorldY + 1.0, 0.0 ) * 0.085 );
      #ifdef FOG_EXP2
        float _effDens = fogDensity * ( 0.88 + 0.56 * _hMist );
        float fogFactor = 1.0 - exp( - _effDens * _effDens * _fDist * _fDist );
      #else
        float fogFactor = smoothstep( fogNear, fogFar, _fDist );
      #endif
      vec3 _atmoCol = fogColor;
      #if ( defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) ) && NUM_DIR_LIGHTS > 0
        vec3 _vRay = normalize( vFogViewPos + vec3( 0.0, 0.0, -1e-5 ) );
        float _sunAlign = max( dot( _vRay, directionalLights[ 0 ].direction ), 0.0 );
        float _sunLum = dot( directionalLights[ 0 ].color, vec3( 0.2126, 0.7152, 0.0722 ) );
        // Directional Mie warm solar forward-scattering + Rayleigh cool sky perspective opposite the sun
        float _mie = pow( _sunAlign, 4.5 ) * 0.44 + pow( _sunAlign, 22.0 ) * 0.26;
        vec3 _coolRayleigh = fogColor * vec3( 0.91, 0.98, 1.09 );
        vec3 _warmSun = normalize( directionalLights[ 0 ].color + vec3( 0.001 ) ) * min( _sunLum * 1.15, 1.38 ) * vec3( 1.08, 0.95, 0.78 );
        _atmoCol = mix( _coolRayleigh, fogColor, smoothstep( 0.0, 0.52, _sunAlign ) );
        _atmoCol = mix( _atmoCol, _warmSun, clamp( _mie * smoothstep( 0.14, 0.65, _sunLum ), 0.0, 0.60 ) );
      #endif
      _atmoCol = mix( _atmoCol, _atmoCol * vec3( 0.96, 1.01, 1.06 ), _hMist * 0.22 );
      gl_FragColor.rgb = mix( gl_FragColor.rgb, _atmoCol, clamp( fogFactor, 0.0, 0.94 ) );
    #endif
  `;

  THREE.ShaderChunk.colorspace_fragment = /* glsl */ `
    gl_FragColor = linearToOutputTexel( gl_FragColor );
    #if defined( TONE_MAPPING )
      {
        vec3 _fc = clamp( gl_FragColor.rgb, 0.0, 1.0 );
        vec3 _sc = _fc * _fc * ( 3.0 - 2.0 * _fc );
        _fc = mix( _fc, _sc, 0.095 );
        float _fl = dot( _fc, vec3( 0.2126, 0.7152, 0.0722 ) );
        // Photo-calibrated NCU campus filmic grading (clean neutral architectural whites, cool sky shadows, subtle warm highlights!)
        _fc *= mix( vec3( 0.955, 0.985, 1.045 ), vec3( 1.022, 1.006, 0.976 ), smoothstep( 0.16, 0.82, _fl ) );
        float _fmax = max( _fc.r, max( _fc.g, _fc.b ) );
        float _fmin = min( _fc.r, min( _fc.g, _fc.b ) );
        float _fvib = ( 1.0 - ( _fmax - _fmin ) ) * 0.08;
        _fc = mix( vec3( dot( _fc, vec3( 0.2126, 0.7152, 0.0722 ) ) ), _fc, 1.0 + _fvib );
        gl_FragColor.rgb = clamp( _fc, 0.0, 1.0 );
      }
    #endif
  `;
}

let _sharedAoTex = null;
export function getSoftContactAoTexture() {
  if (_sharedAoTex) return _sharedAoTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0, 'rgba(10, 14, 20, 0.60)');
  g.addColorStop(0.55, 'rgba(10, 14, 20, 0.28)');
  g.addColorStop(1, 'rgba(10, 14, 20, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _sharedAoTex = new THREE.CanvasTexture(c);
  _sharedAoTex.colorSpace = THREE.SRGBColorSpace;
  return _sharedAoTex;
}
