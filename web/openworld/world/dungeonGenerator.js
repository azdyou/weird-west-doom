// ============================================================================
// THE WEIRD WEST — Authentic Playable DOOM Infinite Randomized Dungeon Generator
// Combines:
//   - REAL DOOM Infinite v0.978.6 PK3 textures, switches, skull keys, floor traps,
//     curses, relics & multi-floor descent!
//   - Randomized multi-room connected DOOM level generator (8–13 varied rooms per
//     floor with loops, combat arenas, elevated cover platforms, trap corridors,
//     Skull Key wing + ambush, switch-opened Secret Room, locked Boss Sanctum &
//     interactive DOOM Exit Switch!)
//   - Deterministic BFS reachability proof (ZERO sealed/unreachable rooms!)
// ============================================================================

import { mulberry32 } from '../engine/math.js';
import { BoxBatchBuilder } from './settlementBuilder.js';
import { generateObsidianGrammarLayout } from './obsidianGrammarDungeon.js';

export const DUNGEON_ARCHETYPES = Object.freeze({
  mine_tunnel: {
    id: 'mine_tunnel', label: 'Silver Mine Depths',
    wallTex: 'cave_rock', altWallTex: 'dark_timber', floorTex: 'di_flat_stone', ceilTex: 'dark_timber',
    trimTex: 'dark_timber', accentTex: 'ore_silver',
    wallH: 4.8, lightCol: [1.0, 0.74, 0.34], fogTint: [0.11, 0.08, 0.04], landmarkLabel: 'Timbered Ore Shafts',
    foeRegion: 'black_hollow_mine', bossKind: 'r667_incarnate',
    hasRails: true, hasOre: true, hasCells: false, hasPillars: false, hasRift: false,
  },
  natural_cave: {
    id: 'natural_cave', label: 'Crimson Cavern Rift',
    wallTex: 'mesa_rock', altWallTex: 'di_brick_wall', floorTex: 'di_flat_stone', ceilTex: 'cave_rock',
    trimTex: 'mesa_rock', accentTex: 'di_hell_trim',
    wallH: 5.9, lightCol: [0.96, 0.56, 0.38], fogTint: [0.13, 0.06, 0.04], landmarkLabel: 'Red Sandstone Grotto',
    foeRegion: 'chaco_canyon', bossKind: 'dbp_cursed',
    hasRails: false, hasOre: true, hasWaterPool: true, hasStalagmites: true,
  },
  occult_crypt: {
    id: 'occult_crypt', label: 'DOOM Infinite Hell Crypt',
    wallTex: 'di_hell_wall', altWallTex: 'di_stone_wall', floorTex: 'di_flat_marble', ceilTex: 'di_flat_ceil',
    trimTex: 'di_hell_trim', accentTex: 'di_cursed_wall',
    wallH: 6.1, lightCol: [1.0, 0.42, 0.22], fogTint: [0.14, 0.04, 0.03], landmarkLabel: 'Brimstone Catacomb',
    foeRegion: 'tempio_diablo', bossKind: 'dbp_demon',
    hasPillars: true, hasShrines: true, hasTnt: true,
  },
  ancient_ruins: {
    id: 'ancient_ruins', label: 'Eschaton Marble Sanctum',
    wallTex: 'dfu_dungeon_stone', altWallTex: 'di_flat_marble', floorTex: 'di_flat_marble', ceilTex: 'di_flat_ceil',
    trimTex: 'bank_stone', accentTex: 'bloom_occult_arch',
    wallH: 5.8, lightCol: [0.56, 0.94, 0.86], fogTint: [0.04, 0.10, 0.09], landmarkLabel: 'Jade Marble Temple',
    foeRegion: 'eschaton_monolith', bossKind: 'fist_maulotaur',
    hasPillars: true, hasShrines: true, hasOre: false,
  },
  fort_basement: {
    id: 'fort_basement', label: 'Iron Tech-Cellar & Gaol',
    wallTex: 'di_tech_wall', altWallTex: 'dfu_dungeon_stone', floorTex: 'di_flat_metal', ceilTex: 'di_flat_tech',
    trimTex: 'di_flat_metal', accentTex: 'dbp30_vault_safe',
    wallH: 4.9, lightCol: [0.60, 0.82, 1.0], fogTint: [0.05, 0.07, 0.12], landmarkLabel: 'Riveted Iron Vault',
    foeRegion: 'corbucci_fort', bossKind: 'dbp_burt',
    hasCells: true, hasTnt: true, hasCrates: true,
  },
  supernatural_sanctum: {
    id: 'supernatural_sanctum', label: 'Cursed Infinity Sanctum',
    wallTex: 'di_cursed_wall', altWallTex: 'di_hell_wall', floorTex: 'di_cursed_floor', ceilTex: 'di_flat_ceil',
    trimTex: 'di_hell_trim', accentTex: 'di_stone_wall',
    wallH: 6.5, lightCol: [0.84, 0.56, 1.0], fogTint: [0.08, 0.05, 0.13], landmarkLabel: 'Astral Rift Cathedral',
    foeRegion: 'weeping_cross', bossKind: 'r667_priest',
    hasRift: true, hasPillars: true, hasShrines: true,
  },
});

export const ROOM_CATEGORIES = Object.freeze([
  'entrance_shaft', 'narrow_corridor', 'wide_gallery', 'intersection_hub',
  'mine_cart_tunnel', 'ore_chamber', 'storage_room', 'collapsed_passage',
  'underground_shrine', 'crypt_chamber', 'jail_cellblock', 'guard_room',
  'trap_hall', 'secret_cache', 'elevation_shaft', 'antechamber', 'boss_chamber',
  'key_vault', 'switch_gallery', 'arena_plaza',
]);

// Authentic DOOM Infinite Run Curses & DynaMap Mutations (Moody Gothic Fog, ZERO Purple/Red Wash!)
export const DYNAMAP_MUTATIONS = Object.freeze([
  { id: 'blood_frenzy',    name: 'Curse of Blood Frenzy',    desc: 'Demons gain Nightmare traits; +35% Gold & Soul Shards.',     fogTint: [0.10, 0.05, 0.05], extraTraps: 1, lootMult: 1.35 },
  { id: 'trap_gauntlet',   name: 'Curse of the Gauntlet',    desc: 'Dense DOOM Infinite floor traps; bonus Quad Relic stash.',   fogTint: [0.09, 0.07, 0.05], extraTraps: 3, lootMult: 1.25 },
  { id: 'void_shroud',     name: 'Curse of Abyssal Fog',     desc: 'Deep gothic shadow shroud; higher Epic & Relic drop rate.',  fogTint: [0.06, 0.06, 0.09], extraTraps: 1, lootMult: 1.40 },
  { id: 'soul_harvest',    name: 'Curse of Soul Harvest',    desc: 'Extra Soul Tokens & rich silver caches hidden in wings.',    fogTint: [0.06, 0.09, 0.08], extraTraps: 1, lootMult: 1.30 },
  { id: 'brimstone_surge', name: 'Curse of Brimstone Surge', desc: 'Explosive barrels & blazing vents line combat arenas.',      fogTint: [0.11, 0.06, 0.04], extraTraps: 2, lootMult: 1.35 },
]);

export const FLOOR_CHALLENGES = Object.freeze([
  { id: 'slayer_trial',   name: "Slayer's Purge",   desc: 'Eliminate floor guardians to earn +30 Soul Shards.' },
  { id: 'secret_seeker',  name: 'Relic Seeker',     desc: 'Flip the Wall Switch & raid the hidden Secret Chamber.' },
  { id: 'iron_gauntlet',  name: 'Curse Breaker',    desc: 'Claim the Skull Key & unlock the Guardian Sanctum.' },
]);

const DIRS = [
  { dx: 0, dz: -1, name: 'N' },
  { dx: 0, dz: 1,  name: 'S' },
  { dx: -1, dz: 0, name: 'W' },
  { dx: 1, dz: 0,  name: 'E' },
];

export class DungeonExpedition {
  constructor(location, visitCount = 0, floor = 1) {
    this.location = location;
    this.floor = Math.max(1, floor);
    this.tier = this.floor >= 3 ? 'legendary' : this.floor === 2 ? 'rare' : (location.tier || 'normal');
    const typeKey = location.dungeonType
      || (location.theme === 'tempio_diablo' ? 'occult_crypt'
        : location.theme === 'chaco_crypt' ? 'natural_cave'
        : location.theme === 'occult_ruins' ? 'ancient_ruins'
        : location.theme === 'crypt' ? 'supernatural_sanctum' : 'mine_tunnel');
    this.archetype = DUNGEON_ARCHETYPES[typeKey] || DUNGEON_ARCHETYPES.occult_crypt;
    this.dungeonType = this.archetype.id;
    this.theme = location.theme || this.dungeonType;

    // Truly unique seed per location + visit + floor so every run & floor is freshly randomized!
    this.seed = (
      (Math.round(location.x) * 73856093)
      ^ (Math.round(location.z) * 19349663)
      ^ ((visitCount + 1) * 4999)
      ^ (this.floor * 13007)
      ^ 1879
    ) >>> 0;
    this.rng = mulberry32(this.seed);

    const sizeRoll = this.rng();
    this.sizeClass = (this.floor >= 3 || this.tier === 'legendary' || sizeRoll > 0.85) ? 'large'
      : (this.floor >= 2 || this.tier === 'rare' || sizeRoll > 0.45) ? 'medium' : 'small';

    const m1 = DYNAMAP_MUTATIONS[Math.floor(this.rng() * DYNAMAP_MUTATIONS.length)];
    let m2 = DYNAMAP_MUTATIONS[Math.floor(this.rng() * DYNAMAP_MUTATIONS.length)];
    if (m2.id === m1.id) m2 = DYNAMAP_MUTATIONS[(DYNAMAP_MUTATIONS.indexOf(m1) + 1) % DYNAMAP_MUTATIONS.length];
    this.mutations = [m1, m2];
    this.curse = m1;
    this.challenge = FLOOR_CHALLENGES[(this.floor - 1 + Math.floor(this.rng() * FLOOR_CHALLENGES.length)) % FLOOR_CHALLENGES.length];
    this.limboShopUsed = 0;

    this.cellSize = 14;
    this.wallH = this.archetype.wallH;
    this.builder = new BoxBatchBuilder();
    this.colliders = [];
    this.sprites = [];
    this.interactables = [];
    this.lights = [];
    this.spawnPoints = [];
    this.rooms = [];
    this.spawnPos = { x: 0, y: 0, z: 0 };

    // Authentic DOOM Infinite Interactive Dungeon State!
    this.hasSkullKey = false;
    this.bossDoorOpen = false;
    this.secretDoorOpen = false;
    this.bossDefeated = false;
    this.switches = [];      // { id, roomKey, wx, wy, wz, pulled, target: 'secret' | 'traps' }
    this.floorTraps = [];    // { id, kind, tex, wx, wy, wz, radius, cooldown, disarmed, triggeredCount }
    this.dynamicDoors = [];  // { id, kind: 'locked_boss'|'secret_wall', open, x0,x1,z0,z1,h, tex }
    this.discoveredRooms = new Set(['0,0']);
    this.ambushTriggers = []; // { id, fired, spawns: [...] }
    this.pickups = [];       // Floating key/token/relic pickups synced cleanly with sprites!
    this.tntBarrels = [];    // Borderlands-style elemental explosive barrels inside dungeons!
    this.dynamicPlatforms = []; // DOOM Infinite oscillating vertical moving platforms (zGeometryManager style!)

    this._generateRandomizedDoomGraph();
    this._setupMechanicsAndContent();
    this.rebuildGeometry();
  }

  // Randomized Connected DOOM Room-Graph Generator (8–13 rooms, loops, dead-end key/secret wings, boss sanctum!)
  _generateRandomizedDoomGraph() {
    const targetRooms = this.sizeClass === 'large' ? 12 : this.sizeClass === 'medium' ? 10 : 8;
    const grid = new Map();
    const keyOf = (gx, gz) => `${gx},${gz}`;

    const addCell = (gx, gz, kind = 'room') => {
      const k = keyOf(gx, gz);
      if (grid.has(k)) return grid.get(k);
      const cell = {
        gx, gz, key: k, kind, category: 'wide_gallery',
        edges: new Set(), // connected neighbor keys
        depth: 0,
        roomH: this.wallH,
        style: 'standard', // 'corridor' | 'arena' | 'pillar_hall' | 'shrine' | 'standard'
      };
      grid.set(k, cell);
      return cell;
    };

    const connect = (a, b) => {
      a.edges.add(b.key);
      b.edges.add(a.key);
    };

    // Always start with Entry Shaft (0,0) -> First Forward Chamber (0,-1) so player enters looking straight into action!
    const start = addCell(0, 0, 'entry');
    const first = addCell(0, -1, 'hall');
    connect(start, first);

    const frontier = [first];
    let guard = 0;
    while (grid.size < targetRooms && guard < 200) {
      guard++;
      // Bias slightly toward branching from recent rooms (creates classic DOOM wings + main spine!)
      const pickIdx = this.rng() < 0.65
        ? frontier.length - 1
        : Math.floor(this.rng() * frontier.length);
      const base = frontier[Math.max(0, pickIdx)];
      // Shuffle 4 cardinal directions
      const dirs = [...DIRS].sort(() => this.rng() - 0.5);
      let expanded = false;
      for (const d of dirs) {
        const nx = base.gx + d.dx;
        const nz = base.gz + d.dz;
        // Keep entry room (0,0) cleanly connected ONLY to (0,-1) so exit portal stays clear!
        if (nx === 0 && nz === 0) continue;
        if (nz > 0) continue; // Expand northward/east/west into the mountain/crypt!
        if (Math.abs(nx) > 3 || nz < -5) continue;
        const nk = keyOf(nx, nz);
        if (!grid.has(nk)) {
          const nc = addCell(nx, nz, 'room');
          connect(base, nc);
          frontier.push(nc);
          expanded = true;
          break;
        }
      }
      if (!expanded && frontier.length > 1) {
        frontier.splice(pickIdx, 1);
      }
    }

    // Add 1–2 extra DOOM loop connections between adjacent non-entry rooms for flanking & circular combat flow!
    let loopsAdded = 0;
    const allCells = [...grid.values()];
    for (const c of allCells) {
      if (loopsAdded >= 2) break;
      if (c.key === '0,0') continue;
      for (const d of DIRS) {
        const nk = keyOf(c.gx + d.dx, c.gz + d.dz);
        const nb = grid.get(nk);
        if (!nb || nb.key === '0,0' || c.edges.has(nk)) continue;
        if (this.rng() < 0.28) {
          connect(c, nb);
          loopsAdded++;
          break;
        }
      }
    }

    // Compute BFS depth from (0,0) — guarantees 100% reachability & identifies deepest rooms!
    const visited = new Set(['0,0']);
    const queue = [start];
    start.depth = 0;
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const nk of cur.edges) {
        if (!visited.has(nk)) {
          visited.add(nk);
          const nb = grid.get(nk);
          nb.depth = cur.depth + 1;
          queue.push(nb);
        }
      }
    }

    // Pick Boss Sanctum = deepest room (preferring leaf or depth >= 3)
    const nonStart = allCells.filter((c) => c.key !== '0,0' && c.key !== '0,-1');
    nonStart.sort((a, b) => (b.depth - a.depth) || (a.edges.size - b.edges.size));
    const bossRoom = nonStart[0] || first;
    bossRoom.kind = 'vault';
    bossRoom.category = 'boss_chamber';
    bossRoom.roomH = this.wallH + 1.4;
    bossRoom.style = 'arena';

    // Ensure Boss Sanctum connects through ONE clean locked Skull Door from its parent (remove extra edges so locked gate can't be bypassed!)
    if (bossRoom.edges.size > 1) {
      let bestParent = null;
      for (const nk of bossRoom.edges) {
        const nb = grid.get(nk);
        if (!bestParent || nb.depth < bestParent.depth) bestParent = nb;
      }
      for (const nk of [...bossRoom.edges]) {
        if (bestParent && nk !== bestParent.key) {
          bossRoom.edges.delete(nk);
          grid.get(nk)?.edges.delete(bossRoom.key);
        }
      }
    }

    // Re-run BFS WITHOUT stepping through bossRoom to assign Key Room, Secret Room, Switch Room, Trap Hall & Shrine!
    const preBoss = [];
    const vis2 = new Set(['0,0']);
    const q2 = [start];
    while (q2.length > 0) {
      const cur = q2.shift();
      if (cur.key !== '0,0' && cur.key !== bossRoom.key) preBoss.push(cur);
      for (const nk of cur.edges) {
        if (nk === bossRoom.key || vis2.has(nk)) continue;
        vis2.add(nk);
        q2.push(grid.get(nk));
      }
    }

    // Prefer a dead-end leaf far from start for the Skull Key Wing!
    const keyCandidates = preBoss.filter((c) => c.key !== '0,-1').sort((a, b) => (a.edges.size - b.edges.size) || (b.depth - a.depth));
    const keyRoom = keyCandidates[0] || preBoss[preBoss.length - 1] || first;
    keyRoom.kind = 'key_room';
    keyRoom.category = 'key_vault';
    keyRoom.style = 'pillar_hall';

    // Prefer another leaf for the Switch-Opened Secret Room!
    const secretCandidates = keyCandidates.filter((c) => c !== keyRoom && c.edges.size === 1);
    const secretRoom = secretCandidates[0] || keyCandidates.find((c) => c !== keyRoom) || null;
    if (secretRoom) {
      secretRoom.kind = 'secret';
      secretRoom.category = 'secret_cache';
      secretRoom.style = 'shrine';
    }

    // Assign Switch Room, Shrine, Trap Hall, and Varied Combat Arenas across remaining rooms!
    const remaining = preBoss.filter((c) => c !== keyRoom && c !== secretRoom && c.key !== '0,-1');
    const switchRoom = remaining[0] || first;
    switchRoom.hasSwitch = true;
    switchRoom.category = 'switch_gallery';

    const shrineRoom = remaining[1] || null;
    if (shrineRoom) {
      shrineRoom.kind = 'shrine';
      shrineRoom.category = 'underground_shrine';
      shrineRoom.style = 'shrine';
    }

    const trapRoom = remaining[2] || first;
    trapRoom.kind = trapRoom === first ? 'hall' : 'trap_hall';
    trapRoom.category = 'trap_hall';
    trapRoom.hasTraps = true;

    const dt = this.dungeonType;
    const altCats = dt === 'mine_tunnel'
      ? ['mine_cart_tunnel', 'ore_chamber', 'guard_room', 'arena_plaza']
      : dt === 'fort_basement'
        ? ['jail_cellblock', 'guard_room', 'storage_room', 'arena_plaza']
        : ['crypt_chamber', 'wide_gallery', 'antechamber', 'arena_plaza'];

    let ci = 0;
    for (const c of remaining) {
      if (c === shrineRoom || c === trapRoom) continue;
      c.kind = c.edges.size >= 3 ? 'junction' : 'wing';
      c.category = altCats[ci % altCats.length];
      c.style = (ci % 3 === 0) ? 'arena' : (ci % 3 === 1) ? 'pillar_hall' : 'corridor';
      c.roomH = c.style === 'arena' ? this.wallH + 1.0 : c.style === 'corridor' ? Math.max(4.4, this.wallH - 0.5) : this.wallH;
      ci++;
    }

    start.category = 'entrance_shaft';
    first.category = first.hasTraps ? 'trap_hall' : 'wide_gallery';
    first.style = 'standard';

    // Final BFS reachability proof (across full graph including boss & secret!)
    const finalVis = new Set(['0,0']);
    const fq = [start];
    while (fq.length > 0) {
      const cur = fq.shift();
      for (const nk of cur.edges) {
        if (!finalVis.has(nk)) {
          finalVis.add(nk);
          fq.push(grid.get(nk));
        }
      }
    }

    this.rooms = [...grid.values()];
    this.roomMap = grid;
    this.bossRoom = bossRoom;
    this.keyRoom = keyRoom;
    this.secretRoom = secretRoom;
    this.reachabilityVerified = finalVis.size === this.rooms.length;
    this.roomCategoriesUsed = [...new Set(this.rooms.map((r) => r.category))];
  }

  _setupMechanicsAndContent() {
    const arch = this.archetype;
    const cs = this.cellSize;
    const hw = cs * 0.5;
    const doorHalf = 2.4;

    // Identify the exact doorway edge into Boss Sanctum (locked by Skull Key) and Secret Room (locked by Switch!)
    const bossParentKey = [...this.bossRoom.edges][0];
    if (bossParentKey) {
      const bp = this.roomMap.get(bossParentKey);
      const dx = this.bossRoom.gx - bp.gx;
      const dz = this.bossRoom.gz - bp.gz;
      const bx = bp.gx * cs + dx * hw;
      const bz = bp.gz * cs + dz * hw;
      const isZ = dz !== 0;
      this.dynamicDoors.push({
        id: 'door_boss_locked',
        kind: 'locked_boss',
        open: false,
        tex: 'di_door_locked',
        x0: isZ ? bx - doorHalf : bx - 0.45,
        x1: isZ ? bx + doorHalf : bx + 0.45,
        z0: isZ ? bz - 0.45 : bz - doorHalf,
        z1: isZ ? bz + 0.45 : bz + doorHalf,
        wx: bx, wz: bz,
        h: 3.9,
      });
    }

    if (this.secretRoom && this.secretRoom.edges.size > 0) {
      const spKey = [...this.secretRoom.edges][0];
      const sp = this.roomMap.get(spKey);
      const dx = this.secretRoom.gx - sp.gx;
      const dz = this.secretRoom.gz - sp.gz;
      const sx = sp.gx * cs + dx * hw;
      const sz = sp.gz * cs + dz * hw;
      const isZ = dz !== 0;
      this.dynamicDoors.push({
        id: 'door_secret_wall',
        kind: 'secret_wall',
        open: false,
        tex: 'di_cursed_wall',
        x0: isZ ? sx - doorHalf : sx - 0.45,
        x1: isZ ? sx + doorHalf : sx + 0.45,
        z0: isZ ? sz - 0.45 : sz - doorHalf,
        z1: isZ ? sz + 0.45 : sz + doorHalf,
        wx: sx, wz: sz,
        h: 3.9,
      });
    }

    // Populate rooms with real DOOM Infinite lights, 3D floor trap plates, skull key, switches, shrines, enemies & boss!
    const trapKinds = [
      { kind: 'explosive', tex: 'di_trap_expl',   plateTex: 'di_trap_plate_expl',   dmg: 18, sfx: 'di_trap_blast', label: 'Explosive Mine Plate' },
      { kind: 'poison',    tex: 'di_trap_poison', plateTex: 'di_trap_plate_poison', dmg: 10, sfx: 'di_trap_slow',  label: 'Toxic Acid Grate' },
      { kind: 'slow',      tex: 'di_trap_slow',   plateTex: 'di_trap_plate_slow',   dmg: 5,  sfx: 'di_trap_slow',  label: 'Gravity Snare Plate' },
      { kind: 'spikes',    tex: 'di_trap_spikes', plateTex: 'di_trap_plate_spikes', dmg: 14, sfx: 'di_trap_start', label: 'Hellspike Floor Plate' },
    ];

    for (const r of this.rooms) {
      const cx = r.gx * cs;
      const cz = r.gz * cs;

      // Moody atmospheric gothic torchlight (ZERO neon purple or flat red blowout!)
      const lCol = r.kind === 'vault' ? [0.92, 0.44, 0.24]
        : r.kind === 'key_room' ? [0.94, 0.76, 0.34]
        : (r.kind === 'shrine' || r.kind === 'secret') ? [0.84, 0.68, 0.42]
        : arch.lightCol;
      this.lights.push({ wx: cx, wy: r.roomH - 1.1, wz: cz, range: 15.5, color: lCol });

      // Grounded 3D Iron-Rimmed Stone Fire Braziers framing entrances & focal chambers (ZERO mid-air floating flames!)
      if (r.kind === 'entry' || r.kind === 'vault' || r.kind === 'key_room' || r.kind === 'shrine' || r.style === 'pillar_hall') {
        this.sprites.push({ id: `sconce_${r.gx}_${r.gz}_L`, tex: 'campfire', animAlt: 'campfire_f2', wx: cx - 3.6, wy: 1.12, wz: cz - 3.6, w: 0.62, h: 0.78, emissive: true, mounted: true });
        this.sprites.push({ id: `sconce_${r.gx}_${r.gz}_R`, tex: 'campfire', animAlt: 'campfire_f2', wx: cx + 3.6, wy: 1.12, wz: cz + 3.6, w: 0.62, h: 0.78, emissive: true, mounted: true });
      }

      if (r.kind === 'entry') {
        this.spawnPos = { x: cx, y: 0, z: cz + 1.8 };
        this.interactables.push({
          id: 'dungeon_exit', kind: 'dungeon_exit',
          label: `Return from ${this.location.name} (Floor ${this.floor}) to Frontier`,
          wx: cx, wy: 1.6, wz: cz + hw - 1.5, radius: 4.0,
        });
        // DOOM Infinite Limbo Soul Altar in Entry Vestibule (spend Soul Shards for run upgrades!)
        this.sprites.push({ id: 'di_limbo_sigil', tex: 'di_infinity_sigil', wx: cx - 4.2, wy: 1.10, wz: cz - 1.0, w: 1.15, h: 1.15, emissive: true });
        this.interactables.push({
          id: 'di_limbo_altar', kind: 'di_limbo_altar',
          label: 'Limbo Soul Altar (Spend 15 Soul Shards -> +15 Max HP, Full Heal & +Ammo)',
          wx: cx - 4.2, wy: 1.2, wz: cz - 1.0, radius: 3.4,
        });
      } else if (r.kind === 'key_room') {
        // Glowing DOOM Infinite Skull Key on marble pedestal!
        this.pickups.push({
          id: 'di_skull_key', kind: 'skull_key', collected: false,
          tex: 'di_key_skull', wx: cx, wy: 0.95, wz: cz, w: 0.95, h: 1.05,
        });
        this.interactables.push({
          id: 'di_skull_key', kind: 'di_skull_key',
          label: 'Take DOOM Infinite Skull Key (Unlocks Guardian Sanctum)',
          wx: cx, wy: 1.2, wz: cz, radius: 3.4,
        });
        // Guard enemy + Ambush trigger when player grabs the Skull Key!
        this.spawnPoints.push({
          id: `dfoe_key_${r.gx}_${r.gz}`, wx: cx + 2.2, wy: 0, wz: cz - 1.8,
          biome: 'occult_rift', region: arch.foeRegion, tier: this.tier, elite: true,
        });
        this.ambushTriggers.push({
          id: 'key_ambush', fired: false,
          spawns: [
            { id: `dfoe_ambush_1`, wx: cx - 3.6, wy: 0, wz: cz + 2.8, biome: 'occult_rift', region: arch.foeRegion, tier: 'rare', elite: true },
            { id: `dfoe_ambush_2`, wx: cx + 3.6, wy: 0, wz: cz + 2.6, biome: 'occult_rift', region: arch.foeRegion, tier: this.tier },
          ],
        });
      } else if (r.kind === 'secret') {
        // Secret room packed with authentic DOOM Infinite Soul Token + Quad Relic + Treasure!
        this.pickups.push({
          id: 'di_secret_quad', kind: 'quad_relic', collected: false,
          tex: 'di_quad_relic', wx: cx - 1.8, wy: 0.85, wz: cz, w: 1.05, h: 1.10,
        });
        this.pickups.push({
          id: 'di_secret_soul', kind: 'soul_token', collected: false,
          tex: 'di_soul_token', wx: cx + 1.8, wy: 0.85, wz: cz, w: 1.05, h: 1.10,
        });
        this.interactables.push({
          id: 'di_secret_cache', kind: 'di_secret_relic',
          label: 'Claim Secret DOOM Infinite Relics (+Quad Fury & Soul Token!)',
          wx: cx, wy: 1.0, wz: cz, radius: 4.0,
        });
      } else if (r.kind === 'shrine') {
        this.sprites.push({ id: 'dng_shrine', tex: 'di_infinity_sigil', wx: cx, wy: 0.85, wz: cz, w: 1.9, h: 1.9, emissive: true });
        this.sprites.push({ id: 'dng_shrine_stL', tex: 'dfu_statue_reaper', wx: cx - 3.2, wy: 0, wz: cz - 2.4, w: 1.05, h: 2.45 });
        this.sprites.push({ id: 'dng_shrine_stR', tex: 'dfu_statue_bronze', wx: cx + 3.2, wy: 0, wz: cz - 2.4, w: 1.05, h: 2.45 });
        this.sprites.push({ id: 'dng_shrine_tL',  tex: 'bd_torch_blue',     wx: cx - 2.6, wy: 0, wz: cz + 2.2, w: 0.62, h: 1.95, emissive: true });
        this.sprites.push({ id: 'dng_shrine_tR',  tex: 'bd_torch_blue',     wx: cx + 2.6, wy: 0, wz: cz + 2.2, w: 0.62, h: 1.95, emissive: true });
        this.interactables.push({
          id: 'dng_shrine', kind: 'occult_shrine',
          label: 'Commune at Infinity Altar (+Full Heal, Boon & Soul Shards)',
          wx: cx, wy: 1.4, wz: cz, radius: 3.8,
        });
      } else if (r.kind === 'vault') {
        // Grand Boss Sanctum: Relic Vault + Floor Guardian + DOOM Exit Switch + BLOOM Gargoyle Braziers & Beautiful Doom Torches!
        this.sprites.push({ id: 'dng_vault_brL', tex: 'bloom_gargoyle_brazier', wx: cx - 4.4, wy: 0, wz: cz - 4.2, w: 0.96, h: 1.38, emissive: true });
        this.sprites.push({ id: 'dng_vault_brR', tex: 'bloom_gargoyle_brazier', wx: cx + 4.4, wy: 0, wz: cz - 4.2, w: 0.96, h: 1.38, emissive: true });
        this.sprites.push({ id: 'dng_vault_tL',  tex: 'bd_torch_red',           wx: cx - 4.6, wy: 0, wz: cz + 3.6, w: 0.62, h: 1.95, emissive: true });
        this.sprites.push({ id: 'dng_vault_tR',  tex: 'bd_torch_red',           wx: cx + 4.6, wy: 0, wz: cz + 3.6, w: 0.62, h: 1.95, emissive: true });
        this.interactables.push({
          id: 'dng_vault_chest', kind: 'dungeon_chest', tier: this.tier,
          label: `Claim Floor ${this.floor} ${arch.label} Relic Vault`,
          wx: cx - 3.2, wy: 1.0, wz: cz - 3.6, radius: 3.8,
        });
        this.interactables.push({
          id: 'di_floor_exit_switch', kind: 'di_floor_exit_switch',
          label: `Activate DOOM Exit Switch -> Descend to Floor ${this.floor + 1}!`,
          wx: cx + 3.2, wy: 1.5, wz: cz - 3.8, radius: 3.8,
        });
        this.spawnPoints.push({
          id: `dfoe_boss_f${this.floor}`, wx: cx, wy: 0, wz: cz + 0.6,
          biome: 'occult_rift', region: arch.foeRegion, forceKind: arch.bossKind, boss: true, tier: this.tier,
        });
        // Floor 2+ Bosses get a trait-enhanced flank guard!
        if (this.floor >= 2) {
          this.spawnPoints.push({
            id: `dfoe_boss_guard_f${this.floor}`, wx: cx - 3.0, wy: 0, wz: cz + 2.2,
            biome: 'occult_rift', region: arch.foeRegion, tier: 'rare', elite: true,
          });
        }
      } else {
        // Standard / Arena / Wing / Trap Hall rooms: varied cover, barrels, enemies, floor traps & switches!
        if (r.hasSwitch) {
          const swId = `di_switch_${r.gx}_${r.gz}`;
          this.switches.push({
            id: swId, roomKey: r.key, wx: cx + hw - 1.15, wy: 1.35, wz: cz, pulled: false, target: 'secret',
          });
          this.interactables.push({
            id: swId, kind: 'di_wall_switch', switchId: swId,
            label: 'Flip DOOM Wall Switch (Opens Secret Chamber & Disarms Traps)',
            wx: cx + hw - 1.5, wy: 1.4, wz: cz, radius: 3.4,
          });
        }

        // Authentic DOOM Infinite 3D Floor Trap Plates (rendered as crisp beveled floor geometry, ZERO floating green rectangles!)
        const trapCount = r.hasTraps ? (2 + (this.curse.extraTraps || 1)) : (this.rng() < 0.42 ? 1 : 0);
        for (let t = 0; t < trapCount; t++) {
          const tk = trapKinds[Math.floor(this.rng() * trapKinds.length)];
          const tx = cx + (this.rng() - 0.5) * 6.4;
          const tz = cz + (this.rng() - 0.5) * 6.4;
          this.floorTraps.push({
            id: `trap_${r.gx}_${r.gz}_${t}`,
            kind: tk.kind, tex: tk.tex, plateTex: tk.plateTex, dmg: tk.dmg, sfx: tk.sfx, label: tk.label,
            wx: tx, wy: 0.04, wz: tz, radius: 1.35, cooldown: 0, disarmed: false, triggeredCount: 0,
          });
        }

        if (r.kind === 'wing' && arch.hasOre) {
          const oid = `dng_soulcache_${r.gx}_${r.gz}`;
          this.pickups.push({ id: oid, kind: 'soul_token', collected: false, tex: 'di_soul_token', wx: cx - 2.6, wy: 0.55, wz: cz - 2.2, w: 0.95, h: 0.95 });
          this.interactables.push({ id: oid, kind: 'di_soul_cache', label: 'Claim Expedition Soul Shard Cache (+12 Soul Shards & Silver)', wx: cx - 2.6, wy: 0.9, wz: cz - 2.2, radius: 3.2 });
        }

        // Atmospheric catacomb clutter: Fistful TNT crates / Ashes drums / BLOOM gargoyle braziers / skull offerings
        this.sprites.push({ id: `tnt_${r.gx}_${r.gz}`, tex: this.rng() < 0.5 ? 'tnt_barrel' : 'fist_tnt_box', wx: cx + 3.4, wy: 0, wz: cz - 2.6, w: 0.96, h: 1.05 });
        if (this.rng() < 0.75) {
          const propPool = ['occult_skull', 'ashes_barrel', 'bloom_gargoyle_brazier', 'bloom_unholy_tome', 'bd_torch_red'];
          const pTex = propPool[Math.floor(this.rng() * propPool.length)];
          this.sprites.push({ id: `dprop_${r.gx}_${r.gz}`, tex: pTex, wx: cx - 3.6, wy: 0, wz: cz + 3.2, w: 0.88, h: pTex === 'bd_torch_red' ? 1.85 : 1.05, emissive: pTex.includes('torch') || pTex.includes('brazier') });
        }

        // Spawn 1–2 foes per combat room (higher density on arenas & deeper floors!)
        const foeCount = (r.style === 'arena' || this.floor >= 2) ? 2 : 1;
        for (let f = 0; f < foeCount; f++) {
          this.spawnPoints.push({
            id: `dfoe_${r.gx}_${r.gz}_${f}`,
            wx: cx + (f === 0 ? -1.4 : 2.1), wy: 0, wz: cz + (f === 0 ? -0.6 : 1.5),
            biome: 'occult_rift', region: arch.foeRegion, tier: this.tier,
            elite: f === 1 || this.rng() < 0.35,
          });
        }
      }
    }

    // Add Interactable trigger on the physical Locked Boss Door so player can press [E] with the Skull Key!
    const bossDoor = this.dynamicDoors.find((d) => d.kind === 'locked_boss');
    if (bossDoor) {
      this.interactables.push({
        id: 'door_boss_locked', kind: 'di_locked_door',
        label: 'Locked Skull Gate — Requires DOOM Infinite Skull Key',
        wx: bossDoor.wx, wy: 1.6, wz: bossDoor.wz, radius: 3.8,
      });
    }

    // ---- WAYFINDING LANDMARKS: Return-to-Exit Blue Lanterns & Deeper-Path Warm Trail Beacons! ----
    // Breadcrumbs ensure players NEVER get lost in look-alike shafts or corridors!
    for (const r of this.rooms) {
      const cx = r.gx * cs, cz = r.gz * cs;
      for (const nk of r.edges) {
        const nb = this.roomMap.get(nk);
        if (!nb) continue;
        const dx = nb.gx - r.gx, dz = nb.gz - r.gz;
        // Mark the doorway heading BACK toward Entrance (depth - 1) with a crisp cool-blue Return Lantern!
        if (nb.depth < r.depth) {
          const lx = cx + dx * (hw - 1.15) - dz * 2.55;
          const lz = cz + dz * (hw - 1.15) + dx * 2.55;
          this.sprites.push({
            id: `wf_ret_${r.gx}_${r.gz}`, tex: 'bd_torch_blue',
            wx: lx, wy: 0.0, wz: lz, w: 0.56, h: 1.78, emissive: true,
          });
          this.lights.push({ wx: lx, wy: 1.8, wz: lz, color: [0.35, 0.78, 1.0], radius: 6.5 });
        }
      }

      // ---- DOOM INFINITE MOVING VERTICAL PARKOUR PLATFORMS (zGeometryManager FloorMoveToValue!) ----
      // Placed in arena rooms, entry/first gallery, and the Boss Sanctum for dynamic vertical gunplay!
      if (r.kind === 'vault' || r.style === 'arena' || r.key === '0,-1') {
        const platTex = arch.id === 'fort_basement' ? 'di_flat_metal'
          : arch.id === 'ancient_ruins' ? 'di_flat_marble'
          : arch.id === 'mine_tunnel' ? 'dark_timber' : 'di_stone_wall';
        const defs = r.kind === 'vault'
          ? [
              { ox: -3.2, oz: 0.0, sx: 2.3, sz: 2.3, baseY: 0.95, amp: 0.85, freq: 1.15, phase: 0.0 },
              { ox:  3.2, oz: 0.0, sx: 2.3, sz: 2.3, baseY: 0.95, amp: 0.85, freq: 1.15, phase: Math.PI },
            ]
          : [
              { ox:  0.0, oz: 0.0, sx: 2.5, sz: 2.5, baseY: 0.85, amp: 0.75, freq: 1.05, phase: (r.gx + r.gz) * 1.2 },
            ];
        for (let pi = 0; pi < defs.length; pi++) {
          const pd = defs[pi];
          const px = cx + pd.ox, pz = cz + pd.oz;
          this.dynamicPlatforms.push({
            id: `di_plat_${r.gx}_${r.gz}_${pi}`,
            roomKey: r.key,
            x0: px - pd.sx * 0.5, x1: px + pd.sx * 0.5,
            z0: pz - pd.sz * 0.5, z1: pz + pd.sz * 0.5,
            cx: px, cz: pz,
            baseY: pd.baseY, amp: pd.amp, freq: pd.freq, phase: pd.phase,
            curY: pd.baseY,
            tex: platTex,
          });
        }
      }
    }

    // ---- BORDERLANDS-STYLE ELEMENTAL EXPLOSIVE BARRELS INSIDE DUNGEONS ----
    const EL_PROFILES = {
      fire:      { tint: [1.35, 0.60, 0.42], label: 'Incendiary Fuel Drum' },
      corrosive: { tint: [0.56, 1.40, 0.46], label: 'Corrosive Acid Vat' },
      shock:     { tint: [0.46, 1.08, 1.50], label: 'Storm Coil Canister' },
      hex:       { tint: [1.20, 0.56, 1.48], label: 'Brimstone Hex Cask' },
    };
    const elKeys = ['fire', 'corrosive', 'shock', 'hex'];
    let elIdx = 0;
    for (const sp of this.sprites) {
      if (sp.tex !== 'tnt_barrel' && sp.tex !== 'ashes_barrel' && sp.tex !== 'fist_tnt_box') continue;
      const el = elKeys[(elIdx++) % elKeys.length];
      const prof = EL_PROFILES[el];
      sp.element = el;
      sp.tint = prof.tint;
      this.tntBarrels.push({
        id: sp.id, wx: sp.wx, wy: sp.wy, wz: sp.wz,
        element: el, label: prof.label, tex: sp.tex, exploded: false,
      });
    }
  }

  // Update DOOM Infinite moving floor/elevator platforms every frame!
  updateDynamicPlatforms(elapsedSec) {
    for (const p of this.dynamicPlatforms) {
      p.curY = Math.max(0.12, p.baseY + Math.sin(elapsedSec * p.freq + p.phase) * p.amp);
    }
  }

  // Query live dungeon floor Y (returns elevated platform top when standing on a moving platform!)
  getFloorHeightAt(wx, wz, playerFeetY = 0) {
    let bestY = 0;
    for (const p of this.dynamicPlatforms) {
      if (wx >= p.x0 - 0.35 && wx <= p.x1 + 0.35 && wz >= p.z0 - 0.35 && wz <= p.z1 + 0.35) {
        if (playerFeetY >= p.curY - 0.85) {
          bestY = Math.max(bestY, p.curY);
        }
      }
    }
    return bestY;
  }

  // Build reusable WebGL2 dynamic platform mesh definitions for renderer.js (`scene.dungeonDynamicMeshes`)!
  buildDynamicPlatformMeshes(renderer) {
    const out = [];
    for (const p of this.dynamicPlatforms) {
      const b = new BoxBatchBuilder();
      // Thick beveled moving stone/iron platform slab (top sits at y=0 in local space, moved to oy = p.curY!)
      b.addBox(p.tex, p.x0, -1.6, p.z0, p.x1, 0.0, p.z1, 0.45);
      b.addBox('di_hell_trim', p.x0 - 0.06, -0.14, p.z0 - 0.06, p.x1 + 0.06, 0.02, p.z1 + 0.06, 0.6);
      const meshes = [];
      for (const [texKey, batch] of b.buckets.entries()) {
        if (batch.indices.length > 0) {
          meshes.push(renderer.createBuildingMesh(new Float32Array(batch.verts), new Uint16Array(batch.indices), texKey));
        }
      }
      out.push({ plat: p, meshes });
    }
    return out;
  }

  // Rebuild 3D geometry & colliders cleanly (called initially + live whenever a switch/door opens!)
  rebuildGeometry() {
    const arch = this.archetype;
    const cs = this.cellSize;
    const hw = cs * 0.5;
    const doorHalf = 2.4;

    this.builder = new BoxBatchBuilder();
    this.colliders = [];

    for (const r of this.rooms) {
      const cx = r.gx * cs;
      const cz = r.gz * cs;
      const h = r.roomH || this.wallH;
      const wallTex = (r.kind === 'vault' || r.kind === 'key_room') ? arch.accentTex : ((r.gx + r.gz) % 2 === 0 ? arch.wallTex : arch.altWallTex);
      const floorTex = r.kind === 'vault' ? 'di_cursed_floor' : arch.floorTex;

      // Floor & Ceiling Slabs + Gothic Ceiling Coffer Beams (architectural depth!)
      this.builder.addBox(floorTex, cx - hw, -0.5, cz - hw, cx + hw, 0.0, cz + hw, 0.25);
      this.builder.addBox(arch.ceilTex, cx - hw, h, cz - hw, cx + hw, h + 0.6, cz + hw, 0.25);
      // Overhead dark gothic stone ceiling ribs spanning room width
      this.builder.addBox(arch.trimTex, cx - hw + 0.75, h - 0.48, cz - 2.6, cx + hw - 0.75, h, cz - 2.1, 0.35);
      this.builder.addBox(arch.trimTex, cx - hw + 0.75, h - 0.48, cz + 2.1, cx + hw - 0.75, h, cz + 2.6, 0.35);

      // Corner gothic stone buttress pilasters inside every room (breaks up flat box corners!)
      for (const [bx, bz] of [[-hw + 1.05, -hw + 1.05], [hw - 1.05, -hw + 1.05], [-hw + 1.05, hw - 1.05], [hw - 1.05, hw - 1.05]]) {
        this.builder.addBox(arch.trimTex, cx + bx - 0.36, 0, cz + bz - 0.36, cx + bx + 0.36, h, cz + bz + 0.36, 0.35);
      }

      // Grounded 3D Stone Brazier Pedestals supporting every room fire brazier!
      if (r.kind === 'entry' || r.kind === 'vault' || r.kind === 'key_room' || r.kind === 'shrine' || r.style === 'pillar_hall') {
        for (const [bx, bz] of [[-3.6, -3.6], [3.6, 3.6]]) {
          this.builder.addBox('di_stone_wall', cx + bx - 0.42, 0, cz + bz - 0.42, cx + bx + 0.42, 0.32, cz + bz + 0.42, 0.5);
          this.builder.addBox('bank_stone',    cx + bx - 0.28, 0.32, cz + bz - 0.28, cx + bx + 0.28, 0.96, cz + bz + 0.28, 0.55);
          this.builder.addBox('dark_timber',   cx + bx - 0.38, 0.96, cz + bz - 0.38, cx + bx + 0.38, 1.14, cz + bz + 0.38, 0.6);
        }
      }

      // Varied Room Architecture (NO uniform box rooms!)
      if (r.kind === 'entry') {
        // Real DOOM Doorway exit portal back to the Frontier Surface + Limbo Soul Altar pedestal!
        this.builder.addBox('di_door_exit', cx - 1.9, 0, cz + hw - 1.05, cx + 1.9, 3.7, cz + hw - 0.65, 0.35, 0.35);
        this.builder.addBox('di_flat_marble', cx - 5.1, 0, cz - 1.9, cx - 3.3, 0.92, cz - 0.1, 0.45, 0.12);
        this.colliders.push({ minX: cx - 5.1, maxX: cx - 3.3, minY: 0, maxY: 0.92, minZ: cz - 1.9, maxZ: cz - 0.1 });
      } else if (r.kind === 'key_room') {
        // Raised marble Skull Key pedestal + 4 gothic stone columns with plinths & capitals
        this.builder.addBox('di_flat_marble', cx - 1.15, 0, cz - 1.15, cx + 1.15, 0.95, cz + 1.15, 0.4, 0.16);
        this.colliders.push({ minX: cx - 1.15, maxX: cx + 1.15, minY: 0, maxY: 0.95, minZ: cz - 1.15, maxZ: cz + 1.15 });
        for (const [px, pz] of [[-4.2, -4.2], [4.2, -4.2], [-4.2, 4.2], [4.2, 4.2]]) {
          this.builder.addBox('di_stone_wall', cx + px - 0.72, 0, cz + pz - 0.72, cx + px + 0.72, 0.45, cz + pz + 0.72, 0.4);
          this.builder.addBox('di_hell_trim',  cx + px - 0.55, 0.45, cz + pz - 0.55, cx + px + 0.55, h - 0.4, cz + pz + 0.55, 0.3);
          this.builder.addBox('di_stone_wall', cx + px - 0.72, h - 0.4, cz + pz - 0.72, cx + px + 0.72, h, cz + pz + 0.72, 0.4);
          this.colliders.push({ minX: cx + px - 0.65, maxX: cx + px + 0.65, minY: 0, maxY: h, minZ: cz + pz - 0.65, maxZ: cz + pz + 0.65 });
        }
      } else if (r.kind === 'shrine') {
        // Stepped gothic altar plinth
        this.builder.addBox('di_stone_wall',  cx - 2.1, 0, cz - 2.1, cx + 2.1, 0.35, cz + 2.1, 0.35);
        this.builder.addBox('di_flat_marble', cx - 1.4, 0.35, cz - 1.4, cx + 1.4, 0.85, cz + 1.4, 0.35, 0.16);
        this.colliders.push({ minX: cx - 1.5, maxX: cx + 1.5, minY: 0, maxY: 0.85, minZ: cz - 1.5, maxZ: cz + 1.5 });
      } else if (r.kind === 'vault') {
        // Boss Arena gothic columns + Relic Chest + Glowing DOOM Exit Switch Pedestal!
        for (const [px, pz] of [[-4.4, -2.0], [4.4, -2.0], [-4.4, 3.2], [4.4, 3.2]]) {
          this.builder.addBox('di_stone_wall', cx + px - 0.80, 0, cz + pz - 0.80, cx + px + 0.80, 0.5, cz + pz + 0.80, 0.35);
          this.builder.addBox('di_hell_trim',  cx + px - 0.62, 0.5, cz + pz - 0.62, cx + px + 0.62, h - 0.45, cz + pz + 0.62, 0.3, 0.08);
          this.builder.addBox('di_stone_wall', cx + px - 0.80, h - 0.45, cz + pz - 0.80, cx + px + 0.80, h, cz + pz + 0.80, 0.35);
          this.colliders.push({ minX: cx + px - 0.7, maxX: cx + px + 0.7, minY: 0, maxY: h, minZ: cz + pz - 0.7, maxZ: cz + pz + 0.7 });
        }
        // Relic Vault Chest
        this.builder.addBox('surv_woodbox', cx - 4.3, 0, cz - 4.3, cx - 2.1, 1.25, cz - 2.9, 0.5, 0.18);
        this.builder.addBox('dark_timber', cx - 4.35, 1.25, cz - 4.35, cx - 2.05, 1.45, cz - 2.85, 0.4);
        // Authentic DOOM Infinite Exit Switch Pillar (switches texture ON when boss is defeated!)
        const exitTex = this.bossDefeated ? 'di_exit_switch_on' : 'di_exit_switch_off';
        this.builder.addBox(exitTex, cx + 2.35, 0, cz - 4.6, cx + 4.05, 2.5, cz - 3.6, 0.45, this.bossDefeated ? 0.55 : 0.16);
        this.colliders.push({ minX: cx + 2.35, maxX: cx + 4.05, minY: 0, maxY: 2.5, minZ: cz - 4.6, maxZ: cz - 3.6 });
      } else if (r.style === 'pillar_hall' || arch.hasPillars) {
        for (const [px, pz] of [[-3.9, -3.9], [3.9, -3.9], [-3.9, 3.9], [3.9, 3.9]]) {
          this.builder.addBox('di_stone_wall', cx + px - 0.68, 0, cz + pz - 0.68, cx + px + 0.68, 0.42, cz + pz + 0.68, 0.4);
          this.builder.addBox(arch.trimTex, cx + px - 0.52, 0.42, cz + pz - 0.52, cx + px + 0.52, h - 0.4, cz + pz + 0.52, 0.3);
          this.builder.addBox('di_stone_wall', cx + px - 0.68, h - 0.4, cz + pz - 0.68, cx + px + 0.68, h, cz + pz + 0.68, 0.4);
          this.colliders.push({ minX: cx + px - 0.6, maxX: cx + px + 0.6, minY: 0, maxY: h, minZ: cz + pz - 0.6, maxZ: cz + pz + 0.6 });
        }
      } else if (r.style === 'arena') {
        // Gothic stone sarcophagi / tactical half-walls inside combat arena!
        this.builder.addBox('di_stone_wall', cx - 3.4, 0, cz - 1.3, cx - 2.2, 1.35, cz + 1.3, 0.38);
        this.builder.addBox('di_flat_marble', cx - 3.5, 1.35, cz - 1.4, cx - 2.1, 1.52, cz + 1.4, 0.4);
        this.builder.addBox('di_stone_wall', cx + 2.2, 0, cz - 1.3, cx + 3.4, 1.35, cz + 1.3, 0.38);
        this.builder.addBox('di_flat_marble', cx + 2.1, 1.35, cz - 1.4, cx + 3.5, 1.52, cz + 1.4, 0.4);
        this.colliders.push({ minX: cx - 3.5, maxX: cx - 2.1, minY: 0, maxY: 1.55, minZ: cz - 1.4, maxZ: cz + 1.4 });
        this.colliders.push({ minX: cx + 2.1, maxX: cx + 3.5, minY: 0, maxY: 1.55, minZ: cz - 1.4, maxZ: cz + 1.4 });
      } else if (arch.hasRails) {
        this.builder.addBox('fist_track', cx - 1.1, 0.02, cz - hw, cx + 1.1, 0.10, cz + hw, 0.45);
        this.builder.addBox('dark_timber', cx - hw + 0.4, 0, cz - 0.3, cx - hw + 0.95, h, cz + 0.3, 0.4);
        this.builder.addBox('dark_timber', cx + hw - 0.95, 0, cz - 0.3, cx + hw - 0.4, h, cz + 0.3, 0.4);
      } else if (arch.hasCells && r.kind === 'wing') {
        this.builder.addBox('fist_jailbars', cx - hw + 0.9, 0, cz - 2.9, cx - hw + 1.2, h - 0.4, cz + 2.9, 0.4);
      }

      // Render Physical DOOM Wall Switch panel on Switch Room wall!
      for (const sw of this.switches) {
        if (sw.roomKey !== r.key) continue;
        const swTex = sw.pulled ? 'di_switch_on' : 'di_switch_off';
        this.builder.addBox(swTex, cx + hw - 1.25, 0.4, cz - 0.9, cx + hw - 0.80, 2.3, cz + 0.9, 0.5, sw.pulled ? 0.6 : 0.25);
      }

      // Perimeter Walls OR Framed DOOM Archways on connected room edges!
      const edges = [
        { dx: 0, dz: -1, axis: 'z', t0: cz - hw, t1: cz - hw + 0.75 },
        { dx: 0, dz:  1, axis: 'z', t0: cz + hw - 0.75, t1: cz + hw },
        { dx: -1, dz: 0, axis: 'x', t0: cx - hw, t1: cx - hw + 0.75 },
        { dx:  1, dz: 0, axis: 'x', t0: cx + hw - 0.75, t1: cx + hw },
      ];
      for (const e of edges) {
        const nk = `${r.gx + e.dx},${r.gz + e.dz}`;
        const connected = r.edges.has(nk);
        if (!connected) {
          const x0 = e.axis === 'z' ? cx - hw : e.t0;
          const x1 = e.axis === 'z' ? cx + hw : e.t1;
          const z0 = e.axis === 'z' ? e.t0 : cz - hw;
          const z1 = e.axis === 'z' ? e.t1 : cz + hw;
          this.builder.addBox(wallTex, x0, 0, z0, x1, h, z1, 0.22);
          this.colliders.push({ minX: x0, maxX: x1, minY: 0, maxY: h, minZ: z0, maxZ: z1 });
        } else {
          if (e.axis === 'z') {
            this.builder.addBox(wallTex, cx - hw, 0, e.t0, cx - doorHalf, h, e.t1, 0.24);
            this.builder.addBox(wallTex, cx + doorHalf, 0, e.t0, cx + hw, h, e.t1, 0.24);
            this.builder.addBox(arch.trimTex, cx - doorHalf, 3.9, e.t0, cx + doorHalf, h, e.t1, 0.28);
            this.colliders.push({ minX: cx - hw, maxX: cx - doorHalf, minY: 0, maxY: h, minZ: e.t0, maxZ: e.t1 });
            this.colliders.push({ minX: cx + doorHalf, maxX: cx + hw, minY: 0, maxY: h, minZ: e.t0, maxZ: e.t1 });
          } else {
            this.builder.addBox(wallTex, e.t0, 0, cz - hw, e.t1, h, cz - doorHalf, 0.24);
            this.builder.addBox(wallTex, e.t0, 0, cz + doorHalf, e.t1, h, cz + hw, 0.24);
            this.builder.addBox(arch.trimTex, e.t0, 3.9, cz - doorHalf, e.t1, h, cz + doorHalf, 0.28);
            this.colliders.push({ minX: e.t0, maxX: e.t1, minY: 0, maxY: h, minZ: cz - hw, maxZ: cz - doorHalf });
            this.colliders.push({ minX: e.t0, maxX: e.t1, minY: 0, maxY: h, minZ: cz + doorHalf, maxZ: cz + hw });
          }
        }
      }
    }

    // Physical 3D Beveled Gothic Floor Trap Plates (seated crisply above y=0 floor — ZERO Z-fighting & ZERO floating billboards!)
    for (const tr of this.floorTraps) {
      const rx = 0.85;
      // Dark iron stone surround bezel (y=0.0..0.045)
      this.builder.addBox('di_flat_metal', tr.wx - rx - 0.14, 0.0, tr.wz - rx - 0.14, tr.wx + rx + 0.14, 0.045, tr.wz + rx + 0.14, 0.5);
      // Glowing rune-inscribed pressure plate inset cleanly at y=0.046..0.068 (dimmed when disarmed!)
      const pTex = tr.plateTex || 'di_trap_plate_expl';
      const emit = tr.disarmed ? 0.0 : 0.38;
      this.builder.addBox(pTex, tr.wx - rx, 0.045, tr.wz - rx, tr.wx + rx, 0.070, tr.wz + rx, 1.0 / (rx * 2), emit);
    }

    // Physical Locked Skull Gate & Secret Sliding Wall (removed live once opened!)
    for (const d of this.dynamicDoors) {
      if (d.open) continue;
      this.builder.addBox(d.tex, d.x0, 0, d.z0, d.x1, d.h, d.z1, 0.35, d.kind === 'locked_boss' ? 0.25 : 0.08);
      this.colliders.push({ minX: d.x0, maxX: d.x1, minY: 0, maxY: d.h, minZ: d.z0, maxZ: d.z1 });
    }
  }

  // Live sprite list (uncollected Skull Key / Soul Token / Quad Relic — floor traps are now true 3D plates!)
  getLiveSprites() {
    const out = [...this.sprites];
    for (const p of this.pickups) {
      if (!p.collected) {
        out.push({ id: p.id, tex: p.tex, wx: p.wx, wy: p.wy, wz: p.wz, w: p.w, h: p.h, emissive: true });
      }
    }
    return out;
  }

  trackPlayerRoom(px, pz) {
    const gx = Math.round(px / this.cellSize);
    const gz = Math.round(pz / this.cellSize);
    const k = `${gx},${gz}`;
    if (this.roomMap.has(k)) this.discoveredRooms.add(k);
  }

  getHudSummary(enemiesAlive) {
    return {
      title: this.archetype.label,
      floor: this.floor,
      curseLabel: this.curse.name,
      challengeLabel: this.challenge ? this.challenge.name : "Slayer's Purge",
      roomsDiscovered: this.discoveredRooms.size,
      totalRooms: this.rooms.length,
      enemiesAlive,
      hasSkullKey: this.hasSkullKey,
      doorUnlocked: this.bossDoorOpen,
      bossDefeated: this.bossDefeated,
      switchesPulled: this.switches.filter((s) => s.pulled).length,
      totalSwitches: this.switches.length,
      secretFound: this.secretDoorOpen,
      trapsActive: this.floorTraps.filter((t) => !t.disarmed).length,
      grammarMode: this.obsidianLayout?.mode || 'doom_infinite_grid',
    };
  }
}

// Clean-Room OBSIDIAN Shape-Grammar / Cellular-Automata Playable Dungeon Factory
// Builds a fully walkable, solid-walled WebGL2 dungeon using `obsidianGrammarDungeon.js`
// fused with DOOM Infinite DynaMap 2.0 encounter & hazard layers!
export function buildObsidianGrammarDungeon(_gl, dungeonId, opts = {}) {
  const seed = opts.seed || 424242;
  const theme = opts.theme || 'mine_tunnel';
  const mode = opts.mode || 'shape_grammar';
  const layout = generateObsidianGrammarLayout(seed, theme, { mode });
  const syntheticLoc = {
    id: dungeonId || `obsidian_${seed}`,
    name: opts.name || `Obsidian Grammar Delve (${mode})`,
    x: (seed % 900) - 450,
    z: ((seed >> 8) % 900) - 450,
    dungeonType: theme,
    theme,
    tier: 'rare',
  };
  const inst = new DungeonExpedition(syntheticLoc, 1, opts.floor || 1);
  inst.obsidianLayout = layout;
  return inst;
}

