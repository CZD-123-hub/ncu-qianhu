import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), '.ci-shots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const VIEWS = [
  'gate_front',
  'motto_wall',
  'library_front',
  'library_door',
  'zhengqi',
  'wisdom_eye',
  'runxi_bridge',
  'gym_front',
];

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Preview server failed to respond at ${url}`);
}

const server = spawn('npx', ['vite', 'preview', '--port', '4173', '--host', '127.0.0.1'], {
  stdio: 'ignore',
  shell: process.platform === 'win32',
});

try {
  const baseUrl = 'http://127.0.0.1:4173';
  await waitForServer(baseUrl);

  const { chromium } = await import('playwright');
  const browser = await chromium.launch({
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1024, height: 576 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto(`${baseUrl}/?cam=${VIEWS[0]}&clean=1&quality=medium`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => Boolean(window.__captureJpeg) && !document.getElementById('loading-screen'), { timeout: 90000 });
  // Pause continuous rAF loop so SwiftShader software WebGL renders deterministic frames synchronously without CPU starvation!
  await page.evaluate(() => window.__setPaused(true));
  await page.waitForTimeout(300);

  for (const view of VIEWS) {
    const dataUrl = await page.evaluate((v) => {
      window.__setCam(v);
      return window.__captureJpeg(0.84);
    }, view);
    const b64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
    const buf = Buffer.from(b64, 'base64');
    const outPath = path.join(OUT_DIR, `${view}.jpg`);
    fs.writeFileSync(outPath, buf);
    const stats = await page.evaluate(() => (window.__perfStats ? window.__perfStats() : {}));
    console.log(`Captured ${view}.jpg (${(buf.length / 1024).toFixed(1)} KB) | calls=${stats.calls} tris=${stats.triangles}`);
  }

  await browser.close();
  if (errors.length) {
    console.warn(`Console/Page warnings (${errors.length}):`, errors.slice(0, 5));
  }
} finally {
  server.kill();
}
