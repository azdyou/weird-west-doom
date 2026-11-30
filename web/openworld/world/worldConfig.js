// ============================================================================
// THE WEIRD WEST — Unified Continuous Frontier Atlas Configuration
// Fuses ALL supplied source worlds into ONE seamless open-world frontier:
//   - Dustwater Crossing (Central Frontier Hub)
//   - A Fistful of GZDoom: El Passo (FOD01), Tacos Canyon Outpost (FOD02),
//     Fort Rio Lobo (FOD03/MF04), Fort Cinder TNT Bastion (FOD11)
//   - DBP30: The Magnificent Five (ALL 5 MAPS!):
//       MF01: Sunrise Mesa | MF02: Tempio Del Diablo | MF03: Chaco Canyon
//       MF04: Fort Rio Lobo | MF05: Corbucci Stronghold (Black Hand Burt)
//   - Survivalism & Weird West: Silverton Timber Basin, Black Hollow Silver Mine,
//     Weeping Cross Cemetery, Alkali Rift Sanctum & Copperhead Mill
//   - DOOM Infinite Location Risk/Reward Tiers: Normal / Rare / Legendary!
// ============================================================================

export let WORLD_SEED = 1879;
export function setWorldSeed(seed) {
  WORLD_SEED = (Number(seed) >>> 0) || 1879;
  return WORLD_SEED;
}
export function getWorldSeed() {
  return WORLD_SEED;
}

export const CHUNK_SIZE = 64;        // 64m x 64m continuous world chunks
export const GRID_SEGS_HIGH = 16;    // LOD 0: 4m vertex spacing
export const GRID_SEGS_LOW = 8;      // LOD 1: 8m vertex spacing
export const VIEW_RADIUS = 3;        // 7x7 = 49 active chunks (448m x 448m live streaming horizon)
export const UNLOAD_RADIUS = 3;      // Strict <=49 live chunk bound
export const WATER_LEVEL = 1.6;
export const TERRAIN_SKIRT_DEPTH = 14.0;

// 7 Visually Distinct Frontier Biomes (Wilderness Overhaul + Luanti heat/humidity palette!)
export const BIOMES = [
  { id: 'desert_mesa',   name: 'Red Mesa Desert',       color: [0.80, 0.54, 0.30], heightMul: 1.00, fogTint: [0.90, 0.75, 0.56], music: 'explore_day',   ambience: 'desert' },
  { id: 'red_canyon',    name: 'Chaco Redrock Canyon',  color: [0.68, 0.30, 0.19], heightMul: 1.48, fogTint: [0.84, 0.54, 0.40], music: 'mountain',      ambience: 'desert' },
  { id: 'pine_timber',   name: 'Silverton Pine Timber', color: [0.24, 0.44, 0.22], heightMul: 1.30, fogTint: [0.58, 0.72, 0.62], music: 'mountain',      ambience: 'forest' },
  { id: 'sage_badlands', name: 'Corbucci Badlands',     color: [0.56, 0.50, 0.31], heightMul: 0.94, fogTint: [0.76, 0.70, 0.54], music: 'explore_day',   ambience: 'desert' },
  { id: 'alkali_flats',  name: 'Alkali Salt Flats',     color: [0.82, 0.79, 0.70], heightMul: 0.42, fogTint: [0.88, 0.86, 0.80], music: 'explore_night', ambience: 'desert' },
  { id: 'river_valley',  name: 'Rio Lobo River Valley', color: [0.36, 0.54, 0.26], heightMul: 0.62, fogTint: [0.72, 0.80, 0.68], music: 'explore_day',   ambience: 'river'  },
  { id: 'occult_rift',   name: 'Deadwood Occult Marsh', color: [0.28, 0.24, 0.34], heightMul: 1.12, fogTint: [0.46, 0.38, 0.52], music: 'explore_night', ambience: 'swamp'  },
  { id: 'frontier_town', name: 'Frontier Settlement',   color: [0.64, 0.48, 0.32], heightMul: 0.50, fogTint: [0.84, 0.74, 0.60], music: 'town',          ambience: 'town'   },
];
BIOMES.DESERT    = BIOMES[0];
BIOMES.BADLANDS  = BIOMES[1];
BIOMES.HIGHLANDS = BIOMES[2];
BIOMES.MOUNTAINS = BIOMES[2];
BIOMES.PRAIRIE   = BIOMES[3];
BIOMES.ALKALI    = BIOMES[4];
BIOMES.RIVERVAL  = BIOMES[5];
BIOMES.SWAMP     = BIOMES[6];
BIOMES.ASHEN     = BIOMES[6];

// ALL 16 Canonical Frontier Locations — with DOOM Infinite Normal / Rare / Legendary Tiers
// AND 6 Distinct Dungeons of Daggerfall Vanilla Redux Archetypes!
export const FRONTIER_LOCATIONS = [
  // --- 5 SAFE FRONTIER SETTLEMENTS (Organic Beautiful Cities/Villages layouts!) ---
  { id: 'dustwater',       name: 'Dustwater Crossing',             source: 'Unified Hub (Fistful+DBP30)', kind: 'town', tier: 'normal', safe: true,  x: 0,    z: 0,    radius: 42, style: 'hub',      npcId: 'sheriff_vance', desc: "Central frontier crossroads with Roy's Saloon, Sheriff's Office, General Store, Shared Stash, Workbench & Farm Outskirts." },
  { id: 'sunrise_mesa',    name: 'Sunrise Mesa (MF01)',            source: 'DBP30: Magnificent Five MF01', kind: 'town', tier: 'normal', safe: true,  x: 230,  z: -120, radius: 38, style: 'sunrise',  npcId: 'saloon_doc',    desc: 'Eastern golden-mesa frontier outpost integrated from DBP30 MAP01: Sunrise.' },
  { id: 'silverton',       name: 'Silverton Timber Basin',         source: 'Survivalism / Weird West',     kind: 'town', tier: 'normal', safe: true,  x: -180, z: -240, radius: 38, style: 'mining',   npcId: 'foreman_buck',  desc: 'Northern pine-highland logging & silver prospecting settlement.' },
  { id: 'el_passo',        name: 'El Passo Township (FOD01)',      source: 'A Fistful of GZDoom FOD01',    kind: 'town', tier: 'normal', safe: true,  x: -210, z: 220,  radius: 40, style: 'el_passo', npcId: 'saloon_doc',    desc: 'Classic Fistful boardwalk frontier town with Bank, Hotel, Corral, Wanted Posters & Saloon Piano.' },
  { id: 'fort_rio_lobo',   name: 'Fort Rio Lobo (MF04 / FOD03)',   source: 'DBP30 MF04 + Fistful FOD03',   kind: 'town', tier: 'rare',   safe: true,  x: 112,  z: 36,   radius: 36, style: 'rio_lobo', npcId: 'bridge_archi',  desc: 'Fortified Rio Rojo / Bloody River crossing uniting Assault On Rio Lobo & Archi\'s River Bridge.' },

  // --- 6 ENTERABLE SUBTERRANEAN DUNGEONS (ALL 6 DISTINCT ARCHETYPES!) ---
  { id: 'black_hollow_mine', name: 'Black Hollow Silver Mine',     source: 'Weird West + Survivalism',     kind: 'mine',     tier: 'normal',    safe: false, x: 105,  z: -165, radius: 24, dungeon: true, dungeonType: 'mine_tunnel',          theme: 'mine',         desc: 'Timber-cribbed silver mine shaft with steel ore-cart rails, headframe derrick, and deep underground galleries.' },
  { id: 'chaco_canyon',      name: 'Chaco Canyon Cavern (MF03)',   source: 'DBP30: Magnificent Five MF03', kind: 'mine',     tier: 'rare',      safe: false, x: -125, z: -290, radius: 26, dungeon: true, dungeonType: 'natural_cave',         theme: 'chaco_crypt',  desc: 'Natural redrock canyon cavern with subterranean water pools, silver seams, and Chaco Desperados.' },
  { id: 'tempio_diablo',     name: 'Tempio Del Diablo (MF02)',     source: 'DBP30: Magnificent Five MF02', kind: 'sanctum',  tier: 'legendary', safe: false, x: 250,  z: 195,  radius: 28, dungeon: true, dungeonType: 'occult_crypt',         theme: 'tempio_diablo',desc: 'Legendary desert devil mission concealing a pillared occult crypt guarded by Desert Demons & Hollow Sun Preachers.' },
  { id: 'sunken_sanctum',    name: 'Alkali Pueblo Ruins',          source: 'Weird West / Occult',          kind: 'sanctum',  tier: 'rare',      safe: false, x: -295, z: 315,  radius: 24, dungeon: true, dungeonType: 'ancient_ruins',        theme: 'occult_ruins', hidden: true, desc: 'Ancient sunken adobe pueblo ruins beneath the alkali salt pans hiding relic vaults.' },
  { id: 'weeping_cross',     name: 'Weeping Cross Catacombs',      source: 'Weird West / Realm667',        kind: 'cemetery', tier: 'rare',      safe: false, x: -30,  z: 175,  radius: 26, dungeon: true, dungeonType: 'supernatural_sanctum', theme: 'crypt',        desc: 'Fog-shrouded frontier graveyard descending into a fractured supernatural sanctum.' },

  // --- 6 HOSTILE OUTLAW STRONGHOLDS, CAMPS & BOSS TERRITORIES (Corbucci has enterable Fort Basement!) ---
  { id: 'corbucci_fort',     name: 'Corbucci Stronghold (MF05)',   source: 'DBP30: Magnificent Five MF05', kind: 'fort',     tier: 'legendary', safe: false, x: -290, z: -30,  radius: 34, dungeon: true, dungeonType: 'fort_basement', theme: 'crypt', boss: 'dbp_burt', desc: 'Legendary western citadel of Black Hand Burt (DBP30 MAP05) with TNT magazines and an enterable Fort Prison Basement!' },
  { id: 'tacos_canyon',      name: 'Tacos Canyon Outpost (FOD02)', source: 'A Fistful of GZDoom FOD02',    kind: 'camp',     tier: 'normal',    safe: false, x: -145, z: 45,   radius: 28, style: 'outlaw',    desc: 'Dusty outlaw canyon compound integrated from A Faceful of Tacos (Banditos, Rowdies & Zekes).' },
  { id: 'fort_cinder',       name: 'Fort Cinder TNT Bastion (FOD11)', source: 'A Fistful of GZDoom FOD11', kind: 'fort',     tier: 'legendary', safe: false, x: 175,  z: 245,  radius: 30, boss: 'fist_maulotaur', desc: 'Legendary explosive Got TNT? fortress guarded by Bandito bosses, TNT chains & the Iron Maulotaur.' },
  { id: 'copperhead_mill',   name: 'Copperhead Lumber Mill',       source: 'Survivalism',                  kind: 'camp',     tier: 'normal',    safe: false, x: -12,  z: -190, radius: 24, style: 'mill',      desc: 'Abandoned pine logging camp surrounded by choppable Daggerfall trees & stacked timber.' },
  { id: 'eschaton_monolith', name: 'Eschaton Monolith Ruins',      source: 'Weird West / Guns of Eschaton',kind: 'landmark', tier: 'legendary', safe: false, x: 325,  z: -265, radius: 24, dungeonType: 'ancient_ruins', style: 'monolith',  desc: 'Legendary black-stone obelisks humming with Eschaton energy, elite champions & mythic occult relics.' },
  { id: 'dead_mans_trestle', name: "Dead Man's Trestle",           source: 'Unified Frontier Railroad',    kind: 'landmark', tier: 'rare',      safe: false, x: 74,   z: 18,   radius: 22, style: 'trestle',   desc: 'High timber railroad trestle carrying the iron tracks across the Rio Rojo Gorge.' },
];

// Continuous dirt frontier road network connecting ALL settlements, mines, and strongholds physically!
// Routed cleanly down each settlement's North-South Main Street & up to each hillside mine portal mouth (ZERO building/road overlaps!).
export const ROAD_PATHS = [
  [[-210, 248], [-210, 220], [-210, 186], [-145, 45], [-60, 40], [0, 36], [0, 0], [0, -36], [-12, -95], [-12, -190], [-100, -210], [-180, -210], [-180, -240], [-180, -272], [-125, -278]],
  [[-290, -14], [-210, 0], [-145, 45], [-60, 40], [0, 36], [55, 58], [112, 64], [112, 36], [112, 6], [180, -40], [230, -88], [230, -120], [230, -152], [285, -195], [325, -265]],
  [[-210, 248], [-115, 212], [-30, 187], [85, 218], [175, 245], [250, 209], [278, 195], [274, 40], [230, -88]],
  [[0, -36], [52, -96], [105, -153], [170, -152], [230, -152]],
  [[-180, -210], [-255, -135], [-266, -24], [-290, -14], [-260, 110], [-210, 186]],
];

export const RAILROAD_PATH = [
  [-450, 225], [-290, 175], [-160, 128], [-60, 92], [18, 62], [74, 48], [116, 66], [176, -12], [236, -86], [320, -210], [450, -350],
];

export const RIVER_PATH = [
  [-440, -240], [-310, -140], [-220, -35], [-150, 58], [-65, 92], [35, 65], [112, 36], [195, 78], [295, 155], [440, 240],
];

export const LAKE_BASINS = [
  { x: 135,  z: 108, radius: 40, depth: 5.5 },
  { x: -115, z: -135, radius: 34, depth: 4.5 },
  { x: -260, z: 265, radius: 46, depth: 3.4 },
];

export const WORLD_HALF = 440;

for (const loc of FRONTIER_LOCATIONS) {
  if (!loc.flatRadius) loc.flatRadius = loc.radius || 32;
  if (!loc.blendRadius) loc.blendRadius = loc.flatRadius + 24;
  if (loc.heightHint === undefined) loc.heightHint = loc.kind === 'town' ? 6.5 : loc.kind === 'fort' ? 8.0 : 7.0;
}

export function getLocationAt(wx, wz) {
  for (const loc of FRONTIER_LOCATIONS) {
    if (Math.hypot(wx - loc.x, wz - loc.z) <= (loc.radius || 32)) return loc;
  }
  return null;
}

export function getNearestLocation(wx, wz) {
  let best = FRONTIER_LOCATIONS[0], bd = Infinity;
  for (const loc of FRONTIER_LOCATIONS) {
    const d = Math.hypot(wx - loc.x, wz - loc.z);
    if (d < bd) { bd = d; best = loc; }
  }
  return { loc: best, dist: bd };
}

const OUTER_PREFIXES = [
  'Redrock', 'Brimstone', 'Deadwood', 'Alkali', 'Cinder', 'Rattlesnake',
  'Whispering', 'Gallows', 'Silverhorn', 'Vulture', 'Sunscorch', 'Hollow',
  'Copperhead', 'Blackwater', 'Ironclad', 'Ashen',
];
const OUTER_LANDFORMS = [
  'Badlands', 'Mesa', 'Basin', 'Flats', 'Reach', 'Canyon', 'Wash', 'Barrens', 'Ridge', 'Hollow',
];

export function getWorldRegionName(wx, wz) {
  const here = getLocationAt(wx, wz);
  if (here) return here.name;
  const { loc, dist } = getNearestLocation(wx, wz);
  if (dist < 115) return `Outskirts of ${loc.name}`;
  if (Math.hypot(wx, wz) < 380) return 'The Weird West Frontier';
  // Deterministic evocative territory name for every 192m x 192m infinite frontier sector
  const rx = Math.floor(wx / 192);
  const rz = Math.floor(wz / 192);
  let h = ((rx * 374761393) ^ (rz * 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  const pref = OUTER_PREFIXES[h % OUTER_PREFIXES.length];
  const form = OUTER_LANDFORMS[(h >>> 8) % OUTER_LANDFORMS.length];
  const dirNS = wz < -200 ? 'North' : wz > 200 ? 'South' : '';
  const dirEW = wx < -200 ? 'West' : wx > 200 ? 'East' : '';
  const dir = (dirNS || dirEW) ? ` · ${dirNS}${dirNS && dirEW ? '-' : ''}${dirEW} Frontier` : ' · Outer Frontier';
  return `${pref} ${form}${dir}`;
}
