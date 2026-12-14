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
    if (node !== container && node.userData?.batchBoundary) {
      subBoundaries.push(node);
      return;
    }
    if (node.isMesh && !node.isInstancedMesh && !node.isSkinnedMesh && node.geometry && node.material && !Array.isArray(node.material)) {
      const geo = node.geometry;
      if (geo.attributes?.position && !geo.morphAttributes?.position) {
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
    this.detailUpdates=[];
    this.lastX=this.lastZ=Infinity;
    root.updateMatrixWorld(true);
    const tmp = new THREE.Vector3();
    root.traverse((obj) => {
      if(obj.updateDistanceDetail)this.detailUpdates.push(obj.updateDistanceDetail);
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
      this.entries.push({ bounds: obj.userData.cullBounds, obj, x: cx, z: cz, r2: maxDist * maxDist, exit2: (maxDist+Math.min(6,maxDist*.05))**2 });
    });
  }

  update(dt, playerPos, force = false) {
    this.timer += dt;
    const step2=(playerPos.x-this.lastX)**2+(playerPos.z-this.lastZ)**2;
    if (!force && (step2<.0025 || (this.timer<.18 && step2<9))) return;
    // 传送和固定机位独立判定，步行时给远离方向保留缓冲。
    const reset=force||step2>400;
    this.timer = 0;
    this.lastX = playerPos.x;
    this.lastZ = playerPos.z;
    const px = playerPos.x, pz = playerPos.z;
    for(const update of this.detailUpdates)update(px,pz,reset);
    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i];
      // World-space instanced cells can span hundreds of metres. Distance
      // to their centroid incorrectly hid trees and windows beside the visitor.
      const box = e.bounds;
      const dx = box ? Math.max(0, box.min.x - px, px - box.max.x) : e.x - px;
      const dz = box ? Math.max(0, box.min.z - pz, pz - box.max.z) : e.z - pz;
      const vis = dx * dx + dz * dz <= (!reset&&e.obj.visible ? e.exit2 : e.r2);
      if (e.obj.visible !== vis) e.obj.visible = vis;
    }
  }
}

// Preserve large silhouettes. Local architectural accents occupy only a handful
// of pixels beyond their detail tier. Do not override animated object visibility.
export function assignDetailRanges(group, quality) {
  group.updateMatrixWorld(true);
  const centre = new THREE.Vector3();
  const factor = quality.id === 'low' ? .78 : quality.id === 'medium' ? 1.24 : 2;
  function visit(node) {
    if (!node.visible || node.userData.noBatch || node.isSkinnedMesh || node.isInstancedMesh) return;
    if (node.isMesh && !node.userData.cullDist && node.material?.isMeshStandardMaterial) {
      const geo = node.geometry;
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      const radius = geo.boundingSphere.radius * node.matrixWorld.getMaxScaleOnAxis();
      if (radius < 14) {
        centre.copy(geo.boundingSphere.center).applyMatrix4(node.matrixWorld);
        node.userData.cullCenter = [centre.x,centre.z];
        node.userData.cullDist = factor * Math.max(quality.id==='low'&&radius<.65?42:65, radius * 20);
      }
    }
    node.children.forEach(visit);
  }
  visit(group);
}
