import {architecturalGlass} from './glassLight.js';
import {GROUND_ENV_UNIFORMS} from './photoRealShader.js';
import { paintTrack } from './athletics.js';
import * as THREE from 'three';

function makeCanvas(w, h, draw, srgb = true, aniso = 8) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = aniso;
  return tex;
}

/**
 * Clones a loaded photographic PBR texture set with independent metric tiling (rx, ry).
 */
export function clonePbrSet(set, rx = 1, ry = 1) {
  const cloneTex = (t) => {
    if (!t) return null;
    const c = t.clone();
    c.needsUpdate = true;
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    return c;
  };
  return {
    map: cloneTex(set.map),
    normalMap: cloneTex(set.normalMap),
    roughnessMap: cloneTex(set.roughnessMap),
    metalnessMap: cloneTex(set.metalnessMap),
    emissiveMap: cloneTex(set.emissiveMap),
  };
}

/**
 * Architectural Parallax Interior Mapping Curtain-Wall Glass Material.
 * Projects a real-time 3D perspective room grid (lit ceilings, warm walls, bookshelves/blinds,
 * recessed aluminum mullions) behind gleaming HDRI-reflecting blue architectural glass.
 */
export function makeParallaxGlassMaterial(env, {
  tint = '#284f73',
  roomsX = 6.0,
  roomsY = 12.0,
  metalness = 0.22,
  roughness = 0.05,
  envMapIntensity = 2.0,
} = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color: tint,
    metalness,
    roughness,
    envMapIntensity,
    emissive: new THREE.Color('#ffdca0'),
    emissiveIntensity: 0,
  });

  const nightUniform = { value: 0 };
  mat.userData.nightUniform = nightUniform;
  env.registerParallaxMaterial?.(mat, nightUniform);

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRooms = { value: new THREE.Vector2(roomsX, roomsY) };
    shader.uniforms.uNight = nightUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vIntUv;
        varying vec3 vIntWorldPos;
        varying vec3 vIntWorldNorm;`,
      )
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        vIntUv = uv;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vIntWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vIntWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec2 uRooms;
        uniform float uNight;
        varying vec2 vIntUv;
        varying vec3 vIntWorldPos;
        varying vec3 vIntWorldNorm;

        float pHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 cellUv = fract(vIntUv * uRooms);
        vec2 cellId = floor(vIntUv * uRooms);
        float rnd = pHash(cellId);
        float rnd2 = pHash(cellId + vec2(19.3, 7.1));

        // Crisp aluminum curtain-wall mullions & floor spandrel bands
        float mX = smoothstep(0.032, 0.045, cellUv.x) * smoothstep(0.032, 0.045, 1.0 - cellUv.x);
        float mY = smoothstep(0.08, 0.105, cellUv.y) * smoothstep(0.045, 0.065, 1.0 - cellUv.y);
        float paneMask = mX * mY;

        // Build local orthonormal tangent frame for 3D ray-box interior parallax
        vec3 N = normalize(vIntWorldNorm);
        vec3 upRef = abs(N.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 T = normalize(cross(upRef, N));
        vec3 B = cross(N, T);
        vec3 Vw = normalize(vIntWorldPos - cameraPosition);
        vec3 Vt = vec3(dot(Vw, T), dot(Vw, B), dot(Vw, N));

        // Ray-box intersection inside unit room (depth = 0.85)
        vec3 ro = vec3(cellUv * 2.0 - 1.0, -1.0);
        vec3 rd = normalize(vec3(Vt.x, Vt.y, -abs(Vt.z) - 0.15));
        vec3 invD = 1.0 / (rd + vec3(1e-4));
        vec3 tPos = (sign(rd) - ro) * invD;
        float tHit = min(min(tPos.x, tPos.y), tPos.z);
        vec3 hit = ro + rd * tHit;

        // Interior room shading: ceiling + LED strips, warm/cool walls, floor/desks, blinds
        vec3 roomCol = vec3(0.28, 0.31, 0.34);
        float isCeil = step(0.95, hit.y);
        float isFloor = step(0.95, -hit.y);
        float isBack = step(0.95, hit.z);
        if (isCeil > 0.5) {
          float led = smoothstep(0.35, 0.2, abs(hit.x)) * smoothstep(0.65, 0.45, abs(hit.z));
          roomCol = mix(vec3(0.55, 0.56, 0.58), vec3(1.35, 1.28, 1.12), led * (0.45 + 0.55 * step(0.35, rnd)));
        } else if (isFloor > 0.5) {
          roomCol = mix(vec3(0.22, 0.20, 0.18), vec3(0.38, 0.32, 0.25), smoothstep(-0.2, 0.8, hit.z));
        } else if (isBack > 0.5) {
          // Subtle shelves / lecture board bands on back wall
          float shelf = step(0.5, fract(hit.y * 4.5));
          vec3 wallTint = mix(vec3(0.46, 0.44, 0.41), vec3(0.36, 0.42, 0.48), rnd2);
          roomCol = wallTint * (0.82 + 0.18 * shelf);
        } else {
          roomCol = vec3(0.38, 0.37, 0.35) * (0.75 + 0.25 * (hit.y * 0.5 + 0.5));
        }

        // Depth ambient occlusion inside room corners
        float cornerAO = smoothstep(1.45, 0.25, length(hit.xy)) * 0.35 + 0.65;
        roomCol *= cornerAO;

        // Optional partial window blind near top of pane
        float blindH = 0.72 + rnd * 0.22;
        if (cellUv.y > blindH) {
          roomCol = mix(roomCol, vec3(0.68, 0.70, 0.72), 0.58);
        }

        float litRoom = step(0.32, rnd);
        float dayInterior = 0.34;
        float nightGlow = litRoom * uNight * 1.95;
        vec3 glassBehind = roomCol * (dayInterior + nightGlow) * mix(vec3(0.58, 0.78, 0.96), vec3(1.0, 0.88, 0.68), uNight * litRoom);

        // Deep charcoal-anodized mullions + crisp sky-mirroring architectural low-E glazing (zero milky daytime washout!)
        vec3 frameCol = vec3(0.09, 0.12, 0.16);
        diffuseColor.rgb = mix(frameCol, mix(diffuseColor.rgb * 0.36, glassBehind, 0.48), paneMask);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(0.42, min(roughnessFactor, 0.045), paneMask);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += glassBehind * paneMask * (litRoom * uNight * 0.75);`,
      );
  };
  return architecturalGlass(mat,env,true);
}

/**
 * Architectural Ground-Floor Entrance Vestibule 3D Parallax Glass Material (v19):
 * Projects a real illuminated university building interior (coffered ceiling LED panels,
 * marble floor reflections, reception desk, security turnstiles, and variant-specific
 * backdrop — warm library bookshelves / bright teaching atrium / warm canteen counters /
 * timber gym hall / dorm lobby notice board) behind sky-mirroring low-E glass!
 */
const _lobbyAtlasCache = new Map();
/**
 * 1024x512 HD Pre-Baked Architectural Interior Back-Wall Atlas for 3D Parallax Glass Vestibules (v22 #1):
 * Crisp book spines, wooden reception counter, golden signage wall, teaching hall timber slats & stairs,
 * canteen backlit menus, gym scoreboard, and dorm guard window — replaces blurry procedural bands!
 */
function getLobbyInteriorAtlas(variant = 'library') {
  if (_lobbyAtlasCache.has(variant)) return _lobbyAtlasCache.get(variant);
  const tex = makeCanvas(1024, 512, (ctx, w, h) => {
    let s = variant.charCodeAt(0) * 9973 + 4129;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#cfc8bc');
    bg.addColorStop(0.55, '#b6aea0');
    bg.addColorStop(1, '#847b6e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(55,50,44,0.22)';
    ctx.lineWidth = 2;
    for (let x = 64; x < w; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }

    if (variant === 'library') {
      const bookCols = ['#8c2323', '#1e3f6e', '#265c3b', '#9e621c', '#4a3269', '#2b5f66', '#b88a44', '#4d3a2c', '#d4cdc0'];
      for (const bx of [24, 152, 744, 872]) {
        ctx.fillStyle = '#5a3a22';
        ctx.fillRect(bx, 96, 118, 360);
        for (let row = 0; row < 6; row++) {
          const ry = 108 + row * 56;
          ctx.fillStyle = '#332012';
          ctx.fillRect(bx + 6, ry, 106, 44);
          let cx = bx + 8;
          while (cx < bx + 106) {
            const bw = 5 + Math.floor(rnd() * 8);
            const bh = 28 + Math.floor(rnd() * 14);
            ctx.fillStyle = bookCols[Math.floor(rnd() * bookCols.length)];
            ctx.fillRect(cx, ry + (44 - bh), Math.min(bw, bx + 110 - cx), bh);
            ctx.fillStyle = 'rgba(255,248,220,0.28)';
            ctx.fillRect(cx + 1, ry + (44 - bh) + 4, Math.max(1, bw - 3), 2);
            cx += bw + 1;
          }
          ctx.fillStyle = '#734b2c';
          ctx.fillRect(bx + 4, ry + 44, 110, 7);
        }
      }
      ctx.fillStyle = '#6c4527';
      ctx.fillRect(298, 72, 428, 168);
      ctx.strokeStyle = '#d4a63e';
      ctx.lineWidth = 4;
      ctx.strokeRect(306, 80, 412, 152);
      ctx.fillStyle = '#f5d276';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 42px "STKaiti", "KaiTi", "Microsoft YaHei", serif';
      ctx.fillText('格物致新 · 厚德泽人', w / 2, 134);
      ctx.fillStyle = '#e8dcc4';
      ctx.font = '600 22px "Microsoft YaHei", sans-serif';
      ctx.fillText('南昌大学前湖校区图书馆 · 服务大厅', w / 2, 188);

      ctx.fillStyle = '#533520';
      ctx.fillRect(320, 344, 384, 146);
      ctx.fillStyle = '#ece8df';
      ctx.fillRect(310, 332, 404, 18);
      ctx.fillStyle = '#e0b74f';
      ctx.fillRect(348, 378, 328, 6);
      for (const mx of [430, 560]) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(mx, 294, 42, 28);
        ctx.fillStyle = '#60a5fa';
        ctx.fillRect(mx + 3, 297, 36, 20);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(mx + 18, 322, 6, 10);
      }
    } else if (variant === 'teaching') {
      for (let x = 20; x < w - 20; x += 18) {
        ctx.fillStyle = x % 36 === 0 ? '#a9794c' : '#96683d';
        ctx.fillRect(x, 60, 11, h - 80);
      }
      ctx.fillStyle = '#e8e4dc';
      ctx.fillRect(0, 210, w, 26);
      ctx.fillStyle = 'rgba(186,230,253,0.45)';
      ctx.fillRect(0, 152, w, 58);
      ctx.fillStyle = '#252c36';
      ctx.fillRect(0, 148, w, 5);
      ctx.fillStyle = '#162844';
      ctx.fillRect(336, 262, 352, 150);
      ctx.strokeStyle = '#d4a63e'; ctx.lineWidth = 4;
      ctx.strokeRect(342, 268, 340, 138);
      ctx.fillStyle = '#fef3c7'; ctx.textAlign = 'center';
      ctx.font = '700 32px "Microsoft YaHei", sans-serif';
      ctx.fillText('主教学楼 · 智慧之眼', w / 2, 318);
      ctx.fillStyle = '#bfdbfe'; ctx.font = '500 20px "Microsoft YaHei", sans-serif';
      ctx.fillText('1F-5F 阶梯教室 · 学术报告厅 · 自习中庭', w / 2, 366);
    } else if (variant === 'canteen') {
      const stalls = ['瓦罐汤 · 拌粉', '自选快餐窗口', '风味面食水饺', '特色铁板烧'];
      stalls.forEach((st, idx) => {
        const sx = 32 + idx * 244;
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(sx, 96, 224, 92);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(sx + 8, 104, 208, 76);
        ctx.fillStyle = '#991b1b';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '700 26px "Microsoft YaHei", sans-serif';
        ctx.fillText(st, sx + 112, 142);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(sx, 336, 224, 152);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(sx, 326, 224, 12);
      });
    } else if (variant === 'gym') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, w, 120);
      ctx.fillStyle = '#0b1120';
      ctx.fillRect(312, 118, 400, 124);
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4;
      ctx.strokeRect(316, 122, 392, 116);
      ctx.fillStyle = '#facc15'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 46px monospace';
      ctx.fillText('NCU  88 : 82', w / 2, 178);
      for (const bx of [120, 210, 814, 904]) {
        ctx.fillStyle = bx % 20 === 0 ? '#1d4ed8' : '#b91c1c';
        ctx.fillRect(bx - 30, 86, 60, 140);
      }
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, 324, w, 170);
    } else {
      ctx.fillStyle = '#f1ede4';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(88, 112, 310, 198);
      ctx.fillStyle = '#fef3c7'; ctx.textAlign = 'center';
      ctx.font = '700 28px "Microsoft YaHei", sans-serif';
      ctx.fillText('修贤园 · 宿管公告栏', 243, 162);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(108, 192, 270, 96);
      ctx.fillStyle = '#334155';
      ctx.fillRect(560, 124, 340, 220);
      ctx.fillStyle = '#dbeafe';
      ctx.fillRect(574, 138, 312, 192);
      ctx.fillStyle = '#6c4527';
      ctx.fillRect(540, 344, 380, 150);
    }

    const topGlow = ctx.createLinearGradient(0, 0, 0, 120);
    topGlow.addColorStop(0, 'rgba(255, 242, 208, 0.42)');
    topGlow.addColorStop(1, 'rgba(255, 242, 208, 0.0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, w, 120);
  }, true, 8);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  _lobbyAtlasCache.set(variant, tex);
  return tex;
}

export function makeLobbyParallaxGlassMaterial(env, {
  variant = 'library',
  baysX = 2.0,
  tint = '#0d1e2e',
} = {}) {
  const variantCode =
    variant === 'library' ? 0.0 :
    variant === 'teaching' ? 1.0 :
    variant === 'canteen' ? 2.0 :
    variant === 'gym' ? 3.0 : 4.0;
  const backAtlas = getLobbyInteriorAtlas(variant);

  const mat = new THREE.MeshStandardMaterial({
    color: tint,
    metalness: 0.08,
    roughness: 0.06,
    envMapIntensity: 0.82,
    emissive: new THREE.Color('#ffdfa8'),
    emissiveIntensity: 0,
  });

  const nightUniform = { value: 0 };
  mat.userData.nightUniform = nightUniform;
  env.registerParallaxMaterial?.(mat, nightUniform);
  mat.customProgramCacheKey = () => `lobbyParallaxHD_${variant}_${baysX}`;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGlassWet = GROUND_ENV_UNIFORMS.uWetness;
    shader.uniforms.uBaysX = { value: baysX };
    shader.uniforms.uVariant = { value: variantCode };
    shader.uniforms.uNight = nightUniform;
    shader.uniforms.uBackTex = { value: backAtlas };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vLobUv;
        varying vec3 vLobWPos;
        varying vec3 vLobWNrm;`,
      )
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        vLobUv = uv;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vLobWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vLobWNrm = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uGlassWet;
        uniform float uBaysX;
        uniform float uVariant;
        uniform float uNight;
        uniform sampler2D uBackTex;
        varying vec2 vLobUv;
        varying vec3 vLobWPos;
        varying vec3 vLobWNrm;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 bayUv = vec2(fract(vLobUv.x * uBaysX), vLobUv.y);
        float mX = smoothstep(0.014, 0.026, bayUv.x) * smoothstep(0.014, 0.026, 1.0 - bayUv.x);
        float centerDoorClear = smoothstep(0.11, 0.14, abs(vLobUv.x - 0.5));
        mX = mix(1.0, mX, centerDoorClear);
        float transomBar = smoothstep(0.0, 0.016, abs(vLobUv.y - 0.80));
        float kickPlate = smoothstep(0.04, 0.055, vLobUv.y);
        float paneMask = mX * transomBar * kickPlate;

        vec3 N = normalize(vLobWNrm);
        vec3 upRef = abs(N.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 T = normalize(cross(upRef, N));
        vec3 B = cross(N, T);
        vec3 Vw = normalize(vLobWPos - cameraPosition);
        vec3 Vt = vec3(dot(Vw, T), dot(Vw, B), dot(Vw, N));

        vec3 ro = vec3(vLobUv.x * 2.0 - 1.0, vLobUv.y * 2.0 - 1.0, -0.98);
        vec3 rd = normalize(vec3(Vt.x * 0.48, Vt.y * 0.68, abs(Vt.z) + 0.42));
        vec3 boxMax = vec3(2.35, 1.04, 0.78);
        vec3 boxMin = vec3(-2.35, -1.04, -1.05);
        vec3 tA = (boxMax - ro) / (rd + vec3(1e-4));
        vec3 tB = (boxMin - ro) / (rd + vec3(1e-4));
        vec3 tFar = max(tA, tB);
        float tHit = min(min(tFar.x, tFar.y), tFar.z);
        vec3 hit = ro + rd * tHit;

        vec3 lobCol = vec3(0.54, 0.50, 0.44);
        float isCeil = step(0.99, hit.y);
        float isFloor = step(0.99, -hit.y);
        float isBack = step(0.74, hit.z);

        if (isCeil > 0.5) {
          float stripX = smoothstep(0.24, 0.12, abs(fract(hit.x * 1.4 + 0.5) - 0.5));
          float stripZ = smoothstep(0.32, 0.18, abs(fract(hit.z * 1.35 + 0.5) - 0.5));
          float led = max(stripX * 0.55, stripX * stripZ * 1.15);
          lobCol = mix(vec3(0.62, 0.60, 0.57), vec3(1.48, 1.36, 1.14), led);
        } else if (isFloor > 0.5) {
          float tile = 0.94 + 0.06 * step(0.04, fract(hit.x * 2.6)) * step(0.04, fract(hit.z * 2.6));
          float reflGlow = smoothstep(1.4, 0.0, abs(hit.x)) * 0.22;
          vec3 floorBase = (uVariant > 2.5 && uVariant < 3.5) ? vec3(0.58, 0.42, 0.25) : vec3(0.60, 0.56, 0.50);
          lobCol = floorBase * tile + vec3(0.30, 0.26, 0.20) * reflGlow;
        } else if (isBack > 0.5) {
          vec2 backUv = vec2(clamp((hit.x / 1.52) * 0.5 + 0.5, 0.01, 0.99), clamp(hit.y * 0.5 + 0.5, 0.01, 0.99));
          lobCol = texture2D(uBackTex, backUv).rgb * 1.06;
        } else {
          vec2 edgeUv = vec2(hit.x > 0.0 ? 0.97 : 0.03, clamp(hit.y * 0.5 + 0.5, 0.02, 0.98));
          lobCol = texture2D(uBackTex, edgeUv).rgb * (0.76 + 0.16 * (hit.y * 0.5 + 0.5));
        }

        float depthFade = mix(1.0, 0.84, smoothstep(-0.6, 0.85, hit.z));
        vec3 Vdir = normalize(cameraPosition - vLobWPos);
        float fresnel = pow(1.0 - max(dot(N, Vdir), 0.0), 3.4);
        float interiorLum = mix(0.92, 1.48, uNight);
        vec3 warmInterior = lobCol * depthFade * interiorLum * mix(vec3(0.98, 0.95, 0.89), vec3(1.08, 0.92, 0.72), uNight);
        // 压条附近积灰，雨痕沿玻璃竖向延伸，远处渐隐。
        float sideDist=min(bayUv.x,1.-bayUv.x);
        float reveal=min(sideDist,min(bayUv.y,1.-bayUv.y));
        float edgeDust=1.-smoothstep(.02,.085,reveal);
        float phase=dot(vLobWPos.xz,vec2(27.4,32.1))+.32*vLobWPos.y;
        float film=sin(phase)*.55+.45*sin(phase*2.37);
        float rivulet=uGlassWet*smoothstep(.53,.95,film)*(1.-smoothstep(.42,2.3,fwidth(phase)));
        float glassHaze=.12*edgeDust+.065*rivulet;
        vec3 glassMix = mix(warmInterior, diffuseColor.rgb * 0.52, clamp(0.08 + fresnel * 0.54, 0.06, 0.68));
        vec3 frameCol = vec3(0.08, 0.11, 0.15);
        glassMix=mix(glassMix,vec3(.21,.26,.29),glassHaze);
        diffuseColor.rgb = mix(frameCol, glassMix, paneMask);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(.38, .095+glassHaze, paneMask);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += warmInterior * paneMask * mix(0.42, 0.92, uNight);`,
      );
  };
  return architecturalGlass(mat,env,true);
}

/**
 * Loads ALL real CC0 photographic PBR texture suites (Poly Haven) + builds
 * photo-composited road markings, architectural facades, and crisp typography plaques.
 */
export async function createTextureLibrary(renderer, quality = null) {
  const loader = new THREE.TextureLoader();
  const isLow = quality?.id === 'low';
  const maxAniso = isLow ? 2 : Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 8);

  const makeFallbackTex = (url, srgb) => {
    const isNorm = url.includes('_norm');
    const isDark = url.includes('_emissive') || url.includes('_metal');
    const data = isNorm
      ? new Uint8Array([128, 128, 255, 255])
      : isDark
        ? new Uint8Array([0, 0, 0, 255])
        : new Uint8Array([196, 196, 196, 255]);
    const tex = new THREE.DataTexture(data, 1, 1);
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  };

  // Throttled concurrency queue (max 8 parallel images) + 3x retry + neutral fallback so flaky mobile/CDN networks NEVER fail startup!
  const MAX_CONCURRENT = 8;
  let active = 0;
  const queue = [];
  const runQueued = (fn) => new Promise((resolve, reject) => {
    const start = () => {
      active++;
      fn().then(resolve, reject).finally(() => {
        active--;
        if (queue.length) queue.shift()();
      });
    };
    if (active < MAX_CONCURRENT) start();
    else queue.push(start);
  });

  const downscaleForLowVram = (tex, srgb) => {
    const img = tex.image;
    if (!isLow || !img || Math.max(img.width || 0, img.height || 0) <= 512) return tex;
    const s = 512 / Math.max(img.width, img.height);
    const cw = Math.max(64, Math.round(img.width * s));
    const ch = Math.max(64, Math.round(img.height * s));
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    c.getContext('2d').drawImage(img, 0, 0, cw, ch);
    tex.dispose();
    const out = new THREE.CanvasTexture(c);
    out.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    out.wrapS = out.wrapT = THREE.RepeatWrapping;
    out.minFilter = THREE.LinearMipmapLinearFilter;
    out.anisotropy = maxAniso;
    return out;
  };

  const loadTex = (url, srgb = true) => runQueued(async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const reqUrl = attempt === 0 ? url : `${url}${url.includes('?') ? '&' : '?'}r=${attempt}`;
        const mobile = import.meta.env.PROD && isLow && attempt === 0;
        const raw = await loader.loadAsync(mobile ? reqUrl.replace("./pbr/", "./mobile/pbr/") : reqUrl);
        raw.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        raw.wrapS = raw.wrapT = THREE.RepeatWrapping;
        raw.minFilter = THREE.LinearMipmapLinearFilter;
        raw.anisotropy = maxAniso;
        return downscaleForLowVram(raw, srgb);
      } catch {
        if (attempt < 2) await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
      }
    }
    console.warn(`[Textures] Fallback texture used after retries: ${url}`);
    return makeFallbackTex(url, srgb);
  });

  const pbrNames = [
    'grass',
    'asphalt',
    'granite_paving',
    'granite_wall',
    'arch_stone',
    'embankment',
    'wood_deck',
    'bark',
    'marble',
    'roof_tiles',
    'sidewalk',
    'gate_stone',
  ];
  // v31 Nano Banana 360°-grounded replacements for core campus surfaces (0 duplicate stock texture downloads!)
  const pbrV31Override = {
    granite_paving: './pbr/v31/plaza_granite',
    wood_deck: './pbr/v31/boardwalk_wood',
    roof_tiles: './pbr/v31/barrel_tiles',
    asphalt: './pbr/v31/campus_asphalt',
    embankment: './pbr/v31/lake_wall',
  };
  const facadeV31Map = {
    white_modern: './pbr/v31/facade_teaching',
    warm_lab: './pbr/v31/facade_humanities',
    brick_dorm: './pbr/v31/facade_dorm',
    glass_curtain: './pbr/v31/facade_curtain',
    canteen_real: './pbr/v31/facade_canteen',
  };
  const v31SurfaceSpecs = [
    ['gateLimestone', 'gate_limestone'],
    ['gymZincRib', 'gym_zinc_rib'],
    ['mottoGranite', 'motto_granite'],
    ['terracottaTile', 'terracotta_tile'],
    ['redGranitePaver', 'red_granite_paver'],
    ['stadiumBrick', 'stadium_brick'],
    ['marbleRelief', 'marble_relief'],
    ['pavilionBeam', 'pavilion_beam'],
    ['pvcMembrane', 'pvc_membrane'],
    ['castConcrete', 'cast_concrete'],
  ];
  const lobbyVariants = ['library', 'teaching', 'canteen', 'gym', 'dorm'];

  const pbr = {};
  const campusSurfaces = {};
  const v31 = {};
  const v33 = {};
  const v36 = {};
  const facadeKeys = Object.keys(facadeV31Map);
  const facadePbr = {};
  const foliagePbr = {};
  await Promise.all([
    ...pbrNames.map(async (name) => {
      const base = pbrV31Override[name] || `./pbr/tex/${name}`;
      const [map, normalMap, roughnessMap] = await Promise.all([
        loadTex(`${base}_diff.webp`, true),
        loadTex(`${base}_norm.webp`, false),
        loadTex(`${base}_rough.webp`, false),
      ]);
      pbr[name] = { map, normalMap, roughnessMap };
    }),
    ...facadeKeys.map(async (key) => {
      const base = facadeV31Map[key];
      const [map, normalMap, roughnessMap, metalnessMap, emissiveMap] = await Promise.all([
        loadTex(`${base}_diff.webp`, true),
        loadTex(`${base}_norm.webp`, false),
        loadTex(`${base}_rough.webp`, false),
        loadTex(`${base}_metal.webp`, false),
        loadTex(`${base}_emissive.webp`, true),
      ]);
      facadePbr[key] = { map, normalMap, roughnessMap, metalnessMap, emissiveMap };
    }),
    ...v31SurfaceSpecs.map(async ([prop, slug]) => {
      const base = `./pbr/v31/${slug}`;
      const [map, normalMap, roughnessMap] = await Promise.all([
        loadTex(`${base}_diff.webp`, true),
        loadTex(`${base}_norm.webp`, false),
        loadTex(`${base}_rough.webp`, false),
      ]);
      v31[prop] = { map, normalMap, roughnessMap };
    }),
    (async () => {
      const [crest, crestNorm, mottoChars, mottoCharsNorm] = await Promise.all([
        loadTex('./pbr/v31/motto_crest.webp', true),
        loadTex('./pbr/v36/motto_crest_norm.webp', false),
        loadTex('./pbr/v36/motto_chars.webp', true),
        loadTex('./pbr/v36/motto_chars_norm.webp', false),
      ]);
      for (const t of [crest, crestNorm, mottoChars, mottoCharsNorm]) {
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      }
      v31.mottoCrest = crest;
      v36.mottoCrestNorm = crestNorm;
      v36.mottoChars = mottoChars;
      v36.mottoCharsNorm = mottoCharsNorm;

      const [curbD, curbN, curbR, hedgeD, hedgeN, flowerD, flowerN] = await Promise.all([
        loadTex('./pbr/v36/motto_curb_diff.webp', true),
        loadTex('./pbr/v36/motto_curb_norm.webp', false),
        loadTex('./pbr/v36/motto_curb_rough.webp', false),
        loadTex('./pbr/v36/motto_hedge_diff.webp', true),
        loadTex('./pbr/v36/motto_hedge_norm.webp', false),
        loadTex('./pbr/v36/motto_flowers_diff.webp', true),
        loadTex('./pbr/v36/motto_flowers_norm.webp', false),
      ]);
      v36.mottoCurb = { map: curbD, normalMap: curbN, roughnessMap: curbR };
      v36.mottoHedge = { map: hedgeD, normalMap: hedgeN };
      v36.mottoFlowers = { map: flowerD, normalMap: flowerN };
    })(),
    ...lobbyVariants.map(async (variant) => {
      const tex = await loadTex(`./pbr/v31/lobby_${variant}.webp`, true);
      if (!tex.isDataTexture) {
        tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
        _lobbyAtlasCache.set(variant, tex);
      }
    }),
    ...[
      ['facades-v29', 3, ['gateStone', 'whiteRender', 'terracotta', 'dormBrick', 'zinc', 'sandConcrete']],
      ['hardscape-v29', 2, ['plazaGranite', 'poolGranite', 'deckTimber', 'mottoSandstone']],
    ].map(async ([file, columns, keys]) => {
      const source = await loadTex(`./pbr/campus/${file}.webp`);
      if (!source.isDataTexture) {
        const image = source.image;
        const width = image.width / columns;
        const height = image.height / 2;
        const size = isLow ? 128 : 384;
        keys.forEach((key, i) => {
          const texture = makeCanvas(size, size, (ctx) => {
            ctx.drawImage(image, (i % columns) * width + 1, Math.floor(i / columns) * height + 1,
              width - 2, height - 2, 0, 0, size, size);
          }, true, maxAniso);
          texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
          campusSurfaces[key] = texture;
        });
      }
      source.dispose();
    }),
    (async () => {
      const [impCamphor, impMeta, cypressSpray, palmFrond, winVista, canMenu] = await Promise.all([
        loadTex('./pbr/v33/tree_impostor_camphor.webp', true),
        loadTex('./pbr/v33/tree_impostor_metasequoia.webp', true),
        loadTex('./pbr/v33/cypress_spray.webp', true),
        loadTex('./pbr/v33/palm_frond.webp', true),
        loadTex('./pbr/v33/int_window_vista.webp', true),
        loadTex('./pbr/v33/int_canteen_menu.webp', true),
      ]);
      for (const t of [impCamphor, impMeta, cypressSpray, palmFrond, winVista, canMenu]) {
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      }
      v33.impostorCamphor = impCamphor;
      v33.impostorMetasequoia = impMeta;
      v33.cypressSpray = cypressSpray;
      v33.palmFrond = palmFrond;
      v33.windowVista = winVista;
      v33.canteenMenu = canMenu;
      const intSurfSpecs = [
        ['bookshelf', 'int_bookshelf'],
        ['acousticWood', 'int_acoustic_wood'],
        ['terrazzo', 'int_terrazzo'],
        ['dormDoor', 'int_dorm_door'],
      ];
      await Promise.all(intSurfSpecs.map(async ([prop, slug]) => {
        const [map, normalMap] = await Promise.all([
          loadTex(`./pbr/v33/${slug}_diff.webp`, true),
          loadTex(`./pbr/v33/${slug}_norm.webp`, false),
        ]);
        v33[prop] = { map, normalMap };
      }));
    })(),
    (async () => {
      const [camphorDiff, camphorNorm, ginkgoDiff] = await Promise.all([
        loadTex('./pbr/tex/camphor_cluster_diff.webp', true),
        loadTex('./pbr/tex/camphor_cluster_norm.webp', false),
        loadTex('./pbr/tex/ginkgo_cluster_diff.webp', true),
      ]);
      for (const t of [camphorDiff, camphorNorm, ginkgoDiff]) {
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      }
      foliagePbr.camphorDiff = camphorDiff;
      foliagePbr.camphorNorm = camphorNorm;
      foliagePbr.ginkgoDiff = ginkgoDiff;
    })(),
  ]);

  // Keep crisp Nano Banana multi-tone plaza granite directly on campusSurfaces.plazaGranite!
  if (pbr.granite_paving?.map && !pbr.granite_paving.map.isDataTexture) {
    campusSurfaces.plazaGranite?.dispose?.();
    campusSurfaces.plazaGranite = pbr.granite_paving.map;
  }
  const lib = { pbr, facadePbr, foliagePbr, campusSurfaces, v31, v33, v36 };

  // Convenience aliases pointing straight to real photographic PBR maps
  lib.granite = pbr.granite_paving.map;
  lib.graniteNormal = pbr.granite_paving.normalMap;
  lib.graniteRough = pbr.granite_paving.roughnessMap;
  lib.graniteWall = pbr.granite_wall;
  lib.archStone = pbr.arch_stone;
  lib.woodFloor = pbr.wood_deck.map;
  lib.woodDeck = pbr.wood_deck;
  lib.marble = pbr.marble.map;
  lib.marblePbr = pbr.marble;
  lib.barkPbr = pbr.bark;
  lib.embankmentPbr = pbr.embankment;
  lib.grassPbr = pbr.grass;
  lib.asphaltPbr = pbr.asphalt;
  lib.roofTilesPbr = pbr.roof_tiles;
  lib.sidewalkPbr = pbr.sidewalk;
  lib.gateStonePbr = pbr.gate_stone;
  lib.plaza = pbr.granite_paving.map;

  const asphaltImg = pbr.asphalt.map.image;
  const pavingImg = pbr.granite_paving.map.image;
  const stoneImg = pbr.arch_stone.map.image;

  // v31 Nano Banana photorealistic dressed limestone cladding & aligned normal map (direct from NCU 360° Gate & Library!)
  if (v31.gateLimestone && !v31.gateLimestone.map.isDataTexture) {
    lib.whiteGateStone = v31.gateLimestone.map;
    lib.whiteGateStoneNorm = v31.gateLimestone.normalMap;
  } else {
    lib.whiteGateStone = pbr.arch_stone.map;
    lib.whiteGateStoneNorm = pbr.arch_stone.normalMap;
  }

  // v33 Nano Banana photorealistic alpha-cutout Canary Island Date Palm frond (fallback to procedural only if offline)
  if (v33.palmFrond && !v33.palmFrond.isDataTexture) {
    lib.palmFrond = v33.palmFrond;
  } else {
    lib.palmFrond = makeCanvas(256, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Central rachis stem
    ctx.strokeStyle = '#5c7c2c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w / 2, h - 8);
    ctx.lineTo(w / 2, 16);
    ctx.stroke();
    // ~48 pairs of crisp slender feathery pinnate leaflets radiating outward
    const pairs = 46;
    for (let i = 0; i < pairs; i++) {
      const t = i / (pairs - 1); // 0 bottom -> 1 tip
      const y = h - 22 - t * (h - 44);
      const env = Math.sin(Math.pow(t, 0.72) * Math.PI);
      const len = (24 + env * 98) * (0.92 + Math.random() * 0.16);
      for (const s of [-1, 1]) {
        const hue = 94 + Math.random() * 18;
        const sat = 42 + Math.random() * 14;
        const light = 22 + t * 14 + Math.random() * 6;
        ctx.strokeStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
        ctx.lineWidth = 3.2 - t * 1.4;
        ctx.beginPath();
        ctx.moveTo(w / 2, y);
        ctx.quadraticCurveTo(w / 2 + s * len * 0.55, y - 10, w / 2 + s * len, y - 24 + (1 - t) * 14);
        ctx.stroke();
      }
    }
    }, true, maxAniso);
  }

  // Authentic bold Zhao Puchu metallic-gold calligraphy plaque with natural recessed cornice drop shadow
  lib.gateCalligraphy = makeCanvas(1400, 240, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Realistic soft downward sun shadow cast by the overhanging top stone beam inside the plaque recess!
    const topSh = ctx.createLinearGradient(0, 0, 0, 56);
    topSh.addColorStop(0, 'rgba(30,34,42,0.34)');
    topSh.addColorStop(1, 'rgba(30,34,42,0)');
    ctx.fillStyle = topSh;
    ctx.fillRect(0, 0, w, 56);
    // Subtle dark recessed inner perimeter hairline frame
    ctx.strokeStyle = 'rgba(72,76,84,0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Rich sculptural gold brush lettering ("南  昌  大  学") with realistic bevel highlight & deep drop shadow
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const font = '900 154px "STKaiti", "KaiTi", "DFKai-SB", "Songti SC", "Microsoft YaHei", serif';
    ctx.font = font;
    // Grounded carved cast shadow
    ctx.fillStyle = 'rgba(42,30,10,0.52)';
    ctx.fillText('南  昌  大  学', w * 0.48 + 4, h * 0.54 + 5);
    // Warm sunlit metallic bronze-gold gradient fill
    const g = ctx.createLinearGradient(0, h * 0.16, 0, h * 0.86);
    g.addColorStop(0, '#c89b32');
    g.addColorStop(0.45, '#9d6f18');
    g.addColorStop(0.75, '#b68624');
    g.addColorStop(1, '#7a5410');
    ctx.fillStyle = g;
    ctx.fillText('南  昌  大  学', w * 0.48, h * 0.54);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(74,48,8,0.45)';
    ctx.strokeText('南  昌  大  学', w * 0.48, h * 0.54);

    // Small authentic vertical artist signature on the right (seen in ref/wiki_0.jpg!)
    ctx.font = '600 22px "STKaiti", "KaiTi", serif';
    ctx.fillStyle = '#47433c';
    const sig = ['赵', '朴', '初', '题'];
    sig.forEach((ch, idx) => ctx.fillText(ch, w * 0.865, 92 + idx * 24));
  }, true, maxAniso);

  // Real photographic asphalt road composited with crisp university lane markings & tiled granite curbs
  lib.roadAvenue = makeCanvas(1024, 1024, (ctx, w, h) => {
    ctx.drawImage(asphaltImg, 0, 0, w, h);
    // Subtle road tire wear darkening in lane centers
    ctx.fillStyle = 'rgba(15,18,22,0.18)';
    ctx.fillRect(w * 0.14, 0, w * 0.3, h);
    ctx.fillRect(w * 0.56, 0, w * 0.3, h);
    // Photographic granite sidewalk borders along left & right edges
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 92, h);
    ctx.rect(w - 92, 0, 92, h);
    ctx.clip();
    ctx.drawImage(pavingImg, 0, 0, 256, 256);
    ctx.drawImage(pavingImg, 0, 256, 256, 256);
    ctx.drawImage(pavingImg, 0, 512, 256, 256);
    ctx.drawImage(pavingImg, 0, 768, 256, 256);
    ctx.drawImage(pavingImg, w - 256, 0, 256, 256);
    ctx.drawImage(pavingImg, w - 256, 256, 256, 256);
    ctx.drawImage(pavingImg, w - 256, 512, 256, 256);
    ctx.drawImage(pavingImg, w - 256, 768, 256, 256);
    ctx.restore();
    // Crisp chamfered granite curb highlight & gutter shadow
    ctx.fillStyle = '#d4d2cc';
    ctx.fillRect(88, 0, 12, h);
    ctx.fillRect(w - 100, 0, 12, h);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(100, 0, 8, h);
    ctx.fillRect(w - 108, 0, 8, h);
    // Weathered crisp white road edge lines, tire-worn yellow centerline & realistic curb gutter dust/leaves (v20)!
    let rSeed = 91823;
    const rRnd = () => { rSeed = (rSeed * 1664525 + 1013904223) >>> 0; return rSeed / 4294967296; };

    // Subtle asphalt repair crack lines & dark oil streaks along vehicle wheel paths
    ctx.strokeStyle = 'rgba(18,20,24,0.34)';
    ctx.lineWidth = 2.2;
    for (let k = 0; k < 6; k++) {
      let cx = 140 + rRnd() * (w - 280);
      let cy = rRnd() * h;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rRnd() - 0.5) * 44;
        cy += 24 + rRnd() * 48;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    // Weathered road paint helper (subtle asphalt aggregate break-through so paint never looks newly plastic!)
    const drawWornLine = (x, y, rw, rh, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, rw, rh);
      ctx.fillStyle = 'rgba(42,46,52,0.28)';
      const nScuff = Math.max(4, Math.floor((rh * rw) / 220));
      for (let s = 0; s < nScuff; s++) {
        ctx.fillRect(x + rRnd() * rw, y + rRnd() * rh, 1.5 + rRnd() * 3.5, 2 + rRnd() * 8);
      }
    };
    drawWornLine(118, 0, 10, h, 'rgba(232,236,240,0.78)');
    drawWornLine(w - 128, 0, 10, h, 'rgba(232,236,240,0.78)');
    drawWornLine(w / 2 - 14, 0, 10, h, 'rgba(222,162,20,0.82)');
    drawWornLine(w / 2 + 4, 0, 10, h, 'rgba(222,162,20,0.82)');
    for (let y = 32; y < h; y += 192) {
      drawWornLine(w * 0.29, y, 10, 86, 'rgba(236,240,244,0.72)');
      drawWornLine(w * 0.71 - 10, y, 10, 86, 'rgba(236,240,244,0.72)');
    }
    // Scattered windblown gutter grit & fallen golden camphor leaf specks tucked along curb seams!
    for (let k = 0; k < 140; k++) {
      const sideL = k % 2 === 0;
      const lx = sideL ? (96 + rRnd() * 36) : (w - 132 + rRnd() * 36);
      const ly = rRnd() * h;
      ctx.fillStyle = rRnd() > 0.35 ? 'rgba(136, 98, 44, 0.56)' : 'rgba(92, 82, 68, 0.42)';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 2.2 + rRnd() * 3.2, 1.2 + rRnd() * 1.8, rRnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, true, maxAniso);
  lib.roadAvenue.wrapS = lib.roadAvenue.wrapT = THREE.RepeatWrapping;

  // Weathered painted crosswalk zebra-bar texture (subtle rubber tire scuff fade across wheel paths!)
  lib.crosswalkWear = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, w, h);
    let ws = 33191;
    const wRnd = () => { ws = (ws * 1664525 + 1013904223) >>> 0; return ws / 4294967296; };
    for (let i = 0; i < 420; i++) {
      const x = wRnd() * w, y = wRnd() * h;
      const midWear = 1 - Math.abs(y / h - 0.5) * 1.4;
      ctx.fillStyle = `rgba(48, 52, 58, ${(0.08 + Math.max(0, midWear) * 0.26).toFixed(3)})`;
      ctx.fillRect(x, y, 2 + wRnd() * 9, 2 + wRnd() * 6);
    }
  }, true, maxAniso);

  // GTA-style glossy tire-track roughness map: sun catches sleek specular ribbons down asphalt lanes!
  lib.roadAvenueRough = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, w, h);
    // Matte granite sidewalks along road edges
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(0, 0, 48, h);
    ctx.fillRect(w - 48, 0, 48, h);
    // Polished rubber-worn tire tracks (lower roughness -> golden sunlight gleams down the avenue!)
    const drawTrack = (cx, rw) => {
      const g = ctx.createLinearGradient(cx - rw, 0, cx + rw, 0);
      g.addColorStop(0, 'rgba(72,72,72,0)');
      g.addColorStop(0.5, 'rgba(64,64,64,0.82)');
      g.addColorStop(1, 'rgba(72,72,72,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - rw, 0, rw * 2, h);
    };
    drawTrack(w * 0.22, w * 0.065);
    drawTrack(w * 0.37, w * 0.065);
    drawTrack(w * 0.63, w * 0.065);
    drawTrack(w * 0.78, w * 0.065);
  }, false, maxAniso);
  lib.roadAvenueRough.wrapS = lib.roadAvenueRough.wrapT = THREE.RepeatWrapping;

  lib.roadCampus = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.drawImage(asphaltImg, 0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, 0, w, h);
    // 保留骨料纹理，按十米一循环铺出分块边沟和靠路缘的积灰。
    for (let side=0;side<2;side++){
      ctx.save();
      if(side){ctx.translate(w,0);ctx.scale(-1,1)}
      for(let i=0;i<10;i++){
        const y=i*h/10;
        ctx.fillStyle='rgba(194,189,174,'+(.4+.09*Math.sin(i*17))+')';
        ctx.fillRect(0,y,29,h/10);
        ctx.fillStyle='rgba(42,39,34,.48)';
        ctx.fillRect(0,y,29,1.2);
      }
      const shade=ctx.createLinearGradient(0,0,47,0);
      shade.addColorStop(0,'rgba(41,37,30,.58)');
      shade.addColorStop(.42,'rgba(67,57,45,.12)');
      shade.addColorStop(.62,'rgba(61,54,41,.29)');
      shade.addColorStop(1,'rgba(63,56,42,0)');
      ctx.fillStyle=shade;
      ctx.fillRect(0,0,47,h);
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(244,247,250,0.58)';
    for (let y = 24; y < h; y += 128) ctx.fillRect(w / 2 - 4, y, 8, 52);
  }, true, maxAniso);
  lib.roadCampus.wrapS = lib.roadCampus.wrapT = THREE.RepeatWrapping;

  lib.roadBridge = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.drawImage(asphaltImg, 0, 0, w, h);
    ctx.fillStyle = '#cfccc5';
    ctx.fillRect(0, 0, 46, h);
    ctx.fillRect(w - 46, 0, 46, h);
    ctx.fillStyle = 'rgba(234,179,8,0.88)';
    ctx.fillRect(w / 2 - 7, 0, 5, h);
    ctx.fillRect(w / 2 + 2, 0, 5, h);
    ctx.fillStyle = 'rgba(248,250,252,0.78)';
    for (let y = 24; y < h; y += 112) {
      ctx.fillRect(w * 0.27, y, 6, 48);
      ctx.fillRect(w * 0.73 - 6, y, 6, 48);
    }
  }, true, maxAniso);
  lib.roadBridge.wrapS = lib.roadBridge.wrapT = THREE.RepeatWrapping;

  // v31: Replace flat 2D Canvas rectangle facades on all 445 buildings with real 360°-grounded Nano Banana PBR elevation sets!
  lib.facades = {
    library: facadePbr.white_modern,
    teaching: facadePbr.white_modern,
    lab: facadePbr.warm_lab,
    dorm: facadePbr.brick_dorm,
    canteen: facadePbr.canteen_real || facadePbr.white_modern,
    admin: facadePbr.white_modern,
    gym: facadePbr.glass_curtain,
    other: facadePbr.white_modern,
  };

  lib.roof = pbr.arch_stone.map;

  lib.solarPanel = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#14243e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    for (let x = 0; x <= w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  }, true, maxAniso);
  lib.solarPanel.wrapS = lib.solarPanel.wrapT = THREE.RepeatWrapping;

  if (v33.windowVista && !v33.windowVista.isDataTexture) {
    lib.windowView = v33.windowVista;
  } else {
    lib.windowView = makeCanvas(512, 512, (ctx, w, h) => {
    // Photographic soft-focus sunlit blue sky & bokeh green camphor canopy vista seen through interior glass
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#3e78b8');
    sky.addColorStop(0.55, '#8abce6');
    sky.addColorStop(1, '#dbe8f4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // Soft feathered photographic cloud puffs
    for (let i = 0; i < 18; i++) {
      const cx = (i * 37) % w, cy = 48 + (i % 4) * 38, r = 56 + (i % 3) * 24;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(0, 'rgba(255,255,255,0.55)');
      g.addColorStop(0.55, 'rgba(245,250,255,0.22)');
      g.addColorStop(1, 'rgba(245,250,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    // Soft out-of-focus campus horizon & sunlit bokeh camphor trees along lower third
    const ground = ctx.createLinearGradient(0, h * 0.58, 0, h);
    ground.addColorStop(0, '#a6b8c4');
    ground.addColorStop(0.3, '#3b5c34');
    ground.addColorStop(1, '#233b1e');
    ctx.fillStyle = ground;
    ctx.fillRect(0, h * 0.58, w, h * 0.42);
    for (let i = 0; i < 55; i++) {
      const cx = Math.random() * w;
      const cy = h * 0.64 + Math.random() * h * 0.34;
      const r = 18 + Math.random() * 32;
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
      const col = i % 3 === 0 ? '92,138,64' : i % 3 === 1 ? '56,96,42' : '132,168,86';
      g.addColorStop(0, `rgba(${col},0.48)`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
    }, true, maxAniso);
  }

  lib.soccer = makeCanvas(1024, 512, (ctx, w, h) => {
    ctx.drawImage(pbr.grass.map.image, 0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(42,102,42,0.42)' : 'rgba(66,134,58,0.34)';
      ctx.fillRect((i * w) / 16, 0, w / 16 + 1, h);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 5;
    ctx.strokeRect(36, 32, w - 72, h - 64);
    ctx.beginPath(); ctx.moveTo(w / 2, 32); ctx.lineTo(w / 2, h - 32); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 68, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeRect(36, h / 2 - 92, 112, 184);
    ctx.strokeRect(w - 148, h / 2 - 92, 112, 184);
  }, true, maxAniso);

  lib.basketball = makeCanvas(512, 1024, (ctx, w, h) => {
    ctx.drawImage(pbr.wood_deck.map.image, 0, 0, w, h);
    ctx.fillStyle = 'rgba(214,162,98,0.45)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, w, 34); ctx.fillRect(0, h - 34, w, 34);
    ctx.fillRect(0, 0, 26, h); ctx.fillRect(w - 26, 0, 26, h);
    ctx.fillStyle = 'rgba(185,28,28,0.85)';
    ctx.fillRect(w / 2 - 70, 34, 140, 178);
    ctx.fillRect(w / 2 - 70, h - 212, 140, 178);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(26, 34, w - 52, h - 68);
    ctx.beginPath(); ctx.moveTo(26, h / 2); ctx.lineTo(w - 26, h / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 56, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, 110, 188, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h - 110, 188, 1.12 * Math.PI, 1.88 * Math.PI); ctx.stroke();
  }, true, maxAniso);

  const trackSz = isLow ? 1024 : 2048;
  lib.trackOval = makeCanvas(trackSz, trackSz, (ctx, w, h) => {
    paintTrack(ctx,w,h);
    let ts = 77311;
    const tRnd = () => { ts = (ts * 1664525 + 1013904223) >>> 0; return ts / 4294967296; };
    const grainN = isLow ? 18000 : 48000;
    for (let i = 0; i < grainN; i++) {
      ctx.fillStyle = tRnd() > 0.5 ? 'rgba(255,220,200,0.06)' : 'rgba(55,14,10,0.08)';
      ctx.fillRect(tRnd() * w, tRnd() * h, 2, 2);
    }

  }, true, maxAniso);

  lib.lampPool = makeCanvas(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
    g.addColorStop(0.35, 'rgba(255, 192, 95, 0.45)');
    g.addColorStop(0.75, 'rgba(255, 170, 70, 0.12)');
    g.addColorStop(1, 'rgba(255, 170, 70, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, true, 2);

  return lib;
}

/**
 * Generates crisp architectural typography plaques & stone-carved metallic lettering.
 */
export function makeSignTexture(text, {
  bg = 'transparent',
  fg = '#d4a63a',
  border = '',
  w = 1024,
  h = 220,
  fontSize = 104,
  vertical = false,
  sub = '',
  shadow = true,
} = {}) {
  return makeCanvas(w, h, (ctx) => {
    ctx.clearRect(0, 0, w, h);
    if (bg !== 'transparent') {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
    }
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (shadow) {
      ctx.shadowColor = 'rgba(0,0,0,0.48)';
      ctx.shadowBlur = 9;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 3;
    }
    ctx.fillStyle = fg;
    ctx.font = `700 ${fontSize}px "STKaiti", "KaiTi", "Songti SC", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", serif`;
    if (vertical) {
      const glyphs = Array.from(text);
      const spacing = Math.min(fontSize * 1.35, h / (glyphs.length + 1));
      glyphs.forEach((glyph, i) => ctx.fillText(glyph, w / 2, h / 2 + spacing * (i - (glyphs.length - 1) / 2)));
    } else {
      ctx.fillText(text, w / 2, sub ? h * 0.42 : h * 0.52);
    }
    if (sub) {
      ctx.shadowBlur = 3;
      ctx.font = `500 ${Math.round(fontSize * 0.28)}px "Segoe UI", sans-serif`;
      ctx.fillStyle = bg === 'transparent' ? fg : 'rgba(241,245,249,0.88)';
      ctx.fillText(sub, w / 2, h * 0.78);
    }
  });
}
