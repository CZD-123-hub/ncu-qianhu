import {fitFeet} from './footing.js';
import {deskFinish} from './deskFinish.js';
import { inLesson } from './campusRhythm.js';
import {mealLine,followDiner} from './routines.js';
import {libraryFleet} from './crossFloorReader.js';
import {libraryReaders} from './libraryReaders.js';
import {studyDesk} from './study.js';
import { addLift, buildAnnex, annexes } from './publicRooms.js';
import { roomMap } from './roomMap.js';
import { activityPose,carryPose } from './motion.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clonePbrSet, makeSignTexture } from './textures.js';
import { getSoftContactAoTexture } from './photoRealShader.js';

/**
 * Photorealistic architectural interiors with glossy reflecting marble/hardwood floors,
 * volumetric-style window sunbeams, recessed ceiling LED panels, baseboards,
 * potted real-leaf plants, laptops/books, and authentic Chinese university detailing.
 */
export class InteriorManager {
  constructor(scene, textures, physics, leafTexture = null, propLib = null, characters = null) {
    this.scene = scene;
    this.textures = textures;
    this.physics = physics;
    this.leafTexture = leafTexture;
    this.propLib = propLib;
    this.characters = characters;
    this.root = new THREE.Group();
    this.root.name = 'interior-root';
    this.root.visible = false;
    this.scene.add(this.root);
    this.rooms = new Map();
    this.residentRooms = new Set();
    this.activeId = null;
    this.interiorNpcs = [];
    this.interiorAnimators = [];
  }

  _clear() {
    this.borrowFleet?.detach();
    this.journeys?.leaveRoom();
    this.releaseDiner?.();this.releaseDiner=null;
    while (this.root.children.length) this.root.remove(this.root.children[0]);
    this.interiorNpcs = [];
    this.interiorAnimators = [];
    this.seats = [];
    this.exitDoor = null;
    this.link=null;
    this.panes=[];
    this.physics.clearInteriorColliders();
  }

  update(dt, elapsed = 0) {
    if (!this.activeId) return;
    if(dt>0)this.journeys?.syncRoom(this,dt);
    if(dt>0&&this.activeId==='canteen'&&!this.releaseDiner&&this.commuter?.meal)
      this.releaseDiner=followDiner(this);
    const cdt = Math.min(dt, 0.05);
    for (let i = 0; i < this.interiorNpcs.length; i++) {
      const n = this.interiorNpcs[i];
      const actor=n.inst;
      if(!actor.root.visible)continue;
      // 只在走动时检查附近手臂。就座、读书和取物继续使用各自的手部约束。
      let guard=0;
      if(actor.actions?.Walk?.isScheduled()&&!actor.reaching&&!actor.propMode){
        const pos=actor.root.position;
        let gap=this.playerPos?pos.distanceToSquared(this.playerPos):Infinity;
        if(gap<12*12){
          for(const other of this.interiorNpcs){
            if(other===n||!other.inst.root.visible)continue;
            gap=Math.min(gap,pos.distanceToSquared(other.inst.root.position));
          }
          guard=1-THREE.MathUtils.smoothstep(gap,.68**2,1.17**2);
        }
      }
      actor.passTurn=THREE.MathUtils.damp(actor.passTurn||0,0,10,cdt);
      actor.armGuard=THREE.MathUtils.damp(actor.armGuard||0,guard,10,cdt);
      n.inst.advance(cdt);
      activityPose(n.inst, n.inst.propMode || (n.lookDown ? 'read' : 'Idle'));
      if(n.dribble?.visible){
        const point=n.dribble.position.clone();
        point.y=Math.max(.62,point.y+.105);
        carryPose(n.inst,point,'ball',false,0);
      }
      if(n.floor)fitFeet(n.inst,n.floor,cdt);
    }
    if(this.link)this.borrowFleet?.update(cdt);
    for (let i = 0; i < this.interiorAnimators.length; i++) {
      this.interiorAnimators[i](cdt, elapsed);
    }
  }

  _getSunPatchTex() {
    if (this._sunPatchTex) return this._sunPatchTex;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
    g.addColorStop(0, 'rgba(255, 244, 210, 0.34)');
    g.addColorStop(0.55, 'rgba(255, 238, 192, 0.16)');
    g.addColorStop(1, 'rgba(255, 238, 192, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._sunPatchTex = tex;
    return tex;
  }

  _getFloorAoTex() {
    if (this._floorAoTex) return this._floorAoTex;
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(15, 20, 30, 0.42)');
    g.addColorStop(0.45, 'rgba(15, 20, 30, 0.14)');
    g.addColorStop(1, 'rgba(15, 20, 30, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    this._floorAoTex = new THREE.CanvasTexture(c);
    return this._floorAoTex;
  }

  _getBookSpineTex() {
    if (this._bookSpineTex) return this._bookSpineTex;
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#231710';
    ctx.fillRect(0, 0, 1024, 256);
    const colors = [
      '#991b1b', '#1e3a8a', '#14532d', '#92400e', '#312e81', '#115e59',
      '#7c2d12', '#334155', '#b45309', '#be123c', '#0f766e', '#e7e5e4', '#d6d3d1', '#3f6212',
    ];
    let s = 918273;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    let x = 6;
    while (x < 1014) {
      if (rnd() < 0.08) { x += 10 + Math.floor(rnd() * 14); continue; }
      const bw = 13 + Math.floor(rnd() * 16);
      const bh = 166 + Math.floor(rnd() * 76);
      const by = 250 - bh;
      const col = colors[Math.floor(rnd() * colors.length)];
      ctx.fillStyle = col;
      ctx.fillRect(x, by, bw - 1, bh);
      // Spine highlight + bevel edge
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x, by, 2, bh);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x + bw - 3, by, 2, bh);
      // Gold or pale spine bands & title block
      ctx.fillStyle = col === '#e7e5e4' || col === '#d6d3d1' ? '#475569' : '#f5d07a';
      ctx.fillRect(x + 2, by + 18, bw - 5, 4);
      ctx.fillRect(x + 2, by + bh - 26, bw - 5, 3);
      if (bw >= 17) {
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.fillRect(x + Math.floor(bw * 0.36), by + 36, Math.max(2, bw - 11), Math.min(72, bh - 82));
      }
      x += bw + 1;
    }
    // Top shelf underside shadow gradient
    const sh = ctx.createLinearGradient(0, 0, 0, 48);
    sh.addColorStop(0, 'rgba(0,0,0,0.62)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, 1024, 48);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    this._bookSpineTex = tex;
    return tex;
  }

  _getMathBoardTex() {
    if (this._mathBoardTex) return this._mathBoardTex;
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 320;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 320);
    g.addColorStop(0, '#133a29');
    g.addColorStop(1, '#1a4a35');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 320);
    // Subtle chalk-eraser smudge cloud
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let i = 0; i < 14; i++) {
      ctx.fillRect(40 + i * 68, 52 + (i % 3) * 65, 92, 46);
    }
    // Wooden frame border
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 1014, 310);
    // Header title
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('高等数学（上）· 第三章  微分中值定理与导数应用', 38, 52);
    ctx.strokeStyle = 'rgba(254,243,199,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(36, 66); ctx.lineTo(660, 66); ctx.stroke();
    // Chalk formulas (left column)
    ctx.fillStyle = 'rgba(248,250,252,0.92)';
    ctx.font = '24px "Segoe UI", Cambria, serif';
    ctx.fillText("1. Lagrange:  f(b) - f(a) = f'(ξ)(b - a),   ξ ∈ (a, b)", 42, 112);
    ctx.fillText('2. Integral:  ∫ eˣ sin(x) dx = ½ eˣ(sin x - cos x) + C', 42, 158);
    ctx.fillText('3. Limit:     lim(x→0) (sin x / x) = 1,   lim(n→∞) (1+1/n)ⁿ = e', 42, 204);
    ctx.fillStyle = '#fde68a';
    ctx.fillText('线性代数复习:   A·v = λ·v   ⇒   det(A - λI) = 0', 42, 256);
    ctx.fillStyle = 'rgba(226,232,240,0.75)';
    ctx.font = '18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('作业: 习题 3-1  #4, #7, #11   |   南昌大学 · 智慧之眼 101 阶梯教室', 42, 294);
    // Chalk coordinate graph sketch on right
    ctx.strokeStyle = 'rgba(248,250,252,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(740, 260); ctx.lineTo(975, 260);
    ctx.moveTo(765, 280); ctx.lineTo(765, 92);
    ctx.stroke();
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(775, 240);
    ctx.bezierCurveTo(820, 110, 900, 110, 960, 175);
    ctx.stroke();
    ctx.strokeStyle = '#fca5a5';
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(790, 224); ctx.lineTo(955, 162);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'italic 20px serif';
    ctx.fillText('y = f(x)', 900, 118);
    ctx.fillText('ξ', 858, 278);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._mathBoardTex = tex;
    return tex;
  }

  _getSlideTex() {
    if (this._slideTex) return this._slideTex;
    const c = document.createElement('canvas');
    c.width = 512; c.height = 320;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, 0, 512, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('南昌大学 · 公共基础课课件', 20, 35);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('微分中值定理几何意义', 24, 102);
    ctx.fillStyle = '#334155';
    ctx.font = '18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('• 函数在闭区间 [a, b] 上连续', 28, 146);
    ctx.fillText('• 在开区间 (a, b) 内可导', 28, 180);
    ctx.fillText('• 必存在切线平行于端点连线', 28, 214);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(28, 246, 220, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px serif';
    ctx.fillText("f'(ξ) = [f(b)-f(a)]/(b-a)", 42, 271);
    // Mini diagram
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
    ctx.strokeRect(300, 120, 184, 156);
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(318, 250); ctx.quadraticCurveTo(392, 130, 468, 195); ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._slideTex = tex;
    return tex;
  }

  _getClockFaceTex() {
    if (this._clockFaceTex) return this._clockFaceTex;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fcfcfd';
    ctx.beginPath(); ctx.arc(128, 128, 122, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(128, 128, 118, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const major = i % 3 === 0;
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = major ? 6 : 3;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * (major ? 86 : 95), 128 + Math.sin(a) * (major ? 86 : 95));
      ctx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
      ctx.stroke();
    }
    // Hour hand (10:12)
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(82, 92); ctx.stroke();
    // Minute hand
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(182, 72); ctx.stroke();
    // Red second hand
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(128, 146); ctx.lineTo(148, 52); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(128, 128, 7, 0, Math.PI * 2); ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._clockFaceTex = tex;
    return tex;
  }

  _getSteamWispTex() {
    if (this._steamWispTex) return this._steamWispTex;
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    for (const [cx, cy, r, a] of [[64, 72, 42, 0.58], [52, 54, 34, 0.45], [76, 56, 30, 0.40], [64, 38, 26, 0.34]]) {
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
      g.addColorStop(0, `rgba(255, 255, 255, ${a})`);
      g.addColorStop(0.6, `rgba(248, 250, 252, ${(a * 0.45).toFixed(2)})`);
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._steamWispTex = tex;
    return tex;
  }

  _getBasketballTex() {
    if (this._ballTex) return this._ballTex;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(256, 64); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, 128); ctx.moveTo(192, 0); ctx.lineTo(192, 128); ctx.stroke();
    ctx.beginPath(); ctx.arc(128, 0, 56, 0, Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(128, 128, 56, Math.PI, Math.PI * 2); ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._ballTex = tex;
    return tex;
  }

  _addWindowSunPatch(x, z, w, d, rotY = 0) {
    const mat = new THREE.MeshBasicMaterial({
      map: this._getSunPatchTex(),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = rotY;
    p.position.set(x, 0.015, z);
    const side=this.panes.at(-1)?.side;
    p.userData={daylight:'patch',side,center:side?z:x};
    this.root.add(p);
  }

  _addPerimeterFloorAO(W, D) {
    const stripW = 0.85;
    const mat = new THREE.MeshBasicMaterial({
      map: this._getFloorAoTex(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const specs = [
      [W, stripW, 0, -D / 2 + stripW / 2, 0],
      [W, stripW, 0, D / 2 - stripW / 2, Math.PI],
      [D, stripW, -W / 2 + stripW / 2, 0, -Math.PI / 2],
      [D, W / 2 - stripW / 2, 0, Math.PI / 2],
    ];
    for (let si = 0; si < 4; si++) {
      const [sw, sd, sx, sz, rz] = [
        [W, stripW, 0, -D / 2 + stripW / 2, 0],
        [W, stripW, 0, D / 2 - stripW / 2, Math.PI],
        [D, stripW, -W / 2 + stripW / 2, 0, -Math.PI / 2],
        [D, stripW, W / 2 - stripW / 2, 0, Math.PI / 2],
      ][si];
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sd), mat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = rz;
      m.position.set(sx, 0.01, sz);
      this.root.add(m);
    }
  }

  // v34: Single-Draw-Call soft floor contact AO shadow decals under all interior tables, bookcases, counters & racks!
  _addFurnitureContactAO(pads) {
    if (!pads || !pads.length) return;
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: getSoftContactAoTexture(),
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const inst = new THREE.InstancedMesh(geo, mat, pads.length);
    const dum = new THREE.Object3D();
    for (let i = 0; i < pads.length; i++) {
      const [x, z, w, d, rotY = 0] = pads[i];
      dum.position.set(x, 0.012, z);
      dum.rotation.set(0, rotY, 0);
      dum.scale.set(w, 1, d);
      dum.updateMatrix();
      inst.setMatrixAt(i, dum.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    this.root.add(inst);
  }

  _spawnInteriorNpc({ x, y = 0, z, yaw = 0, variant = 'male', topTint = null, bottomTint = null, state = 'Idle', propMode = null, lookDown = false }) {
    if (!this.characters) return null;
    const inst = this.characters.createInstance({
      variant,
      topTint,
      bottomTint,
      scale: variant === 'female' ? 0.94 : 0.97,
      castShadow: false,
      appearance: Math.abs(Math.round(x * 13 + z * 23)),
      propMode,
    });
    if (!inst) return null;
    inst.root.position.set(x, y, z);
    inst.root.rotation.y = yaw;
    inst.setState(state,0,1+.06*Math.cos(x+z));
    inst.advance(Math.abs(x*.31+z*.71));
    if (state === 'Sit' && inst.footShadow) inst.footShadow.visible = false;
    this.root.add(inst.root);
    this.interiorNpcs.push({inst, lookDown});
    return inst;
  }

  // 只合并由 _box 创建的静态家具。门扇、可动部件、透明材质和角色保留独立变换。
  _batchFurniture(){
    const groups=new Map();
    const compact=this.link?.level>1&&this.characters?.dayPlan?.students.length===24;
    for(const m of this.root.children){
      if(!m.userData.roomBox||m.material.transparent)continue;
      const solid=compact&&m.material.userData.plainFurniture&&!m.material.map;
      const key=(solid?'solid':m.material.uuid)+':'+m.castShadow;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(m);
    }
    for(const [key,items] of groups){
      if(items.length<4)continue;
      const colored=key.startsWith('solid:');
      const mat=colored?items[0].material.clone():items[0].material;
      if(colored)mat.color.set(0xffffff);
      const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(),mat,items.length);
      if(colored)items.forEach((m,i)=>batch.setColorAt(i,m.material.color));
      const size=new THREE.Vector3(),matrix=new THREE.Matrix4();
      items.forEach((m,index)=>{
        const {width,height,depth}=m.geometry.parameters;
        matrix.compose(m.position,m.quaternion,size.set(width,height,depth).multiply(m.scale));
        batch.setMatrixAt(index,matrix);
        this.root.remove(m);
        m.geometry.dispose();
      });
      batch.userData.roomBatch=true;
      batch.castShadow=items[0].castShadow;
      batch.receiveShadow=true;
      this.root.add(batch);
    }
  }

  _box(w, h, d, x, y, z, mat, collide = false) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.userData.roomBox=true;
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

  _addWindowWithView(w, h, x, y, z, rotY = 0, frame = null) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    // Sunlit outdoor sky + treetops backdrop plane visible cleanly through glass mullions
    const view = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: this.textures.windowView }),
    );
    const mullion = frame ?? new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.5, roughness: 0.4 });
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.12, 0.14), mullion); fTop.position.y = h / 2;
    const fBot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.14, 0.18), mullion); fBot.position.y = -h / 2;
    const fL = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 0.14), mullion); fL.position.x = -w / 2;
    const fR = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 0.14), mullion); fR.position.x = w / 2;
    const midV = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.1), mullion);
    const midH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.1), mullion); midH.position.y = h * 0.18;
    const side=rotY===-Math.PI/2;
    this.panes.push({mesh:view,side,y,w,h,u:side?z:x,plane:side?x:z});
    g.add(view);
    for(const part of [fTop,fBot,fL,fR,midV,midH]){
      // 阅览层共用框料批次，玻璃继续独立接收窗外视图。
      if(frame){
        part.position.applyQuaternion(g.quaternion).add(g.position);
        part.quaternion.copy(g.quaternion);
        part.userData.roomBox=true;
        this.root.add(part);
      }else g.add(part);
    }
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
    beam.userData.daylight='shaft';
    this.root.add(beam);
  }

  _addRoomShell(W, H, D, floorMat, wallMat, ceilMat) {
    this.floorSize={width:W,depth:D};
    const t = 0.4;
    const timber = this.activeId === 'gym';
    floorMat.customProgramCacheKey = () => timber ? 'arena-boards' : 'interior-paving';
    floorMat.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vFinishPos;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvFinishPos = position.xy;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFinishPos;')
        .replace('#include <map_fragment>',`#include <map_fragment>
          vec2 finishGrid = vFinishPos * vec2(${timber ? '6.8,0.63' : '1.36,1.36'});
          ${timber ? 'finishGrid.y += .52 * mod(floor(finishGrid.x),3.0);' : ''}
          vec2 seamDist = .5 - abs(fract(finishGrid)-.5);
          float footprint = max(fwidth(finishGrid.x),fwidth(finishGrid.y));
          float seam = (1.0-smoothstep(0.007,.021+footprint*.37,min(seamDist.x,seamDist.y)))
            * (1.0-smoothstep(.07,.32,footprint));
          float board = fract(sin(dot(floor(finishGrid),vec2(17.31,53.79)))*4375.51);
          diffuseColor.rgb *= (1.0 - seam*.17) * mix(.95,1.05,board);
        `);
    };
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
    fl.rotation.x = -Math.PI / 2;
    fl.receiveShadow = true;
    this.root.add(fl);

    const cl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
    cl.rotation.x = Math.PI / 2;
    cl.position.y = H;
    const shellStart=this.root.children.length;
    this.root.add(cl);

    // 4 walls with collision + crisp architectural baseboards
    this._box(W + t * 2, H, t, 0, H / 2, -D / 2 - t / 2, wallMat, true);
    this._box(W + t * 2, H, t, 0, H / 2, D / 2 + t / 2, wallMat, true);
    this._box(t, H, D, -W / 2 - t / 2, H / 2, 0, wallMat, true);
    this._box(t, H, D, W / 2 + t / 2, H / 2, 0, wallMat, true);

    const lobby=this.activeId==='library';
    const reading=lobby||/^library(5|9|13|17)$/.test(this.activeId);
    if(reading && this.propLib?.libraryShell){
      // 缓存节点本身，异步加载结束后即使已换楼层，也只更新原房间。
      const holder=new THREE.Group();
      holder.add(...this.root.children.slice(shellStart));
      this.root.add(holder);
      this.propLib.libraryShell(lobby).then(model=>{
        if(!model)return;
        for(const mesh of holder.children)mesh.geometry.dispose();
        holder.clear().add(model.clone());
      });
    }
    const baseMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5 });
    this._box(W, 0.16, 0.05, 0, 0.08, -D / 2 + 0.025, baseMat, false);
    if(lobby){
      for(const side of [-1,1])this._box(12.68,.16,.05,side*7.66,.08,10.975,baseMat);
    }else this._box(W, 0.16, 0.05, 0, 0.08, D / 2 - 0.025, baseMat, false);
    this._box(0.05, 0.16, D, -W / 2 + 0.025, 0.08, 0, baseMat, false);
    this._box(0.05, 0.16, D, W / 2 - 0.025, 0.08, 0, baseMat, false);
    this._addPerimeterFloorAO(W, D);

    // Recessed architectural LED ceiling troffers (calibrated below bloom whiteout!)
    const warm = this.activeId === 'library' || this.activeId === 'dorm';
    const ledMat = new THREE.MeshStandardMaterial({color: '#fffdf7', emissive:warm?'#ffebcf':'#edf4ff',emissiveIntensity:.61});
    const frameMat = new THREE.MeshStandardMaterial({color:'#adaeaa',roughness:.65,metalness:.17});
    const cols = Math.max(2, Math.floor(W / 7));
    const rows = Math.max(2, Math.floor(D / 6));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lx = -W * 0.36 + (c / Math.max(1, cols - 1)) * W * 0.72;
        const lz = -D * 0.34 + (r / Math.max(1, rows - 1)) * D * 0.68;
        this._box(1.57,.07,.72,lx,H-.035,lz,frameMat,false);
        this._box(1.43,.022,.58,lx,H-.076,lz,ledMat,false);
        // 条形灯具与回风口只占天花板贴面，不改变净通行宽度。
        for(const side of [-1,1])
          this._box(1.43,.016,.018,lx,H-.092,lz+side*.117,frameMat,false);
        if((r+c)%3===1){
          const vent=lx+(lx>0?-1.23:1.23);
          this._box(.54,.026,.56,vent,H-.014,lz,baseMat,false);
          for(let j=-4;j<=4;j++)
            this._box(.49,.034,.025,vent,H-.038,lz+j*.058,frameMat,false);
        }
      }
    }

    if(!timber){
      const pitch=this.activeId==='dorm'?1.6:1.2;
      for(let i=1;i*pitch<W-.15;i++)this._box(.012,.008,D,-W/2+i*pitch,H-.005,0,frameMat);
      for(let i=1;i*pitch<D-.15;i++)this._box(W,.008,.012,0,H-.006,-D/2+i*pitch,frameMat);
    }

    // Balanced warm interior lighting (crisp contrast, zero fog wash-out!)
    // 阅读区漫射光较足，宿舍间接光偏暖，体育馆与教室偏中性。
    const roomLight={library:[.71,13,0xfff1da],classroom:[.69,14,0xfff9ef],
      canteen:[.64,14,0xffecd4],dorm:[.59,11,0xffdfb8],gym:[.74,15,0xf3f7ff]};
    const [ambient,watts,tint]=roomLight[this.activeId]||[.62,14,0xfff0d4];
    this.root.add(new THREE.HemisphereLight('#fff8eb', '#787166', ambient));
    const p1 = new THREE.PointLight(tint, watts, W * 1.3, 1.5);
    p1.position.set(-W * 0.24, H - 1.1, -D * 0.16);
    const p2 = new THREE.PointLight(tint, watts, W * 1.3, 1.5);
    p2.position.set(W * 0.24, H - 1.1, D * 0.16);
    const p3 = new THREE.PointLight('#dceeff', 8, W * 1.1, 1.6);
    p3.position.set(0, H - 1.6, -D * 0.38);
    this.root.add(p1, p2, p3);
  }

  nearestSeat(pos) {
    let nearest=null, best=1.15;
    for(const seat of this.seats){
      const d=Math.hypot(pos.x-seat.x,pos.z-seat.z);
      if(seat.borrower || seat.reserved || d>=best || Math.abs(pos.y-seat.y)>.35 || (pos.z-seat.z)*Math.cos(seat.yaw)+(pos.x-seat.x)*Math.sin(seat.yaw)<-.15) continue;
      if(this.interiorNpcs.some(({inst})=>Math.hypot(inst.root.position.x-seat.x,inst.root.position.z-seat.z)<.55)) continue;
      best=d;
      nearest={...seat,returnX:pos.x,returnZ:pos.z};
    }
    return nearest;
  }

  _addExitDoor(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const frameMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.65, roughness: 0.32 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.85, roughness: 0.2 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#cfe8f9', roughness: 0.12, metalness: 0.18, transparent: true, opacity: 0.45 });
    // Outer jambs + header + kickplate + center mullion dividing twin glass leaves!
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.75, 0.24), frameMat); jambL.position.set(-1.32, 1.375, 0);
    const jambR = jambL.clone(); jambR.position.x = 1.32;
    const header = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 0.24), frameMat); header.position.set(0, 2.66, 0);
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.52, 0.16), frameMat); midBar.position.set(0, 1.31, 0.02);
    const kick = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.28, 0.12), frameMat); kick.position.set(0, 0.14, 0.02);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.48, 2.28, 0.08), glassMat); glass.position.set(0, 1.42, 0);
    // Stainless vertical push handles on both leaves
    const hL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 8), chromeMat); hL.position.set(-0.22, 1.18, 0.12);
    const hR = hL.clone(); hR.position.x = 0.22;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.38),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('EXIT 出口', { bg: '#15803d', fg: '#ffffff', border: '#86efac', w: 256, h: 72, fontSize: 32, shadow: false }) }),
    );
    sign.position.set(0, 2.98, 0.13);
    const mat = new THREE.Mesh(new RoundedBoxGeometry(1.66,.009,1.21,1,.004),
      new THREE.MeshStandardMaterial({color:'#3a4342',roughness:.98}));
    mat.position.set(0,.008,.72);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.73,.012,.15),
      new THREE.MeshStandardMaterial({color:'#8d9798',roughness:.68,metalness:.37}));
    sill.position.set(0,.008,.13);
    // 从室外观察时只保留地垫与门槛，门框、门扇由室外模型提供。
    const frame=new THREE.Group();
    frame.add(jambL,jambR,header,sign);
    g.add(frame,mat,sill);
    const leaves = [-1,1].map(side=>{
      const leaf = new THREE.Group();
      for(const part of [glass,kick]){
        const panel=part.clone();
        panel.scale.x=.5;
        panel.position.x=side*.62;
        leaf.add(panel);
      }
      const stile=midBar.clone();
      stile.position.x=side*.04;
      leaf.add(stile,side<0?hL:hR);
      frame.add(leaf);
      return leaf;
    });
    this.exitDoor={x,z,yaw:rotY,leaves,frame,open:0};
    this.root.add(g);
  }

  // 仅在室外调用。首次构造在临时碰撞容器中进行，缓存命中只挂载画面。
  previewRoom(id) {
    if(this.activeId)throw Error('室内不能重复预览');
    if(!this.rooms.has(id)){
      const physics=this.physics;
      this.physics=Object.assign(Object.create(physics),{interiorGrid:new Map()});
      try {
        this._mount(id);
        this.update(0,0);
      } finally {
        this._clear();
        this.activeId=null;
        this.physics=physics;
      }
    }
    const room=this.rooms.get(id);
    this._touchRoom(id);
    this.root.add(...room.nodes);
    this.root.visible=true;
    return room;
  }

  hidePreview() {
    this.root.visible=false;
    this.root.clear();
  }

  // 回收本房间独占的家具实例缓冲与导览纹理，保留全局材质、读者与座位状态。
  _touchRoom(id){
    const active=this.residentRooms;
    active.delete(id);active.add(id);
    const limit=this.characters?.dayPlan?.students.length===24?2:4;
    while(active.size>limit){
      const old=active.values().next().value;
      active.delete(old);
      for(const node of this.rooms.get(old)?.nodes||[]){
        // 导览画布仍在，返回该层由 Three.js 重新上传，不销毁共享窗景。
        if(node.userData.floorPlan||node.userData.signCount)node.material.map.dispose();
        if(!node.userData.roomBatch)continue;
        node.dispose();node.geometry.dispose();
      }
    }
  }

  _mount(id) {
    this._clear();
    this.activeId = id;
    // 复用已访问的五个室内分区，重新挂载相同的碰撞和活动对象。
    const room=this.rooms.get(id);
    if(room){
      this.root.add(...room.nodes);
      this.interiorNpcs=room.people;
      this.interiorAnimators=room.animators;
      this.seats=room.seats;
      this.exitDoor=room.door;
      this.map=room.map;
      this.link=room.link;
      this.panes=room.panes;
      this.physics.interiorBoxes=room.boxes;
      this.physics.interiorDecks=room.decks;
    } else if (id === 'library') this._buildLibrary();
    else if (id === 'classroom') this._buildClassroom();
    else if (id === 'canteen') this._buildCanteen();
    else if (id === 'gym') this._buildGym();
    else if (id === 'dorm') this._buildDorm();
    else if(annexes[id])buildAnnex(this,id);
    if(!room){
      this.map=roomMap(this.floorSize,this.physics.interiorBoxes,this.exitDoor);
      if(id==='canteen')mealLine(this);
      if(!annexes[id])this.addVisitors(id);
      if(this.link)libraryReaders(this);
      this._batchFurniture();
      this.rooms.set(id,{panes:this.panes,link:this.link,map:this.map,nodes:[...this.root.children],people:this.interiorNpcs,
        animators:this.interiorAnimators,seats:this.seats,door:this.exitDoor,
        boxes:this.physics.interiorBoxes,decks:this.physics.interiorDecks});
    }
  }

  enter(id) {
    this._mount(id);
    this._touchRoom(id);
    if(this.link&&id!=='library'){
      this.borrowFleet??=libraryFleet(this);
      this.borrowTrip=this.borrowFleet.riders[0];
      this.borrowFleet.sync();
    }
    if(id==='canteen')this.releaseDiner=followDiner(this);
    if(this.link){
      Object.assign(this.link,{id:id==='library'?'library5':'library',armed:true,elapsed:0,open:0});
      this.link.showFloor();
    }
    this.exitDoor.open=0;
    this.root.visible = true;
    this.physics.onLibraryStairs=id==='stairs';
    this.physics.mobileSeats=this.seats.filter(s=>s.chair);
    this.physics.setMode(true, 0);
  }

  exit() {
    this.root.visible = false;
    this._clear();
    this.activeId = null;
    this.physics.mobileSeats=null;
    this.physics.setMode(false, 0);
  }

  addVisitors(id) {
    // 路点位于家具间的净空区。每站记录停留时间和面向。
    const routes={
      library:[[.65,5.6,1,0],[.65,-6,2,-1.57],[.65,-8.7,5,0],[-.65,-8.7,1,1.57],[-.65,4.4,3,1.57]],
      classroom:[[-8.6,3.6,1,-1.57],[-7.6,-5,4,0],[-8.8,-6,1,3.14],[-8.8,2,2,3.14]],
      canteen:[[-.8,6.7,1,0],[-.8,-5.6,6,0],[.8,-5.6,1,3.14],[.8,6.7,4,-1.57]],
      gym:[[5,4,0,0],[5,-4,0,0],[8,-4,0,0],[8,4,3,1.57]],
      dorm:[[-4,1.5,1,0],[-3.2,3.3,5,3.14],[5,1.8,3,-1.57],[5,.6,1,0],[-4,.6,2,1.57]]
    };
    const goals=routes[id];
    // 给来访者预留一个独立座位，走近前先检查玩家是否就座。
    const targetSeat = this.seats.find(s=>{
      if(id==='library')return s.x>2.5&&s.x<2.8&&s.z>1;
      if(id==='canteen')return s.x>2&&s.x<2.4&&s.z>5;
      if(id==='classroom')return s.x< -2.95&&s.z>5;
      return false;
    });
    if(targetSeat&&!this.interiorNpcs.some(n=>n.inst.root.position.distanceTo(new THREE.Vector3(targetSeat.x,0,targetSeat.z))<.6)){
      if(id==='classroom')goals.splice(2,0,[-8.6,3,1,-1.57],[-4.4,3,0,0]);
      const index=id==='classroom'?4:id==='canteen'?3:2;
      goals.splice(index,0,[targetSeat.x,targetSeat.z+.52,id==='canteen'?15:id==='classroom'?36:26,targetSeat.yaw,targetSeat]);
      if(id==='canteen')goals.splice(index+1,0,[9.9,7.3,3,Math.PI]);
    }
    // 固定在接待台和桌边的人也属于障碍，留出肩宽。
    const occupied=this.interiorNpcs.map(({inst})=>{
      const {x,z}=inst.root.position;
      return {cx:x,cz:z,cos:1,sin:0,hx:.43,hz:.43,minY:0,maxY:1.7};
    });
    const navigation=roomMap(this.floorSize,[...this.physics.interiorBoxes,...occupied],this.exitDoor);
    const route=[goals[0]];
    for(let i=0;i<goals.length;i++){
      const [x,z]=goals[i], goal=goals[(i+1)%goals.length];
      const points=navigation.path(x,z,navigation.field(goal[0],goal[1]));
      if(!points.length) return;
      // 只保留转弯处，避免直线路段逐格减速。
      for(let j=1;j<points.length-1;j++){
        const [a,b]=points[j-1],[c,d]=points[j+1];
        if(a!==c && b!==d) route.push([...points[j],0,0]);
      }
      if(i<goals.length-1) route.push([...points.at(-1),...goal.slice(2)]);
    }
    const actor=this._spawnInteriorNpc({x:route[0][0],z:route[0][1],variant:'female',topTint:'#89a4ac',bottomTint:'#334155'});
    if(!actor) return;
    const pace=id==='gym'?2.85:1.28;
    let next=1, wait=0, speed=0, seated=0,attending=false;
    let retry=0,diversion=[],turn=0;
    actor.visitor=true;
    // 重规划只替换当前路段的转角，保留实际停留点、朝向及座位。
    const stops=new Set(route.filter(p=>p===route[0]||p[2]>0));
    const reroute=(skipSeat=false)=>{
      const people=[this.playerPos,...this.interiorNpcs.filter(n=>n.inst!==actor&&n.inst.root.visible).map(n=>n.inst.root.position)];
      let end=next;
      while(end<route.length-1&&!stops.has(route[end]))end++;
      if(skipSeat){
        end=(end+1)%route.length;
        while(end<route.length-1&&!stops.has(route[end]))end++;
      }
      const goal=route[end];
      const path=navigation.detour(actor.root.position,goal,people,this.physics.mobileSeats||[]);
      if(!path.length)return false;
      const turns=path.slice(0,-1).filter(([x,z],i)=>!i||path[i-1][0]!==path[i+1][0]&&path[i-1][1]!==path[i+1][1]);
      diversion=turns.map(point=>[...point,0,0]);turn=0;next=end;
      return true;
    };
    if(targetSeat?.study){
      studyDesk(actor,targetSeat,'phone');
      actor.studyKit.visible=false;
      actor.propMode=null;
    }
    this.interiorAnimators.push(dt=>{
      const pos=actor.root.position;
      const [x,z,pause,yaw,seat]=diversion[turn]||route[next];
      if(seat && wait>0){
        if(attending&&pause-wait>1&&!inLesson(this.hour??10.2)){
          attending=false;
          // 先坐稳再起身，避免切换时间使骨架瞬移。
          wait=Math.min(wait,1.6);
        }
        wait=attending?Math.max(1.6,wait-dt):wait-dt;
        const hold=Math.min(pause-wait,wait);
        seated=THREE.MathUtils.smoothstep(hold,.2,.86);
        pos.x=THREE.MathUtils.lerp(x,seat.x,seated);
        pos.z=THREE.MathUtils.lerp(z,seat.z,seated);
        actor.root.rotation.y+=Math.atan2(Math.sin(yaw-actor.root.rotation.y),Math.cos(yaw-actor.root.rotation.y))*(1-Math.exp(-10*dt));
        actor.setState(hold>.51?'Sit':'Idle',.32);
        if(actor.footShadow)actor.footShadow.visible=hold<=.51;
        if(actor.studyKit){
          actor.studyKit.visible=hold>.91;
          actor.propMode=actor.studyKit.visible?'sit_study':null;
        }
        if(wait<=0){
          seat.reserved=false;
          next=(next+1)%route.length;
        }
        return;
      }
      if(seat && wait<=0 && (seat.reserved||this.playerPos && Math.hypot(this.playerPos.x-seat.x,this.playerPos.z-seat.z)<.68)){
        speed=0;
        retry+=dt;
        if(retry>=3){reroute(true);retry=0;}
        actor.setState('Idle',.18);
        return;
      }
      const dx=x-pos.x,dz=z-pos.z,d=Math.hypot(dx,dz);
      const angle=wait>0?yaw:Math.atan2(-dx,-dz);
      const delta=angle-actor.root.rotation.y;
      actor.root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-9*dt));
      const blocked=q=>q&&Math.hypot(pos.x-q.x,pos.z-q.z)<.74 && dx*(q.x-pos.x)+dz*(q.z-pos.z)>0;
      const yieldWay=blocked(this.playerPos)||this.interiorNpcs.some(n=>n.inst!==actor&&blocked(n.inst.root.position));
      retry=yieldWay&&wait<=0&&d>=.055?retry+dt:0;
      if(retry>=.85){
        retry=0;
        if(reroute()){actor.setState('Idle',.18);speed=0;return;}
      }
      speed= THREE.MathUtils.damp(speed,wait>0||yieldWay?0:pause?Math.min(pace,d*5):pace,10,dt);
      if(diversion[turn]&&d<.055){turn++;return;}
      if(wait>0 || d<.055){
        if(wait<=0){
          wait=pause;
          if(seat){
            seat.reserved=true;
            attending=id==='classroom'&&inLesson(this.hour??10.2);
          }
        }
        wait-=dt;
        if(wait<=0) next=(next+1)%route.length;
      } else if(!yieldWay){
        const step=Math.min(1,dt*speed/d);
        pos.x+=dx*step; pos.z+=dz*step;
      }
      actor.setState(speed<.14?'Idle':id==='gym'?'Run':'Walk',.19,speed<.14?1:speed/(id==='gym'?4.2:1.55));
    });
  }

  _directory(text,x,y,z,width,rot=0) {
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(width,.42),new THREE.MeshStandardMaterial({
      map:makeSignTexture(text,{bg:'#173e42',fg:'#fff6da',w:768,h:96,fontSize:46}),roughness:.65
    }));
    sign.position.set(x,y,z);sign.rotation.y=rot;this.root.add(sign);
  }

  _buildLibrary() {
    const v33 = this.textures.v33 ?? {};
    const flPbr = clonePbrSet(v33.terrazzo || this.textures.marblePbr, 7, 5.5);
    const floorMat = new THREE.MeshStandardMaterial({
      map: flPbr.map, normalMap: flPbr.normalMap, normalScale: new THREE.Vector2(0.42, 0.42),
      roughnessMap: flPbr.roughnessMap, roughness: 0.22, metalness: 0.05, envMapIntensity: 1.3,
    });
    const wallPbr = clonePbrSet(this.textures.v31?.gateLimestone || this.textures.archStone, 6, 2);
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallPbr.map, normalMap: wallPbr.normalMap, normalScale: new THREE.Vector2(0.35, 0.35),
      color: '#f5f3ee', roughness: 0.78,
    });
    const acWoodPbr = v33.acousticWood ? clonePbrSet(v33.acousticWood, 3, 1) : null;
    const featureWood = acWoodPbr
      ? new THREE.MeshStandardMaterial({ map: acWoodPbr.map, normalMap: acWoodPbr.normalMap, roughness: 0.56 })
      : new THREE.MeshStandardMaterial({ map: this.textures.woodDeck.map, color: '#6b4226', roughness: 0.5 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#eceef1', roughness: 0.88 });
    const walnut = deskFinish('#805536');
    const oak = deskFinish('#d9b589');
    const brass = new THREE.MeshStandardMaterial({ color: '#d4a64a', metalness: 0.72, roughness: 0.26 });
    const lampShade = new THREE.MeshStandardMaterial({ color: '#166534', emissive: '#22c55e', emissiveIntensity: 0.65, roughness: 0.3 });
    const chairMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65 });
    const laptopMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.6, roughness: 0.3 });
    const screenMat = new THREE.MeshStandardMaterial({ color: '#60a5fa', emissive: '#3b82f6', emissiveIntensity: 0.22 });
    const winGlass = new THREE.MeshStandardMaterial({ color: '#bfdbfe', emissive: '#93c5fd', emissiveIntensity: 0.18, roughness: 0.1 });

    this._addRoomShell(28, 7.8, 22, floorMat, wallMat, ceilMat);
    this._addExitDoor(0, 10.8, Math.PI);
    addLift(this,false);
    this._directory('自助借还    ·    阅览区',0,3.44,6.1,3.45);
    for(const x of [-1.42,1.42])this._box(.026,4.15,.026,x,5.57,6.1,wallMat);

    // Sunlit floor-to-ceiling north curtain windows showing outdoor sky & treetops + delicate sunbeams & floor sunlight patches!
    for (let x = -10; x <= 10; x += 5) {
      this._addWindowWithView(3.9, 5.1, x, 3.05, -10.88, 0);
      this._addSunbeam(x, 2.8, -7.2, 3.4, 6.8, 0);
      this._addWindowSunPatch(x, -7.8, 3.8, 5.2, 0);
    }

    // Refined oak acoustic slat clerestory feature header + golden NCU motto calligraphy cleanly ABOVE windows!
    this._box(9.6, 1.55, 0.14, 0, 6.62, -10.82, featureWood, false);
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 1.28),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture('格物致新 · 厚德泽人', { bg: 'transparent', fg: '#e5bc5b', w: 768, h: 140, fontSize: 56, sub: '南昌大学前湖校区图书馆' }),
        transparent: true,
      }),
    );
    plaque.position.set(0, 6.62, -10.72);
    this.root.add(plaque);

    // Side reception desk (central aisle wide open!) + monitor + librarian + potted ficus trees
    this._box(4.6, 1.05, 1.35, 6.2, 0.525, 6.4, walnut, true);
    // 咨询台的还书堆、条码扫描底座与键盘均从台面标高起算。
    for(let i=0;i<4;i++){
      this._box(.34,.036,.24,7.62+i*.008,1.068+i*.036,6.24,i%2?walnut:laptopMat);
      this._box(.325,.026,.24,7.62+i*.008,1.068+i*.036,6.245,wallMat);
    }
    this._box(.41,.018,.154,5.8,1.059,6.72,laptopMat);
    this._box(.14,.046,.17,6.48,1.073,6.55,laptopMat);
    this._box(.039,.16,.039,6.48,1.176,6.55,laptopMat);
    this._box(.124,.064,.13,6.48,1.288,6.53,laptopMat);
    this._box(0.62, 0.42, 0.06, 5.8, 1.28, 6.35, laptopMat, false);
    this._box(0.56, 0.34, 0.02, 5.8, 1.28, 6.39, screenMat, false);
    this._spawnInteriorNpc({ x: 6.2, z: 7.45, yaw: 0.25, variant: 'female', topTint: '#e2e8f0', bottomTint: '#1e293b', state: 'Idle' });

    // Digital Self-Checkout Kiosk (自助借还书机) & Paired Brushed-Steel Dual-Lane Security Turnstiles (入馆闸机)
    const steelGate = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.72, roughness: 0.26 });
    const flapGlass = new THREE.MeshStandardMaterial({ color: '#38bdf8', transparent: true, opacity: 0.42, roughness: 0.12, metalness: 0.1 });
    const gateGreen = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 0.85 });
    this._box(0.75, 1.68, 0.55, -5.8, 0.84, 5.4, new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.4 }), true);
    const kioskScr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.44),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('自助借还书机', { bg: '#0f294a', fg: '#e0f2fe', border: '#38bdf8', w: 256, h: 192, fontSize: 32, sub: '请刷校园一卡通', shadow: false }) }),
    );
    kioskScr.position.set(-5.8, 1.36, 5.69);
    this.root.add(kioskScr);
    for (const gx of [-2.8, -1.45, 1.45, 2.8]) {
      this._box(0.24, 0.96, 1.28, gx, 0.48, 8.2, steelGate, true);
      this._box(0.16, 0.05, 0.20, gx, 0.985, 8.65, gateGreen, false);
    }
    // Translucent acrylic barrier wing flaps inside left & right turnstile lanes (leaving center exit lane open!)
    this._box(0.95, 0.62, 0.04, -2.12, 0.58, 8.2, flapGlass, false);
    this._box(0.95, 0.62, 0.04, 2.12, 0.58, 8.2, flapGlass, false);

    this._addPottedPlant(-6.6, 6.6, 1.35);
    this._addPottedPlant(9.6, 6.6, 1.35);
    this._addPottedPlant(-7.8, -8.8, 1.4);
    this._addPottedPlant(7.8, -8.8, 1.4);

    for (const cx of [-8, 8]) for (const cz of [-4, 4]) {
      this._box(0.88, 7.8, 0.88, cx, 3.9, cz, wallMat, true);
      this._box(0.96, 0.35, 0.96, cx, 0.18, cz, walnut, false);
    }

    // Towering walnut bookshelves stocked with v34 Nano Banana photorealistic 4-shelf hardcover academic books PBR!
    const hasRealBooks = Boolean(v33.bookshelf && !v33.bookshelf.map.isDataTexture);
    const realBookSet = hasRealBooks ? clonePbrSet(v33.bookshelf, 1.5, 1) : null;
    const bookMat = hasRealBooks
      ? new THREE.MeshStandardMaterial({
          map: realBookSet.map,
          normalMap: realBookSet.normalMap,
          normalScale: new THREE.Vector2(1.15, 1.15),
          roughness: 0.68,
          metalness: 0.04,
        })
      : new THREE.MeshStandardMaterial({ map: this._getBookSpineTex(), roughness: 0.72, metalness: 0.04 });
    const aoPads = [
      [6.2, 6.4, 5.4, 2.1],
      [-5.8, 5.4, 1.3, 1.1],
      [-2.1, 8.2, 2.2, 1.8],
      [2.1, 8.2, 2.2, 1.8],
    ];
    for (const side of [-1, 1]) {
      for (let r = 0; r < 4; r++) {
        const bx = side * 11.4, bz = -7.5 + r * 3.8;
        this._box(3.6, 2.42, 0.60, bx, 1.21, bz, walnut, true);
        if (hasRealBooks) {
          this._box(3.40, 2.18, 0.65, bx, 1.21, bz, bookMat, false);
        } else {
          for (let lv = 0; lv < 4; lv++) {
            this._box(3.38, 0.36, 0.64, bx, 0.42 + lv * 0.52, bz, bookMat, false);
          }
        }
        aoPads.push([bx, bz, 4.2, 1.35]);
      }
    }

    // Clean architectural oak-and-walnut reading tables (zero drooping tablecloths!) + CC0 chairs, glowing banker lamps & books!
    const tblTopY = 0.78;
    const studyStudents = [
      { tx: -3.4, r: 0, ox: -0.78, side: -1, variant: 'female', topTint: '#fde68a', bottomTint: '#334155' },
      { tx: 3.4, r: 0, ox: 0.78, side: 1, variant: 'male', topTint: '#93c5fd', bottomTint: '#1e293b' },
      { tx: -3.4, r: 1, ox: 0.78, side: 1, variant: 'male', topTint: '#cbd5e1', bottomTint: '#334155' },
      { tx: 3.4, r: 2, ox: -0.78, side: -1, variant: 'female', topTint: '#fbcfe8', bottomTint: '#475569' },
    ];
    const libChairs = [];
    const libLamps = [];
    const libBooks = [];
    for (let r = 0; r < 3; r++) {
      for (const tx of [-3.4, 3.4]) {
        const tz = -6.5 + r * 3.4;
        this._box(3.2, 0.07, 1.38, tx, tblTopY - 0.035, tz, oak, true);
        this._box(3.24, 0.04, 1.42, tx, tblTopY - 0.06, tz, walnut, false);
        this._box(0.10, 0.72, 1.14, tx - 1.38, 0.36, tz, walnut, false);
        this._box(0.10, 0.72, 1.14, tx + 1.38, 0.36, tz, walnut, false);
        this._box(2.7, 0.06, 0.06, tx, 0.24, tz, brass, false);
        for (const lx of [-0.78, 0.78]) {
          if (this.propLib?.has('desk_lamp')) {
            libLamps.push({ x: tx + lx, y: tblTopY, z: tz, rotY: lx > 0 ? -0.6 : 0.6, scale: 0.92 });
          } else {
            this._box(0.14, 0.04, 0.14, tx + lx, tblTopY + 0.02, tz, brass, false);
            this._box(0.04, 0.24, 0.04, tx + lx, tblTopY + 0.15, tz, brass, false);
          }
          if(!this.propLib?.has('desk_lamp')) this._box(.31,.065,.16,tx+lx,tblTopY+.305,tz,lampShade);
        }
        if (this.propLib?.has('books_set')) {
          libBooks.push({ x: tx, y: tblTopY, z: tz + 0.14, rotY: r * 0.8, scale: 1.0 });
        }
        for (const ox of [-0.78, 0.78]) {
          for(const side of [-1,1]) this.seats.push({indoor:true,x:tx+ox,y:0,z:tz+side*1.03,yaw:side<0?Math.PI:0,study:true,top:tblTopY,name:'阅览座位'});
          if (this.propLib?.has('school_chair')) {
            libChairs.push({ x: tx + ox, y: 0, z: tz - 1.03, rotY: 0, scale: 1.0 });
            libChairs.push({ x: tx + ox, y: 0, z: tz + 1.03, rotY: Math.PI, scale: 1.0 });
          } else {
            this._box(0.44, 0.45, 0.44, tx + ox, 0.225, tz - 1.03, chairMat, false);
            this._box(0.44, 0.45, 0.44, tx + ox, 0.225, tz + 1.03, chairMat, false);
          }
        }
      }
    }
    if (libChairs.length) this.root.add(this.propLib.createInstanced('school_chair', libChairs));
    if (libLamps.length) this.root.add(this.propLib.createInstanced('desk_lamp', libLamps));
    if (libBooks.length) this.root.add(this.propLib.createInstanced('books_set', libBooks));
    for (let r = 0; r < 3; r++) {
      for (const tx of [-3.4, 3.4]) aoPads.push([tx, -6.5 + r * 3.4, 3.8, 2.35]);
    }
    this._addFurnitureContactAO(aoPads);
    for (const [index,s] of studyStudents.entries()) {
      const tz = -6.5 + s.r * 3.4;
      const reader=this._spawnInteriorNpc({
        x: s.tx + s.ox,
        z: tz + s.side * 1.01,
        yaw: s.side < 0 ? Math.PI : 0,
        variant: s.variant,
        topTint: s.topTint,
        bottomTint: s.bottomTint,
        state: 'Sit',
        lookDown:true,
      });
      studyDesk(reader,{study:true,top:tblTopY,notes:index===3},['book','laptop','phone','book'][index]);
    }
  }

  _buildClassroom() {
    const v33 = this.textures.v33 ?? {};
    const flPbr = clonePbrSet(v33.terrazzo || this.textures.marblePbr, 6, 4.5);
    const floorMat = new THREE.MeshStandardMaterial({ map: flPbr.map, normalMap: flPbr.normalMap, roughness: 0.30, envMapIntensity: 0.95 });
    const wallMat = new THREE.MeshStandardMaterial({ map: (this.textures.v31?.gateLimestone || this.textures.archStone).map, color: '#f5f3ee', roughness: 0.82 });
    const acSlat = v33.acousticWood ? clonePbrSet(v33.acousticWood, 6, 1) : null;
    const woodSlat = acSlat
      ? new THREE.MeshStandardMaterial({ map: acSlat.map, normalMap: acSlat.normalMap, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.58 })
      : new THREE.MeshStandardMaterial({ map: this.textures.woodDeck.map, normalMap: this.textures.woodDeck.normalMap, color: '#b58452', roughness: 0.62 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 });
    const deskMat = deskFinish('#d4a674');
    const darkMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.68 });
    const winGlass = new THREE.MeshStandardMaterial({ color: '#dbeafe', emissive: '#93c5fd', emissiveIntensity: 0.45, roughness: 0.08 });

    this._addRoomShell(22, 4.9, 16, floorMat, wallMat, ceilMat);
    this._addExitDoor(-10.8, 5.2, Math.PI / 2);
    this._box(2.22,2.57,.09,2.1,1.285,7.94,wallMat);
    const labSign=new THREE.Mesh(new THREE.PlaneGeometry(2.15,.46),new THREE.MeshBasicMaterial({
      map:makeSignTexture('机房 · 向前走',{w:512,h:100,fontSize:54,bg:'#124346',fg:'#fff5db'})
    }));
    labSign.position.set(2.1,2.22,7.86);labSign.rotation.y=Math.PI;this.root.add(labSign);
    for(const x of [1.58,2.62])this._box(.91,1.72,.06,x,1.03,7.86,new THREE.MeshStandardMaterial({color:'#507381'}));

    // Corridor partition with open doorway
    this._box(0.28, 4.9, 9.8, -5.5, 2.45, -3.1, wallMat, true);
    this._box(0.28, 4.9, 2.6, -5.5, 2.45, 6.7, wallMat, true);
    this._box(0.28, 1.9, 3.6, -5.5, 3.95, 3.6, wallMat, false);

    // Acoustic wooden wainscoting along front lecture wall
    this._box(15.6, 1.15, 0.08, 2.6, 0.58, -7.92, woodSlat, false);

    // Rich chalk-written Higher Math & Linear Algebra green blackboard + chalk tray & eraser!
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 2.45),
      new THREE.MeshBasicMaterial({ map: this._getMathBoardTex() }),
    );
    board.position.set(1.6, 2.42, -7.84);
    this.root.add(board);
    // Wooden chalk ledge + chalk sticks & felt eraser
    this._box(8.3, 0.08, 0.14, 1.6, 1.18, -7.78, woodSlat, false);
    this._box(0.16, 0.05, 0.07, 0.8, 1.24, -7.76, new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 }), false);
    this._box(0.10, 0.025, 0.025, 1.15, 1.23, -7.76, new THREE.MeshBasicMaterial({ color: '#f8fafc' }), false);
    this._box(0.10, 0.025, 0.025, 1.32, 1.23, -7.76, new THREE.MeshBasicMaterial({ color: '#fde047' }), false);

    // Illuminated Pull-Down Projection Screen beside blackboard + Wall Clock + Ceiling Acoustic Baffles!
    const projScr = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.15),
      new THREE.MeshBasicMaterial({ map: this._getSlideTex() }),
    );
    projScr.position.set(7.7, 2.65, -7.72);
    this.root.add(projScr);
    this._box(3.55, 0.12, 0.14, 7.7, 3.76, -7.74, darkMat, false);
    const clkBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 24), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 }));
    clkBody.rotation.x = Math.PI / 2;
    clkBody.position.set(-3.4, 3.65, -7.88);
    const clkFace = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), new THREE.MeshBasicMaterial({ map: this._getClockFaceTex() }));
    clkFace.position.set(-3.4, 3.65, -7.85);
    this.root.add(clkBody, clkFace);
    for (let bz = -5.5; bz <= 4.5; bz += 2.5) {
      this._box(13.5, 0.16, 0.18, 2.6, 4.78, bz, woodSlat, false);
    }

    // Raised wooden teacher platform (walkable interior deck!), lectern, ceiling projector & lecturer NPC!
    this._box(12.2, 0.24, 2.6, 2.5, 0.12, -6.5, woodSlat, false);
    this.physics.addInteriorDeck(2.5, -6.5, 6.1, 1.3, 0.24);
    this._box(1.25, 1.08, 0.8, 0.7, 0.78, -6.0, darkMat, true);
    this._box(0.48, 0.18, 0.42, 2.5, 4.35, -3.0, new THREE.MeshStandardMaterial({ color: '#e2e8f0' }), false);
    const teacher=this._spawnInteriorNpc({ x: 1.7, y: 0.24, z: -6.15, yaw: Math.PI, variant: 'male', topTint: '#334155', bottomTint: '#0f172a', state: 'Idle' });

    if(teacher)this.interiorAnimators.push((dt,time)=>{
      const hour=this.hour??10;
      const lecture=inLesson(hour);
      const phase=time%24;
      const dest=lecture?(phase<8?1.8:phase<17?3.7:2.6):1.8;
      const pos=teacher.root.position;
      const old=pos.x;
      pos.x=THREE.MathUtils.damp(pos.x,Math.max(1.76,dest),.82,dt);
      const moving=dt>0&&Math.abs(pos.x-old)>.14*dt;
      const yaw=moving ? -Math.sign(pos.x-old)*Math.PI/2 : lecture&&phase>16?0:Math.PI;
      const delta=yaw-teacher.root.rotation.y;
      teacher.root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-4*dt));

      teacher.setState(moving?'Walk':'Idle',.25,moving ? Math.min(1,Math.abs(pos.x-old)/(dt*1.5)) : 1);
      const b=teacher.bones;
      if(lecture&&!moving&&b.rArm&&b.rForeArm){
        const gesture=THREE.MathUtils.smoothstep(Math.sin(time*1.54),-.75,.83);
        b.rArm.rotation.x-=.43*gesture;
        b.rForeArm.rotation.x-=.34*gesture;
        if(b.head)b.head.rotation.y+=.24*Math.sin(time*.71);
      }
    });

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

    // 5 Seated Attentive Students scattered naturally across lecture rows (clear of spawn [-2.6, 4.4]!)
    for(let row=0;row<5;row++) for(const block of [-1.2,5.4]) {
      for(const dx of [-1.8,-.9,0,.9,1.8]) this.seats.push({
        x:block+dx,y:0,z:-3.4+row*2.15+.58,yaw:0,indoor:true,name:'听课座位'
      });
    }
    const classSeats = [
      { x: -1.2, z: -3.4 + 0.58, variant: 'female', topTint: '#fbcfe8', bottomTint: '#334155' },
      { x: 4.5, z: -3.4 + 0.58, variant: 'male', topTint: '#93c5fd', bottomTint: '#1e293b' },
      { x: 6.3, z: -1.25 + 0.58, variant: 'female', topTint: '#fde68a', bottomTint: '#475569' },
      { x: -0.3, z: 0.9 + 0.58, variant: 'male', topTint: '#cbd5e1', bottomTint: '#1e293b' },
      { x: 5.4, z: 3.05 + 0.58, variant: 'female', topTint: '#e0f2fe', bottomTint: '#334155' },
    ];
    for (const [i,st] of classSeats.entries()) {
      const student=this._spawnInteriorNpc({ x: st.x, z: st.z, yaw: 0, variant: st.variant, topTint: st.topTint, bottomTint: st.bottomTint, state: 'Sit', lookDown: false });
      if(!student?.bones.head)continue;
      let attention=0,tilt=0;
      this.interiorAnimators.push((dt,time)=>{
        const phase=time+i*3.71,lecture=inLesson(this.hour??10.2);
        const takingNotes=lecture&&Math.sin(.49*phase)>.58;
        const focus=lecture?Math.atan2(st.x-(teacher?.root.position.x??2),st.z+6.15):.47*Math.sin(phase*.58);
        attention=THREE.MathUtils.damp(attention,takingNotes?0:THREE.MathUtils.clamp(focus,-.55,.55),5,dt);
        tilt=THREE.MathUtils.damp(tilt,takingNotes ? .25:lecture?-.065:.06,4,dt);
        student.bones.head.rotation.y+=attention;
        student.bones.head.rotation.x+=tilt;
      });
    }

    // Sunny east windows showing campus treetops & blue sky + soft slanting sunbeams & sunlit floor patches
    for (let z = -5; z <= 5; z += 3.3) {
      this._addWindowWithView(2.4, 2.5, 10.88, 2.35, z, -Math.PI / 2);
      this._addSunbeam(8.2, 2.0, z, 2.2, 5.6, -Math.PI / 2);
      this._addWindowSunPatch(8.1, z, 3.6, 2.4, 0);
    }
    this._addPottedPlant(9.5, -6.5, 1.15);
    const clsAo = [[0.7, -6.0, 1.9, 1.4]];
    for (let r = 0; r < 5; r++) {
      for (const blockX of [-1.2, 5.4]) clsAo.push([blockX, -3.4 + r * 2.15 + 0.25, 5.4, 1.45]);
    }
    this._addFurnitureContactAO(clsAo);
  }

  _buildCanteen() {
    const v33 = this.textures.v33 ?? {};
    const flPbr = clonePbrSet(v33.terrazzo || this.textures.marblePbr, 7, 5.5);
    const floorMat = new THREE.MeshStandardMaterial({ map: flPbr.map, normalMap: flPbr.normalMap, roughness: 0.25, envMapIntensity: 1.1 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#f8f5f0', roughness: 0.78 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.9 });
    const steel = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.68, roughness: 0.28, envMapIntensity: 1.3 });
    const sneezeGlass = new THREE.MeshStandardMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.35, roughness: 0.08 });
    const tableTop = new THREE.MeshStandardMaterial({ color: '#fafaf9', roughness: 0.28 });
    const warmSeat = ['#c2410c', '#d97706', '#0f766e', '#1d4ed8'];

    this._addRoomShell(26, 5.4, 20, floorMat, wallMat, ceilMat);
    this._addExitDoor(0, 9.8, Math.PI);
    this._directory('洗手池    →    餐盘回收',9.92,2.86,8.55,3.26,Math.PI);
    for(const x of [8.57,11.27])this._box(.024,2.36,.024,x,4.22,8.55,steel);
    for(const z of [.76,1.5,2.24]){
      this._box(.45,.024,.54,12.48,.89,z,tableTop);
      this._box(.05,.36,.05,12.76,1.06,z,steel);
      this._box(.23,.048,.052,12.67,1.23,z,steel);
    }

    // Glossy stainless-steel serving counter + hot-food steam trays + glass sneeze guard + v34 Nano Banana illuminated food-stall header!
    this._box(23.5, 1.05, 1.4, 0, 0.525, -7.8, steel, true);
    this._box(23.2, 0.55, 0.06, 0, 1.35, -7.15, sneezeGlass, false);
    const stallMenuTex = (v33.canteenMenu && !v33.canteenMenu.isDataTexture) ? (() => {
      const t = v33.canteenMenu.clone();
      t.needsUpdate = true;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.repeat.set(5, 1);
      return t;
    })() : null;
    const stallHeaderMat = stallMenuTex
      ? new THREE.MeshStandardMaterial({
          map: stallMenuTex, emissive: '#fff4dc', emissiveMap: stallMenuTex, emissiveIntensity: 0.34, roughness: 0.42,
        })
      : new THREE.MeshStandardMaterial({ color: '#8f2c26', roughness: 0.65 });
    this._box(23.5, 1.45, 0.32, 0, 4.42, -7.2, stallHeaderMat, false);

    // Stainless hot-food steam trays (保温菜盆) filled with colorful Chinese university dishes!
    const dishColors = ['#b91c1c', '#15803d', '#eab308', '#c2410c', '#f5f5f4', '#92400e', '#16a34a', '#dc2626', '#facc15', '#d97706'];
    for (let i = 0; i < 10; i++) {
      const tx = -9.9 + i * 2.2;
      this._box(1.55, 0.14, 0.72, tx, 1.08, -7.75, steel, false);
      this._box(1.38, 0.08, 0.58, tx, 1.14, -7.75, new THREE.MeshStandardMaterial({ color: dishColors[i % dishColors.length], roughness: 0.52 }), false);
    }

    // 1-DC Animated Rising Warm Steam Wisps clearly floating above hot-food stalls!
    const steamMat = new THREE.MeshBasicMaterial({
      map: this._getSteamWispTex(), color: '#ffffff', transparent: true, opacity: 0.56, depthWrite: false, side: THREE.DoubleSide,
    });
    const steamCount = 28;
    const steamInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.95), steamMat, steamCount);
    const steamData = Array.from({ length: steamCount }, (_, i) => ({
      x: -9.5 + (i % 10) * 2.1 + ((i % 3) - 1) * 0.22,
      z: -7.65 + ((i % 2) - 0.5) * 0.16,
      phase: (i * 0.37) % 1,
      speed: 0.28 + (i % 4) * 0.05,
    }));
    const sDum = new THREE.Object3D();
    this.root.add(steamInst);
    this.interiorAnimators.push((_dt, elapsed) => {
      for (let i = 0; i < steamCount; i++) {
        const sd = steamData[i];
        const t = (elapsed * sd.speed + sd.phase) % 1;
        const sc = (0.55 + t * 0.95) * Math.sin(t * Math.PI);
        sDum.position.set(sd.x + Math.sin(elapsed * 1.4 + i) * 0.14, 1.32 + t * 1.25, sd.z);
        sDum.rotation.set(0, 0, elapsed * 0.32 + i);
        sDum.scale.set(sc, sc, 1);
        sDum.updateMatrix();
        steamInst.setMatrixAt(i, sDum.matrix);
      }
      steamInst.instanceMatrix.needsUpdate = true;
    });

    // 每个档口独立的托盘叠和台式刷卡器。菜单和价格为模拟内容。
    for(let i=-2;i<=2;i++){
      const x=4.55*i;
      for(let j=0;j<5;j++)
        this._box(.43,.023,.29,x+.94,1.0615+.024*j,-7.43,j%2?steel:tableTop);
      this._box(.22,.026,.22,x-.84,1.063,-7.36,steel);
      this._box(.04,.24,.04,x-.84,1.196,-7.36,steel);
      this._box(.23,.17,.075,x-.84,1.34,-7.36,steel);
      this._box(.184,.108,.012,x-.84,1.35,-7.316,wallMat);
    }
    // 档口菜单灯箱
    const menus = ['瓦罐汤 ¥6 · 南昌拌粉 ¥5', '自选快餐 · 两荤一素 ¥12', '手工水饺 · 风味面食 ¥9', '铁板鸡排饭 · 麻辣烫 ¥14', '鲜果茶饮 · 糕点 ¥6'];
    menus.forEach((m, idx) => {
      const mx = -9.2 + idx * 4.6;
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(4.1, 0.85),
        new THREE.MeshBasicMaterial({ map: makeSignTexture(m, { bg: '#7f1d1d', fg: '#fef3c7', border: '#f59e0b', w: 512, h: 112, fontSize: 32, shadow: false }) }),
      );
      sign.position.set(mx, 3.15, -7.02);
      this.root.add(sign);
    });

    // Utensil / Chopstick Dispenser Station (餐具自取) & Right-Wall Stainless Hand-Washing Sink (洗手池)
    this._box(1.1, 1.25, 0.65, -10.8, 0.625, -4.6, steel, true);
    const utSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.32),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('餐具自取', { bg: '#1e3a8a', fg: '#ffffff', w: 256, h: 80, fontSize: 32, shadow: false }) }),
    );
    utSign.position.set(-10.8, 1.45, -4.25);
    this.root.add(utSign);
    this._box(0.65, 0.88, 2.8, 12.55, 0.44, 1.5, steel, true);
    this._box(0.06, 0.9, 2.6, 12.88, 1.55, 1.5, new THREE.MeshStandardMaterial({ color: '#e0f2fe', metalness: 0.85, roughness: 0.08 }), false);

    this._box(2.1,.95,.78,10,.475,8.51,steel,true);
    this._box(1.82,.056,.55,10,.978,8.51,steel,false);
    const recycle=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.42),new THREE.MeshBasicMaterial({
      map:makeSignTexture('餐盘回收',{bg:'#234747',fg:'#fcf6de',w:384,h:96,fontSize:48})
    }));
    recycle.position.set(10,.59,8.1);recycle.rotation.y=Math.PI;this.root.add(recycle);
    // 2 Canteen Staff behind serving line + 4 Seated Dining Students!
    this._spawnInteriorNpc({ x: -4.2, z: -8.95, yaw: Math.PI, variant: 'female', topTint: '#f8fafc', bottomTint: '#334155', state: 'Idle' });
    this._spawnInteriorNpc({ x: 4.4, z: -8.95, yaw: Math.PI, variant: 'male', topTint: '#f8fafc', bottomTint: '#1e293b', state: 'Idle' });

    // Crisp clean melamine campus cafeteria tables (zero drooping tablecloths!) + ceramic bowls & CC0 chairs!
    const bowlMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.22 });
    const trayOrange = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.42 });
    const trayBlue = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.42 });
    const chrs = [];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const tx = -8.4 + col * 5.6, tz = -3.2 + row * 4.0;
        this._box(2.35, 0.06, 1.02, tx, 0.75, tz, tableTop, true);
        this._box(0.08, 0.72, 0.82, tx - 0.94, 0.36, tz, steel, false);
        this._box(0.08, 0.72, 0.82, tx + 0.94, 0.36, tz, steel, false);
        if ((row === 0 && col < 2) || (row === 1 && col >= 2)) {
          if(col%2===0){
          this._box(0.42, 0.025, 0.30, tx - 0.44, 0.79, tz + 0.18, trayOrange, false);
          const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.06, 10), bowlMat);
          b1.position.set(tx - 0.50, 0.83, tz + 0.18); this.root.add(b1);
          } else {
          this._box(0.42, 0.025, 0.30, tx + 0.46, 0.79, tz - 0.18, trayBlue, false);
          const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.06, 10), bowlMat);
          b2.position.set(tx + 0.50, 0.83, tz - 0.18); this.root.add(b2);
          }
        }
        for (const ox of [-0.62, 0.62]) {
          for(const side of [-1,1]) this.seats.push({indoor:true,x:tx+ox,y:0,z:tz+side*.78,yaw:side<0?Math.PI:0,name:'餐桌座位'});
          if (this.propLib?.has('school_chair')) {
            chrs.push({ x: tx + ox, y: 0, z: tz - 0.78, rotY: 0, scale: 0.98 });
            chrs.push({ x: tx + ox, y: 0, z: tz + 0.78, rotY: Math.PI, scale: 0.98 });
          } else {
            const sMat = new THREE.MeshStandardMaterial({ color: warmSeat[(row + col) % warmSeat.length], roughness: 0.45 });
            this._box(0.45, 0.42, 0.36, tx + ox, 0.21, tz - 0.78, sMat, false);
            this._box(0.45, 0.42, 0.36, tx + ox, 0.21, tz + 0.78, sMat, false);
          }
        }
      }
    }
    if (chrs.length) this.root.add(this.propLib.createInstanced('school_chair', chrs));
    const diners = [
      { x: -8.4 - 0.62, z: -3.2 + 0.78, yaw: 0, variant: 'female', topTint: '#fde68a', bottomTint: '#334155' },
      { x: -2.8 + 0.62, z: -3.2 - 0.78, yaw: Math.PI, variant: 'male', topTint: '#93c5fd', bottomTint: '#1e293b' },
      { x: 2.8 - 0.62, z: 0.8 + 0.78, yaw: 0, variant: 'female', topTint: '#fbcfe8', bottomTint: '#475569' },
      { x: 8.4 + 0.62, z: 0.8 - 0.78, yaw: Math.PI, variant: 'male', topTint: '#cbd5e1', bottomTint: '#334155' },
    ];
    for (const d of diners) {
      const diner=this._spawnInteriorNpc({ x: d.x, z: d.z, yaw: d.yaw, variant: d.variant, topTint: d.topTint, bottomTint: d.bottomTint, state: 'Sit', lookDown: true });
      if(diner){
        const point=new THREE.Vector3(d.x,.81,d.z-.59*Math.cos(d.yaw));
        this.interiorAnimators.push(()=>{
          const t=(diner.mixer.time+diner.gesturePhase)%6.2;
          carryPose(diner,point,'tray',true,t<1.8?t:0);
        });
      }
    }
    this._addPottedPlant(-11.2, 7.6, 1.3);
    this._addPottedPlant(11.2, 7.6, 1.3);
    const canAo = [[0, -7.8, 24.2, 2.3], [-10.8, -4.6, 1.7, 1.2]];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) canAo.push([-8.4 + col * 5.6, -3.2 + row * 4.0, 3.0, 2.3]);
    }
    this._addFurnitureContactAO(canAo);
  }

  _buildGym() {
    const v33 = this.textures.v33 ?? {};
    const wPbr = clonePbrSet(this.textures.woodDeck, 12, 8);
    // High-gloss varnished arena maple hardwood catching ceiling skylight reflections!
    const floorMat = new THREE.MeshStandardMaterial({ map: wPbr.map, normalMap: wPbr.normalMap, roughnessMap: wPbr.roughnessMap, color: '#dfba89', roughness: 0.16, metalness: 0.06, envMapIntensity: 1.55 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#e5e9ef', roughness: 0.8 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#2b3648', roughness: 0.85 });
    const bleacherMat = new THREE.MeshStandardMaterial({ color: '#1e40af', roughness: 0.55 });
    const trussMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.68, roughness: 0.32 });

    this._addRoomShell(36, 11, 24, floorMat, wallMat, ceilMat);
    this._addExitDoor(0, 11.8, Math.PI);

    const court = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 14.5),
      new THREE.MeshStandardMaterial({ map: this.textures.basketball, roughness: 0.16, metalness: 0.05, envMapIntensity: 1.55 }),
    );
    court.rotation.x = -Math.PI / 2; court.rotation.z = Math.PI / 2;
    court.position.y = 0.02; court.receiveShadow = true;
    this.root.add(court);

    const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.55, roughness: 0.35 });
    const boardMat = new THREE.MeshStandardMaterial({ color: '#f0f9ff', transparent: true, opacity: 0.6, roughness: 0.06, metalness: 0.2 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.35, metalness: 0.4 });
    const netMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', wireframe: true, roughness: 0.7 });
    for (const sx of [-1, 1]) {
      this._box(0.28, 3.4, 0.28, sx * 14.2, 1.7, 0, poleMat, true);
      this._box(1.5, 0.2, 0.2, sx * 13.4, 3.3, 0, poleMat, false);
      this._box(0.08, 1.15, 1.85, sx * 12.6, 3.45, 0, boardMat, false);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 8, 18), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(sx * 12.25, 3.05, 0);
      const net = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.42, 10, 2, true), netMat);
      net.position.set(sx * 12.25, 2.83, 0);
      this.root.add(rim, net);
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
    this.practiceScore=0;
    this.recordBasket=()=>{
      const previous=score.material.map;
      score.material.map=makeSignTexture('投篮练习   '+this.practiceScore+' 球',{
        bg:'#090d16',fg:'#facc15',border:'#ef4444',w:640,h:224,fontSize:54,sub:'南昌大学前湖校区综合体育馆'
      });
      previous.dispose();
    };
    this.recordBasket();

    // Hanging NCU Championship Banners suspended cleanly via steel cables from ceiling trusses!
    const cableMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.8, roughness: 0.3 });
    const banners = [
      { txt: 'CUBA 江西冠军', bg: '#7f1d1d', x: -10.5 },
      { txt: '前湖杯男篮冠军', bg: '#1e3a8a', x: -3.5 },
      { txt: '江西高校排球赛', bg: '#0f766e', x: 3.5 },
      { txt: '格物致新 · 强体', bg: '#7f1d1d', x: 10.5 },
    ];
    for (const b of banners) {
      const bm = new THREE.Mesh(
        new THREE.PlaneGeometry(1.75, 2.55),
        new THREE.MeshBasicMaterial({ map: makeSignTexture(b.txt, { bg: b.bg, fg: '#fde68a', border: '#f59e0b', w: 256, h: 384, fontSize: 32, sub: 'NANCHANG UNIV', shadow: false }), side: THREE.DoubleSide }),
      );
      bm.position.set(b.x, 7.45, -5.6);
      this.root.add(bm);
      // Top steel cross-bar + twin vertical steel suspension wires up to truss at y=10.2!
      this._box(1.9, 0.06, 0.06, b.x, 8.75, -5.6, cableMat, false);
      this._box(0.03, 1.5, 0.03, b.x - 0.78, 9.5, -5.6, cableMat, false);
      this._box(0.03, 1.5, 0.03, b.x + 0.78, 9.5, -5.6, cableMat, false);
    }

    // Open-Frame Tubular Steel Basketball Rack holding 6 seam-textured basketballs + Legged Courtside Team Bench!
    const ballMat = new THREE.MeshStandardMaterial({ map: this._getBasketballTex(), roughness: 0.56 });
    const ballGeo = new THREE.SphereGeometry(0.145, 14, 12);
    const rx = -10.2, rz = 8.6;
    for (const dx of [-0.82, 0.82]) for (const dz of [-0.22, 0.22]) {
      this._box(0.045, 1.02, 0.045, rx + dx, 0.51, rz + dz, poleMat, false);
    }
    for (const ry of [0.36, 0.84]) for (const dz of [-0.16, 0.16]) {
      this._box(1.68, 0.04, 0.04, rx, ry, rz + dz, poleMat, false);
    }
    this.physics.addBox(rx, 0.52, rz, 0.86, 0.52, 0.28, 0, 'interior');
    for (let bi = 0; bi < 6; bi++) {
      const bMesh = new THREE.Mesh(ballGeo, ballMat);
      bMesh.position.set(rx - 0.52 + (bi % 3) * 0.52, bi < 3 ? 0.50 : 0.98, rz);
      bMesh.rotation.set(bi * 0.7, bi * 1.1, 0);
      this.root.add(bMesh);
    }
    // Slatted wooden courtside bench with steel legs & backrest
    const benchWood = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.45 });
    this._box(4.8, 0.06, 0.48, 8.2, 0.45, 8.85, benchWood, true);
    this._box(4.8, 0.36, 0.06, 8.2, 0.74, 9.08, benchWood, false);
    for (const lx of [6.1, 8.2, 10.3]) {
      this._box(0.08, 0.44, 0.42, lx, 0.22, 8.85, poleMat, false);
    }

    for(const x of [6.45,7.3,9.1,9.95]) this.seats.push({x,y:.03,z:8.82,yaw:0,indoor:true,name:'场边长椅'});
    // 3 Sporty Campus Students on court & cleanly seated on courtside bench!
    this._spawnInteriorNpc({ x: -3.8, z: -0.8, yaw: -1.1, variant: 'male', topTint: '#dc2626', bottomTint: '#0f172a', state: 'Idle' });
    this._spawnInteriorNpc({ x: -1.8, z: -1.4, yaw: 1.8, variant: 'male', topTint: '#f8fafc', bottomTint: '#1e3a8a', state: 'Idle' });
    this._spawnInteriorNpc({ x: 8.2, y: .03, z: 8.82, yaw: 0, variant: 'female', topTint: '#fde68a', bottomTint: '#334155', state: 'Sit' });

    for (let x = -14; x <= 14; x += 5.6) this._box(0.35, 0.55, 24, x, 10.2, 0, trussMat, false);
    // v34 Nano Banana warm oak acoustic timber-slat paneling along lower arena side walls + floor contact AO!
    if (v33.acousticWood && !v33.acousticWood.map.isDataTexture) {
      const gymSlatPbr = clonePbrSet(v33.acousticWood, 8, 1.5);
      const gymSlatMat = new THREE.MeshStandardMaterial({
        map: gymSlatPbr.map, normalMap: gymSlatPbr.normalMap, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.58,
      });
      this._box(0.10, 3.6, 21.5, -17.92, 1.96, 0, gymSlatMat, false);
      this._box(0.10, 3.6, 21.5, 17.92, 1.96, 0, gymSlatMat, false);
    }
    this._addFurnitureContactAO([
      [-10.2, 8.6, 2.3, 1.1],
      [8.2, 8.85, 5.4, 1.2],
      [-14.2, 0, 1.2, 1.2],
      [14.2, 0, 1.2, 1.2],
    ]);
  }

  _buildDorm() {
    const v33 = this.textures.v33 ?? {};
    const flPbr = clonePbrSet(v33.terrazzo || this.textures.marblePbr, 6, 3);
    const floorMat = new THREE.MeshStandardMaterial({ map: flPbr.map, normalMap: flPbr.normalMap, roughness: 0.28, envMapIntensity: 1.05 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#f3f0ea', roughness: 0.82 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 });
    const wood = new THREE.MeshStandardMaterial({ map: this.textures.woodFloor, color: '#8f5a32', roughness: 0.58 });
    const steel = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.72, roughness: 0.28 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.55, roughness: 0.35 });
    const glass = new THREE.MeshStandardMaterial({ color: '#dbeafe', transparent: true, opacity: 0.32, roughness: 0.08 });
    const flapGlass = new THREE.MeshStandardMaterial({ color: '#38bdf8', transparent: true, opacity: 0.42, roughness: 0.12 });

    this._addRoomShell(22, 3.85, 10, floorMat, wallMat, ceilMat);
    this._addExitDoor(-10.8, 2.5, Math.PI / 2);
    this._directory('宿舍值班室    ·    访客登记',-7.2,2.68,-1.9,3.48);
    for(const x of [-8.6,-5.8])this._box(.034,.98,.034,x,3.36,-1.9,steel);
    for(let i=0;i<3;i++)this._box(.34,.016,.24,-6.16,1.088+.016*i,-2.23,i===1?wood:wallMat);

    // Duty office framed window + sleek 0.72m reception counter + LIVE Dorm Auntie standing cleanly BEHIND counter (zero clipping!)
    this._box(4.2, 1.02, 0.72, -7.2, 0.51, -2.32, wood, true);
    this._box(4.36, 0.08, 0.86, -7.2, 1.04, -2.30, new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35 }), false);
    // 值班窗口的登记簿、笔、钥匙格。
    this._box(.48,.018,.31,-7.2,1.089,-2.12,darkMetal);
    for(const side of [-1,1])this._box(.218,.014,.289,-7.2+side*.113,1.105,-2.12,wallMat);
    this._box(.016,.016,.172,-7.02,1.12,-2.12,darkMetal);
    this._box(1.36,.91,.075,-8.35,1.89,-4.74,wood);
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
      this._box(.18,.085,.016,-8.35+i*.24,1.99+j*.273,-4.69,wallMat);
      this._box(.038,.098,.042,-8.35+i*.24,1.89+j*.273,-4.67,steel);
    }
    // Side partition walls enclosing duty office cleanly
    this._box(0.18, 3.85, 2.8, -9.3, 1.925, -3.5, wallMat, true);
    this._box(0.18, 3.85, 2.8, -5.1, 1.925, -3.5, wallMat, true);
    // Framed duty glass pane with dark aluminum frame & open center service pass-through gap!
    this._box(4.2, 0.10, 0.12, -7.2, 2.66, -2.05, darkMetal, false);
    this._box(1.55, 1.56, 0.06, -8.52, 1.84, -2.05, glass, false);
    this._box(1.55, 1.56, 0.06, -5.88, 1.84, -2.05, glass, false);
    this._box(1.10, 0.78, 0.06, -7.2, 2.23, -2.05, glass, false);
    this._box(0.07, 1.58, 0.10, -7.75, 1.84, -2.05, darkMetal, false);
    this._box(0.07, 1.58, 0.10, -6.65, 1.84, -2.05, darkMetal, false);
    this._spawnInteriorNpc({ x: -7.2, z: -3.38, yaw: Math.PI, variant: 'female', topTint: '#b91c1c', bottomTint: '#1e293b', state: 'Idle' });
    const dutySign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.58),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('宿管值班室', { bg: '#7f1d1d', fg: '#fef3c7', border: '#f59e0b', w: 384, h: 96, fontSize: 38, shadow: false }) }),
    );
    dutySign.position.set(-7.2, 3.05, -1.98);
    this.root.add(dutySign);

    // Paired Facial-Recognition Entry Turnstiles (人脸识别门禁) with stainless mounting pole & acrylic wing flaps!
    const faceGreen = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 0.85 });
    for (const gz of [0.85, 4.15]) {
      this._box(1.18, 0.95, 0.24, -8.3, 0.475, gz, steel, true);
      // Stainless neck post connecting pedestal top (y=0.95) directly into scanner terminal (zero floating gap!)
      this._box(0.06, 0.24, 0.06, -8.82, 1.05, gz, steel, false);
      this._box(0.08, 0.26, 0.18, -8.82, 1.24, gz, darkMetal, false);
      this._box(0.02, 0.18, 0.14, -8.87, 1.24, gz, faceGreen, false);
    }
    this._box(0.04, 0.58, 0.85, -8.3, 0.58, 1.42, flapGlass, false);
    this._box(0.04, 0.58, 0.85, -8.3, 0.58, 3.58, flapGlass, false);

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.3),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('公寓公告栏', { bg: '#1e3a8a', fg: '#ffffff', border: '#93c5fd', w: 384, h: 200, fontSize: 38, sub: '文明宿舍评比 · 水电通知 · 晚归登记', shadow: false }) }),
    );
    board.position.set(-2.2, 2.0, -4.92);
    this.root.add(board);

    // Campus Stainless Hot-Water Dispenser (直饮水机) with glowing red/blue water indicator LEDs!
    this._box(0.62, 1.42, 0.56, -4.4, 0.71, -4.5, steel, true);
    this._box(0.46, 0.28, 0.08, -4.4, 0.96, -4.2, darkMetal, false);
    this._box(0.08, 0.05, 0.04, -4.52, 1.22, -4.21, new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.9 }), false);
    this._box(0.08, 0.05, 0.04, -4.28, 1.22, -4.21, new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 0.9 }), false);
    this._addPottedPlant(-9.4, -3.8, 1.0);

    // Open 3-Tier Steel Parcel Pickup Rack (快递暂存架) loaded with taped cardboard packages & white shipping labels!
    const parcelMat = new THREE.MeshStandardMaterial({ color: '#c49a6c', roughness: 0.88 });
    const labelMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 });
    const px0 = -3.2, pz0 = 4.42;
    for (const dx of [-1.06, 1.06]) for (const dz of [-0.25, 0.25]) {
      this._box(0.05, 1.56, 0.05, px0 + dx, 0.78, pz0 + dz, steel, false);
    }
    for (const sy of [0.22, 0.78, 1.34]) {
      this._box(2.16, 0.04, 0.54, px0, sy, pz0, steel, false);
    }
    this.physics.addBox(px0, 0.78, pz0, 1.1, 0.78, 0.30, 0, 'interior');
    for (const [ox, sy, bw, bh, bd] of [
      [-0.65, 0.24, 0.42, 0.32, 0.36], [0.05, 0.24, 0.48, 0.28, 0.34], [0.68, 0.24, 0.36, 0.34, 0.32],
      [-0.48, 0.80, 0.44, 0.30, 0.34], [0.28, 0.80, 0.38, 0.26, 0.32],
      [-0.18, 1.36, 0.36, 0.24, 0.30], [0.46, 1.36, 0.42, 0.26, 0.34],
    ]) {
      this._box(bw, bh, bd, px0 + ox, sy + bh * 0.5, pz0, parcelMat, false);
      this._box(bw * 0.42, 0.01, bd * 0.36, px0 + ox, sy + bh + 0.008, pz0 - 0.04, labelMat, false);
    }

    // Resident student chatting in corridor
    this._spawnInteriorNpc({ x: 2.2, z: -0.7, yaw: 1.55, variant: 'male', topTint: '#93c5fd', bottomTint: '#334155', state: 'Idle', propMode: 'phone_walk', lookDown: true });

    const doorMat = (v33.dormDoor && !v33.dormDoor.map.isDataTexture)
      ? new THREE.MeshStandardMaterial({
          map: v33.dormDoor.map,
          normalMap: v33.dormDoor.normalMap,
          normalScale: new THREE.Vector2(1.1, 1.1),
          roughness: 0.52,
        })
      : wood;
    const doorNums = ['101', '102', '103', '104', '105', '106'];
    for (let i = 0; i < 6; i++) {
      const dx = -0.2 + i * 2.05;
      const side = i % 2 === 0 ? -4.92 : 4.92;
      this._box(1.05, 2.2, 0.10, dx, 1.1, side, doorMat, false);
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.22),
        new THREE.MeshBasicMaterial({ map: makeSignTexture(i===4?'样板间':i===3?'洗衣房':doorNums[i], { bg: '#0f172a', fg: '#fde68a', border: '#d97706', w: 128, h: 64, fontSize: 32, shadow: false }) }),
      );
      plate.position.set(dx, 2.38, side + (side < 0 ? 0.08 : -0.08));
      if (side > 0) plate.rotation.y = Math.PI;
      this.root.add(plate);
    }

    this._addWindowWithView(3.6, 2.3, 10.88, 1.9, 0, -Math.PI / 2);
    this._addSunbeam(8.5, 1.7, 0, 3.2, 5.2, -Math.PI / 2);
    this._addWindowSunPatch(8.2, 0, 4.2, 3.4, 0);
    this._addFurnitureContactAO([
      [-7.2, -2.32, 4.8, 1.4],
      [-8.3, 0.85, 1.7, 0.8],
      [-8.3, 4.15, 1.7, 0.8],
      [-4.4, -4.5, 1.2, 1.1],
      [-3.2, 4.42, 2.7, 1.1],
    ]);
  }
}
