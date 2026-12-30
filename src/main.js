import {walkingShadows} from './walkingShadows.js';
import {courts} from './teachingPlan.js';
import {teachingCourt,teachingFinishes} from './teachingCourt.js';
import {startGraphics,showStartupError} from './graphicsBoot.js';
import {createMeadow} from './meadow.js';
import {rainGear} from './rainGear.js';
import {renderRoom} from './roomLight.js';
import {fitSurfaceUV} from './surfaceFinish.js';
import {targetExposure,adaptExposure} from './lighting.js';
import {commute} from './routines.js';
import {doorViews} from './doorViews.js';
import {windowViews} from './windowViews.js';
import {roomActivities} from './roomActivities.js';
import { createPassages } from './passages.js';
import { buildShoreDetails } from './shoreDetails.js';
import { walks, alignAxisRoads } from './campusAxis.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import './style.css';
import { detectQuality, QUALITY_PRESETS, LANDMARKS, INTERIORS_META, CAM_PRESETS } from './config.js';
import { createTextureLibrary } from './textures.js';
import { prepareSports } from './outdoorCourts.js';
import { CampusTerrain } from './terrain.js';
import { buildCampusWater, setWaterReflectorsEnabled, updateWaterReflectors } from './water.js';
import { EnvironmentSystem } from './environment.js';
import { PhysicsWorld } from './physics.js';
import { buildCampusWorld } from './worldBuilder.js';
import { buildCampusLandmarks } from './landmarks.js';
import { CustomModelManager } from './modelLoader.js';
import { PropLibrary } from './propLibrary.js';
import { buildCampusLife } from './campusLife.js';
import { CampusAudio } from './audio.js';
import { InteriorManager } from './interiors.js';
import { PlayerController } from './player.js';
import { UIManager } from './ui.js';
import { CharacterSystem } from './characters.js';
import { staticViewFilter,batchStaticContainer, DistanceCuller, assignDetailRanges } from './perfOptimizer.js';
import { bakeArchitecturalVertexAO } from './aoBaker.js';
import { installPhotorealAtmosphereShader } from './photoRealShader.js';
import { PerfMonitor, integratedGraphics, pixelBudget } from './perfHud.js';
import { PerformanceBoost } from './perfBoost.js';

const SPLASH_TIPS_DESKTOP = [
  '沿正门旁的棕榈步道，走向树人广场',
  '按 M 打开地图，选择想去的地方',
  '靠近长椅按 R 坐下，静看湖边光影',
  '按 P 拍照，留住此刻的前湖',
];
const SPLASH_TIPS_MOBILE = [
  SPLASH_TIPS_DESKTOP[0], '轻触地图，选择想去的地方',
  '左手控制行走，右手滑动环顾四周', '切换到黄昏，看看润溪湖的晚霞',
];
let splashTipTimer = null;
function startSplashTips() {
  const tipEl = document.getElementById('loading-tip');
  if (!tipEl || splashTipTimer) return;
  const isCompactTouch = window.matchMedia?.('(max-width: 720px), (hover: none) and (pointer: coarse)').matches;
  const tips = isCompactTouch ? SPLASH_TIPS_MOBILE : SPLASH_TIPS_DESKTOP;
  let idx = 0;
  splashTipTimer = setInterval(() => {
    if (!document.getElementById('loading-screen')) {
      stopSplashTips();
      return;
    }
    idx = (idx + 1) % tips.length;
    tipEl.classList.add('is-swapping');
    setTimeout(() => {
      tipEl.textContent = tips[idx];
      tipEl.classList.remove('is-swapping');
    }, 280);
  }, 2800);
}
function stopSplashTips() {
  if (splashTipTimer) {
    clearInterval(splashTipTimer);
    splashTipTimer = null;
  }
}

const setProgress = (pct, msg) => {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const bar = document.getElementById('loading-bar');
  const txt = document.getElementById('loading-text');
  const pctEl = document.getElementById('loading-pct');
  if (bar) bar.style.width = `${clamped}%`;
  const stages = {8:'准备校园',22:'载入天空与人物',48:'铺展湖岸与草木',68:'绘制校园建筑',84:'点亮校园地标'};
  if (txt) txt.textContent = stages[clamped] || msg;
  if (pctEl) pctEl.textContent = clamped < 10 ? `0${clamped}` : String(clamped);
};

async function fadeTransition(fn) {
  const curtain = document.getElementById('fade-curtain');
  curtain.classList.add('active');
  await new Promise((r) => setTimeout(r, 220));
  fn();
  await new Promise((r) => setTimeout(r, 70));
  curtain.classList.remove('active');
}

async function boot() {
  startSplashTips();
  const params = new URLSearchParams(window.location.search);
  if (params.get('previewSplash') === '1') {
    setProgress(68, '正在构建前湖图书馆、润溪湖与实景校园建筑…');
    return;
  }
  installPhotorealAtmosphereShader();
  const qParam = params.get('quality');
  let quality = (qParam && QUALITY_PRESETS[qParam]) ? QUALITY_PRESETS[qParam] : detectQuality();
  const cleanMode = params.get('clean') === '1' || params.get('hideui') === '1' || params.get('noui') === '1';
  const aoParam = params.get('ao');
  let aoEnabled = aoParam === '1' ? true : aoParam === '0' ? false : quality.id === 'high';

  setProgress(8, '初始化 AgX 电影级渲染管线…');
  // MSAA 在取得显卡信息前就必须决定。大窗口自动模式避免额外多采样，手动档位不变。
  const auto=!Object.hasOwn(QUALITY_PRESETS,qParam);
  const bootQuality=auto&&window.innerWidth*window.innerHeight>2000000?
    {...quality,antialias:false}:quality;
  const {canvas,renderer,fallback}=await startGraphics(document.getElementById('game-canvas'),bootQuality,
    message=>setProgress(9,message));
  const integrated=integratedGraphics(renderer.getContext());
  // 核显优先保留原生像素、日影和水面反射，完整后处理可用 post=1 或手动打开 AO。
  const direct=params.get('post')==='0'||(integrated&&params.get('post')!=='1');
  if(direct&&aoParam!=='1')aoEnabled=false;
  if(fallback||(auto&&integrated)){
    quality=QUALITY_PRESETS.low;
    aoEnabled=!fallback&&aoParam==='1';
  }
  // 一张静态日照深度图。移动端、兼容启动及显式关闭保留原有无阴影路径。
  const cachedSun=!fallback&&params.get('sun')!=='0'&&window.innerWidth>=900&&
    !/Mobile|Android|iPad/i.test(navigator.userAgent)&&renderer.capabilities.maxTextureSize>=4096;
  function lightPreset(q){
    return cachedSun&&q.id==='low'?{...q,shadows:true,shadowSize:1536,shadowRange:42}:q;
  }
  quality=lightPreset(quality);
  const initialDpr=preset=>Math.min(window.devicePixelRatio||1,preset.dpr,
    preset.id==='low'?pixelBudget(window.innerWidth,window.innerHeight):Infinity);
  renderer.setPixelRatio(initialDpr(quality));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.07;
  renderer.shadowMap.enabled = quality.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // On-demand shadow map updates eliminate redundant full-scene shadow re-renders when panning camera!
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  // 55° architectural lens: natural monumentality & realistic proportions (zero fisheye distortion)
  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.25, quality.viewDist + 180);

  // Lazily create Desktop Half-Res N8AO + HDR Bloom + AgX + SMAA EffectComposer ONLY when High tier or N8AO toggle is active!
  // Zero extra bundle download or GPU overhead on mobile low/medium tiers.
  let composer = null;
  let composerLoading = false;
  let n8aoPass = null;
  let beautyPass = null;
  let bloomPass = null;
  let filmicPass = null;
  const ensureComposerAsync = () => {
    if (composer || composerLoading) return;
    composerLoading = true;
    Promise.all([
      import('n8ao').catch(() => null),
      import('three/examples/jsm/postprocessing/SMAAPass.js').catch(() => null),
    ]).then(([n8Mod, smaaMod]) => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const dpr = renderer.getPixelRatio();
      const hasN8 = Boolean(n8Mod?.N8AOPass);
      const rt = new THREE.WebGLRenderTarget(W, H, {
        type: THREE.HalfFloatType,
        samples: hasN8 ? 0 : (renderer.capabilities.isWebGL2 ? 4 : 0),
      });
      const comp = new EffectComposer(renderer, rt);
      comp.setPixelRatio(dpr);
      comp.setSize(W, H);

      // N8AO 自带场景渲染。关闭遮蔽时必须保留普通颜色通道。
      beautyPass = new RenderPass(scene, camera);
      comp.addPass(beautyPass);
      if (hasN8) {
        try {
          // N8AOPass replaces RenderPass, rendering beauty + half-res denoised sky-tinted AO in one pass!
          n8aoPass = new n8Mod.N8AOPass(scene, camera, W, H);
          n8aoPass.configuration.gammaCorrection = false;
          n8aoPass.configuration.halfRes = true;
          n8aoPass.configuration.aoRadius = 1.15;
          n8aoPass.configuration.distanceFalloff = 0.85;
          n8aoPass.configuration.intensity = 1.45;
          n8aoPass.configuration.aoSamples = 8;
          n8aoPass.configuration.denoiseSamples = 4;
          n8aoPass.configuration.color = new THREE.Color('#0c1628');
          comp.addPass(n8aoPass);
        } catch (err) {
          console.warn('[N8AO] Fallback to RenderPass:', err.message);
          n8aoPass = null;
        }
      }

      bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.15, 0.36, 1.08);
      // 半浮点异常高光不能进入多级辉光卷积，否则一个坏像素可能影响整帧。
      const bright=bloomPass.materialHighPassFilter;
      bright.fragmentShader=bright.fragmentShader.replace('float v = luminance( texel.xyz );',
        'if(any(isnan(texel)) || any(isinf(texel))) texel=vec4(0.); texel.rgb=clamp(texel.rgb,0.,32.); float v=luminance(texel.xyz);');
      comp.addPass(bloomPass);
      comp.addPass(new OutputPass());

      if (smaaMod?.SMAAPass) {
        const smaaPass = new smaaMod.SMAAPass(Math.round(W * dpr), Math.round(H * dpr));
        comp.addPass(smaaPass);
      }

      filmicPass = new ShaderPass({
        uniforms: {
          tDiffuse: { value: null },
          uNight: { value: 0.0 },
          uDusk: { value: 0.0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D tDiffuse;
          uniform float uNight;
          uniform float uDusk;
          varying vec2 vUv;
          void main() {
            vec4 texel = texture2D(tDiffuse, vUv);
            vec3 col = clamp(texel.rgb, 0.0, 1.0);
            vec2 cUv = vUv * 2.0 - 1.0;
            float vig = 1.0 - smoothstep(0.58, 1.52, dot(cUv, cUv)) * mix(0.08, 0.15, uNight);
            col *= vig;
            float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
            gl_FragColor = vec4(clamp(col + dither, 0.0, 1.0), texel.a);
          }
        `,
      });
      comp.addPass(filmicPass);
      composer = comp;
      composerLoading = false;
    }).catch(() => {
      composerLoading = false;
    });
  };

  setProgress(22, '加载实拍 HDRI 天空、摄影扫描 3D 植被与骨骼人物资产…');
  const terrain = new CampusTerrain();
  const env = new EnvironmentSystem(scene, renderer, quality);
  const propLib = new PropLibrary();
  const characters = new CharacterSystem();
  const [worldRes, textures] = await Promise.all([
    fetch('./world/world.json'),
    createTextureLibrary(renderer, quality),
    terrain.load('./world/'),
    env.init(),
    propLib.preloadExterior(quality),
    characters.load().catch((e) => console.warn('[Characters]', e.message)),
  ]);
  const world = await worldRes.json();
  world.roads = alignAxisRoads(world.roads);
  // 五号门改为可穿行门廊。两座桥头简模已由 landmarks 的岗亭和碰撞替代，避免立面重叠。
  world.buildings = world.buildings.filter(b =>
    !(b.kind === 'gate' && (/^(west|east) bridge gatehouse$/.test(b.note)||b.note==='monumental south campus gate')));

  const landmarks = LANDMARKS.map((lm) => {
    const ov = (world.landmarks || []).find((w) => w.id === lm.id);
    return ov ? { ...lm, ...ov } : lm;
  });

  terrain.carveWaterPolygons(world.water);
  // Level the grand East-West Century Plaza ceremonial boulevard between Library and Peace Plaza
  terrain.addFlatPad(25, -281, 228, 51, 16, 2.35);
  // Keep terrain mesh vertices below the full width of the raised entrance walk.
  const entranceWalk=walks.find(w=>w.id==="causeway");
  terrain.addFlatPad(entranceWalk.x, entranceWalk.z, entranceWalk.rx+3, entranceWalk.rz+5, 12, 2.35);
  for (const lm of landmarks) {
    if (lm.pad) terrain.addFlatPad(lm.x, lm.z, lm.pad[0], lm.pad[1], 24, lm.pad[2] ?? null);
  }
  // 篮球场与南北两座体育地标使用同一基面，外扩覆盖地形网格，避免草地穿出。
  // 嘉言路两幅车道在过街线附近使用相同标高，避免交叉口两侧悬空。
  terrain.addFlatPad(-488,745,29,24,23,2.95);
  terrain.addFlatPad(1080,-536,29,81,15,2.4);
  terrain.addFlatPad(1045,-653,77,74,24,2.4);
  // 交流中心两座塔、附楼和圆厅共用基面，避免地势差造成楼体接缝。
  terrain.addFlatPad(-369,381,89,42,12);
  terrain.addFlatPad(494,-917.5,17,24,9);
  terrain.addFlatPad(326,-1045,29,19,9);
  for(const p of courts)terrain.addFlatPad(p.x,p.z+6,p.width/2+5,24,6);
  const zq = landmarks.find((l) => l.id === 'zhengqi_plaza');
  if (zq) terrain.addSunkenPlaza(zq.x, zq.z, 92, 5.5);

  setProgress(48, '构建摄影级地表、石砌湖岸与 3D 风吹草坪…');
  const physics = new PhysicsWorld();
  await physics.init(terrain);

  const exteriorRoot = new THREE.Group();
  exteriorRoot.name = 'exterior-root';
  scene.add(exteriorRoot);

  world.sportsZones=prepareSports(terrain,world.fields);
  const terrainMesh = await terrain.buildMesh(textures, renderer, quality);
  exteriorRoot.add(terrainMesh);

  const library=landmarks.find(l=>l.id==='library');
  const libraryBase=library && new THREE.Vector3(library.x,terrain.getHeight(library.x,library.z),library.z);
  const water = buildCampusWater(world.water, 0.0,libraryBase);
  exteriorRoot.add(water.group);

  setProgress(68, '生成全校 3D 建筑群、柏油大道与写实香樟林…');
  const worldBuilt = buildCampusWorld({ world, terrain, textures, env, physics, quality, landmarks, propLib });
  water.uniforms.uCanopy.value=worldBuilt.canopy;
  exteriorRoot.add(worldBuilt.root);
  teachingCourt(exteriorRoot,terrain,textures,worldBuilt.leafTexture);

  const grassField = terrain.buildGrassField(world, quality.grassCount);
  exteriorRoot.add(grassField.group);

  setProgress(84, '精雕核心中轴地标与 AI 真模型 (.glb) 槽位…');
  const modelManager = new CustomModelManager();
  await modelManager.loadManifest();
  const landmarkGroup = buildCampusLandmarks({ landmarks, terrain, textures, env, physics, modelManager, propLib, quality });
  setWaterReflectorsEnabled(quality.id !== 'low');
  exteriorRoot.add(landmarkGroup.root);
  const meadow=createMeadow(terrain,world,modelManager.loader,quality.id==='low');
  exteriorRoot.add(meadow.group);
  const schoolMaterials=teachingFinishes(textures);
  for(const slot of worldBuilt.coreSlots){
    modelManager.registerSlot(slot.landmark.id,{...slot,finishes:{Room:landmarkGroup.roomFinish,...schoolMaterials}});
  }
  await modelManager.applyAllEnabled();
  const shoreDetails = buildShoreDetails(world.water,terrain,quality,textures.graniteWall,worldBuilt.leafTexture);
  exteriorRoot.add(shoreDetails.root);

  const campusLife = buildCampusLife({ world, terrain, textures, env, propLib, physics, quality, characters });
  exteriorRoot.add(campusLife.root);

  // Bake zero-runtime-cost geometric architectural vertex AO (corners, plinths, stairs, soffits) BEFORE static batching!
  bakeArchitecturalVertexAO(landmarkGroup.root);
  // 大墙面在遮蔽烘焙时会重新细分，须等几何定型后、合批前再铺贴。
  landmarkGroup.root.traverse(mesh=>{
    const kind=mesh.material?.userData?.metricFinish;
    if(kind)fitSurfaceUV(mesh,kind);
  });

  // Batch static landmark & campus-life geometry by material (slashes ~650 draw calls -> ~65!)
  batchStaticContainer(landmarkGroup.root,quality.id==='low');
  batchStaticContainer(campusLife.root,quality.id==='low');
  assignDetailRanges(landmarkGroup.root, quality);
  assignDetailRanges(campusLife.root, quality);

  const audio = new CampusAudio();
  const btnAudio = document.getElementById('btn-audio');
  if (btnAudio) {
    btnAudio.onclick = () => {
      const on = audio.toggle();
      btnAudio.textContent = on ? '🔊' : '🔇';
    };
  }

  // Spawn lively animated campus pedestrians & dynamic avenue cyclists!
  physics.syncWorld();
  characters.spawnPedestrians(exteriorRoot, terrain, quality, world.roads || [],physics);

  const culler = new DistanceCuller();
  culler.collectFromScene(exteriorRoot);
  const filterStatic=quality.id==='low'||direct?staticViewFilter(exteriorRoot):null;
  const drawExterior=()=>renderer.render(scene,camera);

  const interiors = new InteriorManager(scene, textures, physics, worldBuilt.leafTexture, propLib, characters);
  const player = new PlayerController(scene, camera, canvas, physics);
  player.characters = characters;
  if (params.get('view') === 'first') player.toggleMode();
  player.onJump = () => audio.playJumpPush();
  player.onLand = (surf, imp) => audio.playLandImpact(surf, imp);
  player.attachAvatar(characters.createInstance({ propMode:'sit_study', scale: 0.97, castShadow: true, umbrellaColor: '#991b1b' }));

  // Sync Rapier3D spatial collision BVH right after all exterior colliders are created (ZERO wall clipping!)
  physics.syncWorld();

  // Apply optional URL overrides (?weather=, ?season=, ?time=, ?cam=, ?interior=) for instant visual comparison & CI!
  const applySeason = (season) => {
    if (!['spring', 'summer', 'autumn', 'winter'].includes(season)) return;
    env.setSeason(season);
    worldBuilt.setSeason?.(season);
    grassField.setSeason?.(season);
    shoreDetails.setSeason(season);
    terrain.setSeason?.(season);
    meadow.season(season);
  };
  const weatherParam = params.get('weather');
  if (weatherParam && ['clear', 'after_rain', 'overcast', 'rain', 'fog'].includes(weatherParam)) {
    env.setWeather(weatherParam);
  }
  const seasonParam = params.get('season');
  if (seasonParam && ['spring', 'summer', 'autumn', 'winter'].includes(seasonParam)) {
    applySeason(seasonParam);
  }
  const timeParam = parseFloat(params.get('time'));
  if (Number.isFinite(timeParam)) {
    env.setTime(timeParam);
  }

  // Fit the two architectural comparison views in portrait. Leave normal
  // walkthroughs alone and return to the normal lens once the visitor moves.
  let inspection = null;
  const frameInspection = (dt) => {
    if (!inspection && camera.zoom===1) return;
    if (inspection && (Math.hypot(player.pos.x-inspection.x,player.pos.z-inspection.z)>0.5 ||
        Math.abs(player.yaw-inspection.yaw)>0.16 || Math.abs(player.pitch-inspection.pitch)>0.16)) inspection=null;
    // 湖岸照片仅在定点观察时使用校准焦距，沿用走动、转头后的平滑复位。
    const zoom=inspection?.photoFov
      ? Math.tan(camera.fov*Math.PI/360)/Math.tan(inspection.photoFov*Math.PI/360) : 1;
    const target=inspection ? zoom*Math.min(1, camera.aspect/inspection.minAspect) : 1;
    const next=dt ? THREE.MathUtils.damp(camera.zoom,target,6,dt) : target;
    if (target!==camera.zoom) {
      camera.zoom=Math.abs(next-target)<0.001 ? target : next;
      camera.updateProjectionMatrix();
    }
  };
  const applyCameraPreset = (presetOrId) => {
    let p = typeof presetOrId === 'string' ? CAM_PRESETS[presetOrId] : presetOrId;
    if (!p && typeof presetOrId === 'string') {
      const lm = landmarks.find((l) => l.id === presetOrId);
      if (lm?.spawn) p = { x: lm.spawn.x, z: lm.spawn.z, yaw: lm.spawn.yaw, pitch: 0.06 };
    }
    if (!p) return false;
    if (interiors.activeId) {
      interiors.exit();
      exteriorRoot.visible = true;
      physics.syncWorld();
      ui?.setInteriorState(null);
    }
    player.teleport(p.x, p.z, p.yaw, undefined, p.pitch ?? -0.03);
    inspection=p.minAspect ? p : null;
    frameInspection(0);
    culler.update(1, player.pos, true);
    env._lastShadowSx = 1e9;
    env._lastMacroSx = 1e9;
    env._lastEnvX = 1e9;
    renderer.shadowMap.needsUpdate = true;
    return true;
  };

  const gate = landmarks.find((l) => l.id === 'main_gate') || landmarks[0];
  const camParam = params.get('cam');
  if (camParam && applyCameraPreset(camParam)) {
    // Applied camera preset or landmark ID directly
  } else {
    player.teleport(gate.spawn.x, gate.spawn.z, gate.spawn.yaw, undefined, -0.05);
    culler.update(1, player.pos, true);
  }
  window.__setCam = (id) => applyCameraPreset(id);
  window.__prepareDetail = async () => {
    // 暂停状态下定点验收也等待真实门厅，避免误拍加载前的临时背景。
    if(!interiors.activeId&&passages.portals.some(d=>d.id==='library'&&Math.hypot(player.pos.x-d.x,player.pos.z-d.z)<12)){
      await Promise.all([passages.preload(),propLib.libraryShell(true)]);
    }
    modelManager.updateDetail(player.pos, quality, renderer);
    await landmarkGroup.prepareInserts(player.pos);
    // 仅验收接口等待轻量外壳及其近景升级，正常行走不阻塞。
    for(let round=0;round<3;round++){
      const pending=Array.from(modelManager.slots.values(),s=>s.pending).filter(Boolean);
      if(!pending.length)break;
      await Promise.all(pending);
      modelManager.updateDetail(player.pos,quality,renderer);
    }
  };
  window.__setSeason = (s) => { applySeason(s); ui?.syncSeasonUI(s); };
  window.__setWeather = (w) => { if (['clear', 'after_rain', 'overcast', 'rain', 'fog'].includes(w)) env.setWeather(w); };
  window.__setTime = (h) => { if (Number.isFinite(h)) env.setTime(h); };
  window.__enterInterior = async (id) => {
    const meta = INTERIORS_META[id];
    if (!meta) return false;
    await propLib.preloadInterior();
    savedExteriorPose = { x: player.pos.x, z: player.pos.z, yaw: player.yaw };
    exteriorRoot.visible = false;
    interiors.enter(id);
    physics.syncWorld();
    player.teleport(meta.spawn[0], meta.spawn[2], meta.yaw, 0, -0.02);
    ui?.setInteriorState(id);
    renderer.shadowMap.needsUpdate = true;
    return true;
  };
  window.__camPresets = CAM_PRESETS;

  let savedExteriorPose = null;

  const resizeComposer = (dpr = renderer.getPixelRatio()) => {
    if (!composer) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    composer.setPixelRatio(dpr);
    composer.setSize(W, H);
    // EffectComposer 已按实际像素统一调整各通道。
  };

  const perfMonitor = new PerfMonitor({
    renderer,
    getQuality: () => quality,
    getEnv: () => env,
    onDprChange: (nextDpr) => {
      renderer.setPixelRatio(nextDpr);
      resizeComposer(nextDpr);
    },
    teleportToCam: (preset) => applyCameraPreset(preset),
  });
  if (cleanMode) perfMonitor.setDynamicDprEnabled(false);

  let doorPreview;
  const views=windowViews({renderer,scene,interiors,exteriorRoot,camera,env,player,culler,quality});
  let windowCalls=0,doorCalls=0,previousRoom=interiors.activeId;
  const projectWalkers=walkingShadows(exteriorRoot,terrain);
  const renderFrame = () => {
    projectWalkers(player,characters,env,!!interiors.activeId||(quality.id!=='low'&&(!direct||aoEnabled)));
    renderer.info.reset();
    if(previousRoom!==interiors.activeId){
      previousRoom=interiors.activeId;
      views.reset();
      doorPreview?.reset();
      // 不把室内帧率和过门时的资源加载计入室外动态分辨率。
      perfMonitor.resetDprBaseline(renderer.getPixelRatio());
      if(!previousRoom)culler.update(1,player.pos,true);
    }
    doorPreview?.hide();
    views.update();
    windowCalls=renderer.info.render.calls;
    if(doorPreview?.crossing()){doorCalls=renderer.info.render.calls-windowCalls;return;}
    doorPreview?.update();
    doorCalls=renderer.info.render.calls-windowCalls;
    // Default Medium & Low tiers run direct hardware-MSAA + baked vertex AO + native AgX (fast on phones & laptops!).
    // High tier (or user-enabled N8AO toggle) engages lazy Half-Res N8AO + Bloom + AgX + SMAA.
    if(interiors.activeId){
      renderRoom(renderer,scene,camera,interiors,interiors.activeId,env);
      return;
    }
    const useComposer = ((quality.id === 'high' && !direct) || aoEnabled) && !interiors.activeId;
    if (useComposer) {
      if (!composer) {
        ensureComposerAsync();
        renderer.render(scene, camera);
        return;
      }
      const sunAngle = ((env.timeHours - 6) / 12) * Math.PI;
      const elev = Math.sin(sunAngle);
      const dusk = Math.max(0, 1 - Math.abs(elev - 0.06) / 0.28);
      if (n8aoPass) n8aoPass.enabled = aoEnabled;
      beautyPass.enabled = !n8aoPass?.enabled;
      bloomPass.strength = THREE.MathUtils.lerp(0.14 + dusk * 0.045, 0.16, env.nightFactor);
      bloomPass.threshold = THREE.MathUtils.lerp(1.08, 1.14, env.nightFactor);
      bloomPass.radius = THREE.MathUtils.lerp(.36,.21,env.nightFactor);
      filmicPass.uniforms.uNight.value = env.nightFactor;
      filmicPass.uniforms.uDusk.value = dusk;
      composer.render();
    } else if(filterStatic&&(quality.id==='low'||direct)){
      if(quality.shadows&&renderer.shadowMap.needsUpdate){
        // 阴影相机需要屏幕外投影物。缓存中跳过动态骨骼，避免留下静止的人影。
        const moving=[];
        scene.traverseVisible(o=>{
          if(o.castShadow&&o.isSkinnedMesh){moving.push(o);o.castShadow=false;}
        });
        try{drawExterior()}finally{for(const o of moving)o.castShadow=true;}
      }else filterStatic(camera,drawExterior);
    } else {
      renderer.render(scene, camera);
    }
  };
  window.__perfStats = () => ({
    windowCalls,doorCalls,
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    quality: quality.id,
    dpr: renderer.getPixelRatio(),
    ao: aoEnabled,
    gpu: perfMonitor.gpuName,
  });

  const ui = new UIManager({
    orthoImage:terrain.orthoImage,
    world,
    landmarks,
    player,
    vehicles: null,
    campusLife,
    audio,
    env,
    renderer,
    camera,
    renderFrame,
    modelManager,
    onEnterInterior: async (interiorId) => {
      if (interiors.activeId || player.ridingShuttle || player.shuttleTransfer) return;
      const meta = INTERIORS_META[interiorId];
      if (!meta) return;
      savedExteriorPose = { x: player.pos.x, z: player.pos.z, yaw: player.yaw };
      await propLib.preloadInterior();
      if (interiors.activeId) return;
      fadeTransition(() => {
        if (interiors.activeId) return;
        exteriorRoot.visible = false;
        interiors.enter(interiorId);
        physics.syncWorld();
        player.teleport(meta.spawn[0], meta.spawn[2], meta.yaw, 0, -0.02);
        ui.setInteriorState(interiorId);
        renderer.shadowMap.needsUpdate = true;
      });
    },
    onExitInterior: () => {
      if(!interiors.activeId)return;
      interiors.exit();
      exteriorRoot.visible = true;
      physics.syncWorld();
      ui.setInteriorState(null);
      if (savedExteriorPose) {
        player.teleport(savedExteriorPose.x, savedExteriorPose.z, savedExteriorPose.yaw);
      }
      renderer.shadowMap.needsUpdate = true;
    },
    onQualityChange: (preset) => {
      preset=lightPreset(preset);
      quality = preset;
      const nextDpr = initialDpr(preset);
      renderer.setPixelRatio(nextDpr);
      perfMonitor.resetDprBaseline(nextDpr);
      renderer.shadowMap.enabled = preset.shadows;
      renderer.shadowMap.needsUpdate = true;
      camera.far = preset.viewDist + 180;
      camera.updateProjectionMatrix();
      aoEnabled = preset.id === 'high' && !direct;
      resizeComposer(nextDpr);
      env.setQuality(preset);
      setWaterReflectorsEnabled(preset.id !== 'low');
    },
    onSeasonChange: applySeason,
    perfMonitor,
    getAoEnabled: () => aoEnabled,
    onToggleAo: () => {
      aoEnabled = !aoEnabled;
      if (aoEnabled && !composer) ensureComposerAsync();
      return aoEnabled;
    },
  });
  ui.syncQualityUI(quality);
  if (seasonParam) ui.syncSeasonUI(seasonParam);
  if (Number.isFinite(timeParam)) ui.syncTimeUI(timeParam);

  const interiorParam = params.get('interior');
  if (interiorParam && INTERIORS_META[interiorParam]) {
    await propLib.preloadInterior();
    const meta = INTERIORS_META[interiorParam];
    savedExteriorPose = { x: player.pos.x, z: player.pos.z, yaw: player.yaw };
    exteriorRoot.visible = false;
    interiors.enter(interiorParam);
    physics.syncWorld();
    player.teleport(meta.spawn[0], meta.spawn[2], meta.yaw, 0, -0.02);
    ui.setInteriorState(interiorParam);
    renderer.shadowMap.needsUpdate = true;
  } else if (params.get('tour') === '1') {
    ui.startAutoTour();
  } else if (params.get('shuttle') === '1') {
    const s = campusLife.shuttles?.[0];
    if (s) player.boardShuttle(s);
  } else if (params.get('sit') !== null) {
    const idx = parseInt(params.get('sit'), 10);
    const b = campusLife.scenicBenches?.[Number.isFinite(idx) ? idx : 0];
    if (b) player.sitOnBench(b);
  } else if (quality.id !== 'low') {
    // Quietly stream interior props in background idle time 3.5s after first frame!
    if (!navigator.connection?.saveData && !/2g|3g/.test(navigator.connection?.effectiveType || '')) {
      setTimeout(() => propLib.preloadInterior().catch(() => {}), 6500);
    }
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    frameInspection(0);
    camera.updateProjectionMatrix();
    const ratio=Math.min(initialDpr(quality),renderer.getPixelRatio());
    renderer.setDrawingBufferSize(window.innerWidth,window.innerHeight,ratio);
    canvas.style.width=window.innerWidth+'px';
    canvas.style.height=window.innerHeight+'px';
    resizeComposer(ratio);
  });

  setProgress(100, '欢迎来到南昌大学前湖校区！');
  const pillLabel = document.getElementById('splash-pill-label');
  if (pillLabel) pillLabel.textContent = '已就绪';
  if (!cleanMode) {
    document.getElementById('hud').classList.remove('hidden');
  }
  setTimeout(() => {
    stopSplashTips();
    const ls = document.getElementById('loading-screen');
    if (ls&&!ls.classList.contains('is-error')) {
      ls.classList.add('fade-out');
      setTimeout(() => {if(!ls.classList.contains('is-error'))ls.remove()}, 460);
    }
  }, 150);

  if (params.get('debug') === '1') perfMonitor.setDebugVisible(true);
  const benchParam = params.get('bench');
  if (benchParam) {
    const secs = parseInt(benchParam, 10);
    setTimeout(() => perfMonitor.startBenchmark(Number.isFinite(secs) && secs >= 12 ? secs : 36), 900);
  }

  let loopPaused = false;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      clock.reset();
      perfMonitor.resetDprBaseline(renderer.getPixelRatio());
      renderer.shadowMap.needsUpdate = true;
    }
  });
  canvas.addEventListener('webglcontextrestored', () => {
    views.reset();
    doorPreview?.reset();
    renderer.shadowMap.needsUpdate = true;
    env._lastEnvX = 1e9;
    culler.update(1, player.pos, true);
  });
  window.__setPaused = (p) => { if(loopPaused&&!p)clock.reset(); loopPaused = Boolean(p); };
  window.__captureJpeg = (q = 0.85, aerial, fov) => {
    const inInterior = Boolean(interiors.activeId);
    if (!inInterior) campusLife.update(0, 0, player.pos);
    player.update(0.016);
    env.update(0.016, player.pos, inInterior, player.avatar?.root || null);
    if (!inInterior) {
      culler.update(1, player.pos, true);
      meadow.update(water.uniforms.uTime.value,player.pos,.016);
      water.update(0.016, env);
      shoreDetails.update(water.uniforms.uTime.value,env.weather,player.pos);
      updateWaterReflectors(0.016, env);
      characters.update(0.016, player.pos, false, env.timeHours, env.weather);
    } else {
      interiors.hour=env.timeHours;
      interiors.update(0.016, 1.2);
    }
    // 复核航拍只改变本次截帧的镜头，不移动玩家或改变后续视角。
    const previousExposure=renderer.toneMappingExposure;
    const saved=aerial?camera.clone(false):null;
    try{
      if(aerial){
        if(inspection?.photoFov){camera.zoom=1;camera.updateProjectionMatrix();}
        if(fov>=35&&fov<=90){camera.fov=fov;camera.updateProjectionMatrix();}
        camera.position.set(...aerial.slice(0,3));
        camera.lookAt(...aerial.slice(3));
        culler.update(1,camera.position,true);
      }
      renderer.toneMappingExposure=targetExposure(env,camera.getWorldDirection(exposureDir),inInterior);
      renderFrame();
      renderFrame();
      return canvas.toDataURL('image/jpeg', q);
    }finally{
      renderer.toneMappingExposure=previousExposure;
      if(saved){
        camera.copy(saved,false);
        culler.update(1,player.pos,true);
      }
    }
  };
  interiors.playerPos=player.pos;
  player.indoorPeople = () => interiors.interiorNpcs;
  ui.roomPlan = ctx => interiors.map.draw(ctx,player,interiors.interiorNpcs,interiors.seats);
  ui.indoorSeat = pos => interiors.nearestSeat(pos);
  const passages=createPassages({player,interiors,doors:landmarkGroup.autoDoors,propLib,
    changeRoom(id,label){
      audio.playDoor();
      interiors.enter(id);
      physics.syncWorld();
      ui.setInteriorState(id);
      if(label)document.getElementById('interior-name').textContent=label;
      renderer.shadowMap.needsUpdate=true;
    },
    switchZone(id,returnPose){
      audio.playDoor();
      if(id) {
        savedExteriorPose=returnPose;
        interiors.enter(id);
      } else interiors.exit();
      exteriorRoot.visible=!id;
      physics.syncWorld();
      ui.setInteriorState(id);
      renderer.shadowMap.needsUpdate=true;
    },canvas});
  doorPreview=doorViews({scene,renderer,camera,player,exteriorRoot,interiors,quality,passages,culler,env,views,pedestrians:characters.pedGroup,
    warmLibrary:camParam==='library_walk'&&!matchMedia('(pointer: coarse)').matches&&
      !navigator.connection?.saveData&&!/2g|3g/.test(navigator.connection?.effectiveType||'')});
  ui.entrances=passages.portals;
  if(camParam==='library_walk')ui.guide.startLake();
  const journeys=commute(characters,physics,passages.portals,quality.id==='low');
  characters.commuters=journeys.actors;
  interiors.journeys=journeys;
  interiors.commuter=journeys.actors[0];
  ui.currentEntrance=()=>passages.portals.find(d=>d.id===({lab:'classroom',laundry:'dorm',stairs:'library',sampleDorm:'dorm'}[interiors.activeId]||(interiors.activeId?.startsWith('library')?'library':interiors.activeId)));
  const activities=roomActivities(interiors,player,audio);
  window.__gta = { meadow, renderer, journeys, activities, passages, interiors, player, characters, ui, env, physics, perfMonitor, campusLife };
  window.__boardShuttle = () => {
    const s = campusLife.shuttles?.[0];
    return s ? player.boardShuttle(s) : false;
  };
  window.__sitBench = (idx = 0) => {
    const b = campusLife.scenicBenches?.[idx];
    return b ? player.sitOnBench(b) : false;
  };
  window.__startTour = () => ui.startAutoTour();
  window.__stopTour = () => ui.stopAutoTour();

  const clock = new THREE.Timer();
  clock.connect(document);
  const exposureDir = new THREE.Vector3();
  const unobserved={x:Infinity,z:Infinity};
  const libraryDoor=passages.portals.find(d=>d.id==='library');
  player.prepareRain=dt=>{
    const rain=env.weather==='rain'&&!interiors.activeId&&!player.ridingShuttle&&!player.shuttleTransfer;
    const range=rain&&libraryDoor?Math.hypot(player.pos.x-libraryDoor.x,player.pos.z-libraryDoor.z):Infinity;
    let clearance=Infinity;
    if(range<8)for(const a of journeys.actors){
      const root=a.inst.root;
      if(!root.visible||root.parent!==characters.pedGroup)continue;
      clearance=Math.min(clearance,Math.hypot(root.position.x-player.pos.x,root.position.z-player.pos.z));
    }
    rainGear(player.avatar,rain,range,clearance,dt);
  };
  function updateJourneys(dt){
    const outside=interiors.activeId?unobserved:player.pos;
    const lobby=interiors.activeId==='library'&&Math.abs(player.pos.x)<7&&
      Math.abs(player.pos.z-interiors.exitDoor.z)<11;
    journeys.update(dt,env.timeHours,outside,env.weather==='rain',lobby?libraryDoor:outside);
  }
  window.__gta.updateJourneys=updateJourneys;

  const perfBoost = new PerformanceBoost();

  let elapsed = 0;
  let lastX = player.pos.x, lastZ = player.pos.z;
  let lastSplashStep = 1;
  function animate() {
    requestAnimationFrame(animate);
    if (loopPaused || document.hidden) return;
    clock.update();
    const rawDt = clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    elapsed += dt;
    ui.advanceClock(dt);


    if(interiors.releaseDiner&&interiors.commuter.meal?.done){
      interiors.releaseDiner();
      interiors.releaseDiner=null;
    }
    updateJourneys(dt);
    passages.update(dt);
    const inInterior = Boolean(interiors.activeId);

    perfBoost.tick(dt,player.pos,quality.id==='low',inInterior);
    if(!inInterior)campusLife.update(dt,elapsed,player.pos);
    player.update(dt);
    activities.update(dt);
    frameInspection(dt);
    env.update(dt, player.pos, inInterior, player.avatar?.root || null);

    if (!inInterior) {
      culler.update(dt, player.pos);
      modelManager.updateDetail(player.pos, quality, renderer);
      water.update(dt, env);

      if (perfBoost.shouldUpdate('shoreDetails')) {
        shoreDetails.update(elapsed, env.weather,player.pos);
      }

      updateWaterReflectors(dt, env);

      if (perfBoost.shouldUpdate('grassField')) {
        grassField.update(elapsed);
      }

      if (perfBoost.shouldUpdate('meadow')) {
        meadow.update(elapsed, player.pos, perfBoost.takeMeadowDt());
      }

      landmarkGroup.update(elapsed,player.pos);

      if (perfBoost.shouldUpdate('worldBuilt')) {
        worldBuilt.update(elapsed, env);
      }

      characters.update(dt,player.pos,inInterior,env.timeHours,env.weather);
    } else {
      interiors.hour=env.timeHours;
      interiors.update(dt, elapsed);
    }
    const moved = Math.hypot(player.pos.x - lastX, player.pos.z - lastZ) > 0.02;
    lastX = player.pos.x; lastZ = player.pos.z;
    const surf = player.getSurfaceType();
    if (!inInterior && moved && player.grounded && (surf === 'stone' || surf === 'asphalt') && (env.weather === 'rain' || env.weather === 'after_rain')) {
      const stepSign = Math.sin(player.walkPhase) >= 0 ? 1 : -1;
      if (stepSign !== lastSplashStep) {
        lastSplashStep = stepSign;
        env.spawnFootSplash(player.pos, player.sprinting);
      }
    }
    audio.update(dt, {
      roomId: interiors.activeId,yaw:player.yaw,
      people:interiors.interiorNpcs,door:interiors.exitDoor,
      playerPos: player.pos,
      walkPhase: player.walkPhase,
      moving: moved,
      sprinting: player.sprinting,
      surface: surf,
      grounded: player.grounded,
      weather: env.weather,
      nightFactor: env.nightFactor,
      isInterior: inInterior,
      fountainPos: zq,
    });
    ui.update(dt);
    perfMonitor.update(rawDt, player);

    const targetExp=targetExposure(env,camera.getWorldDirection(exposureDir),inInterior);
    renderer.toneMappingExposure=adaptExposure(renderer.toneMappingExposure,targetExp,dt);
    renderFrame();
  }
  animate();
}

boot().catch((err) => {
  console.error(err);
  stopSplashTips();
  showStartupError(err);
});
