import {bankMask,bankDistance} from './lakeGrove.js';
import { refineBanks, shoreProfile } from './shoreProfile.js';
import { onConnector } from './districtPaths.js';
import { walks } from './campusAxis.js';
import { StreetHeights } from './survey.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GROUND_ENV_UNIFORMS } from './photoRealShader.js';

/**
 * Architectural-grade campus terrain:
 * - Cleans DSM building/tree height contamination inside the core campus so lakesides & plazas
 *   never sprout grotesque mud mountains (while retaining gentle landscaped campus grading).
 * - Replaces blurry 1m/px satellite soup underfoot with dual-scale anti-tiled real photographic
 *   CC0 grass PBR (albedo + normal + roughness) + triplanar real cut-stone masonry embankments
 *   along lake shores, subtly modulated by macro satellite color variation.
 * - Populates dense wind-swaying 3D instanced grass tufts across core campus lawns.
 */
export class CampusTerrain {
  constructor() {
    this.meta = null;
    this.grid = null;
    this.waterLevel = 0;
    this.bankGround=bankMask();
    this.baseElev = 24.0;
    this.sunkenPlazas = [];
    this.flatPads = [];
    this.street = new StreetHeights();
    this.bridgeDecks = [];
    this.flatDecks = [];
    this.circleDecks = [];
    this.seasonTintUniform = { value: new THREE.Color('#ffffff') };
  }

  setSeason(season) {
    const map = { spring: '#b8f09c', summer: '#ffffff', autumn: '#dab66a', winter: '#98a68a' };
    this.seasonTintUniform.value.set(map[season] || '#ffffff');
  }

  async load(baseUrl = './world/') {
    const [metaRes, binRes] = await Promise.all([
      fetch(baseUrl + 'height.json'),
      fetch(baseUrl + 'height.bin'),
    ]);
    this.meta = await metaRes.json();
    const raw = new Float32Array(await binRes.arrayBuffer());

    const sorted = Array.from(raw).sort((a, b) => a - b);
    const p12 = sorted[Math.floor(sorted.length * 0.12)];
    this.baseElev = p12 - 0.35;

    const { nx, nz, step, x0, z0 } = this.meta;
    let cur = new Float32Array(raw.length);
    for (let j = 0; j < nz; j++) {
      const z = z0 + j * step;
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * step;
        const idx = j * nx + i;
        let h = raw[idx] - this.baseElev;
        if (h < 1.3) h = 1.3 + (h - 1.3) * 0.35;
        h = Math.max(0.85, h);

        // Smooth blend between core landscaped campus datum (2.35m ± gentle 1.35m grading)
        // and outer natural Jiangnan hills (Lailong Hill / Yifeng Hill) — eliminates fake DEM mud mounds!
        const dx = Math.max(0, Math.abs(x - 240) - 960);
        const dz = Math.max(0, Math.abs(z + 580) - 820);
        const outT = THREE.MathUtils.clamp(Math.hypot(dx, dz) / 260, 0, 1);
        const coreH = 2.35 + Math.tanh((h - 2.35) * 0.14) * 1.25;
        const outerH = 2.35 + (h - 2.35) * 0.58;
        cur[idx] = THREE.MathUtils.lerp(coreH, outerH, outT * outT * (3 - 2 * outT));
      }
    }

    // Smooth pass to remove stair-stepping artifacts
    const tmp = new Float32Array(raw.length);
    for (let pass = 0; pass < 3; pass++) {
      for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
          const idx = j * nx + i;
          if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) tmp[idx] = cur[idx];
          else tmp[idx] = (cur[idx] * 4 + cur[idx - 1] + cur[idx + 1] + cur[idx - nx] + cur[idx + nx]) / 8;
        }
      }
      cur.set(tmp);
    }
    this.grid = cur;
  }

  addSunkenPlaza(x, z, radius, depth) {
    const rimH = Math.max(2.35, this.getRawHeight(x + radius + 12, z));
    this.sunkenPlazas.push({ x, z, radius, depth, rimH });
  }

  addFlatPad(x, z, rx, rz, margin = 24, fixedElev = null) {
    if (fixedElev !== null) {
      this.flatPads.push({ x, z, rx, rz, margin, elev: fixedElev });
      return fixedElev;
    }
    const samples = [
      this.getRawHeight(x, z),
      this.getRawHeight(x + rx * 0.5, z),
      this.getRawHeight(x - rx * 0.5, z),
      this.getRawHeight(x, z + rz * 0.5),
      this.getRawHeight(x, z - rz * 0.5),
    ].filter((v) => v > 0.5);
    const elev = samples.length
      ? Math.max(1.8, samples.reduce((a, b) => a + b, 0) / samples.length)
      : 2.35;
    this.flatPads.push({ x, z, rx, rz, margin, elev });
    return elev;
  }

  addBridgeDeck(x1, z1, x2, z2, halfW, y, archHeight = 0, profile = null) {
    this.bridgeDecks.push({ x1, z1, x2, z2, halfW, y, archHeight, profile });
  }

  addFlatDeck(cx, cz, hw, hd, y, rotY = 0) {
    this.flatDecks.push({
      cx, cz, hw, hd, y, rotY,
      cos: rotY ? Math.cos(-rotY) : 1,
      sin: rotY ? Math.sin(-rotY) : 0,
    });
  }

  addCircleDeck(cx, cz, rMax, y, rMin = 0, halfFacing = null) {
    // 半环仅保留朝向坐标系中 z <= 0 的一侧。
    const half = halfFacing == null ? null : {x:Math.sin(halfFacing),z:Math.cos(halfFacing)};
    this.circleDecks.push({ cx, cz, rMax2: rMax * rMax, rMin2: rMin * rMin, y, half });
  }

  getWalkHeight(x, z) {
    let h = this.street.height(x, z, this.getHeight(x, z));
    for (let i = 0; i < this.bridgeDecks.length; i++) {
      const b = this.bridgeDecks[i];
      const dx = b.x2 - b.x1, dz = b.z2 - b.z1;
      const l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - b.x1) * dx + (z - b.z1) * dz) / l2));
      const px = b.x1 + t * dx, pz = b.z1 + t * dz;
      if ((x - px) ** 2 + (z - pz) ** 2 <= (b.halfW + 0.5) ** 2) {
        const deckY = b.y + (b.profile ? b.profile(t) : b.archHeight ? 4 * t * (1 - t) * b.archHeight : 0);
        if (deckY > h) h = deckY;
      }
    }
    for (let i = 0; i < this.flatDecks.length; i++) {
      const d = this.flatDecks[i];
      if (d.y <= h) continue;
      if (d.rotY) {
        const dx = x - d.cx, dz = z - d.cz;
        const lx = dx * d.cos + dz * d.sin;
        const lz = -dx * d.sin + dz * d.cos;
        if (Math.abs(lx) <= d.hw && Math.abs(lz) <= d.hd) h = d.y;
      } else if (Math.abs(x - d.cx) <= d.hw && Math.abs(z - d.cz) <= d.hd) {
        h = d.y;
      }
    }
    for (let i = 0; i < this.circleDecks.length; i++) {
      const c = this.circleDecks[i];
      if (c.y <= h) continue;
      const d2 = (x - c.cx) ** 2 + (z - c.cz) ** 2;
      if (d2 <= c.rMax2 && d2 >= c.rMin2 &&
          (!c.half || (x-c.cx)*c.half.x+(z-c.cz)*c.half.z <= 0)) h = c.y;
    }
    return h;
  }

  carveWaterPolygons(waterList) {
    if (!this.grid || !waterList?.length) return;
    const { nx, nz, step, x0, z0 } = this.meta;
    const polys = waterList.map((w) => {
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const [x, z] of w.outer) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
      return { outer: w.outer, holes: w.holes || [], minX, maxX, minZ, maxZ };
    });

    const pip = (x, z, poly) => {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], zi = poly[i][1];
        const xj = poly[j][0], zj = poly[j][1];
        if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
      }
      return inside;
    };

    this.bankHeight=shoreProfile(polys);
    this.waterMask = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) {
      const z = z0 + j * step;
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * step;
        let inWater = false;
        for (const p of polys) {
          if (x < p.minX || x > p.maxX || z < p.minZ || z > p.maxZ) continue;
          if (pip(x, z, p.outer)) {
            let inHole = false;
            for (const h of p.holes) if (pip(x, z, h)) { inHole = true; break; }
            if (!inHole) { inWater = true; break; }
          }
        }
        if (inWater) {
          this.waterMask[j * nx + i] = 1;
          this.grid[j * nx + i] = -1.65;
        }
      }
    }

    // Create crisp, landscaped 1.25m lakeside terraces along water edges (never towering vertical mud walls!)
    for (let pass = 0; pass < 3; pass++) {
      const cap = 1.2 + pass * 0.45;
      for (let j = 1; j < nz - 1; j++) {
        for (let i = 1; i < nx - 1; i++) {
          const idx = j * nx + i;
          if (this.waterMask[idx]) continue;
          const adjWater =
            this.waterMask[idx - 1] || this.waterMask[idx + 1] ||
            this.waterMask[idx - nx] || this.waterMask[idx + nx];
          if (pass === 0 && adjWater) {
            this.grid[idx] = Math.min(this.grid[idx], cap);
          } else if (pass > 0) {
            const minN = Math.min(this.grid[idx - 1], this.grid[idx + 1], this.grid[idx - nx], this.grid[idx + nx]);
            if (minN < cap - 0.1 && this.grid[idx] > cap + 0.5) {
              this.grid[idx] = Math.min(this.grid[idx], cap + 0.5);
            }
          }
        }
      }
    }
  }

  getRawHeight(x, z) {
    if (!this.grid) return 2.35;
    const { nx, nz, step, x0, z0 } = this.meta;
    const fx = (x - x0) / step;
    const fz = (z - z0) / step;
    const i0 = Math.max(0, Math.min(nx - 2, Math.floor(fx)));
    const j0 = Math.max(0, Math.min(nz - 2, Math.floor(fz)));
    const tx = Math.max(0, Math.min(1, fx - i0));
    const tz = Math.max(0, Math.min(1, fz - j0));
    const g = this.grid;
    const h00 = g[j0 * nx + i0], h10 = g[j0 * nx + i0 + 1];
    const h01 = g[(j0 + 1) * nx + i0], h11 = g[(j0 + 1) * nx + i0 + 1];
    return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
  }

  getHeight(x, z) {
    let h = this.getRawHeight(x, z);
    if(this.bankHeight)h=this.bankHeight(x,z,h);
    for (const pad of this.flatPads) {
      const dx = Math.max(0, Math.abs(x - pad.x) - pad.rx);
      const dz = Math.max(0, Math.abs(z - pad.z) - pad.rz);
      const dist = Math.hypot(dx, dz);
      if (dist < pad.margin) {
        const t = dist / pad.margin;
        const smooth = t * t * (3 - 2 * t);
        h = pad.elev * (1 - smooth) + h * smooth;
      }
    }
    for (const sp of this.sunkenPlazas) {
      const d = Math.hypot(x - sp.x, z - sp.z);
      if (d < sp.radius + 18) {
        const rimH = sp.rimH;
        const floorH = Math.max(0.55, rimH - sp.depth);
        if (d <= 65) h = floorH;
        else if (d <= sp.radius) h = floorH + (rimH - floorH) * ((d - 65) / (sp.radius - 65));
        else {
          const t = (d - sp.radius) / 18;
          h = rimH * (1 - t * t * (3 - 2 * t)) + h * (t * t * (3 - 2 * t));
        }
      }
    }
    return h;
  }

  async buildMesh(textures, renderer, quality) {
    const { nx, nz, step, x0, z0 } = this.meta;
    const width = (nx - 1) * step, depth = (nz - 1) * step;
    const tileMeters = 5.6;

    // Macro satellite orthophoto used ONLY as subtle regional biome/color tinting & far-distance blend (with 3x retry + fallback!)
    const loader = new THREE.TextureLoader();
    const orthoUrl = quality?.id === 'low' ? './world/campus-ortho-low.webp' : './world/campus-ortho.webp';
    let orthoTex = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        orthoTex = await loader.loadAsync(attempt === 0 ? orthoUrl : `${orthoUrl}?r=${attempt}`);
        break;
      } catch {
        if (attempt < 2) await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      }
    }
    // 给地图复用已解码的正射图。加载失败时只使用导览图。
    this.orthoImage=orthoTex?.image;
    if (!orthoTex) {
      orthoTex = new THREE.DataTexture(new Uint8Array([92, 118, 76, 255]), 1, 1);
      orthoTex.needsUpdate = true;
    }
    orthoTex.colorSpace = THREE.SRGBColorSpace;
    orthoTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    orthoTex.minFilter = THREE.LinearMipmapLinearFilter;

    const grass = textures.grassPbr;
    const bank = textures.embankmentPbr;

    const mat = new THREE.MeshStandardMaterial({
      map: grass.map,
      normalMap: grass.normalMap,
      normalScale: new THREE.Vector2(1.65, 1.65),
      roughnessMap: grass.roughnessMap,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.58,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSoilWet=GROUND_ENV_UNIFORMS.uWetness;
      shader.uniforms.uOrthoMap = { value: orthoTex };
      shader.uniforms.uBankGround={value:this.bankGround};
      shader.uniforms.uBankMap = { value: bank.map };
      shader.uniforms.uBounds = { value: new THREE.Vector4(-1800, -1788, 3600, 3576) };
      shader.uniforms.uCloudTime = GROUND_ENV_UNIFORMS.uCloudTime;
      shader.uniforms.uCloudStrength = GROUND_ENV_UNIFORMS.uCloudStrength;
      shader.uniforms.uSeasonTint = this.seasonTintUniform;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vGroundWorld;
          varying vec3 vGroundNorm;`,
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vGroundWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vGroundNorm = normalize(mat3(modelMatrix) * objectNormal);`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uSoilWet;
          uniform sampler2D uOrthoMap;
          uniform sampler2D uBankMap;
          uniform sampler2D uBankGround;
          uniform vec4 uBounds;
          uniform float uCloudTime;
          uniform float uCloudStrength;
          uniform vec3 uSeasonTint;
          varying vec3 vGroundWorld;
          varying vec3 vGroundNorm;`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          // Dual-scale rotated photographic grass sample + multi-octave Jiangnan meadow variation (breaks flat green carpet!)
          vec2 gUv2 = mat2(0.766, -0.643, 0.643, 0.766) * (vGroundWorld.xz / 14.5);
          vec3 grassFar = texture2D(map, gUv2).rgb;
          float macroWave = 0.5 + 0.5 * sin(vGroundWorld.x * 0.032) * cos(vGroundWorld.z * 0.029);
          float organicPatch = 0.5 + 0.5 * sin(vGroundWorld.x * 0.085 + cos(vGroundWorld.z * 0.072) * 2.4);
          float microSpeckle = 0.5 + 0.5 * sin(vGroundWorld.x * 0.42 + cos(vGroundWorld.z * 0.39) * 1.9);
          vec3 rawGrass = mix(diffuseColor.rgb, grassFar, 0.44 + 0.16 * macroWave);
          // Grade photographic turf into deep lush Jiangnan emerald/olive greens + sun-warmed clover/earth patches
          float turfLuma = dot(rawGrass, vec3(0.299, 0.587, 0.114));
          vec3 deepTurf = mix(vec3(0.075, 0.168, 0.054), vec3(0.148, 0.198, 0.078), organicPatch);
          vec3 brightTurf = mix(vec3(0.198, 0.330, 0.106), vec3(0.288, 0.348, 0.136), organicPatch);
          vec3 photoGrass = mix(deepTurf, brightTurf, clamp(turfLuma * 1.46, 0.0, 1.0)) * (0.76 + rawGrass * 0.46) * mix(0.88, 1.09, microSpeckle);
          // Subtle natural soil/leaf-litter edge right along shoreline banks & damp shadows
          float dampMargin = 1.0 - smoothstep(1.1, 2.45, vGroundWorld.y);
          photoGrass = mix(photoGrass, vec3(0.21, 0.20, 0.14) * (0.75 + turfLuma * 0.5), dampMargin * 0.34 * organicPatch);

          // 复用同一张草地贴图的两个尺度，近岸低洼处露出零散的湿土。
          float groundCover=dot(grassFar,vec3(.25,.65,.1))+.12*organicPatch;
          float soil=dampMargin*(1.-smoothstep(.10,.31,groundCover))*
            (1.-smoothstep(18.,65.,distance(cameraPosition,vGroundWorld)));
          vec3 earth=vec3(.21,.139,.079)*(.65+turfLuma);
          // 局部干斑和成片草色变化，避免远处重复条纹。
          float wear=smoothstep(.56,.92,organicPatch)*(.24+.36*(1.-microSpeckle));
          photoGrass=mix(photoGrass,earth,max(.73*soil,wear*(1.-smoothstep(.10,.39,groundCover))));
          // 从原始草地反照率保留叶片与枯草明暗，减轻大块草皮被平均成纯色的现象。
          float fineScale=1.-smoothstep(12.,72.,distance(cameraPosition,vGroundWorld));
          float bladeContrast=clamp(.73+1.76*dot(diffuseColor.rgb,vec3(.24,.62,.14)),.62,1.28);
          photoGrass*=mix(vec3(.85,.96,.76),vec3(.76,.91,.61)*bladeContrast,fineScale);
          photoGrass*=mix(.78,1.08,smoothstep(.07,.28,groundCover));
          photoGrass*=1.-uSoilWet*(.105+.25*soil+.074*dampMargin);
          // Sample satellite orthophoto ONLY for subtle macro regional color variation (never blurry closeup pixels!)
          vec2 orthoUv = vec2(
            clamp((vGroundWorld.x - uBounds.x) / uBounds.z, 0.001, 0.999),
            clamp(1.0 - (vGroundWorld.z - uBounds.y) / uBounds.w, 0.001, 0.999)
          );
          vec3 orthoCol = texture2D(uOrthoMap, orthoUv).rgb;
          float gDist = length(cameraPosition - vGroundWorld);
          float orthoLum = dot(orthoCol, vec3(0.299, 0.587, 0.114));
          vec3 blended = photoGrass * mix(vec3(0.84, 0.92, 0.80), vec3(1.08, 1.12, 0.96), clamp(orthoLum * 1.5, 0.0, 1.0));

          // In far distance (>180m), gently harmonize with satellite macro colors
          float farMix = smoothstep(180.0, 480.0, gDist);
          blended = mix(blended, orthoCol * vec3(0.88, 1.02, 0.86), farMix * 0.42);
          // 顺等高线混合深浅草丛，草株也用同一片区的长势。
          vec2 field=vGroundWorld.xz;
          float meadowPatch=sin(field.x*.29+1.8*sin(field.y*.14))*cos(field.y*.37+field.x*.09);
          float lush=smoothstep(-.75,.78,meadowPatch+.35*(organicPatch-.5)+.2*dampMargin);
          vec3 meadow=mix(vec3(1.04,.96,.72),vec3(.48,.77,.57),lush);
          blended*=mix(meadow,vec3(1.),farMix);
          blended *= uSeasonTint;

          // 地面微观纹理随距离淡出。低处露出湿土，坡顶保留草皮和枯草斑。
          float nearGround=1.-smoothstep(12.,72.,gDist);
          if(nearGround>.001){
            vec3 fine=texture2D(map,mat2(.63,.78,-.78,.63)*vGroundWorld.xz*.63).rgb;
            float fleck=dot(fine,vec3(.27,.59,.14));
            float dryPatch=smoothstep(.17,.42,groundCover+.13*microSpeckle);
            blended*=mix(vec3(1.),vec3(.77)+fine*.84,nearGround);
            blended=mix(blended,vec3(.31,.23,.11)*(.62+fleck),nearGround*dryPatch*.21);
          }
          float slope = 1.0 - clamp(vGroundNorm.y, 0.0, 1.0);
          float waterEdge=1.-smoothstep(.23,.83+.46*organicPatch+.22*microSpeckle,vGroundWorld.y);
          float steepBank = smoothstep(0.08, 0.22, slope);
          float bankMask=max(steepBank*(1.-smoothstep(1.,2.2,vGroundWorld.y)),waterEdge);
          float strand=1.-smoothstep(.25,1.46,vGroundWorld.y);
          blended=mix(blended,earth*(.7+.33*microSpeckle),strand*.64);
          if (bankMask > 0.01) {
            vec2 triUv=mix(vGroundWorld.xz*.49,vec2((vGroundWorld.x+vGroundWorld.z)*.38,
              vGroundWorld.y*.72),steepBank);
            vec3 masonry = texture2D(uBankMap, triUv).rgb * vec3(0.82, 0.81, 0.78);
            float wet = 1.0 - smoothstep(-0.05, 0.52, vGroundWorld.y);
            masonry *= mix(1.0,.48,wet)*(.83+.15*microSpeckle-.18*uSoilWet);
            // 水线处石材与泥沙交错，避免低坡也出现齐整的整面砖墙。
            float rubble=clamp(.22+.4*organicPatch+.27*steepBank+.14*microSpeckle,0.,1.);
            blended=mix(blended,masonry,bankMask*rubble);
          }

          // Subtle drifting overhead cloud shadows synchronized across lawns, plazas & buildings!
          float gCl1 = 0.5 + 0.5 * sin(vGroundWorld.x * 0.011 + uCloudTime * 0.42 + cos(vGroundWorld.z * 0.009 + uCloudTime * 0.19) * 1.4);
          float gCl2 = 0.5 + 0.5 * cos(vGroundWorld.x * 0.021 - uCloudTime * 0.26 + sin(vGroundWorld.z * 0.018 + uCloudTime * 0.15) * 1.3);
          float gCloudShade = 1.0 - smoothstep(0.45, 0.80, gCl1 * 0.65 + gCl2 * 0.35) * uCloudStrength;
          vec2 parkUV=(vGroundWorld.xz+vec2(128.,224.))/192.;
          if(all(greaterThan(parkUV,vec2(0.)))&&all(lessThan(parkUV,vec2(1.)))){
            vec2 park=texture2D(uBankGround,parkUV).rg;
            float scuff=smoothstep(.12,.85,park.g+.13*(microSpeckle-.5)+.11*(organicPatch-.5));
            vec3 dust=mix(earth,vec3(.32,.236,.142),.48+.24*microSpeckle);
            if(park.g>.02&&gDist<55.){
              vec3 grit=texture2D(map,field*1.63).rgb;
              dust*=mix(vec3(1.),vec3(.61)+grit*1.37,nearGround);
            }
            blended=mix(blended,dust*(.73+.68*turfLuma),scuff*.94);
            blended*=1.-.58*park.r;
          }
          diffuseColor.rgb = blended * gCloudShade;`,
        );
    };

    // Seamless 4x4 spatially tiled terrain (2x subsampled = 69k total tris -> ~17k visible per frame, 16x reduction!)
    const group = new THREE.Group();
    group.name = 'campus-terrain';
    const tiles = 4;
    const surfaces=[];
    // 直接采样渲染三角形，解决 DEM 和水岸细分的高度差造成的悬草。
    this.lawnHeight=(x,z)=>{
      const i=Math.floor((x-x0)/tileW),j=Math.floor((z-z0)/tileD);
      const tile=surfaces[j*tiles+i];
      if(!tile)return -Infinity;
      const {positions,index,cells}=tile;
      const key=Math.floor(x/12)*4096+Math.floor(z/12);
      for(const t of cells.get(key)||[]){
        const a=index[t]*3,b=index[t+1]*3,c=index[t+2]*3;
        const dx=x-positions[a],dz=z-positions[a+2];
        const u=positions[b]-positions[a],v=positions[b+2]-positions[a+2];
        const r=positions[c]-positions[a],s=positions[c+2]-positions[a+2],det=u*s-v*r;
        const p=(dx*s-dz*r)/det,q=(dz*u-dx*v)/det;
        if(p>=0&&q>=0&&p+q<=1)return (1-p-q)*positions[a+1]+p*positions[b+1]+q*positions[c+1];
      }
      return -Infinity;
    };
    const tileW = width / tiles;
    const tileD = depth / tiles;
    const segX = Math.max(24, Math.round((nx - 1) / (tiles * 2)));
    const segZ = Math.max(24, Math.round((nz - 1) / (tiles * 2)));

    for (let tz = 0; tz < tiles; tz++) {
      for (let tx = 0; tx < tiles; tx++) {
        const geo = new THREE.PlaneGeometry(tileW, tileD, segX, segZ);
        geo.rotateX(-Math.PI / 2);
        const cx = x0 + (tx + 0.5) * tileW;
        const cz = z0 + (tz + 0.5) * tileD;
        geo.translate(cx, 0, cz);
        const pos = geo.attributes.position;
        const uv = geo.attributes.uv;
        for (let k = 0; k < pos.count; k++) {
          const x = pos.getX(k), z = pos.getZ(k);
          let h = this.getHeight(x, z);
          for (const sp of this.sunkenPlazas) {
            const d = Math.hypot(x - sp.x, z - sp.z);
            if (d < sp.radius + 3) h -= 0.75 * Math.min(1, (sp.radius + 3 - d) / 10);
          }
          pos.setY(k, h);
          uv.setXY(k, (x - x0) / tileMeters, (z - z0) / tileMeters);
        }
        refineBanks(geo,segX,segZ,(x,z)=>this.getHeight(x,z),tileMeters,x0,z0,quality?.id==='low');
        geo.computeVertexNormals();
        geo.computeBoundingBox();
        geo.computeBoundingSphere();
        const positions=geo.attributes.position.array,index=geo.index.array,cells=new Map();
        surfaces.push({positions,index,cells});
        for(let t=0;t<index.length;t+=3){
          const a=index[t]*3,b=index[t+1]*3,c=index[t+2]*3;
          const x=positions[a],u=positions[b],r=positions[c],z=positions[a+2],v=positions[b+2],s=positions[c+2];
          for(let i=Math.floor(Math.min(x,u,r)/12);i<=Math.floor(Math.max(x,u,r)/12);i++)
            for(let j=Math.floor(Math.min(z,v,s)/12);j<=Math.floor(Math.max(z,v,s)/12);j++){
              const key=i*4096+j;
              if(!cells.has(key))cells.set(key,[]);
              cells.get(key).push(t);
            }
        }
        const tileMesh = new THREE.Mesh(geo, mat);
        tileMesh.receiveShadow = true;
        group.add(tileMesh);
      }
    }
    return group;
  }

  /**
   * Scatters dense 3D wind-swaying grass blade tufts across manicured lawns in the core
   * sightseeing axis & lakeshores so close-up ground has genuine botanical depth & silhouette.
   */
  buildGrassField(world, count = 10000, exclusions = []) {
    if (!count || count <= 0) return { group: new THREE.Group(), setSeason() {}, update() {} };

    // Build a 6-blade arched 3D grass tuft (2.5x lighter per tuft, full lush silhouette!)
    const bladeGeos = [];
    for (let b = 0; b < 6; b++) {
      const ang = (b / 6) * Math.PI * 2 + (b % 3) * 0.45;
      const rad = 0.06 + (b % 3) * 0.095;
      const bh = 0.125 + (b % 4) * 0.024;
      const bw = 0.014;
      const lean = 0.075 + (b % 3) * 0.045;

      const geo = new THREE.BufferGeometry();
      const ox = Math.cos(ang) * rad, oz = Math.sin(ang) * rad;
      const tx = -Math.sin(ang) * bw, tz = Math.cos(ang) * bw;
      const lx = Math.cos(ang) * lean, lz = Math.sin(ang) * lean;

      // 2-segment tapered curved blade (5 vertices, 3 triangles)
      const verts = new Float32Array([
        ox - tx, 0, oz - tz,
        ox + tx, 0, oz + tz,
        ox - tx * 0.55 + lx * 0.4, bh * 0.52, oz - tz * 0.55 + lz * 0.4,
        ox + tx * 0.55 + lx * 0.4, bh * 0.52, oz + tz * 0.55 + lz * 0.4,
        ox + lx, bh, oz + lz,
      ]);
      // Rich botanical emerald-olive gradient matching the graded lawn underneath!
      const cols = new Float32Array([
        0.10, 0.20, 0.07,
        0.10, 0.20, 0.07,
        0.21, 0.38, 0.13,
        0.21, 0.38, 0.13,
        0.34, 0.54, 0.20,
      ]);
      // Upward-tilted normals blend seamlessly with terrain lighting (zero ugly dark flip facets!)
      const norms = new Float32Array([
        0, 1, 0,
        0, 1, 0,
        lx * 0.6, 0.96, lz * 0.6,
        lx * 0.6, 0.96, lz * 0.6,
        lx * 0.9, 0.92, lz * 0.9,
      ]);
      geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(norms, 3));
      geo.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
      bladeGeos.push(geo.toNonIndexed());
    }
    const tuftGeo = mergeGeometries(bladeGeos, false);

    // Precompute road & building clearance checks for clean placement on lawns ONLY
    const roadSegs = [];
    for (const r of world.roads || []) {
      if (!r.pts || r.kind === 'waterway') continue;
      const pad = (r.w || 6) * 0.5 + 1.8;
      for (let i = 0; i < r.pts.length - 1; i++) {
        roadSegs.push([r.pts[i][0], r.pts[i][1], r.pts[i + 1][0], r.pts[i + 1][1], pad]);
      }
    }
    const buildings = (world.buildings || []).filter((b) => b.cx != null).map((b) => [b.cx, b.cz, Math.max(b.w || 18, b.d || 18) * 0.58 + 2.0]);

    // Hardscaped plaza clear zones (don't sprout grass through granite aprons, tracks or spawn walkways!)
    const plazas = [
      { x: 191, z: -20, r: 98 },
      { x: 190, z: -266, r: 48 },
      { x: -72, z: -264, r: 76 },
      { x: 481.5, z: -539.5, r: 98 },
      { x: 300, z: -990, r: 58 },
      { x: 1038, z: -831, r: 124 },
      { x: -476, z: -194, r: 19 },
    ];
    const pavedAprons = [
      ...walks.map(w=>({...w,rx:w.rx+1,rz:w.rz+1})),
      { x: 41, z: -267, rx: 93, rz: 34 },
      { x: 190, z: -333, rx: 34, rz: 11 },
      { x: 998, z: -510, rx: 56, rz: 76 },
      { x: -471, z: -250, rx: 43, rz: 37 },
      { x: -524, z: -150, rx: 44, rz: 38 },
      { x: -486, z: -194, rx: 2.85, rz: 6.5 },
      { x: -474.2, z: -194, rx: 6.6, rz: 8.35 },
      { x: 1043, z: -647, rx: 3.7, rz: 55 },
    ];

    const blocked = (x, z) => {
      for (const p of plazas) if ((x - p.x) ** 2 + (z - p.z) ** 2 < p.r * p.r) return true;
      for (const p of pavedAprons) if (Math.abs(x - p.x) <= p.rx && Math.abs(z - p.z) <= p.rz) return true;
      for (let i = 0; i < roadSegs.length; i++) {
        const [x1, z1, x2, z2, pad] = roadSegs[i];
        const dx = x2 - x1, dz = z2 - z1;
        const l2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2));
        if ((x - (x1 + t * dx)) ** 2 + (z - (z1 + t * dz)) ** 2 < pad * pad) return true;
      }
      for (let i = 0; i < buildings.length; i++) {
        const [bx, bz, r] = buildings[i];
        if ((x - bx) ** 2 + (z - bz) ** 2 < r * r) return true;
      }
      return false;
    };

    this.meadowBlocked=blocked;
    // Focus 3D grass tufts densely around the Core Sightseeing Axis & lakeside promenades!
    const focusZones = [
      { x: 172, z: -110, rx: 140, rz: 120 }, // Around Main Gate & Entrance Boulevard
      { x: 185, z: -266, rx: 120, rz: 95 },  // Around Peace Plaza
      { x: -45, z: -264, rx: 145, rz: 110 }, // Century Plaza & Library lawns
      { x: 480, z: -540, rx: 155, rz: 145 }, // Zhengqi Plaza outer lawns & Longteng Lake shore
      { x: 345, z: -1090, rx: 155, rz: 190 },// Wisdom Eye & Runxi Lake green promenade
      { x: -475, z: -210, rx: 95, rz: 110 }, // West Dorms & Canteen lawns
    ];

    let seed = 8842109;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    const pts = [];
    const perZone = Math.ceil(count / focusZones.length);
    for (const fz of focusZones) {
      let placed = 0, tries = 0;
      while (placed < perZone && tries < perZone * 5 && pts.length < count) {
        tries++;
        const x = fz.x + (rand() - 0.5) * 2 * fz.rx;
        const z = fz.z + (rand() - 0.5) * 2 * fz.rz;
        const y = this.lawnHeight?.(x,z)??this.getHeight(x,z);
        if (y < 0.72 || bankDistance(x,z)<1.43 || onConnector(x,z) || blocked(x, z)) continue;
        if (Number.isFinite(this.street.height(x, z, -Infinity))) continue;
        if (this.flatDecks.some(d => {
          const dx = x - d.cx, dz = z - d.cz;
          const lx = d.rotY ? dx * d.cos + dz * d.sin : dx;
          const lz = d.rotY ? -dx * d.sin + dz * d.cos : dz;
          return Math.abs(lx) <= d.hw + 0.35 && Math.abs(lz) <= d.hd + 0.35;
        })) continue;
        // Skip very steep masonry embankments
        const sy = Math.abs(this.getHeight(x + 1.5, z) - this.getHeight(x - 1.5, z)) +
                   Math.abs(this.getHeight(x, z + 1.5) - this.getHeight(x, z - 1.5));
        if (sy > 0.75) continue;
        pts.push({ x, y, z, s: 0.75 + rand() * 0.75, rot: rand() * Math.PI * 2 });
        placed++;
      }
    }

    const windUniform = { value: 0 };
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.0,
      side: THREE.DoubleSide,
      envMapIntensity: 0.5,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = windUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float tip = smoothstep(0.04, 0.34, position.y);
          float wx = instanceMatrix[3][0], wz = instanceMatrix[3][2];
          float gust = sin(uTime * 1.9 + wx * 0.16 + wz * 0.12) + 0.45 * cos(uTime * 3.1 + wx * 0.35);
          transformed.x += gust * 0.048 * tip;
          transformed.z += gust * 0.032 * tip;
          transformed *= 1. - smoothstep(44., 88., length(cameraPosition.xz - vec2(wx,wz)));`,
        );
    };

    // 以草丛包围盒的最近边裁剪，整块退出前每株草已消隐。
    const group = new THREE.Group();
    group.name = 'campus-3d-grass';
    const nearPts = [];
    const midPts = [];
    for (let i = 0; i < pts.length; i++) {
      if (i % 10 < 6) nearPts.push(pts[i]);
      else midPts.push(pts[i]);
    }
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const buildGrassLayer = (list, cellSize, scaleBoost) => {
      if (!list.length) return;
      const cells = new Map();
      for (const p of list) {
        const k = `${Math.floor(p.x / cellSize)},${Math.floor(p.z / cellSize)}`;
        let arr = cells.get(k);
        if (!arr) { arr = []; cells.set(k, arr); }
        arr.push(p);
      }
      for (const chunk of cells.values()) {
        const inst = new THREE.InstancedMesh(tuftGeo, mat, chunk.length);
        inst.receiveShadow = true;
        for (let i = 0; i < chunk.length; i++) {
          const p = chunk[i];
          dummy.position.set(p.x, p.y - 0.02, p.z);
          dummy.rotation.set(0, p.rot, 0);
          const patch=Math.sin(p.x*.29+1.8*Math.sin(p.z*.14))*Math.cos(p.z*.37+p.x*.09);
          const spread=p.s*scaleBoost*(1.36+.32*patch);
          dummy.scale.set(spread,p.s*(.95+rand()*.4+.45*patch),spread);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
          const v = 0.85 + rand() * 0.3;
          col.setRGB(v * (0.94 + rand() * 0.12), v, v * (0.88 + rand() * 0.12));
          col.r*=.86-.22*patch;
          col.g*=.94-.1*patch;
          inst.setColorAt(i, col);
        }
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.computeBoundingBox();
        inst.computeBoundingSphere();
        inst.userData.cullDist = 100;
        inst.userData.cullBounds = inst.boundingBox;
        group.add(inst);
      }
    };
    buildGrassLayer(nearPts, 80, 0.96);
    buildGrassLayer(midPts, 145, 1.24);
    return {
      group,
      setSeason(season) {
        const gMap = { spring: '#bcf28e', summer: '#ffffff', autumn: '#dfb564', winter: '#98a68a' };
        mat.color.set(gMap[season] || '#ffffff');
      },
      update(elapsed) { windUniform.value = elapsed; },
    };
  }
}
