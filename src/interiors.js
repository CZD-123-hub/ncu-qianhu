import * as THREE from 'three';
import { clonePbrSet, makeSignTexture } from './textures.js';

/**
 * Photorealistic architectural interiors with glossy reflecting marble/hardwood floors,
 * volumetric-style window sunbeams, recessed ceiling LED panels, baseboards,
 * potted real-leaf plants, laptops/books, and authentic Chinese university detailing.
 */
export class InteriorManager {
  constructor(scene, textures, physics, leafTexture = null, propLib = null) {
    this.scene = scene;
    this.textures = textures;
    this.physics = physics;
    this.leafTexture = leafTexture;
    this.propLib = propLib;
    this.root = new THREE.Group();
    this.root.name = 'interior-root';
    this.root.visible = false;
    this.scene.add(this.root);
    this.activeId = null;
  }

  _clear() {
    while (this.root.children.length) this.root.remove(this.root.children[0]);
    this.physics.clearInteriorColliders();
  }

  _box(w, h, d, x, y, z, mat, collide = false) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = collide;
    this.root.add(m);
    if (collide) this.physics.addBox(x, y, z, w / 2, h / 2, d / 2, 0, 'interior');
    return m;
  }

  _addPottedPlant(x, z, scale = 1.0) {
    // Use real photo-scanned CC0 3D Pachira potted tree .glb whenever available!
    if (this.propLib?.has('potted_plant')) {
      const p = this.propLib.cloneProp('potted_plant', { x, y: 0, z, rotY: (x + z) * 0.9, scale });
      if (p) { this.root.add(p); return; }
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28 * scale, 0.2 * scale, 0.48 * scale, 12),
      new THREE.MeshStandardMaterial({ color: '#d6d3cd', roughness: 0.7 }),
    );
    pot.position.y = 0.24 * scale;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03 * scale, 0.05 * scale, 0.8 * scale, 6),
      new THREE.MeshStandardMaterial({ color: '#5c4632', roughness: 0.9 }),
    );
    stem.position.y = 0.72 * scale;
    g.add(pot, stem);

    const leafMat = this.leafTexture
      ? new THREE.MeshStandardMaterial({ map: this.leafTexture, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.65 })
      : new THREE.MeshStandardMaterial({ color: '#3b6e38', roughness: 0.7 });
    for (let i = 0; i < 6; i++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.85 * scale, 0.85 * scale), leafMat);
      const a = (i / 6) * Math.PI * 2;
      card.position.set(Math.cos(a) * 0.16 * scale, (1.1 + (i % 2) * 0.22) * scale, Math.sin(a) * 0.16 * scale);
      card.rotation.set((i % 2 ? 0.35 : -0.25), a, 0.2);
      g.add(card);
    }
    this.root.add(g);
  }

  _addWindowWithView(w, h, x, y, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    // Sunlit outdoor sky + treetops backdrop plane visible cleanly through glass mullions
    const view = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: this.textures.windowView }),
    );
    const mullion = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.5, roughness: 0.4 });
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.12, 0.14), mullion); fTop.position.y = h / 2;
    const fBot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.14, 0.18), mullion); fBot.position.y = -h / 2;
    const fL = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 0.14), mullion); fL.position.x = -w / 2;
    const fR = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 0.14), mullion); fR.position.x = w / 2;
    const midV = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.1), mullion);
    const midH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.1), mullion); midH.position.y = h * 0.18;
    g.add(view, fTop, fBot, fL, fR, midV, midH);
    this.root.add(g);
  }

  _addSunbeam(x, y, z, w, h, rotY = 0) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#fff6de',
      transparent: true,
      opacity: 0.028,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    beam.position.set(x, y, z);
    beam.rotation.y = rotY;
    beam.rotation.x = 0.48;
    this.root.add(beam);
  }

  _addRoomShell(W, H, D, floorMat, wallMat, ceilMat) {
    const t = 0.4;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
    fl.rotation.x = -Math.PI / 2;
    fl.receiveShadow = true;
    this.root.add(fl);

    const cl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
    cl.rotation.x = Math.PI / 2;
    cl.position.y = H;
    this.root.add(cl);

    // 4 walls with collision + crisp architectural baseboards
    this._box(W + t * 2, H, t, 0, H / 2, -D / 2 - t / 2, wallMat, true);
    this._box(W + t * 2, H, t, 0, H / 2, D / 2 + t / 2, wallMat, true);
    this._box(t, H, D, -W / 2 - t / 2, H / 2, 0, wallMat, true);
    this._box(t, H, D, W / 2 + t / 2, H / 2, 0, wallMat, true);

    const baseMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5 });
    this._box(W, 0.16, 0.05, 0, 0.08, -D / 2 + 0.025, baseMat, false);
    this._box(W, 0.16, 0.05, 0, 0.08, D / 2 - 0.025, baseMat, false);
    this._box(0.05, 0.16, D, -W / 2 + 0.025, 0.08, 0, baseMat, false);
    this._box(0.05, 0.16, D, W / 2 - 0.025, 0.08, 0, baseMat, false);

    // Recessed architectural LED ceiling troffers (calibrated below bloom whiteout!)
    const ledMat = new THREE.MeshStandardMaterial({ color: '#fffdf7', emissive: new THREE.Color('#fff5e0'), emissiveIntensity: 0.72 });
    const cols = Math.max(2, Math.floor(W / 7));
    const rows = Math.max(2, Math.floor(D / 6));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lx = -W * 0.36 + (c / Math.max(1, cols - 1)) * W * 0.72;
        const lz = -D * 0.34 + (r / Math.max(1, rows - 1)) * D * 0.68;
        this._box(1.5, 0.06, 0.65, lx, H - 0.03, lz, ledMat, false);
      }
    }

    // Balanced warm interior lighting (crisp contrast, zero fog wash-out!)
    this.root.add(new THREE.HemisphereLight('#fff8eb', '#787166', 0.62));
    const p1 = new THREE.PointLight('#fff0d4', 14, W * 1.3, 1.5);
    p1.position.set(-W * 0.24, H - 1.1, -D * 0.16);
    const p2 = new THREE.PointLight('#fff0d4', 14, W * 1.3, 1.5);
    p2.position.set(W * 0.24, H - 1.1, D * 0.16);
    const p3 = new THREE.PointLight('#dceeff', 8, W * 1.1, 1.6);
    p3.position.set(0, H - 1.6, -D * 0.38);
    this.root.add(p1, p2, p3);
  }

  _addExitDoor(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const steel = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.65, roughness: 0.3 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.75, 0.22), steel);
    frame.position.y = 1.375;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.45, 0.1), new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.55 }));
    glass.position.y = 1.25;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.38),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('EXIT 出口', { bg: '#15803d', fg: '#ffffff', border: '#86efac', w: 256, h: 72, fontSize: 32, shadow: false }) }),
    );
    sign.position.set(0, 2.98, 0.13);
    g.add(frame, glass, sign);
    this.root.add(g);
  }

  enter(id) {
    this._clear();
    this.activeId = id;
    if (id === 'library') this._buildLibrary();
    else if (id === 'classroom') this._buildClassroom();
    else if (id === 'canteen') this._buildCanteen();
    else if (id === 'gym') this._buildGym();
    else if (id === 'dorm') this._buildDorm();
    this.root.visible = true;
    this.physics.setMode(true, 0);
  }

  exit() {
    this.root.visible = false;
    this._clear();
    this.activeId = null;
    this.physics.setMode(false, 0);
  }

  _buildLibrary() {
    const flPbr = clonePbrSet(this.textures.marblePbr, 9, 7);
    const floorMat = new THREE.MeshStandardMaterial({
      map: flPbr.map, normalMap: flPbr.normalMap, normalScale: new THREE.Vector2(0.35, 0.35),
      roughnessMap: flPbr.roughnessMap, roughness: 0.24, metalness: 0.06, envMapIntensity: 1.25,
    });
    const wallPbr = clonePbrSet(this.textures.archStone, 6, 2);
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallPbr.map, normalMap: wallPbr.normalMap, normalScale: new THREE.Vector2(0.25, 0.25),
      color: '#f4f2ed', roughness: 0.8,
    });
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#eceef1', roughness: 0.88 });
    const walnut = new THREE.MeshStandardMaterial({ map: this.textures.woodDeck.map, normalMap: this.textures.woodDeck.normalMap, color: '#6b4226', roughness: 0.5 });
    const oak = new THREE.MeshStandardMaterial({ map: this.textures.woodDeck.map, normalMap: this.textures.woodDeck.normalMap, color: '#d8b282', roughness: 0.44 });
    const brass = new THREE.MeshStandardMaterial({ color: '#d4a64a', metalness: 0.72, roughness: 0.26 });
    const lampShade = new THREE.MeshStandardMaterial({ color: '#166534', emissive: '#22c55e', emissiveIntensity: 0.65, roughness: 0.3 });
    const chairMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65 });
    const laptopMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.6, roughness: 0.3 });
    const screenMat = new THREE.MeshStandardMaterial({ color: '#60a5fa', emissive: '#3b82f6', emissiveIntensity: 0.22 });
    const winGlass = new THREE.MeshStandardMaterial({ color: '#bfdbfe', emissive: '#93c5fd', emissiveIntensity: 0.18, roughness: 0.1 });

    this._addRoomShell(28, 7.8, 22, floorMat, wallMat, ceilMat);
    this._addExitDoor(0, 10.8, Math.PI);

    // Sunlit floor-to-ceiling north curtain windows showing outdoor sky & treetops + delicate sunbeams
    for (let x = -10; x <= 10; x += 5) {
      this._addWindowWithView(3.9, 6.2, x, 3.6, -10.88, 0);
      this._addSunbeam(x, 3.0, -7.2, 3.4, 7.2, 0);
    }

    // Refined oak feature wall + golden NCU motto calligraphy
    this._box(9.6, 2.6, 0.14, 0, 5.4, -10.82, walnut, false);
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 1.7),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture('格物致新 · 厚德泽人', { bg: 'transparent', fg: '#e5bc5b', w: 768, h: 160, fontSize: 58, sub: '南昌大学前湖校区图书馆' }),
        transparent: true,
      }),
    );
    plaque.position.set(0, 5.4, -10.72);
    this.root.add(plaque);

    // Side reception desk (central aisle wide open!) + potted ficus trees
    this._box(4.6, 1.05, 1.35, 6.2, 0.525, 6.4, walnut, true);
    this._addPottedPlant(-6.6, 6.6, 1.35);
    this._addPottedPlant(9.6, 6.6, 1.35);
    this._addPottedPlant(-7.8, -8.8, 1.4);
    this._addPottedPlant(7.8, -8.8, 1.4);

    for (const cx of [-8, 8]) for (const cz of [-4, 4]) {
      this._box(0.88, 7.8, 0.88, cx, 3.9, cz, wallMat, true);
      this._box(0.96, 0.35, 0.96, cx, 0.18, cz, walnut, false);
    }

    // Towering walnut bookshelves stocked with colorful books
    const bookPalette = ['#991b1b', '#1e40af', '#166534', '#92400e', '#3730a3', '#115e59'];
    for (const side of [-1, 1]) {
      for (let r = 0; r < 4; r++) {
        const bx = side * 10.7, bz = -7.5 + r * 3.8;
        this._box(4.2, 2.4, 0.62, bx, 1.2, bz, walnut, true);
        for (let lv = 0; lv < 4; lv++) {
          const bMat = new THREE.MeshStandardMaterial({ color: bookPalette[(r + lv + (side > 0 ? 2 : 0)) % bookPalette.length], roughness: 0.78 });
          this._box(3.9, 0.32, 0.66, bx, 0.42 + lv * 0.52, bz, bMat, false);
        }
      }
    }

    // Real photo-scanned CC0 3D wooden reading tables, chairs, articulated desk lamps & stacked books!
    const tblScale = 1.08;
    const tblSize = this.propLib?.getSize('library_table');
    const tblTopY = (tblSize ? tblSize.y : 0.78) * tblScale;
    for (let r = 0; r < 3; r++) {
      for (const tx of [-3.4, 3.4]) {
        const tz = -6.5 + r * 3.4;
        if (this.propLib?.has('library_table')) {
          const tbl = this.propLib.cloneProp('library_table', { x: tx, y: 0, z: tz, rotY: 0, scale: tblScale });
          if (tbl) this.root.add(tbl);
          this.physics.addBox(tx, tblTopY * 0.5, tz, 1.15, tblTopY * 0.5, 0.72, 0, 'interior');
          for (const lx of [-0.68, 0.68]) {
            const lamp = this.propLib.cloneProp('desk_lamp', { x: tx + lx, y: tblTopY - 0.01, z: tz, rotY: lx > 0 ? -0.6 : 0.6, scale: 0.95 });
            if (lamp) this.root.add(lamp);
          }
          const bks = this.propLib.cloneProp('books_set', { x: tx, y: tblTopY - 0.01, z: tz + 0.14, rotY: r * 0.8, scale: 1.05 });
          if (bks) this.root.add(bks);
          for (const ox of [-0.66, 0.66]) {
            const c1 = this.propLib.cloneProp('school_chair', { x: tx + ox, y: 0, z: tz - 0.96, rotY: 0, scale: 1.0 });
            const c2 = this.propLib.cloneProp('school_chair', { x: tx + ox, y: 0, z: tz + 0.96, rotY: Math.PI, scale: 1.0 });
            if (c1) this.root.add(c1);
            if (c2) this.root.add(c2);
          }
        } else {
          this._box(4.2, 0.08, 1.45, tx, 0.76, tz, oak, true);
          this._box(0.12, 0.74, 1.2, tx - 1.8, 0.37, tz, walnut, false);
          this._box(0.12, 0.74, 1.2, tx + 1.8, 0.37, tz, walnut, false);
          for (const lx of [-1.05, 1.05]) {
            this._box(0.15, 0.04, 0.15, tx + lx, 0.82, tz, brass, false);
            this._box(0.05, 0.22, 0.05, tx + lx, 0.94, tz, brass, false);
            this._box(0.42, 0.14, 0.22, tx + lx, 1.07, tz, lampShade, false);
          }
          if ((r + (tx > 0 ? 1 : 0)) % 2 === 0) {
            this._box(0.36, 0.02, 0.26, tx - 0.2, 0.81, tz + 0.3, laptopMat, false);
            this._box(0.36, 0.24, 0.02, tx - 0.2, 0.93, tz + 0.17, screenMat, false);
          }
          for (let c = -1.4; c <= 1.4; c += 1.4) {
            this._box(0.44, 0.45, 0.44, tx + c, 0.225, tz - 0.95, chairMat, false);
            this._box(0.44, 0.45, 0.44, tx + c, 0.225, tz + 0.95, chairMat, false);
          }
        }
      }
    }
  }

  _buildClassroom() {
    const flPbr = clonePbrSet(this.textures.marblePbr, 8, 6);
    const floorMat = new THREE.MeshStandardMaterial({ map: flPbr.map, normalMap: flPbr.normalMap, roughnessMap: flPbr.roughnessMap, roughness: 0.34, envMapIntensity: 0.9 });
    const wallMat = new THREE.MeshStandardMaterial({ map: this.textures.archStone.map, color: '#f4f2ed', roughness: 0.82 });
    const woodSlat = new THREE.MeshStandardMaterial({ map: this.textures.woodDeck.map, normalMap: this.textures.woodDeck.normalMap, color: '#b58452', roughness: 0.62 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 });
    const deskMat = new THREE.MeshStandardMaterial({ map: this.textures.woodDeck.map, color: '#d4a674', roughness: 0.52 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.68 });
    const winGlass = new THREE.MeshStandardMaterial({ color: '#dbeafe', emissive: '#93c5fd', emissiveIntensity: 0.45, roughness: 0.08 });

    this._addRoomShell(22, 4.9, 16, floorMat, wallMat, ceilMat);
    this._addExitDoor(-10.8, 5.2, Math.PI / 2);

    // Corridor partition with open doorway
    this._box(0.28, 4.9, 9.8, -5.5, 2.45, -3.1, wallMat, true);
    this._box(0.28, 4.9, 2.6, -5.5, 2.45, 6.7, wallMat, true);
    this._box(0.28, 1.9, 3.6, -5.5, 3.95, 3.6, wallMat, false);

    // Acoustic wooden wainscoting along front lecture wall
    this._box(15.6, 1.15, 0.08, 2.6, 0.58, -7.92, woodSlat, false);

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(8.8, 2.15),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture('欢迎来到南昌大学 · 智慧之眼', {
          bg: '#153e2b', fg: '#f8fafc', border: '#92400e', w: 1024, h: 256, fontSize: 54,
          sub: '高等数学  ∫ eˣ dx = eˣ + C    |    前湖校区主教学楼 101 教室', shadow: false,
        }),
      }),
    );
    board.position.set(2.5, 2.25, -7.84);
    this.root.add(board);

    // Raised wooden teacher platform (walkable interior deck!), lectern & ceiling projector
    this._box(12.2, 0.24, 2.6, 2.5, 0.12, -6.5, woodSlat, false);
    this.physics.addInteriorDeck(2.5, -6.5, 6.1, 1.3, 0.24);
    this._box(1.25, 1.08, 0.8, 0.7, 0.78, -6.0, darkMat, true);
    this._box(0.48, 0.18, 0.42, 2.5, 4.35, -3.0, new THREE.MeshStandardMaterial({ color: '#e2e8f0' }), false);

    if (this.propLib?.has('school_desk') && this.propLib?.has('school_chair')) {
      const deskItems = [];
      const chairItems = [];
      for (let r = 0; r < 5; r++) {
        const rz = -3.4 + r * 2.15;
        for (const blockX of [-1.2, 5.4]) {
          for (const dx of [-1.8, -0.9, 0, 0.9, 1.8]) {
            deskItems.push({ x: blockX + dx, y: 0, z: rz, rotY: Math.PI, scale: 1.05 });
            chairItems.push({ x: blockX + dx, y: 0, z: rz + 0.58, rotY: Math.PI, scale: 1.0 });
          }
          this.physics.addBox(blockX, 0.4, rz, 2.35, 0.4, 0.4, 0, 'interior');
        }
      }
      this.root.add(
        this.propLib.createInstanced('school_desk', deskItems),
        this.propLib.createInstanced('school_chair', chairItems),
      );
    } else {
      for (let r = 0; r < 5; r++) {
        const rz = -3.4 + r * 2.15;
        for (const blockX of [-1.2, 5.4]) {
          this._box(5.4, 0.76, 0.54, blockX, 0.38, rz, deskMat, true);
          this._box(5.4, 0.42, 0.36, blockX, 0.21, rz + 0.52, darkMat, false);
        }
      }
    }

    // Sunny east windows showing campus treetops & blue sky + soft slanting sunbeams
    for (let z = -5; z <= 5; z += 3.3) {
      this._addWindowWithView(2.4, 2.5, 10.88, 2.35, z, -Math.PI / 2);
      this._addSunbeam(8.2, 2.0, z, 2.2, 5.6, -Math.PI / 2);
    }
    this._addPottedPlant(9.5, -6.5, 1.15);
  }

  _buildCanteen() {
    const flPbr = clonePbrSet(this.textures.marblePbr, 9, 7);
    const floorMat = new THREE.MeshStandardMaterial({ map: flPbr.map, normalMap: flPbr.normalMap, roughnessMap: flPbr.roughnessMap, roughness: 0.28, envMapIntensity: 1.05 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#f8f5f0', roughness: 0.78 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.9 });
    const steel = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.68, roughness: 0.28, envMapIntensity: 1.3 });
    const sneezeGlass = new THREE.MeshStandardMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.35, roughness: 0.08 });
    const tableTop = new THREE.MeshStandardMaterial({ color: '#fafaf9', roughness: 0.28 });
    const warmSeat = ['#c2410c', '#d97706', '#0f766e', '#1d4ed8'];

    this._addRoomShell(26, 5.4, 20, floorMat, wallMat, ceilMat);
    this._addExitDoor(0, 9.8, Math.PI);

    // Glossy stainless-steel serving counter + glass sneeze guard + warm header fascia
    this._box(23.5, 1.05, 1.4, 0, 0.525, -7.8, steel, true);
    this._box(23.2, 0.55, 0.06, 0, 1.35, -7.15, sneezeGlass, false);
    this._box(23.5, 1.4, 0.32, 0, 4.4, -7.2, new THREE.MeshStandardMaterial({ color: '#8f2c26', roughness: 0.65 }), false);

    const menus = ['瓦罐汤 · 南昌拌粉', '一楼自选快餐', '风味面食 · 水饺', '特色铁板 · 麻辣烫', '鲜果饮品 · 糕点'];
    menus.forEach((m, idx) => {
      const mx = -9.2 + idx * 4.6;
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(4.1, 0.85),
        new THREE.MeshBasicMaterial({ map: makeSignTexture(m, { bg: '#7f1d1d', fg: '#fef3c7', border: '#f59e0b', w: 512, h: 112, fontSize: 36, shadow: false }) }),
      );
      sign.position.set(mx, 3.15, -7.02);
      this.root.add(sign);
    });

    if (this.propLib?.has('library_table') && this.propLib?.has('school_chair')) {
      const tbls = [];
      const chrs = [];
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          const tx = -8.4 + col * 5.6, tz = -3.2 + row * 4.0;
          tbls.push({ x: tx, y: 0, z: tz, rotY: 0, scale: 1.05 });
          this.physics.addBox(tx, 0.4, tz, 1.15, 0.4, 0.52, 0, 'interior');
          for (const ox of [-0.62, 0.62]) {
            chrs.push({ x: tx + ox, y: 0, z: tz - 0.78, rotY: 0, scale: 0.98 });
            chrs.push({ x: tx + ox, y: 0, z: tz + 0.78, rotY: Math.PI, scale: 0.98 });
          }
        }
      }
      this.root.add(
        this.propLib.createInstanced('library_table', tbls),
        this.propLib.createInstanced('school_chair', chrs),
      );
    } else {
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          const tx = -8.4 + col * 5.6, tz = -3.2 + row * 4.0;
          const sMat = new THREE.MeshStandardMaterial({ color: warmSeat[(row + col) % warmSeat.length], roughness: 0.45 });
          this._box(2.4, 0.08, 1.0, tx, 0.76, tz, tableTop, true);
          this._box(0.12, 0.74, 0.8, tx - 0.9, 0.37, tz, steel, false);
          this._box(0.12, 0.74, 0.8, tx + 0.9, 0.37, tz, steel, false);
          for (const ox of [-0.7, 0.7]) {
            this._box(0.45, 0.42, 0.36, tx + ox, 0.21, tz - 0.78, sMat, false);
            this._box(0.45, 0.42, 0.36, tx + ox, 0.21, tz + 0.78, sMat, false);
          }
        }
      }
    }
    this._addPottedPlant(-11.2, 7.6, 1.3);
    this._addPottedPlant(11.2, 7.6, 1.3);
  }

  _buildGym() {
    const wPbr = clonePbrSet(this.textures.woodDeck, 12, 8);
    const floorMat = new THREE.MeshStandardMaterial({ map: wPbr.map, normalMap: wPbr.normalMap, roughnessMap: wPbr.roughnessMap, color: '#d8af7e', roughness: 0.26, metalness: 0.05, envMapIntensity: 1.25 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#e5e9ef', roughness: 0.8 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#2b3648', roughness: 0.85 });
    const bleacherMat = new THREE.MeshStandardMaterial({ color: '#1e40af', roughness: 0.55 });
    const trussMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.68, roughness: 0.32 });

    this._addRoomShell(36, 11, 24, floorMat, wallMat, ceilMat);
    this._addExitDoor(0, 11.8, Math.PI);

    const court = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 14.5),
      new THREE.MeshStandardMaterial({ map: this.textures.basketball, roughness: 0.22, envMapIntensity: 1.15 }),
    );
    court.rotation.x = -Math.PI / 2; court.rotation.z = Math.PI / 2;
    court.position.y = 0.02; court.receiveShadow = true;
    this.root.add(court);

    const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.55, roughness: 0.35 });
    const boardMat = new THREE.MeshStandardMaterial({ color: '#f0f9ff', transparent: true, opacity: 0.6, roughness: 0.06, metalness: 0.2 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.35, metalness: 0.4 });
    for (const sx of [-1, 1]) {
      this._box(0.28, 3.4, 0.28, sx * 14.2, 1.7, 0, poleMat, true);
      this._box(1.5, 0.2, 0.2, sx * 13.4, 3.3, 0, poleMat, false);
      this._box(0.08, 1.15, 1.85, sx * 12.6, 3.45, 0, boardMat, false);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 8, 18), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(sx * 12.25, 3.05, 0);
      this.root.add(rim);
    }

    for (let t = 0; t < 4; t++) {
      this._box(28, 0.55, 1.15, 0, 0.275 + t * 0.55, -8.5 - t * 0.9, bleacherMat, true);
    }

    const score = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 2.2),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('NCU  88 : 82  GUEST', { bg: '#090d16', fg: '#facc15', border: '#ef4444', w: 640, h: 224, fontSize: 52, sub: '南昌大学前湖校区综合体育馆', shadow: false }) }),
    );
    score.position.set(0, 7.2, -11.8);
    this.root.add(score);

    for (let x = -14; x <= 14; x += 5.6) this._box(0.35, 0.55, 24, x, 10.2, 0, trussMat, false);
  }

  _buildDorm() {
    const flPbr = clonePbrSet(this.textures.marblePbr, 8, 4);
    const floorMat = new THREE.MeshStandardMaterial({ map: flPbr.map, normalMap: flPbr.normalMap, roughnessMap: flPbr.roughnessMap, roughness: 0.3, envMapIntensity: 1.0 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#f3f0ea', roughness: 0.82 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 });
    const wood = new THREE.MeshStandardMaterial({ map: this.textures.woodFloor, color: '#8f5a32', roughness: 0.58 });
    const steel = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.72, roughness: 0.28 });
    const glass = new THREE.MeshStandardMaterial({ color: '#dbeafe', transparent: true, opacity: 0.45, roughness: 0.08 });

    this._addRoomShell(22, 3.85, 10, floorMat, wallMat, ceilMat);
    this._addExitDoor(-10.8, 2.5, Math.PI / 2);

    this._box(4.2, 1.1, 2.4, -7.2, 0.55, -3.2, wood, true);
    this._box(4.2, 1.5, 0.1, -7.2, 1.85, -2.05, glass, false);
    const dutySign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.58),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('宿管值班室', { bg: '#7f1d1d', fg: '#fef3c7', border: '#f59e0b', w: 384, h: 96, fontSize: 38, shadow: false }) }),
    );
    dutySign.position.set(-7.2, 3.05, -1.98);
    this.root.add(dutySign);

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.3),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('公寓公告栏', { bg: '#1e3a8a', fg: '#ffffff', border: '#93c5fd', w: 384, h: 200, fontSize: 38, sub: '文明宿舍评比 · 水电通知 · 晚归登记', shadow: false }) }),
    );
    board.position.set(-2.2, 2.0, -4.92);
    this.root.add(board);

    this._box(0.55, 1.35, 0.55, -4.4, 0.675, -4.5, steel, true);
    this._addPottedPlant(-9.4, -3.8, 1.0);

    const doorNums = ['101', '102', '103', '104', '105', '106'];
    for (let i = 0; i < 6; i++) {
      const dx = -0.2 + i * 2.05;
      const side = i % 2 === 0 ? -4.92 : 4.92;
      this._box(1.05, 2.2, 0.12, dx, 1.1, side, wood, false);
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.22),
        new THREE.MeshBasicMaterial({ map: makeSignTexture(doorNums[i], { bg: '#0f172a', fg: '#fde68a', border: '#d97706', w: 128, h: 64, fontSize: 32, shadow: false }) }),
      );
      plate.position.set(dx, 2.38, side + (side < 0 ? 0.08 : -0.08));
      if (side > 0) plate.rotation.y = Math.PI;
      this.root.add(plate);
    }

    this._addWindowWithView(3.6, 2.3, 10.88, 1.9, 0, -Math.PI / 2);
    this._addSunbeam(8.5, 1.7, 0, 3.2, 5.2, -Math.PI / 2);
    this._box(3.2, 1.0, 0.12, -3.2, 0.5, 4.1, steel, true);
  }
}
