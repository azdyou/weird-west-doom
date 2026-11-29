// ============================================================================
// THE WEIRD WEST — Unified Continuous Frontier Atlas Configuration
// Fuses ALL supplied source worlds into ONE seamless open-world frontier:
//   - Dustwater Crossing (Central Frontier Hub)
//   - A Fistful of GZDoom: El Passo (FOD01), Tacos Canyon Outpost (FOD02),
//     Bloody River Crossing (FOD03), Fort Cinder TNT Bastion (FOD11)
//   - DBP30: The Magnificent Five (ALL 5 MAPS!):
//       MF01: Sunrise Mesa | MF02: Tempio Del Diablo | MF03: Chaco Canyon
//       MF04: Fort Rio Lobo | MF05: Corbucci Stronghold (Black Hand Burt)
//   - Survivalism & Weird West: Silverton Timber Basin, Black Hollow Silver Mine,
//     Weeping Cross Cemetery, and Occult Rift Sanctum!
// ============================================================================

export const WORLD_SEED = 1879;
export const CHUNK_SIZE = 64;        // 64m × 64m continuous world chunks
export const GRID_SEGS_HIGH = 16;    // LOD 0: 4m vertex spacing
export const GRID_SEGS_LOW = 8;      // LOD 1: 8m vertex spacing
export const VIEW_RADIUS = 3;        // 7×7 = 49 active chunks (448m × 448m live streaming horizon)
export const UNLOAD_RADIUS = 3;      // Strict <=49 live chunk bound — immediate unload & GPU disposal!
export const WATER_LEVEL = 1.6;
export const TERRAIN_SKIRT_DEPTH = 14.0;

export const BIOMES = [
  { id: 'desert_mesa',   name: 'Red Mesa Desert',       color: [0.76, 0.48, 0.28], heightMul: 1.0,  fogTint: [0.88, 0.72, 0.56] },
  { id: 'red_canyon',    name: 'Chaco Redrock Canyon',  color: [0.68, 0.34, 0.22], heightMul: 1.45, fogTint: [0.84, 0.58, 0.44] },
  { id: 'pine_timber',   name: 'Silverton Pine Timber', color: [0.30, 0.42, 0.24], heightMul: 1.25, fogTint: [0.64, 0.72, 0.66] },
  { id: 'sage_badlands', name: 'Corbucci Badlands',     color: [0.58, 0.50, 0.34], heightMul: 0.92, fogTint: [0.78, 0.72, 0.58] },
  { id: 'alkali_flats',  name: 'Alkali Salt Flats',     color: [0.78, 0.74, 0.64], heightMul: 0.45, fogTint: [0.88, 0.85, 0.78] },
  { id: 'river_valley',  name: 'Rio Lobo River Valley', color: [0.44, 0.52, 0.30], heightMul: 0.65, fogTint: [0.74, 0.78, 0.70] },
  { id: 'occult_rift',   name: 'Tempio Occult Wastes',  color: [0.36, 0.28, 0.38], heightMul: 1.15, fogTint: [0.56, 0.42, 0.58] },
  { id: 'frontier_town', name: 'Frontier Settlement',   color: [0.66, 0.51, 0.35], heightMul: 0.5,  fogTint: [0.84, 0.74, 0.60] },
];
// Named biome aliases matching worldGen.js continuous biome sampler
BIOMES.DESERT    = BIOMES[0];
BIOMES.BADLANDS  = BIOMES[1];
BIOMES.HIGHLANDS = BIOMES[2];
BIOMES.MOUNTAINS = BIOMES[2];
BIOMES.PRAIRIE   = BIOMES[3];
BIOMES.ALKALI    = BIOMES[4];
BIOMES.RIVERVAL  = BIOMES[5];
BIOMES.SWAMP     = BIOMES[6];
BIOMES.ASHEN     = BIOMES[6];

// ALL 16 Unified Frontier Locations — uniting Dustwater, Fistful (FOD01/02/03/11),
// ALL 5 DBP30 Magnificent Five maps (MF01..MF05), and Weird West / Survivalism POIs!
export const FRONTIER_LOCATIONS = [
  // --- 5 SAFE FRONTIER SETTLEMENTS (Fistful + DBP30 + Weird West) ---
  { id: 'dustwater',       name: 'Dustwater Crossing',             source: 'Unified Hub (Fistful+DBP30)', kind: 'town', safe: true,  x: 0,    z: 0,    radius: 42, style: 'hub',       npcId: 'sheriff_vance', desc: "Central frontier crossroads with Roy's Saloon, Sheriff's Office, General Store, Shared Stash & Workbench." },
  { id: 'sunrise_mesa',    name: 'Sunrise Mesa (MF01)',            source: 'DBP30: Magnificent Five MF01', kind: 'town', safe: true,  x: 230,  z: -120, radius: 38, style: 'sunrise',   npcId: 'saloon_doc',    desc: 'Eastern golden-mesa frontier outpost integrated from DBP30 MAP01: Sunrise.' },
  { id: 'silverton',       name: 'Silverton Timber Basin',         source: 'Survivalism / Weird West',     kind: 'town', safe: true,  x: -180, z: -240, radius: 38, style: 'mining',    npcId: 'foreman_buck',  desc: 'Northern pine-highland logging & silver prospecting settlement.' },
  { id: 'el_passo',        name: 'El Passo Township (FOD01)',      source: 'A Fistful of GZDoom FOD01',    kind: 'town', safe: true,  x: -210, z: 220,  radius: 40, style: 'el_passo',  npcId: 'saloon_doc',    desc: 'Classic Fistful boardwalk frontier town with Bank, Hotel, Corral, Wanted Posters & Saloon Piano.' },
  { id: 'fort_rio_lobo',   name: 'Fort Rio Lobo (MF04 / FOD03)',   source: 'DBP30 MF04 + Fistful FOD03',   kind: 'town', safe: true,  x: 112,  z: 36,   radius: 36, style: 'rio_lobo',  npcId: 'bridge_archi',  desc: 'Fortified Rio Rojo / Bloody River crossing uniting Assault On Rio Lobo & Archi\'s River Bridge.' },

  // --- 5 ENTERABLE SUBTERRANEAN DUNGEONS / SANCTUMS (DynaMap 2.0 + DBP30 + Weird West) ---
  { id: 'black_hollow_mine', name: 'Black Hollow Silver Mine',     source: 'Weird West + Survivalism',     kind: 'mine',      safe: false, x: 105,  z: -165, radius: 24, dungeon: true, theme: 'mine',         desc: 'Deep timber-braced silver mine plagued by Realm667 Shadows, Ghouls & rich silver veins.' },
  { id: 'tempio_diablo',     name: 'Tempio Del Diablo (MF02)',     source: 'DBP30: Magnificent Five MF02', kind: 'sanctum',   safe: false, x: 250,  z: 195,  radius: 28, dungeon: true, theme: 'occult_ruins', desc: 'Desert devil chapel & subterranean cult crypt integrated from DBP30 MAP02.' },
  { id: 'weeping_cross',     name: 'Weeping Cross Cemetery',       source: 'Weird West / Realm667',        kind: 'cemetery',  safe: false, x: -30,  z: 175,  radius: 26, dungeon: true, theme: 'crypt',        desc: 'Fog-shrouded frontier graveyard concealing an enterable bone catacomb.' },
  { id: 'chaco_canyon',      name: 'Chaco Canyon Drift (MF03)',    source: 'DBP30: Magnificent Five MF03', kind: 'mine',      safe: false, x: -125, z: -290, radius: 26, dungeon: true, theme: 'mine',         desc: 'Redrock canyon pass & cliff drift integrated from DBP30 MAP03: Chaco Canyon.' },
  { id: 'sunken_sanctum',    name: 'Alkali Rift Sanctum',          source: 'Weird West / Occult',          kind: 'sanctum',   safe: false, x: -295, z: 315,  radius: 24, dungeon: true, theme: 'occult_ruins', hidden: true, desc: 'Hidden occult vault buried beneath the pale alkali salt pans.' },

  // --- 6 HOSTILE OUTLAW STRONGHOLDS, CAMPS & BOSS TERRITORIES ---
  { id: 'corbucci_fort',     name: 'Corbucci Stronghold (MF05)',   source: 'DBP30: Magnificent Five MF05', kind: 'fort',      safe: false, x: -290, z: -30,  radius: 34, boss: 'dbp_burt',    desc: 'Black Hand Burt\'s western badlands citadel from DBP30 MAP05: Corbucci. Explosive TNT & Gatling outlaws!' },
  { id: 'tacos_canyon',      name: 'Tacos Canyon Outpost (FOD02)', source: 'A Fistful of GZDoom FOD02',    kind: 'camp',      safe: false, x: -145, z: 45,   radius: 28, style: 'outlaw',    desc: 'Dusty outlaw canyon compound integrated from A Faceful of Tacos (Banditos, Rowdies & Zekes).' },
  { id: 'fort_cinder',       name: 'Fort Cinder TNT Bastion (FOD11)', source: 'A Fistful of GZDoom FOD11', kind: 'fort',      safe: false, x: 175,  z: 245,  radius: 30, boss: 'fist_maulotaur', desc: 'Explosive Got TNT? fortress guarded by Bandito bosses, TNT barrels & the Iron Maulotaur.' },
  { id: 'copperhead_mill',   name: 'Copperhead Lumber Mill',       source: 'Survivalism',                  kind: 'camp',      safe: false, x: -12,  z: -190, radius: 24, style: 'mill',      desc: 'Abandoned pine logging camp surrounded by choppable Daggerfall trees & stacked timber.' },
  { id: 'eschaton_monolith', name: 'Eschaton Monolith Ruins',      source: 'Weird West / Guns of Eschaton',kind: 'landmark',  safe: false, x: 325,  z: -265, radius: 24, style: 'monolith',  desc: 'Humming black-stone obelisks pulsing with Supernatural Pressure and occult loot.' },
  { id: 'dead_mans_trestle', name: "Dead Man's Trestle",           source: 'Unified Frontier Railroad',    kind: 'landmark',  safe: false, x: 74,   z: 18,   radius: 22, style: 'trestle',   desc: 'High timber railroad trestle carrying the iron tracks across the Rio Rojo Gorge.' },
];

// Continuous dirt frontier road network connecting ALL settlements, mines, and strongholds physically!
export const ROAD_PATHS = [
  // Central Spine: El Passo (FOD01) -> Tacos Canyon -> Dustwater -> Copperhead Mill -> Silverton -> Chaco (MF03)
  [[-210, 220], [-145, 45], [-60, 25], [0, 0], [-12, -95], [-12, -190], [-100, -220], [-180, -240], [-125, -290]],
  // East-West Highway: Corbucci Stronghold (MF05) -> Tacos Canyon -> Dustwater -> Fort Rio Lobo (MF04) -> Sunrise Mesa (MF01) -> Eschaton
  [[-290, -30], [-210, 0], [-145, 45], [-60, 12], [0, 0], [55, 16], [112, 36], [180, -40], [230, -120], [285, -195], [325, -265]],
  // Southern Frontier Loop: El Passo -> Weeping Cross -> Fort Cinder (FOD11) -> Tempio Del Diablo (MF02) -> Sunrise Mesa
  [[-210, 220], [-115, 200], [-30, 175], [85, 215], [175, 245], [250, 195], [240, 40], [230, -120]],
  // Northern Mine Spur: Dustwater -> Black Hollow Mine -> Sunrise Mesa
  [[0, 0], [52, -85], [105, -165], [170, -145], [230, -120]],
  // West Badlands Cut: Silverton -> Corbucci Stronghold -> El Passo
  [[-180, -240], [-255, -135], [-290, -30], [-260, 110], [-210, 220]],
];

// Continuous Iron Railroad traversing the entire frontier across Dead Man's Trestle & Fort Rio Lobo
export const RAILROAD_PATH = [
  [-450, 225], [-290, 175], [-160, 128], [-60, 92], [18, 60], [74, 18], [112, 36], [165, -35], [230, -120], [320, -230], [450, -350],
];

// Continuous Rio Rojo / Rio Lobo River Spine
export const RIVER_PATH = [
  [-440, -240], [-310, -140], [-220, -35], [-150, 58], [-65, 92], [35, 65], [112, 36], [195, 78], [295, 155], [440, 240],
];

export const LAKE_BASINS = [
  { x: 135,  z: 108, radius: 40, depth: 5.5 },
  { x: -115, z: -135, radius: 34, depth: 4.5 },
  { x: -260, z: 265, radius: 46, depth: 3.4 },
];

export const WORLD_HALF = 440;

// Ensure every frontier location has Daggerfall-grade flatRadius / blendRadius / heightHint!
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

export function getWorldRegionName(wx, wz) {
  const here = getLocationAt(wx, wz);
  if (here) return here.name;
  const { loc, dist } = getNearestLocation(wx, wz);
  if (dist < 115) return `Outskirts of ${loc.name}`;
  return 'The Weird West Frontier';
}
