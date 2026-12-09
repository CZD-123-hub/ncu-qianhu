// Cut z18 satellite mosaic into 300m local cells with coordinate grid for building tracing
import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { lon2px, lat2px, toLatLon, loadOsm, toLocal } from './geo.mjs';

sharp.cache(false);
const SAT = 'ref/sat-z18.jpg';
const meta = JSON.parse(readFileSync(SAT + '.json', 'utf8'));
const Z = meta.zoom;
const CELL = 300, MARGIN = 25;
const els = loadOsm(JSON.parse(readFileSync('data/osm-raw.json', 'utf8')));
const boundary = els.find((e) => e.id === 223390772).geometry.map((p) => toLocal(p.lat, p.lon));
const mp = (x, z) => { const g = toLatLon(x, z); return [lon2px(g.lon, Z) - meta.x0 * 256, lat2px(g.lat, Z) - meta.y0 * 256]; };

// point-in-polygon & distance to polygon for cell filtering
const pip = (x, z, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) c = !c; } return c; };
const cellTouches = (x0, z0) => { for (let x = x0; x <= x0 + CELL; x += 30) for (let z = z0; z <= z0 + CELL; z += 30) if (pip(x, z, boundary)) return true; return false; };

mkdirSync('ref/cells', { recursive: true });
const mosaic = sharp(SAT, { limitInputPixels: false });
const buf = await mosaic.raw().toBuffer({ resolveWithObject: true });
const cells = [];
for (let x0 = -1350; x0 < 1350; x0 += CELL) for (let z0 = -1500; z0 < 1500; z0 += CELL) {
  if (!cellTouches(x0, z0)) continue;
  const id = `c_${x0}_${z0}`;
  const [l, t] = mp(x0 - MARGIN, z0 - MARGIN), [r, b] = mp(x0 + CELL + MARGIN, z0 + CELL + MARGIN);
  const left = Math.round(l), top = Math.round(t), width = Math.round(r - l), height = Math.round(b - t);
  const S = 1.5; // upscale for legibility
  const px = (x, z) => { const [a, c] = mp(x, z); return [((a - left) * S).toFixed(1), ((c - top) * S).toFixed(1)]; };
  let svg = '';
  for (let v = Math.ceil((x0 - MARGIN) / 10) * 10; v <= x0 + CELL + MARGIN; v += 10) {
    const [ax, ay] = px(v, z0 - MARGIN), [bx, by] = px(v, z0 + CELL + MARGIN);
    const major = v % 50 === 0;
    svg += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${major ? 'rgba(255,0,255,0.75)' : 'rgba(255,255,255,0.22)'}" stroke-width="${major ? 1.2 : 0.6}"/>`;
    if (major) svg += `<text x="${+ax + 2}" y="14" font-size="13" font-family="Arial" font-weight="bold" fill="#ff0" stroke="#000" stroke-width="0.6">x=${v}</text>`;
  }
  for (let v = Math.ceil((z0 - MARGIN) / 10) * 10; v <= z0 + CELL + MARGIN; v += 10) {
    const [ax, ay] = px(x0 - MARGIN, v), [bx, by] = px(x0 + CELL + MARGIN, v);
    const major = v % 50 === 0;
    svg += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${major ? 'rgba(255,0,255,0.75)' : 'rgba(255,255,255,0.22)'}" stroke-width="${major ? 1.2 : 0.6}"/>`;
    if (major) svg += `<text x="2" y="${+ay - 3}" font-size="13" font-family="Arial" font-weight="bold" fill="#0ff" stroke="#000" stroke-width="0.6">z=${v}</text>`;
  }
  // core cell border
  const c = [px(x0, z0), px(x0 + CELL, z0), px(x0 + CELL, z0 + CELL), px(x0, z0 + CELL)];
  svg += `<polygon points="${c.map((p) => p.join(',')).join(' ')}" fill="none" stroke="#f00" stroke-width="2.5" stroke-dasharray="10 6"/>`;
  // campus boundary
  svg += `<polyline points="${boundary.map((p) => px(p.x, p.z).join(',')).join(' ')}" fill="none" stroke="#ff0" stroke-width="2"/>`;
  const W = Math.round(width * S), H = Math.round(height * S);
  await sharp(buf.data, { raw: buf.info, limitInputPixels: false })
    .extract({ left, top, width, height }).resize(W, H)
    .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg}</svg>`) }])
    .jpeg({ quality: 82 }).toFile(`ref/cells/${id}.jpg`);
  cells.push({ id, x0, z0, x1: x0 + CELL, z1: z0 + CELL, file: `ref/cells/${id}.jpg`, left, top, S });
}
writeFileSync('ref/cells/index.json', JSON.stringify(cells, null, 1));
console.log('cells', cells.length);
