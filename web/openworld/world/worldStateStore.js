// Persistent World State & Chunk Delta Store + Versioned Browser Save/Load
// Directly modeled on Daggerfall Unity SaveLoadManager / SerializableStateManager
// and daggerfall-js-source/src/scenes/worldQuickSave.js (storing mutations in native
// world coordinates & chunk keys so state survives floating-origin recentering AND
// chunk unload/reload cycles with zero duplication or state reset!).

import { FRONTIER_LOCATIONS, WORLD_SEED } from './worldConfig.js';

const SAVE_PREFIX = 'weird_west_openworld_save_v1_';

export class WorldStateStore {
  constructor() {
    this.reset();
  }

  reset() {
    this.worldSeed = WORLD_SEED;
    // Chunk Delta Map: chunkKey ("cx,cz") -> { harvested: Set/Array, looted: Array, clearedFoes: Array, campfires: [{id,x,z}] }
    this.chunkDeltas = new Map();
    this.discoveredLocations = new Set(['dustwater']);
    this.clearedDungeons = new Set();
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
      treesChopped: 0,
      oreMined: 0,
      cratesOpened: 0,
      foesDefeated: 0,
      expeditionsCleared: 0,
    };
  }

  _ensureChunk(chunkKey) {
    let d = this.chunkDeltas.get(chunkKey);
    if (!d) {
      d = { harvested: new Set(), looted: new Set(), clearedFoes: new Set(), campfires: [] };
      this.chunkDeltas.set(chunkKey, d);
    }
    return d;
  }

  markHarvested(chunkKey, entityId) {
    this._ensureChunk(chunkKey).harvested.add(entityId);
  }

  isHarvested(chunkKey, entityId) {
    const d = this.chunkDeltas.get(chunkKey);
    return !!(d && d.harvested.has(entityId));
  }

  markLooted(chunkKey, entityId) {
    this._ensureChunk(chunkKey).looted.add(entityId);
  }

  isLooted(chunkKey, entityId) {
    const d = this.chunkDeltas.get(chunkKey);
    return !!(d && d.looted.has(entityId));
  }

  markFoeCleared(chunkKey, spawnId) {
    this._ensureChunk(chunkKey).clearedFoes.add(spawnId);
  }

  isFoeCleared(chunkKey, spawnId) {
    const d = this.chunkDeltas.get(chunkKey);
    return !!(d && d.clearedFoes.has(spawnId));
  }

  get discovered() { return this.discoveredLocations; }

  discover(locOrId) {
    const loc = typeof locOrId === 'string'
      ? (FRONTIER_LOCATIONS.find((l) => l.id === locOrId) || { id: locOrId, name: locOrId, desc: '' })
      : locOrId;
    return this.discoverLocation(loc);
  }

  addCamp(chunkKey, wx, wy, wz, kind = 'campfire') {
    return this.addCampfire(chunkKey, wx, wz, kind);
  }

  addCampfire(chunkKey, x, z, kind = 'campfire') {
    const d = this._ensureChunk(chunkKey);
    const id = `${kind}_${Math.round(x)}_${Math.round(z)}_${d.campfires.length}`;
    d.campfires.push({ id, x, z, wx: x, wz: z, kind });
    return id;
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
      campfires: d.campfires.map((c) => ({ id: c.id, wx: c.wx ?? c.x, wz: c.wz ?? c.z, kind: c.kind || 'campfire' })),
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
      title: `Discovered: ${loc.name}`,
      text: loc.desc,
    });
    if (this.journalEntries.length > 40) this.journalEntries.length = 40;
    return true;
  }

  getPersistedMutationCount() {
    let n = 0;
    for (const d of this.chunkDeltas.values()) {
      n += d.harvested.size + d.looted.size + d.clearedFoes.size + d.campfires.length;
    }
    return n;
  }

  serialize(extraState = {}) {
    const deltasObj = {};
    for (const [k, d] of this.chunkDeltas.entries()) {
      deltasObj[k] = {
        harvested: [...d.harvested],
        looted: [...d.looted],
        clearedFoes: [...d.clearedFoes],
        campfires: d.campfires,
      };
    }
    return {
      version: 1,
      savedAt: new Date().toISOString(),
      worldSeed: this.worldSeed,
      chunkDeltas: deltasObj,
      discoveredLocations: [...this.discoveredLocations],
      clearedDungeons: [...this.clearedDungeons],
      bountiesCompleted: [...this.bountiesCompleted],
      journalEntries: this.journalEntries,
      stats: {
        ...this.stats,
        chunksVisited: [...this.stats.chunksVisited],
      },
      ...extraState,
    };
  }

  deserialize(data) {
    if (!data || data.version !== 1) return false;
    this.reset();
    this.worldSeed = data.worldSeed || WORLD_SEED;
    if (data.chunkDeltas) {
      for (const [k, d] of Object.entries(data.chunkDeltas)) {
        this.chunkDeltas.set(k, {
          harvested: new Set(d.harvested || []),
          looted: new Set(d.looted || []),
          clearedFoes: new Set(d.clearedFoes || []),
          campfires: Array.isArray(d.campfires) ? d.campfires : [],
        });
      }
    }
    if (Array.isArray(data.discoveredLocations)) {
      this.discoveredLocations = new Set(data.discoveredLocations);
    }
    if (Array.isArray(data.clearedDungeons)) {
      this.clearedDungeons = new Set(data.clearedDungeons);
    }
    if (Array.isArray(data.bountiesCompleted)) {
      this.bountiesCompleted = new Set(data.bountiesCompleted);
    }
    if (Array.isArray(data.journalEntries)) {
      this.journalEntries = data.journalEntries;
    }
    if (data.stats) {
      this.stats = {
        ...this.stats,
        ...data.stats,
        chunksVisited: new Set(data.stats.chunksVisited || ['0,0']),
      };
    }
    return true;
  }

  saveToSlot(slotName, extraState) {
    try {
      const payload = JSON.stringify(this.serialize(extraState));
      localStorage.setItem(SAVE_PREFIX + slotName, payload);
      return { ok: true, bytes: payload.length };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  }

  loadFromSlot(slotName) {
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + slotName);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!this.deserialize(parsed)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  listSlots() {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(SAVE_PREFIX)) {
          const name = k.slice(SAVE_PREFIX.length);
          const parsed = JSON.parse(localStorage.getItem(k) || '{}');
          out.push({
            slot: name,
            savedAt: parsed.savedAt || '',
            location: parsed.locationName || 'Frontier',
            day: parsed.day || 1,
          });
        }
      }
    } catch {
      // Ignore storage access errors in private contexts
    }
    return out.sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''));
  }
}
