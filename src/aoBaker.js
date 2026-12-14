import * as THREE from 'three';

/**
 * Zero-runtime-cost Geometric Architectural Vertex AO Baker:
 * Runs once at startup (~15-30ms CPU, 0.00ms/frame GPU on ALL mobile & desktop tiers)
 * right before `batchStaticContainer()`. Subdivides large flat opaque architectural boxes
 * lightly and bakes true sibling-box proximity occlusion (wall corners, column-to-plinth
 * seams, stair risers/treads, canopy soffits, recessed portals) into sky-tinted vertex colors!
 */
function subdivideBoxIfLarge(mesh) {
  const geo = mesh.geometry;
  if (!geo || geo.type !== 'BoxGeometry' || !geo.parameters) return;
  const { width, height, depth, widthSegments = 1, heightSegments = 1, depthSegments = 1 } = geo.parameters;
  if (widthSegments > 1 || heightSegments > 1 || depthSegments > 1) return;
  const sx = Math.min(8, Math.max(1, Math.round(width / 4.2)));
  const sy = Math.min(6, Math.max(1, Math.round(height / 3.8)));
  const sz = Math.min(8, Math.max(1, Math.round(depth / 4.2)));
  if (sx === 1 && sy === 1 && sz === 1) return;
  const next = new THREE.BoxGeometry(width, height, depth, sx, sy, sz);
  mesh.geometry.dispose();
  mesh.geometry = next;
}

export function bakeArchitecturalVertexAO(landmarkRoot, { radius = 2.6, maxDarken = 0.42 } = {}) {
  if (!landmarkRoot) return { meshes: 0, vertices: 0 };
  landmarkRoot.updateMatrixWorld(true);

  const aoMatCache = new Map();
  const getAoMaterial = (orig) => {
    let cloned = aoMatCache.get(orig);
    if (cloned) return cloned;
    cloned = orig.clone();
    cloned.vertexColors = true;
    // Three.js 的材质克隆不复制编译钩子，保留铺装的湿度、纹理与法线处理。
    if(orig.userData.metricFinish||orig.userData.groundFinish)cloned.onBeforeCompile=orig.onBeforeCompile;
    const prevKey = orig.customProgramCacheKey;
    cloned.customProgramCacheKey = () => `${prevKey ? prevKey.call(orig) : orig.type}_vAO`;
    cloned.needsUpdate = true;
    aoMatCache.set(orig, cloned);
    return cloned;
  };

  let totalMeshes = 0;
  let totalVerts = 0;
  const tmpV = new THREE.Vector3();
  const tmpN = new THREE.Vector3();
  const normMat = new THREE.Matrix3();
  const rInv = 1 / radius;

  // Bake each landmark group independently so sibling AABB checks stay super fast and local!
  for (const lmGroup of landmarkRoot.children) {
    if (!lmGroup || lmGroup.userData?.noBatch) continue;
    const candidates = [];
    lmGroup.traverse((node) => {
      if (
        !node.isMesh ||
        node.isInstancedMesh ||
        node.isSkinnedMesh ||
        !node.visible ||
        node.userData?.noBatch ||
        !node.geometry ||
        !node.material ||
        Array.isArray(node.material)
      ) {
        return;
      }
      const m = node.material;
      // Only bake opaque non-emissive PBR architectural surfaces (never water, glass, parallax lobbies, signs, or foliage!)
      if (!m.isMeshStandardMaterial) return;
      if (m.transparent || m.alphaTest > 0 || ((m.emissiveIntensity || 0) > 0.12 && (!node.userData.portalBake || m.emissive.getHex()!==0)) || m.userData?.nightUniform || m.userData?.noAoClone) return;
      if ((m.metalness || 0) > 0.65 && (m.roughness ?? 1) < 0.25) return;
      if (node.geometry.attributes?.color) return;
      candidates.push(node);
    });

    if (candidates.length < 2) continue;

    // Subdivide oversized flat BoxGeometries so corner/plinth/stair AO resolves crisply across wide walls & plazas
    for (const mesh of candidates) subdivideBoxIfLarge(mesh);
    lmGroup.updateMatrixWorld(true);

    const boxes = candidates.map((mesh) => {
      const box = new THREE.Box3().setFromObject(mesh);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      const maxDim = Math.max(sz.x, sz.y, sz.z);
      const sizeWeight = THREE.MathUtils.clamp(Math.min(maxDim, 4.5) / 1.8, 0.35, 1.0);
      return {
        mesh,
        minX: box.min.x, minY: box.min.y, minZ: box.min.z,
        maxX: box.max.x, maxY: box.max.y, maxZ: box.max.z,
        sizeWeight,
      };
    });

    for (let i = 0; i < candidates.length; i++) {
      const mesh = candidates[i];
      const selfBox = boxes[i];
      // Pre-filter neighboring occluder boxes within `radius` of this mesh's bounding box
      const nearby = [];
      for (let j = 0; j < boxes.length; j++) {
        if (i === j) continue;
        const ob = boxes[j];
        if (
          ob.maxX + radius < selfBox.minX || ob.minX - radius > selfBox.maxX ||
          ob.maxY + radius < selfBox.minY || ob.minY - radius > selfBox.maxY ||
          ob.maxZ + radius < selfBox.minZ || ob.minZ - radius > selfBox.maxZ
        ) {
          continue;
        }
        nearby.push(ob);
      }

      const geo = mesh.geometry;
      const pos = geo.attributes.position;
      if (!pos) continue;
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const norm = geo.attributes.normal;
      const count = pos.count;
      const colors = new Float32Array(count * 3);

      normMat.getNormalMatrix(mesh.matrixWorld);
      for (let k = 0; k < count; k++) {
        tmpV.fromBufferAttribute(pos, k).applyMatrix4(mesh.matrixWorld);
        tmpN.fromBufferAttribute(norm, k).applyMatrix3(normMat).normalize();

        // Slight outward offset along normal avoids false self-intersection on flush seams
        const sx = tmpV.x + tmpN.x * 0.08;
        const sy = tmpV.y + tmpN.y * 0.08;
        const sz = tmpV.z + tmpN.z * 0.08;

        let warm=0;
        let occ = tmpN.y < -0.55 ? 0.14 : 0.0;
        for (let n = 0; n < nearby.length; n++) {
          const ob = nearby[n];
          const cx = sx < ob.minX ? ob.minX : sx > ob.maxX ? ob.maxX : sx;
          const cy = sy < ob.minY ? ob.minY : sy > ob.maxY ? ob.maxY : sy;
          const cz = sz < ob.minZ ? ob.minZ : sz > ob.maxZ ? ob.maxZ : sz;
          const dx = cx - sx, dy = cy - sy, dz = cz - sz;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= radius * radius) continue;

          const dist = Math.sqrt(d2);
          let hemi = 1.0;
          if (dist > 0.001) {
            const cosT = (dx * tmpN.x + dy * tmpN.y + dz * tmpN.z) / dist;
            if (cosT <= -0.15) continue;
            hemi = Math.min(1.0, (cosT + 0.15) / 1.15);
          }
          const falloff = 1.0 - dist * rInv;
          const contribution=falloff*falloff*hemi*ob.sizeWeight;
          // 门框朝下、朝内的顶点从下方铺地获得少量漫反射补色。
          if(mesh.userData.portalBake&&dy<0)warm+=contribution*Math.min(1,-dy)*.09;
          occ+=contribution*.36;
          if (occ >= maxDarken) {
            occ = maxDarken;
            break;
          }
        }

        const ao = Math.max(1.0 - maxDarken, 1.0 - Math.min(occ, maxDarken));
        // Subtle cool-sky GI tint inside recessed corners, pure neutral white in open daylight
        colors[k * 3] = Math.min(1,ao*(.94+.06*ao)+Math.min(warm,.07));
        colors[k * 3 + 1] = Math.min(1,ao*(.975+.025*ao)+Math.min(warm,.07)*.71);
        colors[k * 3 + 2] = Math.min(1.0, ao * (1.03 - 0.03 * ao));
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      mesh.material = getAoMaterial(mesh.material);
      totalMeshes++;
      totalVerts += count;
    }
  }

  return { meshes: totalMeshes, vertices: totalVerts };
}
