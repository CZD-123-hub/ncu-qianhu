# AGENTS.md — AI Agent Development & Deployment Guide (`ncu-qianhu`)

This repository is the **Nanchang University Qianhu Campus (南昌大学前湖校区) 3D Photorealistic Web Campus Explorer**, permanently hosted on Cloudflare Pages at **`https://ncu-qianhu.pages.dev/`**.

Every AI coding agent (desktop, cloud, or mobile chat) working on this repo MUST read this file, [DEVELOPMENT.md](./DEVELOPMENT.md), and [ROADMAP.md](./ROADMAP.md) before making changes.

---

## 1. Non-Negotiable Product Goals & Constraints

1. **Zero-install instant web experience** for both mobile and desktop browsers (`https://ncu-qianhu.pages.dev/`).
2. **Pure on-foot realistic exploration**: Do **NOT** re-add GTA sports car driving (`src/vehicles.js` is legacy/unused). Focus on architectural realism, natural lighting/foliage/water, fluid human walk/run/jump biomechanics, and smooth mobile/PC FPS.
3. **Zero wall clipping & zero floor/stair sinking**:
   - Every solid building, wall, column, pool rim, planter, bench, and balustrade MUST have matching `physics.addBox(...)` colliders (and `physics.syncWorld()` is called after scene build).
   - Every raised plaza, staircase, pavilion floor, interior dais, and arched bridge MUST be registered in `terrain` (`addFlatDeck`, `addCircleDeck`, `addBridgeDeck`) or `physics.addInteriorDeck` so the player's shoes never sink into floors or float above bridges.
4. **Cloudflare Pages asset limit**: No single file inside `public/` or `dist/` may exceed **25 MB** (currently largest file is ~5.2 MB; total `dist/` is ~36.7 MB). Compress new textures to `.webp` and 3D `.glb` models with Meshopt/Draco.
5. **Visual truth**: Always cross-check landmark edits against the real campus photos kept in `ref/` (`wiki_0.jpg`, `wiki_1.jpg`, `wiki_2.jpg`, `ncu_library.jpg`, `ncu_wisdom_eye.jpg`, `ncu_peace_goddess.jpg`, `ncu_zhengqi_dragon.jpg`).

---

## 2. Standard Commands

```bash
npm ci                              # Install dependencies
npm run dev                         # Local dev server (Vite --host)
npm run build                       # Production build -> dist/
npx vite preview --port 4173 --host # Local production preview
npm run gen                         # Regenerate public/world/world.json from data/
```

---

## 3. Architecture Quick Map

- `src/main.js` — App bootstrap, WebGL2 renderer, build order (`terrain` → `worldBuilder` → `landmarks` → `campusLife` → `characters` → `interiors` → `player` → `physics.syncWorld()`), render loop.
- `src/perfOptimizer.js` & `src/aoBaker.js` — Static geometry batching, 5Hz distance culling, and zero-runtime-cost architectural vertex AO baking.
- `src/perfHud.js` — `?debug=1` real-device GPU/FPS/1%-low HUD, `?bench=1` 6-landmark benchmark scorecard, and adaptive dynamic DPR scaling.
- `src/config.js` — Quality presets (`low`/`medium`/`high`), 12 `LANDMARKS`, `INTERIORS_META`, and 8 fixed `?cam=` comparison presets (`CAM_PRESETS`).
- `src/terrain.js` — DEM terrain heightmap + walkable surface registry (`addFlatDeck` with `rotY`, `addCircleDeck`, `addBridgeDeck` with parabolic `archHeight`).
- `src/physics.js` — Rapier3D WASM character controller (`autostep = 0.28m`), `syncWorld()` BVH sync, horizontal sub-stepping (`<= 0.14m`), 2D OBB hard push-out `_resolveHardBoxes`, stair step-down snapping (`<= 0.34m`), and `addInteriorDeck`.
- `src/player.js` — Dual 3rd/1st-person controller, 6-state human walk/run/jump/land physics, `smoothFootY` stair smoothing, surface-type detection.
- `src/landmarks.js` — All major NCU landmarks (Main Gate, Peace Plaza, Motto Wall, Library, Zhengqi Plaza, Wisdom Eye, Runxi Lake pavilion & arched bridge, White Sail Stadium, Gym Arena, Canteen, Xiuxian Dormitory) with `addLocalDeck`, `addLocalBoxCollider`, `addPoolRimBarrier`.
- `src/worldBuilder.js` — 445 satellite-traced campus buildings, roads, bridges, streetlights, CC0 3D props, and colliders.
- `src/environment.js` — 10:12 default 3/4 raking sunlight, dual-cascade shadows (`sun` + `macroSun`), HDRI IBL, on-demand 128px `CubeCamera` local reflection probe, 360° Honggutan CBD skyline & Meiling mountains.
- `src/photoRealShader.js` — Global Rayleigh/Mie height fog, zero-pass AgX filmic split-tone, multi-tone granite & puddle ground shader, analytical architectural GI/AO shader.
- `src/foliage.js` & `src/textures.js` — DSLR leaf cluster PBR atlases (`camphor_cluster_*`, `ginkgo_cluster_*`), AmbientCG building facades, throttled max-8 concurrency texture queue + 3× retry.
- `src/water.js` — Real-time distance-culled 2-frame-throttled planar water reflections + rain ripples.
- `src/characters.js` — Rigged male/female avatars (`character.glb`, `character_f.glb`), matte cotton fabric normal map, 24 LOD walking/seated students.
- `src/interiors.js` — 5 enterable interiors (Library, Classroom, Canteen, Gym, Dormitory).

---

## 4. Critical Technical Invariants (DO NOT BREAK)

1. **`fog_fragment` GLSL guard**: Three.js replaces `NUM_DIR_LIGHTS` with a literal integer (e.g. `3`), so `defined(NUM_DIR_LIGHTS)` is a GLSL compile error! Always use `#if ( defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) ) && NUM_DIR_LIGHTS > 0`.
2. **`CubeCamera` shadow preservation**: In `src/environment.js`, always update sun shadow position BEFORE `captureLocalEnv()`, and save/restore `renderer.shadowMap.needsUpdate` around `cubeCam.update()` so 6-face cubemap renders never swallow main-camera shadow updates.
3. **Build order in `src/main.js`**: `buildCampusWorld` runs BEFORE `buildCampusLandmarks`. Any code inside `worldBuilder.js` cannot assume landmark `addFlatDeck`s exist yet (keep `propY` idempotent with `Math.max`).
4. **Rotated landmarks**: `main_gate` (`rotY = 0.55`), `library` (`rotY = Math.PI/2`), and `canteen` (`rotY = Math.PI/2`) are rotated groups. Always use `addLocalDeck()` and `addLocalBoxCollider()` inside `src/landmarks.js` instead of hand-computing world X/Z offsets.

---

## 5. MANDATORY Delivery & Live Deployment Workflow (MUST RUN AFTER EVERY CODE CHANGE)

Whenever you modify files in this repository, **editing code locally is NOT enough**. You MUST complete ALL steps below so the user's live site updates automatically and stays synced across mobile and desktop:

1. **Build & verify locally**:
   ```bash
   npm run build
   ```
   Confirm exit code `0` and note the newly generated `dist/assets/index-<HASH>.js` filename.
2. **Update documentation if architecture/version changed**:
   - Update `HANDOFF.md` with the new version notes, deployment ID, and bundle hash.
3. **Commit & push to GitHub (`main` branch)**:
   ```bash
   git add -A
   git commit -m "<concise summary of changes>"
   git push origin main
   ```
   - Never commit `node_modules/`, `dist/`, `.env`, or any Cloudflare/GitHub tokens.
4. **Deploy to Cloudflare Pages (`ncu-qianhu` -> `https://ncu-qianhu.pages.dev/`)**:
   - **Path A (Automatic via GitHub Actions — default)**:
     - Pushing to `main` automatically deploys to production (`https://ncu-qianhu.pages.dev/`) AND runs `.github/workflows/screenshots.yml` to capture 8 fixed `?cam=` regression screenshots into the `ci-shots` branch + Actions Job Summary.
     - Pushing to any feature branch (e.g. `feat-v18`) automatically deploys to a branch preview URL (`https://<branch>.ncu-qianhu.pages.dev/`) without affecting production! Check `gh run list -L 3`.
   - **Path B (Direct Wrangler CLI — if running in an environment with `CLOUDFLARE_API_TOKEN` or `wrangler login`)**:
     ```bash
     CLOUDFLARE_ACCOUNT_ID=a741f0ec4d2dd12f174703f84974c57c npx wrangler pages deploy dist --project-name=ncu-qianhu --branch=main
     ```
   - **Path C (Cloudflare MCP + `tools/cf-upload-assets.mjs` — if running in an agent with Cloudflare MCP)**:
     1. Request upload JWT: `GET /accounts/a741f0ec4d2dd12f174703f84974c57c/pages/projects/ncu-qianhu/upload-token`.
     2. Upload `dist/` assets (never echo/commit the JWT):
        `CF_UPLOAD_JWT="<jwt>" node tools/cf-upload-assets.mjs`
     3. Create Pages deployment (`POST /accounts/a741f0ec4d2dd12f174703f84974c57c/pages/projects/ncu-qianhu/deployments`) with the generated `.cf-pages-manifest.json`, `branch: "main"`, and `public/_headers`, then poll until `status === "success"`.
5. **Verify Live Production Site**:
   - Confirm `https://ncu-qianhu.pages.dev/` returns `HTTP 200` and references the new `index-<HASH>.js` bundle.
   - Reply to the user with the live URL + cache-bust query (e.g. `https://ncu-qianhu.pages.dev/?v=<version>`) so they can test immediately on their phone.
