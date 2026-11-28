// Global Frontier Atlas, Biomes, Named Settlements, POIs, Continuous Roads,
// Iron Railroad, and Winding Rio Rojo River for THE WEIRD WEST Continuous Open World.

export const WORLD_SEED = 1879;
export const CHUNK_SIZE = 64;        // 64m per streaming chunk
export const GRID_SEGS_HIGH = 16;    // 16x16 quads (4m spacing) for inner ring
export const GRID_SEGS_LOW = 8;      // 8x8 quads (8m spacing) + skirt for outer ring
export const VIEW_RADIUS = 3;        // 7x7 = 49 active chunks (448m x 448m live streaming horizon)
export const UNLOAD_RADIUS = 3;      // Immediately unload & recycle chunks outside the 7x7 streaming window (strict <=49 bound!)
export const WATER_LEVEL = 1.6;      // Global river/lake surface elevation (meters)
export const TERRAIN_SKIRT_DEPTH = 14.0; // Prevents LOD T-junction cracks (Daggerfall Online EV4)

export const BIOMES = Object.freeze({
  DESERT:    { id: 0, key: 'desert',    name: 'Red Mesa Desert',       color: [0.76, 0.45, 0.28], mapCol: '#c87d4b', hazard: 1 },
  PRAIRIE:   { id: 1, key: 'prairie',   name: 'Tallgrass Prairie',     color: [0.56, 0.54, 0.28], mapCol: '#9b9651', hazard: 1 },
  HIGHLANDS: { id: 2, key: 'highlands', name: 'Pine Highlands',        color: [0.28, 0.42, 0.24], mapCol: '#507246', hazard: 2 },
  MOUNTAINS: { id: 3, key: 'mountains', name: 'Silver Spine Mountains',color: [0.47, 0.44, 0.42], mapCol: '#807a74', hazard: 2 },
  SWAMP:     { id: 4, key: 'swamp',     name: 'Deadwood Alkali Swamp', color: [0.27, 0.30, 0.22], mapCol: '#4c5742', hazard: 3 },
  RIVERVAL:  { id: 5, key: 'riverval',  name: 'Rio Rojo Valley',       color: [0.52, 0.47, 0.31], mapCol: '#8a7f56', hazard: 1 },
  BADLANDS:  { id: 6, key: 'badlands',  name: 'Bone-Dust Badlands',    color: [0.64, 0.34, 0.23], mapCol: '#a65a3c', hazard: 3 },
  ASHEN:     { id: 7, key: 'ashen',     name: 'Cursed Ashen Wastes',   color: [0.32, 0.26, 0.28], mapCol: '#5b4b52', hazard: 4 },
});

export const BIOME_LIST = Object.values(BIOMES);

// Persistent Named Frontier Settlements, Mines, Cemeteries, Ruins, & Hidden Occult Sites
// All coordinates are in continuous world meters (x = East/West, z = South/North)
export const FRONTIER_LOCATIONS = Object.freeze([
  // ---- 5 SAFE FRONTIER TOWNS (Limbo-style Safe Sanctuaries) ----
  {
    id: 'dustwater', name: 'Dustwater Crossing', type: 'town', safe: true,
    x: 0, z: 0, flatRadius: 34, blendRadius: 56, heightHint: 7.5,
    desc: 'Crossroads frontier town with Saloon, Sheriff Office, General Store, Workbench & Water Tower.',
    discoveredByDefault: true,
  },
  {
    id: 'redrock_jct', name: 'Redrock Junction', type: 'rail_town', safe: true,
    x: 240, z: -130, flatRadius: 32, blendRadius: 52, heightHint: 9.0,
    desc: 'Iron Horse railroad hub linking eastern timber mills and canyon silver shipments.',
  },
  {
    id: 'silverton', name: 'Silverton Basin', type: 'mining_town', safe: true,
    x: -195, z: -260, flatRadius: 30, blendRadius: 50, heightHint: 14.5,
    desc: 'Boomtown clinging to the Silver Spine foothills beside roaring smelter kilns.',
  },
  {
    id: 'st_jude', name: "Saint Jude's Hollow", type: 'church_town', safe: true,
    x: -230, z: 190, flatRadius: 28, blendRadius: 48, heightHint: 6.5,
    desc: 'Quiet mission town built around a stone belfry chapel overlooking Rio Rojo.',
  },
  {
    id: 'fort_cinder', name: 'Fort Cinder', type: 'abandoned_town', safe: false,
    x: 265, z: 225, flatRadius: 30, blendRadius: 50, heightHint: 8.5,
    desc: 'Scorched cavalry outpost reclaimed by outlaws and desert buzzards.',
  },

  // ---- ENTERABLE MINES, CRYPTS & OCCULT DUNGEONS (RDB + DynaMap Expeditions) ----
  {
    id: 'black_hollow_mine', name: 'Black Hollow Silver Mine', type: 'mine', safe: false, dungeon: true,
    x: 112, z: -175, flatRadius: 18, blendRadius: 34, heightHint: 13.5,
    desc: 'Timbered silver shaft leading down into glowing subterranean fissures.',
    dungeonTheme: 'silver_mine',
  },
  {
    id: 'ironworks_shaft', name: 'Old Ironworks Drift', type: 'mine', safe: false, dungeon: true,
    x: -130, z: -310, flatRadius: 18, blendRadius: 34, heightHint: 18.0,
    desc: 'Deep highland mining drift haunted by spectral pickmen and cursed ore veins.',
    dungeonTheme: 'iron_mine',
  },
  {
    id: 'weeping_cross', name: 'Weeping Cross Cemetery', type: 'cemetery', safe: false, dungeon: true,
    x: -26, z: 162, flatRadius: 22, blendRadius: 38, heightHint: 6.8,
    desc: 'Mist-cloaked frontier graveyard and stone crypt concealing restless preachers.',
    dungeonTheme: 'crypt',
  },
  {
    id: 'alkali_sanctum', name: 'Sunken Alkali Sanctum', type: 'cult_camp', safe: false, dungeon: true,
    x: -310, z: 325, flatRadius: 20, blendRadius: 36, heightHint: 4.0,
    desc: 'Swamp-ringed monolith circle descending into a drowned Weird West cult vault.',
    dungeonTheme: 'cult_sanctum',
  },
  {
    id: 'eschaton_ruins', name: 'Eschaton Monolith Ruins', type: 'ruins', safe: false, dungeon: true,
    x: 345, z: -305, flatRadius: 22, blendRadius: 38, heightHint: 12.0,
    desc: 'Ancient obsidian arches humming with crimson dust and eldritch pressure.',
    dungeonTheme: 'occult_ruins',
  },

  // ---- FRONTIER LANDMARKS, CAMPS & HIDDEN SHRINES ----
  {
    id: 'hangmans_butte', name: "Hangman's Butte Camp", type: 'outlaw_camp', safe: false,
    x: -158, z: -48, flatRadius: 18, blendRadius: 34, heightHint: 11.0,
    desc: 'Red-rock ridge lookout with wooden gallows and stolen payroll chests.',
  },
  {
    id: 'dead_mans_trestle', name: "Dead Man's Trestle", type: 'rail_bridge', safe: false,
    x: 118, z: 36, flatRadius: 14, blendRadius: 26, heightHint: 5.5,
    desc: 'Iron railroad crossing spanning the muddy bends of Rio Rojo.',
  },
  {
    id: 'copperhead_mill', name: 'Copperhead Lumber Mill', type: 'outpost', safe: false,
    x: -12, z: -205, flatRadius: 20, blendRadius: 34, heightHint: 11.5,
    desc: 'Highland timber camp piled with fresh-cut pine logs and supply crates.',
  },
  {
    id: 'whispering_well', name: 'Whispering Well Shrine', type: 'hidden_shrine', safe: false, hidden: true,
    x: 185, z: 125, flatRadius: 15, blendRadius: 28, heightHint: 6.2,
    desc: 'Hidden desert stone well pulsing with an artifact resonance.',
  },
  {
    id: 'ghost_depot', name: 'Ghost Stagecoach Depot', type: 'abandoned_outpost', safe: false, hidden: true,
    x: -320, z: -115, flatRadius: 18, blendRadius: 32, heightHint: 10.5,
    desc: 'Collapsed stagecoach waystation buried in red mesa drifts.',
  },
]);

export const LOCATION_BY_ID = Object.freeze(
  Object.fromEntries(FRONTIER_LOCATIONS.map((l) => [l.id, l]))
);

// Continuous Frontier Dirt Road Network (polylines connecting real towns, mines & landmarks!)
export const ROAD_PATHS = Object.freeze([
  // North Highway: Dustwater -> Copperhead Mill -> Silverton Basin -> Ironworks Shaft
  [
    [0, -16], [6, -72], [-8, -140], [-12, -205], [-92, -238], [-195, -260], [-130, -310],
  ],
  // East Frontier Road: Dustwater -> Dead Man's Trestle -> Redrock Junction -> Eschaton Ruins
  [
    [16, 0], [72, -14], [136, -54], [190, -96], [240, -130], [295, -210], [345, -305],
  ],
  // Mine Spur: East Road -> Black Hollow Silver Mine -> Copperhead Mill
  [
    [136, -54], [126, -118], [112, -175], [50, -195], [-12, -205],
  ],
  // South Mission Trail: Dustwater -> Weeping Cross Cemetery -> St. Jude's Hollow -> Alkali Sanctum
  [
    [0, 16], [-12, 88], [-26, 162], [-124, 178], [-230, 190], [-275, 255], [-310, 325],
  ],
  // West Canyon Trail: Dustwater -> Hangman's Butte -> Ghost Depot -> Silverton Basin
  [
    [-16, 0], [-82, -22], [-158, -48], [-245, -82], [-320, -115], [-260, -195], [-195, -260],
  ],
  // Southeast Badlands Track: Dustwater -> Whispering Well -> Fort Cinder -> Redrock Junction
  [
    [14, 14], [96, 62], [185, 125], [265, 225], [255, 65], [240, -130],
  ],
]);

// Continuous Iron Railroad Line running SW -> NE across the entire Frontier!
export const RAILROAD_PATH = Object.freeze([
  [-460, 290], [-320, 210], [-195, 148], [-82, 102], [28, 66], [118, 36], [182, -38], [240, -130], [325, -235], [460, -370],
]);

// Winding Rio Rojo River Spine (carved smoothly below WATER_LEVEL across chunks!)
export const RIVER_PATH = Object.freeze([
  [-480, -240], [-360, -145], [-265, -28], [-175, 76], [-92, 114], [38, 92], [118, 36], [178, -8], [275, 58], [390, 145], [520, 240],
]);

// Natural Basin Lakes
export const LAKE_BASINS = Object.freeze([
  { x: -295, z: 270, radius: 48, depth: 3.4 },  // Alkali Deadwood Mere
  { x: 145,  z: 86,  radius: 34, depth: 2.8 },  // Rio Rojo Oxbow Pond
  { x: -120, z: -150, radius: 28, depth: 2.6 }, // Pine Mirror Tarn
]);
