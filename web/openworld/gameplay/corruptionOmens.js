// ============================================================================
// THE WEIRD WEST — Occult Omens & Regional Curses System
// Grounded in our full forensic audit of Corruption Cards v5.5 (`297` ZScript
// `CCard_*` classes across 18 card modules + generator/selector/observer).
//
// Design principles:
//   - Data-driven regional curses, encounter mutators, boss modifiers &
//     optional risk-reward altar pacts (NOT chaotic cartoon meme spam!).
//   - Strict compatibility matrix (`incompatibleWith`), biome tags, rarity
//     weights, safe-town guards (`safeZoneGuard: true`), readable player
//     warnings, and explicit mechanical counterplay for every Omen!
// ============================================================================

export const OMEN_DECK = Object.freeze([
  {
    id: 'omen_crimson_duelist',
    name: 'Omen of the Crimson Duelist',
    artSpr: 'ccard_04',
    category: 'encounter_mutator',
    weight: 10,
    tier: 1,
    biomes: ['desert_mesa', 'red_canyon', 'sage_badlands', 'prairie'],
    incompatibleWith: ['omen_silent_grave'],
    safeZoneGuard: true,
    warning: 'Crimson Duelist Omen active — enemy projectiles travel 18% faster, but Whip Parries reflect for 3.2x lethal damage!',
    counterplay: 'Time your Bullwhip Parry [F/RMB] on golden glints for devastating reflected kills.',
    mods: { enemyProjSpeedMult: 1.18, parryReflectBonus: 1.25, lootQualityBonus: 0.20 },
  },
  {
    id: 'omen_brimstone_revenge',
    name: 'Omen of Brimstone Cinders',
    artSpr: 'ccard_05',
    category: 'regional_curse',
    weight: 9,
    tier: 2,
    biomes: ['desert_mesa', 'red_canyon', 'occult_rift'],
    incompatibleWith: ['omen_ashen_shroud'],
    safeZoneGuard: true,
    warning: 'Brimstone Cinders Omen — slain occult elites burst into short-range embers after 0.9s; step back on death!',
    counterplay: 'Finish occult foes at mid-range or wear Brimstone Ward Duster/Treads.',
    mods: { deathEmberBurst: true, emberRadius: 3.4, emberDmg: 14, lootQualityBonus: 0.25 },
  },
  {
    id: 'omen_ashen_shroud',
    name: 'Omen of the Ashen Shroud',
    artSpr: 'ccard_01',
    category: 'regional_curse',
    weight: 8,
    tier: 1,
    biomes: ['pine_timber', 'occult_rift', 'swamp', 'highlands'],
    incompatibleWith: ['omen_brimstone_revenge'],
    safeZoneGuard: true,
    warning: 'Ashen Shroud Omen — thick mist shortens enemy sight range by 25%, granting stronger stealth & sneak arrows!',
    counterplay: 'Crouch [Ctrl] and ambush unaware foes with the Hunting Bow or close-range whip.',
    mods: { enemySightMult: 0.75, sneakDmgMult: 1.35, fogBoost: 0.22 },
  },
  {
    id: 'omen_iron_frenzy',
    name: 'Omen of Blackpowder Frenzy',
    artSpr: 'ccard_06',
    category: 'encounter_mutator',
    weight: 8,
    tier: 2,
    biomes: ['red_canyon', 'sage_badlands', 'desert_mesa'],
    incompatibleWith: ['omen_crimson_duelist'],
    safeZoneGuard: true,
    warning: 'Blackpowder Frenzy Omen — outlaws below 35% HP fire faster, but drop extra .45 Silver & Shells!',
    counterplay: 'Stagger wounded gunmen with a Whip Parry or finish them cleanly before frenzy triggers.',
    mods: { lowHpFrenzy: true, extraAmmoDrop: true, lootQualityBonus: 0.25 },
  },
  {
    id: 'omen_hollow_vigil',
    name: 'Omen of the Hollow Vigil',
    artSpr: 'ccard_02',
    category: 'boss_modifier',
    weight: 7,
    tier: 3,
    biomes: ['occult_rift', 'red_canyon', 'highlands'],
    incompatibleWith: ['omen_silent_grave'],
    safeZoneGuard: true,
    warning: 'Hollow Vigil Omen — Dungeon Guardians summon a brief spectral wraith escort at 50% HP, guaranteeing an extra Modpack drop!',
    counterplay: 'Load .45 Silver or Consecrated Salt [G] to burn through the escort before resuming boss pressure.',
    mods: { bossHalfHpEscort: true, guaranteedModpack: true, lootQualityBonus: 0.40 },
  },
  {
    id: 'omen_blood_tithe',
    name: 'Pact of the Blood Tithe',
    artSpr: 'ccard_15',
    category: 'risk_reward_boon',
    weight: 6,
    tier: 3,
    biomes: ['all'],
    incompatibleWith: [],
    safeZoneGuard: true,
    optionalPact: true,
    warning: 'Blood Tithe Pact — take +20% incoming damage outside safe towns, but all kills restore +8 HP and bosses drop +1 Relic/Modpack!',
    counterplay: 'Stay aggressive: lean on Whip Parries and Blood-Tithe healing to snowball fights.',
    mods: { playerDmgTakenMult: 1.20, healOnKill: 8, lootQualityBonus: 0.50 },
  },
  {
    id: 'omen_silent_grave',
    name: 'Omen of the Silent Grave',
    category: 'encounter_mutator',
    weight: 8,
    tier: 2,
    biomes: ['occult_rift', 'pine_timber', 'swamp'],
    incompatibleWith: ['omen_crimson_duelist', 'omen_hollow_vigil'],
    safeZoneGuard: true,
    warning: 'Silent Grave Omen — undead stalkers resist lead (-20%) unless struck with Silver, Salt, or Whip Parry counters!',
    counterplay: 'Cycle to .45 Silver or Salt rounds [G] or apply an Occult Silver Modpack [S].',
    mods: { occultLeadResist: 0.20, silverBonusMult: 1.35, lootQualityBonus: 0.25 },
  },
  {
    id: 'omen_quicksilver_step',
    name: 'Pact of Quicksilver Spurs',
    category: 'risk_reward_boon',
    weight: 7,
    tier: 2,
    biomes: ['all'],
    incompatibleWith: [],
    safeZoneGuard: true,
    optionalPact: true,
    warning: 'Quicksilver Spurs Pact — enemies sprint 15% faster, while your Combat Slide & sprint gain +18% velocity!',
    counterplay: 'Use open canyon lanes & Combat Slide [Shift+C] to out-flank rushing packs.',
    mods: { enemySpeedMult: 1.15, playerSpeedMult: 1.18, lootQualityBonus: 0.30 },
  },
]);

export class CorruptionOmenManager {
  constructor() {
    this.activeOmens = [];      // Active Omen objects (max 3 simultaneously)
    this.offeredChoices = [];   // Current optional Risk-Reward Shrine/Portal Omen choices (up to 3)
    this.suspendedInSafeZone = false;
    this.regionSeedHistory = new Map();
  }

  _isCompatible(candidate) {
    if (this.activeOmens.some((a) => a.id === candidate.id)) return false;
    for (const cur of this.activeOmens) {
      if (cur.incompatibleWith?.includes(candidate.id)) return false;
      if (candidate.incompatibleWith?.includes(cur.id)) return false;
    }
    return true;
  }

  _hash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return (h % 10000) / 10000;
  }

  // Deterministic regional Omen roll when entering a frontier region or dungeon!
  rollRegionalOmens(regionKey, biomeId = 'desert_mesa', curseRank = 0, maxCount = 2) {
    const pool = OMEN_DECK.filter((o) =>
      !o.optionalPact &&
      (o.biomes.includes('all') || o.biomes.includes(biomeId)) &&
      o.tier <= Math.max(1, Math.min(3, curseRank + 1)) &&
      this._isCompatible(o)
    );
    if (!pool.length) return [];
    const chosen = [];
    const avail = [...pool];
    const targetCount = Math.min(maxCount, avail.length, Math.max(1, curseRank));
    for (let k = 0; k < targetCount; k++) {
      let totalW = 0;
      for (const o of avail) totalW += o.weight;
      let roll = this._hash(`${regionKey}_${biomeId}_${k}`) * totalW;
      let idx = 0;
      for (let i = 0; i < avail.length; i++) {
        roll -= avail[i].weight;
        if (roll <= 0) { idx = i; break; }
      }
      const pick = avail.splice(idx, 1)[0];
      if (pick && chosen.every((c) => !c.incompatibleWith?.includes(pick.id) && !pick.incompatibleWith?.includes(c.id))) {
        chosen.push(pick);
      }
    }
    return chosen;
  }

  // Build 3 optional Risk-Reward choices for an Occult Shrine or Dungeon Altar (Corruption Cards choice UI!)
  generateAltarChoices(seedKey, biomeId = 'desert_mesa') {
    const pool = OMEN_DECK.filter((o) =>
      (o.biomes.includes('all') || o.biomes.includes(biomeId)) && this._isCompatible(o)
    );
    const sorted = [...pool].sort((a, b) => this._hash(`${seedKey}_${a.id}`) - this._hash(`${seedKey}_${b.id}`));
    this.offeredChoices = sorted.slice(0, 3);
    return this.offeredChoices;
  }

  activateOmen(omenId, toastFn = null) {
    const def = OMEN_DECK.find((o) => o.id === omenId);
    if (!def || !this._isCompatible(def)) return false;
    if (this.activeOmens.length >= 3) this.activeOmens.shift();
    this.activeOmens.push(def);
    this.offeredChoices = [];
    toastFn?.(`OCCULT OMEN: ${def.name} — ${def.warning}`);
    return true;
  }

  clearOmens() {
    this.activeOmens = [];
    this.offeredChoices = [];
  }

  // Safe-zone enforcement: Omens NEVER harm players inside safe frontier settlements!
  updateSafeZoneGuard(inSafeTown) {
    this.suspendedInSafeZone = !!inSafeTown;
  }

  getEffectiveModifiers() {
    const mods = {
      enemyProjSpeedMult: 1.0,
      enemySpeedMult: 1.0,
      enemySightMult: 1.0,
      playerSpeedMult: 1.0,
      playerDmgTakenMult: 1.0,
      parryReflectBonus: 1.0,
      sneakDmgMult: 1.0,
      silverBonusMult: 1.0,
      occultLeadResist: 0.0,
      healOnKill: 0,
      lootQualityBonus: 0.0,
      fogBoost: 0.0,
      deathEmberBurst: false,
      guaranteedModpack: false,
    };
    if (this.suspendedInSafeZone) return mods;
    for (const o of this.activeOmens) {
      const m = o.mods || {};
      if (m.enemyProjSpeedMult) mods.enemyProjSpeedMult *= m.enemyProjSpeedMult;
      if (m.enemySpeedMult) mods.enemySpeedMult *= m.enemySpeedMult;
      if (m.enemySightMult) mods.enemySightMult *= m.enemySightMult;
      if (m.playerSpeedMult) mods.playerSpeedMult *= m.playerSpeedMult;
      if (m.playerDmgTakenMult) mods.playerDmgTakenMult *= m.playerDmgTakenMult;
      if (m.parryReflectBonus) mods.parryReflectBonus *= m.parryReflectBonus;
      if (m.sneakDmgMult) mods.sneakDmgMult *= m.sneakDmgMult;
      if (m.silverBonusMult) mods.silverBonusMult *= m.silverBonusMult;
      if (m.occultLeadResist) mods.occultLeadResist = Math.max(mods.occultLeadResist, m.occultLeadResist);
      if (m.healOnKill) mods.healOnKill += m.healOnKill;
      if (m.lootQualityBonus) mods.lootQualityBonus += m.lootQualityBonus;
      if (m.fogBoost) mods.fogBoost += m.fogBoost;
      if (m.deathEmberBurst) mods.deathEmberBurst = true;
      if (m.guaranteedModpack) mods.guaranteedModpack = true;
    }
    return mods;
  }

  serialize() {
    return { activeIds: this.activeOmens.map((o) => o.id) };
  }

  deserialize(d) {
    if (!d || !Array.isArray(d.activeIds)) return;
    this.activeOmens = d.activeIds
      .map((id) => OMEN_DECK.find((o) => o.id === id))
      .filter(Boolean)
      .slice(0, 3);
  }
}
