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
  return mat;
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
        float transomBar = 1.0 - smoothstep(0.016, 0.0, abs(vLobUv.y - 0.80));
        float kickPlate = smoothstep(0.04, 0.055, vLobUv.y);
        float paneMask = mX * transomBar * kickPlate;

        vec3 N = normalize(vLobWNrm);
        vec3 upRef = abs(N.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 T = normalize(cross(upRef, N));
        vec3 B = cross(N, T);
        vec3 Vw = normalize(vLobWPos - cameraPosition);
        vec3 Vt = vec3(dot(Vw, T), dot(Vw, B), dot(Vw, N));

        vec3 ro = vec3(vLobUv.x * 2.0 - 1.0, vLobUv.y * 2.0 - 1.0, -0.98);
        vec3 rd = normalize(vec3(Vt.x * 0.65, Vt.y * 0.74, abs(Vt.z) + 0.34));
        vec3 boxMax = vec3(1.18, 1.0, 1.35);
        vec3 boxMin = vec3(-1.18, -1.0, -1.05);
        vec3 tA = (boxMax - ro) / (rd + vec3(1e-4));
        vec3 tB = (boxMin - ro) / (rd + vec3(1e-4));
        vec3 tFar = max(tA, tB);
        float tHit = min(min(tFar.x, tFar.y), tFar.z);
        vec3 hit = ro + rd * tHit;

        vec3 lobCol = vec3(0.54, 0.50, 0.44);
        float isCeil = step(0.95, hit.y);
        float isFloor = step(0.95, -hit.y);
        float isBack = step(1.28, hit.z);

        if (isCeil > 0.5) {
          float stripX = smoothstep(0.24, 0.12, abs(fract(hit.x * 1.6 + 0.5) - 0.5));
          float stripZ = smoothstep(0.32, 0.18, abs(fract(hit.z * 1.35 + 0.5) - 0.5));
          float led = max(stripX * 0.65, stripX * stripZ * 1.25);
          lobCol = mix(vec3(0.62, 0.60, 0.57), vec3(1.55, 1.42, 1.18), led);
        } else if (isFloor > 0.5) {
          float tile = 0.93 + 0.07 * step(0.04, fract(hit.x * 3.0)) * step(0.04, fract(hit.z * 3.0));
          float reflGlow = smoothstep(0.85, 0.0, abs(hit.x)) * 0.24;
          vec3 floorBase = (uVariant > 2.5 && uVariant < 3.5) ? vec3(0.58, 0.42, 0.25) : vec3(0.60, 0.56, 0.50);
          lobCol = floorBase * tile + vec3(0.32, 0.28, 0.22) * reflGlow;
        } else if (isBack > 0.5) {
          vec2 backUv = vec2(clamp((hit.x / 1.18) * 0.5 + 0.5, 0.002, 0.998), clamp(hit.y * 0.5 + 0.5, 0.002, 0.998));
          lobCol = texture2D(uBackTex, backUv).rgb * 1.05;
        } else {
          float pil = 0.84 + 0.16 * step(0.2, fract(hit.z * 2.0));
          lobCol = vec3(0.56, 0.53, 0.48) * pil * (0.76 + 0.24 * (hit.y * 0.5 + 0.5));
        }

        if (uVariant < 1.5 && ro.y < -0.18) {
          float gateX = abs(fract((vLobUv.x - 0.08) * 4.5) - 0.5);
          float turnstilePost = smoothstep(0.11, 0.07, gateX) * smoothstep(-0.22, -0.30, ro.y);
          float ledDot = smoothstep(0.055, 0.02, length(vec2(gateX * 0.8, ro.y + 0.31)));
          lobCol = mix(lobCol, vec3(0.24, 0.27, 0.31), turnstilePost * 0.72);
          lobCol += vec3(0.15, 0.95, 0.42) * ledDot * 0.85;
        }

        float depthFade = mix(1.0, 0.78, smoothstep(-0.6, 1.35, hit.z));
        vec3 Vdir = normalize(cameraPosition - vLobWPos);
        float fresnel = pow(1.0 - max(dot(N, Vdir), 0.0), 3.4);
        float interiorLum = mix(0.92, 1.48, uNight);
        vec3 warmInterior = lobCol * depthFade * interiorLum * mix(vec3(0.98, 0.95, 0.89), vec3(1.08, 0.92, 0.72), uNight);
        vec3 glassMix = mix(warmInterior, diffuseColor.rgb * 0.52, clamp(0.08 + fresnel * 0.54, 0.06, 0.68));
        vec3 frameCol = vec3(0.08, 0.11, 0.15);
        diffuseColor.rgb = mix(frameCol, glassMix, paneMask);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(0.38, 0.08, paneMask);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += warmInterior * paneMask * mix(0.42, 0.92, uNight);`,
      );
  };
  return mat;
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
        const raw = await loader.loadAsync(reqUrl);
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

  const pbr = {};
  const campusSurfaces = {};
  const facadeKeys = ['brick_dorm', 'white_modern', 'warm_lab', 'glass_curtain'];
  const facadePbr = {};
  const foliagePbr = {};
  await Promise.all([
    ...pbrNames.map(async (name) => {
      const [map, normalMap, roughnessMap] = await Promise.all([
        loadTex(`./pbr/tex/${name}_diff.webp`, true),
        loadTex(`./pbr/tex/${name}_norm.webp`, false),
        loadTex(`./pbr/tex/${name}_rough.webp`, false),
      ]);
      pbr[name] = { map, normalMap, roughnessMap };
    }),
    ...facadeKeys.map(async (key) => {
      const [map, normalMap, roughnessMap, metalnessMap, emissiveMap] = await Promise.all([
        loadTex(`./pbr/facades/${key}_diff.webp`, true),
        loadTex(`./pbr/facades/${key}_norm.webp`, false),
        loadTex(`./pbr/facades/${key}_rough.webp`, false),
        loadTex(`./pbr/facades/${key}_metal.webp`, false),
        loadTex(`./pbr/facades/${key}_emissive.webp`, true),
      ]);
      facadePbr[key] = { map, normalMap, roughnessMap, metalnessMap, emissiveMap };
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

  const pavingGrain = campusSurfaces.plazaGranite;
  if (pavingGrain && !pbr.granite_paving.map.isDataTexture) {
    const size = isLow ? 256 : 512;
    const pavingDetail = makeCanvas(size, size, (ctx, w, h) => {
      ctx.drawImage(pbr.granite_paving.map.image, 0, 0, w, h);
      ctx.globalCompositeOperation = 'soft-light';
      ctx.globalAlpha = 0.34;
      const tile = w / 4;
      for (let y = 0; y < h; y += tile) {
        for (let x = 0; x < w; x += tile) ctx.drawImage(pavingGrain.image, x, y, tile, tile);
      }
    }, true, maxAniso);
    pavingDetail.wrapS = pavingDetail.wrapT = THREE.RepeatWrapping;
    campusSurfaces.plazaGranite = pavingDetail;
    pavingGrain.dispose();
  }
  const lib = { pbr, facadePbr, foliagePbr, campusSurfaces };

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

  // Photorealistic architectural brushed white-ivory granite panel cladding (crisp joints, subtle mineral variation & rainwater weathering!)
  lib.whiteGateStone = makeCanvas(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#e7e5df';
    ctx.fillRect(0, 0, w, h);
    const gateSurface = campusSurfaces.gateStone?.image;
    if (gateSurface || !pbr.arch_stone.map.isDataTexture) {
      ctx.globalAlpha = gateSurface ? 0.72 : 0.42;
      ctx.drawImage(gateSurface || stoneImg, 0, 0, w, h);
    }
    ctx.globalAlpha = 1.0;
    const cell = 128;
    let s = 88213;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const d = (rnd() - 0.5) * 16;
        const warm = (rnd() - 0.5) * 8;
        ctx.fillStyle = d > 0
          ? `rgba(${255}, ${Math.round(252 + warm * 0.3)}, ${Math.round(246 - warm * 0.4)}, ${d / 185})`
          : `rgba(82, 80, 76, ${-d / 175})`;
        ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
        // Subtle top-joint rain drip & micro-bevel highlight on each dressed granite slab
        const drip = ctx.createLinearGradient(x, y + 2, x, y + 26);
        drip.addColorStop(0, `rgba(68, 66, 62, ${(0.025 + rnd() * 0.035).toFixed(3)})`);
        drip.addColorStop(1, 'rgba(68, 66, 62, 0)');
        ctx.fillStyle = drip;
        ctx.fillRect(x + 2, y + 2, cell - 4, 24);
      }
    }
    // Fine crisp architectural expansion joints + subtle sunlit bottom lip
    ctx.strokeStyle = 'rgba(72, 74, 78, 0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += cell) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < w; i += cell) {
      ctx.beginPath(); ctx.moveTo(i + 2.5, 0); ctx.lineTo(i + 2.5, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i + 2.5); ctx.lineTo(w, i + 2.5); ctx.stroke();
    }
  }, true, maxAniso);
  lib.whiteGateStone.wrapS = lib.whiteGateStone.wrapT = THREE.RepeatWrapping;

  // Aligned 1024x1024 dressed-stone panel joint normal map (beveled ashlar seams + subtle granite micro-relief & rainwater grooves!)
  lib.whiteGateStoneNorm = makeCanvas(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = 'rgb(128, 128, 255)';
    ctx.fillRect(0, 0, w, h);
    const cell = 128;
    let s = 44129;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    // Subtle granite grain & per-panel normal tilt so adjacent stone panels catch sunlight slightly differently!
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const nx = Math.round(128 + (rnd() - 0.5) * 14);
        const ny = Math.round(128 + (rnd() - 0.5) * 14);
        ctx.fillStyle = `rgb(${nx}, ${ny}, 252)`;
        ctx.fillRect(x + 4, y + 4, cell - 8, cell - 8);
        // Subtle vertical rainwater micro-streaks below horizontal expansion joints
        for (let k = 0; k < 5; k++) {
          const rx = x + 10 + rnd() * (cell - 20);
          const rLen = 14 + rnd() * 34;
          ctx.fillStyle = 'rgba(136, 124, 248, 0.35)';
          ctx.fillRect(rx, y + 4, 2, rLen);
        }
      }
    }
    // Crisp recessed V-groove panel bevel normals along every 128px horizontal & vertical stone seam!
    for (let i = 0; i < w; i += cell) {
      // Left bevel of vertical groove (-X) & right bevel (+X)
      ctx.fillStyle = 'rgb(64, 128, 235)';
      ctx.fillRect(i, 0, 3, h);
      ctx.fillStyle = 'rgb(192, 128, 235)';
      ctx.fillRect(Math.min(w - 3, i + 3), 0, 3, h);
      // Top bevel of horizontal groove (-Y) & bottom bevel (+Y)
      ctx.fillStyle = 'rgb(128, 64, 235)';
      ctx.fillRect(0, i, w, 3);
      ctx.fillStyle = 'rgb(128, 192, 235)';
      ctx.fillRect(0, Math.min(h - 3, i + 3), w, 3);
    }
  }, false, maxAniso);
  lib.whiteGateStoneNorm.wrapS = lib.whiteGateStoneNorm.wrapT = THREE.RepeatWrapping;

  // Feathery alpha-cutout Canary Island Date Palm frond texture (matching lush palms behind NCU Main Gate in ref/wiki_0.jpg!)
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
    ctx.fillStyle = '#cbc7bf';
    ctx.fillRect(0, 0, 42, h);
    ctx.fillRect(w - 42, 0, 42, h);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(42, 0, 5, h);
    ctx.fillRect(w - 47, 0, 5, h);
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

  // A four-floor tile for buildings without detailed window geometry.
  const drawWindowBays = (ctx, w, h, emissive) => {
    const stride = w / 8;
    for (let floor = 0; floor < 4; floor++) {
      const y = floor * h / 4 + h * 0.057;
      const height = h * 0.103;
      for (let bay = 0; bay < 8; bay++) {
        const x = bay * stride + stride * 0.045;
        const width = stride * 0.91;
        if (emissive) {
          if ((floor * 5 + bay * 7) % 11 > 2) continue;
          ctx.fillStyle = (floor + bay) % 3 ? '#806b50' : '#65819e';
          ctx.fillRect(x + 2, y + 2, width - 4, height - 4);
          continue;
        }
        const tintShift = ((bay * 3 + floor) % 5) * 4;
        const glass = ctx.createLinearGradient(0, y, 0, y + height);
        glass.addColorStop(0, '#435563');
        glass.addColorStop(0.40, `rgb(${111 + tintShift}, ${132 + tintShift}, ${146 + tintShift})`);
        glass.addColorStop(1, '#576672');
        ctx.fillStyle = '#45535a';
        ctx.fillRect(x, y - 1, width, height + 2);
        ctx.fillStyle = glass;
        ctx.fillRect(x + 2, y + 2, width - 4, height - 4);
        ctx.fillStyle = '#9ba8af';
        ctx.fillRect(x + width / 2, y + 1, 1.8, height - 2);
        ctx.fillStyle = '#e7e5df';
        ctx.fillRect(x, y + height + 1, width, 2.5);
      }
    }
  };
  const campusWall = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#eeeae2';
    ctx.fillRect(0, 0, w, h);
    if (campusSurfaces.whiteRender) {
      ctx.globalAlpha = 0.70;
      ctx.drawImage(campusSurfaces.whiteRender.image, 0, 0, w, h);
      ctx.globalAlpha = 1.0;
    }
    drawWindowBays(ctx, w, h, false);
  }, true, maxAniso);
  const campusWindows = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);
    drawWindowBays(ctx, w, h, true);
  }, true, maxAniso);
  for (const tex of [campusWall, campusWindows]) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const plasterFacade = { map: campusWall, normalMap: null, roughnessMap: null, metalnessMap: null, emissiveMap: campusWindows };

  lib.facades = {
    library: facadePbr.white_modern,
    teaching: plasterFacade,
    lab: plasterFacade,
    dorm: facadePbr.brick_dorm,
    canteen: facadePbr.warm_lab,
    admin: plasterFacade,
    gym: facadePbr.glass_curtain,
    other: plasterFacade,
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

  lib.trackOval = makeCanvas(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#9e3f32';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 20000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,200,0.06)' : 'rgba(60,15,10,0.08)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    ctx.strokeStyle = 'rgba(248,250,252,0.88)';
    ctx.lineWidth = 3;
    const cx = w / 2, cy = h / 2;
    for (let lane = 0; lane < 8; lane++) {
      ctx.beginPath();
      ctx.arc(cx, cy, 345 + lane * 20, 0, Math.PI * 2);
      ctx.stroke();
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
    ctx.font = `700 ${fontSize}px "STKaiti", "KaiTi", "Songti SC", "PingFang SC", "Microsoft YaHei", serif`;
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
