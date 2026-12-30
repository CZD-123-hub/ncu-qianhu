import {alignShadow,daylightBalance} from './lighting.js';
import { sunVector } from './survey.js';
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { updateGroundEnvUniforms, GROUND_ENV_UNIFORMS } from './photoRealShader.js';

const HDRI_FILES = {
  day: './pbr/hdri/day_clear_1k.hdr',
  sunset: './pbr/hdri/sunset.hdr',
  overcast: './pbr/hdri/overcast.hdr',
  night: './pbr/hdri/night.hdr',
};

/**
 * Photorealistic Environment System powered by real Poly Haven CC0 photographic HDRI skies:
 * - Authentic photographic cloud-filled skies & physically based PMREM sky/ground reflections
 * - Texel-snapped tight player-following sun shadows (razor-sharp architectural & foliage shadows)
 * - Horizon-matched exponential atmospheric perspective + rain & starfield
 */
export class EnvironmentSystem {
  constructor(scene, renderer, quality) {
    this.scene = scene;
    this.renderer = renderer;
    this.quality = quality;
    this.timeHours = 10.2;
    this.weather = 'clear';
    this.season = 'summer'; // 'spring' | 'summer' | 'autumn' | 'winter'

    this.solarDirection=new THREE.Vector3();
    this.sunDir = new THREE.Vector3(0.55, 0.68, 0.48).normalize();
    this.sunColor = new THREE.Color('#fff4e2');
    this.skyTop = new THREE.Color('#2a63ad');
    this.skyHorizon = new THREE.Color('#c8ddf0');
    this.fogColor = new THREE.Color('#c4d8ea');
    this.fogNear = 240;
    this.fogFar = 1650;
    this.nightFactor = 0;

    this.emissiveMaterials = [];
    this.lampLightMeshes = [];
    this.lampPoolMaterials = [];
    this.parallaxUniforms = [];
    this.volumetricBeams = [];
    this.lampAnchors = [];
    this.nearLampLights = [];
    this._lampPoolTimer = 0;

    this.hdrLoader = new HDRLoader();
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();
    this.pmrem.compileCubemapShader();
    this.hdriCache = {};
    this.activeHdriKey = null;
    this.activeHdriTex = null;
    this._lastShadowSx = Infinity;
    this._lastShadowSz = Infinity;
    this._lastEnvX = Infinity;
    this._lastEnvZ = Infinity;
    this._lastEnvTime = -Infinity;
    this._localEnvRT = null;
    this.cubeRT = new THREE.WebGLCubeRenderTarget(128, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      type: THREE.HalfFloatType,
    });
    this.cubeCam = new THREE.CubeCamera(1.6, 420, this.cubeRT);
    this._shadowTimer = 0;

    this._initLights();
    this._initSunCorona();
    this._initCityHorizon();
    this._initStars();
    this._initRain();
    this._initCloudLayer();
    this._initAmbientParticles();
    this._initSplashPool();
  }

  // 1-Draw-Call 360° Nanchang Honggutan City Skyline (with iconic Twin Towers & twinkling night lights) + Misty Meiling Mountains!
  _initCityHorizon() {
    const W = 2048, H = 320;
    const dayC = document.createElement('canvas');
    dayC.width = W; dayC.height = H;
    const dctx = dayC.getContext('2d');
    const nightC = document.createElement('canvas');
    nightC.width = W; nightC.height = H;
    const nctx = nightC.getContext('2d');
    nctx.fillStyle = '#000000';
    nctx.fillRect(0, 0, W, H);

    // Deterministic RNG so skyline silhouettes stay consistent and architectural
    let seed = 360791;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    const baseLine = H - 34;

    // 三层连续山脊，共用一张环形背景。整周谐波保证首尾高度相等。
    for(let layer=0;layer<3;layer++){
      dctx.fillStyle=['rgba(174,189,201,.34)','rgba(144,163,174,.49)','rgba(96,130,125,.63)'][layer];
      dctx.beginPath();
      dctx.moveTo(0,H);
      for(let x=0;x<=W;x+=2){
        const a=x/W*Math.PI*2;
        const west=.64+.36*Math.cos(a-4.37);
        const profile=1+.22*Math.sin(4*a+layer)+.14*Math.cos(9*a-2*layer)
          +.06*Math.sin(23*a+layer)+.035*Math.cos(62*a+layer);
        dctx.lineTo(x,baseLine-west*(71-19*layer)*(profile+.024*Math.sin(131*a+layer)+.015*Math.sin(387*a)));
      }
      dctx.lineTo(W,H);
      dctx.closePath();
      dctx.fill();
    }

    // 3. Honggutan CBD & Jiulonghu modern high-rise residential & office skyline silhouettes (matching ref/wiki_1.jpg!)
    const drawTower = (cx, tw, th, shade, litDensity = 0.45) => {
      const x0 = Math.round(cx - tw * 0.5);
      const y0 = Math.round(baseLine - th);
      const g = dctx.createLinearGradient(x0, y0, x0, baseLine);
      g.addColorStop(0, `rgba(${shade[0]},${shade[1]},${shade[2]},0.92)`);
      g.addColorStop(1, `rgba(${shade[0] + 18},${shade[1] + 22},${shade[2] + 24},0.96)`);
      dctx.fillStyle = g;
      dctx.fillRect(x0, y0, tw, th + 34);
      // Subtle sunlit edge highlight & horizontal architectural floors
      dctx.fillStyle = 'rgba(226, 236, 248, 0.14)';
      dctx.fillRect(x0, y0, Math.max(1, Math.round(tw * 0.18)), th);
      // Twinkling warm/cool city apartment & office window lights in night emissive map!
      const cols = Math.max(2, Math.floor(tw / 4));
      const rows = Math.max(3, Math.floor(th / 5));
      for (let r = 1; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (rnd() > litDensity) continue;
          const warm = rnd() > 0.3;
          nctx.fillStyle = warm ? 'rgba(255, 212, 132, 0.92)' : 'rgba(190, 224, 255, 0.85)';
          nctx.fillRect(x0 + 2 + c * 4, y0 + 2 + r * 5, 2, 2);
        }
      }
      // Subtle red aviation beacon on tall towers
      if (th > 105) {
        nctx.fillStyle = '#ff4444';
        nctx.fillRect(cx - 2, y0 - 3, 4, 3);
      }
    };

    // Dense Honggutan CBD high-rise clusters (East/Northeast/Southeast arc, matching NCU Qianhu real geography!)
    for (let i = 0; i < 88; i++) {
      const u = (i / 88) * 0.66 + 0.01; // East / NE / SE urban skyline arc
      const cluster = 0.58 + 0.42 * Math.sin(u * Math.PI * 5.2);
      const cx = Math.round(u * W + (rnd() - 0.5) * 18);
      const tw = Math.round(11 + rnd() * 22);
      const th = Math.round((35 + rnd() * 66) * cluster);
      const tone = 108 + Math.round(rnd() * 32);
      drawTower(cx, tw, th, [tone, tone + 12, tone + 24], 0.35);
    }
    // Iconic Nanchang Honggutan Greenland Twin Towers (绿地双子塔 303m) rising proudly on the East skyline!
    drawTower(Math.round(W * 0.25), 13, 136, [125, 144, 159], 0.43);
    drawTower(Math.round(W * 0.264), 13, 136, [125, 144, 159], 0.43);

    // Lower scattered residential clusters on South/West urban fringe
    for (let i = 0; i < 24; i++) {
      const cx = Math.round((0.68 + rnd() * 0.3) * W);
      const tw = Math.round(10 + rnd() * 14);
      const th = Math.round(24 + rnd() * 34);
      drawTower(cx, tw, th, [122, 134, 148], 0.32);
    }

    // 树带遮住远楼底部，夜间同步遮挡窗灯。
    for(const ctx of [dctx,nctx]){
      ctx.fillStyle=ctx===dctx?'#49675a':'#000';
      ctx.beginPath();
      ctx.moveTo(0,H);
      for(let x=0;x<=W;x++){
        const a=x/W*Math.PI*2;
        ctx.lineTo(x,baseLine-18-5*Math.sin(14*a)-3*Math.cos(53*a)-2*Math.sin(178*a)-2*Math.cos(389*a));
      }
      ctx.lineTo(W,H);
      ctx.closePath();
      ctx.fill();
    }

    // Smooth atmospheric haze fade at very bottom into ground plane
    const groundFade = dctx.createLinearGradient(0, baseLine - 6, 0, H);
    groundFade.addColorStop(0, 'rgba(130, 148, 162, 0)');
    groundFade.addColorStop(1, 'rgba(130, 148, 162, 0.75)');
    dctx.fillStyle = groundFade;
    dctx.fillRect(0, baseLine - 6, W, H - baseLine + 6);

    const dayTex = new THREE.CanvasTexture(dayC);
    dayTex.colorSpace = THREE.SRGBColorSpace;
    dayTex.wrapS = THREE.RepeatWrapping;
    const nightTex = new THREE.CanvasTexture(nightC);
    nightTex.colorSpace = THREE.SRGBColorSpace;
    nightTex.wrapS = THREE.RepeatWrapping;

    const horizonMat = new THREE.MeshStandardMaterial({
      map: dayTex,
      emissive: new THREE.Color('#ffd996'),
      emissiveMap: nightTex,
      emissiveIntensity: 0,
      transparent: true,
      alphaTest: 0.04,
      side: THREE.BackSide,
      roughness: 0.95,
      metalness: 0.0,
      depthWrite: false,
      fog: false,
    });
    this.registerBuildingMaterial(horizonMat);
    this.cityHorizonMat = horizonMat;
    this.cityHorizon = new THREE.Mesh(new THREE.CylinderGeometry(880, 880, 210, 64, 1, true), horizonMat);
    this.cityHorizon.position.y = 84;
    this.cityHorizon.frustumCulled = false;
    this.cityHorizon.renderOrder = -1;
    this.scene.add(this.cityHorizon);
  }

  _initSunCorona() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(255, 252, 238, 0.98)');
    g.addColorStop(0.12, 'rgba(255, 232, 178, 0.76)');
    g.addColorStop(0.36, 'rgba(255, 198, 120, 0.24)');
    g.addColorStop(0.72, 'rgba(255, 174, 96, 0.05)');
    g.addColorStop(1.0, 'rgba(255, 160, 80, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.sunGlowMat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.sunGlow = new THREE.Sprite(this.sunGlowMat);
    this.sunGlow.scale.set(420, 420, 1);
    this.sunGlow.frustumCulled = false;
    this.scene.add(this.sunGlow);
  }

  async init() {
    await this._ensureHdri('day');
    this.apply();
  }

  _ensureHdri(key) {
    this.pendingHdri ??= new Map();
    if(!this.pendingHdri.has(key)){
      const request=this._loadHdri(key).finally(()=>this.pendingHdri.delete(key));
      this.pendingHdri.set(key,request);
    }
    return this.pendingHdri.get(key);
  }

  async _loadHdri(key) {
    if (this.hdriCache[key]) return this.hdriCache[key];
    const url = HDRI_FILES[key] || HDRI_FILES.day;
    let raw = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const first = import.meta.env.PROD && this.quality.id === "low" ? url.replace("./pbr/", "./mobile/pbr/") : url;
        raw = await this.hdrLoader.loadAsync(attempt === 0 ? first : url + "?r=" + attempt);
        break;
      } catch {
        if (attempt < 2) await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      }
    }
    if (!raw) {
      console.warn(`[Env] HDRI fallback sky used for ${key}`);
      const c = document.createElement('canvas');
      c.width = 64; c.height = 32;
      const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 0, 32);
      gr.addColorStop(0, key === 'night' ? '#0b1628' : '#5889c8');
      gr.addColorStop(0.55, key === 'night' ? '#172844' : '#b7d4ec');
      gr.addColorStop(1, key === 'night' ? '#111827' : '#8ea296');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 32);
      raw = new THREE.CanvasTexture(c);
      raw.colorSpace = THREE.SRGBColorSpace;
    }
    raw.mapping = THREE.EquirectangularReflectionMapping;
    const rt = this.pmrem.fromEquirectangular(raw);
    const entry = { bg: raw, env: rt.texture, rt };
    this.hdriCache[key] = entry;
    return entry;
  }

  _initLights() {
    this.hemi = new THREE.HemisphereLight('#b5d6f5', '#585c4e', 0.42);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#fff5e4', 2.45);
    this.sun.castShadow = this.quality.shadows;
    this.sun.shadow.mapSize.set(this.quality.shadowSize, this.quality.shadowSize);
    const d = this.quality.shadowRange;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 360;
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.032;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // 2nd Cascade Macro Architectural Sun (336m x 336m coverage): long dramatic campus-wide shadows across 168m at ~0ms/frame!
    this.macroSun = new THREE.DirectionalLight('#fff5e4', 1.1);
    this.macroSun.castShadow = this.quality.shadows && this.quality.id !== 'low';
    this.macroSun.shadow.mapSize.set(1024, 1024);
    const md = 168;
    this.macroSun.shadow.camera.left = -md;
    this.macroSun.shadow.camera.right = md;
    this.macroSun.shadow.camera.top = md;
    this.macroSun.shadow.camera.bottom = -md;
    this.macroSun.shadow.camera.near = 20;
    this.macroSun.shadow.camera.far = 520;
    this.macroSun.shadow.camera.updateProjectionMatrix();
    this.macroSun.shadow.bias = -0.00085;
    this.macroSun.shadow.normalBias = 0.085;
    this.scene.add(this.macroSun);
    this.scene.add(this.macroSun.target);
    this._lastMacroSx = 1e9;
    this._lastMacroSz = 1e9;

    // Bright cool-sky bounce light illuminating shadowed white stone facades (Library, Main Gate, academic halls) cleanly!
    this.fillLight = new THREE.DirectionalLight('#b4d4f8', 0.54);
    this.fillLight.position.set(85, 58, 55);
    this.scene.add(this.fillLight);

    // v34: 3-light zero-shadow dynamic near-player streetlamp PointLight pool (illuminates player, NPCs, trunks & pavers warmly under night lamps!)
    const lampCount = this.quality?.id === 'low' ? 1 : 3;
    for (let i = 0; i < lampCount; i++) {
      const pl = new THREE.PointLight('#ffbd66', 0, 24, 1.65);
      pl.castShadow = false;
      pl.position.set(0, -100, 0);
      this.scene.add(pl);
      this.nearLampLights.push(pl);
    }

    this.scene.fog = new THREE.FogExp2(this.fogColor.getHex(), 0.00068);
  }

  _initStars() {
    const N = 650;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(0.12 + Math.random() * 0.88);
      const r = 2100;
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph);
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.starsMat = new THREE.PointsMaterial({ color: '#e2ecff', size: 3.5, transparent: true, opacity: 0, fog: false });
    this.stars = new THREE.Points(geo, this.starsMat);
    this.stars.frustumCulled = false;
    this.scene.add(this.stars);
  }

  _initRain() {
    const count = this.quality.rainCount;
    const pos = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 58;
      const y = Math.random() * 28;
      const z = (Math.random() - 0.5) * 58;
      pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z;
      pos[i * 6 + 3] = x - 0.09; pos[i * 6 + 4] = y - 0.95; pos[i * 6 + 5] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({ color: '#dbeafe', transparent: true, opacity: 0.36 });
    this.rain = new THREE.LineSegments(geo, mat);
    this.rain.visible = false;
    this.rain.frustumCulled = false;
    this.scene.add(this.rain);
  }

  // 1-DC Curved Hemispherical Dual-Layer Volumetric Sky Cloud Dome + Optical Sun Lens Flare (v25 #1!)
  _initCloudLayer() {
    const makeCloudTex = (seedInit, puffs, rMin, rMax, ySquash) => {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 512, 512);
      let s = seedInit;
      const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      for (let i = 0; i < puffs; i++) {
        const cx = rnd() * 512, cy = rnd() * 512;
        const rx = rMin + rnd() * (rMax - rMin);
        const ry = rx * ySquash;
        for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
          const px = cx + ox, py = cy + oy;
          if (px + rx < 0 || px - rx > 512 || py + ry < 0 || py - ry > 512) continue;
          const g = ctx.createRadialGradient(px, py, 2, px, py, rx);
          g.addColorStop(0, `rgba(255,255,255,${(0.20 + rnd() * 0.14).toFixed(3)})`);
          g.addColorStop(0.55, `rgba(242,247,255,${(0.09 + rnd() * 0.06).toFixed(3)})`);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1, ySquash);
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    };
    this.cloudTex = makeCloudTex(319421, 36, 48, 96, 0.56);
    this.cloudTexHigh = makeCloudTex(781923, 28, 36, 78, 0.34);
    this.cloudUniforms = {
      uCloudLow: { value: this.cloudTex },
      uCloudHigh: { value: this.cloudTexHigh },
      uTime: { value: 0 },
      uSunDir: { value: this.sunDir.clone() },
      uSunColor: { value: this.sunColor.clone() },
      uAir: { value: new THREE.Vector3() },
      uSkyTint: { value: new THREE.Color('#ffffff') },
      uOpacity: { value: 0.52 },
    };
    this.cloudMat = new THREE.ShaderMaterial({
      uniforms: this.cloudUniforms,
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.BackSide,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          // 云穹半径大于手机与中档远裁面，固定在深度最远端，避免画面中心被切掉。
          gl_Position.z = gl_Position.w;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uCloudLow;
        uniform sampler2D uCloudHigh;
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uAir;
        uniform vec3 uSkyTint;
        uniform float uOpacity;
        varying vec3 vDir;
        void main() {
          float elev = max(vDir.y, 0.0);
          float horFade = smoothstep(0.0, 0.14, elev);
          if (horFade < 0.005) discard;
          // Project hemispherical ray onto curved dome sky plane (zero overhead stretching!)
          vec2 domeUv = vDir.xz / (elev + 0.32);
          float cLow = texture2D(uCloudLow, domeUv * 0.42 + vec2(uTime * 0.018, uTime * 0.009)).a;
          float cHigh = texture2D(uCloudHigh, domeUv * 0.68 - vec2(uTime * 0.008, -uTime * 0.013)).a;
          float dens = clamp(cLow * 0.85 + cHigh * 0.55, 0.0, 1.0);
          float sunAlign = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
          float silver = pow(sunAlign, 8.0) * 0.55 + pow(sunAlign, 36.0) * 0.65;
          vec3 col = uSkyTint * mix(0.84, 1.05, cLow) + uSunColor * silver * (0.45 + dens * 0.65);
          // 让摄影天空保留云纹，按视线仰角和太阳高度叠加蓝天、晚霞。
          float cloudAlpha=dens*horFade*uOpacity;
          float gradient=smoothstep(.03,.62,elev);
          vec3 haze=mix(vec3(.62,.78,.92),vec3(.12,.39,.78),gradient);
          float glow=uAir.y*(1.-smoothstep(.06,.54,elev))*(.45+.55*sunAlign);
          haze=mix(haze,vec3(1.,.53,.25),glow);
          float airAlpha=uAir.x*horFade*(.32+.34*glow)*(1.-.63*dens);
          float alpha=cloudAlpha+airAlpha*(1.-cloudAlpha);
          col=mix(haze,col,cloudAlpha/max(alpha,.0001));
          // 地平线暖散射随太阳方位减弱。保留摄影云纹，夜色在近地平线过渡到靛蓝。
          float veil=horFade*(.28*uAir.x+.68*uAir.z);
          vec3 air=mix(vec3(.46,.72,1.04),vec3(.035,.18,.56),smoothstep(.04,.48,elev));
          air=mix(air,vec3(1.24,.44,.14),glow*.89);
          air=mix(air,mix(vec3(.019,.045,.104),vec3(.001,.006,.027),smoothstep(.0,.46,elev)),uAir.z);
          float combined=alpha+veil*(1.-alpha);
          col=mix(air,col,alpha/max(combined,.0001));
          alpha=combined;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const domeGeo = new THREE.SphereGeometry(1480, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    this.cloudMesh = new THREE.Mesh(domeGeo, this.cloudMat);
    this.cloudMesh.frustumCulled = false;
    this.cloudMesh.renderOrder = -2;
    this.scene.add(this.cloudMesh);

    // Subtle soft optical solar lens-flare ghost ring (anamorphic horizontal streak + warm bokeh halo)
    const fc = document.createElement('canvas');
    fc.width = 256; fc.height = 256;
    const fctx = fc.getContext('2d');
    const rg = fctx.createRadialGradient(128, 128, 4, 128, 128, 120);
    rg.addColorStop(0, 'rgba(255,248,220,0.48)');
    rg.addColorStop(0.28, 'rgba(255,222,158,0.18)');
    rg.addColorStop(0.62, 'rgba(180,224,255,0.08)');
    rg.addColorStop(0.76, 'rgba(255,232,185,0.12)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    fctx.fillStyle = rg;
    fctx.fillRect(0, 0, 256, 256);
    // Delicate anamorphic horizontal optical streak
    const sg = fctx.createLinearGradient(0, 128, 256, 128);
    sg.addColorStop(0, 'rgba(255,240,200,0)');
    sg.addColorStop(0.5, 'rgba(255,244,214,0.34)');
    sg.addColorStop(1, 'rgba(255,240,200,0)');
    fctx.fillStyle = sg;
    fctx.fillRect(0, 120, 256, 16);
    const flareTex = new THREE.CanvasTexture(fc);
    flareTex.colorSpace = THREE.SRGBColorSpace;
    this.lensFlareMat = new THREE.SpriteMaterial({
      map: flareTex, color: '#fff3d6', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    });
    this.lensFlare = new THREE.Sprite(this.lensFlareMat);
    this.lensFlare.scale.set(420, 240, 1);
    this.lensFlare.frustumCulled = false;
    this.scene.add(this.lensFlare);
  }

  // 1-DC Drifting Seasonal Falling Leaves / Cherry Petals & Sunlit Golden Dust Motes (v22 #5 + #10!)
  _initAmbientParticles() {
    const N = this.quality?.id === 'low' ? 40 : 96;
    const geo = new THREE.PlaneGeometry(0.14, 0.09);
    this.ambientMat = new THREE.MeshBasicMaterial({
      color: '#ffffff', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false,
    });
    this.ambientInst = new THREE.InstancedMesh(geo, this.ambientMat, N);
    this.ambientInst.frustumCulled = false;
    this._ambientData = [];
    for (let i = 0; i < N; i++) {
      this._ambientData.push({
        ox: (Math.random() - 0.5) * 38,
        oy: 2.4 + Math.random() * 10.5,
        oz: (Math.random() - 0.5) * 38,
        fall: 0.42 + Math.random() * 0.55,
        drift: 0.55 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        isMote: i % 3 === 0,
      });
    }
    this._ambDum = new THREE.Object3D();
    this._ambTime = 0;
    this._applyAmbientSeasonColors();
    this.scene.add(this.ambientInst);
  }

  _applyAmbientSeasonColors() {
    if (!this.ambientInst) return;
    const palettes = {
      spring: ['#fbcfe8', '#f9a8d4', '#fdf2f8', '#86efac'], // Cherry petals & fresh spring leaves
      summer: ['#c89b32', '#65a30d', '#a3b154', '#fef08a'], // Sunlit camphor leaves & golden dust motes
      autumn: ['#eab308', '#d97706', '#c2410c', '#fde047'], // Iconic Qianhu golden ginkgo & russet metasequoia leaves!
      winter: ['#e2e8f0', '#cbd5e1', '#f8fafc', '#94a3b8'], // Crisp winter frost motes
    };
    const pal = palettes[this.season] || palettes.summer;
    const col = new THREE.Color();
    for (let i = 0; i < this._ambientData.length; i++) {
      const d = this._ambientData[i];
      col.set(d.isMote ? '#fff3c4' : pal[i % pal.length]);
      this.ambientInst.setColorAt(i, col);
    }
    if (this.ambientInst.instanceColor) this.ambientInst.instanceColor.needsUpdate = true;
  }

  // 1-DC Footstep Puddle Water-Splash Droplet Pool for rain & after_rain weather (v22 #4!)
  _initSplashPool() {
    const N = 36;
    const geo = new THREE.SphereGeometry(0.026, 5, 4);
    const mat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.72, depthWrite: false });
    this.splashInst = new THREE.InstancedMesh(geo, mat, N);
    this.splashInst.frustumCulled = false;
    this.splashInst.visible = false;
    this._splashes = Array.from({ length: N }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0 }));
    this._splashCursor = 0;
    this._splDum = new THREE.Object3D();
    this.scene.add(this.splashInst);
  }

  spawnFootSplash(pos, sprinting = false) {
    if (!this.splashInst || (this.weather !== 'rain' && this.weather !== 'after_rain')) return;
    const burst = sprinting ? 9 : 6;
    for (let i = 0; i < burst; i++) {
      const p = this._splashes[this._splashCursor];
      this._splashCursor = (this._splashCursor + 1) % this._splashes.length;
      const a = Math.random() * Math.PI * 2;
      const spd = (0.55 + Math.random() * 0.95) * (sprinting ? 1.35 : 1.0);
      p.x = pos.x + Math.cos(a) * 0.14;
      p.y = pos.y + 0.06;
      p.z = pos.z + Math.sin(a) * 0.14;
      p.vx = Math.cos(a) * spd;
      p.vy = (1.15 + Math.random() * 0.95) * (sprinting ? 1.25 : 1.0);
      p.vz = Math.sin(a) * spd;
      p.life = 0.28 + Math.random() * 0.16;
    }
    this.splashInst.visible = true;
  }

  setSeason(season) {
    if (!['spring', 'summer', 'autumn', 'winter'].includes(season)) return;
    this.season = season;
    this._applyAmbientSeasonColors();
    this.apply();
  }

  registerBuildingMaterial(mat) {
    if (mat?.userData) mat.userData.noAoClone = true;
    this.emissiveMaterials.push(mat);
  }
  registerLampMaterial(mat) {
    if (mat?.userData) mat.userData.noAoClone = true;
    this.lampLightMeshes.push(mat);
  }
  registerLampPoolMaterial(mat) {
    if (mat?.userData) mat.userData.noAoClone = true;
    mat.visible=mat.opacity>0;
    mat.forceSinglePass=true;
    this.lampPoolMaterials.push(mat);
  }
  registerParallaxMaterial(_mat, nightUniform) { this.parallaxUniforms.push(nightUniform); }
  registerVolumetricBeam(mat) {
    // 仅用于单层平面光束，背面无需额外一次透明绘制。
    mat.visible=mat.opacity>0;
    mat.forceSinglePass=true;
    this.volumetricBeams.push(mat);
  }
  registerLampAnchor(x, y, z) { this.lampAnchors.push([x, y, z]); }

  /**
   * Captures a local 128px 360° 3D environment cubemap at the player's current plaza (0.0ms/frame once baked!)
   * so glass curtain walls, wet granite puddles & metallic railings reflect REAL nearby buildings & trees!
   */
  captureLocalEnv(playerPos, isInterior = false, hideObj = null) {
    if (!this.renderer || !this.pmrem || isInterior || this.quality?.id === 'low') return;
    if (!this.activeHdriTex) return;
    const prevVis = hideObj ? hideObj.visible : true;
    const prevGlow = this.sunGlow ? this.sunGlow.visible : false;
    // Preserve pending shadowMap.needsUpdate so CubeCamera's 6 internal renders NEVER steal main shadow refresh!
    const prevShadowNeeds = this.renderer.shadowMap ? this.renderer.shadowMap.needsUpdate : false;
    if (this.renderer.shadowMap) this.renderer.shadowMap.needsUpdate = false;
    if (hideObj) hideObj.visible = false;
    if (this.sunGlow) this.sunGlow.visible = false;
    try {
      // 局部探针已包含世界方向，避免重复应用天空旋转或递归采样上一处反射。
      const sky=Object.values(this.hdriCache).find(entry=>entry.bg===this.activeHdriTex);
      if(sky){
        this.scene.environment=sky.env;
        this.scene.environmentRotation.y=this.scene.backgroundRotation.y;
      }
      this.cubeCam.position.set(playerPos.x, Math.max(2.6, playerPos.y + 2.4), playerPos.z);
      this.cubeCam.update(this.renderer, this.scene);
      const nextPMREM = this.pmrem.fromCubemap(this.cubeRT.texture);
      if (this._localEnvRT) this._localEnvRT.dispose();
      this._localEnvRT = nextPMREM;
      this.scene.environment = nextPMREM.texture;
      this.scene.environmentRotation.y=0;
      this.probeState={weather:this.weather,season:this.season,quality:this.quality.id,
        hour:this.timeHours,sky:this.activeHdriTex,night:this.nightFactor};
      this._lastEnvX = playerPos.x;
      this._lastEnvZ = playerPos.z;
      this._lastEnvTime = performance.now();
    } catch {
      // Fallback safely to global HDRI PMREM
    } finally {
      if (hideObj) hideObj.visible = prevVis;
      if (this.sunGlow) this.sunGlow.visible = prevGlow;
      if (this.renderer.shadowMap) this.renderer.shadowMap.needsUpdate = prevShadowNeeds;
    }
  }

  setQuality(quality) {
    this.quality = quality;
    this.sun.castShadow = quality.shadows;
    if (this.macroSun) {
      this.macroSun.castShadow = quality.shadows && quality.id !== 'low';
      if (this.macroSun.shadow.map) { this.macroSun.shadow.map.dispose(); this.macroSun.shadow.map = null; }
    }
    if (quality.shadows) {
      this.sun.shadow.mapSize.set(quality.shadowSize, quality.shadowSize);
      const d = quality.shadowRange;
      this.sun.shadow.camera.left = -d;
      this.sun.shadow.camera.right = d;
      this.sun.shadow.camera.top = d;
      this.sun.shadow.camera.bottom = -d;
      this.sun.shadow.camera.updateProjectionMatrix();
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }
    this.apply();
  }

  setTime(hours) {
    this.timeHours = ((hours % 24) + 24) % 24;
    this.apply();
  }

  setWeather(weather) {
    this.weather = weather;
    this.apply();
  }

  _pickHdriKey(night, dusk) {
    if (night > 0.48) return 'night';
    if (this.weather === 'overcast' || this.weather === 'rain') return 'overcast';
    if (dusk > 0.38) return 'sunset';
    return 'day';
  }

  _applyHdriEntry(entry, bgInt, envInt, rotY) {
    // 时钟每秒只推进十秒模拟时间。保留世界方向的局部反射，直到光照实质变化。
    const p=this.probeState;
    const keep=p&&this._localEnvRT&&this.quality.id!=='low'&&p.sky===entry.bg&&
      p.quality===this.quality.id&&p.weather===this.weather&&p.season===this.season&&
      Math.abs(p.hour-this.timeHours)<.20&&Math.abs(p.night-this.nightFactor)<.055;
    if(!keep)this._lastEnvX=Infinity;
    this.activeHdriTex = entry.bg;
    this.scene.background = entry.bg;
    this.scene.environment = keep?this._localEnvRT.texture:entry.env;
    this.scene.backgroundIntensity = bgInt;
    this.scene.environmentIntensity = envInt;
    if (this.scene.backgroundRotation) this.scene.backgroundRotation.y = rotY;
    if (this.scene.environmentRotation) this.scene.environmentRotation.y = keep?0:rotY;
  }

  apply() {
    const h = this.timeHours;
    const solar = sunVector(h, this.season);
    const elev = solar.y;
    this.solarDirection.copy(solar);
    const isNight = elev < -0.05;
    if (isNight) {
      this.sunDir.set(-solar.x, Math.max(0.32, -elev), -solar.z).normalize();
    } else {
      this.sunDir.set(solar.x, Math.max(0.075, elev), solar.z).normalize();
    }

    const dusk = Math.max(0, 1 - Math.abs(elev - 0.06) / 0.28);
    const golden = Math.max(0, 1 - Math.abs(elev - 0.36) / 0.34) * (1 - dusk * 0.5);
    const night = THREE.MathUtils.clamp((-elev + 0.04) / 0.26, 0, 1);
    this.nightFactor = night;
    const clearSky=this.weather==='clear'||this.weather==='after_rain';
    this.cloudUniforms?.uAir.value.set(clearSky?1-night:0,dusk,night);

    this.skyTop.set('#2866b6').lerp(new THREE.Color('#24529e'), golden * 0.6).lerp(new THREE.Color('#2a3660'), dusk * 0.85).lerp(new THREE.Color('#040a18'), night);
    this.skyHorizon.set('#c3e1fa').lerp(new THREE.Color('#e3ccb0'), golden * 0.62).lerp(new THREE.Color('#e69c6a'), dusk * 0.88).lerp(new THREE.Color('#0b1730'), night);
    this.sunColor.set('#fff0d4').lerp(new THREE.Color('#ffdda2'), golden * 0.78).lerp(new THREE.Color('#ff9448'), dusk).lerp(new THREE.Color('#95b7ec'), night);
    if (this.season === 'autumn' && night < 0.4) this.sunColor.lerp(new THREE.Color('#ffd08a'), 0.28);
    else if (this.season === 'winter' && night < 0.4) this.sunColor.lerp(new THREE.Color('#dceaff'), 0.25);
    else if (this.season === 'spring' && night < 0.4) this.sunColor.lerp(new THREE.Color('#fff4ea'), 0.18);

    // Rich sunlit architectural contrast by day + authentic deep velvety indigo night sky by night (v34)!
    const balance=daylightBalance(elev,night,this.weather);
    let sunInt=balance.sun,envInt=balance.environment*(1+dusk*.12);
    const hemiInt=balance.hemi;
    let bgInt=THREE.MathUtils.lerp(.97,.065,night);
    if (this.season === 'autumn' && this.weather === 'clear' && night < 0.3) {
      sunInt *= 1.12; envInt *= 1.10; bgInt *= 1.06;
    }
    // 晴天让远处建筑融入地平线，保留门前与树荫对比。
    let fogDensity = .00118 + dusk*.00038;
    let fogNear = 240, fogFar = this.quality.viewDist;

    if (this.weather === 'after_rain') {
      // Crisp sunlit post-rain Jiangnan air: fresh sky clarity + mirror stone puddles!
      envInt *= 1.06;
      fogDensity = 0.00076;
    } else if (this.weather === 'overcast') {
      this.skyHorizon.lerp(new THREE.Color('#b2bcc6').lerp(new THREE.Color('#182030'),night), 0.82);
      envInt *= .92; bgInt *= 0.82;
      fogDensity = 0.00152;
      fogNear = 120; fogFar = 850;
    } else if (this.weather === 'rain') {
      this.skyHorizon.lerp(new THREE.Color('#8593a2').lerp(new THREE.Color('#0f1624'),night), 0.88);
      envInt *= .78; bgInt *= 0.62;
      fogDensity = 0.0024;
      fogNear = 45; fogFar = 420;
    } else if (this.weather === 'fog') {
      this.skyHorizon.lerp(new THREE.Color('#d2dde6').lerp(new THREE.Color('#1a2538'),night), 0.9);
      envInt *= .86; bgInt *= 0.78;
      fogDensity = 0.0048;
      fogNear = 20; fogFar = 220;
    }

    // Low-angle, clear mornings retain a thin layer of haze over the lake.
    const morning = h < 12 && this.weather==='clear'
      ? (1-night)*(1-THREE.MathUtils.smoothstep(elev,0.025,0.38)) : 0;
    this.morningMist=morning;
    fogDensity += morning * 0.00068;
    this.fogColor.copy(this.skyHorizon).lerp(new THREE.Color('#e6dcd1'),morning*0.24);
    this.baseFogDensity=fogDensity;
    // Light direction must also change on mobile with shadow maps disabled.
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir,160);
    this.macroSun.position.copy(this.macroSun.target.position).addScaledVector(this.sunDir,240);
    this.sun.shadow.radius=balance.softness;
    this.macroSun.shadow.radius=balance.softness*.85;
    this.fogNear = fogNear;
    this.fogFar = fogFar;

    // Align photographic HDRI rotation to match sun azimuth
    const revision=this.skyRevision=(this.skyRevision??0)+1;
    const hdriKey = this._pickHdriKey(night, dusk);
    const rotY = Math.atan2(solar.x,solar.z) - 0.6;
    this.activeHdriKey = hdriKey;
    const cached = this.hdriCache[hdriKey];
    if (cached) {
      this._applyHdriEntry(cached, bgInt, envInt, rotY);
    } else {
      // Keep fallback cached HDRI while lazily loading requested time/weather HDRI
      if (this.hdriCache.day) this._applyHdriEntry(this.hdriCache.day, bgInt, envInt, rotY);
      this._ensureHdri(hdriKey).then((entry) => {
        if (this.skyRevision === revision) this._applyHdriEntry(entry, bgInt, envInt, rotY);
      }).catch(() => {});
    }

    const useMacro = Boolean(this.macroSun?.castShadow);
    this.sun.color.copy(this.sunColor);
    this.sun.intensity = useMacro ? sunInt * (1-balance.spread) : sunInt;
    if (this.macroSun) {
      this.macroSun.color.copy(this.sunColor);
      this.macroSun.intensity = useMacro ? sunInt * balance.spread : 0;
    }
    this.hemi.color.copy(this.skyTop).lerp(this.skyHorizon,clearSky ? .52 : .86);
    // 夜间天光与地面反弹光独立于天空背景，避免人物和路面一起陷入黑色。
    this.hemi.color.lerp(new THREE.Color('#89abdf'),night);
    // 雨后路面反弹光较弱，低角度阳光只在晴天给向下的表面带来暖色。
    const sunsetFill=clearSky?(1-night)*(1-THREE.MathUtils.smoothstep(elev,.06,.44)):0;
    this.hemi.groundColor.set(clearSky?'#988862':'#838475')
      .lerp(this.sunColor,.18*sunsetFill)
      .multiplyScalar(this.weather==='rain'?.72:this.weather==='after_rain'?.86:1)
      .lerp(new THREE.Color('#625965'),night);
    this.hemi.intensity = hemiInt;
    this.fillLight.intensity = balance.fill*(1+.085*(1-night)*(clearSky?1:.36));
    // 低角度的暖色反射更多来自地面，正午保持天光主导。
    const bounce=(1-night)*(clearSky?1:.32)*(1-THREE.MathUtils.smoothstep(solar.y,.14,.68));
    this.fillLight.position.set(-solar.x,.65-.23*bounce,-solar.z);
    this.fillLight.color.copy(this.hemi.color).lerp(this.skyHorizon,.22).lerp(this.hemi.groundColor,.21*bounce);

    this.scene.fog.color.copy(this.fogColor);
    this.scene.fog.density = fogDensity;

    this.starsMat.opacity = (this.weather === 'clear' || this.weather === 'after_rain') ? Math.max(0, (night - 0.3) * 1.4) : 0;
    if (this.sunGlow) {
      const sunVis = (this.weather === 'clear' || this.weather === 'after_rain') && night < 0.35;
      this.sunGlow.visible = sunVis;
      this.sunGlowMat.opacity = sunVis ? THREE.MathUtils.clamp((1 - night * 2.8) * (0.78 + dusk * 0.22), 0, 0.95) : 0;
      this.sunGlowMat.color.copy(this.sunColor);
    }
    this.rain.visible = this.weather === 'rain';

    // Drive weather-coherent ground wetness (ZERO illogical puddles in dry sunny weather!) & cloud shadow strength
    const targetWet = this.weather === 'rain' ? 1.0 : this.weather === 'after_rain' ? 0.85 : this.weather === 'overcast' ? 0.16 : this.weather === 'fog' ? 0.14 : 0.0;
    const dayFactor = Math.max(0, 1 - night * 1.8);
    const targetCloud = (this.weather === 'clear' || this.weather === 'after_rain') ? 0.17 * dayFactor : this.weather === 'overcast' ? 0.07 * dayFactor : 0.0;
    updateGroundEnvUniforms({ wetness: targetWet, cloudStrength: targetCloud });

    const lampStrength=THREE.MathUtils.smoothstep(night+dusk*.45,.14,.58)*
      THREE.MathUtils.clamp((night+dusk*.55)*1.35,0,1.5);
    for (const m of this.emissiveMaterials) m.emissiveIntensity = lampStrength * 1.48;
    for (const m of this.lampLightMeshes) m.emissiveIntensity = lampStrength * 3.35;
    // 白天完全透明的灯晕不提交绘制，黄昏随原曲线恢复。
    for(const m of this.lampPoolMaterials){
      m.opacity=THREE.MathUtils.clamp(lampStrength*.56,0,.70);
      m.visible=m.opacity>0;
    }
    if (lampStrength <= 0.01 && this.nearLampLights?.length) {
      for (const pl of this.nearLampLights) pl.intensity = 0;
    }
    for (const u of this.parallaxUniforms) u.value = THREE.MathUtils.clamp(night + dusk * 0.45, 0, 1);
    const beamOp = (this.weather === 'clear' || this.weather === 'after_rain') ? Math.max(0, (golden * 0.85 + dusk * 0.95) * (1 - night * 2.5)) : 0;
    for (const bm of this.volumetricBeams) {
      bm.opacity = beamOp * 0.13;
      bm.visible=bm.opacity>0;
      bm.color.copy(this.sunColor);
    }
    this._lastShadowSx = 1e9;
    this._lastMacroSx = 1e9;
    if (this.renderer?.shadowMap) this.renderer.shadowMap.needsUpdate = true;
  }

  update(dt, playerPos, isInterior = false, avatarRoot = null) {
    if (!isInterior) GROUND_ENV_UNIFORMS.uCloudTime.value += dt * 0.055;
    if (this.cityHorizon) {
      this.cityHorizon.visible = !isInterior;
      if (!isInterior) {
        this.cityHorizon.position.set(playerPos.x, 84, playerPos.z);
        // Tint skyline smoothly with time-of-day sky horizon (golden amber at sunset, deep indigo silhouette at night!)
        this.cityHorizonMat.color.copy(this.skyHorizon).lerp(new THREE.Color('#ffffff'), 0.35);
      }
    }
    if (this.cloudMesh && this.cloudUniforms) {
      this.cloudMesh.visible = !isInterior && this.weather !== 'fog';
      if(!isInterior)this.cloudMesh.position.set(playerPos.x, playerPos.y, playerPos.z);
      this.cloudUniforms.uTime.value = GROUND_ENV_UNIFORMS.uCloudTime.value;
      this.cloudUniforms.uSunDir.value.copy(this.solarDirection);
      this.cloudUniforms.uSunColor.value.copy(this.sunColor);
      this.cloudUniforms.uSkyTint.value.copy(this.sunColor).lerp(new THREE.Color('#f4f8ff'), 0.58).lerp(new THREE.Color('#1c3056'), this.nightFactor * 0.88);
      this.cloudUniforms.uOpacity.value = (this.weather === 'clear' || this.weather === 'after_rain')
        ? (0.56 * (1 - this.nightFactor * 0.86))
        : (0.34 * (1 - this.nightFactor * 0.72));
    }
    if (this.lensFlare) {
      const flareVis = !isInterior && (this.weather === 'clear' || this.weather === 'after_rain') && this.nightFactor < 0.35 && this.sunDir.y > 0.14;
      this.lensFlare.visible = flareVis;
      if (flareVis) {
        this.lensFlare.position.copy(playerPos).addScaledVector(this.sunDir, 1180);
        this.lensFlareMat.color.copy(this.sunColor);
        this.lensFlareMat.opacity = THREE.MathUtils.clamp((1 - this.nightFactor * 2.8) * 0.42, 0, 0.48);
      }
    }
    if (this.ambientInst) {
      const showAmb = !isInterior && this.weather !== 'rain' && this.nightFactor < 0.65;
      this.ambientInst.visible = showAmb;
      if (showAmb) {
        this._ambTime += dt;
        const speedMult = this.season === 'autumn' ? 1.35 : 1.0;
        for (let i = 0; i < this._ambientData.length; i++) {
          const d = this._ambientData[i];
          d.oy -= d.fall * speedMult * dt;
          if (d.oy < 2.2) d.oy = 12.6;
          const t = this._ambTime * d.drift + d.phase;
          const x = playerPos.x + d.ox + Math.sin(t) * 1.6;
          const y = playerPos.y + d.oy;
          const z = playerPos.z + d.oz + Math.cos(t * 0.85) * 1.4;
          this._ambDum.position.set(x, y, z);
          this._ambDum.rotation.set(t * 1.7, t * 1.2, Math.sin(t) * 0.9);
          const sc = d.isMote ? 0.36 : (this.season === 'autumn' ? 1.22 : 0.95);
          this._ambDum.scale.setScalar(sc);
          this._ambDum.updateMatrix();
          this.ambientInst.setMatrixAt(i, this._ambDum.matrix);
        }
        this.ambientInst.instanceMatrix.needsUpdate = true;
      }
    }
    if (this.splashInst && this.splashInst.visible) {
      let alive = 0;
      for (let i = 0; i < this._splashes.length; i++) {
        const p = this._splashes[i];
        if (p.life > 0) {
          p.life -= dt;
          p.vy -= 9.2 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          this._splDum.position.set(p.x, p.y, p.z);
          this._splDum.scale.setScalar(Math.max(0.01, p.life * 3.2));
          alive++;
        } else {
          this._splDum.position.set(0, -99, 0);
          this._splDum.scale.setScalar(0.001);
        }
        this._splDum.updateMatrix();
        this.splashInst.setMatrixAt(i, this._splDum.matrix);
      }
      this.splashInst.instanceMatrix.needsUpdate = true;
      if (alive === 0) this.splashInst.visible = false;
    }
    this.stars.position.copy(playerPos);
    if (this.sunGlow) {
      this.sunGlow.visible = !isInterior && (this.weather === 'clear' || this.weather === 'after_rain') && this.nightFactor < 0.35;
      if (this.sunGlow.visible) {
        this.sunGlow.position.set(
          playerPos.x + this.sunDir.x * 1350,
          playerPos.y + this.sunDir.y * 1350,
          playerPos.z + this.sunDir.z * 1350,
        );
      }
    }

    // Keep fog strongest close to the water, and clear it gradually at height.
    this.scene.fog.density=this.baseFogDensity - this.morningMist*0.00058*
      THREE.MathUtils.smoothstep(playerPos.y,4,36);
    // On-demand walking-scale 2.3cm near shadow frustum FIRST (always runs BEFORE CubeCamera capture!)
    if (this.sun.castShadow && !isInterior) {
      if (Math.hypot(playerPos.x-this._lastShadowSx,playerPos.z-this._lastShadowSz)>=8) {
        this._lastShadowSx=playerPos.x;
        this._lastShadowSz=playerPos.z;
        alignShadow(this.sun,playerPos,this.sunDir,160);
        if (this.macroSun?.castShadow && Math.hypot(playerPos.x-this._lastMacroSx,playerPos.z-this._lastMacroSz)>=24) {
          this._lastMacroSx=playerPos.x;
          this._lastMacroSz=playerPos.z;
          alignShadow(this.macroSun,playerPos,this.sunDir,240);
        }
        this.renderer.shadowMap.needsUpdate = true;
      }
    }

    // On-demand local 3D reflection probe capture whenever visitor teleports or walks >= 50m!
    if (!isInterior && this.quality?.id !== 'low') {
      const now = performance.now();
      const envMoved = Math.hypot(playerPos.x - this._lastEnvX, playerPos.z - this._lastEnvZ);
      // 大幅传送立即刷新，步行需同时满足距离和时间阈值，静止时复用探针。
      if (envMoved >= 100 || (envMoved >= 50 && now-this._lastEnvTime >= 400)) {
        this.captureLocalEnv(playerPos, isInterior, avatarRoot);
      }
    }

    if (this.rain.visible && !isInterior) {
      this.rain.position.set(playerPos.x, playerPos.y, playerPos.z);
      const pos = this.rain.geometry.attributes.position;
      const arr = pos.array;
      const fall = 28 * dt;
      for (let i = 0; i < arr.length; i += 6) {
        arr[i + 1] -= fall;
        arr[i + 4] -= fall;
        if (arr[i + 1] < -2) {
          const ny = 24 + Math.random() * 6;
          arr[i + 1] = ny;
          arr[i + 4] = ny - 0.95;
        }
      }
      pos.needsUpdate = true;
    } else if (isInterior) {
      this.rain.visible = false;
      for (const pl of this.nearLampLights) pl.intensity = 0;
    } else {
      this.rain.visible = this.weather === 'rain';
    }

    // v34: Snap reusable zero-shadow warm PointLights to the 3 closest campus streetlamps around player at dusk/night!
    if (!isInterior && this.nearLampLights.length && this.lampAnchors.length) {
      const activeGlow = this.nightFactor > 0.14;
      if (!activeGlow) {
        for (const pl of this.nearLampLights) pl.intensity = 0;
      } else {
        this._lampPoolTimer -= dt;
        if (this._lampPoolTimer <= 0) {
          this._lampPoolTimer = 0.20;
          let b0 = null, b1 = null, b2 = null;
          let d0 = 1400, d1 = 1400, d2 = 1400;
          const px = playerPos.x, pz = playerPos.z;
          for (let i = 0; i < this.lampAnchors.length; i++) {
            const a = this.lampAnchors[i];
            const dx = a[0] - px, dz = a[2] - pz;
            const d2sq = dx * dx + dz * dz;
            if (d2sq < d0) {
              d2 = d1; b2 = b1;
              d1 = d0; b1 = b0;
              d0 = d2sq; b0 = a;
            } else if (d2sq < d1) {
              d2 = d1; b2 = b1;
              d1 = d2sq; b1 = a;
            } else if (d2sq < d2) {
              d2 = d2sq; b2 = a;
            }
          }
          const picks = [b0, b1, b2];
          for (let k = 0; k < this.nearLampLights.length; k++) {
            const pl = this.nearLampLights[k];
            const pk = picks[k];
            if (pk) {
              pl.position.set(pk[0], pk[1] + 5.1, pk[2]);
              pl.intensity = THREE.MathUtils.clamp(this.nightFactor * 18.0, 0, 18.5);
            } else {
              pl.intensity = 0;
            }
          }
        }
      }
    }
  }
}
