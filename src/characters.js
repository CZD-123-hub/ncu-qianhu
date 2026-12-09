import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { getSoftContactAoTexture } from './photoRealShader.js';

let _fabricNormalTex = null;
function getFabricNormalTex() {
  if (_fabricNormalTex) return _fabricNormalTex;
  const S = 128;
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      // Fine cotton fleece / denim twill micro-weave normal map eliminating smooth plastic avatar look!
      const weaveX = Math.sin((x + y * 0.5) * 1.57) * 18;
      const weaveY = Math.cos((y - x * 0.5) * 1.57) * 18;
      const idx = (y * S + x) * 4;
      data[idx] = Math.round(128 + weaveX);
      data[idx + 1] = Math.round(128 + weaveY);
      data[idx + 2] = 248;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, S, S);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.needsUpdate = true;
  _fabricNormalTex = tex;
  return tex;
}

/**
 * Shared loader & factory for modern realistic 3D humans (male + female ReadyPlayerMe avatars
 * retargeted with relaxed civilian Xbot Idle / Walk / Run skeletal animations):
 * - Independent SkinnedMesh + AnimationMixer per character via SkeletonUtils.clone()
 * - Distinct jacket/pants color tinting per pedestrian (keeping skin & hair 100% natural)
 */
export class CharacterSystem {
  constructor() {
    this.models = { male: null, female: null };
    this.pedestrians = [];
    this.pedGroup = new THREE.Group();
    this.pedGroup.name = 'campus-pedestrians';
    this.pedGroup.userData.noBatch = true;
  }

  async load() {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const loadOne = async (url) => {
      const gltf = await loader.loadAsync(url);
      const clips = {};
      for (const clip of gltf.animations || []) clips[clip.name] = clip;
      return { template: gltf.scene, clips };
    };
    const [male, female] = await Promise.all([
      loadOne('./props/character.glb'),
      loadOne('./props/character_f.glb').catch(() => null),
    ]);
    this.models.male = male;
    this.models.female = female || male;
  }

  /**
   * Creates an independent animated human instance facing local -Z (matching PlayerController & Vehicles).
   * Tints ONLY jacket/pants outfit materials so skin, hair & face stay 100% natural!
   */
  createInstance({ variant = 'male', topTint = null, bottomTint = null, scale = 0.98, castShadow = true } = {}) {
    const pack = this.models[variant] || this.models.male;
    if (!pack?.template) return null;

    const root = new THREE.Group();
    root.userData.noBatch = true;

    const model = cloneSkinned(pack.template);
    model.rotation.y = Math.PI;
    model.scale.setScalar(scale);

    const topCol = topTint ? new THREE.Color(topTint) : null;
    const botCol = bottomTint ? new THREE.Color(bottomTint) : null;
    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.frustumCulled = false;
      obj.castShadow = castShadow;
      obj.receiveShadow = true;
      if (obj.material) {
        const m = obj.material.clone();
        const mn = `${m.name || ''} ${obj.name || ''}`;
        if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        if (/Hair/i.test(mn)) {
          // Natural dark Chinese university student hair (eliminates stylized neon purple anime hair!)
          m.map = null;
          m.color.set(variant === 'female' ? '#231c18' : '#181514');
          m.roughness = 0.76;
          m.metalness = 0.0;
          if ('envMapIntensity' in m) m.envMapIntensity = 0.32;
        } else if (/Outfit_Top|Outfit_Bottom/i.test(mn)) {
          if (topCol && /Outfit_Top/i.test(mn)) m.color.multiply(topCol);
          else if (botCol && /Outfit_Bottom/i.test(mn)) m.color.multiply(botCol);
          // Matte cotton fleece / denim micro-weave normal map (eliminates plastic mannequin sheen!)
          if (!m.normalMap) {
            m.normalMap = getFabricNormalTex();
            m.normalScale = new THREE.Vector2(0.45, 0.45);
          }
          m.roughness = 0.92;
          m.metalness = 0.0;
          if ('envMapIntensity' in m) m.envMapIntensity = 0.22;
        } else if (/Footwear/i.test(mn)) {
          m.roughness = 0.84;
          m.metalness = 0.0;
          if ('envMapIntensity' in m) m.envMapIntensity = 0.28;
        } else {
          m.roughness = Math.max(0.68, m.roughness ?? 0.78);
          if ('envMapIntensity' in m) m.envMapIntensity = 0.42;
        }
        m.needsUpdate = true;
        obj.material = m;
      }
    });

    root.add(model);

    // Subtle soft ground-contact AO shadow directly beneath sneakers so character feels 100% rooted!
    if (!this._footAoGeo) {
      this._footAoGeo = new THREE.PlaneGeometry(0.92, 0.92);
      this._footAoGeo.rotateX(-Math.PI / 2);
      this._footAoMat = new THREE.MeshBasicMaterial({
        map: getSoftContactAoTexture(),
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
      });
    }
    const footShadow = new THREE.Mesh(this._footAoGeo, this._footAoMat);
    footShadow.position.set(0, 0.025, 0);
    root.add(footShadow);

    const mixer = new THREE.AnimationMixer(model);
    const actions = {};
    for (const name of ['Idle', 'Walk', 'Run', 'JumpStart', 'JumpAir', 'Fall', 'Land', 'Sit']) {
      if (pack.clips[name]) {
        const act = mixer.clipAction(pack.clips[name]);
        if (name === 'JumpStart' || name === 'Land') {
          act.setLoop(THREE.LoopOnce, 1);
          act.clampWhenFinished = true;
        }
        actions[name] = act;
      }
    }

    let currentState = null;
    const setState = (name, fadeSec = 0.16, timeScale = 1.0, forceRestart = false) => {
      const next = actions[name];
      if (!next) return;
      next.timeScale = timeScale;
      if (currentState === name && !forceRestart) return;
      const prev = actions[currentState];
      next.reset().setEffectiveWeight(1).play();
      if (prev && prev !== next) {
        prev.crossFadeTo(next, fadeSec, false);
      }
      currentState = name;
    };

    setState('Idle', 0);

    return { root, model, mixer, actions, footShadow, setState };
  }

  /**
   * Spawns 8 modern male & female college pedestrians strolling naturally across core campus plazas.
   */
  spawnPedestrians(parent, terrain) {
    if (!this.models.male) return;
    parent.add(this.pedGroup);

    const groundY = (x, z) => terrain.getWalkHeight(x, z);

    const routes = [
      // Main Gate Plaza lively college pairs & strollers
      { pts: [[138, -56], [156, -84], [142, -96], [126, -68]], speed: 1.38, variant: 'female', topTint: '#f1f5f9', bottomTint: '#475569', scale: 0.96 },
      { pts: [[140, -54], [158, -82], [144, -94], [128, -66]], speed: 1.38, variant: 'male', topTint: '#334155', bottomTint: '#1e293b', scale: 0.99 },
      { pts: [[164, -48], [146, -24], [134, -34], [154, -58]], speed: 1.32, variant: 'male', topTint: '#94a3b8', bottomTint: '#334155', scale: 0.97 },
      { pts: [[176, -54], [190, -78], [174, -90], [160, -66]], speed: 1.28, variant: 'female', topTint: '#fde68a', bottomTint: '#334155', scale: 0.95 },
      // Century Plaza & Motto Wall vibrant student flows
      { pts: [[-82, -252], [-18, -252], [-18, -276], [-82, -276]], speed: 1.42, variant: 'female', topTint: '#fde68a', bottomTint: '#334155', scale: 0.95 },
      { pts: [[-80, -250], [-16, -250], [-16, -274], [-80, -274]], speed: 1.42, variant: 'female', topTint: '#fbcfe8', bottomTint: '#475569', scale: 0.94 },
      { pts: [[10, -254], [95, -254], [95, -274], [10, -274]], speed: 1.36, variant: 'male', topTint: '#93c5fd', bottomTint: '#1e293b', scale: 0.98 },
      { pts: [[28, -264], [68, -264], [68, -282], [28, -282]], speed: 1.24, variant: 'female', topTint: '#e0f2fe', bottomTint: '#334155', scale: 0.95 },
      { pts: [[30, -262], [70, -262], [70, -280], [30, -280]], speed: 1.24, variant: 'male', topTint: '#cbd5e1', bottomTint: '#1e293b', scale: 0.98 },
      // Library reflecting pool promenade
      { pts: [[-94, -244], [-42, -244], [-42, -284], [-94, -284]], speed: 1.30, variant: 'male', topTint: '#a7f3d0', bottomTint: '#334155', scale: 0.97 },
      { pts: [[-66, -240], [-20, -240], [-20, -250], [-66, -250]], speed: 1.35, variant: 'female', topTint: '#fed7aa', bottomTint: '#475569', scale: 0.95 },
      // Peace Plaza promenade
      { pts: [[172, -236], [208, -236], [208, -292], [172, -292]], speed: 1.34, variant: 'female', topTint: '#fecdd3', bottomTint: '#475569', scale: 0.95 },
      { pts: [[206, -238], [174, -238], [174, -290], [206, -290]], speed: 1.30, variant: 'male', topTint: '#e2e8f0', bottomTint: '#1e293b', scale: 0.98 },
      // Zhengqi Plaza rim
      { pts: [[454, -478], [508, -478], [520, -510], [442, -510]], speed: 1.40, variant: 'male', topTint: '#cbd5e1', bottomTint: '#334155', scale: 0.98 },
      { pts: [[456, -480], [506, -480], [518, -512], [444, -512]], speed: 1.40, variant: 'female', topTint: '#ddd6fe', bottomTint: '#334155', scale: 0.95 },
      { pts: [[448, -568], [512, -568], [516, -592], [444, -592]], speed: 1.32, variant: 'male', topTint: '#bfdbfe', bottomTint: '#1e293b', scale: 0.97 },
      // Wisdom Eye south plaza
      { pts: [[274, -956], [326, -956], [326, -942], [274, -942]], speed: 1.44, variant: 'female', topTint: '#bfdbfe', bottomTint: '#1e293b', scale: 0.96 },
      { pts: [[276, -954], [324, -954], [324, -940], [276, -940]], speed: 1.44, variant: 'male', topTint: '#fef08a', bottomTint: '#334155', scale: 0.98 },
      { pts: [[268, -972], [332, -972], [332, -964], [268, -964]], speed: 1.28, variant: 'female', topTint: '#f1f5f9', bottomTint: '#334155', scale: 0.95 },
      // Runxi Lake lakeside boardwalk & arched bridge stroll (cleanly centered inside bridge balustrades!)
      { pts: [[346, -1217.0], [381, -1217.0], [381, -1219.0], [346, -1219.0]], speed: 1.24, variant: 'male', topTint: '#d1fae5', bottomTint: '#334155', scale: 0.96 },
      { pts: [[380, -1217.2], [348, -1217.2], [348, -1219.2], [380, -1219.2]], speed: 1.20, variant: 'female', topTint: '#fde68a', bottomTint: '#475569', scale: 0.94 },
      // Gym Arena & Dorm Courtyard students
      { pts: [[978, -464], [1018, -464], [1018, -448], [978, -448]], speed: 1.42, variant: 'male', topTint: '#93c5fd', bottomTint: '#1e293b', scale: 0.99 },
      { pts: [[-544, -158], [-504, -158], [-504, -144], [-544, -144]], speed: 1.32, variant: 'female', topTint: '#fecdd3', bottomTint: '#334155', scale: 0.95 },
      { pts: [[-506, -146], [-542, -146], [-542, -160], [-506, -160]], speed: 1.35, variant: 'male', topTint: '#e2e8f0', bottomTint: '#334155', scale: 0.98 },
    ];

    routes.forEach((r, idx) => {
      const inst = this.createInstance({
        variant: r.variant,
        topTint: r.topTint,
        bottomTint: r.bottomTint,
        scale: r.scale,
        castShadow: idx % 2 === 0,
      });
      if (!inst) return;
      inst.setState('Walk', 0, r.speed / 1.45);
      inst.mixer.update(idx * 0.41);

      const pts = r.pts;
      const lens = [];
      let total = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        lens.push(l);
        total += l;
      }

      this.pedGroup.add(inst.root);
      this.pedestrians.push({
        inst,
        pts,
        lens,
        total,
        dist: (idx * 0.29 * total) % total,
        speed: r.speed,
        groundY,
        wx: pts[0][0],
        wz: pts[0][1],
      });
    });

    // Living Campus Sitters & Viewers (seated students reading on plaza benches & lakeside decks + standing viewers!)
    this.staticNpcs = [];
    const sitSpots = [
      // Library plaza benches
      { x: -82, z: -242.05, yaw: 0, mode: 'Sit', variant: 'female', topTint: '#fde68a', bottomTint: '#334155' },
      { x: -50, z: -242.05, yaw: 0, mode: 'Sit', variant: 'male', topTint: '#93c5fd', bottomTint: '#1e293b' },
      { x: -66, z: -285.95, yaw: Math.PI, mode: 'Sit', variant: 'female', topTint: '#fecdd3', bottomTint: '#475569' },
      // Peace Plaza benches
      { x: 172.05, z: -238, yaw: Math.PI / 2, mode: 'Sit', variant: 'male', topTint: '#e2e8f0', bottomTint: '#334155' },
      // Runxi Lake boardwalk wooden benches
      { x: 378.5, z: -1214.4, yaw: Math.PI, mode: 'Sit', variant: 'female', topTint: '#d1fae5', bottomTint: '#334155' },
      // Motto Wall admiring pair standing naturally
      { x: 42.5, z: -284.5, yaw: Math.PI, mode: 'Idle', variant: 'female', topTint: '#f1f5f9', bottomTint: '#334155' },
      { x: 44.0, z: -284.2, yaw: Math.PI - 0.18, mode: 'Idle', variant: 'male', topTint: '#475569', bottomTint: '#1e293b' },
    ];
    for (const s of sitSpots) {
      const inst = this.createInstance({
        variant: s.variant,
        topTint: s.topTint,
        bottomTint: s.bottomTint,
        scale: s.variant === 'female' ? 0.95 : 0.98,
        castShadow: true,
      });
      if (!inst) continue;
      const y = s.mode === 'Sit' ? terrain.getWalkHeight(s.x, s.z) : groundY(s.x, s.z);
      inst.root.position.set(s.x, y, s.z);
      inst.root.rotation.y = s.yaw;
      inst.setState(s.mode, 0, 1.0);
      if (s.mode === 'Sit' && inst.footShadow) inst.footShadow.visible = false;
      this.pedGroup.add(inst.root);
      this.staticNpcs.push({ inst, x: s.x, z: s.z });
    }
  }

  /**
   * Soft solid separation against walking & seated campus students so protagonist never clips through people!
   */
  resolvePlayerPush(px, pz, minDist = 0.68) {
    let ox = 0, oz = 0;
    const minD2 = minDist * minDist;
    const pushFrom = (nx, nz) => {
      const dx = px - nx, dz = pz - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 > 1e-5 && d2 < minD2) {
        const d = Math.sqrt(d2);
        const push = (minDist - d) * 0.85;
        ox += (dx / d) * push;
        oz += (dz / d) * push;
      }
    };
    for (const p of this.pedestrians) {
      if (p.inst.root.visible) pushFrom(p.wx, p.wz);
    }
    for (const s of this.staticNpcs || []) {
      if (s.inst.root.visible) pushFrom(s.x, s.z);
    }
    return [ox, oz];
  }

  update(dt, playerPos, isInterior = false) {
    if (isInterior) return;
    const cdt = Math.min(dt, 0.05);
    for (const p of this.pedestrians) {
      p.dist = (p.dist + p.speed * cdt) % p.total;
      let rem = p.dist;
      let seg = 0;
      while (seg < p.lens.length - 1 && rem > p.lens[seg]) {
        rem -= p.lens[seg];
        seg++;
      }
      const a = p.pts[seg];
      const b = p.pts[(seg + 1) % p.pts.length];
      const t = rem / Math.max(0.001, p.lens[seg]);
      const wx = a[0] + (b[0] - a[0]) * t;
      const wz = a[1] + (b[1] - a[1]) * t;
      p.wx = wx; p.wz = wz;

      const d2 = (wx - playerPos.x) ** 2 + (wz - playerPos.z) ** 2;
      const vis = d2 < 125 * 125;
      p.inst.root.visible = vis;
      if (!vis) continue;

      const wy = p.groundY(wx, wz);
      p.inst.root.position.set(wx, wy, wz);
      const dx = b[0] - a[0], dz = b[1] - a[1];
      p.inst.root.rotation.y = Math.atan2(-dx, -dz);

      // Smooth full-rate animation up close, throttled half-rate past 55m (keeps 24 lively students nearly 0ms CPU!)
      if (d2 < 55 * 55) {
        p.inst.mixer.update(cdt);
      } else if (d2 < 105 * 105) {
        p._accum = (p._accum || 0) + cdt;
        if (p._accum >= 0.065) {
          p.inst.mixer.update(p._accum);
          p._accum = 0;
        }
      }
    }
    for (const s of this.staticNpcs || []) {
      const d2 = (s.x - playerPos.x) ** 2 + (s.z - playerPos.z) ** 2;
      const vis = d2 < 110 * 110;
      s.inst.root.visible = vis;
      if (vis && d2 < 50 * 50) s.inst.mixer.update(cdt);
    }
  }
}
