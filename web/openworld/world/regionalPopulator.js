// ============================================================================
// THE WEIRD WEST — Living Procedural World Population (Hierarchical Seeds)
//
// Deterministic seed chain:
//   worldSeed -> regionSeed(rx, rz) -> biomeSeed -> poiSeed -> dungeonSeed -> encounterSeed -> lootSeed
//
// Generates persistent 3-tier POIs across infinite frontier regions BEYOND the
// central hand-placed towns/forts while preserving controlled spacing, frontier
// solitude, biome coherence, and Witcher 3-style organic environmental clues
// (smoke plumes, circling hawks/crows, lantern beacons, signpost arrows)
// rather than cluttered marker spam!
// ============================================================================

import {
  sampleNaturalHeight, sampleBiome, sampleRoadDistance, sampleRailDistance, sampleRiverInfo,
} from './worldGen.js';
import { FRONTIER_LOCATIONS, WATER_LEVEL, WORLD_HALF } from './worldConfig.js';
import { getWorldPrefabInstances } from './locationPrefabs.js';

export const WORLD_MASTER_SEED = 0x57455354; // 'WEST'
export const REGION_SIZE = 192;              // 192m x 192m macro frontier region cell

// Pure deterministic 32-bit FNV-1a + Mulberry32 hierarchical seed derivation
export function deriveSeed(parentSeed, label) {
  let h = (parentSeed ^ 2166136261) >>> 0;
  const s = String(label);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  return h >>> 0;
}

export function seededRand(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 3-Tier Procedural POI Templates (Major / Secondary / Incidental)
export const PROCEDURAL_POI_TEMPLATES = Object.freeze({
  major: [
    { id: 'canyon_mine_delve',   name: 'Abandoned Silver Adit',    prefab: 'proc_dungeon_portal', dungeonMode: 'obsidian_grammar', biomes: ['desert_mesa', 'red_canyon', 'sage_badlands', 'highlands'], cue: 'circling_crows', radius: 18 },
    { id: 'outlaw_bastion',      name: 'Redrock Outlaw Bastion',   prefab: 'outlaw_compound',     dungeonMode: 'obsidian_grammar', biomes: ['desert_mesa', 'red_canyon', 'prairie'],                   cue: 'smoke_plume',    radius: 20 },
    { id: 'hollow_sun_chapel',   name: 'Sunken Hollow Sun Chapel', prefab: 'occult_ruin',         dungeonMode: 'obsidian_grammar', biomes: ['occult_rift', 'red_canyon', 'swamp', 'pine_timber'],      cue: 'occult_beacon',  radius: 18 },
    { id: 'timber_mill_ruin',    name: 'Deserted Saw-Mill Camp',   prefab: 'homestead_ruin',      dungeonMode: null,               biomes: ['pine_timber', 'river_valley', 'highlands'],               cue: 'smoke_plume',    radius: 16 },
  ],
  secondary: [
    { id: 'bandit_watch_camp',   name: 'Frontier Lookout Camp',    prefab: 'bandit_camp',         biomes: ['desert_mesa', 'red_canyon', 'prairie', 'sage_badlands'], cue: 'campfire_glow', radius: 13 },
    { id: 'prospector_shaft',    name: 'Prospector Assay Claim',   prefab: 'ore_outcrop_camp',    biomes: ['red_canyon', 'highlands', 'desert_mesa', 'pine_timber'], cue: 'lantern_post',  radius: 12 },
    { id: 'ruined_homestead',    name: 'Burned Homesteader Cabin', prefab: 'homestead_ruin',      biomes: ['prairie', 'pine_timber', 'river_valley'],                cue: 'circling_crows',radius: 13 },
    { id: 'occult_waystone',     name: 'Cursed Trail Waystone',    prefab: 'occult_shrine',       biomes: ['occult_rift', 'swamp', 'sage_badlands', 'desert_mesa'],  cue: 'occult_beacon', radius: 11 },
  ],
  incidental: [
    { id: 'wagon_wreck',         name: 'Overturned Stagecoach',    prefab: 'incidental_wagon',    biomes: ['all'], cue: 'circling_crows', radius: 8 },
    { id: 'lone_grave',          name: 'Unmarked Frontier Grave',  prefab: 'incidental_grave',    biomes: ['all'], cue: 'signpost_clue',  radius: 6 },
    { id: 'abandoned_fire',      name: 'Cold Trail Campfire',      prefab: 'incidental_camp',     biomes: ['all'], cue: 'smoke_plume',    radius: 7 },
    { id: 'roadside_cache',      name: 'Hidden Saddlebag Stash',   prefab: 'incidental_stash',    biomes: ['all'], cue: 'signpost_clue',  radius: 6 },
  ],
});

const regionCache = new Map();

export function getRegionCoords(wx, wz) {
  return {
    rx: Math.floor(wx / REGION_SIZE),
    rz: Math.floor(wz / REGION_SIZE),
  };
}

// Deterministically generate POIs for a 192x192m frontier region cell while preserving
// controlled sparse density, frontier solitude, and zero overlap with canonical locations!
export function getRegionPopulation(rx, rz, worldSeed = WORLD_MASTER_SEED) {
  const key = `${rx},${rz}`;
  if (regionCache.has(key)) return regionCache.get(key);

  const regionSeed = deriveSeed(worldSeed, `region:${rx}:${rz}`);
  const rng = seededRand(regionSeed);
  const cx0 = rx * REGION_SIZE;
  const cz0 = rz * REGION_SIZE;

  const pois = [];
  const prefabs = getWorldPrefabInstances();
  const isOuterFrontier = Math.hypot(rx + 0.5, rz + 0.5) >= 2.1;
  const tryPlace = (tier, minSpacing, index) => {
    const poolBase = PROCEDURAL_POI_TEMPLATES[tier];
    for (let attempt = 0; attempt < 64; attempt++) {
      const px = cx0 + 18 + rng() * (REGION_SIZE - 36);
      const pz = cz0 + 18 + rng() * (REGION_SIZE - 36);
      // Infinite frontier streaming: no WORLD_HALF wall! Procedural POIs continue endlessly across all regions.

      const py = sampleNaturalHeight(px, pz);
      if (py <= WATER_LEVEL + 1.1) continue;

      const river = sampleRiverInfo(px, pz);
      if (river.isWater || river.rDist < 18) continue;

      // Multi-point footprint elevation & slope check (prevents placing POIs on sheer cliffs)
      const checkR = tier === 'major' ? 8.0 : tier === 'secondary' ? 6.5 : 5.0;
      const hL = sampleNaturalHeight(px - checkR, pz);
      const hR = sampleNaturalHeight(px + checkR, pz);
      const hD = sampleNaturalHeight(px, pz - checkR);
      const hU = sampleNaturalHeight(px, pz + checkR);
      const minH = Math.min(py, hL, hR, hD, hU);
      const maxH = Math.max(py, hL, hR, hD, hU);
      if (minH <= WATER_LEVEL + 0.85) continue;
      const maxRelief = isOuterFrontier ? 4.4 : 3.2;
      if (maxH - minH > maxRelief) continue;
      const slope = Math.max(Math.abs(hR - hL), Math.abs(hU - hD)) / (2 * checkR);
      if (slope > (isOuterFrontier ? 0.30 : 0.22)) continue;

      const biome = sampleBiome(px, pz);
      const biomeSeed = deriveSeed(regionSeed, `biome:${biome.id}:${tier}:${index}`);
      const matching = poolBase.filter((t) => t.biomes.includes('all') || t.biomes.includes(biome.id));
      const list = matching.length ? matching : poolBase;
      const tpl = list[biomeSeed % list.length];

      // Enforce road, railroad & river margin scaled to actual POI footprint radius
      if (river.rDist < tpl.radius + 10) continue;
      if (sampleRoadDistance(px, pz) < Math.max(12.0, tpl.radius + 5.5)) continue;
      if (sampleRailDistance(px, pz) < Math.max(12.5, tpl.radius + 6.5)) continue;

      // Keep clear of all hand-placed settlements/dungeons & Daggerfall LocationPrefabs!
      let tooClose = false;
      for (const loc of FRONTIER_LOCATIONS) {
        if (Math.hypot(px - loc.x, pz - loc.z) < (loc.radius + tpl.radius + 36)) { tooClose = true; break; }
      }
      if (tooClose) continue;
      for (const pf of prefabs) {
        if (Math.hypot(px - pf.x, pz - pf.z) < (pf.radius + tpl.radius + 10)) { tooClose = true; break; }
      }
      if (tooClose) continue;
      for (const existing of pois) {
        if (Math.hypot(px - existing.wx, pz - existing.wz) < minSpacing) { tooClose = true; break; }
      }
      if (tooClose) continue;

      const poiSeed = deriveSeed(biomeSeed, `poi:${tpl.id}:${Math.round(px)}:${Math.round(pz)}`);
      const dungeonSeed = deriveSeed(poiSeed, 'dungeon');
      const encounterSeed = deriveSeed(poiSeed, 'encounter');
      const lootSeed = deriveSeed(poiSeed, 'loot');
      const flatRadius = +(Math.max(10.5, tpl.radius * 0.85)).toFixed(1);
      const blendRadius = +(flatRadius + 14.0).toFixed(1);

      pois.push({
        id: `proc_${tier}_${rx}_${rz}_${index}`,
        tier,
        templateId: tpl.id,
        name: tpl.name,
        prefab: tpl.prefab,
        dungeonMode: tpl.dungeonMode || null,
        cue: tpl.cue,
        biomeId: biome.id,
        wx: +px.toFixed(1),
        wy: +py.toFixed(2),
        wz: +pz.toFixed(1),
        heightHint: +py.toFixed(2),
        radius: tpl.radius,
        flatRadius,
        blendRadius,
        rotY: +(rng() * Math.PI * 2).toFixed(2),
        seeds: { worldSeed, regionSeed, biomeSeed, poiSeed, dungeonSeed, encounterSeed, lootSeed },
      });
      return true;
    }
    return false;
  };

  // Controlled Frontier Density per 192x192m Region (continuous infinite exploration!):
  //   - Inner zone: calm frontier solitude around Dustwater & canonical settlements
  //   - Outer infinite frontier: steady stream of Major Bastions/Delves, Secondary Camps, & Clues
  const distFromCenter = Math.hypot(rx + 0.5, rz + 0.5);
  if (distFromCenter >= 0.8 && rng() < (isOuterFrontier ? 0.88 : 0.72)) {
    tryPlace('major', 92, 0);
  }
  const secCount = isOuterFrontier ? (rng() < 0.55 ? 2 : 1) : (rng() < 0.85 ? 1 : 0);
  for (let i = 0; i < secCount; i++) {
    tryPlace('secondary', 78, i);
  }
  const incCount = isOuterFrontier ? 2 : (rng() < 0.55 ? 2 : 1);
  for (let i = 0; i < incCount; i++) {
    tryPlace('incidental', 52, i);
  }

  const result = {
    key, rx, rz, regionSeed, pois,
    solitudeRatio: +(1 - Math.min(0.35, pois.length * 0.06)).toFixed(2),
  };
  regionCache.set(key, result);
  return result;
}

// Fast O(1) lookup of regional POIs whose terrain-blending pad can overlap (wx, wz)
export function getRegionalPoisNear(wx, wz) {
  const pad = 34;
  const rxMin = Math.floor((wx - pad) / REGION_SIZE);
  const rxMax = Math.floor((wx + pad) / REGION_SIZE);
  const rzMin = Math.floor((wz - pad) / REGION_SIZE);
  const rzMax = Math.floor((wz + pad) / REGION_SIZE);
  const out = [];
  for (let rx = rxMin; rx <= rxMax; rx++) {
    for (let rz = rzMin; rz <= rzMax; rz++) {
      const reg = getRegionPopulation(rx, rz);
      for (let i = 0; i < reg.pois.length; i++) {
        const p = reg.pois[i];
        const br = p.blendRadius || 24;
        if (Math.abs(wx - p.wx) <= br && Math.abs(wz - p.wz) <= br) {
          out.push(p);
        }
      }
    }
  }
  return out;
}

// Query all deterministic procedural POIs intersecting a chunk bounding box
export function getProceduralPoisForChunk(cx, cz, chunkSize = 64) {
  const x0 = cx * chunkSize, z0 = cz * chunkSize;
  const x1 = x0 + chunkSize, z1 = z0 + chunkSize;
  const rxMin = Math.floor(x0 / REGION_SIZE);
  const rxMax = Math.floor((x1 - 0.01) / REGION_SIZE);
  const rzMin = Math.floor(z0 / REGION_SIZE);
  const rzMax = Math.floor((z1 - 0.01) / REGION_SIZE);
  const out = [];
  for (let rx = rxMin; rx <= rxMax; rx++) {
    for (let rz = rzMin; rz <= rzMax; rz++) {
      const reg = getRegionPopulation(rx, rz);
      for (const p of reg.pois) {
        if (p.wx >= x0 && p.wx < x1 && p.wz >= z0 && p.wz < z1) out.push(p);
      }
    }
  }
  return out;
}

export function getRegionalSeedInfo(cx, cz, chunkSize = 64) {
  const wx = (cx + 0.5) * chunkSize;
  const wz = (cz + 0.5) * chunkSize;
  const { rx, rz } = getRegionCoords(wx, wz);
  const reg = getRegionPopulation(rx, rz);
  return {
    worldMasterSeed: WORLD_MASTER_SEED,
    region: { rx, rz },
    regionSeed: reg.regionSeed,
    biomeId: reg.biomeId,
    poiCount: reg.pois.length,
  };
}

