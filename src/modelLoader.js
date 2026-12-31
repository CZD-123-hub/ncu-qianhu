import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// 模型目录允许缓存七天。教学楼沿用旧文件名，精模和预览必须同步换版。
const updatedModels = new Set(['teaching_1.glb','teaching_1.lod.glb','teaching_2.glb','teaching.lod.glb','teaching-north.glb','teaching-north.lod.glb']);
const v333Polished = new Set([
  'office-atrium','office-north','office-south','office-edu','pool-drum','pool-hall',
  'zhihua-s','zhihua-n','arts','concert','civil','mechanical','mech-college',
  'science','materials','waijing-south','humanities-east','grad-school','canteen-west-main',
]);
const v334Polished = new Set([
  'life','laboratory','rotunda','environment','lib-south-annex','journalism',
  'humanities-mid','law-building','pubadmin-building','econ-mgmt','tourism-college',
  'software','civil-west','east-materials','east-food','east-chem',
  'med-teaching-1','med-basic-lab','teaching-east','lab-west-1','lab-west-2','lab-west-3',
  'canteen-west-annex','dorm-xx-1','dorm-xx-2','dorm-xx-3','dorm-xx-4','dorm-xx-5','dorm-xx-6','dorm-xx-7',
  'dorm-tj-1','dorm-tj-2','dorm-tj-3','campus-hospital','commercial-mall','dorm-ne-1',
  'med-west-wing','med-zhuanhua','med-queen-mary','med-dorm-1',
  'dorm-lake-1','dorm-lake-2','dorm-ne-2','dorm-ne-3','dorm-ne-4','dorm-ne-5','dorm-ne-6',
  'sci-wing-1','sci-wing-2','west-corridor-wing','west-gate-wing','central-hall-w','central-hall-e',
  'east-eng-main','east-eng-north','east-sports-north','east-mech-hall',
  'med-dorm-2','med-dorm-3','med-dorm-4','med-dorm-5','med-dorm-6','med-south-lab',
]);
const modelUrl = file => {
  const base = file.replace(/(?:\.lod)?\.glb$/, '');
  return './models/' + file + (/^library(?:\.lod)?\.glb$/.test(file) ? '?v=309' : file==='wisdom_eye.glb' ? '?v=319' : v334Polished.has(base) ? '?v=334' : v333Polished.has(base) ? '?v=333' : /^information(\.lod)?\.glb$/.test(file) ? '?v=313' : updatedModels.has(file) ? '?v=312' : '');
};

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
  constructor(env = null) {
    this.env = env;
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
  registerSlot(id, { anchor, fallbackGroup, overlay, finishes, landmark, streamRadius=0, defaultTarget = {} }) {
    if (anchor) anchor.userData.batchBoundary = true;
    if (fallbackGroup) fallbackGroup.userData.batchBoundary = true;
    this.slots.set(id, { anchor, fallbackGroup, overlay, finishes, customGroup: null, landmark, streamRadius, defaultTarget });
  }

  _applyFinishes(slot,scene){
    if(!slot.finishes)return;
    scene.traverse(node=>{
      if(!node.isMesh||!node.material)return;
      const name=node.material.name;
      if(name==='Curtain'||name==='Glass'){
        node.material.roughness=Math.min(node.material.roughness??.2,.11);
        node.material.metalness=Math.max(node.material.metalness??.5,.68);
        node.material.envMapIntensity=2.25;
        node.material.needsUpdate=true;
      }else if(name==='Light'){
        // v333 DUT-style warmstrip: quiet architectural louver by day, warm inhabited ceiling glow at dusk/night!
        node.material.emissive=new THREE.Color('#ffdca0');
        node.material.emissiveIntensity=0;
        node.material.roughness=.45;
        this.env?.registerBuildingMaterial?.(node.material);
        node.material.needsUpdate=true;
      }else if(name==='Brass'||name==='Bronze'){
        node.material.envMapIntensity=1.65;
        node.material.needsUpdate=true;
      }
      const finish=slot.finishes[name];
      if(!finish)return;
      if(['Porcelain','Ivory','Clay','Granite','Slate','Ash','Zinc','Masonry','CastStone'].includes(name)){
        if(finish.map)node.material.map=finish.map;
        if(finish.normalMap)node.material.normalMap=finish.normalMap;
        if(finish.roughnessMap)node.material.roughnessMap=finish.roughnessMap;
        if(finish.normalScale&&node.material.normalScale)node.material.normalScale.copy(finish.normalScale);
        node.material.needsUpdate=true;
      }else node.material=finish;
    });
  }

  _normalizeAndCalibrate(sceneRoot, cfg = {}, defaultTarget = {}) {
    const wrapper = new THREE.Group();
    wrapper.name = 'custom-glb-wrapper';
    wrapper.userData.noBatch = true;

    // Enable crisp shadows & calibrate Blender / AI-exported PBR material response to our real HDRI + AgX lighting
    const roughMult = cfg.roughnessMult ?? 1.0;
    const envInt = cfg.envMapIntensity ?? 0.95;
    sceneRoot.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const hasColorAttr = Boolean(obj.geometry?.attributes?.color);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        if (hasColorAttr && 'vertexColors' in m) m.vertexColors = true;
        if ('envMapIntensity' in m) {
          const isGlass = ('roughness' in m && m.roughness <= 0.24 && 'metalness' in m && m.metalness >= 0.5);
          m.envMapIntensity = isGlass ? Math.max(envInt, 1.95) : envInt;
        }
        if (m.normalMap && cfg.normalScale != null) {
          m.normalScale.setScalar(cfg.normalScale);
        }
        if ('roughness' in m && roughMult !== 1.0) {
          m.roughness = THREE.MathUtils.clamp(m.roughness * roughMult, 0.08, 1.0);
        }
        m.needsUpdate = true;
      }
    });

    const inner = new THREE.Group();
    if (cfg.preserveOrigin) {
      // Blender architectural models authored in exact local landmark meters (1:1 origin & scale)
      sceneRoot.position.set(0, 0, 0);
      const scale = cfg.scale ?? 1.0;
      inner.add(sceneRoot);
      inner.scale.set(
        scale * (cfg.scaleX ?? 1.0),
        scale * (cfg.scaleY ?? 1.0),
        scale * (cfg.scaleZ ?? 1.0),
      );
      inner.rotation.y = ((cfg.rotYDeg ?? 0) * Math.PI) / 180;
      inner.position.set(cfg.offsetX ?? 0, cfg.offsetY ?? 0, cfg.offsetZ ?? 0);
      wrapper.add(inner);
      return wrapper;
    }

    // Compute exact model bounding box before scaling
    sceneRoot.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(sceneRoot);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    // Center X/Z and snap lowest point (min.y) cleanly to y = 0 (ground plane)
    sceneRoot.position.set(-center.x, -box.min.y, -center.z);

    // Scale proportionally to real-world campus meters
    let scale = cfg.scale ?? 1.0;
    const targetH = cfg.targetHeight ?? defaultTarget.targetHeight;
    const targetW = cfg.targetWidth ?? defaultTarget.targetWidth;
    if (cfg.scale == null) {
      if (targetW && size.x > 0.001) scale = targetW / Math.max(size.x, size.z);
      else if (targetH && size.y > 0.001) scale = targetH / size.y;
    }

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
        if (!slot||slot.streamRadius) return;
        try {
          const file = cfg.previewFile || cfg.file;
          const gltf = await this.loader.loadAsync(modelUrl(file));
          // 烘焙遮蔽使用顶点色，动态幕墙沿用昼夜材质。自选模型不走此映射。
          this._mountIntoSlot(slot, gltf.scene, cfg);
          this._applyFinishes(slot,gltf.scene);
          if (cfg.previewFile) slot.preview = slot.customGroup;
          console.info('[NCU Models] Mounted', file);
        } catch (err) {
          console.warn(`[NCU Models] Could not load ./models/${cfg.file} for "${id}", keeping fallback:`, err.message);
        }
      }),
    );
  }

  /**
   * Stream the detailed sculptures only on approach. Preserve the lighter model
   * across failed loads and respect changes made through the local model picker.
   */
  updateDetail(pos, quality, renderer) {
    // 预览保持可见。相邻分区同帧进入时优先下载最近的一座，避免多份高清包同时解码。
    let candidate,nearest=280,busy=false;
    const allow = quality.id !== 'low' && !navigator.connection?.saveData;
    const previewLimit=allow?Infinity:480;
    for (const [id, slot] of this.slots) {
      // 远端校区无需阻塞首屏。先请求轻量外壳，细节仍经过全局高清队列。
      if(slot.streamRadius&&!slot.customGroup&&!slot.pending&&performance.now()>=(slot.retryAt||0)){
        const cfg=this.manifest[id];
        if(cfg?.enabled&&cfg.previewFile&&Math.hypot(pos.x-slot.landmark.x,pos.z-slot.landmark.z)<Math.min(slot.streamRadius,previewLimit)){
          slot.pending=this.loader.loadAsync(modelUrl(cfg.previewFile)).then(({scene})=>{
            if(slot.customGroup)return;
            this._mountIntoSlot(slot,scene,cfg);
            this._applyFinishes(slot,scene);
            slot.preview=slot.customGroup;
            renderer.shadowMap.needsUpdate=true;
            console.info('[NCU Models] Mounted',cfg.previewFile);
          }).catch(()=>{slot.retryAt=performance.now()+30000}).finally(()=>{slot.pending=null});
        }
      }
      if (!slot.preview) continue;
      const d = Math.hypot(pos.x - slot.landmark.x, pos.z - slot.landmark.z);
      if(slot.pending)busy=true;
      if (slot.full) {
        const near = allow && d < (slot.full.visible ? 240 : 195);
        if (near !== slot.full.visible) renderer.shadowMap.needsUpdate = true;
        slot.preview.visible = !near;
        slot.full.visible = near;
      } else if (allow && d < nearest && !slot.pending && performance.now() >= (slot.retryAt || 0)) {
        candidate={id,slot};
        nearest=d;
      }
    }
    if(candidate&&!busy){
        const {id,slot}=candidate;
        const cfg = this.manifest[id];
        slot.pending = this.loader.loadAsync(modelUrl(cfg.file)).then(({scene}) => {
          if (!slot.preview) return;
          slot.full = this._normalizeAndCalibrate(scene, cfg, slot.defaultTarget);
          this._applyFinishes(slot,scene);
          slot.full.visible = false;
          slot.anchor.add(slot.full);
        }).catch(() => {
          slot.retryAt = performance.now() + 60000;
        }).finally(() => { slot.pending = null; });
    }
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
      const cfg = slot.overlay ? {} : this.manifest[landmarkId] || {};
      this._mountIntoSlot(slot, gltf.scene, cfg);
      if(slot.overlay)slot.overlay.visible=false;
      return true;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  _mountIntoSlot(slot, sceneRoot, cfg) {
    if (slot.full) slot.anchor.remove(slot.full);
    slot.preview = slot.full = null;
    if (slot.customGroup) {
      slot.anchor.remove(slot.customGroup);
      slot.customGroup = null;
    }
    const mounted = this._normalizeAndCalibrate(sceneRoot, cfg, slot.defaultTarget);
    slot.customGroup = mounted;
    slot.anchor.add(mounted);
    if (slot.fallbackGroup) slot.fallbackGroup.visible = false;
  }
}
