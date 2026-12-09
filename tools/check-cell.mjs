// Draw traced buildings/fields for a cell over its image for visual verification.
// usage: node tools/check-cell.mjs <cellId>   -> writes ref/check/<cellId>.jpg
import sharp from 'sharp';
import { readFileSync, mkdirSync } from 'node:fs';
import { lon2px, lat2px, toLatLon } from './geo.mjs';

sharp.cache(false);
const id = process.argv[2];
const meta = JSON.parse(readFileSync('ref/sat-z18.jpg.json', 'utf8'));
const cell = JSON.parse(readFileSync('ref/cells/index.json', 'utf8')).find((c) => c.id === id);
if (!cell) throw new Error('unknown cell ' + id);
const data = JSON.parse(readFileSync(`data/traced/${id}.json`, 'utf8'));
const px = (x, z) => { const g = toLatLon(x, z); return [((lon2px(g.lon, meta.zoom) - meta.x0 * 256 - cell.left) * cell.S).toFixed(1), ((lat2px(g.lat, meta.zoom) - meta.y0 * 256 - cell.top) * cell.S).toFixed(1)]; };
const rectPts = (o) => {
  if (o.poly) return o.poly;
  const a = (o.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), hw = o.w / 2, hd = o.d / 2;
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [o.cx + u * c - v * s, o.cz + u * s + v * c]);
};
const { width, height } = await sharp(cell.file).metadata();
let svg = '';
(data.buildings || []).forEach((b, i) => {
  const pts = rectPts(b).map(([x, z]) => px(x, z).join(',')).join(' ');
  svg += `<polygon points="${pts}" fill="rgba(255,60,0,0.25)" stroke="#ff3c00" stroke-width="2"/>`;
  const [tx, ty] = px(b.cx ?? b.poly[0][0], b.cz ?? b.poly[0][1]);
  svg += `<text x="${tx}" y="${ty}" font-size="12" fill="#fff" stroke="#000" stroke-width="0.5" font-family="Arial">${i}:${b.floors || '?'}F</text>`;
});
(data.fields || []).forEach((f) => {
  const pts = rectPts(f).map(([x, z]) => px(x, z).join(',')).join(' ');
  svg += `<polygon points="${pts}" fill="rgba(0,120,255,0.2)" stroke="#39f" stroke-width="2" stroke-dasharray="6 3"/>`;
});
mkdirSync('ref/check', { recursive: true });
await sharp(cell.file).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${svg}</svg>`) }]).jpeg({ quality: 80 }).toFile(`ref/check/${id}.jpg`);
console.log('wrote', `ref/check/${id}.jpg`, 'buildings', (data.buildings || []).length, 'fields', (data.fields || []).length);
