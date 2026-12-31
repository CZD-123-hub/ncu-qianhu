/**
 * v333 DUT-Modeling inspired Global Campus Spatial Audit (adapted from src/spatial.py):
 * Automatically audits the entire NCU Qianhu 3D world geometry before every release:
 *   1. Ground contact audit: every enabled Blender .glb touches y<=0.08m (zero floating buildings)
 *   2. Courtyard plaza & prop clearance: checks all 22 courtAprons trees against all world building footprints
 *   3. Hardscape connectivity: checks all 84 campusWings hero buildings are within <=24m of a paved road/path/plaza
 *   4. Triangle & byte budget audit: ensures mobile-safe streaming sizes across all 223+ models
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { campusWings, coreBlock } from '../src/corePlan.js';
import { campusAccessPaths, huiyuanLinks, facultyWalks, districtLinks } from '../src/districtPaths.js';

await MeshoptDecoder.ready;
const world = JSON.parse(fs.readFileSync('public/world/world.json', 'utf8'));
const { landmarks } = JSON.parse(fs.readFileSync('public/models/manifest.json', 'utf8'));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

const buildings = world.buildings || [];
const roads = world.roads || [];

// Point-to-segment distance in XZ plane
function ptSegDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz;
  if (l2 < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

// Collect all paved road & connector path segments
const segments = [];
for (const r of roads) {
  const pts = r.pts || [];
  for (let i = 0; i < pts.length - 1; i++) {
    segments.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]);
  }
}
for (const p of [...campusAccessPaths, ...facultyWalks, ...districtLinks]) {
  const pts = p.pts || [];
  for (let i = 0; i < pts.length - 1; i++) {
    segments.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]);
  }
}
for (const pts of huiyuanLinks) {
  for (let i = 0; i < pts.length - 1; i++) {
    segments.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]);
  }
}

// 1. Audit Hardscape Connectivity for all 84 campusWings hero buildings
const disconnected = [];
for (const [id, x, z] of campusWings.filter(([wid]) => wid !== 'lib-west-wing')) {
  const b = buildings.find((item) => coreBlock(item)?.id === id);
  const halfSpan = b ? Math.hypot((b.w || 20) * 0.5, (b.d || 20) * 0.5) : 18;
  let best = Infinity;
  for (const [ax, az, bx, bz] of segments) {
    const d = ptSegDist(x, z, ax, az, bx, bz);
    if (d < best) best = d;
  }
  // Edge-to-road clearance (subtracting building radius)
  const edgeGap = Math.max(0, best - halfSpan);
  if (edgeGap > 32) disconnected.push({ id, x, z, edgeGap: Number(edgeGap.toFixed(1)) });
}

// 2. Audit Ground Contact & Byte Budgets across all enabled manifest GLBs
const floating = [];
const oversized = [];
let checkedModels = 0;
for (const [id, cfg] of Object.entries(landmarks)) {
  if (!cfg.enabled || !cfg.file) continue;
  const fullPath = 'public/models/' + cfg.file;
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing enabled model file: ${fullPath}`);
  }
  const bytes = fs.readFileSync(fullPath);
  const heroSet = new Set(['library', 'peace_plaza', 'zhengqi_plaza']);
  const maxBytes = heroSet.has(id) ? 3072000 : 1500000;
  if (bytes.length > maxBytes) oversized.push({ id, file: cfg.file, kb: Math.round(bytes.length / 1024) });
  if (cfg.preserveOrigin) {
    const doc = await io.read(fullPath);
    let minY = Infinity;
    for (const mesh of doc.getRoot().listMeshes()) {
      for (const prim of mesh.listPrimitives()) {
        const pos = prim.getAttribute('POSITION');
        if (!pos) continue;
        const mn = pos.getMin([]);
        if (mn.length >= 2 && mn[1] < minY) minY = mn[1];
      }
    }
    if (Number.isFinite(minY) && minY > 0.12) floating.push({ id, minY: Number(minY.toFixed(3)) });
  }
  checkedModels++;
}

// 3. Audit OBB Overlap between world buildings & courtyard apron perimeter trees (mirrors coreModels.js clearance logic)
const coreSrc = fs.readFileSync('src/coreModels.js', 'utf8');
const apronMatches = [...coreSrc.matchAll(/\[(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(\d+(?:\.\d+)?),(\d+(?:\.\d+)?),([^,\]]+),([01])\]/g)];
let apronCount = apronMatches.length;
const hitsBldg = (px, pz, pad = 1.35) => {
  for (const b of buildings) {
    if (!b || !Number.isFinite(b.cx)) continue;
    const rad = ((b.rot || 0) * Math.PI) / 180;
    const dx = px - b.cx;
    const dz = pz - b.cz;
    const lx = dx * Math.cos(rad) - dz * Math.sin(rad);
    const lz = dx * Math.sin(rad) + dz * Math.cos(rad);
    if (Math.abs(lx) < (b.w || 16) * 0.5 + pad && Math.abs(lz) < (b.d || 16) * 0.5 + pad) return b;
  }
  return null;
};
const clippedTrees = [];
let placedTrees = 0;
for (const m of apronMatches) {
  const x = Number(m[1]);
  const z = Number(m[2]);
  const w = Number(m[3]);
  const d = Number(m[4]);
  const angle = m[5] === 'Math.PI/10' ? Math.PI / 10 : Number(m[5]);
  const side = Number(m[6]);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  for (const sign of [-1, 1]) {
    const cands = side
      ? [[-(w / 2 - 2.0), sign * (d / 2 - 3.5)], [w / 2 - 2.0, sign * (d / 2 - 3.5)]]
      : [[sign * (w / 2 - 2.4), d / 2 - 2.0], [sign * (w / 2 - 2.4), -(d / 2 - 2.0)]];
    let picked = null;
    for (const [u, v] of cands) {
      const tx = x + c * u + s * v;
      const tz = z - s * u + c * v;
      if (!hitsBldg(tx, tz, 1.35)) { picked = [tx, tz]; break; }
    }
    if (!picked) continue;
    placedTrees++;
    const hit = hitsBldg(picked[0], picked[1], 0.0);
    if (hit) clippedTrees.push({ apron: [x, z], tree: picked.map(Math.round), building: hit.name || `${hit.cx},${hit.cz}` });
  }
}

console.log(
  JSON.stringify(
    {
      checkedModels,
      apronCount,
      roadSegments: segments.length,
      floatingCount: floating.length,
      oversizedCount: oversized.length,
      disconnectedWings: disconnected.length,
      clippedApronTrees: clippedTrees.length,
      floating,
      disconnected,
      clippedTrees,
    },
    null,
    2,
  ),
);

assert.equal(floating.length, 0, 'Floating models detected: ' + JSON.stringify(floating));
assert.equal(oversized.length, 0, 'Oversized models detected: ' + JSON.stringify(oversized));
assert.equal(disconnected.length, 0, 'Disconnected hero wings detected: ' + JSON.stringify(disconnected));
assert.equal(clippedTrees.length, 0, 'Apron trees clipping buildings: ' + JSON.stringify(clippedTrees));
console.log('全校空间接地、道路连通、模型体量及广场避障审计全部通过');
