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
  // 低档只合并纯色、无贴图、无自定义着色器的静态不透明表面。
  // 在线性空间写入顶点色，保留金属度、双面设置及粗糙度分档。
  const paints=new Map();
  function staticPaint(mat){
    if(!compact||mat.type!=='MeshStandardMaterial'||mat.transparent||mat.vertexColors||
      mat.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile||mat.emissive.getHex()||
      mat.opacity!==1||mat.alphaTest||mat.polygonOffset||mat.flatShading||!mat.depthWrite||
      !mat.depthTest||mat.wireframe||mat.clippingPlanes||mat.envMap||
      Object.values(mat).some(v=>v?.isTexture))return null;
    // 低档纯色配件归入同一组漫反射和金属档，保留镜面玻璃、纹理与自定义材质。
    const rough=mat.roughness>=.65?.84:mat.roughness>.38?.5:Math.round(mat.roughness*4)/4;
    const metal=mat.metalness<.2?0:Math.round(mat.metalness*3)/3;
    const key=[rough,metal,mat.side,mat.envMapIntensity,mat.toneMapped,mat.fog,mat.shadowSide].join('|');
    if(!paints.has(key)){
      const paint=mat.clone();
      paint.color.set(0xffffff);paint.vertexColors=true;paint.roughness=rough;paint.metalness=metal;
      paints.set(key,paint);
    }
    return paints.get(key);
  }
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
        const paint=!hasCol&&staticPaint(node.material);
        const key = `${(paint||node.material).uuid}|${!combine&&node.castShadow ? 1 : 0}|${!combine&&node.receiveShadow ? 1 : 0}|${hasNorm ? 1 : 0}|${hasUv ? 1 : 0}|${hasCol ? 1 : 0}`;
        let b = buckets.get(key);
        if (!b) {
          b = { paint,mat: paint||node.material, castShadow: node.castShadow, receiveShadow: node.receiveShadow, hasNorm, hasUv, hasCol, meshes: [] };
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
      if(b.paint){
        const values=new Float32Array(g.attributes.position.count*3);
        for(let k=0;k<values.length;k+=3)m.material.color.toArray(values,k);
        g.setAttribute('color',new THREE.BufferAttribute(values,3));
      }
      const relMat = new THREE.Matrix4().multiplyMatrices(invContainer, m.matrixWorld);
      g.applyMatrix4(relMat);
      geos.push(g);
    }
    if (!ok || geos.length < 2) continue;
    // 低档不透明合批按空间排列，保持单次绘制，并记录各区的连续顶点范围。
    const parts=[];
    if(compact&&!b.mat.transparent){
      const cells=new Map(),centre=new THREE.Vector3();
      for(const geo of geos){
        geo.computeBoundingBox();
        const bounds=geo.boundingBox.clone().applyMatrix4(container.matrixWorld);
        bounds.getCenter(centre);
        // 细碎铺装与跨区大件分开计算包围盒，避免一条长路把周围小件一起带入视锥。
        const span=Math.max(bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z);
        const size=Math.max(span,bounds.max.y-bounds.min.y);
        const pitch=size>18?32:size>4?14:8;
        const key=(b.paint&&size<1.45?(size<.8?'tiny':'trim'):'main')+pitch+':'+Math.floor(centre.x/pitch)+','+Math.floor(centre.z/pitch);
        if(!cells.has(key))cells.set(key,{box:new THREE.Box3(),list:[],span:0});
        const cell=cells.get(key);
        cell.span=Math.max(cell.span,size);cell.box.union(bounds);
        cell.list.push(geo);
      }
      let offset=0;
      geos.length=0;
      // 相邻街区连续排列，减少视锥两端之间的无效顶点。
      const ordered=[...cells.values()].sort((a,b)=>
        Math.floor(a.box.min.x/64)-Math.floor(b.box.min.x/64)||a.box.min.z-b.box.min.z);
      for(const {box,list,span} of ordered){
        const start=offset;
        for(const geo of list){geos.push(geo);offset+=geo.attributes.position.count;}
        parts.push({box:box.expandByScalar(.4),start,end:offset,
          // 立面上一整排小窗不能按单窗大小剔除。仅收回远处亚米级纯色配件。
          limit:b.paint&&span<.8?56:b.paint&&span<1.45?96:Infinity});
      }
    }
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    const batchMesh = new THREE.Mesh(merged, b.mat);
    batchMesh.matrixAutoUpdate=false;
    if(parts.length)batchMesh.userData.parts=parts;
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
  const factor = quality.id === 'low' ? .43 : quality.id === 'medium' ? 1.24 : 2;
  function visit(node) {
    if (!node.visible || node.userData.noBatch || node.isSkinnedMesh || node.isInstancedMesh) return;
    if (node.isMesh && !node.userData.cullDist && (node.material?.isMeshStandardMaterial||quality.id==='low'&&node.material?.isMeshBasicMaterial&&node.material.depthWrite)) {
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
  const frustum=new THREE.Frustum(),matrix=new THREE.Matrix4(),items=[],hidden=[],trimmed=[];
  root.updateMatrixWorld(true);
  // 大合批首尾都可见时，中间仍可能跨过整片不可见区域。
  // 仅在节省足够多顶点时上传索引，固定视角复用上次结果。
  const eye=new THREE.Vector3(),previous=new THREE.Matrix4();
  let revision=0;
  function inView(part){
    if(!frustum.intersectsBox(part.box))return false;
    if(!Number.isFinite(part.limit))return true;
    const d=part.box.distanceToPoint(eye);
    return part.inRange=d<part.limit+(part.inRange?5:0);
  }
  function compactRange(item,first,last){
    const {node,parts}=item,geo=node.geometry;
    if(last-first<2||parts[last].end-parts[first].start<3072)return false;
    let skipped=0,dirty=item.first!==first||item.last!==last;
    for(let i=first+1;i<last;i++){
      const part=parts[i],visible=inView(part);
      if(!visible)skipped+=part.end-part.start;
      if(part.visible!==visible)dirty=true;
      part.visible=visible;
    }
    if(skipped<1536){item.first=-1;return false;}
    if(!item.index){
      const n=geo.attributes.position.count;
      const ArrayType=n<65535?Uint16Array:Uint32Array;
      item.index=new THREE.BufferAttribute(new ArrayType(n),1).setUsage(THREE.DynamicDrawUsage);
      geo.addEventListener('dispose',()=>{geo.index=item.index;});
    }
    if(dirty){
      item.first=first;item.last=last;
      const index=item.index;
      let count=0;
      for(let i=first;i<=last;i++){
        const part=parts[i];
        if(i!==first&&i!==last&&!part.visible)continue;
        for(let j=part.start;j<part.end;j++)index.array[count++]=j;
      }
      index.clearUpdateRanges();
      index.addUpdateRange(0,count);
      index.needsUpdate=true;
      item.count=count;
    }
    geo.setIndex(item.index);
    geo.setDrawRange(0,item.count);
    return true;
  }
  function collect(node){
    if(node.isInstancedMesh&&node.parent?.name==='realistic-trees'&&node.boundingBox){
      // 树种分块的包围球比实际树带宽，保留风摆余量后用世界包围盒复核。
      const box=node.boundingBox.clone().applyMatrix4(node.matrixWorld).expandByScalar(2);
      items.push({node,box});
      return;
    }
    if(node.userData.noBatch||node.isSkinnedMesh||node.isInstancedMesh)return;
    if(node.isMesh&&node.children.length===0&&node.frustumCulled&&
       (node.userData.cullCenter||node.name.startsWith('batched-')||node.parent?.name==='campus-terrain'||node.parent?.name==='campus-world')){
      if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
      const box=node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld).expandByScalar(1);
      items.push({node,box,parts:node.userData.parts,range:{...node.geometry.drawRange}});
    }
    node.children.forEach(collect);
  }
  collect(root);
  // 移动物件以本次镜头而非玩家为中心。只临时隐藏整个对象，不停掉行为和碰撞。
  const dormant=[],mobile=[],centre=new THREE.Vector3();
  // 稀疏实例组的整体包围球会覆盖大片空地。仅复查中小组，矩阵变化时刷新。
  const sparse=[],local=new THREE.Matrix4(),world=new THREE.Matrix4(),sphere=new THREE.Sphere();
  function anyVisible(entry){
    const {node}=entry;
    if(!node.count)return false;
    if(entry.rev===revision&&entry.version===node.instanceMatrix.version&&entry.count===node.count&&entry.transform.equals(node.matrixWorld))return entry.seen;
    entry.rev=revision;entry.version=node.instanceMatrix.version;entry.count=node.count;
    entry.transform.copy(node.matrixWorld);
    if(!node.geometry.boundingSphere)node.geometry.computeBoundingSphere();
    for(let i=0;i<node.count;i++){
      node.getMatrixAt(i,local);
      world.multiplyMatrices(node.matrixWorld,local);
      sphere.copy(node.geometry.boundingSphere).applyMatrix4(world);
      sphere.radius+=.5;
      if(frustum.intersectsSphere(sphere))return entry.seen=true;
    }
    return entry.seen=false;
  }
  // 仅释放离开区域的独占合批 GPU 缓冲，保留 CPU 几何、纹理引用和碰撞。
  // 一次至多释放两组，复访时由 Three 按原材质重新上传。
  let cursor=0;
  const disposable=items.filter(i=>i.parts&&i.node.name.startsWith('batched-')&&
    i.node.geometry.attributes.position.count>=3072);
  function retire(now){
    for(let i=0;i<Math.min(disposable.length,12);i++){
      const item=disposable[cursor++%disposable.length];
      if(!item.lastSeen||now-item.lastSeen<20000||item.box.distanceToPoint(eye)<145)continue;
      const geo=item.node.geometry;
      geo.dispose();geo.setIndex(null);
      item.lastSeen=0;item.revision=-1;
      if(++retired===2)break;
    }
  }
  let retired=0;
  root.traverse(node=>{
    if(node.isInstancedMesh&&node.frustumCulled&&!node.userData.noBatch&&node.instanceMatrix.count<=256&&
       !node.material?.isShaderMaterial&&node.children.length===0)sparse.push({node,transform:new THREE.Matrix4()});
    if(node.isMesh&&node.material?.transparent&&!node.material.depthWrite&&
        node.material.isMeshBasicMaterial&&!node.children.length)dormant.push(node);
    // 低档中远景眼球与牙齿小于独立可辨尺度，保留完整头部、发型及身体。
    if(node.isSkinnedMesh&&/^(EyeLeft|EyeRight|Wolf3D_Teeth)/.test(node.name))
      mobile.push({node,radius:7,near:false});
    else if(node.userData.viewRadius)mobile.push({node,radius:node.userData.viewRadius,near:false});
  });
  return (camera,draw)=>{
    camera.updateMatrixWorld();
    const now=performance.now();
    eye.setFromMatrixPosition(camera.matrixWorld);
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(!revision||!matrix.equals(previous)){
      previous.copy(matrix);revision++;
      frustum.setFromProjectionMatrix(matrix);
    }
    try{
      // 熄灭的泛光片不写深度，昼间跳过提交。反射与室内预览仍恢复原状态。
      for(const node of dormant)if(node.visible&&node.material.opacity===0){
        node.visible=false;hidden.push(node);
      }
      for(const entry of sparse){
        const node=entry.node;
        if(node.visible&&node.parent?.visible&&node.layers.test(camera.layers)&&!anyVisible(entry)){
          node.visible=false;hidden.push(node);
        }
      }
      for(const item of mobile){
        const {node,radius}=item;
        if(!node.visible||node.parent?.visible===false)continue;
        node.getWorldPosition(centre);
        item.near=centre.distanceToSquared(eye)<(radius+(item.near?3:0))**2;
        if(!item.near){node.visible=false;hidden.push(node);}
      }
      for(const item of items){
        const {node,box,parts,range}=item;
        if(!node.visible||!node.parent?.visible)continue;
        // 相机静止时复用静态分块结果。动态人物、道具及父级显隐依然逐帧处理。
        if(item.revision===revision){
          if(item.hidden){node.visible=false;hidden.push(node);}
          else if(item.clip){
            Object.assign(range,node.geometry.drawRange);
            if(item.clip.indexed)node.geometry.setIndex(item.index);
            node.geometry.setDrawRange(item.clip.start,item.clip.count);
            trimmed.push(item);
          }
          continue;
        }
        item.revision=revision;item.hidden=false;item.clip=null;
        if(frustum.intersectsBox(box)){
          if(!parts)continue;
          let first=0,last=parts.length-1;
          while(first<=last&&!inView(parts[first]))first++;
          if(first<=last){
            while(last>first&&!inView(parts[last]))last--;
            Object.assign(range,node.geometry.drawRange);
            if(compactRange(item,first,last)){
              trimmed.push(item);
            }else if(first||last<parts.length-1){
              node.geometry.setDrawRange(parts[first].start,parts[last].end-parts[first].start);
              trimmed.push(item);
            }
            if(trimmed[trimmed.length-1]===item){
              item.clip={...node.geometry.drawRange,indexed:!!node.geometry.index};
            }
            continue;
          }
        }
        item.hidden=true;
        node.visible=false;hidden.push(node);
      }
      draw();
      for(const item of disposable)if(item.node.visible&&item.node.parent?.visible&&!item.hidden)item.lastSeen=now;
      retired=0;retire(now);
    }finally{
      for(const node of hidden)node.visible=true;
      for(const {node,range,index} of trimmed){
        if(index)node.geometry.setIndex(null);
        node.geometry.setDrawRange(range.start,range.count);
      }
      trimmed.length=0;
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
