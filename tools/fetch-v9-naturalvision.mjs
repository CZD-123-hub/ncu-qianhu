import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRTextureBasisu } from '@gltf-transform/extensions';
import { weld, simplify, quantize, meshopt, textureCompress, prune, dedup } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const ROOT = path.resolve('C:/Users/ZDCHEN/.gemini/antigravity/scratch/ncu-qianhu');
const TMP = path.join(ROOT, 'ref', 'v9_raw');
const PROPS_OUT = path.join(ROOT, 'public', 'props');
const TEX_OUT = path.join(ROOT, 'public', 'pbr', 'tex');
fs.mkdirSync(TMP, { recursive: true });

function curlJson(url) {
  const out = execFileSync('curl.exe', ['-sSL', '--fail', '--max-time', '20', url], { encoding: 'utf8' });
  return JSON.parse(out);
}
function curlFile(url, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  execFileSync('curl.exe', ['-sSL', '--fail', '--max-time', '30', '-o', dst, url]);
}

// 1. Download real DSLR-photographed architectural stone cladding PBR: concrete_tiles_02
console.log('Fetching concrete_tiles_02 PBR...');
const ctFiles = curlJson('https://api.polyhaven.com/files/concrete_tiles_02');
const mapUrls = {
  diff: ctFiles.Diffuse?.['1k']?.jpg?.url || ctFiles.Diffuse?.['1k']?.png?.url,
  norm: ctFiles.nor_gl?.['1k']?.jpg?.url || ctFiles.nor_gl?.['1k']?.png?.url,
  rough: ctFiles.Rough?.['1k']?.jpg?.url || ctFiles.Rough?.['1k']?.png?.url,
};
for (const [k, url] of Object.entries(mapUrls)) {
  if (!url) throw new Error(`Missing concrete_tiles_02 ${k}`);
  const rawPath = path.join(TMP, `gate_stone_${k}.src`);
  curlFile(url, rawPath);
  const outPath = path.join(TEX_OUT, `gate_stone_${k}.webp`);
  await sharp(rawPath).resize(1024, 1024).webp({ quality: k === 'diff' ? 84 : 80 }).toFile(outPath);
  console.log(`  gate_stone_${k}.webp -> ${(fs.statSync(outPath).size / 1024).toFixed(1)} KB`);
}

// 2. Download & optimize real photo-scanned 3D broadleaf street tree: jacaranda_tree -> public/props/tree_camphor.glb
console.log('Fetching jacaranda_tree 1k glTF...');
const jtFiles = curlJson('https://api.polyhaven.com/files/jacaranda_tree');
const entry = jtFiles.gltf?.['1k']?.gltf;
if (!entry) throw new Error('Missing jacaranda_tree 1k gltf');
const treeDir = path.join(TMP, 'jacaranda_tree');
const mainGltf = path.join(treeDir, 'jacaranda_tree_1k.gltf');
curlFile(entry.url, mainGltf);
for (const [rel, info] of Object.entries(entry.include || {})) {
  curlFile(info.url, path.join(treeDir, rel));
}

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
await MeshoptSimplifier.ready;

const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRTextureBasisu])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const doc = await io.read(mainGltf);
let before = 0;
for (const m of doc.getRoot().listMeshes()) {
  for (const p of m.listPrimitives()) {
    const idx = p.getIndices();
    const pos = p.getAttribute('POSITION');
    before += idx ? idx.getCount() / 3 : (pos ? pos.getCount() / 3 : 0);
  }
}

await doc.transform(
  dedup(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 78 }),
  weld({ tolerance: 0.002 }),
  simplify({ simplifier: MeshoptSimplifier, ratio: 0.28, error: 0.04, lockBorder: false }),
  prune({ keepLeaves: true }),
  quantize(),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
);

let after = 0;
for (const m of doc.getRoot().listMeshes()) {
  for (const p of m.listPrimitives()) {
    const idx = p.getIndices();
    const pos = p.getAttribute('POSITION');
    after += idx ? idx.getCount() / 3 : (pos ? pos.getCount() / 3 : 0);
  }
}
const outTree = path.join(PROPS_OUT, 'tree_camphor.glb');
await io.write(outTree, doc);
console.log(`[tree_camphor.glb] ${Math.round(before)} -> ${Math.round(after)} tris, ${(fs.statSync(outTree).size / 1024).toFixed(1)} KB`);
