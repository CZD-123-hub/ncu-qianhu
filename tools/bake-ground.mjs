// Project ref/sat-z16.jpg (full extent backdrop) + ref/sat-z18.jpg (high-res campus core)
// into exact terrain UV bounds x=[-1800,1800], z=[-1900,1900] -> public/world/campus-ortho.webp
import sharp from 'sharp';
import { readFileSync, mkdirSync } from 'node:fs';
import { lon2px, lat2px, toLatLon } from './geo.mjs';

sharp.cache(false);
const X0 = -1800, X1 = 1800, Z0 = -1900, Z1 = 1900; // North = Z0, South = Z1
const OUT_W = 4096, OUT_H = 4096;

// Compute terrain corners in lat/lon
const nw = toLatLon(X0, Z0);
const se = toLatLon(X1, Z1);

async function extractAligned(satPath, meta, targetW, targetH) {
  const z = meta.zoom;
  const imgMeta = await sharp(satPath, { limitInputPixels: false }).metadata();
  const l = lon2px(nw.lon, z) - meta.x0 * 256;
  const r = lon2px(se.lon, z) - meta.x0 * 256;
  const t = lat2px(nw.lat, z) - meta.y0 * 256;
  const b = lat2px(se.lat, z) - meta.y0 * 256;

  // Overlap region inside the source image
  const sl = Math.max(0, Math.floor(l));
  const st = Math.max(0, Math.floor(t));
  const sr = Math.min(imgMeta.width, Math.ceil(r));
  const sb = Math.min(imgMeta.height, Math.ceil(b));
  if (sr <= sl || sb <= st) return null;

  const dl = Math.max(0, Math.min(targetW - 1, Math.round(((sl - l) / (r - l)) * targetW)));
  const dt = Math.max(0, Math.min(targetH - 1, Math.round(((st - t) / (b - t)) * targetH)));
  const dr = Math.max(dl + 1, Math.min(targetW, Math.round(((sr - l) / (r - l)) * targetW)));
  const db = Math.max(dt + 1, Math.min(targetH, Math.round(((sb - t) / (b - t)) * targetH)));
  const dw = dr - dl;
  const dh = db - dt;

  const buf = await sharp(satPath, { limitInputPixels: false })
    .extract({ left: sl, top: st, width: sr - sl, height: sb - st })
    .resize(dw, dh, { kernel: 'lanczos3' })
    .toBuffer();

  return { input: buf, left: dl, top: dt };
}

const meta16 = { zoom: 16, x0: 53844, y0: 27315 };
const meta18 = JSON.parse(readFileSync('ref/sat-z18.jpg.json', 'utf8'));

console.log('aligning z16 backdrop + z18 high-res campus core...');
const layer16 = await extractAligned('ref/sat-z16.jpg', meta16, OUT_W, OUT_H);
const layer18 = await extractAligned('ref/sat-z18.jpg', meta18, OUT_W, OUT_H);

mkdirSync('public/world', { recursive: true });
const comp = [layer16, layer18].filter(Boolean);

// Subtle natural daylight color grade: lift satellite contrast slightly and keep crisp natural tones
const highBuf = await sharp({
  create: { width: OUT_W, height: OUT_H, channels: 3, background: { r: 62, g: 82, b: 56 } },
  limitInputPixels: false,
})
  .composite(comp)
  .modulate({ brightness: 1.06, saturation: 1.08 })
  .sharpen({ sigma: 0.7 })
  .webp({ quality: 82 })
  .toBuffer();

await sharp(highBuf, { limitInputPixels: false }).toFile('public/world/campus-ortho.webp');
await sharp(highBuf, { limitInputPixels: false })
  .resize(2048, 2048)
  .webp({ quality: 78 })
  .toFile('public/world/campus-ortho-low.webp');

console.log('baked public/world/campus-ortho.webp', (highBuf.length / 1024 / 1024).toFixed(2), 'MB');
