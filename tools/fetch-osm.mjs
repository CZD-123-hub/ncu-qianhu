// Fetch full OSM data for NCU Qianhu campus and print a coverage summary
import { writeFileSync, mkdirSync } from 'node:fs';

const q = `[out:json][timeout:180];
way(223390772);
out geom tags;
way(223390772);map_to_area->.campus;
(
  nwr(area.campus);
);
out geom tags;
// Surroundings: water / big features near campus edge
(
  way["natural"="water"](28.640,115.775,28.680,115.825);
  relation["natural"="water"](28.640,115.775,28.680,115.825);
  way["waterway"](28.640,115.775,28.680,115.825);
);
out geom tags;`;

const endpoints = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
let data;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let attempt = 0; attempt < 8 && !data; attempt++) {
if (attempt) { const w = Math.min(60, 5 * 2 ** (attempt - 1)); console.log('retry in', w, 's'); await sleep(w * 1000); }
for (const ep of endpoints) {
  try {
    const res = await fetch(ep, {
      method: 'POST',
      headers: { 'User-Agent': 'ncu-campus-research/0.1', 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: 'data=' + encodeURIComponent(q),
    });
    const text = await res.text();
    if (!res.ok || text.startsWith('<')) { console.log(ep, res.status, text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300)); continue; }
    data = JSON.parse(text);
    console.log('endpoint', ep);
    break;
  } catch (e) { console.log(ep, 'ERR', e.message); }
}
}
if (!data) process.exit(1);

mkdirSync('data', { recursive: true });
writeFileSync('data/osm-raw.json', JSON.stringify(data));

// de-dup
const seen = new Map();
for (const e of data.elements) seen.set(e.type + e.id, e);
const els = [...seen.values()];
const cnt = (f) => els.filter(f).length;
console.log('total elements', els.length);
console.log('buildings', cnt((e) => e.tags?.building));
console.log('buildings named', cnt((e) => e.tags?.building && e.tags?.name));
console.log('buildings w/ levels/height', cnt((e) => e.tags?.building && (e.tags['building:levels'] || e.tags.height)));
console.log('highways', cnt((e) => e.tags?.highway && e.type === 'way'));
console.log('water', cnt((e) => e.tags?.natural === 'water' || e.tags?.water || e.tags?.waterway));
console.log('landuse/leisure/natural', cnt((e) => e.tags?.landuse || e.tags?.leisure || (e.tags?.natural && e.tags.natural !== 'water')));
const tagHist = {};
for (const e of els) if (e.tags?.highway) tagHist['hw:' + e.tags.highway] = (tagHist['hw:' + e.tags.highway] || 0) + 1;
for (const e of els) if (e.tags?.leisure) tagHist['le:' + e.tags.leisure] = (tagHist['le:' + e.tags.leisure] || 0) + 1;
for (const e of els) if (e.tags?.landuse) tagHist['lu:' + e.tags.landuse] = (tagHist['lu:' + e.tags.landuse] || 0) + 1;
for (const e of els) if (e.tags?.natural) tagHist['na:' + e.tags.natural] = (tagHist['na:' + e.tags.natural] || 0) + 1;
console.log(JSON.stringify(tagHist));
console.log('--- named features ---');
for (const e of els) {
  if (!e.tags?.name) continue;
  let c = e.center || (e.lat ? e : null);
  if (!c && e.geometry) { const g = e.geometry; c = g[Math.floor(g.length / 2)]; }
  if (!c && e.bounds) c = { lat: (e.bounds.minlat + e.bounds.maxlat) / 2, lon: (e.bounds.minlon + e.bounds.maxlon) / 2 };
  const kind = e.tags.building ? 'bld:' + e.tags.building : e.tags.highway ? 'hw:' + e.tags.highway : e.tags.amenity || e.tags.leisure || e.tags.natural || e.tags.landuse || e.tags.tourism || '';
  console.log(e.type[0], e.id, e.tags.name, kind, e.tags['building:levels'] || '', c ? c.lat.toFixed(5) + ',' + c.lon.toFixed(5) : '');
}
