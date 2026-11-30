// ============================================================================
// THE WEIRD WEST — Unified Frontier Settlement, Authentic Hillside Mine,
// Daggerfall LocationPrefab, Survivalism 3D Blueprints, Harvestable Crops,
// Animated Friendly NPCs & GIS-Validated Wilderness Prop Builder!
// ============================================================================

import { hash2i, hash3i } from '../engine/math.js';
import {
  CHUNK_SIZE, WATER_LEVEL, FRONTIER_LOCATIONS, RAILROAD_PATH, ROAD_PATHS,
} from './worldConfig.js';
import {
  sampleWorldHeight, sampleBiome, sampleRoadDistance, sampleRailDistance,
  sampleTerrainSlope, sampleRiverInfo,
} from './worldGen.js';
import { getWorldPrefabInstances } from './locationPrefabs.js';
import { getProceduralPoisForChunk } from './regionalPopulator.js';

export class BoxBatchBuilder {
  constructor(ox = 0, oz = 0) {
    this.ox = ox;
    this.oz = oz;
    this.buckets = new Map();
    this.structures = [];
  }

  registerStructure(meta) {
    if (!meta) return;
    this.structures.push(meta);
  }

  set offsetX(v) { this.ox = v; }
  get offsetX() { return this.ox; }
  set offsetZ(v) { this.oz = v; }
  get offsetZ() { return this.oz; }

  _bucket(texKey) {
    let b = this.buckets.get(texKey);
    if (!b) { b = { verts: [], indices: [], vcount: 0 }; this.buckets.set(texKey, b); }
    return b;
  }

  _quad(b, p0, p1, p2, p3, n, u0, v0, u1, v1, emit = 0) {
    const base = b.vcount;
    const pts = [[p0, u0, v0], [p1, u1, v0], [p2, u1, v1], [p3, u0, v1]];
    for (const [p, u, v] of pts) {
      b.verts.push(p[0] - this.ox, p[1], p[2] - this.oz, n[0], n[1], n[2], u, v, emit);
    }
    b.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    b.vcount += 4;
  }

  addBox(tex, x0, y0, z0, x1, y1, z1, tileScale = 0.25, emit = 0, faces = null) {
    const b = this._bucket(tex);
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), dz = Math.abs(z1 - z0);
    const ux = Math.max(0.25, dx * tileScale);
    const uy = Math.max(0.25, dy * tileScale);
    const uz = Math.max(0.25, dz * tileScale);
    const f = faces || { px: 1, nx: 1, py: 1, ny: 0, pz: 1, nz: 1 };
    if (f.pz) this._quad(b, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], 0, 0, ux, uy, emit);
    if (f.nz) this._quad(b, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], 0, 0, ux, uy, emit);
    if (f.px) this._quad(b, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], 0, 0, uz, uy, emit);
    if (f.nx) this._quad(b, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], 0, 0, uz, uy, emit);
    if (f.py) this._quad(b, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], 0, 0, ux, uz, emit);
    if (f.ny) this._quad(b, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], 0, 0, ux, uz, emit);
  }

  addRotBox(tex, cx, y0, cz, hx, y1, hz, rotY = 0, tileScale = 0.35, emit = 0) {
    if (!rotY || Math.abs(rotY) < 0.001) {
      this.addBox(tex, cx - hx, y0, cz - hz, cx + hx, y1, cz + hz, tileScale, emit, { px: 1, nx: 1, py: 1, ny: 1, pz: 1, nz: 1 });
      return;
    }
    const b = this._bucket(tex);
    const c = Math.cos(rotY), s = Math.sin(rotY);
    const rot = (lx, y, lz) => [cx + lx * c - lz * s, y, cz + lx * s + lz * c];
    const ux = Math.max(0.25, hx * 2 * tileScale);
    const uy = Math.max(0.25, Math.abs(y1 - y0) * tileScale);
    const uz = Math.max(0.25, hz * 2 * tileScale);
    const p000 = rot(-hx, y0, -hz), p100 = rot(hx, y0, -hz), p101 = rot(hx, y0, hz), p001 = rot(-hx, y0, hz);
    const p010 = rot(-hx, y1, -hz), p110 = rot(hx, y1, -hz), p111 = rot(hx, y1, hz), p011 = rot(-hx, y1, hz);
    this._quad(b, p001, p101, p111, p011, [-s, 0, c],  0, 0, ux, uy, emit);
    this._quad(b, p100, p000, p010, p110, [ s, 0, -c], 0, 0, ux, uy, emit);
    this._quad(b, p101, p100, p110, p111, [ c, 0, s],  0, 0, uz, uy, emit);
    this._quad(b, p000, p001, p011, p010, [-c, 0, -s], 0, 0, uz, uy, emit);
    this._quad(b, p011, p111, p110, p010, [ 0, 1, 0],  0, 0, ux, uz, emit);
    // Underside (ny) face so rotated roof decks, lintels & signboards are NEVER transparent sky from below!
    this._quad(b, p000, p100, p101, p001, [ 0, -1, 0], 0, 0, ux, uz, emit);
  }

  addSignQuad(tex, x0, y0, z, x1, y1, faceZ = 1, emit = 0.05) {
    const b = this._bucket(tex);
    if (faceZ >= 0) {
      this._quad(b, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], 0, 0, 1, 1, emit);
    } else {
      this._quad(b, [x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], [0, 0, -1], 0, 0, 1, 1, emit);
    }
  }

  addSideSignQuad(tex, x, y0, z0, y1, z1, faceX = 1, emit = 0.05) {
    const b = this._bucket(tex);
    if (faceX >= 0) {
      this._quad(b, [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], [1, 0, 0], 0, 0, 1, 1, emit);
    } else {
      this._quad(b, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [-1, 0, 0], 0, 0, 1, 1, emit);
    }
  }

  addPitchedRoof(tex, x0, y0, z0, x1, z1, peakH, tileScale = 0.35, gableTex = 'wood_wall') {
    const b = this._bucket(tex);
    const mx = (x0 + x1) * 0.5;
    const hw = Math.abs(x1 - x0) * 0.5;
    const len = Math.hypot(hw, peakH);
    const dz = Math.abs(z1 - z0);
    const nx = peakH / len, ny = hw / len;
    const u = Math.max(1, dz * tileScale), v = Math.max(1, len * tileScale);
    // Complete left & right pitched roof slopes + solid underside soffits (zero open holes!)
    this._quad(b, [x0, y0, z0], [x0, y0, z1], [mx, y0 + peakH, z1], [mx, y0 + peakH, z0], [-nx, ny, 0], 0, 0, u, v, 0);
    this._quad(b, [x1, y0, z1], [x1, y0, z0], [mx, y0 + peakH, z0], [mx, y0 + peakH, z1], [nx, ny, 0], 0, 0, u, v, 0);
    const bu = this._bucket('dark_timber');
    this._quad(bu, [x0, y0, z1], [x0, y0, z0], [mx, y0 + peakH, z0], [mx, y0 + peakH, z1], [ nx, -ny, 0], 0, 0, u, v, 0);
    this._quad(bu, [x1, y0, z0], [x1, y0, z1], [mx, y0 + peakH, z1], [mx, y0 + peakH, z0], [-nx, -ny, 0], 0, 0, u, v, 0);
    // Solid front & back triangular gable infill walls matching building wall planks!
    const bg = this._bucket(gableTex);
    const gu = Math.max(1, hw * 2 * tileScale), gv = Math.max(1, peakH * tileScale);
    this._quad(bg, [x0, y0, z1], [x1, y0, z1], [mx, y0 + peakH, z1], [mx, y0 + peakH, z1], [0, 0, 1], 0, 0, gu, gv, 0);
    this._quad(bg, [x1, y0, z0], [x0, y0, z0], [mx, y0 + peakH, z0], [mx, y0 + peakH, z0], [0, 0, -1], 0, 0, gu, gv, 0);
    // Clean continuous timber ridge cap sealing the peak seam
    this.addBox('dark_timber', mx - 0.14, y0 + peakH - 0.06, z0, mx + 0.14, y0 + peakH + 0.14, z1, 0.45);
  }

  // Structural 3D timber/rail beam connecting ANY two 3D joints (A -> B) cleanly
  // Used for diagonal X-bracing, ladder rails & rungs, slope-following fence rails, and trestle bents!
  addBeam(tex, x0, y0, z0, x1, y1, z1, halfW = 0.10, tileScale = 0.45, emit = 0) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.02) return;
    const fx = dx / len, fy = dy / len, fz = dz / len;
    // Pick stable reference up vector not collinear with beam axis
    let rx = 0, ry = 1, rz = 0;
    if (Math.abs(fy) > 0.92) { rx = 1; ry = 0; rz = 0; }
    // side = normalize(cross(f, r))
    let sx = fy * rz - fz * ry;
    let sy = fz * rx - fx * rz;
    let sz = fx * ry - fy * rx;
    const sl = Math.hypot(sx, sy, sz) || 1;
    sx /= sl; sy /= sl; sz /= sl;
    // up = cross(side, f)
    const ux = sy * fz - sz * fy;
    const uy = sz * fx - sx * fz;
    const uz = sx * fy - sy * fx;

    const pt = (ax, ay, az, os, ou) => [
      ax + sx * os + ux * ou,
      ay + sy * os + uy * ou,
      az + sz * os + uz * ou,
    ];
    const h = halfW;
    const a0 = pt(x0, y0, z0, -h, -h), a1 = pt(x0, y0, z0,  h, -h), a2 = pt(x0, y0, z0,  h,  h), a3 = pt(x0, y0, z0, -h,  h);
    const b0 = pt(x1, y1, z1, -h, -h), b1 = pt(x1, y1, z1,  h, -h), b2 = pt(x1, y1, z1,  h,  h), b3 = pt(x1, y1, z1, -h,  h);
    const b = this._bucket(tex);
    const uL = Math.max(0.25, len * tileScale);
    const uW = Math.max(0.20, h * 2 * tileScale);
    // 4 longitudinal beam faces (strictly outward winding!)
    this._quad(b, a1, b1, b2, a2, [ sx,  sy,  sz], 0, 0, uL, uW, emit);
    this._quad(b, b0, a0, a3, b3, [-sx, -sy, -sz], 0, 0, uL, uW, emit);
    this._quad(b, a2, b2, b3, a3, [ ux,  uy,  uz], 0, 0, uL, uW, emit);
    this._quad(b, b1, a1, a0, b0, [-ux, -uy, -uz], 0, 0, uL, uW, emit);
    // End caps
    this._quad(b, a0, a1, a2, a3, [-fx, -fy, -fz], 0, 0, uW, uW, emit);
    this._quad(b, b1, b0, b3, b2, [ fx,  fy,  fz], 0, 0, uW, uW, emit);
  }
}

// ============================================================================
// REAL 3D SOURCED FRONTIER PROPS & SURVIVALISM CONSTRUCTED STRUCTURES
// (Zero flat placeholder sprites or ugly cubes!)
// ============================================================================

export function addRealWorkbench(builder, colliders, wx, wz, rotY = 0) {
  const gy = sampleWorldHeight(wx, wz);
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const pt = (lx, lz) => [wx + lx * c - lz * s, wz + lx * s + lz * c];

  // Grounded Frontier Carpentry & Gunsmithing Workbench (Visual Inspection Fix #2):
  // - Thick hardwood plank tabletop (`planks` top + `dark_timber` beveled apron)
  // - 4 sturdy corner legs (0.12x0.12) anchored below terrain + lower storage shelf
  // - Back tool backboard with iron gunsmith vise & neatly arranged wooden tray
  builder.addRotBox('dark_timber', wx, gy + 0.80, wz, 0.96, gy + 0.90, 0.48, rotY, 0.45);
  builder.addRotBox('planks',      wx, gy + 0.90, wz, 1.02, gy + 1.02, 0.54, rotY, 0.42);
  builder.addRotBox('fist_planks', wx, gy + 0.24, wz, 0.88, gy + 0.34, 0.40, rotY, 0.45);
  for (const [lx, lz] of [[-0.84, -0.38], [0.84, -0.38], [-0.84, 0.38], [0.84, 0.38]]) {
    const [px, pz] = pt(lx, lz);
    builder.addRotBox('dark_timber', px, gy - 0.22, pz, 0.10, gy + 0.90, 0.10, rotY, 0.50);
  }
  // Rear tool rail backboard & mounted iron vise on left corner (never floating or red-blocky!)
  const [bx, bz] = pt(0, -0.46);
  builder.addRotBox('wood_wall', bx, gy + 1.02, bz, 0.98, gy + 1.44, 0.06, rotY, 0.45);
  const [vx, vz] = pt(-0.72, 0.44);
  builder.addRotBox('bank_stone', vx, gy + 0.98, vz, 0.16, gy + 1.20, 0.14, rotY, 0.65);
  const [tx, tz] = pt(0.55, -0.14);
  builder.addRotBox('surv_woodbox', tx, gy + 1.02, tz, 0.26, gy + 1.18, 0.20, rotY, 0.70);

  colliders.push({ minX: wx - 1.04, maxX: wx + 1.04, minY: gy, maxY: gy + 1.25, minZ: wz - 0.62, maxZ: wz + 0.62 });
  builder.registerStructure({
    id: `workbench_${Math.round(wx)}_${Math.round(wz)}`, name: 'Crafting Workbench', kind: 'station',
    x0: wx - 1.04, y0: gy, z0: wz - 0.62, x1: wx + 1.04, y1: gy + 1.44, z1: wz + 0.62,
    groundY: gy, foundationMinY: gy - 0.22, roofY: gy + 1.44, doorway: null, texKey: 'planks',
  });
}

export function addRealFurnace(builder, colliders, lights, wx, wz, rotY = 0, lit = true, sprites = null, id = '') {
  const gy = sampleWorldHeight(wx, wz);
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const pt = (lx, lz) => [wx + lx * c - lz * s, wz + lx * s + lz * c];

  // Grounded 3D Recessed Masonry Frontier Smelter Forge (Visual Inspection Fix #2):
  // Replaces flat bright yellow block with real stone firebox piers framing a deep 3D recessed hearth!
  // 1. Wide stone plinth anchored cleanly into ground
  builder.addRotBox('bank_stone', wx, gy - 0.30, wz, 0.92, gy + 0.32, 0.78, rotY, 0.40);
  // 2. Back masonry wall + Left & Right firebox stone piers framing a real 0.56m-deep open hearth!
  const [bkX, bkZ] = pt(0, -0.44);
  builder.addRotBox('surv_stonebox', bkX, gy + 0.32, bkZ, 0.86, gy + 1.48, 0.28, rotY, 0.45);
  const [lfX, lfZ] = pt(-0.62, 0.14);
  builder.addRotBox('surv_stonebox', lfX, gy + 0.32, lfZ, 0.26, gy + 1.48, 0.58, rotY, 0.45);
  const [rtX, rtZ] = pt(0.62, 0.14);
  builder.addRotBox('surv_stonebox', rtX, gy + 0.32, rtZ, 0.26, gy + 1.48, 0.58, rotY, 0.45);
  // 3. Stone lintel hood & tapered chimney flue rising above the firebox
  builder.addRotBox('bank_stone',    wx, gy + 1.24, wz, 0.90, gy + 1.56, 0.76, rotY, 0.42);
  builder.addRotBox('surv_stonebox', wx, gy + 1.56, wz, 0.58, gy + 2.10, 0.54, rotY, 0.48);
  builder.addRotBox('bank_stone',    wx, gy + 2.10, wz, 0.40, gy + 2.92, 0.38, rotY, 0.50);
  // Chimney rim cap
  builder.addRotBox('dark_timber',   wx, gy + 2.90, wz, 0.46, gy + 3.00, 0.44, rotY, 0.55);

  // 4. Deep recessed glowing ember bed + dark iron grate bars inside hearth opening (NEVER a flat outer square!)
  const [hbX, hbZ] = pt(0, 0.08);
  builder.addRotBox(lit ? 'surv_furnace' : 'cave_rock', hbX, gy + 0.34, hbZ, 0.34, gy + 0.54, 0.28, rotY, 0.65, lit ? 0.38 : 0.0);
  for (const gx of [-0.22, 0.0, 0.22]) {
    const [bx, bz] = pt(gx, 0.52);
    builder.addRotBox('dark_timber', bx, gy + 0.34, bz, 0.035, gy + 1.22, 0.035, rotY, 0.70);
  }
  if (lit) {
    if (sprites) {
      const [fx, fz] = pt(0, 0.16);
      sprites.push({ id: `${id || 'furn'}_flame`, tex: 'campfire', animAlt: 'campfire_f2', wx: fx, wy: gy + 0.44, wz: fz, w: 0.62, h: 0.68, emissive: true, mounted: true });
    }
    lights.push({ wx: hbX, wy: gy + 0.92, wz: hbZ + 0.25, range: 13, color: [1.0, 0.48, 0.16] });
  }
  colliders.push({ minX: wx - 0.94, maxX: wx + 0.94, minY: gy, maxY: gy + 2.9, minZ: wz - 0.82, maxZ: wz + 0.82 });
  builder.registerStructure({
    id: `furnace_${Math.round(wx)}_${Math.round(wz)}`, name: 'Smelter Furnace', kind: 'station',
    x0: wx - 0.94, y0: gy, z0: wz - 0.82, x1: wx + 0.94, y1: gy + 3.0, z1: wz + 0.82,
    groundY: gy, foundationMinY: gy - 0.30, roofY: gy + 3.0, doorway: null, texKey: 'surv_stonebox',
  });
}

export function addRealStoneWall(builder, colliders, wx, wz, rotY = 0) {
  const gy = sampleWorldHeight(wx, wz);
  builder.addRotBox('bank_stone',    wx, gy - 0.35, wz, 1.85, gy + 0.55, 0.46, rotY, 0.36);
  builder.addRotBox('surv_stonebox', wx, gy + 0.55, wz, 1.80, gy + 2.05, 0.40, rotY, 0.38);
  builder.addRotBox('bank_stone',    wx, gy + 2.05, wz, 1.86, gy + 2.24, 0.46, rotY, 0.42);
  colliders.push({ minX: wx - 1.80, maxX: wx + 1.80, minY: gy - 0.5, maxY: gy + 2.25, minZ: wz - 0.95, maxZ: wz + 0.95 });
}

export function addRealDoor(builder, colliders, wx, wz, rotY = 0, isOpen = false) {
  const gy = sampleWorldHeight(wx, wz);
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const pt = (lx, lz) => [wx + lx * c - lz * s, wz + lx * s + lz * c];
  // Solid Timber Doorframe Posts & Lintel (DECORATE.CDOOR!)
  const [lX, lZ] = pt(-1.15, 0);
  const [rX, rZ] = pt(1.15, 0);
  builder.addRotBox('dark_timber', lX, gy - 0.35, lZ, 0.18, gy + 2.45, 0.24, rotY, 0.45);
  builder.addRotBox('dark_timber', rX, gy - 0.35, rZ, 0.18, gy + 2.45, 0.24, rotY, 0.45);
  builder.addRotBox('dark_timber', wx, gy + 2.25, wz, 1.38, gy + 2.52, 0.26, rotY, 0.45);
  if (isOpen) {
    // Swung open 85 degrees around left hinge post — walkable clear doorway!
    const [dX, dZ] = pt(-1.02, 0.95);
    builder.addRotBox('fist_planks', dX, gy + 0.04, dZ, 0.12, gy + 2.24, 0.95, rotY, 0.42);
  } else {
    // Closed solid timber door leaf blocking enemies & bullets!
    builder.addRotBox('fist_planks', wx, gy + 0.04, wz, 0.98, gy + 2.24, 0.12, rotY, 0.42);
    colliders.push({ minX: wx - 1.15, maxX: wx + 1.15, minY: gy - 0.5, maxY: gy + 2.4, minZ: wz - 0.55, maxZ: wz + 0.55 });
  }
}

export function addRealSpikes(builder, wx, wz, rotY = 0) {
  const gy = sampleWorldHeight(wx, wz);
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const pt = (lx, lz) => [wx + lx * c - lz * s, wz + lx * s + lz * c];
  builder.addRotBox('dark_timber', wx, gy - 0.12, wz, 1.45, gy + 0.22, 0.32, rotY, 0.45);
  for (const sx of [-1.05, -0.35, 0.35, 1.05]) {
    const [bX, bZ] = pt(sx, -0.25);
    const [tX, tZ] = pt(sx, 0.55);
    builder.addBeam('fist_planks', bX, gy + 0.10, bZ, tX, gy + 1.18, tZ, 0.075);
  }
}

export function addRealFarmPlot(builder, sprites, wx, wz, rotY = 0, growthStage = 0, id = 'farm') {
  const gy = sampleWorldHeight(wx, wz);
  // Framed timber raised bed + rich dark soil bed + visible growing frontier crops!
  builder.addRotBox('dark_timber', wx, gy - 0.15, wz, 1.55, gy + 0.26, 1.25, rotY, 0.45);
  builder.addRotBox('cave_rock',   wx, gy + 0.12, wz, 1.40, gy + 0.28, 1.10, rotY, 0.55);
  const tex = growthStage >= 2 ? 'carrots_food' : growthStage >= 1 ? 'berry_bush' : 'sapling_1';
  const sc = growthStage >= 2 ? 1.05 : growthStage >= 1 ? 0.78 : 0.48;
  for (const [ox, oz] of [[-0.65, -0.42], [0.65, -0.42], [-0.65, 0.42], [0.65, 0.42]]) {
    const c = Math.cos(rotY), s = Math.sin(rotY);
    const px = wx + ox * c - oz * s;
    const pz = wz + ox * s + oz * c;
    sprites.push({ id: `${id}_crop_${ox}_${oz}`, tex, wx: px, wy: gy + 0.26, wz: pz, w: 0.85 * sc, h: 0.75 * sc });
  }
}

export function addRealChest(builder, colliders, wx, wz, rotY = 0) {
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const pt = (lx, lz) => [wx + lx * c - lz * s, wz + lx * s + lz * c];
  const samplePts = [[wx, wz], pt(-0.78, -0.48), pt(0.78, -0.48), pt(-0.78, 0.48), pt(0.78, 0.48)];
  let minY = Infinity, maxY = -Infinity;
  for (const [sx, sz] of samplePts) {
    const sy = sampleWorldHeight(sx, sz);
    if (sy < minY) minY = sy;
    if (sy > maxY) maxY = sy;
  }
  const baseY = maxY - 0.02;
  // Grounded stone/timber leveling crib if placed on sloped soil (NEVER hangs horizontally off hillsides!)
  if (maxY - minY > 0.10) {
    builder.addRotBox('dark_timber', wx, minY - 0.55, wz, 0.84, baseY + 0.04, 0.54, rotY, 0.55);
  }
  // Real 3D banded Frontier Supply / Stash Chest (Survivalism surv_woodbox + dark_timber lid bevel!)
  builder.addRotBox('surv_woodbox', wx, baseY - 0.08, wz, 0.78, baseY + 0.78, 0.48, rotY, 0.65);
  builder.addRotBox('dark_timber',  wx, baseY + 0.78, wz, 0.82, baseY + 0.94, 0.52, rotY, 0.55);
  colliders.push({ minX: wx - 0.82, maxX: wx + 0.82, minY: minY - 0.2, maxY: baseY + 0.95, minZ: wz - 0.6, maxZ: wz + 0.6 });
}

export function addRealCampfire(builder, sprites, lights, wx, wz, id) {
  const gy = sampleWorldHeight(wx, wz);
  // 3D Stone Fire-Ring — each boulder hugs its own local terrain height cleanly!
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sx = wx + Math.cos(a) * 0.72;
    const sz = wz + Math.sin(a) * 0.72;
    const sy = sampleWorldHeight(sx, sz);
    builder.addBox('cave_rock', sx - 0.22, sy - 0.22, sz - 0.22, sx + 0.22, sy + 0.22, sz + 0.22, 0.6);
  }
  builder.addBox('surv_woodbox', wx - 0.35, gy - 0.14, wz - 0.35, wx + 0.35, gy + 0.18, wz + 0.35, 0.8);
  sprites.push({ id, tex: 'campfire', animAlt: 'campfire_f2', wx, wy: gy + 0.04, wz, w: 1.55, h: 1.75, emissive: true });
  lights.push({ wx, wy: gy + 1.35, wz, range: 17, color: [1.0, 0.55, 0.18] });
}

export function addRealBedroll(builder, wx, wz, rotY = 0, floorYOverride = null) {
  const gy = floorYOverride !== null ? floorYOverride : sampleWorldHeight(wx, wz);
  // Real 3D quilted Survivalism CC-BY bedroll + rolled canvas pillow bolster!
  builder.addRotBox('surv_bed', wx, gy - 0.04, wz, 0.55, gy + 0.24, 1.05, rotY, 0.55);
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const px = wx - (-0.80) * s, pz = wz + (-0.80) * c;
  builder.addRotBox('fist_planks', px, gy + 0.18, pz, 0.50, gy + 0.38, 0.22, rotY, 0.6);
}

export function addRealSignpost(builder, wx, wz, rotY = 0) {
  const gy = sampleWorldHeight(wx, wz);
  // Real 3D Timber Frontier Crossroads Signpost (post + two directional signboards + base stones!)
  builder.addRotBox('dark_timber', wx, gy - 0.3, wz, 0.13, gy + 2.85, 0.13, rotY, 0.5);
  builder.addRotBox('fist_planks', wx + 0.45 * Math.cos(rotY), gy + 2.25, wz + 0.45 * Math.sin(rotY), 0.72, gy + 2.58, 0.07, rotY, 0.55);
  builder.addRotBox('fist_planks', wx - 0.40 * Math.cos(rotY + 0.6), gy + 1.80, wz - 0.40 * Math.sin(rotY + 0.6), 0.66, gy + 2.12, 0.07, rotY + 0.6, 0.55);
  builder.addBox('cave_rock', wx - 0.34, gy - 0.1, wz - 0.34, wx + 0.34, gy + 0.22, wz + 0.34, 0.6);
}

export function addRealShrine(builder, sprites, lights, wx, wz, id, glowColor = [0.75, 0.34, 1.0]) {
  const corners = [
    [wx, wz], [wx - 1.35, wz - 1.35], [wx + 1.35, wz - 1.35],
    [wx - 1.35, wz + 1.35], [wx + 1.35, wz + 1.35],
  ];
  let minY = Infinity, maxY = -Infinity;
  for (const [sx, sz] of corners) {
    const sy = sampleWorldHeight(sx, sz);
    if (sy < minY) minY = sy;
    if (sy > maxY) maxY = sy;
  }
  const baseY = maxY;
  // Real carved stone stepped altar plinth anchored cleanly below lowest terrain corner!
  builder.addBox('dfu_dungeon_stone', wx - 1.35, minY - 1.2, wz - 1.35, wx + 1.35, baseY + 0.45, wz + 1.35, 0.4);
  builder.addBox('bank_stone',        wx - 0.85, baseY + 0.45, wz - 0.85, wx + 0.85, baseY + 0.92, wz + 0.85, 0.45);
  sprites.push({ id, tex: 'shrine_altar', wx, wy: baseY + 0.90, wz, w: 1.65, h: 2.45, emissive: true, mounted: true });
  // Flank every Frontier Shrine with authentic DFU rmb-resource-pack gothic statue + Beautiful Doom arcane torch + BLOOM grimoire!
  sprites.push({ id: `${id}_stL`, tex: 'dfu_statue_reaper', wx: wx - 2.05, wy: sampleWorldHeight(wx - 2.05, wz - 0.6), wz: wz - 0.6, w: 1.05, h: 2.45 });
  sprites.push({ id: `${id}_stR`, tex: 'dfu_statue_bronze', wx: wx + 2.05, wy: sampleWorldHeight(wx + 2.05, wz - 0.6), wz: wz - 0.6, w: 1.05, h: 2.45 });
  sprites.push({ id: `${id}_tL`,  tex: 'bd_torch_blue',     wx: wx - 1.55, wy: sampleWorldHeight(wx - 1.55, wz + 1.35), wz: wz + 1.35, w: 0.62, h: 1.95, emissive: true });
  sprites.push({ id: `${id}_tR`,  tex: 'bd_torch_blue',     wx: wx + 1.55, wy: sampleWorldHeight(wx + 1.55, wz + 1.35), wz: wz + 1.35, w: 0.62, h: 1.95, emissive: true });
  sprites.push({ id: `${id}_tome`,tex: 'bloom_unholy_tome', wx: wx + 0.55, wy: baseY + 0.92, wz: wz + 0.50, w: 0.58, h: 0.36, mounted: true });
  lights.push({ wx, wy: baseY + 2.6, wz, range: 18, color: glowColor });
}

export function addRealTimberCabin(builder, colliders, lights, wx, wz, rotY = 0) {
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const pt = (lx, lz) => [wx + lx * c - lz * s, wz + lx * s + lz * c];

  // Multi-corner slope-grounded foundation sampling (ZERO floating overhang, ZERO terrain bleeding into cabin floor!)
  const footprintCorners = [
    [wx, wz], pt(-2.25, -2.05), pt(2.25, -2.05), pt(-2.25, 2.05), pt(2.25, 2.05),
  ];
  let minY = Infinity, maxY = -Infinity;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [sx, sz] of footprintCorners) {
    const sy = sampleWorldHeight(sx, sz);
    if (sy < minY) minY = sy;
    if (sy > maxY) maxY = sy;
    if (sx < minX) minX = sx;
    if (sx > maxX) maxX = sx;
    if (sz < minZ) minZ = sz;
    if (sz > maxZ) maxZ = sz;
  }
  const baseY = maxY + 0.04;
  const foundationMinY = minY - 1.65;
  const floorTopY = baseY + 0.18;
  const wallTopY = floorTopY + 2.80;
  const roofTopY = wallTopY + 0.44;

  // Solid stone foundation skirt + timber floor deck seated squarely above highest corner
  builder.addRotBox('bank_stone', wx, foundationMinY, wz, 2.24, baseY + 0.02, 2.04, rotY, 0.35);
  builder.addRotBox('planks', wx, baseY, wz, 2.20, floorTopY, 2.00, rotY, 0.35);

  // Back wall + left & right walls (front doorway cleanly open with lintel & corner posts!)
  const [bx, bz] = pt(0, -1.82);
  builder.addRotBox('fist_planks', bx, floorTopY, bz, 2.12, wallTopY, 0.18, rotY, 0.3);
  const [lx, lz] = pt(-1.94, 0);
  builder.addRotBox('fist_planks', lx, floorTopY, lz, 0.18, wallTopY, 1.96, rotY, 0.3);
  const [rx, rz] = pt(1.94, 0);
  builder.addRotBox('fist_planks', rx, floorTopY, rz, 0.18, wallTopY, 1.96, rotY, 0.3);

  // Front load-bearing timber corner posts + front eaves header beam sealing wall-to-roof seam!
  const [f1x, f1z] = pt(-1.90, 1.82);
  const [f2x, f2z] = pt(1.90, 1.82);
  const [fhx, fhz] = pt(0, 1.82);
  builder.addRotBox('dark_timber', f1x, floorTopY, f1z, 0.16, wallTopY, 0.16, rotY, 0.5);
  builder.addRotBox('dark_timber', f2x, floorTopY, f2z, 0.16, wallTopY, 0.16, rotY, 0.5);
  builder.addRotBox('dark_timber', fhx, wallTopY - 0.24, fhz, 2.10, wallTopY, 0.18, rotY, 0.45);

  // Closed 6-face overhanging timber shingle roof deck + dark timber ridge cap
  builder.addRotBox('roof_shingle', wx, wallTopY - 0.02, wz, 2.42, roofTopY, 2.24, rotY, 0.35);
  builder.addRotBox('dark_timber', wx, roofTopY - 0.04, wz, 2.48, roofTopY + 0.12, 0.24, rotY, 0.45);

  // Built-in bedroll resting squarely atop cabin floor (NOT buried in raw terrain!)
  const [bdx, bdz] = pt(-0.85, -0.5);
  addRealBedroll(builder, bdx, bdz, rotY, floorTopY + 0.02);
  lights.push({ wx, wy: floorTopY + 2.35, wz, range: 16, color: [1.0, 0.72, 0.32] });

  // Solid rotated-endpoint AABB colliders for ALL 3 cabin walls (back, left, right)!
  const pushWallCol = (ax0, az0, ax1, az1, pad = 0.24) => {
    const [p0x, p0z] = pt(ax0, az0);
    const [p1x, p1z] = pt(ax1, az1);
    colliders.push({
      minX: Math.min(p0x, p1x) - pad, maxX: Math.max(p0x, p1x) + pad,
      minY: foundationMinY, maxY: wallTopY,
      minZ: Math.min(p0z, p1z) - pad, maxZ: Math.max(p0z, p1z) + pad,
    });
  };
  pushWallCol(-2.05, -1.82, 2.05, -1.82, 0.26);
  pushWallCol(-1.94, -1.90, -1.94, 1.90, 0.26);
  pushWallCol( 1.94, -1.90,  1.94, 1.90, 0.26);

  // Register cabin in structure telemetry so World QA validators inspect every procedural & built cabin!
  const [dwx, dwz] = pt(0, 1.82);
  builder.registerStructure({
    id: `cabin_${Math.round(wx)}_${Math.round(wz)}`,
    name: 'Frontier Timber Cabin',
    kind: 'cabin',
    x0: minX, y0: baseY, z0: minZ, x1: maxX, y1: roofTopY + 0.12, z1: maxZ,
    groundY: baseY,
    foundationMinY,
    roofY: wallTopY,
    doorway: { wx: dwx, wy: floorTopY, wz: dwz, width: 3.48, height: 2.56 },
    texKey: 'fist_planks',
  });
}

export function addRealWatchtower(builder, colliders, lights, wx, wz, rotY = 0) {
  // Structurally Sound Frontier Watchtower (Visual Inspection Fix #3):
  // - 4 slope-grounded stone footing piers anchored below lowest terrain corner
  // - 4 thick continuous load-bearing vertical posts at ±1.76 rising cleanly into roof headers
  // - Horizontal mid-height ledger girts tying all 4 posts cleanly with framed X-bracing strictly
  //   between posts (ZERO floating planks or cantilevered beams sticking past corner posts!)
  // - Deck rim beams & flush plank deck seated squarely on top of the 4 posts (modest 0.16m eave
  //   supported by angled knee corbels), closed solid parapet, and grounded timber ladder!
  const postOff = 1.76;
  const corners = [
    [wx - postOff, wz - postOff],
    [wx + postOff, wz - postOff],
    [wx - postOff, wz + postOff],
    [wx + postOff, wz + postOff],
  ];
  let minY = sampleWorldHeight(wx, wz), maxY = minY;
  for (const [cx, cz] of corners) {
    const cy = sampleWorldHeight(cx, cz);
    if (cy < minY) minY = cy;
    if (cy > maxY) maxY = cy;
  }
  const baseY = maxY;
  const midY  = baseY + 2.15;
  const deckY = baseY + 4.15;
  const roofY = deckY + 2.65;

  // 1. Grounded stone foundation piers & continuous heavy timber corner posts (±1.76)
  for (const [cx, cz] of corners) {
    builder.addBox('bank_stone',  cx - 0.34, minY - 1.8, cz - 0.34, cx + 0.34, baseY + 0.36, cz + 0.34, 0.45);
    builder.addBox('dark_timber', cx - 0.17, baseY + 0.24, cz - 0.17, cx + 0.17, roofY, cz + 0.17, 0.45);
  }

  // 2. Horizontal mid-height ledger girts tying all 4 corner posts cleanly on N, W, E bays
  builder.addBox('dark_timber', wx - postOff, midY - 0.10, wz - postOff - 0.10, wx + postOff, midY + 0.10, wz - postOff + 0.10, 0.45);
  builder.addBox('dark_timber', wx - postOff - 0.10, midY - 0.10, wz - postOff, wx - postOff + 0.10, midY + 0.10, wz + postOff, 0.45);
  builder.addBox('dark_timber', wx + postOff - 0.10, midY - 0.10, wz - postOff, wx + postOff + 0.10, midY + 0.10, wz + postOff, 0.45);

  // Framed 2-tier diagonal structural X-bracing strictly between post centerlines (ZERO overhangs!)
  const tiers = [[baseY + 0.40, midY], [midY, deckY - 0.16]];
  for (const [bY, tY] of tiers) {
    builder.addBeam('dark_timber', wx - postOff, bY, wz - postOff, wx + postOff, tY, wz - postOff, 0.07);
    builder.addBeam('dark_timber', wx + postOff, bY, wz - postOff, wx - postOff, tY, wz - postOff, 0.07);
    builder.addBeam('dark_timber', wx - postOff, bY, wz - postOff, wx - postOff, tY, wz + postOff, 0.07);
    builder.addBeam('dark_timber', wx - postOff, bY, wz + postOff, wx - postOff, tY, wz - postOff, 0.07);
    builder.addBeam('dark_timber', wx + postOff, bY, wz - postOff, wx + postOff, tY, wz + postOff, 0.07);
    builder.addBeam('dark_timber', wx + postOff, bY, wz + postOff, wx + postOff, tY, wz - postOff, 0.07);
  }

  // 3. Load-bearing deck rim girders seated DIRECTLY atop the 4 corner posts (±1.92) + center joist
  builder.addBox('dark_timber', wx - 1.92, deckY - 0.24, wz - 1.92, wx + 1.92, deckY, wz - 1.60, 0.40);
  builder.addBox('dark_timber', wx - 1.92, deckY - 0.24, wz + 1.60, wx + 1.92, deckY, wz + 1.92, 0.40);
  builder.addBox('dark_timber', wx - 1.92, deckY - 0.24, wz - 1.92, wx - 1.60, deckY, wz + 1.92, 0.40);
  builder.addBox('dark_timber', wx + 1.60, deckY - 0.24, wz - 1.92, wx + 1.92, deckY, wz + 1.92, 0.40);
  builder.addBox('dark_timber', wx - 1.76, deckY - 0.22, wz - 0.14, wx + 1.76, deckY, wz + 0.14, 0.45);

  // 4. Flush plank observation deck aligned tightly with the load-bearing frame (±1.98)
  builder.addBox('planks', wx - 1.98, deckY, wz - 1.98, wx + 1.98, deckY + 0.24, wz + 1.98, 0.36);

  // 5. Solid plank parapet walls seated flush on deck edge + handrail cap, with clean South ladder gap
  const paraB = deckY + 0.24, paraT = deckY + 1.18;
  builder.addBox('fist_planks', wx - 1.94, paraB, wz - 1.94, wx + 1.94, paraT, wz - 1.76, 0.35);
  builder.addBox('fist_planks', wx - 1.94, paraB, wz - 1.94, wx - 1.76, paraT, wz + 1.94, 0.35);
  builder.addBox('fist_planks', wx + 1.76, paraB, wz - 1.94, wx + 1.94, paraT, wz + 1.94, 0.35);
  builder.addBox('fist_planks', wx - 1.94, paraB, wz + 1.76, wx - 0.56, paraT, wz + 1.94, 0.35);
  builder.addBox('fist_planks', wx + 0.56, paraB, wz + 1.76, wx + 1.94, paraT, wz + 1.94, 0.35);
  builder.addBox('dark_timber', wx - 2.00, paraT, wz - 2.00, wx + 2.00, paraT + 0.11, wz - 1.72, 0.45);
  builder.addBox('dark_timber', wx - 2.00, paraT, wz - 2.00, wx - 1.72, paraT + 0.11, wz + 2.00, 0.45);
  builder.addBox('dark_timber', wx + 1.72, paraT, wz - 2.00, wx + 2.00, paraT + 0.11, wz + 2.00, 0.45);
  builder.addBox('dark_timber', wx - 2.00, paraT, wz + 1.72, wx - 0.52, paraT + 0.11, wz + 2.00, 0.45);
  builder.addBox('dark_timber', wx + 0.52, paraT, wz + 1.72, wx + 2.00, paraT + 0.11, wz + 2.00, 0.45);

  // 6. Grounded Wooden Ladder climbing South face directly into deck opening
  const ladFootY = sampleWorldHeight(wx, wz + 2.50);
  const ladBotZ = wz + 2.56, ladTopZ = wz + 1.96;
  const ladTopY = deckY + 0.36;
  builder.addBeam('dark_timber', wx - 0.36, ladFootY - 0.25, ladBotZ, wx - 0.36, ladTopY, ladTopZ, 0.062);
  builder.addBeam('dark_timber', wx + 0.36, ladFootY - 0.25, ladBotZ, wx + 0.36, ladTopY, ladTopZ, 0.062);
  const rungCount = Math.max(7, Math.floor((ladTopY - ladFootY) / 0.42));
  for (let r = 1; r <= rungCount; r++) {
    const t = r / (rungCount + 0.4);
    const ry = ladFootY + (ladTopY - ladFootY) * t;
    const rz = ladBotZ + (ladTopZ - ladBotZ) * t;
    builder.addBeam('fist_planks', wx - 0.34, ry, rz, wx + 0.34, ry, rz, 0.040);
  }

  // 7. Roof wall-plate headers connecting all 4 corner posts + properly proportioned pitched roof (±2.14)
  builder.addBox('dark_timber', wx - 1.92, roofY - 0.22, wz - 1.92, wx + 1.92, roofY + 0.04, wz - 1.60, 0.40);
  builder.addBox('dark_timber', wx - 1.92, roofY - 0.22, wz + 1.60, wx + 1.92, roofY + 0.04, wz + 1.92, 0.40);
  builder.addBox('dark_timber', wx - 1.92, roofY - 0.22, wz - 1.92, wx - 1.60, roofY + 0.04, wz + 1.92, 0.40);
  builder.addBox('dark_timber', wx + 1.60, roofY - 0.22, wz - 1.92, wx + 1.92, roofY + 0.04, wz + 1.92, 0.40);
  builder.addPitchedRoof('roof_shingle', wx - 2.16, roofY, wz - 2.16, wx + 2.16, wz + 2.16, 1.38, 0.38, 'fist_planks');

  lights.push({ wx, wy: deckY + 2.05, wz, range: 20, color: [1.0, 0.70, 0.28] });
  colliders.push({ minX: wx - 1.96, maxX: wx + 1.96, minY: minY - 0.5, maxY: deckY, minZ: wz - 1.96, maxZ: wz + 1.96 });
  builder.registerStructure({
    id: `watchtower_${Math.round(wx)}_${Math.round(wz)}`, name: 'Frontier Watchtower', kind: 'watchtower',
    x0: wx - 2.16, y0: baseY, z0: wz - 2.16, x1: wx + 2.16, y1: roofY + 1.38, z1: wz + 2.16,
    groundY: baseY, foundationMinY: minY - 1.8, roofY: roofY + 1.38, doorway: null, texKey: 'dark_timber',
  });
}

// ============================================================================
// WESTERN BUILDING + WATER TOWER + CORRAL + AUTHENTIC HILLSIDE MINE ADIT!
// ============================================================================

function addWesternBuilding(builder, colliders, lights, cx, cz, w, d, h, opts = {}) {
  const hw = w * 0.5, hd = d * 0.5;
  const x0 = cx - hw, x1 = cx + hw, z0 = cz - hd, z1 = cz + hd;
  const wallTex = opts.wallTex || 'wood_wall';
  const roofTex = opts.roofTex || 'roof_shingle';
  const faceZ = opts.faceZ !== undefined ? opts.faceZ : 1;
  const sprites = opts.sprites || null;
  const interactables = opts.interactables || null;
  const enterable = opts.enterable !== false;
  const role = opts.role || (
    opts.signTex?.includes('saloon') ? 'saloon'
      : (opts.signTex?.includes('jail') || opts.winTex?.includes('jail')) ? 'jail'
        : (opts.signTex?.includes('hotel')) ? 'hotel'
          : 'general'
  );

  // Slope-aware 6-point ground sampling (4 corners + 2 porch corners) -> ZERO floating foundations!
  const pz0 = faceZ > 0 ? z1 : z0 - 2.5;
  const pz1 = faceZ > 0 ? z1 + 2.5 : z0;
  const gy = sampleWorldHeight(cx, cz);
  const minCornerY = Math.min(
    gy,
    sampleWorldHeight(x0, z0), sampleWorldHeight(x1, z0),
    sampleWorldHeight(x0, z1), sampleWorldHeight(x1, z1),
    sampleWorldHeight(x0, faceZ > 0 ? pz1 : pz0),
    sampleWorldHeight(x1, faceZ > 0 ? pz1 : pz0),
  );

  // Deep grounded stone foundation skirt anchored well below lowest terrain corner
  builder.addBox('bank_stone', x0 - 0.14, minCornerY - 2.4, z0 - 0.14, x1 + 0.14, gy + 0.24, z1 + 0.14, 0.30);

  const doorHalfW = 1.32;
  const doorH = 2.74;
  const wt = 0.34;
  const floorY = gy + 0.24;

  if (enterable) {
    // REAL HOLLOW 4-WALL WALKABLE WESTERN INTERIOR!
    // Hardwood plank interior floor & SOLID underside-lit dark-timber ceiling + ceiling rafters!
    builder.addBox('planks', x0 + wt * 0.5, gy + 0.16, z0 + wt * 0.5, x1 - wt * 0.5, floorY + 0.03, z1 - wt * 0.5, 0.38);
    builder.addBox('dark_timber', x0 + 0.02, gy + h - 0.18, z0 + 0.02, x1 - 0.02, gy + h + 0.04, z1 - 0.02, 0.36, 0, { px: 1, nx: 1, py: 1, ny: 1, pz: 1, nz: 1 });
    for (let rx = x0 + 2.4; rx <= x1 - 2.4; rx += 2.6) {
      builder.addBox('dark_timber', rx - 0.12, gy + h - 0.38, z0 + wt, rx + 0.12, gy + h - 0.16, z1 - wt, 0.45, 0, { px: 1, nx: 1, py: 0, ny: 1, pz: 1, nz: 1 });
    }

    // Left & Right side walls (full length)
    builder.addBox(wallTex, x0, floorY, z0, x0 + wt, gy + h, z1, 0.24);
    builder.addBox(wallTex, x1 - wt, floorY, z0, x1, gy + h, z1, 0.24);

    // Back wall (opposite front entrance)
    const backZ0 = faceZ > 0 ? z0 : z1 - wt;
    const backZ1 = faceZ > 0 ? z0 + wt : z1;
    builder.addBox(wallTex, x0, floorY, backZ0, x1, gy + h, backZ1, 0.24);

    // Front wall split cleanly around open 2.24m wide doorway + upper lintel wall
    const frontWallZ0 = faceZ > 0 ? z1 - wt : z0;
    const frontWallZ1 = faceZ > 0 ? z1 : z0 + wt;
    builder.addBox(wallTex, x0, floorY, frontWallZ0, cx - doorHalfW, gy + h, frontWallZ1, 0.24);
    builder.addBox(wallTex, cx + doorHalfW, floorY, frontWallZ0, x1, gy + h, frontWallZ1, 0.24);
    builder.addBox(wallTex, cx - doorHalfW - 0.04, floorY + doorH, frontWallZ0, cx + doorHalfW + 0.04, gy + h, frontWallZ1, 0.24);

    // Dark-timber interior/exterior doorframe jambs & lintel beam
    builder.addBox('dark_timber', cx - doorHalfW - 0.10, floorY, frontWallZ0 - 0.04, cx - doorHalfW + 0.05, floorY + doorH + 0.06, frontWallZ1 + 0.04, 0.45);
    builder.addBox('dark_timber', cx + doorHalfW - 0.05, floorY, frontWallZ0 - 0.04, cx + doorHalfW + 0.10, floorY + doorH + 0.06, frontWallZ1 + 0.04, 0.45);
    builder.addBox('dark_timber', cx - doorHalfW - 0.14, floorY + doorH - 0.02, frontWallZ0 - 0.05, cx + doorHalfW + 0.14, floorY + doorH + 0.16, frontWallZ1 + 0.05, 0.45, 0, { px: 1, nx: 1, py: 1, ny: 1, pz: 1, nz: 1 });

    // Role-specific 3D Frontier Interiors & Mounted Retro Sprites!
    const backDir = -faceZ; // points toward rear interior wall
    const rearWallZ = faceZ > 0 ? (z0 + wt + 0.12) : (z1 - wt - 0.12);
    const barZ = rearWallZ - backDir * 1.45; // 1.45m in front of rear wall
    const bTag = `${role}_${Math.round(cx)}_${Math.round(cz)}`;

    if (role === 'saloon') {
      // Rich Fistful dark saloon timber floor + crimson velvet carpet runner down center aisle!
      builder.addBox('saloon_floor', x0 + wt * 0.55, floorY + 0.01, z0 + wt * 0.55, x1 - wt * 0.55, floorY + 0.045, z1 - wt * 0.55, 0.42);
      builder.addBox('saloon_carpet', cx - 1.25, floorY + 0.03, Math.min(cz, barZ) - 0.5, cx + 1.25, floorY + 0.06, Math.max(cz, z1 - wt) - (faceZ > 0 ? 0.4 : 0), 0.48);
      // Mahogany Bar Counter + Brass Footrail + Stools + Arched-Mirror Back-Bar Display
      const barMinZ = Math.min(barZ - 0.42, barZ + 0.42);
      const barMaxZ = Math.max(barZ - 0.42, barZ + 0.42);
      builder.addBox('dark_timber', x0 + 1.4, floorY, barMinZ, x1 - 1.4, floorY + 1.08, barMaxZ, 0.40);
      builder.addBox('planks', x0 + 1.25, floorY + 1.04, barMinZ - 0.14, x1 - 1.25, floorY + 1.18, barMaxZ + 0.14, 0.40);
      for (const sx of [cx - 2.6, cx - 1.0, cx + 1.0, cx + 2.6]) {
        const stoolZ = barZ + faceZ * 0.92;
        builder.addBox('dark_timber', sx - 0.16, floorY, stoolZ - 0.16, sx + 0.16, floorY + 0.68, stoolZ + 0.16, 0.50);
        builder.addBox('planks', sx - 0.24, floorY + 0.68, stoolZ - 0.24, sx + 0.24, floorY + 0.78, stoolZ + 0.24, 0.50);
      }
      // 3D Upright Honky-Tonk Piano along east interior wall!
      const px0 = x1 - wt - 1.02, px1 = x1 - wt - 0.14;
      builder.addBox('dark_timber', px0, floorY, cz - 1.15, px1, floorY + 1.42, cz + 1.15, 0.45);
      builder.addBox('adobe_wall', px0 - 0.16, floorY + 0.74, cz - 0.96, px0 + 0.08, floorY + 0.84, cz + 0.96, 0.80);
      builder.addBox('dark_timber', px0 - 0.68, floorY, cz - 0.34, px0 - 0.28, floorY + 0.52, cz + 0.34, 0.55);

      // Poker Table on west interior flank
      const ptx = x0 + 2.45, ptz = cz + faceZ * 0.85;
      builder.addBox('dark_timber', ptx - 0.16, floorY, ptz - 0.16, ptx + 0.16, floorY + 0.78, ptz + 0.16, 0.50);
      builder.addBox('saloon_wall', ptx - 0.92, floorY + 0.76, ptz - 0.92, ptx + 0.92, floorY + 0.90, ptz + 0.92, 0.42);

      // Authentic FISTFUL Back-Bar Bottle Shelf Wall Panel + DBP30 Saloon Oil Painting + DBP30 Wanted Wall (exact 0..1 UVs!)
      const barWallZ = rearWallZ - backDir * 0.08;
      builder.addBox('fist_bottles', cx - 2.35, floorY + 1.05, Math.min(barWallZ, barWallZ - backDir * 0.14), cx + 2.35, floorY + 3.15, Math.max(barWallZ, barWallZ - backDir * 0.14), 0.25);
      // DBP30 Authentic Saloon Oil Painting (west wall facing +X) & DBP30 Wanted Wall (east wall facing -X)
      builder.addBox('dark_timber', x0 + wt + 0.01, floorY + 1.12, cz - 1.10, x0 + wt + 0.08, floorY + 3.08, cz + 0.40, 0.45);
      builder.addSideSignQuad('dbp_saloon_pic', x0 + wt + 0.09, floorY + 1.18, cz - 1.04, floorY + 3.02, cz + 0.34, 1, 0.06);
      builder.addBox('dark_timber', x1 - wt - 0.08, floorY + 1.50, cz - 0.62, x1 - wt - 0.01, floorY + 2.78, cz + 0.62, 0.45);
      builder.addSideSignQuad('dbp30_wanted_wall', x1 - wt - 0.09, floorY + 1.54, cz - 0.58, floorY + 2.74, cz + 0.58, -1, 0.08);

      // Authentic Community Mod Sprites: Fistful Batwing Saloon Doors + Whiskey Bottles + BLOOM Brass Chandelier & Candelabras!
      if (sprites) {
        const doorZ = faceZ > 0 ? (z1 - 0.16) : (z0 + 0.16);
        sprites.push({ id: `${bTag}_swing`, tex: 'fist_swing_doors', wx: cx, wy: floorY + 0.04, wz: doorZ, w: 2.58, h: 2.86, mounted: true });
        sprites.push({ id: `${bTag}_chand`, tex: 'bloom_chandelier', wx: cx, wy: gy + h - 2.58, wz: cz, w: 1.18, h: 2.48, emissive: true, mounted: true });
        sprites.push({ id: `${bTag}_cand_bar`, tex: 'bloom_candelabra', wx: cx - 1.65, wy: floorY + 1.18, wz: barZ, w: 0.42, h: 0.62, emissive: true, mounted: true });
        sprites.push({ id: `${bTag}_whis1`, tex: 'fist_whiskey_bottle', wx: cx + 0.85, wy: floorY + 1.18, wz: barZ, w: 0.18, h: 0.40, mounted: true });
        sprites.push({ id: `${bTag}_dbag`, tex: 'bloom_doctor_bag', wx: cx - 2.45, wy: floorY + 1.18, wz: barZ, w: 0.42, h: 0.42, mounted: true });
        sprites.push({ id: `${bTag}_whis2`, tex: 'fist_whiskey_bottle', wx: ptx + 0.24, wy: floorY + 0.90, wz: ptz - 0.18, w: 0.18, h: 0.40, mounted: true });
        sprites.push({ id: `${bTag}_cand_tbl`, tex: 'bloom_candelabra', wx: ptx - 0.22, wy: floorY + 0.90, wz: ptz + 0.14, w: 0.38, h: 0.56, emissive: true, mounted: true });
      }
      // Interior warm golden saloon ambiance!
      lights.push({ wx: cx, wy: gy + h - 1.45, wz: cz, range: 16, color: [1.0, 0.72, 0.30] });
      lights.push({ wx: cx, wy: floorY + 2.15, wz: barZ, range: 11, color: [1.0, 0.66, 0.24] });
      // Collide only with bar counter (keep floor walkable!)
      colliders.push({ minX: x0 + 1.35, maxX: x1 - 1.35, minY: floorY, maxY: floorY + 1.25, minZ: barMinZ - 0.08, maxZ: barMaxZ + 0.08 });
      if (interactables) {
        interactables.push({
          id: `${bTag}_bar`, kind: 'campfire',
          label: 'Order Frontier Whiskey & Rest at Saloon Bar',
          wx: cx, wy: floorY + 1.1, wz: barZ + faceZ * 0.85, radius: 3.1,
        });
      }
    } else if (role === 'jail') {
      // Sheriff Desk near front + DBP30 Steel Vault Safe + DBP30 Ammo Cabinet + Hideous Destructor Tactical Gear!
      const deskZ = cz + faceZ * 1.45;
      builder.addBox('dark_timber', x0 + 1.4, floorY, deskZ - 0.45, x0 + 3.4, floorY + 0.88, deskZ + 0.45, 0.45);
      // DBP30 Authentic Steel Vault Safe & Rifle/Ammo Cabinet in Sheriff's office (exact 0..1 UVs!)
      builder.addBox('bank_stone', x1 - wt - 1.35, floorY, deskZ - 0.55, x1 - wt - 0.15, floorY + 1.85, deskZ + 0.55, 0.45);
      builder.addSignQuad('dbp30_vault_safe', x1 - wt - 1.35, floorY, faceZ > 0 ? (deskZ + 0.56) : (deskZ - 0.56), x1 - wt - 0.15, floorY + 1.85, faceZ, 0.05);
      builder.addSideSignQuad('dbp30_vault_safe', x1 - wt - 1.36, floorY, deskZ - 0.55, floorY + 1.85, deskZ + 0.55, -1, 0.05);
      builder.addBox('dark_timber', x0 + wt + 0.02, floorY + 0.1, cz - 0.65, x0 + wt + 0.24, floorY + 2.45, cz + 0.65, 0.45);
      builder.addSideSignQuad('dbp30_ammo_cab', x0 + wt + 0.25, floorY + 0.12, cz - 0.63, floorY + 2.43, cz + 0.63, 1, 0.06);
      if (sprites) {
        sprites.push({ id: `${bTag}_hd355`, tex: 'hd_ammo_355', wx: x0 + 2.0, wy: floorY + 0.88, wz: deskZ, w: 0.44, h: 0.26, mounted: true });
        sprites.push({ id: `${bTag}_hdvest`, tex: 'hd_tactical_vest', wx: x0 + 2.85, wy: floorY + 0.88, wz: deskZ, w: 0.54, h: 0.48, mounted: true });
      }
      // Cell iron bars partition along back half
      const cellZ = rearWallZ - backDir * 2.65;
      builder.addBox('bank_stone', x0 + wt, floorY, cellZ - 0.14, x1 - wt, floorY + 0.22, cellZ + 0.14, 0.45);
      builder.addBox('bank_stone', x0 + wt, floorY + 2.85, cellZ - 0.14, x1 - wt, gy + h - 0.16, cellZ + 0.14, 0.45);
      for (let bx = x0 + 0.9; bx <= x1 - 0.9; bx += 0.56) {
        if (Math.abs(bx - cx) < 0.72) continue; // open jail cell gate!
        builder.addBox('dark_timber', bx - 0.045, floorY + 0.18, cellZ - 0.045, bx + 0.045, floorY + 2.88, cellZ + 0.045, 0.65);
      }
      // Wooden prison bunk against rear wall
      builder.addBox('planks', x1 - 2.6, floorY + 0.35, rearWallZ - backDir * 0.72 - 0.42, x1 - 0.65, floorY + 0.58, rearWallZ - backDir * 0.72 + 0.42, 0.50);
      lights.push({ wx: cx, wy: gy + h - 1.15, wz: cz, range: 14, color: [1.0, 0.76, 0.38] });
      colliders.push({ minX: x0 + 1.35, maxX: x0 + 3.45, minY: floorY, maxY: floorY + 0.95, minZ: deskZ - 0.48, maxZ: deskZ + 0.48 });
    } else if (role === 'hotel') {
      // Frontier Hotel Reception Desk + Authentic Fistful Crimson Carpet Runner + Rest Cot + BLOOM Brass Chandelier!
      const deskZ = rearWallZ - backDir * 1.55;
      builder.addBox('dark_timber', cx - 2.2, floorY, deskZ - 0.42, cx + 2.2, floorY + 1.05, deskZ + 0.42, 0.45);
      builder.addBox('saloon_carpet', cx - 1.05, floorY + 0.02, Math.min(cz, deskZ), cx + 1.05, floorY + 0.06, Math.max(cz, deskZ) + faceZ * 2.2, 0.45);
      // Corner bed frame + Ashes 2063 scavenger gear pack!
      builder.addBox('dark_timber', x0 + 0.72, floorY, cz - 1.1, x0 + 2.35, floorY + 0.56, cz + 1.1, 0.50);
      builder.addBox('surv_bed', x0 + 0.80, floorY + 0.56, cz - 1.02, x0 + 2.27, floorY + 0.72, cz + 1.02, 0.50);
      if (sprites) {
        sprites.push({ id: `${bTag}_chand`, tex: 'bloom_chandelier', wx: cx, wy: gy + h - 2.35, wz: cz, w: 1.05, h: 2.20, emissive: true, mounted: true });
        sprites.push({ id: `${bTag}_ashmed`, tex: 'ashes_medkit', wx: cx + 1.4, wy: floorY + 1.05, wz: deskZ, w: 0.46, h: 0.34, mounted: true });
      }
      lights.push({ wx: cx, wy: gy + h - 1.35, wz: cz, range: 15, color: [1.0, 0.74, 0.34] });
      colliders.push({ minX: cx - 2.25, maxX: cx + 2.25, minY: floorY, maxY: floorY + 1.10, minZ: deskZ - 0.46, maxZ: deskZ + 0.46 });
      if (interactables) {
        interactables.push({
          id: `${bTag}_rest`, kind: 'campfire',
          label: 'Rest at Frontier Hotel Bunk (Restore Health & Warmth)',
          wx: x0 + 1.7, wy: floorY + 0.8, wz: cz, radius: 3.1,
        });
      }
    } else {
      // General Store / Gunsmith: Merchant Counter + DBP30 Winchester Rifle Rack + Supply Crates!
      const counterZ = rearWallZ - backDir * 1.55;
      builder.addBox('dark_timber', x0 + 1.3, floorY, counterZ - 0.42, x1 - 1.3, floorY + 1.02, counterZ + 0.42, 0.42);
      builder.addBox('planks', x0 + 1.2, floorY + 1.00, counterZ - 0.52, x1 - 1.2, floorY + 1.12, counterZ + 0.52, 0.42);
      // DBP30 Authentic Winchester Rifle Rack + DRLA Armor/Boots & Hideous Destructor Ammo Display!
      const rackZ = rearWallZ - backDir * 0.08;
      const rackFrontZ = faceZ > 0 ? Math.max(rackZ, rackZ - backDir * 0.14) + 0.01 : Math.min(rackZ, rackZ - backDir * 0.14) - 0.01;
      builder.addBox('dark_timber', cx - 1.90, floorY + 1.20, Math.min(rackZ, rackZ - backDir * 0.14), cx + 1.90, floorY + 2.90, Math.max(rackZ, rackZ - backDir * 0.14), 0.45);
      builder.addSignQuad('dbp30_gun_rack', cx - 1.85, floorY + 1.25, rackFrontZ, cx + 1.85, floorY + 2.85, faceZ, 0.06);
      if (sprites) {
        sprites.push({ id: `${bTag}_cand_store`, tex: 'bloom_candelabra', wx: cx + 1.55, wy: floorY + 1.12, wz: counterZ, w: 0.40, h: 0.58, emissive: true, mounted: true });
        sprites.push({ id: `${bTag}_drla_arm`, tex: 'drla_armor_green', wx: cx - 1.35, wy: floorY + 1.12, wz: counterZ, w: 0.55, h: 0.38, mounted: true });
        sprites.push({ id: `${bTag}_drla_boot`, tex: 'drla_boots_steel', wx: cx - 0.55, wy: floorY + 1.12, wz: counterZ, w: 0.44, h: 0.48, mounted: true });
        sprites.push({ id: `${bTag}_hd776`, tex: 'hd_ammo_776', wx: cx + 0.65, wy: floorY + 1.12, wz: counterZ, w: 0.48, h: 0.26, mounted: true });
      }
      // Supply crates along left & right walls
      builder.addBox('surv_woodbox', x0 + 0.55, floorY, cz - 0.65, x0 + 1.55, floorY + 0.96, cz + 0.35, 0.55);
      builder.addBox('surv_woodbox', x0 + 0.65, floorY + 0.96, cz - 0.55, x0 + 1.45, floorY + 1.72, cz + 0.25, 0.55);
      builder.addBox('surv_woodbox', x1 - 1.55, floorY, cz - 0.55, x1 - 0.55, floorY + 0.96, cz + 0.45, 0.55);
      lights.push({ wx: cx, wy: gy + h - 1.15, wz: cz, range: 15, color: [1.0, 0.75, 0.35] });
      colliders.push({ minX: x0 + 1.25, maxX: x1 - 1.25, minY: floorY, maxY: floorY + 1.18, minZ: counterZ - 0.48, maxZ: counterZ + 0.48 });
      if (interactables) {
        interactables.push({
          id: `${bTag}_store_bench`, kind: 'workbench', station: 'workbench',
          label: 'Gunsmith & General Store Counter (Craft / Upgrade Gear)',
          wx: cx, wy: floorY + 1.0, wz: counterZ + faceZ * 0.85, radius: 3.2,
        });
      }
    }

    // 5 perimeter wall colliders leaving the 2.64m front doorway & interior 100% OPEN & WALKABLE!
    colliders.push({ minX: x0 - 0.08, maxX: x0 + wt + 0.08, minY: minCornerY - 1, maxY: gy + h + 1.5, minZ: z0 - 0.08, maxZ: z1 + 0.08 });
    colliders.push({ minX: x1 - wt - 0.08, maxX: x1 + 0.08, minY: minCornerY - 1, maxY: gy + h + 1.5, minZ: z0 - 0.08, maxZ: z1 + 0.08 });
    colliders.push({ minX: x0 - 0.08, maxX: x1 + 0.08, minY: minCornerY - 1, maxY: gy + h + 1.5, minZ: backZ0 - 0.08, maxZ: backZ1 + 0.08 });
    colliders.push({ minX: x0 - 0.08, maxX: cx - doorHalfW - 0.02, minY: minCornerY - 1, maxY: gy + h + 1.5, minZ: frontWallZ0 - 0.08, maxZ: frontWallZ1 + 0.08 });
    colliders.push({ minX: cx + doorHalfW + 0.02, maxX: x1 + 0.08, minY: minCornerY - 1, maxY: gy + h + 1.5, minZ: frontWallZ0 - 0.08, maxZ: frontWallZ1 + 0.08 });
  } else {
    builder.addBox(wallTex, x0, gy + 0.22, z0, x1, gy + h, z1, 0.24);
    colliders.push({ minX: x0 - 0.2, maxX: x1 + 0.2, minY: minCornerY - 1, maxY: gy + h + 1.5, minZ: z0 - 0.2, maxZ: z1 + 0.2 });
  }

  // Flush corner timber trim pilasters stopping strictly at eave line (NEVER protruding out the roof!)
  for (const [tx, tz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
    builder.addBox('dark_timber', tx - 0.09, gy + 0.22, tz - 0.09, tx + 0.09, gy + h - 0.04, tz + 0.09, 0.45);
  }

  if (opts.pitched) {
    builder.addPitchedRoof(roofTex, x0 - 0.28, gy + h - 0.02, z0 - 0.28, x1 + 0.28, z1 + 0.28, 2.15, 0.35, wallTex);
  } else {
    const falseFrontH = opts.falseFrontH ?? 1.45;
    builder.addBox(roofTex, x0 - 0.16, gy + h, z0 - 0.16, x1 + 0.16, gy + h + 0.28, z1 + 0.16, 0.3);
    if (falseFrontH > 0) {
      const fz0 = faceZ > 0 ? z1 - 0.32 : z0;
      const fz1 = faceZ > 0 ? z1 + 0.04 : z0 + 0.32;
      builder.addBox(wallTex, x0 - 0.04, gy + h, fz0, x1 + 0.04, gy + h + falseFrontH, fz1, 0.24);
      builder.addBox('dark_timber', x0 - 0.10, gy + h + falseFrontH, fz0 - 0.04, x1 + 0.10, gy + h + falseFrontH + 0.20, fz1 + 0.04, 0.3);
    }
  }

  // Grounded Boardwalk Porch + Continuous Timber Header Beam + Tightly Joined Posts (ZERO gap!)
  builder.addBox('bank_stone', x0 - 0.36, minCornerY - 2.0, pz0, x1 + 0.36, gy + 0.02, pz1, 0.38);
  builder.addBox('planks', x0 - 0.38, gy, pz0, x1 + 0.38, gy + 0.26, pz1, 0.40);
  const postZ = faceZ > 0 ? z1 + 2.24 : z0 - 2.24;
  builder.addBox('dark_timber', x0 - 0.20, gy + 3.18, postZ - 0.14, x1 + 0.20, gy + 3.40, postZ + 0.14, 0.42);
  for (const px of [x0 + 0.40, cx - hw * 0.34, cx + hw * 0.34, x1 - 0.40]) {
    builder.addBox('dark_timber', px - 0.11, gy + 0.24, postZ - 0.11, px + 0.11, gy + 3.22, postZ + 0.11, 0.50);
    if (px === x0 + 0.40 || px === x1 - 0.40) {
      const inward = px < cx ? 0.55 : -0.55;
      builder.addBeam('dark_timber', px, gy + 2.68, postZ, px + inward, gy + 3.22, postZ, 0.062);
    }
  }
  builder.addBox('roof_shingle', x0 - 0.26, gy + 3.38, pz0, x1 + 0.26, gy + 3.60, pz1, 0.35);

  const frontZ = faceZ > 0 ? z1 + 0.05 : z0 - 0.05;
  if (!enterable) {
    builder.addSignQuad('fist_door', cx - 0.95, gy + 0.24, frontZ, cx + 0.95, gy + 2.85, faceZ, 0.04);
  }

  const winTex = opts.winTex || 'fist_woodwin';
  const winEmit = opts.lit ? 0.58 : 0.05;
  builder.addSignQuad(winTex, x0 + 1.1, gy + 1.35, frontZ, x0 + 2.7, gy + 2.75, faceZ, winEmit);
  builder.addSignQuad(winTex, x1 - 2.7, gy + 1.35, frontZ, x1 - 1.1, gy + 2.75, faceZ, winEmit);

  if (opts.signTex) {
    const signY0 = opts.pitched ? (gy + 3.65) : (gy + h + 0.14);
    const signY1 = opts.pitched ? (gy + 4.78) : (gy + h + 1.34);
    const sz = faceZ > 0 ? z1 + 0.12 : z0 - 0.12;
    builder.addSignQuad(opts.signTex, cx - Math.min(3.2, hw - 0.7), signY0, sz, cx + Math.min(3.2, hw - 0.7), signY1, faceZ, 0.12);
  }
  if (opts.wantedPoster) {
    const wz = faceZ > 0 ? z1 + 0.08 : z0 - 0.08;
    builder.addSignQuad('fist_wanted', x0 + 3.0, gy + 1.45, wz, x0 + 3.9, gy + 2.55, faceZ, 0.04);
  }
  if (opts.lit) {
    const lz = faceZ > 0 ? z1 + 1.6 : z0 - 1.6;
    lights.push({ wx: cx, wy: gy + 2.9, wz: lz, range: 17, color: [1.0, 0.70, 0.32] });
  }
  builder.registerStructure({
    id: `bldg_${opts.signTex || wallTex}_${Math.round(cx)}_${Math.round(cz)}`,
    name: opts.name || (opts.signTex ? opts.signTex.replace(/^fist_|^dbp_/, '').toUpperCase() : 'Western Building'),
    kind: 'building',
    enterable,
    role,
    x0, y0: gy, z0, x1, y1: gy + h + (opts.pitched ? 2.15 : (opts.falseFrontH ?? 1.45)), z1,
    groundY: gy,
    foundationMinY: minCornerY - 2.4,
    roofY: gy + h + (opts.pitched ? 2.15 : 0.28),
    doorway: { wx: cx, wy: gy + 0.24, wz: frontZ, width: enterable ? doorHalfW * 2 : 1.90, height: enterable ? doorH : 2.61 },
    texKey: wallTex,
  });
}

function addWaterTower(builder, colliders, cx, cz) {
  const gy = sampleWorldHeight(cx, cz);
  const legs = [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]];
  let minY = gy;
  for (const [ox, oz] of legs) minY = Math.min(minY, sampleWorldHeight(cx + ox, cz + oz));
  for (const [ox, oz] of legs) {
    builder.addBox('bank_stone',  cx + ox - 0.35, minY - 1.6, cz + oz - 0.35, cx + ox + 0.35, gy + 0.42, cz + oz + 0.35, 0.45);
    builder.addBox('dark_timber', cx + ox - 0.21, gy + 0.25, cz + oz - 0.21, cx + ox + 0.21, gy + 6.42, cz + oz + 0.21, 0.42);
  }
  // Structural diagonal X-bracing across all 4 water tower faces!
  const pairs = [
    [-1.7, -1.7,  1.7, -1.7], [ 1.7, -1.7,  1.7,  1.7],
    [ 1.7,  1.7, -1.7,  1.7], [-1.7,  1.7, -1.7, -1.7],
  ];
  for (const [ax, az, bx, bz] of pairs) {
    builder.addBeam('dark_timber', cx + ax, gy + 0.55, cz + az, cx + bx, gy + 3.45, cz + bz, 0.085);
    builder.addBeam('dark_timber', cx + bx, gy + 0.55, cz + bz, cx + ax, gy + 3.45, cz + az, 0.085);
    builder.addBeam('dark_timber', cx + ax, gy + 3.55, cz + az, cx + bx, gy + 6.20, cz + bz, 0.085);
    builder.addBeam('dark_timber', cx + bx, gy + 3.55, cz + bz, cx + ax, gy + 6.20, cz + az, 0.085);
  }
  builder.addBox('planks', cx - 2.4, gy + 6.25, cz - 2.4, cx + 2.4, gy + 6.58, cz + 2.4, 0.35);
  builder.addBox('wood_wall', cx - 2.0, gy + 6.58, cz - 2.0, cx + 2.0, gy + 10.2, cz + 2.0, 0.3);
  builder.addPitchedRoof('roof_shingle', cx - 2.35, gy + 10.2, cz - 2.35, cx + 2.35, cz + 2.35, 1.6);
  colliders.push({ minX: cx - 2.0, maxX: cx + 2.0, minY: minY, maxY: gy + 10.5, minZ: cz - 2.0, maxZ: cz + 2.0 });
}

function addCorralFence(builder, colliders, cx, cz, w, d) {
  const hw = w * 0.5, hd = d * 0.5;
  const pts = [
    [cx - hw, cz - hd, cx + hw, cz - hd],
    [cx - hw, cz + hd, cx - 1.5, cz + hd],
    [cx + 1.5, cz + hd, cx + hw, cz + hd],
    [cx - hw, cz - hd, cx - hw, cz + hd],
    [cx + hw, cz - hd, cx + hw, cz + hd],
  ];
  for (const [ax, az, bx, bz] of pts) {
    const segLen = Math.hypot(bx - ax, bz - az);
    const postCount = Math.max(2, Math.ceil(segLen / 2.4) + 1);
    let prevX = 0, prevZ = 0, prevY = 0;
    let minPy = 1e9;
    for (let i = 0; i < postCount; i++) {
      const t = i / (postCount - 1);
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      const py = sampleWorldHeight(px, pz);
      if (py < minPy) minPy = py;
      builder.addBox('dark_timber', px - 0.13, py - 0.65, pz - 0.13, px + 0.13, py + 1.54, pz + 0.13, 0.55);
      // Slope-conforming split-rail beams joining exact adjacent posts cleanly (ZERO floating rails!)
      if (i > 0) {
        builder.addBeam('dark_timber', prevX, prevY + 0.72, prevZ, px, py + 0.72, pz, 0.075);
        builder.addBeam('dark_timber', prevX, prevY + 1.28, prevZ, px, py + 1.28, pz, 0.075);
      }
      prevX = px; prevZ = pz; prevY = py;
    }
    const x0 = Math.min(ax, bx) - 0.15, x1 = Math.max(ax, bx) + 0.15;
    const z0 = Math.min(az, bz) - 0.15, z1 = Math.max(az, bz) + 0.15;
    if (colliders) {
      colliders.push({ minX: x0, maxX: x1, minY: minPy - 0.5, maxY: minPy + 2.4, minZ: z0, maxZ: z1 });
    }
  }

  // Closed Timber Corral Swing Gate sealing [cx - 1.5, cx + 1.5] on the front rail (horses & hog stay enclosed!)
  const gx0 = cx - 1.5, gx1 = cx + 1.5, gz = cz + hd;
  const gy0 = sampleWorldHeight(gx0, gz), gy1 = sampleWorldHeight(gx1, gz);
  const gyMin = Math.min(gy0, gy1);
  // Sturdier hinge & latch gate posts + 3 closed horizontal gate rails + diagonal timber brace!
  builder.addBox('dark_timber', gx0 - 0.11, gy0 - 0.55, gz - 0.11, gx0 + 0.11, gy0 + 1.66, gz + 0.11, 0.55);
  builder.addBox('dark_timber', gx1 - 0.11, gy1 - 0.55, gz - 0.11, gx1 + 0.11, gy1 + 1.66, gz + 0.11, 0.55);
  builder.addBeam('planks', gx0, gy0 + 0.48, gz, gx1, gy1 + 0.48, gz, 0.07);
  builder.addBeam('planks', gx0, gy0 + 0.92, gz, gx1, gy1 + 0.92, gz, 0.07);
  builder.addBeam('planks', gx0, gy0 + 1.36, gz, gx1, gy1 + 1.36, gz, 0.07);
  builder.addBeam('planks', gx0 + 0.08, gy0 + 0.48, gz, gx1 - 0.08, gy1 + 1.36, gz, 0.065);
  if (colliders) {
    colliders.push({ minX: gx0 - 0.12, maxX: gx1 + 0.12, minY: gyMin - 0.5, maxY: gyMin + 2.2, minZ: gz - 0.18, maxZ: gz + 0.18 });
  }
}

// ============================================================================
// REAL SPECIES-MATCHED 3D FLARED-ROOT TREE STUMP (`addRealTreeStump`)!
// Uses real Fistful bark textures (bark_pine / bark_oak / bark_dead) + flared
// buttress roots gripping terrain + concentric growth-ring heartwood top cap!
// ============================================================================
export function addRealTreeStump(builder, sprites, wx, wz, species = 'pine', id = 'stump') {
  const gy = sampleWorldHeight(wx, wz);
  const barkTex = species === 'dead' ? 'bark_dead' : species === 'oak' ? 'bark_oak' : 'bark_pine';
  const sprTex  = species === 'dead' ? 'tree_stump_dead' : species === 'pine' ? 'tree_stump_pine' : 'tree_stump';
  const h = species === 'dead' ? 0.88 : 0.72;
  // Core rough-bark trunk anchored deep into terrain (zero floating on slopes!)
  builder.addRotBox(barkTex, wx, gy - 0.35, wz, 0.42, gy + h, 0.42, 0.25, 0.75);
  builder.addRotBox(barkTex, wx, gy - 0.35, wz, 0.40, gy + h - 0.04, 0.40, 1.04, 0.75);
  // 4 flared buttress root spurs gripping the soil
  for (let r = 0; r < 4; r++) {
    const a = r * (Math.PI * 0.5) + 0.35;
    const rx = wx + Math.cos(a) * 0.46;
    const rz = wz + Math.sin(a) * 0.46;
    builder.addRotBox(barkTex, rx, gy - 0.35, rz, 0.28, gy + 0.26, 0.16, a, 0.8);
  }
  // Freshly sawn concentric growth-ring heartwood top face (except splintered deadwood)
  if (species !== 'dead') {
    builder.addBox('stump_top', wx - 0.36, gy + h - 0.02, wz - 0.36, wx + 0.36, gy + h + 0.04, wz + 0.36, 1.35);
  } else {
    // Jagged broken deadwood spire
    builder.addRotBox(barkTex, wx - 0.14, gy + h * 0.7, wz + 0.08, 0.14, gy + h + 0.24, 0.12, 0.4, 0.9);
  }
  // Subtle species-matched close detail stump sprite blended at base for rich silhouette
  if (sprites) {
    sprites.push({ id: id + '_stump_spr', tex: sprTex, wx, wy: gy, wz, w: 1.18, h: 0.84 });
  }
}

// ============================================================================
// REBUILT AUTHENTIC HILLSIDE MINE ARCHITECTURE (`addMineAdit`)!
// Terraced rocky hillside + spoil piles + heavy timber A-frame portal +
// recessed pitch-black mine tunnel + steel fist_track rails + 3D Ore-Filled
// Minecart + Timber Headframe Winch Derrick + hanging glowing lanterns!
// ============================================================================
function addMineAdit(builder, colliders, lights, sprites, cx, cz, loc) {
  const gy = sampleWorldHeight(cx, cz);
  const rockTex = loc.id === 'tempio_diablo' ? 'chapel_wall'
    : loc.id === 'chaco_canyon' ? 'mesa_rock'
    : loc.id === 'weeping_cross' ? 'bank_stone' : 'bank_stone';

  // Visual Inspection Fix #5 — Finished Fortified Dungeon / Mine Portal:
  // 1. Clean finished stone fortified headwall & twin flanking buttress bastions (ZERO unfinished stepped grey cubes!)
  builder.addBox(rockTex, cx - 8.4, gy - 2.4, cz - 9.2, cx + 8.4, gy + 5.8, cz - 4.6, 0.22);
  // Continuous finished cornice coping & parapet cap crowning the upper fortress wall
  builder.addBox('dark_timber', cx - 8.6, gy + 5.75, cz - 9.3, cx + 8.6, gy + 6.08, cz - 4.4, 0.35);
  // Twin symmetrical square stone bastions flanking the recessed portal tunnel
  builder.addBox(rockTex, cx - 8.4, gy - 2.2, cz - 4.6, cx - 2.35, gy + 5.4, cz + 0.35, 0.22);
  builder.addBox(rockTex, cx + 2.35, gy - 2.2, cz - 4.6, cx + 8.4, gy + 5.4, cz + 0.35, 0.22);
  builder.addBox('dark_timber', cx - 8.55, gy + 5.38, cz - 4.7, cx - 2.20, gy + 5.66, cz + 0.48, 0.38);
  builder.addBox('dark_timber', cx + 2.20, gy + 5.38, cz - 4.7, cx + 8.55, gy + 5.66, cz + 0.48, 0.38);
  // Finished stone arch lintel & gabled timber canopy crowning the portal opening (sealed flush — zero sky sliver!)
  builder.addBox(rockTex, cx - 3.05, gy + 4.05, cz - 4.6, cx + 3.05, gy + 5.74, cz + 0.40, 0.22);
  builder.addPitchedRoof('roof_shingle', cx - 3.3, gy + 5.58, cz - 4.6, cx + 3.3, cz + 0.85, 1.45, 0.35, 'dark_timber');

  // 2. Heavy Timber Portal Cribbing + DEEP RECESSED DARK TUNNEL MOUTH (NO grey blocking slab!)
  for (const bz of [-3.4, -1.6, 0.25]) {
    builder.addBox('dark_timber', cx - 2.35, gy - 0.5, cz + bz - 0.24, cx - 1.85, gy + 4.05, cz + bz + 0.24, 0.40);
    builder.addBox('dark_timber', cx + 1.85, gy - 0.5, cz + bz - 0.24, cx + 2.35, gy + 4.05, cz + bz + 0.24, 0.40);
    builder.addBox('dark_timber', cx - 2.50, gy + 3.75, cz + bz - 0.26, cx + 2.50, gy + 4.20, cz + bz + 0.26, 0.35);
  }
  // Recessed dark interior side walls & tunnel floor extending 4.5m back into deep dark void!
  builder.addBox('dark_timber', cx - 1.92, gy - 0.15, cz - 4.55, cx + 1.92, gy + 0.04, cz + 0.4, 0.45);
  const boreTex = (loc.id === 'sunken_sanctum' || loc.id === 'tempio_diablo') ? 'rift_stone' : 'dark_timber';
  const boreEmit = (loc.id === 'sunken_sanctum' || loc.id === 'tempio_diablo') ? 0.18 : 0.0;
  builder.addBox(boreTex, cx - 1.92, gy - 0.1, cz - 4.65, cx + 1.92, gy + 3.85, cz - 4.25, 0.55, boreEmit);

  // 3. Clean Unobstructed Central Stone-Bordered Approach Walkway & Rails!
  builder.addBox('fist_track', cx - 1.02, gy + 0.02, cz - 4.0, cx + 1.02, gy + 0.11, cz + 9.8, 0.45);
  for (let tz = 1.2; tz <= 9.2; tz += 1.45) {
    builder.addBox('dark_timber', cx - 1.32, gy - 0.02, cz + tz - 0.10, cx + 1.32, gy + 0.07, cz + tz + 0.10, 0.50);
  }

  // 4. Parked 3D Ore-Filled Minecart placed cleanly on an EAST SIDE SPUR (NEVER obstructing the entrance path!)
  const mcx = cx + 4.9, mcz = cz + 5.4;
  const mcy = sampleWorldHeight(mcx, mcz);
  builder.addBox('fist_track',   mcx - 0.95, mcy + 0.02, mcz - 2.0, mcx + 0.95, mcy + 0.10, mcz + 2.0, 0.45);
  builder.addBox('surv_woodbox', mcx - 0.72, mcy + 0.34, mcz - 0.95, mcx + 0.72, mcy + 1.22, mcz + 0.95, 0.55);
  builder.addBox('dark_timber',  mcx - 0.78, mcy + 1.16, mcz - 1.00, mcx + 0.78, mcy + 1.30, mcz + 1.00, 0.50);
  builder.addBox('cave_rock',    mcx - 0.56, mcy + 1.15, mcz - 0.72, mcx + 0.56, mcy + 1.50, mcz + 0.72, 0.65);
  for (const [wxo, wzo] of [[-0.66, -0.58], [0.66, -0.58], [-0.66, 0.58], [0.66, 0.58]]) {
    builder.addBox('bank_stone', mcx + wxo - 0.11, mcy + 0.08, mcz + wzo - 0.22, mcx + wxo + 0.11, mcy + 0.44, mcz + wzo + 0.22, 0.60);
  }

  // 5. Timber Headframe Winch Derrick standing cleanly on West flank (fully braced + grounded winch!)
  const hx = cx - 5.8, hz = cz + 3.6;
  const hy = sampleWorldHeight(hx, hz);
  const hLegs = [[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05]];
  let hMinY = hy;
  for (const [ox, oz] of hLegs) hMinY = Math.min(hMinY, sampleWorldHeight(hx + ox, hz + oz));
  for (const [ox, oz] of hLegs) {
    builder.addBox('bank_stone',  hx + ox - 0.24, hMinY - 1.2, hz + oz - 0.24, hx + ox + 0.24, hy + 0.28, hz + oz + 0.24, 0.45);
    builder.addBox('dark_timber', hx + ox - 0.15, hy + 0.15, hz + oz - 0.15, hx + ox + 0.15, hy + 6.4, hz + oz + 0.15, 0.45);
  }
  // Structural horizontal tie girts & diagonal X-braces across all 4 derrick sides
  for (const [ax, az, bx, bz] of [
    [-1.05, -1.05,  1.05, -1.05],
    [-1.05,  1.05,  1.05,  1.05],
    [-1.05, -1.05, -1.05,  1.05],
    [ 1.05, -1.05,  1.05,  1.05],
  ]) {
    builder.addBeam('dark_timber', hx + ax, hy + 3.25, hz + az, hx + bx, hy + 3.25, hz + bz, 0.08);
    builder.addBeam('dark_timber', hx + ax, hy + 0.35, hz + az, hx + bx, hy + 3.25, hz + bz, 0.065);
    builder.addBeam('dark_timber', hx + bx, hy + 0.35, hz + bz, hx + ax, hy + 3.25, hz + az, 0.065);
    builder.addBeam('dark_timber', hx + ax, hy + 3.25, hz + az, hx + bx, hy + 6.18, hz + bz, 0.065);
    builder.addBeam('dark_timber', hx + bx, hy + 3.25, hz + bz, hx + ax, hy + 6.18, hz + az, 0.065);
  }
  // Crown beam deck + overhead hoist sheave pulley wheel + vertical cable to grounded winch drum!
  builder.addBox('dark_timber', hx - 1.32, hy + 6.15, hz - 1.32, hx + 1.32, hy + 6.55, hz + 1.32, 0.40);
  builder.addBox('bank_stone',  hx - 0.48, hy + 6.55, hz - 0.18, hx + 0.48, hy + 7.22, hz + 0.18, 0.55);
  builder.addBeam('dark_timber', hx, hy + 1.65, hz, hx, hy + 6.60, hz, 0.045);
  // Grounded stone plinth & timber steam-winch drum house (ZERO floating box!)
  builder.addBox('bank_stone',   hx - 0.82, hMinY - 1.0, hz - 0.82, hx + 0.82, hy + 0.46, hz + 0.82, 0.45);
  builder.addBox('surv_woodbox', hx - 0.62, hy + 0.44, hz - 0.62, hx + 0.62, hy + 1.68, hz + 0.62, 0.55);
  // Two angled structural backstay braces anchored into west stone footing blocks
  for (const oz of [-0.95, 0.95]) {
    const by = sampleWorldHeight(hx - 2.95, hz + oz);
    builder.addBox('bank_stone', hx - 3.22, by - 0.9, hz + oz - 0.28, hx - 2.68, by + 0.34, hz + oz + 0.28, 0.45);
    builder.addBeam('dark_timber', hx - 2.95, by + 0.24, hz + oz, hx - 1.05, hy + 6.15, hz + oz, 0.10);
  }

  // 6. Properly Mounted Iron Wall Sconces & Lit Torches anchored directly into Left & Right Stone Portal Piers!
  for (const side of [-1, 1]) {
    const sx = cx + side * 2.55;
    const sz = cz + 0.48;
    // Wall mount iron plate + angled bracket arm + torch cup physically attached to stone bastion!
    builder.addBox('dark_timber', sx - 0.12, gy + 2.05, sz - 0.18, sx + 0.12, gy + 2.45, sz + 0.04, 0.65);
    builder.addBox('dark_timber', sx - 0.08, gy + 2.20, sz - 0.04, sx + 0.08, gy + 2.34, sz + 0.34, 0.65);
    builder.addBox('bank_stone',  sx - 0.11, gy + 2.26, sz + 0.22, sx + 0.11, gy + 2.58, sz + 0.44, 0.65);
    sprites.push({
      id: `${loc.id}_torch_${side > 0 ? 'R' : 'L'}`,
      tex: 'campfire', animAlt: 'campfire_f2',
      wx: sx, wy: gy + 2.54, wz: sz + 0.33, w: 0.68, h: 0.78, emissive: true, mounted: true,
    });
  }
  lights.push({ wx: cx, wy: gy + 3.0, wz: cz + 1.4, range: 22, color: [1.0, 0.62, 0.22] });

  // Solid colliders around mountain mass & flanking bastions (leaving the entire 3.8m portal mouth & approach 100% open!)
  colliders.push({ minX: cx - 8.4, maxX: cx + 8.4, minY: gy - 1, maxY: gy + 6.2, minZ: cz - 9.2, maxZ: cz - 4.4 });
  colliders.push({ minX: cx - 8.4, maxX: cx - 2.2, minY: gy - 1, maxY: gy + 5.6, minZ: cz - 4.6, maxZ: cz + 0.45 });
  colliders.push({ minX: cx + 2.2, maxX: cx + 8.4, minY: gy - 1, maxY: gy + 5.6, minZ: cz - 4.6, maxZ: cz + 0.45 });
  builder.registerStructure({
    id: `mine_portal_${loc.id}`, name: `${loc.name} Portal`, kind: 'dungeon_portal', locationId: loc.id,
    x0: cx - 8.4, y0: gy, z0: cz - 9.2, x1: cx + 8.4, y1: gy + 7.03, z1: cz + 0.45,
    groundY: gy, foundationMinY: gy - 2.4, roofY: gy + 7.03,
    doorway: { wx: cx, wy: gy, wz: cz + 0.25, width: 3.70, height: 3.75 },
    texKey: rockTex,
  });
}

// ============================================================================
// POPULATE A DAGGERFALL LOCATION PREFAB INSTANCE INSIDE ITS OWNER CHUNK
// ============================================================================
function buildLocationPrefab(p, builder, colliders, sprites, interactables, lights, spawnPoints, tntBarrels, delta, cx, cz) {
  const gy = sampleWorldHeight(p.x, p.z);
  const tid = p.id;
  const tierTag = p.tier ? `[${p.tier.toUpperCase()}] ` : '';

  if (p.prefabId === 'bandit_camp' || p.prefabId === 'vagrant_colony') {
    addRealCampfire(builder, sprites, lights, p.x, p.z, `${tid}_fire`);
    interactables.push({ id: `${tid}_fire`, kind: 'campfire', label: `Use ${p.name} Campfire`, wx: p.x, wy: gy + 0.9, wz: p.z, radius: 3.2 });
    // Timber lean-to / colony barricade walls
    addRealTimberCabin(builder, colliders, lights, p.x - 4.8, p.z - 3.6, p.rotY);
    if (p.isColony) {
      // Vagrant Colony has extra watchtower & fortifications!
      addRealWatchtower(builder, colliders, lights, p.x + 6.0, p.z - 4.5, 0);
      addRealChest(builder, colliders, p.x + 2.4, p.z + 2.6, 0.4);
    } else {
      addRealChest(builder, colliders, p.x + 3.2, p.z - 1.2, 0.2);
    }
    const cid = `chest_${tid}`;
    if (!delta?.looted?.[cid]) {
      interactables.push({ id: cid, kind: 'chest', tier: p.tier, label: `${tierTag}Loot ${p.name} Cache`, wx: p.x + (p.isColony ? 2.4 : 3.2), wy: gy + 0.9, wz: p.z + (p.isColony ? 2.6 : -1.2), radius: 3.4 });
    }
    const tntId = `tnt_${tid}`;
    if (!delta?.harvested?.[tntId]) {
      tntBarrels.push({ id: tntId, wx: p.x - 2.0, wy: gy, wz: p.z + 3.0, cx, cz, alive: true });
      sprites.push({ id: tntId, tex: 'tnt_barrel', wx: p.x - 2.0, wy: gy, wz: p.z + 3.0, w: 1.3, h: 1.65 });
    }
    spawnPoints.push({ id: `foe_${tid}_1`, wx: p.x - 3.0, wy: gy, wz: p.z + 4.5, tier: p.tier, biome: p.biome, colonyId: p.isColony ? p.id : null });
    spawnPoints.push({ id: `foe_${tid}_2`, wx: p.x + 4.2, wy: gy, wz: p.z + 3.5, tier: p.tier, biome: p.biome, colonyId: p.isColony ? p.id : null });

  } else if (p.prefabId === 'watchtower') {
    addRealWatchtower(builder, colliders, lights, p.x, p.z, p.rotY);
    addRealChest(builder, colliders, p.x + 3.0, p.z + 2.0, 0);
    const cid = `chest_${tid}`;
    if (!delta?.looted?.[cid]) {
      interactables.push({ id: cid, kind: 'chest', tier: p.tier, label: `${tierTag}Loot Watchtower Footlocker`, wx: p.x + 3.0, wy: gy + 0.9, wz: p.z + 2.0, radius: 3.4 });
    }
    spawnPoints.push({ id: `foe_${tid}_1`, wx: p.x - 3.5, wy: gy, wz: p.z + 3.2, tier: p.tier, biome: p.biome });

  } else if (p.prefabId === 'abandoned_ranch') {
    addWesternBuilding(builder, colliders, lights, p.x, p.z - 2.5, 9.5, 7.5, 4.4, {
      wallTex: 'wood_wall', pitched: true, lit: false, faceZ: 1,
    });
    addCorralFence(builder, colliders, p.x + 8.2, p.z + 1.5, 6.5, 6.0);
    addRealChest(builder, colliders, p.x - 2.8, p.z + 3.2, 0.3);
    const cid = `chest_${tid}`;
    if (!delta?.looted?.[cid]) {
      interactables.push({ id: cid, kind: 'chest', tier: p.tier, label: `${tierTag}Search Abandoned Homestead Trunk`, wx: p.x - 2.8, wy: gy + 0.9, wz: p.z + 3.2, radius: 3.4 });
    }
    spawnPoints.push({ id: `foe_${tid}_1`, wx: p.x + 2.5, wy: gy, wz: p.z + 5.0, tier: p.tier, biome: p.biome });

  } else if (p.prefabId === 'roadside_shrine') {
    addRealShrine(builder, sprites, lights, p.x, p.z, `shr_${tid}`, [1.0, 0.72, 0.35]);
    interactables.push({ id: `shr_${tid}`, kind: 'shrine', label: `Commune at ${p.name} (+Health & Omen Relief)`, wx: p.x, wy: gy + 1.3, wz: p.z, radius: 3.6 });

  } else if (p.prefabId === 'frontier_cemetery') {
    for (let g = 0; g < 7; g++) {
      const a = (g / 7) * Math.PI * 2;
      const gx = p.x + Math.cos(a) * 5.8, gz = p.z + Math.sin(a) * 5.8;
      sprites.push({ id: `grv_${tid}_${g}`, tex: g % 2 === 0 ? 'grave_cross' : 'shrine_cross', wx: gx, wy: sampleWorldHeight(gx, gz), wz: gz, w: 1.3, h: 1.85 });
    }
    addRealShrine(builder, sprites, lights, p.x, p.z, `shr_${tid}`, [0.65, 0.42, 0.98]);
    interactables.push({ id: `enter_${tid}`, kind: 'dungeon_enter', dungeonId: tid, customLoc: p, label: `${tierTag}Descend into ${p.name} Crypt`, wx: p.x, wy: gy + 1.3, wz: p.z, radius: 3.8 });
    spawnPoints.push({ id: `foe_${tid}_1`, wx: p.x + 4.0, wy: gy, wz: p.z + 4.0, tier: p.tier, biome: 'occult_rift' });

  } else if (p.prefabId === 'ruined_chapel') {
    addWesternBuilding(builder, colliders, lights, p.x, p.z - 2.0, 10.0, 8.5, 5.2, {
      wallTex: 'chapel_wall', pitched: true, lit: true, faceZ: 1,
    });
    sprites.push({ id: `crs_${tid}`, tex: 'shrine_cross', wx: p.x - 6.2, wy: sampleWorldHeight(p.x - 6.2, p.z + 3.0), wz: p.z + 3.0, w: 1.9, h: 3.2 });
    interactables.push({ id: `enter_${tid}`, kind: 'dungeon_enter', dungeonId: tid, customLoc: p, label: `${tierTag}Enter ${p.name} Subterranean Crypt`, wx: p.x, wy: gy + 1.4, wz: p.z + 4.2, radius: 4.0 });
    spawnPoints.push({ id: `foe_${tid}_1`, wx: p.x - 3.5, wy: gy, wz: p.z + 6.5, tier: p.tier, biome: 'occult_rift' });
    spawnPoints.push({ id: `foe_${tid}_2`, wx: p.x + 3.5, wy: gy, wz: p.z + 6.5, tier: p.tier, biome: 'occult_rift' });

  } else if (p.prefabId === 'mine_headframe' || p.prefabId === 'smuggler_cave') {
    addMineAdit(builder, colliders, lights, sprites, p.x, p.z, p);
    interactables.push({ id: `enter_${tid}`, kind: 'dungeon_enter', dungeonId: tid, customLoc: p, label: `${tierTag}Enter ${p.name} (${p.dungeonType})`, wx: p.x, wy: gy + 1.6, wz: p.z + 2.2, radius: 4.4 });
    spawnPoints.push({ id: `foe_${tid}_1`, wx: p.x - 5.2, wy: gy, wz: p.z + 7.5, tier: p.tier, biome: p.biome });

  } else if (p.prefabId === 'canyon_fort') {
    // Legendary Canyon Fort Bastion with grounded ramparts, gatehouse & enterable Fort Prison Basement!
    let cMinY = gy;
    for (const [fx, fz] of [[-11,-10],[11,-10],[-11,9],[11,9]]) cMinY = Math.min(cMinY, sampleWorldHeight(p.x + fx, p.z + fz));
    builder.addBox('bank_stone', p.x - 11.2, cMinY - 2.2, p.z - 10.2, p.x + 11.2, gy + 4.1, p.z - 8.8, 0.25);
    builder.addBox('bank_stone', p.x - 11.2, cMinY - 2.2, p.z - 10.2, p.x - 9.8,  gy + 4.1, p.z + 9.2, 0.25);
    builder.addBox('bank_stone', p.x + 9.8,  cMinY - 2.2, p.z - 10.2, p.x + 11.2, gy + 4.1, p.z + 9.2, 0.25);
    builder.addBox('bank_stone', p.x - 11.2, cMinY - 2.2, p.z + 7.8,  p.x - 3.2,  gy + 4.1, p.z + 9.2, 0.25);
    builder.addBox('bank_stone', p.x + 3.2,  cMinY - 2.2, p.z + 7.8,  p.x + 11.2, gy + 4.1, p.z + 9.2, 0.25);
    builder.addBox('dark_timber', p.x - 3.6, gy + 4.0, p.z + 7.7, p.x + 3.6, gy + 4.85, p.z + 9.3, 0.35);
    addRealWatchtower(builder, colliders, lights, p.x - 8.2, p.z - 7.5, 0);
    addRealChest(builder, colliders, p.x + 4.0, p.z + 1.5, 0);
    const cid = `chest_${tid}`;
    if (!delta?.looted?.[cid]) {
      interactables.push({ id: cid, kind: 'chest', tier: 'legendary', label: `[LEGENDARY] Loot ${p.name} War Chest`, wx: p.x + 4.0, wy: gy + 0.9, wz: p.z + 1.5, radius: 3.6 });
    }
    interactables.push({ id: `enter_${tid}`, kind: 'dungeon_enter', dungeonId: tid, customLoc: p, label: `[LEGENDARY] Enter ${p.name} Prison Cellar`, wx: p.x, wy: gy + 1.2, wz: p.z - 3.5, radius: 4.2 });
    spawnPoints.push({ id: `foe_${tid}_boss`, wx: p.x, wy: gy, wz: p.z + 3.0, tier: 'legendary', boss: true, biome: p.biome });
    spawnPoints.push({ id: `foe_${tid}_g1`, wx: p.x - 5, wy: gy, wz: p.z + 5.5, tier: 'legendary', biome: p.biome });

  } else if (p.prefabId === 'supernatural_monolith') {
    for (let m = 0; m < 4; m++) {
      const a = (m / 4) * Math.PI * 2 + 0.4;
      const mx = p.x + Math.cos(a) * 7.2, mz = p.z + Math.sin(a) * 7.2;
      const my = sampleWorldHeight(mx, mz);
      builder.addBox('rift_stone', mx - 1.1, my - 2, mz - 1.1, mx + 1.1, my + 7.2, mz + 1.1, 0.3, 0.38);
    }
    addRealShrine(builder, sprites, lights, p.x, p.z, `shr_${tid}`, [0.78, 0.30, 1.0]);
    interactables.push({ id: `enter_${tid}`, kind: 'dungeon_enter', dungeonId: tid, customLoc: p, label: `[LEGENDARY] Enter ${p.name} Ancient Vault`, wx: p.x, wy: gy + 1.4, wz: p.z, radius: 4.0 });
    spawnPoints.push({ id: `foe_${tid}_boss`, wx: p.x + 2.5, wy: gy, wz: p.z + 5.2, tier: 'legendary', boss: true, biome: 'occult_rift' });
  }
}

// ============================================================================
// MAIN CHUNK CONTENT BUILDER (Continuous 64m x 64m Frontier Chunks!)
// ============================================================================
export function buildChunkContent(cx, cz, delta) {
  const x0 = cx * CHUNK_SIZE, z0 = cz * CHUNK_SIZE;
  const x1 = x0 + CHUNK_SIZE, z1 = z0 + CHUNK_SIZE;

  const builder = new BoxBatchBuilder();
  builder.offsetX = x0;
  builder.offsetZ = z0;

  const colliders = [];
  const sprites = [];
  const interactables = [];
  const lights = [];
  const spawnPoints = [];
  const harvestNodes = [];
  const tntBarrels = [];
  const npcs = []; // Animated friendly NPC descriptors!
  const wildlifeSpawns = []; // Living animated horses, dogs, crows & hawks!
  const smokePlumes = []; // Witcher 3 distant visual discovery smoke cues!

  // --------------------------------------------------------------------------
  // 1. SMOOTH CATMULL-ROM SPLINE RAILROAD / TIMBER TRACKS WITH EMBANKMENT SKIRTS
  //    & STRUCTURAL TRESTLE BENTS (Zero sharp kinks, zero floating hillside edges!)
  // --------------------------------------------------------------------------
  const railStations = [];
  for (let i = 0; i < RAILROAD_PATH.length - 1; i++) {
    const p0 = RAILROAD_PATH[Math.max(0, i - 1)];
    const p1 = RAILROAD_PATH[i];
    const p2 = RAILROAD_PATH[i + 1];
    const p3 = RAILROAD_PATH[Math.min(RAILROAD_PATH.length - 1, i + 2)];
    const segDist = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const sub = Math.max(4, Math.ceil(segDist / 2.6));
    for (let s = 0; s < sub; s++) {
      if (i > 0 && s === 0) continue;
      const t = s / sub, t2 = t * t, t3 = t2 * t;
      const sx = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const sz = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      railStations.push([sx, sz]);
    }
  }
  railStations.push(RAILROAD_PATH[RAILROAD_PATH.length - 1]);

  // Precompute cross-slope-leveled deck height & perpendicular vectors per station
  const halfTrackW = 1.42;
  const skirtOutW  = 2.15;
  const stMeta = railStations.map((pt, idx) => {
    const prev = railStations[Math.max(0, idx - 1)];
    const next = railStations[Math.min(railStations.length - 1, idx + 1)];
    const dx = next[0] - prev[0], dz = next[1] - prev[1];
    const dl = Math.hypot(dx, dz) || 1;
    const px = -dz / dl, pz = dx / dl;
    const yC = sampleWorldHeight(pt[0], pt[1]);
    const yL = sampleWorldHeight(pt[0] - px * halfTrackW, pt[1] - pz * halfTrackW);
    const yR = sampleWorldHeight(pt[0] + px * halfTrackW, pt[1] + pz * halfTrackW);
    const overWater = yC < WATER_LEVEL + 1.05;
    const deckY = overWater ? (WATER_LEVEL + 2.25) : (Math.max(yC, yL, yR) + 0.16);
    return { x: pt[0], z: pt[1], px, pz, yC, yL, yR, deckY, overWater };
  });

  // Gentle longitudinal grade smoothing pass so deck transitions smoothly over crests/dips
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < stMeta.length - 1; i++) {
      if (stMeta[i].overWater) continue;
      const avg = (stMeta[i - 1].deckY + stMeta[i].deckY * 2 + stMeta[i + 1].deckY) * 0.25;
      stMeta[i].deckY = Math.max(stMeta[i].deckY, avg);
    }
  }

  const bTrack = builder._bucket('rail_ties');
  const bEmbank = builder._bucket('dark_timber');
  const bStone  = builder._bucket('bank_stone');
  for (let i = 0; i < stMeta.length - 1; i++) {
    const A = stMeta[i], B = stMeta[i + 1];
    const mx = (A.x + B.x) * 0.5, mz = (A.z + B.z) * 0.5;
    if (mx < x0 || mx >= x1 || mz < z0 || mz >= z1) continue;

    const segLen = Math.hypot(B.x - A.x, B.z - A.z);
    const aL = [A.x - A.px * halfTrackW, A.deckY, A.z - A.pz * halfTrackW];
    const aR = [A.x + A.px * halfTrackW, A.deckY, A.z + A.pz * halfTrackW];
    const bR = [B.x + B.px * halfTrackW, B.deckY, B.z + B.pz * halfTrackW];
    const bL = [B.x - B.px * halfTrackW, B.deckY, B.z - B.pz * halfTrackW];
    // Continuous flat cross-leveled timber sleeper & iron rail top deck!
    builder._quad(bTrack, aL, aR, bR, bL, [0, 1, 0], 0, 0, 1.0, Math.max(0.5, segLen * 0.48), 0);

    // Solid beveled hillside embankment skirts descending cleanly into terrain on BOTH flanks!
    const aLBot = [A.x - A.px * skirtOutW, Math.min(A.yL, A.deckY) - 1.45, A.z - A.pz * skirtOutW];
    const bLBot = [B.x - B.px * skirtOutW, Math.min(B.yL, B.deckY) - 1.45, B.z - B.pz * skirtOutW];
    const aRBot = [A.x + A.px * skirtOutW, Math.min(A.yR, A.deckY) - 1.45, A.z + A.pz * skirtOutW];
    const bRBot = [B.x + B.px * skirtOutW, Math.min(B.yR, B.deckY) - 1.45, B.z + B.pz * skirtOutW];
    const sideBucket = (A.overWater || B.overWater) ? bEmbank : bStone;
    const vSpan = Math.max(0.4, segLen * 0.35);
    // Timber deck edge fascia (0.28m thick sleeper beam) + stone/earth embankment below!
    builder._quad(bEmbank, aL, bL, [bL[0], bL[1] - 0.30, bL[2]], [aL[0], aL[1] - 0.30, aL[2]], [-A.px, 0.25, -A.pz], 0, 0, vSpan, 0.35, 0);
    builder._quad(bEmbank, bR, aR, [aR[0], aR[1] - 0.30, aR[2]], [bR[0], bR[1] - 0.30, bR[2]], [ A.px, 0.25,  A.pz], 0, 0, vSpan, 0.35, 0);
    if (!A.overWater && !B.overWater) {
      builder._quad(sideBucket, [aL[0], aL[1] - 0.26, aL[2]], [bL[0], bL[1] - 0.26, bL[2]], bLBot, aLBot, [-A.px * 0.85, 0.52, -A.pz * 0.85], 0, 0, vSpan, 0.9, 0);
      builder._quad(sideBucket, [bR[0], bR[1] - 0.26, bR[2]], [aR[0], aR[1] - 0.26, aR[2]], aRBot, bRBot, [ A.px * 0.85, 0.52,  A.pz * 0.85], 0, 0, vSpan, 0.9, 0);
    }

    // Structural cross-braced Timber Trestle Bent whenever elevated over ravines, slopes or water!
    const clearance = Math.max(A.deckY - A.yC, A.deckY - A.yL, A.deckY - A.yR);
    if ((A.overWater || clearance > 0.85) && (i % 2 === 0)) {
      const lx = A.x - A.px * 1.25, lz = A.z - A.pz * 1.25;
      const rx = A.x + A.px * 1.25, rz = A.z + A.pz * 1.25;
      const footY = Math.min(A.yL, A.yR, A.yC) - 1.4;
      const capY  = A.deckY - 0.22;
      builder.addBeam('dark_timber', lx, footY, lz, lx, capY, lz, 0.14);
      builder.addBeam('dark_timber', rx, footY, rz, rx, capY, rz, 0.14);
      builder.addBeam('dark_timber', lx - A.px * 0.25, capY, lz - A.pz * 0.25, rx + A.px * 0.25, capY, rz + A.pz * 0.25, 0.14);
      if (capY - (footY + 1.4) > 1.0) {
        const bBot = Math.max(footY + 1.1, A.yC - 0.2);
        builder.addBeam('dark_timber', lx, bBot, lz, rx, capY - 0.15, rz, 0.085);
        builder.addBeam('dark_timber', rx, bBot, rz, lx, capY - 0.15, lz, 0.085);
      }
    }
  }

  // Real 3D Timber Road Signposts placed cleanly OFF the road verge (never in the road!)
  for (let r = 0; r < ROAD_PATHS.length; r++) {
    const path = ROAD_PATHS[r];
    for (let k = 1; k < path.length - 1; k++) {
      const [px, pz] = path[k];
      if (px < x0 || px >= x1 || pz < z0 || pz >= z1) continue;
      // Offset 4.6m perpendicular to road direction so signpost stands neatly on the shoulder!
      const [nx, nz] = path[k + 1];
      const len = Math.hypot(nx - px, nz - pz) || 1;
      const sx = px - ((nz - pz) / len) * 4.8;
      const sz = pz + ((nx - px) / len) * 4.8;
      if (sampleRoadDistance(sx, sz) < 3.8 || sampleRiverInfo(sx, sz).isWater) continue;
      let tooCloseToLoc = false;
      for (const loc of FRONTIER_LOCATIONS) {
        if (Math.hypot(sx - loc.x, sz - loc.z) < loc.radius + 4) { tooCloseToLoc = true; break; }
      }
      if (!tooCloseToLoc) {
        addRealSignpost(builder, sx, sz, (r + k) * 0.65);
      }
    }
  }

  // --------------------------------------------------------------------------
  // 2. CANONICAL SETTLEMENTS, MINES, SANCTUMS, STRONGHOLDS & LANDMARKS
  // --------------------------------------------------------------------------
  for (const loc of FRONTIER_LOCATIONS) {
    if (loc.x < x0 || loc.x >= x1 || loc.z < z0 || loc.z >= z1) continue;
    const gy = sampleWorldHeight(loc.x, loc.z);

    if (loc.kind === 'town') {
      const isElPasso = loc.style === 'el_passo';
      const isSunrise = loc.style === 'sunrise';
      const isMining  = loc.style === 'mining';
      const isRioLobo = loc.style === 'rio_lobo';

      addWesternBuilding(builder, colliders, lights, loc.x - 14.5, loc.z - 8, 12.5, 10.5, 5.4, {
        wallTex: isElPasso ? 'fist_planks' : 'saloon_wall', signTex: 'fist_saloon', winTex: 'fist_woodwin',
        wantedPoster: true, lit: true, pitched: isMining, faceZ: 1,
        role: 'saloon', enterable: true, sprites, interactables,
      });
      addWesternBuilding(builder, colliders, lights, loc.x + 14.5, loc.z - 8, 11.5, 9.5, 4.9, {
        wallTex: isSunrise ? 'adobe_wall' : 'fist_planks', signTex: isMining ? 'fist_gunsmith' : 'fist_general',
        winTex: 'fist_bankwin', wantedPoster: true, lit: true, faceZ: 1,
        role: 'general', enterable: true, sprites, interactables,
      });
      addWesternBuilding(builder, colliders, lights, loc.x - 14.5, loc.z + 12.5, 11, 9.5, 5.2, {
        wallTex: isRioLobo ? 'bank_stone' : 'fist_bank', signTex: isRioLobo ? 'fist_jail' : 'dbp_jail',
        winTex: 'fist_jailbars', lit: true, faceZ: -1,
        role: 'jail', enterable: true, sprites, interactables,
      });
      addWesternBuilding(builder, colliders, lights, loc.x + 14.5, loc.z + 12.5, 11.5, 9.5, 5.4, {
        wallTex: isElPasso ? 'fist_adobe' : 'wood_wall', signTex: isElPasso ? 'fist_hotel' : 'dbp_hotel',
        winTex: 'fist_woodwin', lit: true, pitched: true, faceZ: -1,
        role: 'hotel', enterable: true, sprites, interactables,
      });

      // AUTHENTIC 3D TIMBER-FRAME FRONTIER BOUNTY BOARD with Genuine FISTFUL Wanted Poster!
      const bbx = loc.x - 7.8, bbz = loc.z + 6.8;
      const bby = sampleWorldHeight(bbx, bbz);
      // Twin dark-timber support posts sunk into terrain + backing board + shingle rain hood
      builder.addBox('dark_timber', bbx - 0.96, bby - 0.55, bbz - 0.11, bbx - 0.78, bby + 2.48, bbz + 0.11, 0.45);
      builder.addBox('dark_timber', bbx + 0.78, bby - 0.55, bbz - 0.11, bbx + 0.96, bby + 2.48, bbz + 0.11, 0.45);
      builder.addBox('fist_planks', bbx - 0.88, bby + 0.76, bbz - 0.08, bbx + 0.88, bby + 2.28, bbz + 0.08, 0.40);
      builder.addBox('roof_shingle', bbx - 1.12, bby + 2.34, bbz - 0.34, bbx + 1.12, bby + 2.58, bbz + 0.34, 0.42, 0, { px: 1, nx: 1, py: 1, ny: 1, pz: 1, nz: 1 });
      // Genuine Fistful WANTED DEAD OR ALIVE poster mounted cleanly on BOTH faces!
      builder.addSignQuad('fist_wanted', bbx - 0.78, bby + 0.88, bbz - 0.08, bbx + 0.78, bby + 2.18, -1, 0.02);
      builder.addSignQuad('fist_wanted', bbx - 0.78, bby + 0.88, bbz + 0.08, bbx + 0.78, bby + 2.18,  1, 0.02);
      colliders.push({ minX: bbx - 0.98, maxX: bbx + 0.98, minY: bby, maxY: bby + 2.55, minZ: bbz - 0.16, maxZ: bbz + 0.16 });
      interactables.push({
        id: `${loc.id}_bounty_board`, kind: 'bounty_board', locId: loc.id,
        label: `Inspect ${loc.name} Frontier Bounty Board (Take BLOOM & Outlaw Contracts)`,
        wx: bbx, wy: bby + 1.1, wz: bbz, radius: 3.4,
      });

      // AUTHENTIC BLOOM CAST-IRON OIL STREET LAMPS (XLP2A0.png) lining Main Street with warm amber glow!
      for (const [lx, lz, tag] of [
        [loc.x - 7.4, loc.z - 0.6, 'nw'],
        [loc.x + 7.4, loc.z - 0.6, 'ne'],
        [loc.x - 7.4, loc.z + 4.4, 'sw'],
        [loc.x + 7.4, loc.z + 4.4, 'se'],
      ]) {
        const ly = sampleWorldHeight(lx, lz);
        sprites.push({ id: `${loc.id}_lamp_${tag}`, tex: 'bloom_street_lamp', wx: lx, wy: ly, wz: lz, w: 0.68, h: 3.45, emissive: true });
        lights.push({ wx: lx, wy: ly + 3.15, wz: lz, range: 13, color: [1.0, 0.68, 0.26] });
      }

      // Timber Water Tower + Grounded Horse Corral + Frontier Outskirts Crop Garden!
      addWaterTower(builder, colliders, loc.x + 25.5, loc.z + 2.5);
      addCorralFence(builder, colliders, loc.x - 25.5, loc.z + 2.0, 9.0, 8.5);
      const corralBounds = { minX: loc.x - 29.2, maxX: loc.x - 21.8, minZ: loc.z - 1.5, maxZ: loc.z + 5.5 };
      wildlifeSpawns.push({ id: `${loc.id}_horse1`, kind: 'horse_bay',   wx: loc.x - 27.0, wz: loc.z + 1.2, homeX: loc.x - 25.5, homeZ: loc.z + 2.0, corralBounds });
      wildlifeSpawns.push({ id: `${loc.id}_horse2`, kind: 'horse_pinto', wx: loc.x - 23.8, wz: loc.z + 3.2, homeX: loc.x - 25.5, homeZ: loc.z + 2.0, corralBounds });

      // Organic Harvestable Crop Plot on the eastern village edge!
      addCorralFence(builder, colliders, loc.x + 25.5, loc.z - 12.0, 7.6, 6.2);
      for (let cp = 0; cp < 4; cp++) {
        const cpx = loc.x + 23.4 + (cp % 2) * 3.8;
        const cpz = loc.z - 13.4 + Math.floor(cp / 2) * 2.8;
        const cpid = `${loc.id}_crop_${cp}`;
        if (!delta?.harvested?.[cpid]) {
          const cpy = sampleWorldHeight(cpx, cpz);
          sprites.push({ id: cpid, tex: cp % 2 === 0 ? 'carrots_food' : 'berry_bush', wx: cpx, wy: cpy, wz: cpz, w: 1.25, h: 1.05 });
          interactables.push({ id: cpid, kind: 'berries', label: `Harvest ${loc.name} Frontier Crops`, wx: cpx, wy: cpy + 0.5, wz: cpz, radius: 2.8 });
        }
      }

      // Authentic Town Props (DBP30 + Fistful + BLOOM + Ashes 2063 + Beautiful Doom + DFU + Survivalism!)
      sprites.push({ id: `${loc.id}_wagon`,  tex: 'wagon',       wx: loc.x + 11.8, wy: sampleWorldHeight(loc.x + 11.8, loc.z + 3.2), wz: loc.z + 3.2, w: 3.95, h: 3.20 });
      sprites.push({ id: `${loc.id}_poker`,  tex: 'poker_table', wx: loc.x - 8.5,  wy: sampleWorldHeight(loc.x - 8.5, loc.z - 1.2),  wz: loc.z - 1.2, w: 1.56, h: 1.30 });
      sprites.push({ id: `${loc.id}_barrel`, tex: 'oak_barrel',  wx: loc.x + 11.4, wy: sampleWorldHeight(loc.x + 11.4, loc.z - 2.6), wz: loc.z - 2.6, w: 0.96, h: 1.12 });
      // DBP30 Authentic "OK CORRAL" Ranch Gateway Arch + Frontier Livestock (Survivalism Hog & Fistful Chickens!)
      {
        const gx = loc.x - 21.0, gz = loc.z + 2.0, ggy = sampleWorldHeight(gx, gz);
        builder.addBox('dark_timber', gx - 0.16, ggy - 0.4, gz - 1.85, gx + 0.16, ggy + 3.2, gz - 1.55, 0.45);
        builder.addBox('dark_timber', gx - 0.16, ggy - 0.4, gz + 1.55, gx + 0.16, ggy + 3.2, gz + 1.85, 0.45);
        builder.addBox('dark_timber', gx - 0.16, ggy + 2.45, gz - 1.85, gx + 0.16, ggy + 3.45, gz + 1.85, 0.45);
        builder.addSideSignQuad('dbp30_ok_corral', gx + 0.17, ggy + 2.48, gz - 1.80, ggy + 3.42, gz + 1.80, 1, 0.12);
        builder.addSideSignQuad('dbp30_ok_corral', gx - 0.17, ggy + 2.48, gz - 1.80, ggy + 3.42, gz + 1.80, -1, 0.12);
        sprites.push({ id: `${loc.id}_hog`,   tex: 'cow',          wx: loc.x - 24.4, wy: sampleWorldHeight(loc.x - 24.4, loc.z + 4.4), wz: loc.z + 4.4, w: 1.05, h: 0.92 });
        sprites.push({ id: `${loc.id}_chk1`,  tex: 'fist_chicken', wx: loc.x + 21.4, wy: sampleWorldHeight(loc.x + 21.4, loc.z - 9.8), wz: loc.z - 9.8, w: 0.62, h: 0.56 });
        sprites.push({ id: `${loc.id}_chk2`,  tex: 'fist_chicken', wx: loc.x + 23.0, wy: sampleWorldHeight(loc.x + 23.0, loc.z - 8.6), wz: loc.z - 8.6, w: 0.58, h: 0.52 });
        sprites.push({ id: `${loc.id}_rat`,   tex: 'fist_rat',     wx: loc.x + 12.2, wy: sampleWorldHeight(loc.x + 12.2, loc.z - 3.0), wz: loc.z - 3.0, w: 0.36, h: 0.34 });
      }
      // DFU Beautiful Villages Town Banners + Ashes 2063 Wasteland Drum & Warning Signpost + Fistful TNT Supply Crate!
      for (const [bx, bz, tag] of [[loc.x - 9.2, loc.z + 10.6, 'w'], [loc.x + 9.2, loc.z + 10.6, 'e']]) {
        const by = sampleWorldHeight(bx, bz);
        builder.addBox('dark_timber', bx - 0.09, by - 0.3, bz - 0.09, bx + 0.09, by + 3.6, bz + 0.09, 0.5);
        sprites.push({ id: `${loc.id}_ban_${tag}`, tex: 'dfu_village_banner', wx: bx, wy: by + 1.45, wz: bz + 0.12, w: 0.92, h: 1.85, mounted: true });
      }
      sprites.push({ id: `${loc.id}_ashbar`, tex: 'ashes_barrel',     wx: loc.x + 10.2, wy: sampleWorldHeight(loc.x + 10.2, loc.z - 1.6), wz: loc.z - 1.6, w: 0.72, h: 1.25 });
      sprites.push({ id: `${loc.id}_tntbx`,  tex: 'fist_tnt_box',     wx: loc.x + 12.6, wy: sampleWorldHeight(loc.x + 12.6, loc.z - 1.2), wz: loc.z - 1.2, w: 0.92, h: 0.62 });
      sprites.push({ id: `${loc.id}_bell`,   tex: 'fist_church_bell', wx: loc.x - 10.2, wy: sampleWorldHeight(loc.x - 10.2, loc.z + 8.6) + 2.3, wz: loc.z + 8.6, w: 1.15, h: 0.95, mounted: true });
      builder.addBox('dark_timber', loc.x - 10.95, sampleWorldHeight(loc.x - 10.2, loc.z + 8.6) - 0.3, loc.z + 8.48, loc.x - 10.75, sampleWorldHeight(loc.x - 10.2, loc.z + 8.6) + 3.25, loc.z + 8.72, 0.45);
      builder.addBox('dark_timber', loc.x - 9.65,  sampleWorldHeight(loc.x - 10.2, loc.z + 8.6) - 0.3, loc.z + 8.48, loc.x - 9.45,  sampleWorldHeight(loc.x - 10.2, loc.z + 8.6) + 3.25, loc.z + 8.72, 0.45);
      builder.addBox('dark_timber', loc.x - 11.05, sampleWorldHeight(loc.x - 10.2, loc.z + 8.6) + 3.12, loc.z + 8.45, loc.x - 9.35, sampleWorldHeight(loc.x - 10.2, loc.z + 8.6) + 3.36, loc.z + 8.75, 0.45);
      // Authentic Ashes 2063 Wasteland Warning Signpost & DBP30 Doc Holiday Signboard at Town Outskirts (exact 0..1 UVs!)
      {
        const wx2 = loc.x - 11.8, wz2 = loc.z + 11.4, wy2 = sampleWorldHeight(wx2, wz2);
        builder.addBox('dark_timber', wx2 - 0.10, wy2 - 0.3, wz2 - 0.10, wx2 + 0.10, wy2 + 2.55, wz2 + 0.10, 0.5);
        builder.addBox('dark_timber', wx2 - 0.65, wy2 + 1.35, wz2 + 0.08, wx2 + 0.65, wy2 + 2.48, wz2 + 0.16, 0.5);
        builder.addSignQuad('ashes_warn_sign', wx2 - 0.64, wy2 + 1.36, wz2 + 0.17, wx2 + 0.64, wy2 + 2.47, 1, 0.08);
        builder.addSignQuad('ashes_warn_sign', wx2 - 0.64, wy2 + 1.36, wz2 + 0.07, wx2 + 0.64, wy2 + 2.47, -1, 0.08);
      }
      // Frontier Town Street Life: Fistful Marshal Guard & Saloon Beggar + Beautiful Doom Fire Torch!
      sprites.push({ id: `${loc.id}_marshal_st`, tex: 'fist_sheriff_npc', wx: loc.x - 7.8, wy: sampleWorldHeight(loc.x - 7.8, loc.z + 6.4), wz: loc.z + 6.4, w: 1.15, h: 1.88 });
      sprites.push({ id: `${loc.id}_beggar_st`,  tex: 'fist_beggar_npc',  wx: loc.x + 8.2, wy: sampleWorldHeight(loc.x + 8.2, loc.z + 5.8), wz: loc.z + 5.8, w: 0.96, h: 1.76 });
      sprites.push({ id: `${loc.id}_bdtorch`,    tex: 'bd_torch_red',     wx: loc.x - 1.6, wy: sampleWorldHeight(loc.x - 1.6, loc.z + 10.5), wz: loc.z + 10.5, w: 0.58, h: 1.92, emissive: true });
      // Living animated friendly Frontier Town Dog (realistic scale 0.78x0.68, NEVER oversized!)
      wildlifeSpawns.push({ id: `${loc.id}_dog`, kind: 'town_dog', wx: loc.x + 3.4, wz: loc.z + 5.8, homeX: loc.x + 2.0, homeZ: loc.z + 4.5, friendly: true });
      // Town rooftop/roadside Crow that takes off when approached!
      wildlifeSpawns.push({ id: `${loc.id}_crow`, kind: 'crow', wx: loc.x + 6.2, wz: loc.z + 9.2, homeX: loc.x + 6.2, homeZ: loc.z + 9.2 });
      addRealSignpost(builder, loc.x + 4.4, loc.z + 10.5, 0.35);

      // REAL 3D TOWN CAMPFIRE, WORKBENCH, RECESSED SMELTER FURNACE & SHARED STASH CHEST (clean 3.4m separation!)
      addRealCampfire(builder, sprites, lights, loc.x - 4.2, loc.z + 2.2, `${loc.id}_fire`);
      interactables.push({ id: `${loc.id}_fire`, kind: 'campfire', label: `Rest & Cook at ${loc.name} Campfire`, wx: loc.x - 4.2, wy: gy + 0.9, wz: loc.z + 2.2, radius: 3.4 });

      addRealWorkbench(builder, colliders, loc.x + 4.8, loc.z - 1.8, 0);
      interactables.push({ id: `${loc.id}_bench`, kind: 'workbench', station: 'workbench', label: 'Frontier Workbench (Craft Weapons, Ammo & DRLA Modpacks)', wx: loc.x + 4.8, wy: gy + 1.0, wz: loc.z - 1.8, radius: 3.4 });

      addRealFurnace(builder, colliders, lights, loc.x + 8.6, loc.z - 1.8, 0, true, sprites, `${loc.id}_furn`);
      interactables.push({ id: `${loc.id}_furn`, kind: 'furnace', station: 'furnace', label: 'Frontier Smelter Furnace (Smelt Ingots & Silver Rounds)', wx: loc.x + 8.6, wy: gy + 1.0, wz: loc.z - 1.8, radius: 3.4 });

      addRealChest(builder, colliders, loc.x - 5.2, loc.z + 6.4, 0.15);
      interactables.push({ id: `${loc.id}_stash`, kind: 'stash', label: 'Safe-Zone Shared Stash Chest (Blood West)', wx: loc.x - 5.2, wy: gy + 0.9, wz: loc.z + 6.4, radius: 3.4 });

      // ANIMATED FRIENDLY TOWN NPCs (Idle / Walk Patrol / Turn / Talk / Hurt / Death!)
      const primarySprite = loc.id === 'dustwater' ? 'fist_sheriff' : 'fist_townsfolk';
      const primaryName = loc.id === 'dustwater' ? 'Sheriff Silas Vance'
        : loc.id === 'fort_rio_lobo' ? 'Broker Archi'
        : loc.id === 'silverton' ? 'Foreman Buck Harlan'
        : 'Roy "Doc" Hollister';
      npcs.push({
        id: `${loc.id}_npc`, npcId: loc.npcId || 'sheriff_vance', name: primaryName,
        locName: loc.name, spriteBase: primarySprite, friendly: true,
        wx: loc.x - 5.8, wz: loc.z - 1.8, homeX: loc.x - 5.8, homeZ: loc.z - 1.8,
        patrolPts: [
          { x: loc.x - 5.8, z: loc.z - 1.8 },
          { x: loc.x - 2.2, z: loc.z - 1.8 },
          { x: loc.x - 2.2, z: loc.z + 1.6 },
          { x: loc.x - 6.8, z: loc.z + 1.6 },
        ],
      });

      if (loc.id === 'dustwater') {
        npcs.push({
          id: 'dustwater_doc', npcId: 'saloon_doc', name: 'Roy "Doc" Hollister',
          locName: "Roy's Saloon", spriteBase: 'fist_townsfolk', friendly: true,
          wx: loc.x - 10.5, wz: loc.z - 1.2, homeX: loc.x - 10.5, homeZ: loc.z - 1.2,
          patrolPts: [
            { x: loc.x - 10.5, z: loc.z - 1.2 },
            { x: loc.x - 7.8,  z: loc.z - 1.2 },
          ],
        });
        // Roaming Frontier Citizen patrolling Main Street boardwalk!
        npcs.push({
          id: 'dustwater_settler', npcId: 'settler_mae', name: 'Clara "Red" Miller',
          locName: 'Dustwater Crossing', spriteBase: 'fist_townsfolk', friendly: true,
          wx: loc.x + 2.8, wz: loc.z + 4.2, homeX: loc.x + 2.8, homeZ: loc.z + 4.2,
          patrolPts: [
            { x: loc.x + 2.8, z: loc.z + 4.2 },
            { x: loc.x + 8.5, z: loc.z + 4.2 },
            { x: loc.x + 8.5, z: loc.z + 8.0 },
            { x: loc.x + 1.5, z: loc.z + 8.0 },
          ],
        });
      }

    } else if (loc.kind === 'fort' || loc.kind === 'camp') {
      const isCorbucci = loc.id === 'corbucci_fort';
      const isCinder = loc.id === 'fort_cinder';
      const wall = isCorbucci || isCinder ? 'bank_stone' : 'fist_planks';
      // Slope-aware perimeter wall base anchoring (zero floating wall corners on hillside forts!)
      let fortMinY = gy;
      for (const [fx, fz] of [[-14,-12],[14,-12],[-14,12],[14,12]]) {
        fortMinY = Math.min(fortMinY, sampleWorldHeight(loc.x + fx, loc.z + fz));
      }
      const wallTop = gy + 4.35;
      // Continuous North, West, East rampart walls + framed South front gatehouse curtain walls!
      builder.addBox(wall, loc.x - 14.2, fortMinY - 2.4, loc.z - 12.2, loc.x + 14.2, wallTop, loc.z - 10.6, 0.24);
      builder.addBox(wall, loc.x - 14.2, fortMinY - 2.4, loc.z - 12.2, loc.x - 12.6, wallTop, loc.z + 12.2, 0.24);
      builder.addBox(wall, loc.x + 12.6, fortMinY - 2.4, loc.z - 12.2, loc.x + 14.2, wallTop, loc.z + 12.2, 0.24);
      // South curtain wings framing a proper 6.4m wide frontier gatehouse entrance!
      builder.addBox(wall, loc.x - 14.2, fortMinY - 2.4, loc.z + 10.6, loc.x - 3.4, wallTop, loc.z + 12.2, 0.24);
      builder.addBox(wall, loc.x + 3.4,  fortMinY - 2.4, loc.z + 10.6, loc.x + 14.2, wallTop, loc.z + 12.2, 0.24);
      // Heavy timber gatehouse towers + overhead lintel beam + top crenellations!
      builder.addBox('dark_timber', loc.x - 3.6, fortMinY - 1.2, loc.z + 10.4, loc.x - 2.9, wallTop + 1.5, loc.z + 12.4, 0.40);
      builder.addBox('dark_timber', loc.x + 2.9, fortMinY - 1.2, loc.z + 10.4, loc.x + 3.6, wallTop + 1.5, loc.z + 12.4, 0.40);
      builder.addBox('dark_timber', loc.x - 4.0, wallTop + 0.75, loc.z + 10.5, loc.x + 4.0, wallTop + 1.48, loc.z + 12.3, 0.35);
      // Interior timber firing step / catwalk along North wall & corner stone bastions
      builder.addBox('planks', loc.x - 12.6, gy + 2.85, loc.z - 10.6, loc.x + 12.6, gy + 3.12, loc.z - 9.1, 0.35);
      for (const [bx, bz] of [[-14.0, -12.0], [12.0, -12.0], [-14.0, 10.2], [12.0, 10.2]]) {
        builder.addBox(wall, loc.x + bx, fortMinY - 2.4, loc.z + bz, loc.x + bx + 2.2, wallTop + 0.85, loc.z + bz + 2.2, 0.28);
      }
      // Solid fort rampart colliders (leaving the South gatehouse wide open!)
      colliders.push({ minX: loc.x - 14.2, maxX: loc.x + 14.2, minY: fortMinY - 1, maxY: wallTop + 1, minZ: loc.z - 12.2, maxZ: loc.z - 10.5 });
      colliders.push({ minX: loc.x - 14.2, maxX: loc.x - 12.5, minY: fortMinY - 1, maxY: wallTop + 1, minZ: loc.z - 12.2, maxZ: loc.z + 12.2 });
      colliders.push({ minX: loc.x + 12.5, maxX: loc.x + 14.2, minY: fortMinY - 1, maxY: wallTop + 1, minZ: loc.z - 12.2, maxZ: loc.z + 12.2 });
      colliders.push({ minX: loc.x - 14.2, maxX: loc.x - 3.2,  minY: fortMinY - 1, maxY: wallTop + 1, minZ: loc.z + 10.5, maxZ: loc.z + 12.2 });
      colliders.push({ minX: loc.x + 3.2,  maxX: loc.x + 14.2, minY: fortMinY - 1, maxY: wallTop + 1, minZ: loc.z + 10.5, maxZ: loc.z + 12.2 });

      addWesternBuilding(builder, colliders, lights, loc.x, loc.z - 5, 11, 8.5, 4.8, {
        wallTex: isCorbucci ? 'dbp_jail' : 'fist_adobe', signTex: 'fist_wanted', lit: true, faceZ: 1,
      });
      // Grounded courtyard barrels & supply crates + corner watchtower!
      sprites.push({ id: `${loc.id}_barrel1`, tex: 'oak_barrel', wx: loc.x - 6.8, wy: sampleWorldHeight(loc.x - 6.8, loc.z + 1.0), wz: loc.z + 1.0, w: 1.02, h: 1.20 });
      sprites.push({ id: `${loc.id}_barrel2`, tex: 'oak_barrel', wx: loc.x - 5.6, wy: sampleWorldHeight(loc.x - 5.6, loc.z + 0.5), wz: loc.z + 0.5, w: 1.02, h: 1.20 });
      if (isCorbucci || isCinder) {
        addRealWatchtower(builder, colliders, lights, loc.x - 9.8, loc.z - 8.0, 0);
      }

      // Corbucci Stronghold enterable Fort Prison Basement (6th Dungeon Archetype!)
      if (loc.dungeon) {
        builder.addBox('dark_timber', loc.x - 1.6, gy + 0.02, loc.z + 1.5, loc.x + 1.6, gy + 0.34, loc.z + 4.2, 0.45);
        interactables.push({
          id: `enter_${loc.id}`, kind: 'dungeon_enter', dungeonId: loc.id,
          label: `[${(loc.tier || 'legendary').toUpperCase()}] Descend into ${loc.name} Prison Basement`,
          wx: loc.x, wy: gy + 0.8, wz: loc.z + 2.8, radius: 4.0,
        });
      }

      for (const [bx, bz] of [[-5.5, 3.5], [6.2, 4.0], [0.5, 8.2]]) {
        const tx = loc.x + bx, tz = loc.z + bz, ty = sampleWorldHeight(tx, tz);
        const tid = `tnt_${loc.id}_${bx}`;
        if (!delta?.harvested?.[tid]) {
          tntBarrels.push({ id: tid, wx: tx, wy: ty, wz: tz, cx, cz, alive: true });
          sprites.push({ id: tid, tex: 'tnt_barrel', wx: tx, wy: ty, wz: tz, w: 0.96, h: 1.20 });
        }
      }

      const cid = `chest_${loc.id}`;
      addRealChest(builder, colliders, loc.x + 5.2, loc.z + 1.5, 0.2);
      if (!delta?.looted?.[cid]) {
        interactables.push({ id: cid, kind: 'chest', tier: loc.tier, label: `[${(loc.tier || 'normal').toUpperCase()}] Loot ${loc.name} Supply Cache`, wx: loc.x + 5.2, wy: gy + 0.9, wz: loc.z + 1.5, radius: 3.4 });
      }

      if (loc.boss) {
        spawnPoints.push({ id: `boss_${loc.id}`, wx: loc.x, wy: gy, wz: loc.z + 4.5, region: loc.id, forceKind: loc.boss, boss: true, tier: loc.tier });
      }
      spawnPoints.push({ id: `foe_${loc.id}_1`, wx: loc.x - 8, wy: gy, wz: loc.z + 6, region: loc.id, tier: loc.tier });
      spawnPoints.push({ id: `foe_${loc.id}_2`, wx: loc.x + 8, wy: gy, wz: loc.z + 7, region: loc.id, tier: loc.tier });

    } else if (loc.dungeon) {
      // Authentic Hillside Mine / Cave / Crypt / Sanctum Portal!
      addMineAdit(builder, colliders, lights, sprites, loc.x, loc.z, loc);
      if (loc.id === 'tempio_diablo') {
        addWesternBuilding(builder, colliders, lights, loc.x + 13.5, loc.z - 2, 10, 9, 5.6, {
          wallTex: 'chapel_wall', signTex: 'fist_wanted', pitched: true, lit: true, faceZ: 1,
        });
        sprites.push({ id: 'tempio_cross', tex: 'shrine_cross', wx: loc.x - 7.8, wy: sampleWorldHeight(loc.x - 7.8, loc.z + 5), wz: loc.z + 5, w: 2.0, h: 3.4 });
      }
      interactables.push({
        id: `enter_${loc.id}`, kind: 'dungeon_enter', dungeonId: loc.id,
        label: `[${(loc.tier || 'normal').toUpperCase()}] Enter ${loc.name} (${loc.dungeonType || 'dungeon'})`,
        wx: loc.x, wy: gy + 1.6, wz: loc.z + 2.2, radius: 4.6,
      });

      if (loc.kind === 'cemetery') {
        for (let g = 0; g < 10; g++) {
          // Fan headstones cleanly around the open front & side churchyard apron (never inside crypt masonry!)
          const ang = -0.15 * Math.PI + (g / 9) * (1.30 * Math.PI);
          const r = 8.2 + (g % 3) * 3.4;
          const gx = loc.x + Math.cos(ang) * r;
          const gz = loc.z + Math.max(2.2, Math.sin(ang) * r + 6.5);
          const insideWall = colliders.some((c) => gx > c.minX - 0.5 && gx < c.maxX + 0.5 && gz > c.minZ - 0.5 && gz < c.maxZ + 0.5);
          if (insideWall) continue;
          sprites.push({ id: `grave_${g}`, tex: g % 2 === 0 ? 'grave_cross' : 'shrine_cross', wx: gx, wy: sampleWorldHeight(gx, gz), wz: gz, w: 1.35, h: 1.9 });
        }
      } else {
        // Rich silver & iron ore outcrops along the mine apron!
        const ores = [
          { id: `mine_silver_${loc.id}`, kind: 'ore_silver', ox: loc.x + 7.4, oz: loc.z + 5.0 },
          { id: `mine_iron_${loc.id}`,   kind: 'ore_iron',   ox: loc.x - 4.4, oz: loc.z + 7.2 },
        ];
        for (const o of ores) {
          if (delta?.harvested?.[o.id]) continue;
          const oy = sampleWorldHeight(o.ox, o.oz);
          sprites.push({ id: o.id, tex: o.kind, wx: o.ox, wy: oy, wz: o.oz, w: 2.1, h: 2.45 });
          harvestNodes.push({ id: o.id, kind: o.kind, label: o.kind === 'ore_silver' ? 'Silver Ore Vein' : 'Iron Ore Vein', yieldItem: o.kind === 'ore_silver' ? 'silver_ore' : 'iron_ore', hp: 100, maxHp: 100, wx: o.ox, wy: oy, wz: o.oz, w: 2.1, h: 2.45, cx, cz });
        }
      }
      // Flanking guards positioned cleanly clear of the portal entrance walkway (Authentic BLOOM horrors!)
      const g1Kind = loc.id === 'weeping_cross' ? 'bloom_beast' : (loc.id === 'tempio_diablo' ? 'bloom_phantasm' : null);
      const g2Kind = loc.id === 'tempio_diablo' ? 'bloom_gargoyle' : null;
      spawnPoints.push({ id: `dguard_${loc.id}_1`, wx: loc.x - 8.2, wy: sampleWorldHeight(loc.x - 8.2, loc.z + 11.5), wz: loc.z + 11.5, region: loc.id, tier: loc.tier, forceKind: g1Kind });
      spawnPoints.push({ id: `dguard_${loc.id}_2`, wx: loc.x + 8.2, wy: sampleWorldHeight(loc.x + 8.2, loc.z + 12.2), wz: loc.z + 12.2, region: loc.id, tier: loc.tier, forceKind: g2Kind });

    } else if (loc.style === 'monolith') {
      for (let m = 0; m < 5; m++) {
        const ang = (m / 5) * Math.PI * 2;
        const mx = loc.x + Math.cos(ang) * 9, mz = loc.z + Math.sin(ang) * 9;
        const my = sampleWorldHeight(mx, mz);
        builder.addBox('rift_stone', mx - 1.2, my - 2, mz - 1.2, mx + 1.2, my + 8.5, mz + 1.2, 0.3, 0.35);
      }
      addRealShrine(builder, sprites, lights, loc.x, loc.z, 'shrine_eschaton', [0.75, 0.32, 1.0]);
      interactables.push({ id: 'shrine_eschaton', kind: 'shrine', label: '[LEGENDARY] Commune with Eschaton Monolith (+Occult Boon)', wx: loc.x, wy: gy + 1.4, wz: loc.z, radius: 3.8 });
      spawnPoints.push({ id: 'boss_bloom_tchernobog', wx: loc.x + 3.8, wy: sampleWorldHeight(loc.x + 3.8, loc.z + 7.2), wz: loc.z + 7.2, region: 'eschaton_monolith', forceKind: 'bloom_tchernobog', boss: true, tier: 'legendary' });
      spawnPoints.push({ id: 'foe_monolith_1', wx: loc.x - 5.5, wy: sampleWorldHeight(loc.x - 5.5, loc.z + 6.5), wz: loc.z + 6.5, region: 'eschaton_monolith', forceKind: 'bloom_phantasm', tier: 'legendary' });
      spawnPoints.push({ id: 'foe_monolith_2', wx: loc.x + 6.2, wy: sampleWorldHeight(loc.x + 6.2, loc.z - 5.5), wz: loc.z - 5.5, region: 'eschaton_monolith', forceKind: 'bloom_gargoyle', tier: 'legendary' });
    }
  }

  // --------------------------------------------------------------------------
  // 2B. DAGGERFALL LOCATION PREFAB INSTANCES (Normal / Rare / Legendary POIs!)
  // --------------------------------------------------------------------------
  const prefabs = getWorldPrefabInstances();
  for (const p of prefabs) {
    if (p.x < x0 || p.x >= x1 || p.z < z0 || p.z >= z1) continue;
    buildLocationPrefab(p, builder, colliders, sprites, interactables, lights, spawnPoints, tntBarrels, delta, cx, cz);
  }

  // --------------------------------------------------------------------------
  // 2C. LIVING PROCEDURAL WORLD POPULATION (Hierarchical Deterministic Seeds!)
  //     3-Tier POIs (Major / Secondary / Incidental) + Witcher 3 Organic Clues!
  // --------------------------------------------------------------------------
  const procPois = getProceduralPoisForChunk(cx, cz, CHUNK_SIZE);
  for (const poi of procPois) {
    const py = sampleWorldHeight(poi.wx, poi.wz);
    const cacheId = `proc_cache_${poi.id}`;
    // Organic Witcher 3-style visual/audio clues (circling birds, firelight, signposts — zero marker spam!)
    if (poi.cue === 'circling_crows') {
      wildlifeSpawns.push({ id: `${poi.id}_clue_bird`, kind: poi.biomeId.includes('desert') ? 'hawk' : 'crow', wx: poi.wx + 2.5, wz: poi.wz - 2.0, homeX: poi.wx, homeZ: poi.wz });
    } else if (poi.cue === 'signpost_clue') {
      addRealSignpost(builder, poi.wx + 2.2, poi.wz + 2.4, poi.rotY);
    }

    if (poi.tier === 'major') {
      if (poi.prefab === 'proc_dungeon_portal' || poi.prefab === 'occult_ruin') {
        addMineAdit(builder, colliders, lights, sprites, poi.wx, poi.wz, { id: poi.id, name: poi.name });
        interactables.push({
          id: `enter_${poi.id}`, kind: 'dungeon_enter', dungeonId: poi.id, dungeonMode: 'obsidian_grammar',
          dungeonSeed: poi.seeds.dungeonSeed, dungeonName: poi.name,
          label: `[MAJOR] Enter ${poi.name} (Procedural Obsidian Grammar Delve)`,
          wx: poi.wx, wy: py + 1.5, wz: poi.wz + 2.4, radius: 4.5,
        });
      } else {
        addRealWatchtower(builder, colliders, lights, poi.wx - 4.5, poi.wz - 4.0, poi.rotY);
        addRealTimberCabin(builder, colliders, lights, poi.wx + 4.8, poi.wz - 2.2, poi.rotY);
      }
      addRealChest(builder, colliders, poi.wx + 3.2, poi.wz + 4.8, poi.rotY);
      if (!delta?.looted?.[cacheId]) {
        interactables.push({ id: cacheId, kind: 'chest', tier: 'legendary', label: `[MAJOR] Loot ${poi.name} Vault`, wx: poi.wx + 3.2, wy: py + 0.9, wz: poi.wz + 4.8, radius: 3.4 });
      }
      spawnPoints.push({ id: `${poi.id}_g1`, wx: poi.wx - 7.5, wy: sampleWorldHeight(poi.wx - 7.5, poi.wz + 10.5), wz: poi.wz + 10.5, region: poi.id, tier: 'rare' });
      spawnPoints.push({ id: `${poi.id}_g2`, wx: poi.wx + 7.5, wy: sampleWorldHeight(poi.wx + 7.5, poi.wz + 10.5), wz: poi.wz + 10.5, region: poi.id, tier: 'rare' });
    } else if (poi.tier === 'secondary') {
      if (poi.prefab === 'occult_shrine') {
        addRealShrine(builder, sprites, lights, poi.wx, poi.wz, `${poi.id}_shrine`, [0.76, 0.30, 1.0]);
        interactables.push({ id: `${poi.id}_shrine`, kind: 'omen_altar', seedKey: poi.id, biomeId: poi.biomeId, label: `[OMEN ALTAR] Commune at ${poi.name}`, wx: poi.wx, wy: py + 1.2, wz: poi.wz, radius: 3.6 });
      } else {
        addRealCampfire(builder, sprites, lights, poi.wx, poi.wz, `${poi.id}_fire`);
        addRealTimberCabin(builder, colliders, lights, poi.wx - 4.2, poi.wz - 3.4, poi.rotY);
        interactables.push({ id: `${poi.id}_fire`, kind: 'campfire', label: `Use ${poi.name} Campfire`, wx: poi.wx, wy: py + 0.8, wz: poi.wz, radius: 3.2 });
      }
      addRealChest(builder, colliders, poi.wx + 2.8, poi.wz + 2.2, poi.rotY);
      if (!delta?.looted?.[cacheId]) {
        interactables.push({ id: cacheId, kind: 'chest', tier: 'rare', label: `[RARE] Loot ${poi.name} Cache`, wx: poi.wx + 2.8, wy: py + 0.9, wz: poi.wz + 2.2, radius: 3.2 });
      }
      spawnPoints.push({ id: `${poi.id}_f1`, wx: poi.wx + 5.5, wy: sampleWorldHeight(poi.wx + 5.5, poi.wz + 5.5), wz: poi.wz + 5.5, region: poi.id, tier: 'normal' });
    } else {
      // Incidental discovery clue: overturned wagon, lone grave, or hidden trail cache!
      if (poi.prefab === 'incidental_wagon') {
        sprites.push({ id: `${poi.id}_wgn`, tex: 'wagon', wx: poi.wx, wy: py, wz: poi.wz, w: 3.8, h: 3.0 });
      } else if (poi.prefab === 'incidental_grave') {
        sprites.push({ id: `${poi.id}_grv`, tex: 'grave_cross', wx: poi.wx, wy: py, wz: poi.wz, w: 1.25, h: 1.75 });
      } else {
        addRealCampfire(builder, sprites, lights, poi.wx, poi.wz, `${poi.id}_c`);
      }
      if (!delta?.looted?.[cacheId]) {
        addRealChest(builder, colliders, poi.wx + 2.0, poi.wz + 1.4, poi.rotY);
        interactables.push({ id: cacheId, kind: 'chest', tier: 'normal', label: `Search ${poi.name}`, wx: poi.wx + 2.0, wy: py + 0.85, wz: poi.wz + 1.4, radius: 3.2 });
      }
    }
  }

  // --------------------------------------------------------------------------
  // 3. PERSISTENT PLAYER-BUILT SURVIVALISM 3D STRUCTURES (With Rotation + Dismantle!)
  // --------------------------------------------------------------------------
  if (delta?.campfires) {
    delta.campfires.forEach((c, idx) => {
      const cy = sampleWorldHeight(c.wx, c.wz);
      const kind = c.kind || 'campfire';
      const rotY = c.rotY || 0;
      const sid = c.id || `pstruct_${cx}_${cz}_${idx}`;

      if (kind === 'barricade') {
        builder.addRotBox('dark_timber', c.wx, cy - 0.3, c.wz, 1.85, cy + 1.75, 0.42, rotY, 0.35);
        builder.addRotBox('fist_planks', c.wx, cy + 0.1, c.wz, 1.75, cy + 1.55, 0.50, rotY, 0.38);
        colliders.push({ minX: c.wx - 1.8, maxX: c.wx + 1.8, minY: cy - 0.5, maxY: cy + 1.8, minZ: c.wz - 1.0, maxZ: c.wz + 1.0 });
        interactables.push({ id: sid, kind: 'built_struct', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, label: 'Timber Defense Wall ([X] Dismantle)', wx: c.wx, wy: cy + 1.0, wz: c.wz, radius: 3.4 });
      } else if (kind === 'stone_wall') {
        addRealStoneWall(builder, colliders, c.wx, c.wz, rotY);
        interactables.push({ id: sid, kind: 'built_struct', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, label: 'Stone Fort Wall ([X] Dismantle)', wx: c.wx, wy: cy + 1.1, wz: c.wz, radius: 3.4 });
      } else if (kind === 'door') {
        const isOpen = !!c.isOpen;
        addRealDoor(builder, colliders, c.wx, c.wz, rotY, isOpen);
        interactables.push({ id: sid, kind: 'toggle_door', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, isOpen, label: isOpen ? 'Frontier Door [OPEN] ([E] Close / [X] Dismantle)' : 'Frontier Door [CLOSED] ([E] Open / [X] Dismantle)', wx: c.wx, wy: cy + 1.1, wz: c.wz, radius: 3.4 });
      } else if (kind === 'spikes') {
        addRealSpikes(builder, c.wx, c.wz, rotY);
        interactables.push({ id: sid, kind: 'built_struct', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, isHazard: true, label: 'Defense Spike Trap ([X] Dismantle)', wx: c.wx, wy: cy + 0.8, wz: c.wz, radius: 3.2 });
      } else if (kind === 'farm_plot') {
        const stage = c.growthStage ?? 1;
        addRealFarmPlot(builder, sprites, c.wx, c.wz, rotY, stage, sid);
        interactables.push({ id: sid, kind: 'farm_plot', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, growthStage: stage, label: stage >= 2 ? 'Frontier Farm Plot [RIPE!] ([E] Harvest / [X] Dismantle)' : 'Frontier Farm Plot [Growing] ([E] Water / [X] Dismantle)', wx: c.wx, wy: cy + 0.7, wz: c.wz, radius: 3.4 });
      } else if (kind === 'workbench') {
        addRealWorkbench(builder, colliders, c.wx, c.wz, rotY);
        interactables.push({ id: sid, kind: 'workbench', station: 'workbench', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, label: 'Built Frontier Workbench ([E] Craft & Modpacks / [X] Dismantle)', wx: c.wx, wy: cy + 1.0, wz: c.wz, radius: 3.4 });
      } else if (kind === 'furnace') {
        const fuel = c.fuel ?? 2;
        addRealFurnace(builder, colliders, lights, c.wx, c.wz, rotY, fuel > 0, sprites, sid);
        interactables.push({ id: sid, kind: 'furnace', station: 'furnace', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, fuel, label: fuel > 0 ? `Built Smelter Furnace [Fuel: ${fuel}] ([E] Smelt / [X] Dismantle)` : 'Built Smelter Furnace [UNLIT] ([E] Add Coal Fuel / [X] Dismantle)', wx: c.wx, wy: cy + 1.0, wz: c.wz, radius: 3.4 });
      } else if (kind === 'stash') {
        addRealChest(builder, colliders, c.wx, c.wz, rotY);
        interactables.push({ id: sid, kind: 'stash', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, label: 'Built Stash Chest ([E] Open / [X] Dismantle)', wx: c.wx, wy: cy + 0.9, wz: c.wz, radius: 3.4 });
      } else if (kind === 'bedroll') {
        addRealBedroll(builder, c.wx, c.wz, rotY);
        interactables.push({ id: sid, kind: 'bedroll', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, label: 'Built Bedroll ([E] Sleep / [X] Dismantle)', wx: c.wx, wy: cy + 0.6, wz: c.wz, radius: 3.4 });
      } else if (kind === 'cabin') {
        addRealTimberCabin(builder, colliders, lights, c.wx, c.wz, rotY);
        interactables.push({ id: sid, kind: 'bedroll', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, label: 'Built Timber Cabin ([E] Rest / [X] Dismantle)', wx: c.wx, wy: cy + 1.1, wz: c.wz, radius: 4.0 });
      } else if (kind === 'watchtower') {
        addRealWatchtower(builder, colliders, lights, c.wx, c.wz, rotY);
        interactables.push({ id: sid, kind: 'built_struct', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, label: 'Built Watchtower ([X] Dismantle)', wx: c.wx, wy: cy + 1.4, wz: c.wz, radius: 4.0 });
      } else if (kind === 'lantern') {
        builder.addBox('dark_timber', c.wx - 0.14, cy - 0.4, c.wz - 0.14, c.wx + 0.14, cy + 3.2, c.wz + 0.14, 0.5);
        sprites.push({ id: sid, tex: 'lantern', wx: c.wx, wy: cy + 2.6, wz: c.wz, w: 0.9, h: 1.1, emissive: true });
        lights.push({ wx: c.wx, wy: cy + 3.1, wz: c.wz, range: 18, color: [1.0, 0.78, 0.38] });
        interactables.push({ id: sid, kind: 'built_struct', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, label: 'Lantern Post ([X] Dismantle)', wx: c.wx, wy: cy + 1.2, wz: c.wz, radius: 3.2 });
      } else {
        addRealCampfire(builder, sprites, lights, c.wx, c.wz, sid);
        interactables.push({ id: sid, kind: 'campfire', structId: sid, structKind: 'campfire', chunkKey: `${cx},${cz}`, label: 'Player Campfire ([E] Rest & Cook / [X] Dismantle)', wx: c.wx, wy: cy + 0.9, wz: c.wz, radius: 3.4 });
      }
    });
  }

  // --------------------------------------------------------------------------
  // 3B. PLANTED SURVIVALISM SAPLINGS & DYNAMIC REGROWTH (Stage 0..3!)
  // --------------------------------------------------------------------------
  if (delta?.saplings) {
    for (const s of delta.saplings) {
      if (delta?.harvested?.[s.id]) {
        addRealTreeStump(builder, sprites, s.wx, s.wz, 'pine', s.id);
        continue;
      }
      const sy = sampleWorldHeight(s.wx, s.wz);
      if (s.stage >= 3) {
        sprites.push({ id: s.id, tex: 'df_tree_oak', wx: s.wx, wy: sy, wz: s.wz, w: 3.3, h: 6.0 });
        harvestNodes.push({ id: s.id, kind: 'tree', label: 'Regrown Frontier Pine', yieldItem: 'timber', hp: 100, maxHp: 100, wx: s.wx, wy: sy, wz: s.wz, w: 3.3, h: 6.0, tex: 'df_tree_oak', cx, cz });
      } else if (s.stage === 2) {
        sprites.push({ id: s.id, tex: 'tree_young', wx: s.wx, wy: sy, wz: s.wz, w: 2.0, h: 3.1 });
      } else if (s.stage === 1) {
        sprites.push({ id: s.id, tex: 'sapling_2', wx: s.wx, wy: sy, wz: s.wz, w: 1.15, h: 1.55 });
      } else {
        sprites.push({ id: s.id, tex: 'sapling_1', wx: s.wx, wy: sy, wz: s.wz, w: 0.95, h: 1.15 });
      }
    }
  }

  // --------------------------------------------------------------------------
  // 4. SLOPE-, ROAD-, STRUCTURE- & BIOME-VALIDATED WILDERNESS FLORA & ORE
  //    (Wild Ingredients cluster flora + strict ground anchoring!)
  // --------------------------------------------------------------------------
  const isBlockedPropSpot = (wx, wz) => {
    const wy = sampleWorldHeight(wx, wz);
    if (wy <= WATER_LEVEL + 0.55) return true;
    if (sampleTerrainSlope(wx, wz) > 0.24) return true; // Never float on steep canyon cliff walls!
    if (sampleRoadDistance(wx, wz) < 5.2 || sampleRailDistance(wx, wz) < 7.5) return true;
    // Also check real Catmull-Rom curved railroad track stations (prevents trees/cacti on track bends!)
    for (let k = 0; k < stMeta.length; k++) {
      const st = stMeta[k];
      if (Math.abs(wx - st.x) < 7.8 && Math.abs(wz - st.z) < 7.8) {
        if ((wx - st.x) ** 2 + (wz - st.z) ** 2 < 7.5 * 7.5) return true;
      }
    }
    for (const loc of FRONTIER_LOCATIONS) {
      if (Math.hypot(wx - loc.x, wz - loc.z) < loc.radius + 4.5) return true;
    }
    for (const p of prefabs) {
      if (Math.hypot(wx - p.x, wz - p.z) < p.radius + 4.5) return true;
    }
    for (const poi of procPois) {
      if (Math.hypot(wx - poi.wx, wz - poi.wz) < (poi.radius || 10) + 4.0) return true;
    }
    for (const col of colliders) {
      if (wx >= col.minX - 1.2 && wx <= col.maxX + 1.2 && wz >= col.minZ - 1.2 && wz <= col.maxZ + 1.2) return true;
    }
    return false;
  };

  const propsTarget = 16;
  for (let i = 0; i < propsTarget; i++) {
    const rx = hash3i(cx, cz, i * 17 + 3);
    const rz = hash3i(cx, cz, i * 17 + 11);
    const wx = x0 + 3 + rx * (CHUNK_SIZE - 6);
    const wz = z0 + 3 + rz * (CHUNK_SIZE - 6);
    if (isBlockedPropSpot(wx, wz)) continue;
    const wy = sampleWorldHeight(wx, wz);

    const biome = sampleBiome(wx, wz);
    const pick = hash3i(cx, cz, i * 31 + 7);
    const pid = `prop_${cx}_${cz}_${i}`;
    const alreadyFelled = !!delta?.harvested?.[pid];

    if (biome.id === 'pine_timber' || biome.id === 'river_valley' || biome.id === 'highlands' || biome.id === 'mountains') {
      if (pick < 0.52) {
        const spKind = pick < 0.30 ? 'pine' : 'oak';
        if (alreadyFelled) {
          addRealTreeStump(builder, sprites, wx, wz, spKind, pid);
        } else {
          // Harmonized timberland canopy heights (5.6..7.6m) reserved strictly for forested / river biomes!
          // (df_tree_oak is the crisp conical evergreen pine; tree_pine is the full branching timber oak!)
          const tTex = pick < 0.34 ? 'df_tree_oak' : 'tree_pine';
          const asp = tTex === 'df_tree_oak' ? 0.55 : 0.77;
          const th = 5.6 + (pick * 2.6);
          const tw = th * asp;
          sprites.push({ id: pid, tex: tTex, wx, wy, wz, w: tw, h: th });
          harvestNodes.push({ id: pid, kind: 'tree', label: spKind === 'pine' ? 'Frontier Pine Tree' : 'Frontier Oak Tree', yieldItem: 'timber', hp: 100, maxHp: 100, wx, wy, wz, w: tw, h: th, tex: tTex, cx, cz });
          const cx1 = wx + 1.85 * Math.cos(i * 2.1), cz1 = wz + 1.85 * Math.sin(i * 2.1);
          if (!isBlockedPropSpot(cx1, cz1)) {
            sprites.push({ id: pid + '_u1', tex: pick < 0.24 ? 'tree_scrub' : 'bush', wx: cx1, wy: sampleWorldHeight(cx1, cz1), wz: cz1, w: 1.05, h: 1.05 });
          }
        }
      } else if (pick < 0.68 && !alreadyFelled) {
        sprites.push({ id: pid, tex: 'berry_bush', wx, wy, wz, w: 1.32, h: 1.08 });
        interactables.push({ id: pid, kind: 'berries', label: 'Forage Wild Frontier Berries', wx, wy: wy + 0.6, wz, radius: 2.8 });
      } else if (pick < 0.80 && !alreadyFelled) {
        sprites.push({ id: pid, tex: 'ore_iron', wx, wy, wz, w: 1.18, h: 1.75 });
        harvestNodes.push({ id: pid, kind: 'ore_iron', label: 'Frontier Iron Ore Vein', yieldItem: 'iron_ore', hp: 100, maxHp: 100, wx, wy, wz, w: 1.18, h: 1.75, cx, cz });
      } else if (pick < 0.90 && !alreadyFelled) {
        if (pick < 0.85) wildlifeSpawns.push({ id: pid + '_crow', kind: 'crow', wx, wz, homeX: wx, homeZ: wz });
        else wildlifeSpawns.push({ id: pid + '_horse', kind: hash3i(cx, cz, i) > 0.5 ? 'horse_bay' : 'horse_pinto', wx, wz, homeX: wx, homeZ: wz });
      } else if (!alreadyFelled) {
        sprites.push({ id: pid, tex: 'tree_scrub', wx, wy, wz, w: 1.38, h: 1.08 });
        const sx2 = wx - 1.35, sz2 = wz + 1.05;
        if (!isBlockedPropSpot(sx2, sz2)) sprites.push({ id: pid + '_r', tex: 'rock_prop', wx: sx2, wy: sampleWorldHeight(sx2, sz2), wz: sz2, w: 1.32, h: 0.90 });
      }
    } else if (biome.id === 'prairie') {
      // Visual Inspection Fix #4 — Semi-Arid Western Plains with crisp Fistful prairie grass tufts & sage!
      if (pick < 0.34) {
        // Low dry sage scrub & Fistful retro prairie grass tufts
        sprites.push({ id: pid, tex: pick < 0.18 ? 'fist_grass_tuft' : 'tree_scrub', wx, wy, wz, w: pick < 0.18 ? 1.10 : 1.28, h: pick < 0.18 ? 0.92 : 0.98 });
        const cx2 = wx + 1.45 * Math.cos(i * 1.9), cz2 = wz + 1.45 * Math.sin(i * 1.9);
        if (!isBlockedPropSpot(cx2, cz2)) {
          sprites.push({ id: pid + '_rk', tex: pick < 0.16 ? 'fist_grass_tuft' : 'rock_prop', wx: cx2, wy: sampleWorldHeight(cx2, cz2), wz: cz2, w: 1.12, h: 0.82 });
        }
      } else if (pick < 0.52) {
        if (alreadyFelled) {
          addRealTreeStump(builder, sprites, wx, wz, 'dead', pid);
        } else {
          // Sparse weathered dry cottonwood / gnarled prairie timber (compact 3.5..4.6m realistic scale!)
          const tTex = pick < 0.42 ? 'tree_gnarled' : 'tree_dead';
          const th = 3.5 + ((pick - 0.30) * 5.0);
          const tw = th * 0.50;
          sprites.push({ id: pid, tex: tTex, wx, wy, wz, w: tw, h: th });
          harvestNodes.push({ id: pid, kind: 'tree', label: 'Dry Frontier Timber Tree', yieldItem: 'timber', hp: 100, maxHp: 100, wx, wy, wz, w: tw, h: th, tex: tTex, cx, cz });
        }
      } else if (pick < 0.68 && !alreadyFelled) {
        // Prickly pear / low desert cactus at plains margin
        sprites.push({ id: pid, tex: 'cactus_flwr', wx, wy, wz, w: 0.88, h: 1.48 });
      } else if (pick < 0.80 && !alreadyFelled) {
        sprites.push({ id: pid, tex: 'ore_iron', wx, wy, wz, w: 1.15, h: 1.68 });
        harvestNodes.push({ id: pid, kind: 'ore_iron', label: 'Frontier Iron Ore Vein', yieldItem: 'iron_ore', hp: 100, maxHp: 100, wx, wy, wz, w: 1.15, h: 1.68, cx, cz });
      } else if (pick < 0.90 && !alreadyFelled) {
        if (pick < 0.86) wildlifeSpawns.push({ id: pid + '_crow', kind: 'crow', wx, wz, homeX: wx, homeZ: wz });
        else wildlifeSpawns.push({ id: pid + '_horse', kind: hash3i(cx, cz, i) > 0.5 ? 'horse_bay' : 'horse_pinto', wx, wz, homeX: wx, homeZ: wz });
      } else {
        sprites.push({ id: pid, tex: 'rock_prop', wx, wy, wz, w: 1.38, h: 0.94 });
      }
    } else if (biome.id === 'desert_mesa' || biome.id === 'red_canyon' || biome.id === 'sage_badlands' || biome.id === 'desert' || biome.id === 'badlands') {
      // Visual Inspection Fix #4 — Strict Arid Desert Flora & Realistic Weathered Rock Scale!
      // ZERO lush green trees or shrubs; realistic desert cacti, compact deadwood, and properly scaled outcrops!
      if (pick < 0.38) {
        const isTall = pick < 0.22;
        const cTex = isTall ? 'cactus_tall' : 'cactus_flwr';
        const ch = isTall ? (2.45 + (pick * 3.4)) : (1.20 + ((pick - 0.22) * 2.4));
        const cw = ch * (isTall ? 0.72 : 0.53);
        sprites.push({ id: pid, tex: cTex, wx, wy, wz, w: cw, h: ch });
        const cx2 = wx + 1.65 * Math.cos(i * 1.7), cz2 = wz + 1.65 * Math.sin(i * 1.7);
        if (!isBlockedPropSpot(cx2, cz2)) {
          sprites.push({ id: pid + '_sub', tex: isTall ? 'cactus_flwr' : 'tree_scrub', wx: cx2, wy: sampleWorldHeight(cx2, cz2), wz: cz2, w: 0.92, h: 1.10 });
        }
      } else if (pick < 0.56) {
        if (alreadyFelled) {
          addRealTreeStump(builder, sprites, wx, wz, 'dead', pid);
        } else {
          // Sun-bleached dry desert deadwood / gnarled juniper (compact 3.1..4.2m — NEVER towering lush trees!)
          const tTex = pick < 0.46 ? 'tree_dead' : 'tree_gnarled';
          const th = 3.1 + ((pick - 0.38) * 5.8);
          const tw = th * 0.48;
          sprites.push({ id: pid, tex: tTex, wx, wy, wz, w: tw, h: th });
          harvestNodes.push({ id: pid, kind: 'tree', label: 'Sun-Bleached Desert Timber', yieldItem: 'timber', hp: 100, maxHp: 100, wx, wy, wz, w: tw, h: th, tex: tTex, cx, cz });
          const rx1 = wx + 1.45, rz1 = wz - 1.15;
          if (!isBlockedPropSpot(rx1, rz1)) sprites.push({ id: pid + '_rk', tex: 'rock_prop', wx: rx1, wy: sampleWorldHeight(rx1, rz1), wz: rz1, w: 1.16, h: 0.78 });
        }
      } else if (pick < 0.72 && !alreadyFelled) {
        const oreKind = (biome.id === 'red_canyon' || biome.id === 'badlands') ? 'ore_silver' : 'ore_iron';
        sprites.push({ id: pid, tex: oreKind, wx, wy, wz, w: 1.16, h: 1.72 });
        harvestNodes.push({ id: pid, kind: oreKind, label: oreKind === 'ore_silver' ? 'Silver Ore Vein' : 'Iron Ore Vein', yieldItem: oreKind === 'ore_silver' ? 'silver_ore' : 'iron_ore', hp: 100, maxHp: 100, wx, wy, wz, w: 1.16, h: 1.72, cx, cz });
      } else if (pick < 0.88) {
        // Properly proportioned weathered desert sandstone outcrops + BLOOM bleached longhorn cow skulls & Ashes barrels!
        if (pick < 0.78) {
          sprites.push({ id: pid, tex: 'bloom_cow_skull', wx, wy, wz, w: 1.15, h: 0.72 });
        } else {
          sprites.push({ id: pid, tex: 'rock_prop', wx, wy, wz, w: 1.42, h: 0.96 });
          const rx2 = wx + 1.45, rz2 = wz + 0.82;
          if (!isBlockedPropSpot(rx2, rz2)) sprites.push({ id: pid + '_r2', tex: pick > 0.84 ? 'ashes_barrel' : 'tree_scrub', wx: rx2, wy: sampleWorldHeight(rx2, rz2), wz: rz2, w: 0.95, h: 1.05 });
        }
      } else {
        wildlifeSpawns.push({ id: pid + '_bird', kind: pick < 0.94 ? 'hawk' : 'crow', wx, wz, homeX: wx, homeZ: wz });
      }
    } else if (biome.id === 'occult_rift' || biome.id === 'ashen' || biome.id === 'swamp') {
      if (pick < 0.40) {
        if (alreadyFelled) addRealTreeStump(builder, sprites, wx, wz, 'dead', pid);
        else {
          const isDead = pick > 0.22;
          const th = isDead ? (4.6 + pick * 2.2) : (6.0 + pick * 2.6);
          const tw = th * (isDead ? 0.62 : 0.52);
          const tTex = isDead ? 'bloom_dead_tree' : 'tree_swamp';
          sprites.push({ id: pid, tex: tTex, wx, wy, wz, w: tw, h: th });
          harvestNodes.push({ id: pid, kind: 'tree', label: isDead ? 'Cursed Deadwood Tree' : 'Bog Cypress Tree', yieldItem: 'timber', hp: 100, maxHp: 100, wx, wy, wz, w: tw, h: th, tex: tTex, cx, cz });
        }
      } else if (pick < 0.58 && !alreadyFelled) {
        sprites.push({ id: pid, tex: 'bloom_swamp_reeds', wx, wy, wz, w: 1.45, h: 1.18 });
      } else if (pick < 0.74 && !alreadyFelled) {
        sprites.push({ id: pid, tex: 'ore_coal', wx, wy, wz, w: 1.24, h: 1.90 });
        harvestNodes.push({ id: pid, kind: 'ore_coal', label: 'Brimstone Coal Vein', yieldItem: 'coal', hp: 100, maxHp: 100, wx, wy, wz, w: 1.24, h: 1.90, cx, cz });
      } else {
        if (pick < 0.82) sprites.push({ id: pid, tex: 'gravestone', wx, wy, wz, w: 1.10, h: 1.45 });
        else if (pick < 0.89) sprites.push({ id: pid, tex: 'bloom_grave_statue', wx, wy, wz, w: 0.92, h: 2.35 });
        else if (pick < 0.95) sprites.push({ id: pid, tex: 'bloom_gargoyle_brazier', wx, wy, wz, w: 0.98, h: 1.38, emissive: true });
        else sprites.push({ id: pid, tex: 'bloom_iron_torch', wx, wy, wz, w: 0.72, h: 1.65, emissive: true });
      }
    } else {
      if (pick < 0.5) sprites.push({ id: pid, tex: 'rock_prop', wx, wy, wz, w: 2.25, h: 1.54 });
      else if (pick < 0.78) sprites.push({ id: pid, tex: 'tree_dead', wx, wy, wz, w: 2.45, h: 5.10 });
      else if (pick < 0.88) sprites.push({ id: pid, tex: 'occult_skull', wx, wy, wz, w: 0.72, h: 0.40 });
      else sprites.push({ id: pid, tex: 'berry_bush', wx, wy, wz, w: 1.42, h: 1.15 });
    }
  }

  // Emit distant environmental smoke cues & circling birds above procedural POIs in this chunk!
  for (const p of prefabs) {
    if (p.x < x0 || p.x >= x1 || p.z < z0 || p.z >= z1) continue;
    const py = sampleWorldHeight(p.x, p.z);
    if (p.prefabId === 'bandit_camp' || p.prefabId === 'vagrant_colony' || p.prefabId === 'abandoned_homestead' || p.prefabId === 'canyon_fort') {
      smokePlumes.push({ id: `smoke_${p.id}`, wx: p.x, wy: py + 1.5, wz: p.z });
    }
    if (p.prefabId === 'cemetery' || p.prefabId === 'ruined_church' || p.prefabId === 'bandit_camp' || p.prefabId === 'battlefield_ruins') {
      wildlifeSpawns.push({ id: `poi_bird_${p.id}`, kind: 'hawk', wx: p.x + 3.5, wz: p.z - 2.0, homeX: p.x, homeZ: p.z, circling: true });
    }
    if (p.prefabId === 'bandit_camp' || p.prefabId === 'canyon_fort' || p.prefabId === 'vagrant_colony') {
      wildlifeSpawns.push({ id: `poi_dog_${p.id}`, kind: 'guard_dog', wx: p.x - 4.0, wz: p.z + 3.2, homeX: p.x, homeZ: p.z, friendly: false });
    }
  }

  // Wilderness Hostile + Huntable Wildlife Spawn Anchor (respects safe-town exclusion, scales infinitely!)
  const scx = x0 + 14 + hash2i(cx + 3, cz - 5) * (CHUNK_SIZE - 28);
  const scz = z0 + 14 + hash2i(cx - 7, cz + 9) * (CHUNK_SIZE - 28);
  const swy = sampleWorldHeight(scx, scz);
  let inSafe = false;
  for (const loc of FRONTIER_LOCATIONS) {
    if (loc.safe && Math.hypot(scx - loc.x, scz - loc.z) < loc.radius + 16) { inSafe = true; break; }
  }
  const distOrigin = Math.hypot(scx, scz);
  const wildThreshold = distOrigin > 380 ? 0.14 : 0.25;
  if (!inSafe && swy > WATER_LEVEL + 0.5 && hash2i(cx * 3 + 17, cz * 5 + 29) > wildThreshold) {
    const outerTier = distOrigin > 820 ? 'legendary' : distOrigin > 460 ? 'rare' : 'normal';
    spawnPoints.push({ id: `wild_${cx}_${cz}`, wx: scx, wy: swy, wz: scz, biome: sampleBiome(scx, scz).id, tier: outerTier });
    if (distOrigin > 460 && hash2i(cx * 11 + 5, cz * 13 + 7) > 0.45) {
      const scx2 = x0 + 16 + hash2i(cx - 9, cz + 15) * (CHUNK_SIZE - 32);
      const scz2 = z0 + 16 + hash2i(cx + 13, cz - 11) * (CHUNK_SIZE - 32);
      const swy2 = sampleWorldHeight(scx2, scz2);
      if (swy2 > WATER_LEVEL + 0.5) {
        spawnPoints.push({ id: `wild2_${cx}_${cz}`, wx: scx2, wy: swy2, wz: scz2, biome: sampleBiome(scx2, scz2).id, tier: outerTier });
      }
    }
  }
  if (!inSafe && swy > WATER_LEVEL + 0.6 && hash2i(cx * 7 + 1, cz * 11 + 2) > 0.58) {
    const wlx = x0 + 18 + hash2i(cx + 11, cz + 3) * 28;
    const wlz = z0 + 18 + hash2i(cx + 5, cz + 17) * 28;
    const wly = sampleWorldHeight(wlx, wlz);
    if (wly > WATER_LEVEL + 0.5) {
      spawnPoints.push({
        id: `wildlife_${cx}_${cz}`, wx: wlx, wy: wly, wz: wlz,
        wildlife: true, forceKind: hash2i(cx, cz) > 0.5 ? 'fist_chicken' : 'fist_rattler',
      });
    }
  }

  // Borderlands-Style Elemental Explosive Barrels & Functional Gas Cans:
  // Ensure EVERY tnt_barrel, ashes_barrel (fuel drum/gas can), and fist_tnt_box is live,
  // color-coded by element (Fire / Corrosive / Shock / Hex), shootable AND chain-reactive!
  const ELEMENT_PROFILES = {
    fire:      { tint: [1.32, 0.62, 0.44], label: 'Incendiary Fuel Drum' },
    corrosive: { tint: [0.58, 1.38, 0.48], label: 'Corrosive Acid Vat' },
    shock:     { tint: [0.48, 1.06, 1.48], label: 'Storm Coil Canister' },
    hex:       { tint: [1.18, 0.56, 1.45], label: 'Brimstone Hex Cask' },
  };
  const registeredBarrelIds = new Set(tntBarrels.map((b) => b.id));
  for (const sp of sprites) {
    if (sp.tex !== 'tnt_barrel' && sp.tex !== 'ashes_barrel' && sp.tex !== 'fist_tnt_box') continue;
    const hVal = (hash2i(Math.round(sp.wx * 3 + 11), Math.round(sp.wz * 3 - 7)) % 1000) / 1000;
    const el = sp.element || (
      sp.tex === 'tnt_barrel' || sp.tex === 'fist_tnt_box'
        ? (hVal < 0.52 ? 'fire' : hVal < 0.72 ? 'corrosive' : hVal < 0.88 ? 'shock' : 'hex')
        : (hVal < 0.34 ? 'fire' : hVal < 0.60 ? 'corrosive' : hVal < 0.82 ? 'shock' : 'hex')
    );
    const prof = ELEMENT_PROFILES[el] || ELEMENT_PROFILES.fire;
    sp.element = el;
    sp.tint = prof.tint;
    if (!registeredBarrelIds.has(sp.id)) {
      registeredBarrelIds.add(sp.id);
      tntBarrels.push({
        id: sp.id, wx: sp.wx, wy: sp.wy, wz: sp.wz,
        element: el, label: prof.label, tex: sp.tex, exploded: false,
      });
    } else {
      const ex = tntBarrels.find((b) => b.id === sp.id);
      if (ex) { ex.element = el; ex.label = prof.label; }
    }
    // Intact Fuel Cans / Elemental Drums can ALSO be salvaged with [E] for tactical fuel/grenades!
    if (sp.tex === 'ashes_barrel' && !interactables.some((it) => it.id === `salvage_${sp.id}`)) {
      interactables.push({
        id: `salvage_${sp.id}`, kind: 'salvage_barrel', barrelId: sp.id, element: el,
        label: `Salvage ${prof.label} (or Shoot to Detonate)`,
        wx: sp.wx, wy: sp.wy + 0.6, wz: sp.wz, radius: 2.8,
      });
    }
  }

  return { builder, colliders, structures: builder.structures, sprites, interactables, lights, spawnPoints, harvestNodes, tntBarrels, npcs, wildlifeSpawns, smokePlumes };
}

export function populateChunkContent(cx, cz, stateStore) {
  const delta = stateStore && typeof stateStore.getChunkDelta === 'function'
    ? stateStore.getChunkDelta(cx, cz)
    : null;
  return buildChunkContent(cx, cz, delta);
}
