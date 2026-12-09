import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import './style.css';
import { detectQuality, LANDMARKS, INTERIORS_META } from './config.js';
import { createTextureLibrary } from './textures.js';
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
import { batchStaticContainer, DistanceCuller } from './perfOptimizer.js';
import { installPhotorealAtmosphereShader, updateGroundWetness } from './photoRealShader.js';

const setProgress = (pct, msg) => {
  const bar = document.getElementById('loading-bar');
  const txt = document.getElementById('loading-text');
  if (bar) bar.style.width = `${pct}%`;
  if (txt) txt.textContent = msg;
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
  installPhotorealAtmosphereShader();
  let quality = detectQuality();

  setProgress(8, '初始化 AgX 电影级渲染管线…');
  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality.antialias, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.dpr));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.07;
  renderer.shadowMap.enabled = quality.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // On-demand shadow map updates eliminate redundant full-scene shadow re-renders when panning camera!
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene();
  // 55° architectural lens: natural monumentality & realistic proportions (zero fisheye distortion)
  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.25, quality.viewDist + 180);

  // Lazily create WebGL2 4x MSAA HDR EffectComposer ONLY if user picks 'high' tier (saves ~40MB VRAM on laptops & phones!)
  let composer = null;
  let bloomPass = null;
  let filmicPass = null;
  const ensureComposer = () => {
    if (composer) return composer;
    const isWebGL2 = renderer.capabilities.isWebGL2;
    const composerRT = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
      type: THREE.HalfFloatType,
      samples: isWebGL2 ? 4 : 0,
    });
    composer = new EffectComposer(renderer, composerRT);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(window.innerWidth, window.innerHeight);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.15,
      0.36,
      1.08,
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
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
          // Zero-pass filmic S-curve & split-tone already applied in colorspace_fragment; apply subtle 35mm optical vignette + dither here!
          vec2 cUv = vUv * 2.0 - 1.0;
          float vig = 1.0 - smoothstep(0.58, 1.52, dot(cUv, cUv)) * mix(0.09, 0.16, uNight);
          col *= vig;
          float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
          gl_FragColor = vec4(clamp(col + dither, 0.0, 1.0), texel.a);
        }
      `,
    });
    composer.addPass(filmicPass);
    return composer;
  };

  setProgress(22, '加载实拍 HDRI 天空、摄影扫描 3D 植被与骨骼人物资产…');
  const terrain = new CampusTerrain();
  const env = new EnvironmentSystem(scene, renderer, quality);
  const propLib = new PropLibrary();
  const characters = new CharacterSystem();
  const [worldRes, textures] = await Promise.all([
    fetch('./world/world.json'),
    createTextureLibrary(renderer),
    terrain.load('./world/'),
    env.init(),
    propLib.preload(),
    characters.load().catch((e) => console.warn('[Characters]', e.message)),
  ]);
  const world = await worldRes.json();

  const landmarks = LANDMARKS.map((lm) => {
    const ov = (world.landmarks || []).find((w) => w.id === lm.id);
    return ov ? { ...lm, ...ov } : lm;
  });

  terrain.carveWaterPolygons(world.water);
  // Level the grand East-West Century Plaza ceremonial boulevard between Library and Peace Plaza
  terrain.addFlatPad(45, -265, 165, 30, 26, 2.35);
  for (const lm of landmarks) {
    if (lm.pad) terrain.addFlatPad(lm.x, lm.z, lm.pad[0], lm.pad[1], 24, lm.pad[2] ?? null);
  }
  const zq = landmarks.find((l) => l.id === 'zhengqi_plaza');
  if (zq) terrain.addSunkenPlaza(zq.x, zq.z, 92, 5.5);

  setProgress(48, '构建摄影级地表、石砌湖岸与 3D 风吹草坪…');
  const physics = new PhysicsWorld();
  await physics.init(terrain);

  const exteriorRoot = new THREE.Group();
  exteriorRoot.name = 'exterior-root';
  scene.add(exteriorRoot);

  const terrainMesh = await terrain.buildMesh(textures, renderer, quality);
  exteriorRoot.add(terrainMesh);

  const water = buildCampusWater(world.water, 0.0);
  exteriorRoot.add(water.group);

  setProgress(68, '生成全校 3D 建筑群、柏油大道与写实香樟林…');
  const worldBuilt = buildCampusWorld({ world, terrain, textures, env, physics, quality, landmarks, propLib });
  exteriorRoot.add(worldBuilt.root);

  const grassField = terrain.buildGrassField(world, quality.grassCount);
  exteriorRoot.add(grassField.group);

  setProgress(84, '精雕核心中轴地标与 AI 真模型 (.glb) 槽位…');
  const modelManager = new CustomModelManager();
  await modelManager.loadManifest();
  const landmarkGroup = buildCampusLandmarks({ landmarks, terrain, textures, env, physics, modelManager, propLib });
  setWaterReflectorsEnabled(quality.id !== 'low');
  exteriorRoot.add(landmarkGroup.root);
  await modelManager.applyAllEnabled();

  const campusLife = buildCampusLife({ world, terrain, textures, env, propLib });
  exteriorRoot.add(campusLife.root);

  // Batch static landmark & campus-life geometry by material (slashes ~650 draw calls -> ~65!)
  batchStaticContainer(landmarkGroup.root);
  batchStaticContainer(campusLife.root);

  const audio = new CampusAudio();
  const btnAudio = document.getElementById('btn-audio');
  if (btnAudio) {
    btnAudio.onclick = () => {
      const on = audio.toggle();
      btnAudio.textContent = on ? '🔊' : '🔇';
    };
  }

  // Spawn lively animated campus pedestrians (walking pairs + seated bench readers + viewers!)
  characters.spawnPedestrians(exteriorRoot, terrain);

  const culler = new DistanceCuller();
  culler.collectFromScene(exteriorRoot);

  const interiors = new InteriorManager(scene, textures, physics, worldBuilt.leafTexture, propLib);
  const player = new PlayerController(scene, camera, canvas, physics);
  player.characters = characters;
  player.onJump = () => audio.playJumpPush();
  player.onLand = (surf, imp) => audio.playLandImpact(surf, imp);
  player.attachAvatar(characters.createInstance({ scale: 0.97, castShadow: true }));

  // Sync Rapier3D spatial collision BVH right after all exterior colliders are created (ZERO wall clipping!)
  physics.syncWorld();

  // Spawn on Main Gate warm granite plaza in GTA 3rd-person view facing the gate & gleaming crimson Ferrari 458!
  const gate = landmarks.find((l) => l.id === 'main_gate') || landmarks[0];
  player.teleport(gate.spawn.x, gate.spawn.z, gate.spawn.yaw, undefined, -0.05);
  culler.update(1, player.pos, true);

  let savedExteriorPose = null;

  const renderFrame = () => {
    // Default Medium & Low tiers run direct hardware-MSAA + native AgX tone mapping (2-3x faster on Iris Xe & phones!).
    // High tier engages 4x MSAA HalfFloat HDR Bloom + FilmicGradePass for discrete GPUs.
    const useComposer = quality.id === 'high' && !interiors.activeId;
    if (useComposer) {
      const comp = ensureComposer();
      const sunAngle = ((env.timeHours - 6) / 12) * Math.PI;
      const elev = Math.sin(sunAngle);
      const dusk = Math.max(0, 1 - Math.abs(elev - 0.06) / 0.28);
      bloomPass.strength = THREE.MathUtils.lerp(0.14 + dusk * 0.06, 0.28, env.nightFactor);
      bloomPass.threshold = THREE.MathUtils.lerp(1.08, 0.92, env.nightFactor);
      filmicPass.uniforms.uNight.value = env.nightFactor;
      filmicPass.uniforms.uDusk.value = dusk;
      comp.render();
    } else {
      renderer.render(scene, camera);
    }
  };
  window.__perfStats = () => ({
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    quality: quality.id,
    dpr: renderer.getPixelRatio(),
  });

  const ui = new UIManager({
    world,
    landmarks,
    player,
    vehicles: null,
    audio,
    env,
    renderer,
    camera,
    renderFrame,
    modelManager,
    onEnterInterior: (interiorId) => {
      const meta = INTERIORS_META[interiorId];
      if (!meta) return;
      savedExteriorPose = { x: player.pos.x, z: player.pos.z, yaw: player.yaw };
      fadeTransition(() => {
        exteriorRoot.visible = false;
        interiors.enter(interiorId);
        physics.syncWorld();
        player.teleport(meta.spawn[0], meta.spawn[2], meta.yaw, 0, -0.02);
        ui.setInteriorState(interiorId);
        renderer.shadowMap.needsUpdate = true;
      });
    },
    onExitInterior: () => {
      fadeTransition(() => {
        interiors.exit();
        exteriorRoot.visible = true;
        physics.syncWorld();
        ui.setInteriorState(null);
        if (savedExteriorPose) {
          player.teleport(savedExteriorPose.x, savedExteriorPose.z, savedExteriorPose.yaw);
        }
        renderer.shadowMap.needsUpdate = true;
      });
    },
    onQualityChange: (preset) => {
      quality = preset;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.dpr));
      renderer.shadowMap.enabled = preset.shadows;
      renderer.shadowMap.needsUpdate = true;
      camera.far = preset.viewDist + 180;
      camera.updateProjectionMatrix();
      if (composer) {
        composer.setPixelRatio(renderer.getPixelRatio());
        composer.setSize(window.innerWidth, window.innerHeight);
      }
      env.setQuality(preset);
      setWaterReflectorsEnabled(preset.id !== 'low');
    },
  });
  ui.syncQualityUI(quality);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (composer) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(window.innerWidth, window.innerHeight);
    }
  });

  setProgress(100, '欢迎来到南昌大学前湖校区！');
  document.getElementById('hud').classList.remove('hidden');
  setTimeout(() => {
    const ls = document.getElementById('loading-screen');
    ls.classList.add('fade-out');
    setTimeout(() => ls.remove(), 480);
  }, 200);

  window.__gta = { player, characters, ui, env, physics };

  const clock = new THREE.Clock();
  let elapsed = 0;
  let lastX = player.pos.x, lastZ = player.pos.z;
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    const inInterior = Boolean(interiors.activeId);
    player.update(dt);
    env.update(dt, player.pos, inInterior, player.avatar?.root || null);
    updateGroundWetness(dt, env.weather);
    if (!inInterior) {
      culler.update(dt, player.pos);
      water.update(dt, env);
      updateWaterReflectors(dt, env);
      grassField.update(elapsed);
      landmarkGroup.update(elapsed);
      worldBuilt.update(elapsed, env);
      campusLife.update(dt, elapsed);
      characters.update(dt, player.pos, inInterior);
    }
    const moved = Math.hypot(player.pos.x - lastX, player.pos.z - lastZ) > 0.02;
    lastX = player.pos.x; lastZ = player.pos.z;
    audio.update(dt, {
      playerPos: player.pos,
      walkPhase: player.walkPhase,
      moving: moved,
      sprinting: player.sprinting,
      surface: player.getSurfaceType(),
      grounded: player.grounded,
      weather: env.weather,
      nightFactor: env.nightFactor,
      isInterior: inInterior,
      fountainPos: zq,
    });
    ui.update(dt);
    // Smooth optical Auto-Exposure Eye Adaptation (gently tightens looking at sunlit sky, lifts in shaded colonnades!)
    const targetExp = inInterior
      ? 1.04
      : THREE.MathUtils.clamp(
          1.08 - Math.max(0, player.pitch) * 0.14 + (1 - env.nightFactor) * 0.02 - env.nightFactor * 0.03,
          0.97,
          1.13,
        );
    renderer.toneMappingExposure += (targetExp - renderer.toneMappingExposure) * Math.min(1, dt * 2.5);
    renderFrame();
  }
  animate();
}

boot().catch((err) => {
  console.error(err);
  const reason = err?.message || (err?.target?.src ? `资源加载失败 (${err.target.src})` : (err?.type ? `网络资源中断 (${err.type})` : String(err || '未知错误')));
  setProgress(100, `加载失败：${reason}（请刷新重试）`);
});
