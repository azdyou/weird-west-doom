// ============================================================================
// THE WEIRD WEST — Persistent World State, Chunk Delta Store,
// Survivalism Construction + Planted Sapling Regrowth + Browser Save/Load
// ============================================================================

import { FRONTIER_LOCATIONS, getWorldSeed, setWorldSeed } from './worldConfig.js';
import { clearPrefabCache } from './locationPrefabs.js';

const SAVE_PREFIX = 'weird_west_openworld_save_v2_';

export class WorldStateStore {
  constructor() {
    this.reset();
  }

  reset() {
    this.worldSeed = getWorldSeed();
    // Chunk Delta Map: chunkKey ("cx,cz") -> { harvested: Set, looted: Set, clearedFoes: Set, campfires: Array, saplings: Array }
    this.chunkDeltas = new Map();
    this.discoveredLocations = new Set(['dustwater']);
    this.clearedDungeons = new Set();
    this.clearedColonies = new Set();
    this.bountiesCompleted = new Set();
    this.journalEntries = [
      {
        day: 1,
        title: 'Arrival at Dustwater Crossing',
        text: "Rode into Dustwater Crossing with Corzo's Thunderhawk .45 and Bullwhip. Rumors speak of Black Hand Burt holding Corbucci Stronghold (MF05), Syndicate tolls on Fort Rio Lobo (MF04/FOD03), horrors inside Black Hollow Silver Mine, and an occult rift at Tempio Del Diablo (MF02).",
      },
    ];
    this.stats = {
      distanceWalked: 0,
      chunksVisited: new Set(['0,0']),
      treesFelled: 0,
      treesChopped: 0,
      saplingsPlanted: 0,
      oresMined: 0,
      oreMined: 0,
      structuresBuilt: 0,
      cratesOpened: 0,
      foesDefeated: 0,
      parriesLanded: 0,
      expeditionsCleared: 0,
    };
  }

  _ensureChunk(chunkKey) {
    let d = this.chunkDeltas.get(chunkKey);
    if (!d) {
      d = { harvested: new Set(), looted: new Set(), clearedFoes: new Set(), campfires: [], saplings: [] };
      this.chunkDeltas.set(chunkKey, d);
    }
    if (!d.saplings) d.saplings = [];
    return d;
  }

  markHarvested(chunkKey, entityId) { this._ensureChunk(chunkKey).harvested.add(entityId); }
  isHarvested(chunkKey, entityId) { const d = this.chunkDeltas.get(chunkKey); return !!(d && d.harvested.has(entityId)); }

  markLooted(chunkKey, entityId) { this._ensureChunk(chunkKey).looted.add(entityId); }
  isLooted(chunkKey, entityId) { const d = this.chunkDeltas.get(chunkKey); return !!(d && d.looted.has(entityId)); }

  markFoeCleared(chunkKey, spawnId) { this._ensureChunk(chunkKey).clearedFoes.add(spawnId); }
  isFoeCleared(chunkKey, spawnId) { const d = this.chunkDeltas.get(chunkKey); return !!(d && d.clearedFoes.has(spawnId)); }

  get discovered() { return this.discoveredLocations; }

  discover(locOrId) {
    const loc = typeof locOrId === 'string'
      ? (FRONTIER_LOCATIONS.find((l) => l.id === locOrId) || { id: locOrId, name: locOrId, desc: '' })
      : locOrId;
    return this.discoverLocation(loc);
  }

  // Player-Built Structures (Survivalism Blueprint Construction — with rotation & dismantle support!)
  addCamp(chunkKey, wx, wy, wz, kind = 'campfire', rotY = 0) {
    return this.addCampfire(chunkKey, wx, wz, kind, rotY);
  }

  addCampfire(chunkKey, x, z, kind = 'campfire', rotY = 0) {
    const d = this._ensureChunk(chunkKey);
    const id = `bld_${kind}_${Math.round(x)}_${Math.round(z)}_${Date.now() % 100000}_${d.campfires.length}`;
    d.campfires.push({ id, x, z, wx: x, wz: z, kind, rotY: rotY || 0 });
    this.stats.structuresBuilt = (this.stats.structuresBuilt || 0) + 1;
    return id;
  }

  removeStructure(chunkKey, structId) {
    const d = this.chunkDeltas.get(chunkKey);
    if (!d || !d.campfires) return null;
    const idx = d.campfires.findIndex((c) => c.id === structId);
    if (idx < 0) return null;
    const [removed] = d.campfires.splice(idx, 1);
    return removed;
  }

  // Survivalism Sapling Planting & Multi-Stage Tree Growth (stage 0=seedling, 1=sapling, 2=young tree, 3=mature choppable pine!)
  addSapling(chunkKey, wx, wz, plantedTime = 0) {
    const d = this._ensureChunk(chunkKey);
    const id = `sap_${Math.round(wx)}_${Math.round(wz)}_${d.saplings.length}`;
    d.saplings.push({ id, wx, wz, plantedTime, stage: 0 });
    this.stats.saplingsPlanted = (this.stats.saplingsPlanted || 0) + 1;
    return id;
  }

  advanceSaplings(worldTimeHours) {
    let grewAny = false;
    const grownChunks = new Set();
    for (const [chunkKey, d] of this.chunkDeltas.entries()) {
      if (!d.saplings || !d.saplings.length) continue;
      for (const s of d.saplings) {
        if (s.stage >= 3) continue;
        const elapsed = Math.max(0, worldTimeHours - (s.plantedTime || 0));
        const nextStage = elapsed >= 6.0 ? 3 : elapsed >= 3.0 ? 2 : elapsed >= 1.2 ? 1 : 0;
        if (nextStage > s.stage) {
          s.stage = nextStage;
          grewAny = true;
          grownChunks.add(chunkKey);
        }
      }
    }
    return { grewAny, grownChunks };
  }

  getChunkDelta(cx, cz) {
    const d = this.chunkDeltas.get(`${cx},${cz}`);
    if (!d) return null;
    const harvested = {};
    for (const h of d.harvested) harvested[h] = true;
    const looted = {};
    for (const l of d.looted) looted[l] = true;
    return {
      harvested,
      looted,
      campfires: d.campfires.map((c) => ({
        id: c.id, wx: c.wx ?? c.x, wz: c.wz ?? c.z, kind: c.kind || 'campfire', rotY: c.rotY || 0,
      })),
      saplings: (d.saplings || []).map((s) => ({ ...s })),
    };
  }

  getCampfires(chunkKey) {
    const d = this.chunkDeltas.get(chunkKey);
    return d ? d.campfires : [];
  }

  discoverLocation(loc, day = 1) {
    if (this.discoveredLocations.has(loc.id)) return false;
    this.discoveredLocations.add(loc.id);
    this.journalEntries.unshift({
      day,
      title: `Discovered ${loc.name}`,
      text: loc.desc || `${loc.tier ? `[${loc.tier.toUpperCase()}] ` : ''}Charted a new frontier landmark.`,
    });
    if (this.journalEntries.length > 48) this.journalEntries.length = 48;
    return true;
  }

  addJournal(title, text, day = 1) {
    this.journalEntries.unshift({ day, title, text });
    if (this.journalEntries.length > 48) this.journalEntries.length = 48;
  }

  recordChunkVisited(cx, cz) {
    this.stats.chunksVisited.add(`${cx},${cz}`);
  }

  serialize(playerState, directorState, inventoryState, rpgState) {
    const deltas = {};
    for (const [k, d] of this.chunkDeltas.entries()) {
      deltas[k] = {
        h: Array.from(d.harvested),
        l: Array.from(d.looted),
        f: Array.from(d.clearedFoes),
        c: d.campfires,
        s: d.saplings || [],
      };
    }
    return {
      version: 2,
      savedAt: new Date().toISOString(),
      worldSeed: this.worldSeed,
      player: playerState,
      director: directorState,
      inventory: inventoryState,
      rpg: rpgState,
      discoveredLocations: Array.from(this.discoveredLocations),
      clearedDungeons: Array.from(this.clearedDungeons),
      clearedColonies: Array.from(this.clearedColonies),
      bountiesCompleted: Array.from(this.bountiesCompleted),
      journalEntries: this.journalEntries,
      stats: {
        ...this.stats,
        chunksVisited: Array.from(this.stats.chunksVisited),
      },
      chunkDeltas: deltas,
    };
  }

  deserialize(data) {
    if (!data || (data.version !== 1 && data.version !== 2)) return false;
    this.reset();
    this.worldSeed = data.worldSeed || 1879;
    setWorldSeed(this.worldSeed);
    clearPrefabCache();
    this.discoveredLocations = new Set(data.discoveredLocations || ['dustwater']);
    this.clearedDungeons = new Set(data.clearedDungeons || []);
    this.clearedColonies = new Set(data.clearedColonies || []);
    this.bountiesCompleted = new Set(data.bountiesCompleted || []);
    this.journalEntries = Array.isArray(data.journalEntries) ? data.journalEntries : this.journalEntries;
    if (data.stats) {
      this.stats = {
        ...this.stats,
        ...data.stats,
        chunksVisited: new Set(data.stats.chunksVisited || ['0,0']),
      };
    }
    if (data.chunkDeltas) {
      for (const [k, v] of Object.entries(data.chunkDeltas)) {
        this.chunkDeltas.set(k, {
          harvested: new Set(v.h || []),
          looted: new Set(v.l || []),
          clearedFoes: new Set(v.f || []),
          campfires: Array.isArray(v.c) ? v.c : [],
          saplings: Array.isArray(v.s) ? v.s : [],
        });
      }
    }
    return true;
  }

  saveToSlot(slotName, payload) {
    try {
      localStorage.setItem(SAVE_PREFIX + slotName, JSON.stringify(payload));
      return true;
    } catch { return false; }
  }

  loadFromSlot(slotName) {
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + slotName);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch { return null; }
  }

  hasSaveSlot(slotName) {
    try { return !!localStorage.getItem(SAVE_PREFIX + slotName); } catch { return false; }
  }
}
