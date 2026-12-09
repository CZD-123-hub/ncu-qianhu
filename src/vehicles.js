import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const CAR_SPAWNS = [
  { name: '法拉利 458 · 法拉利红', color: '#cc0e24', x: 150.3, z: -58.7, yaw: 1.25 },
  { name: '法拉利 458 · 珍珠白', color: '#f1f5f9', x: -50.0, z: -264.0, yaw: 1.57 },
  { name: '法拉利 458 · 赛道蓝', color: '#1448b0', x: 465.0, z: -486.0, yaw: 0.35 },
  { name: '法拉利 458 · 耀日黄', color: '#eab308', x: 286.0, z: -948.0, yaw: 0.0 },
];

function makeContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 128, 14, 64, 128, 60);
  g.addColorStop(0, 'rgba(0,0,0,0.72)');
  g.addColorStop(0.6, 'rgba(0,0,0,0.42)');
  g.addColorStop(1, 'rgba(0,0,0,0.0)');
  ctx.save();
  ctx.scale(1, 2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSmokePuffTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(236, 240, 244, 0.72)');
  g.addColorStop(0.48, 'rgba(218, 224, 232, 0.36)');
  g.addColorStop(1, 'rgba(200, 208, 218, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHeadlightBeamTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0.0, 'rgba(255, 248, 220, 0.62)');
  g.addColorStop(0.35, 'rgba(255, 242, 200, 0.28)');
  g.addColorStop(1.0, 'rgba(255, 240, 190, 0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(42, 256);
  ctx.lineTo(86, 256);
  ctx.lineTo(124, 0);
  ctx.lineTo(4, 0);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * GTA-style drivable Ferrari 458 sports car fleet:
 * - Real artist-modeled metallic clearcoat .glb with 4 independent rolling & front-steerable wheels
 * - Arcade GTA driving physics: smooth throttle, speed-sensitive steering, Space handbrake drift,
 *   4-corner slope pitch/roll, suspension lean, working headlights & crimson brake lights
 * - Dynamic chase camera with speed-reactive FOV (55° -> 66°), auto-center behind bumper & free mouse orbit
 */
export class VehicleSystem {
  constructor({ scene, terrain, physics, env, audio, world, characters }) {
    this.scene = scene;
    this.terrain = terrain;
    this.physics = physics;
    this.env = env;
    this.audio = audio;
    this.world = world;
    this.characters = characters;

    this.root = new THREE.Group();
    this.root.name = 'gta-vehicles';
    this.scene.add(this.root);

    this.cars = [];
    this.trafficCars = [];
    this.activeCar = null;
    this.nearestCar = null;
    this.nearestDist = Infinity;
    this.isDrifting = false;
    this._smokePool = [];
    this._smokeTimer = 0;
    this._skidInst = null;
    this._skidCursor = 0;
    this._skidTimer = 0;
    this._skidDummy = new THREE.Object3D();

    // Chase camera smooth state
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.camInited = false;
    this.manualLookTimer = 0;
    this.lastPlayerYaw = 0;

    // Precompute lightweight 2D building OBBs for fast car collision without Rapier overhead
    this.obstacles = [];
    for (const b of world?.buildings || []) {
      if (b.cx == null || !b.w || !b.d) continue;
      const rad = -((b.rot || 0) * Math.PI) / 180;
      this.obstacles.push({
        cx: b.cx,
        cz: b.cz,
        hx: b.w * 0.5 + 1.35,
        hz: b.d * 0.5 + 1.35,
        cos: Math.cos(rad),
        sin: Math.sin(rad),
        maxR: Math.hypot(b.w * 0.5, b.d * 0.5) + 2.5,
      });
    }
  }

  _groundY(x, z) {
    let y = this.terrain.getWalkHeight(x, z);
    // Main Gate elevated granite apron (+0.15m) & Library raised terrace (+0.25m)
    if (Math.hypot(x - 172, z + 16) < 91) y += 0.15;
    else if (x > -122 && x < -12 && z > -301 && z < -227) y += 0.25;
    return y;
  }

  async load() {
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('./draco/');
    loader.setDRACOLoader(draco);
    loader.setMeshoptDecoder(MeshoptDecoder);

    const gltf = await loader.loadAsync('./props/sports_car.glb');
    const template = gltf.scene;

    // Compute ground offset once so tires rest flush at y = 0
    template.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(template);
    const yOff = -box.min.y;

    const shadowTex = makeContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.55, 5.1);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    const beamTex = makeHeadlightBeamTexture();
    const beamGeo = new THREE.PlaneGeometry(5.6, 15.5);
    beamGeo.rotateX(-Math.PI / 2);
    beamGeo.translate(0, 0.09, -9.6);

    // Build shared pooled drift tire smoke sprites (0 draw calls when not drifting!)
    const smokeTex = makeSmokePuffTexture();
    for (let i = 0; i < 24; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false }),
      );
      sp.visible = false;
      sp.userData.noBatch = true;
      this.root.add(sp);
      this._smokePool.push({ sp, life: 0, maxLife: 0.75, vx: 0, vy: 0, vz: 0 });
    }

    // Single-draw-call InstancedMesh ring buffer for dark asphalt rubber skid marks!
    const skidGeo = new THREE.PlaneGeometry(0.28, 1.15);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({
      color: '#111418',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    });
    this._skidInst = new THREE.InstancedMesh(skidGeo, skidMat, 96);
    this._skidInst.frustumCulled = false;
    this._skidInst.userData.noBatch = true;
    const hideM = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < 96; i++) this._skidInst.setMatrixAt(i, hideM);
    this._skidInst.instanceMatrix.needsUpdate = true;
    this.root.add(this._skidInst);

    const buildStyledCar = (sp, cullDist = 230) => {
      const carRoot = new THREE.Group();
      carRoot.userData.noBatch = true;
      carRoot.userData.cullDist = cullDist;
      carRoot.userData.cullCenter = [sp.x, sp.z];

      const bodyWrap = new THREE.Group();
      const model = template.clone(true);
      model.position.y = yOff;
      bodyWrap.add(model);

      // Lightweight open-top Ferrari cockpit detail: twin dark-leather bucket headrests + rotating sports steering wheel!
      const cabinLeather = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.65, metalness: 0.12 });
      const cabinAccent = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.45, metalness: 0.2 });
      const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.42), cabinLeather);
      cabinFloor.position.set(0, 0.24, -0.15);
      bodyWrap.add(cabinFloor);
      for (const sx of [-0.36, 0.36]) {
        const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.11), cabinLeather);
        seatBack.position.set(sx, 0.64, 0.34); seatBack.rotation.x = -0.22;
        const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.1), cabinAccent);
        headrest.position.set(sx, 0.96, 0.41); headrest.rotation.x = -0.16;
        bodyWrap.add(seatBack, headrest);
      }
      const steerWheel = new THREE.Group();
      steerWheel.position.set(-0.35, 0.84, -0.34);
      steerWheel.rotation.x = -0.38;
      const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.02, 8, 20), cabinLeather);
      const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 12), cabinAccent);
      swHub.rotation.x = Math.PI / 2;
      const swSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.02), cabinLeather);
      steerWheel.add(swRim, swHub, swSpoke);
      bodyWrap.add(steerWheel);

      const sh = new THREE.Mesh(shadowGeo, shadowMat);
      sh.position.set(0, 0.035, 0.12);
      const beamMat = new THREE.MeshBasicMaterial({
        map: beamTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      carRoot.add(sh, beam, bodyWrap);

      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(sp.color),
        metalness: 0.62,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        envMapIntensity: 2.1,
      });
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: '#0a1420',
        metalness: 0.28,
        roughness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        transparent: true,
        opacity: 0.94,
        envMapIntensity: 2.4,
      });
      const tailMat = new THREE.MeshStandardMaterial({
        color: '#7f1d1d',
        emissive: new THREE.Color('#ff1e1e'),
        emissiveIntensity: 0.25,
        roughness: 0.18,
        metalness: 0.2,
      });
      const headMat = new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: new THREE.Color('#fff5d6'),
        emissiveIntensity: 0.3,
        roughness: 0.12,
        metalness: 0.2,
      });
      const tireMat = new THREE.MeshStandardMaterial({ color: '#16181d', roughness: 0.86, metalness: 0.06 });
      const rimMat = new THREE.MeshStandardMaterial({ color: '#d8dee8', metalness: 0.88, roughness: 0.22, envMapIntensity: 2.0 });
      const darkTrimMat = new THREE.MeshStandardMaterial({ color: '#1c2026', roughness: 0.42, metalness: 0.45, envMapIntensity: 1.3 });

      model.traverse((obj) => {
        if (!obj.isMesh) return;
        const mName = obj.material?.name || '';
        const nName = obj.name || '';
        // Only the main sleek exterior body casts dynamic shadow (slashes shadow-pass draw calls per car by 95%!)
        obj.castShadow = mName === 'Body_Color' || nName === 'body';
        obj.receiveShadow = true;
        if (mName === 'Body_Color' || nName === 'body') obj.material = bodyMat;
        else if (mName === 'Glass_Gray' || nName === 'glass') { obj.material = glassMat; obj.castShadow = false; }
        else if (mName === 'Taillight_Glass' || nName === 'lights_red' || nName === 'brakes') obj.material = tailMat;
        else if (mName === 'Projector_Glass' || mName === 'Turn_Signal_LED' || nName === 'lights' || nName === 'leds') obj.material = headMat;
        else if (mName === 'Tires' || nName === 'tire') obj.material = tireMat;
        else if (mName === 'metal_chrome' || mName === 'metal_gray' || nName.startsWith('rim_')) obj.material = rimMat;
        else if (mName === 'Carbon_Fiber' || mName === 'plastic_gray' || mName === 'Interior_dark') obj.material = darkTrimMat;
        else if (obj.material) {
          obj.material = obj.material.clone();
          if ('envMapIntensity' in obj.material) obj.material.envMapIntensity = 1.4;
        }
      });

      const wheels = [];
      const frontPivots = [];
      for (const wName of ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']) {
        const wNode = model.getObjectByName(wName);
        if (!wNode || !wNode.parent) continue;
        if (wName === 'wheel_fl' || wName === 'wheel_fr') {
          const pivot = new THREE.Group();
          pivot.position.copy(wNode.position);
          wNode.parent.add(pivot);
          wNode.position.set(0, 0, 0);
          pivot.add(wNode);
          frontPivots.push(pivot);
        }
        wheels.push(wNode);
      }

      const gy = this._groundY(sp.x, sp.z);
      carRoot.position.set(sp.x, gy, sp.z);
      carRoot.rotation.y = sp.yaw;
      this.root.add(carRoot);
      return { carRoot, bodyWrap, steerWheel, wheels, frontPivots, tailMat, headMat, beamMat, gy };
    };

    for (const sp of CAR_SPAWNS) {
      const built = buildStyledCar(sp, 175);
      this.cars.push({
        name: sp.name,
        color: sp.color,
        root: built.carRoot,
        bodyWrap: built.bodyWrap,
        steerWheel: built.steerWheel,
        wheels: built.wheels,
        frontPivots: built.frontPivots,
        tailMat: built.tailMat,
        headMat: built.headMat,
        beamMat: built.beamMat,
        pos: new THREE.Vector3(sp.x, built.gy, sp.z),
        yaw: sp.yaw,
        speed: 0,
        steer: 0,
        driftAngle: 0,
        bodyRoll: 0,
        bodyPitch: 0,
        throttle: 0,
        braking: false,
      });
    }

    // Spawn 2 sleek AI cruising supercars WITH visible seated drivers gliding along campus avenues!
    const trafficDefs = [
      {
        color: '#161b24',
        speed: 9.8,
        driverVariant: 'male',
        topTint: '#334155',
        pts: [[-75, -234], [115, -234], [190, -228], [268, -345], [380, -472], [268, -345], [190, -228], [115, -234]],
      },
      {
        color: '#c2cbd6',
        speed: 10.6,
        driverVariant: 'female',
        topTint: '#f8fafc',
        pts: [[255, -940], [345, -940], [435, -830], [450, -650], [435, -830], [345, -940]],
      },
    ];
    for (const td of trafficDefs) {
      const built = buildStyledCar({ color: td.color, x: td.pts[0][0], z: td.pts[0][1], yaw: 0 }, 0);
      let driver = null;
      if (this.characters) {
        driver = this.characters.createInstance({ variant: td.driverVariant, topTint: td.topTint, scale: 0.94, castShadow: false });
        if (driver) {
          if (driver.footShadow) driver.footShadow.visible = false;
          driver.setState('Drive', 0);
          driver.mixer.update(0.1);
          driver.root.position.set(-0.35, -0.02, 0.14);
          driver.root.rotation.set(0, 0, 0);
          built.bodyWrap.add(driver.root);
        }
      }
      const lens = [];
      let total = 0;
      for (let i = 0; i < td.pts.length; i++) {
        const a = td.pts[i], b = td.pts[(i + 1) % td.pts.length];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        lens.push(l); total += l;
      }
      this.trafficCars.push({ ...built, driver, pts: td.pts, lens, total, dist: 0, speed: td.speed });
    }
  }

  get isDriving() {
    return Boolean(this.activeCar);
  }

  getSpeedKmh() {
    return this.activeCar ? Math.abs(this.activeCar.speed) * 3.6 : 0;
  }

  getGear() {
    if (!this.activeCar) return 'P';
    const spd = this.activeCar.speed;
    if (spd < -0.5) return 'R';
    const kmh = Math.abs(spd) * 3.6;
    if (kmh < 2) return 'N';
    if (kmh < 18) return '1';
    if (kmh < 36) return '2';
    if (kmh < 56) return '3';
    if (kmh < 78) return '4';
    return '5';
  }

  tryToggleEnterExit(player, isInterior = false) {
    if (isInterior) return false;
    if (this.activeCar) {
      const car = this.activeCar;
      car.throttle = 0;
      car.braking = false;
      car.tailMat.emissiveIntensity = 0.25;
      car.root.userData.cullDist = 230;
      car.root.userData.cullCenter = [car.pos.x, car.pos.z];

      // Step out cleanly beside the driver's left door
      const leftX = -Math.cos(car.yaw);
      const leftZ = Math.sin(car.yaw);
      let ex = car.pos.x + leftX * 2.25;
      let ez = car.pos.z + leftZ * 2.25;
      if (this.terrain.getWalkHeight(ex, ez) < 0.2) {
        ex = car.pos.x - leftX * 2.25;
        ez = car.pos.z - leftZ * 2.25;
      }
      this.activeCar = null;
      this.camInited = false;
      // Detach protagonist cleanly from Ferrari driver's seat back to open world!
      if (player.avatar) {
        player.scene.add(player.avatar.root);
        player.avatar.root.rotation.set(0, car.yaw, 0);
        player.avatar.setState('Idle', 0.14);
      }
      player.setDriving(false);
      player.teleport(ex, ez, car.yaw, undefined, 0.04);
      if (player.camera) {
        player.camera.fov = 55;
        player.camera.updateProjectionMatrix();
      }
      return true;
    }

    if (this.nearestCar && this.nearestDist <= 5.8) {
      this.activeCar = this.nearestCar;
      this.activeCar.root.visible = true;
      this.activeCar.root.userData.cullDist = 0;
      this.camInited = false;
      this.manualLookTimer = 0;
      // Mount protagonist visibly inside the open-top Ferrari 458 Spider driver's seat gripping the wheel!
      if (player.avatar) {
        this.activeCar.bodyWrap.add(player.avatar.root);
        player.avatar.root.position.set(-0.35, -0.02, 0.14);
        player.avatar.root.rotation.set(0, 0, 0);
        player.avatar.setState('Drive', 0.12);
        player.avatar.mixer.update(0.02);
      }
      player.setDriving(true);
      player.yaw = this.activeCar.yaw;
      player.targetYaw = this.activeCar.yaw;
      player.pitch = -0.14;
      player.targetPitch = -0.14;
      this.lastPlayerYaw = player.yaw;
      return true;
    }
    return false;
  }

  forceExit(player) {
    if (!this.activeCar) return;
    const car = this.activeCar;
    car.speed = 0;
    car.throttle = 0;
    car.root.userData.cullDist = 230;
    car.root.userData.cullCenter = [car.pos.x, car.pos.z];
    this.activeCar = null;
    this.camInited = false;
    if (player.avatar) {
      player.scene.add(player.avatar.root);
      player.avatar.root.rotation.set(0, car.yaw, 0);
      player.avatar.setState('Idle', 0.1);
    }
    player.setDriving(false);
    if (player.camera) {
      player.camera.fov = 55;
      player.camera.updateProjectionMatrix();
    }
  }

  _collidesAt(x, z) {
    if (Math.abs(x) > 1650 || Math.abs(z) > 1750) return true;
    if (this.terrain.getWalkHeight(x, z) < 0.22) return true;
    for (let i = 0; i < this.obstacles.length; i++) {
      const o = this.obstacles[i];
      const dx = x - o.cx;
      const dz = z - o.cz;
      if (dx * dx + dz * dz > o.maxR * o.maxR) continue;
      const lx = dx * o.cos - dz * o.sin;
      const lz = dx * o.sin + dz * o.cos;
      if (Math.abs(lx) < o.hx && Math.abs(lz) < o.hz) return true;
    }
    return false;
  }

  update(dt, player, camera, isInterior = false) {
    if (isInterior) return;
    const cdt = Math.min(dt, 0.05);

    // Track nearest car when on foot for HUD prompt
    if (!this.activeCar) {
      let best = null;
      let bestD = Infinity;
      for (const c of this.cars) {
        const d = Math.hypot(player.pos.x - c.pos.x, player.pos.z - c.pos.z);
        if (d < bestD) { bestD = d; best = c; }
      }
      this.nearestCar = best;
      this.nearestDist = bestD;
    }

    // Update headlights & night beam cones for all cars
    const nightF = this.env ? this.env.nightFactor : 0;
    const nightGlow = THREE.MathUtils.clamp((nightF + 0.15) * 2.2, 0.35, 3.0);
    for (const c of this.cars) {
      if (c !== this.activeCar) {
        if (Math.abs(c.speed) > 0.05) {
          c.speed *= Math.exp(-3.5 * cdt);
          this._stepCarMotion(c, cdt, 0, 0, false);
        } else {
          c.speed = 0;
        }
        c.headMat.emissiveIntensity = nightF > 0.3 ? 1.4 : 0.25;
        if (c.beamMat) c.beamMat.opacity = nightF > 0.35 ? (nightF - 0.35) * 0.45 : 0;
      }
    }

    // Update 2 AI cruising campus supercars (culled outside 175m so Main Gate stays fast!)
    for (const tc of this.trafficCars) {
      tc.dist = (tc.dist + tc.speed * cdt) % tc.total;
      let rem = tc.dist;
      let seg = 0;
      while (seg < tc.lens.length - 1 && rem > tc.lens[seg]) { rem -= tc.lens[seg]; seg++; }
      const a = tc.pts[seg], b = tc.pts[(seg + 1) % tc.pts.length];
      const t = rem / Math.max(0.001, tc.lens[seg]);
      const wx = a[0] + (b[0] - a[0]) * t;
      const wz = a[1] + (b[1] - a[1]) * t;
      const d2 = (wx - player.pos.x) ** 2 + (wz - player.pos.z) ** 2;
      const vis = d2 < 175 * 175;
      tc.carRoot.visible = vis;
      if (!vis) continue;
      const wy = this._groundY(wx, wz);
      const dx = b[0] - a[0], dz = b[1] - a[1];
      tc.carRoot.position.set(wx, wy, wz);
      tc.carRoot.rotation.y = Math.atan2(-dx, -dz);
      const rollD = (tc.speed * cdt) / 0.36;
      for (const w of tc.wheels) w.rotation.x -= rollD;
      tc.headMat.emissiveIntensity = nightF > 0.25 ? 2.4 : 0.9;
      tc.tailMat.emissiveIntensity = nightF > 0.25 ? 2.2 : 0.7;
      if (tc.beamMat) tc.beamMat.opacity = nightF > 0.22 ? Math.min(0.85, (nightF - 0.22) * 1.1) : 0;
    }

    // Update active tire smoke puffs
    for (const p of this._smokePool) {
      if (p.life <= 0) continue;
      p.life -= cdt;
      if (p.life <= 0) { p.sp.visible = false; continue; }
      const frac = 1 - p.life / p.maxLife;
      p.sp.position.x += p.vx * cdt;
      p.sp.position.y += p.vy * cdt;
      p.sp.position.z += p.vz * cdt;
      const s = 0.55 + frac * 1.65;
      p.sp.scale.set(s, s, 1);
      p.sp.material.opacity = (1 - frac) * 0.48;
    }

    if (!this.activeCar) {
      this.isDrifting = false;
      return;
    }
    const car = this.activeCar;

    // Read unified desktop + mobile driving input from PlayerController
    let throttle = 0;
    let steerIn = 0;
    let handbrake = false;
    if (!player.photoMode) {
      if (player.keys.has('KeyW') || player.keys.has('ArrowUp')) throttle += 1;
      if (player.keys.has('KeyS') || player.keys.has('ArrowDown')) throttle -= 1;
      if (player.keys.has('KeyA') || player.keys.has('ArrowLeft')) steerIn += 1;
      if (player.keys.has('KeyD') || player.keys.has('ArrowRight')) steerIn -= 1;
      handbrake = player.keys.has('Space');
      if (Math.hypot(player.joy.x, player.joy.y) > 0.08) {
        throttle += -player.joy.y;
        steerIn += -player.joy.x;
      }
    }
    throttle = THREE.MathUtils.clamp(throttle, -1, 1);
    steerIn = THREE.MathUtils.clamp(steerIn, -1, 1);

    this._stepCarMotion(car, cdt, throttle, steerIn, handbrake);
    car.headMat.emissiveIntensity = Math.max(1.2, nightGlow);
    car.tailMat.emissiveIntensity = car.braking ? 3.8 : 0.85;
    if (car.beamMat) car.beamMat.opacity = nightF > 0.18 ? Math.min(0.95, (nightF - 0.18) * 1.25) : 0;

    // Drift tire smoke & dark asphalt skid marks when handbraking or hard-cornering!
    const absSpd = Math.abs(car.speed);
    this.isDrifting = (handbrake && absSpd > 3.6) || (absSpd > 11.5 && Math.abs(car.steer) > 0.22);
    if (this.isDrifting) {
      const fX = -Math.sin(car.yaw), fZ = -Math.cos(car.yaw);
      const rX = Math.cos(car.yaw), rZ = -Math.sin(car.yaw);
      this._smokeTimer += cdt;
      if (this._smokeTimer >= 0.045) {
        this._smokeTimer = 0;
        for (const side of [-0.82, 0.82]) {
          const slot = this._smokePool.find((x) => x.life <= 0);
          if (!slot) break;
          slot.life = slot.maxLife;
          slot.sp.visible = true;
          slot.sp.position.set(
            car.pos.x - fX * 1.48 + rX * side,
            car.pos.y + 0.24,
            car.pos.z - fZ * 1.48 + rZ * side,
          );
          slot.vx = (Math.random() - 0.5) * 0.9;
          slot.vy = 0.75 + Math.random() * 0.5;
          slot.vz = (Math.random() - 0.5) * 0.9;
        }
      }
      this._skidTimer += cdt;
      if (this._skidTimer >= 0.055 && this._skidInst) {
        this._skidTimer = 0;
        for (const side of [-0.82, 0.82]) {
          const wx = car.pos.x - fX * 1.48 + rX * side;
          const wz = car.pos.z - fZ * 1.48 + rZ * side;
          this._skidDummy.position.set(wx, this._groundY(wx, wz) + 0.035, wz);
          this._skidDummy.rotation.set(0, car.yaw, 0);
          this._skidDummy.scale.set(1, 1, 1);
          this._skidDummy.updateMatrix();
          this._skidInst.setMatrixAt(this._skidCursor, this._skidDummy.matrix);
          this._skidCursor = (this._skidCursor + 1) % 96;
        }
        this._skidInst.instanceMatrix.needsUpdate = true;
      }
    }

    // Sync player logical position & physics proxy to car seat
    player.pos.copy(car.pos);
    player.pos.y += 0.4;
    this.physics.teleport(car.pos.x, car.pos.y, car.pos.z);

    // Update GTA dynamic chase camera
    this._updateChaseCamera(cdt, car, player, camera);
  }

  _stepCarMotion(car, dt, throttle, steerIn, handbrake) {
    car.throttle = throttle;
    const maxFwd = 27.0; // ~97 km/h
    const maxRev = -9.5; // ~34 km/h

    let braking = false;
    if (handbrake) {
      braking = true;
      car.speed *= Math.exp(-2.8 * dt);
    } else if (throttle > 0.05) {
      if (car.speed < -0.5) {
        braking = true;
        car.speed += 28.0 * dt;
      } else {
        const power = 24.5 * (1 - Math.max(0, car.speed) / (maxFwd * 1.15));
        car.speed = Math.min(maxFwd, car.speed + power * throttle * dt);
      }
    } else if (throttle < -0.05) {
      if (car.speed > 0.6) {
        braking = true;
        car.speed -= 27.0 * dt;
      } else {
        car.speed = Math.max(maxRev, car.speed + 11.5 * throttle * dt);
      }
    } else {
      // Natural rolling resistance
      car.speed *= Math.exp(-1.15 * dt);
      if (Math.abs(car.speed) < 0.08) car.speed = 0;
    }
    car.braking = braking || car.speed < -0.4;

    // Smooth speed-sensitive steering + handbrake drift slip
    const absSpd = Math.abs(car.speed);
    const maxSteer = THREE.MathUtils.lerp(0.54, 0.24, Math.min(1, absSpd / 24));
    const targetSteer = steerIn * maxSteer;
    car.steer += (targetSteer - car.steer) * (1 - Math.exp(-12 * dt));

    const dirSign = car.speed >= -0.05 ? 1 : -1;
    const turnScale = THREE.MathUtils.clamp(absSpd / 3.8, 0, 1) * (handbrake && absSpd > 5 ? 1.48 : 1.0);
    const yawRate = car.steer * 3.15 * turnScale * dirSign;
    car.yaw += yawRate * dt;

    const targetDrift = handbrake && absSpd > 4.5 ? steerIn * 0.26 : steerIn * Math.min(0.06, absSpd * 0.0025);
    car.driftAngle += (targetDrift - car.driftAngle) * (1 - Math.exp(-7 * dt));

    // Forward direction (Ferrari front is -Z)
    const moveYaw = car.yaw - car.driftAngle * 0.45;
    const fwdX = -Math.sin(moveYaw);
    const fwdZ = -Math.cos(moveYaw);
    const nx = car.pos.x + fwdX * car.speed * dt;
    const nz = car.pos.z + fwdZ * car.speed * dt;

    if (!this._collidesAt(nx, nz)) {
      car.pos.x = nx;
      car.pos.z = nz;
    } else if (!this._collidesAt(nx, car.pos.z)) {
      car.pos.x = nx;
      car.speed *= 0.65;
    } else if (!this._collidesAt(car.pos.x, nz)) {
      car.pos.z = nz;
      car.speed *= 0.65;
    } else {
      car.speed = -car.speed * 0.28;
    }

    // Terrain 4-corner height + smooth pitch/roll alignment
    const fX = -Math.sin(car.yaw), fZ = -Math.cos(car.yaw);
    const rX = Math.cos(car.yaw), rZ = -Math.sin(car.yaw);
    const gyC = this._groundY(car.pos.x, car.pos.z);
    const gyF = this._groundY(car.pos.x + fX * 1.4, car.pos.z + fZ * 1.4);
    const gyB = this._groundY(car.pos.x - fX * 1.4, car.pos.z - fZ * 1.4);
    const gyR = this._groundY(car.pos.x + rX * 0.9, car.pos.z + rZ * 0.9);
    const gyL = this._groundY(car.pos.x - rX * 0.9, car.pos.z - rZ * 0.9);
    car.pos.y += (gyC - car.pos.y) * (1 - Math.exp(-18 * dt));

    const slopePitch = THREE.MathUtils.clamp(Math.atan2(gyF - gyB, 2.8), -0.26, 0.26);
    const slopeRoll = THREE.MathUtils.clamp(Math.atan2(gyL - gyR, 1.8), -0.22, 0.22);

    // Dynamic chassis suspension roll & acceleration/braking pitch
    const latAccel = THREE.MathUtils.clamp(yawRate * absSpd * 0.0085, -0.07, 0.07);
    const lonAccel = braking ? -0.038 : throttle * 0.022;
    car.bodyRoll += (latAccel - car.bodyRoll) * (1 - Math.exp(-9 * dt));
    car.bodyPitch += (lonAccel - car.bodyPitch) * (1 - Math.exp(-9 * dt));

    car.root.position.copy(car.pos);
    car.root.rotation.set(0, car.yaw, 0);
    car.bodyWrap.rotation.set(slopePitch + car.bodyPitch, car.driftAngle * 0.55, slopeRoll + car.bodyRoll);

    // Front wheel steering, live steering wheel turn & 4-wheel rolling
    for (const p of car.frontPivots) p.rotation.y = car.steer;
    if (car.steerWheel) car.steerWheel.rotation.z = car.steer * 2.6;
    const rollDelta = (car.speed * dt) / 0.36;
    for (const w of car.wheels) w.rotation.x -= rollDelta;
  }

  _updateChaseCamera(dt, car, player, camera) {
    // Detect mouse/touch look movement; if idle while driving, smoothly recenter camera behind rear bumper!
    if (Math.abs(player.targetYaw - this.lastPlayerYaw) > 0.003) {
      this.manualLookTimer = 1.65;
      this.lastPlayerYaw = player.targetYaw;
    } else if (this.manualLookTimer > 0) {
      this.manualLookTimer -= dt;
    }

    if (this.manualLookTimer <= 0 && Math.abs(car.speed) > 1.2) {
      const targetCamYaw = car.speed >= 0 ? car.yaw : car.yaw + Math.PI;
      let diff = ((targetCamYaw - player.targetYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      const followRate = 1 - Math.exp(-3.8 * dt);
      player.targetYaw += diff * followRate;
      player.yaw = player.targetYaw;
      player.targetPitch += (-0.15 - player.targetPitch) * followRate;
      player.pitch = player.targetPitch;
      this.lastPlayerYaw = player.targetYaw;
    } else if (document.pointerLockElement !== player.dom) {
      const s = 1 - Math.exp(-28 * dt);
      player.yaw += (player.targetYaw - player.yaw) * s;
      player.pitch += (player.targetPitch - player.pitch) * s;
    }

    const spdFrac = Math.min(1, Math.abs(car.speed) / 26);
    const pitch = THREE.MathUtils.clamp(player.pitch, -0.65, 0.38);
    const desiredDist = 6.2 + spdFrac * 1.1;

    // Camera sits behind car along +sin(yaw), +cos(yaw)
    const dirX = Math.sin(player.yaw) * Math.cos(pitch);
    const dirY = -Math.sin(pitch);
    const dirZ = Math.cos(player.yaw) * Math.cos(pitch);

    const anchorX = car.pos.x;
    const anchorY = car.pos.y + 1.55;
    const anchorZ = car.pos.z;

    const safeDist = this.physics.raycastCamera(anchorX, anchorY, anchorZ, dirX, dirY, dirZ, desiredDist);
    const goalX = anchorX + dirX * safeDist;
    const goalY = Math.max(this._groundY(goalX, anchorZ + dirZ * safeDist) + 0.65, anchorY + dirY * safeDist + 0.55);
    const goalZ = anchorZ + dirZ * safeDist;

    const lookGoalX = car.pos.x - Math.sin(car.yaw) * 3.0;
    const lookGoalY = car.pos.y + 1.18;
    const lookGoalZ = car.pos.z - Math.cos(car.yaw) * 3.0;

    if (!this.camInited) {
      this.camPos.set(goalX, goalY, goalZ);
      this.camLook.set(lookGoalX, lookGoalY, lookGoalZ);
      this.camInited = true;
    } else {
      const posBlend = 1 - Math.exp(-14 * dt);
      const lookBlend = 1 - Math.exp(-18 * dt);
      this.camPos.x += (goalX - this.camPos.x) * posBlend;
      this.camPos.y += (goalY - this.camPos.y) * posBlend;
      this.camPos.z += (goalZ - this.camPos.z) * posBlend;
      this.camLook.x += (lookGoalX - this.camLook.x) * lookBlend;
      this.camLook.y += (lookGoalY - this.camLook.y) * lookBlend;
      this.camLook.z += (lookGoalZ - this.camLook.z) * lookBlend;
    }

    camera.position.copy(this.camPos);
    camera.lookAt(this.camLook);

    // Dynamic GTA speed FOV boost (55° idle -> 66° at full throttle)
    if (!player.photoMode) {
      const targetFov = 55 + spdFrac * 11;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-6 * dt));
        camera.updateProjectionMatrix();
      }
    }
  }
}
