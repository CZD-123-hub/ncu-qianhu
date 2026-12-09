import * as THREE from 'three';
import { makeSignTexture } from './textures.js';
import { batchStaticContainer } from './perfOptimizer.js';

/**
 * Photorealistic campus life & atmosphere (ZERO clunky capsule stick-figure NPCs!):
 * - 5 detailed white NCU Campus Shuttles ("校园小白车") cruising real OSM Wusi Ave & Yinke Rd
 * - Modern steel-and-glass shuttle stop shelters & architectural wayfinding totems
 * - Graceful white swans gliding on Runxi Lake + circling white egrets overhead
 * - Stone-curbed landscaped campus flowerbeds with organic layered botanical foliage
 */
export function buildCampusLife({ world, terrain, textures, env, propLib }) {
  const root = new THREE.Group();
  root.name = 'campus-life';

  const shuttles = _buildShuttleBuses(root, world.roads || [], terrain, env);
  _buildBusStopsAndWayfinding(root, terrain, textures, propLib);
  const wildlife = _buildSwansAndBirds(root);
  _buildFlowerbeds(root, terrain, textures, propLib);

  return {
    root,
    update(dt, elapsed) {
      for (const s of shuttles) s.update(dt);
      wildlife.update(dt, elapsed);
    },
  };
}

function _buildShuttleBuses(root, roads, terrain, env) {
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
  routes.push([[-68, -264], [120, -264], [190, -245], [275, -365], [385, -490]]);

  const whiteBody = new THREE.MeshStandardMaterial({ color: '#f3f5f8', roughness: 0.24, metalness: 0.18, envMapIntensity: 1.5 });
  const accentBlue = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.34, metalness: 0.22 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1e354a', roughness: 0.04, metalness: 0.35, envMapIntensity: 2.2 });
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
    // Sleek sculpted NCU electric sightseeing shuttle body (beveled extruded side profile!)
    const sideProfile = new THREE.Shape();
    sideProfile.moveTo(-2.3, 0.34);
    sideProfile.lineTo(2.45, 0.34);
    sideProfile.quadraticCurveTo(2.74, 0.36, 2.74, 0.68);
    sideProfile.quadraticCurveTo(2.72, 1.02, 2.24, 1.1);
    sideProfile.lineTo(1.85, 1.1);
    sideProfile.lineTo(1.75, 0.94);
    sideProfile.lineTo(-2.05, 0.94);
    sideProfile.lineTo(-2.3, 1.06);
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

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.81, 0.14, 4.72), accentBlue);
    stripe.position.set(0, 0.68, 0.12);
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.2, 0.22), bumperMat);
    bumperF.position.set(0, 0.42, 2.72);
    const bumperR = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.2, 0.18), bumperMat);
    bumperR.position.set(0, 0.42, -2.32);

    // Sloped wrap-around panoramic windshield with slender pillars
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.92, 0.06), glassMat);
    wind.position.set(0, 1.5, 2.12); wind.rotation.x = -0.28;
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.26, 0.48), bumperMat);
    dash.position.set(0, 1.04, 1.98);
    const wheelSteer = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 16), bumperMat);
    wheelSteer.position.set(-0.44, 1.24, 1.64); wheelSteer.rotation.x = -0.55;
    g.add(dash, wheelSteer);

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
    // Contoured passenger seats with backrests & chrome grab rails
    for (const sz of [-1.45, -0.35, 0.75]) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.46), seatMat);
      cushion.position.set(0, 0.84, sz);
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.48, 0.1), seatMat);
      backrest.position.set(0, 1.08, sz - 0.2); backrest.rotation.x = -0.14;
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.5, 8), rimMat);
      rail.rotation.z = Math.PI / 2; rail.position.set(0, 1.34, sz - 0.22);
      g.add(cushion, backrest, rail);
    }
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
      wg.position.set(wx, 0.34, wz);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.1, 10, 20), tireMat);
      tire.rotation.y = Math.PI / 2;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 14), rimMat);
      hub.rotation.z = Math.PI / 2;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.21, 10), bumperMat);
      cap.rotation.z = Math.PI / 2;
      wg.add(tire, hub, cap);
      g.add(wg);
      wheels.push(wg);
    }
    g.add(stripe, bumperF, bumperR, wind, roof, signL, signR);
    batchStaticContainer(g);
    g.userData.noBatch = true;
    return { g, wheels };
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
  const configs = [
    { rIdx: 0, startFrac: 0.15, dir: 1, speed: 7.4 },
    { rIdx: 0, startFrac: 0.58, dir: -1, speed: 7.1 },
    { rIdx: 0, startFrac: 0.85, dir: 1, speed: 6.9 },
    { rIdx: Math.min(1, routes.length - 1), startFrac: 0.25, dir: 1, speed: 6.8 },
    { rIdx: routes.length - 1, startFrac: 0.45, dir: 1, speed: 6.2 },
  ];

  for (const cfg of configs) {
    const sampler = makePathSampler(routes[cfg.rIdx]);
    const { g, wheels } = makeShuttleMesh();
    root.add(g);
    let dist = sampler.total * cfg.startFrac;
    let dir = cfg.dir;
    runners.push({
      update(dt) {
        dist += dir * cfg.speed * dt;
        if (dist >= sampler.total) { dist = sampler.total; dir = -1; }
        else if (dist <= 0) { dist = 0; dir = 1; }
        const p = sampler.sample(dist);
        const fx = p.tx * dir, fz = p.tz * dir;
        const rx = -fz, rz = fx;
        const wx = p.x + rx * 1.9;
        const wz = p.z + rz * 1.9;
        const wy = terrain.getWalkHeight(wx, wz);
        g.position.set(wx, wy + 0.08, wz);
        g.rotation.y = Math.atan2(fx, fz);
        for (const w of wheels) w.rotation.x += cfg.speed * dt * 2.5;
      },
    });
  }
  return runners;
}

function _buildBusStopsAndWayfinding(root, terrain, textures, propLib) {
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
    g.add(canopy, backGlass, header);
    root.add(g);
  }

  const totems = [
    { x: 162, z: -38, rot: 0.55, title: '南昌大学 · 前湖校区', sub: '↑ 正校门 · 和平广场  |  ← 图书馆' },
    { x: -64, z: -242, rot: 1.57, title: '世纪广场 · 中轴线', sub: '← 图书馆  |  → 和平广场 · 正气广场' },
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
    root.add(g);
  }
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

function _buildFlowerbeds(root, terrain, textures, propLib) {
  const curbMat = new THREE.MeshStandardMaterial({
    map: textures.graniteWall.map,
    normalMap: textures.graniteWall.normalMap,
    roughnessMap: textures.graniteWall.roughnessMap,
    color: '#dedbd4',
    roughness: 0.78,
  });
  const shrubMat = new THREE.MeshStandardMaterial({
    map: textures.grassPbr.map,
    normalMap: textures.grassPbr.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    color: '#2e5424',
    roughness: 0.9,
  });
  const bloomCols = ['#9f2a42', '#b86820', '#a83c5e', '#c2513e'].map(
    (c) => new THREE.MeshStandardMaterial({ map: textures.grassPbr.map, color: c, roughness: 0.9 }),
  );

  const spots = [
    [172, -242, 0], [208, -242, 0], [172, -290, 0], [208, -290, 0],
    [-86, -248, 0], [-86, -280, 0],
  ];

  spots.forEach(([x, z, rot], idx) => {
    const g = new THREE.Group();
    g.position.set(x, terrain.getWalkHeight(x, z), z);
    g.rotation.y = rot;

    // Beveled real granite planter curb box + lush textured evergreen mound
    const curb = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.44, 2.6), curbMat);
    curb.position.y = 0.22; curb.castShadow = true; curb.receiveShadow = true;
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.56, 2.05), shrubMat);
    hedge.position.y = 0.58; hedge.castShadow = true; hedge.receiveShadow = true;
    g.add(curb, hedge);

    // Place real photo-scanned CC0 3D shrubs along granite planters when loaded!
    if (propLib?.has('shrub')) {
      for (const sx of [-3.1, 0, 3.1]) {
        const sh = propLib.cloneProp('shrub', { x: sx, y: 0.4, z: 0, rotY: idx + sx, scale: 0.85 });
        if (sh) g.add(sh);
      }
    } else {
      const bMat = bloomCols[idx % bloomCols.length];
      for (let i = -14; i <= 14; i++) {
        const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14 + (Math.abs(i) % 3) * 0.04, 1), bMat);
        tuft.scale.set(1.2, 0.65, 1.1);
        tuft.position.set(i * 0.3, 0.86 + (Math.abs(i) % 2) * 0.05, Math.sin(i * 1.9) * 0.62);
        g.add(tuft);
      }
    }
    root.add(g);
  });
}
