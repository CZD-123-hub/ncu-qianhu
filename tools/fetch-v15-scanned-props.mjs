import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, meshopt } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const execFileAsync = promisify(execFile);
const CACHE_DIR = path.resolve('ref/ph_cache');
const OUT_DIR = path.resolve('public/props');
const TEX_OUT = path.resolve('public/pbr/tex');

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'meshopt.encoder': MeshoptEncoder,
    'meshopt.decoder': MeshoptDecoder,
  });

const ASSETS = [
  { id: 'island_tree_02', out: 'tree_broadleaf.glb', foliageTris: 7200, trunkTris: 2400, leafScale: 1.42, maxTex: 512, isTree: true },
  { id: 'tree_small_02', out: 'tree_ornamental.glb', foliageTris: 5800, trunkTris: 1800, leafScale: 1.35, maxTex: 512, isTree: true },
  { id: 'fir_sapling_medium', out: 'cypress_real.glb', foliageTris: 5600, trunkTris: 1600, leafScale: 1.35, maxTex: 512, isTree: true },
  { id: 'shrub_03', out: 'shrub_wide.glb', foliageTris: 3600, trunkTris: 1000, leafScale: 1.25, maxTex: 512, isTree: true, singleVariant: true },
  { id: 'shrub_04', out: 'shrub_tall.glb', foliageTris: 3600, trunkTris: 1000, leafScale: 1.25, maxTex: 512, isTree: true, singleVariant: true },
  { id: 'fern_02', out: 'fern.glb', foliageTris: 2400, trunkTris: 600, leafScale: 1.15, maxTex: 512, isTree: true, singleVariant: true },
  { id: 'water_manhole_cover', out: 'manhole.glb', maxTris: 1200, maxTex: 512 },
  { id: 'outdoor_table_chair_set_01', out: 'campus_table.glb', maxTris: 4200, maxTex: 512 },
  { id: 'planter_box_02', out: 'planter_stone.glb', maxTris: 2200, maxTex: 512 },
  { id: 'fire_hydrant', out: 'fire_hydrant.glb', maxTris: 2400, maxTex: 512 },
];

async function fetchJson(url) {
  const { stdout } = await execFileAsync('curl.exe', [
    '-sSL', '--retry', '2', '--connect-timeout', '10', '--max-time', '20',
    '-A', 'ncu-qianhu-archviz/15.0', url,
  ], { maxBuffer: 8 * 1024 * 1024 });
  return JSON.parse(stdout);
}

async function downloadFile(url, dst, expectedSize = 0) {
  try {
    const st = await fs.stat(dst);
    if (st.size > 0 && (!expectedSize || st.size === expectedSize)) return;
  } catch {}
  await fs.mkdir(path.dirname(dst), { recursive: true });
  const tmp = dst + '.part';
  await execFileAsync('curl.exe', [
    '-sSL', '--retry', '2', '--retry-delay', '1',
    '--connect-timeout', '12', '--max-time', '45',
    '-A', 'ncu-qianhu-archviz/15.0',
    '-o', tmp, url,
  ]);
  await fs.rename(tmp, dst);
}

function countTris(doc) {
  let n = 0;
  for (const m of doc.getRoot().listMeshes()) {
    for (const p of m.listPrimitives()) {
      const idx = p.getIndices(), pos = p.getAttribute('POSITION');
      n += (idx ? idx.getCount() : pos.getCount()) / 3;
    }
  }
  return Math.round(n);
}

function simplifyPrimitiveHard(prim, targetTris, errorLimit = 0.06) {
  const posAcc = prim.getAttribute('POSITION');
  const idxAcc = prim.getIndices();
  if (!posAcc || !idxAcc) return;
  const tCount = Math.floor(idxAcc.getCount() / 3);
  if (tCount <= targetTris * 1.15) return;
  const pos = new Float32Array(posAcc.getArray());
  const srcIdx = new Uint32Array(idxAcc.getArray());
  const vCount = posAcc.getCount();
  const grid = new Map();
  const remap = new Uint32Array(vCount);
  for (let i = 0; i < vCount; i++) {
    const key = `${Math.round(pos[i * 3] * 2000)},${Math.round(pos[i * 3 + 1] * 2000)},${Math.round(pos[i * 3 + 2] * 2000)}`;
    let id = grid.get(key);
    if (id === undefined) { id = i; grid.set(key, i); }
    remap[i] = id;
  }
  const weldedIdx = new Uint32Array(srcIdx.length);
  for (let i = 0; i < srcIdx.length; i++) weldedIdx[i] = remap[srcIdx[i]];
  const targetIndexCount = Math.max(240, Math.round(targetTris) * 3);
  const [dstIdx] = MeshoptSimplifier.simplifySloppy(weldedIdx, pos, 3, targetIndexCount, errorLimit);
  idxAcc.setArray(new Uint32Array(dstIdx));
}

function decimateFoliagePrimitive(prim, targetTris, leafScale = 1.35) {
  const posAcc = prim.getAttribute('POSITION');
  const idxAcc = prim.getIndices();
  if (!posAcc || !idxAcc) return;
  const pos = posAcc.getArray();
  const idx = idxAcc.getArray();
  const vCount = posAcc.getCount();
  const tCount = Math.floor(idx.length / 3);
  if (tCount <= targetTris * 1.15) return;

  const parent = new Int32Array(vCount);
  for (let i = 0; i < vCount; i++) parent[i] = i;
  const find = (x) => {
    while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; }
    return x;
  };
  const unite = (a, b) => {
    const ra = find(a), rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };
  for (let t = 0; t < tCount; t++) {
    unite(idx[t * 3], idx[t * 3 + 1]);
    unite(idx[t * 3 + 1], idx[t * 3 + 2]);
  }
  const compMap = new Map();
  for (let t = 0; t < tCount; t++) {
    const r = find(idx[t * 3]);
    let arr = compMap.get(r);
    if (!arr) { arr = []; compMap.set(r, arr); }
    arr.push(t);
  }
  const comps = Array.from(compMap.values());
  if (comps.length < 16) {
    simplifyPrimitiveHard(prim, targetTris, 0.06);
    return;
  }
  const keepRatio = Math.min(1, targetTris / tCount);
  let seed = 133742;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = comps.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = comps[i]; comps[i] = comps[j]; comps[j] = tmp;
  }
  const keptTris = [];
  const targetCompTris = Math.max(300, Math.round(tCount * keepRatio));
  const scaledVerts = new Uint8Array(vCount);
  const newPos = new Float32Array(pos);
  for (const cTris of comps) {
    if (keptTris.length >= targetCompTris) break;
    let cx = 0, cy = 0, cz = 0, vc = 0;
    const vertsInComp = [];
    for (const t of cTris) {
      keptTris.push(t);
      for (let k = 0; k < 3; k++) {
        const vi = idx[t * 3 + k];
        if (!scaledVerts[vi]) {
          scaledVerts[vi] = 1;
          vertsInComp.push(vi);
          cx += pos[vi * 3]; cy += pos[vi * 3 + 1]; cz += pos[vi * 3 + 2];
          vc++;
        }
      }
    }
    if (vc > 0 && leafScale !== 1.0) {
      cx /= vc; cy /= vc; cz /= vc;
      for (const vi of vertsInComp) {
        newPos[vi * 3] = cx + (pos[vi * 3] - cx) * leafScale;
        newPos[vi * 3 + 1] = cy + (pos[vi * 3 + 1] - cy) * leafScale;
        newPos[vi * 3 + 2] = cz + (pos[vi * 3 + 2] - cz) * leafScale;
      }
    }
  }
  const outIdx = new Uint32Array(keptTris.length * 3);
  for (let i = 0; i < keptTris.length; i++) {
    const t = keptTris[i];
    outIdx[i * 3] = idx[t * 3];
    outIdx[i * 3 + 1] = idx[t * 3 + 1];
    outIdx[i * 3 + 2] = idx[t * 3 + 2];
  }
  posAcc.setArray(newPos);
  idxAcc.setArray(outIdx);
}

async function processAsset(item) {
  const outPath = path.join(OUT_DIR, item.out);
  try {
    const st = await fs.stat(outPath);
    if (st.size > 1000) {
      console.log(`skip ${item.out.padEnd(22)} (${(st.size / 1024).toFixed(0)} KB)`);
      return;
    }
  } catch {}

  const workDir = path.join(CACHE_DIR, item.id);
  const localGltf = path.join(workDir, `${item.id}_1k.gltf`);
  const localBin = path.join(workDir, `${item.id}.bin`);
  let gltfPath = localGltf;

  let haveLocal = false;
  try {
    const s1 = await fs.stat(localGltf);
    const s2 = await fs.stat(localBin);
    if (s1.size > 100 && s2.size > 1000) haveLocal = true;
  } catch {}

  if (!haveLocal) {
    const files = await fetchJson(`https://api.polyhaven.com/files/${item.id}`);
    const pkg = files.gltf?.['1k']?.gltf || files.gltf?.['2k']?.gltf;
    if (!pkg?.url) {
      console.warn(`No gltf for ${item.id}`);
      return;
    }
    const binEntry = Object.values(pkg.include || {}).find((v) => v.url?.endsWith('.bin'));
    if (binEntry?.size > 20 * 1024 * 1024) {
      console.warn(`SKIP ${item.id}: .bin too large (${(binEntry.size / 1048576).toFixed(1)} MB)`);
      return;
    }
    const gltfName = path.basename(new URL(pkg.url).pathname);
    gltfPath = path.join(workDir, gltfName);
    await downloadFile(pkg.url, gltfPath, pkg.size || 0);
    for (const [rel, info] of Object.entries(pkg.include || {})) {
      await downloadFile(info.url, path.join(workDir, rel), info.size || 0);
    }
  }

  const doc = await io.read(gltfPath);
  const rootScene = doc.getRoot().listScenes()[0];

  if (item.singleVariant) {
    const meshNodes = doc.getRoot().listNodes().filter((n) => n.getMesh());
    if (meshNodes.length > 1) {
      const keepName = meshNodes[0].getName();
      for (let i = 1; i < meshNodes.length; i++) meshNodes[i].dispose();
      console.log(`  [${item.id}] kept "${keepName}" of ${meshNodes.length}`);
    }
  }

  const srcTris = countTris(doc);
  if (item.isTree) {
    for (const mesh of doc.getRoot().listMeshes()) {
      for (const prim of mesh.listPrimitives()) {
        const mat = prim.getMaterial();
        const mName = (mat?.getName() || '').toLowerCase();
        const isAlpha = mat?.getAlphaMode() === 'MASK' || mat?.getAlphaMode() === 'BLEND' || /leaf|leaves|foliage|needle|branch|twig|flower|petal|frond|fern|shrub|bush/i.test(mName);
        if (isAlpha) decimateFoliagePrimitive(prim, item.foliageTris, item.leafScale || 1.32);
      }
    }
    const postFoliageTris = countTris(doc);
    if (postFoliageTris > (item.foliageTris + item.trunkTris) * 1.2) {
      const ratio = Math.max(0.05, (item.foliageTris + item.trunkTris) / postFoliageTris);
      await doc.transform(weld({ tolerance: 0.002 }), simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.04, lockBorder: true }));
    }
  } else if (srcTris > item.maxTris * 1.15) {
    const ratio = Math.max(0.04, item.maxTris / srcTris);
    await doc.transform(weld({ tolerance: 0.001 }), simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.025, lockBorder: false }));
  }

  for (const tex of doc.getRoot().listTextures()) {
    const img = tex.getImage();
    if (!img) continue;
    const meta = await sharp(Buffer.from(img)).metadata();
    const w = Math.min(item.maxTex, meta.width || item.maxTex);
    const h = Math.min(item.maxTex, meta.height || item.maxTex);
    const webp = await sharp(Buffer.from(img))
      .resize(w, h, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, alphaQuality: 95 })
      .toBuffer();
    tex.setImage(new Uint8Array(webp));
    tex.setMimeType('image/webp');
  }

  await doc.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const outTris = countTris(doc);
  const b = getBounds(rootScene);
  const dims = [0, 1, 2].map((i) => (b.max[i] - b.min[i]).toFixed(2)).join('x');
  await fs.mkdir(OUT_DIR, { recursive: true });
  await io.write(outPath, doc);
  const st = await fs.stat(outPath);
  console.log(`OK   ${item.out.padEnd(22)} ${String(srcTris).padStart(7)} -> ${String(outTris).padStart(6)} tris | ${(st.size / 1024).toFixed(0).padStart(4)} KB | dims=${dims}`);
}

for (const item of ASSETS) {
  try {
    await processAsset(item);
  } catch (err) {
    console.error(`FAIL ${item.id}: ${err.message}`);
  }
}

// Export real DSLR photographed leaf albedo + normal maps from island_tree_02 into public/pbr/tex/!
try {
  await fs.mkdir(TEX_OUT, { recursive: true });
  const tDir = path.join(CACHE_DIR, 'island_tree_02', 'textures');
  const tFiles = await fs.readdir(tDir);
  const diffName = tFiles.find((f) => /leaves.*diff/i.test(f));
  const normName = tFiles.find((f) => /leaves.*nor/i.test(f));
  if (diffName) {
    await sharp(path.join(tDir, diffName)).resize(512, 512).webp({ quality: 86, alphaQuality: 96 }).toFile(path.join(TEX_OUT, 'camphor_leaf_diff.webp'));
    console.log('OK   Exported real photographed leaf albedo ->', diffName);
  }
  if (normName) {
    await sharp(path.join(tDir, normName)).resize(512, 512).webp({ quality: 86 }).toFile(path.join(TEX_OUT, 'camphor_leaf_norm.webp'));
    console.log('OK   Exported real photographed leaf normal ->', normName);
  }
} catch (err) {
  console.warn('Leaf PBR export skipped:', err.message);
}
