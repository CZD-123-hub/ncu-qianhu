import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, meshopt } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'meshopt.encoder': MeshoptEncoder,
    'meshopt.decoder': MeshoptDecoder,
  });

const CACHE_DIR = path.resolve('ref/ph_cache');
const OUT_DIR = path.resolve('public/props');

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

/**
 * Connected-component foliage decimator:
 * Finds disconnected leaf/twig cards, keeps an evenly spaced subset matching targetTris,
 * and scales each surviving leaf/twig around its own centroid to preserve lush canopy density!
 */
function decimateFoliagePrimitive(prim, targetTris, leafScale = 1.65) {
  const posAcc = prim.getAttribute('POSITION');
  const idxAcc = prim.getIndices();
  if (!posAcc || !idxAcc) return;
  const pos = posAcc.getArray();
  const idx = idxAcc.getArray();
  const vCount = posAcc.getCount();
  const tCount = Math.floor(idx.length / 3);
  if (tCount <= targetTris * 1.15) return;

  // Union-Find over vertices to group connected leaf/twig cards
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
    const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2];
    unite(a, b); unite(b, c);
  }

  // Group triangle indices by component root
  const compMap = new Map();
  for (let t = 0; t < tCount; t++) {
    const r = find(idx[t * 3]);
    let arr = compMap.get(r);
    if (!arr) { arr = []; compMap.set(r, arr); }
    arr.push(t);
  }
  const comps = Array.from(compMap.values());
  const keepRatio = Math.min(1, targetTris / tCount);

  // Deterministic pseudo-random shuffle so kept leaves distribute uniformly across whole crown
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
    // Compute component centroid & scale surviving leaf/twig outward from centroid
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

  // Build compacted index buffer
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

/**
 * Direct MeshoptSimplifier pass ignoring split normals/UVs if needed (for photogrammetry boulders & trunks).
 */
function simplifyPrimitiveHard(prim, targetTris, errorLimit = 0.08) {
  const posAcc = prim.getAttribute('POSITION');
  const idxAcc = prim.getIndices();
  if (!posAcc || !idxAcc) return;
  const tCount = Math.floor(idxAcc.getCount() / 3);
  if (tCount <= targetTris * 1.15) return;

  const pos = new Float32Array(posAcc.getArray());
  const srcIdx = new Uint32Array(idxAcc.getArray());

  // Remap coincident positions so split-vertex photogrammetry meshes can collapse cleanly!
  const vCount = posAcc.getCount();
  const grid = new Map();
  const remap = new Uint32Array(vCount);
  for (let i = 0; i < vCount; i++) {
    const kx = Math.round(pos[i * 3] * 2000);
    const ky = Math.round(pos[i * 3 + 1] * 2000);
    const kz = Math.round(pos[i * 3 + 2] * 2000);
    const key = `${kx},${ky},${kz}`;
    let id = grid.get(key);
    if (id === undefined) { id = i; grid.set(key, i); }
    remap[i] = id;
  }
  const weldedIdx = new Uint32Array(srcIdx.length);
  for (let i = 0; i < srcIdx.length; i++) weldedIdx[i] = remap[srcIdx[i]];

  const targetIndexCount = Math.max(300, Math.round(targetTris) * 3);
  const [dstIdx] = MeshoptSimplifier.simplifySloppy(weldedIdx, pos, 3, targetIndexCount, errorLimit);
  idxAcc.setArray(new Uint32Array(dstIdx));
}

async function compressTextures(doc, maxTex = 1024) {
  for (const tex of doc.getRoot().listTextures()) {
    const img = tex.getImage();
    if (!img) continue;
    const meta = await sharp(Buffer.from(img)).metadata();
    const w = Math.min(maxTex, meta.width || maxTex);
    const h = Math.min(maxTex, meta.height || maxTex);
    const webp = await sharp(Buffer.from(img))
      .resize(w, h, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, alphaQuality: 95 })
      .toBuffer();
    tex.setImage(new Uint8Array(webp));
    tex.setMimeType('image/webp');
  }
}

async function run() {
  // 1. tree_broad.glb (island_tree_02: lush subtropical broadleaf tree!)
  {
    const doc = await io.read(path.join(CACHE_DIR, 'island_tree_02', 'island_tree_02_1k.gltf'));
    const srcTris = countTris(doc);
    for (const m of doc.getRoot().listMeshes()) {
      for (const p of m.listPrimitives()) {
        const matName = p.getMaterial()?.getName() || '';
        if (/leaves/i.test(matName)) {
          decimateFoliagePrimitive(p, 11000, 1.95);
        } else if (/branches/i.test(matName)) {
          decimateFoliagePrimitive(p, 3500, 1.2);
        } else {
          simplifyPrimitiveHard(p, 4000, 0.08);
        }
      }
    }
    await compressTextures(doc, 1024);
    const b = getBounds(doc.getRoot().listScenes()[0]);
    const dims = [0, 1, 2].map((i) => (b.max[i] - b.min[i]).toFixed(2)).join('x');
    await doc.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    const outPath = path.join(OUT_DIR, 'tree_broad.glb');
    await io.write(outPath, doc);
    const st = await fs.stat(outPath);
    console.log(`OK tree_broad.glb | ${srcTris} -> ${countTris(doc)} tris | ${(st.size / 1024).toFixed(0)} KB | realMeters=${dims}`);
  }

  // 2. tree_tall.glb (pine_sapling_small_a: crisp single conifer/pine!)
  {
    const doc = await io.read(path.join(CACHE_DIR, 'pine_sapling_small', 'pine_sapling_small_1k.gltf'));
    for (const n of doc.getRoot().listNodes()) {
      if (n.getMesh() && n.getName() !== 'pine_sapling_small_a') n.dispose();
    }
    const srcTris = countTris(doc);
    for (const m of doc.getRoot().listMeshes()) {
      for (const p of m.listPrimitives()) {
        const matName = p.getMaterial()?.getName() || '';
        if (/twig|needle|leaf/i.test(matName)) {
          decimateFoliagePrimitive(p, 11500, 1.75);
        } else {
          simplifyPrimitiveHard(p, 1000, 0.05);
        }
      }
    }
    await compressTextures(doc, 1024);
    const b = getBounds(doc.getRoot().listScenes()[0]);
    const dims = [0, 1, 2].map((i) => (b.max[i] - b.min[i]).toFixed(2)).join('x');
    await doc.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    const outPath = path.join(OUT_DIR, 'tree_tall.glb');
    await io.write(outPath, doc);
    const st = await fs.stat(outPath);
    console.log(`OK tree_tall.glb  | ${srcTris} -> ${countTris(doc)} tris | ${(st.size / 1024).toFixed(0)} KB | realMeters=${dims}`);
  }

  // 3. lake_rock.glb (boulder_01: photo-scanned mossy lakeside boulder!)
  {
    const doc = await io.read(path.join(CACHE_DIR, 'boulder_01', 'boulder_01_1k.gltf'));
    const srcTris = countTris(doc);
    for (const m of doc.getRoot().listMeshes()) {
      for (const p of m.listPrimitives()) {
        simplifyPrimitiveHard(p, 2600, 0.08);
      }
    }
    await compressTextures(doc, 768);
    const b = getBounds(doc.getRoot().listScenes()[0]);
    const dims = [0, 1, 2].map((i) => (b.max[i] - b.min[i]).toFixed(2)).join('x');
    await doc.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    const outPath = path.join(OUT_DIR, 'lake_rock.glb');
    await io.write(outPath, doc);
    const st = await fs.stat(outPath);
    console.log(`OK lake_rock.glb  | ${srcTris} -> ${countTris(doc)} tris | ${(st.size / 1024).toFixed(0)} KB | realMeters=${dims}`);
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
