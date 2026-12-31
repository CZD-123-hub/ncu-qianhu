import {crossing} from './districtPaths.js';
import {buildDistrictLinks} from './districtLinks.js';
import {roadWidth} from './campusAxis.js';
import {coreBlock} from './corePlan.js';
import {coreAnchor,courtAprons} from './coreModels.js';
import {nearbyLamps,nearbyInstances} from './perfOptimizer.js';
import {photoWindows,stoneCourses} from './facadeFinish.js';
import {apronShade} from './apronShade.js';
import {finAxes} from './roomFronts.js';
import {addCourts} from './outdoorCourts.js';
import { gateWorld } from './entranceProfile.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildRealisticTrees } from './foliage.js';
import { makeSignTexture } from './textures.js';
import { applyGroundMacroShader, applyArchitectureWeatheringShader, applyArchitecturalGIShader, getSoftContactAoTexture } from './photoRealShader.js';
import { readingWingBatch,wingProfile,isWestBlock } from './libraryFacade.js';
import { resolveBuildingSpec, createBeveledBoxGeometry, createFacadeDetailBuilder } from './facadeGen.js';

/**
 * Builds the architectural exterior campus over real photographic CC0 PBR terrain:
 * - Photographic asphalt avenues & campus lanes with real asphalt normal/roughness & granite curbs
 * - 3D elevated lakeside bridges with real granite parapets & masonry piers
 * - 445 photo-composited PBR campus buildings catching real HDRI sky reflections
 * - Volumetric sunlit Camphor & Weeping Willow avenues
 * - Sleek campus streetlights, parked shared bikes, and wooden plaza benches
 */
export function buildCampusWorld({ world, terrain, textures, env, physics, quality, landmarks, propLib }) {
  const root = new THREE.Group();
  root.name = 'campus-world';

  const exclusions = (landmarks || [])
    .filter((l) => l.excludeRadius > 0)
    .map((l) => ({ x: l.x, z: l.z, r: l.excludeRadius }));

  const inExclusion = (x, z) => exclusions.some((e) => Math.hypot(x - e.x, z - e.z) < e.r);

  _buildPavedRoads(root, world.roads || [], terrain, textures, landmarks);
  buildDistrictLinks(root,terrain,physics,textures);
  addCourts(root,world.sportsZones,terrain,physics,textures);
  _buildLakeBridges(root, world.roads || [], terrain, textures);
  courtAprons(root,terrain,physics,textures,propLib,env,world.buildings||[],quality,world.roads||[]);
  _buildBuildingApronsAndSpurs(root, world.buildings || [], world.roads || [], terrain, textures, inExclusion);
  const coreSlots=[];
  _buildBuildings(root, world.buildings || [], terrain, textures, env, physics, inExclusion, quality, landmarks, coreSlots);

  // Outer 4260-mu forest + curated core photo-scanned CC0 3D hero broadleaf trees, conifers, shrubs & lakeside boulders!
  const trees = buildRealisticTrees(world, terrain, quality.treeCount, exclusions, textures, env, quality, physics);
  root.add(trees.group);
  if (propLib) {
    _buildReal3DCoreNature(root, world, terrain, propLib, physics, quality);
  }

  _buildStreetlights(root, world.roads || [], terrain, textures, env, propLib,quality.id==='low');
  _buildCampusProps(root, terrain, textures, propLib, physics, quality);
  _buildCampusMidgroundDetails(root, world, terrain, textures, propLib, physics, quality);

  return {
    root,
    coreSlots,
    canopy:trees.canopy,
    leafTexture: trees.leafTexture,
    setSeason(season) {
      trees.setSeason?.(season);
    },
    update(elapsed, envRef) {
      trees.update(elapsed, envRef);
    },
  };
}

function _buildPavedRoads(root, roads, terrain, textures, landmarks) {
  const aveGeos = [];
  const laneGeos = [];
  const sidewalkGeos = [];
  const drains = [];
  const cwCandidates = [];
  const zq = (landmarks || []).find((l) => l.id === 'zhengqi_plaza');
  const st = (landmarks || []).find((l) => l.id === 'stadium');

  for (const r of roads) {
    if (!r.pts || r.pts.length < 2 || r.kind === 'waterway' || r.kind === 'trackline') continue;
    const isMain = ['primary', 'secondary', 'tertiary', 'unclassified', 'residential'].includes(r.kind);
    const hw = roadWidth(r)*.5;

    const dense = [];
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [x0, z0] = r.pts[i], [x1, z1] = r.pts[i + 1];
      const dist = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(1, Math.ceil(dist / 4));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        dense.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
      }
    }
    dense.push(r.pts[r.pts.length - 1]);

    const positions = [];
    const uvs = [];
    const indices = [];
    const swPosL = [], swUvL = [], swIdxL = [];
    const swPosR = [], swUvR = [], swIdxR = [];
    let accLen = 0;
    let prevValid = false;
    const edges = [[], [], [], []];
    const edgeTriangles = [];

    for (let i = 0; i < dense.length; i++) {
      const [x, z] = dense[i];
      const prev = dense[Math.max(0, i - 1)];
      const next = dense[Math.min(dense.length - 1, i + 1)];
      let tx = next[0] - prev[0], tz = next[1] - prev[1];
      const len = Math.hypot(tx, tz) || 1;
      tx /= len; tz /= len;
      const nx = -tz, nz = tx;

      if (i > 0) accLen += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
      let h = terrain.getHeight(x, z);
      // 门前坡道横跨粗地形三角形，边缘也要高于可见草面。
      if(r.name==='五四西大道'&&z>680&&z<733){
        for(const off of [-hw-2,0,hw+2])h=Math.max(h,terrain.lawnHeight(x+nx*off,z+nz*off));
      }
      const inSkip =
        h < 0.5 ||
        r.bridge ||
        (zq && Math.hypot(x - zq.x, z - zq.z) < 92) ||
        (st && Math.hypot(x - st.x, z - st.z) < 104);

      // 岗亭后两股车道原本低于桥面 5.5 厘米，转弯时被桥面截断。
      // 复用路网网格和脚底采样，在桥面尽端平缓回落到支路。
      const ramp=r.gateExit?THREE.MathUtils.smoothstep(-z,191,195)*
        (1-THREE.MathUtils.smoothstep(-z,216,225)):0;
      const y = h + (r.level ?? (isMain ? 0.18 : 0.14)) + .071*ramp;
      const baseIdx = positions.length / 3;
      positions.push(x - nx * hw, y, z - nz * hw);
      positions.push(x + nx * hw, y, z + nz * hw);
      const v = accLen / (isMain ? 15 : 10);
      uvs.push(0, v, 1, v);

      if (i > 0 && !inSkip && prevValid) {
        indices.push(baseIdx - 2, baseIdx - 1, baseIdx, baseIdx - 1, baseIdx + 1, baseIdx);
      }

      // Collect guaranteed straight, on-asphalt crosswalk candidates directly from real main road geometry!
      if (isMain && !inSkip && i >= 3 && i <= dense.length - 4) {
        const [xb, zb] = dense[i - 3];
        const [xf, zf] = dense[i + 3];
        const hb = terrain.getHeight(xb, zb);
        const hf = terrain.getHeight(xf, zf);
        if (hb >= 0.7 && hf >= 0.7 && Math.abs(hb - h) < 0.45 && Math.abs(hf - h) < 0.45) {
          let t1x = x - xb, t1z = z - zb;
          let t2x = xf - x, t2z = zf - z;
          const l1 = Math.hypot(t1x, t1z) || 1;
          const l2 = Math.hypot(t2x, t2z) || 1;
          const straightDot = (t1x * t2x + t1z * t2z) / (l1 * l2);
          if (straightDot > 0.985 && l1 >= 7.5 && l2 >= 7.5) {
            const cwY = Math.max(h, hb, hf) + 0.205;
            cwCandidates.push([x, cwY, z, Math.atan2(tx, tz)]);
          }
        }
      }

      // 3D Raised concrete sidewalk + curb apron flanking every main campus boulevard (adds crisp road-to-grass edge!)
      if (isMain) {
        // Use the same road tangent/elevation as the rendered curb. Avoid junction tapers.
        if (!inSkip && prevValid && i > 3 && i < dense.length - 4 &&
            Math.floor(accLen/58) !== Math.floor((accLen-len*.5)/58)) {
          for (const side of [-1,1]) drains.push({
            x:x+nx*(hw-.24)*side,z:z+nz*(hw-.24)*side,y:y+.018,yaw:Math.atan2(tx,tz),
          });
        }
        // Flush transitions at junctions, raised granite edge elsewhere.
        const taper = Math.min(1, accLen / 4, Math.hypot(x-dense.at(-1)[0], z-dense.at(-1)[1]) / 4);
        const [[ax,az],[bx,bz]]=crossing;
        const kerb=z>az-3&&z<bz+3?THREE.MathUtils.smoothstep(Math.abs(x-ax-(z-az)*(bx-ax)/(bz-az)),3,6):1;
        const swY = y + 0.12 * taper * kerb;
        const swW = 2.15;
        for (const [j, off] of [-hw-swW, -hw, hw, hw+swW].entries()) {
          const depth = j === 0 || j === 3 ? 0.40 : 0.015;
          edges[j].push(x+nx*off, swY, z+nz*off, x+nx*off, y-depth, z+nz*off);
        }
        if (i > 0 && !inSkip && prevValid) {
          const k=i*2;
          edgeTriangles.push(k-2,k-1,k,k-1,k+1,k);
        }
        const bL = swPosL.length / 3;
        swPosL.push(x - nx * (hw + swW), swY, z - nz * (hw + swW));
        swPosL.push(x - nx * hw, swY, z - nz * hw);
        swUvL.push(0, accLen / 2.2, 1, accLen / 2.2);
        if (i > 0 && !inSkip && prevValid) {
          swIdxL.push(bL - 2, bL - 1, bL, bL - 1, bL + 1, bL);
        }
        const bR = swPosR.length / 3;
        swPosR.push(x + nx * hw, swY, z + nz * hw);
        swPosR.push(x + nx * (hw + swW), swY, z + nz * (hw + swW));
        swUvR.push(0, accLen / 2.2, 1, accLen / 2.2);
        if (i > 0 && !inSkip && prevValid) {
          swIdxR.push(bR - 2, bR - 1, bR, bR - 1, bR + 1, bR);
        }
      }
      prevValid = !inSkip;
    }

    if (!indices.length) continue;
    terrain.street.add(positions, indices);
    for (const edge of edges) {
      if (!edgeTriangles.length) break;
      const curb = new THREE.BufferGeometry();
      curb.setAttribute('position', new THREE.Float32BufferAttribute(edge,3));
      curb.setAttribute('uv', new THREE.Float32BufferAttribute(swUvL,2));
      curb.setIndex(edgeTriangles);
      curb.computeVertexNormals();
      sidewalkGeos.push(curb.toNonIndexed());
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const ni = geo.toNonIndexed();
    if (r.kind==='footway') sidewalkGeos.push(ni);
    else if (isMain) aveGeos.push(ni);
    else laneGeos.push(ni);

    if (isMain && swIdxL.length) {
      for (const [sp, su, si] of [[swPosL, swUvL, swIdxL], [swPosR, swUvR, swIdxR]]) {
        terrain.street.add(sp, si);
        const sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
        sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
        sg.setIndex(si);
        sg.computeVertexNormals();
        sidewalkGeos.push(sg.toNonIndexed());
      }
    }
  }

  const asphaltNorm = textures.asphaltPbr.normalMap;
  const asphaltRough = textures.asphaltPbr.roughnessMap;

  if (aveGeos.length) {
    const aveMat = applyGroundMacroShader(
      new THREE.MeshStandardMaterial({
        map: textures.roadAvenue,
        normalMap: asphaltNorm,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: textures.roadAvenueRough || asphaltRough,
        roughness: 0.68,
        metalness: 0.12,
        envMapIntensity: 1.95,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
      { asphalt: true, street: true, macroScale: 0.036, colorStrength: 0.18, roughMin: 0.28, roughMax: 0.80, puddleStrength: 0.88, puddleScale: 0.055 },
    );
    const m = new THREE.Mesh(mergeGeometries(aveGeos, false), aveMat);
    m.receiveShadow = true;
    root.add(m);
  }
  if (laneGeos.length) {
    const m = new THREE.Mesh(
      mergeGeometries(laneGeos, false),
      applyGroundMacroShader(new THREE.MeshStandardMaterial({
        map: textures.roadCampus,
        normalMap: asphaltNorm,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughnessMap: asphaltRough,
        roughness: 0.94,
        metalness: 0.02,
        envMapIntensity: 0.72,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
      { asphalt: true, street: true, macroScale: 0.057, colorStrength: 0.17, roughMin: 0.40, roughMax: 0.92, puddleStrength: 0.65 }),
    );
    m.receiveShadow = true;
    root.add(m);
  }
  if (sidewalkGeos.length) {
    const m = new THREE.Mesh(
      mergeGeometries(sidewalkGeos, false),
      applyGroundMacroShader(new THREE.MeshStandardMaterial({
        side: THREE.DoubleSide,
        map: textures.sidewalkPbr.map,
        normalMap: textures.sidewalkPbr.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: textures.sidewalkPbr.roughnessMap,
        color: '#d4d2cb',
        roughness: 0.86,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }), {cutStone:true, colorStrength:.10, puddleStrength:.23, roughMin:.53, roughMax:.93}),
    );
    m.receiveShadow = true;
    root.add(m);
  }

  // Thin grates sit on the existing asphalt geometry and require no collision proxy.
  const drainCells = new Map();
  for (const item of drains) {
    const key = Math.floor(item.x/100)+','+Math.floor(item.z/100);
    if (!drainCells.has(key)) drainCells.set(key,[]);
    drainCells.get(key).push(item);
  }
  const recessed = new THREE.MeshStandardMaterial({color:'#303739',roughness:.93});
  const castIron = new THREE.MeshStandardMaterial({color:'#616967',roughness:.72,metalness:.42});
  const trayGeo = new THREE.BoxGeometry(.32,.009,.57);
  const slatGeo = mergeGeometries(Array.from({length:7},(_,i)=>
    new THREE.BoxGeometry(.271,.008,.022).translate(0,.006,(i-3)*.072)));
  // 井盖只落在平整沥青上。沿既有排水点法向内收，边缘与防滑条合批。
  const rings=[],plates=[];
  for(let i=0;i<drains.length;i+=8){
    const {x,y,z,yaw}=drains[i],dx=Math.cos(yaw),dz=-Math.sin(yaw);
    for(const side of [-1,1]){
      const u=x+side*dx*1.08,v=z+side*dz*1.08;
      const h=terrain.street.height(u,v,-Infinity);
      if(!Number.isFinite(h)||Math.abs(h-y+.018)>.012)continue;
      if([[.38,0],[-.38,0],[0,.38],[0,-.38]].some(([a,b])=>Math.abs(terrain.street.height(u+a,v+b,-Infinity)-h)>.006))continue;
      rings.push(new THREE.CylinderGeometry(.37,.37,.012,20).translate(u,h+.006,v));
      plates.push(new THREE.CylinderGeometry(.324,.324,.01,20).translate(u,h+.014,v));
      for(let k=-2;k<=2;k++)rings.push(new THREE.BoxGeometry(.42,.004,.018).translate(u,h+.021,v+k*.087));
      break;
    }
  }
  if(rings.length)root.add(new THREE.Mesh(mergeGeometries(rings),recessed),new THREE.Mesh(mergeGeometries(plates),castIron));
  const drainPlacement = new THREE.Object3D();
  for (const items of drainCells.values()) {
    const row = new THREE.Group();
    row.name = 'street-drains';
    row.userData.noBatch = true;
    row.userData.cullCenter = [items[0].x,items[0].z];
    row.userData.cullDist = 92;
    const trays = new THREE.InstancedMesh(trayGeo,recessed,items.length);
    const slats = new THREE.InstancedMesh(slatGeo,castIron,items.length);
    items.forEach(({x,y,z,yaw},i)=>{
      drainPlacement.position.set(x,y,z);
      drainPlacement.rotation.y = yaw;
      drainPlacement.updateMatrix();
      trays.setMatrixAt(i,drainPlacement.matrix);
      slats.setMatrixAt(i,drainPlacement.matrix);
    });
    trays.receiveShadow = slats.receiveShadow = true;
    row.add(trays,slats);
    root.add(row);
  }

  // Crisp painted white crosswalk zebra stripes, stop-bars & lane arrows sampled strictly on real paved main asphalt roads (ZERO grass overlap!)
  const targetHubs = [
    [190, -222], [172, -148], [265, -355], [385, -485], [295, -940],
    [-448, -220], [-345, -265], [965, -475], [140, -1060], [-145, -195],
  ];
  const crosswalkSpots = [];
  for (const [hx, hz] of targetHubs) {
    let best = null;
    let bestD = 110;
    for (const cand of cwCandidates) {
      const d = Math.hypot(cand[0] - hx, cand[2] - hz);
      if (d >= bestD) continue;
      if (crosswalkSpots.some((s) => Math.hypot(s[0] - cand[0], s[2] - cand[2]) < 52)) continue;
      bestD = d;
      best = cand;
    }
    if (best) crosswalkSpots.push(best);
  }
  const stripeGeos = [];
  for (let s = -4; s <= 4; s++) {
    const g = new THREE.PlaneGeometry(0.44, 3.4);
    g.rotateX(-Math.PI / 2);
    g.translate(s * 0.86, 0, 0);
    stripeGeos.push(g.toNonIndexed());
  }
  // v33: Add weathered white stop-bars & directional lane guidance arrows approaching every campus crosswalk (0 extra Draw Calls!)
  for (const dir of [-1, 1]) {
    const stopBar = new THREE.PlaneGeometry(3.4, 0.32);
    stopBar.rotateX(-Math.PI / 2);
    stopBar.translate(dir * 1.80, 0, dir * 3.10);
    stripeGeos.push(stopBar.toNonIndexed());
    const shaft = new THREE.PlaneGeometry(0.22, 1.95);
    shaft.rotateX(-Math.PI / 2);
    shaft.translate(dir * 1.80, 0, dir * 6.0);
    stripeGeos.push(shaft.toNonIndexed());
    const headShape = new THREE.Shape();
    headShape.moveTo(0, 0.88);
    headShape.lineTo(-0.48, 0);
    headShape.lineTo(0.48, 0);
    headShape.closePath();
    const headGeo = new THREE.ShapeGeometry(headShape);
    headGeo.rotateX(-Math.PI / 2);
    // Both lanes point towards the crossing, with upward-facing normals.
    if (dir < 0) headGeo.rotateY(Math.PI);
    headGeo.translate(dir * 1.80, 0, dir * 5.05);
    stripeGeos.push(headGeo.toNonIndexed());
  }
  if (crosswalkSpots.length) {
    const cwGeo = mergeGeometries(stripeGeos, false);
    const cwMat = new THREE.MeshStandardMaterial({
      map: textures.crosswalkWear || null,
      color: '#e8eaee', roughness: 0.90, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
    });
    const stripes = [];
    for (const [cx, , cz, rot] of crosswalkSpots) {
      const painted = cwGeo.clone().rotateY(rot).translate(cx, 0, cz);
      const attr = painted.attributes.position;
      for (let i=0; i<attr.count; i++) {
        const x=attr.getX(i), z=attr.getZ(i);
        attr.setY(i, terrain.street.height(x,z,terrain.getHeight(x,z)) + 0.012);
      }
      stripes.push(painted);
    }
    const markings = new THREE.Mesh(mergeGeometries(stripes,false), cwMat);
    markings.receiveShadow = true;
    root.add(markings);
  }
}

function _buildLakeBridges(root, roads, terrain, textures) {
  const deckGeos = [];
  const railGeos = [];
  const pierGeos = [];

  for (const r of roads) {
    if (!r.pts || r.pts.length < 2 || r.kind === 'waterway') continue;
    const hw = Math.max(3.6, (r.w || 7.2) * 0.5);

    const dense = [];
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [x0, z0] = r.pts[i], [x1, z1] = r.pts[i + 1];
      const dist = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(1, Math.ceil(dist / 10));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        dense.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
      }
    }
    dense.push(r.pts[r.pts.length - 1]);

    for (let i = 1; i < dense.length; i++) {
      const [x0, z0] = dense[i - 1];
      const [x1, z1] = dense[i];
      const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
      const h0 = terrain.getHeight(x0, z0);
      const h1 = terrain.getHeight(x1, z1);
      const hm = terrain.getHeight(mx, mz);
      const overWater = r.bridge || hm < 0.45 || h0 < 0.35 || h1 < 0.35;
      if (!overWater) continue;

      const segLen = Math.hypot(x1 - x0, z1 - z0);
      if (segLen < 0.5) continue;
      const rot = Math.atan2(x1 - x0, z1 - z0);
      const deckY = Math.max(1.55, Math.max(h0, h1, hm) + 0.12);

      terrain.addBridgeDeck(x0, z0, x1, z1, hw, deckY + 0.275);

      const deck = new THREE.BoxGeometry(hw * 2, 0.55, segLen + 0.4);
      deck.rotateY(rot);
      deck.translate(mx, deckY, mz);
      deckGeos.push(deck.toNonIndexed());

      const nx = -(z1 - z0) / segLen, nz = (x1 - x0) / segLen;
      for (const side of [-1, 1]) {
        const rail = new THREE.BoxGeometry(0.36, 1.08, segLen + 0.2);
        rail.rotateY(rot);
        rail.translate(mx + nx * (hw - 0.18) * side, deckY + 0.74, mz + nz * (hw - 0.18) * side);
        railGeos.push(rail.toNonIndexed());
      }
      if (i % 3 === 0) {
        for (const side of [-0.65, 0.65]) {
          const pier = new THREE.CylinderGeometry(0.55, 0.72, 4.6, 10);
          pier.translate(mx + nx * hw * side, deckY - 2.2, mz + nz * hw * side);
          pierGeos.push(pier.toNonIndexed());
        }
      }
    }
  }

  if (deckGeos.length) {
    const m = new THREE.Mesh(
      mergeGeometries(deckGeos, false),
      new THREE.MeshStandardMaterial({
        map: textures.roadBridge,
        normalMap: textures.asphaltPbr.normalMap,
        roughnessMap: textures.asphaltPbr.roughnessMap,
        roughness: 0.9,
      }),
    );
    m.receiveShadow = true; m.castShadow = true;
    root.add(m);
  }
  if (railGeos.length) {
    const m = new THREE.Mesh(
      mergeGeometries(railGeos, false),
      new THREE.MeshStandardMaterial({
        map: textures.graniteWall.map,
        normalMap: textures.graniteWall.normalMap,
        roughnessMap: textures.graniteWall.roughnessMap,
        color: '#e5e3dd',
        roughness: 0.8,
      }),
    );
    m.castShadow = true; m.receiveShadow = true;
    root.add(m);
  }
  if (pierGeos.length) {
    const m = new THREE.Mesh(
      mergeGeometries(pierGeos, false),
      new THREE.MeshStandardMaterial({
        map: textures.archStone.map,
        normalMap: textures.archStone.normalMap,
        color: '#9ca3af',
        roughness: 0.88,
      }),
    );
    root.add(m);
  }
}

function _buildBuildings(root, buildings, terrain, textures, env, physics, inExclusion, quality, landmarks, coreSlots) {
  // Coarser spatial cell chunking cuts building DCs dramatically on both mobile low & desktop!
  const isLow = quality?.id === 'low';
  const CELL = isLow ? 520 : 410;
  const bCell = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  const wallBuckets = {};
  const stoneWallBuckets = {};
  const roofBuckets = {};
  const trimBuckets = {};
  const readingWings=readingWingBatch();
  const solarGeos = [];
  const plinthBuckets = {};
  const contactShadows = [];
  const facadeGen = createFacadeDetailBuilder({ env, quality, landmarks });

  const paintVertexColor = (geo, col) => {
    const count = geo.attributes.position.count;
    const cols = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      cols[i * 3] = col.r;
      cols[i * 3 + 1] = col.g;
      cols[i * 3 + 2] = col.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  };

  const getKind = (k) => {
    if (!k) return 'other';
    if (textures.facades[k]) return k;
    if (k === 'residential') return 'dorm';
    if (k === 'hall') return 'gym';
    if (k === 'yes') return 'teaching';
    return 'other';
  };

  // 游泳馆旧 OSM 外环同时覆盖两块描图，质心到任一中心都超过旧阈值。
  const replacements=buildings.filter(b=>b.w&&b.d&&coreBlock(b));
  const covered=(x,z)=>replacements.some(b=>{
    const a=(b.rot||0)*Math.PI/180,dx=x-b.cx,dz=z-b.cz;
    return Math.abs(dx*Math.cos(a)+dz*Math.sin(a))<b.w/2&&Math.abs(dz*Math.cos(a)-dx*Math.sin(a))<b.d/2;
  });
  const tracedCenters = buildings.filter((b) => b.src !== 'osm').map((b) => ({ x: b.cx, z: b.cz }));

  for (const b of buildings) {
    let cx = b.cx, cz = b.cz, w = b.w, d = b.d, rot = b.rot || 0;
    // 材料学院东门已经包含在复合模型中，原连接体会封死首层。
    if(b.src==='traced'&&cx===-256&&cz===-632)continue;
    let poly = b.poly;
    const eastLink=b.src==='traced'&&cx===352&&cz===-996;
    const westLink=b.src==='traced'&&cx===243&&cz===-981;
    if(eastLink)poly=[[342,-1005],[362,-1005],[362,-987],[342,-987]];

    if (b.src === 'osm' && poly && poly.length >= 3) {
      cx = 0; cz = 0;
      for (const [x, z] of poly) { cx += x; cz += z; }
      cx /= poly.length; cz /= poly.length;
      if (covered(cx,cz)||tracedCenters.some((t) => Math.hypot(t.x - cx, t.z - cz) < 16)) continue;
    }

    if (cx == null || cz == null || inExclusion(cx, cz)) continue;

    // 相邻西翼原东端 -142 与南翼西端 -150 交叠，保持西墙位置。
    if(b.src==='traced'&&cx===-167.5&&cz===-146.5&&w===51){cx=-171.5;w=43;}
    const core=coreBlock(b);
    if(core){
      coreSlots.push(coreAnchor(root,physics,b,core,terrain.getHeight(cx,cz)-.35));
      continue;
    }
    const kind = getKind(b.kind);
    const spec = resolveBuildingSpec(b, cx, cz, w, d, kind);
    const { floors, floorH, H } = spec;
    const baseY = terrain.getHeight(cx, cz) - 0.35;

    if (poly && poly.length >= 3) {
      try {
        const clearance=westLink||eastLink?5.4:0;
        const sh = new THREE.Shape();
        poly.forEach(([x, z], i) => (i ? sh.lineTo(x - cx, -(z - cz)) : sh.moveTo(x - cx, -(z - cz))));
        const ext = new THREE.ExtrudeGeometry(sh, { depth: H-clearance, bevelEnabled: false });
        ext.rotateX(-Math.PI / 2);
        ext.translate(cx, baseY+clearance, cz);
        const pos = ext.attributes.position;
        const uv = ext.attributes.uv;
        const normal = ext.attributes.normal;
        for (let i = 0; i < pos.count; i++) {
          const wallU = (pos.getZ(i) * normal.getX(i) - pos.getX(i) * normal.getZ(i)) / 16;
          const wallV = Math.abs(normal.getY(i)) > 0.9 ? 0.02 : (pos.getY(i) - baseY) / (floorH * 4);
          uv.setXY(i, wallU, wallV);
        }
        const ck = bCell(cx, cz);
        const polyNI = paintVertexColor(ext.index ? ext.toNonIndexed() : ext, spec.wallColor);
        ((wallBuckets[kind] ||= {})[ck] ||= []).push(polyNI);

        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        for (const [x, z] of poly) {
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
        }
        physics.addBox((minX+maxX)/2,baseY+(H+clearance)/2,(minZ+maxZ)/2,(maxX-minX)/2,(H-clearance)/2,(maxZ-minZ)/2,0,'exterior');
        if(clearance){
          // 连廊下架空，承重柱与碰撞使用相同的地面位置。
          const piers=eastLink?[[344,-1003],[344,-989],[360,-989],[351,-1003]]
            :[[220,-945],[229,-949],[223,-959],[234,-962],[222,-972],[238,-972],[224,-984],[242,-984],[232,-996],[247,-996],[240,-1008],[257,-1008],[253,-1021],[269,-1021],[273,-1031]];
          for(const [x,z] of piers){
            const y=baseY+clearance/2;
            const post=new THREE.BoxGeometry(1.12,clearance,1.12).translate(x,y,z).toNonIndexed();
            const stone=stoneWallBuckets[ck] ||= [];
            stone.push(paintVertexColor(post,spec.wallColor));
            const cap=new THREE.BoxGeometry(1.7,.4,1.7).translate(x,baseY+clearance-.2,z).toNonIndexed();
            stone.push(paintVertexColor(cap,spec.wallColor));
            physics.addBox(x,y,z,.56,clearance/2,.56,0,'exterior');
          }
        }
      } catch {}
    } else if (w > 2 && d > 2) {
      const rotY = -(rot * Math.PI) / 180;
      const ck = bCell(cx, cz);
      if(isWestBlock(b)){
        readingWings.add({cx,cz,w,d,baseY,H,rotY,west:true});
        physics.addBox(cx,baseY+H/2,cz,w/2,H/2,d/2,rotY,'exterior');
        continue;
      }
      // 只替换单独描绘的图书馆附翼，保留八角厅和主馆的既有建模。
      if(b.src==='traced'&&b.kind==='library'&&/^library (podium |east octagon annex|south )/.test(b.note||'')){
        const profile=wingProfile(b.note,H);
        readingWings.add({cx,cz,w,d,baseY,rotY,...profile});
        physics.addBox(cx,baseY+profile.H/2,cz,w/2,profile.H/2,d/2,rotY,'exterior');
        if(profile.south)physics.addBox(cx+w/2-3.21,baseY+profile.H+.71,cz+d/2-6.2,3.19,.71,5.28,rotY,'exterior');
        // 阅读翼没有普通楼的散水平台，避免在地面上方半米悬挂阴影。
        continue;
      }
      const trimCell = (trimBuckets[ck] ||= []);
      const useProcStone = facadeGen.isNearFocus(cx, cz) && w >= 8 && d >= 6 && floors >= 2 && quality?.id !== 'low';

      // Crisp 45° chamfered beveled architectural volume (catches sunlit edge highlights instead of razor-sharp CG boxes!)
      const wallGeo = createBeveledBoxGeometry(w, H, d, 0.085, {
        uTile: useProcStone ? 8.0 : 16.0,
        vTile: useProcStone ? 8.0 : floorH * 4,
      });
      wallGeo.rotateY(rotY);
      wallGeo.translate(cx, baseY + H / 2, cz);
      paintVertexColor(wallGeo, spec.wallColor);
      if (useProcStone) {
        (stoneWallBuckets[ck] ||= []).push(wallGeo);
      } else {
        ((wallBuckets[kind] ||= {})[ck] ||= []).push(wallGeo);
      }

      // Emit GPU-instanced 3D recessed windows, mullions, sills, dorm balconies, AC units & style accents!
      const fins=w>=25 && d>=9 && floors>=3 && H>9 && kind!=="dorm"?finAxes(w,spec.bayW,isLow):[];
      facadeGen.addBuilding({ cx, baseY, cz, w, d, rotY, spec, fins });

      const plinth = new THREE.BoxGeometry(w + 0.55, 3.8, d + 0.55);
      plinth.rotateY(rotY);
      plinth.translate(cx, baseY - 1.35, cz);
      (plinthBuckets[ck] ||= []).push(plinth.toNonIndexed());

      // Concrete building foundation sidewalk apron (eliminates "box stabbed into grass" look)
      const apron = new THREE.BoxGeometry(w + 2.8, 0.55, d + 2.8);
      apron.rotateY(rotY);
      apron.translate(cx, baseY + 0.25, cz);
      (plinthBuckets[ck] ||= []).push(apron.toNonIndexed());
      contactShadows.push({cx,cy:baseY+.531,cz,w,d,rotY});

      // Crisp architectural overhanging cornice parapet + clean corner pilasters & entrance portico (leaves real photo PBR facade unobstructed!)
      const cornice = new THREE.BoxGeometry(w + 1.25, 0.86, d + 1.25);
      cornice.rotateY(rotY);
      cornice.translate(cx, baseY + H + 0.36, cz);
      trimCell.push(cornice.toNonIndexed());

      // Crisp Qianhu modernist horizontal white floor-slab eyebrows & dorm balcony slabs (authentic 2003 Qianhu architecture!)
      if (w >= 14 && d >= 9 && floors >= 3) {
        const pilW = 0.82;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const pil = new THREE.BoxGeometry(pilW, H + 0.4, pilW);
          pil.translate(sx * (w / 2 - 0.1), baseY + H / 2, sz * (d / 2 - 0.1));
          pil.rotateY(rotY);
          pil.translate(cx, 0, cz);
          trimCell.push(pil.toNonIndexed());
        }
        // 长立面每三至四开间加一道竖向遮阳翼，停在首层雨棚上方。
        // 复用外檐批次，按已有开间轴线布置，不封窗或占用人行空间。
        if(w>=25 && H>9 && kind!=='dorm'){
          for(const x of fins){
            for(const sign of [-1,1]){
              const fin=new THREE.BoxGeometry(.38,H-4.4,1.02);
              fin.translate(x,baseY+(H+4.4)/2,sign*(d/2+.43));
              fin.rotateY(rotY);
              fin.translate(cx,0,cz);
              trimCell.push(fin.toNonIndexed());
            }
          }
        }
        const bandStep = kind === 'dorm' ? 2 : floors >= 6 ? 2 : 3;
        const proj = kind === 'dorm' ? 0.95 : 0.62;
        for (let fl = 2; fl < floors; fl += bandStep) {
          const band = new THREE.BoxGeometry(w + proj, 0.34, d + proj);
          band.rotateY(rotY);
          band.translate(cx, baseY + fl * floorH, cz);
          trimCell.push(band.toNonIndexed());
        }
        // Entrance portico canopy + twin entry columns projecting from front facade
        const cW = Math.min(10.5, w * 0.34);
        const canopy = new THREE.BoxGeometry(cW, 0.44, 3.3);
        canopy.translate(0, baseY + 4.1, d / 2 + 1.5);
        canopy.rotateY(rotY);
        canopy.translate(cx, 0, cz);
        trimCell.push(canopy.toNonIndexed());
        for (const px of [-cW * 0.42, cW * 0.42]) {
          const col = new THREE.BoxGeometry(0.4, 4.0, 0.4);
          col.translate(px, baseY + 2.0, d / 2 + 2.8);
          col.rotateY(rotY); col.translate(cx, 0, cz);
          trimCell.push(col.toNonIndexed());
        }
        // Authentic NCU College Building Name Plaque mounted cleanly above matched exact college building porticos (v25 #3!)
        // PLUS v32 tall vertical gold/ivory facade corner tower signage matching NCU 360° Zhihua & Humanities Buildings!
        if (!isLow && spec.isExact && spec.name && cW >= 4.2) {
          const cleanName = spec.name.replace(/(南座|北座|东座|中座|南教学翼|东翼|南翼|西翼)$/, '') || spec.name;
          const pTex = makeSignTexture(cleanName, { bg: '#1b263b', fg: '#fde68a', border: '#d4a635', w: 512, h: 104, fontSize: 44, shadow: false });
          const pMat = new THREE.MeshStandardMaterial({
            map: pTex, emissive: '#f59e0b', emissiveMap: pTex, emissiveIntensity: 0, roughness: 0.38, metalness: 0.25,
          });
          env.registerLampMaterial(pMat);
          const pW = Math.min(cW * 0.92, 6.8);
          const plaque = new THREE.Mesh(new THREE.PlaneGeometry(pW, pW * 0.21), pMat);
          const lx = 0, ly = baseY + 4.88, lz = d / 2 + 3.16;
          const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
          plaque.position.set(cx + lx * cosR + lz * sinR, ly, cz - lx * sinR + lz * cosR);
          plaque.rotation.y = rotY;
          plaque.userData.cullDist = 115;
          plaque.userData.cullCenter = [plaque.position.x, plaque.position.z];
          root.add(plaque);

          if (floors >= 5 && w >= 16) {
            const shortVert = cleanName.replace(/教学楼|综合实验楼|办公主楼|办公楼/, '楼').slice(0, 6);
            const vTex = makeSignTexture(shortVert, { bg: 'transparent', fg: '#e5be5c', w: 160, h: 768, fontSize: 92, vertical: true, shadow: true });
            const vMat = new THREE.MeshStandardMaterial({
              map: vTex, transparent: true, alphaTest: 0.12, emissive: '#f59e0b', emissiveMap: vTex, emissiveIntensity: 0, metalness: 0.72, roughness: 0.28,
            });
            env.registerLampMaterial(vMat);
            const vH = Math.min(H * 0.48, 8.8);
            const vMesh = new THREE.Mesh(new THREE.PlaneGeometry(vH * 0.22, vH), vMat);
            const vx = w * 0.36, vy = baseY + H - vH * 0.56 - 0.8, vz = d / 2 + 0.22;
            vMesh.position.set(cx + vx * cosR + vz * sinR, vy, cz - vx * sinR + vz * cosR);
            vMesh.rotation.y = rotY;
            vMesh.userData.cullDist = 260;
            vMesh.userData.cullCenter = [vMesh.position.x, vMesh.position.z];
            root.add(vMesh);
          }
        }
      }

      // Authentic Nanchang University Qianhu Campus modern flat architectural roofs + rooftop mechanical penthouses (matching real campus photos!)
      const roof = new THREE.BoxGeometry(w + 0.3, 0.36, d + 0.3);
      roof.rotateY(rotY);
      roof.translate(cx, baseY + H + 0.58, cz);
      const roofNI = roof.toNonIndexed();
      const rc = new THREE.Color(b.roof && /^#[0-9a-fA-F]{6}$/.test(b.roof) ? b.roof : '#cfd3d8');
      rc.lerp(new THREE.Color('#dde1e6'), 0.45);
      const rCols = new Float32Array(roofNI.attributes.position.count * 3);
      for (let i = 0; i < roofNI.attributes.position.count; i++) {
        rCols[i * 3] = rc.r; rCols[i * 3 + 1] = rc.g; rCols[i * 3 + 2] = rc.b;
      }
      roofNI.setAttribute('color', new THREE.BufferAttribute(rCols, 3));
      (roofBuckets[ck] ||= []).push(roofNI);

      if (w >= 14 && d >= 10 && floors >= 3) {
        const mech = new THREE.BoxGeometry(Math.min(7.5, w * 0.2), 2.3, Math.min(5.2, d * 0.28));
        mech.translate(w * 0.14, 0, -d * 0.12);
        mech.rotateY(rotY);
        mech.translate(cx, baseY + H + 1.65, cz);
        trimCell.push(mech.toNonIndexed());

        // Secondary rooftop HVAC chiller units & low parapet mechanical silhouettes (breaks flat cardboard box roofs at 0 extra DC!)
        const hvacW = Math.min(3.2, w * 0.12);
        const hvac = new THREE.BoxGeometry(hvacW, 1.15, Math.min(2.2, d * 0.14));
        hvac.translate(-w * 0.22, 0, d * 0.14);
        hvac.rotateY(rotY);
        hvac.translate(cx, baseY + H + 1.05, cz);
        trimCell.push(hvac.toNonIndexed());

        if (floors >= 4 && w >= 22) {
          const tank = new THREE.CylinderGeometry(0.95, 0.95, 1.85, 8);
          tank.translate(-w * 0.12, 0, -d * 0.18);
          tank.rotateY(rotY);
          tank.translate(cx, baseY + H + 1.45, cz);
          trimCell.push(tank.toNonIndexed());
        }

        if ((b.note && /solar/i.test(b.note)) || (kind === 'lab' && w > 28) || (kind === 'dorm' && w > 26)) {
          // 屋面分排，限制高侧与屋顶距离，避免低侧插入楼体。
          const rows=Math.max(1,Math.ceil(d*.42/3.8));
          const spacing=d*.42/rows;
          for(let j=0;j<rows;j++){
            const panel=new THREE.BoxGeometry(w*.62,.14,spacing*.9);
            panel.rotateX(.2);
            panel.translate(0,0,(j-(rows-1)/2)*spacing);
            panel.rotateY(rotY);
            panel.translate(cx,baseY+H+1.05,cz);
            solarGeos.push(panel.toNonIndexed());
          }
        }
      }

      physics.addBox(cx, baseY + H / 2, cz, w / 2, H / 2, d / 2, rotY, 'exterior');
    }
  }

  const kindPalette = {
    library: { color: '#ffffff', metal: 0.62 },
    teaching: { color: '#f8f7f3', metal: 0.58 },
    admin: { color: '#ffffff', metal: 0.62 },
    lab: { color: '#f4f6f9', metal: 0.68 },
    dorm: { color: '#fff3ea', metal: 0.48 },
    canteen: { color: '#fff8f0', metal: 0.58 },
    gym: { color: '#e6eff8', metal: 0.80 },
    other: { color: '#f7f5f0', metal: 0.55 },
  };
  for (const [kind, cellMap] of Object.entries(wallBuckets)) {
    const f = textures.facades[kind] || textures.facades.other;
    const pal = kindPalette[kind] || kindPalette.other;
    // Bright NCU Qianhu modernist calibration + analytical Architectural GI/AO over DSLR CC0 photographic PBR facades!
    const mat = applyArchitecturalGIShader(
      new THREE.MeshStandardMaterial({
        map: f.map,
        normalMap: f.normalMap,
        normalScale: new THREE.Vector2(1.35, 1.35),
        roughnessMap: f.roughnessMap,
        roughness: 0.94,
        metalnessMap: f.metalnessMap,
        metalness: f.metalnessMap ? pal.metal : 0.025,
        color: pal.color,
        vertexColors: true,
        emissive: new THREE.Color('#ffdca2'),
        emissiveMap: f.emissiveMap,
        emissiveIntensity: 0,
        envMapIntensity: 2.05,
      }),
      { baseY: 2.35, aoHeight: 3.0, aoDarken: 0.25, underDarken: 0.36, fresnelBoost: 0.06 },
    );
    if(isLow && f.map && f.metalnessMap)photoWindows(mat,kind,env);
    env.registerBuildingMaterial(mat);
    for (const [ck, geos] of Object.entries(cellMap)) {
      if (!geos.length) continue;
      const geo = mergeGeometries(geos, false);
      geo.computeBoundingBox(); geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = 'buildings-' + kind;
      mesh.userData.cullDist = isLow ? 460 : quality?.id==='medium' ? 620 : 780;
      mesh.userData.cullBounds = geo.boundingBox;
      root.add(mesh);
    }
  }

  // v31 Nano Banana 360°-grounded dressed stone ashlar walls for near-focus buildings carrying true 3D recessed window bays!
  const nearWallPbr = textures.v31?.gateLimestone || textures.archStone;
  const stoneWallMat = applyArchitecturalGIShader(
    new THREE.MeshStandardMaterial({
      map: nearWallPbr.map,
      normalMap: nearWallPbr.normalMap,
      normalScale: new THREE.Vector2(0.72, 0.72),
      roughnessMap: nearWallPbr.roughnessMap,
      roughness: 0.80,
      metalness: 0.04,
      vertexColors: true,
      envMapIntensity: 1.05,
    }),
    { baseY: 2.35, aoHeight: 3.0, aoDarken: 0.25, underDarken: 0.36, fresnelBoost: 0.07 },
  );
  stoneCourses(stoneWallMat);
  for (const [ck, geos] of Object.entries(stoneWallBuckets)) {
    if (!geos.length) continue;
    const geo = mergeGeometries(geos, false);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, stoneWallMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'buildings-procedural-stone';
    mesh.userData.cullDist = isLow ? 460 : quality?.id==='medium' ? 620 : 780;
    mesh.userData.cullBounds = geo.boundingBox;
    root.add(mesh);
  }
  facadeGen.finalize(root);

  // v32: Iconic Pale-Green Glazed Elevated Steel Skybridges (跨街玻璃连廊) at Humanities Building & Zhihua Science Building!
  if (!isLow) {
    const skyGlassMat = new THREE.MeshStandardMaterial({
      color: '#8fc0b4', transparent: true, opacity: 0.62, roughness: 0.10, metalness: 0.34, envMapIntensity: 1.75,
    });
    const skyFrameMat = new THREE.MeshStandardMaterial({ color: '#dde3e8', roughness: 0.45, metalness: 0.42 });
    const skyBridges = [
      { x: -373.5, z: -265.0, len: 31.8, yOff: 8.6, rotY: 0.04 }, // Humanities East <-> Mid (人文楼跨院玻璃连廊)
    ];
    for (const sb of skyBridges) {
      const sbg = new THREE.Group();
      const gy = terrain.getHeight(sb.x, sb.z);
      sbg.position.set(sb.x, gy + sb.yOff, sb.z);
      sbg.rotation.y = sb.rotY;
      sbg.userData.cullDist = 340;
      sbg.userData.cullCenter = [sb.x, sb.z];
      const floor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, sb.len), skyFrameMat);
      floor.castShadow = true; floor.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.28, sb.len + 0.4), skyFrameMat);
      roof.position.y = 3.25; roof.castShadow = true;
      const glassBox = new THREE.Mesh(new THREE.BoxGeometry(3.56, 2.95, sb.len - 0.2), skyGlassMat);
      glassBox.position.y = 1.64;
      sbg.add(floor, roof, glassBox);
      for (let mz = -sb.len * 0.45; mz <= sb.len * 0.45; mz += 2.2) {
        for (const sx of [-1.82, 1.82]) {
          const mull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.0, 0.09), skyFrameMat);
          mull.position.set(sx, 1.64, mz);
          sbg.add(mull);
        }
      }
      root.add(sbg);
    }
  }

  const detailGroup = new THREE.Group();
  detailGroup.name = 'buildings-detail';
  root.add(detailGroup);

  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.archStone.map,
    normalMap: textures.archStone.normalMap,
    vertexColors: true,
    roughness: 0.9,
  });
  for (const [ck, geos] of Object.entries(roofBuckets)) {
    if (!geos.length) continue;
    const geo = mergeGeometries(geos, false);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, roofMat);
    m.receiveShadow = true;
    m.userData.cullDist = isLow ? 420 : 560;
    m.userData.cullBounds = geo.boundingBox;
    detailGroup.add(m);
  }
  const trimPbr = textures.v31?.castConcrete || textures.archStone;
  const trimMat = applyArchitecturalGIShader(
    new THREE.MeshStandardMaterial({
      map: trimPbr.map,
      normalMap: trimPbr.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: trimPbr.roughnessMap,
      color: '#f2f1ec',
      roughness: 0.76,
    }),
    { baseY: 2.35, aoHeight: 2.4, aoDarken: 0.22, underDarken: 0.42, fresnelBoost: 0.05 },
  );
  readingWings.finish(root,trimMat,textures,env);
  for (const [ck, geos] of Object.entries(trimBuckets)) {
    if (isLow || !geos.length) continue;
    const geo = mergeGeometries(geos, false);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, trimMat);
    m.castShadow = true; m.receiveShadow = true;
    m.userData.cullDist = 440;
    m.userData.cullBounds = geo.boundingBox;
    detailGroup.add(m);
  }
  const plinthMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkPbr.map,
    normalMap: textures.sidewalkPbr.normalMap,
    roughnessMap: textures.sidewalkPbr.roughnessMap,
    color: '#c4c2bc',
    roughness: 0.88,
  });
  for (const [ck, geos] of Object.entries(plinthBuckets)) {
    if (isLow || !geos.length) continue;
    const geo = mergeGeometries(geos, false);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, plinthMat);
    m.receiveShadow = true;
    m.userData.cullDist = 360;
    m.userData.cullBounds = geo.boundingBox;
    detailGroup.add(m);
  }
  if (solarGeos.length) {
    const m = new THREE.Mesh(
      mergeGeometries(solarGeos, false),
      new THREE.MeshStandardMaterial({ map: textures.solarPanel, roughness: 0.16, metalness: 0.48, envMapIntensity: 1.6 }),
    );
    root.add(m);
  }
  if(contactShadows.length)root.add(apronShade(contactShadows));
}

function _buildReal3DCoreNature(root, world, terrain, propLib, physics, quality = null) {
  const isLow = quality?.id === 'low';
  let seed = 4192837;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  // Keep sparse twiggy pine_sapling_small strictly in distant outer parks & lakeshores (never blocking lush foreground Camphor/Ginkgo sightlines!)
  const heroTall = [];
  const addHeroTree = (x, z, sBase = 1.0) => {
    const y = terrain.getHeight(x, z);
    if (y < 0.72 || !propLib.has('tree_tall')) return;
    heroTall.push({ x, y: y - 0.12, z, rotY: rand() * Math.PI * 2, scale: sBase * (0.88 + rand() * 0.28) });
    if (!isLow && propLib.has('tree_tall')) physics?.addBox(x, y + 2.0, z, 0.36, 2.0, 0.36, 0, 'exterior');
  };

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    addHeroTree(481.5 + Math.cos(a) * 99, -539.5 + Math.sin(a) * 99, 1.12);
  }
  for (const [rx, rz] of [[334, -1208], [412, -1214], [344, -1194], [274, -954], [326, -954]]) {
    addHeroTree(rx, rz, 1.05);
  }
  if (!isLow && heroTall.length) root.add(propLib.createInstanced('tree_tall', heroTall, { castShadow: false, receiveShadow: true, chunkSize: 380, maxDist: 240 }));

  // 2. Photo-scanned CC0 3D Garden Shrubs nestled along plaza borders, flowerbeds, lawns & lakeshores!
  if (!isLow && propLib.has('shrub')) {
    const shrubs = [];
    const addShrub = (x, z, s = 1.0) => {
      const y = terrain.getHeight(x, z);
      if (y < 0.65) return;
      shrubs.push({ x, y: y - 0.05, z, rotY: rand() * Math.PI * 2, scale: s * (0.8 + rand() * 0.45) });
    };
    for (let x = -94; x <= 110; x += 9) {
      addShrub(x, -239, 1.05);
      if (x < -55) addShrub(x, -289, 1.05);
    }
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 10) {
      addShrub(190 + Math.cos(a) * 32, -266 + Math.sin(a) * 32, 0.95);
      addShrub(481.5 + Math.cos(a) * 94, -539.5 + Math.sin(a) * 94, 1.15);
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const sx = 385 + Math.cos(a) * (20 + rand() * 22);
      const sz = -1218 + Math.sin(a) * (16 + rand() * 20);
      if (sx > 336 && sx < 400 && sz > -1227 && sz < -1209) continue;
      addShrub(sx, sz, 1.05);
    }
    for(let i=0;i<58;i++){
      const x=298+7*Math.sin(i*3.12)+4*Math.sin(i*.83),z=-1264+i*1.62;
      if(Math.abs(z+1218)<8||Number.isFinite(terrain.street.height(x,z,-Infinity)))continue;
      const y=terrain.getHeight(x,z);
      if(y>.64&&Math.abs(terrain.getWalkHeight(x,z)-y)<.08)
        shrubs.push({x,z,y:y-.04,rotY:i*2.4,scale:.48+.27*Math.cos(i*1.42)});
    }
    root.add(propLib.createInstanced('shrub', shrubs, { castShadow: false, receiveShadow: true, chunkSize: 360, maxDist: 145 }));
  }

  // 3. Photo-scanned CC0 3D Mossy Lakeside Boulders lining Runxi Lake, Front Lake & Longteng Lake shores!
  if (propLib.has('lake_rock')) {
    const rocks = [];
    for (const w of world.water || []) {
      const outer = w.outer;
      if (!outer || outer.length < 4) continue;
      for (let i = 0; i < outer.length; i += 2) {
        const [rx, rz] = outer[i];
        // Focus dense lakeside boulders within core sightseeing zone
        if (rx < -320 || rx > 920 || rz < -1340 || rz > 80) continue;
        if (rand() > 0.58) continue;
        const ry = terrain.getHeight(rx, rz);
        if (ry > 1.45) continue;
        rocks.push({
          x: rx + (rand() - 0.5) * 2.5,
          y: Math.max(-0.25, ry - 0.35),
          z: rz + (rand() - 0.5) * 2.5,
          rotY: rand() * Math.PI * 2,
          scale: 0.75 + rand() * 1.15,
          scaleY: 0.55 + rand() * 0.65,
        });
      }
    }
    if (rocks.length) root.add(propLib.createInstanced('lake_rock', rocks.slice(0, isLow ? 32 : 80), { castShadow: false, receiveShadow: true, chunkSize: 380, maxDist: isLow ? 160 : 260 }));
  }
}

function _buildStreetlights(root, roads, terrain, textures, env, propLib,low) {
  const pts = [];
  const plazaLamps = [
    [-95, -242], [-95, -286], [-62, -242], [-62, -286], [-28, -235], [-28, -298], [8, -236], [56, -236], [105, -236], [105, -297],
    [168, -220], [212, -220], [168, -264], [212, -264], [125, -45], [176, -75], [139, -18], [189, -48],
    [481.5, -450], [481.5, -628], [392, -539.5], [571, -539.5], [418, -476], [545, -476], [418, -603], [545, -603],
    [275, -955], [325, -955], [-442, -230], [-442, -270], [-472, -150], [-472, -190],
  ];
  for (const [x, z] of plazaLamps) {
    const y = terrain.getWalkHeight(x, z);
    if (y >= 0.35) pts.push([x, y, z, 0]);
  }
  for (const r of roads) {
    if (!['secondary', 'residential', 'unclassified', 'service'].includes(r.kind) || !r.pts) continue;
    const off = (r.w || 7) * 0.5 + 1.25;
    const stepLen = r.kind === 'service' ? 115 : 72;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [x1, z1] = r.pts[i], [x2, z2] = r.pts[i + 1];
      const d = Math.hypot(x2 - x1, z2 - z1);
      const n = Math.floor(d / stepLen);
      const nx = -(z2 - z1) / (d || 1), nz = (x2 - x1) / (d || 1);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        const x = x1 + (x2 - x1) * t + nx * off;
        const z = z1 + (z2 - z1) * t + nz * off;
        const y = terrain.getHeight(x, z);
        if (y >= 0.45) pts.push([x, y, z, Math.atan2(nx, nz)]);
      }
    }
  }
  if (!pts.length) return;
  const N = Math.min(pts.length, 260);
  for (let i = 0; i < N; i++) {
    env.registerLampAnchor?.(pts[i][0], pts[i][1], pts[i][2]);
  }

  const poolGeo = new THREE.PlaneGeometry(11, 11);
  poolGeo.rotateX(-Math.PI / 2);

  const poolMat = new THREE.MeshBasicMaterial({
    map: textures.lampPool,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  env.registerLampPoolMaterial(poolMat);

  const pools = new THREE.InstancedMesh(poolGeo, poolMat, N);
  const dummy = new THREE.Object3D();
  const upVec = new THREE.Vector3(0, 1, 0);
  const surfNorm = new THREE.Vector3();
  const qAlign = new THREE.Quaternion();

  if (propLib?.has('street_lamp')) {
    // Use real photo-scanned CC0 3D streetlamp .glb spatially chunked for fast frustum culling!
    const lampItems = pts.slice(0, N).map(([px, py, pz, rot]) => ({ x: px, y: py, z: pz, rotY: rot, scale: 1.0 }));
    const lights=new THREE.Group();
    root.add(lights);
    lights.add(propLib.createInstanced('street_lamp',lampItems,{castShadow:false,receiveShadow:true,chunkSize:low?0:240,maxDist:low?0:190}));
    const bulbGeo = new THREE.SphereGeometry(0.14, 8, 8);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#aeb6c0', emissive: new THREE.Color('#ffca6b'), emissiveIntensity: 0, roughness: 0.35,
    });
    env.registerLampMaterial(bulbMat);
    const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, N);
    for (let i = 0; i < N; i++) {
      const [px, py, pz] = pts[i];
      dummy.position.set(px, py + 4.89, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);

      const hx = terrain.getHeight(px + 2, pz) - terrain.getHeight(px - 2, pz);
      const hz = terrain.getHeight(px, pz + 2) - terrain.getHeight(px, pz - 2);
      surfNorm.set(-hx, 4, -hz).normalize();
      qAlign.setFromUnitVectors(upVec, surfNorm);
      dummy.position.set(px, py + 0.26, pz);
      dummy.quaternion.copy(qAlign);
      dummy.updateMatrix();
      pools.setMatrixAt(i, dummy.matrix);
    }
    bulbs.instanceMatrix.needsUpdate = true;
    pools.instanceMatrix.needsUpdate = true;
    lights.add(bulbs,pools);
    if(low)nearbyLamps(lights,pts.slice(0,N));
    return;
  }

  const base = new THREE.CylinderGeometry(0.16, 0.24, 0.65, 10);
  base.translate(0, 0.32, 0);
  const post = new THREE.CylinderGeometry(0.075, 0.14, 7.1, 10);
  post.translate(0, 3.65, 0);
  const arm = new THREE.BoxGeometry(0.09, 0.09, 1.48);
  arm.translate(0, 7.05, -0.65);
  const poleGeo = mergeGeometries([base.toNonIndexed(), post.toNonIndexed(), arm.toNonIndexed()], false);

  const bulbGeo = new THREE.BoxGeometry(0.38, 0.14, 0.72);
  bulbGeo.translate(0, 6.96, -1.2);

  const poleMat = new THREE.MeshStandardMaterial({ color: '#323a45', metalness: 0.72, roughness: 0.32, envMapIntensity: 1.3 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: new THREE.Color('#ffca6b'),
    emissiveIntensity: 0,
    roughness: 0.2,
  });
  env.registerLampMaterial(bulbMat);

  const poles = new THREE.InstancedMesh(poleGeo, poleMat, N);
  poles.castShadow = true;
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, N);
  for (let i = 0; i < N; i++) {
    const px = pts[i][0], py = pts[i][1], pz = pts[i][2];
    dummy.position.set(px, py, pz);
    dummy.rotation.set(0, pts[i][3], 0);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    bulbs.setMatrixAt(i, dummy.matrix);

    const hx = terrain.getHeight(px + 2, pz) - terrain.getHeight(px - 2, pz);
    const hz = terrain.getHeight(px, pz + 2) - terrain.getHeight(px, pz - 2);
    surfNorm.set(-hx, 4, -hz).normalize();
    qAlign.setFromUnitVectors(upVec, surfNorm);
    dummy.position.set(px, py + 0.26, pz);
    dummy.quaternion.copy(qAlign);
    dummy.updateMatrix();
    pools.setMatrixAt(i, dummy.matrix);
  }
  poles.instanceMatrix.needsUpdate = true;
  bulbs.instanceMatrix.needsUpdate = true;
  pools.instanceMatrix.needsUpdate = true;
  root.add(poles, bulbs, pools);
}

function _buildCampusProps(root, terrain, textures, propLib, physics, quality = null) {
  const isLow = quality?.id === 'low';
  const dummy = new THREE.Object3D();
  // Exact plaza surface height (idempotent fallback since worldBuilder runs before landmark deck registration)
  const propY = (x, z) => {
    const base = terrain.getWalkHeight(x, z);
    if (Math.hypot(x - 191, z + 20) < 91) return Math.max(base, terrain.getHeight(x, z) + 0.15);
    if (x > -122 && x < -12 && z > -301 && z < -227) return Math.max(base, terrain.getHeight(x, z) + 0.25);
    return base;
  };

  // 1. REAL Photo-Scanned CC0 3D Stone Planters densely stuffed with 3D shrubs & Fire Hydrants (zero spindly wireframe tables!)
  if (propLib?.has('planter_stone')) {
    const [sp1x, sp1z] = gateWorld(-18, -32);
    const [sp2x, sp2z] = gateWorld(18, -32);
    const planterPlants = [];
    const planterFerns = [];
    const stonePlanters = [
      [sp1x, sp1z, 0.55], [sp2x, sp2z, 0.55],
      [-46, -252, Math.PI / 2], [-46, -276, Math.PI / 2],
      [278, -966, 0], [322, -966, 0],
    ].map(([x, z, rot]) => {
      const y = propY(x, z);
      physics?.addBox(x, y + 0.45, z, 0.78, 0.45, 0.36, rot, 'exterior');
      const dx = Math.cos(rot) * 0.34, dz = -Math.sin(rot) * 0.34;
      planterPlants.push({ x: x - dx, y: y + 0.32, z: z - dz, rotY: rot + 0.5, scale: 1.35 });
      planterPlants.push({ x: x + dx, y: y + 0.32, z: z + dz, rotY: rot + 2.1, scale: 1.28 });
      planterFerns.push({ x, y: y + 0.34, z, rotY: rot + 1.2, scale: 1.25 });
      return { x, y, z, rotY: rot, scale: 1.18 };
    });
    root.add(propLib.createInstanced('planter_stone', stonePlanters, { castShadow: !isLow, receiveShadow: true, chunkSize: 360, maxDist: 165 }));
    if (!isLow && propLib?.has('shrub_wide')) {
      root.add(propLib.createInstanced('shrub_wide', planterPlants, { castShadow: true, receiveShadow: true, chunkSize: 360, maxDist: 165 }));
    }
    if (!isLow && propLib?.has('fern')) {
      root.add(propLib.createInstanced('fern', planterFerns, { castShadow: false, receiveShadow: true, chunkSize: 360, maxDist: 145 }));
    }
  }
  if (!isLow && propLib?.has('fire_hydrant')) {
    const hydrants = [
      [130, -52, 0.55], [22, -242, 0], [-20, -242, 0], [160, -242, 0], [268, -950, 0], [450, -476, 0],
    ].map(([x, z, rot]) => {
      const y = propY(x, z);
      physics?.addBox(x, y + 0.45, z, 0.25, 0.45, 0.25, 0, 'exterior');
      return { x, y, z, rotY: rot, scale: 1.0 };
    });
    root.add(propLib.createInstanced('fire_hydrant', hydrants, { castShadow: true, receiveShadow: true, chunkSize: 380, maxDist: 140 }));
  }

  // 2. Polished Granite Stone Sphere Bollards ("花岗岩石球路桩" — iconic at Chinese university plazas, 1 Draw Call!)
  const bollardSpots = [];
  for (let i = -3; i <= 3; i++) {
    bollardSpots.push([-96, -264 + i * 3.8]); // Library plaza west edge
    bollardSpots.push([190 + i * 3.8, -216]); // Peace Plaza south entrance
    bollardSpots.push([300 + i * 3.6, -946]); // Wisdom Eye south plaza
  }
  const gateBollardStart = bollardSpots.length;
  for (let lx = -16; lx <= 16; lx += 4.0) {
    bollardSpots.push(gateWorld(lx,-68));
  }
  const bBase = new THREE.CylinderGeometry(0.18, 0.22, 0.14, 10); bBase.translate(0, 0.07, 0);
  const bSphere = new THREE.SphereGeometry(0.24, 12, 10); bSphere.translate(0, 0.34, 0);
  const bollardGeo = mergeGeometries([bBase.toNonIndexed(), bSphere.toNonIndexed()], false);
  const bollardMat = new THREE.MeshStandardMaterial({
    map: textures.graniteWall.map, normalMap: textures.graniteWall.normalMap, color: '#d8d5ce', roughness: 0.34, metalness: 0.08, envMapIntensity: 1.3,
  });
  const bollardInst = new THREE.InstancedMesh(bollardGeo, bollardMat, bollardSpots.length);
  bollardInst.castShadow = true;
  bollardInst.receiveShadow = true;
  const aoDiscGeo = new THREE.PlaneGeometry(1.15, 1.15);
  aoDiscGeo.rotateX(-Math.PI / 2);
  const aoDiscMat = new THREE.MeshBasicMaterial({
    map: getSoftContactAoTexture(),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const bollardAoInst = new THREE.InstancedMesh(aoDiscGeo, aoDiscMat, bollardSpots.length);
  for (let i = 0; i < bollardSpots.length; i++) {
    const [bx, bz] = bollardSpots[i];
    const by = propY(bx, bz);
    if (i >= gateBollardStart) physics.addBox(bx,by+0.29,bz,0.24,0.29,0.24,0.55,'exterior');
    dummy.position.set(bx, by, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bollardInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(bx, by + 0.025, bz);
    dummy.updateMatrix();
    bollardAoInst.setMatrixAt(i, dummy.matrix);
  }
  bollardInst.instanceMatrix.needsUpdate = true;
  bollardAoInst.instanceMatrix.needsUpdate = true;
  bollardInst.computeBoundingBox(); bollardInst.computeBoundingSphere();
  bollardAoInst.computeBoundingBox(); bollardAoInst.computeBoundingSphere();
  const stones=new THREE.Group();
  stones.add(bollardInst,bollardAoInst);
  if(isLow)nearbyInstances(stones,bollardSpots.map(([x,z])=>[x,0,z]),108);
  root.add(stones);

  // 3b. Subtle Golden-Amber Fallen Camphor Leaves along Core Plazas & Boulevards (1 Draw Call, lived-in campus atmosphere!)
  const leafSpots = [];
  let lSeed = 519231;
  const lRnd = () => { lSeed = (lSeed * 1664525 + 1013904223) >>> 0; return lSeed / 4294967296; };
  const leafZones = [
    [154, -56, 22, 18, 55],   // Main Gate granite curb & lawn edge
    [190, -330, 22, 10, 55],   // Motto Wall ceremonial courtyard
    [190, -246, 24, 18, 48],  // Peace Plaza perimeter
    [-58, -252, 26, 22, 58],  // Library Century Plaza
    [300, -962, 22, 16, 45],  // Wisdom Eye plaza
    [365, -1218, 28, 16, 48], // Runxi Lake shore paths
    [481, -486, 32, 16, 42],  // Zhengqi Plaza outer curb
    [-492, -162, 28, 22, 42], // Dorm & Canteen tree-lined curbs
  ];
  for (const [zx, zz, rx, rz, cnt] of leafZones) {
    for (let i = 0; i < cnt; i++) {
      const lx = zx + (lRnd() - 0.5) * 2 * rx;
      const lz = zz + (lRnd() - 0.5) * 2 * rz;
      const ly = propY(lx, lz);
      if (ly > 0.5) leafSpots.push([lx, ly + 0.035, lz, lRnd() * Math.PI * 2, 0.7 + lRnd() * 0.75, i % 4]);
    }
  }
  if (!isLow && leafSpots.length) {
    const leafGeo = new THREE.PlaneGeometry(0.18, 0.11);
    leafGeo.rotateX(-Math.PI / 2);
    const leafMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, metalness: 0.0 });
    const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafSpots.length);
    const lPalette = ['#b87c2c', '#c99338', '#8f5d24', '#9e7c34'].map((c) => new THREE.Color(c));
    for (let i = 0; i < leafSpots.length; i++) {
      const [lx, ly, lz, rot, sc, ci] = leafSpots[i];
      dummy.position.set(lx, ly, lz);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      leafInst.setMatrixAt(i, dummy.matrix);
      leafInst.setColorAt(i, lPalette[ci]);
    }
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    leafInst.computeBoundingBox(); leafInst.computeBoundingSphere();
    root.add(leafInst);
  }

  // 4. Real Photo-Scanned CC0 3D Sorted Trash Stations (trash_can.glb) & Architectural Planter Boxes (planter_box.glb)!
  if (!isLow && propLib?.has('trash_can')) {
    const [gx1, gz1] = gateWorld(-16, -56);
    const [gx2, gz2] = gateWorld(16, -56);
    const bins = [
      [gx1, gz1, 0.55 + Math.PI / 2], [gx2, gz2, 0.55 - Math.PI / 2],
      [-64, -245, 0], [-42, -245, 0], [-64, -283, Math.PI], [172, -218, 0], [208, -218, 0],
      [464, -478, 0.3], [498, -478, -0.3], [280, -954, 0], [320, -954, 0],
      [394, -1210, Math.PI], [-450, -234, Math.PI / 2],
    ].map(([x, z, rot]) => ({ x, y: propY(x, z), z, rotY: rot, scale: 1.0 }));
    root.add(propLib.createInstanced('trash_can', bins, { castShadow: false, receiveShadow: true, chunkSize: 380, maxDist: 120 }));
  }
  if (!isLow && propLib?.has('planter_box')) {
    const [px1, pz1] = gateWorld(-14, -46);
    const [px2, pz2] = gateWorld(14, -46);
    const planters = [
      [px1, pz1, 0.55], [px2, pz2, 0.55],
      [-104, -252, Math.PI / 2], [-104, -276, Math.PI / 2],
      [-58, -246, 0], [-58, -282, 0],
      [286, -966, 0], [314, -966, 0],
    ].map(([x, z, rot]) => ({ x, y: propY(x, z), z, rotY: rot, scale: 1.2 }));
    root.add(propLib.createInstanced('planter_box', planters, { castShadow: false, receiveShadow: true, chunkSize: 380, maxDist: 130 }));
  }

  // 长椅待地标台面注册后由 buildSeats 统一生成。
}

/**
 * High-density lived-in Chinese University Campus Mid-Ground Realism (~8 Draw Calls total):
 * - Continuous curbed manicured boxwood hedges framing Century Plaza, Main Gate, Motto Wall flanks & Wisdom Eye
 * - Authentic NCU dark-blue bilingual directional signposts (蓝底白字校园指路牌) & red-header notice boards (宣传栏)
 * - Curved-canopy E-bike charging sheds (电动车停车棚) stocked with neatly parked multi-color e-bikes
 * - Cast-iron road manhole covers (井盖) & black-yellow rubber speed bumps (减速带)
 */
function _buildCampusMidgroundDetails(root, world, terrain, textures, propLib, physics, quality = null) {
  const isLow = quality?.id === 'low';
  const dummy = new THREE.Object3D();
  const propY = (x, z) => Math.max(terrain.getHeight(x, z), terrain.getWalkHeight(x, z));

  // 1. REAL Photo-Scanned 3D Botanical Shrub & Fern Borders seated inside Granite Curbs (ZERO green BoxGeometry bricks!)
  const hedgeRuns = [
    // 世纪广场树池由 landmarks.js 按实景分段构建。
    // Wisdom Eye approach wings
    { x: 266, z: -956, len: 24, rot: 0 },
    { x: 334, z: -956, len: 24, rot: 0 },
    // Dorm Zone South courtyard edges
    { x: -556, z: -158, len: 24, rot: Math.PI / 2 },
    { x: -492, z: -158, len: 24, rot: Math.PI / 2 },
  ];
  for (const lx of [-34, 34]) {
    const [gx, gz] = gateWorld(lx, -34);
    hedgeRuns.push({ x: gx, z: gz, len: 28, rot: 0.55 + Math.PI / 2 });
  }

  const hedgeBlocks = [];
  const shrubWideItems = [];
  const shrubTallItems = [];
  const fernItems = [];
  let hSeed = 91827;
  const hRnd = () => { hSeed = (hSeed * 1664525 + 1013904223) >>> 0; return hSeed / 4294967296; };

  for (const r of hedgeRuns) {
    const segs = Math.max(1, Math.round(r.len / 6.5));
    const step = r.len / segs;
    const dx = Math.cos(r.rot), dz = -Math.sin(r.rot);
    for (let i = 0; i < segs; i++) {
      const off = (i + 0.5 - segs / 2) * step;
      const hx = r.x + dx * off;
      const hz = r.z + dz * off;
      const hy = propY(hx, hz);
      if (hy > 0.45) {
        hedgeBlocks.push({ x: hx, y: hy, z: hz, rot: r.rot, len: step - 0.12 });
        physics?.addBox(hx, hy + 0.55, hz, step * 0.48, 0.55, 0.68, r.rot, 'exterior');
      }
    }
    // Populate lush organic photo-scanned 3D shrubs & ferns continuously along each granite curb!
    const plantCount = Math.max(2, Math.round(r.len / 2.2));
    const pStep = r.len / plantCount;
    for (let i = 0; i < plantCount; i++) {
      const off = (i + 0.5 - plantCount / 2) * pStep;
      const px = r.x + dx * off + (hRnd() - 0.5) * 0.35;
      const pz = r.z + dz * off + (hRnd() - 0.5) * 0.35;
      const py = propY(px, pz) + 0.24;
      if (py < 0.6) continue;
      const item = { x: px, y: py, z: pz, rotY: hRnd() * Math.PI * 2, scale: 0.92 + hRnd() * 0.42 };
      const pick = i % 3;
      if (pick === 0) shrubWideItems.push(item);
      else if (pick === 1) shrubTallItems.push(item);
      else fernItems.push({ ...item, scale: 0.95 + hRnd() * 0.38 });
    }
  }
  if (hedgeBlocks.length) {
    const curbGeo = new THREE.BoxGeometry(1, 0.32, 1.38);
    curbGeo.translate(0, 0.16, 0);
    const curbMat = new THREE.MeshStandardMaterial({
      map: textures.graniteWall.map, normalMap: textures.graniteWall.normalMap, color: '#d4d0c8', roughness: 0.84,
    });
    const curbInst = new THREE.InstancedMesh(curbGeo, curbMat, hedgeBlocks.length);
    curbInst.receiveShadow = true; curbInst.castShadow = true;
    for (let i = 0; i < hedgeBlocks.length; i++) {
      const h = hedgeBlocks[i];
      dummy.position.set(h.x, h.y, h.z);
      dummy.rotation.set(0, h.rot, 0);
      dummy.scale.set(h.len, 1, 1);
      dummy.updateMatrix();
      curbInst.setMatrixAt(i, dummy.matrix);
    }
    curbInst.instanceMatrix.needsUpdate = true;
    curbInst.computeBoundingBox(); curbInst.computeBoundingSphere();
    root.add(curbInst);
  }
  if (!isLow && propLib?.has('shrub_wide') && shrubWideItems.length) {
    root.add(propLib.createInstanced('shrub_wide', shrubWideItems, { castShadow: true, receiveShadow: true, chunkSize: 360, maxDist: 175 }));
  }
  if (!isLow && propLib?.has('shrub_tall') && shrubTallItems.length) {
    root.add(propLib.createInstanced('shrub_tall', shrubTallItems, { castShadow: true, receiveShadow: true, chunkSize: 360, maxDist: 175 }));
  }
  if (!isLow && propLib?.has('fern') && fernItems.length) {
    root.add(propLib.createInstanced('fern', fernItems, { castShadow: false, receiveShadow: true, chunkSize: 360, maxDist: 145 }));
  }

  // 2. Authentic NCU Dark-Blue Bilingual Directional Campus Signposts (蓝底白字校园指路牌) + Red-Header Notice Boards!
  const steelPostMat = new THREE.MeshStandardMaterial({ color: '#2a333f', metalness: 0.72, roughness: 0.34 });
  const signBackMat = new THREE.MeshStandardMaterial({ color: '#1b3556', metalness: 0.35, roughness: 0.42 });
  const redCapMat = new THREE.MeshStandardMaterial({ color: '#8f2420', roughness: 0.45, metalness: 0.15 });
  const [mgSignX, mgSignZ] = gateWorld(15.5, -42);

  const makeCampusSignpost = (x, z, rotY, lines) => {
    const sy = propY(x, z);
    const sg = new THREE.Group();
    sg.position.set(x, sy, z);
    sg.rotation.y = rotY;
    for (const px of [-0.68, 0.68]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.95, 8), steelPostMat);
      post.position.set(px, 1.47, 0); post.castShadow = true;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 8), steelPostMat);
      base.position.set(px, 0.09, 0);
      sg.add(post, base);
    }
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 0.16), redCapMat);
    cap.position.set(0, 2.98, 0);
    const boardBox = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.48, 0.09), signBackMat);
    boardBox.position.set(0, 2.15, 0); boardBox.castShadow = true;
    sg.add(cap, boardBox);

    const c = document.createElement('canvas');
    c.width = 512; c.height = 480;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#153a6b';
    ctx.fillRect(0, 0, 512, 480);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, 512, 74);
    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 32px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('南昌大学 · 前湖校区导视', 256, 38);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    lines.forEach(([zh, en], idx) => {
      const y = 128 + idx * 112;
      if (idx > 0) {
        ctx.beginPath(); ctx.moveTo(28, y - 54); ctx.lineTo(484, y - 54); ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 34px "Microsoft YaHei", sans-serif';
      ctx.fillText(zh, 32, y - 10);
      ctx.fillStyle = '#bfdbfe';
      ctx.font = '500 21px sans-serif';
      ctx.fillText(en, 34, y + 26);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36, metalness: 0.1 });
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(1.50, 1.42), faceMat);
    f1.position.set(0, 2.15, 0.05);
    const f2 = new THREE.Mesh(new THREE.PlaneGeometry(1.50, 1.42), faceMat);
    f2.position.set(0, 2.15, -0.05); f2.rotation.y = Math.PI;
    sg.add(f1, f2);
    sg.userData.cullDist = isLow ? 79 : 175; sg.userData.cullCenter = [x, z];
    physics?.addBox(x, sy + 1.4, z, 0.85, 1.4, 0.22, rotY, 'exterior');
    root.add(sg);
  };

  makeCampusSignpost(mgSignX, mgSignZ, 0.55 - 0.35, [
    ['↑ 世纪广场 · 前湖图书馆', 'Century Plaza / Qianhu Library'],
    ['→ 中心广场 · 校训文化墙', 'Central Plaza / Motto Wall'],
    ['↗ 润溪湖 · 白帆体育馆', 'Runxi Lake / Baifan Gym'],
  ]);
  makeCampusSignpost(125, -282.9, -0.32, [
    ['↗ 校训文化墙（格物致新）', 'NCU Motto Wall (1921)'],
    ['← 前湖校区图书馆', 'Qianhu Library'],
    ['→ 中心广场 · 正校门', 'Central Plaza / Main Gate'],
  ]);
  makeCampusSignpost(-25, -249, Math.PI / 2 - 0.35, [
    ['← 前湖校区图书馆', 'Qianhu Library Entrance'],
    ['→ 校训广场 · 中心广场', 'Motto Wall / Central Plaza'],
    ['↗ 主教学楼（智慧之眼）', 'Main Teaching Building'],
  ]);
  makeCampusSignpost(168, -246, 0.35, [
    ['↑ 中心广场', 'Central Plaza'],
    ['↑ 校训文化墙 · ← 图书馆', 'Motto Wall / Library'],
    ['→ 正气广场 · 中华正气龙', 'Zhengqi Plaza'],
  ]);
  makeCampusSignpost(274, -952, 0.28, [
    ['↑ 主教学楼（智慧之眼）', 'Wisdom Eye Teaching Hall'],
    ['→ 润溪湖观景亭', 'Runxi Lake Pavilion 180m'],
    ['↓ 正气广场 · 体育场', 'Zhengqi Plaza / Stadium'],
  ]);

  // Glass-Canopy Red-Header Campus Notice Boards (校园宣传栏)
  const makeNoticeBoard = (x, z, rotY) => {
    const ny = propY(x, z);
    const ng = new THREE.Group();
    ng.position.set(x, ny, z); ng.rotation.y = rotY;
    for (const px of [-2.1, 2.1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.85, 0.16), steelPostMat);
      p.position.set(px, 1.42, 0); p.castShadow = true;
      ng.add(p);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.16, 1.05), redCapMat);
    roof.position.set(0, 2.88, 0); roof.castShadow = true;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.15, 1.55, 0.14), steelPostMat);
    frame.position.set(0, 1.75, 0); frame.castShadow = true;
    const poster = new THREE.Mesh(
      new THREE.PlaneGeometry(3.92, 1.34),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('格物致新 · 厚德泽人', { bg: '#f8fafc', fg: '#991b1b', border: '#1e3a8a', w: 720, h: 240, fontSize: 56, sub: '南昌大学前湖校区校园文化宣传栏 · 欢迎新同学' }),
        roughness: 0.28,
      }),
    );
    poster.position.set(0, 1.75, 0.08);
    ng.add(roof, frame, poster);
    ng.userData.cullDist = isLow ? 74 : 165; ng.userData.cullCenter = [x, z];
    physics?.addBox(x, ny + 1.4, z, 2.2, 1.4, 0.35, rotY, 'exterior');
    root.add(ng);
  };
  makeNoticeBoard(6, -287.0, 0.22);
  makeNoticeBoard(-498, -162, -0.2);

  // 3. REAL Photo-Scanned CC0 3D Cast-Iron Manhole Covers, Roadside Gutter Storm Grates (雨水箅子) & Speed Bumps (v20)!
  const manholes = [];
  const stormGrates = [];
  const bumps = [];
  for (const r of world.roads || []) {
    if (!['secondary', 'residential', 'unclassified'].includes(r.kind) || !r.pts) continue;
    const halfW = Math.max(4.6, (r.w || 8.8) * 0.52);
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [x1, z1] = r.pts[i], [x2, z2] = r.pts[i + 1];
      const mx = (x1 + x2) * 0.5, mz = (z1 + z2) * 0.5;
      if (mx < -560 || mx > 1060 || mz < -1260 || mz > 80) continue;
      const dist = Math.hypot(x2 - x1, z2 - z1);
      if (dist < 18) continue;
      const my = terrain.getHeight(mx, mz);
      if (my < 0.8) continue;
      const ang = Math.atan2(x2 - x1, z2 - z1);
      if (manholes.length < 65 && i % 2 === 0) {
        manholes.push({ x: mx + Math.cos(ang) * 1.4, y: my + 0.06, z: mz - Math.sin(ang) * 1.4, rotY: ang, scale: 1.0 });
      }
      if (stormGrates.length < 96) {
        const side = i % 2 === 0 ? 1 : -1;
        const nx = Math.cos(ang) * (halfW - 0.48) * side;
        const nz = -Math.sin(ang) * (halfW - 0.48) * side;
        stormGrates.push([mx + nx, my + 0.145, mz + nz, ang]);
      }
      if (bumps.length < 18 && dist > 32 && i % 5 === 1) {
        bumps.push([mx, my + 0.095, mz, ang, Math.min(8.2, (r.w || 8) * 0.84)]);
      }
    }
  }
  if (!isLow && manholes.length && propLib?.has('manhole')) {
    root.add(propLib.createInstanced('manhole', manholes, { castShadow: false, receiveShadow: true, chunkSize: 360, maxDist: 110 }));
  }
  if (!isLow && stormGrates.length) {
    const gc = document.createElement('canvas');
    gc.width = 64; gc.height = 128;
    const gctx = gc.getContext('2d');
    gctx.fillStyle = '#383f47';
    gctx.fillRect(0, 0, 64, 128);
    gctx.fillStyle = '#14171c';
    for (let y = 10; y < 118; y += 14) gctx.fillRect(8, y, 48, 7);
    const grateTex = new THREE.CanvasTexture(gc);
    grateTex.colorSpace = THREE.SRGBColorSpace;
    const grGeo = new THREE.BoxGeometry(0.46, 0.03, 0.82);
    const grMat = new THREE.MeshStandardMaterial({ map: grateTex, roughness: 0.62, metalness: 0.55 });
    const grInst = new THREE.InstancedMesh(grGeo, grMat, stormGrates.length);
    grInst.receiveShadow = true;
    for (let i = 0; i < stormGrates.length; i++) {
      const [gx, gy, gz, ang] = stormGrates[i];
      dummy.position.set(gx, gy, gz);
      dummy.rotation.set(0, ang, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      grInst.setMatrixAt(i, dummy.matrix);
    }
    grInst.instanceMatrix.needsUpdate = true;
    grInst.computeBoundingBox(); grInst.computeBoundingSphere();
    root.add(grInst);
  }
  if (bumps.length) {
    const bc = document.createElement('canvas');
    bc.width = 256; bc.height = 32;
    const bctx = bc.getContext('2d');
    for (let k = 0; k < 16; k++) {
      bctx.fillStyle = k % 2 === 0 ? '#eab308' : '#1f2937';
      bctx.fillRect(k * 16, 0, 16, 32);
    }
    const bumpTex = new THREE.CanvasTexture(bc);
    bumpTex.colorSpace = THREE.SRGBColorSpace;
    const bpGeo = new THREE.BoxGeometry(1, 0.055, 0.42);
    const bpMat = new THREE.MeshStandardMaterial({ map: bumpTex, roughness: 0.72 });
    const bpInst = new THREE.InstancedMesh(bpGeo, bpMat, bumps.length);
    bpInst.receiveShadow = true;
    for (let i = 0; i < bumps.length; i++) {
      const [x, y, z, ang, w] = bumps[i];
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, ang, 0);
      dummy.scale.set(w, 1, 1);
      dummy.updateMatrix();
      bpInst.setMatrixAt(i, dummy.matrix);
    }
    bpInst.instanceMatrix.needsUpdate = true;
    bpInst.computeBoundingBox(); bpInst.computeBoundingSphere();
    root.add(bpInst);
  }
}

/**
 * v332: Gives every non-excluded campus building a crisp stone perimeter apron (散水铺装)
 * and a direct 4.8m walkable stone walkway spur to its nearest dry campus road,
 * merged into 1 single Draw Call with world-metric granite paving UVs and full grass exclusion.
 */
function _buildBuildingApronsAndSpurs(root, buildings, roads, terrain, textures, inExclusion) {
  const segs = [];
  for (const r of roads) {
    if (['waterway', 'trackline'].includes(r.kind)) continue;
    const pts = r.pts || r.points || [];
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = pts[i - 1], [u, v] = pts[i];
      const dx = u - a, dz = v - b, l2 = dx * dx + dz * dz;
      if (l2 > 1) segs.push([a, b, dx, dz, l2]);
    }
  }
  const geos = [];
  const addPad = (cx, cz, w, d, rotY, y) => {
    const g = new THREE.BoxGeometry(w, 0.16, d);
    if (rotY) g.rotateY(rotY);
    g.translate(cx, y - 0.08, cz);
    const pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 4.2, pos.getZ(i) / 4.2);
    geos.push(g);
    terrain.addFlatDeck(cx, cz, w / 2, d / 2, y, rotY);
  };
  for (const b of buildings) {
    if (!b || b.cx == null || !b.w || !b.d || b.poly) continue;
    const { cx, cz, w, d } = b;
    if (cx > 1150 || inExclusion(cx, cz)) continue;
    // Skip library west wing & rotunda steps to preserve exact stair/facade calibration
    if (Math.hypot(cx + 177, cz + 264.5) < 18 || Math.hypot(cx + 335.5, cz + 633) < 25) continue;
    const baseY = terrain.getHeight(cx, cz);
    if (baseY < 0.85) continue;
    const rotY = -(b.rot || 0) * Math.PI / 180;
    const padY = baseY + 0.065;
    addPad(cx, cz, w + 4.8, d + 4.8, rotY, padY);
    // Find nearest dry road point within 58m and connect with a 4.8m granite walkway spur
    let bestD2 = 58 * 58, rx = cx, rz = cz;
    for (let i = 0; i < segs.length; i++) {
      const [a, e, dx, dz, l2] = segs[i];
      const t = Math.max(0, Math.min(1, ((cx - a) * dx + (cz - e) * dz) / l2));
      const px = a + t * dx, pz = e + t * dz;
      const d2 = (cx - px) ** 2 + (cz - pz) ** 2;
      if (d2 < bestD2) { bestD2 = d2; rx = px; rz = pz; }
    }
    const dist = Math.sqrt(bestD2);
    const minHalf = Math.min(w, d) / 2;
    if (dist > minHalf + 2.2 && dist < 58) {
      let dry = true;
      for (let k = 1; k <= 5; k++) {
        const sx = cx + (rx - cx) * k / 6, sz = cz + (rz - cz) * k / 6;
        if (terrain.getHeight(sx, sz) < 0.86) { dry = false; break; }
      }
      if (dry) {
        const ux = (rx - cx) / dist, uz = (rz - cz) / dist;
        const s0 = Math.max(0, minHalf + 1.4);
        const len = dist - s0 + 2.5;
        if (len > 1.5) {
          const mx = cx + ux * (s0 + len / 2 - 1.25), mz = cz + uz * (s0 + len / 2 - 1.25);
          const my = Math.max(terrain.getHeight(mx, mz), terrain.getHeight(rx, rz)) + 0.068;
          const yaw = -Math.atan2(uz, ux);
          addPad(mx, mz, len, 4.8, yaw, my);
        }
      }
    }
  }
  if (!geos.length) return;
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  const map = textures.pbr.granite_paving.map.clone();
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 1);
  map.needsUpdate = true;
  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({
    map, color: '#dcd5c7', roughness: 0.78, metalness: 0.02
  }));
  mesh.name = 'campus-building-aprons-spurs';
  mesh.receiveShadow = true;
  root.add(mesh);
}
