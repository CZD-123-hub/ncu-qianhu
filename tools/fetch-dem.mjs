// Fetch AWS Terrarium DEM tiles and resample into a local heightmap grid (meters)
// output: public/world/height.bin (Float32 grid), height.json meta
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { lon2px, lat2px, toLatLon } from './geo.mjs';

const zoom = 15;
const HALF_X = 1800, HALF_Z = 1900, STEP = 10; // local extent (m) and resolution
const nx = (2 * HALF_X) / STEP + 1, nz = (2 * HALF_Z) / STEP + 1;
const corners = [toLatLon(-HALF_X, -HALF_Z), toLatLon(HALF_X, HALF_Z)];
const tx0 = Math.floor(lon2px(corners[0].lon, zoom) / 256), tx1 = Math.floor(lon2px(corners[1].lon, zoom) / 256);
const ty0 = Math.floor(lat2px(corners[0].lat, zoom) / 256), ty1 = Math.floor(lat2px(corners[1].lat, zoom) / 256);
const tiles = new Map();
for (let x = tx0; x <= tx1; x++) for (let y = ty0; y <= ty1; y++) {
  const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zoom}/${x}/${y}.png`;
  const r = await fetch(url);
  if (!r.ok) throw new Error('dem tile ' + url + ' ' + r.status);
  const { data, info } = await sharp(Buffer.from(await r.arrayBuffer())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  tiles.set(x + ',' + y, { data, w: info.width });
}
const sample = (px, py) => {
  const x = Math.floor(px / 256), y = Math.floor(py / 256);
  const t = tiles.get(x + ',' + y);
  const ix = Math.min(255, Math.max(0, Math.floor(px - x * 256))), iy = Math.min(255, Math.max(0, Math.floor(py - y * 256)));
  const i = (iy * t.w + ix) * 3;
  return t.data[i] * 256 + t.data[i + 1] + t.data[i + 2] / 256 - 32768;
};
const bilinear = (lat, lon) => {
  const px = lon2px(lon, zoom) - 0.5, py = lat2px(lat, zoom) - 0.5;
  const x0 = Math.floor(px), y0 = Math.floor(py), fx = px - x0, fy = py - y0;
  return sample(x0, y0) * (1 - fx) * (1 - fy) + sample(x0 + 1, y0) * fx * (1 - fy) + sample(x0, y0 + 1) * (1 - fx) * fy + sample(x0 + 1, y0 + 1) * fx * fy;
};
const grid = new Float32Array(nx * nz);
let min = Infinity, max = -Infinity;
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const { lat, lon } = toLatLon(-HALF_X + i * STEP, -HALF_Z + j * STEP);
  const h = bilinear(lat, lon);
  grid[j * nx + i] = h; min = Math.min(min, h); max = Math.max(max, h);
}
// clean nodata / outliers (water voids give large negatives): mark invalid then diffuse-fill
const valid = [...grid].filter((h) => h > 5 && h < 200).sort((a, b) => a - b);
const med = valid[valid.length >> 1];
const bad = new Uint8Array(grid.length);
for (let k = 0; k < grid.length; k++) if (!(grid[k] > 5 && grid[k] < 200)) { bad[k] = 1; grid[k] = med; }
for (let it = 0; it < 200; it++) for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) {
  const k = j * nx + i; if (!bad[k]) continue;
  grid[k] = (grid[k - 1] + grid[k + 1] + grid[k - nx] + grid[k + nx]) / 4;
}
min = Infinity; max = -Infinity;
for (const h of grid) { min = Math.min(min, h); max = Math.max(max, h); }
console.log('bad cells', bad.reduce((a, b) => a + b, 0), 'median', med);
mkdirSync('public/world', { recursive: true });
writeFileSync('public/world/height.bin', Buffer.from(grid.buffer));
writeFileSync('public/world/height.json', JSON.stringify({ nx, nz, step: STEP, x0: -HALF_X, z0: -HALF_Z, min, max }));
console.log({ nx, nz, min, max, tiles: tiles.size });
