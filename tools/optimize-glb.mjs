import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, meshopt } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const [, , inputPath, outputPath, maxTrisArg = '45000', maxTexArg = '2048'] = process.argv;
if (!inputPath || !outputPath) {
  console.error('Usage: node tools/optimize-glb.mjs <in.glb> <out.glb> [maxTris=45000] [maxTex=2048]');
  process.exit(1);
}

const maxTris = parseInt(maxTrisArg, 10) || 45000;
const maxTex = parseInt(maxTexArg, 10) || 2048;

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'meshopt.encoder': MeshoptEncoder,
    'meshopt.decoder': MeshoptDecoder,
  });
const doc = await io.read(inputPath);

// Count source triangles and compute bounds
let srcTris = 0;
const min = [Infinity, Infinity, Infinity];
const max = [-Infinity, -Infinity, -Infinity];
for (const mesh of doc.getRoot().listMeshes()) {
  for (const prim of mesh.listPrimitives()) {
    const idx = prim.getIndices();
    const pos = prim.getAttribute('POSITION');
    if (idx) srcTris += idx.getCount() / 3;
    else if (pos) srcTris += pos.getCount() / 3;
    if (pos) {
      const pMin = pos.getMin([0, 0, 0]);
      const pMax = pos.getMax([0, 0, 0]);
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], pMin[i]);
        max[i] = Math.max(max[i], pMax[i]);
      }
    }
  }
}
const dims = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
console.log(`Source: ${Math.round(srcTris)} tris | dims X=${dims[0].toFixed(3)} Y=${dims[1].toFixed(3)} Z=${dims[2].toFixed(3)}`);

// Convert embedded textures to crisp WebP resized to maxTex
for (const tex of doc.getRoot().listTextures()) {
  const img = tex.getImage();
  if (!img) continue;
  const meta = await sharp(Buffer.from(img)).metadata();
  const w = Math.min(maxTex, meta.width || maxTex);
  const h = Math.min(maxTex, meta.height || maxTex);
  const webp = await sharp(Buffer.from(img))
    .resize(w, h, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer();
  tex.setImage(new Uint8Array(webp));
  tex.setMimeType('image/webp');
  console.log(`  tex ${tex.getName() || 'unnamed'}: ${meta.width}x${meta.height} -> ${w}x${h} WebP (${(webp.length / 1024).toFixed(0)} KB)`);
}

// Simplify & Meshopt compress cleanly for fast mobile rendering
const ratio = srcTris > maxTris ? Math.max(0.02, maxTris / srcTris) : 1.0;
const transforms = [dedup(), prune()];
if (ratio < 0.98) {
  transforms.push(
    weld({ tolerance: 0.0002 }),
    simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.002 }),
  );
}
transforms.push(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));

await doc.transform(...transforms);

let outTris = 0;
for (const mesh of doc.getRoot().listMeshes()) {
  for (const prim of mesh.listPrimitives()) {
    const idx = prim.getIndices();
    const pos = prim.getAttribute('POSITION');
    if (idx) outTris += idx.getCount() / 3;
    else if (pos) outTris += pos.getCount() / 3;
  }
}

await fs.mkdir(path.dirname(outputPath), { recursive: true });
await io.write(outputPath, doc);
const [inStat, outStat] = await Promise.all([fs.stat(inputPath), fs.stat(outputPath)]);
console.log(
  `Optimized: ${Math.round(outTris)} tris | ${(inStat.size / 1024 / 1024).toFixed(2)} MB -> ${(outStat.size / 1024 / 1024).toFixed(2)} MB`,
);
