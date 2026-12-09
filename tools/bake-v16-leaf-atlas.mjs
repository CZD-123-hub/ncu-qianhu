import path from 'node:path';
import sharp from 'sharp';

const SRC_DIR = path.resolve('ref/ph_cache/island_tree_02/textures');
const OUT_DIR = path.resolve('public/pbr/tex');
const S = 512;

// Read real Poly Haven DSLR-photographed leaf albedo + normal pixels (resized to 512x512 RGB)
const diffRaw = await sharp(path.join(SRC_DIR, 'island_tree_02_leaves_diff_1k.jpg')).resize(S, S).removeAlpha().raw().toBuffer();
const normRaw = await sharp(path.join(SRC_DIR, 'island_tree_02_leaves_nor_gl_1k.jpg')).resize(S, S).removeAlpha().raw().toBuffer();

// Build a crisp multi-branch RGBA photographic foliage mask (dense layered pointed leaves + forked woody twigs)
function buildBotanicalAtlas(isGinkgo = false) {
  let seed = isGinkgo ? 882193 : 314159;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const diffOut = Buffer.alloc(S * S * 4, 0);
  const normOut = Buffer.alloc(S * S * 4, 0);
  // Fill default flat normal RGB = (128,128,255), alpha = 255
  for (let i = 0; i < S * S; i++) {
    normOut[i * 4] = 128;
    normOut[i * 4 + 1] = 128;
    normOut[i * 4 + 2] = 255;
    normOut[i * 4 + 3] = 255;
  }

  const drawTwig = (x0, y0, x1, y1, w) => {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.4);
    for (let i = 0; i <= steps; i++) {
      const t = i / Math.max(1, steps);
      const px = Math.round(x0 + (x1 - x0) * t);
      const py = Math.round(y0 + (y1 - y0) * t);
      const r = Math.max(1, Math.round(w * (1 - t * 0.45)));
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy > r * r) continue;
          const x = px + dx, y = py + dy;
          if (x < 0 || x >= S || y < 0 || y >= S) continue;
          const idx = (y * S + x) * 4;
          diffOut[idx] = 52;
          diffOut[idx + 1] = 40;
          diffOut[idx + 2] = 28;
          diffOut[idx + 3] = 255;
        }
      }
    }
  };

  // Radiating natural woody twig network
  const nodes = [{ x: S / 2, y: S / 2, r: 58 }];
  for (let b = 0; b < 8; b++) {
    const ang = (b / 8) * Math.PI * 2 + (rnd() - 0.5) * 0.32;
    const len = 138 + rnd() * 58;
    const mx = S / 2 + Math.cos(ang + 0.1) * len * 0.52;
    const my = S / 2 + Math.sin(ang + 0.1) * len * 0.52;
    const tx = S / 2 + Math.cos(ang) * len;
    const ty = S / 2 + Math.sin(ang) * len;
    drawTwig(S / 2, S / 2, mx, my, 3.2);
    drawTwig(mx, my, tx, ty, 2.0);
    nodes.push({ x: mx, y: my, r: 58 }, { x: tx, y: ty, r: 56 });
  }

  // Stamp crisp photographic leaves using real DSLR texture & normal patches!
  const stampLeaf = (cx, cy, ang, len, wid, shade, tintR, tintG, tintB, uOff, vOff) => {
    const c = Math.cos(ang), s = Math.sin(ang);
    const bound = Math.ceil(Math.max(len, wid) * 0.65) + 2;
    const x0 = Math.max(2, Math.floor(cx - bound));
    const x1 = Math.min(S - 3, Math.ceil(cx + bound));
    const y0 = Math.max(2, Math.floor(cy - bound));
    const y1 = Math.min(S - 3, Math.ceil(cy + bound));
    const invLen = 2.0 / len;
    const invWid = 1.0 / wid;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx, dy = y - cy;
        const lx = (dx * c + dy * s) * invLen;  // -1..+1 along leaf length
        const ly = (-dx * s + dy * c) * invWid; // -1..+1 across width
        let inside = false;
        if (isGinkgo) {
          // Authentic notched fan-shaped Ginkgo biloba silhouette
          const u = (lx + 1) * 0.5; // 0..1 from petiole to fan edge
          if (u >= 0 && u <= 1) {
            const halfW = u * 0.95 + 0.08;
            const notch = u > 0.78 && Math.abs(ly) < 0.16 * (u - 0.78) * 5.0;
            if (Math.abs(ly) <= halfW && !notch) inside = true;
          }
        } else {
          // Pointed lanceolate subtropical Camphor leaf silhouette
          if (Math.abs(lx) <= 1.0) {
            const halfW = (1.0 - lx * lx) * (1.0 - 0.12 * lx);
            if (Math.abs(ly) <= halfW) inside = true;
          }
        }
        if (!inside) continue;
        // Sample real DSLR leaf pixel + normal with randomized tile offset for rich organic cellular detail!
        const sx = (Math.abs(Math.floor(x * 1.6 + uOff)) % S);
        const sy = (Math.abs(Math.floor(y * 1.6 + vOff)) % S);
        const sIdx = (sy * S + sx) * 3;
        const dIdx = (y * S + x) * 4;
        // Subtle midrib lightening + edge depth
        const vein = Math.abs(ly) < 0.08 ? 1.10 : 1.0;
        const r = Math.min(255, Math.round(diffRaw[sIdx] * shade * tintR * vein));
        const g = Math.min(255, Math.round(diffRaw[sIdx + 1] * shade * tintG * vein));
        const b = Math.min(255, Math.round(diffRaw[sIdx + 2] * shade * tintB * vein));
        diffOut[dIdx] = r;
        diffOut[dIdx + 1] = g;
        diffOut[dIdx + 2] = b;
        diffOut[dIdx + 3] = 255;
        // Write real photographed botanical leaf normal!
        normOut[dIdx] = normRaw[sIdx];
        normOut[dIdx + 1] = normRaw[sIdx + 1];
        normOut[dIdx + 2] = normRaw[sIdx + 2];
        normOut[dIdx + 3] = 255;
      }
    }
  };

  // 3 depth passes: deep inner shaded leaves -> lush mid-canopy DSLR greens -> sunlit crisp outer tips!
  for (let pass = 0; pass < 3; pass++) {
    for (const node of nodes) {
      const count = pass === 0 ? 24 : pass === 1 ? 18 : 12;
      for (let i = 0; i < count; i++) {
        const rad = Math.pow(rnd(), 0.72) * node.r;
        const th = rnd() * Math.PI * 2;
        const lx = node.x + Math.cos(th) * rad;
        const ly = node.y + Math.sin(th) * rad;
        if (lx < 16 || lx > S - 16 || ly < 16 || ly > S - 16) continue;
        const ang = Math.atan2(ly - S / 2, lx - S / 2) + (rnd() - 0.5) * 1.2;
        const shade = (pass === 0 ? 0.52 : pass === 1 ? 0.82 : 1.12) + (rad / node.r) * 0.18 + (rnd() - 0.5) * 0.14;
        const uOff = rnd() * 512, vOff = rnd() * 512;
        if (isGinkgo) {
          // Warm autumn golden-amber Ginkgo tint over real DSLR leaf veins!
          const len = (pass === 0 ? 24 : pass === 1 ? 20 : 16) + rnd() * 8;
          const wid = len * 0.62;
          stampLeaf(lx, ly, ang, len, wid, shade, 1.48, 1.24, 0.36, uOff, vOff);
        } else {
          // Deep lush subtropical Jiangnan Camphor emerald-olive green (NEVER bleached pale white-green!)
          const len = (pass === 0 ? 28 : pass === 1 ? 22 : 17) + rnd() * 10;
          const wid = len * 0.34;
          stampLeaf(lx, ly, ang, len, wid, shade, 0.78 + rnd() * 0.14, 0.96 + rnd() * 0.12, 0.62 + rnd() * 0.12, uOff, vOff);
        }
      }
    }
  }
  return { diffOut, normOut };
}

const camphor = buildBotanicalAtlas(false);
await sharp(camphor.diffOut, { raw: { width: S, height: S, channels: 4 } }).webp({ quality: 88, alphaQuality: 96 }).toFile(path.join(OUT_DIR, 'camphor_cluster_diff.webp'));
await sharp(camphor.normOut, { raw: { width: S, height: S, channels: 4 } }).webp({ quality: 86 }).toFile(path.join(OUT_DIR, 'camphor_cluster_norm.webp'));

const ginkgo = buildBotanicalAtlas(true);
await sharp(ginkgo.diffOut, { raw: { width: S, height: S, channels: 4 } }).webp({ quality: 88, alphaQuality: 96 }).toFile(path.join(OUT_DIR, 'ginkgo_cluster_diff.webp'));

console.log('OK baked real DSLR botanical leaf cluster PBR atlases -> public/pbr/tex/{camphor_cluster_diff,camphor_cluster_norm,ginkgo_cluster_diff}.webp');
