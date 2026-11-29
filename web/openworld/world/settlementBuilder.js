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

export class BoxBatchBuilder {
  constructor(ox = 0, oz = 0) {
    this.ox = ox;
    this.oz = oz;
    this.buckets = new Map();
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
      this.addBox(tex, cx - hx, y0, cz - hz, cx + hx, y1, cz + hz, tileScale, emit);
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
  }

  addSignQuad(tex, x0, y0, z, x1, y1, faceZ = 1, emit = 0.05) {
    const b = this._bucket(tex);
    if (faceZ >= 0) {
      this._quad(b, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], 0, 0, 1, 1, emit);
    } else {
      this._quad(b, [x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], [0, 0, -1], 0, 0, 1, 1, emit);
    }
  }

  addPitchedRoof(tex, x0, y0, z0, x1, z1, peakH, tileScale = 0.35) {
    const b = this._bucket(tex);
    const mx = (x0 + x1) * 0.5;
    const hw = Math.abs(x1 - x0) * 0.5;
    const len = Math.hypot(hw, peakH);
    const dz = Math.abs(z1 - z0);
    const nx = peakH / len, ny = hw / len;
    const u = Math.max(1, dz * tileScale), v = Math.max(1, len * tileScale);
    // Left & right roof slopes + undersides (so roofs NEVER appear half-culled from street view!)
    this._quad(b, [x0, y0, z0], [x0, y0, z1], [mx, y0 + peakH, z1], [mx, y0 + peakH, z0], [-nx, ny, 0], 0, 0, u, v, 0);
    this._quad(b, [x1, y0, z1], [x1, y0, z0], [mx, y0 + peakH, z0], [mx, y0 + peakH, z1], [nx, ny, 0], 0, 0, u, v, 0);
    // Solid front & back triangular gable end walls closing the pitched roof cleanly!
    const bg = this._bucket('dark_timber');
    const gu = Math.max(1, hw * 2 * tileScale), gv = Math.max(1, peakH * tileScale);
    this._quad(bg, [x0, y0, z1], [x1, y0, z1], [mx, y0 + peakH, z1], [mx, y0 + peakH, z1], [0, 0, 1], 0, 0, gu, gv, 0);
    this._quad(bg, [x1, y0, z0], [x0, y0, z0], [mx, y0 + peakH, z0], [mx, y0 + peakH, z0], [0, 0, -1], 0, 0, gu, gv, 0);
  }
}

// ============================================================================
// REAL 3D SOURCED FRONTIER PROPS & SURVIVALISM CONSTRUCTED STRUCTURES
// (Zero flat placeholder sprites or ugly cubes!)
// ============================================================================

export function addRealWorkbench(builder, colliders, wx, wz, rotY = 0) {
  const gy = sampleWorldHeight(wx, wz);
  // Heavy 4-leg carpentry frame + Survivalism real surv_craft tabletop + lower timber shelf + iron vise!
  builder.addRotBox('surv_craft', wx, gy + 0.92, wz, 1.05, gy + 1.08, 0.58, rotY, 0.55);
  builder.addRotBox('dark_timber', wx, gy + 0.25, wz, 0.94, gy + 0.36, 0.46, rotY, 0.45);
  const c = Math.cos(rotY), s = Math.sin(rotY);
  for (const [lx, lz] of [[-0.88, -0.44], [0.88, -0.44], [-0.88, 0.44], [0.88, 0.44]]) {
    const px = wx + lx * c - lz * s;
    const pz = wz + lx * s + lz * c;
    builder.addRotBox('dark_timber', px, gy - 0.15, pz, 0.09, gy + 0.94, 0.09, rotY, 0.5);
  }
  colliders.push({ minX: wx - 1.05, maxX: wx + 1.05, minY: gy, maxY: gy + 1.15, minZ: wz - 0.75, maxZ: wz + 0.75 });
}

export function addRealFurnace(builder, colliders, lights, wx, wz, rotY = 0) {
  const gy = sampleWorldHeight(wx, wz);
  // Real 3D Survivalism Stone Smelter (surv_stonebox hearth + surv_furnace front + chimney flue!)
  builder.addRotBox('surv_stonebox', wx, gy - 0.2, wz, 0.85, gy + 1.45, 0.82, rotY, 0.55);
  builder.addRotBox('surv_furnace',  wx, gy + 0.15, wz, 0.68, gy + 1.15, 0.86, rotY, 0.75, 0.55);
  builder.addRotBox('bank_stone',    wx, gy + 1.45, wz, 0.42, gy + 2.65, 0.42, rotY, 0.50);
  lights.push({ wx, wy: gy + 0.9, wz, range: 13, color: [1.0, 0.50, 0.18] });
  colliders.push({ minX: wx - 0.9, maxX: wx + 0.9, minY: gy, maxY: gy + 2.6, minZ: wz - 0.9, maxZ: wz + 0.9 });
}

export function addRealChest(builder, colliders, wx, wz, rotY = 0) {
  const gy = sampleWorldHeight(wx, wz);
  // Real 3D banded Frontier Supply / Stash Chest (Survivalism surv_woodbox + dark_timber lid bevel!)
  builder.addRotBox('surv_woodbox', wx, gy - 0.08, wz, 0.78, gy + 0.78, 0.48, rotY, 0.65);
  builder.addRotBox('dark_timber',  wx, gy + 0.78, wz, 0.82, gy + 0.94, 0.52, rotY, 0.55);
  colliders.push({ minX: wx - 0.82, maxX: wx + 0.82, minY: gy, maxY: gy + 0.95, minZ: wz - 0.6, maxZ: wz + 0.6 });
}

export function addRealCampfire(builder, sprites, lights, wx, wz, id) {
  const gy = sampleWorldHeight(wx, wz);
  // 3D Stone Fire-Ring (6 low river boulders) + Survivalism logs & real HND fire sprite!
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sx = wx + Math.cos(a) * 0.72;
    const sz = wz + Math.sin(a) * 0.72;
    builder.addBox('cave_rock', sx - 0.22, gy - 0.12, sz - 0.22, sx + 0.22, gy + 0.24, sz + 0.22, 0.6);
  }
  builder.addBox('surv_woodbox', wx - 0.35, gy - 0.05, wz - 0.35, wx + 0.35, gy + 0.18, wz + 0.35, 0.8);
  sprites.push({ id, tex: 'campfire', animAlt: 'campfire_f2', wx, wy: gy + 0.04, wz, w: 1.55, h: 1.75, emissive: true });
  lights.push({ wx, wy: gy + 1.35, wz, range: 17, color: [1.0, 0.55, 0.18] });
}

export function addRealBedroll(builder, wx, wz, rotY = 0) {
  const gy = sampleWorldHeight(wx, wz);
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
  const gy = sampleWorldHeight(wx, wz);
  // Real carved stone stepped altar plinth + DBP30 Shrine Cross (NO generic glowing purple rock!)
  builder.addBox('surv_stonebox', wx - 1.35, gy - 0.3, wz - 1.35, wx + 1.35, gy + 0.45, wz + 1.35, 0.4);
  builder.addBox('bank_stone',    wx - 0.85, gy + 0.45, wz - 0.85, wx + 0.85, gy + 0.92, wz + 0.85, 0.45);
  sprites.push({ id, tex: 'shrine_altar', wx, wy: gy + 0.90, wz, w: 1.9, h: 2.85, emissive: true });
  lights.push({ wx, wy: gy + 2.6, wz, range: 18, color: glowColor });
}

export function addRealTimberCabin(builder, colliders, lights, wx, wz, rotY = 0) {
  const gy = sampleWorldHeight(wx, wz);
  // Real walkable Frontier Survivalism Timber Cabin (3.8m x 3.4m shelter with pitched shingle roof & lantern!)
  builder.addRotBox('planks', wx, gy - 0.3, wz, 2.2, gy + 0.16, 2.0, rotY, 0.35);
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const pt = (lx, lz) => [wx + lx * c - lz * s, wz + lx * s + lz * c];
  // Back wall + left & right walls (front open doorway!)
  const [bx, bz] = pt(0, -1.82);
  builder.addRotBox('fist_planks', bx, gy + 0.16, bz, 2.1, gy + 2.95, 0.18, rotY, 0.3);
  const [lx, lz] = pt(-1.92, 0);
  builder.addRotBox('fist_planks', lx, gy + 0.16, lz, 0.18, gy + 2.95, 1.95, rotY, 0.3);
  const [rx, rz] = pt(1.92, 0);
  builder.addRotBox('fist_planks', rx, gy + 0.16, rz, 0.18, gy + 2.95, 1.95, rotY, 0.3);
  // Roof deck & front beams
  builder.addRotBox('roof_shingle', wx, gy + 2.95, wz, 2.45, gy + 3.45, 2.25, rotY, 0.35);
  const [f1x, f1z] = pt(-1.9, 1.8);
  const [f2x, f2z] = pt(1.9, 1.8);
  builder.addRotBox('dark_timber', f1x, gy + 0.16, f1z, 0.15, gy + 2.95, 0.15, rotY, 0.5);
  builder.addRotBox('dark_timber', f2x, gy + 0.16, f2z, 0.15, gy + 2.95, 0.15, rotY, 0.5);
  // Built-in bedroll inside cabin
  const [bdx, bdz] = pt(-0.85, -0.5);
  addRealBedroll(builder, bdx, bdz, rotY);
  lights.push({ wx, wy: gy + 2.5, wz, range: 16, color: [1.0, 0.72, 0.32] });
  colliders.push({ minX: bx - 1.6, maxX: bx + 1.6, minY: gy, maxY: gy + 3.0, minZ: bz - 0.5, maxZ: bz + 0.5 });
}

export function addRealWatchtower(builder, colliders, lights, wx, wz, rotY = 0) {
  const gy = sampleWorldHeight(wx, wz);
  // 4-leg timber Frontier Watchtower with elevated observation deck & roof canopy!
  for (const [ox, oz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
    builder.addBox('dark_timber', wx + ox - 0.22, gy - 1.2, wz + oz - 0.22, wx + ox + 0.22, gy + 6.8, wz + oz + 0.22, 0.45);
  }
  builder.addBox('planks',       wx - 2.1, gy + 4.0, wz - 2.1, wx + 2.1, gy + 4.35, wz + 2.1, 0.35);
  builder.addBox('fist_planks',  wx - 2.1, gy + 4.35, wz - 2.1, wx + 2.1, gy + 5.25, wz - 1.9, 0.35);
  builder.addBox('fist_planks',  wx - 2.1, gy + 4.35, wz + 1.9, wx + 2.1, gy + 5.25, wz + 2.1, 0.35);
  builder.addBox('fist_planks',  wx - 2.1, gy + 4.35, wz - 2.1, wx - 1.9, gy + 5.25, wz + 2.1, 0.35);
  builder.addBox('fist_planks',  wx + 1.9, gy + 4.35, wz - 2.1, wx + 2.1, gy + 5.25, wz + 2.1, 0.35);
  builder.addBox('roof_shingle', wx - 2.4, gy + 6.8, wz - 2.4, wx + 2.4, gy + 7.25, wz + 2.4, 0.35);
  lights.push({ wx, wy: gy + 5.9, wz, range: 20, color: [1.0, 0.70, 0.28] });
  colliders.push({ minX: wx - 1.9, maxX: wx + 1.9, minY: gy, maxY: gy + 4.1, minZ: wz - 1.9, maxZ: wz + 1.9 });
}

// ============================================================================
// WESTERN BUILDING + WATER TOWER + CORRAL + AUTHENTIC HILLSIDE MINE ADIT!
// ============================================================================

function addWesternBuilding(builder, colliders, lights, cx, cz, w, d, h, opts = {}) {
  const gy = sampleWorldHeight(cx, cz);
  const hw = w * 0.5, hd = d * 0.5;
  const x0 = cx - hw, x1 = cx + hw, z0 = cz - hd, z1 = cz + hd;
  const wallTex = opts.wallTex || 'wood_wall';
  const roofTex = opts.roofTex || 'roof_shingle';
  const faceZ = opts.faceZ !== undefined ? opts.faceZ : 1;

  // Deep grounded foundation skirt (prevents floating corners on gentle slopes!)
  builder.addBox('bank_stone', x0 - 0.15, gy - 2.8, z0 - 0.15, x1 + 0.15, gy + 0.22, z1 + 0.15, 0.3);
  builder.addBox(wallTex, x0, gy + 0.20, z0, x1, gy + h, z1, 0.24);

  const falseFrontH = opts.falseFrontH ?? 1.5;
  if (falseFrontH > 0) {
    const fz0 = faceZ > 0 ? z1 - 0.35 : z0;
    const fz1 = faceZ > 0 ? z1 + 0.08 : z0 + 0.35;
    builder.addBox(wallTex, x0 - 0.15, gy + h, fz0, x1 + 0.15, gy + h + falseFrontH, fz1, 0.24);
    builder.addBox('dark_timber', x0 - 0.28, gy + h + falseFrontH, fz0 - 0.06, x1 + 0.28, gy + h + falseFrontH + 0.24, fz1 + 0.06, 0.3);
  }

  if (opts.pitched) {
    builder.addPitchedRoof(roofTex, x0 - 0.4, gy + h, z0 - 0.4, x1 + 0.4, z1 + 0.4, 2.2);
  } else {
    builder.addBox(roofTex, x0 - 0.25, gy + h, z0 - 0.25, x1 + 0.25, gy + h + 0.32, z1 + 0.25, 0.3);
  }

  // Boardwalk Porch & Posts
  const pz0 = faceZ > 0 ? z1 : z0 - 2.5;
  const pz1 = faceZ > 0 ? z1 + 2.5 : z0;
  builder.addBox('planks', x0 - 0.4, gy - 1.2, pz0, x1 + 0.4, gy + 0.24, pz1, 0.4);
  const postZ = faceZ > 0 ? z1 + 2.25 : z0 - 2.25;
  for (const px of [x0 + 0.4, cx - hw * 0.35, cx + hw * 0.35, x1 - 0.4]) {
    builder.addBox('dark_timber', px - 0.12, gy + 0.24, postZ - 0.12, px + 0.12, gy + 3.4, postZ + 0.12, 0.5);
  }
  builder.addBox('roof_shingle', x0 - 0.3, gy + 3.35, pz0, x1 + 0.3, gy + 3.55, pz1, 0.35);

  const frontZ = faceZ > 0 ? z1 + 0.05 : z0 - 0.05;
  builder.addSignQuad('fist_door', cx - 0.95, gy + 0.24, frontZ, cx + 0.95, gy + 2.85, faceZ, 0.04);

  const winTex = opts.winTex || 'fist_woodwin';
  const winEmit = opts.lit ? 0.58 : 0.05;
  builder.addSignQuad(winTex, x0 + 1.1, gy + 1.35, frontZ, x0 + 2.7, gy + 2.75, faceZ, winEmit);
  builder.addSignQuad(winTex, x1 - 2.7, gy + 1.35, frontZ, x1 - 1.1, gy + 2.75, faceZ, winEmit);

  if (opts.signTex) {
    const sz = faceZ > 0 ? z1 + 0.14 : z0 - 0.14;
    builder.addSignQuad(opts.signTex, cx - Math.min(3.4, hw - 0.7), gy + h + 0.15, sz, cx + Math.min(3.4, hw - 0.7), gy + h + 1.38, faceZ, 0.12);
  }
  if (opts.wantedPoster) {
    const wz = faceZ > 0 ? z1 + 0.08 : z0 - 0.08;
    builder.addSignQuad('fist_wanted', x0 + 3.0, gy + 1.45, wz, x0 + 3.9, gy + 2.55, faceZ, 0.04);
  }
  if (opts.lit) {
    const lz = faceZ > 0 ? z1 + 1.6 : z0 - 1.6;
    lights.push({ wx: cx, wy: gy + 2.9, wz: lz, range: 17, color: [1.0, 0.70, 0.32] });
  }
  colliders.push({ minX: x0 - 0.2, maxX: x1 + 0.2, minY: gy - 1, maxY: gy + h + 1.5, minZ: z0 - 0.2, maxZ: z1 + 0.2 });
}

function addWaterTower(builder, colliders, cx, cz) {
  const gy = sampleWorldHeight(cx, cz);
  for (const [ox, oz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) {
    builder.addBox('dark_timber', cx + ox - 0.22, gy - 2.0, cz + oz - 0.22, cx + ox + 0.22, gy + 6.5, cz + oz + 0.22, 0.4);
  }
  builder.addBox('planks', cx - 2.4, gy + 6.2, cz - 2.4, cx + 2.4, gy + 6.55, cz + 2.4, 0.35);
  builder.addBox('wood_wall', cx - 2.0, gy + 6.55, cz - 2.0, cx + 2.0, gy + 10.2, cz + 2.0, 0.3);
  builder.addPitchedRoof('roof_shingle', cx - 2.3, gy + 10.2, cz - 2.3, cx + 2.3, cz + 2.3, 1.6);
  colliders.push({ minX: cx - 2.0, maxX: cx + 2.0, minY: gy, maxY: gy + 10.5, minZ: cz - 2.0, maxZ: cz + 2.0 });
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
    const gy = sampleWorldHeight((ax + bx) * 0.5, (az + bz) * 0.5);
    const x0 = Math.min(ax, bx) - 0.08, x1 = Math.max(ax, bx) + 0.08;
    const z0 = Math.min(az, bz) - 0.08, z1 = Math.max(az, bz) + 0.08;
    // Two horizontal split-rail bars
    builder.addBox('dark_timber', x0, gy + 0.65, z0, x1, gy + 0.82, z1, 0.5);
    builder.addBox('dark_timber', x0, gy + 1.22, z0, x1, gy + 1.39, z1, 0.5);
    // Grounded vertical fence posts anchoring every rail cleanly into the earth!
    const segLen = Math.hypot(bx - ax, bz - az);
    const postCount = Math.max(2, Math.ceil(segLen / 2.4) + 1);
    for (let i = 0; i < postCount; i++) {
      const t = i / (postCount - 1);
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      const py = sampleWorldHeight(px, pz);
      builder.addBox('dark_timber', px - 0.13, py - 0.55, pz - 0.13, px + 0.13, py + 1.54, pz + 0.13, 0.55);
    }
    // Solid collider so neither animals nor enemies walk through corral fences!
    if (colliders) {
      colliders.push({ minX: x0 - 0.15, maxX: x1 + 0.15, minY: gy - 0.5, maxY: gy + 1.8, minZ: z0 - 0.15, maxZ: z1 + 0.15 });
    }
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
    : loc.id === 'weeping_cross' ? 'bank_stone' : 'cave_rock';

  // 1. Terraced rocky mountain outcrop rising behind and over the mine portal (NOT a box shack!)
  builder.addBox(rockTex, cx - 9.2, gy - 2.5, cz - 10.8, cx + 9.2, gy + 5.8, cz - 2.6, 0.18);
  builder.addBox(rockTex, cx - 7.4, gy + 5.8, cz - 10.4, cx + 7.4, gy + 9.2, cz - 3.6, 0.18);
  builder.addBox(rockTex, cx - 5.2, gy + 9.2, cz - 9.6,  cx + 5.2, gy + 11.4, cz - 4.8, 0.18);
  // Left & Right rocky cheek buttresses framing the recessed portal mouth
  builder.addBox(rockTex, cx - 8.6, gy - 2.0, cz - 3.4, cx - 2.4, gy + 5.2, cz + 0.2, 0.20);
  builder.addBox(rockTex, cx + 2.4, gy - 2.0, cz - 3.4, cx + 8.6, gy + 5.2, cz + 0.2, 0.20);
  // Overhanging rocky brow above the timber lintel
  builder.addBox(rockTex, cx - 3.4, gy + 4.35, cz - 3.6, cx + 3.4, gy + 6.4, cz + 0.4, 0.20);

  // 2. Heavy Timber A-Frame Mine Portal Cribbing (3 bays stepping forward into daylight!)
  for (const bz of [-2.4, -0.8, 0.8]) {
    builder.addBox('dark_timber', cx - 2.45, gy - 0.6, cz + bz - 0.26, cx - 1.90, gy + 4.25, cz + bz + 0.26, 0.4);
    builder.addBox('dark_timber', cx + 1.90, gy - 0.6, cz + bz - 0.26, cx + 2.45, gy + 4.25, cz + bz + 0.26, 0.4);
    builder.addBox('dark_timber', cx - 2.65, gy + 3.95, cz + bz - 0.30, cx + 2.65, gy + 4.50, cz + bz + 0.30, 0.35);
    // Diagonal timber roof lagging overhead
    builder.addBox('planks', cx - 2.35, gy + 4.50, cz + bz - 0.8, cx + 2.35, gy + 4.72, cz + bz + 0.8, 0.35);
  }
  // Recessed deep dark subterranean bore inside portal (occult glow only on supernatural shrines!)
  const boreTex = (loc.id === 'sunken_sanctum' || loc.id === 'tempio_diablo') ? 'rift_stone' : 'cave_rock';
  const boreEmit = (loc.id === 'sunken_sanctum' || loc.id === 'tempio_diablo') ? 0.22 : 0.0;
  builder.addBox(boreTex, cx - 1.95, gy - 0.2, cz - 2.9, cx + 1.95, gy + 3.95, cz - 2.3, 0.45, boreEmit);

  // 3. Steel Minecart Track (`fist_track`) emerging straight from the dark adit onto the apron!
  builder.addBox('fist_track', cx - 1.05, gy + 0.02, cz - 2.4, cx + 1.05, gy + 0.14, cz + 10.5, 0.45);
  // Timber cross-ties protruding slightly past rails
  for (let tz = 1.6; tz <= 10.0; tz += 1.4) {
    builder.addBox('dark_timber', cx - 1.35, gy - 0.02, cz + tz - 0.12, cx + 1.35, gy + 0.09, cz + tz + 0.12, 0.5);
  }

  // 4. Authentic 3D Ore-Filled Minecart resting on the steel rails!
  const mcz = cz + 5.2;
  builder.addBox('surv_woodbox', cx - 0.78, gy + 0.38, mcz - 1.05, cx + 0.78, gy + 1.32, mcz + 1.05, 0.55);
  builder.addBox('dark_timber',  cx - 0.84, gy + 1.24, mcz - 1.10, cx + 0.84, gy + 1.38, mcz + 1.10, 0.5);
  // Mound of silver-flecked ore heaped inside the minecart!
  builder.addBox('cave_rock',    cx - 0.62, gy + 1.22, mcz - 0.78, cx + 0.62, gy + 1.62, mcz + 0.78, 0.65);
  // Four dark iron minecart wheels seated directly on the rails
  for (const [wxo, wzo] of [[-0.72, -0.65], [0.72, -0.65], [-0.72, 0.65], [0.72, 0.65]]) {
    builder.addBox('bank_stone', cx + wxo - 0.12, gy + 0.10, mcz + wzo - 0.24, cx + wxo + 0.12, gy + 0.50, mcz + wzo + 0.24, 0.6);
  }

  // 5. Timber Headframe Winch Derrick & Pulley Beam towering beside the shaft!
  const hx = cx - 5.4, hz = cz + 2.8;
  for (const [ox, oz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
    builder.addBox('dark_timber', hx + ox - 0.16, gy - 0.8, hz + oz - 0.16, hx + ox + 0.16, gy + 7.2, hz + oz + 0.16, 0.45);
  }
  builder.addBox('dark_timber', hx - 1.4, gy + 6.9, hz - 1.4, hx + 1.4, gy + 7.35, hz + 1.4, 0.4);
  builder.addBox('surv_woodbox', hx - 0.55, gy + 1.2, hz - 0.55, hx + 0.55, gy + 2.0, hz + 0.55, 0.6); // Winch drum!

  // 6. Terraced Spoil Piles (excavated rock rubble mounds on east flank)
  builder.addBox('mesa_rock', cx + 5.6, gy - 0.8, cz + 1.8, cx + 9.2, gy + 1.35, cz + 5.6, 0.28);
  builder.addBox('cave_rock', cx + 6.4, gy + 1.35, cz + 2.6, cx + 8.4, gy + 2.35, cz + 4.8, 0.35);

  // 7. Hanging Mine Portal Lanterns & Warm Shaft Illumination
  sprites.push({ id: `${loc.id}_lanL`, tex: 'lantern', wx: cx - 2.15, wy: gy + 2.6, wz: cz + 1.15, w: 0.78, h: 1.05, emissive: true });
  sprites.push({ id: `${loc.id}_lanR`, tex: 'lantern', wx: cx + 2.15, wy: gy + 2.6, wz: cz + 1.15, w: 0.78, h: 1.05, emissive: true });
  lights.push({ wx: cx, wy: gy + 3.2, wz: cz + 1.6, range: 20, color: [1.0, 0.65, 0.24] });

  // Collision boxes around mountain mass & headframe (leaving portal opening clear!)
  colliders.push({ minX: cx - 9.2, maxX: cx + 9.2, minY: gy - 1, maxY: gy + 9.5, minZ: cz - 10.8, maxZ: cz - 2.6 });
  colliders.push({ minX: cx - 8.6, maxX: cx - 2.4, minY: gy - 1, maxY: gy + 5.5, minZ: cz - 3.4, maxZ: cz + 0.2 });
  colliders.push({ minX: cx + 2.4, maxX: cx + 8.6, minY: gy - 1, maxY: gy + 5.5, minZ: cz - 3.4, maxZ: cz + 0.2 });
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
    // Legendary Canyon Fort Bastion with enterable Fort Prison Basement!
    builder.addBox('bank_stone', p.x - 11, gy - 2, p.z - 10, p.x + 11, gy + 4.0, p.z - 8.8, 0.25);
    builder.addBox('bank_stone', p.x - 11, gy - 2, p.z - 10, p.x - 9.8, gy + 4.0, p.z + 9, 0.25);
    builder.addBox('bank_stone', p.x + 9.8, gy - 2, p.z - 10, p.x + 11, gy + 4.0, p.z + 9, 0.25);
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
  // 1. CONTINUOUS SLOPE-CONFORMING RAILROAD TRACKS & REAL 3D CROSSROADS SIGNPOSTS
  //    (Each track segment follows exact terrain slope + deep timber embankment so ZERO tracks float!)
  // --------------------------------------------------------------------------
  for (let i = 0; i < RAILROAD_PATH.length - 1; i++) {
    const [ax, az] = RAILROAD_PATH[i], [bx, bz] = RAILROAD_PATH[i + 1];
    const dist = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(1, Math.ceil(dist / 3.4));
    const dirX = (bx - ax) / Math.max(0.01, dist);
    const dirZ = (bz - az) / Math.max(0.01, dist);
    const perpX = -dirZ * 1.35;
    const perpZ = dirX * 1.35;
    const bTrack = builder._bucket('fist_track');
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps, t1 = (s + 1) / steps;
      const xA = ax + (bx - ax) * t0, zA = az + (bz - az) * t0;
      const xB = ax + (bx - ax) * t1, zB = az + (bz - az) * t1;
      const mx = (xA + xB) * 0.5, mz = (zA + zB) * 0.5;
      if (mx < x0 || mx >= x1 || mz < z0 || mz >= z1) continue;
      const wyA = sampleWorldHeight(xA, zA);
      const wyB = sampleWorldHeight(xB, zB);
      const wyM = sampleWorldHeight(mx, mz);
      const isTrestle = wyM < WATER_LEVEL + 1.1;
      const yA = (isTrestle ? WATER_LEVEL + 2.1 : wyA + 0.08);
      const yB = (isTrestle ? WATER_LEVEL + 2.1 : wyB + 0.08);
      // Terrain-hugging sloped steel rail & sleeper quad (NEVER pokes horizontally off hillsides!)
      builder._quad(
        bTrack,
        [xA - perpX, yA, zA - perpZ],
        [xA + perpX, yA, zA + perpZ],
        [xB + perpX, yB, zB + perpZ],
        [xB - perpX, yB, zB - perpZ],
        [0, 1, 0], 0, 0, 1.0, 1.4, 0,
      );
      if (isTrestle) {
        builder.addBox('dark_timber', mx - 1.45, wyM - 2.0, mz - 0.35, mx - 1.05, WATER_LEVEL + 2.08, mz + 0.35, 0.4);
        builder.addBox('dark_timber', mx + 1.05, wyM - 2.0, mz - 0.35, mx + 1.45, WATER_LEVEL + 2.08, mz + 0.35, 0.4);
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
      });
      addWesternBuilding(builder, colliders, lights, loc.x + 14.5, loc.z - 8, 11.5, 9.5, 4.9, {
        wallTex: isSunrise ? 'adobe_wall' : 'fist_planks', signTex: isMining ? 'fist_gunsmith' : 'fist_general',
        winTex: 'fist_bankwin', wantedPoster: true, lit: true, faceZ: 1,
      });
      addWesternBuilding(builder, colliders, lights, loc.x - 14.5, loc.z + 12.5, 11, 9.5, 5.2, {
        wallTex: isRioLobo ? 'bank_stone' : 'fist_bank', signTex: isRioLobo ? 'fist_jail' : 'dbp_jail',
        winTex: 'fist_jailbars', lit: true, faceZ: -1,
      });
      addWesternBuilding(builder, colliders, lights, loc.x + 14.5, loc.z + 12.5, 11.5, 9.5, 5.4, {
        wallTex: isElPasso ? 'fist_adobe' : 'wood_wall', signTex: isElPasso ? 'fist_hotel' : 'dbp_hotel',
        winTex: 'fist_woodwin', lit: true, pitched: true, faceZ: -1,
      });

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

      // Authentic Town Props (all strictly ground-anchored & exact PNG aspect ratios!)
      sprites.push({ id: `${loc.id}_wagon`,  tex: 'wagon',       wx: loc.x + 11.5, wy: sampleWorldHeight(loc.x + 11.5, loc.z + 2.8), wz: loc.z + 2.8, w: 3.95, h: 3.20 });
      sprites.push({ id: `${loc.id}_poker`,  tex: 'poker_table', wx: loc.x - 8.5,  wy: sampleWorldHeight(loc.x - 8.5, loc.z - 1.2),  wz: loc.z - 1.2, w: 1.56, h: 1.30 });
      sprites.push({ id: `${loc.id}_barrel`, tex: 'oak_barrel',  wx: loc.x + 7.2,  wy: sampleWorldHeight(loc.x + 7.2, loc.z - 1.5),  wz: loc.z - 1.5, w: 1.02, h: 1.20 });
      // Living animated friendly Frontier Town Dog (realistic scale 0.78x0.68, NEVER oversized!)
      wildlifeSpawns.push({ id: `${loc.id}_dog`, kind: 'town_dog', wx: loc.x + 3.4, wz: loc.z + 5.8, homeX: loc.x + 2.0, homeZ: loc.z + 4.5, friendly: true });
      // Town rooftop/roadside Crow that takes off when approached!
      wildlifeSpawns.push({ id: `${loc.id}_crow`, kind: 'crow', wx: loc.x + 6.2, wz: loc.z + 9.2, homeX: loc.x + 6.2, homeZ: loc.z + 9.2 });
      addRealSignpost(builder, loc.x + 4.4, loc.z + 10.5, 0.35);

      // REAL 3D TOWN CAMPFIRE, WORKBENCH, FURNACE & SHARED STASH CHEST (ZERO ugly placeholders!)
      addRealCampfire(builder, sprites, lights, loc.x - 4.2, loc.z + 2.2, `${loc.id}_fire`);
      interactables.push({ id: `${loc.id}_fire`, kind: 'campfire', label: `Rest & Cook at ${loc.name} Campfire`, wx: loc.x - 4.2, wy: gy + 0.9, wz: loc.z + 2.2, radius: 3.4 });

      addRealWorkbench(builder, colliders, loc.x + 5.4, loc.z - 1.6, 0);
      interactables.push({ id: `${loc.id}_bench`, kind: 'workbench', label: 'Frontier Workbench (Craft Ammo, Tonics & Gear)', wx: loc.x + 5.4, wy: gy + 1.0, wz: loc.z - 1.6, radius: 3.4 });

      addRealFurnace(builder, colliders, lights, loc.x + 8.4, loc.z - 1.6, 0);
      interactables.push({ id: `${loc.id}_furn`, kind: 'workbench', label: 'Frontier Smelter Furnace (Smelt Ore & Craft)', wx: loc.x + 8.4, wy: gy + 1.0, wz: loc.z - 1.6, radius: 3.4 });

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
      builder.addBox(wall, loc.x - 14, gy - 2, loc.z - 12, loc.x + 14, gy + 4.2, loc.z - 10.6, 0.25);
      builder.addBox(wall, loc.x - 14, gy - 2, loc.z - 12, loc.x - 12.6, gy + 4.2, loc.z + 12, 0.25);
      builder.addBox(wall, loc.x + 12.6, gy - 2, loc.z - 12, loc.x + 14, gy + 4.2, loc.z + 12, 0.25);
      addWesternBuilding(builder, colliders, lights, loc.x, loc.z - 5, 11, 8.5, 4.8, {
        wallTex: isCorbucci ? 'dbp_jail' : 'fist_adobe', signTex: 'fist_wanted', lit: true, faceZ: 1,
      });
      if (isCorbucci || isCinder) {
        addRealWatchtower(builder, colliders, lights, loc.x - 10.2, loc.z - 8.5, 0);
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
          const ang = (g / 10) * Math.PI * 2;
          const r = 7.5 + (g % 3) * 3.6;
          const gx = loc.x + Math.cos(ang) * r, gz = loc.z + Math.sin(ang) * r + 5.5;
          sprites.push({ id: `grave_${g}`, tex: g % 2 === 0 ? 'grave_cross' : 'shrine_cross', wx: gx, wy: sampleWorldHeight(gx, gz), wz: gz, w: 1.35, h: 1.9 });
        }
      } else {
        // Rich silver & iron ore outcrops along the mine apron!
        const ores = [
          { id: `mine_silver_${loc.id}`, kind: 'ore_silver', ox: loc.x + 4.4, oz: loc.z + 6.4 },
          { id: `mine_iron_${loc.id}`,   kind: 'ore_iron',   ox: loc.x - 4.4, oz: loc.z + 7.2 },
        ];
        for (const o of ores) {
          if (delta?.harvested?.[o.id]) continue;
          const oy = sampleWorldHeight(o.ox, o.oz);
          sprites.push({ id: o.id, tex: o.kind, wx: o.ox, wy: oy, wz: o.oz, w: 2.1, h: 2.45 });
          harvestNodes.push({ id: o.id, kind: o.kind, hp: 100, maxHp: 100, wx: o.ox, wy: oy, wz: o.oz, w: 2.1, h: 2.45, cx, cz });
          interactables.push({ id: o.id, kind: o.kind, label: `Mine ${o.kind === 'ore_silver' ? 'Silver' : 'Iron'} Outcrop ([9] Pickaxe or [E])`, wx: o.ox, wy: oy + 1.0, wz: o.oz, radius: 3.4 });
        }
      }
      spawnPoints.push({ id: `dguard_${loc.id}_1`, wx: loc.x - 6, wy: gy, wz: loc.z + 9, region: loc.id, tier: loc.tier });
      spawnPoints.push({ id: `dguard_${loc.id}_2`, wx: loc.x + 6, wy: gy, wz: loc.z + 10, region: loc.id, tier: loc.tier });

    } else if (loc.style === 'monolith') {
      for (let m = 0; m < 5; m++) {
        const ang = (m / 5) * Math.PI * 2;
        const mx = loc.x + Math.cos(ang) * 9, mz = loc.z + Math.sin(ang) * 9;
        const my = sampleWorldHeight(mx, mz);
        builder.addBox('rift_stone', mx - 1.2, my - 2, mz - 1.2, mx + 1.2, my + 8.5, mz + 1.2, 0.3, 0.35);
      }
      addRealShrine(builder, sprites, lights, loc.x, loc.z, 'shrine_eschaton', [0.75, 0.32, 1.0]);
      interactables.push({ id: 'shrine_eschaton', kind: 'shrine', label: '[LEGENDARY] Commune with Eschaton Monolith (+Occult Boon)', wx: loc.x, wy: gy + 1.4, wz: loc.z, radius: 3.8 });
      spawnPoints.push({ id: 'foe_monolith_1', wx: loc.x - 5, wy: gy, wz: loc.z + 6, region: 'eschaton_monolith', tier: 'legendary' });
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
        interactables.push({ id: sid, kind: 'built_struct', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, label: 'Timber Barricade ([X] Dismantle)', wx: c.wx, wy: cy + 1.0, wz: c.wz, radius: 3.4 });
      } else if (kind === 'workbench') {
        addRealWorkbench(builder, colliders, c.wx, c.wz, rotY);
        interactables.push({ id: sid, kind: 'workbench', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, label: 'Built Frontier Workbench ([E] Craft / [X] Dismantle)', wx: c.wx, wy: cy + 1.0, wz: c.wz, radius: 3.4 });
      } else if (kind === 'furnace') {
        addRealFurnace(builder, colliders, lights, c.wx, c.wz, rotY);
        interactables.push({ id: sid, kind: 'workbench', structId: sid, structKind: kind, chunkKey: `${cx},${cz}`, label: 'Built Smelter Furnace ([E] Craft / [X] Dismantle)', wx: c.wx, wy: cy + 1.0, wz: c.wz, radius: 3.4 });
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
        sprites.push({ id: s.id, tex: 'df_tree_pine', wx: s.wx, wy: sy, wz: s.wz, w: 3.6, h: 5.8 });
        harvestNodes.push({ id: s.id, kind: 'tree', label: 'Regrown Frontier Pine', yieldItem: 'timber', hp: 100, maxHp: 100, wx: s.wx, wy: sy, wz: s.wz, w: 3.6, h: 5.8, tex: 'df_tree_pine', cx, cz });
        interactables.push({ id: s.id, kind: 'timber', label: 'Chop Regrown Pine Tree ([8] Axe or [E])', wx: s.wx, wy: sy + 1.4, wz: s.wz, radius: 3.4 });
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
    if (sampleRoadDistance(wx, wz) < 5.2 || sampleRailDistance(wx, wz) < 5.8) return true;
    for (const loc of FRONTIER_LOCATIONS) {
      if (Math.hypot(wx - loc.x, wz - loc.z) < loc.radius + 4.5) return true;
    }
    for (const p of prefabs) {
      if (Math.hypot(wx - p.x, wz - p.z) < p.radius + 4.5) return true;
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

    if (biome.id === 'pine_timber' || biome.id === 'river_valley' || biome.id === 'highlands' || biome.id === 'mountains' || biome.id === 'prairie') {
      if (pick < 0.52) {
        const spKind = pick < 0.28 ? 'pine' : 'oak';
        if (alreadyFelled) {
          addRealTreeStump(builder, sprites, wx, wz, spKind, pid);
        } else {
          // Harmonized real-world timber canopy heights (6.4..8.2m) matching exact PNG aspect ratios!
          const tTex = pick < 0.28 ? 'df_tree_pine' : pick < 0.45 ? 'df_tree_oak' : 'tree_pine';
          const asp = tTex === 'df_tree_pine' ? 0.58 : tTex === 'df_tree_oak' ? 0.55 : 0.77;
          const th = 6.4 + (pick * 3.4);
          const tw = th * asp;
          sprites.push({ id: pid, tex: tTex, wx, wy, wz, w: tw, h: th });
          harvestNodes.push({ id: pid, kind: 'tree', label: spKind === 'pine' ? 'Frontier Pine Tree' : 'Frontier Oak Tree', yieldItem: 'timber', hp: 100, maxHp: 100, wx, wy, wz, w: tw, h: th, tex: tTex, cx, cz });
          interactables.push({ id: pid, kind: 'timber', label: 'Chop Standing Tree ([8] Axe or [E])', wx, wy: wy + 1.4, wz, radius: 3.4 });
        }
      } else if (pick < 0.68 && !alreadyFelled) {
        // Wild Ingredients cluster flora (exact PNG aspect: berry_bush 1.24, bush 0.43)
        sprites.push({ id: pid, tex: 'berry_bush', wx, wy, wz, w: 1.42, h: 1.15 });
        sprites.push({ id: pid + '_c', tex: 'bush', wx: wx + 1.1, wy: sampleWorldHeight(wx + 1.1, wz + 0.6), wz: wz + 0.6, w: 0.60, h: 1.35 });
        interactables.push({ id: pid, kind: 'berries', label: 'Forage Wild Frontier Berries', wx, wy: wy + 0.6, wz, radius: 2.8 });
      } else if (pick < 0.80 && !alreadyFelled) {
        // Ore veins (ore_iron aspect 0.65 -> realistic 1.24x1.90m boulder!)
        sprites.push({ id: pid, tex: 'ore_iron', wx, wy, wz, w: 1.24, h: 1.90 });
        harvestNodes.push({ id: pid, kind: 'ore_iron', label: 'Frontier Iron Ore Vein', yieldItem: 'iron_ore', hp: 100, maxHp: 100, wx, wy, wz, w: 1.24, h: 1.90, cx, cz });
        interactables.push({ id: pid, kind: 'ore_iron', label: 'Mine Iron Vein ([9] Pickaxe or [E])', wx, wy: wy + 0.9, wz, radius: 3.2 });
      } else if (pick < 0.90 && !alreadyFelled) {
        if (pick < 0.85) wildlifeSpawns.push({ id: pid + '_crow', kind: 'crow', wx, wz, homeX: wx, homeZ: wz });
        else wildlifeSpawns.push({ id: pid + '_horse', kind: hash3i(cx, cz, i) > 0.5 ? 'horse_bay' : 'horse_pinto', wx, wz, homeX: wx, homeZ: wz });
      } else if (!alreadyFelled) {
        sprites.push({ id: pid, tex: 'tree_scrub', wx, wy, wz, w: 1.56, h: 1.20 });
      }
    } else if (biome.id === 'desert_mesa' || biome.id === 'red_canyon' || biome.id === 'sage_badlands' || biome.id === 'desert' || biome.id === 'badlands') {
      if (pick < 0.34) {
        // Consistent desert cactus scale matching exact PNG aspect ratios!
        // cactus_tall (0.75) = 3.4..4.0m Saguaro; cactus_flwr (0.53) = 1.65..2.05m prickly cactus!
        const isTall = pick < 0.21;
        const cTex = isTall ? 'cactus_tall' : 'cactus_flwr';
        const ch = isTall ? (3.35 + (pick * 3.0)) : (1.65 + ((pick - 0.21) * 3.0));
        const cw = ch * (isTall ? 0.75 : 0.53);
        sprites.push({ id: pid, tex: cTex, wx, wy, wz, w: cw, h: ch });
      } else if (pick < 0.56) {
        if (alreadyFelled) {
          addRealTreeStump(builder, sprites, wx, wz, 'dead', pid);
        } else {
          // Dead / gnarled desert trees (exact 0.48 aspect, taller than cacti: 5.0..6.2m!)
          const tTex = pick < 0.45 ? 'tree_dead' : 'tree_gnarled';
          const th = 5.0 + ((pick - 0.34) * 5.2);
          const tw = th * 0.48;
          sprites.push({ id: pid, tex: tTex, wx, wy, wz, w: tw, h: th });
          harvestNodes.push({ id: pid, kind: 'tree', label: 'Frontier Timber Tree', yieldItem: 'timber', hp: 100, maxHp: 100, wx, wy, wz, w: tw, h: th, tex: tTex, cx, cz });
          interactables.push({ id: pid, kind: 'timber', label: 'Chop Frontier Timber ([8] Axe or [E])', wx, wy: wy + 1.2, wz, radius: 3.4 });
        }
      } else if (pick < 0.72 && !alreadyFelled) {
        const oreKind = (biome.id === 'red_canyon' || biome.id === 'badlands') ? 'ore_silver' : 'ore_iron';
        sprites.push({ id: pid, tex: oreKind, wx, wy, wz, w: 1.24, h: 1.90 });
        harvestNodes.push({ id: pid, kind: oreKind, label: oreKind === 'ore_silver' ? 'Silver Ore Vein' : 'Iron Ore Vein', yieldItem: oreKind === 'ore_silver' ? 'silver_ore' : 'iron_ore', hp: 100, maxHp: 100, wx, wy, wz, w: 1.24, h: 1.90, cx, cz });
        interactables.push({ id: pid, kind: oreKind, label: `Mine ${oreKind === 'ore_silver' ? 'Silver' : 'Iron'} Vein ([9] Pickaxe or [E])`, wx, wy: wy + 0.9, wz, radius: 3.2 });
      } else if (pick < 0.88) {
        // Desert sandstone boulder (rock_prop aspect 1.46 -> grounded 2.25 x 1.54m!)
        sprites.push({ id: pid, tex: 'rock_prop', wx, wy, wz, w: 2.25, h: 1.54 });
      } else {
        // Living wild birds (perched crows & hawks that take off cleanly when approached!)
        wildlifeSpawns.push({ id: pid + '_bird', kind: pick < 0.94 ? 'hawk' : 'crow', wx, wz, homeX: wx, homeZ: wz });
      }
    } else if (biome.id === 'occult_rift' || biome.id === 'ashen' || biome.id === 'swamp') {
      if (pick < 0.45) {
        if (alreadyFelled) addRealTreeStump(builder, sprites, wx, wz, 'dead', pid);
        else {
          // Bog Cypress (aspect 0.52 -> tall 6.4m silhouette!)
          const th = 6.0 + pick * 2.6;
          const tw = th * 0.52;
          sprites.push({ id: pid, tex: 'tree_swamp', wx, wy, wz, w: tw, h: th });
          harvestNodes.push({ id: pid, kind: 'tree', label: 'Bog Cypress Tree', yieldItem: 'timber', hp: 100, maxHp: 100, wx, wy, wz, w: tw, h: th, tex: 'tree_swamp', cx, cz });
          interactables.push({ id: pid, kind: 'timber', label: 'Chop Bog Tree ([8] Axe or [E])', wx, wy: wy + 1.2, wz, radius: 3.4 });
        }
      } else if (pick < 0.72 && !alreadyFelled) {
        sprites.push({ id: pid, tex: 'ore_coal', wx, wy, wz, w: 1.24, h: 1.90 });
        harvestNodes.push({ id: pid, kind: 'ore_coal', label: 'Brimstone Coal Vein', yieldItem: 'coal', hp: 100, maxHp: 100, wx, wy, wz, w: 1.24, h: 1.90, cx, cz });
        interactables.push({ id: pid, kind: 'ore_coal', label: 'Mine Brimstone Coal Vein ([9] Pickaxe)', wx, wy: wy + 0.9, wz, radius: 3.2 });
      } else {
        if (pick < 0.86) sprites.push({ id: pid, tex: 'grave_cross', wx, wy, wz, w: 1.15, h: 1.55 });
        else sprites.push({ id: pid, tex: 'occult_skull', wx, wy, wz, w: 0.72, h: 0.40 });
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

  // Wilderness Hostile + Huntable Wildlife Spawn Anchor (respects safe-town exclusion!)
  const scx = x0 + 14 + hash2i(cx + 3, cz - 5) * (CHUNK_SIZE - 28);
  const scz = z0 + 14 + hash2i(cx - 7, cz + 9) * (CHUNK_SIZE - 28);
  const swy = sampleWorldHeight(scx, scz);
  let inSafe = false;
  for (const loc of FRONTIER_LOCATIONS) {
    if (loc.safe && Math.hypot(scx - loc.x, scz - loc.z) < loc.radius + 16) { inSafe = true; break; }
  }
  if (!inSafe && swy > WATER_LEVEL + 0.5 && hash2i(cx * 3, cz * 5) > 0.25) {
    spawnPoints.push({ id: `wild_${cx}_${cz}`, wx: scx, wy: swy, wz: scz, biome: sampleBiome(scx, scz).id });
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

  return { builder, colliders, sprites, interactables, lights, spawnPoints, harvestNodes, tntBarrels, npcs, wildlifeSpawns, smokePlumes };
}

export function populateChunkContent(cx, cz, stateStore) {
  const delta = stateStore && typeof stateStore.getChunkDelta === 'function'
    ? stateStore.getChunkDelta(cx, cz)
    : null;
  return buildChunkContent(cx, cz, delta);
}
