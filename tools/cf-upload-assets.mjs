import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DIST_DIR = path.resolve(process.env.DIST_DIR || path.join(process.cwd(), 'dist'));
const MANIFEST_OUT = path.resolve(process.env.MANIFEST_OUT || path.join(process.cwd(), '.cf-pages-manifest.json'));
const JWT = process.env.CF_UPLOAD_JWT;

if (!JWT) {
  console.error('Missing CF_UPLOAD_JWT env var');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.hdr': 'application/octet-stream',
  '.bin': 'application/octet-stream',
};

function walk(dir, base = '') {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, ent.name);
    const rel = base + '/' + ent.name;
    if (ent.isDirectory()) out.push(...walk(abs, rel));
    else out.push({ abs, rel });
  }
  return out;
}

const files = walk(DIST_DIR);
const items = [];
const manifest = {};
const byHash = new Map();

const FORCE_REHASH = new Set((process.env.FORCE_REHASH_PATHS || '').split(',').map((s) => s.trim()).filter(Boolean));
const REHASH_SALT = process.env.REHASH_SALT || 'fix1';

for (const f of files) {
  const buf = fs.readFileSync(f.abs);
  const ext = path.extname(f.rel).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  const b64 = buf.toString('base64');
  // Deterministic 32-hex hash matching Cloudflare Pages Direct Upload format
  const h = crypto.createHash('sha256').update(b64).update(ext);
  if (FORCE_REHASH.has(f.rel)) h.update(REHASH_SALT);
  const key = h.digest('hex').slice(0, 32);
  manifest[f.rel] = key;
  if (!byHash.has(key)) {
    const rec = { key, rel: f.rel, size: buf.length, contentType, b64 };
    byHash.set(key, rec);
    items.push(rec);
  }
}

console.log(`Scanned ${files.length} files (${items.length} unique hashes), total ${(items.reduce((s, x) => s + x.size, 0) / 1048576).toFixed(2)} MB`);

async function cfPost(endpoint, body) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${endpoint}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${JWT}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { throw new Error(`${endpoint} HTTP ${res.status}: ${text.slice(0, 200)}`); }
  if (!res.ok || json.success === false) {
    throw new Error(`${endpoint} HTTP ${res.status}: ${JSON.stringify(json.errors || json)}`);
  }
  return json.result;
}

const allHashes = items.map((x) => x.key);
const missing = await cfPost('/pages/assets/check-missing', { hashes: allHashes });
console.log(`Missing hashes to upload: ${missing.length} / ${allHashes.length}`);

// Group missing assets into ~6 MB base64 batches (well under Cloudflare's 40 MB payload cap)
const missingSet = new Set(missing);
const toUpload = items.filter((x) => missingSet.has(x.key));
const batches = [];
let cur = [];
let curBytes = 0;
for (const it of toUpload) {
  const approx = it.b64.length + 200;
  if (cur.length > 0 && (curBytes + approx > 6 * 1024 * 1024 || cur.length >= 20)) {
    batches.push(cur);
    cur = [];
    curBytes = 0;
  }
  cur.push(it);
  curBytes += approx;
}
if (cur.length) batches.push(cur);

for (let i = 0; i < batches.length; i++) {
  const b = batches[i];
  const payload = b.map((x) => ({
    key: x.key,
    value: x.b64,
    metadata: { contentType: x.contentType },
    base64: true,
  }));
  const mb = (b.reduce((s, x) => s + x.size, 0) / 1048576).toFixed(2);
  let attempt = 0;
  while (true) {
    try {
      await cfPost('/pages/assets/upload', payload);
      console.log(`  Batch ${i + 1}/${batches.length} uploaded (${b.length} files, ${mb} MB)`);
      break;
    } catch (err) {
      attempt++;
      if (attempt >= 3) throw err;
      console.warn(`  Retry batch ${i + 1} (${attempt}): ${err.message}`);
      await new Promise((r) => setTimeout(r, 1200 * attempt));
    }
  }
}

await cfPost('/pages/assets/upsert-hashes', { hashes: allHashes });
console.log('Upserted all asset hashes successfully!');

fs.mkdirSync(path.dirname(MANIFEST_OUT), { recursive: true });
fs.writeFileSync(MANIFEST_OUT, JSON.stringify(manifest));
console.log(`Saved manifest (${Object.keys(manifest).length} entries) to ${MANIFEST_OUT}`);
