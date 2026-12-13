import {walkGuide} from './walkGuide.js';
import { bindAtlas, shortTitle } from './atlas.js';
import { walks, mapArrival } from './campusAxis.js';
import { CAM_PRESETS, QUALITY_PRESETS, INTERIORS_META } from './config.js';

/**
 * Manages HUD, minimap, expandable full-campus map with click-to-teleport,
 * proximity landmark guide cards, time/weather controls, quality settings, and Photo Mode.
 */
export class UIManager {
  constructor({ world, landmarks, player, vehicles, campusLife, audio, env, renderer, camera, renderFrame, modelManager, onEnterInterior, onExitInterior, onQualityChange, onSeasonChange, perfMonitor, getAoEnabled, onToggleAo }) {
    this.world = world;
    this.landmarks = landmarks;
    this.player = player;
    this.vehicles = vehicles;
    this.campusLife = campusLife;
    this.audio = audio;
    this.env = env;
    this.renderer = renderer;
    this.camera = camera;
    this.renderFrame = renderFrame || (() => renderer.render(player.scene, camera));
    this.modelManager = modelManager;
    this.onEnterInterior = onEnterInterior;
    this.onExitInterior = onExitInterior;
    this.onQualityChange = onQualityChange;
    this.onSeasonChange = onSeasonChange;
    this.perfMonitor = perfMonitor;
    this.getAoEnabled = getAoEnabled;
    this.onToggleAo = onToggleAo;

    this.activeLandmark = null;
    this.dismissedId = null;
    this.photoFilter = 'none';
    this.photoExposure = 1.0;
    this.photoGridOn = false;
    this.isInterior = false;
    this.fpsFrames = 0;
    this.fpsTimer = 0;

    // 10-Landmark Passport Stamp State (persisted cleanly in localStorage — v27 #9!)
    this.passportIds = ['main_gate', 'peace_plaza', 'motto_wall', 'library', 'zhengqi_plaza', 'wisdom_eye', 'runxi_lake', 'stadium', 'gym_arena', 'dorm_zone'];
    this.collectedStamps = new Set();
    try {
      const raw = JSON.parse(localStorage.getItem('ncu_qianhu_stamps_v1') || '[]');
      if (Array.isArray(raw)) raw.forEach((id) => { if (this.passportIds.includes(id)) this.collectedStamps.add(id); });
    } catch {}
    this._nearShuttle = null;
    this._nearBench = null;

    // Pre-render static campus map backdrops once: clean pins for minimap, full labeled map for modal
    this.mapBounds = { minX: -1350, maxX: 1350, minZ: -1550, maxZ: 1550 };
    this.miniMapBase = this._bakeCampusMap(600, 680, false);
    this.mapCanvasBase = this._bakeCampusMap(600, 680, true);

    this._bindButtons();
    this._populateLandmarkList();
    this.guide=walkGuide(this);
    this._drawBigMap=bindAtlas(this);

    // Show subtle desktop hint on non-touch screens
    if (window.matchMedia('(pointer: fine)').matches) {
      document.getElementById('desktop-hint')?.classList.remove('hidden');
    }
  }

  _worldToMap(x, z, W, H) {
    const { minX, maxX, minZ, maxZ } = this.mapBounds;
    return [((x - minX) / (maxX - minX)) * W, ((z - minZ) / (maxZ - minZ)) * H];
  }

  _mapToWorld(px, py, W, H) {
    const { minX, maxX, minZ, maxZ } = this.mapBounds;
    return [minX + (px / W) * (maxX - minX), minZ + (py / H) * (maxZ - minZ)];
  }

  _bakeCampusMap(W, H, withLabels = true) {
    const c = document.createElement('canvas');
    c.width = withLabels?2560:W; c.height = withLabels?2320:H;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#f1f1e8';
    ctx.fillRect(0,0,c.width,c.height);
    if(withLabels)ctx.setTransform(2,0,0,2,680,480);
    ctx.lineJoin='round';

    // Campus boundary fill
    if (this.world.boundary?.length) {
      ctx.beginPath();
      this.world.boundary.forEach(([x, z], i) => {
        const [mx, my] = this._worldToMap(x, z, W, H);
        if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
      });
      ctx.closePath();
      ctx.fillStyle = '#bbd8b5';
      ctx.fill();
      ctx.strokeStyle = '#8db696';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Water bodies
    ctx.fillStyle = '#91cdda';
    for (const w of this.world.water || []) {
      if (!w.outer?.length) continue;
      ctx.beginPath();
      w.outer.forEach(([x, z], i) => {
        const [mx, my] = this._worldToMap(x, z, W, H);
        if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
      });
      ctx.closePath();
      for (const ring of w.holes || []) {
        ring.forEach(([x,z],i)=>{
          const [u,v]=this._worldToMap(x,z,W,H);
          if(i) ctx.lineTo(u,v); else ctx.moveTo(u,v);
        });
        ctx.closePath();
      }
      ctx.fill('evenodd');
    }

    // Roads
    ctx.lineCap = 'round';
    for (const r of this.world.roads || []) {
      if (!r.pts?.length || r.kind === 'waterway') continue;
      const isMain = ['primary', 'secondary', 'tertiary', 'residential'].includes(r.kind);
      ctx.strokeStyle = isMain ? '#fffef8' : '#f4f5e7';
      ctx.lineWidth = isMain ? 3.2 : 1.5;
      ctx.beginPath();
      r.pts.forEach(([x, z], i) => {
        const [mx, my] = this._worldToMap(x, z, W, H);
        if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
      });
      ctx.stroke();
    }

    // Buildings
    ctx.fillStyle = '#eee2c8';
    for (const b of this.world.buildings || []) {
      if (b.cx != null && b.w && b.d) {
        const [mx, my] = this._worldToMap(b.cx, b.cz, W, H);
        const rw = Math.max(2, (b.w / (this.mapBounds.maxX - this.mapBounds.minX)) * W);
        const rd = Math.max(2, (b.d / (this.mapBounds.maxZ - this.mapBounds.minZ)) * H);
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(((b.rot || 0) * Math.PI) / 180);
        ctx.strokeStyle='#988f78';ctx.lineWidth=.65;
        ctx.strokeRect(-rw/2,-rd/2+.4,rw,rd);
        ctx.fillRect(-rw / 2, -rd / 2, rw, rd);
        ctx.restore();
      }
    }

    ctx.save();
    ctx.strokeStyle='#ffdf97';
    ctx.lineWidth=2.6;
    for (const w of walks) {
      ctx.strokeStyle=w.kind==='red'?'#d7895b':'#fff9de';
      ctx.beginPath();
      ctx.moveTo(...this._worldToMap(w.x1,w.z1,W,H));
      ctx.lineTo(...this._worldToMap(w.x2,w.z2,W,H));
      ctx.stroke();
    }
    ctx.restore();

    if(!withLabels) for(const lm of this.landmarks){
      ctx.beginPath();ctx.arc(...this._worldToMap(lm.x,lm.z,W,H),4,0,Math.PI*2);
      ctx.fillStyle='#136454';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();
    }
    return c;
  }

  _bindButtons() {
    const closeAllModals = () => {
      ['panel-env', 'panel-map', 'panel-settings', 'panel-passport'].forEach((id) => document.getElementById(id)?.classList.add('hidden'));
    };

    const togglePanel = (id) => {
      const el = document.getElementById(id);
      const wasHidden = el.classList.contains('hidden');
      closeAllModals();
      if (wasHidden) {
        el.classList.remove('hidden');
        if (id === 'panel-map') this._drawBigMap();
        if (id === 'panel-passport') this._renderPassportModal();
      }
    };

    document.getElementById('btn-minimap').onclick = () => togglePanel('panel-map');
    document.getElementById('btn-teleport').onclick = () => togglePanel('panel-map');
    document.getElementById('btn-passport').onclick = () => togglePanel('panel-passport');
    document.getElementById('btn-env').onclick = () => togglePanel('panel-env');
    document.getElementById('btn-settings').onclick = () => togglePanel('panel-settings');
    document.getElementById('btn-export-postcard').onclick = () => this._exportPostcard();
    this._syncPassportBadge();

    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.onclick = () => document.getElementById(btn.dataset.close)?.classList.add('hidden');
    });

    // Camera view toggle (GTA 3rd-person over-the-shoulder <-> 1st-person)
    const syncViewBtn = () => {
      const lbl = document.getElementById('view-lbl');
      if (lbl) lbl.textContent = this.player.mode === 'third' ? '第三人称' : '第一人称';
    };
    const btnView = document.getElementById('btn-view');
    if (btnView) {
      btnView.onclick = () => {
        if (this.player.autoTour) this.stopAutoTour();
        this.player.toggleMode();
        syncViewBtn();
      };
    }
    syncViewBtn();

    const share = document.getElementById('share-campus');
    share.onclick = async () => {
      // Only share a known outdoor spawn, never arbitrary coordinates or URL tokens.
      const nearest = this.landmarks.filter(l => l.spawn).reduce((best, lm) => {
        const dist = Math.hypot(lm.spawn.x-this.player.pos.x, lm.spawn.z-this.player.pos.z);
        return dist < best.dist ? { dist, lm } : best;
      }, { dist: Infinity }).lm;
      if (!nearest) return;
      const link = new URL(location.pathname, location.origin);
      link.search = new URLSearchParams({
        cam: nearest.id, time: this.env.timeHours.toFixed(2), weather: this.env.weather,
        season: this.env.season, view: this.player.mode,
      });
      try {
        if (navigator.share) {
          await navigator.share({ title: '南昌大学前湖校区 · ' + nearest.name, url: link.href });
        } else {
          await navigator.clipboard.writeText(link.href);
          share.textContent = '已复制 · ' + nearest.name.split('（')[0];
          setTimeout(() => { share.textContent = '分享附近地标'; }, 2200);
        }
      } catch (err) {
        if (err.name !== 'AbortError') window.prompt('复制附近地标链接', link.href);
      }
    };

    const btnTour = document.getElementById('btn-tour');
    if (btnTour) {
      btnTour.onclick = () => this.toggleAutoTour();
    }

    // Campus Shuttle Ride & Scenic Bench Sit toggles (v27 #7 & #8!)
    const toggleShuttle = () => {
      if (this.isInterior || this.player.photoMode || this.player.shuttleTransfer) return;
      if (this.player.ridingShuttle) {
        this.player.exitShuttle();
      } else if (this._nearShuttle?.shuttle) {
        this.player.boardShuttle(this._nearShuttle.shuttle, {walkUp:true});
      }
    };
    const toggleBenchSit = () => {
      if (this.player.photoMode || this.player.ridingShuttle) return;
      if (this.player.sittingBench) {
        this.player.standUp();
      } else if (this._nearBench) {
        this.player.sitOnBench(this._nearBench);
      }
    };
    document.getElementById('shuttle-prompt')?.addEventListener('click', toggleShuttle);
    document.getElementById('sit-prompt')?.addEventListener('click', toggleBenchSit);

    // Time slider & presets
    const timeSlider = document.getElementById('slider-time');
    const timeReadout = document.getElementById('time-readout');
    const setTimeUI = (h) => {
      this.env.setTime(h);
      timeSlider.value = h;
      const hh = String(Math.floor(h)).padStart(2, '0');
      const mm = String(Math.floor((h % 1) * 60+.00001) % 60).padStart(2, '0');
      timeReadout.textContent = `${hh}:${mm}`;
      document.querySelectorAll('[data-time]').forEach((c) => c.classList.toggle('active', Math.abs(+c.dataset.time - h) < 0.3));
    };
    const flow=document.getElementById('clock-flow');
    let seconds=0;
    this.advanceClock=dt=>{
      if(!flow.checked||this.player.autoTour||this.player.photoMode)return;
      seconds+=dt;
      if(seconds>=1){
        setTimeUI((this.env.timeHours+seconds/360)%24);
        seconds=0;
      }
    };
    timeSlider.oninput = () => setTimeUI(parseFloat(timeSlider.value));
    document.querySelectorAll('[data-time]').forEach((btn) => {
      btn.onclick = () => setTimeUI(parseFloat(btn.dataset.time));
    });

    // Weather presets
    document.querySelectorAll('[data-weather]').forEach((btn) => {
      btn.onclick = () => {
        this.env.setWeather(btn.dataset.weather);
        document.querySelectorAll('[data-weather]').forEach((b) => b.classList.toggle('active', b === btn));
      };
    });

    // Live 4-Season Switcher (v24 #10!)
    document.querySelectorAll('[data-season]').forEach((btn) => {
      btn.onclick = () => {
        const s = btn.dataset.season;
        this.onSeasonChange?.(s);
        this.syncSeasonUI(s);
      };
    });

    // Quality tier
    const syncAoBtn = () => {
      const btn = document.getElementById('btn-toggle-ao');
      if (!btn || !this.getAoEnabled) return;
      const on = this.getAoEnabled();
      btn.textContent = on ? '🌑 实时 N8AO：开' : '🌑 实时 N8AO：关';
      btn.classList.toggle('active', on);
    };
    document.querySelectorAll('[data-quality]').forEach((btn) => {
      btn.onclick = () => {
        const preset = QUALITY_PRESETS[btn.dataset.quality];
        if (!preset) return;
        this.onQualityChange(preset);
        this.syncQualityUI(preset);
        syncAoBtn();
      };
    });
    const btnAo = document.getElementById('btn-toggle-ao');
    if (btnAo && this.onToggleAo) {
      btnAo.onclick = () => {
        this.onToggleAo();
        syncAoBtn();
      };
      syncAoBtn();
    }
    const btnDynDpr = document.getElementById('btn-toggle-dyn-dpr');
    if (btnDynDpr && this.perfMonitor) {
      btnDynDpr.onclick = () => {
        const next = !this.perfMonitor.dynamicDprEnabled;
        this.perfMonitor.setDynamicDprEnabled(next);
        btnDynDpr.textContent = next ? '⚡ 动态分辨率：开' : '⚡ 动态分辨率：关';
        btnDynDpr.classList.toggle('active', next);
      };
    }
    const btnDbg = document.getElementById('btn-toggle-debug');
    if (btnDbg && this.perfMonitor) {
      btnDbg.onclick = () => {
        const on = this.perfMonitor.toggleDebug();
        btnDbg.classList.toggle('active', on);
      };
    }
    const btnBench = document.getElementById('btn-run-bench');
    if (btnBench && this.perfMonitor) {
      btnBench.onclick = () => {
        document.getElementById('panel-settings')?.classList.add('hidden');
        this.perfMonitor.startBenchmark(36);
      };
    }

    // Sensitivity & walk speed
    const sensSlider = document.getElementById('slider-sens');
    sensSlider.oninput = () => {
      this.player.sensitivity = parseFloat(sensSlider.value);
      document.getElementById('sens-readout').textContent = this.player.sensitivity.toFixed(1);
    };
    const spdSlider = document.getElementById('slider-speed');
    const spdNames = { 1: '正常步行', 1.5: '快走', 2: '慢跑观光', 2.5: '骑行速度', 3: '极速漫游' };
    spdSlider.oninput = () => {
      this.player.speedMult = parseFloat(spdSlider.value);
      document.getElementById('speed-readout').textContent = spdNames[this.player.speedMult] || `${this.player.speedMult}x`;
    };

    // Live local AI .glb landmark preview loader inside Settings modal
    const glbInput = document.getElementById('inp-glb-file');
    const glbSelect = document.getElementById('sel-glb-slot');
    const glbStatus = document.getElementById('glb-status');
    if (glbInput && glbSelect && this.modelManager) {
      glbInput.onchange = async () => {
        const file = glbInput.files?.[0];
        if (!file) return;
        const slotId = glbSelect.value;
        if (glbStatus) glbStatus.textContent = `正在加载 ${file.name}…`;
        try {
          await this.modelManager.loadLocalFileIntoSlot(slotId, file);
          const lm = this.landmarks.find((l) => l.id === slotId);
          // 女神像沿用旧模型槽，导览地标则保留在校内中心广场。
          const target = slotId === 'peace_plaza' ? CAM_PRESETS.gate_island : lm?.spawn;
          if (target) {
            if (this.isInterior) this.onExitInterior();
            this.player.teleport(target.x, target.z, target.yaw, undefined, target.pitch ?? 0.06);
          }
          if (glbStatus) glbStatus.textContent = `✅ 已替换「${glbSelect.selectedOptions[0]?.textContent || slotId}」为 ${file.name}！正式发布请拷入 public/models/`;
          document.getElementById('panel-settings')?.classList.add('hidden');
        } catch (err) {
          if (glbStatus) glbStatus.textContent = `❌ 加载失败：${err.message}`;
        }
        glbInput.value = '';
      };
    }

    // Guide card buttons
    document.getElementById('btn-guide-close').onclick = () => {
      if (this.activeLandmark) this.dismissedId = this.activeLandmark.id;
      document.getElementById('guide-card').classList.add('hidden');
    };
    document.getElementById('btn-enter-interior').onclick = () => {
      if (this.activeLandmark?.interiorId) {
        this.onEnterInterior(this.activeLandmark.interiorId, this.activeLandmark);
      }
    };
    const doorPrompt = document.getElementById('door-prompt');
    if (doorPrompt) {
      doorPrompt.onclick = () => {
        if (this.activeLandmark?.interiorId && !this.isInterior) {
          this.onEnterInterior(this.activeLandmark.interiorId, this.activeLandmark);
        }
      };
    }
    document.getElementById('btn-exit-interior').onclick = () => this.onExitInterior();

    // Photo Mode 2.0 (Rule-of-Thirds Grid, Exposure, Focal Length mm, 6 Film Filters, Polaroid/Leica Frame)
    const fovToMm = (fov) => `${Math.round(24 / (2 * Math.tan((fov * Math.PI) / 360)))}mm`;
    const enterPhoto = () => {
      closeAllModals();
      this.player.photoMode = true;
      this.player._syncAvatarVisibility?.();
      document.body.classList.add('in-photo-mode');
      document.getElementById('hud').classList.add('hidden');
      document.getElementById('photo-ui').classList.remove('hidden');
      const mmEl = document.getElementById('fov-mm');
      if (mmEl) mmEl.textContent = fovToMm(this.camera.fov);
      if (document.pointerLockElement) document.exitPointerLock();
    };
    const exitPhoto = () => {
      this.player.photoMode = false;
      this.player._syncAvatarVisibility?.();
      document.body.classList.remove('in-photo-mode');
      this.camera.fov = 55;
      this.camera.updateProjectionMatrix();
      this.photoExposure = 1.0;
      const fovSl = document.getElementById('slider-fov');
      if (fovSl) fovSl.value = 55;
      const expSl = document.getElementById('slider-exposure');
      if (expSl) expSl.value = 1.0;
      const expEl = document.getElementById('exp-val');
      if (expEl) expEl.textContent = '0.0';
      document.getElementById('photo-ui').classList.add('hidden');
      document.getElementById('photo-ui').classList.remove('chrome-hidden');
      document.getElementById('hud').classList.remove('hidden');
      this._setFilter('none');
    };
    document.getElementById('btn-photo').onclick = enterPhoto;
    document.getElementById('btn-photo-exit').onclick = exitPhoto;
    document.getElementById('btn-photo-hide').onclick = () => {
      document.getElementById('photo-ui').classList.toggle('chrome-hidden');
    };
    const btnGrid = document.getElementById('btn-photo-grid');
    if (btnGrid) {
      btnGrid.onclick = () => {
        this.photoGridOn = !this.photoGridOn;
        document.getElementById('photo-grid')?.classList.toggle('hidden', !this.photoGridOn);
        btnGrid.classList.toggle('active', this.photoGridOn);
      };
    }
    document.getElementById('slider-fov').oninput = (e) => {
      const fov = parseFloat(e.target.value);
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
      const mmEl = document.getElementById('fov-mm');
      if (mmEl) mmEl.textContent = fovToMm(fov);
    };
    const expSlider = document.getElementById('slider-exposure');
    if (expSlider) {
      expSlider.oninput = (e) => {
        this.photoExposure = parseFloat(e.target.value);
        const ev = ((this.photoExposure - 1.0) * 3.3).toFixed(1);
        const expEl = document.getElementById('exp-val');
        if (expEl) expEl.textContent = `${ev >= 0 ? '+' : ''}${ev}`;
        this._applyPhotoCssFilter();
      };
    }
    document.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.onclick = () => this._setFilter(btn.dataset.filter);
    });
    document.getElementById('btn-shutter').onclick = () => this._takePhoto();

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.code === 'KeyM' && !this.player.photoMode) {
        if (document.pointerLockElement) document.exitPointerLock();
        togglePanel('panel-map');
      }
      else if (e.code === 'KeyP') { if (this.player.photoMode) exitPhoto(); else enterPhoto(); }
      else if (e.code === 'KeyT' && !this.player.photoMode && !this.isInterior) { this.toggleAutoTour(); }
      else if (e.code === 'Escape') {
        closeAllModals();
        if (this.player.photoMode) exitPhoto();
        else if (this.player.autoTour) this.stopAutoTour();
      }
      else if (e.code === 'KeyE' && this.activeLandmark?.interiorId && !this.isInterior) {
        this.onEnterInterior(this.activeLandmark.interiorId, this.activeLandmark);
      }
      else if (e.code === 'KeyF' && !this.player.photoMode && !this.isInterior) {
        toggleShuttle();
      }
      else if (e.code === 'KeyR' && !this.player.photoMode) {
        toggleBenchSit();
      }
      else if (e.code === 'KeyV' && !this.player.photoMode) {
        this.player.toggleMode();
        syncViewBtn();
      }
    });
  }

  _getPhotoFilterCss() {
    const base = {
      none: '',
      fresh: 'brightness(1.06) contrast(0.95) saturate(1.18) hue-rotate(-6deg)',
      fuji: 'contrast(1.09) saturate(1.12) sepia(0.10) hue-rotate(-4deg) brightness(1.02)',
      warm: 'sepia(0.24) contrast(1.08) saturate(1.16) brightness(1.02)',
      autumn: 'sepia(0.18) contrast(1.14) saturate(1.26) hue-rotate(-8deg)',
      bw: 'grayscale(1) contrast(1.22)',
    }[this.photoFilter] || '';
    const exp = Math.abs(this.photoExposure - 1.0) > 0.005 ? `brightness(${this.photoExposure.toFixed(2)})` : '';
    return [base, exp].filter(Boolean).join(' ') || 'none';
  }

  _applyPhotoCssFilter() {
    const cv = document.getElementById('game-canvas');
    if (!cv) return;
    cv.className = '';
    const css = this._getPhotoFilterCss();
    cv.style.filter = css === 'none' ? '' : css;
  }

  _setFilter(name) {
    this.photoFilter = name;
    this._applyPhotoCssFilter();
    document.querySelectorAll('[data-filter]').forEach((b) => b.classList.toggle('active', b.dataset.filter === name));
  }

  _takePhoto() {
    // Render one clean frame synchronously through the active pipeline (including bloom/tone-mapping)
    this.renderFrame();
    const src = this.renderer.domElement;
    const useWm = Boolean(document.getElementById('chk-watermark')?.checked);
    const wmStyle = document.getElementById('sel-wm-style')?.value || 'polaroid';
    const filterCss = this._getPhotoFilterCss();

    const seasonNames = { spring: '春樱', summer: '盛夏', autumn: '深秋金杏', winter: '暖冬' };
    const seasonLbl = seasonNames[this.env?.season] || '盛夏';
    const h = this.env?.timeHours ?? 10.2;
    const clockStr = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;
    const mm = Math.round(24 / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
    const zone = this.isInterior
      ? (document.getElementById('interior-name')?.textContent || '室内参观')
      : (document.getElementById('zone-label')?.textContent || '前湖校区');

    const out = document.createElement('canvas');
    if (useWm && wmStyle === 'polaroid') {
      // Leica / Polaroid Gallery White Frame with crisp EXIF typography!
      const sidePad = Math.round(src.width * 0.028);
      const topPad = sidePad;
      const chinH = Math.max(92, Math.round(src.height * 0.135));
      out.width = src.width + sidePad * 2;
      out.height = src.height + topPad + chinH;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#fcfbf8';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.filter = filterCss;
      ctx.drawImage(src, sidePad, topPad, src.width, src.height);
      ctx.filter = 'none';
      ctx.strokeStyle = 'rgba(15,23,42,0.12)';
      ctx.lineWidth = Math.max(1, Math.round(src.width * 0.0012));
      ctx.strokeRect(sidePad, topPad, src.width, src.height);

      const baseY = topPad + src.height + chinH * 0.48;
      const titleFs = Math.max(20, Math.round(src.width * 0.023));
      const subFs = Math.max(13, Math.round(src.width * 0.0135));
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 ${titleFs}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillText('南昌大学 · 前湖校区', sidePad + 4, baseY);
      ctx.fillStyle = '#64748b';
      ctx.font = `500 ${subFs}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillText(`${zone}  |  ${seasonLbl}  |  NANCHANG UNIVERSITY QIANHU CAMPUS`, sidePad + 4, baseY + titleFs * 0.98);

      // Right-aligned red Leica-style accent badge + focal length & time EXIF
      const rx = out.width - sidePad - 4;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#1e293b';
      ctx.font = `700 ${Math.round(titleFs * 0.82)}px ui-monospace, Menlo, Consolas, sans-serif`;
      ctx.fillText(`${mm}mm  f/2.0  ${clockStr}`, rx, baseY);
      ctx.fillStyle = '#94a3b8';
      ctx.font = `600 ${Math.round(subFs * 0.92)}px sans-serif`;
      ctx.fillText('NCU 3D PHOTO MODE', rx, baseY + titleFs * 0.98);
      const exifW = ctx.measureText(`${mm}mm  f/2.0  ${clockStr}`).width;
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(rx - exifW - titleFs * 0.65, baseY - titleFs * 0.28, Math.max(5, titleFs * 0.24), 0, Math.PI * 2);
      ctx.fill();
    } else {
      out.width = src.width;
      out.height = src.height;
      const ctx = out.getContext('2d');
      ctx.filter = filterCss;
      ctx.drawImage(src, 0, 0);
      ctx.filter = 'none';

      if (useWm) {
        const pad = Math.round(out.width * 0.025);
        const fs = Math.max(18, Math.round(out.width * 0.022));
        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.fillRect(0, out.height - fs * 2.4, out.width, fs * 2.4);
        ctx.fillStyle = '#ffffff';
        ctx.font = `600 ${fs}px "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.fillText('南昌大学 · 前湖校区', pad, out.height - fs * 0.85);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#fde68a';
        ctx.font = `500 ${Math.round(fs * 0.72)}px sans-serif`;
        ctx.fillText(`${zone} · ${seasonLbl} · ${mm}mm · ${clockStr}`, out.width - pad, out.height - fs * 0.9);
      }
    }

    const link = document.createElement('a');
    link.download = `NCU-Qianhu-${Date.now()}.png`;
    link.href = out.toDataURL('image/png');
    link.click();

    const toast = document.getElementById('photo-toast');
    toast.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => toast.classList.add('hidden'), 1800);
  }

  _populateLandmarkList() {
    const list = document.getElementById('landmark-list');
    list.innerHTML = '';
    for (const lm of this.landmarks) {
      const btn = document.createElement('button');
      btn.className = 'lm-item';
      btn.title=lm.desc;
      btn.innerHTML = `<span class="lm-index">${String(list.children.length+1).padStart(2,'0')}</span>
        <span class="lm-name">${shortTitle(lm)}</span><span class="lm-badge">${lm.tag}</span>↗`;
      btn.onclick = () => {
        if(this.guide.select(lm.spawn.x,lm.spawn.z,lm)) return;
        if (this.isInterior) this.onExitInterior();
        this.vehicles?.forceExit(this.player);
        const pitch = lm.id === 'library' ? 0.08 : lm.id === 'main_gate' ? -0.05 : -0.05;
        this.player.teleport(lm.spawn.x, lm.spawn.z, lm.spawn.yaw, undefined, pitch);
        this.dismissedId = null;
        document.getElementById('panel-map').classList.add('hidden');
      };
      list.appendChild(btn);
    }
  }

  travelToPoint(wx,wz) {
    if(this.guide.select(wx,wz))return;
    if (this.isInterior) this.onExitInterior();
    this.vehicles?.forceExit(this.player);
    const dest=mapArrival(wx,wz,this.landmarks,this.player.yaw);
    this.player.teleport(dest.x,dest.z,dest.yaw);
  }

  syncQualityUI(preset) {
    document.getElementById('quality-readout').textContent = preset.label;
    document.querySelectorAll('[data-quality]').forEach((b) => b.classList.toggle('active', b.dataset.quality === preset.id));
  }

  syncSeasonUI(season) {
    document.querySelectorAll('[data-season]').forEach((b) => b.classList.toggle('active', b.dataset.season === season));
  }

  syncTimeUI(h) {
    const sl = document.getElementById('slider-time');
    const rd = document.getElementById('time-readout');
    if (sl) sl.value = h;
    if (rd) {
      const hh = String(Math.floor(h)).padStart(2, '0');
      const mm = String(Math.round((h % 1) * 60) % 60).padStart(2, '0');
      rd.textContent = `${hh}:${mm}`;
    }
    document.querySelectorAll('[data-time]').forEach((c) => c.classList.toggle('active', Math.abs(+c.dataset.time - h) < 0.3));
  }

  _syncPassportBadge() {
    const n = this.collectedStamps.size;
    const lbl = document.getElementById('passport-lbl');
    if (lbl) lbl.textContent = `打卡 ${n}/${this.passportIds.length}`;
    const cnt = document.getElementById('passport-count');
    if (cnt) cnt.textContent = `${n}/${this.passportIds.length}`;
  }

  _unlockStamp(lm) {
    if (!lm || !this.passportIds.includes(lm.id) || this.collectedStamps.has(lm.id)) return;
    this.collectedStamps.add(lm.id);
    try { localStorage.setItem('ncu_qianhu_stamps_v1', JSON.stringify([...this.collectedStamps])); } catch {}
    this._syncPassportBadge();
    const toast = document.getElementById('stamp-toast');
    if (toast) {
      toast.textContent = `🏅 已点亮「${lm.name.split('（')[0]}」校徽印章 (${this.collectedStamps.size}/${this.passportIds.length})`;
      toast.classList.remove('hidden');
      clearTimeout(this._stampTimer);
      this._stampTimer = setTimeout(() => toast.classList.add('hidden'), 3200);
    }
  }

  _renderPassportModal() {
    const grid = document.getElementById('passport-grid');
    if (!grid) return;
    grid.innerHTML = '';
    this._syncPassportBadge();
    for (const id of this.passportIds) {
      const lm = this.landmarks.find((l) => l.id === id);
      if (!lm) continue;
      const done = this.collectedStamps.has(id);
      const btn = document.createElement('button');
      btn.className = `stamp-card${done ? ' collected' : ''}`;
      btn.innerHTML = `
        <div>
          <div class="stamp-name">${lm.name.split('（')[0]}</div>
          <div class="stamp-sub">${done ? '已打卡 · 点击重游' : '未打卡 · 点击前往'}</div>
        </div>
        <span class="stamp-seal">${done ? '✓ 已盖章' : '未解锁'}</span>
      `;
      btn.onclick = () => {
        if (this.isInterior) this.onExitInterior();
        this.player.teleport(lm.spawn.x, lm.spawn.z, lm.spawn.yaw, undefined, -0.04);
        document.getElementById('panel-passport')?.classList.add('hidden');
      };
      grid.appendChild(btn);
    }
  }

  _exportPostcard() {
    this.renderFrame();
    const src = this.renderer.domElement;
    const W = 1280, H = 900;
    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const ctx = out.getContext('2d');
    // Archival warm ivory postcard paper
    ctx.fillStyle = '#faf7f0';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(127, 29, 29, 0.24)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    // Live 3D campus photograph framed cleanly in top portion (1200x600)
    const photoX = 40, photoY = 38, photoW = 1200, photoH = 590;
    const srcAspect = src.width / Math.max(1, src.height);
    const dstAspect = photoW / photoH;
    let sx = 0, sy = 0, sw = src.width, sh = src.height;
    if (srcAspect > dstAspect) { sw = src.height * dstAspect; sx = (src.width - sw) * 0.5; }
    else { sh = src.width / dstAspect; sy = (src.height - sh) * 0.5; }
    ctx.drawImage(src, sx, sy, sw, sh, photoX, photoY, photoW, photoH);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(photoX, photoY, photoW, photoH);

    // Title & motto header below photo
    ctx.fillStyle = '#7f1d1d';
    ctx.font = '800 34px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('南昌大学 · 前湖校区 云游打卡明信片', 46, 682);
    ctx.fillStyle = '#475569';
    ctx.font = '500 17px "PingFang SC", "Microsoft YaHei", sans-serif';
    const dStr = new Date().toISOString().slice(0, 10);
    ctx.fillText(`格物致新 · 厚德泽人    |    打卡进度 ${this.collectedStamps.size}/${this.passportIds.length}    |    ${dStr}`, 46, 716);

    // Red-gold NCU 1921 commemorative wax seal on bottom right
    ctx.save();
    ctx.translate(1168, 704);
    ctx.fillStyle = '#991b1b';
    ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 15px "PingFang SC", sans-serif';
    ctx.fillText('南昌大学', 0, -10);
    ctx.font = '700 18px serif';
    ctx.fillText('1921', 0, 12);
    ctx.restore();

    // 10-landmark stamp strip along bottom!
    const pillW = 104, pillH = 54, gap = 14;
    this.passportIds.forEach((id, idx) => {
      const lm = this.landmarks.find((l) => l.id === id);
      const label = (lm?.name || id).split('（')[0].slice(0, 5);
      const done = this.collectedStamps.has(id);
      const px = 46 + idx * (pillW + gap);
      const py = 788;
      ctx.fillStyle = done ? '#fef2f2' : '#f1f5f9';
      ctx.strokeStyle = done ? '#dc2626' : '#cbd5e1';
      ctx.lineWidth = done ? 2.5 : 1.5;
      ctx.fillRect(px, py, pillW, pillH);
      ctx.strokeRect(px, py, pillW, pillH);
      ctx.fillStyle = done ? '#991b1b' : '#94a3b8';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `${done ? '700' : '500'} 14px "PingFang SC", sans-serif`;
      ctx.fillText(label, px + pillW * 0.5, py + 20);
      ctx.font = '600 11px sans-serif';
      ctx.fillText(done ? '★ 已打卡' : '待探索', px + pillW * 0.5, py + 40);
    });

    const link = document.createElement('a');
    link.download = `NCU-Qianhu-Postcard-${dStr}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
    const toast = document.getElementById('photo-toast');
    if (toast) {
      toast.textContent = '明信片已保存';
      toast.classList.remove('hidden');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => { toast.classList.add('hidden'); toast.textContent = '照片已保存'; }, 2000);
    }
  }

  setInteriorState(interiorId) {
    if (interiorId && this.player.autoTour) this.stopAutoTour();
    this.isInterior = Boolean(interiorId);
    this._lastDoorVis = false;
    this._nearBench = null;
    const banner = document.getElementById('interior-banner');
    const guide = document.getElementById('guide-card');
    const radar = document.querySelector('.radar-dock');
    const compass = document.getElementById('compass-bar');
    if (interiorId) {
      document.getElementById('interior-name').textContent = INTERIORS_META[interiorId]?.name || '室内场景';
      banner.classList.remove('hidden');
      guide.classList.add('hidden');
      document.getElementById('door-prompt')?.classList.add('hidden');
      document.getElementById('shuttle-prompt')?.classList.add('hidden');
      document.getElementById('sit-prompt')?.classList.add('hidden');
      radar?.classList.remove('hidden');
      const label=document.getElementById('zone-label');
      if(label) label.textContent='绿线 · 步行出口';
      this._mmTimer=1;
      compass?.classList.add('hidden');
    } else {
      this._lastZoneText = null;
      banner.classList.add('hidden');
      radar?.classList.remove('hidden');
      compass?.classList.remove('hidden');
    }
  }

  toggleAutoTour() {
    if (this.player.autoTour) this.stopAutoTour();
    else this.startAutoTour();
  }

  startAutoTour() {
    if (this.isInterior) this.onExitInterior();
    ['panel-env', 'panel-map', 'panel-settings', 'panel-passport', 'guide-card'].forEach((id) =>
      document.getElementById(id)?.classList.add('hidden')
    );
    if (document.pointerLockElement) document.exitPointerLock();

    if (this._savedTourTime == null) {
      this._savedTourTime = this.env.timeHours;
    }

    const syncTourTime = (h) => {
      if (typeof h !== 'number') return;
      this.env.setTime(h);
      const sl = document.getElementById('slider-time');
      const ro = document.getElementById('time-readout');
      if (sl) sl.value = h;
      if (ro) {
        const hh = String(Math.floor(h)).padStart(2, '0');
        const mm = String(Math.round((h % 1) * 60) % 60).padStart(2, '0');
        ro.textContent = `${hh}:${mm}`;
      }
      document.querySelectorAll('[data-time]').forEach((c) => c.classList.toggle('active', Math.abs(+c.dataset.time - h) < 0.3));
    };

    const stops = [
      {
        title: '正校门 · 亚洲第一大门与红砂岩长廊',
        duration: 7.5,
        time: 16.3,
        from: [191, 7.2, -47],
        to: [191, 5.4, -75],
        lookFrom: [191, 10.2, -108],
        lookTo: [191, 9.2, -108],
      },
      {
        title: '迎宾步道 · 走向中心广场',
        duration: 6, time: 9,
        from: [198, 4.4, -122], to: [191, 4.2, -188],
        lookFrom: [190, 7.0, -266], lookTo: [190, 8.4, -266],
      },
      {
        title: '中心广场 · 环池步道',
        duration: 6.5, time: 9.0,
        from: [202, 6.4, -233], to: [191, 4.6, -245],
        lookFrom: [190, 9.0, -266], lookTo: [190, 9.5, -266],
      },
      {
        title: '校训文化墙 · 山峦红岩长卷与青花樟树校徽',
        duration: 7.4,
        time: 15.6,
        from: [205.5, 5.1, -313.5],
        to: [190.5, 4.7, -317.5],
        lookFrom: [189.0, 5.7, -342.0],
        lookTo: [190.0, 5.5, -342.0],
      },
      {
        title: '前湖图书馆 · 深凹方窗与范曾题字主楼',
        duration: 7.8,
        time: 16.5,
        from: [-18.0, 9.0, -246.0],
        to: [-52.0, 6.8, -254.0],
        lookFrom: [-133.0, 32.0, -264.0],
        lookTo: [-133.0, 26.0, -264.0],
      },
      {
        title: '正气广场 · 临水观龙',
        duration: 7, time: 17.5,
        from: [503, 7.8, -488], to: [481.5, 4.2, -496],
        lookFrom: [481.5, 7.0, -539.5], lookTo: [481.5, 6.5, -539.5],
      },
      {
        title: '智慧之眼 · 钢构采光天窗与慧源楼拱廊',
        duration: 7.4,
        time: 16.1,
        from: [314.0, 7.2, -955.0],
        to: [302.0, 5.2, -967.0],
        lookFrom: [300.0, 10.2, -993.0],
        lookTo: [300.0, 8.8, -995.0],
      },
      {
        title: '润溪湖 · 花岗岩驳岸、石拱桥与湖心亭',
        duration: 8.0,
        time: 17.3,
        from: [340.0, 6.2, -1222.0],
        to: [358.0, 4.8, -1217.5],
        lookFrom: [392.0, 5.2, -1217.0],
        lookTo: [396.0, 4.8, -1216.5],
      },
      {
        title: '修贤园公寓 · 坡顶老虎窗与修贤广场',
        duration: 7.2,
        time: 15.9,
        from: [-534.0, 7.2, -122.0],
        to: [-520.0, 5.6, -134.0],
        lookFrom: [-524.0, 10.5, -170.0],
        lookTo: [-522.0, 9.2, -170.0],
      },
      {
        title: '璀璨前湖夜色 · 靛蓝夜空与暖光路灯',
        duration: 8.2,
        time: 21.0,
        from: [-32.0, 8.4, -256.0],
        to: [-64.0, 5.8, -262.0],
        lookFrom: [-133.0, 30.0, -264.0],
        lookTo: [-133.0, 24.0, -264.0],
      },
    ];

    const btnTour = document.getElementById('btn-tour');
    const banner = document.getElementById('tour-banner');
    const caption = document.getElementById('tour-caption');
    btnTour?.classList.add('tour-active');
    banner?.classList.remove('hidden');

    this.player.startAutoTour(stops, {
      onStopChange: (stop, idx, total) => {
        if (caption) {
          caption.textContent = `巡游 ${idx + 1}/${total} · ${stop.title} · 移动即可接管`;
        }
        syncTourTime(stop.time);
      },
      onExit: () => this._cleanupAutoTourUI(syncTourTime),
    });
  }

  stopAutoTour() {
    if (!this.player.autoTour) return;
    this.player.stopAutoTour(false);
  }

  _cleanupAutoTourUI(syncTourTime = null) {
    document.getElementById('btn-tour')?.classList.remove('tour-active');
    document.getElementById('tour-banner')?.classList.add('hidden');
    if (this._savedTourTime != null) {
      const restore = this._savedTourTime;
      this._savedTourTime = null;
      if (syncTourTime) syncTourTime(restore);
      else this.env.setTime(restore);
    }
  }

  update(dt) {
    // Cache DOM refs once (zero per-frame getElementById / layout thrashing!)
    if (!this._dom) {
      const mm = document.getElementById('minimap-canvas');
      this._dom = {
        mm,
        mmCtx: mm ? mm.getContext('2d') : null,
        doorBtn: document.getElementById('door-prompt'),
        shuttleBtn: document.getElementById('shuttle-prompt'),
        sitBtn: document.getElementById('sit-prompt'),
        compassDir: document.getElementById('compass-dir'),
        compassTarget: document.getElementById('compass-target'),
        carBtn: document.getElementById('car-prompt'),
        mobileCarBtn: document.getElementById('btn-car'),
        speedoHud: document.getElementById('speedo-hud'),
        speedoVal: document.getElementById('speedo-val'),
        speedoGear: document.getElementById('speedo-gear'),
        speedoName: document.getElementById('speedo-car-name'),
        speedoRpm: document.getElementById('speedo-rpm'),
        zoneBanner: document.getElementById('gta-zone-banner'),
        zoneBannerSub: document.getElementById('gta-zone-sub'),
        zoneBannerTitle: document.getElementById('gta-zone-title'),
        cardEl: document.getElementById('guide-card'),
        zoneLbl: document.getElementById('zone-label'),
        fpsEl: document.getElementById('fps-readout'),
        posEl: document.getElementById('pos-readout'),
      };
      this._mmTimer = 1;
      this._mmLastX = Infinity;
      this._mmLastZ = Infinity;
      this._mmLastYaw = Infinity;
      this._lastZoneText = '';
      this._lastBannerId = '';
      this._bannerTimer = null;
      this._lastDoorText = '';
      this._lastDoorVis = false;
      this._lastCarVis = false;
      this._lastCarText = '';
      this._lastDriving = false;
    }

    // GTA Bottom-Left GPS Radar — shows campus roads + orange sports car blips + cyan heading arrow!
    this.guide.update();
    this._mmTimer += dt;
    const { mm, mmCtx, doorBtn, carBtn, mobileCarBtn, speedoHud, speedoVal, speedoGear, speedoName, speedoRpm, zoneBanner, zoneBannerSub, zoneBannerTitle, cardEl, zoneLbl, fpsEl, posEl } = this._dom;
    const driving = Boolean(this.vehicles?.isDriving);
    if (mmCtx && this.isInterior && this._mmTimer>=.12) {
      this.roomPlan?.(mmCtx);
      this._mmTimer=0;
      this._mmLastX=Infinity;
    }
    if (mm && mmCtx && !this.isInterior && this._mmTimer >= 0.066) {
      const moved =
        Math.abs(this.player.pos.x - this._mmLastX) > 0.3 ||
        Math.abs(this.player.pos.z - this._mmLastZ) > 0.3 ||
        Math.abs(this.player.yaw - this._mmLastYaw) > 0.025 ||
        driving;
      if (moved) {
        this._mmTimer = 0;
        this._mmLastX = this.player.pos.x;
        this._mmLastZ = this.player.pos.z;
        this._mmLastYaw = this.player.yaw;
        const W = mm.width, H = mm.height;
        const [mx, my] = this._worldToMap(this.player.pos.x, this.player.pos.z, this.miniMapBase.width, this.miniMapBase.height);
        const cropW = driving ? 220 : 168;
        const cropH = cropW * (H / W);
        mmCtx.fillStyle = '#0c1626';
        mmCtx.fillRect(0, 0, W, H);
        mmCtx.drawImage(this.miniMapBase, mx - cropW / 2, my - cropH / 2, cropW, cropH, 0, 0, W, H);

        // Draw bright orange car icons on radar
        if (this.vehicles?.cars) {
          for (const car of this.vehicles.cars) {
            if (car === this.vehicles.activeCar) continue;
            const [cx, cy] = this._worldToMap(car.pos.x, car.pos.z, this.miniMapBase.width, this.miniMapBase.height);
            const sx = ((cx - (mx - cropW / 2)) / cropW) * W;
            const sy = ((cy - (my - cropH / 2)) / cropH) * H;
            if (sx < -6 || sx > W + 6 || sy < -6 || sy > H + 6) continue;
            mmCtx.fillStyle = '#fb923c';
            mmCtx.strokeStyle = '#0f172a';
            mmCtx.lineWidth = 1.6;
            mmCtx.beginPath();
            mmCtx.arc(sx, sy, 4.5, 0, Math.PI * 2);
            mmCtx.fill(); mmCtx.stroke();
          }
        }

        if(this.guide.points.length){
          mmCtx.beginPath();mmCtx.moveTo(W/2,H/2);
          for(const [x,z] of this.guide.points){
            const [dx,dz]=this._worldToMap(x,z,this.miniMapBase.width,this.miniMapBase.height);
            mmCtx.lineTo(W*(.5+(dx-mx)/cropW),H*(.5+(dz-my)/cropH));
          }
          mmCtx.lineWidth=5;mmCtx.strokeStyle='white';mmCtx.stroke();
          mmCtx.lineWidth=3;mmCtx.strokeStyle='#0277cf';mmCtx.stroke();
        }
        for(const door of this.entrances||[]){
          const [dx,dz]=this._worldToMap(door.x,door.z,this.miniMapBase.width,this.miniMapBase.height);
          const x=W*(.5+(dx-mx)/cropW),y=H*(.5+(dz-my)/cropH);
          if(x<0||x>W||y<0||y>H)continue;
          mmCtx.save();mmCtx.translate(x,y);mmCtx.rotate(-door.yaw);
          mmCtx.strokeStyle='#fff';mmCtx.lineWidth=6;mmCtx.beginPath();
          mmCtx.moveTo(-6,4);mmCtx.lineTo(-6,-3);mmCtx.lineTo(6,-3);mmCtx.lineTo(6,4);mmCtx.stroke();
          mmCtx.strokeStyle='#116c53';mmCtx.lineWidth=3;mmCtx.stroke();mmCtx.restore();
        }
        // Player / vehicle directional arrow at radar center
        const arrowYaw = driving && this.vehicles.activeCar ? this.vehicles.activeCar.yaw : this.player.yaw;
        mmCtx.save();
        mmCtx.translate(W / 2, H / 2);
        mmCtx.rotate(-arrowYaw);
        mmCtx.fillStyle = driving ? '#fb923c' : '#e65521';
        mmCtx.beginPath(); mmCtx.moveTo(0, -9); mmCtx.lineTo(6.5, 7); mmCtx.lineTo(0, 3.5); mmCtx.lineTo(-6.5, 7); mmCtx.closePath();
        mmCtx.fill();
        mmCtx.strokeStyle = '#ffffff'; mmCtx.lineWidth = 1.6; mmCtx.stroke();
        mmCtx.restore();
      }
    }

    // GTA Car prompt & Speedometer HUD
    if (this.vehicles && !this.isInterior && !this.player.photoMode) {
      const showPrompt = !driving && Boolean(this.vehicles.nearestCar) && this.vehicles.nearestDist <= 5.8;
      if (carBtn) {
        if (showPrompt !== this._lastCarVis) {
          this._lastCarVis = showPrompt;
          carBtn.classList.toggle('hidden', !showPrompt);
        }
        if (showPrompt) {
          const txt = `🏎️ 按 F 驾驶 ${this.vehicles.nearestCar.name}`;
          if (txt !== this._lastCarText) {
            this._lastCarText = txt;
            carBtn.textContent = txt;
          }
        }
      }
      if (mobileCarBtn) {
        const showMobileCar = driving || showPrompt;
        mobileCarBtn.classList.toggle('hidden', !showMobileCar);
        mobileCarBtn.classList.toggle('active', driving);
      }
      if (speedoHud) {
        if (driving !== this._lastDriving) {
          this._lastDriving = driving;
          speedoHud.classList.toggle('hidden', !driving);
          if (driving && speedoName) speedoName.textContent = this.vehicles.activeCar?.name || '法拉利 458';
        }
        if (driving) {
          const kmh = Math.round(this.vehicles.getSpeedKmh());
          if (speedoVal) speedoVal.textContent = String(kmh);
          if (speedoGear) speedoGear.textContent = this.vehicles.getGear();
          if (speedoRpm) {
            const rpmPct = Math.min(100, Math.max(10, Math.round(12 + (kmh / 96) * 88)));
            speedoRpm.style.width = `${rpmPct}%`;
          }
        }
      }
    } else if (speedoHud && this._lastDriving) {
      this._lastDriving = false;
      speedoHud.classList.add('hidden');
      carBtn?.classList.add('hidden');
      this._lastCarVis = false;
    }

    if (this.isInterior && this._dom.sitBtn) {
      const sitting = this.player.sittingBench;
      this._nearBench = sitting ? null : this.indoorSeat?.(this.player.pos);
      const btn = this._dom.sitBtn;
      btn.classList.toggle('hidden', this.player.photoMode || !(sitting || this._nearBench));
      btn.textContent = sitting ? '按 R 起身' : '按 R 就座 · ' + (this._nearBench?.name || '');
    }
    // Proximity landmark detection, auto-stamp passport, campus shuttle/bench prompts & top navigation compass!
    if (!this.isInterior && !this.player.photoMode) {
      let nearest = null;
      let bestDist = Infinity;
      let nearestTarget = null;
      let nearestTargetDist = Infinity;
      for (const lm of this.landmarks) {
        const d = Math.hypot(this.player.pos.x - lm.x, this.player.pos.z - lm.z);
        if (d < lm.radius && d < bestDist) { nearest = lm; bestDist = d; }
        if (d > 24 && d < nearestTargetDist && (!this.collectedStamps.has(lm.id) || this.collectedStamps.size >= this.passportIds.length)) {
          nearestTargetDist = d;
          nearestTarget = lm;
        }
      }
      if (nearest) this._unlockStamp(nearest);

      // Top Navigation Compass update
      const { compassDir, compassTarget, shuttleBtn, sitBtn } = this._dom;
      if (compassDir && compassTarget) {
        const dirs = ['北', '西北', '西', '西南', '南', '东南', '东', '东北'];
        const normYaw = ((this.player.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const dirIdx = Math.round(normYaw / (Math.PI / 4)) % 8;
        compassDir.textContent = dirs[dirIdx];
        if (this.player.ridingShuttle) {
          compassTarget.textContent = `🚌 小白车 · ${this.player.ridingShuttle.routeName}`;
        } else if (this.player.sittingBench) {
          compassTarget.textContent = `🪑 ${this.player.sittingBench.name}`;
        } else if (nearestTarget) {
          const bearing = Math.atan2(-(nearestTarget.x - this.player.pos.x), -(nearestTarget.z - this.player.pos.z));
          let rel = ((bearing - this.player.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
          if (rel < -Math.PI) rel += Math.PI * 2;
          const arrows = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'];
          const aIdx = (Math.round(rel / (Math.PI / 4)) + 8) % 8;
          compassTarget.textContent = `距 ${nearestTarget.name.split('（')[0]} ${Math.round(nearestTargetDist)}m ${arrows[aIdx]}`;
        }
      }

      // Rideable Campus Shuttle & Scenic Bench contextual pills
      const transferring = this.player.shuttleTransfer;
      const riding = Boolean(this.player.ridingShuttle);
      const sitting = Boolean(this.player.sittingBench);
      this._nearShuttle = (!transferring && !riding && !sitting && this.campusLife)
        ? this.campusLife.findNearestShuttleOrStop(this.player.pos.x, this.player.pos.z)
        : null;
      this._nearBench = (!transferring && !riding && !sitting && !this._nearShuttle && this.campusLife)
        ? this.campusLife.findNearestBench(this.player.pos.x, this.player.pos.z)
        : null;
      if (shuttleBtn) {
        const showSh = Boolean(transferring) || riding || Boolean(this._nearShuttle);
        shuttleBtn.classList.toggle('hidden', !showSh);
        if (showSh) {
          shuttleBtn.textContent = transferring ? (transferring.boarding ? '🚌 正在上车' : '🚶 正在下车') : riding
            ? '🚶 按 F 下车步行（正在环校观光）'
            : `🚌 按 F 搭乘校园小白车（${this._nearShuttle.label}）`;
        }
      }
      if (sitBtn) {
        const showSit = sitting || Boolean(this._nearBench);
        sitBtn.classList.toggle('hidden', !showSit);
        if (showSit) {
          sitBtn.textContent = sitting
            ? '🚶 按 R 起身漫步'
            : `🪑 按 R 坐下看风景（${this._nearBench.name}）`;
        }
      }
      if (nearest !== this.activeLandmark) {
        this.activeLandmark = nearest;
        if (!nearest) this.dismissedId = null;
        if (nearest && nearest.id !== this._lastBannerId && zoneBanner) {
          this._lastBannerId = nearest.id;
          if (zoneBannerSub) zoneBannerSub.textContent = `南昌大学前湖校区 · ${nearest.tag}`;
          if (zoneBannerTitle) zoneBannerTitle.textContent = nearest.name.split('（')[0];
          zoneBanner.classList.add('show');
          clearTimeout(this._bannerTimer);
          this._bannerTimer = setTimeout(() => zoneBanner.classList.remove('show'), 3200);
        }
        // Only pop guide card for enterable interiors on foot (keeps Main Gate & cruising 100% cinematic!)
        if (!driving && nearest && nearest.interiorId && nearest.id !== this.dismissedId) {
          document.getElementById('guide-tag').textContent = nearest.tag;
          document.getElementById('guide-title').textContent = nearest.name;
          document.getElementById('guide-desc').textContent = nearest.desc;
          document.getElementById('btn-enter-interior').classList.toggle('hidden', !nearest.interiorId);
          cardEl.classList.remove('hidden');
        } else {
          cardEl.classList.add('hidden');
        }
      }
      const atDoor = this.entrances?.some(d=>Math.hypot(this.player.pos.x-d.x,this.player.pos.z-d.z)<6);
      if (driving || atDoor) {
        cardEl?.classList.add('hidden');
      }
      if (doorBtn) {
        const showDoor = !driving && !sitting && !transferring && !riding && Boolean(nearest?.interiorId) && cardEl.classList.contains('hidden');
        if (showDoor !== this._lastDoorVis) {
          this._lastDoorVis = showDoor;
          doorBtn.classList.toggle('hidden', !showDoor);
        }
        if (showDoor) {
          const txt = atDoor ? '向前走进门 · 点此快捷进入' : '走至门前自动进入 · E 快捷进入';
          if (txt !== this._lastDoorText) {
            this._lastDoorText = txt;
            doorBtn.textContent = txt;
          }
        }
      }
      if (zoneLbl) {
        const zTxt = nearest ? nearest.name.split('（')[0] : '前湖校区';
        if (zTxt !== this._lastZoneText) {
          this._lastZoneText = zTxt;
          zoneLbl.textContent = zTxt;
        }
      }
    }

    // FPS & GPU telemetry readout (updated 2x/sec)
    this.fpsFrames++;
    this.fpsTimer += dt;
    if (this.fpsTimer >= 0.5) {
      const fps = Math.round(this.fpsFrames / this.fpsTimer);
      if (fpsEl) {
        const info = this.renderer?.info?.render;
        const trisK = info ? (info.triangles / 10000).toFixed(1) : '0';
        const calls = info ? info.calls : 0;
        fpsEl.textContent = `${fps} (${trisK}万面/${calls}DC)`;
      }
      if (posEl) posEl.textContent = `${Math.round(this.player.pos.x)}, ${Math.round(this.player.pos.z)}`;
      this.fpsFrames = 0;
      this.fpsTimer = 0;
    }
  }
}
