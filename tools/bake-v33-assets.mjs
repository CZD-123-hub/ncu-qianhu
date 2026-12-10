import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const BRAIN_DIR = 'C:/Users/ZDCHEN/.gemini/antigravity/brain/7ab52a48-7830-4556-b5c8-4114027e10f2';
const OUT_DIR = path.resolve(process.cwd(), 'public/pbr/v33');
fs.mkdirSync(OUT_DIR, { recursive: true });

const FOLIAGE_SRC = path.join(BRAIN_DIR, 'ncu_foliage_v33_1796902070420.jpg');
const INTERIOR_SRC = path.join(BRAIN_DIR, 'ncu_interiors_v34_1796902108569.jpg');

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

async function extractCell(filePath, cols, rows, col, row, outW, outH, insetFrac = 0.018) {
  const meta = await sharp(filePath).metadata();
  const cw = meta.width / cols;
  const ch = meta.height / rows;
  const ix = Math.round(cw * insetFrac);
  const iy = Math.round(ch * insetFrac);
  const left = clamp(Math.round(col * cw) + ix, 0, meta.width - 2);
  const top = clamp(Math.round(row * ch) + iy, 0, meta.height - 2);
  const width = clamp(Math.round(cw) - ix * 2, 2, meta.width - left);
  const height = clamp(Math.round(ch) - iy * 2, 2, meta.height - top);
  return sharp(filePath)
    .extract({ left, top, width, height })
    .resize(outW, outH, { fit: 'fill', kernel: 'lanczos3' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
}

/**
 * Connected-component border flood-fill + sky-gap knockout for pitch-black (#000000) botanical studio renders:
 * - Flood-fills dark background from all 4 outer edges (`maxC <= 28`) AND knocks out pure pitch-black sky-porosity
 *   holes (`maxC <= 13`) while preserving dark green/brown interior foliage & bark (`maxC > 13`)!
 * - Softly feathers 1-pixel boundary silhouettes (`smoothstep(14, 42, maxC)`) for zero white halo fringes!
 */
function knockoutBlackStudioAlpha(rgba, w, h) {
  const out = Buffer.from(rgba);
  const n = w * h;
  const ext = new Uint8Array(n);
  const q = new Int32Array(n);
  let qHead = 0, qTail = 0;

  const maxChannel = (idx) => {
    const o = idx * 4;
    return Math.max(out[o], out[o + 1], out[o + 2]);
  };

  const trySeed = (idx) => {
    if (ext[idx]) return;
    if (maxChannel(idx) <= 28) {
      ext[idx] = 1;
      q[qTail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x);
    trySeed((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    trySeed(y * w);
    trySeed(y * w + (w - 1));
  }

  while (qHead < qTail) {
    const cur = q[qHead++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    if (cx > 0) trySeed(cur - 1);
    if (cx < w - 1) trySeed(cur + 1);
    if (cy > 0) trySeed(cur - w);
    if (cy < h - 1) trySeed(cur + w);
  }

  // Also punch tiny true-black canopy porosity holes (`maxC <= 11`) so sunlight filters naturally through branches
  for (let i = 0; i < n; i++) {
    if (!ext[i] && maxChannel(i) <= 11) ext[i] = 1;
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const o = i * 4;
      if (ext[i]) {
        out[o + 3] = 0;
        continue;
      }
      // Check if adjacent to exterior transparent background -> soft anti-aliased silhouette feather
      const nearBg =
        (x > 0 && ext[i - 1]) ||
        (x < w - 1 && ext[i + 1]) ||
        (y > 0 && ext[i - w]) ||
        (y < h - 1 && ext[i + w]);
      if (nearBg) {
        const mc = maxChannel(i);
        out[o + 3] = Math.round(clamp(smoothstep(14, 46, mc), 0.18, 1.0) * 255);
      } else {
        out[o + 3] = 255;
      }
    }
  }
  return out;
}

function buildNormalFromRGBA(data, w, h, strength = 2.0) {
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    lum[i] = (0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]) / 255;
  }
  const out = Buffer.alloc(w * h * 3);
  const at = (x, y) => lum[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = at(x - 1, y - 1), t = at(x, y - 1), tr = at(x + 1, y - 1);
      const l = at(x - 1, y), r = at(x + 1, y);
      const bl = at(x - 1, y + 1), b = at(x, y + 1), br = at(x + 1, y + 1);
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nx = -dx, ny = dy, nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const o = (y * w + x) * 3;
      out[o] = clamp(Math.round((nx * inv * 0.5 + 0.5) * 255), 0, 255);
      out[o + 1] = clamp(Math.round((ny * inv * 0.5 + 0.5) * 255), 0, 255);
      out[o + 2] = clamp(Math.round((nz * inv * 0.5 + 0.5) * 255), 0, 255);
    }
  }
  return out;
}

async function main() {
  console.log('Baking v33/v34 Nano Banana botanical cutouts & interior PBR maps...');

  // 1. Foliage 2x2 RGBA sprites
  const folJobs = [
    ['tree_impostor_camphor', 0, 0, 512, 512],
    ['cypress_spray', 1, 0, 512, 512],
    ['palm_frond', 0, 1, 384, 512],
    ['tree_impostor_metasequoia', 1, 1, 512, 512],
  ];
  for (const [name, c, r, w, h] of folJobs) {
    const { data } = await extractCell(FOLIAGE_SRC, 2, 2, c, r, w, h, 0.015);
    const rgba = knockoutBlackStudioAlpha(data, w, h);
    let opaqueCount = 0;
    for (let i = 0; i < w * h; i++) if (rgba[i * 4 + 3] > 128) opaqueCount++;
    const cov = ((opaqueCount / (w * h)) * 100).toFixed(1);
    await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
      .webp({ quality: 86, alphaQuality: 92 })
      .toFile(path.join(OUT_DIR, `${name}.webp`));
    console.log(`  [Foliage] ${name}.webp (${w}x${h}) | opaque coverage: ${cov}%`);
  }

  // 2. Interior 3x2 PBR & vista maps
  const intJobs = [
    ['int_bookshelf', 0, 0, true, 2.4],
    ['int_window_vista', 1, 0, false, 0],
    ['int_canteen_menu', 2, 0, false, 0],
    ['int_acoustic_wood', 0, 1, true, 2.3],
    ['int_terrazzo', 1, 1, true, 1.5],
    ['int_dorm_door', 2, 1, true, 2.1],
  ];
  for (const [name, c, r, withNorm, normStr] of intJobs) {
    const { data, info } = await extractCell(INTERIOR_SRC, 3, 2, c, r, 512, 512, 0.02);
    const suffix = withNorm ? '_diff' : '';
    await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
      .removeAlpha()
      .webp({ quality: 85 })
      .toFile(path.join(OUT_DIR, `${name}${suffix}.webp`));
    if (withNorm) {
      const norm = buildNormalFromRGBA(data, info.width, info.height, normStr);
      await sharp(norm, { raw: { width: info.width, height: info.height, channels: 3 } })
        .webp({ quality: 80 })
        .toFile(path.join(OUT_DIR, `${name}_norm.webp`));
    }
  }

  const files = fs.readdirSync(OUT_DIR).sort();
  let total = 0;
  for (const f of files) total += fs.statSync(path.join(OUT_DIR, f)).size;
  console.log(`Done: ${files.length} files in public/pbr/v33 | Total: ${(total / 1024).toFixed(1)} KB`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
