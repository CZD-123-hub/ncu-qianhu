import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import draco3d from 'draco3dgltf';

const SRC = path.resolve('public/props/sports_car.glb');
const BACKUP = path.resolve('C:/Users/ZDCHEN/.gemini/antigravity/brain/7ab52a48-7830-4556-b5c8-4114027e10f2/scratch/sports_car_242k_backup.glb');

await MeshoptSimplifier.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.decoder': await draco3d.createDecoderModule(),
    'draco3d.encoder': await draco3d.createEncoderModule(),
  });

const doc = await io.read(BACKUP);

const countTris = (document) => {
  let t = 0;
  for (const m of document.getRoot().listMeshes()) {
    for (const p of m.listPrimitives()) {
      const idx = p.getIndices();
      t += Math.round((idx ? idx.getCount() : p.getAttribute('POSITION').getCount()) / 3);
    }
  }
  return t;
};

// Compute crisp crease-angle smooth vertex normals (preserves sharp automotive creases >38° while keeping curved panels mirror-smooth!)
function computeCreaseNormals(pos, idx, creaseDeg = 38) {
  const triCount = idx.length / 3;
  const fNrm = new Float32Array(triCount * 3);
  const vertTris = Array.from({ length: pos.length / 3 }, () => []);

  for (let t = 0; t < triCount; t++) {
    const i0 = idx[t * 3], i1 = idx[t * 3 + 1], i2 = idx[t * 3 + 2];
    const ax = pos[i1 * 3] - pos[i0 * 3], ay = pos[i1 * 3 + 1] - pos[i0 * 3 + 1], az = pos[i1 * 3 + 2] - pos[i0 * 3 + 2];
    const bx = pos[i2 * 3] - pos[i0 * 3], by = pos[i2 * 3 + 1] - pos[i0 * 3 + 1], bz = pos[i2 * 3 + 2] - pos[i0 * 3 + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    fNrm[t * 3] = nx; fNrm[t * 3 + 1] = ny; fNrm[t * 3 + 2] = nz;
    vertTris[i0].push(t); vertTris[i1].push(t); vertTris[i2].push(t);
  }

  const cosThresh = Math.cos((creaseDeg * Math.PI) / 180);
  const outPos = [];
  const outNrm = [];
  const outIdx = new Uint32Array(idx.length);
  const cache = new Map();

  for (let t = 0; t < triCount; t++) {
    const fnx = fNrm[t * 3], fny = fNrm[t * 3 + 1], fnz = fNrm[t * 3 + 2];
    for (let k = 0; k < 3; k++) {
      const vi = idx[t * 3 + k];
      let sx = 0, sy = 0, sz = 0;
      const list = vertTris[vi];
      for (let j = 0; j < list.length; j++) {
        const ot = list[j];
        const onx = fNrm[ot * 3], ony = fNrm[ot * 3 + 1], onz = fNrm[ot * 3 + 2];
        if (fnx * onx + fny * ony + fnz * onz >= cosThresh) {
          sx += onx; sy += ony; sz += onz;
        }
      }
      const sl = Math.hypot(sx, sy, sz) || 1;
      sx /= sl; sy /= sl; sz /= sl;
      const key = `${vi}|${Math.round(sx * 32)},${Math.round(sy * 32)},${Math.round(sz * 32)}`;
      let nv = cache.get(key);
      if (nv === undefined) {
        nv = outPos.length / 3;
        cache.set(key, nv);
        outPos.push(pos[vi * 3], pos[vi * 3 + 1], pos[vi * 3 + 2]);
        outNrm.push(sx, sy, sz);
      }
      outIdx[t * 3 + k] = nv;
    }
  }
  return { pos: new Float32Array(outPos), nrm: new Float32Array(outNrm), idx: outIdx };
}

for (const m of [...doc.getRoot().listMeshes()]) {
  const n = (m.getName() || '').toLowerCase();
  // Strip completely hidden brake rotors behind rims (28,860 invisible tris!)
  if (n === 'brake' || n === 'brakes') {
    for (const node of doc.getRoot().listNodes()) {
      if (node.getMesh() === m) node.setMesh(null);
    }
    m.dispose();
    continue;
  }
  const ratio = n === 'body' ? 0.36 : n === 'glass' ? 0.38 : n.startsWith('rim_') ? 0.34 : 0.15;
  const maxErr = n === 'body' ? 0.025 : n.startsWith('rim_') ? 0.04 : 0.12;

  for (const p of m.listPrimitives()) {
    const posAttr = p.getAttribute('POSITION');
    const idxAttr = p.getIndices();
    if (!posAttr || !idxAttr) continue;
    const oldPos = posAttr.getArray();
    const oldIdx = idxAttr.getArray();
    if (oldIdx.length < 400) continue;

    // Position-only weld so Meshopt sees closed manifold car panels instead of disconnected CAD islands!
    const vMap = new Map();
    const wPos = [];
    const wIdx = new Uint32Array(oldIdx.length);
    const Q = 1500;
    for (let i = 0; i < oldIdx.length; i++) {
      const vi = oldIdx[i];
      const px = oldPos[vi * 3], py = oldPos[vi * 3 + 1], pz = oldPos[vi * 3 + 2];
      const key = `${Math.round(px * Q)},${Math.round(py * Q)},${Math.round(pz * Q)}`;
      let ni = vMap.get(key);
      if (ni === undefined) {
        ni = wPos.length / 3;
        vMap.set(key, ni);
        wPos.push(px, py, pz);
      }
      wIdx[i] = ni;
    }

    const posArr = new Float32Array(wPos);
    const targetIdx = Math.max(96, Math.floor((wIdx.length * ratio) / 3) * 3);
    const [simpIdx] = MeshoptSimplifier.simplify(wIdx, posArr, 3, targetIdx, maxErr, []);

    if (simpIdx && simpIdx.length >= 3 && simpIdx.length < oldIdx.length) {
      const rebuilt = computeCreaseNormals(posArr, simpIdx, n === 'body' ? 38 : 44);
      p.setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(rebuilt.pos));
      p.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(rebuilt.nrm));
      if (p.getAttribute('TEXCOORD_0')) p.setAttribute('TEXCOORD_0', null);
      if (p.getAttribute('TANGENT')) p.setAttribute('TANGENT', null);
      p.setIndices(doc.createAccessor().setType('SCALAR').setArray(rebuilt.idx));
      console.log(`  ${n.padEnd(20)} ${Math.round(oldIdx.length / 3)} -> ${Math.round(rebuilt.idx.length / 3)} tris`);
    }
  }
}

await doc.transform(dedup(), prune());

const dracoExt = doc.createExtension(ALL_EXTENSIONS.find((E) => E.EXTENSION_NAME === 'KHR_draco_mesh_compression'));
dracoExt.setRequired(true).setEncoderOptions({
  method: 'EDGEBREAKER',
  quantizationBits: { POSITION: 14, NORMAL: 10, TEX_COORD: 12 },
});

await io.write(SRC, doc);
const kb = (fs.statSync(SRC).size / 1024).toFixed(1);
console.log('DONE! Optimized Ferrari tris:', countTris(doc), 'size:', kb, 'KB');
