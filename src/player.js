import {dressPlayer} from './playerStyle.js';
import {packAllowance} from './rainGear.js';
import { fitFeet } from './footing.js';
import {studyDesk} from './study.js';
import { playerArms, activityPose, shuttleStepPose, vehiclePose } from './motion.js';
import * as THREE from 'three';

/**
 * GTA 5-Inspired Dual-Perspective Player Controller:
 * - Default: GTA 3rd-person over-the-shoulder camera framing a rigged 3D protagonist
 *   with smooth Idle / Walk / Run Mixamo skeletal animations and automatic wall pullback
 * - Press V (or HUD pill) to switch seamlessly between GTA 3rd-Person and 1st-Person!
 * - Seamless driving handoff: hides character & yields camera to VehicleSystem while preserving
 *   free mouse-move orbit + single-click 360° Pointer Lock
 */
export class PlayerController {
  constructor(scene, camera, domElement, physics) {
    this.scene = scene;
    this.camera = camera;
    this.dom = domElement;
    this.physics = physics;

    this.mode = 'third'; // 'third' (GTA over-the-shoulder) | 'first'
    this.photoMode = false;
    this.driving = false;
    this.ridingShuttle = null;
    this.shuttleTransfer = null;
    this.shuttleAccessSide = 1;
    this.sittingBench = null;
    this.autoTour = null;
    this.pos = new THREE.Vector3(191, 2.5, -64);
    this.yaw = 0.55;
    this.pitch = -0.08;
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    this.avatarYaw = this.yaw;
    this.velX = 0;
    this.velZ = 0;
    this.velY = 0;
    this.grounded = true;
    this.walkPhase = 0;
    this.bobBlend = 0;
    this.speedMult = 1.0;
    this.sensitivity = 1.0;

    this.avatar = null;
    this.camDistSmooth = 3.35;
    this.jumpTakeoffTimer = 0;
    this.jumpApexTimer = 0;
    this.landTimer = 0;
    this.landDip = 0;
    this.smoothFootY = null;
    this.wasGrounded = true;
    this.sprinting = false;
    this.avatarBank = 0;
    this.avatarLean = 0;
    this.sampleGround=(x,z)=>physics.isInterior ? physics.getInteriorFloorY(x,z) : physics.terrain.getWalkHeight(x,z);
    this.idleTurning = false;
    this.lookHeadYaw = 0;
    this._tmpVecA = new THREE.Vector3();
    this._tmpVecB = new THREE.Vector3();
    this._tmpQuat = new THREE.Quaternion();

    this._axisY = new THREE.Vector3(0, 1, 0);
    this.onJump = null;
    this.onLand = null;
    this.characters = null;

    this.keys = new Set();
    this.joy = { x: 0, y: 0 };
    this.mobileSprint = false;
    this.jumpQueued = false;

    this._bindDesktopEvents();
    this._bindMobileEvents();
  }

  attachAvatar(avatarInstance) {
    if (!avatarInstance) return;
    this.avatar = avatarInstance;
    dressPlayer(this.avatar);
    this.avatar.root.position.copy(this.pos);
    this.avatar.root.rotation.y = this.avatarYaw;
    this.scene.add(this.avatar.root);
  }

  toggleMode() {
    this.mode = this.mode === 'third' ? 'first' : 'third';
    this._syncAvatarVisibility();
    return this.mode;
  }

  setDriving(flag) {
    this.driving = Boolean(flag);
    this.velX = 0;
    this.velZ = 0;
    this.velY = 0;
    this._syncAvatarVisibility();
  }

  boardShuttle(shuttle, {walkUp = false} = {}) {
    if (!shuttle || this.physics.isInterior || this.shuttleTransfer || this.autoTour) return false;
    if (walkUp) {
      const local = shuttle.group.worldToLocal(this.pos.clone());
      if (Math.hypot(local.x,local.z) > 13) return false;
      const side = local.x >= 0 ? 1 : -1;
      shuttle.accessHold = true;
      this.shuttleTransfer = {shuttle, side, boarding: true, elapsed: 0, walking: true, stepped: false};
      this.sittingBench = null;
      this.velX = this.velY = this.velZ = 0;
      this.physics.teleport(this.pos.x, this.pos.y, this.pos.z);
      return true;
    }
    this.sittingBench = null;
    this.ridingShuttle = shuttle;
    this.velX = 0; this.velZ = 0; this.velY = 0;
    const pose = shuttle.getSeatPose();
    this.pos.set(pose.x, pose.y, pose.z);
    this.avatarYaw = pose.yaw;
    this.yaw = this.targetYaw = pose.yaw + (this.mode === 'third' ? .48 : 0);
    this.pitch = this.targetPitch = -.05;
    this.avatar?.setState('Sit', 0, 1, true);
    this._syncAvatarVisibility();
    return true;
  }

  exitShuttle() {
    if (!this.ridingShuttle || this.shuttleTransfer) return false;
    const shuttle = this.ridingShuttle;
    shuttle.accessHold = true;
    this.shuttleTransfer = {
      shuttle, side: this.shuttleAccessSide, boarding: false, elapsed: 0, walking: false, stepped: false,
    };
    return true;
  }

  cancelShuttleTransfer() {
    if (this.shuttleTransfer) this.shuttleTransfer.shuttle.accessHold = false;
    this.shuttleTransfer = null;
  }

  updateShuttleTransfer(dt) {
    const transfer = this.shuttleTransfer;
    const {shuttle, boarding} = transfer;
    const frame = shuttle.group;
    const groundAt = this.physics.terrain;
    // Choose an open, walkable landing before moving the passenger off the vehicle.
    if (!boarding && !transfer.stepped) {
      if (!shuttle.stationary) return false;
      const findLanding = side => {
        const beside = frame.localToWorld(this._tmpVecA.set(side*1.08,0,.20));
        const landing = frame.localToWorld(this._tmpVecB.set(side*1.62,0,.20));
        const y = groundAt.getWalkHeight(landing.x,landing.z);
        if (Math.abs(y-frame.position.y) > .44) return false;
        const dx=landing.x-beside.x, dz=landing.z-beside.z;
        const length=Math.hypot(dx,dz);
        return this.physics.raycastCamera(beside.x,y+.65,beside.z,dx/length,0,dz/length,length+.24) >= length+.14;
      };
      if (!findLanding(transfer.side)) transfer.side *= -1;
      if (!findLanding(transfer.side)) {
        this.cancelShuttleTransfer();
        return false;
      }
    }
    const path = [
      [transfer.side * 1.62, 0, .20],
      [transfer.side * .99, .33, .20],
      [transfer.side * .61, .43, .19],
      [.34, shuttle.riderSeat.origin.position.y, shuttle.riderSeat.origin.position.z],
    ];
    const entry = frame.localToWorld(this._tmpVecA.set(...path[0]));
    entry.y = groundAt.getWalkHeight(entry.x,entry.z);
    const entryX = entry.x, entryY = entry.y, entryZ = entry.z;
    transfer.elapsed += dt;
    if (transfer.walking) {
      const dx = entryX - this.pos.x, dz = entryZ - this.pos.z;
      const distance = Math.hypot(dx,dz);
      if (shuttle.stationary && distance < .19) {
        transfer.walking = false;
        transfer.elapsed = 0;
      } else {
        const step = Math.min(1, 2.0*dt/Math.max(distance,.001));
        const next = this.physics.movePlayer(dx*step,-.045,dz*step);
        this.pos.set(next.x,next.y,next.z);
        this.avatarYaw = Math.atan2(-dx,-dz);
        this.drawShuttleTransfer(dt, distance > .22 ? 'Walk' : 'Idle', this.avatarYaw, 1.62);
        if (transfer.elapsed > 7.5) {
          this.cancelShuttleTransfer();
          this._syncAvatarVisibility();
        }
        return true;
      }
    }
    transfer.stepped = true;
    const t = THREE.MathUtils.clamp(transfer.elapsed / 1.65,0,1);
    const u = boarding ? t : 1-t;
    const segment = Math.min(2,Math.floor(u*3));
    const mix = THREE.MathUtils.smoothstep(u*3-segment,0,1);
    const a = path[segment], b = path[segment+1];
    const point = frame.localToWorld(this._tmpVecB.set(
      THREE.MathUtils.lerp(a[0],b[0],mix),
      THREE.MathUtils.lerp(a[1],b[1],mix),
      THREE.MathUtils.lerp(a[2],b[2],mix),
    ));
    this.pos.copy(point);
    if (segment === 0) this.pos.y = THREE.MathUtils.lerp(entryY,frame.position.y+.33,mix);
    const forwardYaw = frame.rotation.y + Math.PI;
    const facing = frame.rotation.y + transfer.side * Math.PI/2;
    const facingDelta = Math.atan2(Math.sin(forwardYaw-facing),Math.cos(forwardYaw-facing));
    const yaw = facing + facingDelta*THREE.MathUtils.smoothstep(u,.54,1);
    this.avatarYaw = yaw;
    this.drawShuttleTransfer(dt,u > .72 ? 'Sit' : 'Walk',yaw,THREE.MathUtils.lerp(1.6,1.23,Math.min(1,u*1.35)));
    if (this.avatar?.root.visible) {
      const duck = THREE.MathUtils.smoothstep(u,.28,.53) * (1-THREE.MathUtils.smoothstep(u,.73,.93));
      this.avatar.model.position.y -= .16 * duck;
      const rail = frame.localToWorld(new THREE.Vector3(transfer.side * .84,1.25,.54));
      const step = frame.localToWorld(new THREE.Vector3(transfer.side*.98,.404,.23));
      const gripWeight = THREE.MathUtils.smoothstep(u,.10,.33) * (1-THREE.MathUtils.smoothstep(u,.63,.82));
      const stepWeight = THREE.MathUtils.smoothstep(u,.05,.25) * (1-THREE.MathUtils.smoothstep(u,.36,.6));
      shuttleStepPose(this.avatar,rail,step,gripWeight,stepWeight,transfer.side < 0);
    }
    if (t >= 1) {
      this.cancelShuttleTransfer();
      if (boarding) {
        this.shuttleAccessSide = transfer.side;
        this.boardShuttle(shuttle);
      } else this.teleport(entryX,entryZ,yaw,entryY,-.05);
    }
    return true;
  }

  drawShuttleTransfer(dt, state, yaw, eyeHeight) {
    this.grounded = true;
    this.sprinting = false;
    this.jumpQueued = false;
    this.yaw = this.targetYaw = yaw + (this.mode === 'third' ? .48 : 0);
    this._syncAvatarVisibility();
    if (this.avatar?.root.visible) {
      this.avatar.root.position.copy(this.pos);
      this.avatar.root.rotation.set(0,yaw,0);
      this.avatar.setState(state,.22,state === 'Walk' ? .61 : 1);
      this.avatar.advance(dt);
    }
    if (this.mode === 'third') {
      const x = this.pos.x + Math.sin(this.yaw)*3.75;
      const z = this.pos.z + Math.cos(this.yaw)*3.75;
      this.camera.position.lerp(this._tmpVecA.set(x,this.pos.y+2.05,z),1-Math.exp(-12*dt));
      this.camera.lookAt(this.pos.x,this.pos.y+1.15,this.pos.z);
    } else {
      this.camera.position.lerp(this._tmpVecA.set(this.pos.x,this.pos.y+eyeHeight,this.pos.z),1-Math.exp(-17*dt));
      this.camera.lookAt(this.pos.x-Math.sin(yaw)*6,this.camera.position.y-.44,this.pos.z-Math.cos(yaw)*6);
    }
  }

  sitOnBench(bench) {
    if (!bench || Boolean(bench.indoor) !== this.physics.isInterior || this.shuttleTransfer) return false;
    this.ridingShuttle = null;
    const distance=Math.hypot(this.pos.x-bench.x,this.pos.z-bench.z);
    this.riseFrom=null;
    this.sitStart=distance<1.65?{pos:this.pos.clone(),turn:this.avatarYaw,time:0}:null;
    this.sittingBench = bench;
    this.velX = 0; this.velZ = 0; this.velY = 0;
    this.pos.set(bench.x, bench.y, bench.z);
    this.avatarYaw = bench.yaw;
    this.yaw = bench.yaw;
    this.targetYaw = bench.yaw;
    this.pitch = bench.study?(this.mode==='first'?-.61:-.23):-.03;
    this.targetPitch = this.pitch;
    this._syncAvatarVisibility();
    return true;
  }

  standUp() {
    if (!this.sittingBench) return false;
    const b = this.sittingBench;
    this.riseFrom=this.mode==='third'?{pos:this.avatar?.root.position.clone()??this.pos.clone(),time:0}:null;
    this.sitStart=null;
    this.sittingBench = null;
    // 站到座面碰撞范围之外，保持朝向再平滑回到站立。
    const sx = b.returnX ?? b.x - Math.sin(b.yaw) * 0.92;
    const sz = b.returnZ ?? b.z - Math.cos(b.yaw) * 0.92;
    this.physics.teleport(sx,undefined,sz);
    const point=this.physics.movePlayer(0,-.05,0);
    this.pos.set(point.x,point.y,point.z);
    this.smoothFootY=point.y;
    this.avatar?.setState('Idle',.32);
    this._syncAvatarVisibility();
    return true;
  }

  startAutoTour(stops, { onStopChange = null, onExit = null } = {}) {
    if (!Array.isArray(stops) || !stops.length) return false;
    this.cancelShuttleTransfer();
    this.ridingShuttle = null;
    this.sittingBench = null;
    this.velX = 0;
    this.velZ = 0;
    this.velY = 0;
    this.autoTour = {
      stops,
      idx: 0,
      elapsed: 0,
      onStopChange,
      onExit,
    };
    this._syncAvatarVisibility();
    const s0 = stops[0];
    const gy = this.physics.terrain?.getWalkHeight(s0.from[0], s0.from[2]) ?? 2.0;
    this.pos.set(s0.from[0], gy, s0.from[2]);
    this.camera.position.set(s0.from[0], Math.max(gy + 1.45, s0.from[1]), s0.from[2]);
    this.camera.lookAt(s0.lookFrom[0], s0.lookFrom[1], s0.lookFrom[2]);
    onStopChange?.(s0, 0, stops.length);
    return true;
  }

  stopAutoTour(silent = false) {
    if (!this.autoTour) return false;
    const onExit = this.autoTour.onExit;
    this.autoTour = null;

    // Preserve exact camera direction & place protagonist safely on walkable ground below camera
    const fwd = this._tmpVecA;
    this.camera.getWorldDirection(fwd);
    const yaw = Math.atan2(-fwd.x, -fwd.z);
    const pitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(fwd.y, -0.95, 0.95)), -0.62, 0.50);
    this.yaw = this.targetYaw = this.avatarYaw = yaw;
    this.pitch = this.targetPitch = pitch;

    const gy = this.physics.terrain?.getWalkHeight(this.camera.position.x, this.camera.position.z) ?? this.pos.y;
    this.pos.set(this.camera.position.x, gy, this.camera.position.z);
    this.smoothFootY = gy;
    this.grounded = true;
    this.velX = 0;
    this.velZ = 0;
    this.velY = 0;
    this._syncAvatarVisibility();
    if (this.avatar) {
      this.avatar.root.position.set(this.pos.x, gy, this.pos.z);
      this.avatar.root.rotation.set(0, this.avatarYaw, 0);
      this.avatar.setState('Idle', 0.08, 1.0, true);
    }
    if (!silent) onExit?.();
    return true;
  }

  _syncAvatarVisibility() {
    if (!this.avatar) return;
    const seated = Boolean(this.ridingShuttle || this.sittingBench || this.shuttleTransfer?.stepped);
    const show = !this.autoTour && !this.photoMode && (this.driving || this.mode === 'third');
    const deskFirst=this.mode==='first'&&this.sittingBench?.study&&!this.photoMode;
    this.avatar.root.visible = show||!!deskFirst;
    this.avatar.model.visible=!deskFirst;
    if(this.sittingBench?.top && this.sittingBench.study){
      const seat=this.sittingBench;
      if(this.avatar.deskSeat!==seat)studyDesk(this.avatar,seat,this.avatar.studyKind||'laptop');
    }
    if(this.avatar.studyKit)this.avatar.studyKit.visible=Boolean(this.sittingBench?.study&&!this.sitStart);
    if (this.autoTour) {
      this.avatar.root.position.y = -999;
    }
    if (this.avatar.footShadow) {
      this.avatar.footShadow.visible = !this.driving && !seated && !this.autoTour && !this.photoMode;
    }
  }

  _bindDesktopEvents() {
    let hoverLastX = null;
    let hoverLastY = null;
    let hoverPaused = false;
    let wasLocked = false;

    const hasModalOpen = () => {
      for (const id of ['panel-env', 'panel-settings', 'panel-map', 'panel-passport']) {
        const el = document.getElementById(id);
        if (el && !el.classList.contains('hidden')) return true;
      }
      return false;
    };

    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      this.keys.add(e.code);
      if (e.code === 'Space' && !this.driving) this.jumpQueued = true;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code) && !hasModalOpen()) {
        hoverPaused = false;
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      hoverLastX = null;
      hoverLastY = null;
    });

    let dragging = false;
    let dragMoved = 0;
    let lastX = 0, lastY = 0;

    this.dom.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      dragging = true;
      dragMoved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener('mouseup', () => { dragging = false; });

    this.dom.addEventListener('click', () => {
      if (dragMoved >= 6 || this.photoMode || hasModalOpen()) return;
      hoverPaused = false;
      if (document.pointerLockElement !== this.dom && this.dom.requestPointerLock) {
        try {
          const p = this.dom.requestPointerLock();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch {}
      }
    });

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === this.dom;
      const ch = document.getElementById('crosshair');
      if (ch) ch.classList.toggle('hidden', !locked);
      if (wasLocked && !locked) {
        hoverPaused = true;
        hoverLastX = null;
        hoverLastY = null;
      }
      wasLocked = locked;
    });

    this.dom.addEventListener('mouseleave', () => {
      hoverLastX = null;
      hoverLastY = null;
    });

    window.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === this.dom) {
        if (Math.abs(e.movementX) > 220 || Math.abs(e.movementY) > 220) return;
        this._rotateLook(e.movementX, e.movementY, 0.0022, true);
      } else if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        dragMoved += Math.abs(dx) + Math.abs(dy);
        this._rotateLook(dx, dy, 0.0038, false);
        lastX = e.clientX;
        lastY = e.clientY;
      } else if (!this.photoMode && !hoverPaused && !hasModalOpen() && e.target === this.dom) {
        if (hoverLastX !== null && hoverLastY !== null) {
          const dx = e.clientX - hoverLastX;
          const dy = e.clientY - hoverLastY;
          if (Math.abs(dx) < 160 && Math.abs(dy) < 160) {
            this._rotateLook(dx, dy, 0.0032, false);
          }
        }
        hoverLastX = e.clientX;
        hoverLastY = e.clientY;
      } else {
        hoverLastX = null;
        hoverLastY = null;
      }
    });
  }

  _bindMobileEvents() {
    const joyZone = document.getElementById('joy-zone');
    const joyKnob = document.getElementById('joy-knob');
    let joyTouchId = null;
    let joyCenter = { x: 0, y: 0 };
    const maxR = 40;

    const resetJoy = () => {
      joyTouchId = null;
      this.joy.x = 0; this.joy.y = 0;
      if (joyKnob) joyKnob.style.transform = 'translate(-50%, -50%)';
    };

    if (joyZone) {
      joyZone.addEventListener('touchstart', (e) => {
        if (joyTouchId !== null) return;
        const t = e.changedTouches[0];
        joyTouchId = t.identifier;
        const rect = joyZone.getBoundingClientRect();
        joyCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        e.preventDefault();
      }, { passive: false });

      window.addEventListener('touchmove', (e) => {
        if (joyTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier !== joyTouchId) continue;
          const dx = t.clientX - joyCenter.x;
          const dy = t.clientY - joyCenter.y;
          const dist = Math.hypot(dx, dy);
          const cl = Math.min(dist, maxR);
          const ang = Math.atan2(dy, dx);
          const ox = Math.cos(ang) * cl;
          const oy = Math.sin(ang) * cl;
          this.joy.x = ox / maxR;
          this.joy.y = oy / maxR;
          if (joyKnob) joyKnob.style.transform = `translate(calc(-50% + ${ox}px), calc(-50% + ${oy}px))`;
        }
      }, { passive: true });

      window.addEventListener('touchend', (e) => {
        for (const t of e.changedTouches) if (t.identifier === joyTouchId) resetJoy();
      });
      window.addEventListener('touchcancel', resetJoy);
    }

    let lookTouchId = null;
    let lastX = 0, lastY = 0;
    this.dom.addEventListener('touchstart', (e) => {
      if (lookTouchId !== null) return;
      const t = e.changedTouches[0];
      lookTouchId = t.identifier;
      lastX = t.clientX; lastY = t.clientY;
    }, { passive: true });

    this.dom.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== lookTouchId) continue;
        this._rotateLook(t.clientX - lastX, t.clientY - lastY, 0.0048);
        lastX = t.clientX; lastY = t.clientY;
      }
    }, { passive: true });

    const endLook = (e) => {
      for (const t of e.changedTouches) if (t.identifier === lookTouchId) lookTouchId = null;
    };
    this.dom.addEventListener('touchend', endLook);
    this.dom.addEventListener('touchcancel', endLook);

    const btnJump = document.getElementById('btn-jump');
    if (btnJump) {
      btnJump.addEventListener('touchstart', (e) => { e.preventDefault(); this.jumpQueued = true; }, { passive: false });
      btnJump.addEventListener('click', () => { this.jumpQueued = true; });
    }
    const btnSprint = document.getElementById('btn-sprint');
    if (btnSprint) {
      btnSprint.addEventListener('click', () => {
        this.mobileSprint = !this.mobileSprint;
        btnSprint.classList.toggle('active', this.mobileSprint);
      });
    }
  }

  _rotateLook(dx, dy, scale, direct = false) {
    const s = scale * this.sensitivity;
    this.targetYaw -= dx * s;
    const minP = this.mode === 'third' || this.driving ? -0.78 : -1.25;
    const maxP = this.mode === 'third' || this.driving ? 0.62 : 1.25;
    this.targetPitch = THREE.MathUtils.clamp(this.targetPitch - dy * s, minP, maxP);
    if (direct) {
      this.yaw = this.targetYaw;
      this.pitch = this.targetPitch;
    }
  }

  teleport(x, z, yaw = this.yaw, y = undefined, pitch = -0.06, continuing = false) {
    this.walkThrough=null;
    this.portalOrbit=null;
    if(!continuing)this.doorCenter=0;
    this.cancelShuttleTransfer();
    this.ridingShuttle = null;
    this.sittingBench = null;
    this.riseFrom=this.sitStart=null;
    this.physics.teleport(x, y, z);
    const res = this.physics.movePlayer(0, -0.05, 0);
    this.pos.set(res.x, res.y, res.z);
    this.yaw = yaw;
    this.targetYaw = yaw;
    this.avatarYaw = yaw;
    if (pitch !== undefined) {
      this.pitch = pitch;
      this.targetPitch = pitch;
    }
    this.velX = 0;
    this.velZ = 0;
    this.velY = 0;
    this.smoothFootY = null;
    this._syncAvatarVisibility();
    if (this.avatar) {
      this.avatar.root.position.set(this.pos.x, this._visualFootY(), this.pos.z);
      this.avatar.root.rotation.set(0, this.avatarYaw, 0);
      if(!continuing){
        this.avatar.setState('Idle', 0.0, 1.0, true);
        this.avatar.advance(0.05);
      }
    }
  }

  _visualFootY() {
    if (this.smoothFootY !== null) return this.smoothFootY;
    return this.pos.y;
  }

  getSurfaceType() {
    if (this.physics.isInterior) return 'interior';
    const x = this.pos.x, z = this.pos.z;
    // Runxi Lake wooden boardwalk deck
    if (x > 372 && x < 398 && z > -1225 && z < -1211) return 'wood';
    // Hardscaped stone/granite plazas & core monuments
    if (
      Math.hypot(x - 191, z + 20) < 95 ||
      (x > -128 && x < 235 && z > -306 && z < -226) ||
      Math.hypot(x - 481.5, z + 539.5) < 92 ||
      (x > 250 && x < 350 && z > -1010 && z < -935) ||
      (x > 940 && x < 1056 && z > -565 && z < -435) ||
      (x > -560 && x < -450 && z > -285 && z < -130)
    ) {
      return 'stone';
    }
    if (this.physics.terrain.street.height(x, z, -Infinity) > -Infinity) return 'asphalt';
    return 'grass';
  }

  /**
   * Phase 5 (v21): Analytical 2-Bone Leg IK for stairs, slopes & Runxi arched bridge + Head/Torso gaze tracking!
   * Runs strictly AFTER AnimationMixer.update() so flat ground stays 100% crisp animation while stairs & slopes
   * bend the raised leg via exact cosine law (L1 = 0.458m thigh, L2 = 0.444m shin) and drop Hips smoothly!
   */
  _applyProceduralPosePostProcess(dt, horizSpeed, lookDiff) {
    const bones = this.avatar?.bones;
    if (!bones || !bones.hips) return;

    // 1. Subtle natural Head & Spine2 gaze tracking toward camera direction when idling or walking slowly
    const targetHeadYaw = horizSpeed < 1.2 && this.grounded
      ? THREE.MathUtils.clamp(lookDiff, -0.62, 0.62)
      : 0;
    this.lookHeadYaw += (targetHeadYaw - this.lookHeadYaw) * (1 - Math.exp(-8.5 * dt));
    if (Math.abs(this.lookHeadYaw) > 0.005) {
      if (bones.spine2) {
        this._tmpQuat.setFromAxisAngle(this._axisY, this.lookHeadYaw * 0.34);
        bones.spine2.quaternion.multiply(this._tmpQuat);
      }
      if (bones.head) {
        this._tmpQuat.setFromAxisAngle(this._axisY, this.lookHeadYaw * 0.62);
        bones.head.quaternion.multiply(this._tmpQuat);
      }
    }

    const grounded=this.grounded&&!this.riseFrom&&!this.driving;
    fitFeet(this.avatar,this.sampleGround,dt,grounded ? 1 : 0);
  }

  update(dt) {
    if(this.portalNear){
      this.camera.near=this.portalNear;
      this.camera.updateProjectionMatrix();
      this.portalNear=null;
    }
    const clampedDt = Math.min(dt, 0.05);
    this.prepareRain?.(clampedDt);

    if (document.pointerLockElement !== this.dom) {
      const smooth = 1 - Math.exp(-34 * clampedDt);
      this.yaw += (this.targetYaw - this.yaw) * smooth;
      this.pitch += (this.targetPitch - this.pitch) * smooth;
    }

    // 0. Cinematic Architectural Auto-Tour Mode (v35 — 7-shot campus glide with 0-latency WASD/joystick takeover!)
    if (this.autoTour) {
      const manualInput =
        this.jumpQueued ||
        this.keys.has('KeyW') || this.keys.has('KeyA') || this.keys.has('KeyS') || this.keys.has('KeyD') ||
        this.keys.has('ArrowUp') || this.keys.has('ArrowDown') || this.keys.has('ArrowLeft') || this.keys.has('ArrowRight') ||
        this.keys.has('Space') ||
        Math.hypot(this.joy.x, this.joy.y) > 0.16;

      if (manualInput && !this.photoMode) {
        this.jumpQueued = false;
        this.stopAutoTour(false);
      } else {
        const tour = this.autoTour;
        if (!this.photoMode) tour.elapsed += clampedDt;
        let stop = tour.stops[tour.idx];
        if (tour.elapsed >= stop.duration) {
          tour.idx = (tour.idx + 1) % tour.stops.length;
          tour.elapsed = 0;
          stop = tour.stops[tour.idx];
          tour.onStopChange?.(stop, tour.idx, tour.stops.length);
        }
        const u = THREE.MathUtils.clamp(tour.elapsed / Math.max(0.1, stop.duration), 0, 1);
        const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

        const cx = THREE.MathUtils.lerp(stop.from[0], stop.to[0], e);
        const rawCy = THREE.MathUtils.lerp(stop.from[1], stop.to[1], e);
        const cz = THREE.MathUtils.lerp(stop.from[2], stop.to[2], e);
        const gy = this.physics.terrain?.getWalkHeight(cx, cz) ?? 2.0;
        const cy = Math.max(gy + 1.45, rawCy);

        const lx = THREE.MathUtils.lerp(stop.lookFrom[0], stop.lookTo[0], e);
        const ly = THREE.MathUtils.lerp(stop.lookFrom[1], stop.lookTo[1], e);
        const lz = THREE.MathUtils.lerp(stop.lookFrom[2], stop.lookTo[2], e);

        this.pos.set(cx, gy, cz);
        this.grounded = true;
        this.sprinting = false;
        this._syncAvatarVisibility();
        this.camera.position.set(cx, cy, cz);
        this.camera.lookAt(lx, ly, lz);
        return;
      }
    }

    if (this.shuttleTransfer && this.updateShuttleTransfer(clampedDt)) return;

    // 1. Campus Shuttle Sightseeing Ride Mode (v27 #7 — 360° free look seated inside the moving white shuttle!)
    if (this.ridingShuttle) {
      const pose = this.ridingShuttle.getSeatPose();
      this.pos.set(pose.x, pose.y, pose.z);
      const turn = pose.yaw - this.avatarYaw;
      this.yaw += turn;
      this.targetYaw += turn;
      this.avatarYaw = pose.yaw;
      this.grounded = true;
      this.sprinting = false;
      this.jumpQueued = false;
      this._syncAvatarVisibility();
      if (this.avatar && this.mode === 'third') {
        this.avatar.root.position.set(pose.x, pose.y, pose.z);
        this.avatar.root.rotation.order = 'YXZ';
        this.avatar.root.rotation.set(pose.pitch, pose.yaw, pose.roll);
        this.avatar.advance(clampedDt);
        vehiclePose(this.avatar, this.ridingShuttle.riderSeat, 'passenger', pose.inertia);
      }
      const camPitch = THREE.MathUtils.clamp(this.pitch, -0.65, 0.52);
      const dirX = Math.sin(this.yaw) * Math.cos(camPitch);
      const dirY = -Math.sin(camPitch);
      const dirZ = Math.cos(this.yaw) * Math.cos(camPitch);
      if (this.mode === 'third') {
        const anchorY = pose.y + 1.05;
        const dist = 5.25;
        const cx = pose.x + dirX * dist;
        const cz = pose.z + dirZ * dist;
        const minY = (this.physics.terrain?.getWalkHeight(cx, cz) ?? 0) + 0.6;
        this.camera.position.set(cx, Math.max(minY, pose.y + 1.82 + dirY * dist * .42), cz);
        this.camera.lookAt(pose.x, anchorY + .12, pose.z);
      } else {
        const eyeY = pose.y + 1.23;
        this.camera.position.set(pose.x, eyeY, pose.z);
        this.camera.lookAt(pose.x - dirX * 14, eyeY - dirY * 14, pose.z - dirZ * 14);
      }
      return;
    }

    // 2. Scenic Bench Sitting Mode (v27 #8 — relax & watch Runxi Lake / Century Plaza; move/jump to stand up!)
    if (this.sittingBench) {
      const wantMove =
        this.jumpQueued ||
        this.keys.has('KeyW') || this.keys.has('KeyS') || this.keys.has('KeyA') || this.keys.has('KeyD') ||
        Math.hypot(this.joy.x, this.joy.y) > 0.2;
      this.jumpQueued = false;
      if (wantMove && !this.photoMode) {
        this.standUp();
      } else {
        const b = this.sittingBench;
        const start=this.sitStart;
        if(start)start.time+=clampedDt;
        const t=start?THREE.MathUtils.smoothstep(start.time,.06,.71):1;
        const loc=this.pos.set(b.x,b.y,b.z);
        if(start)loc.lerp(start.pos,1-t);
        const angle=start?Math.atan2(Math.sin(start.turn-b.yaw),Math.cos(start.turn-b.yaw)):0;
        if(t===1)this.sitStart=null;
        this.avatarYaw = b.yaw;
        this.grounded = true;
        this.sprinting = false;
        this._syncAvatarVisibility();
        if (this.avatar && (this.mode === 'third'||b.study)) {
          this.avatar.root.position.copy(loc);
          this.avatar.root.rotation.set(-.14*Math.sin(Math.PI*t),b.yaw+angle*(1-Math.min(t*1.6,1)),0);
          if(t<.36)this.avatar.setState('Walk',.14,.67);
          else this.avatar.setState('Sit',.32,1);
          this.avatar.advance(clampedDt);
          activityPose(this.avatar,b.study&&t===1?'sit_study':'Sit');
        }
        const camPitch = THREE.MathUtils.clamp(this.pitch, b.study?-.99:-.55, 0.50);
        const dirX = Math.sin(this.yaw) * Math.cos(camPitch);
        const dirY = -Math.sin(camPitch);
        const dirZ = Math.cos(this.yaw) * Math.cos(camPitch);
        if (this.mode === 'third') {
          const anchorY = loc.y + 1.18+.4*(1-t);
          const dist = this.physics.raycastCamera(loc.x,anchorY,loc.z,dirX,dirY,dirZ,b.indoor ? 2 : 3.25);
          const cx = loc.x + dirX * dist;
          const cz = loc.z + dirZ * dist;
          const minY = b.indoor ? .45 : (this.physics.terrain?.getWalkHeight(cx, cz) ?? 0) + 0.45;
          this.camera.position.set(cx, Math.max(minY, anchorY + dirY * dist), cz);
          this.camera.lookAt(loc.x - dirX * 14, anchorY - dirY * 14, loc.z - dirZ * 14);
        } else {
          this.camera.position.set(loc.x,loc.y+1.18+.4*(1-t),loc.z);
          this.camera.lookAt(loc.x-dirX*14,this.camera.position.y-dirY*14,loc.z-dirZ*14);
        }
        return;
      }
    }

    let inF = 0, inR = 0;
    if (!this.photoMode) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inF += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inF -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inR += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inR -= 1;
      if (Math.hypot(this.joy.x, this.joy.y) > 0.08) {
        inR += this.joy.x;
        inF -= this.joy.y;
      }
    }

    const mag = Math.hypot(inF, inR);
    if (mag > 1) { inF /= mag; inR /= mag; }

    // Realistic athletic human locomotion speeds (walk 2.0 m/s, jog/sprint 5.3 m/s — ZERO superhero ice-skating!)
    const inFlight=this.physics.isInterior&&this.physics.onLibraryStairs&&Math.abs(this.pos.z)<3.52;
    const sprinting = !inFlight && !this.photoMode && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.mobileSprint);
    this.sprinting = sprinting;
    const baseSpeed = this.physics.isInterior ? (inFlight?.96:1.85) : 2.15;
    const landSlowdown = this.landTimer > 0.14 ? 0.62 : 1.0;
    const speed = baseSpeed * (sprinting ? 2.45 : 1.0) * this.speedMult * landSlowdown;

    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    const targetVx = (fwdX * inF + rightX * inR) * speed;
    const targetVz = (fwdZ * inF + rightZ * inR) * speed;
    // Grounded acceleration feels crisp & planted; mid-air preserves realistic jump trajectory momentum!
    const accel = this.grounded ? (mag > 0.01 ? 14 : 15) : 3.2;
    const vBlend = 1 - Math.exp(-accel * clampedDt);
    this.velX += (targetVx - this.velX) * vBlend;
    this.velZ += (targetVz - this.velZ) * vBlend;
    if (Math.abs(this.velX) < 0.01 && mag < 0.01 && this.grounded) this.velX = 0;
    if (Math.abs(this.velZ) < 0.01 && mag < 0.01 && this.grounded) this.velZ = 0;

    // 65ms realistic crouch takeoff anticipation -> athletic 0.63m human vertical jump!
    if (this.jumpQueued && this.grounded && this.jumpTakeoffTimer <= 0 && !this.photoMode) {
      this.jumpTakeoffTimer = 0.065;
      this.landTimer = 0;
      if (this.avatar) this.avatar.setState('JumpStart', 0.05, 1.15, true);
    }
    this.jumpQueued = false;

    if (this.jumpTakeoffTimer > 0) {
      this.jumpTakeoffTimer -= clampedDt;
      if (this.jumpTakeoffTimer <= 0 && this.grounded) {
        this.velY = 5.18; // 5.18^2 / (2 * 21.2) = 0.63m realistic athletic jump height!
        this.grounded = false;
        this.jumpApexTimer = 0.16;
        if (this.onJump) this.onJump();
      }
    }

    const prevVelY = this.velY;
    this.velY -= 21.2 * clampedDt;
    if (this.velY < -22) this.velY = -22;

    let moveX = this.velX * clampedDt;
    let moveZ = this.velZ * clampedDt;

    let nearbyArm=0;
    if (this.physics.isInterior && this.indoorPeople) {
      for (const {inst} of this.indoorPeople()) {
        if(!inst.root.visible)continue;
        const q = inst.root.position;
        const dx=this.pos.x+moveX-q.x, dz=this.pos.z+moveZ-q.z;
        const d=Math.hypot(dx,dz);
        if(d<1.16&&Math.abs(this.pos.y-q.y)<1.5)nearbyArm=Math.max(nearbyArm,1-THREE.MathUtils.smoothstep(d,.72,1.16));
        if(d>.001 && d<.63 && Math.abs(this.pos.y-q.y)<1.5){
          moveX+=dx*(.63-d)/d; moveZ+=dz*(.63-d)/d;
        }
      }
    } else if (this.characters && !this.physics.isInterior) {
      // 通勤者单独调度，不在普通行人碰撞列表内。接近门洞时提前收臂。
      for(const a of this.characters.commuters||[]){
        const root=a.inst.root;
        if(!root.visible||root.parent!==this.characters.pedGroup)continue;
        const dx=this.pos.x+moveX-root.position.x,dz=this.pos.z+moveZ-root.position.z;
        if(Math.abs(dx)>1.45||Math.abs(dz)>1.45||Math.abs(this.pos.y-root.position.y)>1.5)continue;
        const d=Math.hypot(dx,dz);
        nearbyArm=Math.max(nearbyArm,1-THREE.MathUtils.smoothstep(d,.82,1.42));
        const radius=.7+packAllowance(a.inst,this.pos.x,this.pos.z);
        if(d>.001&&d<radius){
          const shift=Math.min(radius-d,1.3*clampedDt)/d;
          moveX+=dx*shift;moveZ+=dz*shift;
        }
      }
      const [px, pz] = this.characters.resolvePlayerPush(this.pos.x + moveX, this.pos.z + moveZ, 0.72);
      moveX += px;
      moveZ += pz;
    }

    const res = this.physics.movePlayer(moveX, this.velY * clampedDt, moveZ);
    const measuredSpeed=Math.hypot(res.x-this.pos.x,res.z-this.pos.z)/Math.max(.001,clampedDt);
    // Zero velocity along blocked wall axis so player slides smoothly without fighting/vibrating against walls
    if (clampedDt > 1e-4) {
      const actualVx = (res.x - this.pos.x) / clampedDt;
      const actualVz = (res.z - this.pos.z) / clampedDt;
      if (Math.abs(this.velX) > 0.2 && Math.abs(actualVx) < Math.abs(this.velX) * 0.25) this.velX *= 0.25;
      if (Math.abs(this.velZ) > 0.2 && Math.abs(actualVz) < Math.abs(this.velZ) * 0.25) this.velZ *= 0.25;
    }
    this.pos.set(res.x, res.y, res.z);
    const justLanded = !this.wasGrounded && res.grounded && prevVelY < -2.0;
    this.grounded = res.grounded;
    this.wasGrounded = res.grounded;
    if (this.grounded && this.velY < 0) this.velY = -0.2;

    if (justLanded) {
      const impact = THREE.MathUtils.clamp((-prevVelY - 1.8) / 5.5, 0.45, 1.35);
      this.landTimer = 0.25;
      this.landDip = -0.14 * impact;
      if (this.avatar) this.avatar.setState('Land', 0.05, 1.05, true);
      if (this.onLand) this.onLand(this.getSurfaceType(), impact);
    }
    if (this.landTimer > 0) this.landTimer = Math.max(0, this.landTimer - clampedDt);
    if (this.jumpApexTimer > 0) this.jumpApexTimer = Math.max(0, this.jumpApexTimer - clampedDt);
    this.landDip += (0 - this.landDip) * Math.min(1, clampedDt * 11);

    // 贴墙时只按实际位移迈步，忽略推挤造成的额外位移。
    const horizSpeed = Math.min(measuredSpeed,Math.hypot(this.velX, this.velZ));
    const moving = horizSpeed > 0.25 && this.grounded;
    if (moving) this.walkPhase += clampedDt * (horizSpeed > 3.2 ? horizSpeed * 2.15 : horizSpeed * 3.45);
    this.bobBlend += ((moving ? 1 : 0) - this.bobBlend) * Math.min(1, clampedDt * 9);

    // Update rigged 3D character mesh & full 6-state biomechanical Idle/Walk/Run/JumpStart/JumpAir/Fall/Land animation!
    const useThird = this.mode === 'third' && Boolean(this.avatar);
    this._syncAvatarVisibility();
    // Smooth vertical stair transitions when grounded so climbing/descending 22-28cm granite steps feels silky!
    if (this.smoothFootY === null || !this.grounded || Math.abs(this.pos.y - this.smoothFootY) > 0.55) {
      this.smoothFootY = this.pos.y;
    } else {
      this.smoothFootY += (this.pos.y - this.smoothFootY) * (1 - Math.exp(-22 * clampedDt));
    }
    const footY = this._visualFootY();
    if (this.avatar && useThird) {
      let yawDelta = 0;
      let camLookDiff = ((this.yaw - this.avatarYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (camLookDiff < -Math.PI) camLookDiff += Math.PI * 2;

      if (horizSpeed > 0.28) {
        this.idleTurning = false;
        const moveHeading = Math.atan2(-this.velX, -this.velZ);
        let diff = ((moveHeading - this.avatarYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        yawDelta = diff;
        const turnRate = this.grounded ? 12 : 4.5;
        const step=diff*(1-Math.exp(-turnRate*clampedDt));
        const limit=(this.grounded?7.8:4.2)*clampedDt;
        this.avatarYaw+=THREE.MathUtils.clamp(step,-limit,limit);
      } else if (this.grounded && !this.photoMode) {
        // Smooth GTA-style idle turn-in-place when orbiting camera past 62° away from torso facing!
        if (Math.abs(camLookDiff) > 1.08) this.idleTurning = true;
        if (this.idleTurning) {
          const limit=4.4*clampedDt;
          this.avatarYaw+=THREE.MathUtils.clamp(camLookDiff*(1-Math.exp(-6.2*clampedDt)),-limit,limit);
          if (Math.abs(camLookDiff) < 0.08) this.idleTurning = false;
        }
      } else {
        this.idleTurning = false;
      }

      // Subtle athletic forward sprint lean & turn banking for natural physical weight!
      const targetLean = this.grounded && horizSpeed > 2.8 ? THREE.MathUtils.clamp((horizSpeed - 2.6) * 0.025, 0, 0.09) : 0;
      const targetBank = this.grounded && horizSpeed > 1.8 ? THREE.MathUtils.clamp(-yawDelta * 0.16, -0.11, 0.11) : 0;
      this.avatarLean = THREE.MathUtils.damp(this.avatarLean,-targetLean*.54,8,clampedDt);
      this.avatarBank = THREE.MathUtils.damp(this.avatarBank,targetBank,9,clampedDt);

      this.avatar.root.position.set(this.pos.x, footY, this.pos.z);
      this.avatar.root.rotation.order = 'YXZ';
      this.avatar.root.rotation.set(this.avatarLean, this.avatarYaw, this.avatarBank);
      if(this.riseFrom){
        this.riseFrom.time+=clampedDt;
        const progress=THREE.MathUtils.smoothstep(this.riseFrom.time,0,.39);
        this.avatar.root.position.lerp(this.riseFrom.pos,1-progress);
        this.avatar.root.rotation.x-=.19*Math.sin(Math.PI*progress);
        if(progress===1)this.riseFrom=null;
      }

      // Keep foot contact shadow grounded even during jump (gently fading & shrinking with jump altitude!)
      if (this.avatar.footShadow) {
        const groundRef = this.physics.isInterior ? this.physics.getInteriorFloorY(this.pos.x,this.pos.z) : this.physics.terrain ? this.physics.terrain.getWalkHeight(this.pos.x, this.pos.z) : footY;
        const airH = Math.max(0, footY - groundRef);
        this.avatar.footShadow.position.y = 0.025 - airH;
        const shScale = Math.max(0.45, 1.0 - airH * 0.45);
        this.avatar.footShadow.scale.setScalar(shScale);
        this.avatar.footShadow.material.opacity = Math.max(0.16, 0.62 * (1.0 - airH * 0.72));
      }

      if (this.jumpTakeoffTimer > 0) {
        this.avatar.setState('JumpStart', 0.05, 1.15);
      } else if (!this.grounded) {
        if (this.velY > -1.0 && this.jumpApexTimer > 0) {
          this.avatar.setState('JumpStart', 0.06, 1.0);
        } else if (this.velY > -1.2) {
          this.avatar.setState('JumpAir', 0.12, 1.0);
        } else {
          this.avatar.setState('Fall', 0.14, 1.0);
        }
      } else if (this.landTimer > 0.06 && horizSpeed < 2.2) {
        this.avatar.setState('Land', 0.06, 1.05);
      } else if (horizSpeed > 3.1) {
        // Exact stride-speed lock so sneakers plant firmly on granite without ice-skating!
        this.avatar.setState('Run', 0.16, THREE.MathUtils.clamp(horizSpeed / (3.55*this.avatar.model.scale.x), 0.72, 1.55));
      } else if (horizSpeed > 0.25) {
        this.avatar.setState('Walk', 0.16, THREE.MathUtils.clamp(horizSpeed / (1.55*this.avatar.model.scale.x), 0.18, 1.7));
      } else if (this.idleTurning) {
        this.avatar.setState('Walk', 0.18, 0.56);
      } else {
        this.avatar.setState('Idle', 0.22, 1.0);
      }
      this.avatar.advance(clampedDt);
      const running=this.avatar.actions.Run?.getEffectiveWeight()>.5&&this.avatar.actions.Run.isRunning();
      this.avatar.express(this.avatar.mixer.time,running?'Run':'Idle',camLookDiff);
      playerArms(this.avatar);
      this._applyProceduralPosePostProcess(clampedDt, horizSpeed, camLookDiff);
      this.avatar.armGuard=THREE.MathUtils.damp(this.avatar.armGuard||0,nearbyArm,10,clampedDt);
      if(this.grounded)this.avatar.poseWalk();
    }

    if (useThird) {
      // Classic GTA 5 over-the-shoulder camera with 3-whisker padded spring collision (zero pillar snapping!)
      const indoor = this.physics.isInterior;
      // 在门两侧共用中间构图，折返时按距离反向松开，避免跨门后才开始缩臂。
      const frame=this.portalBehind;
      const depth=frame?Math.abs((this.pos.x-frame.x)*Math.sin(frame.yaw)+(this.pos.z-frame.z)*Math.cos(frame.yaw)):Infinity;
      // 门扇打开时才注册门框，权重在注册边界归零，越过门槛后保持同一构图。
      const approach=frame?.5*(1-THREE.MathUtils.smootherstep(depth,.82,4.65)):0;
      const blend=indoor?1-approach:approach;
      const previous=this.indoorBlend??blend;
      // 门边来回移动时保留镜头惯性，换向不直接改变拉近速度。
      this.portalRate=THREE.MathUtils.damp(this.portalRate??0,THREE.MathUtils.clamp((blend-previous)*3.65,-.54,.54),11,clampedDt);
      const eased=THREE.MathUtils.clamp(previous+this.portalRate*clampedDt,0,1);
      this.indoorBlend=previous+THREE.MathUtils.clamp(eased-previous,-clampedDt,clampedDt);
      const portrait=this.camera.aspect<.8;
      // 镜头接近门柱时逐渐回到人物背后，越过门后缓慢恢复原有肩侧构图。
      const libraryFrame=frame&&(frame.id==='library'||frame.portalId==='library');
      const centerGoal=libraryFrame?approach*2:0;
      // 进门时提前回中，出门与急转时稍慢恢复肩侧视角。
      this.doorCenter=THREE.MathUtils.damp(this.doorCenter||0,centerGoal,
        centerGoal>(this.doorCenter||0)?6.2:3.5,clampedDt);
      const shoulder = THREE.MathUtils.lerp(portrait?.28:.44,portrait?.12:.18,this.indoorBlend)*(1-.55*this.doorCenter);
      const shoulderX = this.pos.x + rightX * shoulder;
      // 独立缓冲镜头高度，跨室内坐标系时立即重建基准。
      if(this.viewIndoor!==indoor||Math.abs(this.viewFloor-footY)>.58){
        this.viewFloor=footY;this.viewIndoor=indoor;
      }
      this.viewFloor=THREE.MathUtils.damp(this.viewFloor,footY,!this.grounded?24:12,clampedDt);
      const shoulderY = this.viewFloor + 1.52;
      const shoulderZ = this.pos.z + rightZ * shoulder;

      const camPitch = THREE.MathUtils.clamp(this.pitch, -0.75, 0.58);
      const dirX = Math.sin(this.yaw) * Math.cos(camPitch);
      const dirY = -Math.sin(camPitch);
      const dirZ = Math.cos(this.yaw) * Math.cos(camPitch);

      // 冲刺松键与过门可能发生在同一帧，分别缓冲速度和室内构图。
      this.runPullback=THREE.MathUtils.damp(this.runPullback??0,sprinting&&moving?.36*(1-approach*2):0,4.9,clampedDt);
      const desiredDist = THREE.MathUtils.lerp(3.45+this.runPullback,
        portrait?3.16:3.02,this.indoorBlend);
      const safeC = this.physics.raycastCamera(shoulderX, shoulderY, shoulderZ, dirX, dirY, dirZ, desiredDist);
      const safeL = this.physics.raycastCamera(shoulderX - rightX * 0.24, shoulderY, shoulderZ - rightZ * 0.24, dirX, dirY, dirZ, desiredDist);
      const safeR = this.physics.raycastCamera(shoulderX + rightX * 0.24, shoulderY, shoulderZ + rightZ * 0.24, dirX, dirY, dirZ, desiredDist);
      let safeDist = Math.max(indoor ? .09 : .78, Math.min(safeC, safeL, safeR) - 0.08);
      // 从打开的门洞向内看，只裁掉位于门槛后面的墙，保留实际侧墙碰撞。
      const door=this.portalBehind;
      let threshold=Infinity;
      if(this.portalOrbit!==door)this.portalOrbit=null;
      if(door){
        const sn=Math.sin(door.yaw),cs=Math.cos(door.yaw);
        const dx=shoulderX-door.x,dz=shoulderZ-door.z;
        const dot=dirX*sn+dirZ*cs;
        const d=-(dx*sn+dz*cs)/dot;
        if(dot<-.71 && d>.42 && Math.abs((dx+d*dirX)*cs-(dz+d*dirZ)*sn)<.94
          && safeDist>d-(indoor?.59:.81)){
          threshold=d;
          safeDist=desiredDist-.08;
          if(indoor&&this.walkThrough?.dest===door)this.portalOrbit=door;
        }else if(this.portalOrbit===door && dot<-.18 && d>.42 &&
          safeDist<desiredDist-.081 && (d-safeDist)*-dot<.75){
          // 门内立即回头时，侧探针先扫到刚穿过的门墙。
          // 仅在该墙的厚度内延续裁剪，避免一帧把镜头弹到肩上。
          threshold=safeDist;
          safeDist=desiredDist-.08;
        }else if(dot>=-.18){
          this.portalOrbit=null;
        }
      }
      const distRate = safeDist < this.camDistSmooth ? 16.5 : 6.2;
      this.camDistSmooth += (safeDist - this.camDistSmooth) * (1 - Math.exp(-distRate * clampedDt));

      if (indoor) {
        if(safeDist<desiredDist-.081)this.camDistSmooth = Math.min(this.camDistSmooth, safeDist);
        this.avatar.root.visible = this.camDistSmooth > .39;
      }
      if(this.camDistSmooth>threshold-.18){
        this.portalNear=this.camera.near;
        this.camera.near=Math.max(this.portalNear,this.camDistSmooth-threshold+.2);
        this.camera.updateProjectionMatrix();
      }
      const camX = shoulderX + dirX * this.camDistSmooth;
      const camZ = shoulderZ + dirZ * this.camDistSmooth;
      const minCamY = indoor ? .42 : (this.physics.terrain?.getWalkHeight(camX, camZ) ?? 0) + 0.42;
      // Subtle Steadicam walking cadence + soft landing impact dip (breaks sterile tripod game feel!)
      const walkBob = Math.sin(this.walkPhase * 2) * 0.022 * this.bobBlend + this.landDip;
      const camY = Math.max(minCamY, shoulderY + dirY * this.camDistSmooth + walkBob);

      this.camera.position.set(camX, camY, camZ);
      const lookX = shoulderX + fwdX * 14 * Math.cos(camPitch);
      const lookY = shoulderY + Math.sin(camPitch) * 14;
      const lookZ = shoulderZ + fwdZ * 14 * Math.cos(camPitch);
      this.camera.lookAt(lookX, lookY, lookZ);
    } else {
      // Crisp 1st-person architectural eye-level mode
      const eyeY = footY + 1.68;
      const bobY = Math.sin(this.walkPhase * 2) * 0.026 * this.bobBlend;
      const swayX = Math.cos(this.walkPhase) * 0.015 * this.bobBlend;

      this.camera.position.set(
        this.pos.x + rightX * swayX,
        eyeY + bobY,
        this.pos.z + rightZ * swayX,
      );
      const lookX = this.camera.position.x - Math.sin(this.yaw) * Math.cos(this.pitch);
      const lookY = this.camera.position.y + Math.sin(this.pitch);
      const lookZ = this.camera.position.z - Math.cos(this.yaw) * Math.cos(this.pitch);
      this.camera.lookAt(lookX, lookY, lookZ);
    }
  }
}
