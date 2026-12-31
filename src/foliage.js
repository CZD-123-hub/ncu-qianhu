import {bankTree,bankDistance,imprint} from './lakeGrove.js';
import { lakeEdge } from './lakeEdge.js';
import {courts,courtTrees} from './teachingPlan.js';
import {wallGrove,bendGrove} from './axisSurvey.js';
import { breeze } from './survey.js';
import { gateWorld as gateLocal } from './entranceProfile.js';
import {avenueTrees,dormTrees,onConnector} from './districtPaths.js';
import { shoreGrove, axisBedTrees, onWalk, northVerge, plazaTrees } from './campusAxis.js';
import {canopyField} from './lakeFacade.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getSoftContactAoTexture, GROUND_ENV_UNIFORMS } from './photoRealShader.js';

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
  const isMetasequoia = species === 'metasequoia';
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);

  // Deterministic RNG so crisp botanical spray silhouettes look consistent and lacy (NO solid green pancake discs!)
  let seed = isWillow ? 918273 : isGinkgo ? 628319 : isMetasequoia ? 518427 : 314159;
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

  if (isMetasequoia) {
    // Iconic NCU Qianhu Lakeside Dawn Redwood / Metasequoia (水杉): tall lush conical needle canopy with feathery russet-emerald tips!
    ctx.lineCap = 'round';
    const cx0 = S * 0.5, cy0 = S * 0.5;
    for (let branch = 0; branch < 14; branch++) {
      const ang = (branch / 14) * Math.PI * 2 + (rnd() - 0.5) * 0.22;
      const len = 175 + rnd() * 58;
      const ex = cx0 + Math.cos(ang) * len;
      const ey = cy0 + Math.sin(ang) * len;
      ctx.strokeStyle = 'rgba(82, 52, 32, 0.85)';
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.lineTo(ex, ey); ctx.stroke();

      const pairs = 11;
      for (let p = 1; p <= pairs; p++) {
        const t = p / (pairs + 0.5);
        const bx = cx0 + (ex - cx0) * t;
        const by = cy0 + (ey - cy0) * t;
        const subLen = (1.12 - t * 0.52) * (66 + rnd() * 24);
        for (const side of [-1, 1]) {
          const sa = ang + side * (0.64 + (rnd() - 0.5) * 0.16);
          const tx = bx + Math.cos(sa) * subLen;
          const ty = by + Math.sin(sa) * subLen;
          ctx.strokeStyle = 'rgba(88, 58, 34, 0.72)';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
          const nCount = 14;
          for (let n = 1; n <= nCount; n++) {
            const nt = n / nCount;
            const nx = bx + (tx - bx) * nt;
            const ny = by + (ty - by) * nt;
            const nLen = (1.1 - nt * 0.35) * 18 + rnd() * 6;
            const isRussetTip = t > 0.72 && rnd() > 0.52;
            const hue = isRussetTip ? (32 + rnd() * 18) : (82 + rnd() * 24);
            const sat = isRussetTip ? (48 + rnd() * 16) : (38 + rnd() * 18);
            const light = 13 + t * 12 + rnd() * 11;
            for (const ns of [-1, 1]) {
              drawPointedLeaf(nx, ny, sa + ns * 0.78, nLen, 3.2, hue, sat, light);
            }
          }
        }
      }
    }
  } else if (isWillow) {
    // 柳叶沿弯曲枝条错位着生，末梢变细，避免成对叶片重复成人字纹。
    for (let s = 0; s < 11; s++) {
      const sx = 64 + (s / 10) * 384 + (rnd() - 0.5) * 22;
      const topY = 24 + Math.abs(s - 5) * 14 + rnd() * 20;
      const botY = 484 - Math.abs(s - 5) * 9 - rnd() * 103;
      const sway = (rnd() - 0.5) * 62;
      const bow=(rnd()-.5)*54;

      // Slender olive-brown drooping twig stem
      ctx.strokeStyle = 'rgba(84, 78, 46, 0.78)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(sx, topY);
      ctx.quadraticCurveTo(sx+bow,(topY+botY)*.5,sx+sway,botY);
      ctx.stroke();

      const steps = 42;
      for (let i = 0; i < steps; i++) {
        const t = (i+rnd()*.85)/steps;
        const bx = sx + 2*bow*t*(1-t)+sway*t*t;
        const by = topY + (botY - topY) * t;
        {
          const side=i%2?1:-1;
          const ang=Math.PI*.5+side*(.12+rnd()*.95)+.13*Math.sin(s);
          const len=(21+rnd()*23)*(1-.23*t);
          const wid=3.2+rnd()*3.7;
          const hue = 80 + rnd() * 22;
          const sat = 40 + rnd() * 18;
          const light = 17 + (1 - t) * 10 + (rnd() * 14);
          drawPointedLeaf(bx+Math.cos(ang)*len*.46,by+Math.sin(ang)*len*.46,ang,len,wid,hue,sat,light);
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

function makeTreeImpostorTexture() {
  // Multi-tone full-tree distant silhouette card (trunk + volumetric shaded canopy) for ultra-cheap distant campus groves!
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  let seed = 408127;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  // Flared dark bark trunk + primary forks
  ctx.fillStyle = '#47392d';
  ctx.beginPath();
  ctx.moveTo(S * 0.47, S * 0.98);
  ctx.lineTo(S * 0.53, S * 0.98);
  ctx.lineTo(S * 0.515, S * 0.56);
  ctx.lineTo(S * 0.485, S * 0.56);
  ctx.closePath();
  ctx.fill();

  // Layered shaded botanical leaf clumps forming a realistic sunlit rounded subtropical crown
  const clusters = [
    [0.50, 0.34, 0.25], [0.34, 0.44, 0.21], [0.66, 0.44, 0.21],
    [0.42, 0.24, 0.19], [0.58, 0.25, 0.19], [0.27, 0.54, 0.17],
    [0.73, 0.54, 0.17], [0.50, 0.54, 0.22], [0.50, 0.16, 0.16],
  ];
  for (let pass = 0; pass < 3; pass++) {
    for (const [cx, cy, r] of clusters) {
      const count = pass === 0 ? 40 : pass === 1 ? 34 : 24;
      for (let i = 0; i < count; i++) {
        const a = rnd() * Math.PI * 2;
        const rad = Math.pow(rnd(), 0.65) * r * S;
        const lx = cx * S + Math.cos(a) * rad;
        const ly = cy * S + Math.sin(a) * rad * 0.92;
        const leafR = (pass === 0 ? 22 : pass === 1 ? 15 : 10) + rnd() * 9;
        const topFactor = Math.max(0, 1 - (ly / (S * 0.68)));
        const hue = 94 + rnd() * 24;
        const sat = 30 + rnd() * 18;
        const light = (pass === 0 ? 11 : pass === 1 ? 19 : 27) + topFactor * 10 + rnd() * 6;
        ctx.fillStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
        ctx.beginPath();
        ctx.ellipse(lx, ly, leafR, leafR * (0.55 + rnd() * 0.35), rnd() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// 以根颈和枝杈交界分段，底环埋入土中。树皮纵向按米铺贴，避免在水杉上拉长。
export function treeStem(height,tip,segments){
  const stem=new THREE.CylinderGeometry(tip,.42,height,segments,2);
  stem.translate(0,height/2,0);
  const {position,uv}=stem.attributes;
  for(let i=0;i<3*(segments+1);i++){
    const ring=Math.floor(i/(segments+1)),angle=uv.getX(i)*2*Math.PI;
    const y=ring===0?height:ring===1 ? .94:0;
    const rib=Math.cos(3*angle+.35);
    const radius=ring===0?tip:ring===1 ? .314+.012*rib:.391+.029*rib;
    position.setXYZ(i,Math.sin(angle)*radius,y,Math.cos(angle)*radius);
    uv.setY(i,y/2.15);
  }
  // 顶盖封住高处俯视的空洞，移除土下底盖。
  stem.setIndex(Array.from(stem.index.array.slice(0,stem.groups[2].start)));
  stem.clearGroups();
  stem.computeVertexNormals();
  // UV 接缝处共用同一个平滑法线。
  const normal=stem.attributes.normal,a=new THREE.Vector3(),b=new THREE.Vector3();
  for(let ring=0;ring<3;ring++){
    const i=ring*(segments+1),j=i+segments;
    a.fromBufferAttribute(normal,i).add(b.fromBufferAttribute(normal,j)).normalize();
    normal.setXYZ(i,a.x,a.y,a.z);
    normal.setXYZ(j,a.x,a.y,a.z);
  }
  const result=stem.toNonIndexed();
  stem.dispose();
  return result;
}

export function buildTreeTemplates(species = 'camphor') {
  const isWillow = species === 'willow';
  const isMetasequoia = species === 'metasequoia';

  if (isMetasequoia) {
    // Tall lush conical NCU Qianhu Dawn Redwood (水杉): straight reddish trunk + 6 vertical spire fins + 26 full feathery bough whorls!
    const trunkParts = [];
    const trunkH = 11.0;
    trunkParts.push(treeStem(trunkH,.08,7));
    const trunkGeo = mergeGeometries(trunkParts, false);

    const cardParts = [];
    const pushMetCard = (card) => {
      const ni = card.toNonIndexed();
      const p2 = ni.attributes.position;
      const cols = new Float32Array(p2.count * 3);
      const norms = new Float32Array(p2.count * 3);
      const nv = new THREE.Vector3();
      for (let k = 0; k < p2.count; k++) {
        const vx = p2.getX(k), vy = p2.getY(k), vz = p2.getZ(k);
        const shade = THREE.MathUtils.clamp(0.56 + (vy / 13.0) * 0.44, 0.54, 1.0);
        cols[k * 3] = shade * 0.98;
        cols[k * 3 + 1] = shade * 1.0;
        cols[k * 3 + 2] = shade * 0.90;
        nv.set(vx * 0.35, 1.85, vz * 0.35).normalize();
        norms[k * 3] = nv.x; norms[k * 3 + 1] = nv.y; norms[k * 3 + 2] = nv.z;
      }
      ni.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      ni.setAttribute('normal', new THREE.BufferAttribute(norms, 3));
      cardParts.push(ni);
    };

    // 1. Vertical pyramidal interior volume cards (give rich dense conifer silhouette from eye level!)
    for (let v = 0; v < 4; v++) {
      const a = (v / 4) * Math.PI;
      const lowerV = new THREE.PlaneGeometry(4.4, 5.2, 1, 1);
      lowerV.rotateY(a);
      lowerV.translate(0, 5.2, 0);
      pushMetCard(lowerV);
      const upperV = new THREE.PlaneGeometry(2.8, 4.6, 1, 1);
      upperV.rotateY(a + 0.35);
      upperV.translate(0, 9.6, 0);
      pushMetCard(upperV);
    }

    // 2. Layered conical exterior feathery bough tiers tapering cleanly to the spire apex
    const tiers = [
      { y: 2.9, rad: 2.35, size: 4.5, count: 5, tilt: 0.24 },
      { y: 4.6, rad: 2.10, size: 4.2, count: 5, tilt: 0.22 },
      { y: 6.3, rad: 1.75, size: 3.7, count: 5, tilt: 0.20 },
      { y: 8.0, rad: 1.35, size: 3.2, count: 4, tilt: 0.16 },
      { y: 9.7, rad: 0.88, size: 2.6, count: 4, tilt: 0.12 },
      { y: 11.4, rad: 0.35, size: 1.95, count: 3, tilt: 0.06 },
    ];
    let idx = 0;
    for (const tier of tiers) {
      for (let i = 0; i < tier.count; i++) {
        const th = (i / tier.count) * Math.PI * 2 + tier.y * 0.73;
        const cx = Math.cos(th) * tier.rad * 0.52;
        const cz = Math.sin(th) * tier.rad * 0.52;
        const card = new THREE.PlaneGeometry(tier.size, tier.size * 0.94, 1, 1);
        card.rotateX(Math.PI * 0.26 + tier.tilt + ((idx % 3) - 1) * 0.10);
        card.rotateY(th);
        card.translate(cx, tier.y, cz);
        pushMetCard(card);
        idx++;
      }
    }
    return { trunkGeo, crownGeo: mergeGeometries(cardParts, false) };
  }

  // 1. Flared natural trunk + 3 angled primary boughs (lightweight 48-tri trunk under lush canopy!)
  const trunkParts = [];
  const mainH = isWillow ? 3.9 : 4.4;
  trunkParts.push(treeStem(mainH,.18,6));

  const boughCount = 3;
  for (let i = 0; i < boughCount; i++) {
    const a = (i / boughCount) * Math.PI * 2 + 0.35;
    const b = new THREE.CylinderGeometry(0.07, 0.16, 2.7, 5);
    b.translate(0, 1.3, 0);
    b.rotateZ(0.56 + (i % 2) * 0.12);
    b.rotateY(a);
    b.translate(0, mainH - 0.85, 0);
    trunkParts.push(b.toNonIndexed());
    // Forked upper sub-branch peeking naturally through foliage crown (v25 #1!)
    if (!isWillow) {
      const sb = new THREE.CylinderGeometry(0.04, 0.08, 1.85, 5);
      sb.translate(0, 0.9, 0);
      sb.rotateZ(-0.42);
      sb.rotateY(a + 0.72);
      sb.translate(Math.cos(a) * 0.65, mainH + 0.45, -Math.sin(a) * 0.65);
      trunkParts.push(sb.toNonIndexed());
    }
  }
  const trunkGeo = mergeGeometries(trunkParts, false);

  // 2. Full volumetric foliage canopy: weeping willows use drooping outer curtain strands; camphor/ginkgo use lush 18-spray dome!
  const cardParts = [];
  const crownCenterY = isWillow ? 5.1 : 5.7;
  if (isWillow) {
    // 6 upper dome sprays + 14 tall vertical cascading curtain drapes hanging gracefully toward the lakeshore!
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const card = new THREE.PlaneGeometry(4.2, 3.6, 1, 1);
      card.rotateX(0.45);
      card.rotateY(a);
      card.translate(Math.cos(a) * 1.4, 5.9, Math.sin(a) * 1.4);
      const ni = card.toNonIndexed();
      const p2 = ni.attributes.position;
      const cols = new Float32Array(p2.count * 3);
      const norms = new Float32Array(p2.count * 3);
      const nv = new THREE.Vector3();
      for (let k = 0; k < p2.count; k++) {
        const vx = p2.getX(k), vy = p2.getY(k), vz = p2.getZ(k);
        cols[k * 3] = 0.88; cols[k * 3 + 1] = 0.96; cols[k * 3 + 2] = 0.82;
        nv.set(vx, 2.2, vz).normalize();
        norms[k * 3] = nv.x; norms[k * 3 + 1] = nv.y; norms[k * 3 + 2] = nv.z;
      }
      ni.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      ni.setAttribute('normal', new THREE.BufferAttribute(norms, 3));
      cardParts.push(ni);
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.14;
      const ringR = i % 2 === 0 ? 2.55 : 1.75;
      const drapeH = 4.5+.63*Math.sin(i*3.72);
      const drapeW = i % 2 === 0 ? 3.2 : 2.9;
      const card = new THREE.PlaneGeometry(drapeW, drapeH, 1, 2);
      card.rotateX(-0.14); // Gently flared outward skirt
      card.rotateY(a + Math.PI * 0.5 + ((i % 3) - 1) * 0.25);
      card.translate(Math.cos(a) * ringR, 3.85 + (i % 2) * 0.45, Math.sin(a) * ringR);
      const ni = card.toNonIndexed();
      const p2 = ni.attributes.position;
      const cols = new Float32Array(p2.count * 3);
      const norms = new Float32Array(p2.count * 3);
      const nv = new THREE.Vector3();
      for (let k = 0; k < p2.count; k++) {
        const vx = p2.getX(k), vy = p2.getY(k), vz = p2.getZ(k);
        const shade = THREE.MathUtils.clamp(0.62 + (vy - 1.4) / 5.4 * 0.38, 0.56, 1.0);
        cols[k * 3] = shade * 0.95; cols[k * 3 + 1] = shade * 1.02; cols[k * 3 + 2] = shade * 0.88;
        nv.set(vx, 1.15, vz).normalize();
        norms[k * 3] = nv.x; norms[k * 3 + 1] = nv.y; norms[k * 3 + 2] = nv.z;
      }
      ni.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      ni.setAttribute('normal', new THREE.BufferAttribute(norms, 3));
      cardParts.push(ni);
    }
    return { trunkGeo, crownGeo: mergeGeometries(cardParts, false) };
  }

  // 同一树种复用固定枝团，保证切换画质或重新加载后树冠轮廓一致。
  let seed=species==='ginkgo'?13007:27059;
  const jitter=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296-.5;};
  const count = 29;
  for (let i = 0; i < count; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    // 三条主枝的末端形成错落的枝团，银杏向上收束，香樟沿侧枝铺开。
    const upper=Math.cos(phi), fan=species==='ginkgo';
    const branch=Math.cos(3*(theta+.35));
    const spread=Math.sin(phi)*(fan?2.31-.85*upper:2.75-.23*upper);
    const rad=spread*(.84+.17*branch+.34*jitter());
    const cx=Math.cos(theta)*rad+.36*upper;
    const cy=crownCenterY+upper*(fan?2.63:1.94)+.51*branch+.58*jitter();
    const cz=Math.sin(theta)*rad;
    const cardSize=(3.16+jitter()*1.26)*(1-.17*Math.max(0,upper));
    const arch=.24+.18*Math.sin(i*2.37);
    const card = new THREE.PlaneGeometry(cardSize, cardSize*(.97+jitter()*.22), 1, 1);
    const tips=card.attributes.position;
    for(let j=0;j<tips.count;j++){
      const x=tips.getX(j),y=tips.getY(j);
      tips.setXYZ(j,x*(y>0?.83:1.06),y+arch*x*.46,arch*x*(y>0?.45:-.31));
    }
    card.rotateX(jitter()*.85);
    card.rotateY(theta+jitter()*.8);
    card.rotateZ(jitter()*.55);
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
      const tip=THREE.MathUtils.smoothstep(vy,4.3,8.6);
      const shade=heightAO*radialAO*(.95+.12*Math.cos(theta*2.1)+.17*tip+.055*Math.sin(vx*1.8+vz));
      cols[k*3]=shade*(.86+.21*tip);
      cols[k*3+1]=shade*(1.02+.07*tip);
      cols[k*3+2]=shade*(1.02-.21*tip);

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

// 只让太阳产生叶片透光。昼夜系统在入夜后会把主光源转向月亮。
export function leafSunlight(env){
  const sun=env.solarDirection??env.sunDir;
  const cover=env.weather==='clear'||env.weather==='after_rain'?1:.19;
  return cover*(1-env.nightFactor)*THREE.MathUtils.smoothstep(sun.y,0,.23);
}

export function buildRealisticTrees(world, terrain, targetCount, exclusions, textures, env, quality = null, physics=null) {
  const isLow = quality?.id === 'low';
  const group = new THREE.Group();
  group.name = 'realistic-trees';
  const foliageUniforms = {
    uGust: {value:0.73},
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.55, 0.68, 0.48).normalize() },
    uSunColor: { value: new THREE.Color('#fff4e0') },
    uAutumnMix: { value: 0 },
    uSpringMix: { value: 0 },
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
      boxes.push([b.cx, b.cz, Math.max(b.w || 20, b.d || 20) * 0.55 + 4.0,b]);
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
  const nearObstacle = (x, z, checkPlaza=false) => {
    for (const e of exclusions) if (Math.hypot(x - e.x, z - e.z) < e.r + 4) return true;
    for (let i = 0; i < boxes.length; i++) {
      const [bx, bz, r, footprint] = boxes[i];
      // 世纪广场为狭长矩形，外接圆会把百米外的水岸一起排除。
      if(checkPlaza&&footprint.kind==='plaza'&&!footprint.rot){
        if(Math.abs(x-bx)<footprint.w/2+4&&Math.abs(z-bz)<footprint.d/2+4)return true;
        continue;
      }
      if ((x - bx) ** 2 + (z - bz) ** 2 < r * r) return true;
    }
    return false;
  };

  let seed = 20260999;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const camphors = [];
  const willows = [];
  const ginkgos = [];
  const metasequoias = [];

  const pushCurated = (arr, x, z, scaleBase = 1.15, opts = null) => {
    const y = terrain.getHeight(x, z) + (opts?.yBoost || 0);
    if (y < 0.72) return;
    arr.push({ x, y, z, scale: scaleBase + rand() * 0.35, rot: rand() * Math.PI * 2, noPit: !!opts?.noPit });
  };

  // 1. CURATED CORE SIGHTSEEING AXIS CAMPHOR AVENUES & LAKESIDE WILLOWS (lush, framed views everywhere!)
  // Flanking Main Gate grand ceremonial approach & colonnade perimeter
  for (const lz of [-18, -32, -46, -60]) {
    for (const lx of [-40, 40]) {
      const [wx, wz] = gateLocal(lx, lz);
      pushCurated(camphors, wx, wz, 1.15);
    }
  }
  for (let a = -1.65; a <= 1.65; a += 0.24) {
    if (Math.abs(a) < 0.30) continue;
    const [wx, wz] = gateLocal(Math.sin(a) * 95, -Math.cos(a) * 95);
    pushCurated(camphors, wx, wz, 1.25);
  }
  // Century Plaza <-> Peace Plaza lush double-row Camphor & Golden Ginkgo avenue framing the 21-story Library & Motto Wall!
  for (let x = -98; x <= 148; x += 18) {
    const drift = Math.sin(x * 0.74) * 0.8;
    pushCurated(camphors, x + drift, -230 + drift, 1.04 + 0.15 * Math.cos(x));
    if (x < 12 || x > 84) pushCurated(camphors, x, -298, 1.24);
    if ((x + 98) % 36 === 0) {
      pushCurated(ginkgos, x + 6, -219, 1.12);
      if (x < 10 || x > 86) pushCurated(ginkgos, x + 6, -308, 1.12);
    }
  }
  // Lush natural wooded hillside forest rising directly BEHIND the 54.5m Motto Wall cypress phalanx (matching NCU 360°!)
  for(let hx=164;hx<=216;hx+=6.5){
    pushCurated(camphors,hx,-357.5-((hx*3)%5),1.72+.24*Math.sin(hx),{noPit:true});
  }
  for (const hx of [138,144,151,157,223,230,237,244]) {
    const z=-357.5-((hx*3)%5);
    if(!nearRoad(hx,z)&&!nearObstacle(hx,z)){
      camphors.push({x:hx,y:terrain.getHeight(hx,z),z,scale:1.8+.24*Math.sin(hx),rot:hx,noPit:true});
    }
  }
  // Golden Ginkgo accents flanking Main Gate outer boulevard, Motto Wall outer flanks & Wisdom Eye avenue!
  for (const [gx, gz] of [
    [118, -76], [220, -64], [154, -342], [226, -342],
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
    [332, -1228], [344, -1231], [362, -1233], [372, -1232], [392, -1231], [404, -1226], [416, -1216], [428, -1202],
    [348, -1202], [334, -1188], [318, -1168], [364, -1199], [422, -1222], [326, -1206],
    [268, -964], [332, -964], [252, -996], [348, -996], [108, -135], [228, -155], [250, -195],
  ];
  for (const [wx, wz] of willowSpots) pushCurated(willows, wx, wz, 1.16);

  // Iconic NCU Qianhu Lakeside Dawn Redwoods / Metasequoia (水杉): tall slender wetland spires framing Runxi Lake, Longteng Lake & Front Lake!
  const metasequoiaSpots = [
    // Runxi Lake north/west/east tall lakeside spire backdrop
    [324, -1236], [338, -1240], [356, -1242], [412, -1236], [426, -1230], [436, -1214], [438, -1192],
    [320, -1192], [312, -1174], [322, -1156], [442, -1172], [452, -1150], [380, -1244], [398, -1242],
    // Wisdom Eye waterfront flanking spires
    [244, -974], [248, -1012], [258, -1026], [352, -974], [356, -1012], [344, -1028],
    // Longteng Lake & Zhengqi Plaza wetland edge
    [392, -578], [402, -598], [416, -618], [552, -586], [568, -606], [578, -562], [572, -496],
    // Front Lake (前湖) entrance scenic banks
    [98, -124], [88, -142], [96, -162], [238, -146], [248, -168], [260, -186],
    // Library west park skyline accents
    [-168, -220], [-178, -242], [-174, -296], [-162, -314],
  ];
  for (const [mx, mz] of metasequoiaSpots) pushCurated(metasequoias, mx, mz, 1.08);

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
          if (onWalk(x,z,1.4)) continue;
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
    if (isLakeside) {
      if (rand() < 0.42) metasequoias.push(item);
      else willows.push(item);
    } else {
      camphors.push(item);
    }
  }

  // Real photographic fissured cedar/camphor bark PBR material + v33 Authentic Chinese University Tree-Trunk Lime Whitewashing!
  // Every avenue & campus tree displays chalky weathered white limewash from 0..1.05m height with bark-fissure relief & neat red collar line (0 extra DCs!).
  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkPbr.map,
    normalMap: textures.barkPbr.normalMap,
    normalScale: new THREE.Vector2(1.9, 1.9),
    roughnessMap: textures.barkPbr.roughnessMap,
    color: '#635140',
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.42,
  });
  barkMat.customProgramCacheKey = () => 'ncuTreeBarkWhitewashV122';
  barkMat.onBeforeCompile = (shader) => {
    shader.uniforms.uBarkWet=GROUND_ENV_UNIFORMS.uWetness;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uBarkWet;\nvarying float vBarkLocalY;\nvarying vec3 vBarkWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBarkLocalY = position.y * length(instanceMatrix[1].xyz) - .25;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvBarkWPos = worldPosition.xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uBarkWet;\nvarying float vBarkLocalY;\nvarying vec3 vBarkWPos;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float barkLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        float barkDetail=1.-smoothstep(.008,.046,fwidth(vBarkLocalY));
        float brush=sin(vBarkWPos.x*31.+vBarkWPos.z*23.)*.012*barkDetail;
        float cutJit = sin(vBarkWPos.x * 1.7 + vBarkWPos.z * 1.3) * 0.025+brush;
        float fissure=1.-smoothstep(.015,.09,barkLuma);
        float topCut = 1.04 + cutJit-.04*fissure;
        float dampBark=uBarkWet*(.36+.25*fissure+.30*(1.-smoothstep(.0,.76,vBarkLocalY)));
        float limeMask = (1.0 - smoothstep(topCut - 0.035, topCut + 0.015, vBarkLocalY)) * step(0.05, vBarkLocalY);
        // Deep bark crevices hold slightly darker chalk shadow while raised ridges gleam matte lime-white
        float creviceKeep = smoothstep(0.06, 0.24, barkLuma);
        float soilSplash = smoothstep(0.20, 0.50, vBarkLocalY);
        vec3 limeCol = mix(vec3(0.68, 0.65, 0.60), vec3(0.91, 0.90, 0.87), soilSplash) * (0.78 + 0.24 * creviceKeep);
        diffuseColor.rgb = mix(diffuseColor.rgb, limeCol, limeMask * (.88-.24*fissure));
        // Crisp 3cm traditional Chinese campus red insect-guard collar band crowning the whitewash!
        float redCollar = smoothstep(topCut - 0.048, topCut - 0.034, vBarkLocalY) * (1.0 - smoothstep(topCut - 0.014, topCut + 0.004, vBarkLocalY));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.68, 0.17, 0.15), redCollar * 0.82);
        float baseSoil=1.-smoothstep(.03,.34+brush,vBarkLocalY);
        diffuseColor.rgb *= (1.-.34*dampBark)*(1.-.37*baseSoil);
        diffuseColor.rgb *= 1.+limeMask*barkDetail*clamp((barkLuma-.07)*1.6,-.09,.085);`,
      ).replace('#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.45,dampBark*.72);`,
      );
  };

  const makeFoliageMat = (tex, normTex = null, species = 'camphor') => {
    const isWillow = species === 'willow';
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
    mat.customProgramCacheKey = () => `foliageWind_${species}_v121`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uLeafWet=GROUND_ENV_UNIFORMS.uWetness;
      shader.uniforms.uGust=foliageUniforms.uGust;
      shader.uniforms.uTime = foliageUniforms.uTime;
      shader.uniforms.uSunDir = foliageUniforms.uSunDir;
      shader.uniforms.uSunColor = foliageUniforms.uSunColor;
      shader.uniforms.uAutumnMix = foliageUniforms.uAutumnMix;
      shader.uniforms.uSpringMix = foliageUniforms.uSpringMix;

      const swayExpr = isWillow
        ? `float drape = 1.0 - smoothstep(1.5, 5.6, position.y);
           float sway = (0.04 + drape * 0.22)*uGust;
           float phase = instanceMatrix[3][0] * 0.15 + instanceMatrix[3][2] * 0.13;
           transformed.x += sin(uTime * 1.65 + phase + position.y * 0.7) * sway;
           transformed.z += cos(uTime * 1.25 + phase * 1.2 + position.x * 0.4) * sway * 0.75;`
        : `float sway = max(0.0, position.y - 2.0) * 0.048*uGust;
           float phase = instanceMatrix[3][0] * 0.13 + instanceMatrix[3][2] * 0.11;
           transformed.x += sin(uTime * 1.45 + phase + position.y * 0.5) * sway;
           transformed.z += cos(uTime * 1.15 + phase * 1.3) * sway * 0.7;`;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;
          uniform float uGust;
          varying vec3 vLeafWorldPos;
          varying float vLeafHeight;
          varying vec3 vSphereViewNrm;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vLeafHeight = position.y;
          vec3 spObjNrm = normalize(vec3(position.x, (position.y - 5.6) * 1.15 + 1.45, position.z));
          #ifdef USE_INSTANCING
            vSphereViewNrm = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * spObjNrm);
          #else
            vSphereViewNrm = normalize(normalMatrix * spObjNrm);
          #endif
          ${swayExpr}`,
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vLeafWorldPos = worldPosition.xyz;`,
        );

      // Inject rich vertical canopy AO + spherical normal wrap (eliminates flat cross-card shading seams!) + warm sunlit SSS
      const normTransferPatch = species === 'metasequoia'
        ? `#include <normal_fragment_maps>
          normal = normalize(mix(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), 0.72));`
        : (!isWillow
          ? `#include <normal_fragment_maps>
          normal = normalize(mix(normal, normalize(vSphereViewNrm), 0.74));`
          : '#include <normal_fragment_maps>');
      const autumnCol =
        species === 'ginkgo' ? 'vec3(1.05, 0.80, 0.14)' :
        species === 'metasequoia' ? 'vec3(0.90, 0.34, 0.11)' :
        species === 'willow' ? 'vec3(0.88, 0.74, 0.22)' :
        'vec3(0.82, 0.64, 0.18)';
      const autumnAmt =
        species === 'ginkgo' ? '0.92' :
        species === 'metasequoia' ? '0.90' :
        species === 'willow' ? '0.78' :
        '0.62';
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform vec3 uSunDir;
          uniform vec3 uSunColor;
          uniform float uLeafWet;
          uniform float uAutumnMix;
          uniform float uSpringMix;
          varying vec3 vLeafWorldPos;
          varying float vLeafHeight;
          varying vec3 vSphereViewNrm;`,
        )
        .replace('#include <normal_fragment_maps>', normTransferPatch)
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float crownDepthAO = mix(.80,1.05,smoothstep(2.4,6.8,vLeafHeight));
          // 叶片背光保留绿色，避免树冠顶部的灰白高光。
          diffuseColor.rgb*=vec3(.92,1.29,.64);
          diffuseColor.rgb+=vec3(.012,.031,.003)*crownDepthAO;
          if (uAutumnMix > 0.01) {
            float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
            float patchVar = 0.78 + 0.42 * sin(vLeafWorldPos.x * 0.09 + vLeafWorldPos.z * 0.07);
            vec3 autTone = ${autumnCol} * (0.44 + luma * 1.85) * patchVar;
            diffuseColor.rgb = mix(diffuseColor.rgb, autTone, uAutumnMix * ${autumnAmt});
          } else if (uSpringMix > 0.01) {
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 1.24, 0.82) + vec3(0.03, 0.07, 0.01), uSpringMix * 0.68);
          }
          float leafWet=uLeafWet*mix(.32,.88,smoothstep(2.,6.,vLeafHeight));
          diffuseColor.rgb *= crownDepthAO*(1.-.12*leafWet);`,
        )
        .replace('#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,.48,leafWet);`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          reflectedLight.directSpecular *= .18+.4*uLeafWet;
          reflectedLight.indirectSpecular *= .35;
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
  const speciesMaterials = {};
  let impostorMatRef = null;
  const treeChunks=[];
  const addSpecies = (list, species,form=-1) => {
    if (!list.length) return;
    const isWillow = species === 'willow';
    const isMeta = species === 'metasequoia';
    const { trunkGeo, crownGeo } = form<0 ? buildTreeTemplates(species) : bankTree(isWillow,form);
    const tex = speciesMaterials[species]?.map ||
      (species === 'camphor' ? camphorLeafTex :
      species === 'ginkgo' ? ginkgoLeafTex :
      makeLeafClusterTexture(species));
    const leafMat = speciesMaterials[species] || makeFoliageMat(tex, (isWillow || isMeta) ? null : leafNormTex, species);
    speciesMaterials[species] = leafMat;

    // Partition trees into coarse spatial grid cells (slashes tree chunk DCs by 60% while keeping smooth culling!)
    const cellSize = isLow ? 470 : quality?.id==='high' ? 112 : 360;
    const cells = new Map();
    for (const p of list) {
      const k = form>=0 ? "bank" : `${Math.floor(p.x / cellSize)},${Math.floor(p.z / cellSize)}`;
      let arr = cells.get(k);
      if (!arr) { arr = []; cells.set(k, arr); }
      arr.push(p);
    }

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    // 按树群最近边界裁剪，保留远景树片，均衡档避免隔湖重复绘制高模。
    const high=quality?.id==='high';
    const trunkCull = isLow ? 155 : high ? 420 : 255;
    const crownCull = isLow ? 215 : high ? 540 : 340;
    for (const chunk of cells.values()) {
      let cx = 0, cz = 0;
      for (let i = 0; i < chunk.length; i++) { cx += chunk[i].x; cz += chunk[i].z; }
      cx /= chunk.length; cz /= chunk.length;
      const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, chunk.length);
      const crowns = new THREE.InstancedMesh(crownGeo, leafMat, chunk.length);
      trunks.castShadow = !isLow||quality.shadows;
      trunks.receiveShadow = true;
      crowns.castShadow = !isLow||quality.shadows;
      crowns.receiveShadow = true;

      for (let i = 0; i < chunk.length; i++) {
        const p = chunk[i];
        dummy.position.set(p.x, p.y - 0.25, p.z);
        dummy.rotation.set(0, p.rot, 0);
        // 林带内成组变化，树冠和树干沿用同一个变换，保持远近轮廓一致。
        const grove=Math.sin(p.x*.083+p.z*.044)*Math.cos(p.z*.13);
        const width=1.045+.14*grove+.08*Math.sin(p.x*.73+p.z*.17);
        // 小幅自然倾斜，树根保持锚定，避免侵入道路。
        dummy.rotation.z=.024*Math.sin(p.x*.67+p.z*.54);
        dummy.rotation.x=.016*Math.cos(p.z*.81-p.x*.38);
        dummy.scale.set(p.scale*width,p.scale*(.88+rand()*.28-.09*grove),p.scale*(1-.09*grove));
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        crowns.setMatrixAt(i, dummy.matrix);
        const v = 0.92 + rand() * 0.22;
        tint.setRGB(v * (0.94 + rand() * 0.12), v * (0.98 + rand() * 0.08), v * (0.9 + rand() * 0.1));
        if(form>=0)tint.multiplyScalar(isWillow?1.13:1.02);
        tint.r*=1+.23*grove;
        tint.g*=.97+.12*grove;
        tint.b*=.95-.18*grove;
        crowns.setColorAt(i, tint);
      }
      trunks.instanceMatrix.needsUpdate = true;
      crowns.instanceMatrix.needsUpdate = true;
      if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
      trunks.computeBoundingBox();
      trunks.computeBoundingSphere();
      crowns.computeBoundingBox();
      crowns.computeBoundingSphere();
      trunks.userData.cullDist = species === 'camphor' ? trunkCull : (isLow ? 180 : high ? 750 : 310);
      trunks.userData.cullCenter = [cx, cz];
      crowns.userData.cullDist = species === 'camphor' ? crownCull : (isLow ? 240 : high ? 880 : 410);
      crowns.userData.cullCenter = [cx, cz];
      trunks.userData.cullBounds = trunks.boundingBox;
      crowns.userData.cullBounds = crowns.boundingBox;
      group.add(trunks, crowns);
      treeChunks.push({trunks,crowns,species,bank:form>=0});
    }
  };

  // 04:48 广场内部为低矮绿岛，路树沿北侧车道排列。
  // The plaza ring intersects both approaches. Filter after sampling to keep
  // the seeded layout stable and exclude trunks, pits and ground shadows together.
  // 正门硬质广场内只保留 landmarks.js 按航拍布置的树池。
  // 湖东岸观景草坪留出开敞空间，避免路树占据临水停留区。
  const inWalk = ({x,z}) => (x-92)**2+(z+115)**2<81 || (x>982&&x<1108&&z> -686&&z< -606) || onConnector(x,z) || onWalk(x,z,1.2) || Math.hypot(x-191,z+20)<92;
  for (const trees of [camphors, willows, ginkgos, metasequoias]) {
    for (let i=trees.length-1; i>=0; --i) {
      const {x,z}=trees[i];
      if (inWalk(trees[i]) || (x>-107 && x<135 && z>-320 && z<-234) ||
          (x>137 && x<245 && z>-343 && z<-304)) trees.splice(i,1);
    }
  }
  // 两片篮球场中间的树荫步道，避开两端的东西向通道。
  for(const {x,z,scale,rot} of avenueTrees){
    camphors.push({x,z,y:terrain.getHeight(x,z),scale,rot,noPit:true});
  }
  for(const [i,[dx,dz]] of dormTrees.entries()){
    const x=-524+dx,z=-170+dz;
    camphors.push({x,z,y:terrain.getHeight(x,z)+.6,scale:.81+.08*Math.sin(i),rot:i*1.45,noPit:true});
  }
  // 隆基路北侧的林缘，留出两个步行路口和墙前视线。
  for(const [i,{x,z}] of northVerge.entries()){
    const y=terrain.getWalkHeight(x,z);
    if(y>.72)camphors.push({x,z,y,axis:true,scale:.93+.13*Math.sin(i*1.6),rot:i*1.33,noPit:true});
  }
  for(const [i,{x,z}] of plazaTrees.entries()){
    const y=terrain.getWalkHeight(x,z);
    if(y>.72)camphors.push({x,z,y,axis:true,scale:.81+.1*Math.cos(i*2.4),rot:i*2.39,noPit:true});
  }
  // 04:40 西翼端墙外是错列乔木，首层窗下留空。绕开已有道路、建筑和街面。
  for(let i=0;i<13;i++){
    const x=-218+5*Math.sin(i*1.76),z=-301+i*6.22;
    const y=terrain.getHeight(x,z);
    if(y<.75||inWalk({x,z})||nearRoad(x,z)||nearObstacle(x,z,true)||
       Number.isFinite(terrain.street.height(x,z,-Infinity))||
       Math.abs(terrain.getWalkHeight(x,z)-y)>.1||
       camphors.some(t=>(x-t.x)**2+(z-t.z)**2<20))continue;
    const scale=.86+.24*Math.cos(1.75*i);
    camphors.push({x,y,z,scale,rot:i*2.37,noPit:true,axis:true});
    physics?.addBox(x,y+1.7,z,.25*scale,1.7,.25*scale,0,'exterior');
  }
  // 前排低冠与后排冠层交叠，沿用相同树心及碰撞。
  for(const [i,t] of wallGrove(terrain).entries())(i%7===2?ginkgos:camphors).push(t);
  for(const t of bendGrove(terrain))camphors.push(t);
  for(const t of shoreGrove(terrain))camphors.push({...t,noPit:true});
  for(let x=-186;x< -100;x+=8) {
    const z=-331+Math.sin(x*0.31)*2.5;
    if(!nearRoad(x,z) && !nearObstacle(x,z)) pushCurated(camphors,x,z,1.05,{noPit:true});
  }
  // 在通行清理之后布置花坛内部的树心。
  for (const [i, {x,z}] of axisBedTrees.entries()) {
    const y = terrain.getHeight(190,-266) + .58 + .25;
    const list = i % 3 === 1 ? ginkgos : camphors;
    list.push({x,y,z,scale:.65 + .09 * (i % 4),rot:i*.93,noPit:true});
  }
  // 正门实拍的林缘分两层，保留桥面、步道及广场视线，树高和间距为估计值。
  for(const side of [-1,1])for(let i=0;i<24;i++){
    const x=191+side*(30+7.4*(i%12)+2*Math.sin(i));
    const z=-127-23*Math.floor(i/12)+5*Math.cos(i*4);
    const y=terrain.getHeight(x,z);
    if(y<.8||nearRoad(x,z)||nearObstacle(x,z)||inWalk({x,z}))continue;
    camphors.push({x,y,z,scale:1.24+.27*Math.sin(i*8)+.25*Math.floor(i/12),rot:i*3.75,noPit:true,axis:true});
  }
  // 图书馆南侧水岸，小组垂柳与后排香樟交错，留出塔楼下方视线。
  for(const [x,z,scale,isWillow] of [
    [-80,-158,.86,true],[-69,-164,.83,true],[-58,-167,1.04,true],[-48,-165,.78,true],
    [-26,-152,.92,true],[-14,-150,.86,true],[-6,-170,1.09,true],
    [-88,-185,1.18,false],[-76,-180,.87,false],[-67,-191,1.06,false],
    [-32,-176,.87,false],[-21,-185,1.1,false],[-9,-199,.97,false],
  ]){
    const y=terrain.getHeight(x,z);
    if(y<.72||nearRoad(x,z)||nearObstacle(x,z,true)||inWalk({x,z}))continue;
    if(bankDistance(x,z)<1.85)continue;
    physics?.addBox(x,y+1.5,z,.19*scale,1.5,.19*scale,0,'exterior');
    (isWillow?willows:camphors).push({x,y,z,scale,rot:x*.45,noPit:true,axis:true});
  }
  // 临湖林缘在桥头两侧退开，避让道路和建筑。位置为地形适配值。
  for(let row=0;row<3;row++)for(let i=0;i<20;i++){
    const x=281+row*9+4*Math.cos(i*2.27+row),z=-1275+i*5.8+2*Math.sin(i+row);
    const y=terrain.getHeight(x,z);
    if(Math.abs(z+1218)<7||y<.74||inWalk({x,z})||nearRoad(x,z)||nearObstacle(x,z,true)||
       Number.isFinite(terrain.street.height(x,z,-Infinity))||Math.abs(terrain.getWalkHeight(x,z)-y)>.1||
       [...camphors,...willows].some(t=>(t.x-x)**2+(t.z-z)**2<18))continue;
    const scale=.79+.23*Math.sin(i*2.7+row)+.12*(2-row);
    (row===2&&i%3===0?willows:camphors).push({x,z,y,scale,axis:true,noPit:true,rot:i*2.38+row});
    physics?.addBox(x,y+1.6,z,.2*scale,1.6,.2*scale,0,'exterior');
  }
  // 05:02 广场两翼林缘分前后两层。主桥及图书馆轴线不布树。
  for(const side of [-1,1])for(let i=0;i<36;i++){
    const row=i%2,x=190+side*(47+4.7*Math.floor(i/2)+2.1*row);
    const z=-207+row*9+3.8*Math.sin(i*2.41+side);
    const y=terrain.getHeight(x,z);
    if(y<.85||nearRoad(x,z)||nearObstacle(x,z,true)||inWalk({x,z})||
       Math.abs(terrain.getWalkHeight(x,z)-y)>.1||Number.isFinite(terrain.street.height(x,z,-Infinity))||
       camphors.some(t=>(x-t.x)**2+(z-t.z)**2<14))continue;
    const scale=1.08+.37*row+.19*Math.cos(i*5.3);
    camphors.push({x,z,y,axis:true,scale,rot:i*2.37,noPit:true});
    physics?.addBox(x,y+1.7,z,.25*scale,1.7,.25*scale,0,'exterior');
  }
  for(const p of courts)for(const tree of courtTrees(p)){
    const {x,z,scale}=tree,y=terrain.getHeight(x,z);
    if(nearRoad(x,z)||inWalk(tree)||y<.72)continue;
    camphors.push({...tree,y,rot:x*2.31,noPit:true,axis:true});
    physics?.addBox(x,y+1.6,z,.23*scale,1.6,.23*scale,0,'exterior');
  }
  const shoreline=lakeEdge(world.water,terrain);
  for(const tree of shoreline.trees){
    const {x,y,z,scale}=tree;
    if(bankDistance(x,z)<2||nearRoad(x,z)||inWalk(tree)||[...camphors,...willows].some(t=>(t.x-x)**2+(t.z-z)**2<15))continue;
    (tree.willow?willows:camphors).push({...tree,noPit:true,axis:true});
    physics?.addBox(x,y+1.7,z,.23*scale,1.7,.23*scale,0,'exterior');
  }
  const bank=[];
  for(const [trees,species] of [[camphors,'camphor'],[willows,'willow']]){
    const ordinary=[],forms=[[],[]];
    for(const t of trees){
      const {x,z}=t;
      if(x< -111||x>103||z< -214||z> -87){ordinary.push(t);continue}
      const front=z> -177;
      const sight=Math.abs(z+115-(x-92)*.57);
      t.scale*=sight<44?(front?.68:.76):.94;
      const form=Math.cos(x*13+z)>0?1:0;
      forms[form].push(t);
      bank.push(t);
    }
    addSpecies(ordinary,species);
    forms.forEach((trees,i)=>addSpecies(trees,species,i));
  }
  imprint(terrain.bankGround,[...bank,...shoreline.shrubs]);
  addSpecies(ginkgos, 'ginkgo');
  addSpecies(metasequoias, 'metasequoia');

  // Phase 4 (v20): Distant Multi-Angle 3-Plane Star-Cross Tree Impostors (6 tris/tree!) with seamless view-upward normal (ZERO vertical lighting split!)
  {
    const impTarget = Math.round(targetCount * (isLow ? 0.38 : 0.85));
    const impList = [];
    let iTries = 0;
    while (impList.length < impTarget && iTries < impTarget * 5) {
      iTries++;
      const x = (rand() - 0.5) * 2650;
      const z = (rand() - 0.5) * 2900;
      // Keep impostors in mid/far forest belts & outer scenic horizons (never crowding immediate foreground plazas!)
      if (Math.hypot(x - 191, z + 20) < 115) continue;
      if (Math.hypot(x + 133, z + 264) < 110) continue;
      if (Math.hypot(x - 481.5, z + 539.5) < 125) continue;
      if (Math.hypot(x - 300, z + 990) < 95) continue;
      if (Math.hypot(x - 385, z + 1218) < 62) continue;
      const y = terrain.getHeight(x, z);
      if (y < 0.72) continue;
      if (nearRoad(x, z) || nearObstacle(x, z)) continue;
      if (inWalk({x,z})) continue;
      impList.push({ x, y, z, scale: 0.95 + rand() * 0.72, rot: rand() * Math.PI });
    }
    if (impList.length) {
      const impParts = [];
      for (let k = 0; k < 3; k++) {
        const card = new THREE.PlaneGeometry(7.8, 9.6, 1, 1);
        card.translate(0, 4.7, 0);
        card.rotateY((k / 3) * Math.PI);
        const ni = card.toNonIndexed();
        const p2 = ni.attributes.position;
        const norms = new Float32Array(p2.count * 3);
        for (let vi = 0; vi < p2.count; vi++) {
          norms[vi * 3] = 0; norms[vi * 3 + 1] = 1; norms[vi * 3 + 2] = 0;
        }
        ni.setAttribute('normal', new THREE.BufferAttribute(norms, 3));
        impParts.push(ni);
      }
      const impGeo = mergeGeometries(impParts, false);
      if(isLow){
        const colors=[];
        for(let i=0;i<impGeo.attributes.position.count;i++){
          const h=THREE.MathUtils.clamp(impGeo.attributes.position.getY(i)/9.5,0,1);
          colors.push(.17+.22*h,.23+.29*h,.14+.17*h);
        }
        impGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      }
      const impCamphorTex = (textures?.v33?.impostorCamphor && !textures.v33.impostorCamphor.isDataTexture)
        ? textures.v33.impostorCamphor
        : makeTreeImpostorTexture();
      const impMetaTex = (textures?.v33?.impostorMetasequoia && !textures.v33.impostorMetasequoia.isDataTexture)
        ? textures.v33.impostorMetasequoia
        : impCamphorTex;
      const makeImpMat = (mapTex, keySuffix) => {
        const m = new THREE.MeshStandardMaterial({
          map: mapTex,
          // 低档远景树卡使用向上法线，削弱直射光造成的灰白树冠，保留季节色。
          ...(isLow ? {vertexColors:true} : {}),
          alphaTest: 0.38,
          alphaToCoverage: true,
          side: THREE.DoubleSide,
          roughness: 0.95,
          metalness: 0.0,
          envMapIntensity: 0.16,
        });
        m.customProgramCacheKey = () => `impostorCanopyV113_${keySuffix}`;
        m.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
             // 视图空间弧形树冠，上部接光、下部背阴，避免整张树片泛白。
             vec2 crownUv=(vMapUv-vec2(.5,.59))*vec2(1.8,2.);
             float crownLight=smoothstep(.14,.9,vMapUv.y);
             vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
             normal=normalize(up*(.54+.29*crownLight)+vec3(.38*crownUv.x,.13*crownUv.y,.68));
             diffuseColor.rgb*=mix(vec3(.53,.62,.49),vec3(.95,1.,.81),crownLight);`,
          );
        };
        return m;
      };
      const impMat = makeImpMat(impCamphorTex, 'camphor');
      const impMetaMat = impMetaTex !== impCamphorTex ? makeImpMat(impMetaTex, 'meta') : impMat;
      impostorMatRef = [impMat, impMetaMat];

      // 原有区块跨度超过三百米。按单株距离切换近树与远景交叉片，保持同一根部和色调。
      if(treeChunks.length) group.updateDistanceDetail=treeDetail(group,treeChunks,impGeo,impMat,impMetaMat,isLow,quality?.id==='high');
      const impCellSize = 950;
      const impCells = new Map();
      for (const p of impList) {
        const isMetaPick = ((Math.abs(Math.round(p.x * 7 + p.z * 13))) % 5) === 0;
        const key = `${isMetaPick ? 'M' : 'C'}:${Math.floor(p.x / impCellSize)},${Math.floor(p.z / impCellSize)}`;
        let arr = impCells.get(key);
        if (!arr) { arr = []; impCells.set(key, arr); }
        arr.push(p);
      }
      const dImp = new THREE.Object3D();
      const tImp = new THREE.Color();
      for (const [cellKey, chunk] of impCells.entries()) {
        const isMetaChunk = cellKey.startsWith('M:');
        let cx = 0, cz = 0;
        for (const p of chunk) { cx += p.x; cz += p.z; }
        cx /= chunk.length; cz /= chunk.length;
        const inst = new THREE.InstancedMesh(impGeo, isMetaChunk ? impMetaMat : impMat, chunk.length);
        inst.receiveShadow = !isLow;
        for (let i = 0; i < chunk.length; i++) {
          const p = chunk[i];
          dImp.position.set(p.x, p.y - 0.15, p.z);
          dImp.rotation.set(0, p.rot, 0);
          const hMult = isMetaChunk ? (1.18 + rand() * 0.28) : (0.92 + rand() * 0.24);
          dImp.scale.set(p.scale * (isMetaChunk ? 0.88 : 1.0), p.scale * hMult, p.scale * (isMetaChunk ? 0.88 : 1.0));
          dImp.updateMatrix();
          inst.setMatrixAt(i, dImp.matrix);
          const v = 0.88 + rand() * 0.22;
          const autumnPick = i % 11 === 0;
          tImp.setRGB(autumnPick ? v * 1.15 : v * 0.96, autumnPick ? v * 1.02 : v * 1.0, autumnPick ? v * 0.66 : v * 0.92);
          inst.setColorAt(i, tImp);
        }
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.computeBoundingBox(); inst.computeBoundingSphere();
        inst.userData.cullDist = isLow ? 520 : 960;
        inst.userData.cullCenter = [cx, cz];
        group.add(inst);
      }
    }
  }

  // Add realistic carved granite square tree pits (树池) + dark soil bed under curated plaza & avenue trees (1 Draw Call!)
  const pitTrees = camphors.slice(0, 165).filter((p) => !p.noPit && p.x > -600 && p.x < 1060 && p.z > -1150 && p.z < 60);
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
  const aoTrees = [...camphors.filter((t,i)=>i<140||t.axis), ...willows.filter((t,i)=>i<30||t.axis), ...ginkgos, ...metasequoias];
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
      const dia = 6.3 * t.scale;
      dAo.position.set(t.x, t.y + 0.06, t.z);
      // 沿岸的根部阴影顺着坡面展开，不让水平贴片插入斜坡。
      const dx=terrain.getHeight(t.x+1,t.z)-terrain.getHeight(t.x-1,t.z);
      const dz=terrain.getHeight(t.x,t.z+1)-terrain.getHeight(t.x,t.z-1);
      dAo.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-dx,2,-dz).normalize());
      dAo.scale.set(dia, 1, dia);
      dAo.updateMatrix();
      aoInst.setMatrixAt(i, dAo.matrix);
    }
    aoInst.instanceMatrix.needsUpdate = true;
    aoInst.computeBoundingBox();
    aoInst.computeBoundingSphere();
    aoInst.userData.cullDist = 340;
    aoInst.userData.cullBounds=aoInst.boundingBox;
    group.add(aoInst);
  }

  // Live 4-Season botanical foliage palette switcher (v24 #10 — vibrant radiant Golden Autumn & tender Spring!)
  const seasonTints = {
    spring: { camphor: '#c6f4a8', willow: '#d8f896', ginkgo: '#cbf096', metasequoia: '#b4e698', impostor: '#d4ecb8' },
    summer: { camphor: '#ffffff', willow: '#ffffff', ginkgo: '#ffffff', metasequoia: '#ffffff', impostor: '#ffffff' },
    autumn: { camphor: '#ffe4a8', willow: '#ffe088', ginkgo: '#ffdf66', metasequoia: '#f29064', impostor: '#e8bd68' },
    winter: { camphor: '#8ea086', willow: '#a49c7c', ginkgo: '#b8a67c', metasequoia: '#8e6246', impostor: '#8f9b8c' },
  };
  const setSeason = (season) => {
    const pal = seasonTints[season] || seasonTints.summer;
    foliageUniforms.uAutumnMix.value = season === 'autumn' ? 1.0 : 0.0;
    foliageUniforms.uSpringMix.value = season === 'spring' ? 1.0 : 0.0;
    for (const [sp, mat] of Object.entries(speciesMaterials)) {
      if (pal[sp]) mat.color.set(pal[sp]);
    }
    if (Array.isArray(impostorMatRef) && pal.impostor) {
      for (const m of impostorMatRef) if (m) m.color.set(pal.impostor);
    } else if (impostorMatRef && pal.impostor) {
      impostorMatRef.color.set(pal.impostor);
    }
  };

  return {
    group,
    canopy:canopyField([camphors,willows,ginkgos,metasequoias]),
    leafTexture: camphorLeafTex,
    setSeason,
    update(elapsed, envRef) {
      foliageUniforms.uTime.value = elapsed;
      foliageUniforms.uGust.value=breeze(envRef?.weather,elapsed);
      if (envRef) {
        foliageUniforms.uSunDir.value.copy(envRef.solarDirection??envRef.sunDir);
        foliageUniforms.uSunColor.value.copy(envRef.sunColor).multiplyScalar(leafSunlight(envRef));
      }
    },
  };
}

// 保留不可变的实例数据，只有玩家走出采样区才重排。裁剪包围盒仍覆盖原始整块。
export function treeDetail(group,chunks,geo,broad,conifer,low,high=false){
  const near=low?92:high?186:168,far=low?390:high?930:640;
  const layers=new Map();
  for(const item of chunks){
    const {crowns,trunks,species}=item;
    item.matrices=crowns.instanceMatrix.array.slice();
    item.colors=crowns.instanceColor.array.slice();
    item.tier=new Uint8Array(crowns.count);
    item.slots=new Uint32Array(crowns.count);
    item.minX=item.minZ=Infinity;
    item.maxX=item.maxZ=-Infinity;
    for(let j=0;j<item.matrices.length;j+=16){
      const x=item.matrices[j+12],z=item.matrices[j+14];
      item.minX=Math.min(item.minX,x);item.maxX=Math.max(item.maxX,x);
      item.minZ=Math.min(item.minZ,z);item.maxZ=Math.max(item.maxZ,z);
    }
    item.empty=true;
    trunks.count=crowns.count=0;
    item.material=species==='metasequoia'?conifer:broad;
    layers.set(item.material,(layers.get(item.material)||0)+item.tier.length);
    item.range=item.bank?315:near;
    trunks.userData.cullDist=crowns.userData.cullDist=item.range+16;
  }
  for(const [material,size] of layers){
    const mesh=new THREE.InstancedMesh(geo,material,size);
    mesh.frustumCulled=false;
    mesh.visible=false;
    mesh.count=0;
    group.add(mesh);
    layers.set(material,{mesh,owners:new Array(size),ids:new Uint32Array(size)});
  }
  let lastX=Infinity,lastZ=Infinity;
  const dirty=new Set();
  // 视野外的缓冲可能尚未上传，合并前一轮待写范围，避免漏传或无限积累。
  function markSlot(layer,slot){
    const attr=layer.mesh.instanceMatrix;
    const range=attr.updateRanges[0];
    if(!range)attr.addUpdateRange(slot*16,16);
    else{
      const end=Math.max(range.start+range.count,(slot+1)*16);
      range.start=Math.min(range.start,slot*16);
      range.count=end-range.start;
    }
  }
  return (x,z,reset=false)=>{
    if(!reset&&(lastX-x)**2+(lastZ-z)**2<36)return;
    lastX=x;lastZ=z;
    dirty.clear();
    // 0 区间外，1 树干与树冠，2 远景交叉片。只在成员变化时重排对应批次。
    for(const item of chunks){
      const {matrices,tier,material}=item;
      const dx=Math.max(0,item.minX-x,x-item.maxX),dz=Math.max(0,item.minZ-z,z-item.maxZ);
      if(item.empty&&dx*dx+dz*dz>far*far)continue;
      const layer=layers.get(material);
      const {mesh,owners,ids}=layer;
      let changed=false,active=0;
      for(let i=0;i<tier.length;i++){
        const j=i*16;
        const d=(matrices[j+12]-x)**2+(matrices[j+14]-z)**2;
        const old=tier[i];
        const close=item.range+(!reset&&old===1?7:0);
        const limit=far+(!reset&&old?10:0);
        const next=d<=close*close?1:d<=limit*limit?2:0;
        if(next)active++;
        if(old===next)continue;
        tier[i]=next;
        if(old===1||next===1)changed=true;
        // 远树共用一批实例。移除时用末项填空，同步修正反向索引。
        if(old===2){
          const slot=item.slots[i],end=--mesh.count;
          if(slot!==end){
            mesh.instanceMatrix.array.copyWithin(slot*16,end*16,end*16+16);
            owners[slot]=owners[end];
            ids[slot]=ids[end];
            owners[slot].slots[ids[slot]]=slot;
            markSlot(layer,slot);
          }
          dirty.add(layer);
        }else if(next===2){
          const slot=mesh.count++;
          item.slots[i]=slot;
          owners[slot]=item;
          ids[slot]=i;
          mesh.instanceMatrix.array.set(matrices.subarray(j,j+16),slot*16);
          markSlot(layer,slot);
          dirty.add(layer);
        }
      }
      item.empty=!active;
      if(!changed)continue;
      const {trunks,crowns,colors}=item;
      let count=0;
      for(let i=0;i<tier.length;i++){
        if(tier[i]!==1)continue;
        const matrix=matrices.subarray(i*16,i*16+16);
        trunks.instanceMatrix.array.set(matrix,16*count);
        crowns.instanceMatrix.array.set(matrix,16*count);
        crowns.instanceColor.array.set(colors.subarray(i*3,i*3+3),3*count++);
      }
      trunks.count=crowns.count=count;
      if(count){
        // 全部有效实例已重排，只传当前可绘制前缀，不上传空槽。
        for(const attr of [trunks.instanceMatrix,crowns.instanceMatrix,crowns.instanceColor]){
          attr.clearUpdateRanges();
          attr.addUpdateRange(0,count*attr.itemSize);
          attr.needsUpdate=true;
        }
      }
    }
    for(const {mesh} of dirty){
      mesh.visible=mesh.count>0;
      if(mesh.count&&mesh.instanceMatrix.updateRanges.length)mesh.instanceMatrix.needsUpdate=true;
    }
  };
}
