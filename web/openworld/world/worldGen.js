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
import { getRegionalPoisNear } from './regionalPopulator.js';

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
// Smooth continuous biome-weight sampler (ZERO diagonal seams or harsh biome edges!)
export function sampleBiomeWeights(wx, wz) {
  const seed = getWorldSeed();
  // Rich 3-octave organic domain warp so biome borders meander naturally like real topography
  const wxWarp = wx
    + (fbm2D(wx * 0.00085, wz * 0.00085, 3, seed + 101) - 0.5) * 148
    + (fbm2D(wx * 0.0032, wz * 0.0032, 2, seed + 137) - 0.5) * 34;
  const wzWarp = wz
    + (fbm2D(wx * 0.00085 + 11, wz * 0.00085 - 7, 3, seed + 211) - 0.5) * 148
    + (fbm2D(wx * 0.0032 - 5, wz * 0.0032 + 9, 2, seed + 263) - 0.5) * 34;

  const river = sampleRiverInfo(wx, wz);
  const riverW = smoothstep(26.0, 10.0, river.rDist);

  const macroNoiseT = (fbm2D(wx * 0.00062, wz * 0.00062, 3, seed + 7) - 0.5) * 0.28;
  const macroNoiseM = (fbm2D(wx * 0.00065 + 4, wz * 0.00065, 3, seed + 19) - 0.5) * 0.30;
  const temp = clamp(0.50 + (wzWarp / 760) * 0.42 + (wxWarp / 860) * 0.28 + macroNoiseT, 0, 1);
  const moist = clamp(0.46 - (wxWarp / 820) * 0.36 - (wzWarp / 940) * 0.22 + macroNoiseM, 0, 1);

  const mountainW = smoothstep(-95, -240, wzWarp) * smoothstep(155, -110, wxWarp);
  const highlandW = smoothstep(-75, -155, wzWarp) * smoothstep(0.22, 0.48, moist) * (1.0 - mountainW * 0.8);
  const alkaliW   = smoothstep(-185, -310, wxWarp) * smoothstep(185, 315, wzWarp);
  const ashW      = smoothstep(180, 310, wxWarp) * smoothstep(-125, -255, wzWarp);
  const swampW    = smoothstep(-125, -245, wxWarp) * smoothstep(90, 210, wzWarp) * (1.0 - alkaliW);
  const badlandsW = smoothstep(110, 195, wxWarp) * smoothstep(45, 130, wzWarp);

  // Wide ~100m smooth prairie-to-desert transition (ELIMINATES razor-sharp diagonal seam!)
  const aridity = clamp(smoothstep(0.36, 0.68, temp) * 0.62 + smoothstep(0.62, 0.34, moist) * 0.58, 0, 1);
  const specialSumRaw = mountainW + highlandW + alkaliW + ashW + swampW + badlandsW;
  let mW = mountainW, hW = highlandW, alW = alkaliW, asW = ashW, swW = swampW, bdW = badlandsW;
  if (specialSumRaw > 1.0) {
    const inv = 1.0 / specialSumRaw;
    mW *= inv; hW *= inv; alW *= inv; asW *= inv; swW *= inv; bdW *= inv;
  }
  const baseRem = Math.max(0, 1.0 - Math.min(1.0, specialSumRaw));
  const desertW = baseRem * aridity;
  const prairieW = baseRem * (1.0 - aridity);

  return {
    temp, moist, riverW,
    mountainW: mW, highlandW: hW, alkaliW: alW, ashW: asW, swampW: swW, badlandsW: bdW,
    desertW, prairieW,
    wxWarp, wzWarp,
  };
}

// Discrete biome label for gameplay/spawns/HUD (uses the exact same smooth warped fields)
export function sampleBiome(wx, wz) {
  const w = sampleBiomeWeights(wx, wz);
  if (w.riverW > 0.55) return BIOMES.RIVERVAL;
  if (w.alkaliW > 0.48) return BIOMES.ALKALI;
  if (w.ashW > 0.48) return BIOMES.ASHEN;
  if (w.swampW > 0.46) return BIOMES.SWAMP;
  if (w.mountainW > 0.46) return BIOMES.MOUNTAINS;
  if (w.highlandW > 0.42) return BIOMES.HIGHLANDS;
  if (w.badlandsW > 0.48) return BIOMES.BADLANDS;
  return w.desertW >= w.prairieW ? BIOMES.DESERT : BIOMES.PRAIRIE;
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

  // Smooth Hermite terrain pads under ALL deterministic RegionalPopulator POIs!
  const regPois = getRegionalPoisNear(wx, wz);
  for (let i = 0; i < regPois.length; i++) {
    const rp = regPois[i];
    const dx = wx - rp.wx;
    const dz = wz - rp.wz;
    const br = rp.blendRadius;
    const d = Math.hypot(dx, dz);
    if (d < br) {
      const t = smoothstep(br, rp.flatRadius * 0.82, d);
      h = lerp(h, rp.heightHint, t);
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

// ---- Seamless Multi-Biome Blended Terrain RGB (ZERO Diagonal Seams, Cohesive Weird West Palette!) ----
export function sampleTerrainColor(wx, wz, h, ny) {
  const seed = getWorldSeed();
  const bw = sampleBiomeWeights(wx, wz);

  // Cohesive sun-baked Western frontier palette (NO neon lime green, NO purple blobs!)
  const pal = [
    [bw.desertW,   0.69, 0.48, 0.29], // Sun-baked terracotta ochre sand
    [bw.prairieW,  0.42, 0.46, 0.24], // Dry sage-olive Western prairie grass
    [bw.badlandsW, 0.60, 0.32, 0.20], // Redrock canyon badlands
    [bw.highlandW, 0.31, 0.37, 0.23], // Northern pine highland loam
    [bw.mountainW, 0.46, 0.43, 0.40], // Weathered granite ridge
    [bw.alkaliW,   0.70, 0.64, 0.53], // Bleached alkali salt flat
    [bw.swampW,    0.31, 0.33, 0.24], // Bog peat & sedge
    [bw.ashW,      0.32, 0.28, 0.26], // Charred volcanic ash & basalt
  ];
  let wSum = 0.0001, r = 0, g = 0, b = 0;
  for (let i = 0; i < pal.length; i++) {
    const wi = pal[i][0];
    wSum += wi;
    r += wi * pal[i][1];
    g += wi * pal[i][2];
    b += wi * pal[i][3];
  }
  r /= wSum; g /= wSum; b /= wSum;

  // Smooth river valley bank greenery & moist earth
  if (bw.riverW > 0.01) {
    r = lerp(r, 0.44, bw.riverW * 0.72);
    g = lerp(g, 0.45, bw.riverW * 0.72);
    b = lerp(b, 0.27, bw.riverW * 0.72);
  }

  // Organic soil-patch tonal breakup (multi-scale, non-repeating!)
  const macroPatch = (fbm2D(wx * 0.018, wz * 0.018, 2, seed + 331) - 0.5) * 0.11;
  const microPatch = (fbm2D(wx * 0.055, wz * 0.055, 2, seed + 419) - 0.5) * 0.08;
  r += macroPatch + microPatch;
  g += (macroPatch + microPatch) * 0.88;
  b += (macroPatch + microPatch) * 0.66;

  // Steep canyon / terraced redrock mesa cliffs with geological sandstone strata bands!
  const slope = 1.0 - clamp(ny, 0, 1);
  if (slope > 0.075) {
    const st = smoothstep(0.075, 0.26, slope);
    const strata = Math.sin(h * 1.85 + fbm2D(wx * 0.03, wz * 0.03, 1, seed + 61) * 2.0) * 0.065;
    const warmW = clamp(bw.desertW + bw.badlandsW + bw.prairieW * 0.6, 0, 1);
    const rockR = lerp(0.43, 0.58, warmW) + strata;
    const rockG = lerp(0.40, 0.31, warmW) + strata * 0.55;
    const rockB = lerp(0.37, 0.20, warmW) + strata * 0.35;
    r = lerp(r, rockR, st);
    g = lerp(g, rockG, st);
    b = lerp(b, rockB, st);
  }

  // Sun-bleached warm sandstone cap on elevated desert mesas (NEVER snow-white!)
  if (h > 14.5 && slope < 0.09 && bw.mountainW < 0.35) {
    const cap = smoothstep(14.5, 20.5, h);
    r = lerp(r, 0.66, cap * 0.42);
    g = lerp(g, 0.47, cap * 0.42);
    b = lerp(b, 0.30, cap * 0.42);
  }

  // Snow strictly on high northern Silver Spine alpine mountain peaks (NEVER on desert mesas!)
  if (h > 23.5 && bw.mountainW > 0.30) {
    const sn = smoothstep(23.5, 30.5, h) * smoothstep(0.30, 0.65, bw.mountainW);
    r = lerp(r, 0.78, sn * 0.75);
    g = lerp(g, 0.80, sn * 0.75);
    b = lerp(b, 0.82, sn * 0.75);
  }

  // Wet shoreline / river sandbar
  if (h < WATER_LEVEL + 1.35) {
    const sh = smoothstep(WATER_LEVEL + 1.35, WATER_LEVEL - 0.3, h);
    r = lerp(r, 0.50, sh * 0.70);
    g = lerp(g, 0.41, sh * 0.70);
    b = lerp(b, 0.28, sh * 0.70);
  }

  // Smooth packed-earth town plazas & fort courtyards (blends cleanly into surrounding soil!)
  for (let i = 0; i < FRONTIER_LOCATIONS.length; i++) {
    const loc = FRONTIER_LOCATIONS[i];
    if (loc.kind !== 'town' && loc.kind !== 'fort' && loc.kind !== 'camp') continue;
    const d = Math.hypot(wx - loc.x, wz - loc.z);
    if (d < loc.flatRadius + 6) {
      const t = smoothstep(loc.flatRadius + 6, loc.flatRadius - 8, d);
      r = lerp(r, 0.53, t * 0.80);
      g = lerp(g, 0.40, t * 0.80);
      b = lerp(b, 0.26, t * 0.80);
    }
  }

  // Refined Frontier Dirt Roads (smooth natural dusty verge)
  const roadDist = sampleRoadDistance(wx, wz);
  if (roadDist < 4.0) {
    const rt = smoothstep(4.0, 1.7, roadDist);
    r = lerp(r, 0.54, rt * 0.86);
    g = lerp(g, 0.40, rt * 0.86);
    b = lerp(b, 0.26, rt * 0.86);
  }

  // Refined Iron Railroad Crushed-Gravel Ballast
  const railDist = sampleRailDistance(wx, wz);
  if (railDist < 3.8) {
    const rt = smoothstep(3.8, 1.8, railDist);
    r = lerp(r, 0.35, rt * 0.88);
    g = lerp(g, 0.32, rt * 0.88);
    b = lerp(b, 0.29, rt * 0.88);
  }

  return [clamp(r, 0.05, 1), clamp(g, 0.05, 1), clamp(b, 0.05, 1)];
}
