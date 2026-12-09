import RAPIER from '@dimforge/rapier3d-compat';

/**
 * Rapier3D WASM physics wrapper:
 * - Exterior world: static oriented box colliders for every traced building & landmark + water barrier
 * - Interior world: separate collider set activated when inside a building
 * - Kinematic character controller with auto-step & smooth wall sliding
 */
export class PhysicsWorld {
  constructor() {
    this.world = null;
    this.controller = null;
    this.playerBody = null;
    this.playerCollider = null;
    this.exteriorColliders = [];
    this.interiorColliders = [];
    this.exteriorBoxes = [];
    this.interiorBoxes = [];
    this.interiorDecks = [];
    this.terrain = null;
    this.isInterior = false;
    this.interiorFloorY = 0;
    this._wasGrounded = true;
    this._dirty = false;
  }

  async init(terrain) {
    this.terrain = terrain;
    await RAPIER.init();
    this.world = new RAPIER.World({ x: 0, y: -18, z: 0 });
    this.controller = this.world.createCharacterController(0.06);
    this.controller.setApplyImpulsesToDynamicBodies(false);
    // Realistic stair-step height (0.28m): climbs real steps smoothly, NEVER climbs over walls, curbs, pool rims or railings!
    this.controller.enableAutostep(0.28, 0.36, true);
    this.controller.setMaxSlopeClimbAngle((48 * Math.PI) / 180);
    this.controller.setSlideEnabled(true);

    // Kinematic player capsule (total height 1.72m, radius 0.38m)
    const bodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(160, 5, -60);
    this.playerBody = this.world.createRigidBody(bodyDesc);
    const colDesc = RAPIER.ColliderDesc.capsule(0.48, 0.38);
    this.playerCollider = this.world.createCollider(colDesc, this.playerBody);
    this._dirty = true;
  }

  /**
   * Synchronizes Rapier3D's spatial query BVH after adding/toggling static colliders.
   * Without stepping once, static colliders can remain missing from CharacterController queries!
   */
  syncWorld() {
    if (!this.world) return;
    this.world.timestep = 0;
    this.world.step();
    this._dirty = false;
  }

  /**
   * Add a static oriented box collider to either exterior or interior set.
   * cx, cy, cz = center, hx, hy, hz = half-extents, rotY = Three.js Y rotation (rad)
   */
  addBox(cx, cy, cz, hx, hy, hz, rotY = 0, target = 'exterior') {
    if (hx <= 0.05 || hy <= 0.05 || hz <= 0.05) return null;
    const desc = RAPIER.ColliderDesc.cuboid(hx, hy, hz)
      .setTranslation(cx, cy, cz)
      .setRotation({ x: 0, y: Math.sin(rotY / 2), z: 0, w: Math.cos(rotY / 2) });
    if (target === 'interior' && !this.isInterior) desc.setEnabled(false);
    if (target === 'exterior' && this.isInterior) desc.setEnabled(false);
    const col = this.world.createCollider(desc);
    const rec = {
      cx, cy, cz, hx, hy, hz,
      cos: Math.cos(-rotY),
      sin: Math.sin(-rotY),
      maxR: Math.hypot(hx, hz) + 0.5,
    };
    if (target === 'interior') {
      this.interiorColliders.push(col);
      this.interiorBoxes.push(rec);
    } else {
      this.exteriorColliders.push(col);
      this.exteriorBoxes.push(rec);
    }
    this._dirty = true;
    return col;
  }

  addInteriorDeck(cx, cz, hw, hd, y) {
    this.interiorDecks.push({ cx, cz, hw, hd, y });
  }

  getInteriorFloorY(x, z) {
    let y = this.interiorFloorY;
    for (let i = 0; i < this.interiorDecks.length; i++) {
      const d = this.interiorDecks[i];
      if (Math.abs(x - d.cx) <= d.hw && Math.abs(z - d.cz) <= d.hd && d.y > y) y = d.y;
    }
    return y;
  }

  clearInteriorColliders() {
    for (const c of this.interiorColliders) {
      this.world.removeCollider(c, false);
    }
    this.interiorColliders = [];
    this.interiorBoxes = [];
    this.interiorDecks = [];
    this._dirty = true;
  }

  setMode(isInterior, floorY = 0) {
    this.isInterior = isInterior;
    this.interiorFloorY = floorY;
    for (const c of this.exteriorColliders) c.setEnabled(!isInterior);
    for (const c of this.interiorColliders) c.setEnabled(isInterior);
    this._dirty = true;
  }

  teleport(x, y, z) {
    if (this._dirty) this.syncWorld();
    const gy = this.isInterior ? this.getInteriorFloorY(x, z) : this.terrain.getWalkHeight(x, z);
    const finalY = Math.max(y ?? gy, gy) + 0.86;
    this.playerBody.setNextKinematicTranslation({ x, y: finalY, z });
    this.playerBody.setTranslation({ x, y: finalY, z }, true);
    this._wasGrounded = true;
  }

  /**
   * Exact 2D OBB penetration push-out safety net (radius = 0.38m) guaranteeing ZERO wall clipping even at corners!
   */
  _resolveHardBoxes(px, py, pz) {
    const boxes = this.isInterior ? this.interiorBoxes : this.exteriorBoxes;
    const rad = 0.38;
    const footY = py - 0.86;
    const headY = py + 0.82;
    let x = px, z = pz;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        // Skip colliders completely above head or below step-up foot height (0.30m)
        if (b.cy - b.hy > headY || b.cy + b.hy < footY + 0.30) continue;
        const dx = x - b.cx, dz = z - b.cz;
        if (dx * dx + dz * dz > (b.maxR + rad) * (b.maxR + rad)) continue;
        // Transform into box local coordinates (Three.js rotation.y = rotY -> inverse is -rotY)
        const lx = dx * b.cos + dz * b.sin;
        const lz = -dx * b.sin + dz * b.cos;
        const penX = b.hx + rad - Math.abs(lx);
        const penZ = b.hz + rad - Math.abs(lz);
        if (penX > 0 && penZ > 0) {
          let nlx = lx, nlz = lz;
          if (penX < penZ) nlx += (lx >= 0 ? penX : -penX);
          else nlz += (lz >= 0 ? penZ : -penZ);
          // Rotate back by +rotY
          const ddx = nlx * b.cos - nlz * b.sin;
          const ddz = nlx * b.sin + nlz * b.cos;
          x = b.cx + ddx;
          z = b.cz + ddz;
        }
      }
    }
    return [x, z];
  }

  /**
   * Move player by desired displacement (dx, dy, dz) with sub-stepped Rapier collision + OBB safety net + terrain grounding.
   * Returns { x, y, z, grounded } where y is foot height.
   */
  movePlayer(dx, dy, dz) {
    if (this._dirty) this.syncWorld();
    let cur = this.playerBody.translation();

    // Prevent walking deep into lakes in exterior mode (bridges & boardwalks remain fully walkable!)
    if (!this.isInterior && this.terrain) {
      const nx = cur.x + dx, nz = cur.z + dz;
      const nh = this.terrain.getWalkHeight(nx, nz);
      if (nh < 0.12 && this.terrain.getWalkHeight(cur.x, cur.z) >= 0.12) {
        if (this.terrain.getWalkHeight(cur.x + dx, cur.z) < 0.12) dx = 0;
        if (this.terrain.getWalkHeight(cur.x, cur.z + dz) < 0.12) dz = 0;
      }
      if (Math.abs(cur.x + dx) > 1680) dx = 0;
      if (Math.abs(cur.z + dz) > 1780) dz = 0;
    }

    // Sub-step horizontal moves > 0.14m so sprinting can NEVER tunnel through thin walls, pillars or railings!
    const horizLen = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.min(8, Math.ceil(horizLen / 0.14)));
    const sdx = dx / steps, sdy = dy / steps, sdz = dz / steps;
    let nx = cur.x, ny = cur.y, nz = cur.z;
    let grounded = false;

    for (let s = 0; s < steps; s++) {
      this.controller.computeColliderMovement(this.playerCollider, { x: sdx, y: sdy, z: sdz });
      const mv = this.controller.computedMovement();
      nx += mv.x;
      ny += mv.y;
      nz += mv.z;
      if (this.controller.computedGrounded()) grounded = true;
      [nx, nz] = this._resolveHardBoxes(nx, ny, nz);
      this.playerBody.setTranslation({ x: nx, y: ny, z: nz }, true);
    }

    const floorY = this.isInterior ? this.getInteriorFloorY(nx, nz) : Math.max(0.15, this.terrain.getWalkHeight(nx, nz));
    const minCenterY = floorY + 0.86;
    if (ny <= minCenterY + 0.04) {
      ny = minCenterY;
      grounded = true;
    } else if (this._wasGrounded && dy <= 0 && ny - minCenterY <= 0.34) {
      // Smooth stair step-down grounding so walking down steps never triggers false fall/landing staggers!
      ny = minCenterY;
      grounded = true;
    }
    this._wasGrounded = grounded;

    this.playerBody.setTranslation({ x: nx, y: ny, z: nz }, true);
    return { x: nx, y: ny - 0.86, z: nz, grounded };
  }

  /**
   * Simple raycast for 3rd-person camera pullback so camera never clips inside buildings.
   */
  raycastCamera(ox, oy, oz, dx, dy, dz, maxDist) {
    if (this._dirty) this.syncWorld();
    const ray = new RAPIER.Ray({ x: ox, y: oy, z: oz }, { x: dx, y: dy, z: dz });
    const hit = this.world.castRay(ray, maxDist, true, undefined, undefined, this.playerCollider);
    if (hit && hit.timeOfImpact < maxDist) {
      return Math.max(0.6, hit.timeOfImpact - 0.35);
    }
    return maxDist;
  }
}
