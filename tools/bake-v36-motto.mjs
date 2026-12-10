import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const BRAIN_DIR = 'C:/Users/ZDCHEN/.gemini/antigravity/brain/7ab52a48-7830-4556-b5c8-4114027e10f2';
const V31_DIR = path.resolve(process.cwd(), 'public/pbr/v31');
const V36_DIR = path.resolve(process.cwd(), 'public/pbr/v36');
fs.mkdirSync(V31_DIR, { recursive: true });
fs.mkdirSync(V36_DIR, { recursive: true });

const FOLIAGE_SRC = path.join(BRAIN_DIR, 'ncu_foliage_v33_1796902070420.jpg');
const CLADDING_SRC = path.join(BRAIN_DIR, 'ncu_cladding_v31_v2_1796889622464.jpg');
const PAVING_SRC = path.join(BRAIN_DIR, 'ncu_paving_v31_1796889652618.jpg');

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

async function extractRectFrac(filePath, fx, fy, fw, fh, outW, outH) {
  const meta = await sharp(filePath).metadata();
  const left = clamp(Math.round(meta.width * fx), 0, meta.width - 4);
  const top = clamp(Math.round(meta.height * fy), 0, meta.height - 4);
  const width = clamp(Math.round(meta.width * fw), 4, meta.width - left);
  const height = clamp(Math.round(meta.height * fh), 4, meta.height - top);
  return sharp(filePath)
    .extract({ left, top, width, height })
    .resize(outW, outH, { fit: 'fill', kernel: 'lanczos3' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
}

/**
 * Make any raw RGBA tile 100% seamless toroidally (zero mirror kaleidoscope, zero border seams!)
 * by blending the tile with a (W/2, H/2)-shifted copy weighted by smooth cosine windowing.
 */
function makeToroidalSeamless(rgba, w, h) {
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const wy = 0.5 - 0.5 * Math.cos((2 * Math.PI * y) / h); // 0 at edges, 1 at center
    for (let x = 0; x < w; x++) {
      const wx = 0.5 - 0.5 * Math.cos((2 * Math.PI * x) / w);
      const wCenter = wx * wy;
      // Blend 4 toroidal phase shifts with smooth partition-of-unity weights!
      const w00 = wx * wy;
      const w10 = (1 - wx) * wy;
      const w01 = wx * (1 - wy);
      const w11 = (1 - wx) * (1 - wy);

      const xShift = (x + (w >> 1)) % w;
      const yShift = (y + (h >> 1)) % h;

      const o00 = (y * w + x) * 4;
      const o10 = (y * w + xShift) * 4;
      const o01 = (yShift * w + x) * 4;
      const o11 = (yShift * w + xShift) * 4;

      for (let c = 0; c < 3; c++) {
        out[o00 + c] = clamp(
          Math.round(rgba[o00 + c] * w00 + rgba[o10 + c] * w10 + rgba[o01 + c] * w01 + rgba[o11 + c] * w11),
          0,
          255,
        );
      }
      out[o00 + 3] = 255;
      void wCenter;
    }
  }
  return out;
}

function buildNormalFromHeight(heightArr, w, h, strength = 2.2, wrap = true) {
  const out = Buffer.alloc(w * h * 3);
  const at = (x, y) => {
    const xx = wrap ? ((x % w) + w) % w : clamp(x, 0, w - 1);
    const yy = wrap ? ((y % h) + h) % h : clamp(y, 0, h - 1);
    return heightArr[yy * w + xx];
  };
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

/**
 * 1. Authentic Nanchang University Blue-and-White Porcelain Circular Crest Medallion (1024x1024)
 * - Joint-free porcelain mineral grain from single Nano Banana limestone slab interior
 * - Deterministic per-glyph polar transforms for curved "南 昌 大 学" (top arc) & "NANCHANG UNIVERSITY" (bottom arc)
 * - Nano Banana Camphor Tree (香樟树) sculpted royal-navy relief + "1921" beneath roots
 */
async function bakeMottoCrest() {
  const S = 1024;
  const half = S * 0.5;

  // Extract Nano Banana Camphor Tree (cell 0,0)
  const { data: treeRaw } = await extractRectFrac(FOLIAGE_SRC, 0.015, 0.015, 0.47, 0.47, 540, 540);
  // Extract a SINGLE joint-free limestone slab interior from CLADDING_SRC (0,0 -> 4x4 grid -> slab (1,1) is [0.135..0.24, 0.135..0.24])
  const { data: pureSlabRaw } = await extractRectFrac(CLADDING_SRC, 0.136, 0.136, 0.104, 0.104, 512, 512);
  const porcelainGrain = makeToroidalSeamless(pureSlabRaw, 512, 512);

  // Build explicit polar-positioned characters so librsvg renders 100% of curved Chinese & English glyphs crisply!
  const topChars = ['南', '昌', '大', '学'];
  const topAnglesDeg = [-45, -15, 15, 45]; // degrees from 12 o'clock (-Y)
  const rTopText = 398;
  let topCharsSvg = '';
  for (let i = 0; i < topChars.length; i++) {
    const deg = topAnglesDeg[i];
    const rad = (deg * Math.PI) / 180;
    const tx = (512 + Math.sin(rad) * rTopText).toFixed(2);
    const ty = (512 - Math.cos(rad) * rTopText).toFixed(2);
    topCharsSvg += `<g transform="translate(${tx},${ty}) rotate(${deg})"><text x="0" y="0" fill="#ffffff" font-family="STXingkai, STKaiti, KaiTi, serif" font-size="108" text-anchor="middle" dominant-baseline="central">${topChars[i]}</text></g>`;
  }

  // Bottom arc: "NANCHANG UNIVERSITY" reading left-to-right upright along bottom arc (angles from +68 deg on left down through 0 at 6 o'clock to -68 deg on right!)
  const botStr = 'NANCHANG UNIVERSITY';
  const rBotText = 402;
  const spanDeg = 130; // total arc span across bottom
  let botCharsSvg = '';
  for (let i = 0; i < botStr.length; i++) {
    const ch = botStr[i];
    if (ch === ' ') continue;
    const t = i / (botStr.length - 1) - 0.5; // -0.5 (left) .. +0.5 (right)
    // Angle measured from 6 o'clock (+Y): left is -t -> x = 512 + sin(a)*R, y = 512 + cos(a)*R, rotation = -a_deg
    const aDeg = t * spanDeg; // -65 (left, ~8:10) .. +65 (right, ~3:50)
    const aRad = (aDeg * Math.PI) / 180;
    const tx = (512 + Math.sin(aRad) * rBotText).toFixed(2);
    const ty = (512 + Math.cos(aRad) * rBotText).toFixed(2);
    const rotDeg = (-aDeg).toFixed(2);
    botCharsSvg += `<g transform="translate(${tx},${ty}) rotate(${rotDeg})"><text x="0" y="0" fill="#ffffff" font-family="Georgia, 'Times New Roman', serif" font-size="56" font-weight="bold" text-anchor="middle" dominant-baseline="central">${ch}</text></g>`;
  }

  const svgOverlay = `
  <svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 1024 1024">
    <!-- Outer thick navy border ring & inner concentric navy border ring -->
    <circle cx="512" cy="512" r="482" fill="none" stroke="#ffffff" stroke-width="22" />
    <circle cx="512" cy="512" r="314" fill="none" stroke="#ffffff" stroke-width="15" />
    <!-- Classic NCU horizontal separator dots at 9 o'clock & 3 o'clock -->
    <circle cx="114" cy="512" r="9" fill="#ffffff" />
    <circle cx="910" cy="512" r="9" fill="#ffffff" />
    ${topCharsSvg}
    ${botCharsSvg}
    <!-- Founding Year 1921 beneath Camphor Tree roots -->
    <text x="512" y="782" fill="#ffffff" font-family="Georgia, 'Times New Roman', serif" font-size="45" font-weight="bold" letter-spacing="5" text-anchor="middle">1921</text>
  </svg>`;

  const { data: svgMask } = await sharp(Buffer.from(svgOverlay))
    .resize(S, S)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const out = Buffer.alloc(S * S * 4);
  const heightMap = new Float32Array(S * S);

  const treeSize = 540;
  const treeLeft = Math.round(512 - treeSize * 0.5);
  const treeTop = Math.round(480 - treeSize * 0.5);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const o = i * 4;
      const dx = x - half;
      const dy = y - half;
      const dist = Math.hypot(dx, dy);

      if (dist > 506) {
        out[o] = 240; out[o + 1] = 243; out[o + 2] = 248; out[o + 3] = 0;
        heightMap[i] = 0;
        continue;
      }

      const go = ((y % 512) * 512 + (x % 512)) * 4;
      const sg = ((porcelainGrain[go] + porcelainGrain[go + 1] + porcelainGrain[go + 2]) / (3 * 255) - 0.80) * 0.09;
      const sunGrad = clamp((-dx * 0.65 - dy * 0.75) / 760, -0.04, 0.04);

      // Crisp satin ivory-white porcelain disc (#f2f5f9) — ZERO tile grid lines!
      let r = clamp((0.942 + sg + sunGrad) * 255, 218, 253);
      let g = clamp((0.954 + sg + sunGrad) * 255, 223, 254);
      let b = clamp((0.972 + sg + sunGrad * 0.8) * 255, 230, 255);
      let hVal = 0.25;

      // Outer slim silver-white metallic rim bevel (dist 493..506)
      if (dist >= 493) {
        const rimT = (dist - 493) / 13;
        const bevel = Math.sin(rimT * Math.PI);
        r = clamp(228 + bevel * 22 + sunGrad * 130, 198, 255);
        g = clamp(233 + bevel * 20 + sunGrad * 130, 204, 255);
        b = clamp(241 + bevel * 14 + sunGrad * 130, 212, 255);
        hVal = 0.56 + bevel * 0.34;
      }

      const svgAlpha = svgMask[o + 3] / 255;

      // Nano Banana Camphor Tree relief inside inner circle (dist < 294, y < 742)
      let treeMask = 0;
      let treeShade = 0;
      if (dist < 294 && y < 742) {
        const tx = x - treeLeft;
        const ty = y - treeTop;
        if (tx >= 0 && tx < treeSize && ty >= 0 && ty < treeSize) {
          const to = (ty * treeSize + tx) * 4;
          const tr = treeRaw[to], tg = treeRaw[to + 1], tb = treeRaw[to + 2];
          const maxC = Math.max(tr, tg, tb);
          const luma = (0.299 * tr + 0.587 * tg + 0.114 * tb) / 255;
          const edgeFade = 1 - smoothstep(274, 293, dist);
          const rootCutoff = 1 - smoothstep(720, 739, y);
          const rawPresence = smoothstep(26, 62, maxC);
          const boughPorosity = ty < 360 ? smoothstep(0.11, 0.23, luma) : 1.0;
          treeMask = clamp(rawPresence * boughPorosity * edgeFade * rootCutoff, 0, 1);
          treeShade = clamp((luma - 0.25) * 0.42, -0.08, 0.13);
        }
      }

      // Spreading root earth mound arc under trunk (y ~ 732, |dx| < 68)
      if (Math.abs(dy - 220) < 7 && Math.abs(dx) < 68) {
        const arch = 1 - (dx / 68) ** 2;
        const rootWave = smoothstep(0.2, 0.7, arch * (1 - Math.abs(dy - 220 - (1 - arch) * 4) / 5.5));
        treeMask = Math.max(treeMask, rootWave * 0.92);
      }

      const blueMask = clamp(Math.max(svgAlpha, treeMask), 0, 1);
      if (blueMask > 0.01) {
        const reliefBoost = treeMask > svgAlpha ? treeShade : sunGrad * 0.65;
        const br = clamp((0.084 + reliefBoost * 0.32 + sg * 0.30) * 255, 14, 56);
        const bg = clamp((0.188 + reliefBoost * 0.38 + sg * 0.30) * 255, 32, 88);
        const bb = clamp((0.402 + reliefBoost * 0.48 + sg * 0.30) * 255, 74, 146);
        r = r * (1 - blueMask) + br * blueMask;
        g = g * (1 - blueMask) + bg * blueMask;
        b = b * (1 - blueMask) + bb * blueMask;
        hVal = Math.max(hVal, 0.25 + blueMask * (0.50 + reliefBoost * 0.48));
      }

      out[o] = Math.round(r);
      out[o + 1] = Math.round(g);
      out[o + 2] = Math.round(b);
      out[o + 3] = Math.round(clamp((506.5 - dist) * 0.75, 0, 1) * 255);
      heightMap[i] = hVal;
    }
  }

  await sharp(out, { raw: { width: S, height: S, channels: 4 } })
    .webp({ quality: 92, alphaQuality: 95 })
    .toFile(path.join(V31_DIR, 'motto_crest.webp'));

  const norm = buildNormalFromHeight(heightMap, S, S, 3.2, false);
  await sharp(norm, { raw: { width: S, height: S, channels: 3 } })
    .webp({ quality: 86 })
    .toFile(path.join(V36_DIR, 'motto_crest_norm.webp'));

  console.log('  [Crest] Baked seamless 1024x1024 motto_crest.webp with curved 南昌大学 & NANCHANG UNIVERSITY');
}

/**
 * 2. Imperial Terracotta-Red Orthogonal Dry-Hung Granite Cladding (`public/pbr/v31/motto_granite_*.webp`)
 * - Joint-free mineral crystal grain extracted from inside a single Nano Banana red granite slab (`PAVING_SRC` 1,0 interior)
 *   + single dark granite slab (`CLADDING_SRC` 0,1 interior), made toroidally seamless -> ZERO ghost sub-grid!
 * - Clean orthogonal horizontal & vertical hairline dry-hung joints (`2x3` rectangular granite panels, subtle dark-burgundy seam!)
 */
async function bakeMottoRedGranite() {
  const S = 512;
  // Single slab interior of CLADDING_SRC (0,1 -> x: 0.135..0.24, y: 0.635..0.74)
  const { data: darkSlab } = await extractRectFrac(CLADDING_SRC, 0.135, 0.635, 0.105, 0.105, S, S);
  // Single slab interior of PAVING_SRC (1,0 -> x: 0.635..0.74, y: 0.135..0.24) — rich natural pink-red granite mineral speckles!
  const { data: redSlab } = await extractRectFrac(PAVING_SRC, 0.635, 0.135, 0.105, 0.105, S, S);

  const darkSeamless = makeToroidalSeamless(darkSlab, S, S);
  const redSeamless = makeToroidalSeamless(redSlab, S, S);

  const diff = Buffer.alloc(S * S * 3);
  const rough = Buffer.alloc(S * S);
  const heightArr = new Float32Array(S * S);

  const cols = 2;
  const rows = 3;
  const cw = S / cols;
  const rh = S / rows;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const o3 = i * 3;

      // Multi-scale real granite crystalline mineral speckle (high-freq + mid-freq offset)
      const oA = i * 4;
      const oB = (((y * 2 + 97) % S) * S + ((x * 2 + 61) % S)) * 4;
      const oC = (((y + 211) % S) * S + ((x + 149) % S)) * 4;

      const lumA = (0.35 * darkSeamless[oA] + 0.35 * darkSeamless[oA + 1] + 0.30 * darkSeamless[oA + 2]) / 255;
      const lumB = (0.45 * redSeamless[oB] + 0.30 * redSeamless[oB + 1] + 0.25 * redSeamless[oB + 2]) / 255;
      const lumC = (0.45 * redSeamless[oC] + 0.30 * redSeamless[oC + 1] + 0.25 * redSeamless[oC + 2]) / 255;
      const crystal = (lumA - 0.30) * 0.45 + (lumB - 0.56) * 0.70 + (lumC - 0.56) * 0.40;

      // Orthogonal aligned dry-hung rectangular granite slabs (matching real Motto Wall in `motto_ref_zoom.png`!)
      const colIdx = Math.floor(x / cw);
      const rowIdx = Math.floor(y / rh);
      const dxJoint = Math.min(x % cw, cw - (x % cw));
      const dyJoint = Math.min(y % rh, rh - (y % rh));

      // Subtle natural quarry slab-to-slab tonal variation (+/- 3.5%)
      const slabVar = (((rowIdx * 73 + colIdx * 197 + 19) % 53) / 53 - 0.5) * 0.055;
      // Faint outdoor rainwater weathering sheen
      const weather = Math.sin((x / S) * Math.PI * 4) * 0.014 - ((y % rh) / rh - 0.5) * 0.018;

      // Fine crisp 1.8px architectural dry-hung hairline seam (subtle dark terracotta-burgundy, NOT cartoon black!)
      const jointMask = Math.min(smoothstep(0.6, 2.2, dxJoint), smoothstep(0.6, 2.2, dyJoint));

      const mod = 1.0 + crystal * 0.58 + slabVar + weather;
      const rSlab = clamp(140 * mod, 68, 202);
      const gSlab = clamp(66 * mod, 28, 108);
      const bSlab = clamp(48 * mod, 18, 82);

      // Subtle recessed burgundy-brown joint (#4b2117 = 75, 33, 23)
      diff[o3] = Math.round(72 + (rSlab - 72) * jointMask);
      diff[o3 + 1] = Math.round(32 + (gSlab - 32) * jointMask);
      diff[o3 + 2] = Math.round(22 + (bSlab - 22) * jointMask);

      heightArr[i] = jointMask * (0.72 + crystal * 0.28);
      rough[i] = clamp(Math.round((0.55 - crystal * 0.20 + (1 - jointMask) * 0.28) * 255), 75, 238);
    }
  }

  const norm = buildNormalFromHeight(heightArr, S, S, 2.1, true);
  await sharp(diff, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 89 }).toFile(path.join(V31_DIR, 'motto_granite_diff.webp'));
  await sharp(norm, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 84 }).toFile(path.join(V31_DIR, 'motto_granite_norm.webp'));
  await sharp(rough, { raw: { width: S, height: S, channels: 1 } }).webp({ quality: 82 }).toFile(path.join(V31_DIR, 'motto_granite_rough.webp'));
  console.log('  [Granite] Baked seamless orthogonal dry-hung imperial red granite PBR set');
}

/**
 * 3. Bake Pale Beige Rusticated Curb + Seamless Toroidal Boxwood Hedge + Crimson Flowerbed (`public/pbr/v36/`)
 * - Uses center sunlit canopy of Nano Banana Camphor Tree (0,0: fx=0.14..0.34, fy=0.09..0.27 -> 100% sunlit dense leaves, 0% black!)
 *   processed with `makeToroidalSeamless` (ZERO mirror kaleidoscope!).
 */
async function bakeParterreSurfaces() {
  const S = 512;

  // 3A. Pale Warm-Beige Split-Face Rusticated Granite Curb (`motto_curb`)
  {
    const { data: pav } = await extractRectFrac(PAVING_SRC, 0.015, 0.015, 0.47, 0.47, S, S);
    const diff = Buffer.alloc(S * S * 3);
    const rough = Buffer.alloc(S * S);
    const hArr = new Float32Array(S * S);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        const o4 = i * 4;
        const o3 = i * 3;
        const r0 = pav[o4], g0 = pav[o4 + 1], b0 = pav[o4 + 2];
        const l = (0.299 * r0 + 0.587 * g0 + 0.114 * b0) / 255;
        const boost = 0.90 + l * 0.46;
        diff[o3] = clamp(Math.round(208 * boost * (0.95 + (r0 - g0) / 520)), 84, 246);
        diff[o3 + 1] = clamp(Math.round(196 * boost), 76, 238);
        diff[o3 + 2] = clamp(Math.round(166 * boost), 62, 214);
        hArr[i] = l;
        rough[i] = clamp(Math.round((0.86 - (l - 0.5) * 0.22) * 255), 140, 245);
      }
    }
    const norm = buildNormalFromHeight(hArr, S, S, 2.8, true);
    await sharp(diff, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 86 }).toFile(path.join(V36_DIR, 'motto_curb_diff.webp'));
    await sharp(norm, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 82 }).toFile(path.join(V36_DIR, 'motto_curb_norm.webp'));
    await sharp(rough, { raw: { width: S, height: S, channels: 1 } }).webp({ quality: 80 }).toFile(path.join(V36_DIR, 'motto_curb_rough.webp'));
  }

  // 3B & 3C. Pure Sunlit Dense Leaf Canopy from upper-center of Nano Banana Camphor Tree (0,0: fx=0.145..0.335, fy=0.085..0.245)
  const { data: rawCrown } = await extractRectFrac(FOLIAGE_SRC, 0.145, 0.085, 0.19, 0.16, S, S);
  const seamlessLeaves = makeToroidalSeamless(rawCrown, S, S);

  const hedgeDiff = Buffer.alloc(S * S * 3);
  const flowerDiff = Buffer.alloc(S * S * 3);
  const hedgeH = new Float32Array(S * S);
  const flowerH = new Float32Array(S * S);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const o3 = i * 3;
      const oA = i * 4;
      const oB = (((y * 2 + 137) % S) * S + ((x * 2 + 89) % S)) * 4;
      const oC = (((y * 3 + 53) % S) * S + ((x * 3 + 199) % S)) * 4;

      const lA = (0.25 * seamlessLeaves[oA] + 0.65 * seamlessLeaves[oA + 1] + 0.10 * seamlessLeaves[oA + 2]) / 255;
      const lB = (0.25 * seamlessLeaves[oB] + 0.65 * seamlessLeaves[oB + 1] + 0.10 * seamlessLeaves[oB + 2]) / 255;
      const lC = (0.25 * seamlessLeaves[oC] + 0.65 * seamlessLeaves[oC + 1] + 0.10 * seamlessLeaves[oC + 2]) / 255;

      // Multi-octave organic boxwood foliage clusters (zero kaleidoscope symmetry!)
      const leafVal = clamp(lA * 0.35 + lB * 0.40 + lC * 0.25, 0.10, 0.92);
      const t = smoothstep(0.18, 0.56, leafVal);

      // Sunlit manicured boxwood hedge (#3b6418 deep leaf pockets -> #88ae28 bright sunlit fresh yellow-green tips!)
      hedgeDiff[o3] = clamp(Math.round(48 + t * 94), 30, 172);
      hedgeDiff[o3 + 1] = clamp(Math.round(80 + t * 102), 54, 206);
      hedgeDiff[o3 + 2] = clamp(Math.round(20 + t * 24), 12, 62);
      hedgeH[i] = t;

      // Lush Crimson-Red Loropetalum & Scarlet Salvia Flowerbed (`motto_flowers`)
      // Dense blooming crimson-scarlet clusters covering ~68% of canopy over deep burgundy-green leaves!
      const petalVal = lB * 0.50 + lC * 0.35 + lA * 0.15;
      const bloom = smoothstep(0.23, 0.47, petalVal);
      const highlight = smoothstep(0.42, 0.62, lC);
      flowerDiff[o3] = clamp(Math.round(58 + bloom * 148 + highlight * 36), 42, 246);
      flowerDiff[o3 + 1] = clamp(Math.round(34 * (1 - bloom) + t * 26 * (1 - bloom) + bloom * (22 + highlight * 22)), 16, 78);
      flowerDiff[o3 + 2] = clamp(Math.round(20 + bloom * 18 + highlight * 14), 14, 62);
      flowerH[i] = bloom * 0.68 + highlight * 0.22 + t * 0.10;
    }
  }

  const hedgeNorm = buildNormalFromHeight(hedgeH, S, S, 2.4, true);
  const flowerNorm = buildNormalFromHeight(flowerH, S, S, 2.6, true);
  await sharp(hedgeDiff, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 87 }).toFile(path.join(V36_DIR, 'motto_hedge_diff.webp'));
  await sharp(hedgeNorm, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 82 }).toFile(path.join(V36_DIR, 'motto_hedge_norm.webp'));
  await sharp(flowerDiff, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 87 }).toFile(path.join(V36_DIR, 'motto_flowers_diff.webp'));
  await sharp(flowerNorm, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 82 }).toFile(path.join(V36_DIR, 'motto_flowers_norm.webp'));
  console.log('  [Parterre] Baked toroidal-seamless motto_curb, motto_hedge & motto_flowers PBR sets');
}

/**
 * 4. Smooth Satin 3D-Beveled 24k Forged-Gold Running-Script Calligraphy (`motto_chars.webp` + `_norm.webp`)
 * Zero scanline artifacts — smooth triangular ridge bevel + fine Nano Banana mineral satin sheen!
 */
async function bakeMottoCalligraphy() {
  const W = 1024, H = 512;
  const { data: slabRaw } = await extractRectFrac(CLADDING_SRC, 0.136, 0.136, 0.104, 0.104, 256, 256);
  const satinGrain = makeToroidalSeamless(slabRaw, 256, 256);

  const chars = [
    ['格', '物', '致', '新'],
    ['厚', '德', '泽', '人'],
  ];

  let textsSvg = '';
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const cx = c * 256 + 128;
      const cy = r * 256 + 140;
      textsSvg += `<text x="${cx}" y="${cy}" fill="#ffffff" font-family="STXingkai, STKaiti, KaiTi, serif" font-size="210" text-anchor="middle" dominant-baseline="central">${chars[r][c]}</text>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${textsSvg}</svg>`;

  const { data: maskRaw } = await sharp(Buffer.from(svg))
    .resize(W, H)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const alphaBuf = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) alphaBuf[i] = maskRaw[i * 4 + 3];

  const blur2 = await sharp(alphaBuf, { raw: { width: W, height: H, channels: 1 } }).blur(2.2).raw().toBuffer();
  const blur5 = await sharp(alphaBuf, { raw: { width: W, height: H, channels: 1 } }).blur(5.2).raw().toBuffer();
  const blur10 = await sharp(alphaBuf, { raw: { width: W, height: H, channels: 1 } }).blur(10.0).raw().toBuffer();

  const heightMap = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const a = alphaBuf[i] / 255;
    const ridge = a * 0.22 + (blur2[i] / 255) * 0.36 + (blur5[i] / 255) * 0.27 + (blur10[i] / 255) * 0.15;
    heightMap[i] = a > 0.02 ? clamp(ridge * 1.26, 0, 1) * smoothstep(0.02, 0.22, a) : 0;
  }

  const norm = buildNormalFromHeight(heightMap, W, H, 3.8, false);
  const out = Buffer.alloc(W * H * 4);

  const lx = -0.42, ly = 0.58, lz = 0.69;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const o4 = i * 4;
      const o3 = i * 3;
      const a = alphaBuf[i];
      if (a < 4) {
        out[o4] = 212; out[o4 + 1] = 166; out[o4 + 2] = 52; out[o4 + 3] = 0;
        continue;
      }
      const nx = (norm[o3] / 255) * 2 - 1;
      const ny = (norm[o3 + 1] / 255) * 2 - 1;
      const nz = (norm[o3 + 2] / 255) * 2 - 1;
      const ndotl = clamp(nx * lx + ny * ly + nz * lz, 0.18, 1.0);
      const spec = Math.pow(ndotl, 3.4) * 0.32;
      const go = ((y % 256) * 256 + (x % 256)) * 4;
      const micro = ((satinGrain[go] / 255) - 0.80) * 0.08;
      const shade = clamp(0.68 + ndotl * 0.42 + spec + micro, 0.56, 1.24);

      out[o4] = clamp(Math.round(238 * shade), 145, 255);
      out[o4 + 1] = clamp(Math.round(188 * shade), 106, 245);
      out[o4 + 2] = clamp(Math.round(58 * shade + spec * 92), 26, 172);
      out[o4 + 3] = a;
    }
  }

  await sharp(out, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 93, alphaQuality: 95 })
    .toFile(path.join(V36_DIR, 'motto_chars.webp'));
  await sharp(norm, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 86 })
    .toFile(path.join(V36_DIR, 'motto_chars_norm.webp'));
  console.log('  [Calligraphy] Baked smooth satin 3D-beveled 24k gold calligraphy atlas');
}

async function main() {
  console.log('Baking v36.1 NCU Motto Wall Photorealistic Assets...');
  await bakeMottoCrest();
  await bakeMottoRedGranite();
  await bakeParterreSurfaces();
  await bakeMottoCalligraphy();

  const v36Files = fs.readdirSync(V36_DIR).sort();
  let total = 0;
  for (const f of v36Files) total += fs.statSync(path.join(V36_DIR, f)).size;
  const crestSz = fs.statSync(path.join(V31_DIR, 'motto_crest.webp')).size;
  console.log(`Done! ${v36Files.length} files in public/pbr/v36 (${(total / 1024).toFixed(1)} KB) + motto_crest.webp (${(crestSz / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
