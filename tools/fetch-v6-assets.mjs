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
    '-A', 'ncu-qianhu-archviz/6.0', url,
  ], { maxBuffer: 8 * 1024 * 1024 });
  return JSON.parse(stdout);
}

async function downloadFile(url, dst) {
  try {
    const st = await fs.stat(dst);
    if (st.size > 0) return;
  } catch {}
  await fs.mkdir(path.dirname(dst), { recursive: true });
  const tmp = dst + '.part';
  await execFileAsync('curl.exe', [
    '-sSL', '--retry', '3', '--connect-timeout', '20', '--max-time', '120',
    '-A', 'ncu-qianhu-archviz/6.0', '-o', tmp, url,
  ]);
  await fs.rename(tmp, dst);
}

// 1. Download 2 new Poly Haven CC0 PBR texture sets: Chinese-style grey roof tiles + concrete sidewalk tiles
const TEX_SETS = [
  { id: 'grey_roof_tiles', outPrefix: 'roof_tiles' },
  { id: 'concrete_tiles_02', outPrefix: 'sidewalk' },
];

const TEX_DIR = path.resolve('public/pbr/tex');
await fs.mkdir(TEX_DIR, { recursive: true });

for (const ts of TEX_SETS) {
  const diffOut = path.join(TEX_DIR, `${ts.outPrefix}_diff.webp`);
  try {
    if ((await fs.stat(diffOut)).size > 1000) {
      console.log(`skip tex ${ts.outPrefix}`);
      continue;
    }
  } catch {}
  const files = await fetchJson(`https://api.polyhaven.com/files/${ts.id}`);
  const maps = [
    { src: files.Diffuse?.['1k']?.jpg?.url || files.Diffuse?.['1k']?.png?.url, out: `${ts.outPrefix}_diff.webp` },
    { src: files.nor_gl?.['1k']?.jpg?.url || files.nor_gl?.['1k']?.png?.url, out: `${ts.outPrefix}_norm.webp` },
    { src: files.Rough?.['1k']?.jpg?.url || files.Rough?.['1k']?.png?.url, out: `${ts.outPrefix}_rough.webp` },
  ];
  for (const m of maps) {
    if (!m.src) continue;
    const rawTmp = path.resolve('ref/ph_cache/tex', `${ts.id}_${m.out}.src`);
    await downloadFile(m.src, rawTmp);
    await sharp(rawTmp)
      .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toFile(path.join(TEX_DIR, m.out));
  }
  console.log(`OK PBR tex ${ts.outPrefix} (${ts.id})`);
}

// 2. Download 2 lightweight CC0 3D street props: real metal trash can + architectural stone planter box
const PROP_ASSETS = [
  { id: 'metal_trash_can', out: 'trash_can.glb', maxTris: 1400, maxTex: 512 },
  { id: 'planter_box_01', out: 'planter_box.glb', maxTris: 1800, maxTex: 512 },
];

const OUT_DIR = path.resolve('public/props');
for (const item of PROP_ASSETS) {
  const outPath = path.join(OUT_DIR, item.out);
  try {
    if ((await fs.stat(outPath)).size > 1000) {
      console.log(`skip prop ${item.out}`);
      continue;
    }
  } catch {}
  const files = await fetchJson(`https://api.polyhaven.com/files/${item.id}`);
  const pkg = files.gltf?.['1k']?.gltf || files.gltf?.['2k']?.gltf;
  if (!pkg?.url) continue;
  const workDir = path.resolve('ref/ph_cache', item.id);
  const gltfPath = path.join(workDir, path.basename(new URL(pkg.url).pathname));
  await downloadFile(pkg.url, gltfPath);
  for (const [rel, info] of Object.entries(pkg.include || {})) {
    await downloadFile(info.url, path.join(workDir, rel));
  }
  const doc = await io.read(gltfPath);
  const b = getBounds(doc.getRoot().listScenes()[0]);
  const dims = [0, 1, 2].map((i) => (b.max[i] - b.min[i]).toFixed(2)).join('x');
  for (const tex of doc.getRoot().listTextures()) {
    const img = tex.getImage();
    if (!img) continue;
    const webp = await sharp(Buffer.from(img))
      .resize(item.maxTex, item.maxTex, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    tex.setImage(new Uint8Array(webp));
    tex.setMimeType('image/webp');
  }
  let srcTris = 0;
  for (const m of doc.getRoot().listMeshes()) {
    for (const p of m.listPrimitives()) {
      const ix = p.getIndices(), ps = p.getAttribute('POSITION');
      srcTris += (ix ? ix.getCount() : ps.getCount()) / 3;
    }
  }
  const transforms = [dedup(), prune()];
  if (srcTris > item.maxTris * 1.15) {
    transforms.push(
      weld({ tolerance: 0.002 }),
      simplify({ simplifier: MeshoptSimplifier, ratio: Math.max(0.05, item.maxTris / srcTris), error: 0.04, lockBorder: false }),
    );
  }
  transforms.push(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await doc.transform(...transforms);
  await io.write(outPath, doc);
  const st = await fs.stat(outPath);
  let outTris = 0;
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) outTris += (p.getIndices()?.getCount() || 0) / 3;
  console.log(`OK prop ${item.out.padEnd(16)} | ${Math.round(srcTris)} -> ${Math.round(outTris)} tris | ${(st.size / 1024).toFixed(0)} KB | realMeters=${dims}`);
}

// 3. Tone-harmonize main_gate.glb diffuse texture (lift dark muddy AI-baked shadow pockets into clean sunlit NCU white granite!)
const gatePath = path.resolve('public/models/main_gate.glb');
const gateBackup = path.resolve('ref/main_gate_pre_v6.glb');
try {
  await fs.stat(gateBackup);
} catch {
  await fs.copyFile(gatePath, gateBackup);
}
const gateDoc = await io.read(gateBackup);
for (const mat of gateDoc.getRoot().listMaterials()) {
  const baseTex = mat.getBaseColorTexture();
  if (baseTex?.getImage()) {
    // Lift crushed dark shadows & gently brighten white granite while preserving the warm gold "南昌大学" plaque!
    const lifted = await sharp(Buffer.from(baseTex.getImage()))
      .gamma(1.32)
      .modulate({ brightness: 1.07, saturation: 0.92 })
      .linear(0.92, 22)
      .webp({ quality: 88 })
      .toBuffer();
    baseTex.setImage(new Uint8Array(lifted));
    baseTex.setMimeType('image/webp');
  }
  mat.setRoughnessFactor(Math.max(mat.getRoughnessFactor() || 0.7, 0.78));
  mat.setMetallicFactor(0.02);
}
await io.write(gatePath, gateDoc);
const gst = await fs.stat(gatePath);
console.log(`OK calibrated main_gate.glb (${(gst.size / 1024).toFixed(0)} KB)`);
