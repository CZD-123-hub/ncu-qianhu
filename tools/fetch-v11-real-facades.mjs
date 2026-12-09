import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import sharp from 'sharp';

const OUT_DIR = path.resolve('public/pbr/facades');
const TMP_DIR = path.resolve(process.env.TEMP || '/tmp', 'ncu_v11_facades');
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

// 5 authentic real-world photographic / physically modeled CC0 architectural facade PBR suites (AmbientCG)
const SUITES = [
  { id: 'Facade018A', key: 'brick_dorm' },   // Terracotta brick + deep recessed windows (dorms & brick teaching halls)
  { id: 'Facade019A', key: 'stone_teach' },  // Dressed limestone grid + recessed glass (teaching & admin buildings)
  { id: 'Facade021B', key: 'white_modern' }, // Ivory-white vertical stone piers + glass with real interior depth (library & modern halls)
  { id: 'Facade022B', key: 'warm_lab' },     // Warm stone piers + dark bronze frames + interior depth (labs & dining halls)
  { id: 'Facade023A', key: 'glass_curtain' },// Dark architectural reflective curtain wall (library tower, pavilion, gym)
];

for (const s of SUITES) {
  const zipPath = path.join(TMP_DIR, `${s.id}_1K-JPG.zip`);
  const extractDir = path.join(TMP_DIR, s.id);
  const url = `https://ambientcg.com/get?file=${s.id}_1K-JPG.zip`;

  if (!fs.existsSync(zipPath) || fs.statSync(zipPath).size < 10000) {
    console.log(`Downloading ${s.id}...`);
    cp.execFileSync('curl.exe', ['-fsSL', url, '-o', zipPath], { stdio: 'inherit' });
  }
  fs.rmSync(extractDir, { recursive: true, force: true });
  fs.mkdirSync(extractDir, { recursive: true });
  cp.execFileSync('tar.exe', ['-xf', zipPath, '-C', extractDir]);

  const files = fs.readdirSync(extractDir);
  console.log(`${s.id} files:`, files.filter((f) => f.endsWith('.jpg') || f.endsWith('.png')).join(', '));

  const findMap = (suffix) => files.find((f) => f.toLowerCase().includes(suffix.toLowerCase()) && /\.(jpg|png)$/i.test(f));

  const colF = findMap('_Color');
  const nrmF = findMap('_NormalGL');
  const rghF = findMap('_Roughness');
  const mtlF = findMap('_Metalness');
  const emiF = findMap('_Emission');

  // Convert to super-crisp lightweight WebP (768px Color/Normal, 512px Roughness/Metalness/Emission)
  if (colF) {
    await sharp(path.join(extractDir, colF)).resize(768, 768).webp({ quality: 82 }).toFile(path.join(OUT_DIR, `${s.key}_diff.webp`));
  }
  if (nrmF) {
    await sharp(path.join(extractDir, nrmF)).resize(768, 768).webp({ quality: 80 }).toFile(path.join(OUT_DIR, `${s.key}_norm.webp`));
  }
  if (rghF) {
    await sharp(path.join(extractDir, rghF)).resize(512, 512).webp({ quality: 76 }).toFile(path.join(OUT_DIR, `${s.key}_rough.webp`));
  }
  if (mtlF) {
    await sharp(path.join(extractDir, mtlF)).resize(512, 512).webp({ quality: 74 }).toFile(path.join(OUT_DIR, `${s.key}_metal.webp`));
  }
  if (emiF) {
    await sharp(path.join(extractDir, emiF)).resize(512, 512).webp({ quality: 74 }).toFile(path.join(OUT_DIR, `${s.key}_emissive.webp`));
  }
}

const outFiles = fs.readdirSync(OUT_DIR);
const totalKB = outFiles.reduce((s, f) => s + fs.statSync(path.join(OUT_DIR, f)).size, 0) / 1024;
console.log(`DONE! Saved ${outFiles.length} WebP facade maps (${totalKB.toFixed(0)} KB total) to ${OUT_DIR}`);
