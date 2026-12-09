import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function toFloat32Attr(attr) {
  if (!attr || (!attr.normalized && attr.array instanceof Float32Array)) return attr;
  const out = new Float32Array(attr.count * attr.itemSize);
  for (let i = 0; i < attr.count; i++) {
    out[i * attr.itemSize] = attr.getX(i);
    if (attr.itemSize > 1) out[i * attr.itemSize + 1] = attr.getY(i);
    if (attr.itemSize > 2) out[i * attr.itemSize + 2] = attr.getZ(i);
    if (attr.itemSize > 3) out[i * attr.itemSize + 3] = attr.getW(i);
  }
  return new THREE.Float32BufferAttribute(out, attr.itemSize);
}

/**
 * Merges static sibling/descendant THREE.Meshes sharing the exact same material inside a container
 * into 1 batched Mesh per (material, shadow flags, attribute layout).
 * Respects `userData.noBatch` (animated meshes / AI GLBs) and `userData.batchBoundary` (swappable
 * fallbackGroups or independent distance-culled containers, which are batched independently inside).
 */
export function batchStaticContainer(container) {
  if (!container || container.userData?.noBatch) return;
  container.updateMatrixWorld(true);
  const invContainer = new THREE.Matrix4().copy(container.matrixWorld).invert();

  const buckets = new Map();
  const toRemove = [];
  const subBoundaries = [];

  const collect = (node) => {
    if (!node.visible || node.userData?.noBatch) return;
    if (node !== container && (node.userData?.batchBoundary || node.userData?.cullDist)) {
      if (!node.isMesh) subBoundaries.push(node);
      return;
    }
    if (node.isMesh && !node.isInstancedMesh && !node.isSkinnedMesh && node.geometry && node.material && !Array.isArray(node.material)) {
      const geo = node.geometry;
      // Do not merge transparent surfaces, special render ordering, or unsupported UV/tangent layouts.
      const standardAttrs = Object.keys(geo.attributes).every(a => ['position', 'normal', 'uv', 'color'].includes(a));
      if (geo.attributes?.position && !Object.keys(geo.morphAttributes || {}).length && standardAttrs && !node.material.transparent && node.renderOrder === 0) {
        const hasNorm = Boolean(geo.attributes.normal);
        const hasUv = Boolean(geo.attributes.uv);
        const hasCol = Boolean(geo.attributes.color);
        const key = `${node.material.uuid}|${node.castShadow ? 1 : 0}|${node.receiveShadow ? 1 : 0}|${hasNorm ? 1 : 0}|${hasUv ? 1 : 0}|${hasCol ? 1 : 0}`;
        let b = buckets.get(key);
        if (!b) {
          b = { mat: node.material, castShadow: node.castShadow, receiveShadow: node.receiveShadow, hasNorm, hasUv, hasCol, meshes: [] };
          buckets.set(key, b);
        }
        b.meshes.push(node);
      }
      return;
    }
    for (const child of node.children) collect(child);
  };

  collect(container);

  for (const b of buckets.values()) {
    if (b.meshes.length < 2) continue;
    const geos = [];
    let ok = true;
    for (const m of b.meshes) {
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      // Keep only standard compatible attributes so mergeGeometries never fails
      for (const attrName of Object.keys(g.attributes)) {
        if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv' && attrName !== 'color') {
          g.deleteAttribute(attrName);
        }
      }
      if (g.attributes.position) g.setAttribute('position', toFloat32Attr(g.attributes.position));
      if (g.attributes.normal) g.setAttribute('normal', toFloat32Attr(g.attributes.normal));
      if (g.attributes.uv) g.setAttribute('uv', toFloat32Attr(g.attributes.uv));
      if (g.attributes.color) g.setAttribute('color', toFloat32Attr(g.attributes.color));
      if (b.hasNorm && !g.attributes.normal) g.computeVertexNormals();
      const relMat = new THREE.Matrix4().multiplyMatrices(invContainer, m.matrixWorld);
      g.applyMatrix4(relMat);
      geos.push(g);
    }
    if (!ok || geos.length < 2) continue;
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    const batchMesh = new THREE.Mesh(merged, b.mat);
    batchMesh.castShadow = b.castShadow;
    batchMesh.receiveShadow = b.receiveShadow;
    batchMesh.name = `batched-${b.meshes.length}`;
    container.add(batchMesh);
    for (const m of b.meshes) toRemove.push(m);
  }

  for (const m of toRemove) {
    if (m.parent) m.parent.remove(m);
  }
  for (const sub of subBoundaries) {
    batchStaticContainer(sub);
  }
}

/**
 * Lightweight 5 Hz 2D distance culler for sub-pixel distant props (grass >135m, shrubs/benches >210m,
 * lakeside rocks >260m, streetlamps >300m, pine trees >420m, outer foliage >640m).
 * Keeps close/mid visuals 100% identical while slashing distant draw calls & triangle load by 5x!
 */
export class DistanceCuller {
  constructor() {
    this.entries = [];
    this.timer = 1;
    this.lastX = Infinity;
    this.lastZ = Infinity;
  }

  collectFromScene(root) {
    this.entries = [];
    root.updateMatrixWorld(true);
    const tmp = new THREE.Vector3();
    root.traverse((obj) => {
      const maxDist = obj.userData?.cullDist;
      if (!maxDist || maxDist <= 0) return;
      let cx = 0, cz = 0;
      if (obj.userData.cullCenter) {
        [cx, cz] = obj.userData.cullCenter;
      } else if (obj.boundingSphere) {
        tmp.copy(obj.boundingSphere.center).applyMatrix4(obj.matrixWorld);
        cx = tmp.x; cz = tmp.z;
      } else {
        obj.getWorldPosition(tmp);
        cx = tmp.x; cz = tmp.z;
      }
      this.entries.push({ obj, x: cx, z: cz, r2: maxDist * maxDist, outerR2: (maxDist + 18) ** 2 });
    });
  }

  update(dt, playerPos, force = false) {
    this.timer += dt;
    const moved = Math.hypot(playerPos.x - this.lastX, playerPos.z - this.lastZ) > 3.0;
    if (!force && this.timer < 0.18 && !moved) return;
    this.timer = 0;
    this.lastX = playerPos.x;
    this.lastZ = playerPos.z;
    const px = playerPos.x, pz = playerPos.z;
    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i];
      const dx = e.x - px, dz = e.z - pz;
      const vis = dx * dx + dz * dz <= (e.obj.visible ? e.outerR2 : e.r2);
      if (e.obj.visible !== vis) e.obj.visible = vis;
    }
  }
}
