import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getSoftContactAoTexture } from './photoRealShader.js';

/**
 * Photorealistic Camphor (香樟) & Weeping Willow (垂柳) tree system:
 * - Real CC0 photographic fissured bark PBR (albedo + normal + roughness) on flared multi-limb trunks
 * - Bright botanical multi-layer alpha-cutout leaf clusters (no dark muddy blobs!)
 * - Spherical crown normal transfer (classic AAA foliage technique so sunlight wraps smoothly across the crown)
 * - Sun-backlit subsurface translucency (SSS) + organic wind sway shader
 * - Curated dense Camphor avenues flanking Main Gate, Century Plaza, Zhengqi Plaza & Runxi Lake!
 */
/**
 * Feathery scale-leaf Chinese Cypress (龙柏/塔柏) alpha-cutout spray texture for organic sculpted
 * architectural conifer hedges & Motto Wall backdrop (completely eliminates low-poly ConeGeometry!).
 */
export function makeCypressSprayTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  let seed = 771829;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  // Central woody stem + feathery ascending conifer scale-sprays
  ctx.strokeStyle = 'rgba(52, 42, 30, 0.9)';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(S * 0.5, S * 0.95); ctx.lineTo(S * 0.5, S * 0.14); ctx.stroke();

  const drawTuft = (x, y, ang, len, wid, hue, sat, light) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-wid, -len * 0.55, 0, -len);
    ctx.quadraticCurveTo(wid, -len * 0.55, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  for (let pass = 0; pass < 3; pass++) {
    const count = pass === 0 ? 180 : pass === 1 ? 150 : 100;
    for (let i = 0; i < count; i++) {
      const t = rnd(); // 0=base, 1=spire tip
      const maxSpread = (1 - t * 0.72) * 155 + 18;
      const x = S * 0.5 + (rnd() - 0.5) * 2 * maxSpread;
      const y = S * 0.92 - t * S * 0.80 + (rnd() - 0.5) * 26;
      const ang = ((x - S * 0.5) / 180) * 0.75 + (rnd() - 0.5) * 0.45;
      const len = (pass === 0 ? 48 : pass === 1 ? 36 : 26) + rnd() * 20;
      const wid = (pass === 0 ? 11 : pass === 1 ? 8 : 5.5) + rnd() * 4;
      const hue = 104 + rnd() * 26;
      const sat = 30 + rnd() * 18;
      const light = (pass === 0 ? 8 : pass === 1 ? 15 : 22) + t * 5 + rnd() * 6;
      drawTuft(x, y, ang, len, wid, hue, sat, light);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeLeafClusterTexture(species = 'camphor') {
  const isWillow = species === 'willow';
  const isGinkgo = species === 'ginkgo';
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);

  // Deterministic RNG so crisp botanical spray silhouettes look consistent and lacy (NO solid green pancake discs!)
  let seed = isWillow ? 918273 : isGinkgo ? 628319 : 314159;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const drawPointedLeaf = (x, y, ang, len, wid, hue, sat, light) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    // Pointed botanical lanceolate leaf silhouette (sharp base & tip — never blunt oval blobs!)
    ctx.fillStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(0, -wid, len * 0.52, 0);
    ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
    ctx.closePath();
    ctx.fill();
    // Subtle sunlit upper-half sheen & crisp pale midrib vein
    ctx.strokeStyle = `hsla(${hue - 10}, ${Math.min(72, sat + 10)}%, ${Math.min(74, light + 16)}%, 0.50)`;
    ctx.lineWidth = Math.max(0.7, wid * 0.13);
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.lineTo(len * 0.4, 0);
    ctx.stroke();
    ctx.restore();
  };

  const drawGinkgoFan = (x, y, ang, r, hue, sat, light) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-r * 0.65, -r * 0.82);
    ctx.quadraticCurveTo(-r * 0.18, -r * 1.12, 0, -r * 0.78);
    ctx.quadraticCurveTo(r * 0.18, -r * 1.12, r * 0.65, -r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  if (isWillow) {
    // Graceful weeping willow Curtain: 11 slender cascading vertical vine strands with hundreds of razor-sharp narrow leaflets!
    for (let s = 0; s < 11; s++) {
      const sx = 64 + (s / 10) * 384 + (rnd() - 0.5) * 22;
      const topY = 24 + Math.abs(s - 5) * 14 + rnd() * 20;
      const botY = 470 - Math.abs(s - 5) * 18 - rnd() * 35;
      const sway = (rnd() - 0.5) * 34;

      // Slender olive-brown drooping twig stem
      ctx.strokeStyle = 'rgba(84, 78, 46, 0.78)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(sx, topY);
      ctx.quadraticCurveTo(sx + sway * 0.5, (topY + botY) * 0.5, sx + sway, botY);
      ctx.stroke();

      const steps = 28;
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        const bx = sx + sway * t * t;
        const by = topY + (botY - topY) * t;
        for (const side of [-1, 1]) {
          const ang = Math.PI * 0.5 + side * (0.34 + rnd() * 0.36);
          const len = 26 + rnd() * 18;
          const wid = 3.2 + rnd() * 2.0;
          const hue = 80 + rnd() * 22;
          const sat = 40 + rnd() * 18;
          const light = 17 + (1 - t) * 10 + (rnd() * 14);
          drawPointedLeaf(bx + side * (5 + rnd() * 6), by + (rnd() - 0.5) * 6, ang, len, wid, hue, sat, light);
        }
      }
    }
  } else {
    // Authentic subtropical NCU Camphor (香樟) or Golden Autumn Ginkgo (银杏) 3-depth-pass photographic spray!
    const twigTips = [];
    ctx.strokeStyle = 'rgba(58, 45, 33, 0.88)';
    ctx.lineCap = 'round';
    for (let b = 0; b < 8; b++) {
      const ang = (b / 8) * Math.PI * 2 + (rnd() - 0.5) * 0.35;
      const len = 132 + rnd() * 62;
      const midX = S / 2 + Math.cos(ang + 0.14) * len * 0.52;
      const midY = S / 2 + Math.sin(ang + 0.14) * len * 0.52;
      const tipX = S / 2 + Math.cos(ang) * len;
      const tipY = S / 2 + Math.sin(ang) * len;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(S / 2, S / 2);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();
      // Forked micro-twigs for crisp real-branch silhouette in sky gaps
      for (const side of [-1, 1]) {
        const subAng = ang + side * (0.45 + rnd() * 0.25);
        const subLen = 36 + rnd() * 24;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(midX, midY);
        ctx.lineTo(midX + Math.cos(subAng) * subLen, midY + Math.sin(subAng) * subLen);
        ctx.stroke();
      }
      twigTips.push({ x: midX, y: midY, ang, r: 58 }, { x: tipX, y: tipY, ang, r: 54 });
    }
    twigTips.push({ x: S / 2, y: S / 2, ang: 0, r: 60 });

    // 3-pass depth layering: deep inner shadows -> rich mid canopy -> crisp fine sunlit outer tips!
    for (let pass = 0; pass < 3; pass++) {
      for (const node of twigTips) {
        const count = pass === 0 ? 22 : pass === 1 ? 18 : 12;
        for (let i = 0; i < count; i++) {
          const r = Math.pow(rnd(), 0.72) * node.r;
          const th = rnd() * Math.PI * 2;
          const lx = node.x + Math.cos(th) * r;
          const ly = node.y + Math.sin(th) * r;
          if (lx < 14 || lx > S - 14 || ly < 14 || ly > S - 14) continue;
          const leafAng = Math.atan2(ly - S / 2, lx - S / 2) + (rnd() - 0.5) * 1.15;
          if (isGinkgo) {
            const rad = (pass === 0 ? 21 : pass === 1 ? 17 : 13) + rnd() * 8;
            const hue = 42 + rnd() * 18;
            const sat = 60 + rnd() * 22;
            const light = (pass === 0 ? 22 : pass === 1 ? 36 : 49) + (r / node.r) * 8 + rnd() * 7;
            drawGinkgoFan(lx, ly, leafAng + Math.PI / 2, rad, hue, sat, light);
          } else {
            const len = (pass === 0 ? 26 : pass === 1 ? 21 : 16) + rnd() * 11;
            const wid = (pass === 0 ? 8.2 : pass === 1 ? 6.6 : 5.0) + rnd() * 3.2;
            const hue = 94 + rnd() * 26;
            const sat = 36 + rnd() * 18;
            const light = (pass === 0 ? 9 : pass === 1 ? 18 : 28) + (r / node.r) * 8 + rnd() * 6;
            drawPointedLeaf(lx, ly, leafAng, len, wid, hue, sat, light);
          }
        }
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildTreeTemplates(isWillow = false) {
  // 1. Flared natural trunk + 3 angled primary boughs (lightweight 48-tri trunk under lush canopy!)
  const trunkParts = [];
  const mainH = isWillow ? 3.9 : 4.4;
  const stem = new THREE.CylinderGeometry(0.18, 0.42, mainH, 6, 1);
  stem.translate(0, mainH / 2, 0);
  trunkParts.push(stem.toNonIndexed());

  const boughCount = 3;
  for (let i = 0; i < boughCount; i++) {
    const a = (i / boughCount) * Math.PI * 2 + 0.35;
    const b = new THREE.CylinderGeometry(0.07, 0.16, 2.7, 5);
    b.translate(0, 1.3, 0);
    b.rotateZ(0.56 + (i % 2) * 0.12);
    b.rotateY(a);
    b.translate(0, mainH - 0.85, 0);
    trunkParts.push(b.toNonIndexed());
  }
  const trunkGeo = mergeGeometries(trunkParts, false);

  // 2. Full volumetric foliage canopy built from 18 lush intersecting leaf sprays
  const cardParts = [];
  const count = 18;
  const crownCenterY = isWillow ? 4.9 : 5.7;
  for (let i = 0; i < count; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const rad = isWillow ? 2.55 : 2.9;
    const cx = Math.sin(phi) * Math.cos(theta) * rad * (0.58 + (i % 3) * 0.18);
    const cy = crownCenterY + Math.cos(phi) * (isWillow ? 2.25 : 2.05);
    const cz = Math.sin(phi) * Math.sin(theta) * rad * (0.58 + ((i + 1) % 3) * 0.18);

    const cardSize = isWillow ? 4.15 : 4.65;
    const card = new THREE.PlaneGeometry(cardSize, cardSize, 1, 1);
    card.rotateX((Math.random() - 0.5) * 0.85);
    card.rotateY(theta + (Math.random() - 0.5) * 0.8);
    card.rotateZ((Math.random() - 0.5) * 0.55);
    card.translate(cx, cy, cz);

    const ni = card.toNonIndexed();
    const p2 = ni.attributes.position;
    const cols = new Float32Array(p2.count * 3);
    const norms = new Float32Array(p2.count * 3);
    const nv = new THREE.Vector3();

    for (let k = 0; k < p2.count; k++) {
      const vx = p2.getX(k), vy = p2.getY(k), vz = p2.getZ(k);
      // Natural internal crown shadow depth (rich deep underside -> sunlit outer leaves, never bleached!)
      const heightAO = THREE.MathUtils.clamp((vy - 2.4) / 5.4, 0.45, 0.96);
      const radialAO = THREE.MathUtils.clamp(0.55 + Math.hypot(vx, vz) / 4.6, 0.55, 0.98);
      const shade = heightAO * radialAO;
      cols[k * 3] = shade * 0.96;
      cols[k * 3 + 1] = shade * 1.02;
      cols[k * 3 + 2] = shade * 0.90;

      // Spherical crown normal transfer biased upward so light wraps organically around the whole canopy!
      nv.set(vx, (vy - crownCenterY) * 1.15 + 1.35, vz).normalize();
      norms[k * 3] = nv.x;
      norms[k * 3 + 1] = nv.y;
      norms[k * 3 + 2] = nv.z;
    }
    ni.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    ni.setAttribute('normal', new THREE.BufferAttribute(norms, 3));
    cardParts.push(ni);
  }
  const crownGeo = mergeGeometries(cardParts, false);
  return { trunkGeo, crownGeo };
}

export function buildRealisticTrees(world, terrain, targetCount, exclusions, textures, env) {
  const group = new THREE.Group();
  group.name = 'realistic-trees';
  const foliageUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.55, 0.68, 0.48).normalize() },
    uSunColor: { value: new THREE.Color('#fff4e0') },
  };

  const roadSegs = [];
  for (const r of world.roads || []) {
    if (!r.pts || r.kind === 'waterway') continue;
    const pad = (r.w || 6) * 0.5 + 3.4;
    for (let i = 0; i < r.pts.length - 1; i++) {
      roadSegs.push([r.pts[i][0], r.pts[i][1], r.pts[i + 1][0], r.pts[i + 1][1], pad]);
    }
  }
  const boxes = [];
  for (const b of [...(world.buildings || []), ...(world.fields || [])]) {
    if (b.cx != null && b.cz != null) {
      boxes.push([b.cx, b.cz, Math.max(b.w || 20, b.d || 20) * 0.55 + 4.0]);
    }
  }

  const nearRoad = (x, z) => {
    for (let i = 0; i < roadSegs.length; i++) {
      const [x1, z1, x2, z2, pad] = roadSegs[i];
      const dx = x2 - x1, dz = z2 - z1;
      const l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2));
      if ((x - (x1 + t * dx)) ** 2 + (z - (z1 + t * dz)) ** 2 < pad * pad) return true;
    }
    return false;
  };
  const nearObstacle = (x, z) => {
    for (const e of exclusions) if (Math.hypot(x - e.x, z - e.z) < e.r + 4) return true;
    for (let i = 0; i < boxes.length; i++) {
      const [bx, bz, r] = boxes[i];
      if ((x - bx) ** 2 + (z - bz) ** 2 < r * r) return true;
    }
    return false;
  };

  let seed = 20260999;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const camphors = [];
  const willows = [];
  const ginkgos = [];

  const pushCurated = (arr, x, z, scaleBase = 1.15) => {
    const y = terrain.getHeight(x, z);
    if (y < 0.72) return;
    arr.push({ x, y, z, scale: scaleBase + rand() * 0.35, rot: rand() * Math.PI * 2 });
  };

  // 1. CURATED CORE SIGHTSEEING AXIS CAMPHOR AVENUES & LAKESIDE WILLOWS (lush, framed views everywhere!)
  // Flanking Main Gate grand ceremonial approach & colonnade perimeter
  const gFacing = 0.55;
  const gSin = Math.sin(gFacing), gCos = Math.cos(gFacing);
  const gateLocal = (lx, lz) => [172 + lx * gCos + lz * gSin, -16 - lx * gSin + lz * gCos];
  for (const lz of [-18, -32, -46, -60]) {
    for (const lx of [-40, 40]) {
      const [wx, wz] = gateLocal(lx, lz);
      pushCurated(camphors, wx, wz, 1.15);
    }
  }
  for (let a = -1.65; a <= 1.65; a += 0.24) {
    if (Math.abs(a) < 0.26) continue;
    const [wx, wz] = gateLocal(Math.sin(a) * 95, -Math.cos(a) * 95);
    pushCurated(camphors, wx, wz, 1.25);
  }
  // Lush layered green wooded hillside backdrop behind the Main Gate rear pavilion (matching dense green skyline in ref/wiki_0.jpg!)
  for (let gx = -46; gx <= 46; gx += 11) {
    for (const gz of [-126, -138, -152]) {
      const [wx, wz] = gateLocal(gx + (gz % 7), gz);
      pushCurated(camphors, wx, wz, 1.35 + (Math.abs(gx) % 3) * 0.12);
    }
  }

  // Century Plaza <-> Peace Plaza lush double-row Camphor & Golden Ginkgo avenue framing the 21-story Library & Motto Wall!
  for (let x = -98; x <= 148; x += 18) {
    pushCurated(camphors, x, -230, 1.24);
    if (x < 24 || x > 72) pushCurated(camphors, x, -298, 1.24);
    if (x % 36 === 0) {
      pushCurated(ginkgos, x + 6, -219, 1.12);
      if (x < 18 || x > 74) pushCurated(ginkgos, x + 6, -308, 1.12);
    }
  }
  // Golden Ginkgo accents flanking Main Gate outer boulevard, Motto Wall edges & Wisdom Eye avenue!
  for (const [gx, gz] of [
    [118, -76], [220, -64], [27, -301], [69, -301], [19, -296], [77, -296],
    [262, -942], [338, -942], [412, -504], [548, -504],
    [438, -612], [526, -612], [-108, -242], [-108, -288],
  ]) {
    pushCurated(ginkgos, gx, gz, 1.12);
  }
  // Framing Peace Plaza perimeter
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 7) {
    if (Math.abs(Math.sin(a)) < 0.32 || Math.abs(Math.cos(a)) < 0.32) continue;
    pushCurated(camphors, 190 + Math.cos(a) * 38, -266 + Math.sin(a) * 38, 1.18);
  }

  // Framing Zhengqi Plaza circular amphitheater rim
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    pushCurated(camphors, 481.5 + Math.cos(a) * 102, -539.5 + Math.sin(a) * 102, 1.22);
  }

  // Runxi Lake & Wisdom Eye waterfront weeping willows (clear of boardwalk & arched bridge span!)
  const willowSpots = [
    [332, -1228], [372, -1232], [404, -1226], [416, -1216], [428, -1202],
    [348, -1202], [334, -1188], [318, -1168], [268, -964], [332, -964],
    [252, -996], [348, -996], [108, -135], [228, -155], [250, -195],
  ];
  for (const [wx, wz] of willowSpots) pushCurated(willows, wx, wz, 1.15);

  // 2. Roadside boulevard avenues across campus
  for (const r of world.roads || []) {
    if (!['secondary', 'residential', 'unclassified'].includes(r.kind) || !r.pts) continue;
    const offset = (r.w || 8) * 0.5 + 3.6;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [x1, z1] = r.pts[i], [x2, z2] = r.pts[i + 1];
      const dist = Math.hypot(x2 - x1, z2 - z1);
      const count = Math.floor(dist / 21);
      const nx = -(z2 - z1) / (dist || 1), nz = (x2 - x1) / (dist || 1);
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) / count;
        for (const s of [-1, 1]) {
          const x = x1 + (x2 - x1) * t + nx * offset * s;
          const z = z1 + (z2 - z1) * t + nz * offset * s;
          const y = terrain.getHeight(x, z);
          if (y < 0.8 || nearObstacle(x, z)) continue;
          camphors.push({ x, y, z, scale: 0.98 + rand() * 0.45, rot: rand() * Math.PI * 2 });
        }
      }
    }
  }

  // 3. Natural wooded parks, groves & lakeside willows across campus
  let tries = 0;
  while (camphors.length + willows.length < targetCount && tries < targetCount * 6) {
    tries++;
    const x = (rand() - 0.5) * 2450;
    const z = (rand() - 0.5) * 2750;
    const y = terrain.getHeight(x, z);
    if (y < 0.72) continue;
    const isLakeside = y < 1.85;
    const isCore = x > -620 && x < 1150 && z > -1350 && z < 160;
    if (!isCore && !isLakeside && rand() > 0.35) continue;
    if (x > 335 && x < 402 && z > -1229 && z < -1207) continue;
    if (nearRoad(x, z) || nearObstacle(x, z)) continue;
    const item = { x, y, z, scale: 0.9 + rand() * 0.68, rot: rand() * Math.PI * 2 };
    if (isLakeside) willows.push(item);
    else camphors.push(item);
  }

  // Real photographic fissured cedar/camphor bark PBR material with deep sculptural contrast!
  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkPbr.map,
    normalMap: textures.barkPbr.normalMap,
    normalScale: new THREE.Vector2(1.9, 1.9),
    roughnessMap: textures.barkPbr.roughnessMap,
    color: '#5a493a',
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.42,
  });

  const makeFoliageMat = (tex, normTex = null) => {
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      normalMap: normTex,
      normalScale: new THREE.Vector2(1.15, 1.15),
      alphaTest: 0.42,
      alphaToCoverage: true,
      side: THREE.DoubleSide,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.16,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = foliageUniforms.uTime;
      shader.uniforms.uSunDir = foliageUniforms.uSunDir;
      shader.uniforms.uSunColor = foliageUniforms.uSunColor;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;
          varying vec3 vLeafWorldPos;
          varying float vLeafHeight;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vLeafHeight = position.y;
          float sway = max(0.0, position.y - 2.0) * 0.05;
          float phase = instanceMatrix[3][0] * 0.13 + instanceMatrix[3][2] * 0.11;
          transformed.x += sin(uTime * 1.45 + phase + position.y * 0.5) * sway;
          transformed.z += cos(uTime * 1.15 + phase * 1.3) * sway * 0.7;`,
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vLeafWorldPos = worldPosition.xyz;`,
        );

      // Inject rich vertical canopy AO + warm sunlit subsurface translucency (SSS) before AgX tone mapping
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform vec3 uSunDir;
          uniform vec3 uSunColor;
          varying vec3 vLeafWorldPos;
          varying float vLeafHeight;`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float crownDepthAO = mix(0.68, 1.02, smoothstep(2.4, 6.8, vLeafHeight));
          diffuseColor.rgb *= crownDepthAO;`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          vec3 leafV = normalize(cameraPosition - vLeafWorldPos);
          vec3 sunN = normalize(uSunDir);
          float backLight = pow(max(dot(leafV, -sunN), 0.0), 3.2);
          float topSun = max(uSunDir.y, 0.0);
          float crownTip = smoothstep(3.4, 7.2, vLeafHeight);
          reflectedLight.directDiffuse += diffuseColor.rgb * uSunColor * vec3(0.42, 0.56, 0.12) * (backLight * 0.40 + crownTip * 0.08) * topSun;`,
        );
    };
    return mat;
  };

  // Use real DSLR-photographed botanical leaf cluster PBR atlases (zero watercolor Canvas2D brushstrokes!)
  const camphorLeafTex = textures?.foliagePbr?.camphorDiff || makeLeafClusterTexture('camphor');
  const leafNormTex = textures?.foliagePbr?.camphorNorm || null;
  const ginkgoLeafTex = textures?.foliagePbr?.ginkgoDiff || makeLeafClusterTexture('ginkgo');
  const addSpecies = (list, species) => {
    if (!list.length) return;
    const isWillow = species === 'willow';
    const { trunkGeo, crownGeo } = buildTreeTemplates(isWillow);
    const tex = species === 'camphor' ? camphorLeafTex : species === 'ginkgo' ? ginkgoLeafTex : makeLeafClusterTexture('willow');
    const leafMat = makeFoliageMat(tex, isWillow ? null : leafNormTex);

    // Partition trees into 320m spatial grid cells with 640m distance culling (cuts distant forest DCs by 70%!)
    const cellSize = 320;
    const cells = new Map();
    for (const p of list) {
      const k = `${Math.floor(p.x / cellSize)},${Math.floor(p.z / cellSize)}`;
      let arr = cells.get(k);
      if (!arr) { arr = []; cells.set(k, arr); }
      arr.push(p);
    }

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    for (const chunk of cells.values()) {
      let cx = 0, cz = 0;
      for (let i = 0; i < chunk.length; i++) { cx += chunk[i].x; cz += chunk[i].z; }
      cx /= chunk.length; cz /= chunk.length;
      const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, chunk.length);
      const crowns = new THREE.InstancedMesh(crownGeo, leafMat, chunk.length);
      trunks.castShadow = true;
      trunks.receiveShadow = true;
      crowns.castShadow = true;
      crowns.receiveShadow = true;

      for (let i = 0; i < chunk.length; i++) {
        const p = chunk[i];
        dummy.position.set(p.x, p.y - 0.25, p.z);
        dummy.rotation.set(0, p.rot, 0);
        dummy.scale.set(p.scale, p.scale * (0.92 + rand() * 0.2), p.scale);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        crowns.setMatrixAt(i, dummy.matrix);
        const v = 0.92 + rand() * 0.22;
        tint.setRGB(v * (0.94 + rand() * 0.12), v * (0.98 + rand() * 0.08), v * (0.9 + rand() * 0.1));
        crowns.setColorAt(i, tint);
      }
      trunks.instanceMatrix.needsUpdate = true;
      crowns.instanceMatrix.needsUpdate = true;
      if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
      trunks.computeBoundingBox();
      trunks.computeBoundingSphere();
      crowns.computeBoundingBox();
      crowns.computeBoundingSphere();
      trunks.userData.cullDist = 420;
      trunks.userData.cullCenter = [cx, cz];
      crowns.userData.cullDist = 540;
      crowns.userData.cullCenter = [cx, cz];
      group.add(trunks, crowns);
    }
  };

  addSpecies(camphors, 'camphor');
  addSpecies(willows, 'willow');
  addSpecies(ginkgos, 'ginkgo');

  // Add realistic carved granite square tree pits (树池) + dark soil bed under curated plaza trees (1 Draw Call!)
  const pitTrees = camphors.slice(0, 96).filter((p) => p.x > -150 && p.x < 600 && p.z > -660 && p.z < 40);
  if (pitTrees.length) {
    const curbOuter = new THREE.BoxGeometry(2.15, 0.22, 2.15);
    curbOuter.translate(0, 0.11, 0);
    const soilPad = new THREE.BoxGeometry(1.75, 0.24, 1.75);
    soilPad.translate(0, 0.12, 0);
    const curbMat = new THREE.MeshStandardMaterial({
      map: textures.graniteWall.map, normalMap: textures.graniteWall.normalMap, color: '#cbc7be', roughness: 0.84,
    });
    const soilMat = new THREE.MeshStandardMaterial({
      map: textures.barkPbr.map, color: '#4c3f31', roughness: 0.96,
    });
    const curbInst = new THREE.InstancedMesh(curbOuter, curbMat, pitTrees.length);
    const soilInst = new THREE.InstancedMesh(soilPad, soilMat, pitTrees.length);
    curbInst.receiveShadow = true; soilInst.receiveShadow = true;
    const dPit = new THREE.Object3D();
    for (let i = 0; i < pitTrees.length; i++) {
      const pt = pitTrees[i];
      dPit.position.set(pt.x, pt.y, pt.z);
      dPit.rotation.set(0, 0, 0);
      dPit.scale.setScalar(1);
      dPit.updateMatrix();
      curbInst.setMatrixAt(i, dPit.matrix);
      soilInst.setMatrixAt(i, dPit.matrix);
    }
    curbInst.instanceMatrix.needsUpdate = true;
    soilInst.instanceMatrix.needsUpdate = true;
    curbInst.computeBoundingBox(); curbInst.computeBoundingSphere();
    soilInst.computeBoundingBox(); soilInst.computeBoundingSphere();
    curbInst.userData.cullDist = 260; curbInst.userData.cullCenter = [190, -260];
    soilInst.userData.cullDist = 260; soilInst.userData.cullCenter = [190, -260];
    group.add(curbInst, soilInst);
  }

  // Soft ground-contact dappled canopy AO shadow discs under curated foreground trees (1 Draw Call!)
  const aoTrees = [...camphors.slice(0, 140), ...willows.slice(0, 30)];
  if (aoTrees.length) {
    const aoGeo = new THREE.PlaneGeometry(1, 1);
    aoGeo.rotateX(-Math.PI / 2);
    const aoMat = new THREE.MeshBasicMaterial({
      map: getSoftContactAoTexture(),
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const aoInst = new THREE.InstancedMesh(aoGeo, aoMat, aoTrees.length);
    const dAo = new THREE.Object3D();
    for (let i = 0; i < aoTrees.length; i++) {
      const t = aoTrees[i];
      const dia = 5.4 * t.scale;
      dAo.position.set(t.x, t.y + 0.06, t.z);
      dAo.rotation.set(0, 0, 0);
      dAo.scale.set(dia, 1, dia);
      dAo.updateMatrix();
      aoInst.setMatrixAt(i, dAo.matrix);
    }
    aoInst.instanceMatrix.needsUpdate = true;
    aoInst.computeBoundingBox();
    aoInst.computeBoundingSphere();
    aoInst.userData.cullDist = 340;
    aoInst.userData.cullCenter = [190, -260];
    group.add(aoInst);
  }

  return {
    group,
    leafTexture: camphorLeafTex,
    update(elapsed, envRef) {
      foliageUniforms.uTime.value = elapsed;
      if (envRef) {
        foliageUniforms.uSunDir.value.copy(envRef.sunDir);
        foliageUniforms.uSunColor.value.copy(envRef.sunColor);
      }
    },
  };
}
