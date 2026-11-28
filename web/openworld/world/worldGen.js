// Continuous Deterministic World Generator + Floating-Origin StreamingWorldState
// Directly adapted from daggerfall-js-source/src/world/streamingWorld.js &
// terrainSampler.js / terrainGen.js (Daggerfall Unity StreamingWorld + DefaultTerrainSampler).
//
// CRITICAL SEAM INVARIANT:
// Every function here takes exact continuous WORLD coordinates (wx, wz).
// Adjacent chunks (cx, cz) and (cx+1, cz) sample the EXACT same world points along
// shared boundary x = (cx+1)*CHUNK_SIZE and compute normals from the same world field,
// guaranteeing mathematically 0.000m height discontinuity and zero lighting creases!

import {
  clamp, lerp, smoothstep, fbm2D, ridgeNoise2D, distToSegment2D,
} from '../engine/math.js';
import {
  WORLD_SEED, CHUNK_SIZE, VIEW_RADIUS, WATER_LEVEL,
  BIOMES, FRONTIER_LOCATIONS, ROAD_PATHS, RAILROAD_PATH, RIVER_PATH, LAKE_BASINS,
} from './worldConfig.js';

// ---- Floating-Origin State (1:1 semantics from daggerfall-js-source/src/world/streamingWorld.js) ----
export class StreamingWorldState {
  constructor(viewRadius = VIEW_RADIUS) {
    this.viewRadius = viewRadius;
    this.originChunk = { x: 0, z: 0 };
    this.currentChunk = { x: 0, z: 0 };
    this.compensation = [0, 0, 0]; // accumulated floating-origin shifts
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

  // Convert floating-origin scene coordinates -> persistent native world coordinates
  sceneToWorld(sceneX, sceneZ) {
    return {
      x: this.originChunk.x * CHUNK_SIZE + (sceneX - this.compensation[0]),
      z: this.originChunk.z * CHUNK_SIZE + (sceneZ - this.compensation[2]),
    };
  }

  // Convert persistent native world coordinates -> floating-origin scene coordinates
  worldToScene(worldX, worldZ) {
    return {
      x: worldX - this.originChunk.x * CHUNK_SIZE + this.compensation[0],
      z: worldZ - this.originChunk.z * CHUNK_SIZE + this.compensation[2],
    };
  }

  // Chunk's local-to-scene translation (zero-allocation out array supported)
  chunkTranslation(cx, cz, out = [0, 0, 0]) {
    out[0] = (cx - this.originChunk.x) * CHUNK_SIZE + this.compensation[0];
    out[1] = this.compensation[1];
    out[2] = (cz - this.originChunk.z) * CHUNK_SIZE + this.compensation[2];
    return out;
  }

  // Check if player crossed into a new chunk; if so, shift floating origin cleanly!
  // Returns { shifted: boolean, dx: number, dz: number, chunk: {x, z} }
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

// ---- Continuous Polyline Distance Helper ----
function polylineDistance(wx, wz, pts) {
  let best = 1e9;
  let bestCx = 0;
  let bestCz = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    // Fast AABB reject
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
  // Subtle natural meander warp along river path
  const warpX = (fbm2D(wx * 0.008, wz * 0.008, 2, WORLD_SEED + 31) - 0.5) * 16.0;
  const warpZ = (fbm2D(wx * 0.008 + 7, wz * 0.008 - 3, 2, WORLD_SEED + 59) - 0.5) * 16.0;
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
  // River channel half-width ~ 9.5m, sandy bank out to 22m
  const channelCarve = smoothstep(14.5, 4.5, rDist) * 4.4;
  const valleyCarve = smoothstep(38.0, 12.0, rDist) * 3.2;
  const isWater = rDist < 9.5 || lakeDepth > 0.7;
  return {
    rDist,
    carve: Math.max(channelCarve + valleyCarve, lakeDepth + valleyCarve * 0.5),
    bankFactor: smoothstep(19.0, 7.5, rDist),
    isWater,
    lakeDepth,
  };
}

// ---- Continuous Macro Biome Field (8 Coherent Frontier Biomes) ----
export function sampleBiome(wx, wz) {
  // Macro directional geography + organic fBm noise warp so regions feel hand-shaped AND infinite!
  const wxWarp = wx + (fbm2D(wx * 0.003, wz * 0.003, 3, WORLD_SEED + 101) - 0.5) * 90;
  const wzWarp = wz + (fbm2D(wx * 0.003 + 11, wz * 0.003 - 7, 3, WORLD_SEED + 211) - 0.5) * 90;

  // River valley overrides narrow band around Rio Rojo
  const river = sampleRiverInfo(wx, wz);
  if (river.rDist < 22) return BIOMES.RIVERVAL;

  // North-West = Silver Spine Mountains & Pine Highlands (wz < -120)
  // South-West = Deadwood Alkali Swamp (wx < -170, wz > 170)
  // Far North-East = Cursed Ashen Wastes (wx > 230, wz < -180)
  // South-East = Bone-Dust Badlands (wx > 140, wz > 90)
  // Central = Dustwater Red Mesa Desert & Tallgrass Prairie transition
  const temp = clamp(0.55 + (wzWarp / 620) * 0.35 + (wxWarp / 700) * 0.28 + (fbm2D(wx * 0.0024, wz * 0.0024, 3, WORLD_SEED + 7) - 0.5) * 0.45, 0, 1);
  const moist = clamp(0.45 - (wxWarp / 760) * 0.35 + (fbm2D(wx * 0.0026 + 4, wz * 0.0026, 3, WORLD_SEED + 19) - 0.5) * 0.55, 0, 1);
  const mountainMask = smoothstep(-95, -245, wzWarp) * smoothstep(130, -140, wxWarp);
  const ashMask = smoothstep(210, 310, wxWarp) * smoothstep(-150, -260, wzWarp);
  const swampMask = smoothstep(-165, -265, wxWarp) * smoothstep(160, 260, wzWarp);

  if (ashMask > 0.52) return BIOMES.ASHEN;
  if (swampMask > 0.48) return BIOMES.SWAMP;
  if (mountainMask > 0.55) return BIOMES.MOUNTAINS;
  if (wzWarp < -115 && moist > 0.35) return BIOMES.HIGHLANDS;
  if (wxWarp > 155 && wzWarp > 95) return BIOMES.BADLANDS;
  if (temp > 0.56 && moist < 0.52) return BIOMES.DESERT;
  if (moist > 0.52) return BIOMES.PRAIRIE;
  return temp > 0.5 ? BIOMES.DESERT : BIOMES.PRAIRIE;
}

// ---- Raw Natural Elevation (Before Town Plateau Blending & Road Grading) ----
function sampleNaturalHeight(wx, wz) {
  // Broad rolling frontier relief
  const macro = fbm2D(wx * 0.0028, wz * 0.0028, 4, WORLD_SEED) * 14.0;
  // Stratified mesa terraces (Red Mesa Desert & Badlands)
  const rawMesa = fbm2D(wx * 0.0065, wz * 0.0065, 3, WORLD_SEED + 409);
  const mesaSteps = Math.floor(rawMesa * 4.5) / 4.5 + smoothstep(0.0, 0.28, (rawMesa * 4.5) % 1) * (1 / 4.5);
  const mesaMask = smoothstep(-80, 180, wx) * smoothstep(-160, 160, wz) * 0.65;
  // Dramatic Silver Spine mountain ridges to the North-West
  const ridge = ridgeNoise2D(wx * 0.0042, wz * 0.0042, 4, WORLD_SEED + 733);
  const mountainWeight = smoothstep(-60, -280, wz) * smoothstep(220, -180, wx);
  // Subtle micro ground undulation (Daggerfall's lowFreq * highFreq extra noise term)
  const micro = (fbm2D(wx * 0.032, wz * 0.032, 2, WORLD_SEED + 991) - 0.5) * 1.45;
  // Swamp depression to the South-West
  const swampDip = smoothstep(-140, -290, wx) * smoothstep(140, 300, wz) * 5.2;

  let h = 4.2 + macro + mesaSteps * 6.5 * mesaMask + ridge * 26.0 * mountainWeight + micro - swampDip;

  // Carve winding Rio Rojo river valley and natural lakes
  const river = sampleRiverInfo(wx, wz);
  h -= river.carve;

  // Ensure open swamp basins dip gently toward murky pools
  if (swampDip > 2.2) {
    const pool = fbm2D(wx * 0.03, wz * 0.03, 2, WORLD_SEED + 1231);
    if (pool < 0.36) h = Math.min(h, WATER_LEVEL - 0.65);
  }
  return h;
}

// ---- Exact Continuous World Height (Terrain + Smooth Town Plateaus + Graded Roads/Rail) ----
export function sampleWorldHeight(wx, wz) {
  let h = sampleNaturalHeight(wx, wz);

  // Smooth Hermite plateau blending for every named town, mine, cemetery & ruin
  // (Modeled on Daggerfall Unity blendLocationTerrain + Daggerfall Online ACROSS-EDGE fix:
  // evaluated globally in world coordinates so towns spanning chunk borders NEVER have seams!)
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

  // Smoothly lift road & railroad beds slightly above water at crossings (bridges/causeways!)
  const roadDist = sampleRoadDistance(wx, wz);
  const railDist = sampleRailDistance(wx, wz);
  if (railDist < 7.0) {
    const rt = smoothstep(7.0, 2.8, railDist);
    const railElev = Math.max(h, WATER_LEVEL + 1.55);
    h = lerp(h, railElev, rt);
  } else if (roadDist < 6.5) {
    const rt = smoothstep(6.5, 2.8, roadDist);
    // Gentle roadbed grading over shallow stream crossings
    const roadElev = Math.max(h, WATER_LEVEL + 0.65);
    h = lerp(h, roadElev, rt * 0.92);
  }

  return h;
}

// ---- Exact Seamless Central-Difference World Normal ----
// Evaluates global world height at (wx ± eps, wz ± eps), so adjacent chunks compute
// the EXACT same normal vector at every shared boundary vertex (zero lighting crease!).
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

// ---- Find Nearest Named Frontier Location ----
export function getLocationAt(wx, wz, extraPad = 14) {
  for (let i = 0; i < FRONTIER_LOCATIONS.length; i++) {
    const loc = FRONTIER_LOCATIONS[i];
    const d = Math.hypot(wx - loc.x, wz - loc.z);
    if (d <= loc.flatRadius + extraPad) return { loc, dist: d };
  }
  return null;
}

export function isInSafeTown(wx, wz) {
  for (let i = 0; i < FRONTIER_LOCATIONS.length; i++) {
    const loc = FRONTIER_LOCATIONS[i];
    if (!loc.safe) continue;
    if (Math.hypot(wx - loc.x, wz - loc.z) <= loc.flatRadius + 24) return loc;
  }
  return null;
}

// ---- Rich Per-Vertex Terrain Surface RGB + Material Tag (Seamless Across Chunks!) ----
export function sampleTerrainColor(wx, wz, h, ny) {
  const biome = sampleBiome(wx, wz);
  let r = biome.color[0];
  let g = biome.color[1];
  let b = biome.color[2];

  // Organic macro ground variation
  const n = (fbm2D(wx * 0.045, wz * 0.045, 2, WORLD_SEED + 331) - 0.5) * 0.16;
  r += n; g += n * 0.9; b += n * 0.7;

  // Steep canyon/mountain rock cliffs (mesa sandstone vs alpine granite)
  const slope = 1.0 - clamp(ny, 0, 1);
  if (slope > 0.12) {
    const st = smoothstep(0.12, 0.34, slope);
    const rockR = biome.id === BIOMES.DESERT.id || biome.id === BIOMES.BADLANDS.id ? 0.56 : 0.44;
    const rockG = biome.id === BIOMES.DESERT.id || biome.id === BIOMES.BADLANDS.id ? 0.30 : 0.41;
    const rockB = biome.id === BIOMES.DESERT.id || biome.id === BIOMES.BADLANDS.id ? 0.20 : 0.39;
    r = lerp(r, rockR, st);
    g = lerp(g, rockG, st);
    b = lerp(b, rockB, st);
  }

  // Snow/pale granite dusting on highest Silver Spine peaks
  if (h > 22.0) {
    const sn = smoothstep(22.0, 29.0, h);
    r = lerp(r, 0.76, sn * 0.75);
    g = lerp(g, 0.77, sn * 0.75);
    b = lerp(b, 0.79, sn * 0.75);
  }

  // Riverbank silt / wet shoreline
  if (h < WATER_LEVEL + 1.4) {
    const sh = smoothstep(WATER_LEVEL + 1.4, WATER_LEVEL - 0.3, h);
    r = lerp(r, 0.54, sh * 0.7);
    g = lerp(g, 0.44, sh * 0.7);
    b = lerp(b, 0.30, sh * 0.7);
  }

  // Town cobbled plazas & dirt main streets
  for (let i = 0; i < FRONTIER_LOCATIONS.length; i++) {
    const loc = FRONTIER_LOCATIONS[i];
    if (loc.type !== 'town' && loc.type !== 'rail_town' && loc.type !== 'mining_town' && loc.type !== 'church_town') continue;
    const d = Math.hypot(wx - loc.x, wz - loc.z);
    if (d < loc.flatRadius + 4) {
      const t = smoothstep(loc.flatRadius + 4, loc.flatRadius - 8, d);
      // Warm packed frontier dirt / timber plaza
      r = lerp(r, 0.55, t * 0.85);
      g = lerp(g, 0.41, t * 0.85);
      b = lerp(b, 0.27, t * 0.85);
    }
  }

  // Continuous Frontier Dirt Roads (smooth edge falloff, zero staircase seams!)
  const roadDist = sampleRoadDistance(wx, wz);
  if (roadDist < 4.8) {
    const rt = smoothstep(4.8, 2.2, roadDist);
    r = lerp(r, 0.58, rt * 0.9);
    g = lerp(g, 0.43, rt * 0.9);
    b = lerp(b, 0.28, rt * 0.9);
  }

  // Continuous Iron Railroad Gravel Ballast
  const railDist = sampleRailDistance(wx, wz);
  if (railDist < 4.2) {
    const rt = smoothstep(4.2, 2.0, railDist);
    r = lerp(r, 0.34, rt * 0.92);
    g = lerp(g, 0.32, rt * 0.92);
    b = lerp(b, 0.30, rt * 0.92);
  }

  return [clamp(r, 0.05, 1), clamp(g, 0.05, 1), clamp(b, 0.05, 1)];
}
