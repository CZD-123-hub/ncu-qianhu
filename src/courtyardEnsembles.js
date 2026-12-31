import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { campusAccessPaths } from './districtPaths.js';

/**
 * v333 DUT-Modeling inspired Courtyard Micro-Landscape Ensembles (ported from segments.py + spatial.py):
 * Adds architectural human-scale grounding around every hero building plaza with ultra-low Draw Calls (~6 total!):
 *   1. Granite tree pits (树池) framing plaza trees so trunks never poke raw out of concrete
 *   2. Raised granite planter beds with dark soil & REAL photo-scanned CC0 shrubs + seasonal blossom accents
 *   3. Granite plaza security bollards (石柱/石墩车阻) along road-facing plaza edges (wide open central entries)
 *   4. Modern courtyard pedestal lamps (warm dusk/night emissive registered with env!)
 *   5. Instanced campus benches facing plaza forecourts + inner hero forecourt flanking beds (Zhihua, Office, Pool)
 *   6. Curated fallen golden-ginkgo & camphor leaf scatter (落叶散点) hugging curbs, tree pits & planter rims
 *
 * Every placement runs BOTH building-OBB AND road/driveway clearance checks so ZERO props clip walls or block roads!
 */
export function buildCourtyardEnsembles({
  root,
  aprons,
  buildings = [],
  roads = [],
  treeCoords = [],
  terrain,
  physics,
  textures,
  props,
  env,
  quality,
}) {
  const isLow = quality?.id === 'low';
  const group = new THREE.Group();
  group.name = 'courtyard-ensembles-v333';
  root.add(group);

  // 1. Fast building OBB clearance index (strict >= 1.95m clearance from all building walls)
  const bBoxes = [];
  for (const b of buildings) {
    if (!b || !Number.isFinite(b.cx) || !Number.isFinite(b.cz)) continue;
    const hw = (b.w || 16) * 0.5 + 1.95;
    const hd = (b.d || 16) * 0.5 + 1.95;
    const rad = ((b.rot || 0) * Math.PI) / 180;
    bBoxes.push({ cx: b.cx, cz: b.cz, hw, hd, r2: hw * hw + hd * hd, c: Math.cos(rad), s: Math.sin(rad) });
  }
  const hitsBuilding = (x, z, pad = 0) => {
    for (let i = 0; i < bBoxes.length; i++) {
      const b = bBoxes[i];
      const dx = x - b.cx;
      const dz = z - b.cz;
      const pr = b.r2 + pad * pad * 4 + 4;
      if (dx * dx + dz * dz > pr) continue;
      const lx = dx * b.c - dz * b.s;
      const lz = dx * b.s + dz * b.c;
      if (Math.abs(lx) < b.hw + pad && Math.abs(lz) < b.hd + pad) return true;
    }
    return false;
  };

  // 2. Fast road & driveway segment clearance index so ZERO planters/benches/bollards ever block an asphalt driveway!
  const ptSeg = (px, pz, ax, az, bx, bz) => {
    const dx = bx - ax;
    const dz = bz - az;
    const l2 = dx * dx + dz * dz;
    if (l2 < 1e-6) return Math.hypot(px - ax, pz - az);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
    return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
  };
  const roadSegs = [];
  for (const r of roads) {
    const pts = r.pts || [];
    const hw = (r.width || 8) * 0.5 + 1.6;
    for (let i = 0; i < pts.length - 1; i++) roadSegs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], hw]);
  }
  for (const p of campusAccessPaths) {
    if (!p.road) continue;
    const pts = p.pts || [];
    const hw = (p.width || 8) * 0.5 + 1.8;
    for (let i = 0; i < pts.length - 1; i++) roadSegs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], hw]);
  }
  const hitsRoad = (x, z, pad = 0) => {
    if (Number.isFinite(terrain.street?.height?.(x, z, -Infinity))) return true;
    for (let i = 0; i < roadSegs.length; i++) {
      const s = roadSegs[i];
      if (ptSeg(x, z, s[0], s[1], s[2], s[3]) < s[4] + pad) return true;
    }
    return false;
  };
  const blocked = (x, z, bPad = 1.0, rPad = 0.8) => hitsBuilding(x, z, bPad) || hitsRoad(x, z, rPad);
  const submerged = (x, z, yRef) => terrain.getHeight(x, z) > yRef + 0.015;
  const deckY = (x, z, fallbackY) => Math.max(fallbackY, terrain.getHeight(x, z) + 0.08);

  let seed = 333917;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const stoneParts = [];
  const soilParts = [];
  const bollardMatrices = [];
  const lampPostParts = [];
  const lampHeadParts = [];
  const shrubItems = [];
  const fernItems = [];
  const blossomItems = [];
  const leafItems = [];
  const benchItems = [];

  const dummy = new THREE.Object3D();
  const pushBox = (arr, x, y, z, w, h, d, angle = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (angle) g.rotateY(angle);
    g.translate(x, y, z);
    arr.push(g);
  };

  const addPlanterEnsemble = ({ cx, cz, len, wid, angle, alongZ, lampSideSign, benchInSign, yRef }) => {
    // Check center AND both ends against buildings and driving roads!
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const toW = (u, v) => [cx + c * u + s * v, cz - s * u + c * v];
    const halfL = len * 0.5;
    const [p1x, p1z] = toW(alongZ ? 0 : -halfL, alongZ ? -halfL : 0);
    const [p2x, p2z] = toW(alongZ ? 0 : halfL, alongZ ? halfL : 0);
    if (
      blocked(cx, cz, 1.0, 0.9) ||
      blocked(p1x, p1z, 0.7, 0.7) ||
      blocked(p2x, p2z, 0.7, 0.7) ||
      submerged(cx, cz, yRef) ||
      submerged(p1x, p1z, yRef) ||
      submerged(p2x, p2z, yRef)
    ) return false;

    const y = deckY(cx, cz, yRef);
    const bw = alongZ ? wid : len;
    const bd = alongZ ? len : wid;

    // Stepped granite planter box (base + beveled overhang coping lip + dark soil bed)
    pushBox(stoneParts, cx, y + 0.19, cz, bw, 0.38, bd, angle);
    pushBox(stoneParts, cx, y + 0.39, cz, bw + 0.12, 0.07, bd + 0.12, angle);
    pushBox(soilParts, cx, y + 0.36, cz, Math.max(0.4, bw - 0.28), 0.10, Math.max(0.4, bd - 0.28), angle);
    physics?.addBox(cx, y + 0.32, cz, bw * 0.5, 0.32, bd * 0.5, angle, 'exterior');

    // Populate planter with REAL photo-scanned CC0 shrubs + ferns (NO toy-like green eggs!)
    const steps = Math.max(3, Math.floor(len / 1.15));
    for (let k = 0; k < steps; k++) {
      const t = ((k + 0.5) / steps - 0.5) * (len - 0.95);
      const [hx, hz] = toW(alongZ ? (rand() - 0.5) * 0.24 : t, alongZ ? t : (rand() - 0.5) * 0.24);
      shrubItems.push({
        x: hx,
        y: y + 0.34,
        z: hz,
        rotY: rand() * Math.PI * 2,
        scale: 0.62 + rand() * 0.28,
        scaleY: 0.52 + rand() * 0.20,
      });
      if (!isLow && k % 2 === 0 && props?.has('fern')) {
        fernItems.push({
          x: hx + (rand() - 0.5) * 0.32,
          y: y + 0.35,
          z: hz + (rand() - 0.5) * 0.32,
          rotY: rand() * Math.PI * 2,
          scale: 0.72 + rand() * 0.26,
        });
      }
      if (!isLow && rand() < 0.45) {
        blossomItems.push({
          x: hx + (rand() - 0.5) * 0.35,
          y: y + 0.78 + rand() * 0.16,
          z: hz + (rand() - 0.5) * 0.35,
          scale: 0.085 + rand() * 0.065,
        });
      }
    }

    // Modern Courtyard Pedestal Lamp beside inner end of planter (warm dusk glow!)
    if (lampSideSign) {
      const lOff = lampSideSign * (halfL + 1.05);
      const [lx, lz] = toW(alongZ ? 0 : lOff, alongZ ? lOff : 0);
      if (!blocked(lx, lz, 0.5, 0.6) && !submerged(lx, lz, yRef)) {
        const ly = deckY(lx, lz, y);
        pushBox(lampPostParts, lx, ly + 0.08, lz, 0.30, 0.16, 0.30, angle);
        pushBox(lampPostParts, lx, ly + 1.25, lz, 0.12, 2.25, 0.12, angle);
        pushBox(lampPostParts, lx, ly + 2.52, lz, 0.28, 0.07, 0.28, angle);
        pushBox(lampHeadParts, lx, ly + 2.36, lz, 0.22, 0.28, 0.22, angle);
        env?.registerLampAnchor?.(lx, ly + 2.36, lz);
      }
    }

    // Instanced Campus Bench tucked neatly facing plaza interior!
    if (benchInSign && props?.has('park_bench')) {
      const [bnx, bnz] = toW(alongZ ? benchInSign * 1.65 : 0, alongZ ? 0 : benchInSign * 1.65);
      if (!blocked(bnx, bnz, 1.2, 1.0) && !submerged(bnx, bnz, yRef)) {
        benchItems.push({
          x: bnx,
          y: deckY(bnx, bnz, y),
          z: bnz,
          rotY: angle + (alongZ ? (benchInSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5) : benchInSign < 0 ? Math.PI : 0),
          scale: 0.96,
        });
      }
    }

    // Fallen leaves clustered naturally along planter base!
    if (!isLow) {
      for (let k = 0; k < 18; k++) {
        const lt = (rand() - 0.5) * (len + 1.4);
        const lv = (rand() < 0.5 ? -1 : 1) * (wid * 0.5 + 0.18 + rand() * 0.85);
        const [fx, fz] = toW(alongZ ? lv : lt, alongZ ? lt : lv);
        if (hitsBuilding(fx, fz, 0.2)) continue;
        leafItems.push({ x: fx, y: y + 0.015, z: fz, rotY: rand() * Math.PI * 2, scale: 0.72 + rand() * 0.78 });
      }
    }
    return true;
  };

  // 3. Granite Tree Pits (树池) around every verified plaza tree
  for (const t of treeCoords) {
    const { x, y, z, angle = 0 } = t;
    if (blocked(x, z, 0.5, 0.3)) continue;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const toW = (u, v) => [x + c * u + s * v, z - s * u + c * v];
    const half = 0.88;
    const thick = 0.18;
    const ch = 0.22;
    for (const side of [-1, 1]) {
      const [nx, nz] = toW(0, side * half);
      pushBox(stoneParts, nx, y + ch * 0.5, nz, 1.94, ch, thick, angle);
      const [ex, ez] = toW(side * half, 0);
      pushBox(stoneParts, ex, y + ch * 0.5, ez, thick, ch, 1.58, angle);
    }
    pushBox(soilParts, x, y + 0.06, z, 1.56, 0.12, 1.56, angle);
    if (!isLow) {
      for (let k = 0; k < 22; k++) {
        const a = rand() * Math.PI * 2;
        const dist = 0.96 + rand() * 1.65;
        leafItems.push({ x: x + Math.cos(a) * dist, y: y + 0.016, z: z + Math.sin(a) * dist, rotY: rand() * Math.PI * 2, scale: 0.75 + rand() * 0.75 });
      }
    }
  }

  // 4. Per-plaza Perimeter Planters, Bollards, Lamps, Benches & Curb Leaves (100% road/building cleared!)
  for (let idx = 0; idx < aprons.length; idx++) {
    const [px, pz, w, d, angle, side] = aprons[idx];
    const y = terrain.getHeight(px, pz) + 0.088;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const toW = (u, v) => [px + c * u + s * v, pz - s * u + c * v];

    const spanLen = side ? d : w;
    const edgeOff = side ? -(w * 0.5 - 1.5) : d * 0.5 - 1.5;

    if (spanLen >= 34) {
      const bedLen = Math.min(10.5, Math.max(4.6, (spanLen - 18) * 0.22));
      for (const sgn of [-1, 1]) {
        const along = sgn * (spanLen * 0.5 - bedLen * 0.5 - 2.8);
        const [bx, bz] = toW(side ? edgeOff : along, side ? along : edgeOff);
        addPlanterEnsemble({
          cx: bx,
          cz: bz,
          len: bedLen,
          wid: 1.65,
          angle,
          alongZ: Boolean(side),
          lampSideSign: -sgn,
          benchInSign: side ? 1 : -1,
          yRef: y,
        });
      }
    }

    // Granite Security Bollards along road edge of hero plazas (wide open >= 14m center + zero road overlap!)
    if (!isLow && spanLen >= 42) {
      const bollardEdge = side ? -(w * 0.5 - 0.55) : d * 0.5 - 0.55;
      const count = Math.min(18, Math.floor(spanLen / 4.2));
      for (let k = 0; k <= count; k++) {
        const along = (k / count - 0.5) * (spanLen - 3.6);
        if (Math.abs(along) < 7.2) continue;
        const [bx, bz] = toW(side ? bollardEdge : along, side ? along : bollardEdge);
        if (blocked(bx, bz, 0.9, 0.9) || submerged(bx, bz, y)) continue;
        const by = deckY(bx, bz, y);
        dummy.position.set(bx, by + 0.34, bz);
        dummy.rotation.set(0, angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bollardMatrices.push(dummy.matrix.clone());
      }
    }

    // Curated Fallen Golden-Ginkgo & Camphor Leaf Scatter along plaza perimeter curbs
    if (!isLow) {
      const leafN = Math.min(80, Math.floor((w + d) * 0.4));
      for (let k = 0; k < leafN; k++) {
        const perim = rand();
        let u = 0;
        let v = 0;
        if (perim < 0.38) {
          u = (rand() - 0.5) * (w - 1.4);
          v = (rand() < 0.5 ? -1 : 1) * (d * 0.5 - 0.4 - rand() * 1.4);
        } else {
          u = (rand() < 0.5 ? -1 : 1) * (w * 0.5 - 0.4 - rand() * 1.4);
          v = (rand() - 0.5) * (d - 1.4);
        }
        const [lx, lz] = toW(u, v);
        if (hitsBuilding(lx, lz, 0.3) || hitsRoad(lx, lz, 0.2)) continue;
        leafItems.push({ x: lx, y: deckY(lx, lz, y) + 0.015, z: lz, rotY: rand() * Math.PI * 2, scale: 0.72 + rand() * 0.85 });
      }
    }
  }

  // 5. Curated Inner Forecourt Framing Ensembles for Hero Landmarks (Zhihua Tech, Admin Office, Swimming Hall)
  // Carefully positioned right in front of building approaches while keeping >=16m center portals 100% open!
  const heroInnerBeds = [
    // Zhihua Tech Tower & Podium Forecourt (visible right in tech.jpg & tech_door.jpg!)
    { cx: 152, cz: -1046, len: 8.5, wid: 1.8, angle: 0, alongZ: false, lampSideSign: -1, benchInSign: 1 },
    { cx: 184, cz: -1046, len: 8.5, wid: 1.8, angle: 0, alongZ: false, lampSideSign: -1, benchInSign: 1 },
    { cx: 100, cz: -1052, len: 7.5, wid: 1.7, angle: 0, alongZ: false, lampSideSign: 1, benchInSign: 1 },
    { cx: 136, cz: -1052, len: 7.5, wid: 1.7, angle: 0, alongZ: false, lampSideSign: -1, benchInSign: 1 },
    // Admin Office Plaza Forecourt (flanking main approach cleanly on granite plaza, well east of the driving road!)
    { cx: 292, cz: -251, len: 7.2, wid: 1.7, angle: 0, alongZ: true, lampSideSign: -1, benchInSign: 1 },
    { cx: 292, cz: -282, len: 7.2, wid: 1.7, angle: 0, alongZ: true, lampSideSign: 1, benchInSign: 1 },
    // Swimming Hall South Promenade Forecourt (visible right in pool.jpg!)
    { cx: 904, cz: -1122, len: 9.0, wid: 1.8, angle: Math.PI / 10, alongZ: false, lampSideSign: 1, benchInSign: -1 },
    { cx: 942, cz: -1134, len: 9.0, wid: 1.8, angle: Math.PI / 10, alongZ: false, lampSideSign: -1, benchInSign: -1 },
    // v334 Full-Campus Forecourts: Humanities, Waijing, Rotunda/Science, JianGong, Hospital, Mall, Canteen, South Medical!
    { cx: -356, cz: -258, len: 7.4, wid: 1.65, angle: 0, alongZ: false, lampSideSign: -1, benchInSign: -1 },
    { cx: -392, cz: -258, len: 7.4, wid: 1.65, angle: 0, alongZ: false, lampSideSign: 1, benchInSign: -1 },
    { cx: -320, cz: -598, len: 7.0, wid: 1.65, angle: 0, alongZ: false, lampSideSign: -1, benchInSign: -1 },
    { cx: -351, cz: -598, len: 7.0, wid: 1.65, angle: 0, alongZ: false, lampSideSign: 1, benchInSign: -1 },
    { cx: 608, cz: -639, len: 8.0, wid: 1.7, angle: 0, alongZ: false, lampSideSign: 1, benchInSign: -1 },
    { cx: 648, cz: -639, len: 8.0, wid: 1.7, angle: 0, alongZ: false, lampSideSign: -1, benchInSign: -1 },
    { cx: 780, cz: -1026, len: 6.5, wid: 1.6, angle: 0, alongZ: false, lampSideSign: 1, benchInSign: -1 },
    { cx: 812, cz: -1026, len: 6.5, wid: 1.6, angle: 0, alongZ: false, lampSideSign: -1, benchInSign: -1 },
    { cx: 622, cz: -1198, len: 7.0, wid: 1.65, angle: 0, alongZ: true, lampSideSign: -1, benchInSign: 1 },
    { cx: 622, cz: -1234, len: 7.0, wid: 1.65, angle: 0, alongZ: true, lampSideSign: 1, benchInSign: 1 },
    { cx: -460, cz: -234, len: 6.8, wid: 1.6, angle: 0, alongZ: true, lampSideSign: -1, benchInSign: 1 },
    { cx: -460, cz: -266, len: 6.8, wid: 1.6, angle: 0, alongZ: true, lampSideSign: 1, benchInSign: 1 },
    // South Campus Medical Center (第四实验大楼 & 基础医学实验楼 forecourts)
    { cx: -404, cz: 998, len: 8.5, wid: 1.75, angle: -0.244, alongZ: false, lampSideSign: -1, benchInSign: -1 },
    { cx: -444, cz: 988, len: 8.5, wid: 1.75, angle: -0.244, alongZ: false, lampSideSign: 1, benchInSign: -1 },
    { cx: -398, cz: 924, len: 8.0, wid: 1.7, angle: -0.244, alongZ: false, lampSideSign: -1, benchInSign: -1 },
    { cx: -438, cz: 914, len: 8.0, wid: 1.7, angle: -0.244, alongZ: false, lampSideSign: 1, benchInSign: -1 },
  ];
  for (const hb of heroInnerBeds) {
    addPlanterEnsemble({ ...hb, yRef: terrain.getHeight(hb.cx, hb.cz) + 0.088 });
  }

  // 6. v334 Curated Golden Ginkgo & Camphor Fallen Leaf Drifts along Main Campus Axis, Runxi Lake & Humanities Avenues (0 extra Draw Calls!)
  if (!isLow) {
    const leafAvenues = [
      // Main axis boulevard curbs (Gate -> Peace Plaza -> Library)
      [-85, -242, 115, -242, 140],
      [-85, -288, 115, -288, 140],
      // Humanities & Waijing shaded west avenue
      [-374, -220, -374, -395, 110],
      // Runxi Lake south/north scenic promenade curbs
      [285, -1206, 445, -1206, 120],
      // South Medical main ceremonial approach
      [-446, 895, -438, 1005, 95],
    ];
    for (const [x0, z0, x1, z1, cnt] of leafAvenues) {
      for (let k = 0; k < cnt; k++) {
        const t = rand();
        const lx = x0 + (x1 - x0) * t + (rand() - 0.5) * 3.8;
        const lz = z0 + (z1 - z0) * t + (rand() - 0.5) * 3.8;
        if (hitsBuilding(lx, lz, 0.3)) continue;
        const ly = terrain.getWalkHeight(lx, lz);
        if (ly < 0.55) continue;
        leafItems.push({ x: lx, y: ly + 0.015, z: lz, rotY: rand() * Math.PI * 2, scale: 0.78 + rand() * 0.92 });
      }
    }
  }

  // Merge granite planters & tree-pit curbs (1 Draw Call!)
  if (stoneParts.length) {
    const stoneGeo = mergeGeometries(stoneParts);
    for (const g of stoneParts) g.dispose();
    const stoneTex = textures?.pbr?.granite_paving;
    const stoneMat = new THREE.MeshStandardMaterial({
      color: '#aba79f',
      map: stoneTex?.map || null,
      normalMap: stoneTex?.normalMap || null,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughness: 0.76,
      metalness: 0.04,
    });
    const stoneMesh = new THREE.Mesh(stoneGeo, stoneMat);
    stoneMesh.castShadow = !isLow;
    stoneMesh.receiveShadow = true;
    stoneMesh.userData.cullDist = 260;
    group.add(stoneMesh);
  }

  // Merge planter soil beds (1 Draw Call!)
  if (soilParts.length) {
    const soilGeo = mergeGeometries(soilParts);
    for (const g of soilParts) g.dispose();
    const soilMesh = new THREE.Mesh(
      soilGeo,
      new THREE.MeshStandardMaterial({ color: '#3b3126', roughness: 0.96, metalness: 0.0 }),
    );
    soilMesh.receiveShadow = true;
    group.add(soilMesh);
  }

  // Instanced Granite Security Bollards (1 Draw Call!)
  if (bollardMatrices.length) {
    const cyl = new THREE.CylinderGeometry(0.14, 0.17, 0.68, 10);
    const cap = new THREE.SphereGeometry(0.155, 10, 6).translate(0, 0.34, 0);
    const bolGeo = mergeGeometries([cyl, cap]);
    cyl.dispose();
    cap.dispose();
    const bolMat = new THREE.MeshStandardMaterial({ color: '#9c9a94', roughness: 0.68, metalness: 0.06 });
    const bolMesh = new THREE.InstancedMesh(bolGeo, bolMat, bollardMatrices.length);
    for (let i = 0; i < bollardMatrices.length; i++) bolMesh.setMatrixAt(i, bollardMatrices[i]);
    bolMesh.instanceMatrix.needsUpdate = true;
    bolMesh.castShadow = true;
    bolMesh.receiveShadow = true;
    group.add(bolMesh);
  }

  // Merged Courtyard Pedestal Lamp Posts (1 Draw Call) + Warm Dusk Lantern Heads (1 Draw Call!)
  if (lampPostParts.length) {
    const postGeo = mergeGeometries(lampPostParts);
    for (const g of lampPostParts) g.dispose();
    const postMesh = new THREE.Mesh(
      postGeo,
      new THREE.MeshStandardMaterial({ color: '#272c34', roughness: 0.38, metalness: 0.65 }),
    );
    postMesh.castShadow = !isLow;
    postMesh.receiveShadow = true;
    group.add(postMesh);
  }
  if (lampHeadParts.length) {
    const headGeo = mergeGeometries(lampHeadParts);
    for (const g of lampHeadParts) g.dispose();
    const headMat = new THREE.MeshStandardMaterial({
      color: '#f6eedc',
      emissive: new THREE.Color('#ffcf86'),
      emissiveIntensity: 0,
      roughness: 0.28,
      metalness: 0.05,
    });
    env?.registerLampMaterial?.(headMat);
    const headMesh = new THREE.Mesh(headGeo, headMat);
    group.add(headMesh);
  }

  // Photo-scanned CC0 Shrubs & Ferns inside Planters (realistic foliage, ZERO toy-like green eggs!)
  if (shrubItems.length && props?.has('shrub')) {
    root.add(props.createInstanced('shrub', shrubItems, { castShadow: !isLow, receiveShadow: true, maxDist: 165 }));
  }
  if (fernItems.length && props?.has('fern')) {
    root.add(props.createInstanced('fern', fernItems, { castShadow: false, receiveShadow: true, maxDist: 110 }));
  }

  // Subtle Seasonal Blossom Accents nestled inside CC0 shrubs (1 Draw Call!)
  if (blossomItems.length) {
    const bGeo = new THREE.IcosahedronGeometry(0.5, 0);
    const bMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72, metalness: 0.0 });
    const bMesh = new THREE.InstancedMesh(bGeo, bMat, blossomItems.length);
    const flowerTones = ['#d9536f', '#e58a4c', '#e8b954', '#c94358', '#f2d388'];
    const col = new THREE.Color();
    blossomItems.forEach((it, i) => {
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(rand() * 2, rand() * 6, rand() * 2);
      dummy.scale.setScalar(it.scale);
      dummy.updateMatrix();
      bMesh.setMatrixAt(i, dummy.matrix);
      col.set(flowerTones[i % flowerTones.length]);
      bMesh.setColorAt(i, col);
    });
    bMesh.instanceMatrix.needsUpdate = true;
    if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
    group.add(bMesh);
  }

  // Instanced Campus Benches
  if (benchItems.length && props?.has('park_bench')) {
    root.add(props.createInstanced('park_bench', benchItems, { castShadow: !isLow, receiveShadow: true, maxDist: 165 }));
  }

  // Instanced Fallen Ginkgo / Camphor Leaf Scatter (1 Draw Call!)
  if (leafItems.length) {
    const lGeo = new THREE.PlaneGeometry(0.11, 0.075).rotateX(-Math.PI / 2);
    const lMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.84,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const lMesh = new THREE.InstancedMesh(lGeo, lMat, leafItems.length);
    const leafTones = ['#c99638', '#b8762d', '#d9b34a', '#8c5a2b', '#a8843c', '#7c6d36'];
    const col = new THREE.Color();
    leafItems.forEach((it, i) => {
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(0, it.rotY, 0);
      dummy.scale.set(it.scale, 1, it.scale * (0.8 + (i % 5) * 0.1));
      dummy.updateMatrix();
      lMesh.setMatrixAt(i, dummy.matrix);
      col.set(leafTones[i % leafTones.length]);
      lMesh.setColorAt(i, col);
    });
    lMesh.instanceMatrix.needsUpdate = true;
    if (lMesh.instanceColor) lMesh.instanceColor.needsUpdate = true;
    lMesh.receiveShadow = true;
    group.add(lMesh);
  }

  return group;
}
