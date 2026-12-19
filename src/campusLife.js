import { nearbyInstances } from './perfOptimizer.js';
import { buildAxisGarden } from './axisGarden.js';
import { distantCycle, makeParkedBicycleParts } from './campusTransport.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { vehiclePose } from './motion.js';
import { buildSeats } from './seating.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeSignTexture } from './textures.js';
import { getSoftContactAoTexture } from './photoRealShader.js';
import { batchStaticContainer } from './perfOptimizer.js';

/**
 * Photorealistic campus life & atmosphere (v21):
 * - 5 detailed white NCU Campus Shuttles ("校园小白车") cruising real OSM Wusi Ave & Yinke Rd
 * - Modern steel-and-glass shuttle stop shelters with illuminated route maps & wayfinding totems
 * - Instanced rows of campus shared bikes and student e-scooters
 * - Wind-rippling crimson campus banners, West Campus CaiNiao Parcel Station (菜鸟驿站) & 4-color sorted trash kiosks
 * - Graceful white swans gliding on Runxi Lake + circling white egrets overhead
 * - Stone-curbed landscaped campus flowerbeds with organic layered botanical foliage
 */
export function buildCampusLife({ world, terrain, textures, env, propLib, physics, quality, characters }) {
  const root = new THREE.Group();
  root.name = 'campus-life';

  const shuttles = _buildShuttleBuses(root, world.roads || [], terrain, env, characters);
  const busStops = _buildBusStopsAndWayfinding(root, terrain, textures, propLib, quality);
  _buildCampusBikesAndScooters(root, terrain, physics, quality);
  const bannerAnim = _buildCampusLifeStructures(root, terrain, textures, env, physics);
  _buildStreetMicroProps(root, terrain, textures, env, physics, quality);
  const wildlife = _buildSwansAndBirds(root);
  _buildFlowerbeds(root, terrain, textures, propLib, physics, quality);

  const scenicBenches=buildSeats(root,terrain,physics,textures,quality);

  const findNearestShuttleOrStop = (px, pz) => {
    let bestShuttle = null;
    let bestDist = Infinity;
    for (const s of shuttles) {
      const d = Math.hypot(s.pos.x - px, s.pos.z - pz);
      if (d < bestDist) { bestDist = d; bestShuttle = s; }
    }
    if (bestShuttle && bestDist <= 9.5) {
      return { shuttle: bestShuttle, dist: bestDist, atStop: false, label: bestShuttle.routeName };
    }
    for (const st of busStops) {
      const d = Math.hypot(st.x - px, st.z - pz);
      if (d <= 8.0 && bestShuttle && bestDist <= 13) {
        return { shuttle: bestShuttle, dist: d, atStop: true, label: st.name };
      }
    }
    return null;
  };

  const findNearestBench = (px, pz) => {
    let best = null;
    let bestDist = 1.52;
    for (const b of scenicBenches) {
      // 从靠背外侧、远处或扶手后方不能隔空坐下。
      const front=(b.x-px)*Math.sin(b.yaw)+(b.z-pz)*Math.cos(b.yaw);
      if(front<.45)continue;
      const d = Math.hypot(b.x - px, b.z - pz);
      if (d < bestDist) { bestDist = d; best = b; }
    }
    return best;
  };

  return {
    root,
    shuttles,
    busStops,
    scenicBenches,
    findNearestShuttleOrStop,
    findNearestBench,
    update(dt, elapsed, playerPos) {
      for (const s of shuttles) s.update(dt, playerPos);
      wildlife.update(dt, elapsed);
      bannerAnim(elapsed);
    },
  };
}

function _buildShuttleBuses(root, roads, terrain, env, characters) {
  const byName = (prefix) => roads.filter((r) => r.name && r.name.startsWith(prefix) && r.pts?.length >= 2);

  function chainRoadGroup(list) {
    if (!list.length) return [];
    const segs = list.map((r) => r.pts.map((p) => [p[0], p[1]]));
    let chain = segs.shift();
    let progressed = true;
    while (segs.length && progressed) {
      progressed = false;
      const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        if (dist(chain.at(-1), s[0]) < 15) chain = chain.concat(s.slice(1));
        else if (dist(chain.at(-1), s.at(-1)) < 15) chain = chain.concat(s.slice(0, -1).reverse());
        else if (dist(chain[0], s.at(-1)) < 15) chain = s.concat(chain.slice(1));
        else if (dist(chain[0], s[0]) < 15) chain = s.slice().reverse().concat(chain.slice(1));
        else continue;
        segs.splice(i, 1); progressed = true; break;
      }
    }
    return chain;
  }

  const wusi = chainRoadGroup([...byName('五四东'), ...byName('五四中'), ...byName('五四西')]);
  const yinke = chainRoadGroup([...byName('寅恪北'), ...byName('寅恪中'), ...byName('寅恪南')]);

  const routes = [];
  if (wusi.length >= 4) routes.push(wusi);
  if (yinke.length >= 4) routes.push(yinke);
  routes.push([[-180,-314.6],[-58,-315],[139.8,-311.2],[246.1,-308.7],[269.2,-330.8],[307.1,-355.6],[322.2,-362.8]]);

  const whiteBody = new THREE.MeshStandardMaterial({ color: '#f3f5f8', roughness: 0.24, metalness: 0.18, envMapIntensity: 1.5 });
  const accentBlue = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.34, metalness: 0.22 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#87b4c4', roughness: .14, metalness: .18, envMapIntensity: 1.2, transparent: true, opacity: .28, depthWrite: false });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.82 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#171b21', roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.82, roughness: 0.25 });
  const bumperMat = new THREE.MeshStandardMaterial({ color: '#272e38', roughness: 0.65, metalness: 0.35 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: new THREE.Color('#ffe499'), emissiveIntensity: 0.65 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: new THREE.Color('#ef4444'), emissiveIntensity: 0.95 });
  env.registerLampMaterial(headMat);

  const roofSignMat = new THREE.MeshBasicMaterial({
    map: makeSignTexture('南昌大学 · 小白车', { bg: '#1e3a8a', fg: '#ffffff', border: '#93c5fd', w: 512, h: 96, fontSize: 44, shadow: false }),
  });

  function makeShuttleMesh() {
    const g = new THREE.Group();
    g.rotation.order = 'YXZ';
    function part(w, h, d, x, y, z, mat, radius = .025) {
      const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, radius), mat);
      mesh.position.set(x, y, z);
      g.add(mesh);
      return mesh;
    }
    function anchor(parent, x, y, z) {
      const point = new THREE.Object3D();
      point.position.set(x, y, z);
      parent.add(point);
      return point;
    }
    // Chassis stops at the cabin floor. The taller nose remains ahead of the driver's feet.
    const sideProfile = new THREE.Shape();
    sideProfile.moveTo(-2.3, 0.34);
    sideProfile.lineTo(2.42, 0.34);
    sideProfile.quadraticCurveTo(2.69, 0.35, 2.72, 0.61);
    sideProfile.quadraticCurveTo(2.65, 0.88, 2.36, 0.95);
    sideProfile.lineTo(1.96, 0.95);
    sideProfile.lineTo(1.78, 0.50);
    sideProfile.lineTo(-2.18, 0.50);
    sideProfile.lineTo(-2.3, 0.58);
    sideProfile.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(sideProfile, {
      depth: 1.66,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    bodyGeo.translate(0, 0, -0.83);
    bodyGeo.rotateY(-Math.PI / 2);
    const body = new THREE.Mesh(bodyGeo, whiteBody);
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);

    part(1.56, .036, 3.91, 0, .555, -.18, bumperMat, .012);
    for (const x of [-.88, .88]) {
      part(.037, .094, 4.55, x, .452, .12, accentBlue, .013);
      part(.13, .072, 2.85, x, .345, -.36, bumperMat);
      part(.044, .10, .14, x, .719, 2.06, rimMat);
      part(.058, .16, .22, x * 1.14, 1.54, 1.91, bumperMat);
      part(.018, .117, .17, x * 1.17, 1.54, 1.93, rimMat, .007);
    }
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.2, 0.22), bumperMat);
    bumperF.position.set(0, 0.42, 2.72);
    const bumperR = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.2, 0.18), bumperMat);
    bumperR.position.set(0, 0.42, -2.32);

    // Sloped wrap-around panoramic windshield with slender pillars
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.92, 0.06), glassMat);
    wind.position.set(0, 1.5, 2.12); wind.rotation.x = -0.28;
    part(1.57, .14, .34, 0, 1.035, 2.02, bumperMat, .055);
    part(.24, .046, .106, -.35, 1.117, 1.95, accentBlue, .016);
    const steering = anchor(g, -.35, 1.31, 1.355);
    steering.rotation.order = 'XYZ';
    steering.rotation.x = -.53;
    const wheelSteer = new THREE.Mesh(new THREE.TorusGeometry(.144, .019, 7, 18), tireMat);
    const steeringHub = new THREE.Mesh(new THREE.BoxGeometry(.19, .027, .023), bumperMat);
    steering.add(wheelSteer, steeringHub);
    const column = part(.065, .065, .56, -.35, 1.21, 1.62, bumperMat, .020);
    column.rotation.x = .38;
    steering.userData.noBatch = true;
    const driverGrips = [anchor(steering, .138, .027, -.025), anchor(steering, -.138, .02, -.025)];

    // Aerodynamic beveled fiberglass roof canopy
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-2.36, 0);
    roofShape.lineTo(2.36, 0);
    roofShape.quadraticCurveTo(2.42, 0.14, 2.1, 0.18);
    roofShape.lineTo(-2.15, 0.18);
    roofShape.quadraticCurveTo(-2.4, 0.14, -2.36, 0);
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: 1.72,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    roofGeo.translate(0, 2.02, -0.86);
    roofGeo.rotateY(-Math.PI / 2);
    const roof = new THREE.Mesh(roofGeo, whiteBody);
    roof.castShadow = true;

    for (const px of [-0.8, 0.8]) for (const pz of [-2.12, -0.7, 0.68, 1.88]) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 1.12, 10), bumperMat);
      pil.position.set(px, 1.5, pz);
      g.add(pil);
    }
    const seatY = .92;
    for (const z of [-1.48, -.35, .86]) {
      part(1.44, .12, .445, 0, seatY - .06, z, seatMat, .053);
      part(1.44, .43, .088, 0, 1.10, z - .219, seatMat, .038).rotation.x = -.10;
      for (const x of [-.57, .57]) {
        part(.10, .28, .095, x, .705, z, bumperMat);
        part(.09, .037, .36, x * 1.27, 1.11, z + .055, bumperMat, .013);
      }
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, 1.39, 8), rimMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, 1.342, z - .246);
      g.add(rail);
    }

    function seat(x, z, driver = false) {
      const origin = anchor(g, x, seatY - .49, z - .037);
      // +Z is the vehicle's nose. A rider facing the nose has their left hand on +X.
      const feet = [anchor(g, x + .115, .648, z + .46), anchor(g, x - .115, .648, z + .48)];
      const grips = driver ? driverGrips : [
        anchor(g, x + .117, 1.115, z + .32), anchor(g, x - .122, 1.095, z + .30),
      ];
      return {origin, feet, grips};
    }
    const riderSeat = seat(.34, -.35);
    for (const side of [-1, 1]) {
      part(.42,.095,.63,side*.98,.265,.20,bumperMat,.025);
      part(.39,.021,.59,side*.98,.321,.20,seatMat,.009);
      for (let i = 0; i < 4; i++) part(.31,.011,.022,side*.98,.335,.03 + i*.106,rimMat,.004);
      part(.055,.44,.059,side*.811,1.18,.58,rimMat,.021);
    }
    const passengers = [
      {seat: seat(-.35, .86, true), mode: 'driver'},
      {seat: seat(.34, -1.48), mode: 'passenger'},
    ];
    const signL = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.3), roofSignMat);
    signL.position.set(-0.92, 2.1, 0); signL.rotation.y = -Math.PI / 2;
    const signR = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.3), roofSignMat);
    signR.position.set(0.92, 2.1, 0); signR.rotation.y = Math.PI / 2;
    for (const lx of [-0.6, 0.6]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.08, 12), headMat);
      hl.rotation.x = Math.PI / 2; hl.position.set(lx, 0.74, 2.74);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), tailMat);
      tl.position.set(lx, 0.74, -2.31);
      g.add(hl, tl);
    }

    const wheels = [];
    for (const wx of [-0.86, 0.86]) for (const wz of [-1.42, 1.56]) {
      const wg = new THREE.Group();
      wg.userData.noBatch = true;
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.1, 10, 20), tireMat);
      tire.rotation.y = Math.PI / 2;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 14), rimMat);
      hub.rotation.z = Math.PI / 2;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.21, 10), bumperMat);
      cap.rotation.z = Math.PI / 2;
      wg.add(tire, hub, cap);
      const axle = anchor(g, wx, .34, wz);
      axle.add(wg);
      axle.userData.noBatch = true;
      wheels.push({axle, roll: wg, front: wz > 0});
    }
    g.add(bumperF, bumperR, wind, roof, signL, signR);
    batchStaticContainer(g);
    g.userData.noBatch = true;
    g.userData.viewRadius=185;
    return {g, wheels, steering, riderSeat, passengers};
  }

  function makePathSampler(pts) {
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    const total = cum.at(-1) || 1;
    return {
      total,
      sample(dist) {
        const d = Math.max(0, Math.min(total, dist));
        let lo = 0, hi = cum.length - 1;
        while (lo + 1 < hi) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
        const seg = (cum[hi] - cum[lo]) || 1;
        const t = (d - cum[lo]) / seg;
        const x = pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t;
        const z = pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t;
        const dx = pts[hi][0] - pts[lo][0], dz = pts[hi][1] - pts[lo][1];
        const l = Math.hypot(dx, dz) || 1;
        return { x, z, tx: dx / l, tz: dz / l };
      },
    };
  }

  const runners = [];
  const routeNames = ['五四大道观光线', '寅恪路湖畔线', '隆基路观光线'];
  const configs = [
    { rIdx: 0, startFrac: 0.15, dir: 1, speed: 7.4 },
    { rIdx: 0, startFrac: 0.58, dir: -1, speed: 7.1 },
    { rIdx: 0, startFrac: 0.85, dir: 1, speed: 6.9 },
    { rIdx: Math.min(1, routes.length - 1), startFrac: 0.25, dir: 1, speed: 6.8 },
    { rIdx: routes.length - 1, startFrac: 0.45, dir: 1, speed: 6.2 },
  ];

  configs.forEach((cfg, idx) => {
    const sampler = makePathSampler(routes[cfg.rIdx]);
    const {g, wheels, steering, riderSeat, passengers} = makeShuttleMesh();
    root.add(g);
    for (const [seatIndex, entry] of passengers.entries()) {
      const driver = entry.mode === 'driver';
      entry.inst = characters?.createInstance({
        variant: (idx + seatIndex) % 2 ? 'female' : 'male',
        topTint: driver ? '#628294' : ['#c8a796', '#b8cbc6', '#aebad6'][idx % 3],
        bottomTint: '#3f4851', appearance: idx * 2 + seatIndex + 70,
        scale: driver ? .96 : .95, castShadow: false,
      });
      if (!entry.inst) continue;
      entry.seat.origin.add(entry.inst.root);
      entry.inst.root.rotation.y = Math.PI;
      entry.inst.footShadow.visible = false;
      entry.inst.setState('Sit', 0);
      entry.inst.advance(.19 * idx);
    }
    let dist = sampler.total * cfg.startFrac;
    let dir = cfg.dir;
    let turning = 0;
    let velocity = cfg.speed;
    let initialized = false;
    let bodyLean = 0;
    let steeringAngle = 0;
    const lane = 1.9;
    const turnLength = Math.PI * lane;
    const seatWorld = new THREE.Vector3();
    const exitWorld = new THREE.Vector3();
    const routeName = routeNames[cfg.rIdx] || '校园观光环线';
    const runner = {
      id: `shuttle_${idx}`,
      routeName,
      group: g,
      pos: g.position,
      riderSeat,
      passengers,
      accessHold: false,
      get stationary() {return velocity < .095;},
      getSeatPose() {
        riderSeat.origin.getWorldPosition(seatWorld);
        exitWorld.set(-2.55, 0, riderSeat.origin.position.z);
        g.localToWorld(exitWorld);
        return {
          x: seatWorld.x, y: seatWorld.y, z: seatWorld.z, yaw: g.rotation.y + Math.PI,
          pitch: -g.rotation.x, roll: -g.rotation.z, inertia: bodyLean,
          exitX: exitWorld.x, exitZ: exitWorld.z,
        };
      },
      update(dt, playerPos) {
        const p = sampler.sample(dist);
        const before = sampler.sample(dist - 3);
        const after = sampler.sample(dist + 3);
        const bearing = Math.atan2(after.x - before.x, after.z - before.z);
        const remaining = dir > 0 ? sampler.total - dist : dist;
        const desired = runner.accessHold ? 0 : turning > 0 ? 2.9 : Math.min(cfg.speed, Math.sqrt(2.9 ** 2 + 3.8 * remaining));
        const previousSpeed = velocity;
        velocity = THREE.MathUtils.damp(velocity, desired, 3.6, dt);
        if (runner.accessHold && velocity < .085) velocity = 0;
        const step = dt * velocity;
        if (turning > 0) {
          turning += step;
          if (turning >= turnLength) {
            dist -= dir * (turning - turnLength);
            dir *= -1;
            turning = 0;
          }
        } else if (step >= remaining) {
          dist = dir > 0 ? sampler.total : 0;
          turning = Math.max(.0001, step - remaining);
        } else dist += dir * step;

        const point = sampler.sample(dist);
        const smoothBefore = sampler.sample(dist - 3);
        const smoothAfter = sampler.sample(dist + 3);
        const tangent = Math.atan2(smoothAfter.x - smoothBefore.x, smoothAfter.z - smoothBefore.z);
        const along = tangent + (dir < 0 ? Math.PI : 0);
        const angle = turning / lane;
        const across = lane * Math.cos(angle), forward = lane * Math.sin(angle);
        const x = point.x - Math.cos(along) * across + Math.sin(along) * forward;
        const z = point.z + Math.sin(along) * across + Math.cos(along) * forward;
        const heading = along + angle;
        const delta = heading - g.rotation.y;
        const turn = initialized ? Math.atan2(Math.sin(delta), Math.cos(delta)) : 0;
        const yaw = initialized ? g.rotation.y + turn * (1 - Math.exp(-11 * dt)) : heading;
        const fx = Math.sin(yaw), fz = Math.cos(yaw);
        const roadY = terrain.getWalkHeight(x, z);
        const frontY = terrain.getWalkHeight(x + fx * 1.56, z + fz * 1.56);
        const backY = terrain.getWalkHeight(x - fx * 1.42, z - fz * 1.42);
        const tilt = THREE.MathUtils.clamp(Math.atan2(backY - frontY, 2.98), -.11, .11);
        const height = Math.max(roadY, (frontY + backY) * .5) + .025;
        g.position.set(x, initialized ? THREE.MathUtils.damp(g.position.y, height, 15, dt) : height, z);
        bodyLean = THREE.MathUtils.damp(bodyLean, THREE.MathUtils.clamp((previousSpeed - velocity) * .16, -.035, .06), 5, dt);
        const bank = THREE.MathUtils.damp(g.rotation.z, THREE.MathUtils.clamp(turn * .20, -.042, .042), 9, dt);
        g.rotation.set(THREE.MathUtils.damp(g.rotation.x, tilt + bodyLean * .45, 9, dt), yaw, bank);
        initialized = true;
        const curve = Math.atan2(Math.sin(tangent - bearing), Math.cos(tangent - bearing));
        steeringAngle = THREE.MathUtils.damp(steeringAngle,
          THREE.MathUtils.clamp(turn * 1.55 + curve, -.46, .46), 8, dt);
        steering.rotation.z = -steeringAngle * 1.5;
        for (const {axle, roll, front} of wheels) {
          if (front) axle.rotation.y = steeringAngle;
          roll.rotation.x += step / .34;
        }
        const near = playerPos && (x - playerPos.x) ** 2 + (z - playerPos.z) ** 2 < 58 ** 2;
        for (const entry of passengers) {
          if (!entry.inst) continue;
          entry.inst.root.visible = Boolean(near);
          if (!near) continue;
          entry.inst.advance(dt);
          vehiclePose(entry.inst, entry.seat, entry.mode, bodyLean);
        }
      },
    };
    runner.update(0.016);
    runners.push(runner);
  });
  return runners;
}

function _buildBusStopsAndWayfinding(root, terrain, textures, propLib, quality) {
  const steel = new THREE.MeshStandardMaterial({ color: '#2b3440', metalness: 0.72, roughness: 0.3, envMapIntensity: 1.4 });
  const glass = new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.38, roughness: 0.06, metalness: 0.25, envMapIntensity: 2.0 });
  const wood = new THREE.MeshStandardMaterial({
    map: textures.woodDeck.map,
    normalMap: textures.woodDeck.normalMap,
    color: '#c29970',
    roughness: 0.75,
  });

  const stops = [
    { name: '正校门站 · 校园小白车', x: 175, z: -206, rot: 0 },
    { name: '前湖图书馆站 · 校园小白车', x: -20, z: -229, rot: 0 },
    { name: '正气广场站 · 校园小白车', x: 405, z: -492, rot: 0.7 },
    { name: '智慧之眼 · 主教站', x: 240, z: -968, rot: 1.57 },
    { name: '白帆体育场 · 二号门站', x: 966, z: -618, rot: 0 },
    { name: '修贤园 · 学生公寓站', x: -458, z: -170, rot: 1.57 },
  ];
  for (const st of stops) {
    const g = new THREE.Group();
    g.position.set(st.x, terrain.getWalkHeight(st.x, st.z), st.z);
    g.rotation.y = st.rot;

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 1.75), steel);
    canopy.position.set(0, 2.65, 0); canopy.castShadow = true;
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.2, 0.08), glass);
    backGlass.position.set(0, 1.4, -0.68);
    for (const px of [-1.95, 1.95]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.65, 10), steel);
      post.position.set(px, 1.32, -0.68); post.castShadow = true;
      g.add(post);
    }
    const realBench = propLib?.cloneProp('park_bench', { x: 0, y: 0, z: -0.22, rotY: 0, scale: 1.05 });
    if (realBench) {
      g.add(realBench);
    } else {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.46), wood);
      bench.position.set(0, 0.48, -0.25);
      g.add(bench);
    }
    const header = new THREE.Mesh(
      new THREE.PlaneGeometry(4.1, 0.44),
      new THREE.MeshBasicMaterial({ map: makeSignTexture(st.name, { bg: '#1e3a8a', fg: '#ffffff', border: '#60a5fa', w: 512, h: 64, fontSize: 28, shadow: false }) }),
    );
    header.position.set(0, 2.75, 0.88);
    // Illuminated campus shuttle loop route-map board mounted neatly on shelter side post
    const mapBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.38, 0.10), steel);
    mapBox.position.set(1.95, 1.48, 0.08);
    const mapFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 1.24),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture('前湖小白车', { bg: '#f8fafc', fg: '#1e3a8a', border: '#2563eb', w: 256, h: 384, fontSize: 34, sub: '1号线: 正门↔图书馆↔主教↔东区', shadow: false }),
      }),
    );
    mapFace.position.set(1.95, 1.48, 0.14);
    g.add(canopy, backGlass, header, mapBox, mapFace);
    if(quality.id==='low'){g.userData.batchBoundary=true;g.userData.viewRadius=154;}
    root.add(g);
  }

  const totems = [
    { x: 162, z: -38, rot: 0.55, title: '南昌大学 · 前湖校区', sub: '↑ 正校门 · 树人广场  |  ← 图书馆' },
    { x: -64, z: -242, rot: 1.57, title: '世纪广场 · 中轴线', sub: '← 图书馆  |  → 树人广场 · 正气广场' },
    { x: 462, z: -474, rot: 0, title: '正气广场 · 龙腾湖', sub: '↑ 智慧之眼 · 润溪湖  |  → 白帆体育场' },
    { x: 288, z: -956, rot: 0, title: '核心教学区 · 五四大道', sub: '↑ 智慧之眼 · 润溪湖  |  ← 建工/机电/外经楼' },
    { x: -454, z: -222, rot: 1.57, title: '西区生活园区', sub: '← 学生食堂 · 修贤园  |  ↓ 天健园 · 医学部' },
  ];
  for (const t of totems) {
    const g = new THREE.Group();
    g.position.set(t.x, terrain.getWalkHeight(t.x, t.z), t.z);
    g.rotation.y = t.rot;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.55, 0.2), steel);
    body.position.y = 1.28; body.castShadow = true;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 1.55),
      new THREE.MeshBasicMaterial({ map: makeSignTexture(t.title, { bg: '#0f172a', fg: '#fde68a', border: '#c99b2e', w: 384, h: 512, fontSize: 36, sub: t.sub, shadow: false }) }),
    );
    face.position.set(0, 1.58, 0.11);
    const faceB = face.clone();
    faceB.rotation.y = Math.PI;
    faceB.position.z = -0.11;
    g.add(body, face, faceB);
    if(quality.id==='low'){g.userData.batchBoundary=true;g.userData.viewRadius=108;}
    root.add(g);
  }
  return stops;
}

function _buildSwansAndBirds(root) {
  const white = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 });
  const beak = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.45 });
  const rippleMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.28, side: THREE.DoubleSide });

  const swans = [];
  const swanCenters = [
    { cx: 430, cz: -1150, r: 22, spd: 0.13 },
    { cx: 515, cz: -970, r: 34, spd: 0.11 },
    { cx: 560, cz: -945, r: 26, spd: -0.12 },
    { cx: 365, cz: -1185, r: 16, spd: 0.15 },
    { cx: 38, cz: -112, r: 20, spd: 0.12 },
    { cx: 18, cz: -96, r: 18, spd: -0.13 },
  ];
  swanCenters.forEach((sc, i) => {
    const g = new THREE.Group();
    g.userData.noBatch = true;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), white);
    body.scale.set(0.85, 0.72, 1.48); body.position.y = 0.18;
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.25, 0.28),
      new THREE.Vector3(0, 0.52, 0.36),
      new THREE.Vector3(0, 0.74, 0.44),
    ]);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, 0.065, 8, false), white);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), white);
    head.position.set(0, 0.75, 0.45);
    const bill = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 6), beak);
    bill.rotation.x = Math.PI / 2; bill.position.set(0, 0.73, 0.56);
    const wake = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.58, 18), rippleMat);
    wake.rotation.x = -Math.PI / 2; wake.position.y = 0.03;
    g.userData.viewRadius=95;
    g.add(body, neck, head, bill, wake);
    root.add(g);
    swans.push({ g, ...sc, phase: i * 1.1 });
  });

  const birds = [];
  // Graceful white Poyang-Lake egrets (白鹭) soaring over Runxi Lake, Library sky & Main Gate!
  for (let i = 0; i < 18; i++) {
    const g = new THREE.Group();
    g.userData.noBatch = true;
    const wGeo = new THREE.PlaneGeometry(0.92, 0.24);
    wGeo.translate(0.46, 0, 0);
    const wingR = new THREE.Mesh(wGeo, white);
    const wingL = new THREE.Mesh(wGeo, white);
    wingL.rotation.y = Math.PI;
    g.userData.viewRadius=145;
    g.add(wingL, wingR);
    root.add(g);
    const zone = i % 3;
    birds.push({
      g, wingL, wingR,
      cx: zone === 0 ? 410 : zone === 1 ? 65 : 170,
      cz: zone === 0 ? -1120 : zone === 1 ? -265 : -45,
      r: 48 + (i % 6) * 24,
      y: 24 + (i % 5) * 9,
      spd: (i % 2 ? 0.14 : -0.12) * (0.82 + (i % 3) * 0.16),
      phase: i * 0.72,
    });
  }

  return {
    update(dt, elapsed) {
      for (const s of swans) {
        const a = elapsed * s.spd + s.phase;
        const x = s.cx + Math.cos(a) * s.r;
        const z = s.cz + Math.sin(a) * s.r;
        s.g.position.set(x, 0.04 + Math.sin(elapsed * 2.2 + s.phase) * 0.02, z);
        s.g.rotation.y = Math.atan2(-Math.sin(a) * s.spd, Math.cos(a) * s.spd);
      }
      for (const b of birds) {
        const a = elapsed * b.spd + b.phase;
        const x = b.cx + Math.cos(a) * b.r;
        const z = b.cz + Math.sin(a) * b.r;
        b.g.position.set(x, b.y + Math.sin(elapsed * 0.9 + b.phase) * 2.2, z);
        b.g.rotation.y = Math.atan2(-Math.sin(a) * b.spd, Math.cos(a) * b.spd);
        const flap = Math.sin(elapsed * 7.2 + b.phase * 3) * 0.44;
        b.wingL.rotation.z = flap;
        b.wingR.rotation.z = flap;
      }
    },
  };
}

function _buildFlowerbeds(root, terrain, textures, propLib, physics, quality) {
  const curb = new THREE.MeshStandardMaterial({
    map: textures.graniteWall.map, normalMap: textures.graniteWall.normalMap,
    roughnessMap: textures.graniteWall.roughnessMap, color: '#c8c3b9', roughness: .81,
  });
  const earth = new THREE.MeshStandardMaterial({color:'#66553d',roughness:.98});
  const low = quality?.id === 'low';
  const gardenSpots = [
    {name:'树人广场', spots:[[172,-242,0],[208,-242,0],[172,-290,0],[208,-290,0]], width: 9.6, tone: 0},
    {name:'图书馆', spots:[[-86,-248,0],[-86,-280,0]], width: 9.6, tone: 2},
    {name:'正气广场', spots:[[459,-479,0],[505,-479,0]], width: 5.4, tone: 1, added: true},
    {name:'智慧之眼', spots:[[276,-954,.15],[326,-954,-.15]], width: 6.3, tone: 4, added: true},
    {name:'综合体育馆', spots:[[980,-468,0],[1020,-468,0]], width: 5.9, tone: 1, added: true},
    {name:'学生食堂', spots:[[-442,-239,Math.PI/2],[-454,-266,Math.PI/2]], width: 4.1, tone: 3, added: true},
    {name:'修贤园', spots:[[-538,-148,0],[-510,-149,0]], width: 5.6, tone: 0, added: true},
    {name:'人文楼', spots:[[-363,-249,0],[-360,-278,0]], width: 4.5, tone: 2, added: true},
    {name:'智华科技楼', spots:[[154,-1087,0]], width: 5.0, tone: 4, added: true},
    {name:'西区驿站', spots:[[-470,-191,0]], width: 3.6, tone: 3, added: true},
    {name:'医学部', spots:[[-605,976,0],[-557,976,0]], width: 4.8, tone: 2, added: true},
  ];
  for (const {name, spots, width, tone, added} of gardenSpots) {
    const beds = [];
    const row = new THREE.Group();
    row.name = 'planting-' + name;
    row.userData.batchBoundary = true;
    row.userData.cullDist = low ? 100 : 140;
    row.userData.cullCenter = [spots[0][0],spots[0][1]];
    for (const [index,[x,z,yaw]] of spots.entries()) {
      const y = terrain.getWalkHeight(x,z);
      if (added && y < .4) continue;
      const depth = added ? 1.58 : 2.6;
      if (added) {
        const c=Math.cos(yaw),s=Math.sin(yaw);
        const samples=[[0,0],[-width/2,-depth/2],[-width/2,depth/2],[width/2,-depth/2],[width/2,depth/2]];
        if (samples.some(([dx,dz])=>Number.isFinite(terrain.street.height(x+dx*c+dz*s,z-dx*s+dz*c,-Infinity)))) continue;
      }
      const frame = new THREE.Group();
      frame.position.set(x,y,z);
      frame.rotation.y = yaw;
      const sill = new THREE.Mesh(new RoundedBoxGeometry(width,.34,depth,1,.05),curb);
      sill.position.y = .17;
      sill.receiveShadow = true;
      const soil = new THREE.Mesh(new THREE.BoxGeometry(width-.19,.044,depth-.20),earth);
      soil.position.y = .34;
      soil.receiveShadow = true;
      frame.add(sill,soil);
      const sh = propLib?.cloneProp('shrub', {x:-width*.29,y:.35,z:0,rotY:index+tone,scale:added?.45:.62});
      if (sh) frame.add(sh);
      row.add(frame);
      if (added) physics.addBox(x,y+.19,z,width*.5,.20,depth*.5,yaw,'exterior');
      beds.push({x,z,w:width,d:depth,y:y+.365,angle:yaw,tone,tree:false});
    }
    buildAxisGarden(row,{x:0,z:0},beds,[],terrain,low,false);
    root.add(row);
  }
}

/**
 * Phase 5 (v21): High-density Instanced Chinese University Shared Bikes (美团黄/哈啰蓝/青桔青)
 * & Student E-Scooters parked neatly outside Library, Wisdom Eye, Canteen, Dorms & Gym!
 * Bicycles share the moving model and are instanced per row. Scooters use three merged parts.
 */
function _buildCampusBikesAndScooters(root, terrain, physics, quality) {
  const isLow = quality?.id === 'low';
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  let seed = 20261210;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const addTube = (arr, x1, y1, z1, x2, y2, z2, r = 0.022, segs = 6) => {
    const p1 = new THREE.Vector3(x1, y1, z1);
    const p2 = new THREE.Vector3(x2, y2, z2);
    const dir = p2.clone().sub(p1);
    const len = dir.length();
    if (len < 1e-4) return;
    const g = new THREE.CylinderGeometry(r, r, len, segs);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    g.applyQuaternion(q);
    g.translate((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
    arr.push(g.toNonIndexed());
  };

  // --- 2. Student Campus E-Scooter merged 3-material template (Dark Tires/Seat, Chrome, Painted Fairing/Box) ---
  const sDark = [];
  const sChrome = [];
  const sPaint = [];
  for (const wz of [-0.56, 0.56]) {
    const tire = new THREE.TorusGeometry(0.22, 0.065, 8, 14);
    tire.rotateY(Math.PI / 2);
    tire.translate(0, 0.27, wz);
    sDark.push(tire.toNonIndexed());
    const hub = new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10);
    hub.rotateZ(Math.PI / 2);
    hub.translate(0, 0.27, wz);
    sChrome.push(hub.toNonIndexed());
  }
  const deck = new RoundedBoxGeometry(.38, .11, .69, 1, .045);
  deck.translate(0, 0.34, 0.02);
  sDark.push(deck);
  const seat = new RoundedBoxGeometry(.32, .10, .58, 1, .042);
  seat.translate(0, 0.80, -0.24);
  sDark.push(seat);
  // Front leg-shield cowl, rear side fairing, fender & rear helmet box (painted per-instance!)
  const frontCowl = new RoundedBoxGeometry(.34, .55, .20, 1, .079);
  frontCowl.rotateX(-0.18);
  frontCowl.translate(0, 0.68, 0.44);
  sPaint.push(frontCowl);
  const rearBody = new RoundedBoxGeometry(.36, .34, .63, 1, .092);
  rearBody.translate(0, 0.56, -0.28);
  sPaint.push(rearBody);
  const topBox = new RoundedBoxGeometry(.34, .23, .32, 1, .08);
  topBox.translate(0, 0.94, -0.68);
  sPaint.push(topBox);
  sChrome.push(new RoundedBoxGeometry(.21, .057, .045, 1, .021).translate(0, .85, .55));
  sDark.push(new RoundedBoxGeometry(.271, .064, .21, 1, .026).translate(0, .353, .55));
  addTube(sDark, -.125, .30, -.06, -.19, .01, -.16, .012);
  // Handlebar, front fork & mirrors (chrome)
  addTube(sChrome, -0.10, 0.28, 0.56, -0.10, 0.98, 0.42, 0.022);
  addTube(sChrome, 0.10, 0.28, 0.56, 0.10, 0.98, 0.42, 0.022);
  addTube(sChrome, -0.34, 1.02, 0.38, 0.34, 1.02, 0.38, 0.020);
  for (const mx of [-0.26, 0.26]) {
    addTube(sChrome, mx, 1.02, 0.38, mx * 1.18, 1.18, 0.38, 0.010);
    const mir = new THREE.BoxGeometry(0.11, 0.06, 0.03);
    mir.translate(mx * 1.2, 1.20, 0.38);
    sDark.push(mir.toNonIndexed());
  }

  const scootDarkGeo = mergeGeometries(sDark, false);
  const scootChromeGeo = mergeGeometries(sChrome, false);
  const scootPaintGeo = mergeGeometries(sPaint, false);

  const darkMat = new THREE.MeshStandardMaterial({ color: '#1b2028', roughness: 0.88, metalness: 0.08 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.26, metalness: 0.82 });
  const paintMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.34, metalness: 0.22, envMapIntensity: 1.2 });

  // Authentic Chinese campus shared-bike brand colors (美团黄, 哈啰蓝, 青桔青, 学生自备单车)
  const bikePalette = ['#eab308', '#eab308', '#2563eb', '#2563eb', '#14b8a6', '#14b8a6', '#475569', '#b91c1c'];
  const scootPalette = ['#e5e7eb', '#263850', '#4f7368', '#a83630', '#dcd3c0', '#3b4252'];

  const bikeRows = [];
  const scootItems = [];

  const addRow = (targetArr, cx, cz, dirX, dirZ, count, spacing, faceYaw, isScooter = false) => {
    const actualCount = isLow ? Math.max(3, Math.ceil(count * 0.5)) : count;
    const len = (actualCount - 1) * spacing + 1.1;
    const midY = terrain.getWalkHeight(cx, cz);
    // Single clean row box collider so protagonist never clips through parked bikes/scooters!
    const rowAng = Math.atan2(dirX, dirZ);
    physics?.addBox(cx, midY + 0.55, cz, 0.95, 0.55, len * 0.5, rowAng, 'exterior');
    const items = isScooter ? targetArr : [];
    if (!isScooter) targetArr.push({x: cx, z: cz, items});
    for (let i = 0; i < actualCount; i++) {
      const off = (i - (actualCount - 1) * 0.5) * spacing;
      const x = cx + dirX * off + (rnd() - 0.5) * 0.08;
      const z = cz + dirZ * off + (rnd() - 0.5) * 0.08;
      const y = terrain.getWalkHeight(x, z);
      const jitterYaw = faceYaw + (rnd() - 0.5) * 0.22;
      const leanZ = (rnd() - 0.5) * 0.14 + (isScooter ? 0.05 : 0.08);
      items.push({ x, y, z, yaw: jitterYaw, leanZ, cIdx: Math.floor(rnd() * (isScooter ? scootPalette.length : bikePalette.length)) });
    }
  };

  // 1. Qianhu Library painted bicycle bays (world coords aligned with Phase 3 U-racks at local lx=±21, lz=28..41!)
  addRow(bikeRows, -98.5, -285.0, 1, 0, 14, 0.88, 0, false);
  addRow(bikeRows, -98.5, -243.0, 1, 0, 14, 0.88, Math.PI, false);
  // 2. Wisdom Eye (Main Teaching Building) south flanking bays (clear of reflecting pools & entry path!)
  addRow(bikeRows, 270.0, -962.5, 1, 0, 13, 0.88, Math.PI, false);
  addRow(scootItems, 330.0, -962.5, 1, 0, 8, 1.15, Math.PI, true);
  // 3. Student Canteen dining plaza north & south flanks
  addRow(bikeRows, -448.0, -269.0, 1, 0, 12, 0.88, 0, false);
  addRow(scootItems, -448.0, -231.0, 1, 0, 9, 1.15, Math.PI, true);
  // 4. Xiuxian Dormitory courtyard flanks (iconic packed student e-scooter & shared-bike rows!)
  addRow(bikeRows, -542.5, -153.5, 1, 0, 13, 0.88, 0, false);
  addRow(scootItems, -505.5, -153.5, 1, 0, 10, 1.12, 0, true);
  addRow(scootItems, -542.5, -141.5, 1, 0, 8, 1.15, Math.PI, true);
  // 5. Comprehensive Gym front apron wings
  addRow(bikeRows, 971.5, -496.0, 1, 0, 12, 0.88, Math.PI, false);
  addRow(scootItems, 1024.0, -496.0, 1, 0, 7, 1.15, Math.PI, true);
  // 6. Peace Plaza perimeter & Zhengqi Plaza approach bike stands
  addRow(bikeRows, 162.0, -222.5, 1, 0, 10, 0.88, Math.PI, false);
  addRow(bikeRows, 444.0, -476.0, 1, 0, 10, 0.88, Math.PI, false);

  const emitGroup = (items, dGeo, cGeo, pGeo, palette) => {
    if (!items.length) return;
    const dInst = new THREE.InstancedMesh(dGeo, darkMat, items.length);
    const cInst = new THREE.InstancedMesh(cGeo, chromeMat, items.length);
    const pInst = new THREE.InstancedMesh(pGeo, paintMat, items.length);
    dInst.castShadow = !isLow; dInst.receiveShadow = true;
    pInst.castShadow = !isLow; pInst.receiveShadow = true;
    dInst.userData.noBatch = true; cInst.userData.noBatch = true; pInst.userData.noBatch = true;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(0, it.yaw, it.leanZ);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      dInst.setMatrixAt(i, dummy.matrix);
      cInst.setMatrixAt(i, dummy.matrix);
      pInst.setMatrixAt(i, dummy.matrix);
      tint.set(palette[it.cIdx % palette.length]);
      pInst.setColorAt(i, tint);
    }
    dInst.instanceMatrix.needsUpdate = true;
    cInst.instanceMatrix.needsUpdate = true;
    pInst.instanceMatrix.needsUpdate = true;
    if (pInst.instanceColor) pInst.instanceColor.needsUpdate = true;
    dInst.computeBoundingBox(); dInst.computeBoundingSphere();
    cInst.computeBoundingBox(); cInst.computeBoundingSphere();
    pInst.computeBoundingBox(); pInst.computeBoundingSphere();
    const fleet=new THREE.Group();
    fleet.add(dInst,cInst,pInst);
    if(isLow)nearbyInstances(fleet,items.map(it=>[it.x,it.y,it.z]),110);
    root.add(fleet);
  };

  const bicycleParts = makeParkedBicycleParts();
  const shadow = {
    geometry: new THREE.PlaneGeometry(.68, 1.77).rotateX(-Math.PI / 2),
    material: new THREE.MeshBasicMaterial({
      map: getSoftContactAoTexture(), transparent: true, opacity: .54,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    }),
  };
  bicycleParts.push(shadow);
  for (const {x, z, items} of bikeRows) {
    const row = new THREE.Group();
    row.name = 'bicycle-parking';
    row.userData.noBatch = true;
    row.userData.cullCenter = [x, z];
    row.userData.cullDist = isLow ? 90 : 130;
    const far=new THREE.InstancedMesh(distantCycle(),new THREE.MeshStandardMaterial({roughness:.62}),items.length);
    row.add(far);
    for (const part of bicycleParts) {
      const {geometry, material, tinted} = part;
      const ground = part === shadow;
      const batch = new THREE.InstancedMesh(geometry, material, items.length);
      items.forEach((item, index) => {
        dummy.position.set(item.x, item.y + (ground ? .024 : 0), item.z);
        dummy.rotation.set(0, item.yaw + Math.PI, ground ? 0 : item.leanZ);
        dummy.updateMatrix();
        batch.setMatrixAt(index, dummy.matrix);
        if(tinted){
          batch.setColorAt(index,tint.set(bikePalette[item.cIdx]));
          far.setMatrixAt(index,dummy.matrix);
          far.setColorAt(index,tint.multiplyScalar(.59));
        }
      });
      batch.computeBoundingSphere();
      batch.castShadow = !isLow && tinted;
      row.add(batch);
    }
    let distant;
    row.updateDistanceDetail=(u,v,reset)=>{
      const simplified=Math.hypot(u-x,v-z)>(isLow?17:24)+(!reset&&distant===false?2:0);
      if(distant===simplified)return;
      distant=simplified;
      for(const mesh of row.children)mesh.visible=mesh===far?simplified:!simplified;
    };
    root.add(row);
  }
  emitGroup(scootItems, scootDarkGeo, scootChromeGeo, scootPaintGeo, scootPalette);
}

/**
 * Phase 5 (v21): Authentic Chinese University Campus Life Micro-Architecture:
 * - Wind-rippling crimson campus banners strung cleanly over walkways (clear walk height 3.3m)
 * - West Campus CaiNiao Parcel Pickup Station (菜鸟驿站) with yellow parcel racks & stacked boxes
 * - 4-Color Covered Campus Sorted Trash Kiosks (四分类环保垃圾亭)
 */
function _buildCampusLifeStructures(root, terrain, textures, env, physics) {
  const steelMat = new THREE.MeshStandardMaterial({ color: '#27303c', metalness: 0.72, roughness: 0.34 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.62 });
  const cainiaoBlue = new THREE.MeshStandardMaterial({ color: '#1d66d6', roughness: 0.38, metalness: 0.18 });
  const rackYellow = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.48, metalness: 0.25 });
  const boxCardboard = new THREE.MeshStandardMaterial({ color: '#c49a6c', roughness: 0.86 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#c8e4f8', transparent: true, opacity: 0.36, roughness: 0.08, metalness: 0.2 });

  // 1. Wind-rippling Campus Red Banners (校园红色横幅)
  const bannerAnimList = [];
  const banners = [
    { x: 274, z: -946, rotY: 0, text: '格物致新 厚德泽人 · 青春逐梦前湖新征程' },
    { x: -450, z: -222, rotY: Math.PI / 2, text: '光盘行动从我做起 · 文明用餐共建和谐校园' },
    { x: -536, z: -136, rotY: 0, text: '文明骑行 · 请将共享单车与电动车规范停放至线内' },
  ];
  for (const b of banners) {
    const gy = terrain.getWalkHeight(b.x, b.z);
    const g = new THREE.Group();
    g.position.set(b.x, gy, b.z);
    g.rotation.y = b.rotY;
    const span = 7.4;
    for (const px of [-span * 0.5, span * 0.5]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 4.3, 8), steelMat);
      pole.position.set(px, 2.15, 0); pole.castShadow = true;
      g.add(pole);
    }
    const clothGeo = new THREE.PlaneGeometry(span - 0.16, 0.82, 16, 2);
    const basePos = new Float32Array(clothGeo.attributes.position.array);
    const clothMat = new THREE.MeshStandardMaterial({
      map: makeSignTexture(b.text, { bg: '#b91c1c', fg: '#fef08a', w: 1024, h: 120, fontSize: 44, shadow: false }),
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    const cloth = new THREE.Mesh(clothGeo, clothMat);
    cloth.position.set(0, 3.68, 0);
    cloth.userData.noBatch = true;
    cloth.userData.cullDist = 180;
    cloth.userData.cullCenter = [b.x, b.z];
    g.add(cloth);
    root.add(g);
    bannerAnimList.push({ geo: clothGeo, base: basePos, phase: b.x * 0.13 });
  }

  // 2. West Campus CaiNiao Parcel Pickup Station ("菜鸟驿站 · 西区快递服务中心") on a crisp concrete apron with open multi-tier shelves!
  {
    const px = -476, pz = -194;
    const py = terrain.getWalkHeight(px, pz);
    const g = new THREE.Group();
    g.position.set(px, py, pz);
    g.rotation.y = Math.PI / 2;
    g.userData.batchBoundary = true;
    g.userData.cullDist = 260;
    g.userData.cullCenter = [px, pz];

    // Paved raised concrete courtyard apron pad cleanly above surrounding lawn (zero grass bleed!)
    const apronMat = new THREE.MeshStandardMaterial({
      map: textures.pbr?.granite_paving?.map || textures.graniteWall.map,
      normalMap: textures.pbr?.granite_paving?.normalMap || textures.graniteWall.normalMap,
      color: '#dbd8d0',
      roughness: 0.84,
    });
    const apronPad = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.72, 12.5), apronMat);
    apronPad.position.set(0, 0.04, 1.8); apronPad.receiveShadow = true;
    terrain.addFlatDeck(px + 1.8, pz, 6.25, 8.0, py + 0.40);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.24, 5.2), steelMat);
    plinth.position.set(0, 0.50, 0); plinth.receiveShadow = true;
    const body = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.2, 4.2), whiteMat);
    body.position.set(0, 2.22, -0.2); body.castShadow = true; body.receiveShadow = true;
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.92, 4.9), cainiaoBlue);
    fascia.position.set(0, 4.06, 0.1); fascia.castShadow = true;
    const cainiaoSignTex = makeSignTexture('菜鸟驿站 · 前湖西区快递服务中心', { bg: '#1d66d6', fg: '#ffffff', border: '#93c5fd', w: 920, h: 96, fontSize: 44, shadow: false });
    const cainiaoSignMat = new THREE.MeshStandardMaterial({
      map: cainiaoSignTex, emissive: '#60a5fa', emissiveMap: cainiaoSignTex, emissiveIntensity: 0, roughness: 0.35,
    });
    env.registerLampMaterial(cainiaoSignMat);
    const header = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 0.78), cainiaoSignMat);
    header.position.set(0, 4.06, 2.57);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.75, 0.12), glassMat);
    winGlass.position.set(0.6, 2.43, 1.92);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.14, 0.72), steelMat);
    counter.position.set(0.6, 1.53, 2.15);
    g.add(apronPad, plinth, body, fascia, header, winGlass, counter);

    // 方荫路步道看见的驿站背面。侧窗、压条和门楣依附主体，不占通道。
    const rear=header.clone();
    rear.rotation.y=Math.PI;rear.position.z=-2.37;
    g.add(rear);
    const trimPanel=(w,h,d,x,y,z,material)=>{
      const part=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
      part.position.set(x,y,z);part.receiveShadow=true;g.add(part);
    };
    for(const x of [-3.12,0,3.12]){
      trimPanel(2.65,1.04,.06,x,2.68,-2.32,steelMat);
      trimPanel(2.5,.89,.04,x,2.68,-2.36,glassMat);
      for(const offset of [-.42,.42])trimPanel(.05,.94,.07,x+offset,2.68,-2.37,steelMat);
      trimPanel(2.77,.07,.23,x,2.14,-2.39,whiteMat);
    }
    for(const side of [-1,1]){
      trimPanel(.06,1.29,2.68,side*4.81,2.45,-.23,steelMat);
      trimPanel(.045,1.13,2.53,side*4.85,2.45,-.23,glassMat);
      trimPanel(.085,1.18,.075,side*4.86,2.45,-.23,steelMat);
    }

    // Open 3-tier yellow steel parcel pickup shelf rack cleanly positioned beside (not intersecting!) the pickup counter!
    const rackX = -3.75, rackZ = 2.22;
    for (const lx of [-0.95, 0.95]) for (const lz of [-0.24, 0.24]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.82, 0.055), rackYellow);
      post.position.set(rackX + lx, 1.46, rackZ + lz); post.castShadow = true;
      g.add(post);
    }
    for (const sy of [0.83, 1.40, 1.96, 2.36]) {
      const tier = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.045, 0.54), rackYellow);
      tier.position.set(rackX, sy, rackZ); tier.receiveShadow = true;
      g.add(tier);
    }
    // Neatly stacked cardboard parcels both on the open pickup shelves AND on the counter!
    for (const [bx, by, bz, bw, bh, bd] of [
      [rackX - 0.55, 1.01, rackZ, 0.44, 0.30, 0.38], [rackX + 0.15, 0.98, rackZ, 0.38, 0.24, 0.34], [rackX + 0.65, 1.02, rackZ, 0.32, 0.32, 0.32],
      [rackX - 0.42, 1.58, rackZ, 0.48, 0.30, 0.36], [rackX + 0.38, 1.56, rackZ, 0.40, 0.26, 0.34],
      [rackX - 0.18, 2.12, rackZ, 0.42, 0.26, 0.34], [rackX + 0.48, 2.10, rackZ, 0.34, 0.22, 0.30],
      [-0.8, 1.74, 2.12, 0.42, 0.28, 0.34], [-0.15, 1.71, 2.10, 0.32, 0.22, 0.28],
      [0.65, 1.78, 2.14, 0.48, 0.36, 0.38], [1.45, 1.72, 2.12, 0.36, 0.24, 0.32],
      [2.35, 1.76, 2.10, 0.40, 0.32, 0.34], [2.35, 2.04, 2.10, 0.28, 0.22, 0.26],
    ]) {
      const pkg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), boxCardboard);
      pkg.position.set(bx, by, bz); pkg.rotation.y = bx * 0.3; pkg.castShadow = true;
      g.add(pkg);
    }
    root.add(g);
    physics?.addBox(px, py + 1.8, pz, 2.6, 1.8, 5.2, 0, 'exterior');
  }

  // 3. 4-Color Covered Campus Sorted Trash Kiosks ("四分类环保垃圾亭": 可回收/厨余/有害/其他)
  const binColors = [
    new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.46 }), // Recyclable Blue
    new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.46 }), // Kitchen Green
    new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.46 }), // Hazardous Red
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.52 }), // Other Grey
  ];
  const kioskSignMat = new THREE.MeshBasicMaterial({
    map: makeSignTexture('垃圾分类 · 共建绿色前湖', { bg: '#0f766e', fg: '#ffffff', border: '#5eead4', w: 512, h: 72, fontSize: 32, shadow: false }),
  });
  const kiosks = [
    [-86, -242, 0],
    [264, -953, 0],
    [-456, -238, Math.PI / 2],
    [-504, -158, Math.PI],
  ];
  for (const [kx, kz, krot] of kiosks) {
    const ky = terrain.getWalkHeight(kx, kz);
    const kg = new THREE.Group();
    kg.position.set(kx, ky, kz);
    kg.rotation.y = krot;
    kg.userData.batchBoundary = true;
    kg.userData.cullDist = 220;
    kg.userData.cullCenter = [kx, kz];
    for (const sx of [-1.45, 1.45]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.25, 0.10), steelMat);
      post.position.set(sx, 1.12, -0.35); post.castShadow = true;
      kg.add(post);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.14, 1.25), steelMat);
    roof.position.set(0, 2.28, 0); roof.rotation.x = 0.08; roof.castShadow = true;
    const kSign = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.36), kioskSignMat);
    kSign.position.set(0, 2.02, 0.58);
    kg.add(roof, kSign);
    for (let i = 0; i < 4; i++) {
      const bx = -1.05 + i * 0.70;
      const bin = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.92, 0.54), binColors[i]);
      bin.position.set(bx, 0.46, 0); bin.castShadow = true; bin.receiveShadow = true;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.10, 0.58), steelMat);
      lid.position.set(bx, 0.96, 0);
      kg.add(bin, lid);
    }
    root.add(kg);
    physics?.addBox(kx, ky + 1.1, kz, 1.65, 1.1, 0.62, krot, 'exterior');
  }

  return (elapsed) => {
    for (const b of bannerAnimList) {
      const pos = b.geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = b.base[i * 3];
        const edge = 1 - Math.abs(x) / 3.7;
        pos.setZ(i, Math.sin(x * 1.4 + elapsed * 3.2 + b.phase) * 0.085 * edge);
      }
      pos.needsUpdate = true;
    }
  };
}

/**
 * Phase v23 (#6 & #7): Unmistakable Chinese University Everyday Micro-Details:
 * - HiveBox Yellow/Black Smart Parcel Lockers (丰巢快递柜)
 * - Campus Traffic Regulatory Round Signs (限速20 / 禁止鸣笛) & Red Painted "消防通道 禁止停车" Stencils
 * - Runxi Lake "水深危险 请勿戏水" Safety Sign
 * - Outdoor Campus Basketball Hoops & 4 Green Steel Ping-Pong Tables beside Gym/Stadium!
 */
function _buildStreetMicroProps(root, terrain, textures, env, physics, quality) {
  const isLow = quality?.id === 'low';
  const dummy = new THREE.Object3D();

  // 2. HiveBox Yellow/Black Smart Parcel Lockers ("丰巢智能快递柜") beside Dormitory & Teaching Zone!
  const lockerTex = (() => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 512, 44);
    ctx.fillStyle = '#facc15';
    ctx.font = '800 24px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('丰巢 HiveBox · 24小时智能快递柜', 256, 22);
    // Crisp locker door grid
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 2;
    for (let x = 8; x < 504; x += 62) {
      for (let y = 52; y < 248; y += 38) {
        ctx.strokeRect(x, y, 58, 34);
      }
    }
    // Center black touchscreen & QR pickup scanner
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(212, 66, 86, 128);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(220, 76, 70, 56);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(236, 144, 38, 36);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const lockerBodyMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.55, metalness: 0.35 });
  const lockerFaceMat = new THREE.MeshStandardMaterial({
    map: lockerTex, emissive: '#fde047', emissiveMap: lockerTex, emissiveIntensity: 0, roughness: 0.36, metalness: 0.15,
  });
  env?.registerLampMaterial(lockerFaceMat);
  for (const [lx, lz, lrot] of [[-501, -142, 0], [262, -956, 0]]) {
    const ly = terrain.getWalkHeight(lx, lz);
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    lg.rotation.y = lrot;
    lg.userData.batchBoundary = true;
    lg.userData.cullDist = 220;
    lg.userData.cullCenter = [lx, lz];
    const cab = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.25, 0.68), lockerBodyMat);
    cab.position.set(0, 1.125, 0); cab.castShadow = true; cab.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.14, 1.15), lockerBodyMat);
    roof.position.set(0, 2.30, 0.18); roof.castShadow = true;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.72, 2.12), lockerFaceMat);
    face.position.set(0, 1.14, 0.35);
    lg.add(cab, roof, face);
    root.add(lg);
    physics?.addBox(lx, ly + 1.15, lz, 1.95, 1.15, 0.42, lrot, 'exterior');
  }

  // 3. Campus Traffic Regulatory Round Signs ("限速 20" / "禁止鸣笛") at 8 Campus Intersections!
  const makeRoundSignMat = (label, isSpeed) => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(128, 128, 120, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 24;
    ctx.beginPath(); ctx.arc(128, 128, 108, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (isSpeed) {
      ctx.font = '900 112px sans-serif';
      ctx.fillText(label, 128, 134);
    } else {
      ctx.font = '800 44px "Microsoft YaHei", sans-serif';
      ctx.fillText(label, 128, 130);
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(56, 56); ctx.lineTo(200, 200); ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.25, roughness: 0.32, metalness: 0.15, side: THREE.DoubleSide });
  };
  const speedSignMat = makeRoundSignMat('20', true);
  const noHornMat = makeRoundSignMat('禁鸣', false);
  const poleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.78, roughness: 0.30 });
  const trafficSpots = [
    [156, -152, 0.55, true], [194, -206, 0, false], [-26, -234, Math.PI / 2, true], [140, -234, Math.PI / 2, false],
    [392, -478, 0.4, true], [294, -938, 0, true], [-454, -208, Math.PI / 2, false], [962, -490, 0, true],
  ];
  for (const [tx, tz, rot, isSpd] of trafficSpots) {
    const ty = terrain.getWalkHeight(tx, tz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 2.75, 8), poleMat);
    pole.position.set(tx, ty + 1.38, tz); pole.castShadow = !isLow;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.36, 18), isSpd ? speedSignMat : noHornMat);
    disc.position.set(tx, ty + 2.55, tz);
    disc.rotation.y = rot;
    root.add(pole, disc);
  }

  // 4. Red Painted Ground Stencils ("消防通道 · 禁止停车") — crisp high-contrast traffic red!
  if (!isLow) {
    const fc = document.createElement('canvas');
    fc.width = 512; fc.height = 192;
    const fctx = fc.getContext('2d');
    fctx.clearRect(0, 0, 512, 192);
    fctx.fillStyle = 'rgba(220, 38, 38, 0.18)';
    fctx.fillRect(10, 10, 492, 172);
    fctx.strokeStyle = 'rgba(220, 38, 38, 0.96)';
    fctx.lineWidth = 14;
    fctx.strokeRect(10, 10, 492, 172);
    fctx.font = '900 54px "Microsoft YaHei", sans-serif';
    fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
    fctx.lineWidth = 6;
    fctx.strokeStyle = 'rgba(255, 250, 240, 0.88)';
    fctx.strokeText('消防通道 · 禁止停车', 256, 98);
    fctx.fillStyle = '#dc2626';
    fctx.fillText('消防通道 · 禁止停车', 256, 98);
    const fireTex = new THREE.CanvasTexture(fc);
    fireTex.colorSpace = THREE.SRGBColorSpace;
    const fireMat = new THREE.MeshStandardMaterial({
      map: fireTex, transparent: true, roughness: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6,
    });
    const fireSpots = [
      [-94, -236.5, 0],
      [-524, -138.0, 0],
      [-446, -248.0, Math.PI / 2],
      [984, -482.0, 0],
    ];
    const fireGeo = new THREE.PlaneGeometry(4.8, 1.75);
    fireGeo.rotateX(-Math.PI / 2);
    const fireInst = new THREE.InstancedMesh(fireGeo, fireMat, fireSpots.length);
    fireInst.userData.noBatch = true;
    fireSpots.forEach(([fx, fz, rot], i) => {
      dummy.position.set(fx, terrain.getWalkHeight(fx, fz) + 0.055, fz);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      fireInst.setMatrixAt(i, dummy.matrix);
    });
    fireInst.instanceMatrix.needsUpdate = true;
    root.add(fireInst);
  }

  // 5. Runxi Lake "水深危险 · 请勿戏水" Lakeside Safety Sign cleanly beside boardwalk & parapet (zero bridge wall clipping!)
  {
    const sx = 376.4, sz = -1212.2;
    const sy = terrain.getWalkHeight(sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = 2.68;
    sg.userData.batchBoundary = true;
    sg.userData.cullDist = 140;
    sg.userData.cullCenter = [sx, sz];
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.38, 0.08), lockerBodyMat);
    post.position.y = 0.69; post.castShadow = true;
    const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.60, 0.03), lockerBodyMat);
    backPlate.position.set(0, 1.24, 0.045);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(0.88, 0.56),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('水深危险 · 请勿戏水', { bg: '#facc15', fg: '#991b1b', border: '#18181b', w: 420, h: 256, fontSize: 40, sub: '润溪湖生态水域 · 爱护天鹅与水生植物', shadow: false }),
        roughness: 0.36,
      }),
    );
    board.position.set(0, 1.24, 0.065);
    sg.add(post, backPlate, board);
    root.add(sg);
  }

  // 6. Outdoor Campus Basketball Court (with painted court lines!) & 4 Green Steel Ping-Pong Tables beside Gym/Stadium (954, -510)!
  {
    const cx = 954, cz = -510;
    const cy = terrain.getWalkHeight(cx, cz);
    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    g.userData.batchBoundary = true;
    g.userData.cullDist = 260;
    g.userData.cullCenter = [cx, cz];
    const courtTex = (() => {
      const cc = document.createElement('canvas');
      cc.width = 512; cc.height = 896;
      const ctx = cc.getContext('2d');
      ctx.fillStyle = '#256347';
      ctx.fillRect(0, 0, 512, 896);
      // Reddish-terracotta paint keys on east half (basketball lane, leaving west strip for ping-pong tables!)
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(228, 42, 114, 152);
      ctx.fillRect(228, 702, 114, 152);
      // Crisp white court lines
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 6;
      ctx.strokeRect(138, 42, 294, 812);
      ctx.beginPath(); ctx.moveTo(138, 448); ctx.lineTo(432, 448); ctx.stroke();
      ctx.beginPath(); ctx.arc(285, 448, 52, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeRect(228, 42, 114, 152);
      ctx.strokeRect(228, 702, 114, 152);
      ctx.beginPath(); ctx.arc(285, 86, 128, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(285, 810, 128, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
      const t = new THREE.CanvasTexture(cc);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const courtSideMat = new THREE.MeshStandardMaterial({ color: '#1f523a', roughness: 0.86 });
    const courtTopMat = new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.80 });
    const tableGreen = new THREE.MeshStandardMaterial({ color: '#1b5e3a', roughness: 0.45 });
    const whiteTrim = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
    const hoopRed = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.36, metalness: 0.35 });
    const backboardGlass = new THREE.MeshStandardMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.52, roughness: 0.08 });

    // Outdoor concrete-apron sports pad with crisp painted court markings!
    const pad = new THREE.Mesh(new THREE.BoxGeometry(16, 0.16, 28), courtSideMat);
    pad.position.set(0, 0.08, 0); pad.receiveShadow = true;
    const courtDecal = new THREE.Mesh(new THREE.PlaneGeometry(15.9, 27.9), courtTopMat);
    courtDecal.rotation.x = -Math.PI / 2;
    courtDecal.position.set(0, 0.17, 0); courtDecal.receiveShadow = true;
    g.add(pad, courtDecal);
    terrain.addFlatDeck(cx, cz, 8, 14, cy + 0.16);

    // Twin outdoor basketball hoops aligned with painted keys (x = +0.9)
    for (const side of [-1, 1]) {
      const bz = side * 12.2;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), lockerBodyMat);
      post.position.set(0.9, 1.72, bz); post.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 1.15), lockerBodyMat);
      arm.position.set(0.9, 3.18, bz - side * 0.55);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.08, 0.06), backboardGlass);
      board.position.set(0.9, 3.35, bz - side * 1.08);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 14), hoopRed);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0.9, 3.02, bz - side * 1.38);
      g.add(post, arm, board, rim);
    }

    // 4 Authentic Chinese Campus Outdoor Green Ping-Pong Tables ("室外乒乓球台") flanking the side!
    for (let i = 0; i < 4; i++) {
      const tz = -7.5 + i * 5.0;
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.07, 1.52), tableGreen);
      top.position.set(-5.2, 0.90, tz); top.castShadow = true; top.receiveShadow = true;
      const net = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 1.58), whiteTrim);
      net.position.set(-5.2, 1.01, tz);
      for (const lx of [-1.0, 1.0]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 1.15), lockerBodyMat);
        leg.position.set(-5.2 + lx, 0.50, tz);
        g.add(leg);
      }
      g.add(top, net);
      physics?.addBox(cx - 5.2, cy + 0.55, cz + tz, 1.4, 0.55, 0.8, 0, 'exterior');
    }
    root.add(g);
  }

}
