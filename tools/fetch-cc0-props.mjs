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

const ASSETS = [
  { id: 'island_tree_02', out: 'tree_broad.glb', maxTris: 16000, maxTex: 1024, lockBorder: true, err: 0.025 },
  { id: 'pine_sapling_small', out: 'tree_tall.glb', maxTris: 14000, maxTex: 1024, lockBorder: true, err: 0.025 },
  { id: 'shrub_02', out: 'shrub.glb', maxTris: 4500, maxTex: 1024, lockBorder: true, err: 0.02, keepNodes: ['shrub_02_a'] },
  { id: 'boulder_01', out: 'lake_rock.glb', maxTris: 3000, maxTex: 1024, lockBorder: false, err: 0.05 },
  { id: 'street_lamp_01', out: 'street_lamp.glb', maxTris: 4000, maxTex: 1024, lockBorder: false, err: 0.015 },
  {
    id: 'modular_street_seating',
    out: 'plaza_bench.glb',
    maxTris: 4500,
    maxTex: 1024,
    lockBorder: false,
    err: 0.015,
    dropNodes: ['connector_30', 'connector_45', 'connector_60', 'connector_90', 'seat_bench', 'suspended_support_02'],
  },
  { id: 'painted_wooden_bench', out: 'park_bench.glb', maxTris: 3500, maxTex: 1024, lockBorder: false, err: 0.015 },
  { id: 'potted_plant_04', out: 'potted_plant.glb', maxTris: 6000, maxTex: 1024, lockBorder: true, err: 0.02 },
  { id: 'SchoolDesk_01', out: 'school_desk.glb', maxTris: 3500, maxTex: 1024, lockBorder: false, err: 0.015 },
  { id: 'SchoolChair_01', out: 'school_chair.glb', maxTris: 3500, maxTex: 1024, lockBorder: false, err: 0.015 },
  { id: 'dining_table', out: 'library_table.glb', maxTris: 3500, maxTex: 1024, lockBorder: false, err: 0.015 },
  { id: 'desk_lamp_arm_01', out: 'desk_lamp.glb', maxTris: 3000, maxTex: 1024, lockBorder: false, err: 0.015 },
  { id: 'book_encyclopedia_set_01', out: 'books_set.glb', maxTris: 4500, maxTex: 1024, lockBorder: false, err: 0.025 },
];

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'meshopt.encoder': MeshoptEncoder,
    'meshopt.decoder': MeshoptDecoder,
  });

async function fetchJson(url) {
  const { stdout } = await execFileAsync('curl.exe', [
    '-sSL', '--retry', '3', '--connect-timeout', '15', '--max-time', '30',
    '-A', 'ncu-qianhu-archviz/5.2', url,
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
    '-sSL', '--retry', '3', '--retry-delay', '1',
    '--connect-timeout', '20', '--max-time', '240',
    '-A', 'ncu-qianhu-archviz/5.2',
    '-o', tmp, url,
  ]);
  await fs.rename(tmp, dst);
}

function countTris(doc) {
  let n = 0;
  for (const m of doc.getRoot().listMeshes()) {
    for (const p of m.listPrimitives()) {
      const idx = p.getIndices(), pos = p.getAttribute('POSITION');
      if (idx) n += idx.getCount() / 3;
      else if (pos) n += pos.getCount() / 3;
    }
  }
  return Math.round(n);
}

async function processAsset(item) {
  const outPath = path.join(OUT_DIR, item.out);
  try {
    const st = await fs.stat(outPath);
    if (st.size > 1000) {
      console.log(`skip ${item.out.padEnd(18)} (${(st.size / 1024).toFixed(0)} KB)`);
      return;
    }
  } catch {}

  const files = await fetchJson(`https://api.polyhaven.com/files/${item.id}`);
  const pkg = files.gltf?.['1k']?.gltf || files.gltf?.['2k']?.gltf;
  if (!pkg?.url) {
    console.warn(`No gltf for ${item.id}`);
    return;
  }

  const workDir = path.join(CACHE_DIR, item.id);
  const gltfName = path.basename(new URL(pkg.url).pathname);
  const gltfPath = path.join(workDir, gltfName);
  await downloadFile(pkg.url, gltfPath, pkg.size || 0);

  for (const [rel, info] of Object.entries(pkg.include || {})) {
    await downloadFile(info.url, path.join(workDir, rel), info.size || 0);
  }

  const doc = await io.read(gltfPath);

  // Clean multi-variant packs or floating kitbash connectors before simplifying!
  if (item.keepNodes?.length) {
    const keep = new Set(item.keepNodes);
    for (const n of doc.getRoot().listNodes()) {
      if (n.getMesh() && !keep.has(n.getName())) n.dispose();
    }
  }
  if (item.dropNodes?.length) {
    const drop = new Set(item.dropNodes);
    for (const n of doc.getRoot().listNodes()) {
      if (drop.has(n.getName())) n.dispose();
    }
  }

  const b = getBounds(doc.getRoot().listScenes()[0]);
  const metricDims = [0, 1, 2].map((i) => (b.max[i] - b.min[i]).toFixed(2)).join('x');

  for (const tex of doc.getRoot().listTextures()) {
    const img = tex.getImage();
    if (!img) continue;
    const meta = await sharp(Buffer.from(img)).metadata();
    const w = Math.min(item.maxTex, meta.width || item.maxTex);
    const h = Math.min(item.maxTex, meta.height || item.maxTex);
    const webp = await sharp(Buffer.from(img))
      .resize(w, h, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84, alphaQuality: 95 })
      .toBuffer();
    tex.setImage(new Uint8Array(webp));
    tex.setMimeType('image/webp');
  }

  const srcTris = countTris(doc);
  const transforms = [dedup(), prune()];
  if (srcTris > item.maxTris * 1.15) {
    const ratio = Math.max(0.03, item.maxTris / srcTris);
    transforms.push(
      weld({ tolerance: 0.001 }),
      simplify({ simplifier: MeshoptSimplifier, ratio, error: item.err ?? 0.02, lockBorder: item.lockBorder }),
    );
  }
  transforms.push(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await doc.transform(...transforms);

  const outTris = countTris(doc);
  await fs.mkdir(OUT_DIR, { recursive: true });
  await io.write(outPath, doc);
  const st = await fs.stat(outPath);
  console.log(
    `OK ${item.out.padEnd(18)} | ${srcTris} -> ${outTris} tris | ${(st.size / 1024).toFixed(0)} KB | realMeters=${metricDims}`,
  );
}

for (const a of ASSETS) {
  try {
    await processAsset(a);
  } catch (e) {
    console.error(`ERR ${a.id}:`, e.message);
  }
}
console.log('All CC0 3D props ready!');
