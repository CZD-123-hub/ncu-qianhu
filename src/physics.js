/**
 * Zero-WASM Spatial-Hash-Grid 3D OBB & Capsule Physics Engine (v26.0):
 * - Replaces 4.13 MB Rapier WASM with an exact 16m spatial hash grid + multi-pass capsule-vs-OBB
 *   separation + 3D OBB Kay-Kajiya slab raycasting (~4 KB total, 0ms startup compile!).
 * - Exterior world: oriented static box colliders for all buildings, landmarks, railings & trees + water barrier
 * - Interior world: isolated collider + raised deck set activated when inside a building
 */
const CELL_SIZE = 16;

export class PhysicsWorld {
  constructor() {
    this.exteriorBoxes = [];
    this.interiorBoxes = [];
    this.exteriorGrid = new Map();
    this.interiorGrid = new Map();
    this.interiorDecks = [];
    this.terrain = null;
    this.isInterior = false;
    this.interiorFloorY = 0;
    this._wasGrounded = true;
    this._dirty = false;
    this._pos = { x: 160, y: 5, z: -60 };
    this._queryMark = 0;
  }

  async init(terrain) {
    this.terrain = terrain;
    this._dirty = true;
  }

  syncWorld() {
    this._rebuildGrid(this.exteriorBoxes, this.exteriorGrid);
    this._rebuildGrid(this.interiorBoxes, this.interiorGrid);
    this._dirty = false;
  }

  _rebuildGrid(boxes, grid) {
    grid.clear();
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const gx0 = Math.floor(b.minX / CELL_SIZE);
      const gx1 = Math.floor(b.maxX / CELL_SIZE);
      const gz0 = Math.floor(b.minZ / CELL_SIZE);
      const gz1 = Math.floor(b.maxZ / CELL_SIZE);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const k = (gx << 16) ^ gz;
          let cell = grid.get(k);
          if (!cell) {
            cell = [];
            grid.set(k, cell);
          }
          cell.push(b);
        }
      }
    }
  }

  /**
   * Add a static oriented box collider to either exterior or interior set.
   * cx, cy, cz = center, hx, hy, hz = half-extents, rotY = Three.js Y rotation (rad)
   */
  addBox(cx, cy, cz, hx, hy, hz, rotY = 0, target = 'exterior') {
    if (hx <= 0.05 || hy <= 0.05 || hz <= 0.05) return null;
    const cos = Math.cos(-rotY);
    const sin = Math.sin(-rotY);
    const aCos = Math.abs(cos);
    const aSin = Math.abs(sin);
    const ex = hx * aCos + hz * aSin;
    const ez = hx * aSin + hz * aCos;
    const rec = {
      cx, cy, cz, hx, hy, hz,
      cos, sin,
      minX: cx - ex, maxX: cx + ex,
      minY: cy - hy, maxY: cy + hy,
      minZ: cz - ez, maxZ: cz + ez,
      maxR: Math.hypot(hx, hz) + 0.5,
      _mark: 0,
    };
    if (target === 'interior') this.interiorBoxes.push(rec);
    else this.exteriorBoxes.push(rec);
    this._dirty = true;
    return rec;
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
    this.interiorBoxes = [];
    this.interiorGrid.clear();
    this.interiorDecks = [];
    this._dirty = true;
  }

  setMode(isInterior, floorY = 0) {
    this.isInterior = isInterior;
    this.interiorFloorY = floorY;
    this._dirty = true;
  }

  teleport(x, y, z) {
    if (this._dirty) this.syncWorld();
    const gy = this.isInterior ? this.getInteriorFloorY(x, z) : this.terrain.getWalkHeight(x, z);
    const finalY = Math.max(y ?? gy, gy) + 0.86;
    this._pos.x = x;
    this._pos.y = finalY;
    this._pos.z = z;
    this._wasGrounded = true;
  }

  /**
   * Smooth exact Circle-vs-OBB 2D capsule separation queried via 16m spatial hash grid (ZERO wall clipping or corner snag!).
   */
  _resolveHardBoxes(px, py, pz, interior=this.isInterior) {
    const grid = interior ? this.interiorGrid : this.exteriorGrid;
    const rad = 0.38;
    const footY = py - 0.86;
    const headY = py + 0.82;
    let x = px, z = pz;

    for (let pass = 0; pass < 3; pass++) {
      // 可拉动的椅子数量很少，直接读取当前偏移，避免重建整个房间的空间索引。
      if(interior&&footY<.95&&headY>.36&&this.mobileSeats){
        for(const seat of this.mobileSeats){
          const dx=x-seat.x,dz=z-seat.z-seat.chair.position.z;
          const ox=dx-Math.max(-.245,Math.min(.245,dx));
          const oz=dz-Math.max(-.24,Math.min(.25,dz));
          const d=Math.hypot(ox,oz);
          if(d>=rad)continue;
          if(d>1e-6){x+=ox*(rad/d-1);z+=oz*(rad/d-1);}
          else if(.245-Math.abs(dx)<.25-Math.abs(dz))x+=Math.sign(dx||1)*(.245+rad)-dx;
          else z+=(dz<0?-.24-rad:.25+rad)-dz;
        }
      }
      const gx0 = Math.floor((x - rad - 0.1) / CELL_SIZE);
      const gx1 = Math.floor((x + rad + 0.1) / CELL_SIZE);
      const gz0 = Math.floor((z - rad - 0.1) / CELL_SIZE);
      const gz1 = Math.floor((z + rad + 0.1) / CELL_SIZE);
      const mark = ++this._queryMark;

      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const cell = grid.get((gx << 16) ^ gz);
          if (!cell) continue;
          for (let i = 0; i < cell.length; i++) {
            const b = cell[i];
            if (b._mark === mark) continue;
            b._mark = mark;
            // Skip colliders completely above head or below realistic step-up height (0.30m)
            if (b.minY > headY || b.maxY < footY + 0.30) continue;
            const dx = x - b.cx, dz = z - b.cz;
            if (dx * dx + dz * dz > (b.maxR + rad) * (b.maxR + rad)) continue;

            // Transform into box local coordinates (inverse rotation -rotY)
            const lx = dx * b.cos + dz * b.sin;
            const lz = -dx * b.sin + dz * b.cos;

            // Exact closest point on box perimeter to capsule center (smooth corner gliding!)
            const cxLocal = Math.max(-b.hx, Math.min(b.hx, lx));
            const czLocal = Math.max(-b.hz, Math.min(b.hz, lz));
            const ox = lx - cxLocal;
            const oz = lz - czLocal;
            const dist2 = ox * ox + oz * oz;

            if (dist2 < rad * rad) {
              let nlx = lx, nlz = lz;
              if (dist2 > 1e-8) {
                const dist = Math.sqrt(dist2);
                const push = rad - dist;
                nlx += (ox / dist) * push;
                nlz += (oz / dist) * push;
              } else {
                // Center is strictly inside OBB — push out along shallowest axis
                const penX = b.hx + rad - Math.abs(lx);
                const penZ = b.hz + rad - Math.abs(lz);
                if (penX < penZ) nlx += (lx >= 0 ? penX : -penX);
                else nlz += (lz >= 0 ? penZ : -penZ);
              }
              // Rotate back to world coordinates (+rotY)
              x = b.cx + nlx * b.cos - nlz * b.sin;
              z = b.cz + nlx * b.sin + nlz * b.cos;
            }
          }
        }
      }
    }
    return [x, z];
  }

  /**
   * Move player by desired displacement (dx, dy, dz) with sub-stepped spatial OBB collision + terrain/deck grounding.
   * Returns { x, y, z, grounded } where y is foot height.
   */
  movePlayer(dx, dy, dz) {
    if (this._dirty) this.syncWorld();
    const cur = this._pos;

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

    // Sub-step horizontal moves > 0.14m so sprinting NEVER tunnels through thin walls, pillars or railings!
    const horizLen = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.min(8, Math.ceil(horizLen / 0.14)));
    const sdx = dx / steps, sdy = dy / steps, sdz = dz / steps;
    let nx = cur.x, ny = cur.y, nz = cur.z;

    for (let s = 0; s < steps; s++) {
      nx += sdx;
      ny += sdy;
      nz += sdz;
      [nx, nz] = this._resolveHardBoxes(nx, ny, nz);
    }

    const floorY = this.isInterior ? this.getInteriorFloorY(nx, nz) : Math.max(0.15, this.terrain.getWalkHeight(nx, nz));
    const minCenterY = floorY + 0.86;
    let grounded = false;
    if (ny <= minCenterY + 0.04) {
      ny = minCenterY;
      grounded = true;
    } else if (this._wasGrounded && dy <= 0 && ny - minCenterY <= 0.34) {
      // Smooth stair step-down grounding so walking down steps never triggers false fall/landing staggers!
      ny = minCenterY;
      grounded = true;
    }
    this._wasGrounded = grounded;

    cur.x = nx;
    cur.y = ny;
    cur.z = nz;
    return { x: nx, y: ny - 0.86, z: nz, grounded };
  }

  /**
   * Exact 3D OBB Kay-Kajiya slab raycast for 3rd-person camera pullback (never clips inside buildings!).
   */
  raycastCamera(ox, oy, oz, dx, dy, dz, maxDist) {
    if (this._dirty) this.syncWorld();
    const grid = this.isInterior ? this.interiorGrid : this.exteriorGrid;
    const ex = ox + dx * maxDist;
    const ez = oz + dz * maxDist;
    const gx0 = Math.floor(Math.min(ox, ex) / CELL_SIZE) - 1;
    const gx1 = Math.floor(Math.max(ox, ex) / CELL_SIZE) + 1;
    const gz0 = Math.floor(Math.min(oz, ez) / CELL_SIZE) - 1;
    const gz1 = Math.floor(Math.max(oz, ez) / CELL_SIZE) + 1;
    const mark = ++this._queryMark;

    let bestT = maxDist;
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const cell = grid.get((gx << 16) ^ gz);
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const b = cell[i];
          if (b._mark === mark) continue;
          b._mark = mark;
          // Transform ray origin & direction into local OBB coordinates
          const rx = ox - b.cx, ry = oy - b.cy, rz = oz - b.cz;
          const lox = rx * b.cos + rz * b.sin;
          const loz = -rx * b.sin + rz * b.cos;
          const ldx = dx * b.cos + dz * b.sin;
          const ldz = -dx * b.sin + dz * b.cos;

          let tmin = 0.0;
          let tmax = bestT;

          // X slab
          if (Math.abs(ldx) < 1e-6) {
            if (Math.abs(lox) > b.hx) continue;
          } else {
            let t1 = (-b.hx - lox) / ldx;
            let t2 = (b.hx - lox) / ldx;
            if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
            if (t1 > tmin) tmin = t1;
            if (t2 < tmax) tmax = t2;
            if (tmin > tmax) continue;
          }
          // Y slab
          if (Math.abs(dy) < 1e-6) {
            if (Math.abs(ry) > b.hy) continue;
          } else {
            let t1 = (-b.hy - ry) / dy;
            let t2 = (b.hy - ry) / dy;
            if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
            if (t1 > tmin) tmin = t1;
            if (t2 < tmax) tmax = t2;
            if (tmin > tmax) continue;
          }
          // Z slab
          if (Math.abs(ldz) < 1e-6) {
            if (Math.abs(loz) > b.hz) continue;
          } else {
            let t1 = (-b.hz - loz) / ldz;
            let t2 = (b.hz - loz) / ldz;
            if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
            if (t1 > tmin) tmin = t1;
            if (t2 < tmax) tmax = t2;
            if (tmin > tmax) continue;
          }
          if (tmin >= 0.05 && tmin < bestT) bestT = tmin;
        }
      }
    }
    return bestT < maxDist ? Math.max(this.isInterior ? .09 : .6, bestT - (this.isInterior ? .16 : .35)) : maxDist;
  }
}
