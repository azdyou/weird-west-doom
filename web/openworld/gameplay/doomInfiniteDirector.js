// ============================================================================
// THE WEIRD WEST — Unified Enemy Ecosystem, DOOM Infinite Progression & Survival
// Fuses ALL real multi-frame animated enemies & wildlife from:
//   - DBP30: The Magnificent Five (MF_Outlaw, MF_RenegadeDeputy, MF_GatlingBandito,
//     MF_Desperado, MF_DesertDemon, MF_Cannonier, MF_CursedGunslinger, Black Hand Burt!)
//   - A Fistful of GZDoom (Bandito, Rowdy, Gunslinger, Zeke, Wraith, Maulotaur Boss,
//     plus huntable Frontier Chicken & Desert Rattlesnake!)
//   - Realm667 (Ghoul, Cultist, Shadow, Undead Priest, Death Incarnate, Hellhound)
// Preserves strict performance budgets (<=12 active foes, <=10 corpses, AI culled >85m),
// Weapon Modpacks, Occult Tradeoff Artifacts, Supernatural Pressure, Survivalism Hunger,
// Blood West Stealth detection, Hat-Throw distraction, and deflectable enemy projectiles!
// ============================================================================

import { clamp } from '../engine/math.js';
import { isInSafeTown, sampleWorldHeight, sampleBiome, sampleTerrainSlope, sampleRiverInfo } from '../world/worldGen.js';
import { WATER_LEVEL } from '../world/worldConfig.js';

export const BUDGETS = {
  MAX_ACTIVE_ENEMIES: 12,
  MAX_ENEMIES_PER_CHUNK: 2,
  MAX_CORPSES: 14,
  AI_ACTIVE_RADIUS: 85,
  ENEMY_DESPAWN_RADIUS: 145,
};

// DOOMablo 6-Tier Rarity Weights [600, 200, 80, 20, 7, 1] & Champion Affixes!
export const RARITY_TIERS = Object.freeze([
  { id: 'common',    name: 'Common',    weight: 600, color: '#dcdcdc', goldMult: 1.0, bonusQty: 0 },
  { id: 'uncommon',  name: 'Uncommon',  weight: 200, color: '#6ee06e', goldMult: 1.35, bonusQty: 1 },
  { id: 'rare',      name: 'Rare',      weight: 80,  color: '#5ab4ff', goldMult: 1.85, bonusQty: 2 },
  { id: 'epic',      name: 'Epic',      weight: 20,  color: '#c972ff', goldMult: 2.5,  bonusQty: 3 },
  { id: 'legendary', name: 'Legendary', weight: 7,   color: '#ffb838', goldMult: 3.5,  bonusQty: 5 },
  { id: 'mythic',    name: 'Mythic',    weight: 1,   color: '#ff4f6a', goldMult: 5.0,  bonusQty: 8 },
]);

export const CHAMPION_AFFIXES = Object.freeze([
  { id: 'anger',    name: 'Enraged',  speedMult: 1.28, dmgMult: 1.35, hpMult: 1.15, tag: '[ANGER]' },
  { id: 'drain',    name: 'Siphoning',speedMult: 1.05, dmgMult: 1.15, hpMult: 1.25, lifesteal: 0.35, tag: '[DRAIN]' },
  { id: 'thorns',   name: 'Barbed',   speedMult: 1.00, dmgMult: 1.10, hpMult: 1.30, thorns: 4, tag: '[THORNS]' },
  { id: 'venomous', name: 'Venomous', speedMult: 1.10, dmgMult: 1.20, hpMult: 1.15, pressureOnHit: 6, tag: '[VENOM]' },
  { id: 'horde',    name: 'Warband',  speedMult: 1.15, dmgMult: 1.10, hpMult: 1.10, tag: '[HORDE]' },
]);

export function rollRarityTier(locationTier = 'normal', curseRank = 0) {
  const boost = (locationTier === 'legendary' ? 2.8 : locationTier === 'rare' ? 1.65 : 1.0) * (1 + curseRank * 0.25);
  const weights = RARITY_TIERS.map((r, i) => (i === 0 ? Math.max(120, r.weight / boost) : r.weight * Math.pow(boost, i * 0.65)));
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < RARITY_TIERS.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return RARITY_TIERS[i];
  }
  return RARITY_TIERS[0];
}

// Unified 20-Class Real-Asset Bestiary (Walk1 / Walk2 / Attack / Death frames!)
export const ENEMY_TYPES = {
  // --- DBP30: THE MAGNIFICENT FIVE (ALL 8 CLASSES!) ---
  dbp_outlaw:      { name: 'Sunrise Outlaw (DBP30)',        source: 'DBP30',    hp: 65,  speed: 4.5, dmg: 8,  range: 26, gold: 12, w: 1.75, h: 2.3,  ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_lead' },
  dbp_deputy:      { name: 'Renegade Deputy (DBP30)',       source: 'DBP30',    hp: 80,  speed: 4.7, dmg: 10, range: 28, gold: 15, w: 1.75, h: 2.35, ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_shells' },
  dbp_gatling:     { name: 'Gatling Bandito (DBP30)',       source: 'DBP30',    hp: 115, speed: 3.9, dmg: 12, range: 30, gold: 22, w: 1.95, h: 2.45, ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_smg' },
  dbp_desperado:   { name: 'Chaco Desperado (DBP30)',       source: 'DBP30',    hp: 85,  speed: 5.1, dmg: 11, range: 24, gold: 16, w: 1.8,  h: 2.35, ranged: true,  occult: false, faction: 'syndicate', loot: 'snake_oil' },
  dbp_demon:       { name: 'Tempio Desert Demon (DBP30)',   source: 'DBP30',    hp: 110, speed: 5.4, dmg: 14, range: 16, gold: 20, w: 2.1,  h: 2.55, ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_fuel' },
  dbp_cannonier:   { name: 'Rio Lobo Cannonier (DBP30)',    source: 'DBP30',    hp: 135, speed: 3.6, dmg: 16, range: 32, gold: 26, w: 2.1,  h: 2.6,  ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_grenades' },
  dbp_cursed:      { name: 'Cursed Gunslinger (DBP30)',     source: 'DBP30',    hp: 130, speed: 5.2, dmg: 14, range: 30, gold: 28, w: 1.9,  h: 2.5,  ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_silver' },
  dbp_burt:        { name: 'Black Hand Burt (DBP30 Boss)',  source: 'DBP30',    hp: 360, speed: 4.1, dmg: 20, range: 36, gold: 90, w: 2.9,  h: 3.6,  ranged: true,  occult: false, faction: 'syndicate', loot: 'burt_badge', boss: true },

  // --- A FISTFUL OF GZDOOM ENEMIES & HUNTABLE WILDLIFE ---
  fist_bandito:    { name: 'El Passo Bandito (Fistful)',    source: 'Fistful',  hp: 70,  speed: 4.6, dmg: 9,  range: 26, gold: 13, w: 1.75, h: 2.35, ranged: true,  occult: false, faction: 'syndicate', loot: 'whiskey' },
  fist_rowdy:      { name: 'Tacos Rowdy (Fistful)',         source: 'Fistful',  hp: 75,  speed: 5.0, dmg: 9,  range: 24, gold: 14, w: 1.75, h: 2.35, ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_lead' },
  fist_gunslinger: { name: 'Red Mesa Gunslinger (Fistful)', source: 'Fistful',  hp: 95,  speed: 5.1, dmg: 12, range: 30, gold: 19, w: 1.8,  h: 2.4,  ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_silver' },
  fist_zeke:       { name: 'Dynamite Zeke (Fistful)',       source: 'Fistful',  hp: 90,  speed: 4.5, dmg: 13, range: 26, gold: 18, w: 1.8,  h: 2.4,  ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_grenades' },
  fist_wraith:     { name: 'Canyon Wraith (Fistful)',       source: 'Fistful',  hp: 105, speed: 5.4, dmg: 13, range: 22, gold: 22, w: 1.9,  h: 2.55, ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_fuel' },
  fist_maulotaur:  { name: 'Iron Maulotaur (Fistful Boss)', source: 'Fistful',  hp: 340, speed: 4.4, dmg: 22, range: 28, gold: 85, w: 3.0,  h: 3.7,  ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_silver', boss: true },
  fist_chicken:    { name: 'Frontier Prairie Hen (Hunt)',   source: 'Fistful',  hp: 18,  speed: 3.4, dmg: 0,  range: 0,  gold: 0,  w: 1.0,  h: 0.95, ranged: false, occult: false, wildlife: true,  loot: 'raw_meat' },
  fist_rattler:    { name: 'Desert Rattlesnake (Hunt)',     source: 'Fistful',  hp: 26,  speed: 3.8, dmg: 5,  range: 3,  gold: 0,  w: 1.15, h: 0.7,  ranged: false, occult: false, wildlife: true,  loot: 'pelt' },

  // --- REALM667 WEIRD WEST SUPERNATURAL HORRORS ---
  r667_ghoul:      { name: 'Alkali Ghoul (Realm667)',       source: 'Realm667', hp: 82,  speed: 5.5, dmg: 11, range: 3.2, gold: 15, w: 1.8,  h: 2.35, ranged: false, occult: true,  faction: 'cult',      loot: 'ammo_salt' },
  r667_cultist:    { name: 'Hollow Sun Cultist (Realm667)', source: 'Realm667', hp: 90,  speed: 4.3, dmg: 12, range: 28,  gold: 18, w: 1.8,  h: 2.45, ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_fuel' },
  r667_shadow:     { name: 'Mine Shadow Fiend (Realm667)',  source: 'Realm667', hp: 95,  speed: 5.7, dmg: 13, range: 22,  gold: 20, w: 1.85, h: 2.5,  ranged: true,  occult: true,  faction: 'cult',      loot: 'silver_ore' },
  r667_priest:     { name: 'Undead Preacher (Realm667)',    source: 'Realm667', hp: 120, speed: 4.0, dmg: 15, range: 30,  gold: 24, w: 1.9,  h: 2.55, ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_silver' },
  r667_incarnate:  { name: 'Death Incarnate (Realm667)',    source: 'Realm667', hp: 165, speed: 4.8, dmg: 18, range: 26,  gold: 36, w: 2.15, h: 2.8,  ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_silver' },
  r667_hellhound:  { name: 'Brimstone Hound (Realm667)',    source: 'Realm667', hp: 70,  speed: 6.2, dmg: 10, range: 3.0, gold: 12, w: 1.65, h: 1.45, ranged: false, occult: true,  faction: 'cult',      loot: 'pelt' },
};

export const WEAPON_MODS = [
  { id: 'silver_barrel',  name: 'Silver-Inlaid Barrel', buff: '+40% damage vs Occult & Undead foes',   tradeoff: 'Slightly heavier draw (+8% fire delay)',      cost: 0,  owned: true },
  { id: 'hair_trigger',   name: 'Hair-Trigger Sear',    buff: '+28% faster fire rate on all firearms', tradeoff: '+20% weapon spread / recoil',                 cost: 0,  owned: true },
  { id: 'brimstone_choke',name: 'Brimstone Choke',      buff: '-30% spread & ignites targets (+12)',   tradeoff: '-12% base range',                             cost: 55, owned: false },
  { id: 'deadeye_spring', name: 'Deadeye Mainspring',   buff: '+45% Quickdraw & Crit damage',          tradeoff: '+10% stamina drain during slides/Quickdraw',  cost: 65, owned: false },
  { id: 'witch_aperture', name: 'Witch-Sight Aperture', buff: '+35% Boomerang & Bow velocity/damage',  tradeoff: '+15% Supernatural Pressure when firing',      cost: 60, owned: false },
];

export const OCCULT_ARTIFACTS = [
  { id: 'pale_spur',         name: "Pale Rider's Spur",      rarity: 'Relic',     buff: '+26% movement speed & +40% stamina regen',     tradeoff: '-15 Maximum Health',                unlocked: true },
  { id: 'preacher_rosary',   name: "Preacher's Iron Rosary", rarity: 'Holy',      buff: '+35% damage vs Occult, Undead & Bosses',       tradeoff: '-12% fire rate',                    unlocked: true },
  { id: 'cursed_doubloon',   name: 'Cursed Spanish Doubloon',rarity: 'Cursed',    buff: '+100% Gold & loot value from foes & chests',   tradeoff: '+50% Supernatural Pressure buildup',unlocked: true },
  { id: 'brimstone_lantern', name: 'Brimstone Lantern',      rarity: 'Cursed',    buff: 'Reveals hidden shrines & ruins on World Map',  tradeoff: '+20% enemy detection radius',       unlocked: true },
  { id: 'eschaton_shard',    name: 'Eschaton Shard',         rarity: 'Legendary', buff: 'Every 3rd shot erupts with +60% shockwave',    tradeoff: 'Costs 2 HP per shockwave',          unlocked: false },
];

export const PRESSURE_TIERS = [
  { tier: 0, min: 0,  name: 'Calm Frontier',    foeMult: 1.0,  dmgMult: 1.0,  fogBoost: 0.0,  fogTint: [0.00, 0.00, 0.00] },
  { tier: 1, min: 25, name: 'Coyote Omen',      foeMult: 1.12, dmgMult: 1.08, fogBoost: 0.12, fogTint: [0.08, 0.04, 0.02] },
  { tier: 2, min: 50, name: 'Brimstone Surge',  foeMult: 1.25, dmgMult: 1.18, fogBoost: 0.25, fogTint: [0.16, 0.06, 0.04] },
  { tier: 3, min: 75, name: 'Blood Moon Curse', foeMult: 1.40, dmgMult: 1.30, fogBoost: 0.40, fogTint: [0.24, 0.06, 0.08] },
  { tier: 4, min: 92, name: 'Eschaton Eclipse', foeMult: 1.55, dmgMult: 1.42, fogBoost: 0.55, fogTint: [0.30, 0.05, 0.14] },
];

export class DoomInfiniteDirector {
  constructor() {
    this.reset();
  }

  reset() {
    this.hp = 100;
    this.maxHp = 100;
    this.stamina = 100;
    this.maxStamina = 100;
    this.hunger = 100;       // Survivalism Hunger meter (0..100)
    this.maxHunger = 100;
    this.gold = 95;
    this.xp = 0;
    this.level = 1;
    this.pressure = 0;
    this.soulShards = 0;       // DOOM Infinite Soul Currency!
    this.curseRank = 0;        // DOOM Infinite Escalating Curse Rank (0..5)!
    this.noiseLevel = 0;       // Player gunshot/sprint noise driving Night Encounter Director!
    this.nightSpawnTimer = 9.0;
    this.shotCounter = 0;

    this.equippedModId = 'silver_barrel';
    this.unlockedMods = new Set(WEAPON_MODS.filter((m) => m.owned).map((m) => m.id));
    this.equippedArtifacts = [];
    this.unlockedArtifacts = new Set(OCCULT_ARTIFACTS.filter((a) => a.unlocked).map((a) => a.id));

    this.enemies = [];
    this.corpses = [];
    this.enemyProjectiles = []; // Live visible 3D enemy projectiles (deflectable by Corzo's Bullwhip!)
    this.spawnedIds = new Set();
    this.damageFlash = 0;
    this.hitMarker = 0;
    this.lastEncounterMsg = '';
    this.metrics = {
      aiTicked: 0,
      aiCulled: 0,
      projectilesDeflected: 0,
      corpsesCleaned: 0,
      nightSpawns: 0,
      totalDynamicSpawns: 0,
      dangerRating: 0,
      lastSpawnReason: 'none',
    };
  }

  addNoise(amount) {
    this.noiseLevel = clamp((this.noiseLevel || 0) + amount, 0, 100);
  }

  getCurseRank() {
    return clamp(Math.floor(this.pressure / 20), 0, 5);
  }

  hasArtifact(id) { return this.equippedArtifacts.includes(id); }

  toggleArtifact(id) {
    if (!this.unlockedArtifacts.has(id)) return false;
    const idx = this.equippedArtifacts.indexOf(id);
    if (idx >= 0) this.equippedArtifacts.splice(idx, 1);
    else {
      if (this.equippedArtifacts.length >= 2) this.equippedArtifacts.shift();
      this.equippedArtifacts.push(id);
    }
    this.recomputeStats();
    return true;
  }

  equipOrBuyMod(id) {
    const mod = WEAPON_MODS.find((m) => m.id === id);
    if (!mod) return false;
    if (!this.unlockedMods.has(id)) {
      if (this.gold < mod.cost) return false;
      this.gold -= mod.cost;
      this.unlockedMods.add(id);
    }
    this.equippedModId = id;
    return true;
  }

  getEquippedMod() { return WEAPON_MODS.find((m) => m.id === this.equippedModId) || WEAPON_MODS[0]; }

  recomputeStats() {
    this.maxHp = 100 + (this.level - 1) * 10 - (this.hasArtifact('pale_spur') ? 15 : 0);
    this.hp = Math.min(this.hp, this.maxHp);
  }

  getMoveSpeedMult() {
    let m = this.hasArtifact('pale_spur') ? 1.26 : 1.0;
    if (this.hunger < 18) m *= 0.85;
    return m;
  }

  getPressureTier() {
    let cur = PRESSURE_TIERS[0];
    for (const t of PRESSURE_TIERS) if (this.pressure >= t.min) cur = t;
    return cur;
  }

  addPressure(amount) {
    const mult = this.hasArtifact('cursed_doubloon') ? 1.5 : 1.0;
    this.pressure = clamp(this.pressure + amount * mult, 0, 100);
  }

  addXp(amount) {
    this.xp += amount;
    while (this.xp >= this.level * 120) {
      this.xp -= this.level * 120;
      this.level++;
      this.recomputeStats();
      this.hp = this.maxHp;
    }
  }

  _pickEnemyKind(sp) {
    if (sp.forceKind && ENEMY_TYPES[sp.forceKind]) return sp.forceKind;
    const r = sp.region || '';
    if (r === 'corbucci_fort') return Math.random() < 0.5 ? 'dbp_gatling' : 'dbp_desperado';
    if (r === 'tacos_canyon') return Math.random() < 0.5 ? 'fist_rowdy' : 'fist_bandito';
    if (r === 'fort_cinder') return Math.random() < 0.5 ? 'fist_zeke' : 'dbp_cannonier';
    if (r === 'tempio_diablo' || r === 'eschaton_monolith') return Math.random() < 0.5 ? 'dbp_demon' : 'r667_cultist';
    if (r === 'black_hollow_mine' || r === 'chaco_canyon') return Math.random() < 0.5 ? 'r667_shadow' : 'r667_ghoul';
    if (r === 'weeping_cross') return Math.random() < 0.5 ? 'r667_priest' : 'fist_wraith';

    const b = sp.biome || 'desert_mesa';
    if (b === 'occult_rift') {
      const pool = ['r667_cultist', 'r667_priest', 'dbp_cursed', 'r667_incarnate', 'fist_wraith'];
      return pool[Math.floor(Math.random() * pool.length)];
    }
    if (b === 'red_canyon' || b === 'sage_badlands') {
      const pool = ['dbp_desperado', 'dbp_gatling', 'fist_gunslinger', 'dbp_cannonier', 'fist_zeke'];
      return pool[Math.floor(Math.random() * pool.length)];
    }
    if (b === 'pine_timber') {
      const pool = ['r667_hellhound', 'r667_ghoul', 'dbp_deputy', 'fist_bandito'];
      return pool[Math.floor(Math.random() * pool.length)];
    }
    const pool = ['dbp_outlaw', 'fist_bandito', 'dbp_deputy', 'fist_rowdy', 'dbp_desperado', 'r667_ghoul'];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  syncSpawnsFromChunks(chunks, playerPos, stateStore, inDungeon, dungeonSpawns = null) {
    // 1. Despawn enemies beyond budget radius (never despawn active dungeon foes)
    if (!inDungeon) {
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        const d = Math.hypot(e.wx - playerPos.x, e.wz - playerPos.z);
        if (d > BUDGETS.ENEMY_DESPAWN_RADIUS) {
          this.spawnedIds.delete(e.spawnId);
          this.enemies.splice(i, 1);
        }
      }
    }

    const candidates = [];
    if (inDungeon && dungeonSpawns) {
      for (const sp of dungeonSpawns) candidates.push({ sp, chunkKey: 'dungeon' });
    } else {
      for (const ch of chunks.values()) {
        for (const sp of ch.spawnPoints) candidates.push({ sp, chunkKey: ch.key });
      }
    }

    const tier = this.getPressureTier();
    for (const { sp, chunkKey } of candidates) {
      if (this.enemies.length >= BUDGETS.MAX_ACTIVE_ENEMIES) break;
      if (this.spawnedIds.has(sp.id)) continue;
      if (!inDungeon && stateStore && stateStore.isFoeCleared(chunkKey, sp.id)) continue;
      if (!inDungeon && !sp.wildlife && isInSafeTown(sp.wx, sp.wz)) continue;
      const dist = Math.hypot(sp.wx - playerPos.x, sp.wz - playerPos.z);
      if (!inDungeon && (dist > 115 || dist < 14)) continue;

      let inChunk = 0;
      for (const e of this.enemies) if (e.chunkKey === chunkKey) inChunk++;
      if (!inDungeon && inChunk >= BUDGETS.MAX_ENEMIES_PER_CHUNK) continue;

      const kind = this._pickEnemyKind(sp);
      const spec = ENEMY_TYPES[kind] || ENEMY_TYPES.dbp_outlaw;
      const locTier = sp.tier || 'normal';
      const eliteChance = locTier === 'legendary' ? 0.72 : locTier === 'rare' ? 0.42 : (tier.tier >= 2 ? 0.25 : 0.10);
      const elite = !sp.wildlife && (sp.boss || spec.boss || Math.random() < eliteChance);
      const affix = (elite && !spec.boss && !sp.wildlife)
        ? CHAMPION_AFFIXES[Math.floor(Math.random() * CHAMPION_AFFIXES.length)]
        : null;
      const hpScale = (spec.wildlife ? 1.0 : tier.foeMult) * (sp.boss ? 1.35 : elite ? 1.35 : 1.0) * (affix?.hpMult || 1.0);
      this.enemies.push({
        id: `e_${sp.id}`,
        spawnId: sp.id,
        chunkKey,
        kind,
        name: affix ? `${affix.tag} ${spec.name}` : spec.name,
        source: spec.source,
        tex: `${kind}_w1`,
        wx: sp.wx,
        wy: inDungeon ? sp.wy : sampleWorldHeight(sp.wx, sp.wz),
        wz: sp.wz,
        w: spec.w,
        h: spec.h,
        hp: Math.round(spec.hp * hpScale),
        maxHp: Math.round(spec.hp * hpScale),
        speed: spec.speed * (affix?.speedMult || 1.0),
        dmg: Math.round(spec.dmg * tier.dmgMult * (affix?.dmgMult || 1.0)),
        range: spec.range,
        gold: spec.gold,
        ranged: spec.ranged,
        occult: spec.occult,
        wildlife: !!spec.wildlife,
        boss: !!(sp.boss || spec.boss),
        faction: spec.faction || null,
        loot: spec.loot || 'ammo_lead',
        tier: locTier,
        affix,
        elite,
        atkTimer: 0.7 + Math.random() * 1.1,
        atkPoseTimer: 0,
        animTime: Math.random() * 6,
        hurtFlash: 0,
        alerted: false,
        lockedTarget: false,
      });
      this.spawnedIds.add(sp.id);
    }
  }

  // ============================================================================
  // NIGHTTIME & ENVIRONMENTAL DANGER ENCOUNTER DIRECTOR (Warm Ashes + DOOM Infinite!)
  // Evaluates: time-of-day, biome, safe-town distance, player noise, active population,
  // and Omen pressure — spawns varied valid out-of-FOV, ground-anchored wilderness threats!
  // ============================================================================
  updateEncounterDirector(dt, playerPos, camFwdX, camFwdZ, minuteOfDay, inDungeon, toastFn = null) {
    this.noiseLevel = Math.max(0, (this.noiseLevel || 0) - dt * 6.5);
    this.curseRank = this.getCurseRank();
    if (inDungeon) { this.metrics.dangerRating = 0.85; return null; }

    const inTown = !!isInSafeTown(playerPos.x, playerPos.z);
    const hour = (((minuteOfDay % 1440) + 1440) % 1440) / 60;
    const isNight = hour < 6.0 || hour >= 18.0;
    const isTwilight = !isNight && (hour < 7.0 || hour >= 17.0);
    const biome = sampleBiome(playerPos.x, playerPos.z);

    // Compute live environmental danger score (0..1)
    let danger = 0.08;
    if (isNight) danger += 0.50;
    else if (isTwilight) danger += 0.22;
    if (biome.id === 'occult_rift' || biome.id === 'red_canyon') danger += 0.18;
    danger += (this.pressure / 100) * 0.22;
    danger += (this.noiseLevel / 100) * 0.20;
    if (inTown) danger = 0.0;
    this.metrics.dangerRating = clamp(danger, 0, 1);

    if (inTown) return null;
    if (this.enemies.length >= BUDGETS.MAX_ACTIVE_ENEMIES - 1) return null;

    // Rate scales dramatically at night & under high noise/pressure!
    const rate = isNight ? (1.45 + (this.noiseLevel / 100) * 0.9 + this.curseRank * 0.22)
      : isTwilight ? 0.65
      : (this.noiseLevel > 45 ? 0.45 : 0.14);
    this.nightSpawnTimer -= dt * rate;
    if (this.nightSpawnTimer > 0) return null;

    // Reset staggered encounter cadence (15..28s nominal, faster at deep night / high noise)
    this.nightSpawnTimer = isNight ? (14 + Math.random() * 11) : (28 + Math.random() * 18);

    // Find a valid OUT-OF-FOV, ground-anchored spot 24..44m from player (NEVER in front of camera!)
    const fwdLen = Math.hypot(camFwdX, camFwdZ) || 1;
    const fx = camFwdX / fwdLen, fz = camFwdZ / fwdLen;
    let chosen = null;
    for (let attempt = 0; attempt < 24; attempt++) {
      // Bias spawn angle behind or on the player's flanks (dot < 0.28 -> outside camera view!)
      const ang = Math.random() * Math.PI * 2;
      const sx = Math.cos(ang), sz = Math.sin(ang);
      if (sx * fx + sz * fz > 0.28) continue;
      const dist = 24 + Math.random() * 20;
      const wx = playerPos.x + sx * dist;
      const wz = playerPos.z + sz * dist;
      if (isInSafeTown(wx, wz)) continue;
      if (sampleRiverInfo(wx, wz).isWater) continue;
      const wy = sampleWorldHeight(wx, wz);
      if (wy <= WATER_LEVEL + 0.6) continue;
      if (sampleTerrainSlope(wx, wz) > 0.24) continue;
      chosen = { wx, wy, wz };
      break;
    }
    if (!chosen) return null;

    // Choose thematic nighttime / biome threat group!
    const nightPools = {
      occult_rift:   ['r667_shadow', 'r667_priest', 'fist_wraith', 'dbp_demon'],
      pine_timber:   ['r667_hellhound', 'r667_ghoul', 'fist_bandito', 'r667_shadow'],
      red_canyon:    ['dbp_cursed', 'dbp_desperado', 'fist_wraith', 'fist_gunslinger'],
      desert_mesa:   ['r667_ghoul', 'fist_bandito', 'r667_hellhound', 'dbp_outlaw'],
      sage_badlands: ['dbp_deputy', 'fist_rowdy', 'r667_cultist', 'r667_hellhound'],
      river_valley:  ['r667_ghoul', 'fist_bandito', 'r667_hellhound'],
      alkali_flats:  ['r667_shadow', 'r667_cultist', 'dbp_cursed'],
    };
    const pool = isNight
      ? (nightPools[biome.id] || nightPools.desert_mesa)
      : ['dbp_outlaw', 'fist_bandito', 'dbp_desperado', 'fist_rattler'];

    const count = isNight && this.enemies.length <= BUDGETS.MAX_ACTIVE_ENEMIES - 2 ? (Math.random() < 0.55 ? 2 : 1) : 1;
    const tier = this.getPressureTier();
    let spawnedNames = [];

    for (let k = 0; k < count; k++) {
      const kind = pool[Math.floor(Math.random() * pool.length)];
      const spec = ENEMY_TYPES[kind] || ENEMY_TYPES.r667_ghoul;
      const ox = chosen.wx + (k === 0 ? 0 : (Math.random() - 0.5) * 6);
      const oz = chosen.wz + (k === 0 ? 0 : (Math.random() - 0.5) * 6);
      const oy = sampleWorldHeight(ox, oz);
      const elite = isNight && Math.random() < (0.18 + this.curseRank * 0.12);
      const affix = elite ? CHAMPION_AFFIXES[Math.floor(Math.random() * CHAMPION_AFFIXES.length)] : null;
      const id = `dyn_${Date.now()}_${Math.floor(Math.random() * 9999)}_${k}`;
      this.enemies.push({
        id,
        spawnId: id,
        chunkKey: 'dynamic_encounter',
        kind,
        name: affix ? `${affix.tag} ${spec.name}` : spec.name,
        source: spec.source,
        tex: `${kind}_w1`,
        wx: ox, wy: oy, wz: oz,
        w: spec.w, h: spec.h,
        hp: Math.round(spec.hp * tier.foeMult * (elite ? 1.3 : 1.0) * (affix?.hpMult || 1.0)),
        maxHp: Math.round(spec.hp * tier.foeMult * (elite ? 1.3 : 1.0) * (affix?.hpMult || 1.0)),
        speed: spec.speed * (affix?.speedMult || 1.0),
        dmg: Math.round(spec.dmg * tier.dmgMult * (affix?.dmgMult || 1.0)),
        range: spec.range,
        gold: spec.gold,
        ranged: spec.ranged,
        occult: spec.occult,
        wildlife: !!spec.wildlife,
        boss: false,
        faction: spec.faction || null,
        loot: spec.loot || 'ammo_silver',
        tier: isNight ? 'rare' : 'normal',
        affix,
        elite,
        dynamicEncounter: true,
        atkTimer: 0.9 + Math.random() * 0.8,
        atkPoseTimer: 0,
        animTime: Math.random() * 6,
        hurtFlash: 0,
        alerted: true, // Night stalkers actively hunt the player's scent/noise!
        lockedTarget: false,
      });
      spawnedNames.push(spec.name);
      this.metrics.totalDynamicSpawns++;
      if (isNight) this.metrics.nightSpawns++;
    }

    const reason = isNight ? `Night Stalkers (${biome.name})` : `Wilderness Ambush (${biome.name})`;
    this.metrics.lastSpawnReason = reason;
    this.lastEncounterMsg = isNight
      ? `NIGHTFALL DANGER: ${spawnedNames[0]} stalks the darkness behind you!`
      : `AMBUSH: ${spawnedNames[0]} spotted in ${biome.name}!`;
    toastFn?.(this.lastEncounterMsg);
    return { reason, count, names: spawnedNames };
  }

  // ============================================================================
  // HAKROS ENEMY CLEANER STAGGERED CORPSE CLEANUP!
  // Each corpse gets a 30..60s random timer + 3 visibility grace retries.
  // Never removes protected/boss/unlooted bodies or pops bodies while stared at!
  // ============================================================================
  updateCorpses(dt, playerPos, camFwdX, camFwdZ) {
    const fLen = Math.hypot(camFwdX, camFwdZ) || 1;
    const fx = camFwdX / fLen, fz = camFwdZ / fLen;

    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      if (c.protected || c.hasUnlootedDrop) continue;
      c.cleanTimer = (c.cleanTimer ?? (30 + Math.random() * 30)) - dt;
      if (c.cleanTimer > 0) continue;

      const dx = c.wx - playerPos.x;
      const dz = c.wz - playerPos.z;
      const dist = Math.hypot(dx, dz);
      const dot = dist > 0.1 ? (dx * fx + dz * fz) / dist : 1.0;
      const inSight = dot > 0.35 && dist < 70;

      if (!inSight || dist > 70) {
        this.corpses.splice(i, 1);
        this.metrics.corpsesCleaned++;
      } else if ((c.graceRetries ?? 3) > 0) {
        c.graceRetries = (c.graceRetries ?? 3) - 1;
        c.cleanTimer = 30 + Math.random() * 30; // Staggered 30..60s grace retry!
      } else {
        // After 3 retries, wait quietly until player looks away (never pop while watched!)
        c.cleanTimer = 4.0;
      }
    }
  }

  update(dt, playerPos, isSprinting, inDungeon, audio, opts = {}) {
    const timeScale = opts.timeScale ?? 1.0;
    const simDt = dt * timeScale;
    const stealthMult = opts.crouching ? 0.52 : 1.0;
    const hatTarget = opts.hatPos || null;

    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);
    this.hitMarker = Math.max(0, this.hitMarker - dt * 4.5);

    // Survivalism Gentle Hunger Drain (100 -> 0 over ~28 minutes of active riding)
    const inTown = !inDungeon && isInSafeTown(playerPos.x, playerPos.z);
    this.hunger = clamp(this.hunger - dt * (isSprinting ? 0.14 : 0.055), 0, this.maxHunger);

    // Stamina regen
    const regenRate = (this.hasArtifact('pale_spur') ? 26 : 19) * (this.hunger < 15 ? 0.6 : 1.0);
    if (isSprinting) this.stamina = Math.max(0, this.stamina - dt * 20);
    else this.stamina = Math.min(this.maxStamina, this.stamina + dt * regenRate);

    // Safe Frontier Towns calm Supernatural Pressure & gently mend wounds!
    if (inTown) {
      this.pressure = Math.max(0, this.pressure - dt * 8.0);
      this.hp = Math.min(this.maxHp, this.hp + dt * 2.8);
    }

    // Budgeted AI Loop + Multi-Frame Animation + Hat Distraction + Live Projectiles
    let ticked = 0, culled = 0;
    const detectBase = (this.hasArtifact('brimstone_lantern') ? 44 : 36) * stealthMult;

    for (const e of this.enemies) {
      e.hurtFlash = Math.max(0, e.hurtFlash - dt * 4);
      e.atkPoseTimer = Math.max(0, e.atkPoseTimer - simDt);

      const dxP = playerPos.x - e.wx;
      const dzP = playerPos.z - e.wz;
      const dist = Math.hypot(dxP, dzP);
      if (!inDungeon && dist > BUDGETS.AI_ACTIVE_RADIUS) { culled++; continue; }
      ticked++;

      // Animate Walk-1 / Walk-2 / Attack frames smoothly!
      e.animTime += simDt * 5.2;
      if (e.atkPoseTimer > 0) {
        e.tex = `${e.kind}_atk`;
      } else {
        e.tex = (Math.floor(e.animTime) % 2 === 0) ? `${e.kind}_w1` : `${e.kind}_w2`;
      }

      // Wildlife (Chickens wander / flee; Rattlesnakes strike only at close range!)
      if (e.wildlife) {
        if (e.kind === 'fist_chicken') {
          const flee = dist < 10 ? -1 : 0.4;
          const ang = flee < 0 ? Math.atan2(dzP, dxP) + Math.PI : Math.sin(e.animTime * 0.2 + e.wx) * Math.PI;
          e.wx += Math.cos(ang) * e.speed * 0.55 * simDt;
          e.wz += Math.sin(ang) * e.speed * 0.55 * simDt;
          if (!inDungeon) e.wy = sampleWorldHeight(e.wx, e.wz);
          continue;
        }
      }

      // High Noon Drifter HAT THROW DISTRACTION! Enemies within 26m turn & investigate Corzo's hat!
      if (hatTarget && Math.hypot(hatTarget.wx - e.wx, hatTarget.wz - e.wz) < 26) {
        const hdx = hatTarget.wx - e.wx;
        const hdz = hatTarget.wz - e.wz;
        const hd = Math.hypot(hdx, hdz);
        if (hd > 2.2) {
          e.wx += (hdx / hd) * e.speed * 0.72 * simDt;
          e.wz += (hdz / hd) * e.speed * 0.72 * simDt;
          if (!inDungeon) e.wy = sampleWorldHeight(e.wx, e.wz);
        }
        continue;
      }

      if (dist < detectBase) e.alerted = true;
      if (!e.alerted) continue;

      // Never walk into a safe Frontier town!
      const nx = e.wx + (dxP / Math.max(0.1, dist)) * e.speed * simDt;
      const nz = e.wz + (dzP / Math.max(0.1, dist)) * e.speed * simDt;
      const stopDist = e.ranged ? 13 : 2.5;
      if (dist > stopDist && (inDungeon || !isInSafeTown(nx, nz))) {
        e.wx = nx;
        e.wz = nz;
        if (!inDungeon) e.wy = sampleWorldHeight(e.wx, e.wz);
      }

      // Attack / Launch Deflectable Enemy Projectile!
      e.atkTimer -= simDt;
      if (e.atkTimer <= 0 && dist <= Math.max(3.2, e.range) && !inTown) {
        e.atkTimer = e.ranged ? (1.65 + Math.random() * 0.9) : (1.1 + Math.random() * 0.4);
        e.atkPoseTimer = 0.28;
        if (e.ranged && dist > 3.5) {
          // Spawn a real 3D moving projectile so Corzo's Bullwhip [1 / RMB] can physically swat it back!
          const pSpd = e.occult ? 24 : 30;
          this.enemyProjectiles.push({
            wx: e.wx, wy: e.wy + e.h * 0.62, wz: e.wz,
            vx: (dxP / dist) * pSpd, vy: ((playerPos.y + 1.3 - (e.wy + e.h * 0.62)) / dist) * pSpd, vz: (dzP / dist) * pSpd,
            dmg: e.dmg, occult: e.occult, reflected: false, ownerId: e.id,
            tex: e.occult ? 'fx_flame' : 'fx_expl_1', life: 3.0,
          });
          audio?.playGunshot('enemy');
        } else if (dist <= 3.5) {
          this.hp = Math.max(1, this.hp - e.dmg);
          this.damageFlash = 0.8;
          audio?.playReal('hnd_bullet_hit', 0.55);
        }
      }
    }

    // Update live Enemy / Reflected Projectiles
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const pr = this.enemyProjectiles[i];
      pr.life -= simDt;
      pr.wx += pr.vx * simDt;
      pr.wy += pr.vy * simDt;
      pr.wz += pr.vz * simDt;
      if (pr.life <= 0) { this.enemyProjectiles.splice(i, 1); continue; }

      if (!pr.reflected) {
        const dp = Math.hypot(pr.wx - playerPos.x, pr.wz - playerPos.z);
        if (dp < 1.25 && Math.abs(pr.wy - (playerPos.y + 1.3)) < 1.6) {
          if (!inTown) {
            this.hp = Math.max(1, this.hp - pr.dmg);
            this.damageFlash = 0.78;
            audio?.playReal('hnd_bullet_hit', 0.6);
          }
          this.enemyProjectiles.splice(i, 1);
        }
      } else {
        // Reflected projectile slams right back into enemies for 2.5× damage!
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (Math.hypot(pr.wx - e.wx, pr.wz - e.wz) < 1.9) {
            e.hp -= Math.round(pr.dmg * 2.5);
            e.hurtFlash = 1.0;
            this.hitMarker = 0.9;
            this.enemyProjectiles.splice(i, 1);
            break;
          }
        }
      }
    }

    this.metrics.aiTicked = ticked;
    this.metrics.aiCulled = culled;
  }

  // High Noon Drifter Bullwhip Projectile Deflection!
  deflectNearbyProjectiles(playerPos, camFwdX, camFwdZ, audio) {
    let deflected = 0;
    for (const pr of this.enemyProjectiles) {
      if (pr.reflected) continue;
      const dist = Math.hypot(pr.wx - playerPos.x, pr.wz - playerPos.z);
      if (dist <= 8.5) {
        pr.reflected = true;
        pr.parryBoost = true;
        pr.vx = camFwdX * 48; // ULTRAKILL 2.6x high-velocity reticle-directed deflection!
        pr.vz = camFwdZ * 48;
        pr.vy = (pr.vy || 0) * 0.2 + 0.35;
        pr.dmg = Math.round((pr.dmg || 14) * 2.5);
        pr.life = 2.8;
        deflected++;
      }
    }
    if (deflected > 0) {
      this.metrics.projectilesDeflected += deflected;
      this.hp = Math.min(this.maxHp, this.hp + 20); // ULTRAKILL heal-on-parry!
      audio?.playReal('hnd_whip_hit', 0.85);
    }
    return deflected;
  }

  killEnemy(index, stateStore, rpg, spawnDropFn) {
    const e = this.enemies[index];
    if (!e) return null;
    this.enemies.splice(index, 1);

    // Hakros Enemy Cleaner staggered corpse registration (30..60s timer, 3 retries, protects bosses!)
    this.corpses.push({
      id: `corpse_${e.id}`,
      tex: `${e.kind}_dead`, wx: e.wx, wy: e.wy, wz: e.wz,
      w: e.boss ? 2.8 : 1.75, h: e.boss ? 1.5 : 0.95,
      lootable: e.wildlife, lootItem: e.loot, name: e.name,
      protected: !!e.boss,
      hasUnlootedDrop: false,
      cleanTimer: 30 + Math.random() * 30,
      graceRetries: 3,
    });
    while (this.corpses.length > BUDGETS.MAX_CORPSES) {
      const idxRem = this.corpses.findIndex((c) => !c.protected);
      if (idxRem >= 0) this.corpses.splice(idxRem, 1);
      else break;
    }

    // DOOMablo 6-tier rarity loot roll + DOOM Infinite Soul Shards!
    const rarity = rollRarityTier(e.tier || (e.boss ? 'legendary' : 'normal'), this.curseRank);
    const goldMult = (this.hasArtifact('cursed_doubloon') ? 2 : 1) * rarity.goldMult;
    const reward = Math.round(e.gold * goldMult);
    this.gold += reward;
    if (!e.wildlife) this.soulShards += (e.boss ? 8 : e.elite ? 3 : 1);
    this.addXp(e.boss ? 140 : e.elite ? 55 : e.wildlife ? 15 : 28);
    if (!e.wildlife) this.addPressure(e.boss ? 12 : 4);
    if (stateStore) {
      stateStore.stats.foesDefeated++;
      if (e.chunkKey !== 'dungeon' && e.chunkKey !== 'dynamic_encounter') stateStore.markFoeCleared(e.chunkKey, e.spawnId);
    }

    // Kenshi Faction & World State Consequences!
    if (rpg) {
      if (e.wildlife) rpg.worldStates.wildlifeHunted++;
      if (e.faction === 'syndicate') { rpg.adjustRep('marshals', 3); rpg.adjustRep('syndicate', -4); }
      if (e.faction === 'cult') { rpg.adjustRep('miners', 3); rpg.adjustRep('cult', -5); }
      if (e.kind === 'dbp_burt') {
        rpg.worldStates.corbucciCleared = true;
        rpg.adjustRep('marshals', 25);
        this.unlockedArtifacts.add('eschaton_shard');
      }
      if (e.kind === 'fist_maulotaur') {
        rpg.adjustRep('marshals', 18);
      }
      if (e.boss && e.chunkKey === 'dungeon') {
        this.unlockedArtifacts.add('eschaton_shard');
      }
    }

    // Spawn real pickable 3D world loot drop scaled by DOOMablo Rarity Tier!
    if (spawnDropFn && e.loot) {
      const spr = e.loot === 'raw_meat' ? 'turkey_food' : e.loot === 'whiskey' ? 'whiskey_btl'
        : e.loot === 'snake_oil' ? 'snake_oil' : e.loot === 'burt_badge' ? 'gold_bag' : 'gold_bag';
      const qty = (e.loot.startsWith('ammo_') ? 6 : 1) + rarity.bonusQty;
      spawnDropFn(e.wx, e.wy, e.wz, e.loot, qty, spr, rarity);
    }

    return { name: e.name, gold: reward, boss: e.boss, wildlife: e.wildlife, loot: e.loot, rarity };
  }

  serialize() {
    return {
      hp: this.hp, maxHp: this.maxHp, stamina: this.stamina, hunger: this.hunger,
      gold: this.gold, xp: this.xp, level: this.level, pressure: this.pressure,
      soulShards: this.soulShards, curseRank: this.curseRank,
      equippedModId: this.equippedModId,
      unlockedMods: [...this.unlockedMods],
      equippedArtifacts: [...this.equippedArtifacts],
      unlockedArtifacts: [...this.unlockedArtifacts],
    };
  }

  deserialize(d) {
    if (!d) return;
    this.hp = d.hp ?? 100;
    this.maxHp = d.maxHp ?? 100;
    this.stamina = d.stamina ?? 100;
    this.hunger = d.hunger ?? 100;
    this.gold = d.gold ?? 95;
    this.xp = d.xp ?? 0;
    this.level = d.level ?? 1;
    this.pressure = d.pressure ?? 0;
    this.soulShards = d.soulShards ?? 0;
    this.curseRank = d.curseRank ?? 0;
    this.equippedModId = d.equippedModId || 'silver_barrel';
    if (Array.isArray(d.unlockedMods)) this.unlockedMods = new Set(d.unlockedMods);
    if (Array.isArray(d.equippedArtifacts)) this.equippedArtifacts = d.equippedArtifacts.slice(0, 2);
    if (Array.isArray(d.unlockedArtifacts)) this.unlockedArtifacts = new Set(d.unlockedArtifacts);
    this.recomputeStats();
  }
}
