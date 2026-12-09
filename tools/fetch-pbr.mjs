import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const OUT_DIR = path.resolve('public/pbr');
const HDRI_DIR = path.join(OUT_DIR, 'hdri');
const TEX_DIR = path.join(OUT_DIR, 'tex');

const HDRIS = [
  { id: 'kloofendal_48d_partly_cloudy_puresky', out: 'day_clear.hdr', res: '2k' },
  { id: 'qwantani_sunset_puresky', out: 'sunset.hdr', res: '1k' },
  { id: 'kloofendal_overcast_puresky', out: 'overcast.hdr', res: '1k' },
  { id: 'qwantani_night_puresky', out: 'night.hdr', res: '1k' },
];

const TEXTURES = [
  { id: 'grass_ground', out: 'grass', size: 1024 },
  { id: 'asphalt_02', out: 'asphalt', size: 1024 },
  { id: 'concrete_tiles_02', out: 'granite_paving', size: 1024 },
  { id: 'granite_tile', out: 'granite_wall', size: 1024 },
  { id: 'concrete_wall_008', out: 'arch_stone', size: 1024 },
  { id: 'japanese_stone_wall', out: 'embankment', size: 1024 },
  { id: 'brown_planks_05', out: 'wood_deck', size: 1024 },
  { id: 'chinese_cedar_bark', out: 'bark', size: 512 },
  { id: 'marble_01', out: 'marble', size: 1024 },
];

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'ncu-qianhu-archviz/4.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchBuf(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'ncu-qianhu-archviz/4.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

function pickFileUrl(filesObj, res) {
  if (!filesObj) return null;
  const r = filesObj[res] || filesObj['1k'] || filesObj['2k'];
  if (!r) return null;
  if (r.jpg?.url) return r.jpg.url;
  if (r.png?.url) return r.png.url;
  if (r.hdr?.url) return r.hdr.url;
  return null;
}

async function run() {
  await fs.mkdir(HDRI_DIR, { recursive: true });
  await fs.mkdir(TEX_DIR, { recursive: true });

  for (const h of HDRIS) {
    const dst = path.join(HDRI_DIR, h.out);
    try {
      await fs.access(dst);
      console.log('skip hdri', h.out);
      continue;
    } catch {}
    const files = await fetchJson(`https://api.polyhaven.com/files/${h.id}`);
    const url = files.hdri?.[h.res]?.hdr?.url || files.hdri?.['1k']?.hdr?.url;
    if (!url) throw new Error(`No hdr url for ${h.id}`);
    console.log('downloading hdri', h.id, '->', h.out);
    const buf = await fetchBuf(url);
    await fs.writeFile(dst, buf);
    console.log('  saved', h.out, `${(buf.length / 1024).toFixed(0)} KB`);
  }

  for (const t of TEXTURES) {
    const diffOut = path.join(TEX_DIR, `${t.out}_diff.webp`);
    const normOut = path.join(TEX_DIR, `${t.out}_norm.webp`);
    const roughOut = path.join(TEX_DIR, `${t.out}_rough.webp`);
    try {
      await fs.access(diffOut);
      await fs.access(normOut);
      await fs.access(roughOut);
      console.log('skip tex', t.out);
      continue;
    } catch {}

    const files = await fetchJson(`https://api.polyhaven.com/files/${t.id}`);
    const diffUrl = pickFileUrl(files.Diffuse || files.diffuse || files.col, '1k');
    const normUrl = pickFileUrl(files.nor_gl || files.Normal, '1k');
    const roughUrl = pickFileUrl(files.Rough || files.rough || files.arm, '1k');
    if (!diffUrl) {
      console.warn('No diffuse for', t.id, Object.keys(files));
      continue;
    }

    console.log('downloading tex', t.id, '->', t.out);
    const [dBuf, nBuf, rBuf] = await Promise.all([
      fetchBuf(diffUrl),
      normUrl ? fetchBuf(normUrl) : Promise.resolve(null),
      roughUrl ? fetchBuf(roughUrl) : Promise.resolve(null),
    ]);

    await sharp(dBuf).resize(t.size, t.size).webp({ quality: 84 }).toFile(diffOut);
    if (nBuf) await sharp(nBuf).resize(t.size, t.size).webp({ quality: 86 }).toFile(normOut);
    if (rBuf) {
      // If Poly Haven provided ARM (AO=R, Rough=G, Metal=B), extract green channel; if Rough grayscale, keep grayscale
      const isArm = !files.Rough && !files.rough && Boolean(files.arm);
      const s = sharp(rBuf).resize(t.size, t.size);
      if (isArm) await s.extractChannel('green').webp({ quality: 80 }).toFile(roughOut);
      else await s.grayscale().webp({ quality: 80 }).toFile(roughOut);
    }
    const stat = await fs.stat(diffOut);
    console.log(`  saved ${t.out} diff=${(stat.size / 1024).toFixed(0)}KB norm=${Boolean(nBuf)} rough=${Boolean(rBuf)}`);
  }
  console.log('All CC0 PBR & HDRI assets ready!');
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
