import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/**
 * Plug-and-play Custom AI / Blender 3D Landmark (.glb) Loader:
 * - Reads ./models/manifest.json and swaps any enabled landmark's procedural fallback
 *   with your real Hunyuan3D / Tripo3D / Meshy / Blender .glb model automatically!
 * - Supports Draco & Meshopt compressed .glb files locally (zero external CDN needed)
 * - Auto-scales to real-world campus meters, grounds min.y cleanly onto the plaza,
 *   calibrates PBR roughness & HDRI envMapIntensity, enables shadows, and preserves
 *   plazas, reflecting pools, camphor avenues, and enterable doorway portals!
 */
export class CustomModelManager {
  constructor() {
    this.loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('./draco/');
    this.loader.setDRACOLoader(draco);
    this.loader.setMeshoptDecoder(MeshoptDecoder);
    this.manifest = {};
    this.slots = new Map(); // landmarkId -> { anchor, fallbackGroup, customGroup, cfg, landmark }
  }

  async loadManifest() {
    try {
      const res = await fetch('./models/manifest.json', { cache: 'no-cache' });
      if (!res.ok) return {};
      const data = await res.json();
      this.manifest = data.landmarks || {};
      return this.manifest;
    } catch {
      this.manifest = {};
      return {};
    }
  }

  /**
   * Registers a landmark slot so a custom .glb can cleanly replace only the architectural mesh
   * while keeping plaza flooring, reflecting pools, hedges, and doorway portals intact.
   */
  registerSlot(id, { anchor, fallbackGroup, landmark, defaultTarget = {} }) {
    if (anchor) anchor.userData.batchBoundary = true;
    if (fallbackGroup) fallbackGroup.userData.batchBoundary = true;
    this.slots.set(id, { anchor, fallbackGroup, customGroup: null, landmark, defaultTarget });
  }

  _normalizeAndCalibrate(sceneRoot, cfg = {}, defaultTarget = {}) {
    const wrapper = new THREE.Group();
    wrapper.name = 'custom-glb-wrapper';
    wrapper.userData.noBatch = true;

    // Enable crisp shadows & calibrate AI-exported PBR material response to our real HDRI + AgX lighting
    const roughMult = cfg.roughnessMult ?? 1.0;
    const envInt = cfg.envMapIntensity ?? 0.95;
    sceneRoot.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        if ('envMapIntensity' in m) m.envMapIntensity = envInt;
        if (m.normalMap && cfg.normalScale != null) {
          m.normalScale.setScalar(cfg.normalScale);
        }
        if ('roughness' in m && roughMult !== 1.0) {
          m.roughness = THREE.MathUtils.clamp(m.roughness * roughMult, 0.08, 1.0);
        }
        m.needsUpdate = true;
      }
    });

    // Compute exact model bounding box before scaling
    sceneRoot.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(sceneRoot);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    // Center X/Z and snap lowest point (min.y) cleanly to y = 0 (ground plane)
    if (![size.x, size.y, size.z, center.x, center.z, box.min.y].every(Number.isFinite) || size.lengthSq() < 1e-8) {
      throw new Error('Landmark model has empty or invalid bounds');
    }
    sceneRoot.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));

    // Scale proportionally to real-world campus meters
    let scale = cfg.scale ?? 1.0;
    const targetH = cfg.targetHeight ?? defaultTarget.targetHeight;
    const targetW = cfg.targetWidth ?? defaultTarget.targetWidth;
    if (cfg.scale == null) {
      if (targetW && Math.max(size.x, size.z) > 0.001) scale = targetW / Math.max(size.x, size.z);
      else if (targetH && size.y > 0.001) scale = targetH / size.y;
    }

    const inner = new THREE.Group();
    inner.add(sceneRoot);
    inner.scale.set(
      scale * (cfg.scaleX ?? defaultTarget.scaleX ?? 1.0),
      scale * (cfg.scaleY ?? defaultTarget.scaleY ?? 1.0),
      scale * (cfg.scaleZ ?? defaultTarget.scaleZ ?? 1.0),
    );
    inner.rotation.y = ((cfg.rotYDeg ?? defaultTarget.rotYDeg ?? 0) * Math.PI) / 180;
    inner.position.set(
      cfg.offsetX ?? defaultTarget.offsetX ?? 0,
      cfg.offsetY ?? defaultTarget.offsetY ?? 0,
      cfg.offsetZ ?? defaultTarget.offsetZ ?? 0,
    );
    wrapper.add(inner);
    return wrapper;
  }

  /**
   * Loads all enabled entries from public/models/manifest.json in parallel.
   */
  async applyAllEnabled() {
    const entries = Object.entries(this.manifest).filter(([, cfg]) => cfg && cfg.enabled && cfg.file);
    await Promise.all(
      entries.map(async ([id, cfg]) => {
        const slot = this.slots.get(id);
        if (!slot) return;
        try {
          const gltf = await this.loader.loadAsync(`./models/${cfg.file}`);
          this._mountIntoSlot(slot, gltf.scene, cfg);
          console.info(`[NCU Models] Mounted custom .glb for "${id}" (${cfg.file})`);
        } catch (err) {
          console.warn(`[NCU Models] Could not load ./models/${cfg.file} for "${id}", keeping fallback:`, err.message);
        }
      }),
    );
  }

  /**
   * Allows live instant preview of ANY local .glb file dropped or chosen in the browser!
   */
  async loadLocalFileIntoSlot(landmarkId, file) {
    const slot = this.slots.get(landmarkId);
    if (!slot) throw new Error(`未知地标槽位：${landmarkId}`);
    const url = URL.createObjectURL(file);
    try {
      const gltf = await this.loader.loadAsync(url);
      const cfg = this.manifest[landmarkId] || {};
      this._mountIntoSlot(slot, gltf.scene, cfg);
      return true;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  _mountIntoSlot(slot, sceneRoot, cfg) {
    const mounted = this._normalizeAndCalibrate(sceneRoot, cfg, slot.defaultTarget);
    if (slot.customGroup) {
      slot.anchor.remove(slot.customGroup);
      slot.customGroup = null;
    }
    slot.customGroup = mounted;
    slot.anchor.add(mounted);
    if (slot.fallbackGroup) slot.fallbackGroup.visible = false;
  }
}
