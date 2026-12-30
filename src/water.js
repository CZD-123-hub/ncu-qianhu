import {lakeFace,lakeWindows} from './lakeFacade.js';
import { shoreField, breeze } from './survey.js';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

const _activeReflectors = [];
let _inReflectionPass = false;
let _reflectorsEnabled = true;
let _renderedThisFrame = false;
const _reflTmpPos = new THREE.Vector3();

const WATER_REFLECTOR_SHADER = {
  name: 'WaterReflectorShader',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uWaterTint: { value: new THREE.Color('#133844') },
    uSunDir: { value: new THREE.Vector3(0.55, 0.55, 0.42).normalize() },
    uSunColor: { value: new THREE.Color('#fff2d6') },
    uNight: { value: 0 },
    uRain: { value: 0 },
    uFadeEdge: { value: 0 },
    uRippleAmp: { value: 0.0065 },
    uMaxDist: { value: 140 },
    uEnabled: { value: 1 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorldPos;
    varying vec2 vLocalUv;
    void main() {
      vLocalUv = uv;
      vUv = textureMatrix * vec4( position, 1.0 );
      vec4 wp = modelMatrix * vec4( position, 1.0 );
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec3 color;
    uniform float uTime;
    uniform vec3 uWaterTint;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform float uNight;
    uniform float uRain;
    uniform float uFadeEdge;
    uniform float uRippleAmp;
    uniform float uMaxDist;
    uniform float uEnabled;
    varying vec4 vUv;
    varying vec3 vWorldPos;
    varying vec2 vLocalUv;

    void main() {
      vec2 p = vWorldPos.xz;
      float w1 = sin( p.x * 1.45 + p.y * 0.92 + uTime * 1.75 );
      float w2 = cos( p.x * 2.35 - p.y * 1.85 - uTime * 2.30 );
      float w3 = sin( p.x * 4.10 + p.y * 3.40 + uTime * 3.10 );
      vec2 ripple = vec2( w1 * 0.55 + w2 * 0.32 + w3 * 0.13, w2 * 0.52 - w1 * 0.35 + w3 * 0.13 ) * uRippleAmp;
      // Dynamic concentric raindrop ripple rings when weather === 'rain'!
      if ( uRain > 0.05 ) {
        vec2 cell = floor( p * 1.2 );
        vec2 f = fract( p * 1.2 ) - 0.5;
        float h = fract( sin( dot( cell, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
        float phase = fract( uTime * 1.15 + h );
        float ring = sin( ( length( f ) - phase * 0.48 ) * 46.0 ) * exp( -length( f ) * 7.0 ) * ( 1.0 - phase );
        ripple += normalize( f + vec2( 1e-4 ) ) * ring * 0.012 * uRain;
      }

      vec2 projUv = clamp( ( vUv.xy / max( vUv.w, 0.0001 ) ) + ripple, vec2( 0.003 ), vec2( 0.997 ) );
      vec3 reflCol = texture2D( tDiffuse, projUv ).rgb;

      vec3 V = normalize( cameraPosition - vWorldPos );
      vec3 N = normalize( vec3( ripple.x * 16.0, 1.0, ripple.y * 16.0 ) );
      float cosTheta = max( dot( N, V ), 0.0 );
      float fresnel = clamp( 0.30 + 0.66 * pow( 1.0 - cosTheta, 2.5 ), 0.30, 0.94 );

      float dist = length( cameraPosition - vWorldPos );
      float reflActive = uEnabled * ( 1.0 - smoothstep( uMaxDist * 0.72, uMaxDist * 0.98, dist ) );

      vec3 baseWater = uWaterTint * mix( 1.15, 0.34, uNight );
      vec3 finalRefl = mix( baseWater * 1.65, reflCol * color, reflActive );
      vec3 col = mix( baseWater, finalRefl, fresnel );

      // Crisp animated sunlight specular shimmer dancing across real architectural reflections
      vec3 H = normalize( normalize( uSunDir ) + V );
      float glint = pow( max( dot( N, H ), 0.0 ), 240.0 ) * 1.35 + pow( max( dot( N, H ), 0.0 ), 48.0 ) * 0.14;
      col += uSunColor * glint * ( 1.0 - uNight * 0.75 );

      float alpha = 0.96;
      if ( uFadeEdge > 0.5 ) {
        float r = length( vLocalUv - vec2( 0.5 ) ) * 2.0;
        alpha = ( 1.0 - smoothstep( 0.58, 0.98, r ) ) * 0.88 * reflActive;
        if ( alpha < 0.015 ) discard;
      }

      gl_FragColor = vec4( col, alpha );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

/**
 * Creates a distance-culled, 2-frame-throttled, non-recursive real-time Planar Water Reflector
 * that mirrors real 3D campus monuments & trees with animated water ripples at ~0-1ms GPU cost!
 */
export function createWaterReflector(geometry, {
  maxDist = 140,
  waterTint = '#143844',
  texSize = 288,
  rippleAmp = 0.0065,
  fadeEdge = false,
} = {}) {
  const refl = new Reflector(geometry, {
    clipBias: 0.005,
    textureWidth: texSize,
    textureHeight: texSize,
    color: 0xd8e6ee,
    multisample: 0,
    shader: WATER_REFLECTOR_SHADER,
  });
  refl.material.transparent = true;
  refl.material.depthWrite = !fadeEdge;
  refl.material.uniforms.uWaterTint.value.set(waterTint);
  refl.material.uniforms.uRippleAmp.value = rippleAmp;
  refl.material.uniforms.uFadeEdge.value = fadeEdge ? 1.0 : 0.0;
  refl.material.uniforms.uMaxDist.value = maxDist;
  refl.userData.noBatch = true;

  const origBeforeRender = refl.onBeforeRender;
  const lastView=new THREE.Matrix4();
  let lastTime=-Infinity;
  let hasRenderedOnce = false;
  refl.onBeforeRender = function (renderer, scene, camera, geo, mat, grp) {
    if (_inReflectionPass || !_reflectorsEnabled) return;
    _reflTmpPos.setFromMatrixPosition(refl.matrixWorld);
    if (camera.position.distanceToSquared(_reflTmpPos) > maxDist * maxDist) return;
    if (_renderedThisFrame) return;
    const now=performance.now();
    const distant=camera.position.distanceToSquared(_reflTmpPos)>maxDist*maxDist*.36;
    const still=lastView.equals(camera.matrixWorld);
    // 静止时保留水波动画，镜像低频刷新。移动时按时间而非帧数限频。
    if(hasRenderedOnce&&now-lastTime<(still?280:distant?120:55))return;
    lastView.copy(camera.matrixWorld);
    lastTime=now;
    hasRenderedOnce = true;
    _renderedThisFrame = true;
    _inReflectionPass = true;
    // Skip sub-pixel grass, pedestrians, micro-props, building trims/roofs & tiny 3D facade mullions + cap reflection far plane to 175m!
    const hideNodes = [];
    const extRoot = scene.getObjectByName('exterior-root');
    if (extRoot) {
      for (const nm of ['campus-3d-grass', 'campus-pedestrians', 'campus-life', 'procedural-facades-v18', 'buildings-detail']) {
        const n = extRoot.getObjectByName(nm);
        if (n && n.visible) { n.visible = false; hideNodes.push(n); }
      }
    }
    const savedFar = camera.far;
    if (savedFar > 175) {
      camera.far = 175;
      camera.updateProjectionMatrix();
    }
    try {
      origBeforeRender.call(this, renderer, scene, camera, geo, mat, grp);
    } finally {
      if (camera.far !== savedFar) {
        camera.far = savedFar;
        camera.updateProjectionMatrix();
      }
      for (const n of hideNodes) n.visible = true;
      _inReflectionPass = false;
    }
  };

  _activeReflectors.push(refl);
  return refl;
}

export function setWaterReflectorsEnabled(enabled) {
  _reflectorsEnabled = Boolean(enabled);
  for (const r of _activeReflectors) {
    if (r.material?.uniforms?.uEnabled) r.material.uniforms.uEnabled.value = _reflectorsEnabled ? 1.0 : 0.0;
  }
}

export function updateWaterReflectors(dt, env) {
  _renderedThisFrame = false;
  for (const r of _activeReflectors) {
    const u = r.material?.uniforms;
    if (!u) continue;
    u.uTime.value += dt;
    if (env) {
      u.uSunDir.value.copy(env.sunDir);
      u.uSunColor.value.copy(env.sunColor).multiplyScalar(env.weather === 'clear' || env.weather === 'after_rain' ? 1 : 0.15);
      u.uNight.value = env.nightFactor;
      if (u.uRain) u.uRain.value = env.weather === 'rain' ? 1.0 : 0.0;
    }
  }
}

/**
 * Photorealistic Jiangnan Lake Water Shader:
 * - Directly samples the active Poly Haven photographic HDRI sky & clouds for true mirror reflections!
 * - Multi-octave wind-driven capillary ripples with distance anti-aliasing
 * - Deep emerald-jade Jiangnan water transmission + Fresnel grazing shore shadow + crisp sun glints
 */
export function buildCampusWater(waterPolys, waterY = 0.0, libraryBase = null) {
  const { values, size } = shoreField(waterPolys || []);
  const shore = new THREE.DataTexture(values, size, size, THREE.RedFormat);
  shore.magFilter = shore.minFilter = THREE.LinearFilter;
  shore.needsUpdate = true;
  const dummyTex = new THREE.DataTexture(new Uint8Array([140, 185, 225, 255]), 1, 1);
  dummyTex.needsUpdate = true;

  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.55, 0.68, 0.48).normalize() },
    uSunColor: { value: new THREE.Color('#fff5e4') },
    uSkyTop: { value: new THREE.Color('#2762ac') },
    uSkyHorizon: { value: new THREE.Color('#c4dbf0') },
    uDeepColor: { value: new THREE.Color('#162c26') },
    uShallowColor: { value: new THREE.Color('#274338') },
    uFogColor: { value: new THREE.Color('#c4d8ea') },
    uFogDensity: { value: 0.00058 },
    uHdriMap: { value: dummyTex },
    uHasHdri: { value: 0.0 },
    uBgIntensity: { value: 0.95 },
    uHdriRotY: { value: 0.0 },
    uShore: { value: shore },
    uGust: { value: 0.73 },
    uLibraryBase:{value:libraryBase ?? new THREE.Vector3(0,-1000,0)},
    uLakeNight:{value:0},
    uLakeLights:{value:lakeWindows().emissiveMap},
    uCanopy:{value:null},
    uShoreWidth: { value: size*2 },
    uRainStrength: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyHorizon;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform sampler2D uHdriMap;
      uniform float uHasHdri;
      uniform float uBgIntensity;
      uniform float uHdriRotY;
      uniform sampler2D uShore;
      uniform float uShoreWidth;
      uniform vec3 uLibraryBase;
      uniform float uLakeNight;
      uniform sampler2D uLakeLights;
      uniform sampler2D uCanopy;

      // 用图书馆塔身和裙房的世界包围盒求倒影，不为湖面重绘场景。
      vec3 libraryReflection(vec3 sky,vec3 origin,vec3 ray){
        if(dot(origin.xz,origin.xz)>160000. || ray.y<=0.)return sky;
        vec3 inv=sign(ray+vec3(1e-8))/max(abs(ray),vec3(.00001));
        vec3 a=(-vec3(18.8,0.,19.)-origin)*inv;
        vec3 b=(vec3(14.8,73.,18.)-origin)*inv;
        vec3 lo=min(a,b),hi=max(a,b);
        float t=max(lo.x,max(lo.z,lo.y));
        bool tower=t>0. && t<min(hi.x,min(hi.y,hi.z));
        vec3 c=(vec3(-20.,0.,-28.)-origin)*inv;
        vec3 d=(vec3(16.,14.,56.)-origin)*inv;
        vec3 baseLo=min(c,d),baseHi=max(c,d);
        float tb=max(baseLo.x,max(baseLo.z,baseLo.y));
        if(tb>0. && tb<min(baseHi.x,min(baseHi.y,baseHi.z)) && (!tower || tb<t)){
          t=tb; tower=false;
        }else if(!tower)return sky;
        vec3 hit=origin+ray*t;
        vec2 grid=vec2((hit.x+hit.z)*.31,hit.y/(tower?3.4:4.2));
        vec2 uv=fract(grid);
        float pane=step(.12,uv.x)*step(.22,uv.y);
        float lit=step(.48,fract(sin(dot(floor(grid),vec2(23.31,81.17)))*1375.));
        vec3 stone=vec3(.62,.60,.54)*max(.035,uBgIntensity);
        vec3 glass=vec3(.055,.11,.16)*uBgIntensity+vec3(1.,.57,.19)*lit*uLakeNight;
        vec3 wall=mix(stone,glass,pane);
        // 从东南侧看，东面以白色实墙为主，不能将整栋塔楼映成深玻璃。
        if(tower&&hit.x>14.79){
          float blades=step(.54,fract((hit.z-.3)/3.2));
          float openings=hit.z>0.?blades:step(.75,uv.x)*step(.59,uv.y);
          wall=mix(stone,glass,openings);
        }
        if(tower && hit.z>17.99){
          vec2 faceUV=(hit.xy-vec2(${lakeFace.left},${lakeFace.bottom}))/vec2(${lakeFace.width},${lakeFace.height});
          bool inFrame=all(greaterThan(faceUV,vec2(0.)))&&all(lessThan(faceUV,vec2(1.)));
          wall=inFrame ? vec3(.039,.088,.145)*uBgIntensity
             +textureLod(uLakeLights,faceUV,1.8).rgb*1.85*uLakeNight : stone;
        }
        // 在反射线与岸边林带相交时，以树影取代低层灯光。仅建筑命中时采样。
        float cover=0.;
        for(int i=1;i<=16;i++){
          float stepT=t-float(i)*8.;
          if(stepT<=0. || cover>.99)break;
          vec3 q=origin+ray*stepT+uLibraryBase;
          if(q.y>31.)continue;
          vec2 treeUV=(q.xz+vec2(320.,448.))/512.;
          if(any(lessThan(treeUV,vec2(0.)))||any(greaterThan(treeUV,vec2(1.))))continue;
          float top=textureLod(uCanopy,treeUV,0.).r*31.875;
          cover=max(cover,smoothstep(0.,2.5,top-q.y)*smoothstep(2.,5.,top));
        }
        wall=mix(wall,vec3(.026,.058,.033)*uBgIntensity,.91*cover);
        return mix(sky,wall,.84*(1.-smoothstep(215.,365.,t)));
      }
      uniform float uGust;
      uniform float uRainStrength;
      varying vec3 vWorldPos;

      const float PI = 3.14159265359;

      float waveHeight(vec2 p, float t) {
        float w = 0.0;
        w += sin(p.x * 0.28 + p.y * 0.16 + t * 0.9) * 0.42;
        w += cos(p.x * 0.52 - p.y * 0.43 - t * 1.25) * 0.26;
        w += sin(p.x * 1.15 + p.y * 0.88 + t * 1.85) * 0.13;
        w += cos(p.x * 2.35 - p.y * 1.95 - t * 2.55) * 0.07;
        w += sin(p.x * 4.5 + p.y * 3.7 + t * 3.4) * 0.03;
        return w;
      }

      vec3 sampleSkyRefl(vec3 dir) {
        if (uHasHdri > 0.5) {
          float c = cos(uHdriRotY), s = sin(uHdriRotY);
          vec3 rd = vec3(dir.x * c - dir.z * s, max(dir.y, 0.015), dir.x * s + dir.z * c);
          vec2 eqUv = vec2(atan(rd.z, rd.x) / (2.0 * PI) + 0.5, asin(clamp(rd.y, -1.0, 1.0)) / PI + 0.5);
          vec3 hdr = texture2D(uHdriMap, eqUv).rgb * uBgIntensity;
          // Soft filmic shoulder so mirrored sun/clouds stay natural without blowing out
          return hdr / (vec3(1.0) + hdr * 0.45);
        }
        float ry = clamp(dir.y, 0.0, 1.0);
        return mix(uSkyHorizon * 0.9, uSkyTop, pow(ry, 0.45));
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float dist = length(cameraPosition - vWorldPos);
        float detailDamp = mix(1.0, 0.28, smoothstep(35.0, 320.0, dist));
        float shoreProximity=texture2D(uShore,p/uShoreWidth+0.5).r;
        float depthNoise=smoothstep(0.0,0.95,shoreProximity);
        detailDamp *= (0.5+0.68*uGust)*(1.0-0.42*depthNoise);
        float e = 0.16;
        float h0 = waveHeight(p, uTime);
        float hx = waveHeight(p + vec2(e, 0.0), uTime);
        float hz = waveHeight(p + vec2(0.0, e), uTime);
        vec3 N = normalize(vec3((h0 - hx) * 0.19 * detailDamp, 1.0, (h0 - hz) * 0.19 * detailDamp));

        // 随风错相的短波，远处逐渐滤掉细纹，避免水平条带。
        vec2 driftUv=vec2(dot(p,vec2(.85,.52)),dot(p,vec2(-.52,.85)));
        driftUv+=.31*vec2(sin(p.x*1.7+p.y*.61+uTime*.48),cos(p.y*1.4-p.x*.57+uTime*.61));
        vec2 capillary=vec2(sin(driftUv.x*7.2+driftUv.y*2.3+uTime*2.4+h0*6.),
          cos(driftUv.y*12.7+sin(driftUv.x*3.1+uTime)*1.6-uTime*3.6));
        capillary+=.47*vec2(cos(p.y*18.7+driftUv.x*8.3-uTime*2.7),sin(p.x*19.3-driftUv.y*5.1+uTime*3.));
        float fetchBand=1.-smoothstep(148.,211.,length(p-vec2(-34.,-106.)));
        float rippleAA=1.-smoothstep(.09,.46,length(fwidth(driftUv)));
        vec2 chop=sin(vec2(21.,13.)*driftUv+capillary*2.+vec2(3.7,-2.8)*uTime);
        N.xz+=fetchBand*detailDamp*(.022*rippleAA*chop+.016*capillary);
        N.xz+=capillary*(.022+.018*uGust)*detailDamp*(1.-smoothstep(18.,105.,dist));
        N=normalize(N);
        if (uRainStrength > 0.005) {
          vec2 tile = p * 1.7;
          vec2 cell=floor(tile);
          vec2 jitter=fract(sin(vec2(dot(cell,vec2(1.43,83.11)),dot(cell,vec2(29.13,5.18))))*8271.6);
          vec2 delta=fract(tile)-0.5-(jitter-0.5)*0.40;
          float cycle = fract(uTime * 1.6 + fract(sin(dot(floor(tile),vec2(46.7,87.1)))*2178.3));
          float ring = length(delta) - cycle * 0.28;
          float trailing=ring+.065;
          float waves=exp(-ring*ring*650.)-.46*exp(-trailing*trailing*900.);
          N.xz += delta * waves * (1.-cycle) * detailDamp * .44*uRainStrength;
          N = normalize(N);
        }
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 R = reflect(-V, N);

        float cosTheta = max(dot(N, V), 0.0);
        float fresnel = clamp(0.05 + 0.82 * pow(1.0 - cosTheta, 4.0), 0.05, 0.86);

        vec3 skyRefl = sampleSkyRefl(R);
        float daylight=smoothstep(-.04,.32,uSunDir.y);
        skyRefl=mix(skyRefl,uSkyHorizon*.72,daylight*(.18+.11*detailDamp));
        // Subtle green lakeside tree-canopy reflection band right near grazing horizon
        float treeBand = 1.0 - smoothstep(0.0, 0.11, max(R.y, 0.0));
        skyRefl = mix(skyRefl, vec3(0.09, 0.18, 0.15) * uBgIntensity, treeBand * 0.42);


        // 波纹扰动镜面方向，远处限制振幅，保留建筑轮廓。
        vec3 mirrorRay=reflect(-V,normalize(mix(vec3(0.,1.,0.),N,.29+.13*detailDamp+.21*fetchBand)));
        skyRefl=libraryReflection(skyRefl,vWorldPos-uLibraryBase,mirrorRay);
        float shallowMargin = smoothstep(0.48, 0.99, shoreProximity);
        float bed = sin(p.x*.69 + h0*1.5) * cos(p.y*.82 - h0*.7);
        // 浅水带中不均匀的泥沙和水草，随距离衰减，风浪只改变表面。
        float reedMask=smoothstep(-.38,.49,sin(p.x*.93+p.y*.45)+.68*cos(p.y*1.63-p.x*.32));
        vec3 bottomTint=mix(vec3(.107,.186,.116),vec3(.265,.254,.157),reedMask);
        vec3 bankTint=mix(uShallowColor,mix(vec3(.20,.245,.162),bottomTint,detailDamp),shallowMargin*.77);
        vec3 waterBody = mix(uDeepColor, bankTint, depthNoise*.94)
          * (.92 + h0*.10 + shallowMargin*bed*.12) * max(.28,uBgIntensity);
        // Subtle animated sunlit shallow-water caustic shimmer dancing beneath the surface (v22 #3!)
        float caust = pow(max(0.0, sin(p.x * 1.9 + uTime * 1.4) * cos(p.y * 2.1 - uTime * 1.2) + 0.35 * sin((p.x + p.y) * 3.2 + uTime * 2.1)), 3.0);
        waterBody += vec3(0.025, 0.048, 0.042) * caust * detailDamp * depthNoise * max(0.0, uSunDir.y) * uBgIntensity;

        // Broken pale ripples, confined to shallow edges rather than open water.
        float drift=sin(dot(p,vec2(.32,.13))+uTime*.64);
        float crest=smoothstep(.86,1.,sin(shoreProximity*32.+uTime*1.9+h0*3.+drift));
        float dusk=(1.-smoothstep(.02,.32,uSunDir.y))*smoothstep(-.08,.04,uSunDir.y);
        skyRefl=mix(skyRefl,uSunColor,dusk*.19*pow(max(0.,dot(R,uSunDir)),8.));
        float edge=smoothstep(0.62,0.92,shoreProximity)*smoothstep(-0.2,0.45,h0);
        // 岸边植被和驳岸遮住一部分散射天光，窄带随水纹变化，远处自动退化。
        float contact=smoothstep(.78,.99,shoreProximity+.018*bed)
          *(1.-smoothstep(18.,84.,dist));
        vec3 col = mix(waterBody*(1.-.21*contact), skyRefl, fresnel);
        // 岸边浅滩底色顺水线破碎，避开远处水面和天空反射。
        float silt=smoothstep(.32,.89,.5+.26*bed+.22*sin(dot(p,vec2(.82,-.63))+bed*3.));
        col=mix(col,vec3(.24,.225,.123)*uBgIntensity,.21*silt*contact*(1.-fresnel));
        // 林带倒影在浅水区随局部水纹破碎，向湖心衰减。
        float bankLight=.5+.5*sin(dot(p,vec2(.47,.66))+bed*2.3+drift*.45);
        col*=1.-contact*(.09+.085*bankLight);
        col+=vec3(.015,.022,.007)*uBgIntensity*contact*crest*(1.-fresnel);
        float shoreFade = 1.0 - smoothstep(37.0, 160.0, dist);
        // 水线反光沿岸破碎，次级波前在主波后散去。
        float echo=smoothstep(.91,1.,sin(shoreProximity*47.+uTime*1.6+h0*4.1+drift*.68));
        float glint=(crest*.155+echo*.07)*smoothstep(-.85,.3,bed+h0);
        col=mix(col,uSkyHorizon,clamp(glint*edge*detailDamp*uBgIntensity*shoreFade,0.0,.23));

        vec3 H = normalize(normalize(uSunDir) + V);
        float sparkle = smoothstep(0.02,0.17,uSunDir.y);
        float specSharp = pow(max(dot(N, H), 0.0), 420.0);
        float specGlint = pow(max(dot(N, H), 0.0), 110.0) * (0.55 + 0.45 * sin(p.x * 3.1 - uTime * 3.2) * cos(p.y * 2.9 + uTime * 2.7));
        float specBroad = pow(max(dot(N, H), 0.0), 32.0);
        col += sparkle * uSunColor * (specSharp * 2.1 + specGlint * 0.55 + specBroad * 0.16);

        // Exponential fog matching scene.fog (FogExp2)
        float fogF = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));

        gl_FragColor = vec4(col, 0.96);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const group = new THREE.Group();
  group.name = 'campus-water';

  for (const poly of waterPolys || []) {
    if (!poly.outer || poly.outer.length < 3) continue;
    try {
      const shape = new THREE.Shape();
      poly.outer.forEach(([x, z], i) => (i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)));
      for (const hole of poly.holes || []) {
        if (hole.length < 3) continue;
        const hp = new THREE.Path();
        hole.forEach(([x, z], i) => (i === 0 ? hp.moveTo(x, -z) : hp.lineTo(x, -z)));
        shape.holes.push(hp);
      }
      const geo = new THREE.ShapeGeometry(shape);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = waterY;
      group.add(mesh);
    } catch {
      // ignore degenerate polygon
    }
  }

  return {
    group,
    uniforms,
    update(dt, env) {
      uniforms.uTime.value += dt;
      if (env) {
        uniforms.uSunDir.value.copy(env.sunDir);
        uniforms.uLakeNight.value=env.nightFactor;
        uniforms.uGust.value=breeze(env.weather,uniforms.uTime.value);
        uniforms.uRainStrength.value=THREE.MathUtils.damp(uniforms.uRainStrength.value,
          env.weather==='rain'?1:0,env.weather==='rain'?2.6:1.3,Math.min(dt,.12));
        uniforms.uSunColor.value.copy(env.sunColor).multiplyScalar((1 - env.nightFactor * 0.94) *
          (env.weather === 'clear' || env.weather === 'after_rain' ? 1 : 0.15));
        uniforms.uSkyTop.value.copy(env.skyTop);
        uniforms.uSkyHorizon.value.copy(env.skyHorizon);
        uniforms.uFogColor.value.copy(env.fogColor);
        uniforms.uFogDensity.value = env.scene.fog?.density ?? 0.00058;
        uniforms.uBgIntensity.value = env.scene.backgroundIntensity ?? 0.95;
        uniforms.uHdriRotY.value = env.scene.backgroundRotation?.y ?? 0;
        if (env.activeHdriTex) {
          uniforms.uHdriMap.value = env.activeHdriTex;
          uniforms.uHasHdri.value = 1.0;
        }
      }
    },
  };
}
