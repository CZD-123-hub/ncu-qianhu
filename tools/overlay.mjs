// Render OSM layers + local 100m grid over satellite mosaic.
// usage: node tools/overlay.mjs <zoom> <sat.jpg> <out.jpg> [cropSouth cropWest cropNorth cropEast] [--nogrid]
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { lon2px, lat2px, toLocal, toLatLon, loadOsm } from './geo.mjs';

const args = process.argv.slice(2);
const zoom = +args[0], satPath = args[1], out = args[2];
const crop = args.length >= 7 ? args.slice(3, 7).map(Number) : null;
const noGrid = args.includes('--nogrid');
const meta = { 16: { x0: 53844, y0: 27315 } }[zoom] || JSON.parse(readFileSync(satPath + '.json', 'utf8'));
const img = sharp(satPath);
const { width: W, height: H } = await img.metadata();
const px = (lat, lon) => [lon2px(lon, zoom) - meta.x0 * 256, lat2px(lat, zoom) - meta.y0 * 256];

const els = loadOsm(JSON.parse(readFileSync('data/osm-raw.json', 'utf8')));
const path = (g) => g.map((p, i) => (i ? 'L' : 'M') + px(p.lat, p.lon).map((v) => v.toFixed(1)).join(',')).join('');
let svg = '';
for (const e of els) {
  const t = e.tags || {};
  const geoms = e.type === 'way' && e.geometry ? [e.geometry] : e.type === 'relation' && e.members ? e.members.filter((m) => m.geometry).map((m) => m.geometry) : [];
  for (const g of geoms) {
    if (e.id === 223390772) svg += `<path d="${path(g)}" fill="none" stroke="#ff0" stroke-width="3"/>`;
    else if (t.building) svg += `<path d="${path(g)}Z" fill="rgba(255,0,0,0.35)" stroke="#f00" stroke-width="1.5"/>`;
    else if (t.natural === 'water' || t.water) svg += `<path d="${path(g)}Z" fill="rgba(0,200,255,0.25)" stroke="#0cf" stroke-width="1"/>`;
    else if (t.highway) svg += `<path d="${path(g)}" fill="none" stroke="${t.highway === 'secondary' ? '#f80' : '#fff'}" stroke-width="1.5" opacity="0.8"/>`;
    else if (t.leisure || t.landuse || t.natural) svg += `<path d="${path(g)}Z" fill="none" stroke="#0f0" stroke-width="1" stroke-dasharray="4 3"/>`;
  }
}
if (!noGrid) {
  // local grid every 100 m, labelled every 200 m
  for (let v = -2000; v <= 2000; v += 100) {
    const a = toLatLon(v, -2000), b = toLatLon(v, 2000);
    const [ax, ay] = px(a.lat, a.lon), [bx, by] = px(b.lat, b.lon);
    const c = toLatLon(-2000, v), d = toLatLon(2000, v);
    const [cx, cy] = px(c.lat, c.lon), [dx, dy] = px(d.lat, d.lon);
    const strong = v % 500 === 0;
    const col = strong ? 'rgba(255,0,255,0.9)' : 'rgba(255,0,255,0.35)';
    svg += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${col}" stroke-width="${strong ? 1.5 : 0.7}"/>`;
    svg += `<line x1="${cx}" y1="${cy}" x2="${dx}" y2="${dy}" stroke="${col}" stroke-width="${strong ? 1.5 : 0.7}"/>`;
  }
  for (let gx = -2000; gx <= 2000; gx += 200) for (let gz = -2000; gz <= 2000; gz += 200) {
    const p = toLatLon(gx, gz); const [x, y] = px(p.lat, p.lon);
    if (x < 0 || y < 0 || x > W || y > H) continue;
    svg += `<text x="${x + 2}" y="${y - 2}" font-size="${zoom >= 17 ? 12 : 9}" fill="#ff0" stroke="#000" stroke-width="0.4" font-family="Arial">${gx},${gz}</text>`;
  }
}
const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg}</svg>`);
let pipe = sharp(satPath).composite([{ input: overlay }]);
if (crop) {
  const [s, w, n, e] = crop;
  const [l, t] = px(n, w), [r, b] = px(s, e);
  const buf = await pipe.toBuffer();
  pipe = sharp(buf).extract({ left: Math.max(0, Math.round(l)), top: Math.max(0, Math.round(t)), width: Math.round(r - l), height: Math.round(b - t) });
}
await pipe.jpeg({ quality: 80 }).toFile(out);
// print campus bounds in local coords
const b = els.find((e) => e.id === 223390772);
if (b) {
  const ls = b.geometry.map((p) => toLocal(p.lat, p.lon));
  console.log('campus local bounds x', Math.min(...ls.map((p) => p.x)).toFixed(0), Math.max(...ls.map((p) => p.x)).toFixed(0), 'z', Math.min(...ls.map((p) => p.z)).toFixed(0), Math.max(...ls.map((p) => p.z)).toFixed(0));
  console.log('campus latlon bounds', JSON.stringify(b.bounds));
}
console.log('saved', out);
