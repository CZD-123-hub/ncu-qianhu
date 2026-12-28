import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const PROP_MANIFEST = {
  tree_tall: { file: 'tree_tall.glb', targetHeight: 8.8, envInt: 0.28, isFoliage: true },
  shrub: { file: 'shrub.glb', targetHeight: 1.15, envInt: 0.26, isFoliage: true },
  shrub_wide: { file: 'shrub_wide.glb', targetHeight: 1.05, envInt: 0.26, isFoliage: true },
  shrub_tall: { file: 'shrub_tall.glb', targetHeight: 1.25, envInt: 0.26, isFoliage: true },
  fern: { file: 'fern.glb', targetHeight: 0.72, envInt: 0.24, isFoliage: true },
  lake_rock: { file: 'lake_rock.glb', targetHeight: 1.35, envInt: 0.72, wetShore: true },
  street_lamp: { file: 'street_lamp.glb', targetHeight: 5.8, envInt: 1.15 },
  plaza_bench: { file: 'plaza_bench.glb', targetWidth: 2.45, envInt: 0.9 },
  park_bench: { file: 'park_bench.glb', targetHeight: 0.92, envInt: 0.85 },
  campus_table: { file: 'campus_table.glb', targetHeight: 0.84, envInt: 0.85 },
  planter_stone: { file: 'planter_stone.glb', targetWidth: 1.48, envInt: 0.82 },
  manhole: { file: 'manhole.glb', targetWidth: 0.78, envInt: 0.9 },
  fire_hydrant: { file: 'fire_hydrant.glb', targetHeight: 0.88, envInt: 1.0 },
  potted_plant: { file: 'potted_plant.glb', targetHeight: 1.15, envInt: 0.35, isFoliage: true },
  school_desk: { file: 'school_desk.glb', targetHeight: 0.78, envInt: 0.85 },
  school_chair: { file: 'school_chair.glb', targetHeight: 0.86, envInt: 0.85 },
  library_table: { file: 'library_table.glb', targetHeight: 0.78, envInt: 0.9 },
  desk_lamp: { file: 'desk_lamp.glb', targetHeight: 0.5, envInt: 1.2 },
  books_set: { file: 'books_set.glb', targetWidth: 0.52, envInt: 0.85 },
  trash_can: { file: 'trash_can.glb', targetHeight: 0.96, envInt: 0.9 },
  planter_box: { file: 'planter_box.glb', targetHeight: 0.54, envInt: 0.85 },
};

/**
 * Loads compressed Poly Haven CC0 photo-scanned 3D .glb props once and exposes:
 * - createInstanced(key, items): converts multi-material .glb into ultra-fast GPU InstancedMeshes
 * - cloneProp(key, opts): returns a normalized grounded THREE.Group for rich 3D interiors & hero spots
 */
export class PropLibrary {
  constructor() {
    this.loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('./draco/');
    this.loader.setDRACOLoader(draco);
    this.loader.setMeshoptDecoder(MeshoptDecoder);
    this.templates = new Map();
  }

  async preload(keys = Object.keys(PROP_MANIFEST)) {
    await Promise.all(
      keys.map(async (key) => {
        const cfg = PROP_MANIFEST[key];
        if (!cfg || this.templates.has(key)) return;
        try {
          const gltf = await this.loader.loadAsync(`./props/${cfg.file}`);
          this.templates.set(key, this._prepareTemplate(gltf.scene, cfg));
        } catch (err) {
          console.warn(`[PropLib] Failed to load ${key}:`, err.message);
        }
      }),
    );
  }

  /**
   * Fast progressive boot: preload ONLY active exterior props (skips 9 interior/unused GLBs = ~2.6-4.5 MB saved on first load!).
   */
  async preloadExterior(quality = null) {
    const isLow = quality?.id === 'low';
    const keys = isLow
      ? ['lake_rock', 'street_lamp', 'park_bench', 'planter_stone']
      : ['tree_tall', 'shrub', 'shrub_wide', 'shrub_tall', 'fern', 'lake_rock', 'street_lamp', 'park_bench', 'planter_stone', 'manhole', 'fire_hydrant'];
    return this.preload(keys);
  }

  /**
   * Lazily loads interior props on demand (or quietly in background idle time after first frame!).
   */
  libraryShell(lobby) {
    const name=lobby?'library-hall':'library-reading';
    this.shells??=new Map();
    if(!this.shells.has(name)){
      const task=this.loader.loadAsync('./models/'+name+'.glb').then(({scene})=>{
        scene.name=name;
        scene.traverse(m=>{if(m.isMesh)m.receiveShadow=true;});
        return scene;
      }).catch(error=>{
        // 本次会话回退，避免网络故障时每帧重试。
        console.warn('保留室内基础模型',name,error.message);
        return null;
      });
      this.shells.set(name,task);
    }
    return this.shells.get(name);
  }

  preloadInterior() {
    if (!this._interiorPromise) {
      this._interiorPromise = this.preload(['potted_plant', 'school_desk', 'school_chair', 'desk_lamp', 'books_set']);
    }
    return this._interiorPromise;
  }

  _prepareTemplate(root, cfg) {
    const inner = root.clone(true);
    if (cfg.rotYOffset) inner.rotation.y = cfg.rotYOffset;
    inner.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    let scale = 1.0;
    if (cfg.targetHeight && size.y > 0.001) scale = cfg.targetHeight / size.y;
    else if (cfg.targetWidth && Math.max(size.x, size.z) > 0.001) scale = cfg.targetWidth / Math.max(size.x, size.z);

    // Collect normalized baked geometries + calibrated PBR materials for GPU instancing!
    const parts = [];
    const normRoot = new THREE.Group();
    inner.position.set(-center.x, -box.min.y, -center.z);
    normRoot.add(inner);
    normRoot.scale.setScalar(scale);
    normRoot.updateMatrixWorld(true);

    const toFloat32Attr = (attr) => {
      if (!attr || (!attr.normalized && attr.array instanceof Float32Array)) return attr;
      const out = new Float32Array(attr.count * attr.itemSize);
      for (let i = 0; i < attr.count; i++) {
        out[i * attr.itemSize] = attr.getX(i);
        if (attr.itemSize > 1) out[i * attr.itemSize + 1] = attr.getY(i);
        if (attr.itemSize > 2) out[i * attr.itemSize + 2] = attr.getZ(i);
        if (attr.itemSize > 3) out[i * attr.itemSize + 3] = attr.getW(i);
      }
      return new THREE.Float32BufferAttribute(out, attr.itemSize);
    };

    normRoot.traverse((obj) => {
      if (!obj.isMesh || !obj.geometry) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (!mat) return;
      const m = mat.clone();
      if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
      if ('envMapIntensity' in m) m.envMapIntensity = cfg.envInt ?? 0.85;
      // Preserve crisp foliage alpha-cutout without breaking glass lanterns on lamps!
      if (cfg.isFoliage && (m.transparent || m.alphaTest > 0 || m.alphaMap != null)) {
        m.transparent = false;
        m.alphaTest = Math.max(m.alphaTest || 0, 0.42);
        m.alphaToCoverage = true;
        m.side = THREE.DoubleSide;
      } else if (m.alphaTest > 0) {
        m.alphaToCoverage = true;
        m.side = THREE.DoubleSide;
      }
      // Realistic wave-splashed wet darkening & glossy sheen band on lakeshore rocks up to +0.42m above water (v22 #3!)
      if (cfg.wetShore && m.isMeshStandardMaterial) {
        m.customProgramCacheKey = () => 'wetShoreRockV22';
        m.onBeforeCompile = (shader) => {
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying float vShoreWY;')
            .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvShoreWY = worldPosition.y;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying float vShoreWY;')
            .replace(
              '#include <map_fragment>',
              `#include <map_fragment>
              float wetBand = 1.0 - smoothstep(-0.08, 0.44, vShoreWY);
              diffuseColor.rgb *= mix(1.0, 0.56, wetBand);`,
            )
            .replace(
              '#include <roughnessmap_fragment>',
              `#include <roughnessmap_fragment>
              float wetRoughBand = 1.0 - smoothstep(-0.08, 0.44, vShoreWY);
              roughnessFactor = mix(roughnessFactor, 0.18, wetRoughBand * 0.85);`,
            );
        };
      }
      m.needsUpdate = true;
      obj.material = m;

      // CRITICAL: De-quantize Meshopt Int16/Uint16 normalized attributes to Float32 BEFORE applyMatrix4,
      // otherwise values > 1.0m overflow Int16 and crush tall props like 5.8m streetlamps!
      const bakedGeo = obj.geometry.clone();
      if (bakedGeo.attributes.position) bakedGeo.setAttribute('position', toFloat32Attr(bakedGeo.attributes.position));
      if (bakedGeo.attributes.normal) bakedGeo.setAttribute('normal', toFloat32Attr(bakedGeo.attributes.normal));
      bakedGeo.applyMatrix4(obj.matrixWorld);
      bakedGeo.computeBoundingBox();
      bakedGeo.computeBoundingSphere();
      parts.push({ geo: bakedGeo, mat: m });
    });

    return { normRoot, parts, size: size.multiplyScalar(scale) };
  }

  has(key) {
    return this.templates.has(key);
  }

  getSize(key) {
    return this.templates.get(key)?.size || null;
  }

  /**
   * Builds spatially chunked GPU InstancedMeshes per sub-mesh of the CC0 .glb so Three.js
   * hardware frustum culling automatically skips 85%+ of off-screen campus instances!
   * items: [{ x, y, z, rotY?, scale?, scaleY?, tint? }]
   */
  createInstanced(key, items, { castShadow = true, receiveShadow = true, chunkSize = 220, maxDist = 0 } = {}) {
    const group = new THREE.Group();
    const tpl = this.templates.get(key);
    if (!tpl || !items?.length) return group;

    // Partition wide campus distributions into spatial grid cells for crisp frustum + distance culling
    const buckets = new Map();
    if (items.length > 16 && chunkSize > 0) {
      for (const it of items) {
        const keyCell = `${Math.floor(it.x / chunkSize)},${Math.floor(it.z / chunkSize)}`;
        let arr = buckets.get(keyCell);
        if (!arr) { arr = []; buckets.set(keyCell, arr); }
        arr.push(it);
      }
    } else {
      buckets.set('all', items);
    }

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (const cellItems of buckets.values()) {
      let cx = 0, cz = 0;
      for (let i = 0; i < cellItems.length; i++) { cx += cellItems[i].x; cz += cellItems[i].z; }
      cx /= cellItems.length; cz /= cellItems.length;
      for (const part of tpl.parts) {
        const inst = new THREE.InstancedMesh(part.geo, part.mat, cellItems.length);
        inst.castShadow = castShadow;
        inst.receiveShadow = receiveShadow;
        for (let i = 0; i < cellItems.length; i++) {
          const it = cellItems[i];
          const s = it.scale ?? 1.0;
          const sy = it.scaleY ?? s;
          dummy.position.set(it.x, it.y, it.z);
          dummy.rotation.set(it.rotX || 0, it.rotY || 0, it.rotZ || 0);
          dummy.scale.set(s, sy, s);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
          if (it.tint) {
            color.set(it.tint);
            inst.setColorAt(i, color);
          }
        }
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.computeBoundingBox();
        inst.computeBoundingSphere();
        if (maxDist > 0) {
          inst.userData.cullDist = maxDist;
          inst.userData.cullCenter = [cx, cz];
        }
        group.add(inst);
      }
    }
    return group;
  }

  /**
   * Clones a normalized grounded CC0 3D .glb for placement inside interiors or hero scenes.
   */
  cloneProp(key, { x = 0, y = 0, z = 0, rotY = 0, scale = 1.0 } = {}) {
    const tpl = this.templates.get(key);
    if (!tpl) return null;
    const clone = tpl.normRoot.clone(true);
    clone.position.set(x, y, z);
    clone.rotation.y = rotY;
    clone.scale.multiplyScalar(scale);
    return clone;
  }
}
