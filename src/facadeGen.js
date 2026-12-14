import {architecturalGlass} from './glassLight.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import buildingOverrides from '../data/building-overrides.json';

/**
 * v18 Procedural Architectural Facade & Edge-Bevel Generator for NCU Qianhu Campus:
 * - 6 photo-calibrated Qianhu Campus architectural style templates (ivory/crimson, terracotta/white,
 *   modern Low-E glass, rational concrete engineering, brick-trim student dorms, warm civic halls)
 * - Deterministic per-building height, bay rhythm, subtle mineral tint & rooftop layout so no two
 *   adjacent buildings look like clones
 * - True 45° chamfered beveled boxes (`createBeveledBoxGeometry`) catching crisp sunlit edge highlights
 * - Spatially-chunked GPU-instanced 3D recessed window surrounds, mullions, stone sills, dorm balconies,
 *   wall-mounted AC outdoor units, and taller ground-floor lobby glazing (cullDist 175m -> ~15-24 DCs!)
 */
export const BUILDING_STYLES = {
  qianhu_ivory: {
    id: 'qianhu_ivory',
    facadeKey: 'teaching',
    wallTint: '#f5f1e8',
    accentTint: '#a63e30', // Signature NCU crimson-terracotta cornice accent
    frameTint: '#26303c',
    sillTint: '#ece8df',
    bayW: 3.65,
    winWFrac: 0.62,
    winHFrac: 0.56,
    acProb: 0.42,
    balcony: false,
    louvers: false,
    floorH: 3.65,
  },
  qianhu_terracotta: {
    id: 'qianhu_terracotta',
    facadeKey: 'other',
    wallTint: '#f2ebe1',
    accentTint: '#c2512c', // Warm Qianhu terracotta floor-eyebrow accent
    frameTint: '#2c2724',
    sillTint: '#f4f0e8',
    bayW: 3.8,
    winWFrac: 0.64,
    winHFrac: 0.58,
    acProb: 0.34,
    balcony: false,
    louvers: false,
    floorH: 3.7,
  },
  qianhu_modern_glass: {
    id: 'qianhu_modern_glass',
    facadeKey: 'lab',
    wallTint: '#e8edf3',
    accentTint: '#2b394a', // Sleek dark-slate aluminum spandrel
    frameTint: '#1b2430',
    sillTint: '#cfd6df',
    bayW: 3.45,
    winWFrac: 0.72,
    winHFrac: 0.65,
    acProb: 0.08,
    balcony: false,
    louvers: false,
    floorH: 3.85,
  },
  qianhu_concrete_eng: {
    id: 'qianhu_concrete_eng',
    facadeKey: 'lab',
    wallTint: '#e3e5e8',
    accentTint: '#48525e', // Rational concrete & dark-steel engineering trim
    frameTint: '#1f2937',
    sillTint: '#d6d9de',
    bayW: 3.55,
    winWFrac: 0.60,
    winHFrac: 0.55,
    acProb: 0.52,
    balcony: false,
    louvers: true,
    floorH: 3.65,
  },
  qianhu_dorm_brick: {
    id: 'qianhu_dorm_brick',
    facadeKey: 'dorm',
    wallTint: '#f4e8de',
    accentTint: '#b04432', // Xiuxian/Tianjian classic brick-red band
    frameTint: '#323a45',
    sillTint: '#efece6',
    bayW: 3.9,
    winWFrac: 0.64,
    winHFrac: 0.56,
    acProb: 0.86,
    balcony: true,
    louvers: false,
    floorH: 3.15,
  },
  qianhu_warm_civic: {
    id: 'qianhu_warm_civic',
    facadeKey: 'canteen',
    wallTint: '#f5ede0',
    accentTint: '#8e3327',
    frameTint: '#252c36',
    sillTint: '#eae3d6',
    bayW: 4.05,
    winWFrac: 0.68,
    winHFrac: 0.62,
    acProb: 0.24,
    balcony: false,
    louvers: false,
    floorH: 3.95,
  },
};

function hash2D(x, z) {
  let h = (Math.round(x * 13) * 374761393 + Math.round(z * 17) * 668265263) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

/**
 * Resolves a building's realistic story count, floor height, Qianhu style template,
 * and deterministic per-building tint/bay variation using `data/building-overrides.json`.
 */
export function resolveBuildingSpec(b, cx, cz, w, d, kind) {
  const h1 = hash2D(cx, cz);
  const h2 = hash2D(cx + 97.3, cz - 41.7);
  const area = (w || 16) * (d || 14);

  // 1. Check exact building match (< 18m) then named campus zone match
  let ov = null;
  const exactList = buildingOverrides.exact || [];
  for (let i = 0; i < exactList.length; i++) {
    const e = exactList[i];
    if (Math.hypot(cx - e.cx, cz - e.cz) < 18) {
      ov = e;
      break;
    }
  }
  if (!ov) {
    const zones = buildingOverrides.zones || [];
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      if (Math.hypot(cx - z.cx, cz - z.cz) <= z.radius) {
        ov = z;
        break;
      }
    }
  }

  // 2. Pick architectural style template
  let styleId = ov?.style;
  if (!styleId || !BUILDING_STYLES[styleId]) {
    if (kind === 'dorm') styleId = 'qianhu_dorm_brick';
    else if (kind === 'canteen') styleId = 'qianhu_warm_civic';
    else if (kind === 'lab') styleId = h1 < 0.55 ? 'qianhu_modern_glass' : 'qianhu_concrete_eng';
    else if (kind === 'gym') styleId = 'qianhu_modern_glass';
    else if (kind === 'admin' || kind === 'library') styleId = 'qianhu_ivory';
    else if (kind === 'teaching') {
      styleId = h1 < 0.48 ? 'qianhu_ivory' : h1 < 0.78 ? 'qianhu_terracotta' : 'qianhu_concrete_eng';
    } else {
      styleId = h1 < 0.5 ? 'qianhu_ivory' : 'qianhu_warm_civic';
    }
  }
  const style = BUILDING_STYLES[styleId] || BUILDING_STYLES.qianhu_ivory;

  // 3. Determine realistic story count (override > traced floors > footprint/kind heuristic + deterministic variance)
  let floors = b.floors || b.levels || 0;
  if (ov?.floors) {
    // Allow subtle ±1 story architectural rhythm inside multi-building zones (keep exact overrides exact)
    floors = ov.radius ? Math.max(2, ov.floors + (h2 > 0.78 ? 1 : h2 < 0.22 ? -1 : 0)) : ov.floors;
    if (kind === 'service' && area < 350) floors = Math.min(floors, 2);
  } else if (!floors) {
    if (kind === 'dorm') floors = 6;
    else if (kind === 'canteen') floors = 3;
    else if (kind === 'gym') floors = 3;
    else if (kind === 'service' || area < 240) floors = area < 120 ? 1 : 2;
    else if (area > 2200) floors = 5 + Math.floor(h2 * 3);
    else if (area > 900) floors = 4 + Math.floor(h2 * 2);
    else floors = 3 + Math.floor(h2 * 2);
  }
  floors = Math.max(1, Math.min(18, floors));

  const floorH = kind === 'gym' ? 4.4 : style.floorH * (0.96 + h2 * 0.08);
  // Subtle per-building warm/cool brightness jitter (±6.5%) so adjacent buildings never look identical
  const baseCol = new THREE.Color(style.wallTint);
  const bright = 0.935 + h1 * 0.12;
  const warmShift = (h2 - 0.5) * 0.045;
  baseCol.setRGB(
    THREE.MathUtils.clamp(baseCol.r * (bright + warmShift), 0, 1),
    THREE.MathUtils.clamp(baseCol.g * bright, 0, 1),
    THREE.MathUtils.clamp(baseCol.b * (bright - warmShift), 0, 1),
  );

  return {
    name: ov?.name || '',
    isExact: Boolean(ov && !ov.radius),
    style,
    floors,
    floorH,
    H: floors * floorH,
    bayW: style.bayW * (0.93 + h2 * 0.14),
    wallColor: baseCol,
    seed: h1,
    seed2: h2,
  };
}

/**
 * Creates a crisp 45°-chamfered architectural box with outward beveled corner normals & triplanar
 * facade UVs so every pier, slab, parapet, and building corner catches sunlit specular rim highlights!
 */
export function createBeveledBoxGeometry(w, h, d, bevel = 0.08, uvScale = null) {
  const b = Math.min(bevel, Math.min(w, h, d) * 0.18);
  if (b < 0.008) return new THREE.BoxGeometry(w, h, d);

  const hw = w * 0.5;
  const hd = d * 0.5;
  const sh = new THREE.Shape();
  // Chamfered 2D octagon footprint in XY (extruded along +Z, then rotated -90° around X so extrusion becomes +Y!)
  sh.moveTo(-hw + b, -hd + b);
  sh.lineTo(hw - b, -hd + b);
  sh.lineTo(hw - b, hd - b);
  sh.lineTo(-hw + b, hd - b);
  sh.closePath();

  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: Math.max(0.01, h - b * 2),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: 0,
    bevelSegments: 1,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -(h * 0.5 - b), 0);

  const nonIdx = geo.index ? geo.toNonIndexed() : geo;
  if (nonIdx !== geo) geo.dispose();
  nonIdx.computeVertexNormals();

  // Apply crisp architectural planar UVs matching wall dimensions (zero stretched bevel textures!)
  const pos = nonIdx.attributes.position;
  const nrm = nonIdx.attributes.normal;
  const uv = nonIdx.attributes.uv;
  const uTile = uvScale?.uTile || 16.0;
  const vTile = uvScale?.vTile || 14.4;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)), nz = Math.abs(nrm.getZ(i));
    if (ny > 0.72) {
      uv.setXY(i, (px + hw) / uTile, (pz + hd) / uTile);
    } else if (nx >= nz) {
      uv.setXY(i, (pz + hd) / uTile, (py + h * 0.5) / vTile);
    } else {
      uv.setXY(i, (px + hw) / uTile, (py + h * 0.5) / vTile);
    }
  }
  return nonIdx;
}

/**
 * Collects procedural 3D architectural facade details across near/mid-campus buildings and emits
 * spatially-chunked InstancedMeshes with distance culling (budget: <= 30 active DCs, <= 120k active tris).
 */
export function createFacadeDetailBuilder({ env, quality, landmarks }) {
  const CELL = 160;
  const isLow = quality?.id === 'low';
  const winCullDist = isLow ? 0 : quality?.id === 'high' ? 310 : 265;
  const detailCullDist = isLow ? 0 : quality?.id === 'high' ? 210 : 175;
  const focusPoints = (landmarks || []).map((l) => [l.x, l.z]);

  const cellKey = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  const cells = new Map();
  const getCell = (x, z) => {
    const k = cellKey(x, z);
    let c = cells.get(k);
    if (!c) {
      c = { glass: [], frames: [], sills: [], acs: [], balconies: [], accents: [], pipes: [] };
      cells.set(k, c);
    }
    return c;
  };

  // Pre-build reusable unit 3D architectural detail geometries (all oriented with front facing +Z!)
  const unitGlassGeo = new THREE.PlaneGeometry(1, 1);
  unitGlassGeo.translate(0, 0, 0.045);

  const unitFrameGeo = (() => {
    const parts = [];
    const barT = 0.075;
    const depth = 0.17;
    // Recessed perimeter stone/aluminum casing (top, bottom, left, right) + crisp dark center mullion & transom
    const top = new THREE.BoxGeometry(1.06, barT, depth); top.translate(0, 0.5 + barT * 0.35, depth * 0.5);
    const bot = new THREE.BoxGeometry(1.06, barT * 0.85, depth); bot.translate(0, -0.5 - barT * 0.25, depth * 0.5);
    const left = new THREE.BoxGeometry(barT, 1.04, depth); left.translate(-0.5 - barT * 0.3, 0, depth * 0.5);
    const right = new THREE.BoxGeometry(barT, 1.04, depth); right.translate(0.5 + barT * 0.3, 0, depth * 0.5);
    const midV = new THREE.BoxGeometry(0.042, 1.0, 0.08); midV.translate(0, 0, 0.075);
    const midH = new THREE.BoxGeometry(1.0, 0.038, 0.07); midH.translate(0, 0.18, 0.075);
    parts.push(top, bot, left, right, midV, midH);
    const merged = mergeGeometries(parts.map((g) => g.toNonIndexed()), false);
    parts.forEach((g) => g.dispose());
    return merged;
  })();

  const unitSillGeo = (() => {
    // Proud beveled pale-stone window sill casting crisp sunlit shadow line underneath every window!
    const sill = new THREE.BoxGeometry(1.16, 0.095, 0.24);
    sill.translate(0, -0.54, 0.12);
    return sill.toNonIndexed();
  })();

  const unitAcGeo = (() => {
    // Authentic Chinese campus wall-mounted AC outdoor unit (pale housing + dark louvered grille + brackets)
    const body = new THREE.BoxGeometry(0.76, 0.52, 0.28);
    body.translate(0, 0, 0.16);
    const cap = new THREE.BoxGeometry(0.80, 0.05, 0.31);
    cap.translate(0, 0.27, 0.16);
    const grille = new THREE.CylinderGeometry(0.18, 0.18, 0.04, 10);
    grille.rotateX(Math.PI / 2);
    grille.translate(-0.12, 0.0, 0.31);
    // Insulated copper refrigerant conduit & condensate drip pipe entering wall (v22 #2!)
    const conduit = new THREE.CylinderGeometry(0.032, 0.032, 0.62, 6);
    conduit.translate(0.41, -0.14, 0.11);
    const merged = mergeGeometries([body.toNonIndexed(), cap.toNonIndexed(), grille.toNonIndexed(), conduit.toNonIndexed()], false);
    body.dispose(); cap.dispose(); grille.dispose(); conduit.dispose();
    return merged;
  })();

  // Corner vertical PVC rainwater downspout pipe + bottom splash elbow (v22 #2!)
  const unitPipeGeo = (() => {
    const shaft = new THREE.CylinderGeometry(0.068, 0.068, 1.0, 7);
    shaft.translate(0, 0.5, 0.09);
    const elbow = new THREE.CylinderGeometry(0.072, 0.072, 0.32, 6);
    elbow.rotateX(Math.PI / 3);
    elbow.translate(0, 0.06, 0.18);
    const merged = mergeGeometries([shaft.toNonIndexed(), elbow.toNonIndexed()], false);
    shaft.dispose(); elbow.dispose();
    return merged;
  })();

  const unitBalconyGeo = (() => {
    // Student dorm projecting concrete balcony slab + solid parapet rail + side party-wall dividers + steel handrail!
    const parts = [];
    const slab = new THREE.BoxGeometry(1.02, 0.14, 0.96); slab.translate(0, -0.48, 0.48);
    const front = new THREE.BoxGeometry(1.02, 0.46, 0.10); front.translate(0, -0.19, 0.92);
    const topRail = new THREE.BoxGeometry(1.02, 0.05, 0.06); topRail.translate(0, 0.14, 0.92);
    const divL = new THREE.BoxGeometry(0.08, 0.92, 0.92); divL.translate(-0.49, 0.0, 0.46);
    parts.push(slab, front, topRail, divL);
    const merged = mergeGeometries(parts.map((g) => g.toNonIndexed()), false);
    parts.forEach((g) => g.dispose());
    return merged;
  })();

  const unitAccentGeo = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();

  const isNearFocus = (cx, cz) => {
    if (isLow) return false;
    for (let i = 0; i < focusPoints.length; i++) {
      const dx = cx - focusPoints[i][0];
      const dz = cz - focusPoints[i][1];
      if (dx * dx + dz * dz < 410 * 410) return true;
    }
    return false;
  };

  const addBuilding = ({ cx, baseY, cz, w, d, rotY, spec, fins=[] }) => {
    if (w < 8 || d < 6 || spec.floors < 2) return;
    const near = isNearFocus(cx, cz);
    const cell = getCell(cx, cz);
    const { style, floors, floorH, H, bayW, seed } = spec;

    // 1. Style-calibrated colored parapet & floor-eyebrow accent trim (ALL buildings near core get rich Qianhu color bands!)
    const accColor = new THREE.Color(style.accentTint);
    if (near) {
      cell.accents.push({
        x: cx, y: baseY + H + 0.72, z: cz,
        sx: w + 1.32, sy: 0.28, sz: d + 1.32, rotY,
        color: accColor,
      });
    }

    if (!near) return;

    const cos = Math.cos(rotY), sin = Math.sin(rotY);
    const toWorld = (lx, ly, lz) => [
      cx + lx * cos + lz * sin,
      baseY + ly,
      cz - lx * sin + lz * cos,
    ];

    const sillColor = new THREE.Color(style.sillTint);
    const frameColor = new THREE.Color(style.frameTint);
    const acColor = new THREE.Color('#d2d6dc');

    // Generate 3D recessed window bays on all 4 facades (front/back along w, left/right along d)
    const faces = [
      { len: w, off: d * 0.5, axis: 'z', sign: 1, faceRot: rotY, isMain: true },
      { len: w, off: d * 0.5, axis: 'z', sign: -1, faceRot: rotY + Math.PI, isMain: false },
      { len: d, off: w * 0.5, axis: 'x', sign: 1, faceRot: rotY + Math.PI / 2, isMain: false },
      { len: d, off: w * 0.5, axis: 'x', sign: -1, faceRot: rotY - Math.PI / 2, isMain: false },
    ];

    // 2. Vertical PVC rainwater downspouts tucked neatly at front-left & rear-right building corners (v22 #2!)
    const pipeColor = new THREE.Color('#c6ccd4');
    for (const [plx, plz, prot] of [[-w * 0.5 + 0.36, d * 0.5, rotY], [w * 0.5 - 0.36, -d * 0.5, rotY + Math.PI]]) {
      const [px, py, pz] = toWorld(plx, 0.15, plz);
      cell.pipes.push({ x: px, y: py, z: pz, sx: 1, sy: H - 0.2, sz: 1, rotY: prot, color: pipeColor });
    }

    const maxDetailFloors = Math.min(floors, 10);
    for (let fi = 0; fi < faces.length; fi++) {
      const f = faces[fi];
      if (f.len < 9) continue;
      // Leave clean corner pilasters unobstructed (1.2m margin each end)
      const usable = f.len - 2.4;
      const bays = Math.max(1, Math.min(18, Math.floor(usable / bayW)));
      const step = usable / bays;
      const winW = Math.min(step * style.winWFrac, 2.75);
      const isLongFace = f.len >= Math.max(w, d) * 0.75;

      for (let fl = 0; fl < maxDetailFloors; fl++) {
        const isGround = fl === 0;
        const winH = floorH * (isGround && f.isMain ? 0.70 : style.winHFrac);
        const ly = fl * floorH + (isGround && f.isMain ? floorH * 0.48 : floorH * 0.54);

        for (let bi = 0; bi < bays; bi++) {
          const along = -usable * 0.5 + (bi + 0.5) * step;
          // Leave central ground-floor entrance doorway open on main facade
          if (isGround && f.isMain && Math.abs(along) < Math.min(4.6, w * 0.16)) continue;

          const lx = f.axis === 'z' ? along : f.sign * f.off;
          const lz = f.axis === 'z' ? f.sign * f.off : -along;
          const [wx, wy, wz] = toWorld(lx, ly, lz);

          const bayHash = hash2D(wx + fl * 3.1, wz + bi * 5.7);
          const gShade = 0.76 + bayHash * 0.42;
          const glassCol = new THREE.Color().setRGB(0.08 * gShade, 0.17 * gShade, 0.28 * gShade);

          cell.glass.push({ x: wx, y: wy, z: wz, sx: winW, sy: winH, sz: 1, rotY: f.faceRot, color: glassCol });
          cell.frames.push({ x: wx, y: wy, z: wz, sx: winW, sy: winH, sz: 1, rotY: f.faceRot, color: frameColor });

          if (style.balcony && isLongFace && !isGround) {
            cell.balconies.push({ x: wx, y: wy, z: wz, sx: step * 0.86, sy: floorH * 0.78, sz: 1, rotY: f.faceRot, color: sillColor });
          } else {
            cell.sills.push({ x: wx, y: wy, z: wz, sx: winW, sy: winH, sz: 1, rotY: f.faceRot, color: sillColor });
          }

          // Wall-mounted AC outdoor units beside dorm/teaching/lab upper windows (signature Chinese campus realism!)
          if (!isGround && style.acProb > 0.1 && bayHash < style.acProb && (bi + fl) % 2 === 0 && step - winW > 0.75) {
            const acOff = along + (winW * 0.5 + 0.42);
            // 室外机和排水管要与遮阳翼保持净空。
            if(f.axis==='z'&&fins.some(x=>Math.abs(acOff-x)<.68))continue;
            if (Math.abs(acOff) < usable * 0.5) {
              const alx = f.axis === 'z' ? acOff : f.sign * f.off;
              const alz = f.axis === 'z' ? f.sign * f.off : -acOff;
              const [ax, ay, az] = toWorld(alx, ly - winH * 0.25, alz);
              cell.acs.push({ x: ax, y: ay, z: az, sx: 1, sy: 1, sz: 1, rotY: f.faceRot, color: acColor });
            }
          }
        }
      }
    }
    void seed;
  };

  const finalize = (root) => {
    const group = new THREE.Group();
    group.name = 'procedural-facades-v18';

    const glassMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      metalness: 0.78,
      roughness: 0.08,
      envMapIntensity: 2.35,
      emissive: new THREE.Color('#ffd38c'),
      emissiveIntensity: 0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    // Per-room deterministic night lighting & curtain silhouette variation (35% dark, 40% warm desk lamp, 25% cool study light — v25 #2!)
    glassMat.customProgramCacheKey = () => 'facadeNightRoomsV25';
    glassMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWinWPos;\nvarying vec2 vWinUv;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWinUv = uv;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWinWPos = (modelMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWinWPos;\nvarying vec2 vWinUv;')
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          vec3 cellId = floor(vWinWPos * vec3(1.0, 0.50, 1.0));
          float rHash = fract(sin(dot(cellId, vec3(127.1, 311.7, 74.7))) * 43758.5453);
          // One stable blind height per bay, independent of viewer position.
          float blindLine = 1.08 - 0.77 * smoothstep(0.32, 0.95, rHash);
          float shade = smoothstep(blindLine, blindLine + 0.015, vWinUv.y);
          float slat = 0.91 + 0.07 * sin(vWinUv.y * 113.1) * (1.0 - smoothstep(0.01,0.04,fwidth(vWinUv.y)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22,0.235,0.215) * slat, shade * 0.64);
          float litMask = step(0.36, rHash) * (1.0 - shade * 0.55);
          float isCool = step(0.76, rHash);
          vec3 roomCol = mix(vec3(1.15, 0.86, 0.50), vec3(0.84, 0.96, 1.18), isCool);
          float curtain = mix(0.68, 1.18, smoothstep(0.15, 0.85, vWinUv.y)) * (0.78 + 0.22 * step(0.14, abs(vWinUv.x - 0.5)));
          totalEmissiveRadiance *= roomCol * litMask * curtain * (0.65 + rHash * 0.55);`,
        );
    };
    env?.registerBuildingMaterial(architecturalGlass(glassMat,env));

    const frameMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      metalness: 0.62,
      roughness: 0.36,
      envMapIntensity: 1.25,
    });
    const sillMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.72,
      metalness: 0.04,
      envMapIntensity: 0.9,
    });
    const acMat = new THREE.MeshStandardMaterial({
      color: '#cfd5dc',
      roughness: 0.62,
      metalness: 0.22,
      envMapIntensity: 0.85,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.72,
      metalness: 0.08,
      envMapIntensity: 0.95,
    });

    const dummy = new THREE.Object3D();
    const buildInst = (geo, mat, items, maxDist, castSh = false) => {
      if (!items.length) return null;
      let cx = 0, cz = 0;
      for (let i = 0; i < items.length; i++) { cx += items[i].x; cz += items[i].z; }
      cx /= items.length; cz /= items.length;
      const inst = new THREE.InstancedMesh(geo, mat, items.length);
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.rotY, 0);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        if (it.color) inst.setColorAt(i, it.color);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.castShadow = castSh;
      inst.receiveShadow = true;
      inst.computeBoundingBox();
      inst.computeBoundingSphere();
      inst.userData.cullDist = maxDist;
      inst.userData.cullCenter = [cx, cz];
      inst.userData.cullBounds = inst.boundingBox;
      return inst;
    };

    for (const c of cells.values()) {
      const mGlass = buildInst(unitGlassGeo, glassMat, c.glass, winCullDist, false);
      const mFrame = buildInst(unitFrameGeo, frameMat, c.frames, winCullDist, false);
      const mSill = buildInst(unitSillGeo, sillMat, c.sills, Math.min(180, detailCullDist), false);
      const mBalc = buildInst(unitBalconyGeo, sillMat, c.balconies, winCullDist, true);
      const mAc = buildInst(unitAcGeo, acMat, c.acs, Math.min(115, detailCullDist * 0.72), false);
      const mPipe = buildInst(unitPipeGeo, acMat, c.pipes, Math.min(115, detailCullDist * 0.74), false);
      const mAcc = buildInst(unitAccentGeo, accentMat, c.accents, winCullDist + 140, true);
      if (mGlass) group.add(mGlass);
      if (mFrame) group.add(mFrame);
      if (mSill) group.add(mSill);
      if (mBalc) group.add(mBalc);
      if (mAc) group.add(mAc);
      if (mPipe) group.add(mPipe);
      if (mAcc) group.add(mAcc);
    }
    root.add(group);
  };

  return { addBuilding, finalize, isNearFocus };
}
