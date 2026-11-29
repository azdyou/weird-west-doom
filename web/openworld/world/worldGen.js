// ============================================================================
// THE WEIRD WEST — Continuous Deterministic 7-Pass World Generator
// Combines:
//   - Daggerfall Unity / Daggerfall Online floating-origin StreamingWorldState
//   - Luanti mapgen_valleys.cpp + Interesting Eroded Terrain (mesas, valleys, ridges)
//   - Wilderness Overhaul 7 distinct visual biomes (smooth, vivid biome transitions)
//   - DFU-LocationLoader terrain-pad smoothing under BOTH canonical locations AND
//     all generated prefab instances (ZERO floating/clipped buildings!)
//   - Refined road & rail conformity (realistic frontier trail widths, zero bloat!)
// ============================================================================

import {
  clamp, lerp, smoothstep, fbm2D, ridgeNoise2D, distToSegment2D,
} from '../engine/math.js';
import {
  getWorldSeed, CHUNK_SIZE, VIEW_RADIUS, WATER_LEVEL,
  BIOMES, FRONTIER_LOCATIONS, ROAD_PATHS, RAILROAD_PATH, RIVER_PATH, LAKE_BASINS,
} from './worldConfig.js';
import { getWorldPrefabInstances } from './locationPrefabs.js';

export class StreamingWorldState {
  constructor(viewRadius = VIEW_RADIUS) {
    this.viewRadius = viewRadius;
    this.originChunk = { x: 0, z: 0 };
    this.currentChunk = { x: 0, z: 0 };
    this.compensation = [0, 0, 0];
    this.recenterCount = 0;
  }

  static chunkOf(worldX, worldZ) {
    return {
      x: Math.floor(worldX / CHUNK_SIZE),
      z: Math.floor(worldZ / CHUNK_SIZE),
    };
  }

  static key(cx, cz) {
    return `${cx},${cz}`;
  }

  initAtWorld(worldX, worldZ) {
    const c = StreamingWorldState.chunkOf(worldX, worldZ);
    this.originChunk = { x: c.x, z: c.z };
    this.currentChunk = { x: c.x, z: c.z };
    this.compensation = [0, 0, 0];
    return {
      sceneX: worldX - c.x * CHUNK_SIZE,
      sceneZ: worldZ - c.z * CHUNK_SIZE,
    };
  }

  sceneToWorld(sceneX, sceneZ) {
    return {
      x: this.originChunk.x * CHUNK_SIZE + (sceneX - this.compensation[0]),
      z: this.originChunk.z * CHUNK_SIZE + (sceneZ - this.compensation[2]),
    };
  }

  worldToScene(worldX, worldZ) {
    return {
      x: worldX - this.originChunk.x * CHUNK_SIZE + this.compensation[0],
      z: worldZ - this.originChunk.z * CHUNK_SIZE + this.compensation[2],
    };
  }

  chunkTranslation(cx, cz, out = [0, 0, 0]) {
    out[0] = (cx - this.originChunk.x) * CHUNK_SIZE + this.compensation[0];
    out[1] = this.compensation[1];
    out[2] = (cz - this.originChunk.z) * CHUNK_SIZE + this.compensation[2];
    return out;
  }

  updateFromScenePos(sceneX, sceneZ) {
    const wc = this.sceneToWorld(sceneX, sceneZ);
    const nc = StreamingWorldState.chunkOf(wc.x, wc.z);
    if (nc.x === this.currentChunk.x && nc.z === this.currentChunk.z) {
      return { shifted: false, dx: 0, dz: 0, chunk: this.currentChunk, world: wc };
    }
    const dcx = nc.x - this.currentChunk.x;
    const dcz = nc.z - this.currentChunk.z;
    const shiftX = -dcx * CHUNK_SIZE;
    const shiftZ = -dcz * CHUNK_SIZE;
    this.compensation[0] += shiftX;
    this.compensation[2] += shiftZ;
    this.currentChunk = nc;
    this.recenterCount++;
    return { shifted: true, dx: shiftX, dz: shiftZ, chunk: nc, world: wc };
  }
}

function polylineDistance(wx, wz, pts) {
  let best = 1e9;
  let bestCx = 0;
  let bestCz = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const pad = 42;
    if (
      wx < Math.min(a[0], b[0]) - pad || wx > Math.max(a[0], b[0]) + pad ||
      wz < Math.min(a[1], b[1]) - pad || wz > Math.max(a[1], b[1]) + pad
    ) continue;
    const res = distToSegment2D(wx, wz, a[0], a[1], b[0], b[1]);
    if (res.dist < best) {
      best = res.dist;
      bestCx = res.cx;
      bestCz = res.cz;
    }
  }
  return { dist: best, cx: bestCx, cz: bestCz };
}

export function sampleRoadDistance(wx, wz) {
  let best = 1e9;
  for (let r = 0; r < ROAD_PATHS.length; r++) {
    const d = polylineDistance(wx, wz, ROAD_PATHS[r]).dist;
    if (d < best) best = d;
  }
  return best;
}

export function sampleRailDistance(wx, wz) {
  return polylineDistance(wx, wz, RAILROAD_PATH).dist;
}

export function sampleRiverInfo(wx, wz) {
  const seed = getWorldSeed();
  const warpX = (fbm2D(wx * 0.008, wz * 0.008, 2, seed + 31) - 0.5) * 16.0;
  const warpZ = (fbm2D(wx * 0.008 + 7, wz * 0.008 - 3, 2, seed + 59) - 0.5) * 16.0;
  const rDist = polylineDistance(wx + warpX, wz + warpZ, RIVER_PATH).dist;
  let lakeDepth = 0;
  for (let i = 0; i < LAKE_BASINS.length; i++) {
    const lk = LAKE_BASINS[i];
    const d = Math.hypot(wx - lk.x, wz - lk.z);
    if (d < lk.radius) {
      const f = smoothstep(lk.radius, lk.radius * 0.32, d);
      lakeDepth = Math.max(lakeDepth, f * lk.depth);
    }
  }
  const channelCarve = smoothstep(13.5, 4.2, rDist) * 4.4;
  const valleyCarve = smoothstep(36.0, 12.0, rDist) * 3.0;
  const isWater = rDist < 8.8 || lakeDepth > 0.7;
  const waterDepth = isWater ? Math.max(0.25, lakeDepth + smoothstep(8.8, 2.0, rDist) * 1.45) : 0;
  return {
    rDist,
    carve: Math.max(channelCarve + valleyCarve, lakeDepth + valleyCarve * 0.5),
    bankFactor: smoothstep(18.0, 7.2, rDist),
    isWater,
    waterDepth,
    lakeDepth,
  };
}

// ---- Pass 2: Large Continental Macro Biome Field (280m-600m+ Coherent Regions!) ----
// Low-frequency domain-warped macro climate eliminates patchy micro-islands so
// forests, deserts, canyons, badlands, alkali flats & swamps form vast frontier regions!
export function sampleBiome(wx, wz) {
  const seed = getWorldSeed();
  // Smooth large-scale domain warp (~240m organic coast/border curve, zero blotchy noise!)
  const wxWarp = wx + (fbm2D(wx * 0.00085, wz * 0.00085, 2, seed + 101) - 0.5) * 135;
  const wzWarp = wz + (fbm2D(wx * 0.00085 + 11, wz * 0.00085 - 7, 2, seed + 211) - 0.5) * 135;

  const river = sampleRiverInfo(wx, wz);
  if (river.rDist < 17) return BIOMES.RIVERVAL;

  // Macro temperature & moisture fields (~0.00060 frequency -> ~400m+ coherent biomes!)
  const macroNoiseT = (fbm2D(wx * 0.00062, wz * 0.00062, 2, seed + 7) - 0.5) * 0.24;
  const macroNoiseM = (fbm2D(wx * 0.00065 + 4, wz * 0.00065, 2, seed + 19) - 0.5) * 0.26;
  const temp = clamp(0.50 + (wzWarp / 760) * 0.42 + (wxWarp / 860) * 0.28 + macroNoiseT, 0, 1);
  const moist = clamp(0.46 - (wxWarp / 820) * 0.36 - (wzWarp / 940) * 0.22 + macroNoiseM, 0, 1);

  // Substantial named Frontier Macro-Regions (each ~320m-600m wide!)
  const mountainMask = smoothstep(-105, -245, wzWarp) * smoothstep(145, -120, wxWarp);
  const alkaliMask   = smoothstep(-195, -310, wxWarp) * smoothstep(195, 315, wzWarp);
  const ashMask      = smoothstep(190, 310, wxWarp)   * smoothstep(-135, -255, wzWarp);
  const swampMask    = smoothstep(-135, -250, wxWarp) * smoothstep(100, 210, wzWarp);

  if (alkaliMask > 0.48) return BIOMES.ALKALI;
  if (ashMask > 0.48) return BIOMES.ASHEN;
  if (swampMask > 0.46) return BIOMES.SWAMP;
  if (mountainMask > 0.46) return BIOMES.MOUNTAINS;
  if (wzWarp < -95 && moist > 0.30) return BIOMES.HIGHLANDS;
  if (wxWarp > 135 && wzWarp > 65) return BIOMES.BADLANDS;
  if (temp > 0.54 && moist < 0.50) return BIOMES.DESERT;
  if (moist > 0.48) return BIOMES.PRAIRIE;
  return temp > 0.50 ? BIOMES.DESERT : BIOMES.PRAIRIE;
}

// ---- Pass 1: Eroded Landforms, Stratified Desert Mesas, Buttes, Ridges & Arroyo Washes ----
export function sampleNaturalHeight(wx, wz) {
  const seed = getWorldSeed();
  const macro = fbm2D(wx * 0.0028, wz * 0.0028, 4, seed) * 14.5;

  // Dramatic Terraced Redrock Mesas & Flat-Topped Buttes across the desert & badlands!
  // Smoothly suppress abrupt sharp butte caps near railways/roads so tracks glide naturally around mesas!
  const rawMesa = fbm2D(wx * 0.0056, wz * 0.0056, 3, seed + 409);
  const mesaSteps = Math.floor(rawMesa * 4.0) / 4.0 + smoothstep(0.0, 0.22, (rawMesa * 4.0) % 1) * (1 / 4.0);
  const butteField = fbm2D(wx * 0.0092 + 5.2, wz * 0.0092 - 3.7, 3, seed + 613);
  const corrDist = Math.min(sampleRailDistance(wx, wz), sampleRoadDistance(wx, wz));
  const butteClear = smoothstep(7.0, 24.0, corrDist);
  const butteCap = (smoothstep(0.56, 0.67, butteField) * 13.5 + smoothstep(0.69, 0.77, butteField) * 7.5) * butteClear;
  const mesaMask = clamp(0.42 + smoothstep(-220, 220, wx) * 0.58, 0.35, 1.0);

  // Rolling Sandstone Dunes / Frontier Ridges & Eroded Silver Spine Mountain Ridges
  const sandstoneRidge = ridgeNoise2D(wx * 0.0062 + 2.1, wz * 0.0062 - 1.4, 3, seed + 887) * 6.8;
  const ridge = ridgeNoise2D(wx * 0.0044, wz * 0.0044, 4, seed + 733);
  const mountainWeight = smoothstep(-55, -275, wz) * smoothstep(230, -180, wx);

  // Carved Dry Arroyo Washes & Erosion Ravines cutting naturally across the frontier!
  const arroyoNoise = Math.abs(fbm2D(wx * 0.0105, wz * 0.0105, 2, seed + 521) - 0.5);
  const arroyoCarve = smoothstep(0.095, 0.012, arroyoNoise) * 3.8;
  const micro = (fbm2D(wx * 0.032, wz * 0.032, 2, seed + 991) - 0.5) * 1.45;
  const swampDip = smoothstep(-140, -290, wx) * smoothstep(140, 300, wz) * 5.0;

  let h = 3.8 + macro + (mesaSteps * 8.2 + butteCap) * mesaMask + sandstoneRidge * 0.65
    + ridge * 30.0 * mountainWeight - arroyoCarve + micro - swampDip;

  const river = sampleRiverInfo(wx, wz);
  h -= river.carve;

  if (swampDip > 2.2) {
    const pool = fbm2D(wx * 0.03, wz * 0.03, 2, seed + 1231);
    if (pool < 0.34) h = Math.min(h, WATER_LEVEL - 0.65);
  }
  return h;
}

// ---- Exact Continuous World Height (Terrain + Smooth Location Pads + Refined Roads/Rail) ----
export function sampleWorldHeight(wx, wz) {
  let h = sampleNaturalHeight(wx, wz);

  // Smooth Hermite plateau blending for ALL canonical frontier locations
  for (let i = 0; i < FRONTIER_LOCATIONS.length; i++) {
    const loc = FRONTIER_LOCATIONS[i];
    const dx = wx - loc.x;
    const dz = wz - loc.z;
    const br = loc.blendRadius;
    if (Math.abs(dx) > br || Math.abs(dz) > br) continue;
    const d = Math.hypot(dx, dz);
    if (d < br) {
      const t = smoothstep(br, loc.flatRadius, d);
      h = lerp(h, loc.heightHint, t);
    }
  }

  // Smooth Daggerfall LocationTerrainNature pads under ALL generated Location Prefab instances!
  const prefabs = getWorldPrefabInstances();
  for (let i = 0; i < prefabs.length; i++) {
    const p = prefabs[i];
    const dx = wx - p.x;
    const dz = wz - p.z;
    const br = p.blendRadius;
    if (Math.abs(dx) > br || Math.abs(dz) > br) continue;
    const d = Math.hypot(dx, dz);
    if (d < br) {
      const t = smoothstep(br, p.flatRadius * 0.78, d);
      h = lerp(h, p.heightHint, t);
    }
  }

  // Refined Frontier Road & Railroad Elevation Conformity (realistic gentle grade, never carves sharp trenches!)
  const roadDist = sampleRoadDistance(wx, wz);
  const railDist = sampleRailDistance(wx, wz);
  if (railDist < 5.2) {
    const rt = smoothstep(5.2, 2.0, railDist);
    const railElev = Math.max(h, WATER_LEVEL + 1.55);
    h = lerp(h, railElev, rt);
  } else if (roadDist < 4.6) {
    const rt = smoothstep(4.6, 2.0, roadDist);
    const roadElev = Math.max(h, WATER_LEVEL + 0.62);
    h = lerp(h, roadElev, rt * 0.90);
  }

  return h;
}

export function sampleWorldNormal(wx, wz, out = [0, 1, 0]) {
  const eps = 1.25;
  const hL = sampleWorldHeight(wx - eps, wz);
  const hR = sampleWorldHeight(wx + eps, wz);
  const hD = sampleWorldHeight(wx, wz - eps);
  const hU = sampleWorldHeight(wx, wz + eps);
  const nx = hL - hR;
  const ny = 2.0 * eps;
  const nz = hD - hU;
  const inv = 1.0 / Math.hypot(nx, ny, nz);
  out[0] = nx * inv;
  out[1] = ny * inv;
  out[2] = nz * inv;
  return out;
}

export function sampleTerrainSlope(wx, wz) {
  const n = sampleWorldNormal(wx, wz);
  return 1.0 - clamp(n[1], 0, 1);
}

export function getLocationAt(wx, wz, extraPad = 14) {
  for (let i = 0; i < FRONTIER_LOCATIONS.length; i++) {
    const loc = FRONTIER_LOCATIONS[i];
    const d = Math.hypot(wx - loc.x, wz - loc.z);
    if (d <= loc.flatRadius + extraPad) return { loc, dist: d };
  }
  const prefabs = getWorldPrefabInstances();
  for (let i = 0; i < prefabs.length; i++) {
    const p = prefabs[i];
    const d = Math.hypot(wx - p.x, wz - p.z);
    if (d <= p.flatRadius + 8) return { loc: p, dist: d };
  }
  return null;
}

export function isInSafeTown(wx, wz) {
  for (let i = 0; i < FRONTIER_LOCATIONS.length; i++) {
    const loc = FRONTIER_LOCATIONS[i];
    if (!loc.safe) continue;
    if (Math.hypot(wx - loc.x, wz - loc.z) <= loc.flatRadius + 20) return loc;
  }
  return null;
}

// ---- Vivid Smooth Per-Vertex Terrain Surface RGB (Distinct Biomes + Clean Trails!) ----
export function sampleTerrainColor(wx, wz, h, ny) {
  const seed = getWorldSeed();
  const biome = sampleBiome(wx, wz);
  let r = biome.color[0];
  let g = biome.color[1];
  let b = biome.color[2];

  const n = (fbm2D(wx * 0.045, wz * 0.045, 2, seed + 331) - 0.5) * 0.14;
  r += n; g += n * 0.88; b += n * 0.68;

  // Steep canyon / terraced redrock mesa cliffs with geological strata bands!
  const slope = 1.0 - clamp(ny, 0, 1);
  if (slope > 0.09) {
    const st = smoothstep(0.09, 0.28, slope);
    const strata = Math.sin(h * 1.65) * 0.075;
    const isRed = biome.id === 'desert' || biome.id === 'badlands' || biome.id === 'desert_mesa' || biome.id === 'red_canyon' || biome.id === 'prairie';
    r = lerp(r, (isRed ? 0.62 : 0.42) + strata, st);
    g = lerp(g, (isRed ? 0.30 : 0.40) + strata * 0.6, st);
    b = lerp(b, (isRed ? 0.19 : 0.39) + strata * 0.35, st);
  }

  // Sun-bleached mesa cap sandstone highlight on elevated flat tops!
  if (h > 14.5 && slope < 0.08 && (biome.id === 'desert' || biome.id === 'badlands' || biome.id === 'prairie')) {
    const cap = smoothstep(14.5, 19.5, h);
    r = lerp(r, 0.72, cap * 0.48);
    g = lerp(g, 0.50, cap * 0.48);
    b = lerp(b, 0.31, cap * 0.48);
  }

  // Snow/granite high mountain ridges
  if (h > 21.5) {
    const sn = smoothstep(21.5, 28.5, h);
    r = lerp(r, 0.80, sn * 0.78);
    g = lerp(g, 0.82, sn * 0.78);
    b = lerp(b, 0.85, sn * 0.78);
  }

  // Wet shoreline / river sandbar
  if (h < WATER_LEVEL + 1.35) {
    const sh = smoothstep(WATER_LEVEL + 1.35, WATER_LEVEL - 0.3, h);
    r = lerp(r, 0.54, sh * 0.72);
    g = lerp(g, 0.44, sh * 0.72);
    b = lerp(b, 0.30, sh * 0.72);
  }

  // FIXED: Town packed-earth plazas & streets (was checking loc.type instead of loc.kind!)
  for (let i = 0; i < FRONTIER_LOCATIONS.length; i++) {
    const loc = FRONTIER_LOCATIONS[i];
    if (loc.kind !== 'town') continue;
    const d = Math.hypot(wx - loc.x, wz - loc.z);
    if (d < loc.flatRadius + 2) {
      const t = smoothstep(loc.flatRadius + 2, loc.flatRadius - 10, d);
      r = lerp(r, 0.54, t * 0.82);
      g = lerp(g, 0.40, t * 0.82);
      b = lerp(b, 0.26, t * 0.82);
    }
  }

  // Refined Frontier Dirt Roads (3.2m core with smooth verge — NOT oversized!)
  const roadDist = sampleRoadDistance(wx, wz);
  if (roadDist < 3.6) {
    const rt = smoothstep(3.6, 1.8, roadDist);
    r = lerp(r, 0.56, rt * 0.88);
    g = lerp(g, 0.41, rt * 0.88);
    b = lerp(b, 0.26, rt * 0.88);
  }

  // Refined Iron Railroad Gravel Ballast
  const railDist = sampleRailDistance(wx, wz);
  if (railDist < 3.3) {
    const rt = smoothstep(3.3, 1.6, railDist);
    r = lerp(r, 0.33, rt * 0.90);
    g = lerp(g, 0.31, rt * 0.90);
    b = lerp(b, 0.29, rt * 0.90);
  }

  return [clamp(r, 0.05, 1), clamp(g, 0.05, 1), clamp(b, 0.05, 1)];
}
