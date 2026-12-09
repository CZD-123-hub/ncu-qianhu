// Download Esri World Imagery tiles for a bbox (cached) and stitch into one JPG (reference only, not shipped)
// usage: node tools/fetch-sat.mjs <zoom> <south> <west> <north> <east> <out.jpg>
import sharp from 'sharp';
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';

const [z, s, w, n, e, out] = process.argv.slice(2);
const zoom = +z;
const lon2x = (lon) => ((+lon + 180) / 360) * 2 ** zoom;
const lat2y = (lat) => {
  const r = (+lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** zoom;
};
const x0 = Math.floor(lon2x(w)), x1 = Math.floor(lon2x(e));
const y0 = Math.floor(lat2y(n)), y1 = Math.floor(lat2y(s));
const cache = `ref/cache${zoom}`;
mkdirSync(cache, { recursive: true });
const list = [];
for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) list.push([x, y]);
console.log('tiles', list.length);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
async function get([x, y]) {
  const f = `${cache}/${x}_${y}.jpg`;
  if (existsSync(f)) return;
  const url = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${y}/${x}`;
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 ncu-campus-research/0.1' } });
      if (r.ok) { writeFileSync(f, Buffer.from(await r.arrayBuffer())); return; }
    } catch {}
    await sleep(500 * 2 ** i);
  }
  fails++;
}
for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(get));
console.log('failed', fails);
const comps = [];
for (const [x, y] of list) {
  const f = `${cache}/${x}_${y}.jpg`;
  if (existsSync(f)) comps.push({ input: readFileSync(f), left: (x - x0) * 256, top: (y - y0) * 256 });
}
const W = (x1 - x0 + 1) * 256, H = (y1 - y0 + 1) * 256;
const meta = { zoom, x0, y0, W, H };
writeFileSync(out + '.json', JSON.stringify(meta));
console.log(JSON.stringify(meta));
sharp.cache(false);
await sharp({ create: { width: W, height: H, channels: 3, background: '#000' }, limitInputPixels: false })
  .composite(comps).jpeg({ quality: 85 }).toFile(out);
console.log('saved', out);
