// Build public/world/world.json from OSM raw + traced cell JSONs + landmarks
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { toLocal, loadOsm } from './geo.mjs';

const els = loadOsm(JSON.parse(readFileSync('data/osm-raw.json', 'utf8')));
const L = (p) => { const q = toLocal(p.lat, p.lon); return [+q.x.toFixed(1), +q.z.toFixed(1)]; };
const EXT = { x: 1750, z: 1850 };
const inExt = (pts) => pts.some(([x, z]) => Math.abs(x) < EXT.x && Math.abs(z) < EXT.z);

const ROAD_W = { motorway: 24, trunk: 20, primary: 18, secondary: 16, tertiary: 12, unclassified: 8, residential: 8, service: 5.5, living_street: 6, pedestrian: 6, footway: 2.5, path: 2, cycleway: 3, steps: 3, track: 3 };

// join member ways into closed rings
function rings(members) {
  const segs = members.map((m) => m.geometry.map(L));
  const out = [];
  while (segs.length) {
    let ring = segs.shift();
    let changed = true;
    while (changed && !(ring.length > 2 && ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1])) {
      changed = false;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const eq = (a, b) => a[0] === b[0] && a[1] === b[1];
        if (eq(ring.at(-1), s[0])) ring = ring.concat(s.slice(1));
        else if (eq(ring.at(-1), s.at(-1))) ring = ring.concat(s.slice(0, -1).reverse());
        else if (eq(ring[0], s.at(-1))) ring = s.concat(ring.slice(1));
        else if (eq(ring[0], s[0])) ring = s.slice().reverse().concat(ring.slice(1));
        else continue;
        segs.splice(i, 1); changed = true; break;
      }
    }
    if (ring.length > 3) out.push(ring);
  }
  return out;
}
const closed = (g) => g.length > 3 && g[0].lat === g.at(-1).lat && g[0].lon === g.at(-1).lon;

const world = { version: 2, boundary: [], roads: [], water: [], areas: [], fields: [], buildings: [], landmarks: [], tracedLandmarks: [], labels: [] };
for (const e of els) {
  const t = e.tags || {};
  if (e.id === 223390772 && e.type === 'way') { world.boundary = e.geometry.map(L); continue; }
  if (e.type === 'way' && e.geometry) {
    const pts = e.geometry.map(L);
    if (!inExt(pts)) continue;
    if (t.highway && ROAD_W[t.highway] && t.area !== 'yes') {
      world.roads.push({ kind: t.highway, w: +(t.width || ROAD_W[t.highway]), pts, name: t.name || undefined, bridge: t.bridge === 'yes' || undefined });
    } else if ((t.natural === 'water' || t.water || t.landuse === 'reservoir' || t.landuse === 'basin') && closed(e.geometry)) {
      world.water.push({ outer: pts, holes: [] });
    } else if (t.waterway && ['river', 'stream', 'canal', 'drain', 'ditch'].includes(t.waterway)) {
      world.roads.push({ kind: 'waterway', w: t.waterway === 'river' ? 20 : t.waterway === 'canal' ? 10 : 4, pts });
    } else if (t.building && closed(e.geometry)) {
      world.buildings.push({ src: 'osm', poly: pts.slice(0, -1), levels: +(t['building:levels'] || 0) || undefined, name: t.name, kind: t.building });
    } else if ((t.leisure || t.landuse || t.natural || t.amenity === 'parking') && closed(e.geometry)) {
      const kind = t.leisure === 'pitch' ? 'pitch:' + (t.sport || 'soccer') : t.leisure === 'track' ? 'track' : t.leisure === 'stadium' ? 'stadium' : t.amenity === 'parking' ? 'parking' : t.landuse === 'forest' || t.natural === 'wood' ? 'forest' : t.leisure === 'park' || t.landuse === 'grass' ? 'grass' : null;
      if (kind) world.areas.push({ kind, poly: pts.slice(0, -1) });
    } else if (t.leisure === 'track' && !closed(e.geometry)) {
      world.roads.push({ kind: 'trackline', w: 9, pts });
    }
  } else if (e.type === 'relation' && e.members) {
    const isWater = t.natural === 'water' || t.water || t.landuse === 'reservoir';
    if (!isWater) continue;
    const outer = rings(e.members.filter((m) => m.role === 'outer' && m.geometry));
    const inner = rings(e.members.filter((m) => m.role === 'inner' && m.geometry));
    for (const o of outer) if (inExt(o)) world.water.push({ outer: o, holes: inner.filter((h) => inExt(h)) });
  } else if (e.type === 'node' && t.natural === 'peak') {
    const q = toLocal(e.lat, e.lon); world.labels.push({ kind: 'peak', name: t.name || '山', x: q.x, z: q.z });
  }
}

// Merge per-cell traced buildings, sports fields, and landmark notes from data/traced/*.json
if (existsSync('data/traced')) {
  const files = readdirSync('data/traced').filter((f) => f.endsWith('.json')).sort();
  let cellCount = 0;
  for (const f of files) {
    try {
      const d = JSON.parse(readFileSync(`data/traced/${f}`, 'utf8'));
      cellCount++;
      for (const b of d.buildings || []) {
        world.buildings.push({ ...b, src: 'traced', cell: d.cell || f });
      }
      for (const fl of d.fields || []) {
        world.fields.push({ ...fl, cell: d.cell || f });
      }
      for (const lm of d.landmarks || []) {
        world.tracedLandmarks.push({ ...lm, cell: d.cell || f });
      }
    } catch (err) {
      console.warn('skip bad traced file', f, err.message);
    }
  }
  console.log('merged traced cells:', cellCount);
}
if (existsSync('data/landmarks.json')) world.landmarks = JSON.parse(readFileSync('data/landmarks.json', 'utf8'));
if (existsSync('data/extra-areas.json')) world.areas = world.areas.concat(JSON.parse(readFileSync('data/extra-areas.json', 'utf8')));

mkdirSync('public/world', { recursive: true });
writeFileSync('public/world/world.json', JSON.stringify(world));
console.log('roads', world.roads.length, 'water', world.water.length, 'areas', world.areas.length, 'fields', world.fields.length, 'buildings', world.buildings.length, 'tracedLandmarks', world.tracedLandmarks.length, 'boundary pts', world.boundary.length);
