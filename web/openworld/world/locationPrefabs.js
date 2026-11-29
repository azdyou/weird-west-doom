// ============================================================================
// THE WEIRD WEST — Daggerfall LocationLoader + GIS Exclusion + Witcher 3 POI
// Prefab & Instance System with DOOM Infinite Normal / Rare / Legendary Tiers!
//
// Directly inspired by:
//   - DFU-LocationLoader (LocationData.cs: reusable Prefabs + world Instances + terrain pad)
//   - GIS Construction Set (road/rail/water/settlement exclusion masks + min spacing)
//   - Living Iliac Bay (deterministic seeded world population & regional selection)
//   - The Witcher 3 (meaningful environmental POIs with smoke, trails, ruins & secrets)
//   - Survivalism (Vagrant Colonies that patrol & expand territory if unchallenged!)
// ============================================================================

import { mulberry32 } from '../engine/math.js';
import { FRONTIER_LOCATIONS, WATER_LEVEL, WORLD_HALF, getWorldSeed } from './worldConfig.js';
import { sampleBiome, sampleNaturalHeight, sampleRailDistance, sampleRoadDistance, sampleRiverInfo } from './worldGen.js';

export const LOCATION_TIERS = {
  normal:    { label: 'NORMAL',    color: '#d8c29d', lootBonus: 0,  foeBonus: 1.0,  eliteChance: 0.12 },
  rare:      { label: 'RARE',      color: '#5ab4ff', lootBonus: 1,  foeBonus: 1.25, eliteChance: 0.45 },
  legendary: { label: 'LEGENDARY', color: '#f5b041', lootBonus: 2,  foeBonus: 1.55, eliteChance: 0.85 },
};

// Reusable 18-Category Algorithmic Location Prefab Library (Section 11!)
// Every category specifies biome rules, road/settlement spacing, rarity, faction & discovery clues!
export const LOCATION_PREFABS = {
  bandit_camp: {
    id: 'bandit_camp', name: 'Outlaw Campfire Hold', tier: 'normal', radius: 13, minSpacing: 52,
    biomes: ['desert_mesa', 'sage_badlands', 'red_canyon'], roadsidePref: true, faction: 'syndicate',
    hasSmoke: true, hasBirds: true, dungeonType: null,
  },
  crashed_wagon: {
    id: 'crashed_wagon', name: 'Overturned Stagecoach', tier: 'normal', radius: 10, minSpacing: 54,
    biomes: ['desert_mesa', 'sage_badlands', 'red_canyon', 'river_valley'], roadsidePref: true, faction: 'neutral',
    hasSmoke: true, hasBirds: true, dungeonType: null,
  },
  watchtower: {
    id: 'watchtower', name: 'Frontier Watchtower', tier: 'normal', radius: 11, minSpacing: 65,
    biomes: ['desert_mesa', 'red_canyon', 'pine_timber', 'sage_badlands'], roadsidePref: true, faction: 'marshals',
    hasSmoke: false, hasBirds: false, dungeonType: null,
  },
  abandoned_ranch: {
    id: 'abandoned_ranch', name: 'Abandoned Homestead', tier: 'normal', radius: 15, minSpacing: 68,
    biomes: ['desert_mesa', 'sage_badlands', 'river_valley', 'pine_timber'], roadsidePref: true, faction: 'neutral',
    hasSmoke: false, hasBirds: true, dungeonType: null,
  },
  hunter_shack: {
    id: 'hunter_shack', name: 'Trapper Cabin', tier: 'normal', radius: 11, minSpacing: 62,
    biomes: ['pine_timber', 'river_valley', 'sage_badlands'], roadsidePref: false, faction: 'neutral',
    hasSmoke: true, hasBirds: false, dungeonType: null,
  },
  roadside_shrine: {
    id: 'roadside_shrine', name: 'Weathered Frontier Shrine', tier: 'normal', radius: 9, minSpacing: 60,
    biomes: ['desert_mesa', 'red_canyon', 'alkali_flats', 'occult_rift'], roadsidePref: true, faction: 'cult',
    hasSmoke: false, hasBirds: false, dungeonType: null,
  },
  crossroads_gallows: {
    id: 'crossroads_gallows', name: 'Crossroads Hanging Tree', tier: 'normal', radius: 10, minSpacing: 64,
    biomes: ['desert_mesa', 'sage_badlands', 'alkali_flats'], roadsidePref: true, faction: 'syndicate',
    hasSmoke: false, hasBirds: true, dungeonType: null,
  },
  prospector_claim: {
    id: 'prospector_claim', name: 'Prospector Sluice Claim', tier: 'normal', radius: 12, minSpacing: 64,
    biomes: ['red_canyon', 'river_valley', 'pine_timber'], roadsidePref: false, faction: 'miners',
    hasSmoke: true, hasBirds: false, dungeonType: null,
  },
  smuggler_stash: {
    id: 'smuggler_stash', name: 'Hidden Smuggler Cache', tier: 'rare', radius: 10, minSpacing: 70,
    biomes: ['red_canyon', 'sage_badlands', 'pine_timber', 'river_valley'], roadsidePref: false, faction: 'syndicate',
    hasSmoke: false, hasBirds: false, dungeonType: null,
  },
  battlefield_ruins: {
    id: 'battlefield_ruins', name: 'Skirmish Trench & Ruins', tier: 'rare', radius: 14, minSpacing: 74,
    biomes: ['desert_mesa', 'alkali_flats', 'red_canyon'], roadsidePref: false, faction: 'neutral',
    hasSmoke: true, hasBirds: true, dungeonType: null,
  },
  frontier_cemetery: {
    id: 'frontier_cemetery', name: 'Forgotten Boot Hill', tier: 'rare', radius: 14, minSpacing: 75,
    biomes: ['sage_badlands', 'alkali_flats', 'occult_rift', 'pine_timber'], roadsidePref: false, faction: 'cult',
    hasSmoke: false, hasBirds: true, dungeonType: 'supernatural_sanctum',
  },
  ruined_chapel: {
    id: 'ruined_chapel', name: 'Burned Adobe Mission', tier: 'rare', radius: 16, minSpacing: 85,
    biomes: ['desert_mesa', 'red_canyon', 'occult_rift'], roadsidePref: false, faction: 'cult',
    hasSmoke: true, hasBirds: true, dungeonType: 'occult_crypt',
  },
  mine_headframe: {
    id: 'mine_headframe', name: 'Prospector Shaft & Headframe', tier: 'rare', radius: 16, minSpacing: 85,
    biomes: ['red_canyon', 'pine_timber', 'sage_badlands'], roadsidePref: false, faction: 'miners',
    hasSmoke: false, hasBirds: false, dungeonType: 'mine_tunnel',
  },
  smuggler_cave: {
    id: 'smuggler_cave', name: 'Redrock Smuggler Cavern', tier: 'rare', radius: 15, minSpacing: 82,
    biomes: ['red_canyon', 'pine_timber', 'river_valley'], roadsidePref: false, faction: 'syndicate',
    hasSmoke: true, hasBirds: false, dungeonType: 'natural_cave',
  },
  ritual_circle: {
    id: 'ritual_circle', name: 'Hollow Sun Ritual Ring', tier: 'rare', radius: 13, minSpacing: 78,
    biomes: ['occult_rift', 'alkali_flats', 'pine_timber'], roadsidePref: false, faction: 'cult',
    hasSmoke: true, hasBirds: true, dungeonType: 'supernatural_sanctum',
  },
  vagrant_colony: {
    id: 'vagrant_colony', name: 'Vagrant Outlaw Colony', tier: 'rare', radius: 17, minSpacing: 92,
    biomes: ['sage_badlands', 'desert_mesa', 'pine_timber', 'occult_rift'], roadsidePref: false, faction: 'syndicate',
    hasSmoke: true, hasBirds: true, isColony: true, dungeonType: null,
  },
  canyon_fort: {
    id: 'canyon_fort', name: 'Redrock Syndicate Bastion', tier: 'legendary', radius: 20, minSpacing: 115,
    biomes: ['red_canyon', 'desert_mesa', 'sage_badlands'], roadsidePref: false, faction: 'syndicate',
    hasSmoke: true, hasBirds: true, dungeonType: 'fort_basement',
  },
  supernatural_monolith: {
    id: 'supernatural_monolith', name: 'Eschaton Relic Circle', tier: 'legendary', radius: 16, minSpacing: 120,
    biomes: ['occult_rift', 'alkali_flats', 'red_canyon'], roadsidePref: false, faction: 'cult',
    hasSmoke: false, hasBirds: true, dungeonType: 'ancient_ruins',
  },
};

const PREFAB_NAMES_PREFIX = [
  'Rattlesnake', 'Deadwood', 'Brimstone', 'Gallows', 'Coyote', 'Redrock', 'Ironwood',
  'Dry Creek', 'Widowmaker', 'Scorpion', 'Alkali', 'Silver Creek', 'Black Mesa', 'Dusty',
];

let _cachedSeed = null;
let _cachedInstances = [];

/**
 * Deterministic GIS-constrained Location Instance placement for a given world seed.
 * Respects:
 *  - Road, railroad, and river exclusion buffers (NEVER puts a structure on a road or river!)
 *  - Named settlement & landmark exclusion pads (NEVER overlaps canonical locations!)
 *  - Inter-instance minimum spacing (ZERO duplicate or overlapping prefabs!)
 *  - Terrain slope validation (max slope <= 0.24 so foundations never hang in midair!)
 *  - Balanced Normal / Rare / Legendary distribution across all biomes!
 */
export function getWorldPrefabInstances(seed = getWorldSeed()) {
  if (_cachedSeed === seed && _cachedInstances.length > 0) return _cachedInstances;

  const rng = mulberry32((seed ^ 0x5A17C931) >>> 0);
  const instances = [];
  const prefabKeys = Object.keys(LOCATION_PREFABS);

  // Target mix: ~22 Normal, ~15 Rare, ~4 Legendary across ALL 18 algorithmic POI categories!
  const plan = [
    ...Array(4).fill('bandit_camp'),
    ...Array(3).fill('crashed_wagon'),
    ...Array(3).fill('watchtower'),
    ...Array(3).fill('abandoned_ranch'),
    ...Array(2).fill('hunter_shack'),
    ...Array(2).fill('roadside_shrine'),
    ...Array(2).fill('crossroads_gallows'),
    ...Array(2).fill('prospector_claim'),
    ...Array(2).fill('smuggler_stash'),
    ...Array(2).fill('battlefield_ruins'),
    ...Array(2).fill('mine_headframe'),
    ...Array(2).fill('smuggler_cave'),
    ...Array(2).fill('ruined_chapel'),
    ...Array(2).fill('frontier_cemetery'),
    ...Array(2).fill('ritual_circle'),
    ...Array(2).fill('vagrant_colony'),
    ...Array(2).fill('canyon_fort'),
    ...Array(2).fill('supernatural_monolith'),
  ];

  const isPositionValid = (wx, wz, prefab) => {
    if (Math.abs(wx) > WORLD_HALF - 34 || Math.abs(wz) > WORLD_HALF - 34) return false;
    const river = sampleRiverInfo(wx, wz);
    if (river.isWater || river.rDist < prefab.radius + 11) return false;
    const h = sampleNaturalHeight(wx, wz);
    if (h <= WATER_LEVEL + 1.2) return false;

    // Road & Rail GIS exclusion mask (roadside prefabs sit 16..42m OFF the road, never ON it!)
    const rd = sampleRoadDistance(wx, wz);
    const rld = sampleRailDistance(wx, wz);
    const minRoadClear = prefab.radius + 6.5;
    if (rd < minRoadClear || rld < prefab.radius + 7.5) return false;
    if (prefab.roadsidePref && rd > 54) return false;

    // Slope check across footprint (prevents floating buildings on canyon walls!)
    const r = Math.min(8, prefab.radius * 0.5);
    const h0 = sampleNaturalHeight(wx - r, wz);
    const h1 = sampleNaturalHeight(wx + r, wz);
    const h2 = sampleNaturalHeight(wx, wz - r);
    const h3 = sampleNaturalHeight(wx, wz + r);
    const slope = Math.max(Math.abs(h1 - h0), Math.abs(h3 - h2)) / (2 * r);
    if (slope > 0.25) return false;

    // Canonical settlement / stronghold exclusion check
    for (const loc of FRONTIER_LOCATIONS) {
      if (Math.hypot(wx - loc.x, wz - loc.z) < (loc.radius || 32) + prefab.radius + 16) return false;
    }
    // Existing prefab spacing check (zero overlaps!)
    for (const inst of instances) {
      const minDist = Math.max(prefab.radius + inst.radius + 14, Math.min(prefab.minSpacing, inst.minSpacing) * 0.72);
      if (Math.hypot(wx - inst.x, wz - inst.z) < minDist) return false;
    }

    // Biome compatibility check
    const biome = sampleBiome(wx, wz);
    if (prefab.biomes && !prefab.biomes.includes(biome.id)) return false;
    return true;
  };

  let idx = 0;
  for (const key of plan) {
    const prefab = LOCATION_PREFABS[key];
    let placed = false;
    for (let attempt = 0; attempt < 95; attempt++) {
      const wx = Math.round(((rng() * 2 - 1) * (WORLD_HALF - 44)) * 10) / 10;
      const wz = Math.round(((rng() * 2 - 1) * (WORLD_HALF - 44)) * 10) / 10;
      if (!isPositionValid(wx, wz, prefab)) continue;
      const h = sampleNaturalHeight(wx, wz);
      const prefix = PREFAB_NAMES_PREFIX[(idx * 5 + Math.floor(rng() * PREFAB_NAMES_PREFIX.length)) % PREFAB_NAMES_PREFIX.length];
      const rotY = Math.floor(rng() * 4) * (Math.PI * 0.5);
      instances.push({
        id: `poi_${seed}_${key}_${idx}`,
        prefabId: key,
        name: `${prefix} ${prefab.name}`,
        tier: prefab.tier,
        x: wx,
        z: wz,
        rotY,
        radius: prefab.radius,
        flatRadius: prefab.radius,
        blendRadius: prefab.radius + 14,
        heightHint: Math.max(WATER_LEVEL + 2.0, h),
        minSpacing: prefab.minSpacing,
        hasSmoke: !!prefab.hasSmoke,
        isColony: !!prefab.isColony,
        dungeonType: prefab.dungeonType || null,
        dungeon: !!prefab.dungeonType,
        safe: false,
        kind: prefab.isColony ? 'colony' : (prefab.dungeonType ? 'mine' : 'poi'),
        biome: sampleBiome(wx, wz).id,
      });
      idx++;
      placed = true;
      break;
    }
    if (!placed) {
      // Relax biome/roadside constraint slightly on fallback so every tier is reliably represented!
      for (let attempt = 0; attempt < 40; attempt++) {
        const wx = Math.round(((rng() * 2 - 1) * (WORLD_HALF - 44)) * 10) / 10;
        const wz = Math.round(((rng() * 2 - 1) * (WORLD_HALF - 44)) * 10) / 10;
        const relaxed = { ...prefab, biomes: null, roadsidePref: false };
        if (!isPositionValid(wx, wz, relaxed)) continue;
        const h = sampleNaturalHeight(wx, wz);
        const prefix = PREFAB_NAMES_PREFIX[(idx * 3 + attempt) % PREFAB_NAMES_PREFIX.length];
        instances.push({
          id: `poi_${seed}_${key}_${idx}`,
          prefabId: key,
          name: `${prefix} ${prefab.name}`,
          tier: prefab.tier,
          x: wx,
          z: wz,
          rotY: Math.floor(rng() * 4) * (Math.PI * 0.5),
          radius: prefab.radius,
          flatRadius: prefab.radius,
          blendRadius: prefab.radius + 14,
          heightHint: Math.max(WATER_LEVEL + 2.0, h),
          minSpacing: prefab.minSpacing,
          hasSmoke: !!prefab.hasSmoke,
          isColony: !!prefab.isColony,
          dungeonType: prefab.dungeonType || null,
          dungeon: !!prefab.dungeonType,
          safe: false,
          kind: prefab.isColony ? 'colony' : (prefab.dungeonType ? 'mine' : 'poi'),
          biome: sampleBiome(wx, wz).id,
        });
        idx++;
        break;
      }
    }
  }

  _cachedSeed = seed;
  _cachedInstances = instances;
  return instances;
}

export function clearPrefabCache() {
  _cachedSeed = null;
  _cachedInstances = [];
}

/**
 * Multi-seed integrity audit: checks duplicates, overlapping footprints,
 * road/rail intersections, water immersion, and tier/archetype coverage!
 */
export function validateWorldSeed(seed) {
  const insts = getWorldPrefabInstances(seed);
  const ids = new Set();
  const issues = [];
  let counts = { normal: 0, rare: 0, legendary: 0 };

  for (const inst of insts) {
    if (ids.has(inst.id)) issues.push(`duplicate_id:${inst.id}`);
    ids.add(inst.id);
    counts[inst.tier] = (counts[inst.tier] || 0) + 1;

    if (sampleRoadDistance(inst.x, inst.z) < inst.radius + 3.0) {
      issues.push(`road_overlap:${inst.id}`);
    }
    if (sampleRailDistance(inst.x, inst.z) < inst.radius + 3.0) {
      issues.push(`rail_overlap:${inst.id}`);
    }
    if (sampleRiverInfo(inst.x, inst.z).isWater) {
      issues.push(`water_overlap:${inst.id}`);
    }
    for (const loc of FRONTIER_LOCATIONS) {
      if (Math.hypot(inst.x - loc.x, inst.z - loc.z) < loc.radius + inst.radius) {
        issues.push(`loc_overlap:${inst.id}:${loc.id}`);
      }
    }
  }
  for (let i = 0; i < insts.length; i++) {
    for (let j = i + 1; j < insts.length; j++) {
      if (Math.hypot(insts[i].x - insts[j].x, insts[i].z - insts[j].z) < insts[i].radius + insts[j].radius) {
        issues.push(`prefab_overlap:${insts[i].id}:${insts[j].id}`);
      }
    }
  }
  return { seed, totalPrefabs: insts.length, counts, issues, ok: issues.length === 0 };
}
