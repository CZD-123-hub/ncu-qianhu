import { CAM_PRESETS, BENCH_STOPS } from './config.js';

/**
 * Real-device Performance HUD (`?debug=1`), Automated 6-Landmark Benchmark (`?bench=1`),
 * and Hysteresis-Guarded Adaptive Dynamic Resolution Scaling (DPR).
 */
export function pixelBudget(width,height){
  return Math.max(.5,Math.sqrt(1350000 / Math.max(1,width*height)));
}

export function integratedGraphics(gl){
  try{
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    return !!ext && /Intel.*(?:Iris|UHD|HD Graphics)|SwiftShader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  }catch{return false}
}

export class PerfMonitor {
  constructor({ renderer, getQuality, getEnv, onDprChange, teleportToCam }) {
    this.renderer = renderer;
    this.getQuality = getQuality;
    this.getEnv = getEnv;
    this.onDprChange = onDprChange;
    this.teleportToCam = teleportToCam;

    this.isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 820;
    this.gpuName = this._detectGpu();
    this.frameTimes = [];
    this.maxSamples = 120;

    this.debugVisible = false;
    this.hudEl = null;
    this._hudTimer = 0;

    // Adaptive DPR state (smoothly scales pixelRatio between tier bounds to hit 30+ FPS mobile / 45-50+ FPS desktop)
    this.dynamicDprEnabled = true;
    this._warmupTimer = 0;
    this._dprTimer = 0;
    this._dprSamples = [];
    this._baseDpr = renderer.getPixelRatio();

    // Benchmark state
    this.benchActive = false;
    this.benchStops = [];
    this.benchIdx = 0;
    this.benchStopElapsed = 0;
    this.benchStopDuration = 6.0;
    this.benchResults = [];
    this.benchCurFrames = [];
    this.benchBannerEl = null;
    this.benchModalEl = null;
  }

  _detectGpu() {
    try {
      const gl = this.renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const raw = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || 'WebGL2 GPU');
      const inner = raw.startsWith('ANGLE') ? raw.replace(/^ANGLE\s*\(/, '').replace(/\)\s*$/, '') : raw;
      const parts = inner.split(',').map((s) => s.trim()).filter(Boolean);
      const picked = parts.length >= 2 ? parts[1] : (parts[0] || raw);
      return picked.replace(/\s+(Direct3D|OpenGL|Vulkan|Metal).*$/i, '').slice(0, 42);
    } catch {
      return 'WebGL2 GPU';
    }
  }

  _statsFromFrameTimes(arr) {
    if (!arr.length) return { medianFps: 0, p95Ms:0, low1Fps: 0, avgMs: 0 };
    const sorted = [...arr].sort((a, b) => a - b);
    const medMs = sorted[Math.floor(sorted.length * 0.5)] || 16.67;
    const p99Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))] || medMs;
    const avgMs = sorted.reduce((s, v) => s + v, 0) / sorted.length;
    return {
      p95Ms:Number(sorted[Math.ceil(sorted.length*.95)-1].toFixed(1)),
      medianFps: Math.round(1000 / Math.max(1, medMs)),
      low1Fps: Math.round(1000 / Math.max(1, p99Ms)),
      avgMs: Number(avgMs.toFixed(1)),
    };
  }

  setDynamicDprEnabled(on) {
    this.dynamicDprEnabled = Boolean(on);
    this._dprSamples.length = 0;
    this._dprTimer = 0;
  }

  resetDprBaseline(dpr) {
    this._baseDpr = dpr;
    this._warmupTimer = 0;
    this._dprTimer = 0;
    this._dprSamples.length = 0;
  }

  setDebugVisible(show) {
    this.debugVisible = Boolean(show);
    if (this.debugVisible && !this.hudEl) {
      const el = document.createElement('div');
      el.id = 'perf-debug-hud';
      el.className = 'perf-debug-hud';
      document.body.appendChild(el);
      this.hudEl = el;
    }
    if (this.hudEl) this.hudEl.classList.toggle('hidden', !this.debugVisible);
  }

  toggleDebug() {
    this.setDebugVisible(!this.debugVisible);
    return this.debugVisible;
  }

  startBenchmark(totalSeconds = 36) {
    if (this.benchActive) return;
    this.benchActive = true;
    this.benchStops = BENCH_STOPS.map((id) => CAM_PRESETS[id]).filter(Boolean);
    this.benchStopDuration = Math.max(4, totalSeconds / Math.max(1, this.benchStops.length));
    this.benchIdx = 0;
    this.benchStopElapsed = 0;
    this.benchResults = [];
    this.benchCurFrames = [];
    this.setDebugVisible(true);

    if (this.benchModalEl) {
      this.benchModalEl.remove();
      this.benchModalEl = null;
    }
    const banner = document.createElement('div');
    banner.id = 'bench-banner';
    banner.className = 'bench-banner';
    banner.innerHTML = `<span id="bench-status">正在跑分…</span><button id="bench-stop-btn" class="bench-stop-btn">提前结束</button>`;
    document.body.appendChild(banner);
    this.benchBannerEl = banner;
    banner.querySelector('#bench-stop-btn').onclick = () => this._finishBenchmark();

    if (this.benchStops[0]) this.teleportToCam(this.benchStops[0]);
  }

  _finishBenchmark() {
    if (!this.benchActive) return;
    if (this.benchCurFrames.length > 0 && this.benchStops[this.benchIdx]) {
      this._recordStopResult(this.benchStops[this.benchIdx]);
    }
    this.benchActive = false;
    if (this.benchBannerEl) {
      this.benchBannerEl.remove();
      this.benchBannerEl = null;
    }

    const allFrames = this.benchResults.flatMap((r) => r.raw);
    const overall = this._statsFromFrameTimes(allFrames.length ? allFrames : this.frameTimes);
    const q = this.getQuality();
    const dpr = this.renderer.getPixelRatio().toFixed(2);
    const resStr = `${window.innerWidth}×${window.innerHeight} @ DPR ${dpr}`;
    const rowsHtml = this.benchResults
      .map(
        (r) =>
          `<tr><td>${r.label}</td><td><b>${r.medianFps}</b></td><td>${r.low1Fps}</td><td>${r.p95Ms}</td><td>${r.calls}</td><td>${r.trisW}万</td></tr>`,
      )
      .join('');

    const plainSummary = [
      `[NCU前湖 3D 跑分报告]`,
      `设备: ${this.isMobile ? '手机/平板' : '电脑'} | GPU: ${this.gpuName}`,
      `分辨率: ${resStr} | 画质: ${q.label} (${q.id})`,
      `总成绩: 中位 ${overall.medianFps} FPS / 1%低帧 ${overall.low1Fps} FPS (均帧 ${overall.avgMs}ms)`,
      ...this.benchResults.map((r) => `- ${r.label}: ${r.medianFps} FPS (1%低 ${r.low1Fps}, P95 ${r.p95Ms}ms, ${r.raw.length}帧, ${r.calls}DC, ${r.trisW}万面)`),
    ].join('\n');

    const modal = document.createElement('div');
    modal.id = 'bench-modal';
    modal.className = 'bench-modal';
    modal.innerHTML = `
      <div class="bench-card">
        <div class="bench-head">
          <h3>📊 真机性能跑分成绩卡</h3>
          <button id="bench-close" class="sheet-close">✕</button>
        </div>
        <div class="bench-hero">
          <div class="bench-stat"><div class="bench-num">${overall.medianFps}</div><div class="bench-lbl">中位 FPS</div></div>
          <div class="bench-stat"><div class="bench-num">${overall.low1Fps}</div><div class="bench-lbl">1% 低帧 FPS</div></div>
          <div class="bench-stat"><div class="bench-num">${dpr}x</div><div class="bench-lbl">当前 DPR</div></div>
        </div>
        <div class="bench-meta">
          <div>GPU：<span>${this.gpuName}</span></div>
          <div>画面：<span>${resStr} · ${q.label}</span></div>
        </div>
        <table class="bench-table">
          <thead><tr><th>地标机位</th><th>中位FPS</th><th>1%低</th><th>P95毫秒</th><th>DC</th><th>三角面</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="bench-actions">
          <button id="bench-copy" class="btn-accent">📋 复制文字报告</button>
          <button id="bench-rerun" class="btn-ghost">再测一次</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    this.benchModalEl = modal;
    modal.querySelector('#bench-close').onclick = () => { modal.remove(); this.benchModalEl = null; };
    modal.querySelector('#bench-rerun').onclick = () => { modal.remove(); this.benchModalEl = null; this.startBenchmark(36); };
    modal.querySelector('#bench-copy').onclick = async (e) => {
      try {
        await navigator.clipboard.writeText(plainSummary);
        e.target.textContent = '✅ 已复制，可直接发给 Agent';
      } catch {
        window.prompt('复制以下成绩发给 Agent：', plainSummary);
      }
    };
  }

  _recordStopResult(stop) {
    const stats = this._statsFromFrameTimes(this.benchCurFrames);
    const info = this.renderer.info.render;
    this.benchResults.push({
      id: stop.id,
      label: stop.label,
      p95Ms: stats.p95Ms,
      medianFps: stats.medianFps,
      low1Fps: stats.low1Fps,
      calls: info.calls,
      trisW: (info.triangles / 10000).toFixed(1),
      raw: [...this.benchCurFrames],
    });
  }

  update(rawDt, player) {
    const ms = Math.max(0.1, rawDt * 1000);
    this.frameTimes.push(ms);
    if (this.frameTimes.length > this.maxSamples) this.frameTimes.shift();

    // 1. Automated benchmark progression (slow cinematic pan across each landmark for realistic GPU load)
    if (this.benchActive) {
      this.benchStopElapsed += rawDt;
      // Ignore first 0.7s of each teleport while shadows & culling settle
      if (this.benchStopElapsed > 0.7) this.benchCurFrames.push(ms);
      if (player) {
        player.yaw += rawDt * 0.14;
        player.targetYaw = player.yaw;
      }
      const stop = this.benchStops[this.benchIdx];
      const statusEl = this.benchBannerEl?.querySelector('#bench-status');
      if (statusEl && stop) {
        const remain = Math.max(0, Math.ceil((this.benchStops.length - this.benchIdx) * this.benchStopDuration - this.benchStopElapsed));
        statusEl.textContent = `📊 跑分中 (${this.benchIdx + 1}/${this.benchStops.length}) ${stop.label} · 剩余 ${remain}s`;
      }
      if (this.benchStopElapsed >= this.benchStopDuration) {
        this._recordStopResult(stop);
        this.benchIdx++;
        this.benchStopElapsed = 0;
        this.benchCurFrames = [];
        if (this.benchIdx >= this.benchStops.length) {
          this._finishBenchmark();
        } else {
          this.teleportToCam(this.benchStops[this.benchIdx]);
        }
      }
    }

    // 2. Adaptive Dynamic Resolution Scaling (2.2s hysteresis window after 3s warmup)
    if (this.dynamicDprEnabled && !document.hidden) {
      this._warmupTimer += rawDt;
      if (this._warmupTimer > 3.0) {
        this._dprTimer += rawDt;
        this._dprSamples.push(ms);
        if (this._dprTimer >= 2.2 && this._dprSamples.length >= 8) {
          const stats = this._statsFromFrameTimes(this._dprSamples);
          const q = this.getQuality();
          const nativeDpr = Math.min(window.devicePixelRatio || 1, 2.0);
          const budget = q.id === 'low' ? pixelBudget(window.innerWidth,window.innerHeight) : 2;
          const minDpr = q.id === 'low' ? Math.min(.72,Math.max(.5,budget*.8)) : q.id === 'high' ? 0.9 : 0.78;
          const maxDpr = Math.min(nativeDpr, budget, q.id === 'low' ? 1.05 : q.id === 'high' ? 1.5 : (this.isMobile ? 1.3 : 1.25));
          const targetFps = this.isMobile || q.id === 'low' ? 30 : q.id === 'high' ? 50 : 45;
          const curDpr = this.renderer.getPixelRatio();
          let nextDpr = curDpr;
          if ((curDpr > maxDpr || stats.medianFps < targetFps * 0.94 || stats.p95Ms>1450/targetFps) && curDpr > minDpr + 0.02) {
            nextDpr = Math.min(maxDpr, Math.max(minDpr, Number((curDpr - (stats.medianFps<20?.16:.08)).toFixed(2))));
          } else if (stats.medianFps > targetFps * 1.18 && stats.p95Ms<1200/targetFps && curDpr < maxDpr - 0.02) {
            nextDpr = Math.min(maxDpr, Number((curDpr + 0.08).toFixed(2)));
          }
          if (Math.abs(nextDpr - curDpr) >= 0.05) {
            this.onDprChange(nextDpr);
          }
          this._dprTimer = 0;
          this._dprSamples.length = 0;
        }
      }
    }

    // 3. Live ?debug=1 Telemetry Overlay (2.5 Hz)
    if (this.debugVisible && this.hudEl) {
      this._hudTimer += rawDt;
      if (this._hudTimer >= 0.4) {
        this._hudTimer = 0;
        const stats = this._statsFromFrameTimes(this.frameTimes);
        const info = this.renderer.info.render;
        const q = this.getQuality();
        const env = this.getEnv();
        const dpr = this.renderer.getPixelRatio().toFixed(2);
        const fpsCls = stats.medianFps >= 30 ? 'ok' : stats.medianFps >= 20 ? 'warn' : 'bad';
        this.hudEl.innerHTML =
          `<div class="perf-row"><span class="perf-fps ${fpsCls}">${stats.medianFps} FPS</span><span>1%低 ${stats.low1Fps}</span><span>P95 ${stats.p95Ms}ms</span><span>${stats.avgMs}ms</span></div>` +
          `<div class="perf-row"><span>DC ${info.calls}</span><span>${(info.triangles / 10000).toFixed(1)}万面</span><span>DPR ${dpr}${this.dynamicDprEnabled ? ' ↻' : ''}</span></div>` +
          `<div class="perf-sub">${q.id} · ${env.weather} · ${this.gpuName}</div>`;
      }
    }
  }
}
