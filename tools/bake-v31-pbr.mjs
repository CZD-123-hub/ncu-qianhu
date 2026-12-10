import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const BRAIN_DIR = 'C:/Users/ZDCHEN/.gemini/antigravity/brain/7ab52a48-7830-4556-b5c8-4114027e10f2';
const OUT_DIR = path.resolve(process.cwd(), 'public/pbr/v31');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SRC = {
  cladding: path.join(BRAIN_DIR, 'ncu_cladding_v31_v2_1796889622464.jpg'),
  paving: path.join(BRAIN_DIR, 'ncu_paving_v31_1796889652618.jpg'),
  teaching: path.join(BRAIN_DIR, 'ncu_facade_teaching_v31_1796889565438.jpg'),
  humDorm: path.join(BRAIN_DIR, 'ncu_facade_humanities_dorm_v31_1796889589367.jpg'),
  curtain: path.join(BRAIN_DIR, 'ncu_curtain_wall_v31_1796889589992.jpg'),
  heritage: path.join(BRAIN_DIR, 'ncu_pavilion_bridge_v31_edit_1796889647632.jpg'),
  lobbies: path.join(BRAIN_DIR, 'ncu_lobbies_v31_1796889614763.jpg'),
  details: path.join(BRAIN_DIR, 'ncu_details_v31_1796889603116.jpg'),
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const hash2 = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

async function extractCellBuffer(filePath, cols, rows, col, row, outW, outH, insetFrac = 0.018) {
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
      const nx = -dx;
      const ny = dy; // OpenGL tangent-space +Y up
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      const o = (y * w + x) * 3;
      out[o] = clamp(Math.round((nx * invLen * 0.5 + 0.5) * 255), 0, 255);
      out[o + 1] = clamp(Math.round((ny * invLen * 0.5 + 0.5) * 255), 0, 255);
      out[o + 2] = clamp(Math.round((nz * invLen * 0.5 + 0.5) * 255), 0, 255);
    }
  }
  return out;
}

function buildSurfaceRoughnessFromRGBA(data, w, h, { base = 0.78, contrast = 0.22, invert = false } = {}) {
  const out = Buffer.alloc(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    const lum = (0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]) / 255;
    const v = invert ? (1 - lum) : lum;
    const r = clamp(base + (0.5 - v) * contrast, 0.08, 0.98);
    out[i] = Math.round(r * 255);
  }
  return out;
}

function buildFacadePbrMaps(data, w, h, {
  cols = 6,
  rows = 4,
  glassMaxLum = 0.48,
  glassMinCool = -0.02,
  allGlass = false,
  wallRough = 0.86,
  glassRough = 0.11,
  glassMetal = 0.52,
  litRatio = 0.42,
} = {}) {
  const rough = Buffer.alloc(w * h);
  const metal = Buffer.alloc(w * h);
  const emissive = Buffer.alloc(w * h * 3);

  for (let y = 0; y < h; y++) {
    const rowIdx = Math.floor((y / h) * rows);
    for (let x = 0; x < w; x++) {
      const colIdx = Math.floor((x / w) * cols);
      const idx = y * w + x;
      const o = idx * 4;
      const r = data[o] / 255;
      const g = data[o + 1] / 255;
      const b = data[o + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const cool = b - r;

      let glassMask;
      if (allGlass) {
        // Curtain wall: mullions are lighter/neutral, vision glass is darker cool blue/navy
        const mullionMask = smoothstep(0.58, 0.72, lum) * (1 - smoothstep(0.06, 0.16, cool));
        glassMask = 1 - mullionMask;
      } else {
        const darkScore = 1 - smoothstep(glassMaxLum - 0.12, glassMaxLum + 0.08, lum);
        const coolScore = smoothstep(glassMinCool - 0.06, glassMinCool + 0.07, cool);
        glassMask = darkScore * (0.45 + 0.55 * coolScore);
      }

      const rf = clamp(wallRough * (1 - glassMask) + glassRough * glassMask + (0.5 - lum) * 0.08 * (1 - glassMask), 0.05, 0.96);
      const mf = clamp(0.03 * (1 - glassMask) + glassMetal * glassMask, 0.0, 0.85);
      rough[idx] = Math.round(rf * 255);
      metal[idx] = Math.round(mf * 255);

      // Room-coherent night lighting strictly inside detected glass panes!
      const cellRnd = hash2(colIdx + 3.1, rowIdx + 7.4);
      const warmRnd = hash2(colIdx + 19.7, rowIdx + 2.3);
      const isLit = cellRnd < litRatio && glassMask > 0.35;
      const eo = idx * 3;
      if (isLit) {
        // Soft vertical falloff inside room + subtle blind texture modulation
        const localY = ((y / h) * rows) % 1;
        const glow = glassMask * (0.65 + 0.35 * (1 - localY)) * (0.62 + 0.38 * lum);
        const isWarm = warmRnd > 0.28;
        emissive[eo] = clamp(Math.round((isWarm ? 255 : 210) * glow), 0, 255);
        emissive[eo + 1] = clamp(Math.round((isWarm ? 208 : 226) * glow), 0, 255);
        emissive[eo + 2] = clamp(Math.round((isWarm ? 132 : 250) * glow), 0, 255);
      } else {
        emissive[eo] = 0;
        emissive[eo + 1] = 0;
        emissive[eo + 2] = 0;
      }
    }
  }
  return { rough, metal, emissive };
}

async function saveSurfacePbr(name, raw, w, h, { normStrength = 2.0, roughOpts = {}, diffQuality = 84 } = {}) {
  await sharp(raw, { raw: { width: w, height: h, channels: 4 } })
    .removeAlpha()
    .webp({ quality: diffQuality })
    .toFile(path.join(OUT_DIR, `${name}_diff.webp`));

  const norm = buildNormalFromRGBA(raw, w, h, normStrength);
  await sharp(norm, { raw: { width: w, height: h, channels: 3 } })
    .webp({ quality: 82 })
    .toFile(path.join(OUT_DIR, `${name}_norm.webp`));

  const rough = buildSurfaceRoughnessFromRGBA(raw, w, h, roughOpts);
  await sharp(rough, { raw: { width: w, height: h, channels: 1 } })
    .webp({ quality: 78 })
    .toFile(path.join(OUT_DIR, `${name}_rough.webp`));
}

async function saveFacadePbr(name, raw, w, h, opts = {}) {
  await sharp(raw, { raw: { width: w, height: h, channels: 4 } })
    .removeAlpha()
    .webp({ quality: 84 })
    .toFile(path.join(OUT_DIR, `${name}_diff.webp`));

  const norm = buildNormalFromRGBA(raw, w, h, opts.normStrength || 2.1);
  await sharp(norm, { raw: { width: w, height: h, channels: 3 } })
    .webp({ quality: 80 })
    .toFile(path.join(OUT_DIR, `${name}_norm.webp`));

  const { rough, metal, emissive } = buildFacadePbrMaps(raw, w, h, opts);
  await sharp(rough, { raw: { width: w, height: h, channels: 1 } })
    .webp({ quality: 76 })
    .toFile(path.join(OUT_DIR, `${name}_rough.webp`));
  await sharp(metal, { raw: { width: w, height: h, channels: 1 } })
    .webp({ quality: 74 })
    .toFile(path.join(OUT_DIR, `${name}_metal.webp`));
  await sharp(emissive, { raw: { width: w, height: h, channels: 3 } })
    .webp({ quality: 78 })
    .toFile(path.join(OUT_DIR, `${name}_emissive.webp`));
}

async function main() {
  console.log('Baking v31 Nano Banana PBR texture library into', OUT_DIR);

  // 1. Cladding 2x2 (512x512 per material)
  const clJobs = [
    ['gate_limestone', 0, 0, { normStrength: 1.85, roughOpts: { base: 0.72, contrast: 0.20 } }],
    ['gym_zinc_rib', 1, 0, { normStrength: 2.25, roughOpts: { base: 0.42, contrast: 0.24 } }],
    ['motto_granite', 0, 1, { normStrength: 2.15, roughOpts: { base: 0.68, contrast: 0.24 } }],
    ['terracotta_tile', 1, 1, { normStrength: 2.35, roughOpts: { base: 0.78, contrast: 0.22 } }],
  ];
  for (const [name, c, r, opts] of clJobs) {
    const { data, info } = await extractCellBuffer(SRC.cladding, 2, 2, c, r, 512, 512, 0.02);
    await saveSurfacePbr(name, data, info.width, info.height, opts);
  }

  // 2. Paving 2x2 (512x512 per material)
  const pvJobs = [
    ['plaza_granite', 0, 0, { normStrength: 2.35, roughOpts: { base: 0.74, contrast: 0.26 } }],
    ['red_granite_paver', 1, 0, { normStrength: 1.95, roughOpts: { base: 0.56, contrast: 0.24 } }],
    ['stadium_brick', 0, 1, { normStrength: 2.65, roughOpts: { base: 0.80, contrast: 0.24 } }],
    ['boardwalk_wood', 1, 1, { normStrength: 2.45, roughOpts: { base: 0.76, contrast: 0.26 } }],
  ];
  for (const [name, c, r, opts] of pvJobs) {
    const { data, info } = await extractCellBuffer(SRC.paving, 2, 2, c, r, 512, 512, 0.02);
    await saveSurfacePbr(name, data, info.width, info.height, opts);
  }

  // 3. Heritage Runxi Pavilion & Bridge 2x2 (512x512 per material)
  const hrJobs = [
    ['marble_relief', 0, 0, { normStrength: 3.1, roughOpts: { base: 0.66, contrast: 0.22 } }],
    ['pavilion_beam', 1, 0, { normStrength: 1.9, roughOpts: { base: 0.54, contrast: 0.22 } }],
    ['barrel_tiles', 0, 1, { normStrength: 3.2, roughOpts: { base: 0.68, contrast: 0.28 } }],
    ['lake_wall', 1, 1, { normStrength: 2.8, roughOpts: { base: 0.82, contrast: 0.26 } }],
  ];
  for (const [name, c, r, opts] of hrJobs) {
    const { data, info } = await extractCellBuffer(SRC.heritage, 2, 2, c, r, 512, 512, 0.02);
    await saveSurfacePbr(name, data, info.width, info.height, opts);
  }

  // 4. Campus Details 3x2 (crest, PVC membrane, canteen facade, concrete, dorm lobby, asphalt)
  {
    const { data, info } = await extractCellBuffer(SRC.details, 3, 2, 0, 0, 512, 512, 0.025);
    await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
      .removeAlpha()
      .webp({ quality: 88 })
      .toFile(path.join(OUT_DIR, 'motto_crest.webp'));
  }
  {
    const { data, info } = await extractCellBuffer(SRC.details, 3, 2, 1, 0, 512, 512, 0.02);
    await saveSurfacePbr('pvc_membrane', data, info.width, info.height, { normStrength: 1.25, roughOpts: { base: 0.58, contrast: 0.16 } });
  }
  {
    const { data, info } = await extractCellBuffer(SRC.details, 3, 2, 2, 0, 512, 512, 0.02);
    await saveFacadePbr('facade_canteen', data, info.width, info.height, { cols: 4, rows: 2, glassMaxLum: 0.46, wallRough: 0.78, glassRough: 0.10, litRatio: 0.55 });
  }
  {
    const { data, info } = await extractCellBuffer(SRC.details, 3, 2, 0, 1, 512, 512, 0.02);
    await saveSurfacePbr('cast_concrete', data, info.width, info.height, { normStrength: 1.75, roughOpts: { base: 0.84, contrast: 0.18 } });
  }
  {
    // Dorm lobby (resized cleanly to 2:1 768x384 to match all lobby parallax backwalls!)
    const { data, info } = await extractCellBuffer(SRC.details, 3, 2, 1, 1, 768, 384, 0.025);
    await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
      .removeAlpha()
      .webp({ quality: 84 })
      .toFile(path.join(OUT_DIR, 'lobby_dorm.webp'));
  }
  {
    const { data, info } = await extractCellBuffer(SRC.details, 3, 2, 2, 1, 512, 512, 0.02);
    await saveSurfacePbr('campus_asphalt', data, info.width, info.height, { normStrength: 2.2, roughOpts: { base: 0.86, contrast: 0.18 } });
  }

  // 5. Full Elevation Building Facade PBR Sets (768x768)
  {
    const { data, info } = await extractCellBuffer(SRC.teaching, 1, 1, 0, 0, 768, 768, 0.004);
    await saveFacadePbr('facade_teaching', data, info.width, info.height, {
      cols: 6, rows: 4, glassMaxLum: 0.46, glassMinCool: -0.01, wallRough: 0.84, glassRough: 0.09, glassMetal: 0.55, litRatio: 0.42, normStrength: 2.2,
    });
  }
  {
    const { data, info } = await extractCellBuffer(SRC.humDorm, 2, 1, 0, 0, 768, 768, 0.018);
    await saveFacadePbr('facade_humanities', data, info.width, info.height, {
      cols: 4, rows: 4, glassMaxLum: 0.36, glassMinCool: 0.01, wallRough: 0.86, glassRough: 0.09, glassMetal: 0.52, litRatio: 0.38, normStrength: 2.3,
    });
  }
  {
    const { data, info } = await extractCellBuffer(SRC.humDorm, 2, 1, 1, 0, 768, 768, 0.018);
    await saveFacadePbr('facade_dorm', data, info.width, info.height, {
      cols: 4, rows: 4, glassMaxLum: 0.50, glassMinCool: -0.01, wallRough: 0.86, glassRough: 0.12, glassMetal: 0.44, litRatio: 0.48, normStrength: 2.15,
    });
  }
  {
    const { data, info } = await extractCellBuffer(SRC.curtain, 1, 1, 0, 0, 768, 768, 0.004);
    await saveFacadePbr('facade_curtain', data, info.width, info.height, {
      cols: 6, rows: 4, allGlass: true, wallRough: 0.32, glassRough: 0.06, glassMetal: 0.68, litRatio: 0.46, normStrength: 1.9,
    });
  }

  // 6. Photoreal Entrance Lobbies 2x2 (768x384 2:1 each)
  const lobbyJobs = [
    ['lobby_library', 0, 0],
    ['lobby_teaching', 1, 0],
    ['lobby_canteen', 0, 1],
    ['lobby_gym', 1, 1],
  ];
  for (const [name, c, r] of lobbyJobs) {
    const { data, info } = await extractCellBuffer(SRC.lobbies, 2, 2, c, r, 768, 384, 0.02);
    await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
      .removeAlpha()
      .webp({ quality: 84 })
      .toFile(path.join(OUT_DIR, `${name}.webp`));
  }

  // Report total footprint
  const files = fs.readdirSync(OUT_DIR).sort();
  let totalBytes = 0;
  let maxFile = { name: '', bytes: 0 };
  for (const f of files) {
    const b = fs.statSync(path.join(OUT_DIR, f)).size;
    totalBytes += b;
    if (b > maxFile.bytes) maxFile = { name: f, bytes: b };
  }
  console.log(`Baked ${files.length} WebP PBR files | Total: ${(totalBytes / 1048576).toFixed(2)} MB | Largest: ${maxFile.name} (${(maxFile.bytes / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
