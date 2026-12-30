import {registerTrim} from './coreModels.js';
import {gardenFringe} from './mottoGarden.js';
import {plazaFold} from './plazaFold.js';
import {architecturalGlass} from './glassLight.js';
import {condenserMaterial,roomIndex,roomMaterial,paneGeometry} from './roomFronts.js';
import {lakeWindows} from './lakeFacade.js';
import {finishSurface} from './surfaceFinish.js';
import { paveConnections } from './pavement.js';
import {gymExit,dormLink,dormTrees} from './districtPaths.js';
import { straight, radius, laneWidth } from './athletics.js';
import { plazaHedge,bedSurface,buildAxisGarden,exposedRoot } from './axisGarden.js';
import { forecourt, islandShrubs, guardZ, gateRadius, gateAngle, gatePoint, wingBays, redDepth, palmBeds, whiteTop, redTop, whiteBaysLeft, isRedBay, wallProfile, wallCrestAt, letters } from './entranceProfile.js';
import { axisKerbs, runxiHeight } from './roadApproaches.js';
import {buildRedBend} from './redBend.js';
import {courtArc,wallGrove,bendGrove} from './axisSurvey.js';
import { redEdge, shoreGrove, roadCentre, walks, beds, court, axisBedTrees, northVerge, plazaTrees } from './campusAxis.js';
import * as THREE from 'three';
import { libraryEntrance, readingSlabs, readingWindows, galleryOffset, plaqueX, buildTowerReturn, buildLibraryEnvelope } from './libraryFacade.js';
import { plantLibraryCourt } from './libraryCourt.js';
import { buildEastEntrance, libraryInscription } from './libraryEntrance.js';
import { palmFactory, plantBeds, clippedCrown } from './gateGarden.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clonePbrSet, makeParallaxGlassMaterial, makeLobbyParallaxGlassMaterial, makeSignTexture } from './textures.js';
import { applyGroundMacroShader, applyArchitectureWeatheringShader, applyArchitecturalGIShader, getSoftContactAoTexture } from './photoRealShader.js';
import { createWaterReflector } from './water.js';
import { makeCypressSprayTexture } from './foliage.js';
import { createBeveledBoxGeometry } from './facadeGen.js';

/**
 * Photorealistic Nanchang University Qianhu Campus Landmarks with plug-and-play
 * Custom AI / Blender .glb Override Slots (via CustomModelManager):
 * - Main Gate modeled strictly after the real NCU Qianhu Gate photo (ref/wiki_0.jpg):
 *   pure-white large square-grid stone cladding, massive monolithic flat piers, twin-beam
 *   open-slot sweeping semi-circular colonnade, flush recessed golden "南昌大学" calligraphy,
 *   warm rose-beige granite plaza, single tall central flagpole behind the gate, Canary Island
 *   date palms, trimmed boxwood median hedges, and low white rear pavilion.
 * - Main Teaching Building ("巨轮"红白主教楼) with terracotta & white horizontal wings & helix stairs.
 * - Zhengqi Plaza with twin coiled golden dragons ("双龙腾飞") & 《正气歌》 plinth.
 * - Every landmark registers a clean slot so dropping a .glb into public/models/ swaps ONLY
 *   the architectural model while preserving plazas, pools, trees, lighting & enterable portals!
 */
export function buildCampusLandmarks({ landmarks, terrain, textures, env, physics, modelManager, propLib, quality = null }) {
  const isLow = quality?.id === 'low';
  const root = new THREE.Group();
  root.name = 'campus-landmarks';
  const animators = [];
  // Preserve the architectural silhouette until the local insert is decoded.
  const inserts = [];
  const insertLoads = new Set();
  function detail(lm,parent,file,stone,metal,...fallback) {
    for(const obj of fallback) obj.userData.noBatch=true;
    let pending=false, object=null;
    inserts.push(pos=>{
      const d=Math.hypot(pos.x-lm.x,pos.z-lm.z);
      const limit=isLow ? 125 : 190;
      if (!pending && !object && d<limit+45 && modelManager && !navigator.connection?.saveData) {
        pending=true;
        const request=modelManager.loader.loadAsync('./models/'+file+'.glb').then(({scene})=>{
          scene.traverse(child=>{
            if(!child.isMesh) return;
            const isStone=child.material.name==='stone';
            child.material.dispose();
            child.material=isStone ? stone : metal;
            child.castShadow=!isLow;
            child.receiveShadow=true;
          });
          object=scene;
          object.visible=false;
          parent.add(scene);
        }).catch(()=>{ /* Retain the fallback if offline. */ }).finally(()=>insertLoads.delete(request));
        insertLoads.add(request);
      }
      if(!object) return;
      object.visible=d < limit+(object.visible?20:0);
      for(const obj of fallback) obj.visible=!object.visible;
    });
  }
  const autoDoors = [];

  const byId = Object.fromEntries(landmarks.map((l) => [l.id, l]));
  const surfaces = textures.campusSurfaces ?? {};
  const v31 = textures.v31 ?? {};
  const withSurface = (pbr, map) => ({ ...pbr, map: map || pbr.map });
  const plazaPbr = textures.pbr.granite_paving;

  // Coordinate-exact walkable deck & collider helpers for rotated landmarks (ZERO floor-sinking or wall-clipping!)
  const addLocalDeck = (lm, gy, facing, lx, lz, w, d, topY) => {
    const c = Math.cos(facing), s = Math.sin(facing);
    terrain.addFlatDeck(lm.x + lx * c + lz * s, lm.z - lx * s + lz * c, w * 0.5, d * 0.5, gy + topY, facing);
  };
  const addLocalBoxCollider = (lm, gy, facing, lx, ly, lz, w, h, d, extraRot = 0) => {
    const c = Math.cos(facing), s = Math.sin(facing);
    physics.addBox(lm.x + lx * c + lz * s, gy + ly, lm.z - lx * s + lz * c, w * 0.5, h * 0.5, d * 0.5, facing + extraRot, 'exterior');
  };
  const addBuildingBox = (parent, material, x, y, z, width, height, depth, castShadow = false) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const rooms=roomMaterial(env);
  function roomPane(parent,x,y,z,w,h,index){
    const pane=new THREE.Mesh(paneGeometry(w,h,index),rooms);
    pane.position.set(x,y,z);
    pane.receiveShadow=true;
    parent.add(pane);
  }
  const addFramedWindow = (facade, frame, index, x, y, width, height, columns) => {
    addBuildingBox(facade, frame, x, y, 0, width + 0.14, height + 0.14, 0.14);
    roomPane(facade,x,y,.11,width,height,index);
    for (let column = 1; column < columns; column++) {
      addBuildingBox(facade, frame, x + width * (column / columns - 0.5), y, 0.12, 0.055, height, 0.044);
    }
    // Projecting drip edge below classroom and dormitory windows.
    if (!isLow && width > 1.5) {
      addBuildingBox(facade, frame, x, y - height / 2 - 0.04, 0.14, width + 0.23, 0.09, 0.32);
    }
    if (columns > 1) addBuildingBox(facade, frame, x, y + height * 0.23, 0.12, width, 0.05, 0.041);
  };
  const addPoolRimBarrier = (cx, baseY, cz, radius, height = 1.25, segs = 12) => {
    const segLen = 2 * radius * Math.tan(Math.PI / segs) + 0.16;
    for (let k = 0; k < segs; k++) {
      const a = ((k + 0.5) / segs) * Math.PI * 2;
      physics.addBox(cx + Math.cos(a) * radius, baseY + height * 0.5, cz + Math.sin(a) * radius, 0.28, height * 0.5, segLen * 0.5, -a, 'exterior');
    }
  };

  const makeStoneMat = (pbrSet, rx, ry, color, roughness = 0.78, bump = 0.9) => {
    const t = clonePbrSet(pbrSet, rx, ry);
    return new THREE.MeshStandardMaterial({
      map: t.map,
      normalMap: t.normalMap,
      normalScale: new THREE.Vector2(bump, bump),
      roughnessMap: t.roughnessMap,
      color,
      roughness,
      metalness: 0,
      envMapIntensity: 0.9,
    });
  };

  const makeWhiteGateMat = (rx = 1, ry = 1) => {
    // v31 Nano Banana 360°-grounded dry-hung warm-ivory limestone ashlar cladding with aligned Sobel normals & rain patina!
    const src = v31.gateLimestone || {
      map: textures.whiteGateStone,
      normalMap: textures.whiteGateStoneNorm || textures.archStone.normalMap,
      roughnessMap: textures.archStone.roughnessMap,
    };
    const t = clonePbrSet(src, rx, ry);
    const mat = new THREE.MeshStandardMaterial({
      map: t.map,
      normalMap: t.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: t.roughnessMap,
      color: '#fbf9f5',
      roughness: 0.78,
      metalness: 0,
      envMapIntensity: 1.05,
    });
    return applyArchitectureWeatheringShader(mat, { limestone:true, baseY: 2.5, aoHeight: 2.2, aoDarken: 0.22, weatherStrength: 0.11 });
  };

  const makeRealFacadeMat = (key, rx = 1, ry = 1, tint = '#ffffff') => {
    const src = textures.facadePbr?.[key] || textures.facades.other;
    const t = clonePbrSet(src, rx, ry);
    const mat = new THREE.MeshStandardMaterial({
      map: t.map,
      normalMap: t.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: t.roughnessMap,
      roughness: 1.0,
      metalnessMap: t.metalnessMap,
      metalness: 1.0,
      color: tint,
      emissive: new THREE.Color('#ffdca2'),
      emissiveMap: t.emissiveMap,
      emissiveIntensity: 0,
      envMapIntensity: 2.1,
    });
    env.registerBuildingMaterial(mat);
    return key==='glass_curtain'?architecturalGlass(mat,env):mat;
  };

  const paleGranite = applyArchitectureWeatheringShader(makeStoneMat(textures.graniteWall, 2, 2, '#e2dfd8', 0.72, 0.85), { baseY: 2.35, aoHeight: 2.2, aoDarken: 0.2 });
  const warmGranite = applyArchitectureWeatheringShader(makeStoneMat(textures.graniteWall, 2, 2, '#d6cfc4', 0.76, 0.85), { baseY: 2.35, aoHeight: 2.2, aoDarken: 0.2 });
  const darkGranite = makeStoneMat(textures.graniteWall, 2, 2, '#5a6069', 0.56, 0.7);
  const poolGranite = makeStoneMat(withSurface(textures.graniteWall, surfaces.poolGranite), 6, 2,
    surfaces.poolGranite ? '#e2e5e5' : '#828681', 0.46, 0.27);
  const whiteStone = applyArchitectureWeatheringShader(makeStoneMat(textures.archStone, 2, 2, '#ecebe7', 0.68, 0.72), { baseY: 2.35, aoHeight: 2.2, aoDarken: 0.2 });
  const terracotta = applyArchitectureWeatheringShader(
    makeStoneMat(withSurface(textures.archStone, surfaces.terracotta), 2, 2,
      surfaces.terracotta ? '#ded4d1' : '#9e473a', 0.76, 0.35),
    { baseY: 2.35, aoHeight: 2.2, aoDarken: 0.2 },
  );

  const brushedGold = new THREE.MeshStandardMaterial({
    color: '#e0b74f', metalness: 0.88, roughness: 0.2, envMapIntensity: 1.85,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color: '#c9a472', metalness: 0.76, roughness: 0.28, envMapIntensity: 1.5,
  });
  const curtainGlass = new THREE.MeshStandardMaterial({
    color: '#0c1b2c', metalness: 0.48, roughness: 0.04, envMapIntensity: 2.6,
  });
  const portalFrameMat = new THREE.MeshStandardMaterial({
    color: '#1e2530', metalness: 0.72, roughness: 0.28, envMapIntensity: 1.4,
  });
  const portalRecessMat = new THREE.MeshStandardMaterial({
    color: '#11161e', roughness: 0.92, metalness: 0.05,
  });
  const brushedSteel = new THREE.MeshStandardMaterial({
    color: '#d8dfe6', metalness: 0.84, roughness: 0.22, envMapIntensity: 1.7,
  });
  finishSurface(brushedSteel,'steel');
  const sailMembrane = (() => {
    const src = v31.pvcMembrane ? clonePbrSet(v31.pvcMembrane, 2, 2) : null;
    return new THREE.MeshStandardMaterial({
      map: src?.map || null,
      normalMap: src?.normalMap || null,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughnessMap: src?.roughnessMap || null,
      color: '#f2f3f0', roughness: 0.68, metalness: 0.02,
      side: THREE.DoubleSide, envMapIntensity: 0.88, emissive: '#c8d2dc', emissiveIntensity: 0.07,
    });
  })();
  const mirrorPoolMat = new THREE.MeshStandardMaterial({
    color: '#175275', roughness: 0.015, metalness: 0.56, envMapIntensity: 3.1,
  });
  const entryGlow = new THREE.MeshStandardMaterial({
    color: '#fff4d6', emissive: new THREE.Color('#ffca74'), emissiveIntensity: 0.5, roughness: 0.25,
  });
  env.registerLampMaterial(entryGlow);

  const lobbyMatCache = new Map();
  const getLobbyParallaxMat = (variant = 'library', bays = 2) => {
    const key = `${variant}_${bays}`;
    if (!lobbyMatCache.has(key)) {
      lobbyMatCache.set(key, makeLobbyParallaxGlassMaterial(env, { variant, baysX: bays }));
    }
    return lobbyMatCache.get(key);
  };
  const welcomeMatMeshMat = new THREE.MeshStandardMaterial({ color: '#242930', roughness: 0.96, metalness: 0.02 });
  const slidingGlassMat = new THREE.MeshStandardMaterial({
    color: '#9ec5e6', transparent: true, opacity: 0.15, roughness: 0.11, metalness: 0.12, envMapIntensity: 1.15, depthWrite: false,
  });

  // Realistic recessed dark-anodized architectural automatic sliding glass vestibule with HD 3D lobby parallax
  // AND live proximity-triggered sliding glass door leaves (v22 #1)!
  function addEntryPortal(parent, x, y, z, rotY = 0, { variant = 'library', width = 4.8, height = 3.55, bays = 2 } = {}) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const hw = width * 0.5;
    const step = new THREE.Mesh(new THREE.BoxGeometry(width + 1.4, 0.16, 2.2), darkGranite);
    step.position.set(0, 0.08, 0.45); step.receiveShadow = true;
    const matPad = new THREE.Mesh(new THREE.BoxGeometry(Math.min(width - 0.6, 4.4), 0.025, 1.35), welcomeMatMeshMat);
    matPad.position.set(0, 0.17, 0.62); matPad.receiveShadow = true;
    const recessBack = new THREE.Mesh(new THREE.BoxGeometry(width, height + 0.15, 0.35), portalRecessMat);
    recessBack.position.set(0, height * 0.5 + 0.15, -0.35);
    const glassDoor = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.16, height - 0.1), getLobbyParallaxMat(variant, bays));
    glassDoor.position.set(0, height * 0.5 + 0.12, -0.06);
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.24, height + 0.35, 0.68), portalFrameMat);
    jambL.position.set(-hw - 0.05, height * 0.5 + 0.22, -0.05); jambL.castShadow = true;
    const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.24, height + 0.35, 0.68), portalFrameMat);
    jambR.position.set(hw + 0.05, height * 0.5 + 0.22, -0.05); jambR.castShadow = true;
    const transom = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.14, 0.24), portalFrameMat);
    transom.position.set(0, height * 0.78 + 0.12, 0.05);
    const sensorBox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.14), portalRecessMat);
    sensorBox.position.set(0, height * 0.78 + 0.24, 0.14);
    const sensorLedMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    const sensorLed = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.04), sensorLedMat);
    sensorLed.position.set(0, height * 0.78 + 0.24, 0.22);
    sensorLed.userData.noBatch = true;
    sensorLed.userData.cullDist = 95;
    for (let m = 1; m < bays; m++) {
      const mx = -hw + (m / bays) * width;
      if (Math.abs(mx) < 0.25) continue;
      const mull = new THREE.Mesh(new THREE.BoxGeometry(0.08, height - 0.08, 0.14), portalFrameMat);
      mull.position.set(mx, height * 0.5 + 0.12, 0.05);
      g.add(mull);
    }

    const leafW = Math.min(1.38, width * 0.26);
    const leafH = height * 0.76;
    const makeLeaf = (side) => {
      const lg = new THREE.Group();
      lg.userData.noBatch = true;
      lg.userData.cullDist = 95;
      lg.position.set(side * (leafW * 0.5 + 0.02), leafH * 0.5 + 0.16, 0.09);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.06, leafH - 0.08, 0.03), slidingGlassMat);
      const rL = new THREE.BoxGeometry(0.055, leafH, 0.06); rL.translate(-leafW * 0.5 + 0.028, 0, 0);
      const rR = new THREE.BoxGeometry(0.055, leafH, 0.06); rR.translate(leafW * 0.5 - 0.028, 0, 0);
      const rT = new THREE.BoxGeometry(leafW, 0.06, 0.06); rT.translate(0, leafH * 0.5 - 0.03, 0);
      const rB = new THREE.BoxGeometry(leafW, 0.12, 0.06); rB.translate(0, -leafH * 0.5 + 0.06, 0);
      const frameMesh = new THREE.Mesh(mergeGeometries([rL, rR, rT, rB,
        new THREE.BoxGeometry(leafW-.1,.046,.036).translate(0,1.12-leafH*.5,0),
        new THREE.BoxGeometry(leafW-.1,.012,.036).translate(0,1.06-leafH*.5,0)].map((b) => b.toNonIndexed()), false), portalFrameMat);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.86, 8), brushedSteel);
      handle.position.set(-side * (leafW * 0.5 - 0.18), -0.08, 0.055);
      // 跨门时保留玻璃下沿与防撞带的运动参照，随门扇合并绘制。
      lg.add(pane, frameMesh, handle);
      return lg;
    };
    const leafL = makeLeaf(-1);
    const leafR = makeLeaf(1);
    autoDoors.push({
      id: variant === 'teaching' ? 'classroom' : variant, portal:g, leafH, glassWidth:width-.16, anchor: sensorLed,
      leafL,
      leafR,
      baseX: leafW * 0.5 + 0.02,
      slideMax: Math.min(leafW * 0.88, 1.15),
      open: 0,
      ledMat: sensorLedMat,
    });

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(width + 1.15, 0.24, 1.95), portalFrameMat);
    canopy.position.set(0, height + 0.40, 0.58); canopy.castShadow = true;
    const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(width - 0.25, 0.05, 0.18), entryGlow);
    lightStrip.position.set(0, height + 0.26, 0.58);
    g.add(step, matPad, recessBack, glassDoor, jambL, jambR, transom, sensorBox, sensorLed, leafL, leafR, canopy, lightStrip);
    // 门厅静态构件独立烘焙，避开移动门扇和透光件。
    for(const mesh of [step,jambL,jambR,transom,canopy,recessBack])mesh.userData.portalBake=true;
    const trim=(w,h,d,px,py,pz,m=portalFrameMat)=>{
      const piece=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
      piece.position.set(px,py,pz);
      piece.userData.portalBake=true;
      piece.receiveShadow=true;
      g.add(piece);
    };
    trim(width+1.15,.085,.078,0,height+.265,1.52);
    for(const side of [-1,1]){
      trim(.28,.26,.73,side*(hw+.05),.3,-.05,darkGranite);
      trim(.065,.035,1.75,side*(hw+.17),height+.263,.58);
    }
    if(!isLow){
      for(let j=1;j<bays*2;j++)trim(.042,height*.19,.055,-hw+j*width/(bays*2),height*.88+.13,.03);
      trim(width,.012,.116,0,.168,1.43,portalRecessMat);
      for(let i=0;i<width*6;i++)trim(.021,.016,.112,-hw+.06+i/6,.17,1.43);
    }
    parent.add(g);
  }


  // ---------------------------------------------------------
  // 1. 正校门（严格对照实景照 ref/wiki_0.jpg：纯白方格石材巨柱 + 双层镂空连贯弧梁 + 凹嵌金色“南昌大学” + 单旗杆/棕榈树阵/暖色广场）
  // ---------------------------------------------------------
  let plazaFlag;
  if (byId.main_gate) {
    const lm = byId.main_gate;
    const g = new THREE.Group();
    const gy = terrain.getHeight(lm.x, lm.z);
    g.position.set(lm.x, gy, lm.z);
    const facing = 0;
    g.rotation.y = facing;
    g.userData.batchBoundary = true;
    g.userData.cullDist = isLow ? 520 : 760;
    g.userData.cullCenter = [lm.x, lm.z];

    // GTA 5 NaturalVision sunlit post-rain granite plaza: organic damp borders + mirror sky-reflecting puddles!
    const gatePlazaMat = applyGroundMacroShader(
      makeStoneMat(plazaPbr, 42, 42, '#efe4dc', 0.75, 0.55),
      { pavingCells:6, macroScale: 0.042, colorStrength: 0.18, roughMin: 0.36, roughMax: 0.84, puddleStrength: 0.84, puddleScale: 0.062 },
    );
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(92, 93, 0.34, 56), gatePlazaMat);
    apron.position.y = -0.02; apron.receiveShadow = true;
    g.add(apron);
    terrain.addCircleDeck(lm.x, lm.z, 92.5, gy + 0.15);

    // Authentic honed pink-red granite axial paving bands dividing Main Gate forecourt (matching NCU 360° Main Gate!)
    const bandMat = applyGroundMacroShader(
      makeStoneMat(v31.redGranitePaver || textures.pbr.granite_paving, 1.5, 42, '#e6d4ce', 0.66, 0.95),
      { pavingCells:v31.redGranitePaver?4:6, macroScale: 0.05, colorStrength: 0.14, roughMin: 0.36, roughMax: 0.78 },
    );
    for (const [bx, bw] of [[-11.5, 1.85], [0, 1.45], [11.5, 1.85]]) {
      // 收在外缘下方，不让直铺带穿进内圈的同心铺地。
      const end=forecourt.z-Math.sqrt(forecourt.outer**2-bx*bx)+.75;
      const band = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.05, end+81), bandMat);
      band.position.set(bx, 0.155, (end-81)/2); band.receiveShadow = true;
      g.add(band);
    }

    // Reusable soft ground-contact AO shadow decal material for monumental piers & columns
    const pierAoMat = new THREE.MeshBasicMaterial({
      map: getSoftContactAoTexture(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    // 方柱的阴影沿台基边缘衰减，避免圆形贴图的暗部完全藏在柱内。
    const footingMat=pierAoMat.clone();
    const pixels=new Uint8Array(128*128*4);
    for(let j=0;j<128;j++)for(let i=0;i<128;i++){
      const dx=Math.max(0,Math.abs(i-63.5)-36);
      const dz=Math.max(0,Math.abs(j-63.5)-36);
      const distance=Math.hypot(dx,dz);
      const alpha=(.38*Math.exp(-distance/4)+.18*Math.exp(-distance/15))*
        (1-THREE.MathUtils.smoothstep(distance,18,27));
      pixels.set([12,16,23,Math.round(255*alpha)],4*(j*128+i));
    }
    const imprint=new THREE.DataTexture(pixels,128,128);
    imprint.colorSpace=THREE.SRGBColorSpace;
    imprint.magFilter=THREE.LinearFilter;
    imprint.minFilter=THREE.LinearMipmapLinearFilter;
    imprint.generateMipmaps=true;
    imprint.needsUpdate=true;
    footingMat.map=imprint;
    const addFooting=(parent,x,z,w,d,angle=0)=>{
      const m=new THREE.Mesh(new THREE.PlaneGeometry(w*64/36,d*64/36),footingMat);
      m.rotation.set(-Math.PI/2,angle,0,'YXZ');
      m.position.set(x,.166,z);
      parent.add(m);
    };
    const addPierContactShadow = (parent, x, z, w, d, rotY = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pierAoMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = -rotY;
      m.position.set(x, 0.165, z);
      parent.add(m);
    };

    const gateModel = new THREE.Group();
    gateModel.name = 'main-gate-center-fallback';
    const gateWings = new THREE.Group();
    gateWings.name = 'main-gate-wings';
    g.add(gateModel, gateWings);

    const R = gateRadius;
    const whitePierMat = makeWhiteGateMat(1.2, 3.2);
    const whiteBeamMat = makeWhiteGateMat(3.4, 0.55);
    const whiteSidePierMat = makeWhiteGateMat(0.85, 2.6);
    const whiteRecessMat = makeWhiteGateMat(2.8, 0.55);
    const copingMat = makeStoneMat(textures.graniteWall, 4, 1, '#c8c4bc', 0.66, 0.75);
    const revealDarkMat = new THREE.MeshStandardMaterial({ color: '#393f47', roughness: 0.58, metalness: 0.35 });

    // 1a. Precision Architectural Main Gate Twin-Pier Portal (crisp stepped plinths, beveled cornices, shadowed plaque box!)
    const openHalfW = 10.6;
    const mainPierW = 4.6;
    const mainPierD = 2.85;
    const totalH = whiteTop - 0.44;
    const clearH = 10.45;

    // Realistic NCU automated vehicle boom-gate checkpoints, LPR scanner columns, speed bumps & glazed guard kiosk (v19)!
    const gateBoxMat = new THREE.MeshStandardMaterial({ color: '#b82a24', roughness: 0.36, metalness: 0.38 });
    const lprBlueMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.34, metalness: 0.42 });
    const boomStripeC = document.createElement('canvas');
    boomStripeC.width = 256; boomStripeC.height = 32;
    const bsCtx = boomStripeC.getContext('2d');
    for (let k = 0; k < 16; k++) {
      bsCtx.fillStyle = k % 2 === 0 ? '#dc2626' : '#f8fafc';
      bsCtx.fillRect(k * 16, 0, 16, 32);
    }
    const boomStripeTex = new THREE.CanvasTexture(boomStripeC);
    boomStripeTex.colorSpace = THREE.SRGBColorSpace;
    const armPoleMat = new THREE.MeshStandardMaterial({ map: boomStripeTex, roughness: 0.36, metalness: 0.22 });
    const gateBumpC = document.createElement('canvas');
    gateBumpC.width = 256; gateBumpC.height = 32;
    const gbCtx = gateBumpC.getContext('2d');
    for (let k = 0; k < 16; k++) {
      gbCtx.fillStyle = k % 2 === 0 ? '#eab308' : '#1f2937';
      gbCtx.fillRect(k * 16, 0, 16, 32);
    }
    const gateBumpTex = new THREE.CanvasTexture(gateBumpC);
    gateBumpTex.colorSpace = THREE.SRGBColorSpace;
    const gateBumpMat = new THREE.MeshStandardMaterial({ map: gateBumpTex, roughness: 0.72 });

    for (const side of [-1, 1]) {
      const px = side * (openHalfW + mainPierW / 2);
      // 倒角生成器按米除以 uTile、vTile，抵消材质重复后保留三列十行石板。
      const pier = new THREE.Mesh(createBeveledBoxGeometry(mainPierW,totalH,mainPierD,.09,{
        uTile:mainPierW*4*whitePierMat.map.repeat.x/3,
        vTile:totalH*4*whitePierMat.map.repeat.y/10,
      }),whitePierMat);
      pier.position.set(px, totalH / 2 + 0.15, -R);
      pier.castShadow = true; pier.receiveShadow = true;
      gateModel.add(pier);

      // Clean low honed granite plinth base + soft floor-contact AO shadow collar
      const plinth = new THREE.Mesh(createBeveledBoxGeometry(mainPierW + 0.38, 0.52, mainPierD + 0.38, 0.05, { uTile: 3.0, vTile: 2.0 }), copingMat);
      plinth.position.set(px, 0.40, -R); plinth.castShadow = true; plinth.receiveShadow = true;
      gateModel.add(plinth);
      // 基座与柱身之间的退台阴缝，收在原基座轮廓内。
      addBuildingBox(gateModel,portalFrameMat,px,.674,-R,mainPierW+.085,.032,mainPierD+.085);
      // v279 柱身分缝由 Blender 石板几何提供，远景沿用石材贴图。
      for(const sign of [-1,1]){
        addBuildingBox(gateModel,revealDarkMat,px,.673,-R+sign*1.433,mainPierW-.14,.019,.037);
      }
      addFooting(gateModel,px,-R,mainPierW+.38,mainPierD+.38);

      // Authentic upper rectangular shadow-reveal grooves matching the minimalist monolith in ref/wiki_0.jpg
      for (const ry of [clearH + 0.05, totalH - 2.15]) {
        const rev = new THREE.Mesh(new THREE.BoxGeometry(mainPierW + 0.05, 0.036, mainPierD + 0.05), revealDarkMat);
        rev.position.set(px, ry, -R);
        gateModel.add(rev);
      }
      const notch = new THREE.Mesh(new THREE.BoxGeometry(1.24, 3.21, 0.08), revealDarkMat);
      notch.position.set(px, clearH + 1.77, -R + mainPierD / 2 - .028);
      gateModel.add(notch);
      // 实拍中凹槽内仍为浅色石板，窄边遮蔽和两侧凸出的石板表现深度。
      addBuildingBox(gateModel,whiteRecessMat,px,clearH+1.77,-R+mainPierD/2+.018,1.19,3.12,.028);
      for(const edge of [-1,1]){
        addBuildingBox(gateModel,whiteBeamMat,px+edge*1.44,clearH+1.77,-R+mainPierD/2+.07,1.62,3.22,.16,true);
      }
      addBuildingBox(gateModel,whitePierMat,px,.415,-R,mainPierW+.39,.47,mainPierD+.39,true);

      const barrierZ = guardZ - lm.z + 4;
      // Sleek low-profile automatic campus vehicle boom-gate barrier + LPR camera column + yellow-black rubber speed bump
      const gateBox = new THREE.Mesh(createBeveledBoxGeometry(0.42, 1.04, 0.42, 0.03), gateBoxMat);
      gateBox.position.set(side * 19.7, 0.67, barrierZ); gateBox.castShadow = true;
      const gateBoxCap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), portalFrameMat);
      gateBoxCap.position.set(side * 19.7, 1.22, barrierZ);
      const armPole = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.09, 0.06), armPoleMat);
      armPole.position.set(side * 18.26, 1.82, barrierZ);
      armPole.rotation.z = side * 0.54;
      const lprStand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.48, 0.22), lprBlueMat);
      lprStand.position.set(side * 19.7, 0.89, barrierZ + 1.35); lprStand.castShadow = true;
      const lprHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.28), portalFrameMat);
      lprHead.position.set(side * 19.7, 1.68, barrierZ + 1.35);
      const laneBump = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 0.38), gateBumpMat);
      laneBump.position.set(side * 17, 0.24, barrierZ + 3.15); laneBump.receiveShadow = true;
      gateModel.add(gateBox, gateBoxCap, armPole, lprStand, lprHead, laneBump);
      addLocalBoxCollider(lm,gy,facing,gateBox.position.x,0.70,barrierZ,0.46,1.12,0.46);
      addLocalBoxCollider(lm,gy,facing,lprStand.position.x,1,barrierZ+1.35,0.32,1.7,0.28);
      addLocalDeck(lm,gy,facing,laneBump.position.x,laneBump.position.z,4.4,0.38,0.27);
      for (let j=0;j<6;j++) {
        const t = (j-2.5)*0.6;
        addLocalBoxCollider(lm,gy,facing,armPole.position.x+t*Math.cos(armPole.rotation.z),
          armPole.position.y+t*Math.sin(armPole.rotation.z),barrierZ,0.53,0.40,0.12);
      }

      addLocalBoxCollider(lm, gy, facing, px, totalH / 2 + 0.15, -R, mainPierW + .106, totalH, mainPierD + .114);
      addLocalBoxCollider(lm, gy, facing, px, 0.40, -R, mainPierW + 0.38, 0.52, mainPierD + 0.38);
    }

    // Continuous smooth upper white stone beam + overhanging honed coping cornice casting crisp shadow line!
    const topBeamW = openHalfW * 2 + mainPierW * 2 + 0.7;
    const topBeam = new THREE.Mesh(createBeveledBoxGeometry(topBeamW, 2.2, mainPierD + 0.18, 0.07, { uTile: 8.5, vTile: 4.0 }), whiteBeamMat);
    topBeam.position.set(0, totalH - 0.95, -R);
    topBeam.castShadow = true; topBeam.receiveShadow = true;
    const topCoping = new THREE.Mesh(createBeveledBoxGeometry(topBeamW + 0.65, 0.36, mainPierD + 0.65, 0.05, { uTile: 26.5, vTile: 1.6 }), whiteBeamMat);
    topCoping.position.set(0, totalH + 0.26, -R);
    topCoping.castShadow = true; topCoping.receiveShadow = true;
    const topSoffit = new THREE.Mesh(new THREE.BoxGeometry(openHalfW * 2 + 0.2, 0.14, mainPierD + 0.12), revealDarkMat);
    topSoffit.position.set(0, clearH + 3.45, -R);

    // Lower bridge lintel directly beneath the plaque with crisp dark shadow reveal
    const lowBeam = new THREE.Mesh(createBeveledBoxGeometry(openHalfW * 2 + 0.4, 0.92, mainPierD + 0.14, 0.06, { uTile: 7.5, vTile: 3.0 }), whiteBeamMat);
    lowBeam.position.set(0, clearH + 0.46, -R);
    lowBeam.castShadow = true; lowBeam.receiveShadow = true;
    const lowSoffit = new THREE.Mesh(new THREE.BoxGeometry(openHalfW * 2 + 0.2, 0.12, mainPierD + 0.06), revealDarkMat);
    lowSoffit.position.set(0, clearH + 0.02, -R);

    // Deeply recessed central plaque stone backing framed by dark architectural reveal border
    const plaqueBacking = new THREE.Mesh(new THREE.BoxGeometry(openHalfW * 2 + 0.15, 2.68, mainPierD - 0.88), whiteRecessMat);
    plaqueBacking.position.set(0, clearH + 2.15, -R);
    plaqueBacking.receiveShadow = true;
    gateModel.add(topBeam, topCoping, topSoffit, lowBeam, lowSoffit, plaqueBacking);
    // wiki_0：上下横梁的短竖缝在同一轴线上，贴着石材表面。
    for(const face of [-1,1])for(let i=-7;i<=7;i++){
      addBuildingBox(gateModel,copingMat,i*1.95,totalH-.95,-R+face*(mainPierD/2+.095),.021,2,.014);
      if(Math.abs(i)<=5)
        addBuildingBox(gateModel,copingMat,i*1.95,clearH+.46,-R+face*(mainPierD/2+.075),.021,.8,.014);
    }
    // Authentic bold Zhao Puchu metallic-gold "南 昌 大 学" calligraphy set cleanly inside the shadowed recess!
    // 顶部盖板侧缘留滴水槽，前后门楣使用同一标高。
    for(const face of [-1,1])
      addBuildingBox(gateModel,copingMat,0,totalH+.079,-R+face*(mainPierD/2+.224),topBeamW+.41,.032,.047);
    const signFront = new THREE.Mesh(
      new THREE.PlaneGeometry(openHalfW * 2 - 0.2, 2.55),
      new THREE.MeshBasicMaterial({ map: textures.gateCalligraphy, transparent: true }),
    );
    signFront.position.set(0, clearH + 2.15, -R + (mainPierD - 0.88) / 2 + 0.04);
    const signBack = new THREE.Mesh(
      new THREE.PlaneGeometry(18.5, 2.45),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture('格物致新 · 厚德泽人', { bg: 'transparent', fg: '#9c7120', w: 1280, h: 200, fontSize: 88, shadow: false }),
        transparent: true,
      }),
    );
    signBack.rotation.y = Math.PI;
    signBack.position.set(0, clearH + 2.15, -R - (mainPierD - 0.88) / 2 - 0.04);
    // The upper lintel is a shadow recess. Mount a shallow bronze casting
    // traced from ref/wiki_0.jpg, keeping the canvas if the asset is unavailable.
    // wiki_0 正面校名石板两侧分缝与内退的上下边，避开中间金字。
    for(const face of [-1,1]){
      const plane=-R+face*((mainPierD-.88)/2+.009);
      for(const edge of [-1,1]){
        addBuildingBox(gateModel,revealDarkMat,edge*8.91,clearH+2.15,plane,.027,2.59,.016);
        addBuildingBox(gateModel,copingMat,0,clearH+2.15+edge*1.298,plane,openHalfW*2,.046,.058);
      }
    }
    // 凹槽上沿在白色石板下投出一道窄暗边，前后对应。
    for(const face of [-1,1])
      addBuildingBox(gateModel,revealDarkMat,0,clearH+3.402,-R+face*1.01,openHalfW*2,.034,.08);
    signFront.userData.noBatch = true;
    gateModel.add(signFront, signBack);
    modelManager?.loader.load('./models/gate-relief.glb', ({ scene }) => {
      const metal = new THREE.MeshStandardMaterial({
        color: '#b87728', metalness: 0.58, roughness: 0.35,
        emissive: '#7b410f', emissiveIntensity: 0.32,
      });
      scene.traverse(part => {
        if (!part.isMesh) return;
        part.material = metal;
        part.castShadow = part.receiveShadow = true;
      });
      scene.position.copy(signFront.position);
      scene.position.z += 0.10;
      gateModel.add(scene);
      signFront.visible = false;
    }, undefined, () => { signFront.visible = true; });

    // 1b. Asymmetric Real-World Sweeping Semi-Circular Colonnade Wings (matching NCU 360° Main Gate!):
    // Left wing (side === -1) is a stepped-down polished dark terracotta-red granite colonnade with silver English lettering;
    // Right wing (side === 1) is the tall pure-white limestone twin-beam colonnade!
    const redRadius = R+2.5;
    const redWingBeamMat = applyArchitectureWeatheringShader(
      makeStoneMat(v31.mottoGranite || textures.graniteWall, 2.6, 0.7, '#883f42', 0.40, 0.82),
      { baseY: 2.2, aoHeight: 2.0, aoDarken: 0.22, weatherStrength: 0.08 },
    );
    const redWingPierMat = applyArchitectureWeatheringShader(
      makeStoneMat(v31.mottoGranite || textures.graniteWall, 1.1, 2.2, '#833b3e', 0.42, 0.85),
      { baseY: 2.2, aoHeight: 2.0, aoDarken: 0.24, weatherStrength: 0.08 },
    );
    // 00:16 白梁越过交界柱；05:13–14 外侧有第二排柱和横梁，顶部敞开。
    function wingBox(mat, x, y, z, w, h, d, rot) {
      addBuildingBox(gateWings, mat, x, y, z, w, h, d, true).rotation.y = rot;
      addLocalBoxCollider(lm, gy, facing, x, y, z, w, h, d, rot);
    }
    function pierAt(a, radius, top, width, mat, trim) {
      const {x,z} = gatePoint(a, radius);
      wingBox(mat, x, top/2, z, width, top-0.3, 2.3, -a);
      wingBox(trim, x, 0.40, z, width+0.32, 0.5, 2.62, -a);
      addFooting(gateWings,x,z,width+.32,2.62,-a);
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < wingBays(side); i++) {
        const red = isRedBay(side, i);
        const top = red ? redTop : whiteTop;
        const beam = red ? redWingBeamMat : whiteBeamMat;
        const pier = red ? redWingPierMat : whiteSidePierMat;
        const trim = red ? redWingBeamMat : copingMat;
        const a = gateAngle(side, i), b = gateAngle(side, i+1);
        const endWhite = !red && (i+1 === wingBays(side) || isRedBay(side,i+1));
        for (const r of red ? [redRadius, redRadius+redDepth] : [R]) {
          const p = i ? gatePoint(a,r) : {x:side*(openHalfW+mainPierW-0.1),z:-R};
          const q = gatePoint(b,r);
          const x = (p.x+q.x)/2, z = (p.z+q.z)/2;
          const len = Math.hypot(q.x-p.x,q.z-p.z);
          const rot = Math.atan2(side*(p.z-q.z),side*(q.x-p.x));
          const over = endWhite ? 5.4 : 0;
          const dx = side*Math.cos(rot)*over/2, dz = -side*Math.sin(rot)*over/2;
          wingBox(beam,x+dx,top-1.34,z+dz,len+over+0.24,2.1,2.3,rot);
          wingBox(trim,x+dx,top-0.15,z+dz,len+over+0.32,0.3,2.58,rot);
          wingBox(beam,x+dx*0.52,top-(red?4.34:4.84),z+dz*0.52,len+over*0.52+0.24,1.3,2.1,rot);
          pierAt(b,r,top,i<=2 ? 2.75 : 1.85,pier,trim);
          if (red && i===whiteBaysLeft) pierAt(a,r,top,2.1,pier,trim);
          // 侧洞矮墙与通道交替，廊后留出入口。
          if ((!red && i!==1) || (red && r===redRadius && i%3===0)) {
            wingBox(pier,x,0.87,z,len,1.44,1.26,rot);
            wingBox(trim,x,1.66,z,len,0.14,1.38,rot);
          }
          if (red && r===redRadius && i>whiteBaysLeft && i<=whiteBaysLeft+2) {
            const word = i===whiteBaysLeft+1 ? 'UNIVERSITY' : 'NANCHANG';
            const map = makeSignTexture(word, {bg:'transparent',fg:'#e5ebf2',w:640,h:112,fontSize:64,shadow:true});
            const sign = new THREE.Mesh(new THREE.PlaneGeometry(len*0.92,1.22),
              new THREE.MeshStandardMaterial({map,transparent:true,alphaTest:0.12,metalness:0.55,roughness:0.35}));
            sign.position.set(x+Math.sin(rot)*1.17,top-1.34,z+Math.cos(rot)*1.17);
            sign.rotation.y = rot;
            gateWings.add(sign);
          }
        }
        if (red) {
          for (const angle of i===whiteBaysLeft ? [a,b] : [b]) {
            const {x,z} = gatePoint(angle,redRadius+redDepth/2);
            wingBox(beam,x,top-1.7,z,1.12,1.52,redDepth,-angle);
          }
        }
      }
    }

    // 1c. Authentic inner vista BEHIND the gate (directly matching ref/wiki_0.jpg!):
    // Single tall central flagpole with real Five-Star Red Flag (五星红旗) + live wind-rippling vertex wave!
    const singlePole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 12.6, 12), brushedSteel);
    singlePole.position.set(0, 6.3, -R - 20); singlePole.castShadow = true;
    const poleTip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), brushedGold);
    poleTip.position.set(0, 12.68, -R - 20);
    const flagCanvas = document.createElement('canvas');
    flagCanvas.width = 512; flagCanvas.height = 340;
    const fctx = flagCanvas.getContext('2d');
    fctx.fillStyle = '#cf1a22';
    fctx.fillRect(0, 0, 512, 340);
    const drawStar = (cx, cy, r, rot = -Math.PI / 2) => {
      fctx.save(); fctx.translate(cx, cy); fctx.rotate(rot);
      fctx.fillStyle = '#fde047'; fctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a1 = (i * 2 * Math.PI) / 5;
        const a2 = a1 + Math.PI / 5;
        if (i === 0) fctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r);
        else fctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
        fctx.lineTo(Math.cos(a2) * r * 0.39, Math.sin(a2) * r * 0.39);
      }
      fctx.closePath(); fctx.fill(); fctx.restore();
    };
    drawStar(86, 86, 36);
    drawStar(162, 42, 12, -0.35);
    drawStar(188, 76, 12, 0.15);
    drawStar(186, 118, 12, 0.55);
    drawStar(160, 148, 12, 0.95);
    const flagTex = new THREE.CanvasTexture(flagCanvas);
    flagTex.colorSpace = THREE.SRGBColorSpace;
    const mainFlagGeo = new THREE.PlaneGeometry(3.2, 2.1, 18, 6);
    mainFlagGeo.translate(1.6, 0, 0);
    const flagBasePos = new Float32Array(mainFlagGeo.attributes.position.array);
    const mainFlag = new THREE.Mesh(
      mainFlagGeo,
      new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.46, metalness: 0.04, envMapIntensity: 0.95, side: THREE.DoubleSide }),
    );
    mainFlag.position.set(0, 11.45, -R - 20);
    mainFlag.castShadow = true;
    g.add(singlePole, poleTip, mainFlag);
    mainFlag.userData.noBatch = true;
    plazaFlag=[singlePole,poleTip,mainFlag].map(part=>part.clone());
    animators.push((t) => {
      const pos = mainFlagGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const bx = flagBasePos[i * 3];
        const by = flagBasePos[i * 3 + 1];
        const u = Math.max(0, Math.min(1, bx / 3.2)); // clamped strictly >= 0 so Math.pow never returns NaN!
        const primary = Math.sin(u * 6.8 - t * 4.6 + by * 0.48) * 0.25 * Math.pow(u, 0.85);
        const ripple = Math.sin(u * 13.5 - t * 7.8 - by * 1.1) * 0.065 * u * u;
        pos.setZ(i, primary + ripple);
        pos.setY(i, by + Math.sin(u * 5.2 - t * 4.2) * 0.045 * u);
      }
      pos.needsUpdate = true;
      mainFlagGeo.computeVertexNormals();
    });

    // Three-tier circular honed white-granite ceremonial flagpole dais + brushed-gold base collar + recessed warm uplights!
    const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.65, 0.24, 32), paleGranite);
    dais1.position.set(0, 0.27, -R - 20); dais1.castShadow = true; dais1.receiveShadow = true;
    const dais2 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 0.26, 32), whiteStone);
    dais2.position.set(0, 0.52, -R - 20); dais2.castShadow = true; dais2.receiveShadow = true;
    const daisDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.44, 24), darkGranite);
    daisDrum.position.set(0, 0.86, -R - 20); daisDrum.castShadow = true; daisDrum.receiveShadow = true;
    const poleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.38, 16), brushedGold);
    poleCollar.position.set(0, 1.24, -R - 20);
    g.add(dais1, dais2, daisDrum, poleCollar);
    addPierContactShadow(g, 0, -R - 20, 10.6, 10.6);
    {
      const cF = Math.cos(facing), sF = Math.sin(facing);
      const wxF = lm.x + (-R - 20) * sF;
      const wzF = lm.z + (-R - 20) * cF;
      terrain.addCircleDeck(wxF, wzF, 4.65, gy + 0.39);
      terrain.addCircleDeck(wxF, wzF, 3.50, gy + 0.65);
      addLocalBoxCollider(lm, gy, facing, 0, 1.6, -R - 20, 3.4, 3.2, 3.4);
    }

    const uplightMat = new THREE.MeshStandardMaterial({
      color: '#fff3d6', emissive: new THREE.Color('#ffbe64'), emissiveIntensity: 0.35, roughness: 0.25,
    });
    env.registerLampMaterial(uplightMat);
    for (let u = 0; u < 4; u++) {
      const ua = (u / 4) * Math.PI * 2 + Math.PI / 4;
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.14, 10), uplightMat);
      lamp.position.set(Math.cos(ua) * 2.55, 0.70, -R - 20 + Math.sin(ua) * 2.55);
      g.add(lamp);
    }

    // Landscaped white-granite ceremonial floral parterre & real CC0 shrub clusters behind the gate (no flat black box!)
    const hedgeMat = new THREE.MeshStandardMaterial({
      map: textures.grassPbr.map, normalMap: textures.grassPbr.normalMap, color: '#a8c178', roughness: 0.90,
    });

    const foliageMoundMat = new THREE.MeshStandardMaterial({
      map: textures.grassPbr.map, normalMap: textures.grassPbr.normalMap, normalScale: new THREE.Vector2(1.4, 1.4), color: '#87a456', roughness: 0.88,
    });
    const foliageLightMat = new THREE.MeshStandardMaterial({
      map: textures.grassPbr.map, normalMap: textures.grassPbr.normalMap, normalScale: new THREE.Vector2(1.4, 1.4), color: '#a6b966', roughness: 0.86,
    });
    // 按球面方向扰动修剪面，重复顶点取同一偏移，保留树丛底部阴影。
    const bushGeo = new THREE.IcosahedronGeometry(.68, isLow?2:3);
    const bp=bushGeo.attributes.position,tones=[];
    for(let k=0;k<bp.count;k++){
      const x=bp.getX(k),y=bp.getY(k),z=bp.getZ(k);
      const noise=Math.cos(13*x+7*z)*Math.sin(19*y-8*z)+.58*Math.sin(x*28+z*22);
      const r=1+.082*noise;
      bp.setXYZ(k,x*r,y*r,z*r);
      const light=.48+.51*THREE.MathUtils.smoothstep(y,-.56,.29)+.094*noise;
      tones.push(light*.96,light,light*.88);
    }
    bushGeo.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
    // 非索引球面的三角片共用径向法线，消除整块绿篱上的硬折面。
    const bn=bushGeo.attributes.normal;
    for(let k=0;k<bp.count;k++){
      const x=bp.getX(k),y=bp.getY(k),z=bp.getZ(k);
      const length=Math.hypot(x,y,z);
      bn.setXYZ(k,x/length,y/length,z/length);
    }
    foliageMoundMat.vertexColors=foliageLightMat.vertexColors=true;
    const addLushShrubCluster = (parent, cx, cy, cz, count = 4, spanX = 2.6, rotY = 0) => {
      const ca = Math.cos(rotY), sa = Math.sin(rotY);
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2;
        const ox = t * spanX;
        const oz = ((i % 2) * 2 - 1) * 0.22;
        const m = new THREE.Mesh(bushGeo, i % 2 === 0 ? foliageMoundMat : foliageLightMat);
        m.position.set(cx + ox * ca + oz * sa, cy + 0.26, cz - ox * sa + oz * ca);
        const spread=Math.sin(cx*2.73+cz*.83+i*1.3);
        m.scale.set(1.12+.21*spread,.62+.125*Math.cos(cz+cx),.91-.14*spread);
        m.rotation.y = i * 1.3+Math.sin(cx*3.7+cz)*2.1;
        m.castShadow = true; m.receiveShadow = true;
        parent.add(m);
      }
    };

    const parterreCurb = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.36, 5.2), copingMat);
    parterreCurb.position.set(0, 0.32, -R - 11.2); parterreCurb.castShadow = true; parterreCurb.receiveShadow = true;
    const parterreTurf = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.42, 4.4), hedgeMat);
    parterreTurf.position.set(0, 0.38, -R - 11.2); parterreTurf.receiveShadow = true;
    g.add(parterreCurb,parterreTurf);
    const hedgeShade=plantBeds(g,R,isLow,hedgeMat);
    addPierContactShadow(g, 0, -R - 11.2, 11.0, 6.4);
    addLocalBoxCollider(lm, gy, facing, 0, 0.55, -R - 11.2, 9.6, 1.1, 5.2);
    for (const [ox, oz] of [[-3.5, -1.0], [3.5, -1.0], [-3.5, 1.0], [3.5, 1.0]]) {
      addLushShrubCluster(g, ox, 0.54, -R - 11.2 + oz, 1, 0, ox);
    }

    const hedgeSurface = hedgeMat.clone();
    hedgeSurface.map=textures.grassPbr.map;
    hedgeSurface.normalMap=textures.grassPbr.normalMap;
    hedgeSurface.vertexColors=true;
    for (const sx of [-11, 11]) {
      const sideCurb = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.38, 39), copingMat);
      sideCurb.position.set(sx, 0.33, -R - 41); sideCurb.castShadow = true; sideCurb.receiveShadow = true;
      // 顶面和侧面都按米铺纹理，肩部内收，底部保留暗色枝叶。
      const bank=new THREE.BoxGeometry(3.4,.72,38.6,4,3,isLow?28:72);
      const {position:p,normal:n,uv}=bank.attributes,colors=[];
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const wave=Math.sin(1.38*z+sx)+.56*Math.sin(3.7*z+x);
        const top=y>.32,edge=Math.abs(x)>1.6;
        const sunlit=.5+.5*Math.sin(.59*z+sx*.62+.32*Math.cos(1.12*z));
        const tone=.52+(.54+.21*sunlit)*(y+.36)/.72+.078*wave;
        colors.push(tone*.94,tone,tone*.81);
        uv.setXY(i,(Math.abs(n.getX(i))>.5?z:x)*.49,(Math.abs(n.getY(i))>.5?z:y)*.49);
        if(top)p.setXYZ(i,x*(edge?.966+.012*Math.sin(z*1.5):1),y+.019*wave-(edge?.031:0),z);
      }
      bank.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      bank.computeVertexNormals();
      const sideHedge = new THREE.Mesh(bank,hedgeSurface);
      sideHedge.position.set(sx, 0.68, -R - 41); sideHedge.castShadow = true; sideHedge.receiveShadow = true;
      g.add(sideCurb, sideHedge);
      addLocalBoxCollider(lm, gy, facing, sx, 0.65, -R - 41, 3.8, 1.3, 39);
      for (let sz = -R - 23; sz >= -R - 59; sz -= 4.2) {
        addLushShrubCluster(g, sx, 0.88, sz, 1, 0, sz);
      }
    }


    // Lush Canary Island Date Palms framing BOTH inner edges of the portal + landscaped stone-curbed greenery beds!
    const palmBark = new THREE.MeshStandardMaterial({
      map: textures.barkPbr.map, normalMap: textures.barkPbr.normalMap, color: '#e5d8ba', roughness: 0.9,
    });
    const palmFrondMat = new THREE.MeshStandardMaterial({
      map: textures.palmFrond, alphaTest: 0.21, color: '#ffffff', emissive: '#3d491b', emissiveIntensity: .28, roughness: 0.76, side: THREE.DoubleSide, envMapIntensity: 0.42,
    });
    const buildPalmTree=palmFactory(palmBark,palmFrondMat,isLow);
    for (const pz of [-R - 24, -R - 35, -R - 46, -R - 57]) {
      for (const px of [-11, 11]) {
        const palm = buildPalmTree(palmBark, palmFrondMat);
        palm.position.set(px, 0.55, pz);
        addLocalBoxCollider(lm,gy,facing,px,3.65,pz,0.72,6.2,0.72);
        palm.rotation.y = (px + pz) * 0.45;
        g.add(palm);
      }
    }

    // 00:12 弧形树池独立于穿门后的纵向绿化带。
    const turf = new THREE.MeshStandardMaterial({
      map: textures.grassPbr.map, normalMap:textures.grassPbr.normalMap, normalScale:new THREE.Vector2(.56,.56),
      color: '#85a54e', roughness: 0.95,
    });
    for (const {x,z,w,d,angle} of palmBeds) {
      wingBox(copingMat,x,0.35,z,w,0.40,d,-angle);
      wingBox(turf,x,0.58,z,w-0.42,0.12,d-0.42,-angle);
      (terrain.lawnBeds??=[]).push({x:lm.x+x,z:lm.z+z,y:gy+.64,w:w-.42,d:d-.42,
        palm:true,c:Math.cos(angle),s:Math.sin(angle)});
      const palm = buildPalmTree(palmBark,palmFrondMat);
      palm.position.set(x,0.64,z);
      palm.rotation.y = angle*3;
      g.add(palm);
      addLocalBoxCollider(lm,gy,facing,x,3.72,z,0.72,6.2,0.72);
    }

    // 05:18 路侧半环绿岛，内圈留出步行区。草面、路缘与碰撞共用分段坐标。
    const {z:islandZ,inner,outer,steps}=forecourt;
    const islandRadius=(inner+outer)/2;
    const delta = Math.PI/steps;
    const islandTurf=turf.clone();
    islandTurf.vertexColors=true;
    const ring=new THREE.RingGeometry(inner,outer,steps,isLow?6:12,0,Math.PI);
    const rp=ring.attributes.position,grassColors=[];
    for(let i=0;i<rp.count;i++){
      const x=rp.getX(i),z=islandZ-rp.getY(i),radius=Math.hypot(x,z-islandZ);
      const edge=1-THREE.MathUtils.smoothstep(Math.min(radius-inner,outer-radius,islandZ-z),0,2.4);
      const shade=islandShrubs.reduce((s,b)=>Math.max(s,1-THREE.MathUtils.smoothstep(
        Math.hypot(x-b.x,z-b.z)/b.size,.65,2.5)),0);
      const patch=.98+.084*Math.cos(.7*x+Math.sin(z))+.09*Math.sin(.44*z+.48*x)-.42*shade;
      grassColors.push(patch+.19*edge,patch-.12*edge,patch-.21*edge);
    }
    ring.setAttribute('color',new THREE.Float32BufferAttribute(grassColors,3));
    const lawn = new THREE.Mesh(ring,islandTurf);
    lawn.rotation.x = -Math.PI/2;
    lawn.position.set(0,0.30,islandZ);
    lawn.receiveShadow = true;
    const uv = lawn.geometry.attributes.uv;
    for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*8,uv.getY(i)*8);
    g.add(lawn);
    (terrain.lawnBeds??=[]).push({x:lm.x,z:lm.z+islandZ,y:gy+.30,ring:true,radius:islandRadius});
    terrain.addCircleDeck(lm.x+islandZ*Math.sin(facing),lm.z+islandZ*Math.cos(facing),outer,gy+0.30,inner,facing);
    for (let i=0;i<steps;i++) {
      const a = -Math.PI/2+(i+0.5)*delta;
      const w = 2*islandRadius*Math.tan(delta/2);
      for (const r of [inner,outer]) {
        const p = gatePoint(a,r*Math.cos(delta/2));
        wingBox(copingMat,p.x,0.24,p.z+islandZ,w*r/islandRadius+0.04,0.18,0.32,-a);
      }
    }
    // 航拍 05:17–19，大小不同的圆剪灌木分散在内外圈，阴影与碰撞共用中心。
    const crown=clippedCrown(bushGeo,isLow);
    for(const {x,z,angle,size:s} of islandShrubs){
      const bush=new THREE.Mesh(crown,x>0&&z>-4?foliageLightMat:foliageMoundMat);
      bush.scale.set(1.92*s,1.38*s,1.59*s);
      bush.rotation.y=-angle;
      bush.position.set(x,.30+.68*s,z);
      bush.castShadow=bush.receiveShadow=true;
      g.add(bush);
      addLocalBoxCollider(lm,gy,facing,x,.30+.78*s,z,2.52*s,1.56*s,2.08*s,-angle);
    }
    for (const side of [-1,1]) wingBox(copingMat,side*islandRadius,0.24,islandZ,outer-inner,0.18,0.32,0);

    // 保留 peace_plaza 模型槽和分级加载，按雕像的新位置计算距离。
    const monument = new THREE.Group();
    const statueZ = islandZ-islandRadius;
    monument.position.set(0,0.72,statueZ);
    g.add(monument);
    const redStone = makeStoneMat(v31.mottoGranite || textures.graniteWall,2,2,'#873b42',0.42,0.8);
    wingBox(redStone,0,0.53,statueZ,8,0.46,7,0);
    wingBox(redStone,0,0.95,statueZ,6.8,0.38,5.8,0);
    addLocalBoxCollider(lm,gy,facing,0,3.15,statueZ,4.6,4.3,4.6);
    const statueFallback = new THREE.Group();
    monument.add(statueFallback);

    const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.95, 1.05, 24), darkGranite);
    ped1.position.y = 0.88; ped1.castShadow = true;
    const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.95, 3.5, 24), paleGranite);
    ped2.position.y = 2.95; ped2.castShadow = true; ped2.receiveShadow = true;
    statueFallback.add(ped1, ped2);

    const lathePts = [
      new THREE.Vector2(1.25, 0), new THREE.Vector2(1.05, 1.2), new THREE.Vector2(0.75, 2.6),
      new THREE.Vector2(0.42, 4.0), new THREE.Vector2(0.55, 5.1), new THREE.Vector2(0.28, 5.8),
      new THREE.Vector2(0.38, 6.2), new THREE.Vector2(0.0, 6.65),
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 28), bronze);
    body.position.y = 4.65; body.castShadow = true;
    const armCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.35, 9.55, 0), new THREE.Vector3(-1.35, 10.65, 0.2), new THREE.Vector3(-1.95, 11.85, 0.1),
    ]);
    const armCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.35, 9.55, 0), new THREE.Vector3(1.35, 10.65, 0.2), new THREE.Vector3(1.95, 11.85, 0.1),
    ]);
    const armL = new THREE.Mesh(new THREE.TubeGeometry(armCurveL, 14, 0.14, 10, false), bronze);
    const armR = new THREE.Mesh(new THREE.TubeGeometry(armCurveR, 14, 0.14, 10, false), bronze);
    const dove = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), brushedGold);
    dove.scale.set(2.2, 0.42, 0.9); dove.position.set(0, 12.15, 0.15);
    statueFallback.add(body, armL, armR, dove);

    modelManager?.registerSlot('peace_plaza', {
      anchor: monument,
      fallbackGroup: statueFallback,
      landmark: {x:lm.x+statueZ*Math.sin(facing),z:lm.z+statueZ*Math.cos(facing)},
      defaultTarget: { targetHeight: 11.5, offsetY: 0.45 },
    });

    // 用户航拍 00:19–00:21：桥面两侧车道、中央草坪、白色值班区。
    const postZ = guardZ - lm.z;
    // 00:19 门内两侧道路延伸到岗亭。横向接缝和排水条贴在既有路面上。
    const grate=new THREE.MeshStandardMaterial({color:'#464945',roughness:.8,metalness:.27});
    // 岗亭两侧 7 × 92 米车道。沿车道长边平铺，保留原标线和碰撞。
    const roadSurface = applyGroundMacroShader(
      makeStoneMat(textures.asphaltPbr,2,26,'#dedee1',.92,.64),
      {asphalt:true,street:true,roughMin:.45,roughMax:.91,puddleStrength:.74},
    );
    const paint=()=>applyGroundMacroShader(
      new THREE.MeshStandardMaterial({color:'#e5e3d9',roughness:.83}),
      {asphalt:true,roadPaint:true,roughMin:.62,roughMax:.89,puddleStrength:.46,colorStrength:.22},
    );
    const crossingPaint=paint();
    const windowGlass = new THREE.MeshStandardMaterial({
      color:'#90afb7',metalness:.13,roughness:.22,transparent:true,opacity:.29,depthWrite:false,envMapIntensity:1.2,
    });
    const innerWall=new THREE.MeshStandardMaterial({color:'#90978d',roughness:.82});
    const deskWood=new THREE.MeshStandardMaterial({color:'#806449',roughness:.68});
    const signal = new THREE.MeshBasicMaterial({map:makeSignTexture('南 昌 大 学 欢 迎 您',
      {bg:'#75212a',fg:'#ffdfac',w:1024,h:80,fontSize:50,shadow:false})});
    const boothLabel = new THREE.MeshBasicMaterial({map:makeSignTexture('保 安 岗 亭',
      {bg:'#203d67',fg:'#ffffff',w:512,h:80,fontSize:52,shadow:false})});
    function booth(x,w,d) {
      const box = (mat,y,width,height,depth) =>
        addBuildingBox(g,mat,x,y,postZ,width,height,depth,true);
      box(darkGranite,0.31,w,0.24,d);
      // 岗亭前后沿窗框内缩，遮阳檐与侧墙之间分离出滴水槽。
      for(const face of [-1,1]){
        const z=postZ+face*(d/2+.035);
        addBuildingBox(g,brushedSteel,x,1.242,z,w+.06,.026,.14);
        addBuildingBox(g,portalFrameMat,x,2.742,z,w,.049,.095);
        for(const edge of [-1,1]){
          addBuildingBox(g,brushedSteel,x+edge*(w*.5-.16),1.76,z,.044,.92,.044);
          addBuildingBox(g,portalFrameMat,x+edge*(w*.5-.17),.82,z,.024,.72,.022);
        }
      }
      // 岗亭侧窗的窗台、斜向百叶和转角收边均贴在现有轮廓。
      for(const side of [-1,1]){
        const px=x+side*(w/2-.028);
        addBuildingBox(g,brushedSteel,px,1.22,postZ,.13,.07,d-.03);
        addBuildingBox(g,portalFrameMat,px,1.96,postZ,.058,1.41,.064);
        for(let i=0;i<4;i++){
          const slat=new THREE.Mesh(new THREE.BoxGeometry(.095,.018,d-.24),brushedSteel);
          slat.position.set(px,2.64-i*.076,postZ);
          slat.rotation.z=side*.34;g.add(slat);
        }
      }
      box(whitePierMat,0.82,w,0.82,d);
      // 岗亭勒脚石缝、窗下滴水线和檐口包边，沿用已有材质。
      for(const edge of [-1,1]){
        const front=postZ+edge*(d/2+.006);
        const count=Math.ceil(w/1.15);
        for(let i=1;i<count;i++)addBuildingBox(g,innerWall,x+w*(i/count-.5),.812,front,.014,.75,.013);
        addBuildingBox(g,portalFrameMat,x,1.148,front,w,.026,.023);
        addBuildingBox(g,brushedSteel,x,2.84,postZ+edge*(d/2+.29),w+.56,.047,.13);
        for(const side of [-1,1]){
          addBuildingBox(g,portalFrameMat,x+side*(w/2-.085),1.91,front,.048,1.33,.046);
        }
      }
      // 分面玻璃，递件口中间净宽 86 厘米，窗沿以下不封玻璃。
      for(const edge of [-1,1]){
        const pane=postZ+edge*(d/2-.07);
        addBuildingBox(g,windowGlass,x+edge*(w/2-.07),2,postZ,.018,1.6,d-.14);
        addBuildingBox(g,windowGlass,x,2.21,pane,w-.14,1.16,.018);
        for(const sign of [-1,1]){
          const width=(w-1)/2;
          addBuildingBox(g,windowGlass,x+sign*(.43+width/2),1.448,pane,width,.364,.018);
          addBuildingBox(g,portalFrameMat,x+sign*.45,1.456,pane,.04,.37,.14);
        }
        addBuildingBox(g,portalFrameMat,x,1.61,pane,w-.16,.04,.05);
        addBuildingBox(g,brushedSteel,x,1.271,pane+edge*.254,.94,.055,.025);
      }
      box(innerWall,2,w-.23,1.6,.14);
      // 光线从两侧窗进入，在隔板与柜台后形成明暗层次。
      for(const face of [-1,1]){
        addBuildingBox(g,deskWood,x,1.37,postZ+face*.096,w-.29,.076,.08);
        addBuildingBox(g,brushedSteel,x,2.39,postZ+face*.094,w-.29,.044,.065);
      }
      // 窗下深色踢脚与递件台侧面收口。
      for(const edge of [-1,1]){
        const sill=postZ+edge*(d/2+.07);
        addBuildingBox(g,portalFrameMat,x,.565,sill,w-.08,.082,.025);
        addBuildingBox(g,brushedSteel,x,1.18,sill,w-.12,.031,.045);
      }
      for(const edge of [-1,1]){
        const workZ=postZ+edge*(d/2-.63);
        addBuildingBox(g,deskWood,x,1.29,workZ,w-.28,.08,.84);
        const monitorX=x+edge*w*.21;
        addBuildingBox(g,portalFrameMat,monitorX,1.5,workZ,.079,.35,.085);
        addBuildingBox(g,portalFrameMat,monitorX,1.74,workZ,.68,.42,.074);
        addBuildingBox(g,brushedSteel,monitorX,1.34,workZ,.34,.03,.23);
        for(let j=0;j<5;j++)
          addBuildingBox(g,j%2?innerWall:portalFrameMat,x-edge*(w*.32-j*.09),1.51,workZ,.078,.36,.26);
      }
      box(portalFrameMat,2.48,w,0.065,d);
      box(whiteBeamMat,1.21,w+0.13,0.09,d+0.13);
      // 岗亭采用有进深的玻璃和百叶，不重复投射宿舍房间全景。
      for(const edge of [-1,1]){
        const face=postZ+edge*(d/2-.036);
        for(let i=0;i<5;i++){
          const slat=addBuildingBox(g,brushedSteel,x,2.68-i*.074,face,w-.18,.031,.066);
          slat.rotation.x=edge*.38;
        }
        addBuildingBox(g,portalFrameMat,x,2.79,postZ+edge*(d/2+.11),w+.54,.052,.34,true);
        addBuildingBox(g,brushedSteel,x,3.15,postZ+edge*(d/2+.38),w+.72,.034,.033);
        for(const i of [-1,1]){
          addBuildingBox(g,brushedSteel,x+i*(w-.16)/4,1.87,face,.043,1.22,.07);
        }
      }
      // 侧门朝向相邻车道，门扇保持关闭。
      const jamb=x+(w<5?-1:1)*Math.sign(x)*w/2;
      addBuildingBox(g,portalFrameMat,jamb,1.49,postZ,0.10,2.5,1.11);
      addBuildingBox(g,windowGlass,jamb,1.83,postZ,0.12,1.53,0.94);
      addBuildingBox(g,whiteBeamMat,jamb,1.37,postZ+0.34,0.17,0.51,0.05);
      box(whiteBeamMat,2.98,w+0.74,0.38,d+0.76);
      box(darkGranite,3.2,w+0.56,0.08,d+0.58);
      // 00:20 门岗连续白色挑檐。上下双层压边，阴影缝藏在檐底。
      for(const edge of [-1,1]){
        const z=postZ+edge*(d*.5+.36);
        addBuildingBox(g,whitePierMat,x,3.217,z,w+.79,.092,.12);
        addBuildingBox(g,portalFrameMat,x,2.79,z-edge*.11,w+.46,.028,.037);
        for(let n=1;n<Math.ceil(w/1.32);n++){
          addBuildingBox(g,innerWall,x+w*(n/Math.ceil(w/1.32)-.5),2.984,z+edge*.023,.012,.33,.014);
        }
        // 背衬与工作台分离，前后两扇窗各有内凹的递件口。
        addBuildingBox(g,brushedSteel,x,1.292,postZ+edge*d*.5,.94,.044,.40);
        addBuildingBox(g,portalFrameMat,x,1.61,postZ+edge*(d*.5+.01),.90,.035,.064);
      }
      // 岗亭背面也有挑檐、窗台与排水管，返程可以辨认。
      for(const side of [-1,1]){
        addBuildingBox(g,brushedSteel,x+side*(w*.5-.13),1.64,postZ-d/2-.05,.09,2.55,.09);
        addBuildingBox(g,darkGranite,x,1.23,postZ+side*d*.5,w+.13,.056,.25);
      }
      const rear=new THREE.Mesh(new THREE.PlaneGeometry(2.46,.39),boothLabel);
      rear.rotation.y=Math.PI;rear.position.set(x,2.97,postZ-d/2-.39);g.add(rear);
      for (const edge of [-1,1]) {
        for (const i of [-2,-1,1,2])
          addBuildingBox(g,whitePierMat,x+i*(w-0.16)/4,2,postZ+edge*(d-0.14)/2,0.16,1.62,0.16);
        for (const i of [-1,1])
          addBuildingBox(g,whitePierMat,x+edge*(w-0.14)/2,2,postZ+i*d/4,0.16,1.62,0.16);
      }
      const label=new THREE.Mesh(new THREE.PlaneGeometry(2.46,0.39),boothLabel);
      label.position.set(x,2.97,postZ+d/2+0.39);
      g.add(label);
      addLocalBoxCollider(lm,gy,facing,x,1.72,postZ,w,3.06,d);
    }
    wingBox(copingMat,0,0.3,-124,9.6,0.22,32,0);
    // 00:19 草坪沿长度方向有深浅变化，草根高度和原碰撞面共用 0.52。
    const median=turf.clone();
    median.vertexColors=true;
    const sod=new THREE.BoxGeometry(9.2,.16,31.6,isLow?12:22,1,isLow?34:70);
    const {position:sp,uv:su}=sod.attributes,sodTones=[];
    for(let i=0;i<sp.count;i++){
      const x=sp.getX(i),z=sp.getZ(i);
      // 00:19 棕榈影下的中央草坪有纵向深浅带，靠路肩偏浅。
      const stripe=Math.cos(x*3.36+.13*Math.sin(z*.52));
      const t=1.02+.065*stripe+.09*Math.cos(x*1.72+Math.sin(z*.39))+.08*Math.sin(z*.81+x*.61);
      const dry=Math.max(0,Math.abs(x)-3.6)*(.68+.29*Math.sin(z*1.37+x));
      const occlusion=hedgeShade(x,z-124);
      sodTones.push((t+.13*dry)*occlusion,t*occlusion,(t-.11*dry)*occlusion);
      su.setXY(i,x/3.1,z/3.1+sp.getY(i)*.3);
    }
    sod.setAttribute('color',new THREE.Float32BufferAttribute(sodTones,3));
    const lawnStrip=new THREE.Mesh(sod,median);
    lawnStrip.position.set(0,.44,-124);
    lawnStrip.receiveShadow=true;
    gateWings.add(lawnStrip);
    addLocalBoxCollider(lm,gy,facing,0,.44,-124,9.2,.16,31.6,0);
    (terrain.lawnBeds??=[]).push({x:lm.x,z:lm.z-124,w:9.2,d:31.6,y:gy+.52});

    for(const side of [-1,1]){
      for(let i=0;i<12;i++){
        addBuildingBox(g,darkGranite,side*4.7,.413,-138.6+i*2.66,.18,.006,.015);
      }
    }
    // 过街线只保留顶面，沿轮迹压暗磨损，不改变车道碰撞高度。
    const stripePaint=paint();
    stripePaint.vertexColors=true;
    const stripes=new THREE.PlaneGeometry(6,.38,isLow?12:28,2);
    const marks=stripes.attributes.position,wear=[];
    for(let i=0;i<marks.count;i++){
      const u=marks.getX(i),v=marks.getY(i);
      const scuff=(Math.abs(u)-.9)/.3;
      const value=.96-.27*Math.exp(-scuff*scuff)-.043*Math.sin(21*u+8*v);
      wear.push(value,value,value);
    }
    stripes.setAttribute('color',new THREE.Float32BufferAttribute(wear,3));
    for (const side of [-1,1]) {
      const x=side*17;
      // 岗亭后停止线、双边线和沥青接缝，减速带与过街口沿用原高度。
      for(const z of [-164,-128,-117,-99]){
        addBuildingBox(g,grate,x,.218,z,6.38,.006,.034);
      }
      for(const z of [-166,-137.6])
        addBuildingBox(g,crossingPaint,x,.22,z,6.16,.007,.24);
      // 直接在原车道路面着色，轮迹随纵向轻微偏移，不叠透明平面。
      // 仅细分道路顶面，侧壁与底面保留基础分段。
      const asphalt=new THREE.PlaneGeometry(7,92,isLow?12:22,isLow?16:38);
      asphalt.rotateX(-Math.PI/2);
      asphalt.translate(0,.03,0);
      const pos=asphalt.attributes.position,tones=[];
      for(let i=0;i<pos.count;i++){
        const u=pos.getX(i),v=pos.getZ(i);
        const wheel=(Math.abs(u+.16*Math.sin(v*.21+side))-.87)/.29;
        const dust=THREE.MathUtils.smoothstep(Math.abs(u),2.56,3.5);
        const shade=.98-.093*Math.exp(-wheel*wheel)+.028*Math.sin(.53*v+u*2);
        tones.push(shade+dust*.09,shade+dust*.057,shade-dust*.012);
      }
      asphalt.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
      roadSurface.vertexColors=true;
      const lane=new THREE.Mesh(asphalt,roadSurface);
      lane.position.set(x,.186,-130);
      lane.receiveShadow=true;
      g.add(lane);
      // 桥上车道边缘维持原高度，封闭侧壁，底板由桥身提供。
      for(const edge of [-1,1]){
        addBuildingBox(g,darkGranite,x+edge*3.49,.185,-130,.02,.059,92);
        addBuildingBox(g,darkGranite,x,.185,-130+edge*45.99,7,.059,.02);
      }
      addLocalDeck(lm,gy,facing,x,-130,7,92,0.216);
      for (const edge of [-1,1]){
        addBuildingBox(g,crossingPaint,x+edge*3.22,0.221,-130,0.12,0.008,92);
        // 平齐路肩，伸缩缝留出沥青底色，排水口避开过街线。
        const gutter=x+edge*3.40;
        for(let i=0;i<23;i++)
          addBuildingBox(g,i%5===2?copingMat:innerWall,gutter,.218,-174+4*i,.174,.004,3.97);
        // 路肩与沥青间留暗缝，避开白线及雨水口。
        addBuildingBox(g,grate,x+edge*3.30,.218,-130,.018,.004,92);
        for(const z of [-162,-148,-130,-106]){
          addBuildingBox(g,grate,gutter,.222,z,.17,.005,.62);
          if(!isLow)for(let i=-3;i<=3;i++)
            addBuildingBox(g,brushedSteel,gutter,.226,z+.08*i,.15,.004,.018);
        }
      }
      for(let i=0;i<6;i++){
        const stripe=new THREE.Mesh(stripes,stripePaint);
        stripe.rotation.x=-Math.PI/2;
        stripe.rotation.z=i%2*Math.PI;
        stripe.position.set(x,.225,-145+i*.85);
        stripe.receiveShadow=true;
        g.add(stripe);
      }
      for(const z of [-151,-136,-113,-92]){
        const gx=x+side*2.92;
        addBuildingBox(g,grate,gx,.218,z,.36,.004,.66);
        for(let j=-4;j<=4;j++)
          addBuildingBox(g,brushedSteel,gx,.221,z+j*.071,.33,.006,.028);
      }
      booth(side*23,4.3,7);
      booth(side*8,5.8,5);
      for(const dz of [-3,3]) wingBox(whitePierMat,side*12.7,1.95,postZ+dz,0.43,3.54,0.43,0);
    }
    wingBox(whiteBeamMat,0,3.92,postZ,26.6,0.52,8.4,0);
    addBuildingBox(g,darkGranite,0,4.22,postZ,26.1,0.1,8);
    // 00:20 门禁檐下连续窄缝与前后横梁，保持交通净空。
    for(let k=-6;k<=6;k++)
      addBuildingBox(g,brushedSteel,k*2,3.646,postZ,.023,.042,8.22);
    for(const side of [-1,1]){
      addBuildingBox(g,whiteBeamMat,0,4.32,postZ+side*4,26.46,.15,.13,true);
      for(const edge of [-1,1]){
        addBuildingBox(g,portalFrameMat,side*12.7,3.48,postZ+edge*3,.68,.26,.67);
        addBuildingBox(g,brushedSteel,side*12.7,.57,postZ+edge*3,.48,.65,.48);
      }
    }
    // 雨棚下的线性灯槽与地面柔影，保留原通行净空。
    for(const side of [-1,1]){
      addBuildingBox(g,brushedSteel,0,3.625,postZ+side*2.8,25.8,.06,.17);
      addBuildingBox(g,whiteBeamMat,0,3.59,postZ+side*2.8,25.6,.022,.094);
    }
    // 雨棚檐口为两层滴水边，阴影按门道与车道各自高度贴地。
    for(const edge of [-1,1]){
      addBuildingBox(g,brushedSteel,0,4.15,postZ+edge*4.23,26.65,.072,.14);
      addBuildingBox(g,portalFrameMat,0,3.68,postZ+edge*4.22,26.65,.085,.12);
    }
    for(const side of [-1,1]){
      const laneShade=new THREE.Mesh(new THREE.PlaneGeometry(6.98,10),footingMat.clone());
      laneShade.material.opacity=.21;
      laneShade.rotation.x=-Math.PI/2;
      laneShade.position.set(side*17,.218,postZ+5.01);
      g.add(laneShade);
    }
    const shade=new THREE.Mesh(new THREE.PlaneGeometry(26.8,14),footingMat.clone());
    shade.material.opacity=.44;
    shade.rotation.x=-Math.PI/2;
    shade.position.set(0,.195,postZ);
    g.add(shade);
    const banner=new THREE.Mesh(new THREE.PlaneGeometry(19,0.91),signal);
    banner.position.set(0,3.89,postZ+4.34);
    g.add(banner);

    modelManager?.registerSlot('main_gate', {
      anchor: g,
      fallbackGroup: gateModel,
      landmark: lm,
      defaultTarget: { targetHeight: 15.8, scaleX: 1.25, scaleZ: 3.4, offsetY: 0.14, offsetZ: -82 },
    });
    registerTrim(lm,g,modelManager?.loader,isLow,inserts,insertLoads,v31.gateLimestone);
    root.add(g);
  }

  // ---------------------------------------------------------
  // 2. 中心广场（红色花形雕塑与倒影水池）
  // ---------------------------------------------------------
  if (byId.peace_plaza) {
    const lm = byId.peace_plaza;
    const g = new THREE.Group();
    const gy = terrain.getHeight(lm.x, lm.z);
    g.position.set(lm.x, gy, lm.z);
    g.userData.batchBoundary = true;
    g.userData.cullDist = isLow ? 510 : 650;
    g.userData.cullCenter = [30, -267];

    const ppMat = applyGroundMacroShader(
      makeStoneMat(plazaPbr, 22, 22, '#f3efea', 0.75, 0.55),
      { pavingCells:6, cutStone:true, macroScale: 0.048, colorStrength: 0.16, roughMin: 0.40, roughMax: 0.84, puddleStrength: 0.72, puddleScale: 0.056 },
    );
    const ppFloor = new THREE.Mesh(new THREE.BoxGeometry(70, 1.2, 70), ppMat);
    ppFloor.position.y = -0.44; ppFloor.receiveShadow = true;
    g.add(ppFloor);
    terrain.addFlatDeck(lm.x, lm.z, 35, 35, gy + 0.16);

    // 桥面整幅承托道路、值班区与两侧步行通道。
    const promenade = applyGroundMacroShader(
      makeStoneMat(plazaPbr, 5, 44, '#d6cebe', 0.83, 0.42),
      { pavingCells:6, cutStone:true,macroScale:0.048, colorStrength:0.15, roughMin:0.48, roughMax:0.91, puddleStrength:0.48},
    );
    // 04:46–04:52 图书馆东侧的圆形前庭、三排绿岛和双通道。
    const redTrack = applyGroundMacroShader(new THREE.MeshStandardMaterial({color:'#a72e29',roughness:0.94}), {
      track:true, finish:'rubber', puddleStrength:.17, colorStrength:.12, roughMin:.74, roughMax:.96,
    });
    // 与 worldBuilder 的沥青和其他过街线使用同一深度偏移顺序。
    const paint=new THREE.MeshStandardMaterial({color:'#eeeae0',roughness:.91,
      map:textures.crosswalkWear||null,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5});
    const chalk = new THREE.MeshStandardMaterial({color:'#ede2cf',roughness:0.84});
    const turf = applyGroundMacroShader(new THREE.MeshStandardMaterial({
      map:textures.grassPbr.map,normalMap:textures.grassPbr.normalMap,color:'#d1ed83',emissive:'#37430e',roughness:.96,
    }), {track:true,colorStrength:.29,roughMin:.82,roughMax:.97,puddleStrength:0,
      warmTint:[1.05,1.02,0.88],coolTint:[0.75,0.85,0.79]});
    const hedge = new THREE.MeshStandardMaterial({map:textures.grassPbr.map,color:'#41652c',roughness:0.95});
    const soil = applyGroundMacroShader(new THREE.MeshStandardMaterial({
      color:'#725741',roughness:.96,normalMap:textures.grassPbr.normalMap,
    }), {track:true,puddleStrength:0,macroScale:.51,colorStrength:.19,roughMin:.81,roughMax:.97});
    const plantingBeds = [], lawns = [];
    const drain = new THREE.MeshStandardMaterial({color:'#34383a',roughness:.79,metalness:.29});
    const drainBar = new THREE.MeshStandardMaterial({color:'#73777a',roughness:.72,metalness:.35});
    const kerbStone=applyGroundMacroShader(
      makeStoneMat(textures.pbr.granite_paving,1,1,'#c5c2b8',.83,.72),
      {cutStone:true,roughMin:.48,roughMax:.88,puddleStrength:.18});
    axisKerbs(g,lm,gy,terrain,kerbStone);
    // 04:46 与 04:58 红道两处过街衔接。带槽边沟沿道路切线，避开石板入口。
    for(const crossing of [-103,150])for(const direction of [-1,1]){
      for(let i=0;i<4;i++){
        const x=crossing+direction*(4.55+i*2.4),z=roadCentre(x)-4.08;
        const yaw=-Math.atan2(roadCentre(x+1)-roadCentre(x-1),2);
        const y=terrain.getWalkHeight(x,z)-gy;
        addBuildingBox(g,kerbStone,x-lm.x,y+.009,z-lm.z,2.38,.016,.27).rotation.y=yaw;
        addBuildingBox(g,drain,x-lm.x,y+.018,z-lm.z,2.34,.006,.036).rotation.y=yaw;
      }
    }
    for (const [x,side] of [[-109,1],[-97,-1],[156,1],[144,-1],[131,1],[8,-1]]) {
      const z=roadCentre(x)+side*3.94;
      const y = terrain.getWalkHeight(x,z) - gy + .014;
      addBuildingBox(g,drain,x-lm.x,y,z-lm.z,.64,.016,.34);
      for (let slot = -3; slot <= 3; slot++)
        addBuildingBox(g,drainBar,x-lm.x+slot*.081,y+.012,z-lm.z,.024,.011,.285);
    }
    function floor(x,z,w,d,top,mat,angle=0) {
      const slab=addBuildingBox(g,mat,x-lm.x,top-0.16,z-lm.z,w,0.32,d);
      slab.rotation.y=angle;
      terrain.addFlatDeck(x,z,w/2,d/2,gy+top,angle);
    }
    floor(41,-267,184,65,0.155,ppMat);
    // 卫星图西端入口铺装接红道，留在跑道外，不覆盖红面。
    floor(148,-331,17.6,19,.15,promenade);
    for(const x of [142,154])floor(x,-331,.21,19,.154,darkGranite);
    buildRedBend(g,lm,gy,terrain,redTrack,chalk,kerbStone);
    for(const w of walks) {
      if(w.kind==='bend')continue;
      if (w.kind==='crossing') {
        const centre=roadCentre(w.x);
        // 路口只在沥青上绘制标线，两侧石板止于车道边。
        for(const side of [-1,1]){
          const end=side<0 ? redEdge(w.x)-.12 : w.z2;
          const level=side<0 ? .168 : w.level;
          const join=centre+side*5.36;
          floor(w.x,(join+end)/2,w.width,Math.abs(join-end),level,promenade);
          // 最后一排石板随道路斜交角收口，按两角实际沥青高度降坡。
          const ramp=addBuildingBox(g,kerbStone,0,0,0,1,1,1);
          const {position,uv,normal}=ramp.geometry.attributes;
          const corners=[];
          for(let i=0;i<position.count;i++){
            const x=w.x+position.getX(i)*w.width;
            const atRoad=position.getZ(i)*side<0;
            const z=atRoad ? roadCentre(x)+side*4.39 : join;
            const h=atRoad ? terrain.street.height(x,z-side*.06,gy+.14)+.006 : gy+level;
            position.setXYZ(i,x-lm.x,h-gy-(position.getY(i)<0 ? .26 : 0),z-lm.z);
            uv.setXY(i,x/3,z/3);
            if(normal.getY(i)>0)corners.push(x,h,z);
          }
          ramp.geometry.computeVertexNormals();
          terrain.street.add(corners,[0,2,1,2,3,1]);
        }
        for(let i=-4;i<=4;i++) {
          const y=terrain.street.height(w.x,centre+i,gy+.14)-gy;
          addBuildingBox(g,paint,w.x-lm.x,y+.009,centre+i-lm.z,w.width-.6,.012,.48);
        }
        continue;
      }
      const track=w.kind==='red';
      floor(w.x,w.z,w.width,w.length,w.level,track?redTrack:promenade,w.angle);
      const c=Math.cos(w.angle),s=Math.sin(w.angle);
      for(const side of [-1,1]){
        const offset=side*(w.width/2-0.16);
        const trim=addBuildingBox(g,track?chalk:darkGranite,w.x-lm.x+offset*c,
          w.level-0.019,w.z-lm.z-offset*s,track?0.07:0.21,0.05,w.length);
        trim.rotation.y=w.angle;
      }
      // 04:46、04:58 红道靠草坪一侧的浅色收边和分段接缝。与原路共用切线。
      if(track){
        for(const side of [-1,1]){
          const edge=side*(w.width*.5+.065);
          const curb=addBuildingBox(g,kerbStone,w.x-lm.x+c*edge,w.level-.026,w.z-lm.z-s*edge,.13,.055,w.length);
          curb.rotation.y=w.angle;
        }
        for(const side of [-1,1]){
          const e=side*(w.width/2-.09);
          const stripe=addBuildingBox(g,kerbStone,w.x-lm.x+c*e,w.level+.002,w.z-lm.z-s*e,.045,.004,w.length-.06);
          stripe.rotation.y=w.angle;
        }
        for(let d=3;d<w.length-1;d+=3){
          const line=addBuildingBox(g,drainBar,w.x1-lm.x+d*s,w.level+.002,w.z1-lm.z+d*c,w.width-.46,.003,.012);
          line.rotation.y=w.angle;
        }
      }
      // 04:48 步道横向分格。避开斜交过街段，沿两侧石边终止。
      if(!track&&w.width<12&&w.length>18){
        for(let d=1.8;d<w.length-.3;d+=1.8){
          const joint=addBuildingBox(g,kerbStone,w.x1-lm.x+s*d,w.level+.002,w.z1-lm.z+c*d,w.width-.54,.004,.022);
          joint.rotation.y=w.angle;
        }
      }
      if (track) for(let d=2;d<w.length;d+=6) {
        addBuildingBox(g,chalk,w.x1-lm.x+d*s,w.level+0.007,w.z1-lm.z+d*c,0.065,0.008,1.28).rotation.y=w.angle;
      }
    }
    // 西侧南北车道保持连续，过街处只画斑马线，不用石板覆盖沥青。
    for (const z of [-278,-258]) {
      for (let k=-4;k<=4;k++) {
        const y=terrain.street.height(139.1+k,z,gy+.14)-gy;
        addBuildingBox(g,paint,139.1+k-lm.x,y+.009,z-lm.z,0.48,0.012,4.6);
      }
      floor(149.85,z,11.1,6,0.185,promenade);
    }
    const bush = new THREE.IcosahedronGeometry(1,1);
    const groundCover=hedge.clone();
    groundCover.color.set('#65913d');
    const rootBark = new THREE.MeshStandardMaterial({map:textures.barkPbr.map,normalMap:textures.barkPbr.normalMap,color:'#473a30',roughness:.95});
    // 04:49 三排花坛有红褐色地被和浅绿内圈。土面高于压顶，避免两面共面闪烁。
    const plantedSurface=new THREE.MeshStandardMaterial({
      map:textures.grassPbr.map,vertexColors:true,roughness:.94
    });
    function raisedBed(x,z,w,d,angle,tree=false) {
      const curb=addBuildingBox(g,paleGranite,x-lm.x,0.36,z-lm.z,w,0.44,d,true);
      const innerWidth=w>10?(z===court.z?w-2.1:4.1):0;
      if(innerWidth){
        const cover=new THREE.Mesh(bedSurface(w,d,innerWidth,z===court.z,isLow,x+z),plantedSurface);
        cover.position.set(x-lm.x,.608,z-lm.z);
        cover.rotation.y=angle;
        cover.receiveShadow=true;
        g.add(cover);
      }else{
        const plants=addBuildingBox(g,soil,x-lm.x,.56,z-lm.z,w-.34,.096,d-.34);
        plants.rotation.y=angle;
      }
      curb.rotation.y=angle;
      addLocalBoxCollider(lm,gy,0,x-lm.x,0.38,z-lm.z,w,0.70,d,angle);
      plantingBeds.push({x,z,w,d,y:.61,angle,tree,innerWidth});
      if (tree) {
        for(let rootIndex=0;rootIndex<5;rootIndex++){
          const a = rootIndex * Math.PI * 2 / 5 + x;
          const root = new THREE.Mesh(exposedRoot(a),rootBark);
          root.position.set(x-lm.x,.624,z-lm.z);
          root.rotation.y=a;
          root.receiveShadow = true;
          g.add(root);
        }
        return;
      }
      const topiary=new THREE.Mesh(bush,hedge);
      topiary.position.set(x-lm.x,.85,z-lm.z);
      topiary.scale.set(1.15,.55,1.13);
      topiary.castShadow=topiary.receiveShadow=true;
      g.add(topiary);
    }
    for(const {x,y,z} of [...shoreGrove(terrain),...wallGrove(terrain),...bendGrove(terrain)])
      physics.addBox(x,y+1.6,z,.2,1.6,.2,0,'exterior');
    for(const {x,z} of [...northVerge,...plazaTrees]){
      const y=terrain.getWalkHeight(x,z);
      if(y>.72)physics.addBox(x,y+1.6,z,.18,1.6,.18,0,'exterior');
    }
    // 04:46 广场侧林下绿篱，分成短段，保留树池与路口。共用实例材质。
    const shrubs=[];
    for(const [i,t] of plazaTrees.entries()){
      const next=plazaTrees[i+1];
      if(!next||next.x-t.x>9)continue;
      for(let j=1;j<9;j++){
        const x=t.x+(next.x-t.x)*j/9,z=roadCentre(x)+7.4+.13*Math.cos(x);
        const y=terrain.getWalkHeight(x,z);
        if(y>.72){
          shrubs.push({x,y,z});
          physics.addBox(x,y+.32,z,.55,.32,.54,0,'exterior');
        }
      }
    }
    if(shrubs.length){
      const leaves=new THREE.InstancedMesh(bush,hedge,shrubs.length);
      const obj=new THREE.Object3D();
      shrubs.forEach(({x,y,z},i)=>{
        obj.position.set(x-lm.x,y-gy+.24,z-lm.z);
        obj.rotation.y=.16*Math.sin(x);
        obj.scale.set(.83,.42+.09*Math.cos(x*1.5),.68);
        obj.updateMatrix();
        leaves.setMatrixAt(i,obj.matrix);
        leaves.setColorAt(i,new THREE.Color(i%4?'#d9edb7':'#a9cd8d'));
      });
      leaves.receiveShadow=true;
      leaves.userData.noBatch=true;
      leaves.computeBoundingBox();
      leaves.userData.cullBounds=leaves.boundingBox.clone().translate(new THREE.Vector3(lm.x,gy,lm.z));
      leaves.userData.cullDist=isLow?84:180;
      g.add(leaves);
    }
    // 分段石边、两层修剪绿篱及顶面叶团共享弧线，碰撞按相同切线注册。
    const crowns=new THREE.InstancedMesh(bush,hedge,courtArc.length*6);
    const sprig=new THREE.Object3D();
    for(const [i,{x,z,w,d,angle}] of courtArc.entries()){
      const u=x-lm.x,v=z-lm.z;
      addBuildingBox(g,paleGranite,u,.29,v,w+.13,.27,d).rotation.y=angle;
      addLocalBoxCollider(lm,gy,0,u,.625,v,w,1.02,d,angle);
      for(const side of [-1,1]){
        const high=side===1;
        const y=high?1.16:.78;
        const dx=u+side*.54*Math.sin(angle),dz=v+side*.54*Math.cos(angle);
        addBuildingBox(g,high?hedge:groundCover,dx,(y+.39)/2,dz,
          w+(high?0:.18),y-.39,1.12,true).rotation.y=angle;
        for(let k=0;k<3;k++){
          const j=i*6+(high?3:0)+k,t=(k-1)*.51;
          sprig.position.set(dx+t*Math.cos(angle),y-.04,dz-t*Math.sin(angle));
          sprig.rotation.y=angle;
          sprig.scale.set(.45,.16+.045*Math.sin(j*3.9),.57);
          sprig.updateMatrix();
          crowns.setMatrixAt(j,sprig.matrix);
          crowns.setColorAt(j,new THREE.Color(high?'#b8da87':'#f4ffbc'));
        }
      }
    }
    crowns.receiveShadow=true;
    g.add(crowns);
    for (const bed of beds) raisedBed(bed.x,bed.z,12.4,5.6,0,axisBedTrees.includes(bed));
    for (const r of [12,20,28,31]) {
      const ring=new THREE.Mesh(new THREE.RingGeometry(r-0.24,r+0.24,80),darkGranite);
      ring.rotation.x=-Math.PI/2;
      ring.position.set(court.x-lm.x,0.173,court.z-lm.z);
      ring.receiveShadow=true;
      g.add(ring);
    }
    // 两侧留出通往馆门的开口。
    for (const sign of [-1,1]) for(let i=-2;i<=2;i++){
      const a=i*0.32;
      raisedBed(court.x+24*Math.sin(a),court.z+sign*24*Math.cos(a),5.6,2.6,sign*a);
    }
    // 00:24、05:02 中心广场为矩形水池，草坪由细石带分隔。
    const inlay=new THREE.MeshStandardMaterial({color:'#ded6c2',roughness:.82});
    for(const [x,z,w,d] of [[-19,0,16,54],[19,0,16,54],[0,-21,22,12],[0,21,22,12]]) {
      floor(lm.x+x,lm.z+z,w,d,0.19,turf);
      lawns.push({x:lm.x+x,z:lm.z+z,w,d,y:.195});
      (terrain.lawnBeds??=[]).push({x:lm.x+x,z:lm.z+z,w,d,y:gy+.19,axis:lm});
      for(let i=-1;i<=1;i++){
        const vertical=!!x;
        addBuildingBox(g,inlay,x+(vertical?i*4+2*Math.sign(x):0),0.196,z+(vertical?0:i*3+Math.sign(z)),
          vertical?.31:w,.024,vertical?d:.31);
      }
    }
    // 05:02 草坪朝正门一端。共享旗面顶点动画，旗座避开池边石带及中线。
    if(plazaFlag){
      const x=-3.5,z=26;
      for(const part of plazaFlag){
        part.position.set(x,part.position.y+.53,z);
        g.add(part);
      }
      addBuildingBox(g,paleGranite,x,.31,z,2.2,.24,1.6,true);
      addBuildingBox(g,darkGranite,x,.48,z,1.64,.1,1.18,true);
      addLocalBoxCollider(lm,gy,0,x,.36,z,2.2,.34,1.6);
      addLocalBoxCollider(lm,gy,0,x,6.7,z,.29,12.6,.29);
    }
    // 池边保留三圈完整嵌条。角部绿篱从最外侧石带之外开始。
    for(const side of [-1,1])for(const end of [-1,1]){
      for(const [offset,length] of [[0,8.6],[4,13],[8,6.8]]){
        const x=side*(15+offset),z=end*(26-length/2);
        const h=offset===4?.46:.33;
        const hedgeMesh=new THREE.Mesh(plazaHedge(3.36,length,h,offset===4,isLow,x+z),plantedSurface);
        hedgeMesh.position.set(x,.19,z);
        hedgeMesh.castShadow=hedgeMesh.receiveShadow=true;
        g.add(hedgeMesh);
        addLocalBoxCollider(lm,gy,0,x,.19+h/2,z,3.36,h,length);
      }
    }
    buildAxisGarden(g, lm, plantingBeds, lawns, terrain, isLow);
    // Short repeated balusters are grouped into two continuous collision rails.
    for (const side of [-1,1]) {
      const offset=1+side*25.75;
      for(let j=0;j<=37;j++){
        addBuildingBox(g,paleGranite,offset,0.77,56+2.4*j,0.34,1.2,0.34,true);
        addBuildingBox(g,paleGranite,offset,1.38,56+2.4*j,0.42,0.10,0.42);
      }
      for (const h of [0.52,0.85,1.17]) {
        addBuildingBox(g,paleGranite,offset,h,100.4,0.17,0.14,88.8);
      }
      addLocalBoxCollider(lm,gy,0,offset,0.78,100.4,0.40,1.32,89.2);
    }
    floor(lm.x,lm.z,22,30,0.26,paleGranite);
    addBuildingBox(g,mirrorPoolMat,0,0.28,0,19.4,0.20,27.4);
    const poolRefl = createWaterReflector(new THREE.PlaneGeometry(19.4,27.4), {
      maxDist:125, waterTint:'#171d20',texSize:isLow?128:256,rippleAmp:0.002,
    });
    poolRefl.rotation.x=-Math.PI/2;
    poolRefl.position.y=0.39;
    g.add(poolRefl);
    for (const side of [-1,1]) {
      addBuildingBox(g,poolGranite,side*10,0.34,0,0.6,0.28,28.6);
      addBuildingBox(g,poolGranite,0,0.34,side*14,19.4,0.28,0.6);
    }
    addLocalBoxCollider(lm,gy,0,0,0.78,0,20.6,1.3,28.6);

    addBuildingBox(g,darkGranite,0,1.12,0,6,1.24,6,true);
    addLocalBoxCollider(lm,gy,0,0,1.12,0,6,1.24,6);
    g.add(plazaFold(isLow));
    // 00:24 池边浅色嵌条平行转角，石带之间留草缝。
    // 外圈较窄，内圈宽铺石。池唇下的深色压边与铺石分离。
    for(const side of [-1,1]){
      addBuildingBox(g,darkGranite,side*10.32,.345,0,.055,.07,28.7);
      addBuildingBox(g,darkGranite,0,.345,side*14.32,20.59,.07,.055);
    }
    for(const [gap,width] of [[.84,.54],[1.71,.36],[2.65,.26]]){
      for(const side of [-1,1]){
        addBuildingBox(g,inlay,side*(10.4+gap),.229,0,width,.029,28.8+2*gap+width);
        addBuildingBox(g,inlay,0,.229,side*(14.4+gap),20.8+2*gap-width,.029,width);
      }
    }
    registerTrim(lm,g,modelManager?.loader,isLow,inserts,insertLoads);
    root.add(g);
  }

  // ---------------------------------------------------------
  // 2b. 校训文化墙。轮廓参考校方实景及 04:58，尺寸为估算。
  // ---------------------------------------------------------
  if (byId.motto_wall) {
    const lm = byId.motto_wall;
    const g = new THREE.Group();
    const gy = terrain.getHeight(lm.x, lm.z);
    g.position.set(lm.x, gy, lm.z);
    g.userData.batchBoundary = true;
    g.userData.cullDist = isLow ? 230 : 310;
    g.userData.cullCenter = [lm.x, lm.z + 8];

    const v36 = textures.v36 || {};
    const cloneRepeatTex = (tex, rx, ry) => {
      if (!tex) return null;
      const c = tex.clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(rx, ry);
      c.needsUpdate = true;
      return c;
    };

    // Helper: assign clean architectural world-space planar UVs (uScale x vScale meters per tile) onto ExtrudeGeometry
    const applyPlanarWallUVs = (geo, uMeters = 2.35, vMeters = 2.45) => {
      const pos = geo.attributes.position;
      const nrm = geo.attributes.normal;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
        const nz = Math.abs(nrm.getZ(i));
        if (nz > 0.5) {
          uv.setXY(i, (px + 28.0) / uMeters, Math.max(0, py) / vMeters);
        } else {
          uv.setXY(i, (px + pz + 28.0) / uMeters, Math.max(0, py) / vMeters);
        }
      }
      uv.needsUpdate = true;
      return geo;
    };

    // 1. Foreground Manicured Sunlit Campus Lawn + Orthogonal Grey Granite Stepping-Stone Footpath Grid (matching NCU 360°!)
    const lawnTurfMat = applyGroundMacroShader(
      new THREE.MeshStandardMaterial({
        map: cloneRepeatTex(textures.grassPbr.map, 18, 6),
        normalMap: cloneRepeatTex(textures.grassPbr.normalMap, 18, 6),
        normalScale: new THREE.Vector2(0.85, 0.85),
        color: '#93bf54',
        roughness: 0.92,
        metalness: 0.0,
        envMapIntensity: 0.35,
      }),
      { macroScale: 0.065, colorStrength: 0.16, roughMin: 0.78, roughMax: 0.96, puddleStrength: 0.18, puddleScale: 0.06 },
    );
    const lawnBed = new THREE.Mesh(new THREE.BoxGeometry(66, 0.24, 18.8), lawnTurfMat);
    lawnBed.position.set(0, -0.09, 9.2);
    lawnBed.receiveShadow = true;
    g.add(lawnBed);

    // Flush and diagonal inlaid grey slate/granite stepping-stone strips forming neat rectangular lawn bays
    const steppingMat = makeStoneMat(plazaPbr, 6, 1.2, '#b9b5ab', 0.80, 0.50);
    // 04:56–04:58 两条沿步道的长带与密排斜缝，靠花坛处逐段截短。
    const stepParts=[];
    function seam(x1,z1,x2,z2,width,y){
      const strip=new THREE.BoxGeometry(width,.018,Math.hypot(x2-x1,z2-z1));
      strip.rotateY(Math.atan2(x2-x1,z2-z1));
      strip.translate((x1+x2)/2,y,(z1+z2)/2);
      stepParts.push(strip.toNonIndexed());
    }
    for(const side of [-1,1]){
      for(let i=0;i<14;i++){
        const x=side*(1.76+i*2.11);
        const start=Math.abs(x)<10?7.7:2.3;
        // 04:58 花坛两侧斜带终止在草坪边缘，长条石间留伸缩缝。
        const slope=.295, end=Math.min(18.38,start+(32.96-Math.abs(x))/slope);
        for(let a=start;a<end-.04;a+=2.32){
          const b=Math.min(end,a+2.29);
          seam(x+side*(a-start)*slope,a,x+side*(b-start)*slope,b,.215,.041);
        }
      }
    }
    for(const z of [9.8,16.4])seam(-32,z,32,z,.37,.046);
    const stepGridMesh=new THREE.Mesh(mergeGeometries(stepParts,false),steppingMat);
    // 低档远处仍显示草坪，分格线随近景层一起切换。
    stepGridMesh.receiveShadow=true;
    g.add(stepGridMesh);

    // 车道由隆基路路网生成，禁止再叠一段独立断头路。
    addLocalDeck(lm,gy,0,0,9.2,66,18.8,0.03);

    // Modern Dark-Charcoal Double-Head T-Bar Campus Streetlamps along the Motto Wall lawn curb (exact match to NCU 360°!)
    const tLampPoleMat = new THREE.MeshStandardMaterial({ color: '#2b322e', metalness: 0.62, roughness: 0.38 });
    const tLampGlowMat = new THREE.MeshStandardMaterial({
      color: '#fff4dc', emissive: new THREE.Color('#ffcf7c'), emissiveIntensity: 0.32, roughness: 0.22,
    });
    env.registerLampMaterial(tLampGlowMat);
    for (const lxLamp of [-11.8, 14.2, 27.6]) {
      const lzLamp = 17.55;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.088, 4.55, 10), tLampPoleMat);
      pole.position.set(lxLamp, 2.275, lzLamp);
      pole.castShadow = true;
      const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.28, 10), tLampPoleMat);
      baseCollar.position.set(lxLamp, 0.14, lzLamp);
      const tBar = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.065, 0.065), tLampPoleMat);
      tBar.position.set(lxLamp, 4.52, lzLamp);
      tBar.castShadow = true;
      g.add(pole, baseCollar, tBar);
      for (const side of [-0.46, 0.46]) {
        const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.21, 0.11, 14), tLampPoleMat);
        hood.position.set(lxLamp + side, 4.46, lzLamp);
        hood.castShadow = true;
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.17, 14), tLampGlowMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(lxLamp + side, 4.40, lzLamp);
        g.add(hood, lens);
      }
      env.registerLampAnchor?.(lm.x + lxLamp, gy + 0.05, lm.z + lzLamp);
      addLocalBoxCollider(lm, gy, 0, lxLamp, 1.6, lzLamp, 0.24, 3.2, 0.24);
    }

    // The eight characters share a single horizontal cornice.
    const redGraniteMat = applyArchitecturalGIShader(
      makeStoneMat(v31.mottoGranite || withSurface(textures.archStone, surfaces.mottoSandstone), 1, 1,
        v31.mottoGranite ? '#e8dcd6' : '#943f2c', 0.68, 0.92),
      { baseY: gy, aoHeight: 1.15, aoDarken: 0.20, underDarken: 0.24, fresnelBoost: 0.05 },
    );

    const mainWallShape = new THREE.Shape();
    mainWallShape.moveTo(wallProfile[0][0], -0.18);
    mainWallShape.lineTo(wallProfile.at(-1)[0], -0.18);
    for (const [x,y] of [...wallProfile].reverse()) mainWallShape.lineTo(x,y);
    mainWallShape.closePath();

    const mainWallGeo = applyPlanarWallUVs(
      new THREE.ExtrudeGeometry(mainWallShape, {
        depth: 0.96,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.022,
        bevelSegments: 1,
      }),
      2.25,
      2.42,
    );
    mainWallGeo.translate(0, 0, -0.48); // Front face cleanly at lz = +0.48
    const mainWallMesh = new THREE.Mesh(mainWallGeo, redGraniteMat);
    mainWallMesh.castShadow = true;
    mainWallMesh.receiveShadow = true;
    g.add(mainWallMesh);
    // 只替换石材主体，保留航拍校准的校徽、八字、花坛和斜边碰撞。
    modelManager?.registerSlot('motto_wall',{anchor:g,landmark:lm,
      fallbackGroup:mainWallMesh,finishes:{Motto_RedStone:redGraniteMat}});

    // Approximate only the sloping ends with short boxes. The central
    // rectangle has one collider at exactly the visible height.
    for(let i=1;i<wallProfile.length;i++){
      const [a,h]=wallProfile[i-1], [b,k]=wallProfile[i];
      const n=h===k ? 1 : Math.ceil((b-a)/1.5);
      const width=(b-a)/n;
      for(let j=0;j<n;j++){
        const x=a+width*(j+0.5), height=wallCrestAt(x);
        physics.addBox(lm.x+x,gy+height/2,lm.z,width/2,height/2,0.51,0,'exterior');
      }
    }

    // Keep the projecting porcelain emblem above the straight top.
    const crestTex = (v31.mottoCrest && !v31.mottoCrest.isDataTexture) ? v31.mottoCrest : makeSignTexture('南昌大学 1921', { bg: '#f5f7fa', fg: '#173266', w: 512, h: 512, fontSize: 64 });
    const crestCenterY = 3.76;
    const crestR = 1.94;
    const porcelainRimMat = new THREE.MeshStandardMaterial({
      color: '#eef2f7', metalness: 0.14, roughness: 0.28, envMapIntensity: 1.15,
    });
    const crestDrum = new THREE.Mesh(new THREE.CylinderGeometry(crestR + 0.03, crestR + 0.05, 0.26, 48), porcelainRimMat);
    crestDrum.rotation.x = Math.PI / 2;
    crestDrum.position.set(0, crestCenterY, 0.52);
    crestDrum.castShadow = true;
    crestDrum.receiveShadow = true;

    const crestFaceMat = new THREE.MeshStandardMaterial({
      map: crestTex,
      normalMap: (v36.mottoCrestNorm && !v36.mottoCrestNorm.isDataTexture) ? v36.mottoCrestNorm : null,
      normalScale: new THREE.Vector2(1.45, 1.45),
      transparent: true,
      alphaTest: 0.25,
      metalness: 0.06,
      roughness: 0.28,
      envMapIntensity: 1.12,
    });
    const crestFace = new THREE.Mesh(new THREE.CircleGeometry(crestR, 48), crestFaceMat);
    crestFace.position.set(0, crestCenterY, 0.66);

    const crestBack = new THREE.Mesh(new THREE.CircleGeometry(crestR + 0.03, 36), porcelainRimMat);
    crestBack.rotation.y = Math.PI;
    crestBack.position.set(0, crestCenterY, 0.38);
    g.add(crestDrum, crestFace, crestBack);

    // 5. Authentic 3D-Extruded Forged-Gold Running-Script Calligraphy: "格 物 致 新" (left) & "厚 德 泽 人" (right)!
    if (v36.mottoChars && !v36.mottoChars.isDataTexture) {
      const makeCharCellGeo = (size, col, row) => {
        const geo = new THREE.PlaneGeometry(size, size);
        const uv = geo.attributes.uv;
        const u0 = col * 0.25 + 0.005, u1 = (col + 1) * 0.25 - 0.005;
        const v1 = 1.0 - row * 0.5 - 0.008, v0 = 1.0 - (row + 1) * 0.5 + 0.008;
        uv.setXY(0, u0, v1);
        uv.setXY(1, u1, v1);
        uv.setXY(2, u0, v0);
        uv.setXY(3, u1, v0);
        uv.needsUpdate = true;
        return geo;
      };

      const charPlacements = letters;

      const goldParts = [];
      const shadowParts = [];
      for (const cp of charPlacements) {
        const front = makeCharCellGeo(cp.sz, cp.col, cp.row);
        front.translate(cp.x, cp.y, 0.545);
        goldParts.push(front);

        const midExtrude = makeCharCellGeo(cp.sz, cp.col, cp.row);
        midExtrude.translate(cp.x + 0.016, cp.y - 0.016, 0.526);
        goldParts.push(midExtrude);

        const dropShadow = makeCharCellGeo(cp.sz, cp.col, cp.row);
        dropShadow.translate(cp.x + 0.048, cp.y - 0.052, 0.506);
        shadowParts.push(dropShadow);
      }

      const goldMat = new THREE.MeshStandardMaterial({
        map: v36.mottoChars,
        normalMap: (v36.mottoCharsNorm && !v36.mottoCharsNorm.isDataTexture) ? v36.mottoCharsNorm : null,
        normalScale: new THREE.Vector2(1.6, 1.6),
        transparent: true,
        alphaTest: 0.18,
        color: '#ffe89c',
        emissive: new THREE.Color('#ffb347'),
        emissiveIntensity: 0,
        emissiveMap: v36.mottoChars,
        metalness: 0.76,
        roughness: 0.24,
        envMapIntensity: 1.65,
      });
      env.registerLampMaterial(goldMat);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: v36.mottoChars,
        color: '#220b06',
        transparent: true,
        opacity: 0.68,
        alphaTest: 0.12,
        depthWrite: false,
      });

      const goldCalligraphyMesh = new THREE.Mesh(mergeGeometries(goldParts, false), goldMat);
      goldCalligraphyMesh.castShadow = true;
      const shadowCalligraphyMesh = new THREE.Mesh(mergeGeometries(shadowParts, false), shadowMat);
      shadowCalligraphyMesh.userData.viewRadius=105;
      g.add(shadowCalligraphyMesh, goldCalligraphyMesh);
    }

    const gardenStart=g.children.length;
    const fineWall=[crestDrum,crestBack,stepGridMesh];
    // 6. Four-Tier Concentric Elliptical Parterre (浅米白蘑菇石弧形矮墙 + 三层修剪绿篱台 + 顶层鲜红花带 + 黑色洗墙投光灯)
    const rusticCurbMat = v36.mottoCurb
      ? makeStoneMat(v36.mottoCurb, 9, 0.85, '#e8dfc9', 0.86, 1.35)
      : warmGranite;
    const trimmedHedgeMat = new THREE.MeshStandardMaterial({
      map: v36.mottoHedge ? cloneRepeatTex(v36.mottoHedge.map, 7, 2) : textures.grassPbr.map,
      normalMap: v36.mottoHedge ? cloneRepeatTex(v36.mottoHedge.normalMap, 7, 2) : textures.grassPbr.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      color: '#93aa34',
      roughness: 0.90,
      metalness: 0.0,
      envMapIntensity: 0.28,
    });
    const trimmedHedgeTopMat = new THREE.MeshStandardMaterial({
      map: v36.mottoHedge ? cloneRepeatTex(v36.mottoHedge.map, 6, 4) : textures.grassPbr.map,
      normalMap: v36.mottoHedge ? cloneRepeatTex(v36.mottoHedge.normalMap, 6, 4) : textures.grassPbr.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      color: '#a5bd3c',
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.30,
    });
    const crimsonFlowerMat = new THREE.MeshStandardMaterial({
      map: v36.mottoFlowers ? cloneRepeatTex(v36.mottoFlowers.map, 4, 2.5) : textures.grassPbr.map,
      normalMap: v36.mottoFlowers ? cloneRepeatTex(v36.mottoFlowers.normalMap, 4, 2.5) : null,
      normalScale: new THREE.Vector2(1.35, 1.35),
      color: '#e84338',
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.26,
    });

    const parterreZ = 1.05;
    // Tier 0: Pale warm-beige rusticated split-face stone retaining curb wall (elliptical rx=7.85m, rz=4.35m)
    const curbTier = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.02, 0.44, 44), rusticCurbMat);
    curbTier.scale.set(7.85, 1, 4.35);
    curbTier.position.set(0, 0.22, parterreZ);
    curbTier.castShadow = true;
    curbTier.receiveShadow = true;
    const curbCoping = new THREE.Mesh(new THREE.CylinderGeometry(1.012, 1.012, 0.06, 44), rusticCurbMat);
    curbCoping.scale.set(7.88, 1, 4.38);
    curbCoping.position.set(0, 0.45, parterreZ);
    curbCoping.receiveShadow = true;
    g.add(curbTier, curbCoping);

    const ringFinish=trimmedHedgeTopMat.clone();
    ringFinish.vertexColors=true;
    // Tiers 1, 2, 3: Concentric stepped trimmed boxwood hedge rings
    for (const [rx, rz, y0, th] of [
      [7.55, 4.10, 0.46, 0.42],
      [5.75, 3.12, 0.88, 0.38],
      [4.28, 2.24, 1.26, 0.34],
    ]) {
      const hRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.985, 1.0, th, 40),
        [trimmedHedgeMat, trimmedHedgeTopMat, trimmedHedgeMat],
      );
      hRing.scale.set(rx, 1, rz);
      hRing.position.set(0, y0 + th * 0.5, parterreZ - (7.55 - rx) * 0.08);
      hRing.castShadow = true;
      hRing.receiveShadow = true;
      // 低档将三面材质改为同一纹理，用顶点色区分剪口和背光面，可与同材质构件合批。
      if(isLow){
        const attr=hRing.geometry.attributes.normal,tones=[];
        for(let k=0;k<attr.count;k++){
          const f=attr.getY(k)>.6?1.08:.72;
          tones.push(f,f,f*.94);
        }
        hRing.geometry.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
        hRing.material=ringFinish;
      }
      g.add(hRing);
    }

    // Subtle dark central pruning groove dividing the hedge tiers at x=0 (seen in zoomed 360° reference!)
    const hedgeCreaseMat = new THREE.MeshStandardMaterial({ color: '#243a10', roughness: 0.96 });
    const crease = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.12, 4.25), hedgeCreaseMat);
    crease.position.set(0, 1.04, parterreZ + 1.05);
    g.add(crease);

    // Tier 4: Lush Crimson-Red Loropetalum & Salvia Floral Crown kissing beneath the NCU Crest!
    const flowerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.0, 0.32, 36), crimsonFlowerMat);
    flowerBase.scale.set(3.45, 1, 1.58);
    flowerBase.position.set(0, 1.74, parterreZ - 0.25);
    flowerBase.castShadow = true;
    flowerBase.receiveShadow = true;
    g.add(flowerBase);

    const tuftParts = [];
    for (let k = 0; k < 15; k++) {
      const t = k / 14 - 0.5; // -0.5..+0.5 across floral arc
      const ang = t * Math.PI * 0.92;
      const fx = Math.sin(ang) * 3.05;
      const fz = (parterreZ - 0.25) + Math.cos(ang) * 1.15 * 0.72;
      const dome = new THREE.DodecahedronGeometry(0.42 + (k % 3) * 0.06, 1);
      dome.scale(1.35, 0.56, 1.05);
      dome.translate(fx, 1.90 + ((k + 1) % 2) * 0.04, fz);
      tuftParts.push(dome.toNonIndexed());
    }
    const floralCrown = new THREE.Mesh(mergeGeometries(tuftParts, false), crimsonFlowerMat);
    floralCrown.castShadow = true;
    floralCrown.receiveShadow = true;
    g.add(floralCrown);
    gardenFringe(g,parterreZ,isLow);

    // 04:56 花坛外围浅色径向分格，贴地收边。
    for(let i=-5;i<=5;i++){
      const angle=i*.24, x=8.85*Math.sin(angle), z=parterreZ+5.42*Math.cos(angle);
      const y=terrain.getWalkHeight(lm.x+x,lm.z+z)-gy;
      const trim=addBuildingBox(g,paleGranite,x,y+.006,z,.17,.012,2.15);
      trim.rotation.y=angle;
    }
    // 04:56 草坪内缘是浅色环形分带，沿现有花坛外轮廓铺设。
    for(let i=-12;i<=12;i++){
      const a=i*.108,x=9.64*Math.sin(a),z=parterreZ+6.18*Math.cos(a);
      const y=terrain.getWalkHeight(lm.x+x,lm.z+z)-gy;
      const edge=addBuildingBox(g,paleGranite,x,y+.008,z,.108*Math.hypot(9.64*Math.cos(a),6.18*Math.sin(a))+.01,.014,.095);
      edge.rotation.y=Math.atan2(6.18*Math.sin(a),9.64*Math.cos(a));
    }
    // Solid collider covering the raised elliptical parterre so player walks cleanly around the stone curb
    for (const [pxCol, pzCol, hwCol, hdCol] of [
      [0, 2.5, 5.4, 2.7], [-5.2, 1.8, 2.5, 2.0], [5.2, 1.8, 2.5, 2.0],
    ]) {
      physics.addBox(lm.x + pxCol, gy + 1.0, lm.z + pzCol, hwCol, 1.0, hdCol, 0, 'exterior');
    }

    // 7. Continuous Low Trimmed Hedge Skirt + Sculpted Spherical Topiary Bushes (海桐球) along Left & Right Wings!
    for (const [wx, wLen] of [[-17.6, 20.6], [17.0, 19.6]]) {
      const skirt = new THREE.Mesh(
        createBeveledBoxGeometry(wLen, 0.56, 1.32, 0.08, { uTile: 7.0, vTile: 1.2 }),
        trimmedHedgeMat,
      );
      skirt.position.set(wx, 0.28, 1.18);
      skirt.castShadow = true;
      skirt.receiveShadow = true;
      g.add(skirt);
    }
    // Round pruned green ball shrubs & small conical evergreens nestled along the wall base (exact match to NCU 360°!)
    const ballParts = [];
    for (const [bx, bz, br] of [
      [-9.35, 2.05, 0.48], [-8.15, 2.15, 0.44], [-15.8, 2.05, 0.46],
      [8.25, 2.12, 0.44], [9.45, 2.02, 0.46], [15.4, 1.95, 0.42],
    ]) {
      const sp = new THREE.DodecahedronGeometry(br, 2);
      sp.scale(1.12, 0.88, 1.12);
      sp.translate(bx, br * 0.82, bz);
      ballParts.push(sp.toNonIndexed());
    }
    const topiaryBalls = new THREE.Mesh(mergeGeometries(ballParts, false), trimmedHedgeTopMat);
    topiaryBalls.castShadow = true;
    topiaryBalls.receiveShadow = true;
    g.add(topiaryBalls);

    // Matte-black outdoor architectural floodlight pods perched on hedge tiers & base skirt (warm gold wall-wash at night!)
    const floodBodyMat = new THREE.MeshStandardMaterial({ color: '#1b1f22', metalness: 0.65, roughness: 0.40 });
    const wallWarmGlow = new THREE.MeshStandardMaterial({
      color: '#ffcf7d', emissive: new THREE.Color('#ff9d38'), emissiveIntensity: 0.38, roughness: 0.2,
    });
    env.registerLampMaterial(wallWarmGlow);
    for (const [fx, fy, fz] of [
      [-13.5, 0.62, 1.45], [-8.8, 0.62, 1.45],
      [-3.8, 1.32, 2.65], [-1.5, 1.66, 1.85], [1.5, 1.66, 1.85], [3.8, 1.32, 2.65],
      [8.5, 0.62, 1.45], [12.4, 0.62, 1.45],
    ]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.22), floodBodyMat);
      pod.position.set(fx, fy, fz);
      pod.rotation.x = 0.48;
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.13), wallWarmGlow);
      lens.position.set(fx, fy + 0.05, fz - 0.11);
      lens.rotation.y = Math.PI;
      lens.rotation.x = -0.48;
      g.add(pod, lens);
    }

    if(isLow){
      // 超过 125 米时保留墙身、校徽、字体、林冠与最低层绿篱。
      const trim=new THREE.Group();
      trim.userData.batchBoundary=true;trim.userData.viewRadius=125;
      const details=g.children.slice(gardenStart);
      trim.add(...fineWall);
      for(const mesh of details){
        if(mesh.material===ringFinish||mesh===flowerBase)continue;
        trim.add(mesh);
      }
      g.add(trim);
    }

    // 8. Dense Shoulder-to-Shoulder Columnar Pencil Cypress Phalanx + Wooded Green Hillside Berm Backdrop!
    // Gentle wooded earth berm rising behind the wall (`lz = -9.5m`) so background trees tower naturally like NCU's real wooded hill!
    const hillBerm = new THREE.Mesh(new THREE.CylinderGeometry(24, 32, 3.8, 24), lawnTurfMat);
    hillBerm.scale.set(1.05, 1.0, 0.36);
    hillBerm.position.set(-1.5, 1.65, -9.8);
    hillBerm.receiveShadow = true;
    g.add(hillBerm);

    const cypressTex = (textures.v33?.cypressSpray && !textures.v33.cypressSpray.isDataTexture)
      ? textures.v33.cypressSpray
      : makeCypressSprayTexture();
    const cypressFoliageMat = new THREE.MeshStandardMaterial({
      map: cypressTex,
      color: '#c8d6a8',
      alphaTest: 0.36,
      alphaToCoverage: true,
      side: THREE.DoubleSide,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.16,
    });

    const cypressCards = [];
    const cypressCount = isLow ? 22 : 42;
    for (let idx = 0; idx < cypressCount; idx++) {
      const t = idx / (cypressCount - 1);
      const cx = -25.5 + t * 50.0+.39*Math.sin(idx*2.61);
      const rowOff = (idx % 2) * .91+.28*Math.cos(idx*4.7);
      const cz = -1.35 - rowOff;
      const crestH = wallCrestAt(cx);
      const ch = Math.max(3.6, crestH + 2.35 + ((idx * 37) % 11) * .14+.74*Math.sin(idx*.86));
      const cw = 2.45 + ((idx * 17) % 5) * 0.14;
      for (let k = 0; k < (isLow ? 2 : 3); k++) {
        const rot = (k / (isLow ? 2 : 3)) * Math.PI + idx * 0.43;
        const card = new THREE.PlaneGeometry(cw, ch);
        card.rotateY(rot);
        card.translate(cx, ch * 0.48 + 0.15, cz);
        cypressCards.push(card);
      }
    }
    const cypressPhalanx = new THREE.Mesh(mergeGeometries(cypressCards, false), cypressFoliageMat);
    cypressPhalanx.castShadow = !isLow;
    cypressPhalanx.receiveShadow = true;
    g.add(cypressPhalanx);

    // Upper hillside forest canopy ridge using Nano Banana Camphor Tree Impostors (`lz = -7.5..-13.5m`)!
    if (textures.v33?.impostorCamphor && !textures.v33.impostorCamphor.isDataTexture) {
      const hillForestMat = new THREE.MeshStandardMaterial({
        map: textures.v33.impostorCamphor,
        color: '#dbe2b8',
        alphaTest: 0.38,
        alphaToCoverage: true,
        side: THREE.DoubleSide,
        roughness: 0.93,
        metalness: 0.0,
        envMapIntensity: 0.18,
      });
      const forestCards = [];
      for (let fx = -26; fx <= 22; fx += (isLow ? 6.0 : 3.8)) {
        const fh = 8.84 + (Math.abs(fx * 1.9) % 2.6)+1.36*Math.cos(fx*.23);
        const fw = fh * 0.96;
        const fz = -6.8 - ((Math.abs(Math.round(fx)) % 3) * 2.1);
        const fy = 2.2 + (fx < 4 ? 1.15 : 0.45);
        for (const ry of [-0.22, 0.34]) {
          const fc = new THREE.PlaneGeometry(fw, fh);
          fc.rotateY(ry);
          fc.translate(fx, fy + fh * 0.44, fz);
          forestCards.push(fc);
        }
      }
      const hillForestMesh = new THREE.Mesh(mergeGeometries(forestCards, false), hillForestMat);
      hillForestMesh.receiveShadow = true;
      g.add(hillForestMesh);
    }

    registerTrim(lm,g,modelManager?.loader,isLow,inserts,insertLoads);
    root.add(g);
  }

  // ---------------------------------------------------------
  // 3. 前湖校区图书馆（21 层纯净白色石材 + 3D 室内视差蓝灰玻璃幕墙 + 世纪广场入口铺装）
  // ---------------------------------------------------------
  if (byId.library) {
    const lm = byId.library;
    const g = new THREE.Group();
    const gy = terrain.getHeight(lm.x, lm.z);
    g.position.set(lm.x, gy, lm.z);
    g.rotation.y = Math.PI / 2;
    g.userData.batchBoundary = true;
    g.userData.cullDist = isLow ? 780 : 1200;
    g.userData.cullCenter = [lm.x, lm.z];

    // Plaza and entrance paving always persist even when user drops a custom library.glb!
    const libPlazaMat = applyGroundMacroShader(
      makeStoneMat(plazaPbr, 26, 34, '#f3f1ee', 0.76, 0.53),
      { pavingCells:6, macroScale: 0.044, colorStrength: 0.16, roughMin: 0.40, roughMax: 0.84, puddleStrength: 0.76, puddleScale: 0.052 },
    );
    const libPlaza = new THREE.Mesh(new THREE.BoxGeometry(74, 1.4, 108), libPlazaMat);
    libPlaza.position.set(0, -0.45, 66); libPlaza.receiveShadow = true;
    g.add(libPlaza);
    addLocalDeck(lm, gy, Math.PI / 2, 0, 66, 74, 108, 0.25);

    // 门前石铺面的分区拼缝，保留正中主通行带。
    for(const side of [-1,1]){
      for(let i=0;i<21;i++){
        addBuildingBox(g,darkGranite,side*16,.252,25+4*i,15.8,.005,.021);
      }
      addBuildingBox(g,darkGranite,side*8,.252,65,.13,.005,82);
    }
    // Low granite planter beds flanking Century Plaza filled with real photo-scanned 3D shrubs & ferns (ZERO boxy green bricks!)
    for (const sx of [-26, 26]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.44, 70), paleGranite);
      curb.position.set(sx, 0.38, 66); curb.receiveShadow = true; curb.castShadow = true;
      const soil = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.46, 68.5),
        new THREE.MeshStandardMaterial({ map: textures.barkPbr.map, color: '#3b3024', roughness: 0.96 }),
      );
      soil.position.set(sx, 0.40, 66); soil.receiveShadow = true;
      g.add(curb, soil);
      if (!isLow) {
        for (let pz = 34; pz <= 98; pz += 3.4) {
          const key = (Math.round(pz) % 3 === 0 && propLib?.has('fern'))
            ? 'fern'
            : (Math.round(pz) % 2 === 0 && propLib?.has('shrub_wide'))
              ? 'shrub_wide'
              : (propLib?.has('shrub_tall') ? 'shrub_tall' : null);
          if (key) {
            const pl = propLib.cloneProp(key, {
              x: sx + ((pz % 2) - 0.5) * 0.4,
              y: 0.62,
              z: pz,
              rotY: pz * 1.37 + sx,
              scale: key === 'fern' ? 1.15 : 1.05 + ((pz * 0.31) % 0.3),
            });
            if (pl) g.add(pl);
          }
        }
      } else {
        const hedgeLow = new THREE.Mesh(
          new THREE.BoxGeometry(2.4, 0.72, 68.0),
          new THREE.MeshStandardMaterial({ map: textures.grassPbr.map, color: '#2b5222', roughness: 0.90 }),
        );
        hedgeLow.position.set(sx, 0.84, 66);
        g.add(hedgeLow);
      }
    }

    // 乔木与原有绿篱共用两条连续树池及其碰撞体。
    plantLibraryCourt(g, textures, isLow);
    // 图书馆入口前为连续石铺面，保留台阶和两侧绿化。
    // Photo-faithful Nanchang University Qianhu Library (strictly matching ref/ncu_library.jpg!):
    // Pure snow-white minimalist horizontal reading colonnade + 21-story asymmetric snow-white/sapphire tower + hollow sky-window frame!
    const libFallback = new THREE.Group();
    g.add(libFallback);
    // 精建只替换静态结构。题字、门扇、夜景、梯廊与物理台面独立常驻。
    const shell = new THREE.Group();
    libFallback.add(shell);

    const libCladSrc = clonePbrSet(v31.gateLimestone || {
      map: surfaces.whiteRender || textures.whiteGateStone,
      normalMap: textures.archStone.normalMap,
      roughnessMap: textures.archStone.roughnessMap,
    }, 2.4, 2.4);
    const pureWhiteLib = applyArchitecturalGIShader(
      new THREE.MeshStandardMaterial({
        map: libCladSrc.map,
        normalMap: libCladSrc.normalMap,
        normalScale: new THREE.Vector2(0.72, 0.72),
        roughnessMap: libCladSrc.roughnessMap,
        color: '#fcfbf8',
        roughness: 0.76,
        metalness: 0.03,
        envMapIntensity: 1.12,
      }),
      { baseY: 2.35, aoHeight: 3.2, aoDarken: 0.24, underDarken: 0.42, fresnelBoost: 0.07 },
    );
    // 按实际窗格分配夜间亮灯，避免每扇小窗重复整栋楼的夜景。
    function readingLights(columns,rows,seed){
      const canvas=document.createElement('canvas');
      canvas.width=columns*32;
      canvas.height=rows*32;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#000';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const r=seed/4294967296;
        if(r<.26+.17*(1+Math.cos(row*1.5)))continue;
        const x=col*32,y=row*32;
        const light=ctx.createLinearGradient(0,y,0,y+32);
        light.addColorStop(0,r>.75?'#c2d8e8':'#ffdca8');
        light.addColorStop(1,r>.75?'#4d637a':'#73513a');
        ctx.fillStyle=light;
        ctx.fillRect(x+2,y+5,28,22);
        ctx.fillStyle='rgba(11,19,27,.58)';
        ctx.fillRect(x+15,y+5,1,22);
        ctx.fillRect(x+2,y+10,28,1);
      }
      const tex=new THREE.CanvasTexture(canvas);
      tex.colorSpace=THREE.SRGBColorSpace;
      return tex;
    }
    const towerGlass = new THREE.MeshStandardMaterial({
      map:lakeWindows().map,color:'#99a4aa',roughness:.22,metalness:.18,envMapIntensity:.54
    });
    architecturalGlass(towerGlass,env,false,true);
    towerGlass.emissive.set('#ffd282');
    towerGlass.emissiveMap = readingLights(6,20,212109);
    env.registerBuildingMaterial(towerGlass);
    const podiumGlass = new THREE.MeshStandardMaterial({color:'#30434e'});
    architecturalGlass(podiumGlass,env,false,true);
    podiumGlass.roughness = 0.16;
    podiumGlass.metalness = 0.18;
    podiumGlass.emissive.set('#ffd282');
    podiumGlass.emissiveMap = readingLights(24,3,13511);
    env.registerBuildingMaterial(podiumGlass);
    podiumGlass.envMapIntensity = .63;

    // Wide pure snow-white 3-story horizontal minimalist reading wings (recessed dark ribbon glass behind proud white floor slabs & white bays!)
    const podiumCore = new THREE.Mesh(new THREE.BoxGeometry(82, 12.6, 31.6), podiumGlass);
    podiumCore.position.set(-14, 6.4, -2); podiumCore.castShadow = true; podiumCore.receiveShadow = true;
    const podiumRoof = new THREE.Mesh(createBeveledBoxGeometry(85, 1.35, 36.4, 0.08, { uTile: 12.0, vTile: 4.0 }), pureWhiteLib);
    podiumRoof.position.set(-14, 13.3, -2); podiumRoof.castShadow = true; podiumRoof.receiveShadow = true;
    const podiumBasePlinth = new THREE.Mesh(createBeveledBoxGeometry(84, 0.85, 36.0, 0.06, { uTile: 10.0, vTile: 4.0 }), paleGranite);
    podiumBasePlinth.position.set(-14, 0.42, -2); podiumBasePlinth.receiveShadow = true;
    shell.add(podiumCore, podiumRoof, podiumBasePlinth);
    // 04:42 背面白墙压住玻璃裙房，右侧阅览翼保留通透的柱网。
    // 在原有碰撞范围内收口，不外推西侧独立楼栋的边界。
    for(let i=0;i<5;i++){
      const x=26-10*i;
      if(i<4){
        const mid=x-5;
        for(let floor=0;floor<3;floor++){
          const y=2.34+floor*4.4;
          for(const sign of [-1,1])
            addBuildingBox(libFallback,pureWhiteLib,mid,y+sign*1.17,-19.54,8.57,1.21,.76,true);
          addBuildingBox(libFallback,podiumGlass,mid,y,-19.42,8.53,1.2,.23);
          for(let j=-2;j<=2;j++)
            addBuildingBox(libFallback,brushedSteel,mid+j*1.42,y,-19.59,.065,1.18,.13);
        }
      }
      addBuildingBox(libFallback,pureWhiteLib,x,14.83,-18.9,.69,2.24,.84,true);
    }
    // Bold pure-white cantilevered horizontal floor ribbons & crisp minimalist white bay piers (matching ref/ncu_library.jpg!)
    for (let fl = 1; fl <= 2; fl++) {
      for(const {x,y,z,w,d} of readingSlabs(fl)){
        const slab=new THREE.Mesh(createBeveledBoxGeometry(w,1.05,d,.06,{uTile:15,vTile:10}),pureWhiteLib);
        slab.position.set(x,y,z);
        slab.castShadow=slab.receiveShadow=true;
        shell.add(slab);
      }
    }
    for (let bx = -54; bx <= 26; bx += 10) {
      const wPierF = new THREE.Mesh(createBeveledBoxGeometry(1.45, 13.4, 1.4, 0.07, { uTile: 4.0, vTile: 6.0 }), pureWhiteLib);
      wPierF.position.set(bx, 6.8, 15.2); wPierF.castShadow = true; wPierF.receiveShadow = true;
      const wPierB = wPierF.clone(); wPierB.position.z = -19.2;
      if(Math.abs(bx)<7){
        wPierF.position.x=Math.sign(bx)*7.11;
      }
      shell.add(wPierF, wPierB);
    }
    // Exact world-aligned colliders for Library podium (rotated 90°!), 4 portico columns and side hedges!
    physics.addBox(lm.x - 2.5, gy + 7, lm.z + 14, 17.9, 7, 42.5, 0, 'exterior');

    for (const sx of [-26, 26]) {
      physics.addBox(lm.x + 66, gy + 0.8, lm.z - sx, 35, 0.85, 1.8, 0, 'exterior');
    }
    for (const cx of [-9.5, -4.2, 4.2, 9.5]) {
      physics.addBox(lm.x + 22.4, gy + 5.5, lm.z - cx, 0.72, 5.5, 0.72, 0, 'exterior');
    }

    // Towering 21-story asymmetric main tower: sleek full-height sapphire curtain glass on left + pure snow-white architectural slab on right!
    const towerGlassHalf = new THREE.Mesh(new THREE.BoxGeometry(19, 68, 30), towerGlass);
    towerGlassHalf.position.set(-7.5, 34.5, -2); towerGlassHalf.castShadow = true; towerGlassHalf.receiveShadow = true;
    // Four volumes frame the open crown aperture.
    for (const [width, height, x, y] of [
      [16, 52.4, 8.5, 26.2], [16, 8.8, 8.5, 67.6],
      [4.1+galleryOffset, 10.8, 2.55+galleryOffset/2, 57.8], [5.7-galleryOffset, 10.8, 13.65+galleryOffset/2, 57.8],
    ]) {
      const panel = new THREE.Mesh(createBeveledBoxGeometry(width, height, 32, 0.06, { uTile: 15, vTile: 15 }), pureWhiteLib);
      panel.position.set(x, y, -2);
      panel.castShadow = panel.receiveShadow = true;
      shell.add(panel);
    }
    // Vertical recessed window slot + iconic 6x7 deeply recessed square punched window grid & sky-cutout diagonal gallery stair (matching NCU 360° Library!)
    const ribbonGlass=new THREE.MeshStandardMaterial({
      color:'#213c53',metalness:.49,roughness:.22,envMapIntensity:1.32,
    });
    const vertSlot = new THREE.Mesh(new THREE.BoxGeometry(2.34,56.45,.46),ribbonGlass);
    vertSlot.receiveShadow=true;
    vertSlot.position.set(12.32,42.21,14.61);
    {
      const punchFrameGeos = [];
      const punchGlassGeos = [];
      for(const [index,{x,y}] of readingWindows.entries()){
        const frame=new THREE.BoxGeometry(1.08,1.85,.29).toNonIndexed();
        frame.translate(x,y,14.03);
        punchFrameGeos.push(frame);
        const pane=new THREE.BoxGeometry(.91,1.62,.12).toNonIndexed();
        const uv=pane.attributes.uv;
        for(let k=0;k<uv.count;k++){
          uv.setXY(k,(index%6+uv.getX(k))/6,(Math.floor(index/6)+uv.getY(k))/20);
        }
        pane.translate(x,y,14.195);
        punchGlassGeos.push(pane);
      }
      libFallback.add(
        new THREE.Mesh(mergeGeometries(punchFrameGeos, false), portalFrameMat),
        new THREE.Mesh(mergeGeometries(punchGlassGeos, false), towerGlass),
      );
      // Visible diagonal steel architectural stair & landing inside the upper sky-cutout gallery (y = 52.4..63.2)!
      const skyStair = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.36, 2.2), pureWhiteLib);
      skyStair.position.set(7.9, 57.6, 2.0);
      skyStair.rotation.z = 0.56;
      const skyRail = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.05, 0.12), portalFrameMat);
      skyRail.position.set(7.9, 58.3, 3.05);
      skyRail.rotation.z = 0.56;
      const gallery=new THREE.Group();
      gallery.position.x=galleryOffset;
      gallery.add(skyStair, skyRail);
      libFallback.add(gallery);
      detail(lm,gallery,'library-gallery',pureWhiteLib,portalFrameMat,skyStair,skyRail);
    }
    // Deep reveals and rain ledges, one batched material for both sides.
    for(const {x,y} of readingWindows){
      addBuildingBox(libFallback,pureWhiteLib,x,y-.97,14.25,1.22,.13,.58,true);
      addBuildingBox(libFallback,pureWhiteLib,x,y+.95,14.23,1.22,.1,.54,true);
    }
    const towerFrameTop = new THREE.Mesh(new THREE.BoxGeometry(37.0, 2.6, 33.6), pureWhiteLib);
    towerFrameTop.position.set(0.5, 71.8, -2); towerFrameTop.castShadow = true;
    const towerFrameSide = new THREE.Mesh(new THREE.BoxGeometry(2.4, 69.2, 33.6), pureWhiteLib);
    towerFrameSide.position.set(-17.4, 34.5, -2); towerFrameSide.castShadow = true;
    // Sleek dark-bronze vertical curtain-wall mullions on the glass tower + white rooftop crown & red aviation beacon!
    const libMullionMat = new THREE.MeshStandardMaterial({ color: '#26303d', metalness: 0.65, roughness: 0.32 });
    for (let mx = -15.5; mx <= 0.5; mx += 3.2) {
      const finF = new THREE.Mesh(new THREE.BoxGeometry(0.24, 68, 0.42), libMullionMat);
      finF.position.set(mx, 34.5, 13.1);
      const finB = finF.clone(); finB.position.z = -17.1;
      libFallback.add(finF, finB);
    }
    // 从广场斜看时保持顶框、外侧白柱和暗窗之间的层次。压顶和窗洞收边尺寸估算。
    for(const side of [-1,1]){
      const z=side>0?14.14:-18.14;
      addBuildingBox(libFallback,libMullionMat,7.7+galleryOffset,63.04,z,6.2,.32,.34);
      addBuildingBox(libFallback,pureWhiteLib,7.7+galleryOffset,52.47,z,6.8,.19,.52,true);
      addBuildingBox(libFallback,libMullionMat,-7.5,68.47,side>0?13.33:-17.33,18.3,.26,.46);
      addBuildingBox(libFallback,pureWhiteLib,.64,41,z,1.12,58,.55,true);
      addBuildingBox(libFallback,libMullionMat,.02,41,z-.24*side,.18,58,.25);
    }
    addBuildingBox(libFallback,libMullionMat,.5,73.16,-2,37.14,.12,33.72);
    const libPenthouse = new THREE.Mesh(new THREE.BoxGeometry(18, 4.5, 16), pureWhiteLib);
    libPenthouse.position.set(2, 74.8, -2);
    // 04:42 屋面轮廓、设备层压顶与两侧细竖构件。留在已有屋顶投影内。
    addBuildingBox(libFallback,pureWhiteLib,2,77.16,-2,18.42,.24,16.42,true);
    for(const x of [-4.8,7.7]){
      addBuildingBox(libFallback,libMullionMat,x,78.29,-5.3,.075,2.08,.075);
      addBuildingBox(libFallback,pureWhiteLib,x,77.44,-5.3,.42,.36,.42);
    }
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.8 }),
    );
    beacon.position.set(10, 77.5, -2);
    // 21F Library Iconic Night Architectural Crown LED Contour Strips & Warm Additive Colonnade Uplight Washes (v28.1!)
    const warmGlowTex = (() => {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const ctx = c.getContext('2d');
      const g2 = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      g2.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      g2.addColorStop(0.45, 'rgba(255, 240, 200, 0.42)');
      g2.addColorStop(1, 'rgba(255, 220, 150, 0.0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    for (let level = 4; level < 20; level++) {
      addBuildingBox(libFallback, libMullionMat, -7.7, level * 3.4, 13.08, 16.8, 0.115, 0.22);
    }
    const libCrownLed = new THREE.MeshStandardMaterial({
      color: '#fff4d6', emissive: '#ffbe62', emissiveIntensity: 0, roughness: 0.25,
    });
    env.registerLampMaterial(libCrownLed);
    const crownStripT = new THREE.Mesh(new THREE.BoxGeometry(36.8, 0.52, 0.42), libCrownLed);
    crownStripT.position.set(0.5, 71.8, 15.05);
    const crownStripM = new THREE.Mesh(new THREE.BoxGeometry(44.2, 0.34, 0.38), libCrownLed);
    crownStripM.position.set(0, 14.3, 15.65);
    const uplightMat = new THREE.MeshBasicMaterial({
      map: warmGlowTex, color: '#ffca72', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    env.registerLampPoolMaterial(uplightMat);
    for (const ux of [-9.5, -4.2, 4.2, 9.5]) {
      const wash = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 8.8), uplightMat);
      wash.position.set(ux, 5.4, 23.25);
      wash.userData.noBatch = true;
      wash.userData.cullDist = 300;
      wash.userData.cullCenter = [lm.x, lm.z];
      libFallback.add(wash);
    }
    // 只照亮实体台阶和铺地，渐变止于踏步边，避免发光面悬空。
    for(const x of [-4.2,4.2]){
      for(let st=0;st<=4;st++){
        const light=new THREE.Mesh(new THREE.PlaneGeometry(8,1.07),uplightMat);
        light.rotation.x=-Math.PI/2;
        light.position.set(x,.369+st*.28,23.89-st*1.1);
        libFallback.add(light);
      }
      const apronLight=new THREE.Mesh(new THREE.PlaneGeometry(14,11),uplightMat);
      apronLight.rotation.x=-Math.PI/2;
      apronLight.position.set(x,.259,26);
      libFallback.add(apronLight);
    }
    const towerWash = new THREE.Mesh(new THREE.PlaneGeometry(20, 48), uplightMat);
    towerWash.position.set(10.5, 44, 14.6);
    towerWash.userData.noBatch = true;
    towerWash.userData.cullDist = 380;
    towerWash.userData.cullCenter = [lm.x, lm.z];
    shell.add(towerGlassHalf, towerFrameTop, towerFrameSide, libPenthouse);
    libFallback.add(vertSlot, beacon, crownStripT, crownStripM, towerWash);

    // Signature vertical gold "图 书 馆" calligraphy + authentic vermilion Fan Zeng artist seal stamp!
    const vCanvas = document.createElement('canvas');
    vCanvas.width = 512; vCanvas.height = 1024;
    const vctx = vCanvas.getContext('2d');
    vctx.textAlign = 'center'; vctx.textBaseline = 'middle';
    vctx.shadowColor = 'rgba(28, 20, 6, 0.45)';
    vctx.shadowBlur = 6; vctx.shadowOffsetX = 2; vctx.shadowOffsetY = 3;
    vctx.fillStyle = '#d2a234';
    vctx.font = '800 146px "STKaiti", "KaiTi", "Songti SC", serif';
    ['图', '书', '馆'].forEach((ch, idx) => vctx.fillText(ch, 128, 168 + idx * 262));
    // Vermilion square artist seal stamp beneath "馆"
    vctx.shadowBlur = 0;
    vctx.fillStyle = '#b91c1c';
    vctx.fillRect(96, 846, 64, 64);
    vctx.strokeStyle = '#f8fafc'; vctx.lineWidth = 3;
    vctx.strokeRect(102, 852, 52, 52);
    vctx.fillStyle = '#fef2f2';
    vctx.font = '700 22px "STKaiti", serif';
    vctx.fillText('范曾', 128, 878);
    libFallback.add(libraryInscription(vCanvas, plaqueX));
    buildEastEntrance(libFallback, addBuildingBox, {
      stone:pureWhiteLib, metal:libMullionMat, steel:brushedSteel, glass:ribbonGlass, glow:entryGlow,
    }, isLow);

    for (let st = 0; st < 5; st++) {
      const stepD = 10.5 - st * 1.1;
      const stepZ = 19.2 - st * 0.55;
      const step = new THREE.Mesh(new THREE.BoxGeometry(26, 0.36, stepD), paleGranite);
      step.position.set(0, 0.18 + st * 0.28, stepZ);
      step.receiveShadow = true; step.castShadow = true;
      // Subtle dark anti-slip granite nosing + recessed riser shadow reveal on every step!
      const nosing = new THREE.Mesh(new THREE.BoxGeometry(26.04, 0.05, 0.14), darkGranite);
      nosing.position.set(0, 0.35 + st * 0.28, stepZ + stepD * 0.5 - 0.04);
      shell.add(step, nosing);
      // Register exact walkable granite stair top (0.36 -> 1.48m) so player NEVER sinks into Library entrance steps!
      addLocalDeck(lm, gy, Math.PI / 2, 0, stepZ, 26, stepD, 0.36 + st * 0.28);
    }
    // Linear stainless drainage trench grate & subtle tactile blind-paving strip along Century Plaza!
    const drainGrateMat = new THREE.MeshStandardMaterial({ color: '#47505a', metalness: 0.78, roughness: 0.36 });
    const tactileMat = new THREE.MeshStandardMaterial({ color: '#c4b898', roughness: 0.84 });
    const libDrain = new THREE.Mesh(new THREE.BoxGeometry(34, 0.03, 0.32), drainGrateMat);
    libDrain.position.set(0, 0.26, 25.4); libDrain.receiveShadow = true;
    const libTactile = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.025, 62), tactileMat);
    libTactile.position.set(19.5, 0.26, 56); libTactile.receiveShadow = true;
    libFallback.add(libDrain, libTactile);

    const canopy = new THREE.Mesh(createBeveledBoxGeometry(25, 1.35, 8.8, 0.08, { uTile: 8.0, vTile: 4.0 }), pureWhiteLib);
    canopy.position.set(0, 10.6, 19.5); canopy.castShadow = true; canopy.receiveShadow = true;
    const canopySoffit = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.14, 8.2), new THREE.MeshStandardMaterial({ color: '#2b313a', roughness: 0.9 }));
    canopySoffit.position.set(0, 9.88, 19.5);
    // Cantilevered dark-metal & tinted-glass trapezoidal entrance rain canopy + white sloped stair cheek walls (matching NCU 360° Library!)
    const trapGlass = new THREE.Mesh(
      new THREE.BoxGeometry(17.34, 0.08, 7.05),
      new THREE.MeshStandardMaterial({ color: '#47687d', transparent: true, opacity: 0.62, roughness: 0.08, metalness: 0.35 }),
    );
    trapGlass.position.set(0,6.59,20.76);
    for (const sx of [-13.45, 13.45]) {
      const cheek = new THREE.Mesh(createBeveledBoxGeometry(0.85, 1.95, 9.8, 0.05, { uTile: 2.0, vTile: 3.0 }), pureWhiteLib);
      cheek.position.set(sx, 1.15, 19.4);
      cheek.rotation.x = 0.13;
      cheek.castShadow = true; cheek.receiveShadow = true;
      libFallback.add(cheek);
    }
    shell.add(canopy,canopySoffit);
    libFallback.add(trapGlass);
    const lakeGlass=new THREE.MeshStandardMaterial({...lakeWindows(),color:0x969797,metalness:.19,roughness:.21,
      envMapIntensity:.54,emissive:0xffffff});
    architecturalGlass(lakeGlass,env,false,true);
    architecturalGlass(ribbonGlass,env);
    env.registerBuildingMaterial(lakeGlass);
    buildTowerReturn((mat,x,y,z,w,h,d,shadow)=>{
      if(isLow&&z<-19){
        // 西墙窗格紧贴石材。低档只绘制朝外的表面，仍保留窗台与玻璃的深度差。
        const face=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
        face.rotation.y=Math.PI;
        face.position.set(x,y,z-d/2);
        face.receiveShadow=true;
        shell.add(face);
      }else addBuildingBox(shell,mat,x,y,z,w,h,d,shadow);
    },pureWhiteLib,libMullionMat,ribbonGlass,lakeGlass);
    buildLibraryEnvelope(libFallback,addBuildingBox,pureWhiteLib,libMullionMat,ribbonGlass,brushedSteel,entryGlow,lakeGlass);
    // Warm recessed portico ceiling downlights illuminating the monumental colonnade!
    const portDownMat = new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffcf7d', emissiveIntensity: 0.45, roughness: 0.2 });
    env.registerLampMaterial(portDownMat);
    for (let lx = -8; lx <= 8; lx += 4) {
      const dl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12), portDownMat);
      dl.position.set(lx, 9.79, 20.5);
      libFallback.add(dl);
    }
    // Sculpted monumental columns with stepped granite plinths, stone drum joints, capitals & concave ceiling AO collars!
    const colRevealMat = new THREE.MeshStandardMaterial({ color: '#5c626b', roughness: 0.85 });
    for (const cx of [-9.5, -4.2, 4.2, 9.5]) {
      // Grounded plinth extending solidly from y=0.36 step into y=1.72 capital base (ZERO floating column plinths!)
      const plinth = new THREE.Mesh(createBeveledBoxGeometry(1.72, 1.36, 1.72, 0.06, { uTile: 2.5, vTile: 2.5 }), darkGranite);
      plinth.position.set(cx, 1.04, 22.4); plinth.castShadow = true; plinth.receiveShadow = true;
      const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 0.26, 20), paleGranite);
      baseRing.position.set(cx, 1.85, 22.4);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 7.9, 20), pureWhiteLib);
      col.position.set(cx, 5.9, 22.4); col.castShadow = true; col.receiveShadow = true;
      const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.60, 0.34, 20), paleGranite);
      capital.position.set(cx, 9.65, 22.4);
      const capAbacus = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 1.56), darkGranite);
      capAbacus.position.set(cx, 9.84, 22.4);
      libFallback.add(plinth, baseRing, col, capital, capAbacus);
      for (const jy of [3.6, 5.8, 8.0]) {
        const jRing = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.60, 0.05, 20), colRevealMat);
        jRing.position.set(cx, jy, 22.4);
        libFallback.add(jRing);
      }
    }
    // Soft 4-edge-feathered Gaussian volumetric sunbeam glow (ZERO visible rectangle borders!)
    const beamC = document.createElement('canvas');
    beamC.width = 128; beamC.height = 256;
    const bctx = beamC.getContext('2d');
    const bg = bctx.createRadialGradient(64, 118, 6, 64, 128, 118);
    bg.addColorStop(0, 'rgba(255, 240, 200, 0.55)');
    bg.addColorStop(0.45, 'rgba(255, 232, 185, 0.18)');
    bg.addColorStop(1, 'rgba(255, 224, 170, 0.0)');
    bctx.fillStyle = bg;
    bctx.fillRect(0, 0, 128, 256);
    const beamTex = new THREE.CanvasTexture(beamC);
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex, color: '#ffe8b8', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    env.registerVolumetricBeam(beamMat);
    for (const bx of [-6.8, 0, 6.8]) {
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 11.4), beamMat);
      beam.position.set(bx, 5.4, 21.6);
      beam.rotation.set(0.14, 0.25, -0.26);
      beam.userData.noBatch = true;
      libFallback.add(beam);
    }

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(16.5, 4.0),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture('图 书 馆', { bg: 'transparent', fg: '#d4a635', w: 768, h: 200, fontSize: 132 }),
        transparent: true,
      }),
    );
    // 题字落在门廊实墙，不再悬在屋顶上方。
    sign.scale.set(.69,.46,1);
    addBuildingBox(libFallback,portalFrameMat,0,10.6,23.921,8.3,1.21,.056);
    sign.position.set(0,10.6,23.97);
    libFallback.add(sign);
    // Grand 4-bay 3D illuminated parallax Library vestibule (shows warm ceiling LEDs, reception desk, turnstiles & bookshelves!)
    addEntryPortal(libFallback,0,libraryEntrance.y,libraryEntrance.z,0,{
      variant:'library',width:libraryEntrance.width,height:libraryEntrance.height,bays:4
    });
    addLocalDeck(lm, gy, Math.PI / 2, 0, 15.65, 12.6, 2.2, 1.66);

    // 扶手的水平投影与立柱在同一条线上，沿台阶留出中间与两侧通道。
    for(const x of [-12.5,-5.8,5.8,12.5]){
      addLocalBoxCollider(lm,gy,Math.PI/2,x,1.39,20.9,.11,2.1,6.52);
    }

    // Library Hours Info Kiosk ("开馆时间 07:30-22:30") & twin ceremonial campus flagpoles flanking the approach to the library
    {
      const kPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.14), portalFrameMat);
      kPost.position.set(-14.2, 1.2, 26.8); kPost.castShadow = true;
      const kBoard = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.98, 0.10), portalFrameMat);
      kBoard.position.set(-14.2, 1.85, 26.8); kBoard.castShadow = true;
      const kFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.26, 0.86),
        new THREE.MeshStandardMaterial({
          map: makeSignTexture('前湖图书馆 · 入馆须知', { bg: '#0f172a', fg: '#fde68a', border: '#c99b2e', w: 512, h: 340, fontSize: 42, sub: '开放时间 07:30 – 22:30 · 请刷校园卡入馆', shadow: false }),
          roughness: 0.32,
        }),
      );
      kFace.position.set(-14.2, 1.85, 26.86);
      libFallback.add(kPost, kBoard, kFace);
      addLocalBoxCollider(lm, gy, Math.PI / 2, -14.2, 1.2, 26.8, 1.45, 2.2, 0.35);

      const libFlagTex = makeSignTexture('南 昌 大 学', { bg: '#1a3a6c', fg: '#fde68a', border: '#e0b74f', w: 512, h: 320, fontSize: 66, sub: 'NANCHANG UNIVERSITY', shadow: false });
      const libFlagMat = new THREE.MeshStandardMaterial({ map: libFlagTex, roughness: 0.55, side: THREE.DoubleSide });
      for (const fx of [-17.6, 17.6]) {
        const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, 0.52, 12), paleGranite);
        fBase.position.set(fx, 0.50, 52.0); fBase.castShadow = true; fBase.receiveShadow = true;
        const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 11.2, 10), brushedSteel);
        fPole.position.set(fx, 6.1, 52.0); fPole.castShadow = true;
        const fTip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), brushedGold);
        fTip.position.set(fx, 11.78, 52.0);
        const fBanner = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), libFlagMat);
        fBanner.position.set(fx + (fx > 0 ? -1.1 : 1.1), 10.6, 52.0);
        g.add(fBase, fPole, fTip, fBanner);
        addLocalBoxCollider(lm, gy, Math.PI / 2, fx, 1.0, 52.0, 1.35, 2.0, 1.35);
      }

      // Painted bicycle parking bays + stainless U-racks along outer Library plaza edges (ready for parked campus bikes!)
      const bayLineMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.72 });
      for (const bx of [-21.0, 21.0]) {
        const bayOutline = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 13.5), bayLineMat);
        bayOutline.rotation.x = -Math.PI / 2;
        bayOutline.position.set(bx, 0.275, 34.5);
        const bayInner = new THREE.Mesh(new THREE.PlaneGeometry(2.96, 13.26), libPlazaMat);
        bayInner.rotation.x = -Math.PI / 2;
        bayInner.position.set(bx, 0.278, 34.5);
        g.add(bayOutline, bayInner);
        for (let rz = 29.0; rz <= 40.0; rz += 2.2) {
          const rackBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 1.15), brushedSteel);
          rackBar.position.set(bx + Math.sign(bx) * 1.1, 0.58, rz);
          g.add(rackBar);
        }
      }
    }

    modelManager?.registerSlot('library', {
      anchor: g,
      fallbackGroup: shell,
      overlay: libFallback,
      finishes: {TowerPane:towerGlass,PodiumPane:podiumGlass,Curtain:lakeGlass,Glass:ribbonGlass,
        Ivory:pureWhiteLib,Granite:paleGranite},
      landmark: lm,
      defaultTarget: { targetHeight: 78, offsetZ: -1 },
    });
    registerTrim(lm,g,modelManager?.loader,isLow,inserts,insertLoads);
    root.add(g);
  }

  // ---------------------------------------------------------
  // 4. 正气广场（92m 圆形下沉花岗岩广场 + 贝莲喷泉 + 双金龙“中华正气龙”腾飞雕塑）
  // ---------------------------------------------------------
  if (byId.zhengqi_plaza) {
    const lm = byId.zhengqi_plaza;
    const g = new THREE.Group();
    const centerY = terrain.getHeight(lm.x, lm.z);
    g.position.set(lm.x, centerY, lm.z);
    g.userData.batchBoundary = true;
    g.userData.cullDist = isLow ? 360 : 520;
    g.userData.cullCenter = [lm.x, lm.z];

    // Live crescent mirror-water basin reflecting the Twin Golden Dragons, burgundy plinth, flagpoles & curved amphitheater (Video 01:42-01:45!)
    {
      const promCz = -4.0;
      const aSpan = (61.5 * Math.PI) / 180;
      const basinShape = new THREE.Shape();
      // Shape is in XY -> rotateX(-PI/2) maps (x, y, 0) -> (x, 0, -y), so use y = -(promCz + r*cos(a))
      const segs = 40;
      for (let i = 0; i <= segs; i++) {
        const a = -aSpan + (2 * aSpan) * (i / segs);
        const px = 45.15 * Math.sin(a);
        const pz = promCz + 45.15 * Math.cos(a);
        if (i === 0) basinShape.moveTo(px, -pz);
        else basinShape.lineTo(px, -pz);
      }
      for (let i = segs; i >= 0; i--) {
        const a = -aSpan + (2 * aSpan) * (i / segs);
        const px = 16.75 * Math.sin(a);
        const pz = promCz + 16.75 * Math.cos(a);
        basinShape.lineTo(px, -pz);
      }
      basinShape.closePath();
      const crescentGeo = new THREE.ShapeGeometry(basinShape);
      const crescentRefl = createWaterReflector(crescentGeo, {
        maxDist: 165, waterTint: '#163d44', texSize: 256, rippleAmp: 0.0055,
      });
      crescentRefl.rotation.x = -Math.PI / 2;
      crescentRefl.position.y = 0.56;
      g.add(crescentRefl);
    }

    // Exact walkable decks matching Blender zhengqi_amphitheater.glb (sunken arena, 3 curved amphitheater banks W/N/E, & South lakeside promenade!)
    // Use oriented sector decks for the 3 W/N/E amphitheater banks so the South curved lakeside promenade stays cleanly at y = centerY + 0.68!
    terrain.addCircleDeck(lm.x, lm.z - 10.0, 32.5, centerY + 0.25);
    for (const bankDeg of [98, 180, 262]) {
      const bankRad = (bankDeg * Math.PI) / 180;
      const sx = Math.sin(bankRad), sz = Math.cos(bankRad);
      for (let s = 0; s < 12; s++) {
        const rMid = 33.55 + s * 2.05;
        const arcW = rMid * 1.15;
        addLocalDeck(lm, centerY, 0, sx * rMid, -10.0 + sz * rMid, bankDeg === 180 ? arcW : 2.3, bankDeg === 180 ? 2.3 : arcW, 0.68 + s * 0.44);
      }
    }
    // Sweeping South lakeside promenade deck directly beneath spawn (481.5, -492.0 -> local z=+47.5!)
    terrain.addFlatDeck(lm.x, lm.z + 46.8, 38.0, 7.2, centerY + 0.68);
    for (const side of [-1, 1]) {
      terrain.addFlatDeck(lm.x + side * 34.0, lm.z + 32.0, 14.0, 16.0, centerY + 0.68);
    }

    // Solid guardrail & plinth colliders protecting the crescent mirror water basin
    addLocalBoxCollider(lm, centerY, 0, 0, 2.2, 23.5, 24.4, 4.4, 4.3);
    for (let k = 0; k < 14; k++) {
      const a0 = ((-60 + k * (120 / 14)) * Math.PI) / 180;
      const a1 = ((-60 + (k + 1) * (120 / 14)) * Math.PI) / 180;
      const am = (a0 + a1) * 0.5;
      const segLen = 45.2 * (a1 - a0) + 0.2;
      physics.addBox(lm.x + 45.2 * Math.sin(am), centerY + 1.15, lm.z - 4.0 + 45.2 * Math.cos(am), segLen * 0.5, 0.95, 0.25, am, 'exterior');
    }

    const amphitheaterFallback = new THREE.Group();
    g.add(amphitheaterFallback);

    const floorMat = applyGroundMacroShader(
      makeStoneMat(plazaPbr, 28, 28, '#efede8', 0.76, 0.56),
      { pavingCells:6, cutStone: true, macroScale: 0.042, colorStrength: 0.16, roughMin: 0.38, roughMax: 0.82, puddleStrength: 0.78, puddleScale: 0.050 },
    );
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(65.5, 65.5, 1.6, 60), floorMat);
    floor.position.y = -0.58; floor.receiveShadow = true;
    amphitheaterFallback.add(floor);

    for (let s = 0; s < 9; s++) {
      const rIn = 64.0 + s * 3.1;
      const rOut = rIn + 3.25;
      const hStep = 0.62;
      const ringShape = new THREE.Shape();
      ringShape.absarc(0, 0, rOut, 0, Math.PI * 2, false);
      const hole = new THREE.Path();
      hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
      ringShape.holes.push(hole);
      const ringGeo = new THREE.ExtrudeGeometry(ringShape, { depth: hStep + 0.85, bevelEnabled: false, curveSegments: 48 });
      ringGeo.rotateX(-Math.PI / 2);
      const stepMesh = new THREE.Mesh(ringGeo, s % 2 === 0 ? paleGranite : warmGranite);
      stepMesh.position.y = -0.55 + s * hStep;
      stepMesh.receiveShadow = true; stepMesh.castShadow = true;
      amphitheaterFallback.add(stepMesh);
    }

    // Replaceable central Twin Golden Dragons monument (perched atop the burgundy granite plinth at z=+23.5!)
    const dragonFallback = new THREE.Group();
    g.add(dragonFallback);

    const dragonPlinthMat = makeStoneMat(v31.mottoGranite || textures.graniteWall, 3, 1.5, '#d6c2b8', 0.48, 0.85);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.4, 3.6, 20), dragonPlinthMat);
    ped.position.set(0, 1.9, 23.5); ped.castShadow = true; ped.receiveShadow = true;
    dragonFallback.add(ped);

    modelManager?.registerSlot('zhengqi_amphitheater', {
      anchor: g,
      fallbackGroup: amphitheaterFallback,
      landmark: lm,
    });
    modelManager?.registerSlot('zhengqi_plaza', {
      anchor: g,
      fallbackGroup: dragonFallback,
      landmark: lm,
      defaultTarget: { targetHeight: 20, offsetY: 3.74, offsetZ: 23.5 },
    });
    root.add(g);
  }

  // ---------------------------------------------------------
  // 5. 主教学楼（严格对照实拍 ref/ncu_wisdom_eye.jpg：临水纯白极简架空框体 + 暖橘红教学楼群 + 真 3D 镂空白色折跑楼梯）
  // ---------------------------------------------------------
  if (byId.wisdom_eye) {
    const lm = byId.wisdom_eye;
    const g = new THREE.Group();
    const gy = terrain.getHeight(lm.x, lm.z);
    g.position.set(lm.x, gy, lm.z);
    g.userData.batchBoundary = true;
    g.userData.cullDist = isLow ? 480 : 720;
    g.userData.cullCenter = [lm.x, lm.z];

    const courtMat = applyGroundMacroShader(
      makeStoneMat(plazaPbr, 22, 18, '#f3f1ee', 0.74, 0.53),
      { pavingCells:6, macroScale: 0.046, colorStrength: 0.15, roughMin: 0.40, roughMax: 0.84, puddleStrength: 0.74, puddleScale: 0.055 },
    );
    const court = new THREE.Mesh(new THREE.BoxGeometry(92, 0.56, 74), courtMat);
    court.position.set(0, -0.02, -4); court.receiveShadow = true;
    g.add(court);
    terrain.addFlatDeck(lm.x, lm.z - 4, 46, 37, gy + 0.26);

    const eyeFallback = new THREE.Group();
    g.add(eyeFallback);

    const eyeWhiteSrc = clonePbrSet(v31.gateLimestone || {
      map: surfaces.whiteRender || textures.whiteGateStone,
      normalMap: textures.archStone.normalMap,
      roughnessMap: textures.archStone.roughnessMap,
    }, 2.2, 2.2);
    const eyeWhite = applyArchitecturalGIShader(
      new THREE.MeshStandardMaterial({
        map: eyeWhiteSrc.map,
        normalMap: eyeWhiteSrc.normalMap,
        normalScale: new THREE.Vector2(0.68, 0.68),
        roughnessMap: eyeWhiteSrc.roughnessMap,
        color: '#faf8f4',
        roughness: 0.74,
        metalness: 0.03,
        envMapIntensity: 1.12,
      }),
      { baseY: 2.2, aoHeight: 2.6, aoDarken: 0.22, underDarken: 0.44, fresnelBoost: 0.07 },
    );
    // v31 Nano Banana 360°-grounded burnt terracotta ceramic-stone wall tiles with crisp running-bond joints!
    const orangeSrc = clonePbrSet(v31.terracottaTile || {
      map: surfaces.terracotta || textures.whiteGateStone,
      normalMap: textures.archStone.normalMap,
      roughnessMap: textures.archStone.roughnessMap,
    }, 3.6, 2.8);
    const orangeWall = applyArchitectureWeatheringShader(
      new THREE.MeshStandardMaterial({
        map: orangeSrc.map,
        normalMap: orangeSrc.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: orangeSrc.roughnessMap,
        color: '#f2e6df',
        roughness: 0.80,
        metalness: 0.04,
        envMapIntensity: 0.86,
      }),
      { baseY: 2.2, aoHeight: 2.6, aoDarken: 0.24, weatherStrength: 0.12 },
    );
    const eyeGlass = makeRealFacadeMat('glass_curtain', 2.4, 1.5, '#d2e2ee');
    eyeGlass.roughness = 0.16;
    eyeGlass.metalness = 0.64;
    eyeGlass.envMapIntensity = 1.95;
    const eyeLouverMat = new THREE.MeshStandardMaterial({ color: '#3b332d', metalness: 0.62, roughness: 0.36 });
    const eyeRailGlass = new THREE.MeshStandardMaterial({ color: '#b8d8ee', transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.25 });

    // Waterfront reflecting pools mounted directly on g so they persist seamlessly with Blender wisdom_eye.glb!
    for (const sx of [-19.5, 19.5]) {
      const pRim = new THREE.Mesh(new THREE.BoxGeometry(24.5, 0.28, 7.2), paleGranite);
      pRim.position.set(sx, 0.36, 11.2); pRim.receiveShadow = true;
      const pWater = createWaterReflector(new THREE.PlaneGeometry(23.3, 6.0), {
        maxDist: 135, waterTint: '#143c4a', texSize: 256, rippleAmp: 0.0055,
      });
      pWater.rotation.x = -Math.PI / 2; pWater.position.set(sx, 0.52, 11.2);
      g.add(pRim, pWater);
      addLocalBoxCollider(lm, gy, 0, sx, 0.75, 11.2, 24.5, 1.2, 7.2);
    }

    // 独立教室窗带，立柱放在相邻窗的接缝，避开前方楼梯与门洞。
    function classroomRow(x,y,z,w,h,bays){
      const span=w/bays;
      for(let k=0;k<bays;k++){
        const mid=x-w/2+(k+.5)*span;
        roomPane(eyeFallback,mid,y,z,span,h,roomIndex('class',mid,y,k));
        if(k)addBuildingBox(eyeFallback,portalFrameMat,mid-span/2,y,z+.04,.095,h,.13);
      }
      addBuildingBox(eyeFallback,portalFrameMat,x,y+h*.26,z+.035,w,.065,.1);
    }
    // 1. Tall 6-story photo-calibrated weathered terracotta rear teaching tower with bevels & sun-shading louvers!
    const rearOrange = new THREE.Mesh(createBeveledBoxGeometry(36, 22.0, 16, 0.09, { uTile: 8.0, vTile: 6.0 }), orangeWall);
    rearOrange.position.set(16, 11.2, -25); rearOrange.castShadow = true; rearOrange.receiveShadow = true;
    for (let fl = 1; fl <= 5; fl++) {
      const y = 0.26 + fl * 3.62;
      classroomRow(13.5,y+.9,-16.88,28.2,1.4,9);
      const sunShade = new THREE.Mesh(new THREE.BoxGeometry(28.5, 0.12, 0.68), eyeLouverMat);
      sunShade.position.set(13.5, y + 1.64, -16.72);
      sunShade.castShadow = true;
      eyeFallback.add(sunShade);
    }
    for (let vx = 2; vx <= 30; vx += 7) {
      const vSeam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 21.8, 0.22), eyeLouverMat);
      vSeam.position.set(vx, 11.2, -16.85);
      eyeFallback.add(vSeam);
    }
    eyeFallback.add(rearOrange);

    // 2. Left & Center Pure Snow-White 4-Story Interlocking Modernist Open-Frame Colonnade Pavilions (glass balustrades + plinth shoes!)
    const whiteWing = new THREE.Mesh(new THREE.BoxGeometry(31.5, 10.8, 13.0), eyeGlass);
    whiteWing.position.set(-16, 9.95, -13.5); whiteWing.castShadow = true; whiteWing.receiveShadow = true;
    const galleryRear = new THREE.Mesh(new THREE.BoxGeometry(31.5, 4.35, 7.8), eyeWhite);
    galleryRear.position.set(-16, 2.43, -16.1);
    galleryRear.castShadow = galleryRear.receiveShadow = true;
    const whiteRoof = new THREE.Mesh(createBeveledBoxGeometry(39, 1.05, 19.2, 0.07, { uTile: 10.0, vTile: 4.0 }), eyeWhite);
    whiteRoof.position.set(-16, 15.9, -12); whiteRoof.castShadow = true; whiteRoof.receiveShadow = true;
    eyeFallback.add(whiteWing, galleryRear, whiteRoof);
    for (let fl = 1; fl <= 3; fl++) {
      const fy = 0.26 + fl * 3.85;
      classroomRow(-16,fy+2.04,-6.96,31.4,3.15,10);
      const slab = new THREE.Mesh(createBeveledBoxGeometry(38.6, 0.65, 18.8, 0.05, { uTile: 10.0, vTile: 4.0 }), eyeWhite);
      slab.position.set(-16, fy, -12); slab.castShadow = true; slab.receiveShadow = true;
      // Sleek architectural glass balcony balustrade & dark aluminum handrail along each open gallery floor!
      const balGlass = new THREE.Mesh(new THREE.BoxGeometry(35.4, 0.92, 0.06), eyeRailGlass);
      balGlass.position.set(-16, fy + 0.80, -3.15);
      const balRail = new THREE.Mesh(new THREE.BoxGeometry(35.6, 0.07, 0.10), portalFrameMat);
      balRail.position.set(-16, fy + 1.28, -3.15);
      eyeFallback.add(slab, balGlass, balRail);
    }
    for (const px of [-34, -25, -16, -7]) {
      const colF = new THREE.Mesh(createBeveledBoxGeometry(0.95, 15.6, 1.15, 0.05, { uTile: 3.0, vTile: 5.0 }), eyeWhite);
      colF.position.set(px, 8.0, -3.2); colF.castShadow = true; colF.receiveShadow = true;
      const colShoe = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.42, 1.32), portalFrameMat);
      colShoe.position.set(px, 0.47, -3.2);
      eyeFallback.add(colF, colShoe);
      addLocalBoxCollider(lm, gy, 0, px, 8.00, -3.2, 1.12, 15.6, 1.32);
    }

    // 3. Right Interlocking Terracotta-Framed Modernist Pavilion Wing with unified brick-tile UV scale & vertical sunshade fins!
    const rightCore = new THREE.Mesh(createBeveledBoxGeometry(24, 12.6, 13.7, 0.06, { uTile: 6.0, vTile: 6.0 }), orangeWall);
    rightCore.position.set(18, 6.6, -9);
    rightCore.castShadow = rightCore.receiveShadow = true;
    for (const y of [4.05, 10.38]) {
      classroomRow(18,y,-2.04,21.8,3.35,9);
    }
    const rightTop = new THREE.Mesh(createBeveledBoxGeometry(26.6, 1.25, 16.4, 0.07, { uTile: 6.0, vTile: 6.0 }), orangeWall);
    rightTop.position.set(18, 13.4, -9); rightTop.castShadow = true; rightTop.receiveShadow = true;
    const rightSlab = new THREE.Mesh(createBeveledBoxGeometry(26.4, 0.68, 16.2, 0.05, { uTile: 6.0, vTile: 6.0 }), orangeWall);
    rightSlab.position.set(18, 7.2, -9); rightSlab.castShadow = true;
    const rightPierL = new THREE.Mesh(createBeveledBoxGeometry(1.8, 13.8, 16.0, 0.06, { uTile: 6.0, vTile: 6.0 }), orangeWall);
    rightPierL.position.set(5.8, 7.1, -9); rightPierL.castShadow = true;
    const rightPierR = rightPierL.clone(); rightPierR.position.x = 30.2;
    eyeFallback.add(rightCore, rightTop, rightSlab, rightPierL, rightPierR);
    // Vertical architectural sun-shading louver blades framing upper right pavilion windows (cleanly anchored between rightSlab y=7.2 and rightTop y=13.4!)
    for (let lx = 8.4; lx <= 27.6; lx += 2.4) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 5.96, 0.64), eyeLouverMat);
      blade.position.set(lx, 10.32, -1.55); blade.castShadow = true;
      eyeFallback.add(blade);
    }

    // 4. TRUE 3D HOLLOW OPEN Burnt-Orange Architectural Stair Frames with Real Zigzag White Concrete Flights & Landings!
    for (const [sx, sz] of [[-29.5, -1.8], [26.0, -0.6]]) {
      const stSideL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 13.8, 5.2), orangeWall);
      stSideL.position.set(sx - 2.6, 7.15, sz); stSideL.castShadow = true;
      const stSideR = stSideL.clone(); stSideR.position.x = sx + 2.6;
      const stTop = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.75, 5.4), orangeWall);
      stTop.position.set(sx, 14.1, sz); stTop.castShadow = true;
      const stBack = new THREE.Mesh(new THREE.BoxGeometry(5.2, 13.6, 0.45), eyeGlass);
      stBack.position.set(sx, 7.05, sz - 2.3);
      eyeFallback.add(stSideL, stSideR, stTop, stBack);
      for (let fl = 0; fl < 3; fl++) {
        const yBase = 0.4 + fl * 4.1;
        const landing = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.28, 1.8), eyeWhite);
        landing.position.set(sx, yBase + 2.05, sz - 1.2); landing.castShadow = true;
        const f1 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 1.45), eyeWhite);
        f1.position.set(sx, yBase + 1.05, sz + 0.55); f1.rotation.z = 0.42; f1.castShadow = true;
        const f2 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 1.45), eyeWhite);
        f2.position.set(sx, yBase + 3.05, sz + 0.55); f2.rotation.z = -0.42; f2.castShadow = true;
        const rail1 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.85, 0.08), portalFrameMat);
        rail1.position.set(sx, yBase + 1.5, sz + 1.24); rail1.rotation.z = 0.42;
        const rail2 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.85, 0.08), portalFrameMat);
        rail2.position.set(sx, yBase + 3.5, sz + 1.24); rail2.rotation.z = -0.42;
        eyeFallback.add(landing, f1, f2, rail1, rail2);
      }
    }

    // 5. Central Glazed Atrium Courtyard + Exposed Steel Space-Frame Skylight Truss + Circular Arch "慧源楼" Crest + Glazed Rain Arcade (matching NCU 360° Huiyuan Building!)
    const atriumClearGlass = new THREE.MeshStandardMaterial({
      color: '#9ec4c8', transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.28, envMapIntensity: 1.85,
    });
    const atriumGlass = new THREE.Mesh(new THREE.BoxGeometry(12.2, 13.6, 12.0), atriumClearGlass);
    atriumGlass.position.set(0, 7.1, -9.2);
    // Exposed silver-white 3D triangular steel space-frame skylight truss spanning prominently over the central atrium gap!
    {
      const trussGeos = [];
      for (let tx = -6.4; tx <= 6.41; tx += 1.6) {
        const chordZ = new THREE.CylinderGeometry(0.085, 0.085, 16.4, 6).toNonIndexed();
        chordZ.rotateX(Math.PI / 2);
        chordZ.translate(tx, 14.35, -6.2);
        trussGeos.push(chordZ);
      }
      for (let tz = -14.2; tz <= 1.81; tz += 2.0) {
        const chordX = new THREE.CylinderGeometry(0.085, 0.085, 13.2, 6).toNonIndexed();
        chordX.rotateZ(Math.PI / 2);
        chordX.translate(0, 14.35, tz);
        trussGeos.push(chordX);
        const apex = new THREE.CylinderGeometry(0.075, 0.075, 13.2, 6).toNonIndexed();
        apex.rotateZ(Math.PI / 2);
        apex.translate(0, 15.22, tz + 1.0);
        trussGeos.push(apex);
        for (let wx = -5.6; wx <= 5.61; wx += 2.8) {
          const diagA = new THREE.CylinderGeometry(0.055, 0.055, 1.35, 5).toNonIndexed();
          diagA.rotateX(0.78);
          diagA.translate(wx, 14.78, tz + 0.5);
          trussGeos.push(diagA);
          const diagB = new THREE.CylinderGeometry(0.055, 0.055, 1.35, 5).toNonIndexed();
          diagB.rotateX(-0.78);
          diagB.translate(wx, 14.78, tz + 1.5);
          trussGeos.push(diagB);
        }
      }
      const spaceFrame = new THREE.Mesh(mergeGeometries(trussGeos, false), brushedSteel);
      spaceFrame.castShadow = true;
      eyeFallback.add(spaceFrame);

      // Sculptural pure-white circular "Wisdom Eye" oculus arch portal framing the royal-blue "慧 源 楼" interior backdrop!
      const eyeArchRing = new THREE.Mesh(new THREE.TorusGeometry(4.55, 0.44, 12, 36), eyeWhite);
      eyeArchRing.position.set(0, 9.65, -2.35);
      eyeArchRing.castShadow = true;
      const huiBack = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 2.35),
        new THREE.MeshStandardMaterial({
          map: makeSignTexture('慧 源 楼', { bg: '#1e468a', fg: '#f8fafc', border: '#93c5fd', w: 640, h: 196, fontSize: 84, sub: 'NANCHANG UNIVERSITY', shadow: false }),
          roughness: 0.38,
        }),
      );
      huiBack.position.set(0, 9.65, -3.05);
      eyeFallback.add(eyeArchRing, huiBack);
      detail(lm,eyeFallback,'wisdom-oculus',eyeWhite,brushedSteel,eyeArchRing);
    }
    const porticoBeam = new THREE.Mesh(createBeveledBoxGeometry(15.2, 1.45, 5.0, 0.07, { uTile: 8.0, vTile: 4.0 }), eyeWhite);
    porticoBeam.position.set(0, 5.05, -0.6); porticoBeam.castShadow = true; porticoBeam.receiveShadow = true;
    const porticoTrim = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.20, 5.2), orangeWall);
    porticoTrim.position.set(0, 5.86, -0.6);
    for (const [cx, slogan] of [[-6.4, '格物致新'], [6.4, '厚德泽人']]) {
      const pCol = new THREE.Mesh(createBeveledBoxGeometry(0.85, 4.8, 0.85, 0.04), eyeWhite);
      pCol.position.set(cx, 2.65, 1.5); pCol.castShadow = true;
      const pShoe = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.36, 1.04), portalFrameMat);
      pShoe.position.set(cx, 0.44, 1.5);
      // Vertical crimson column motto plaque seen on real Huiyuan Building entrance columns!
      const colBanner = new THREE.Mesh(
        new THREE.PlaneGeometry(0.50, 2.55),
        new THREE.MeshStandardMaterial({
          map: makeSignTexture(slogan, { bg: '#991b1b', fg: '#fde68a', border: '#f59e0b', w: 128, h: 640, fontSize: 78, vertical: true, shadow: false }),
          roughness: 0.52,
        }),
      );
      colBanner.position.set(cx, 2.92, 1.94);
      eyeFallback.add(pCol, pShoe, colBanner);
    }
    // Pitched dark-steel & tinted-glass pedestrian rain arcade wings with grounded steel columns flanking the entrance portal!
    const arcadeGlassMat = new THREE.MeshStandardMaterial({ color: '#4b6b78', transparent: true, opacity: 0.56, roughness: 0.12, metalness: 0.32, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      const ax = side * 11.4;
      const arcBeam = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.16, 3.3), portalFrameMat);
      arcBeam.position.set(ax, 3.62, 1.65);
      const arcRoofL = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.08, 1.78), arcadeGlassMat);
      arcRoofL.position.set(ax, 3.92, 0.84); arcRoofL.rotation.x = -0.26;
      const arcRoofR = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.08, 1.78), arcadeGlassMat);
      arcRoofR.position.set(ax, 3.92, 2.46); arcRoofR.rotation.x = 0.26;
      eyeFallback.add(arcBeam, arcRoofL, arcRoofR);
      for (const postOff of [-3.6, 3.6]) {
        const postX = ax + postOff;
        for (const postZ of [0.22, 3.08]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.38, 0.18), portalFrameMat);
          post.position.set(postX, 1.95, postZ);
          post.castShadow = true;
          const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.32), darkGranite);
          shoe.position.set(postX, 0.38, postZ);
          eyeFallback.add(post, shoe);
        }
      }
    }
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(11.8, 1.35),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('主 教 学 楼', { bg: 'transparent', fg: '#4d4e4e', w: 860, h: 112, fontSize: 59, shadow: false }),
        alphaTest: 0.35,
        roughness: 0.45,
      }),
    );
    sign.position.set(0, 5.18, 2.04);
    eyeFallback.add(atriumGlass, porticoBeam, porticoTrim, sign);
    // Interactive glass entrance portal persists directly on g cleanly inside Blender wisdom_eye.glb's atrium opening!
    addEntryPortal(g, 0, 0.26, -3.2, 0, { variant: 'teaching', width: 7.4, height: 3.7, bays: 3 });
    addLocalDeck(lm, gy, 0, 0, -2.75, 8.6, 2.2, 0.42);
    // Split facade colliders matched cleanly to Blender Huiyuan Building wings, atrium & open entrance canopy!
    addLocalBoxCollider(lm, gy, 0, -23.0, 10.0, -8.9, 24.8, 19.6, 13.8);
    addLocalBoxCollider(lm, gy, 0, 23.0, 10.0, -8.9, 24.8, 19.6, 13.8);
    addLocalBoxCollider(lm, gy, 0, -37.9, 10.0, -8.2, 5.2, 19.6, 7.0);
    addLocalBoxCollider(lm, gy, 0, 37.9, 10.0, -8.2, 5.2, 19.6, 7.0);
    addLocalBoxCollider(lm, gy, 0, 0, 9.5, -10.8, 15.8, 19.0, 11.4);
    for (const cx of [-5.2, 5.2]) addLocalBoxCollider(lm, gy, 0, cx, 2.24, -0.85, 0.42, 4.1, 0.42);

    modelManager?.registerSlot('wisdom_eye', {
      anchor: g,
      fallbackGroup: eyeFallback,
      landmark: lm,
      defaultTarget: { targetWidth: 82, offsetY: 0.1 },
    });
    registerTrim(lm,g,modelManager?.loader,isLow,inserts,insertLoads);
    root.add(g);
  }

  // ---------------------------------------------------------
  // 6. 润溪湖畔观景亭、实拍防腐木栈道与白石拱桥
  // ---------------------------------------------------------
  if (byId.runxi_lake) {
    const lm = byId.runxi_lake;
    const g = new THREE.Group();
    const gy = terrain.getHeight(lm.x, lm.z) + 0.24;
    g.position.set(lm.x, gy, lm.z);
    g.userData.batchBoundary = true;
    g.userData.cullDist = isLow ? 380 : 520;
    g.userData.cullCenter = [lm.x, lm.z];

    // v31 Nano Banana weathered timber boardwalk planks with crisp plank seam normals!
    const deckPbr = textures.woodDeck;
    const deckMat = applyGroundMacroShader(makeStoneMat(deckPbr, 1, 1, '#e8d9c4', .82, .95),
      {finish:"deck",macroScale:.09,colorStrength:.12,puddleStrength:.36,roughMin:.56,roughMax:.89});
    const railTimber = makeStoneMat(deckPbr, 1, 1, '#a88a6e', 0.78, 0.75);
    finishSurface(deckMat,'deck');
    finishSurface(railTimber,'rail');
    const pilingMat = new THREE.MeshStandardMaterial({
      map: textures.barkPbr.map, normalMap: textures.barkPbr.normalMap, color: '#5c4838', roughness: 0.92,
    });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(24, 0.48, 12), deckMat);
    deck.position.set(0, 0.24, 0); deck.receiveShadow = true; deck.castShadow = true;
    // Softly feathered real-time lake reflection sheet tuned to real NCU Runxi Lake olive-slate tone!
    const lakeMirror = createWaterReflector(new THREE.CircleGeometry(36, 40), {
      maxDist: 145, waterTint: '#1a332b', texSize: 288, rippleAmp: 0.0085, fadeEdge: true,
    });
    lakeMirror.rotation.x = -Math.PI / 2;
    lakeMirror.position.set(-10, 0.05 - gy, 0);
    g.add(deck, lakeMirror);
    for (const px of [-11, -5.5, 0, 5.5, 11]) for (const pz of [-5.2, 0, 5.2]) {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 12.0, 10), pilingMat);
      pile.position.set(px, -5.8, pz);
      g.add(pile);
    }
    for (const pz of [-5.75, 5.75]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(24, 0.14, 0.14), railTimber);
      rail.position.set(0, 1.28, pz); rail.castShadow = true;
      physics.addBox(lm.x, gy + 0.8, lm.z + pz, 12.0, 0.8, 0.18, 0, 'exterior');
      const cable1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 24, 6), brushedSteel);
      cable1.rotation.z = Math.PI / 2; cable1.position.set(0, 0.92, pz);
      const cable2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 24, 6), brushedSteel);
      cable2.rotation.z = Math.PI / 2; cable2.position.set(0, 0.62, pz);
      g.add(rail, cable1, cable2);
      for (let px = -11.5; px <= 11.5; px += 2.3) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.08, 0.13), railTimber);
        post.position.set(px, 0.78, pz); post.castShadow = true;
        g.add(post);
      }
    }
    terrain.addFlatDeck(lm.x, lm.z, 12, 6, gy + 0.48);
    // 桥身、护栏和落脚面共用一条纵向曲线。
    terrain.addBridgeDeck(lm.x - 45, lm.z, lm.x - 12, lm.z, 2.2, gy, 0, t => runxiHeight(33*t-16.5));
    for (const sz of [-2.08, 2.08]) {
      physics.addBox(lm.x - 28.5, gy + 2.2, lm.z + sz, 16.5, 2.2, 0.22, 0, 'exterior');
    }
    // Sculpted traditional Jiangnan octagonal lakeside pavilion with crisp matte faceted stone plinth, painted beams & barrel roof tiles!
    const pav = new THREE.Group();
    pav.position.set(5, 0.48, 0);
    const pavPlinthMat = makeStoneMat(v31.castConcrete || textures.graniteWall, 4, 1, '#dedad0', 0.88, 0.72);
    pavPlinthMat.flatShading = true;
    const pavStepMat = makeStoneMat(textures.graniteWall, 4, 1, '#686d73', 0.86, 0.78);
    pavStepMat.flatShading = true;
    const pavFloor = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 5.2, 0.58, 8), pavPlinthMat);
    pavFloor.position.y = 0.29; pavFloor.receiveShadow = true; pavFloor.castShadow = true;
    const pavStep = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.7, 0.24, 8), pavStepMat);
    pavStep.position.y = 0.12; pavStep.receiveShadow = true;
    pav.add(pavFloor, pavStep);
    terrain.addCircleDeck(lm.x + 5, lm.z, 5.7, gy + 0.72);
    terrain.addCircleDeck(lm.x + 5, lm.z, 5.2, gy + 1.06);

    const redLacquer = new THREE.MeshStandardMaterial({
      map: textures.woodDeck.map, normalMap: textures.woodDeck.normalMap, color: '#7d2922', roughness: 0.56,
    });
    const pavilionBeamMat = v31.pavilionBeam
      ? makeStoneMat(v31.pavilionBeam, 1.5, 0.7, '#ffffff', 0.56, 0.92)
      : redLacquer;
    const darkEaveTrim = new THREE.MeshStandardMaterial({ color: '#1f252e', roughness: 0.52, metalness: 0.22 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pilBase = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.30, 0.42, 10), whiteStone);
      pilBase.position.set(Math.cos(a) * 3.85, 0.76, Math.sin(a) * 3.85);
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 4.0, 12), redLacquer);
      pil.position.set(Math.cos(a) * 3.85, 2.75, Math.sin(a) * 3.85); pil.castShadow = true;
      pav.add(pilBase, pil);
      physics.addBox(lm.x + 5 + Math.cos(a) * 3.85, gy + 2.5, lm.z + Math.sin(a) * 3.85, 0.28, 2.5, 0.28, 0, 'exterior');

      // Traditional Jiangnan Meirenkao ("美人靠") wooden lounge bench & railing on 6 sides (leaving 2 open entries!)
      if (i !== 3 && i !== 4) {
        const aMid = a + Math.PI / 8;
        const sideLen = 2 * 3.85 * Math.sin(Math.PI / 8) - 0.34;
        const seat = new THREE.Mesh(new THREE.BoxGeometry(sideLen, 0.1, 0.55), redLacquer);
        seat.position.set(Math.cos(aMid) * 3.56, 1.05, Math.sin(aMid) * 3.56);
        seat.rotation.y = -aMid + Math.PI / 2;
        const backRail = new THREE.Mesh(new THREE.BoxGeometry(sideLen, 0.52, 0.08), redLacquer);
        backRail.position.set(Math.cos(aMid) * 3.86, 1.48, Math.sin(aMid) * 3.86);
        backRail.rotation.y = -aMid + Math.PI / 2;
        pav.add(seat, backRail);
        physics.addBox(lm.x + 5 + Math.cos(aMid) * 3.72, gy + 1.5, lm.z + Math.sin(aMid) * 3.72, sideLen * 0.5, 0.95, 0.32, -aMid + Math.PI / 2, 'exterior');
      }
      // Carved painted traditional Jiangnan timber lintel frieze & bracket (古建彩绘梁枋 — v31 Nano Banana PBR!)
      const aMid = a + Math.PI / 8;
      const friezeLen = 2 * 3.85 * Math.sin(Math.PI / 8);
      const frieze = new THREE.Mesh(new THREE.BoxGeometry(friezeLen, 0.50, 0.18), pavilionBeamMat);
      frieze.position.set(Math.cos(aMid) * 3.62, 4.35, Math.sin(aMid) * 3.62);
      frieze.rotation.y = -aMid + Math.PI / 2;
      pav.add(frieze);
    }
    const ringBeam = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.24, 8, 8), redLacquer);
    ringBeam.rotation.x = Math.PI / 2; ringBeam.position.y = 4.65;

    // Real Poly Haven CC0 Chinese grey clay roof-tile PBR material!
    const tilePbr = clonePbrSet(textures.roofTilesPbr, 10, 4);
    const tileMat = new THREE.MeshStandardMaterial({
      map: tilePbr.map,
      normalMap: tilePbr.normalMap,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughnessMap: tilePbr.roughnessMap,
      color: '#5a6370',
      roughness: 0.72,
      metalness: 0.12,
      envMapIntensity: 1.05,
      side: THREE.DoubleSide,
    });
    const eave1Pts = [
      new THREE.Vector2(1.85, 2.25), new THREE.Vector2(3.6, 1.32), new THREE.Vector2(5.4, 0.45), new THREE.Vector2(6.95, 0.18),
    ];
    const roof1 = new THREE.Mesh(new THREE.LatheGeometry(eave1Pts, 8), tileMat);
    roof1.position.y = 4.55; roof1.castShadow = true; roof1.receiveShadow = true;
    const eave2Pts = [
      new THREE.Vector2(0.0, 2.05), new THREE.Vector2(1.25, 1.28), new THREE.Vector2(2.75, 0.42), new THREE.Vector2(4.15, 0.16),
    ];
    const roof2 = new THREE.Mesh(new THREE.LatheGeometry(eave2Pts, 8), tileMat);
    roof2.position.y = 6.38; roof2.castShadow = true;

    // 8 Sweeping curved upturned Jiangnan flying-eave corner ridge ribs (飞檐翘角脊) on BOTH roof tiers!
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const r1Curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 1.9, 6.82, sa * 1.9),
        new THREE.Vector3(ca * 4.5, 5.45, sa * 4.5),
        new THREE.Vector3(ca * 6.85, 4.72, sa * 6.85),
        new THREE.Vector3(ca * 7.25, 5.08, sa * 7.25),
      ]);
      const rib1 = new THREE.Mesh(new THREE.TubeGeometry(r1Curve, 12, 0.11, 6, false), darkEaveTrim);
      const r2Curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 8.42, 0),
        new THREE.Vector3(ca * 2.1, 7.28, sa * 2.1),
        new THREE.Vector3(ca * 4.05, 6.52, sa * 4.05),
        new THREE.Vector3(ca * 4.42, 6.86, sa * 4.42),
      ]);
      const rib2 = new THREE.Mesh(new THREE.TubeGeometry(r2Curve, 10, 0.095, 6, false), darkEaveTrim);
      pav.add(rib1, rib2);
    }
    const finialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 0.42, 10), brushedGold);
    finialBase.position.y = 8.48;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), brushedGold);
    finial.position.y = 8.85;
    // Runxi Lake Night Architectural Lighting: warm golden pavilion under-eave LED halo + corner lanterns + additive warm boardwalk pools (v28.1!)
    const lakeWarmLed = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffb84d', emissiveIntensity: 0, roughness: 0.25 });
    env.registerLampMaterial(lakeWarmLed);
    const eaveHalo = new THREE.Mesh(new THREE.TorusGeometry(4.55, 0.08, 6, 16), lakeWarmLed);
    eaveHalo.rotation.x = Math.PI / 2;
    eaveHalo.position.y = 4.58;
    const lakeGlowTex = (() => {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const ctx = c.getContext('2d');
      const g2 = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      g2.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      g2.addColorStop(0.5, 'rgba(255, 232, 180, 0.45)');
      g2.addColorStop(1, 'rgba(255, 210, 120, 0.0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const deckGlowMat = new THREE.MeshBasicMaterial({
      map: lakeGlowTex, color: '#ffbe58', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    env.registerLampPoolMaterial(deckGlowMat);
    for (let li = 0; li < 4; li++) {
      const la = (li / 4) * Math.PI * 2 + Math.PI / 4;
      const lnt = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), lakeWarmLed);
      lnt.position.set(Math.cos(la) * 4.2, 4.18, Math.sin(la) * 4.2);
      pav.add(lnt);
    }
    // Tuck night boardwalk LED accent strips neatly beneath the timber railing curb (zero mid-deck stray curb blocks!)
    for (let bx = -9; bx <= 9; bx += 6) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.08), lakeWarmLed);
      strip.position.set(bx, 0.52, 5.62);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), deckGlowMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(bx, 0.50, 3.6);
      pool.userData.noBatch = true;
      g.add(strip, pool);
    }
    pav.add(ringBeam, roof1, roof2, finialBase, finial, eaveHalo);
    g.add(pav);

    // Sculpted arched white-stone lakeside bridge with real granite paving PBR, arch voussoir trim & carved marble balustrade panels!
    const bridge = new THREE.Group();
    bridge.position.set(-28.5, 0, 0);
    const bridgeStoneMat = applyGroundMacroShader(
      makeStoneMat(textures.pbr.granite_paving, 12, 4, '#dad6ce', 0.78, 1.0),
      { pavingCells:6, macroScale: 0.09, colorStrength: 0.14, roughMin: 0.44, roughMax: 0.84, puddleStrength: 0.56, puddleScale: 0.08 },
    );
    const bShape = new THREE.Shape();
    bShape.moveTo(-16.5, -2.5);
    bShape.lineTo(-16.5, 0.2);
    for (let x = -16; x <= 16.5; x += .5) bShape.lineTo(x, runxiHeight(x));
    bShape.lineTo(16.5, -2.5);
    bShape.lineTo(12.2, -2.5);
    for (let i = 12; i >= -12; i -= 1.5) {
      const u = i / 12.2;
      bShape.lineTo(i, -2.5 + Math.sqrt(Math.max(0, 1 - u * u)) * 3.85);
    }
    bShape.closePath();
    const archGeo = new THREE.ExtrudeGeometry(bShape, { depth: 4.5, bevelEnabled: false });
    archGeo.translate(0, 0, -2.25);
    // 拉伸几何默认 UV 以米为单位，修正铺地过密的重复纹理。
    const {position:pos,normal:n,uv}=archGeo.attributes;
    for(let i=0;i<pos.count;i++){
      if(n.getY(i)>.9)uv.setXY(i,pos.getX(i)/36,pos.getZ(i)/12);
    }
    const archMesh = new THREE.Mesh(archGeo, bridgeStoneMat);
    archMesh.castShadow = true; archMesh.receiveShadow = true;
    bridge.add(archMesh);

    // Carved stone arch voussoir ring (拱券石边饰) + side cornice molding framing both faces of the bridge!
    for (const sz of [-2.28, 2.28]) {
      const vaultPts = [];
      for (let i = -12; i <= 12; i += 1.5) {
        const u = i / 12.2;
        vaultPts.push(new THREE.Vector3(i, -2.5 + Math.sqrt(Math.max(0, 1 - u * u)) * 3.88, sz));
      }
      const vaultTrim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vaultPts), 24, 0.14, 6, false), whiteStone);
      bridge.add(vaultTrim);
    }

    // Continuous carved marble handrails + v31 Nano Banana lotus/ruyi carved white marble balustrade panels (汉白玉雕花栏板)!
    const marbleBalMat = v31.marbleRelief
      ? makeStoneMat(v31.marbleRelief, 1, 1, '#f4f0e8', 0.68, 1.35)
      : paleGranite;
    for (const sz of [-2.05, 2.05]) {
      const railPts = [];
      const botPts = [];
      for (let i = -8; i <= 8; i++) {
        const x = i * 2.0;
        const y = runxiHeight(x);
        railPts.push(new THREE.Vector3(x, y + 1.02, sz));
        botPts.push(new THREE.Vector3(x, y + 0.16, sz));
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.08, 0.24), whiteStone);
        post.position.set(x, y + 0.54, sz); post.castShadow = true;
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), whiteStone);
        cap.scale.set(0.95, 1.25, 0.95);
        cap.position.set(x, y + 1.15, sz);
        bridge.add(post, cap);
        // Carved stone balustrade panel spanning cleanly between consecutive posts!
        if (i < 8) {
          const nx = (i + 1) * 2.0;
          const ny = runxiHeight(nx);
          const mx = (x + nx) * 0.5, my = (y + ny) * 0.5;
          const slopeAng = Math.atan2(ny - y, nx - x);
          const panel = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.62, 0.11), marbleBalMat);
          panel.position.set(mx, my + 0.54, sz);
          panel.rotation.z = slopeAng;
          bridge.add(panel);
        }
      }
      const railMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 32, 0.10, 8, false), whiteStone);
      const botCurb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(botPts), 32, 0.12, 6, false), darkGranite);
      railMesh.castShadow = true;
      bridge.add(railMesh, botCurb);
    }
    g.add(bridge);
    // 桥端原有落脚判定延伸至水上，为它补齐实体平台和三面护栏。
    addBuildingBox(g,whiteStone,-46.4,-.08,0,2.8,.56,4.5);
    terrain.addFlatDeck(lm.x-46.4,lm.z,1.4,2.25,gy+.2);
    for(const z of [-2.08,2.08]){
      addBuildingBox(g,darkGranite,-46.4,-1.2,z,1.35,2.4,.66);
      addBuildingBox(g,marbleBalMat,-46.35,.72,z,2.7,.86,.15);
      addBuildingBox(g,whiteStone,-46.35,1.2,z,2.7,.13,.24);
      addBuildingBox(g,whiteStone,-47.62,.79,z,.32,1.18,.32,true);
      physics.addBox(lm.x-46.4,gy+.75,lm.z+z,1.4,.62,.2,0,'exterior');
    }
    addBuildingBox(g,marbleBalMat,-47.62,.72,0,.15,.86,4.16);
    addBuildingBox(g,whiteStone,-47.62,1.2,0,.26,.13,4.34);
    physics.addBox(lm.x-47.62,gy+.75,lm.z,.18,.62,2.25,0,'exterior');
    // 压边石沿桥面切线布置，铺地分缝由材质生成。
    for(let i=0;i<33;i++){
      const x=i-16, a=runxiHeight(x-.5), b=runxiHeight(x+.5);
      for(const side of [-1,1]){
        const edge=addBuildingBox(bridge,darkGranite,x,(a+b)/2-.009,side*1.69,Math.hypot(1,b-a)-.014,.042,.21);
        edge.rotation.z=Math.atan(b-a);
      }
    }
    addBuildingBox(g,railTimber,-11.94,.478,0,.12,.018,3.68);

    // v33: Cut-granite masonry shoreline retaining wall + stone coping parapet flanking Runxi Lake promenade (matching NCU 360° Runxi Lake!)
    {
      const retWallMat = makeStoneMat(textures.embankmentPbr, 8, 1.2, '#b8bdbd', 0.84, 1.15);
      for (const sideZ of [-1, 1]) {
        const wallZ = sideZ * 6.35;
        const retWall = new THREE.Mesh(new THREE.BoxGeometry(22.0, 1.85, 0.55), retWallMat);
        retWall.position.set(1.5, -0.78, wallZ);
        retWall.receiveShadow = true;
        const retCap = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.16, 0.72), paleGranite);
        retCap.position.set(1.5, 0.22, wallZ);
        retCap.receiveShadow = true;
        g.add(retWall, retCap);
        addLocalBoxCollider(lm,gy,0,1.5,.12,wallZ,22.4,.36,.72);
        // 石缝沿分块压顶延续到驳岸立面，水线以下压暗。
        for(let i=-5;i<=5;i++){
          addBuildingBox(g,darkGranite,1.5+i*2,.302,wallZ,.026,.009,.72);
          addBuildingBox(g,darkGranite,1.5+i*2,-.7,wallZ+sideZ*.277,.028,1.67,.015);
        }
        if(gy<1.64)addBuildingBox(g,darkGranite,1.5,.05-gy,wallZ+sideZ*.279,22,.19,.018);
      }
    }

    // Phase 3 (v19): Natural stacked lakeshore stone revetments, swaying aquatic reeds/cattails & floating lotus pads strictly on real water/shoreline!
    {
      const waterLocalY = 0.04 - gy;
      // 1. Stacked weathered granite shoreline revetment boulders strictly along true water-land margins (terrainH <= 0.65!)
      const revCandidates = [
        [-45.5, -3.6, 1.35], [-46.2, -5.8, 1.15], [-44.0, -7.8, 1.45], [-41.8, -9.6, 1.20],
        [-45.5, 3.6, 1.40], [-46.0, 5.9, 1.25], [-43.2, 8.2, 1.35], [-40.4, 10.2, 1.15],
        [-13.2, -4.4, 1.15], [-11.8, -6.8, 1.30], [-13.4, 4.4, 1.20], [-11.4, 7.0, 1.35],
        [-6.8, 9.0, 1.15], [-1.5, 9.6, 1.20], [4.5, 9.8, 1.30], [-8.0, -8.8, 1.20], [-3.0, -9.5, 1.15], [3.5, -9.8, 1.25],
      ];
      const revSpots = revCandidates.filter(([rx, rz]) => {
        const th = terrain.getHeight(lm.x + rx, lm.z + rz);
        return th >= -0.45 && th <= 0.65;
      });
      if (revSpots.length && propLib?.has('lake_rock')) {
        const rockItems = revSpots.map(([rx, rz, sc], idx) => ({
          x: lm.x + rx,
          y: Math.max(-0.22, terrain.getHeight(lm.x + rx, lm.z + rz) - 0.22),
          z: lm.z + rz,
          rotY: idx * 1.47,
          scale: sc * 0.92,
          scaleY: 0.56 + (idx % 3) * 0.14,
        }));
        root.add(propLib.createInstanced('lake_rock', rockItems, { castShadow: false, receiveShadow: true, chunkSize: 160, maxDist: 260 }));
      }

      // 2. Swaying aquatic lakeside reeds & cattails (芦苇与香蒲 — 1 single InstancedMesh DC!)
      const stalkParts = [];
      for (let b = 0; b < 5; b++) {
        const ang = (b / 5) * Math.PI * 2 + b * 0.3;
        const ox = Math.cos(ang) * 0.18, oz = Math.sin(ang) * 0.18;
        const h = 1.15 + (b % 3) * 0.28;
        const lean = 0.14 + (b % 2) * 0.09;
        const blade = new THREE.BufferGeometry();
        const tx = -Math.sin(ang) * 0.045, tz = Math.cos(ang) * 0.045;
        const lx = Math.cos(ang) * lean, lz = Math.sin(ang) * lean;
        const verts = new Float32Array([
          ox - tx, 0, oz - tz,
          ox + tx, 0, oz + tz,
          ox - tx * 0.5 + lx * 0.45, h * 0.55, oz - tz * 0.5 + lz * 0.45,
          ox + tx * 0.5 + lx * 0.45, h * 0.55, oz + tz * 0.5 + lz * 0.45,
          ox + lx, h, oz + lz,
        ]);
        const cols = new Float32Array([
          0.14, 0.25, 0.10,
          0.14, 0.25, 0.10,
          0.26, 0.40, 0.15,
          0.26, 0.40, 0.15,
          0.42, 0.48, 0.20,
        ]);
        blade.setAttribute('position', new THREE.BufferAttribute(verts, 3));
        blade.setAttribute('color', new THREE.BufferAttribute(cols, 3));
        blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
        blade.computeVertexNormals();
        stalkParts.push(blade.toNonIndexed());
      }
      // Signature brown cylindrical cattail seed head on tallest reed stem (delete uv to match blade attribute layout!)
      const catHead = new THREE.CylinderGeometry(0.036, 0.036, 0.26, 6).toNonIndexed();
      catHead.deleteAttribute('uv');
      catHead.translate(0.12, 1.32, 0.04);
      const chCols = new Float32Array(catHead.attributes.position.count * 3);
      for (let k = 0; k < catHead.attributes.position.count; k++) {
        chCols[k * 3] = 0.34; chCols[k * 3 + 1] = 0.19; chCols[k * 3 + 2] = 0.09;
      }
      catHead.setAttribute('color', new THREE.BufferAttribute(chCols, 3));
      stalkParts.push(catHead);
      const reedGeo = mergeGeometries(stalkParts, false);
      const reedTimeU = { value: 0 };
      const reedMat = new THREE.MeshStandardMaterial({
        vertexColors: true, roughness: 0.86, side: THREE.DoubleSide, envMapIntensity: 0.35,
      });
      reedMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = reedTimeU;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uTime;')
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float tip = smoothstep(0.15, 1.35, position.y);
            float ph = instanceMatrix[3][0] * 0.31 + instanceMatrix[3][2] * 0.27;
            transformed.x += sin(uTime * 1.85 + ph) * 0.14 * tip;
            transformed.z += cos(uTime * 1.4 + ph * 1.2) * 0.09 * tip;`,
          );
      };
      animators.push((t) => { reedTimeU.value = t; });

      const reedPts = [];
      let rSeed = 77319;
      const rRnd = () => { rSeed = (rSeed * 1664525 + 1013904223) >>> 0; return rSeed / 4294967296; };
      const reedClusters = [
        [-42.5, -5.6, 12], [-42.0, 5.8, 12], [-15.2, -6.5, 10], [-14.8, 6.4, 10],
        [-3.5, -7.8, 10], [-2.8, 7.8, 10], [-29.0, -7.5, 10], [-29.0, 7.6, 10],
        [-22.0, -9.5, 10], [-22.0, 9.5, 10], [-36.0, -9.2, 10], [-36.0, 9.2, 10],
      ];
      for (const [cx, cz, cnt] of reedClusters) {
        for (let i = 0; i < cnt; i++) {
          const rx = cx + (rRnd() - 0.5) * 4.4;
          const rz = cz + (rRnd() - 0.5) * 3.4;
          // Strictly place reeds ONLY in submerged shallow lake water (never stranded on dry grass banks!)
          if (terrain.getHeight(lm.x + rx, lm.z + rz) > 0.10) continue;
          reedPts.push([rx, rz, 0.78 + rRnd() * 0.52, rRnd() * Math.PI * 2]);
        }
      }
      const rDum = new THREE.Object3D();
      if (reedPts.length) {
        const reedInst = new THREE.InstancedMesh(reedGeo, reedMat, reedPts.length);
        reedPts.forEach(([rx, rz, sc, rot], i) => {
          rDum.position.set(rx, waterLocalY - 0.12, rz);
          rDum.rotation.set(0, rot, 0);
          rDum.scale.set(sc, sc * (0.9 + (i % 3) * 0.12), sc);
          rDum.updateMatrix();
          reedInst.setMatrixAt(i, rDum.matrix);
        });
        reedInst.instanceMatrix.needsUpdate = true;
        reedInst.computeBoundingBox(); reedInst.computeBoundingSphere();
        reedInst.userData.noBatch = true;
        g.add(reedInst);
      }

      // 3. Floating water-lily pads & occasional pale pink lotus blooms strictly in open water (睡莲 — 1 single InstancedMesh DC!)
      const padGeo = new THREE.CircleGeometry(0.32, 10, 0.25, Math.PI * 1.86);
      padGeo.rotateX(-Math.PI / 2);
      const padMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, metalness: 0.04, envMapIntensity: 0.9 });
      const padPts = [];
      const padZones = [[-36, -6.5, 16], [-21, -7.2, 16], [-36, 6.8, 16], [-20, 7.2, 16], [-10, -8.5, 14], [-10, 8.5, 14]];
      for (const [cx, cz, cnt] of padZones) {
        for (let i = 0; i < cnt; i++) {
          const px = cx + (rRnd() - 0.5) * 6.5;
          const pz = cz + (rRnd() - 0.5) * 4.2;
          if (terrain.getHeight(lm.x + px, lm.z + pz) > -0.05) continue;
          padPts.push([px, pz, 0.65 + rRnd() * 0.75, rRnd() * Math.PI * 2]);
        }
      }
      if (padPts.length) {
        const padInst = new THREE.InstancedMesh(padGeo, padMat, padPts.length);
        const padCol = new THREE.Color();
        padPts.forEach(([px, pz, sc, rot], i) => {
          rDum.position.set(px, waterLocalY + 0.03, pz);
          rDum.rotation.set(0, rot, 0);
          rDum.scale.setScalar(sc);
          rDum.updateMatrix();
          padInst.setMatrixAt(i, rDum.matrix);
          padCol.set(i % 13 === 0 ? '#f4c6d0' : (i % 2 === 0 ? '#2f5d28' : '#3d7030'));
          padInst.setColorAt(i, padCol);
        });
        padInst.instanceMatrix.needsUpdate = true;
        if (padInst.instanceColor) padInst.instanceColor.needsUpdate = true;
        padInst.computeBoundingBox(); padInst.computeBoundingSphere();
        padInst.userData.noBatch = true;
        g.add(padInst);
      }

      // 4. Animated white waterline foam ripple rings hugging wooden boardwalk pilings & shoreline rocks (1 single InstancedMesh DC — v22 #3!)
      const foamSpots = [];
      for (const px of [-11, -5.5, 0, 5.5, 11]) for (const pz of [-5.2, 5.2]) {
        if (terrain.getHeight(lm.x + px, lm.z + pz) < 0.05) foamSpots.push([px, pz, 0.65]);
      }
      for (const [rx, rz, sc] of revSpots.slice(0, 14)) {
        foamSpots.push([rx, rz, sc * 0.92]);
      }
      if (foamSpots.length) {
        const ringGeo = new THREE.RingGeometry(0.55, 0.88, 16);
        ringGeo.rotateX(-Math.PI / 2);
        const foamMat = new THREE.MeshBasicMaterial({
          color: '#e8f5fa', transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide,
        });
        const foamInst = new THREE.InstancedMesh(ringGeo, foamMat, foamSpots.length);
        foamInst.userData.noBatch = true;
        const fDum = new THREE.Object3D();
        const updateFoam = (t) => {
          for (let i = 0; i < foamSpots.length; i++) {
            const [fx, fz, baseS] = foamSpots[i];
            const ph = (t * 0.55 + i * 0.37) % 1.0;
            const sc = baseS * (0.85 + ph * 0.55);
            fDum.position.set(fx, waterLocalY + 0.025, fz);
            fDum.rotation.set(0, ph * 0.6, 0);
            fDum.scale.set(sc, 1, sc);
            fDum.updateMatrix();
            foamInst.setMatrixAt(i, fDum.matrix);
          }
          foamInst.instanceMatrix.needsUpdate = true;
          foamMat.opacity = 0.18 + Math.sin(t * 2.2) * 0.06;
        };
        updateFoam(0);
        animators.push(updateFoam);
        g.add(foamInst);
      }

      // 5. Warm Jiangnan lakeside wooden lantern bollards at boardwalk corners
      const bollardGlow = new THREE.MeshStandardMaterial({
        color: '#fff6de', emissive: new THREE.Color('#ffca72'), emissiveIntensity: 0.45, roughness: 0.25,
      });
      env.registerLampMaterial(bollardGlow);
      for (const [bx, bz] of [[-11.2, -5.2], [-11.2, 5.2], [11.2, -5.2], [11.2, 5.2]]) {
        const bPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.24), railTimber);
        bPost.position.set(bx, 1.0, bz); bPost.castShadow = true;
        const bGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.18), bollardGlow);
        bGlass.position.set(bx, 1.58, bz);
        const bCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 4), darkEaveTrim);
        bCap.position.set(bx, 1.79, bz); bCap.rotation.y = Math.PI / 4;
        g.add(bPost, bGlass, bCap);
      }
    }

    modelManager?.registerSlot('runxi_lake', {
      anchor: g,
      fallbackGroup: pav,
      landmark: lm,
      defaultTarget: { targetHeight: 8.5, offsetX: 5, offsetY: 0.48 },
    });
    registerTrim(lm,g,modelManager?.loader,isLow,inserts,insertLoads);
    root.add(g);
  }

  // ---------------------------------------------------------
  // 7a. 白帆体育场
  // ---------------------------------------------------------
  if (byId.stadium) {
    const lm = byId.stadium;
    const g = new THREE.Group();
    const gy = terrain.getHeight(lm.x, lm.z);
    g.position.set(lm.x, gy, lm.z);
    g.userData.batchBoundary = true;
    g.userData.cullDist = isLow ? 460 : 720;
    g.userData.cullCenter = [lm.x, lm.z];

    const stFallback = new THREE.Group();
    g.add(stFallback);

    // 与跑道纹理、行人路径共用直段与弧心，避免旧椭圆裁掉外圈。
    const bound=radius+8*laneWidth+3.2;
    const outline=new THREE.Shape();
    outline.absarc(0,straight/2,bound,0,Math.PI,false);
    outline.absarc(0,-straight/2,bound,Math.PI,Math.PI*2,false);
    outline.closePath();
    const surface=new THREE.ExtrudeGeometry(outline,{depth:.85,bevelEnabled:false,curveSegments:48});
    const {position,uv}=surface.attributes;
    for(let i=0;i<position.count;i++){
      uv.setXY(i,.5+position.getX(i)/112.64,.5+position.getY(i)/181.76);
    }
    surface.rotateX(-Math.PI/2);
    const track = new THREE.Mesh(
      surface,
      applyGroundMacroShader(new THREE.MeshStandardMaterial({map:textures.trackOval,roughness:.87}),
        {track:true,finish:"rubber",colorStrength:.09,puddleStrength:.15,roughMin:.74,roughMax:.96}),
    );
    track.position.y = -.575; track.receiveShadow = true;
    g.add(track);
    terrain.addFlatDeck(lm.x,lm.z,bound,straight/2,gy+.275);
    for(const side of [-1,1])terrain.addCircleDeck(lm.x,lm.z+side*straight/2,bound,gy+.275);

    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(68, 108),
      applyGroundMacroShader(new THREE.MeshStandardMaterial({map:textures.soccer,normalMap:textures.grassPbr.normalMap,roughness:.92}),
        {track:true,macroScale:.23,colorStrength:.14,puddleStrength:0,roughMin:.83,roughMax:.96}),
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.y = 0.32; pitch.receiveShadow = true;
    g.add(pitch);
    terrain.addFlatDeck(lm.x, lm.z, 34, 54, gy + 0.32);

    // Real white soccer goalposts at both ends of the pitch (persist directly on g inside Blender stadium.glb!)
    const goalMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.4 });
    for (const gz of [-50, 50]) {
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8), goalMat);
      postL.position.set(-3.7, 1.55, gz);
      const postR = postL.clone(); postR.position.x = 3.7;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 7.5, 8), goalMat);
      bar.rotation.z = Math.PI / 2; bar.position.set(0, 2.8, gz);
      g.add(postL, postR, bar);
      for(const gx of [-3.7,3.7]){
        addLocalBoxCollider(lm,gy,0,gx,1.55,gz,.16,2.5,.16);
        addBuildingBox(g,goalMat,gx,.39,gz+Math.sign(gz)*.82,.08,.08,1.64);
      }
      addLocalBoxCollider(lm,gy,0,0,1.45,gz+Math.sign(gz)*1.45,7.36,2.2,.08);
      const direction = Math.sign(gz);
      const strands = [];
      const floorY = .36, top = 2.69, back = gz + direction * 1.64;
      for (let gx=-3.6; gx<=3.61; gx+=.26) {
        strands.push(gx,floorY,back, gx,top,gz+direction*.41);
        strands.push(gx,top,gz, gx,top,gz+direction*.41);
      }
      for (let i=0;i<=9;i++) {
        const t=i/9, y=THREE.MathUtils.lerp(floorY,top,t);
        const rear=THREE.MathUtils.lerp(back,gz+direction*.41,t);
        strands.push(-3.6,y,rear,3.6,y,rear);
        for (const x of [-3.6,3.6]) strands.push(x,y,gz,x,y,rear);
      }
      const net = new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(strands,3));
      g.add(new THREE.LineSegments(net,new THREE.LineBasicMaterial({color:'#d1c9be',transparent:true,opacity:.68})));
    }

    const seatBlue = new THREE.Color('#91bed2');
    const seatSand = new THREE.Color('#d7aa81');
    const seatRed = new THREE.Color('#a76258');
    const seatMat = new THREE.MeshStandardMaterial({ roughness: 0.66 });
    const seatGeometry = mergeGeometries([
      new THREE.BoxGeometry(0.42, 0.08, 0.43).translate(0, 0.12, 0),
      new THREE.BoxGeometry(0.09, 0.32, 0.43).translate(-0.17, 0.27, 0),
    ]);
    const seats = new THREE.InstancedMesh(seatGeometry, seatMat, 2600);
    const seatDummy = new THREE.Object3D();
    let seatCount = 0;
    const addSeatRow = (x, y, westStand) => {
      const spacing = isLow ? 1.45 : 1.06;
      const rowColor = westStand ? seatRed : seatBlue;
      seatDummy.rotation.y = westStand ? 0 : Math.PI;
      for (let z = -47; z <= 47; z += spacing) {
        if (Math.abs(z) < 2 || Math.abs(Math.abs(z) - 24) < 1.2) continue;
        seatDummy.position.set(x, y, z);
        seatDummy.updateMatrix();
        seats.setMatrixAt(seatCount, seatDummy.matrix);
        seats.setColorAt(seatCount, !westStand && z>24 ? seatSand : rowColor);
        seatCount++;
      }
    };
    const standConcreteMat = v31.castConcrete
      ? applyArchitectureWeatheringShader(makeStoneMat(v31.castConcrete, 1, 1, '#eceae4', 0.84, 0.85), { baseY: 2.2, aoHeight: 2.5, aoDarken: 0.22 })
      : paleGranite;
    // Authentic staggered running-bond brick forecourt apron west of Baifan Stadium stands (matching NCU 360° Stadium!)
    if (v31.stadiumBrick) {
      const stBrickMat = applyGroundMacroShader(
        makeStoneMat(v31.stadiumBrick, 1, 1, '#ded9d0', 0.82, 0.95),
        { finish:"pavers", macroScale: 0.055, colorStrength: 0.14, roughMin: 0.48, roughMax: 0.88, puddleStrength: 0.58 },
      );
      finishSurface(stBrickMat,'pavers');
      const brickForecourt = new THREE.Mesh(new THREE.BoxGeometry(26, 0.44, 118), stBrickMat);
      brickForecourt.position.set(-86, -0.02, 0); brickForecourt.receiveShadow = true;
      g.add(brickForecourt);
      terrain.addFlatDeck(lm.x - 86, lm.z, 13, 59, gy + 0.20);
    }
    if(v31.castConcrete)finishSurface(standConcreteMat,'concrete');
    const standBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16, 104), standConcreteMat);
    standBack.position.set(-72, 5, 0); standBack.castShadow = true;
    stFallback.add(standBack);
    for (let t = 0; t < 10; t++) {
      const tx = -56.5 - t * 1.5;
      const th = 1.6 + t * 1.1;
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.65, th + 2.5, 104), standConcreteMat);
      step.position.set(tx, (th - 2.5) / 2, 0); step.receiveShadow = true;
      const riser = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 104), darkGranite);
      riser.position.set(tx + 0.82, th - 0.35, 0);
      addSeatRow(tx, th, true);
      stFallback.add(step, riser);
    }
    physics.addBox(lm.x - 64, gy + 6, lm.z, 9.5, 6, 52, 0, 'exterior');

    for (let t = 0; t < 5; t++) {
      const tx = 58.5 + t * 1.6;
      const th = 1.2 + t * 0.95;
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.7, th + 2.2, 98), standConcreteMat);
      step.position.set(tx, (th - 2.2) / 2, 0);
      addSeatRow(tx, th, false);
      stFallback.add(step);
    }
    physics.addBox(lm.x + 64, gy + 3, lm.z, 6, 3, 49, 0, 'exterior');
    // 航拍 01:40，靠体育馆的弯道有分色看台。分段留出正对连廊的入口。
    const sector=Math.PI/24;
    for(let i=-11;i<=10;i++){
      const angle=(i+.5)*sector;
      if(i===0||i===1||i===-6||i===7)continue;
      const section=new THREE.Group();
      section.position.z=straight/2;
      section.rotation.y=angle;
      stFallback.add(section);
      for(let j=0;j<5;j++){
        const r=53+j*1.38,h=1.15+j*.92;
        const width=2*r*Math.tan(sector/2);
        addBuildingBox(section,standConcreteMat,0,h*.5-.24,r,width,h+.48,1.4);
        const count=isLow?5:8;
        for(let s=0;s<count;s++){
          const x=((s+.5)/count-.5)*(width-.44);
          seatDummy.position.set(x*Math.cos(angle)+r*Math.sin(angle),h,straight/2+r*Math.cos(angle)-x*Math.sin(angle));
          seatDummy.rotation.y=angle+Math.PI/2;
          seatDummy.updateMatrix();
          seats.setMatrixAt(seatCount,seatDummy.matrix);
          seats.setColorAt(seatCount++,i<-7?seatRed:i>=6?seatSand:seatBlue);
        }
      }
      addLocalBoxCollider(lm,gy,0,55.76*Math.sin(angle),2.6,straight/2+55.76*Math.cos(angle),7.38,5.2,6.92,angle);
    }
    seats.count = seatCount;
    stFallback.add(seats);

    const sailPitch = 11.5;
    const sailGeo = new THREE.PlaneGeometry(24, sailPitch, 12, 8);
    const sp = sailGeo.attributes.position;
    for (let k = 0; k < sp.count; k++) {
      const u = sp.getX(k) / 12, v = sp.getY(k) / (sailPitch / 2);
      sp.setZ(k, (1 - u * u) * 2.1 + u * 2.2 - v * v * 1.15);
    }
    sailGeo.computeVertexNormals();
    for (let i = -4; i <= 4; i++) {
      const sz = i * sailPitch;
      const canopy = new THREE.Mesh(sailGeo, sailMembrane);
      canopy.rotation.x = -Math.PI / 2 + 0.14; canopy.position.set(-59, 17.6, sz); canopy.castShadow = true;
      stFallback.add(canopy);
      if (i % 2 !== 0) continue;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 25, 10), brushedSteel);
      mast.position.set(-70, 12.5, sz); mast.rotation.z = -0.18; mast.castShadow = true;
      // Sculpted steel arch truss rib & bold high-contrast diagonal tension-stay cables anchoring every White Sail canopy!
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-72.2, 14.95, sz),
        new THREE.Vector3(-59.0, 19.25, sz),
        new THREE.Vector3(-46.8, 19.55, sz),
      ]);
      const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 12, 0.28, 6, false), portalFrameMat);
      const cableF = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(-72.2, 25.0, sz), new THREE.Vector3(-47.5, 19.0, sz + 5.5)), 2, 0.08, 5, false),
        portalFrameMat,
      );
      const cableB = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(-72.2, 25.0, sz), new THREE.Vector3(-47.5, 19.0, sz - 5.5)), 2, 0.08, 5, false),
        portalFrameMat,
      );
      const backStay = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(-72.2, 25.0, sz), new THREE.Vector3(-79.5, 1.0, sz)), 2, 0.13, 5, false),
        portalFrameMat,
      );
      stFallback.add(mast, rib, cableF, cableB, backStay);
      addLocalBoxCollider(lm, gy, 0, -70, 12.5, sz, 0.78, 25, 0.78);
    }

    const floodBulb = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: new THREE.Color('#fff7dc'), emissiveIntensity: 0 });
    env.registerLampMaterial(floodBulb);
    for (const [tx, tz] of [[-58, -72], [58, -72], [-58, 72], [58, 72]]) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.78, 30, 10), brushedSteel);
      mast.position.set(tx, 15, tz);
      addLocalBoxCollider(lm,gy,0,tx,15,tz,1.42,30,1.42);
      const bank=new THREE.Group();
      addBuildingBox(bank,portalFrameMat,0,0,0,5.4,3.2,.32);
      for(let row=-1;row<=1;row++) for(let col=-2;col<=2;col++){
        addBuildingBox(bank,brushedSteel,col,row,.22,.88,.85,.34);
        addBuildingBox(bank,floodBulb,col,row,.42,.72,.68,.065);
      }
      bank.position.set(tx, 30, tz); bank.lookAt(0, 2, 0);
      stFallback.add(mast, bank);
    }

    modelManager?.registerSlot('stadium', {
      anchor: g,
      fallbackGroup: stFallback,
      landmark: lm,
      defaultTarget: { targetWidth: 165 },
    });
    registerTrim(lm,g,modelManager?.loader,isLow,inserts,insertLoads);
    root.add(g);
  }

  // ---------------------------------------------------------
  // 7b. 综合体育馆：正面通长银檐，侧面波形屋盖与外露斜撑。
  // ---------------------------------------------------------
  if (byId.gym_arena) {
    const lm = byId.gym_arena;
    const g = new THREE.Group();
    const gy = terrain.getHeight(lm.x, lm.z);
    g.position.set(lm.x, gy, lm.z);
    g.userData.batchBoundary = true;
    g.userData.cullDist = isLow ? 460 : 700;
    g.userData.cullCenter = [lm.x, lm.z];

    // Full paved wet-granite entrance plaza (zero bare grass under spawn or entrance!)
    const gymPlazaMat = applyGroundMacroShader(
      makeStoneMat(plazaPbr, 26, 28, '#f0eeea', 0.74, 0.55),
      { pavingCells:6, cutStone: true, macroScale: 0.045, colorStrength: 0.15, roughMin: 0.40, roughMax: 0.84, puddleStrength: 0.72, puddleScale: 0.052 },
    );
    const gymPlaza = new THREE.Mesh(new THREE.BoxGeometry(112, 0.72, 152), gymPlazaMat);
    gymPlaza.position.set(0, -0.02, 34); gymPlaza.receiveShadow = true;
    g.add(gymPlaza);
    terrain.addFlatDeck(lm.x, lm.z + 34, 56, 76, gy + 0.34);
    // 广场东缘分两级落地，保留向北绕开体育馆的通道。
    paveConnections(g,lm,gy,terrain,gymPlazaMat,darkGranite,false);
    const exitZ=gymExit[1]-lm.z;
    addBuildingBox(g,paleGranite,57,-.04,exitZ,2,.42,7);
    terrain.addFlatDeck(gymExit[0],gymExit[1],1,3.5,gy+.17);
    for(const [x,y] of [[55.83,.34],[57.83,.17]])
      addBuildingBox(g,darkGranite,x,y,exitZ,.13,.014,7);
    for(const side of [-1,1]){
      for(const x of [-9.2,9.2])
        addBuildingBox(g,darkGranite,x+side*3,.34,67,.22,.014,46);
      addBuildingBox(g,darkGranite,36.6,.34,exitZ+side*3,38.8,.014,.22);
    }

    // 与八块球场共用找平层，步道两端按底图估计。
    const pathY=terrain.getHeight(1043,-647)+.064;
    addBuildingBox(g,gymPlazaMat,1043-lm.x,pathY-gy-.085,-647-lm.z,6.8,.17,108);
    terrain.addFlatDeck(1043,-647,3.4,54,pathY);
    for(const side of [-1,1])
      addBuildingBox(g,darkGranite,1043-lm.x+side*3.28,pathY-gy,-647-lm.z,.16,.014,108);
    const gymFallback = new THREE.Group();
    g.add(gymFallback);
    const gymGlass = makeRealFacadeMat('glass_curtain', 5.2, 1.6, '#d6e6f2');
    gymGlass.roughness = 0.14;
    gymGlass.metalness = 0.68;
    gymGlass.envMapIntensity = 2.05;
    const zincSet = v31.gymZincRib ? clonePbrSet(v31.gymZincRib, 12, 2.2) : null;
    const silverShell = new THREE.MeshStandardMaterial({
      map: zincSet?.map || surfaces.zinc || null,
      normalMap: zincSet?.normalMap || null,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: zincSet?.roughnessMap || null,
      color: '#e5e8ec', metalness: 0.46, roughness: 0.44, envMapIntensity: 1.35,
    });
    const fasciaSet = v31.gymZincRib ? clonePbrSet(v31.gymZincRib, 16, 1.0) : null;
    const fascia = new THREE.MeshStandardMaterial({
      map: fasciaSet?.map || null,
      normalMap: fasciaSet?.normalMap || null,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: fasciaSet?.roughnessMap || null,
      color: '#dcded9', roughness: 0.56, metalness: 0.30, envMapIntensity: 1.2,
    });
    const fasciaJoint = new THREE.MeshStandardMaterial({ color: '#a8abae', roughness: 0.74, metalness: 0.18 });
    const structure = v31.castConcrete
      ? applyArchitectureWeatheringShader(makeStoneMat(v31.castConcrete, 6, 2, '#e6e4dc', 0.82, 0.82), { baseY: 2.4, aoHeight: 2.2, aoDarken: 0.22 })
      : new THREE.MeshStandardMaterial({ color: '#e2e1d9', roughness: 0.79 });
    const tintedPane = new THREE.MeshStandardMaterial({
      color: '#6b91a8', metalness: 0.42, roughness: 0.18, envMapIntensity: 1.65,
    });
    const archHeight = (z) => 14.8 + 4.4 * Math.exp(-((z - 1) ** 2) / 420);
    const makeWave = (halfDepth, width, thickness, material) => {
      const profile = new THREE.Shape();
      profile.moveTo(-halfDepth, Math.max(2.9, archHeight(-halfDepth) - thickness));
      for (let i = 1; i <= 32; i++) {
        const z = halfDepth * (i / 16 - 1);
        profile.lineTo(z, Math.max(2.9, archHeight(z) - thickness));
      }
      for (let i = 0; i <= 32; i++) {
        const z = halfDepth * (1 - i / 16);
        profile.lineTo(z, archHeight(z));
      }
      profile.closePath();
      const geometry = new THREE.ExtrudeGeometry(profile, { depth: width, bevelEnabled: false });
      geometry.translate(0, 0, -width * 0.5);
      geometry.rotateY(-Math.PI / 2);
      const wave = new THREE.Mesh(geometry, material);
      wave.castShadow = true; wave.receiveShadow = true;
      gymFallback.add(wave);
      return wave;
    };
    makeWave(37.65, 86.6, 1.0, silverShell);

    addBuildingBox(gymFallback, structure, 0, 1.55, 0, 82, 3.1, 65.8);
    addBuildingBox(gymFallback, gymGlass, 0, 8.4, 0, 79, 12.3, 66.4);
    addBuildingBox(gymFallback, fascia, 0, 13.53, 35.55, 88.4, 3.56, 4.9);
    addBuildingBox(gymFallback, fasciaJoint, 0, 14.52, 38.034, 88.1, 0.05, 0.02);
    for (let x = -42; x <= 42; x += 3.5) {
      addBuildingBox(gymFallback, fasciaJoint, x, 14.89, 38.034, 0.04, 0.71, 0.02);
    }
    for (let col = 0; col < 28; col++) {
      const x = -39.2 + col * 2.8;
      if (col % 5 === 1 || col % 7 === 2) {
        addBuildingBox(gymFallback, tintedPane, x + 1.4, 9.8, 33.24, 2.73, 2.52, 0.07);
      }
      addBuildingBox(gymFallback, portalFrameMat, x, 8.0, 33.3, 0.065, 10.9, 0.13);
    }
    for (const y of [4.5, 7.15, 9.8, 12.45]) {
      addBuildingBox(gymFallback, portalFrameMat, 0, y, 33.3, 79.1, 0.075, 0.16);
    }
    for (const side of [-1, 1]) {
      const edge = makeWave(37.8, 0.88, 1.85, fascia);
      edge.position.x = side * 43.78;
      const wall = makeWave(32.9, 0.25, 15.8, gymGlass);
      wall.position.x = side * 39.57;
      addBuildingBox(gymFallback, structure, side * 27.1, 3.10, 34.35, 20.2, 1.08, 2.1);
      addLocalBoxCollider(lm, gy, 0, side * 27.1, 3.1, 34.35, 20.2, 1.08, 2.1);
      addBuildingBox(gymFallback, structure, side * 41.8, 1.75, 0, 2.3, 3.05, 74.6);
      addLocalBoxCollider(lm, gy, 0, side * 41.8, 1.75, 0, 2.3, 3.05, 74.6);
      for (const y of [5.7, 8.9, 12.1]) {
        addBuildingBox(gymFallback, portalFrameMat, side * 39.72, y, 0, 0.13, 0.08, 65.8);
      }
      for (let z = -31.7; z < 32; z += 2.44) {
        const top = archHeight(z) - 0.85;
        addBuildingBox(gymFallback, portalFrameMat, side * 39.72, (top + 3) / 2, z, 0.13, top - 3, 0.075);
      }
      for (let i = 0; i < 12; i++) {
        const z = -36.6 + (i + i % 2) * 6.1;
        const lowY = 3.0;
        const highZ = -36.6 + (i + (i % 2 === 0 ? 1 : 0)) * 6.1;
        const highY = archHeight(highZ) - 0.65;
        const brace = addBuildingBox(gymFallback, structure, side * 42.1, (lowY + highY) / 2, (z + highZ) / 2,
          1.15, Math.hypot(highY - lowY, highZ - z), 0.95, true);
        brace.rotation.x = Math.atan2(highZ - z, highY - lowY);
        addLocalBoxCollider(lm, gy, 0, side * 42.1, 3.4, z + Math.sign(highZ - z) * 0.6, 1.25, 2.8, 2);
      }
    }

    // Two broad granite flights converge on the glazed entrance landing.
    const stairCount = 15;
    const stairRise = 0.18;
    const stairRun = 0.48;
    const landingTop = 0.34 + stairCount * stairRise;
    const landingFront = 36.6;
    const stairWidth = 15.6;
    const stairCenterX = 9.2;
    for (const x of [-stairCenterX, stairCenterX]) {
      for (let i = 0; i < stairCount; i++) {
        const stepDepth = (stairCount - i) * stairRun;
        const top = 0.34 + (i + 1) * stairRise;
        const z = landingFront + stepDepth / 2;
        const step = new THREE.Mesh(createBeveledBoxGeometry(stairWidth, top, stepDepth, 0.023, { uTile: 3, vTile: 2 }), paleGranite);
        step.position.set(x, top / 2, z);
        step.receiveShadow = true;
        gymFallback.add(step);
        addLocalDeck(lm, gy, 0, x, z, stairWidth, stepDepth, top);
      }
    }
    for (let i = 0; i < stairCount; i++) {
      const depth = (stairCount - i) * stairRun;
      const top = 0.34 + (i + 1) * stairRise;
      addBuildingBox(gymFallback, paleGranite, 0, top / 2, landingFront + depth / 2, 2.2, top, depth);
      // 两道扶手间同样有实体台阶。缺少中间这组台面会使导航误判为断崖。
      addLocalDeck(lm,gy,0,0,landingFront+depth/2,2.2,depth,top);
    }
    const landing = new THREE.Mesh(createBeveledBoxGeometry(34, landingTop, 3.8, 0.04), paleGranite);
    landing.position.set(0, landingTop / 2, 34.7);
    landing.receiveShadow = true;
    gymFallback.add(landing);
    addLocalDeck(lm, gy, 0, 0, 34.7, 34, 3.8, landingTop);
    for (const x of [-17.2, -1.3, 1.3, 17.2]) {
      const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.18, 7.9), brushedSteel);
      handrail.position.set(x, (landingTop + 0.34) / 2 + 0.94, landingFront + 3.6);
      handrail.rotation.x = Math.atan2(stairRise, stairRun);
      gymFallback.add(handrail);
      for (let i = 0; i < 4; i++) {
        const z = landingFront + 0.24 + i * 2.16;
        const stairY = landingTop - (z - landingFront) * stairRise / stairRun;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.95, 0.11), brushedSteel);
        post.position.set(x, stairY + 0.48, z);
        gymFallback.add(post);
        addLocalBoxCollider(lm, gy, 0, x, stairY + 0.48, z, 0.14, 0.96, 0.14);
      }
      addLocalBoxCollider(lm, gy, 0, x, 2.1, landingFront + 3.6, 0.15, 3.55, 7.2);
    }
    for (const z of [landingFront + 1.9, landingFront + 3.5, landingFront + 5.0]) {
      const top = landingTop - (z - landingFront) * stairRise / stairRun + 0.27;
      const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.68, 0.47, 14), structure);
      planter.position.set(0, top - 0.235, z);
      gymFallback.add(planter);
      addLocalBoxCollider(lm, gy, 0, 0, top / 2, z, 1.68, top, 1.53);
      const shrub = propLib?.cloneProp('shrub', { x: 0, y: top, z, scale: 0.87 });
      if (shrub) gymFallback.add(shrub);
    }
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 2.1),
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('体 育 馆', { bg: 'transparent', fg: '#e7c36d', w: 900, h: 148, fontSize: 110, shadow: false }),
        alphaTest: 0.35, roughness: 0.42,
      }),
    );
    sign.position.set(0, 8.86, 33.42);
    gymFallback.add(sign);
    addBuildingBox(gymFallback, structure, 0, landingTop + 2.89, 33.6, 16.5, 0.33, 0.7);
    for (const x of [-8, -4, 4, 8]) {
      addBuildingBox(gymFallback, structure, x, landingTop + 1.42, 33.6, 0.33, 2.84, 0.7);
      addLocalBoxCollider(lm, gy, 0, x, landingTop + 1.42, 33.6, 0.33, 2.84, 0.7);
    }
    // Interactive sliding glass doorway stays directly on g inside Blender gym_arena.glb's exact entrance portal!
    addEntryPortal(g, 0, landingTop, 33.58, 0, { variant: 'gym', width: 7.2, height: 2.8, bays: 3 });
    addLocalDeck(lm, gy, 0, 0, 33.95, 11.8, 2.2, landingTop + 0.16);
    physics.addBox(lm.x, gy + 8, lm.z, 40.65, 8, 32.9, 0, 'exterior');

    modelManager?.registerSlot('gym_arena', {
      anchor: g,
      fallbackGroup: gymFallback,
      landmark: lm,
      defaultTarget: { targetWidth: 88 },
    });
    registerTrim(lm,g,modelManager?.loader,isLow,inserts,insertLoads);
    root.add(g);
  }

  // ---------------------------------------------------------
  // 8. 学生食堂：三层浅墙、带粉红边框的窗列与局部退进的入口。
  // ---------------------------------------------------------
  if (byId.canteen) {
    const lm = byId.canteen;
    const g = new THREE.Group();
    const gy = terrain.getHeight(lm.x, lm.z);
    g.position.set(lm.x, gy, lm.z);
    g.rotation.y = Math.PI / 2;
    g.userData.batchBoundary = true;
    g.userData.cullDist = isLow ? 420 : 620;
    g.userData.cullCenter = [lm.x, lm.z];

    // Full paved wet-granite dining terrace plaza (zero bare grass under doorway or spawn!)
    const canPlazaMat = applyGroundMacroShader(
      makeStoneMat(plazaPbr, 20, 22, '#f2ebe3', 0.74, 0.55),
      { pavingCells:6, cutStone: true, macroScale: 0.048, colorStrength: 0.14, roughMin: 0.42, roughMax: 0.84, puddleStrength: 0.65, puddleScale: 0.055 },
    );
    const canPlaza = new THREE.Mesh(new THREE.BoxGeometry(74, 0.56, 86), canPlazaMat);
    canPlaza.position.set(0, -0.06, 16); canPlaza.receiveShadow = true;
    g.add(canPlaza);
    terrain.addFlatDeck(lm.x + 16, lm.z, 43, 37, gy + 0.22);

    const canFallback = new THREE.Group();
    g.add(canFallback);
    const turn = g.rotation.y;
    const canWall = applyArchitectureWeatheringShader(
      makeStoneMat(v31.castConcrete || withSurface(textures.archStone, surfaces.sandConcrete), 8, 2.5, '#ede4d8', 0.82, 0.72),
      { baseY: 2.4, aoHeight: 2.7, aoDarken: 0.19, weatherStrength: 0.17 },
    );
    const trim = new THREE.MeshStandardMaterial({ color: '#ae7e6e', roughness: 0.79 });
    const windowFrame = new THREE.MeshStandardMaterial({ color: '#d1cec4', roughness: 0.7 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#837f76', roughness: 0.94 });
    const entryRed = new THREE.MeshStandardMaterial({ color: '#a64e40', roughness: 0.78 });
    // 餐厅侧翼采用暖色竖向分隔和浅色窗间带，保护主入口净空。
    for(const side of [-1,1]){
      for(const z of [-23,-15,-7,1,9,17,25])
        addBuildingBox(canFallback,entryRed,side*24.09,7.34,z,.29,7.52,.42);
      addBuildingBox(canFallback,canWall,side*24.13,7.39,1,.38,.29,49);
    }
    const mainWidth = 48;
    const mainDepth = 54;
    const frontZ = mainDepth / 2;
    const entryX = 3.8;
    const entryWidth = 7.2;
    const vestibuleDepth = 2.15;
    addBuildingBox(canFallback, canWall, 0, 5.65, -vestibuleDepth / 2, mainWidth, 11.3, mainDepth - vestibuleDepth, true);
    addLocalBoxCollider(lm, gy, turn, 0, 5.65, -vestibuleDepth / 2, mainWidth, 11.3, mainDepth - vestibuleDepth);
    addBuildingBox(canFallback, canWall, 0, 7.55, frontZ - 1.06, mainWidth, 7.5, 2.12, true);
    for (const [edge, opening] of [[-24, entryX - entryWidth / 2], [24, entryX + entryWidth / 2]]) {
      const width = Math.abs(opening - edge);
      const x = (edge + opening) * 0.5;
      addBuildingBox(canFallback, canWall, x, 1.91, frontZ - 1.06, width, 3.82, 2.12);
      addLocalBoxCollider(lm, gy, turn, x, 1.91, frontZ - 1.06, width, 3.82, 2.12);
    }

    // Flat concrete roof with a small raised stair bulkhead and a taller sign pier.
    addBuildingBox(canFallback, roofMat, 0, 11.4, 0, 48.25, 0.28, 54.25);
    for (const z of [-27, 27]) addBuildingBox(canFallback, canWall, 0, 11.93, z, 48.6, 1.05, 0.42, true);
    for (const x of [-24, 24]) addBuildingBox(canFallback, canWall, x, 11.93, 0, 0.42, 1.05, 54, true);
    addBuildingBox(canFallback, canWall, -16, 12.86, -18, 6.2, 2.9, 5.3, true);
    addBuildingBox(canFallback, roofMat, -16, 14.38, -18, 6.5, 0.22, 5.65);
    addBuildingBox(canFallback, canWall, 17.8, 8.1, frontZ + 0.12, 5.9, 8.9, 0.67, true);
    addLocalBoxCollider(lm, gy, turn, 17.8, 4.7, frontZ + 0.12, 5.9, 2.1, 0.67);

    const addDiningFace = (x, z, rotation, bays, bayWidth, front = false) => {
      const face = new THREE.Group();
      face.position.set(x, 0, z);
      face.rotation.y = rotation;
      canFallback.add(face);
      for (const bx of bays) {
        const border = bayWidth - 0.55;
        for (const x of [bx - border / 2, bx + border / 2]) {
          addBuildingBox(face, trim, x, 7.45, 0.03, 0.19, 6.85, 0.17);
        }
        for (const y of [4.12, 10.78]) addBuildingBox(face, trim, bx, y, 0.03, border, 0.19, 0.17);
        for (const y of [5.45, 9.14]) {
          addFramedWindow(face, windowFrame, roomIndex("dining",bx,y,Math.sign(rotation)), bx, y, bayWidth - 1.28, 1.72, 3);
          if(!front && !isLow){
            const shade=addBuildingBox(face,windowFrame,bx,y+1.02,.34,bayWidth-.91,.075,.68);
            shade.rotation.x=.13;
            for(const side of [-1,1])
              addBuildingBox(face,trim,bx+side*(bayWidth/2-.7),y+.91,.31,.07,.16,.48);
          }
          addBuildingBox(face, canWall, bx, y - 0.91, 0.2, bayWidth - 1.03, 0.14, 0.43);
        }
        if (!front || Math.abs(bx - entryX) > entryWidth * 0.5 + bayWidth * 0.5) {
          addFramedWindow(face, windowFrame, roomIndex("dining",bx,1.95,Math.sign(rotation)), bx, 1.95, bayWidth - 1.15, 2.36, 3);
        }
      }
    };
    addDiningFace(0, frontZ + 0.21, 0, [-20, -14.2, -8.4, -2.6, 3.2, 9, 22.3], 4.65, true);
    for (const side of [-1, 1]) {
      addDiningFace(side * 24.2, 0, side * Math.PI / 2, [-22.4, -16.8, -11.2, -5.6, 0, 5.6, 11.2, 16.8, 22.4], 5.6);
    }
    addDiningFace(0, -27.08, Math.PI, [-18, -11, -4, 4, 11, 18], 6.3);

    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 6.75), new THREE.MeshStandardMaterial({
      map: makeSignTexture('学生食堂', {
        bg: 'transparent', fg: '#954e41', w: 224, h: 536, fontSize: 86, vertical: true, shadow: false,
      }), alphaTest: 0.35, roughness: 0.78,
    }));
    sign.position.set(17.8, 8.2, frontZ + 0.47);
    canFallback.add(sign);
    addBuildingBox(canFallback, entryRed, entryX, 3.97, frontZ - 0.47, 8.56, 0.54, 2.18, true);
    // 雨棚下方的分格、滴水线与入口外侧踏步警示条。
    for(let i=-5;i<=5;i++)
      addBuildingBox(canFallback,windowFrame,entryX+i*.77,3.694,frontZ-.46,.046,.036,2.12);
    addBuildingBox(canFallback,trim,entryX,3.72,frontZ+.65,8.57,.12,.07);
    const entranceZ = frontZ - 1.0;
    const stepTop = 0.22 + 3 * 0.16;
    for (let st = 0; st < 3; st++) {
      const top = 0.22 + (st + 1) * 0.16;
      const near = entranceZ - 0.5;
      const far = frontZ + 2.6 - st * 0.54;
      addBuildingBox(canFallback, paleGranite, entryX, top * 0.5, (near + far) / 2, 9.4, top, far - near);
      addLocalDeck(lm, gy, turn, entryX, (near + far) / 2, 9.4, far - near, top);
      for(const shift of [.06,.12])
        addBuildingBox(canFallback,darkGranite,entryX,top+.003,far-shift,9.36,.008,.024);
    }
    addEntryPortal(canFallback, entryX, stepTop, entranceZ, 0, { variant: 'canteen', width: 5.9, height: 2.65, bays: 2 });
    addLocalDeck(lm, gy, turn, entryX, entranceZ + 0.45, 7.3, 2.2, stepTop + 0.16);
    const vestibuleTop = stepTop + 0.16;
    addBuildingBox(canFallback, darkGranite, entryX, vestibuleTop / 2, entranceZ - 0.92, 6.95, vestibuleTop, 0.66);
    addLocalDeck(lm, gy, turn, entryX, entranceZ - 0.92, 6.95, 0.66, vestibuleTop);

    modelManager?.registerSlot('canteen', {
      anchor: g,
      fallbackGroup: canFallback,
      landmark: lm,
      defaultTarget: { targetWidth: 52 },
    });
    root.add(g);
  }

  // ---------------------------------------------------------
  // 9. 修贤园公寓：米白外墙、封闭阳台、砖红基座与端墙小窗。
  // ---------------------------------------------------------
  if (byId.dorm_zone) {
    const lm = byId.dorm_zone;
    const g = new THREE.Group();
    const gy = terrain.getHeight(lm.x, lm.z);
    g.position.set(lm.x, gy, lm.z);
    g.userData.batchBoundary = true;
    g.userData.cullDist = isLow ? 420 : 620;
    g.userData.cullCenter = [lm.x, lm.z];

    // Full paved residential granite/concrete courtyard directly in front of the 58m South balcony facade (ZERO bare grass under spawn!)
    const dormCourtMat = applyGroundMacroShader(
      makeStoneMat(plazaPbr, 24, 22, '#f2eee8', 0.76, 0.55),
      { pavingCells:6, cutStone: true, macroScale: 0.05, colorStrength: 0.14, roughMin: 0.44, roughMax: 0.84, puddleStrength: 0.58, puddleScale: 0.055 },
    );
    const dormCourt = new THREE.Mesh(new THREE.BoxGeometry(88, 0.56, 76), dormCourtMat);
    dormCourt.position.set(0, -0.06, 20); dormCourt.receiveShadow = true;
    g.add(dormCourt);
    terrain.addFlatDeck(lm.x, lm.z + 20, 44, 38, gy + 0.22);
    // 宿舍东侧通往食堂，石材收边在原道路前止步。
    paveConnections(g,lm,gy,terrain,dormCourtMat,darkGranite,true);
    const linkX=dormLink[0]-lm.x;
    addBuildingBox(g,dormCourtMat,linkX,-.14,-24,5,.5,12);
    terrain.addFlatDeck(dormLink[0],dormLink[1]-6,2.5,6,gy+.11);
    for(const side of [-1,1]){
      addBuildingBox(g,darkGranite,linkX+side*2.3,.11,-24,.24,.015,12);
      addBuildingBox(g,darkGranite,linkX+side*2.3,.22,-2.15,.24,.015,31.7);
      addBuildingBox(g,darkGranite,11.1,.22,16+side*2.3,49.2,.015,.24);
    }
    for(const z of [-17.8,13.7]){
      addBuildingBox(g,darkGranite,linkX,.22,z,4.38,.014,.3);
      for(let i=-16;i<=16;i++)
        addBuildingBox(g,brushedSteel,linkX+i*.13,.23,z,.058,.012,.28);
    }

    // 步道外侧的分段树池，留出横向通道。树种和间距为场景估算。
    const leaves=new THREE.MeshStandardMaterial({color:'#597548',roughness:.95});
    const crown=new THREE.IcosahedronGeometry(1,isLow?0:1);
    const shrub=(x,y,z,w,h,d)=>{
      const plant=new THREE.Mesh(crown,leaves);
      plant.position.set(x,y,z);plant.scale.set(w,h,d);
      plant.rotation.y=x*2.7;
      plant.castShadow=!isLow;plant.receiveShadow=true;g.add(plant);
    };
    for(const [x,z] of dormTrees){
      addBuildingBox(g,darkGranite,x,.4,z,2.25,.36,4.5,true);
      addBuildingBox(g,paleGranite,x,.58,z,2.36,.09,4.62);
      addLocalBoxCollider(lm,gy,0,x,.65,z,2.36,.9,4.62);
      addLocalBoxCollider(lm,gy,0,x,2,z,.26,3.6,.26);
      for(let k=-2;k<=2;k++)shrub(x+.25*Math.sin(k+x),.75,z+.77*k,.76,.38,.68);
    }
    const dormFallback = new THREE.Group();
    g.add(dormFallback);
    const dormPlinth = applyArchitectureWeatheringShader(
      makeStoneMat(v31.terracottaTile || withSurface(textures.archStone, surfaces.dormBrick), 1, 1, '#d8beb4', 0.82, 0.92),
      { baseY: 2.35, aoHeight: 2.2, aoDarken: 0.22, weatherStrength: 0.11 },
    );
    const dormWall = applyArchitectureWeatheringShader(
      makeStoneMat(v31.castConcrete || { map: surfaces.whiteRender || textures.whiteGateStone, normalMap: textures.archStone.normalMap, roughnessMap: textures.archStone.roughnessMap }, 1, 1, '#ede6d6', 0.82, 0.72),
      { baseY: 2.35, aoHeight: 3.4, aoDarken: 0.15, weatherStrength: 0.16 },
    );
    finishSurface(dormPlinth,'brick');
    finishSurface(dormWall,'concrete');
    const windowFrame = new THREE.MeshStandardMaterial({ color: '#d6d2c7', roughness: 0.67 });
    const windowTint = makeRealFacadeMat('glass_curtain', 1.0, 0.5, '#9eb0b8');
    windowTint.roughness = 0.28;
    windowTint.metalness = 0.32;
    windowTint.envMapIntensity = 1.35;
    const condenser=condenserMaterial(), grille=new THREE.PlaneGeometry(.62,.395);
    const acCase = new THREE.MeshStandardMaterial({ color: '#c9c8bd', roughness: 0.77 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#938477', roughness: 0.92 });
    const roofSolar = new THREE.MeshStandardMaterial({ map: textures.solarPanel, roughness: 0.4, metalness: 0.22 });
    const front = 8;
    const height = 18.85;
    const entryX = -11.15;
    const entryWidth = 4.85;

    addBuildingBox(dormFallback, dormWall, 0, height / 2, -0.8, 58, height, 14.4, true);
    addLocalBoxCollider(lm, gy, 0, 0, height / 2, -0.8, 58, height, 14.4);
    addBuildingBox(dormFallback, dormWall, 0, (height + 3.2) / 2, 7.2, 58, height - 3.2, 1.6, true);
    for (const [end, jamb] of [[-29, entryX - entryWidth / 2], [29, entryX + entryWidth / 2]]) {
      const width = Math.abs(end - jamb);
      const x = (end + jamb) / 2;
      addBuildingBox(dormFallback, dormPlinth, x, 1.52, 7.19, width, 3.04, 1.62);
      addLocalBoxCollider(lm, gy, 0, x, 1.52, 7.19, width, 3.04, 1.62);
    }
    addBuildingBox(dormFallback, dormPlinth, 0, 0.81, -8.04, 58, 1.62, 0.14);
    addBuildingBox(dormFallback, roofMat, 0, height + 0.2, 0, 59, 0.4, 16.7, true);
    for (const z of [-8.17, 8.17]) {
      addBuildingBox(dormFallback, dormWall, 0, height + 0.5, z, 58.95, 0.55, 0.31, true);
    }
    for (const x of [-28.4, 28.4]) {
      addBuildingBox(dormFallback, dormWall, x, height + 1.02, -3, 2.85, 2.25, 4.6, true);
      addBuildingBox(dormFallback, roofMat, x, height + 2.19, -3, 3.1, 0.22, 4.9);
    }
    for (let x = -23; x <= 23; x += 4.6) {
      const panel = addBuildingBox(dormFallback, roofSolar, x, height + 0.93, -0.4, 4.2, 0.16, 3.55);
      panel.rotation.x = 0.24;
      // 02:12 宿舍楼顶连续倾斜集热板，支架与板面按同一坡度定位。
      for(const dx of [-1.86,1.86]){
        addBuildingBox(dormFallback,brushedSteel,x+dx,height+.865,-1.9,.08,.93,.08);
        addBuildingBox(dormFallback,brushedSteel,x+dx,height+.47,1.1,.08,.14,.08);
      }
      for(const dx of [-2.07,0,2.07]){
        const rail=addBuildingBox(dormFallback,brushedSteel,x+dx,height+1.01,-.38,.056,.056,3.56);
        rail.rotation.x=.24;
      }
    }
    // 5 symmetrical dark-slate pitched gable attic dormers along the 6F dormitory roofline (matching NCU 360° Xiuxian Dorm!)
    {
      const slateRoofMat = new THREE.MeshStandardMaterial({ color: '#38414d', roughness: 0.76, metalness: 0.12 });
      for (const dx of [-20.4, -10.2, 0, 10.2, 20.4]) {
        addBuildingBox(dormFallback, dormWall, dx, height + 0.92, 5.6, 2.7, 1.42, 3.1, true);
        const slopeL = addBuildingBox(dormFallback, slateRoofMat, dx - 0.82, height + 1.82, 5.6, 1.75, 0.12, 3.4, true);
        slopeL.rotation.z = 0.46;
        const slopeR = addBuildingBox(dormFallback, slateRoofMat, dx + 0.82, height + 1.82, 5.6, 1.75, 0.12, 3.4, true);
        slopeR.rotation.z = -0.46;
        addBuildingBox(dormFallback, windowTint, dx, height + 0.96, 7.18, 0.95, 0.68, 0.08);
      }
      // Curved off-white limestone "修贤广场" portal landscape wall on the west forecourt + green arched walkway shelter on the east!
      for (let si = 0; si < 5; si++) {
        const u = (si - 2) * 0.20;
        const wx = -12.6 + Math.sin(u) * 5.6;
        const wz = 22.8 + (1 - Math.cos(u)) * 3.4;
        const seg = new THREE.Mesh(createBeveledBoxGeometry(2.65, 2.35, 0.68, 0.04, { uTile: 2.2, vTile: 2.0 }), dormWall);
        seg.position.set(wx, 1.28, wz);
        seg.rotation.y = 0.22 + u * 0.72;
        seg.castShadow = true; seg.receiveShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.15, 0.84), darkGranite);
        cap.position.set(wx, 2.52, wz); cap.rotation.y = 0.22 + u * 0.72;
        dormFallback.add(seg, cap);
        addLocalBoxCollider(lm, gy, 0, wx, 1.28, wz, 2.65, 2.5, 0.84, 0.22 + u * 0.72);
      }
      const xxSign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 1.08),
        new THREE.MeshStandardMaterial({
          map: makeSignTexture('修 贤 广 场', { bg: 'transparent', fg: '#991b1b', w: 640, h: 132, fontSize: 82, shadow: true }),
          transparent: true, alphaTest: 0.12, roughness: 0.45,
        }),
      );
      xxSign.position.set(-12.5, 1.48, 23.22);
      xxSign.rotation.y = 0.22;
      dormFallback.add(xxSign);

      // Green arched polycarbonate walkway shelter along eastern plaza edge (seen in NCU 360° Xiuxian Plaza!)
      const greenPolyMat = new THREE.MeshStandardMaterial({
        color: '#1e7a4c', transparent: true, opacity: 0.68, roughness: 0.24, metalness: 0.1, side: THREE.DoubleSide,
      });
      const vaultGeo = new THREE.CylinderGeometry(2.1, 2.1, 15.6, 16, 1, true, -Math.PI * 0.38, Math.PI * 0.76);
      vaultGeo.rotateZ(Math.PI / 2);
      vaultGeo.rotateY(Math.PI / 2);
      const shelterRoof = new THREE.Mesh(vaultGeo, greenPolyMat);
      shelterRoof.position.set(16.6, 1.75, 22.0);
      dormFallback.add(shelterRoof);
      for (const pz of [15.2, 22.0, 28.8]) {
        for (const px of [14.95, 18.25]) {
          addBuildingBox(dormFallback, dormWall, px, 1.45, pz, 0.34, 2.55, 0.34, true);
          addLocalBoxCollider(lm, gy, 0, px, 1.45, pz, 0.42, 2.6, 0.42);
        }
      }
    }

    // 宿舍楼窗扇后的遮光帘和空调支架为示意，沿用同一组材质参与静态合批。
    const curtains=['#c2b8a6','#83979c','#a7aaa2'].map(color=>
      new THREE.MeshStandardMaterial({color,roughness:1}));
    // White aluminum enclosures, narrower landing lights and exposed AC brackets.
    for (const side of [-1, 1]) {
      const face = new THREE.Group();
      face.position.z = side * 8.08;
      face.rotation.y = side < 0 ? Math.PI : 0;
      dormFallback.add(face);
      for (const bx of [-26.2, -22.4, -18.6, -14.8, -11, -7.2, -3.4, 0.4, 4.2, 8, 11.8, 15.6, 19.4, 23.2, 27]) {
        const isLanding = Math.abs(bx + 11) < 2 || Math.abs(bx - 11.8) < 2;
        if (!isLanding) addBuildingBox(face, dormWall, bx - 1.84, 10.9, 0.11, 0.24, 15.7, 0.32);
        for (let floor = 1; floor < 6; floor++) {
          const y = 1.54 + floor * 3.06;
          const index = roomIndex('dorm',bx,y,side);
          addFramedWindow(face, windowFrame, index, bx, y, isLanding ? 1.15 : 2.86, isLanding ? 0.81 : 1.66, isLanding ? 2 : 4);
          if (isLanding) continue;
          // 02:12 窗上部通长气窗及浅色窗眉。颜色与立面共用材质。
          addBuildingBox(face,windowFrame,bx,y+.47,.132,2.86,.049,.047);
          addBuildingBox(face,dormWall,bx,y+.91,.122,3.08,.095,.39);
          addBuildingBox(face, dormWall, bx, y - 0.89, 0.19, 3.09, 0.16, 0.46);
          if(!isLow){
            const seed=Math.abs(Math.round(bx*10)*13+floor*17+side*7);
            // 部分窗台外晾衣杆和织物，稳定取样避免每次载入变化。
            if(side===1&&seed%7<2){
              addBuildingBox(face,portalFrameMat,bx,y+.31,.52,2.64,.038,.038);
              for(const dir of [-1,1]){
                addBuildingBox(face,portalFrameMat,bx+dir*1.26,y+.31,.28,.036,.04,.5);
                const h=.56+.13*((seed+dir)%4);
                addBuildingBox(face,curtains[(seed+dir)%3],bx+dir*.46,y+.32-h/2,.53,.68,h,.056);
              }
            }
            const line=bx+1.56;
            addBuildingBox(face,acCase,line,y-.025,.25,.069,3.06,.065);
            for(const dy of [-1.08,.6])
              addBuildingBox(face,portalFrameMat,line,y+dy,.2,.105,.045,.19);
          }
          const acX = bx + (floor % 2 === 0 ? 0.95 : -0.95);
          if(!isLow)for(const dx of [-.23,.23]){
            addBuildingBox(face,portalFrameMat,acX+dx,y-1.48,.24,.04,.044,.46);
            addBuildingBox(face,portalFrameMat,acX+dx,y-1.32,.06,.04,.34,.05);
          }
          addBuildingBox(face, acCase, acX, y - 1.25, 0.22, 0.63, 0.41, 0.43);
          const panel=new THREE.Mesh(grille,condenser);
          panel.position.set(acX,y-1.25,.445);
          panel.receiveShadow=true;
          face.add(panel);
        }
        if (side < 0 || Math.abs(bx - entryX) > 3.3) {
          addFramedWindow(face, windowFrame, roomIndex('dorm',bx,1.83,side), bx, 1.83, 2.36, 1.39, 4);
        }
      }
    }
    for (const side of [-1, 1]) {
      const end = new THREE.Group();
      end.position.x = side * 29.07;
      end.rotation.y = side * Math.PI / 2;
      dormFallback.add(end);
      addBuildingBox(end, dormPlinth, 0, 0.79, 0, 15.9, 1.56, 0.19);
      for (let floor = 0; floor < 6; floor++) {
        addFramedWindow(end, windowFrame, roomIndex('dorm',-1.55,floor*.71,side), -1.55, 1.48 + floor * 3.06, 1.05, 0.96, 2);
      }
    }

    const nameplate = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 0.63), new THREE.MeshStandardMaterial({
      map: makeSignTexture('修贤园 · 学生公寓', { bg: '#e1dbce', fg: '#3a464a', w: 512, h: 80, fontSize: 43, shadow: false }),
      roughness: 0.66,
    }));
    nameplate.position.set(entryX, 3.84, front + 0.27);
    dormFallback.add(nameplate);
    addBuildingBox(dormFallback, dormWall, entryX, 3.3, front + 0.58, 5.14, 0.31, 1.37, true);
    // 雨棚下的暖灯和门侧公告栏贴墙设置，门区留空。
    addBuildingBox(dormFallback,entryGlow,entryX,3.13,front+.93,3.92,.045,.14);
    for(const side of [-1,1]){
      const x=entryX+side*2.22;
      addBuildingBox(dormFallback,portalFrameMat,x,1.83,front+.06,.73,1.11,.08);
      addBuildingBox(dormFallback,windowFrame,x,1.83,front+.112,.65,1.03,.035);
      for(let i=0;i<3;i++)
        addBuildingBox(dormFallback,curtains[i],x,2.15-i*.31,front+.14,.53,.24,.028);
    }
    const dormEntranceZ = 7.55;
    const dormStepTop = 0.54;
    for (let step = 0; step < 2; step++) {
      const top = 0.22 + (step + 1) * 0.16;
      const depth = 3.05 - step * 0.54;
      const z = 7.1 + depth / 2;
      addBuildingBox(dormFallback, paleGranite, entryX, top / 2, z, 6.5, top, depth);
      addLocalDeck(lm, gy, 0, entryX, z, 6.5, depth, top);
    }
    addEntryPortal(dormFallback, entryX, dormStepTop, dormEntranceZ, 0, { variant: 'dorm', width: 3.4, height: 2.43, bays: 2 });
    addLocalDeck(lm, gy, 0, entryX, dormEntranceZ + 0.45, 4.8, 2.2, dormStepTop + 0.16);
    const vestibuleTop = dormStepTop + 0.16;
    addBuildingBox(dormFallback, darkGranite, entryX, vestibuleTop / 2, dormEntranceZ - 0.91, 4.7, vestibuleTop, 0.58);
    addLocalDeck(lm, gy, 0, entryX, dormEntranceZ - 0.91, 4.7, 0.58, vestibuleTop);

    modelManager?.registerSlot('dorm_zone', {
      anchor: g,
      fallbackGroup: dormFallback,
      landmark: lm,
      defaultTarget: { targetWidth: 58 },
    });
    root.add(g);
  }

  if (byId.medical_campus) {
    const lm = byId.medical_campus;
    const base = terrain.getHeight(lm.x,lm.z);
    const g = new THREE.Group();
    g.name = 'medical-courtyard';
    g.position.set(lm.x,base,lm.z);
    g.userData.batchBoundary = true;
    g.userData.cullCenter = [lm.x,lm.z];
    g.userData.cullDist = isLow ? 190 : 280;
    const paving = applyGroundMacroShader(makeStoneMat(plazaPbr,9,9,'#e7dccb',.84,.68),
      { pavingCells:6, cutStone:true,colorStrength:.16,puddleStrength:.38,roughMin:.49,roughMax:.94});
    const edging = makeStoneMat(textures.graniteWall,3,3,'#99968a',.86,.78);
    // 落在 world.json 现有南院广场的范围内。入口顺地形连续抬升。
    function drape(halfWidth, start, end, spacing) {
      const positions = [], local = [], uv = [], indices = [];
      const rows = Math.ceil((end-start)/spacing), cols = Math.ceil(halfWidth*2/spacing);
      const pitch = cols+1;
      for (let row=0;row<=rows;row++) {
        const dz=THREE.MathUtils.lerp(start,end,row/rows);
        for (let col=0;col<=cols;col++) {
          const dx=THREE.MathUtils.lerp(-halfWidth,halfWidth,col/cols);
          const x=lm.x+dx,z=lm.z+dz,y=terrain.getHeight(x,z)+.16;
          positions.push(x,y,z);
          local.push(dx,y-base,dz);
          uv.push(dx/2.3,dz/2.3);
          if (row && col) {
            const i=row*pitch+col;
            indices.push(i-pitch-1,i-1,i-pitch,i-pitch,i-1,i);
          }
        }
      }
      terrain.street.add(positions,indices);
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(local,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const mesh=new THREE.Mesh(geometry,paving);
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    // 两段均沿地形采样，在接缝处重叠一个短区间，避免铺装没入更高的地面。
    drape(14,-14.5,14.5,1.8);
    drape(2.6,-35,-13.9,1.3);
    for (const side of [-1,1]) {
      for (let dz=-12.8;dz<=13;dz+=3.2) {
        const dx=side*13.8;
        const y=terrain.getWalkHeight(lm.x+dx,lm.z+dz)-base;
        addBuildingBox(g,edging,dx,y+.034,dz,.31,.069,3.10).receiveShadow = true;
      }
      // 低矮坐墙限定在侧缘，中央通道与入口不占用。
      const dx=side*10.8, y=terrain.getWalkHeight(lm.x+dx,lm.z+5)-base;
      addBuildingBox(g,paleGranite,dx,y+.215,5,3.6,.43,1.12,true);
      addBuildingBox(g,warmGranite,dx,y+.48,5,3.8,.12,1.22).receiveShadow = true;
      physics.addBox(lm.x+dx,base+y+.265,lm.z+5,1.9,.265,.61,0,'exterior');
    }
    root.add(g);
  }

  // Glowing architectural night rooftop channel signs on iconic skyline landmarks (dim satin metal by day, warm LED glow at dusk/night — v22 #5!)
  const addNightRoofSign = (lmId, text, lx, ly, lz, w, h, rotY = 0, fg = '#ff4d45') => {
    const lm = byId[lmId];
    if (!lm) return;
    const tex = makeSignTexture(text, { bg: 'transparent', fg, w: 920, h: 148, fontSize: 64, shadow: false });
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.12,
      color: '#e5e7eb',
      emissive: new THREE.Color(fg),
      emissiveMap: tex,
      emissiveIntensity: 0.0,
      roughness: 0.35,
      metalness: 0.3,
    });
    env.registerLampMaterial(mat);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    const gy = terrain.getHeight(lm.x, lm.z);
    mesh.position.set(lm.x + lx, gy + ly, lm.z + lz);
    mesh.rotation.y = rotY;
    mesh.userData.noBatch = true;
    mesh.userData.cullDist = 420;
    mesh.userData.cullCenter = [lm.x + lx, lm.z + lz];
    root.add(mesh);
  };

  return {
    root,
    autoDoors,
    roomFinish:rooms,
    async prepareInserts(pos) {
      for (const fn of inserts) fn(pos);
      await Promise.all([...insertLoads]);
      for (const fn of inserts) fn(pos);
    },
    update(t, playerPos = null) {
      for (const fn of animators) fn(t);
      if(playerPos) for(const fn of inserts) fn(playerPos);

    },
  };
}
