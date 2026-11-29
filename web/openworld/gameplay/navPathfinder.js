// ============================================================================
// THE WEIRD WEST — Real Collision, Line-of-Sight & Bounded Grid A* Pathfinder
// Fixes enemies walking/shooting through solid building walls & fences:
//   - Per-agent clearance radius (rat 0.35m, human 0.65m, heavy/boss 1.15m)
//   - Swept axis-separated AABB collision resolution
//   - Slab ray-AABB Line-of-Sight & projectile-wall blocking
//   - Local 2.0m-cell 8-directional A* pathfinding around buildings & obstacles
//   - Developer navigation debug telemetry for [F3] overlay
// ============================================================================

export function pointBlockedByColliders(wx, wz, radius, colliders) {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (wx + radius > c.minX && wx - radius < c.maxX &&
        wz + radius > c.minZ && wz - radius < c.maxZ) {
      return c;
    }
  }
  return null;
}

// Strict axis-separated movement resolution against ALL solid building/wall/fence AABBs!
// Guarantees NO enemy, animal, or NPC can ever walk through a solid building wall.
export function resolveMovementWithColliders(wx, wz, targetX, targetZ, radius, colliders) {
  let rx = wx;
  let rz = wz;
  let hitX = false;
  let hitZ = false;

  // Sub-step long moves so high-speed charges cannot tunnel through thin walls!
  const dx = targetX - wx;
  const dz = targetZ - wz;
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(dist / Math.max(0.25, radius * 0.75)));
  const sx = dx / steps;
  const sz = dz / steps;

  for (let s = 0; s < steps; s++) {
    const tryX = rx + sx;
    if (!pointBlockedByColliders(tryX, rz, radius, colliders)) {
      rx = tryX;
    } else {
      hitX = true;
    }
    const tryZ = rz + sz;
    if (!pointBlockedByColliders(rx, tryZ, radius, colliders)) {
      rz = tryZ;
    } else {
      hitZ = true;
    }
  }
  return { x: rx, z: rz, blocked: hitX || hitZ, hitX, hitZ };
}

// 2D Slab Ray-AABB intersection test (for LOS checks & wall-blocking projectiles!)
export function segmentIntersectsAABB2D(ax, az, bx, bz, c, pad = 0) {
  const dx = bx - ax;
  const dz = bz - az;
  let tmin = 0.0;
  let tmax = 1.0;
  const minX = c.minX - pad, maxX = c.maxX + pad;
  const minZ = c.minZ - pad, maxZ = c.maxZ + pad;

  if (Math.abs(dx) < 1e-6) {
    if (ax < minX || ax > maxX) return false;
  } else {
    let t1 = (minX - ax) / dx;
    let t2 = (maxX - ax) / dx;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  if (Math.abs(dz) < 1e-6) {
    if (az < minZ || az > maxZ) return false;
  } else {
    let t1 = (minZ - az) / dz;
    let t2 = (maxZ - az) / dz;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  return tmin <= tmax && tmax >= 0 && tmin <= 1;
}

// True Line-of-Sight check (separate from pathfinding! Enemies may hear/track around walls
// without being able to shoot through solid buildings!)
export function hasLineOfSight(ax, az, bx, bz, colliders, rayY = 1.4) {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    // Ignore short fences below chest height for bullets/vision if clearly below rayY
    if (c.maxY !== undefined && c.maxY < rayY - 0.15) continue;
    if (segmentIntersectsAABB2D(ax, az, bx, bz, c, 0.05)) return false;
  }
  return true;
}

export function segmentHitsSolidWall(ax, ay, az, bx, by, bz, colliders) {
  const midY = (ay + by) * 0.5;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.minY !== undefined && midY < c.minY - 0.2) continue;
    if (c.maxY !== undefined && midY > c.maxY + 0.1) continue;
    if (segmentIntersectsAABB2D(ax, az, bx, bz, c, 0.08)) return c;
  }
  return null;
}

// Fast bounded local Grid A* Pathfinder around buildings, fences & dungeon walls!
// Respects per-agent clearance radius (`rat: 0.35`, `human: 0.65`, `boss: 1.15`).
export function findPathAStar(startX, startZ, goalX, goalZ, radius, colliders, opts = {}) {
  const cell = opts.cellSize || 2.0;
  const maxExpansions = opts.maxExpansions || 260;

  // Fast path: straight unobstructed corridor!
  let directClear = true;
  for (let i = 0; i < colliders.length; i++) {
    if (segmentIntersectsAABB2D(startX, startZ, goalX, goalZ, colliders[i], radius + 0.15)) {
      directClear = false;
      break;
    }
  }
  if (directClear) {
    return { ok: true, direct: true, path: [{ x: goalX, z: goalZ }], expanded: 0 };
  }

  const sx = Math.round(startX / cell);
  const sz = Math.round(startZ / cell);
  const gx = Math.round(goalX / cell);
  const gz = Math.round(goalZ / cell);

  const keyOf = (x, z) => (x + 32768) * 65536 + (z + 32768);
  const startKey = keyOf(sx, sz);
  const goalKey = keyOf(gx, gz);
  const blockedCache = new Map();

  const isCellBlocked = (cx, cz) => {
    const k = keyOf(cx, cz);
    if (blockedCache.has(k)) return blockedCache.get(k);
    const wx = cx * cell, wz = cz * cell;
    let blk = !!pointBlockedByColliders(wx, wz, radius + 0.12, colliders);
    if (!blk && opts.extraBlockFn) blk = !!opts.extraBlockFn(wx, wz);
    blockedCache.set(k, blk);
    return blk;
  };

  // If the exact goal cell is inside a collider margin (e.g. player hugging wall), snap to nearest free neighbor
  let targetX = gx, targetZ = gz;
  if (isCellBlocked(targetX, targetZ)) {
    let bestD = Infinity;
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (!isCellBlocked(gx + dx, gz + dz)) {
          const d = dx * dx + dz * dz;
          if (d < bestD) { bestD = d; targetX = gx + dx; targetZ = gz + dz; }
        }
      }
    }
  }
  const targetKey = keyOf(targetX, targetZ);

  const gScore = new Map([[startKey, 0]]);
  const cameFrom = new Map();
  const closed = new Set();
  const open = [{ x: sx, z: sz, k: startKey, f: Math.hypot(targetX - sx, targetZ - sz) }];

  const dirs = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414],
  ];

  let expanded = 0;
  let bestPartial = open[0];
  let bestPartialH = bestPartial.f;

  while (open.length > 0 && expanded < maxExpansions) {
    // Pop lowest f-score node
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open.splice(bestIdx, 1)[0];
    if (closed.has(cur.k)) continue;
    closed.add(cur.k);
    expanded++;

    const hCur = Math.hypot(targetX - cur.x, targetZ - cur.z);
    if (hCur < bestPartialH) { bestPartialH = hCur; bestPartial = cur; }

    if (cur.k === targetKey || hCur <= 1.1) {
      return { ok: true, direct: false, path: reconstructPath(cameFrom, cur, cell, goalX, goalZ), expanded };
    }

    const curG = gScore.get(cur.k) ?? 0;
    for (let d = 0; d < dirs.length; d++) {
      const [dx, dz, cost] = dirs[d];
      const nx = cur.x + dx;
      const nz = cur.z + dz;
      const nk = keyOf(nx, nz);
      if (closed.has(nk)) continue;
      if (Math.abs(nx - sx) > 22 || Math.abs(nz - sz) > 22) continue;
      if (nk !== targetKey && isCellBlocked(nx, nz)) continue;
      // Prevent diagonal corner-cutting through solid building edges!
      if (dx !== 0 && dz !== 0) {
        if (isCellBlocked(cur.x + dx, cur.z) || isCellBlocked(cur.x, cur.z + dz)) continue;
      }
      const ng = curG + cost;
      if (ng < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, ng);
        cameFrom.set(nk, cur);
        open.push({ x: nx, z: nz, k: nk, f: ng + Math.hypot(targetX - nx, targetZ - nz) });
      }
    }
  }

  // If completely walled off / unreachable, return partial valid stop waypoint & ok=false
  const partialPath = bestPartial.k !== startKey
    ? reconstructPath(cameFrom, bestPartial, cell, bestPartial.x * cell, bestPartial.z * cell)
    : [];
  return { ok: false, direct: false, blocked: true, path: partialPath, expanded };
}

function reconstructPath(cameFrom, endNode, cell, finalX, finalZ) {
  const rev = [];
  let cur = endNode;
  while (cur) {
    rev.push({ x: cur.x * cell, z: cur.z * cell });
    cur = cameFrom.get(cur.k);
  }
  rev.reverse();
  if (rev.length > 0) rev.shift(); // skip start cell
  if (rev.length > 0) {
    rev[rev.length - 1] = { x: finalX, z: finalZ };
  }
  return rev;
}
