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
export function batchStaticContainer(container, compact=false) {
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
        const combine=compact&&node.material.isMeshStandardMaterial&&!node.material.transparent;
        const key = `${node.material.uuid}|${!combine&&node.castShadow ? 1 : 0}|${!combine&&node.receiveShadow ? 1 : 0}|${hasNorm ? 1 : 0}|${hasUv ? 1 : 0}|${hasCol ? 1 : 0}`;
        let b = buckets.get(key);
        if (!b) {
          b = { mat: node.material, castShadow: node.castShadow, receiveShadow: node.receiveShadow, hasNorm, hasUv, hasCol, meshes: [] };
          buckets.set(key, b);
        }
        b.castShadow ||= node.castShadow;
        b.receiveShadow ||= node.receiveShadow;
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
    // 跨街区的合批常在中间留下大块空白。保留分区包围盒，无需拆开同材质绘制。
    if(compact&&merged.boundingSphere.radius>18){
      const cells=new Map(),centre=new THREE.Vector3();
      for(const source of b.meshes){
        if(!source.geometry.boundingBox)source.geometry.computeBoundingBox();
        const bounds=source.geometry.boundingBox.clone().applyMatrix4(source.matrixWorld);
        bounds.getCenter(centre);
        const key=Math.floor(centre.x/18)+','+Math.floor(centre.z/18);
        if(cells.has(key))cells.get(key).union(bounds);
        else cells.set(key,bounds);
      }
      if(cells.size>1)batchMesh.userData.parts=[...cells.values()].map(box=>box.expandByScalar(.4));
    }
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
    batchStaticContainer(sub,compact);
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
  const factor = quality.id === 'low' ? .64 : quality.id === 'medium' ? 1.24 : 2;
  function visit(node) {
    if (!node.visible || node.userData.noBatch || node.isSkinnedMesh || node.isInstancedMesh) return;
    if (node.isMesh && !node.userData.cullDist && node.material?.isMeshStandardMaterial) {
      const geo = node.geometry;
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      const radius = geo.boundingSphere.radius * node.matrixWorld.getMaxScaleOnAxis();
      if (radius < (quality.id==='low'?23:14)) {
        centre.copy(geo.boundingSphere.center).applyMatrix4(node.matrixWorld);
        node.userData.cullCenter = [centre.x,centre.z];
        node.userData.cullDist = factor * Math.max(quality.id==='low'&&radius<.65?42:65, radius * 20);
      }
    }
    node.children.forEach(visit);
  }
  visit(group);
}

// 狭长合批物体和地形瓦片的包围球远大于实际轮廓。低档主视图用静态世界包围盒二次筛选。
// 仅处理静态叶节点，视图结束即恢复，避免影响门内预览、反射与下一帧。
export function staticViewFilter(root){
  const frustum=new THREE.Frustum(),matrix=new THREE.Matrix4(),items=[],hidden=[];
  root.updateMatrixWorld(true);
  function collect(node){
    if(node.userData.noBatch||node.isSkinnedMesh||node.isInstancedMesh)return;
    if(node.isMesh&&node.children.length===0&&node.frustumCulled&&
       (node.name.startsWith('batched-')||node.parent?.name==='campus-terrain'||node.parent?.name==='campus-world')){
      if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
      const box=node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld).expandByScalar(1);
      items.push({node,box,parts:node.userData.parts});
    }
    node.children.forEach(collect);
  }
  collect(root);
  return (camera,draw)=>{
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    try{
      for(const {node,box,parts} of items){
        if(!node.visible||!node.parent?.visible)continue;
        if(frustum.intersectsBox(box)&&(!parts||parts.some(part=>frustum.intersectsBox(part))))continue;
        node.visible=false;hidden.push(node);
      }
      draw();
    }finally{
      for(const node of hidden)node.visible=true;
      hidden.length=0;
    }
  };
}

// 同一盏灯的灯柱、灯泡和光斑一起切换，位置直接取原始实例矩阵。
export function nearbyLamps(group,pts){
  nearbyInstances(group,pts,190);
}

// 保持同一行中车架、轮组和车漆索引一致。使用原始快照，往返移动不累积误差。
export function nearbyInstances(group,pts,radius){
  const meshes=[];
  group.traverse(obj=>{
    if(!obj.isInstancedMesh||obj.count!==pts.length)return;
    obj.frustumCulled=false;
    meshes.push([obj,obj.instanceMatrix.array.slice(),obj.instanceColor?.array.slice()]);
  });
  const selected=[],active=new Uint8Array(pts.length);
  let lastX=Infinity,lastZ=Infinity;
  group.updateDistanceDetail=(x,z,reset)=>{
    if(!reset&&(x-lastX)**2+(z-lastZ)**2<16)return;
    lastX=x;lastZ=z;
    let count=0,changed=false;
    for(let i=0;i<pts.length;i++){
      // 正常行走在边界保留 6 米缓冲，传送或固定机位清除上一视角的历史。
      const limit=radius+(!reset&&active[i]?6:0);
      active[i]=Number((pts[i][0]-x)**2+(pts[i][2]-z)**2<=limit*limit);
      if(!active[i])continue;
      if(selected[count]!==i)changed=true;
      selected[count++]=i;
    }
    if(!changed&&selected.length===count&&meshes.every(([mesh])=>mesh.count===count))return;
    selected.length=count;
    for(const [mesh,src,colors] of meshes){
      if(colors){
        const attr=mesh.instanceColor;
        for(let i=0;i<count;i++)attr.array.set(colors.subarray(selected[i]*3,selected[i]*3+3),i*3);
        attr.clearUpdateRanges();
        if(count){attr.addUpdateRange(0,count*3);attr.needsUpdate=true;}
      }
      const matrix=mesh.instanceMatrix;
      for(let i=0;i<count;i++){
        const offset=selected[i]*16;
        matrix.array.set(src.subarray(offset,offset+16),i*16);
      }
      mesh.count=count;
      matrix.clearUpdateRanges();
      if(count){matrix.addUpdateRange(0,count*16);matrix.needsUpdate=true;}
    }
  };
}
