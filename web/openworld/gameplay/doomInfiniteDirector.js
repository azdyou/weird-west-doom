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
import { resolveMovementWithColliders, hasLineOfSight, segmentHitsSolidWall, findPathAStar, pointBlockedByColliders } from './navPathfinder.js';
import { ATTACK_DEFS, ARCHETYPE_DEFS, ENEMY_ARCHETYPE_MAP, rollCompatibleTrait, chooseEnemyAttack } from './enemyBehaviors.js';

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

// Unified 22-Class Real-Asset Bestiary (Exact PNG Aspect-Matched Proportions — Visual Inspection Fix #5!)
export const ENEMY_TYPES = {
  // --- DBP30: THE MAGNIFICENT FIVE (ALL 8 CLASSES — natural human scale & exact aspect ratios!) ---
  dbp_outlaw:      { name: 'Sunrise Outlaw (DBP30)',        source: 'DBP30',    hp: 65,  speed: 4.5, dmg: 8,  range: 26, gold: 12, w: 1.38, h: 2.12, ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_lead', gunClass: 'revolver' },
  dbp_deputy:      { name: 'Renegade Deputy (DBP30)',       source: 'DBP30',    hp: 80,  speed: 4.7, dmg: 10, range: 28, gold: 15, w: 1.40, h: 2.15, ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_shells', gunClass: 'shotgun' },
  dbp_gatling:     { name: 'Gatling Bandito (DBP30)',       source: 'DBP30',    hp: 115, speed: 3.9, dmg: 12, range: 30, gold: 22, w: 1.48, h: 2.22, ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_smg', gunClass: 'gatling', rareWeaponDrop: 'wep_smgs' },
  dbp_desperado:   { name: 'Chaco Desperado (DBP30)',       source: 'DBP30',    hp: 85,  speed: 5.1, dmg: 11, range: 24, gold: 16, w: 1.40, h: 2.15, ranged: true,  occult: false, faction: 'syndicate', loot: 'snake_oil', gunClass: 'revolver' },
  dbp_demon:       { name: 'Tempio Desert Demon (DBP30)',   source: 'DBP30',    hp: 110, speed: 5.4, dmg: 14, range: 16, gold: 20, w: 1.54, h: 2.26, ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_fuel' },
  dbp_cannonier:   { name: 'Rio Lobo Cannonier (DBP30)',    source: 'DBP30',    hp: 135, speed: 3.6, dmg: 16, range: 32, gold: 26, w: 2.10, h: 2.05, ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_grenades', gunClass: 'shotgun' },
  dbp_cursed:      { name: 'Cursed Gunslinger (DBP30)',     source: 'DBP30',    hp: 130, speed: 5.2, dmg: 14, range: 30, gold: 28, w: 1.02, h: 2.25, ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_silver', gunClass: 'rifle' },
  dbp_burt:        { name: 'Black Hand Burt (DBP30 Boss)',  source: 'DBP30',    hp: 360, speed: 4.1, dmg: 20, range: 36, gold: 90, w: 2.02, h: 2.85, ranged: true,  occult: false, faction: 'syndicate', loot: 'burt_badge', boss: true, gunClass: 'shotgun', bossRewardWeapon: 'wep_coachgun' },

  // --- A FISTFUL OF GZDOOM ENEMIES & HUNTABLE WILDLIFE ---
  fist_bandito:    { name: 'El Passo Bandito (Fistful)',    source: 'Fistful',  hp: 70,  speed: 4.6, dmg: 9,  range: 26, gold: 13, w: 1.42, h: 2.12, ranged: true,  occult: false, faction: 'syndicate', loot: 'whiskey', gunClass: 'revolver' },
  fist_rowdy:      { name: 'Tacos Rowdy (Fistful)',         source: 'Fistful',  hp: 75,  speed: 5.0, dmg: 9,  range: 24, gold: 14, w: 1.38, h: 2.12, ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_lead', gunClass: 'revolver' },
  fist_gunslinger: { name: 'Red Mesa Gunslinger (Fistful)', source: 'Fistful',  hp: 95,  speed: 5.1, dmg: 12, range: 30, gold: 19, w: 1.40, h: 2.16, ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_silver', gunClass: 'rifle', rareWeaponDrop: 'wep_winchester' },
  fist_zeke:       { name: 'Dynamite Zeke (Fistful)',       source: 'Fistful',  hp: 90,  speed: 4.5, dmg: 13, range: 26, gold: 18, w: 1.38, h: 2.15, ranged: true,  occult: false, faction: 'syndicate', loot: 'ammo_grenades', gunClass: 'revolver' },
  fist_wraith:     { name: 'Canyon Wraith (Fistful)',       source: 'Fistful',  hp: 105, speed: 5.4, dmg: 13, range: 22, gold: 22, w: 1.66, h: 2.12, ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_fuel' },
  fist_maulotaur:  { name: 'Iron Maulotaur (Fistful Boss)', source: 'Fistful',  hp: 340, speed: 4.4, dmg: 22, range: 28, gold: 85, w: 1.95, h: 3.02, ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_silver', boss: true, bossRewardWeapon: 'wep_basilissa' },
  fist_chicken:    { name: 'Frontier Prairie Hen (Hunt)',   source: 'Fistful',  hp: 18,  speed: 3.4, dmg: 0,  range: 0,  gold: 0,  w: 0.92, h: 0.74, ranged: false, occult: false, wildlife: true,  loot: 'raw_meat' },
  fist_rattler:    { name: 'Canyon Plague Rat (Fistful)',   source: 'Fistful',  hp: 26,  speed: 4.5, dmg: 6,  range: 2.35, gold: 4,  w: 0.62, h: 0.54, ranged: false, occult: false, wildlife: false, loot: 'raw_meat' },

  // --- REALM667 WEIRD WEST SUPERNATURAL HORRORS (Exact Aspect Ratios!) ---
  r667_ghoul:      { name: 'Alkali Ghoul (Realm667)',       source: 'Realm667', hp: 82,  speed: 5.5, dmg: 11, range: 3.2, gold: 15, w: 1.46, h: 2.12, ranged: false, occult: true,  faction: 'cult',      loot: 'ammo_salt' },
  r667_cultist:    { name: 'Hollow Sun Cultist (Realm667)', source: 'Realm667', hp: 90,  speed: 4.3, dmg: 12, range: 28,  gold: 18, w: 1.18, h: 2.22, ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_fuel', rareWeaponDrop: 'wep_staff' },
  r667_shadow:     { name: 'Mine Shadow Fiend (Realm667)',  source: 'Realm667', hp: 95,  speed: 5.7, dmg: 13, range: 22,  gold: 20, w: 1.48, h: 2.16, ranged: true,  occult: true,  faction: 'cult',      loot: 'silver_ore' },
  r667_priest:     { name: 'Undead Preacher (Realm667)',    source: 'Realm667', hp: 120, speed: 4.0, dmg: 15, range: 30,  gold: 24, w: 1.28, h: 2.22, ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_silver', rareWeaponDrop: 'wep_staff' },
  r667_incarnate:  { name: 'Death Incarnate (Realm667)',    source: 'Realm667', hp: 165, speed: 4.8, dmg: 18, range: 26,  gold: 36, w: 1.26, h: 2.46, ranged: true,  occult: true,  faction: 'cult',      loot: 'ammo_silver' },
  r667_hellhound:  { name: 'Brimstone Hound (Realm667)',    source: 'Realm667', hp: 70,  speed: 6.2, dmg: 10, range: 3.0, gold: 12, w: 0.64, h: 1.22, ranged: false, occult: true,  faction: 'cult',      loot: 'pelt' },

  // --- AUTHENTIC BLOOM (MONOLITH BLOOD + DOOM) HORRORS & ABYSSAL BOSS (Exact Source Aspect Ratios!) ---
  bloom_beast:     { name: 'Blood Beast Stalker (BLOOM)',    source: 'BLOOM', hp: 165, speed: 5.9, dmg: 19, range: 7.0,  gold: 42,  w: 1.50, h: 2.60, ranged: false, occult: true, faction: 'cult', loot: 'bloom_beast_fang' },
  bloom_phantasm:  { name: 'Scythe Phantasm (BLOOM)',        source: 'BLOOM', hp: 145, speed: 4.3, dmg: 16, range: 30,   gold: 46,  w: 1.88, h: 2.34, ranged: true,  occult: true, faction: 'cult', loot: 'ammo_silver' },
  bloom_gargoyle:  { name: 'Abyssal Stone Gargoyle (BLOOM)', source: 'BLOOM', hp: 135, speed: 5.2, dmg: 15, range: 28,   gold: 40,  w: 2.48, h: 1.72, ranged: true,  flying: true, occult: true, faction: 'cult', loot: 'ammo_silver' },
  bloom_tchernobog:{ name: 'Tchernobog, The Dark God (BLOOM)', source: 'BLOOM', hp: 460, speed: 3.6, dmg: 24, range: 36, gold: 160, w: 2.48, h: 4.05, ranged: true, occult: true, faction: 'cult', loot: 'tchernobog_sigil', boss: true, bossRewardWeapon: 'wep_drla_hells_reign' },
  // --- BLOOM HYBRID MONSTERS & ASHES 2063 WASTELAND RAIDERS ---
  bloom_reaper:    { name: 'Frontier Scythe Reaper (BLOOM)',   source: 'BLOOM',     hp: 155, speed: 5.0, dmg: 17, range: 26, gold: 48, w: 1.62, h: 2.34, ranged: true,  occult: true,  faction: 'cult',      loot: 'bloom_doctor_bag' },
  bloom_cacoyle:   { name: 'Horned Cacoyle (BLOOM Hybrid)',    source: 'BLOOM',     hp: 150, speed: 5.4, dmg: 16, range: 28, gold: 44, w: 2.25, h: 1.65, ranged: true,  flying: true, occult: true, faction: 'cult', loot: 'ammo_silver' },
  ashes_raider:    { name: 'Wasteland Marauder (Ashes 2063)',  source: 'Ashes2063', hp: 98,  speed: 4.9, dmg: 12, range: 28, gold: 24, w: 1.24, h: 2.18, ranged: true,  occult: false, faction: 'syndicate', loot: 'ashes_medkit', gunClass: 'revolver' },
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

export const FRONTIER_BOUNTIES = Object.freeze([
  {
    id: 'bounty_beast',
    title: 'Blood Beast of Weeping Cross',
    targetKind: 'bloom_beast',
    targetName: 'Blood Beast Stalker (BLOOM)',
    locName: 'Weeping Cross Catacombs',
    wx: -30, wz: 185,
    rewardGold: 180,
    rewardXp: 120,
    rewardItem: 'ammo_silver',
    rewardQty: 18,
    desc: 'A savage Blood Beast stalker prowling the fog-shrouded graveyard south of Dustwater. Bring down the beast and return to any town Bounty Board.',
    danger: 'HIGH · BLOOM',
  },
  {
    id: 'bounty_phantasm',
    title: 'The Scythe Phantasm of Tempio Diablo',
    targetKind: 'bloom_phantasm',
    targetName: 'Scythe Phantasm (BLOOM)',
    locName: 'Tempio Diablo Ruins',
    wx: 245, wz: 195,
    rewardGold: 240,
    rewardXp: 165,
    rewardItem: 'mod_silver',
    rewardQty: 1,
    desc: 'A hooded skeletal Phantasm swinging a cursed iron scythe has rallied Blood cultists and Gargoyles in the eastern badlands. Banish it.',
    danger: 'SEVERE · BLOOM',
  },
  {
    id: 'bounty_tchernobog',
    title: 'Tchernobog, The Dark God',
    targetKind: 'bloom_tchernobog',
    targetName: 'Tchernobog, The Dark God (BLOOM)',
    locName: 'Eschaton Monolith Ruins',
    wx: 325, wz: -255,
    rewardGold: 500,
    rewardXp: 320,
    rewardItem: 'wep_drla_hells_reign',
    rewardQty: 1,
    desc: 'The horned Dark God of the Cabal has manifested beside the Eschaton obelisks. Slay Tchernobog to claim the DRLA Hell\'s Reign Demonic Relic.',
    danger: 'EXTREME · BOSS',
  },
  {
    id: 'bounty_outlaw_chief',
    title: 'Sunrise Desperado Ring',
    targetKind: 'dbp_gatling',
    targetName: 'Gatling Bandito Chief',
    locName: 'Canyon Outpost Road',
    wx: 76, wz: -92,
    rewardGold: 145,
    rewardXp: 95,
    rewardItem: 'ammo_shells',
    rewardQty: 16,
    desc: 'An armed syndicate raider ambush along the northeast canyon pass. Clear the road for stagecoaches.',
    danger: 'MODERATE · OUTLAW',
  },
  {
    id: 'bounty_ashes_raider',
    title: 'Wasteland Tricorn Marauders (Ashes 2063)',
    targetKind: 'ashes_raider',
    targetName: 'Wasteland Marauder (Ashes 2063)',
    locName: 'Redrock Highway Camp',
    wx: -95, wz: -88,
    rewardGold: 165,
    rewardXp: 110,
    rewardItem: 'ashes_medkit',
    rewardQty: 2,
    desc: 'A band of dual-revolver Wasteland Marauders from the outer ash wastes is raiding prospectors west of Dustwater.',
    danger: 'HIGH · ASHES 2063',
  },
  {
    id: 'bounty_bloom_reaper',
    title: 'The Frontier Scythe Reaper (BLOOM Hybrid)',
    targetKind: 'bloom_reaper',
    targetName: 'Frontier Scythe Reaper (BLOOM)',
    locName: 'Weeping Cross Outskirts',
    wx: 42, wz: 156,
    rewardGold: 220,
    rewardXp: 155,
    rewardItem: 'bloom_doctor_bag',
    rewardQty: 2,
    desc: 'A cloaked BLOOM Hybrid Ghost-Reaper armed with a hellfire scythe and shoulder cannon haunts the southern graveyard trail.',
    danger: 'SEVERE · BLOOM HYBRID',
  },
]);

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
    this.bleedRate = 0;      // Hideous Destructor Bleeding Trauma (HP/sec until bandaged with [H]!)
    this.bandages = 4;       // Hideous Destructor Field Bandages carried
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
    this.corpseConfig = {
      retentionSeconds: 45.0,
      deathAnimDuration: 0.65,
      maxActiveCorpses: 16,
    };
    this.enemyProjectiles = []; // Live visible 3D enemy projectiles (deflectable by Corzo's Bullwhip!)
    this.groundWaves = [];      // Sequential creeping seismic hellfire fissures!
    this.traps = [];            // Live enemy-laid hex traps (`hex_trap` sprite!)
    this.damageIndicators = []; // Subtle directional damage edge arcs!
    this.attackAudioLog = [];   // Live telemetry proving exact per-attack SFX (rat_bite vs gun_enemy!)
    this.navDebug = { paths: [], wallBlocks: 0, losBlocks: 0, projWallHits: 0 };
    this.spawnedIds = new Set();
    this.damageFlash = 0;
    this.hitMarker = 0;
    this.lastEncounterMsg = '';
    this.bounties = {}; // { [id]: { status: 'available'|'active'|'completed'|'claimed', kills: 0 } }
    for (const b of FRONTIER_BOUNTIES) this.bounties[b.id] = { status: 'available', kills: 0 };
    this.activeBountyId = null;
    this.metrics = {
      aiTicked: 0,
      aiCulled: 0,
      projectilesDeflected: 0,
      corpsesCleaned: 0,
      corpsesDisappearedAfterDeath: 0,
      nightSpawns: 0,
      totalDynamicSpawns: 0,
      dangerRating: 0,
      lastSpawnReason: 'none',
      drlaDropsSpawned: 0,
      archetypesObserved: new Set(),
      attacksExecuted: {},
    };
  }

  applyPlayerDamage(dmg, srcX, srcZ, damageKind = 'gunfire', audio = null) {
    let rawAmt = Math.max(1, Math.round(dmg));
    // Wire DRLA & DOOM Infinite Armor & Boots damage mitigation directly into combat!
    if (this.equipmentRef && typeof this.equipmentRef.absorbArmorDamage === 'function') {
      const mKind = damageKind === 'bullet' ? 'gunfire' : damageKind;
      rawAmt = Math.max(1, Math.round(this.equipmentRef.absorbArmorDamage(rawAmt, mKind)));
    }
    const amount = rawAmt;
    // DOOM Infinite Survival Aegis Fatal-Hit Save (cheat-death once per 45s!)
    if (this.hp - amount <= 1 && this.equipmentRef?.trySurvivalSave?.()) {
      this.hp = Math.max(this.hp, 28);
      this.bleedRate = 0;
      this.lastEncounterMsg = 'SURVIVAL AEGIS TRIGGERED: Fatal blow deflected!';
      audio?.playEvent('ui.powerup');
      for (const e of this.enemies) {
        const d = Math.hypot(e.wx - (srcX ?? e.wx), e.wz - (srcZ ?? e.wz));
        if (d < 9.0) { e.staggerTimer = Math.max(e.staggerTimer || 0, 1.8); e.hurtFlash = 1; }
      }
      return;
    }
    this.hp = Math.max(1, this.hp - amount);
    // DOOM Infinite Retaliation Plate: taking a hit blasts nearby attackers with retaliatory shockwave!
    const retDmg = this.equipmentRef?.getRetaliationDamage?.() || 0;
    if (retDmg > 0 && typeof srcX === 'number' && typeof srcZ === 'number') {
      for (const e of this.enemies) {
        const d = Math.hypot(e.wx - srcX, e.wz - srcZ);
        if (d < 7.0 && e.hp > 0) {
          e.hp = Math.max(1, e.hp - retDmg);
          e.hurtFlash = 1.0;
          e.staggerTimer = Math.max(e.staggerTimer || 0, 0.75);
        }
      }
    }
    // Hideous Destructor Trauma: heavy ballistic/melee hits can open a bleeding wound (press [H] to bandage!)
    if (amount >= 10 && (damageKind === 'gunfire' || damageKind === 'melee')) {
      this.bleedRate = Math.min(3.0, (this.bleedRate || 0) + (amount >= 16 ? 1.1 : 0.55));
    }
    // Subtle directional edge indicator (NEVER a blind blanket red flash!)
    this.damageIndicators.push({
      srcX,
      srcZ,
      kind: damageKind,
      amount,
      timer: 1.15,
      maxTimer: 1.15,
    });
    if (this.damageIndicators.length > 8) this.damageIndicators.shift();
    // Distinct damage-type audio (melee / explosion / gunfire / occult)
    if (damageKind === 'melee') audio?.playAttackSfx('rat_bite', 0.48);
    else if (damageKind === 'explosion') audio?.playEvent('weapon.grenade.explode', { volumeMult: 0.72 });
    else audio?.playEvent('impact.flesh', { volumeMult: 0.78 });
  }

  // Hideous Destructor Field Bandaging ([H]): stanches bleeding trauma & restores HP!
  applyBandage(inv = null) {
    const hasMedkit = inv && typeof inv.has === 'function' && inv.has('ashes_medkit');
    const hasDocBag = inv && typeof inv.has === 'function' && inv.has('bloom_doctor_bag');
    if (this.bleedRate <= 0 && this.hp >= this.maxHp) {
      return { ok: false, msg: 'No wounds or bleeding to bandage.' };
    }
    if (hasDocBag) {
      inv.removeItem('bloom_doctor_bag', 1);
      this.bleedRate = 0;
      this.hp = Math.min(this.maxHp, this.hp + 55);
      return { ok: true, msg: 'BLOOM Doctor Bag applied — bleeding sealed (+55 HP)!' };
    }
    if (hasMedkit) {
      inv.removeItem('ashes_medkit', 1);
      this.bleedRate = 0;
      this.hp = Math.min(this.maxHp, this.hp + 42);
      return { ok: true, msg: 'Ashes 2063 Field Medkit applied — bleeding sealed (+42 HP)!' };
    }
    if (this.bandages > 0) {
      this.bandages--;
      this.bleedRate = 0;
      this.hp = Math.min(this.maxHp, this.hp + 24);
      return { ok: true, msg: `Field Bandage wrapped — bleeding sealed (+24 HP, ${this.bandages} left).` };
    }
    return { ok: false, msg: 'Out of bandages & medkits! Craft or scavenge Ashes Medkits.' };
  }

  _enrichEnemyArchetype(enemy, elite, locTier) {
    const map = ENEMY_ARCHETYPE_MAP[enemy.kind] || { archetype: enemy.ranged ? 'ranged_shooter' : 'aggressive_melee', attacks: [enemy.ranged ? 'revolver_shot' : 'claw_swipe'], clearance: 0.62 };
    const arch = ARCHETYPE_DEFS[map.archetype] || ARCHETYPE_DEFS.ranged_shooter;
    const trait = (elite && !enemy.boss && !enemy.wildlife) ? rollCompatibleTrait(arch.id, this.curseRank) : null;
    enemy.archetype = arch.id;
    enemy.archetypeLabel = arch.label;
    enemy.attacks = [...(map.attacks || arch.attacks)];
    enemy.clearance = map.clearance ?? arch.clearance ?? 0.62;
    enemy.preferredRange = arch.preferredRange ?? (enemy.ranged ? 14 : 2.2);
    enemy.retreatDist = arch.retreatDist || 0;
    enemy.strafeDir = Math.random() < 0.5 ? 1 : -1;
    enemy.strafeWeight = arch.strafe || 0.35;
    enemy.flyAltitude = arch.flyAltitude || 0;
    enemy.shieldActive = !!arch.hasShield;
    enemy.soundSensitive = !!arch.soundSensitive || trait?.id === 'warden';
    enemy.gazeTriggered = !!map.gazeTriggered;
    enemy.gazeEnraged = false;
    enemy.statusBurn = 0;
    enemy.statusCorrosive = 0;
    enemy.statusShock = 0;
    enemy.statusHex = 0;
    enemy.trait = trait;
    if (trait) {
      enemy.hp = Math.round(enemy.hp * (trait.hpMult || 1));
      enemy.maxHp = enemy.hp;
      enemy.speed *= (trait.speedMult || 1);
      enemy.dmg = Math.round(enemy.dmg * (trait.dmgMult || 1));
      if (trait.sizeMult) { enemy.w *= trait.sizeMult; enemy.h *= trait.sizeMult; }
      if (!enemy.name.includes('[')) enemy.name = `${trait.tag} ${enemy.name}`;
    }
    enemy.desperationUsed = false;
    enemy.undyingUsed = false;
    enemy.attackCds = {};
    enemy.windup = null; // { def, timer, maxTimer }
    enemy.recoveryTimer = 0;
    enemy.telegraphFlash = 0;
    enemy.navPath = [];
    enemy.navReplanTimer = Math.random() * 0.4;
    enemy.navBlocked = false;
    enemy.searchTimer = 0;
    enemy.lastHeardPos = null;
    if (enemy.flyAltitude > 0) enemy.wy += enemy.flyAltitude;
    this.metrics.archetypesObserved.add(arch.id);
    return enemy;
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
    if (r === 'tempio_diablo' || r === 'eschaton_monolith') return Math.random() < 0.45 ? 'bloom_phantasm' : (Math.random() < 0.5 ? 'bloom_gargoyle' : 'r667_cultist');
    if (r === 'black_hollow_mine' || r === 'chaco_canyon') return Math.random() < 0.35 ? 'bloom_beast' : (Math.random() < 0.5 ? 'r667_shadow' : 'r667_ghoul');
    if (r === 'weeping_cross') return Math.random() < 0.45 ? 'bloom_beast' : (Math.random() < 0.5 ? 'bloom_phantasm' : 'fist_wraith');

    const b = sp.biome || 'desert_mesa';
    if (b === 'occult_rift') {
      const pool = ['bloom_phantasm', 'bloom_beast', 'bloom_gargoyle', 'r667_cultist', 'r667_priest', 'dbp_cursed', 'r667_incarnate', 'fist_wraith'];
      return pool[Math.floor(Math.random() * pool.length)];
    }
    if (b === 'red_canyon' || b === 'sage_badlands') {
      const pool = ['dbp_desperado', 'dbp_gatling', 'fist_gunslinger', 'dbp_cannonier', 'fist_zeke'];
      return pool[Math.floor(Math.random() * pool.length)];
    }
    if (b === 'pine_timber') {
      const pool = ['bloom_beast', 'r667_hellhound', 'r667_ghoul', 'dbp_deputy', 'fist_bandito'];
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
        if (d > (e.bountyId ? 520 : BUDGETS.ENEMY_DESPAWN_RADIUS)) {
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
      const elite = !sp.wildlife && (sp.boss || sp.elite || spec.boss || Math.random() < eliteChance);
      const affix = (elite && !spec.boss && !sp.wildlife)
        ? CHAMPION_AFFIXES[Math.floor(Math.random() * CHAMPION_AFFIXES.length)]
        : null;
      const hpScale = (spec.wildlife ? 1.0 : tier.foeMult) * (sp.boss ? 1.35 : elite ? 1.35 : 1.0) * (affix?.hpMult || 1.0);
      this.enemies.push(this._enrichEnemyArchetype({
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
      }, elite, locTier));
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

    // Choose thematic nighttime / biome threat group (includes BLOOM Hybrids & Ashes 2063 Raiders!)
    const nightPools = {
      occult_rift:   ['bloom_reaper', 'bloom_cacoyle', 'r667_shadow', 'r667_priest', 'fist_wraith', 'dbp_demon'],
      pine_timber:   ['r667_hellhound', 'bloom_reaper', 'r667_ghoul', 'ashes_raider', 'r667_shadow'],
      red_canyon:    ['bloom_cacoyle', 'dbp_cursed', 'ashes_raider', 'dbp_desperado', 'fist_wraith'],
      desert_mesa:   ['ashes_raider', 'r667_ghoul', 'fist_bandito', 'r667_hellhound', 'dbp_outlaw'],
      sage_badlands: ['ashes_raider', 'dbp_deputy', 'bloom_reaper', 'r667_cultist', 'r667_hellhound'],
      river_valley:  ['r667_ghoul', 'bloom_reaper', 'fist_bandito', 'r667_hellhound'],
      alkali_flats:  ['bloom_cacoyle', 'r667_shadow', 'r667_cultist', 'dbp_cursed'],
    };
    const pool = isNight
      ? (nightPools[biome.id] || nightPools.desert_mesa)
      : ['dbp_outlaw', 'ashes_raider', 'fist_bandito', 'dbp_desperado', 'fist_rattler'];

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
      this.enemies.push(this._enrichEnemyArchetype({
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
      }, elite, isNight ? 'rare' : 'normal'));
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
  // DELIBERATE CORPSE RETENTION & DECAY (Master Development Prompt Section 9.5):
  //   1. Enemy dies -> AI, collision & attacks immediately disabled.
  //   2. Death settle animation plays cleanly (`deathAnimDuration: 0.65s`).
  //   3. Settled corpse REMAINS VISIBLE grounded on the battlefield for a
  //      deliberate retention window (`corpseConfig.retentionSeconds`, 45s default)
  //      instead of vanishing immediately after death!
  //   4. Cleanup/decay occurs only when retention expires or when active corpse
  //      count exceeds `corpseConfig.maxActiveCorpses` performance cap.
  //   5. Collectible loot spawns independently as a persistent `loot_satchel`
  //      world drop serialized cleanly across save/load.
  // ============================================================================
  updateCorpses(dt, playerPos, camFwdX, camFwdZ) {
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      if (c.questImportant) continue;
      c.age = (c.age || 0) + dt;
      if (c.state === 'dying') {
        c.deathAnimTimer = Math.max(0, (c.deathAnimTimer ?? this.corpseConfig.deathAnimDuration) - dt);
        if (c.deathAnimTimer <= 0) c.state = 'settled';
      } else {
        c.retentionTimer = (c.retentionTimer ?? this.corpseConfig.retentionSeconds) - dt;
        if (c.retentionTimer <= 0) {
          this.corpses.splice(i, 1);
          this.metrics.corpsesCleaned++;
          this.metrics.corpsesDisappearedAfterDeath++;
        }
      }
    }
    const maxCap = Math.max(1, this.corpseConfig.maxActiveCorpses || 16);
    while (this.corpses.length > maxCap) {
      const idx = this.corpses.findIndex((c) => !c.questImportant);
      if (idx < 0) break;
      this.corpses.splice(idx, 1);
      this.metrics.corpsesCleaned++;
    }
  }

  _executeEnemyAttack(e, def, playerPos, dist, hasLos, inTown, inDungeon, colliders, audio, opts) {
    if (!def) return;
    e.lastAttackId = def.id;
    e.atkPoseTimer = 0.34;
    e.recoveryTimer = def.recovery || 0.3;
    const cdMult = e.trait?.cdMult || 1.0;
    e.attackCds[def.id] = (def.cooldown || 1.6) * cdMult;
    this.metrics.attacksExecuted[def.id] = (this.metrics.attacksExecuted[def.id] || 0) + 1;

    // Distinct per-enemy weapon spatialized audio (NEVER one identical gunshot or dog_bark!)
    const spec = ENEMY_TYPES[e.kind] || {};
    let sfxKey = def.sfx || 'rat_bite';
    if (sfxKey === 'gun_enemy_revolver' && spec.gunClass) {
      sfxKey = `gun_enemy_${spec.gunClass}`;
    }
    this.attackAudioLog.push({ t: performance.now(), enemyKind: e.kind, attackId: def.id, sfx: sfxKey });
    if (this.attackAudioLog.length > 60) this.attackAudioLog.shift();
    audio?.playAttackSfx(sfxKey, def.kind === 'explode' ? 0.85 : 0.65, { x: e.wx, y: e.wy + 1.4, z: e.wz });

    const dxP = playerPos.x - e.wx;
    const dzP = playerPos.z - e.wz;
    const dNorm = Math.max(0.1, dist);
    const dmgVal = Math.round((def.damage || e.dmg) * (e.trait?.dmgMult || 1));

    if (def.kind === 'melee' || def.kind === 'shield_melee') {
      if (dist <= (def.range + 0.85) && !inTown && hasLos) {
        this.applyPlayerDamage(dmgVal, e.wx, e.wz, 'melee', audio);
        if (e.trait?.lifesteal) e.hp = Math.min(e.maxHp, e.hp + Math.round(dmgVal * e.trait.lifesteal));
      }
    } else if (def.kind === 'aoe_melee') {
      if (dist <= (def.aoeRadius || 4.8) && !inTown) {
        this.applyPlayerDamage(dmgVal, e.wx, e.wz, 'melee', audio);
      }
    } else if (def.kind === 'explode') {
      if (dist <= (def.aoeRadius || 6.2) && !inTown) {
        const falloff = Math.max(0.4, 1 - dist / ((def.aoeRadius || 6.2) * 1.15));
        this.applyPlayerDamage(Math.round(dmgVal * falloff), e.wx, e.wz, 'explosion', audio);
      }
      // Creeper-style TNT sapper blast consumes the sapper!
      e.hp = 0;
      e.selfDetonated = true;
    } else if (def.kind === 'cluster_bomb') {
      // Authentic DOOM Infinite Cluster Bomb lob -> detonates into radial di_expl_burst!
      if (!hasLos || inTown) return;
      const baseAng = Math.atan2(dzP, dxP);
      const pSpd = def.projSpeed || 17;
      this.enemyProjectiles.push({
        wx: e.wx, wy: e.wy + e.h * 0.68, wz: e.wz,
        vx: Math.cos(baseAng) * pSpd,
        vy: ((playerPos.y + 0.9 - (e.wy + e.h * 0.68)) / dNorm) * pSpd,
        vz: Math.sin(baseAng) * pSpd,
        dmg: dmgVal,
        occult: true,
        explosive: true,
        aoeRadius: def.aoeRadius || 4.8,
        reflected: false,
        ownerId: e.id,
        srcX: e.wx, srcZ: e.wz,
        damageKind: 'explosion',
        tex: 'di_cluster_bomb',
        w: 0.72, h: 0.72,
        life: 2.6,
      });
    } else if (def.kind === 'blitz_nova') {
      // Authentic DOOM Infinite AttackDesperation() Blitz — glowing burst + 5-orb radial hellfire fan!
      if (inTown) return;
      const count = def.projCount || 5;
      const spread = def.spread || 0.34;
      const baseAng = Math.atan2(dzP, dxP);
      const pSpd = def.projSpeed || 21;
      for (let k = 0; k < count; k++) {
        const off = (k - (count - 1) * 0.5) * spread;
        const ang = baseAng + off;
        this.enemyProjectiles.push({
          wx: e.wx, wy: e.wy + e.h * 0.60, wz: e.wz,
          vx: Math.cos(ang) * pSpd,
          vy: ((playerPos.y + 1.2 - (e.wy + e.h * 0.60)) / dNorm) * pSpd,
          vz: Math.sin(ang) * pSpd,
          dmg: dmgVal,
          occult: true,
          reflected: false,
          ownerId: e.id,
          srcX: e.wx, srcZ: e.wz,
          damageKind: 'occult',
          tex: 'di_imp_fireball',
          w: 0.65, h: 0.65,
          life: 2.8,
        });
      }
      e.speed *= 1.18; // Enraged blitz speed boost!
      if (opts?.spawnFx) opts.spawnFx('di_blitz_fx', e.wx, e.wy + 0.4, e.wz, 3.0, 3.0, 0.55);
    } else if (def.kind === 'ranged' || def.kind === 'volley' || def.kind === 'homing' || def.kind === 'spread_projectile' || def.kind === 'close_blast') {
      if (!hasLos || inTown) return;
      const count = (def.projCount || 1) + (e.trait?.extraProj || 0);
      const spread = def.spread || (count > 1 ? 0.14 : 0);
      const baseAng = Math.atan2(dzP, dxP);
      const pSpd = def.projSpeed || 28;
      const defaultTex = (def.damageKind === 'occult' || e.occult) ? 'di_imp_fireball' : 'bd_spark';
      for (let k = 0; k < count; k++) {
        const off = count > 1 ? (k - (count - 1) * 0.5) * spread : 0;
        const ang = baseAng + off;
        this.enemyProjectiles.push({
          wx: e.wx, wy: e.wy + e.h * 0.62, wz: e.wz,
          vx: Math.cos(ang) * pSpd,
          vy: ((playerPos.y + 1.3 - (e.wy + e.h * 0.62)) / dNorm) * pSpd,
          vz: Math.sin(ang) * pSpd,
          dmg: dmgVal,
          occult: def.kind === 'homing' || def.damageKind === 'occult' || e.occult,
          homing: def.kind === 'homing',
          reflected: false,
          ownerId: e.id,
          srcX: e.wx, srcZ: e.wz,
          damageKind: def.damageKind || 'gunfire',
          tex: def.projTex || defaultTex,
          w: def.damageKind === 'bullet' ? 0.38 : 0.62,
          h: def.damageKind === 'bullet' ? 0.38 : 0.62,
          life: 3.0,
        });
      }
    } else if (def.kind === 'burst_sequence') {
      // Staggered 4-round Outlaw Fan-the-Hammer burst (fires 1 now + queues remaining rapid follow-ups!)
      if (!hasLos || inTown) return;
      const baseAng = Math.atan2(dzP, dxP) + (Math.random() - 0.5) * (def.spread || 0.08);
      const pSpd = def.projSpeed || 31;
      this.enemyProjectiles.push({
        wx: e.wx, wy: e.wy + e.h * 0.62, wz: e.wz,
        vx: Math.cos(baseAng) * pSpd,
        vy: ((playerPos.y + 1.3 - (e.wy + e.h * 0.62)) / dNorm) * pSpd,
        vz: Math.sin(baseAng) * pSpd,
        dmg: dmgVal, occult: false, reflected: false, ownerId: e.id,
        srcX: e.wx, srcZ: e.wz, damageKind: 'bullet',
        tex: def.projTex || 'bd_spark', w: 0.36, h: 0.36, life: 2.5,
      });
      const rem = Math.max(0, (def.burstCount || 4) - 1);
      if (rem > 0) {
        e.pendingBurst = { remaining: rem, timer: def.burstInterval || 0.11, interval: def.burstInterval || 0.11, def, dmgVal };
      }
    } else if (def.kind === 'sniper_shot') {
      // High-velocity golden Deadeye Snipe — crisp tracer + huge whip-parry counter payoff!
      if (!hasLos || inTown) return;
      const baseAng = Math.atan2(dzP, dxP);
      const pSpd = def.projSpeed || 46;
      this.enemyProjectiles.push({
        wx: e.wx, wy: e.wy + e.h * 0.66, wz: e.wz,
        vx: Math.cos(baseAng) * pSpd,
        vy: ((playerPos.y + 1.32 - (e.wy + e.h * 0.66)) / dNorm) * pSpd,
        vz: Math.sin(baseAng) * pSpd,
        dmg: dmgVal, occult: false, reflected: false, sniper: true, ownerId: e.id,
        srcX: e.wx, srcZ: e.wz, damageKind: 'bullet',
        tex: 'bd_spark', w: 0.52, h: 0.52, life: 2.2,
      });
      if (opts?.spawnTracer) {
        opts.spawnTracer(e.wx, e.wy + e.h * 0.66, e.wz, playerPos.x, playerPos.y + 1.25, playerPos.z, [1.0, 0.85, 0.25], 0.18);
      }
    } else if (def.kind === 'lob_arc') {
      // Arcing gravity-driven spinning dynamite stick — UNPARRYABLE AoE blast!
      if (inTown) return;
      const flightT = clamp(dNorm / (def.projSpeed || 15.5), 0.45, 1.55);
      const grav = 16.5;
      const startY = e.wy + e.h * 0.72;
      const targetY = playerPos.y + 0.35;
      const vy = (targetY - startY + 0.5 * grav * flightT * flightT) / flightT;
      this.enemyProjectiles.push({
        wx: e.wx, wy: startY, wz: e.wz,
        vx: dxP / flightT,
        vy,
        vz: dzP / flightT,
        gravity: grav,
        dmg: dmgVal, occult: false, explosive: true, reflectable: false,
        aoeRadius: def.aoeRadius || 4.4,
        reflected: false, ownerId: e.id, srcX: e.wx, srcZ: e.wz,
        damageKind: 'explosion', tex: def.projTex || 'proj_grenade',
        w: 0.62, h: 0.62, life: flightT + 0.45,
      });
    } else if (def.kind === 'spiral_ring') {
      // Curving 6-orb Occult Hellfire Spiral (DOOM bullet-hell wave!)
      if (inTown) return;
      const count = def.projCount || 6;
      const baseAng = Math.atan2(dzP, dxP);
      const pSpd = def.projSpeed || 17;
      const curveDir = (Math.random() < 0.5 ? 1 : -1) * (def.curveRate || 0.72);
      for (let k = 0; k < count; k++) {
        const ang = baseAng + ((k - (count - 1) * 0.5) * 0.38);
        this.enemyProjectiles.push({
          wx: e.wx, wy: e.wy + e.h * 0.62, wz: e.wz,
          vx: Math.cos(ang) * pSpd,
          vy: ((playerPos.y + 1.2 - (e.wy + e.h * 0.62)) / dNorm) * pSpd * 0.65,
          vz: Math.sin(ang) * pSpd,
          curveRate: curveDir,
          dmg: dmgVal, occult: true, reflected: false, ownerId: e.id,
          srcX: e.wx, srcZ: e.wz, damageKind: 'occult',
          tex: def.projTex || 'di_nightmare_orb', w: 0.62, h: 0.62, life: 3.1,
        });
      }
    } else if (def.kind === 'ground_wave') {
      // Creeping Seismic Fissure — line of 4 sequential ground flame eruptions racing toward player!
      if (inTown) return;
      const dirX = dxP / dNorm, dirZ = dzP / dNorm;
      this.groundWaves.push({
        wx: e.wx + dirX * 2.4, wz: e.wz + dirZ * 2.4,
        dirX, dirZ,
        stepsLeft: def.waveSteps || 4,
        stepDist: 3.6,
        timer: 0.02,
        interval: 0.14,
        dmg: dmgVal,
        aoeRadius: def.aoeRadius || 3.0,
        srcX: e.wx, srcZ: e.wz,
        inDungeon,
      });
    } else if (def.kind === 'strafe_dash') {
      // Outlaw lateral dodge-dash + crisp counter-shot!
      const side = Math.random() < 0.5 ? 1 : -1;
      const sx = (-dzP / dNorm) * side;
      const sz = (dxP / dNorm) * side;
      const mv = resolveMovementWithColliders(e.wx, e.wz, e.wx + sx * (def.dashDist || 4.5), e.wz + sz * (def.dashDist || 4.5), e.clearance, colliders);
      e.wx = mv.x; e.wz = mv.z;
      if (!inDungeon) e.wy = sampleWorldHeight(e.wx, e.wz);
      if (hasLos && !inTown) {
        const ndx = playerPos.x - e.wx, ndz = playerPos.z - e.wz, nd = Math.max(0.1, Math.hypot(ndx, ndz));
        const pSpd = def.projSpeed || 30;
        this.enemyProjectiles.push({
          wx: e.wx, wy: e.wy + e.h * 0.62, wz: e.wz,
          vx: (ndx / nd) * pSpd,
          vy: ((playerPos.y + 1.28 - (e.wy + e.h * 0.62)) / nd) * pSpd,
          vz: (ndz / nd) * pSpd,
          dmg: dmgVal, occult: false, reflected: false, ownerId: e.id,
          srcX: e.wx, srcZ: e.wz, damageKind: 'bullet',
          tex: 'bd_spark', w: 0.40, h: 0.40, life: 2.6,
        });
      }
    } else if (def.kind === 'teleport_strike') {
      // Enderman-style blink to a VALID collider-free flank behind/beside the player!
      const baseAng = Math.atan2(dzP, dxP) + (Math.random() < 0.5 ? 1.9 : -1.9);
      for (let t = 0; t < 8; t++) {
        const a = baseAng + t * 0.45;
        const tx = playerPos.x + Math.cos(a) * 3.6;
        const tz = playerPos.z + Math.sin(a) * 3.6;
        if (!inDungeon && isInSafeTown(tx, tz)) continue;
        if (!pointBlockedByColliders(tx, tz, e.clearance, colliders)) {
          e.wx = tx;
          e.wz = tz;
          e.wy = inDungeon ? e.wy : sampleWorldHeight(tx, tz);
          if (!inTown) this.applyPlayerDamage(dmgVal, tx, tz, 'melee', audio);
          break;
        }
      }
    } else if (def.kind === 'support_heal') {
      // Heal most injured ally within 18m
      let best = null, bestRatio = 0.88;
      for (const ally of this.enemies) {
        if (ally === e || ally.hp <= 0) continue;
        const da = Math.hypot(ally.wx - e.wx, ally.wz - e.wz);
        if (da < 18 && ally.hp / ally.maxHp < bestRatio) {
          best = ally; bestRatio = ally.hp / ally.maxHp;
        }
      }
      if (best) {
        best.hp = Math.min(best.maxHp, best.hp + (def.healAmount || 26));
        best.hurtFlash = 0.6;
      }
    } else if (def.kind === 'summon') {
      // Summoner spawns up to 2 Canyon Plague Rats at valid ground spots!
      if (this.enemies.length < BUDGETS.MAX_ACTIVE_ENEMIES) {
        const ang = Math.random() * Math.PI * 2;
        const sx = e.wx + Math.cos(ang) * 2.8;
        const sz = e.wz + Math.sin(ang) * 2.8;
        if (!pointBlockedByColliders(sx, sz, 0.38, colliders)) {
          const spec = ENEMY_TYPES.fist_rattler;
          const sid = `sum_${Date.now()}_${Math.floor(Math.random() * 999)}`;
          this.enemies.push(this._enrichEnemyArchetype({
            id: sid, spawnId: sid, chunkKey: e.chunkKey, kind: 'fist_rattler',
            name: 'Summoned Canyon Rat', source: 'Fistful', tex: 'fist_rattler_w1',
            wx: sx, wy: inDungeon ? e.wy : sampleWorldHeight(sx, sz), wz: sz,
            w: spec.w, h: spec.h, hp: spec.hp, maxHp: spec.hp, speed: spec.speed,
            dmg: spec.dmg, range: spec.range, gold: 2, ranged: false, occult: false,
            wildlife: false, boss: false, faction: 'cult', loot: 'raw_meat',
            tier: 'normal', elite: false, summonedBy: e.id,
            atkTimer: 0.6, atkPoseTimer: 0, animTime: 0, hurtFlash: 0, alerted: true,
          }, false, 'normal'));
        }
      }
    } else if (def.kind === 'trap') {
      // Hex Trapper lays a visible armed iron hex trap on the ground!
      if (this.traps.length < 10) {
        const tx = e.wx + (dxP / dNorm) * 2.2;
        const tz = e.wz + (dzP / dNorm) * 2.2;
        this.traps.push({
          id: `trap_${Date.now()}_${Math.floor(Math.random() * 999)}`,
          wx: tx, wy: inDungeon ? e.wy : sampleWorldHeight(tx, tz), wz: tz,
          dmg: dmgVal, life: 24, ownerId: e.id, tex: 'hex_trap', w: 1.05, h: 0.62,
        });
      }
    } else if (def.kind === 'dive') {
      // Aerial Wraith swoops down cleanly towards player then climbs back up!
      const move = resolveMovementWithColliders(e.wx, e.wz, e.wx + (dxP / dNorm) * 6.5, e.wz + (dzP / dNorm) * 6.5, e.clearance, colliders);
      e.wx = move.x; e.wz = move.z;
      e.wy = (inDungeon ? playerPos.y : sampleWorldHeight(e.wx, e.wz)) + 1.2;
      if (Math.hypot(playerPos.x - e.wx, playerPos.z - e.wz) < 3.4 && !inTown) {
        this.applyPlayerDamage(dmgVal, e.wx, e.wz, 'melee', audio);
      }
    } else if (def.kind === 'charge' || def.kind === 'lunge') {
      // Sound-Hunting Stalker & Wendigo high-speed collision-checked lunge!
      const lDist = def.lungeDist || 5.8;
      const move = resolveMovementWithColliders(e.wx, e.wz, e.wx + (dxP / dNorm) * lDist, e.wz + (dzP / dNorm) * lDist, e.clearance, colliders);
      e.wx = move.x; e.wz = move.z;
      if (!inDungeon) e.wy = sampleWorldHeight(e.wx, e.wz);
      if (Math.hypot(playerPos.x - e.wx, playerPos.z - e.wz) < 3.4 && !inTown && hasLos) {
        this.applyPlayerDamage(dmgVal, e.wx, e.wz, 'melee', audio);
        if (e.trait?.lifesteal) e.hp = Math.min(e.maxHp, e.hp + Math.round(dmgVal * e.trait.lifesteal));
      }
    }
  }

  update(dt, playerPos, isSprinting, inDungeon, audio, opts = {}) {
    const timeScale = opts.timeScale ?? 1.0;
    const simDt = dt * timeScale;
    const stealthMult = opts.crouching ? 0.52 : 1.0;
    const hatTarget = opts.hatPos || null;
    const getCollidersAt = opts.getCollidersAt || null;

    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);
    this.hitMarker = Math.max(0, this.hitMarker - dt * 4.5);

    // Tick directional damage edge indicators!
    for (let i = this.damageIndicators.length - 1; i >= 0; i--) {
      this.damageIndicators[i].timer -= dt;
      if (this.damageIndicators[i].timer <= 0) this.damageIndicators.splice(i, 1);
    }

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

    // Update enemy-laid Hex Traps!
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const tr = this.traps[i];
      tr.life -= simDt;
      if (tr.life <= 0) { this.traps.splice(i, 1); continue; }
      if (!inTown && Math.hypot(playerPos.x - tr.wx, playerPos.z - tr.wz) < 1.35) {
        audio?.playAttackSfx('trap_snap', 0.7);
        this.applyPlayerDamage(tr.dmg, tr.wx, tr.wz, 'melee', audio);
        this.traps.splice(i, 1);
      }
    }

    // Budgeted AI Loop + Real A* Navigation + Solid Wall Collision + Separate LOS + 12 Archetypes!
    let ticked = 0, culled = 0;
    const detectBase = (this.hasArtifact('brimstone_lantern') ? 44 : 36) * stealthMult;
    this.navDebug.paths = [];

    for (let eIdx = this.enemies.length - 1; eIdx >= 0; eIdx--) {
      const e = this.enemies[eIdx];
      if (!e.archetype) this._enrichEnemyArchetype(e, e.elite, e.tier);

      e.hurtFlash = Math.max(0, e.hurtFlash - dt * 4);
      e.atkPoseTimer = Math.max(0, e.atkPoseTimer - simDt);
      e.recoveryTimer = Math.max(0, (e.recoveryTimer || 0) - simDt);
      e.staggerTimer = Math.max(0, (e.staggerTimer || 0) - simDt);
      if (e.staggerTimer > 0) {
        e.hurtFlash = Math.max(e.hurtFlash, 0.45);
        continue; // Staggered by ULTRAKILL whip parry — open to 1.75x counter follow-up!
      }
      if (e.duelHold) {
        // Guns of Eschaton Western Duel staredown — opponent faces player and holds fire until DRAW!
        e.telegraphFlash = Math.max(0, (e.telegraphFlash || 0) - dt);
        continue;
      }
      e.counterMult = 1.0;
      // Authentic DOOM Infinite MTRAIT_TREGEN passive regeneration
      if (e.trait?.regenRate && e.hp > 0 && e.hp < e.maxHp) {
        e.hp = Math.min(e.maxHp, e.hp + e.trait.regenRate * simDt);
      }
      // Authentic DOOM Infinite once-per-life AttackDesperation() when <= 25% HP!
      if (!e.desperationUsed && !e.wildlife && (e.boss || e.elite || e.trait?.desperation) && e.hp > 0 && e.hp <= e.maxHp * 0.25 && !e.windup) {
        e.desperationUsed = true;
        const dDef = ATTACK_DEFS.di_blitz_desperation;
        e.windup = { def: dDef, timer: dDef.windup, maxTimer: dDef.windup };
        audio?.playAttackSfx('di_blitz', 0.72);
      }
      for (const k of Object.keys(e.attackCds || {})) {
        if (e.attackCds[k] > 0) e.attackCds[k] = Math.max(0, e.attackCds[k] - simDt);
      }

      // Borderlands-Style Elemental Barrel Status Ticks (Burn / Corrosive / Shock / Hex)!
      if (e.statusBurn > 0) {
        e.statusBurn = Math.max(0, e.statusBurn - simDt);
        e.hp = Math.max(1, e.hp - 13 * simDt);
      }
      if (e.statusCorrosive > 0) {
        e.statusCorrosive = Math.max(0, e.statusCorrosive - simDt);
        e.shieldActive = false; // Acid melts enemy shields!
        e.hp = Math.max(1, e.hp - 9.5 * simDt);
      }
      if (e.statusShock > 0) {
        e.statusShock = Math.max(0, e.statusShock - simDt);
        e.staggerTimer = Math.max(e.staggerTimer || 0, 0.25); // Tesla arcs lock down target!
      }
      if (e.statusHex > 0) {
        e.statusHex = Math.max(0, e.statusHex - simDt); // +50% incoming dmg (Slag/Hex)!
      }

      const dxP = playerPos.x - e.wx;
      const dzP = playerPos.z - e.wz;
      const dist = Math.hypot(dxP, dzP);
      if (!inDungeon && dist > BUDGETS.AI_ACTIVE_RADIUS) { culled++; continue; }
      ticked++;

      const colliders = getCollidersAt ? getCollidersAt(e.wx, e.wz) : [];
      const los = hasLineOfSight(e.wx, e.wz, playerPos.x, playerPos.z, colliders, (e.wy || 0) + e.h * 0.55);
      if (!los && e.alerted) this.navDebug.losBlocks++;

      // Animate Walk-1 / Walk-2 / Attack frames smoothly!
      e.animTime += simDt * (e.kind === 'fist_rattler' ? 8.5 : 5.2);
      if (e.atkPoseTimer > 0 || e.windup) {
        e.tex = `${e.kind}_atk`;
      } else {
        e.tex = (Math.floor(e.animTime) % 2 === 0) ? `${e.kind}_w1` : `${e.kind}_w2`;
      }

      // Passive chickens wander/flee with solid wall collision
      if (e.wildlife && e.kind === 'fist_chicken') {
        const flee = dist < 10 ? -1 : 0.4;
        const ang = flee < 0 ? Math.atan2(dzP, dxP) + Math.PI : Math.sin(e.animTime * 0.2 + e.wx) * Math.PI;
        const mv = resolveMovementWithColliders(e.wx, e.wz, e.wx + Math.cos(ang) * e.speed * 0.55 * simDt, e.wz + Math.sin(ang) * e.speed * 0.55 * simDt, 0.35, colliders);
        e.wx = mv.x; e.wz = mv.z;
        if (!inDungeon) e.wy = sampleWorldHeight(e.wx, e.wz);
        continue;
      }

      // High Noon Drifter HAT THROW DISTRACTION (collision-checked!)
      if (hatTarget && Math.hypot(hatTarget.wx - e.wx, hatTarget.wz - e.wz) < 26) {
        const hdx = hatTarget.wx - e.wx, hdz = hatTarget.wz - e.wz, hd = Math.hypot(hdx, hdz);
        if (hd > 2.2) {
          const mv = resolveMovementWithColliders(e.wx, e.wz, e.wx + (hdx / hd) * e.speed * 0.72 * simDt, e.wz + (hdz / hd) * e.speed * 0.72 * simDt, e.clearance, colliders);
          e.wx = mv.x; e.wz = mv.z;
          if (!inDungeon) e.wy = sampleWorldHeight(e.wx, e.wz);
        }
        continue;
      }

      // Minecraft ENDERMAN-Style Gaze-Triggered Void Stalker (`bloom_reaper`, `r667_shadow`):
      // Remains eerily still unless you stare straight into its eyes (or hurt it / step right beside it)!
      if (e.gazeTriggered && !e.gazeEnraged) {
        const fx = opts.camFwdX || 0, fz = opts.camFwdZ || -1;
        const toEx = (e.wx - playerPos.x) / Math.max(0.01, dist);
        const toEz = (e.wz - playerPos.z) / Math.max(0.01, dist);
        const stareDot = toEx * fx + toEz * fz;
        if ((stareDot > 0.962 && dist < 34 && los) || dist < 4.5 || e.hp < e.maxHp) {
          e.gazeEnraged = true;
          e.alerted = true;
          e.hurtFlash = 0.85;
          audio?.playAttackSfx('occult_chant', 0.65);
          // Immediate void-blink flank!
          const blinkAng = Math.atan2(dzP, dxP) + (Math.random() < 0.5 ? 1.35 : -1.35);
          const bx = playerPos.x - Math.cos(blinkAng) * 6.5;
          const bz = playerPos.z - Math.sin(blinkAng) * 6.5;
          if (!inTown) {
            const mv = resolveMovementWithColliders(e.wx, e.wz, bx, bz, e.clearance, colliders);
            e.wx = mv.x; e.wz = mv.z;
            if (!inDungeon) e.wy = sampleWorldHeight(e.wx, e.wz);
          }
          this.metrics.gazeTriggers = (this.metrics.gazeTriggers || 0) + 1;
        } else {
          continue; // Stays hauntingly passive until looked at!
        }
      }

      // Detection: Visual LOS OR Sound-Hunting Stalker hearing gunfire/sprinting!
      const soundHearDist = e.soundSensitive ? (34 * (e.trait?.soundRadiusMult || 1.0)) : 20;
      const hearsPlayer = (this.noiseLevel > 22 || isSprinting) && dist < soundHearDist && !opts.crouching;
      if ((dist < detectBase && los) || hearsPlayer) {
        e.alerted = true;
        e.lastHeardPos = { x: playerPos.x, z: playerPos.z };
      }
      if (!e.alerted) continue;

      // Active Attack Windup (Telegraph -> Impact!)
      if (e.windup) {
        e.windup.timer -= simDt;
        e.telegraphFlash = 1.0 - Math.max(0, e.windup.timer / Math.max(0.05, e.windup.maxTimer));
        // Creeper/exploder cancels fuse if player escapes far outside blast zone
        if (e.windup.def.kind === 'explode' && dist > (e.windup.def.aoeRadius || 6.2) * 1.35) {
          e.windup = null;
          e.telegraphFlash = 0;
        } else if (e.windup.timer <= 0) {
          const finishedDef = e.windup.def;
          e.windup = null;
          e.telegraphFlash = 0;
          this._executeEnemyAttack(e, finishedDef, playerPos, dist, los, inTown, inDungeon, colliders, audio, opts);
          if (e.selfDetonated && opts.onSelfDetonate) opts.onSelfDetonate(eIdx);
        }
        continue;
      }
      e.telegraphFlash = Math.max(0, (e.telegraphFlash || 0) - dt * 4);

      if (e.recoveryTimer > 0) continue;

      // Real A* Navigation around solid buildings, walls & fences (per-agent clearance!)
      const goalX = los ? playerPos.x : (e.lastHeardPos?.x ?? playerPos.x);
      const goalZ = los ? playerPos.z : (e.lastHeardPos?.z ?? playerPos.z);
      e.navReplanTimer = (e.navReplanTimer ?? 0) - simDt;
      if (e.navReplanTimer <= 0 && e.flyAltitude <= 0) {
        e.navReplanTimer = 0.55 + Math.random() * 0.35;
        const pathRes = findPathAStar(e.wx, e.wz, goalX, goalZ, e.clearance, colliders, { cellSize: 2.0, maxExpansions: 220 });
        e.navPath = pathRes.path;
        e.navBlocked = !pathRes.ok;
      }
      if (e.navPath && e.navPath.length > 0 && this.navDebug.paths.length < 16) {
        this.navDebug.paths.push({ id: e.id, kind: e.kind, x: e.wx, z: e.wz, clearance: e.clearance, blocked: e.navBlocked, los, pts: e.navPath.slice(0, 8) });
      }

      // Compute movement velocity honoring preferred combat distance, strafing, retreat & path waypoints!
      let moveX = 0, moveZ = 0;
      if (e.flyAltitude > 0) {
        // Aerial Swooper orbits high above player!
        const orbAng = Math.atan2(e.wz - playerPos.z, e.wx - playerPos.x) + simDt * 1.1;
        const targetX = playerPos.x + Math.cos(orbAng) * 10.5;
        const targetZ = playerPos.z + Math.sin(orbAng) * 10.5;
        const adx = targetX - e.wx, adz = targetZ - e.wz, ad = Math.hypot(adx, adz) || 1;
        e.wx += (adx / ad) * e.speed * simDt;
        e.wz += (adz / ad) * e.speed * simDt;
        const desiredY = (inDungeon ? playerPos.y : sampleWorldHeight(e.wx, e.wz)) + e.flyAltitude;
        e.wy += (desiredY - e.wy) * Math.min(1, simDt * 2.2);
      } else {
        const pref = e.preferredRange || 2.2;
        if (e.retreatDist && dist < e.retreatDist && los) {
          // Ranged / Support / Summoner backs up to maintain tactical spacing
          moveX = -(dxP / Math.max(0.1, dist)) * e.speed * 0.78;
          moveZ = -(dzP / Math.max(0.1, dist)) * e.speed * 0.78;
        } else if (!los || dist > pref + 0.8) {
          // Follow A* path waypoint around buildings/obstacles!
          while (e.navPath && e.navPath.length > 1 && Math.hypot(e.navPath[0].x - e.wx, e.navPath[0].z - e.wz) < 1.2) {
            e.navPath.shift();
          }
          const wp = (e.navPath && e.navPath.length > 0) ? e.navPath[0] : (e.navBlocked ? null : { x: goalX, z: goalZ });
          if (wp) {
            const wdx = wp.x - e.wx, wdz = wp.z - e.wz, wd = Math.hypot(wdx, wdz);
            if (wd > 0.35) {
              moveX = (wdx / wd) * e.speed;
              moveZ = (wdz / wd) * e.speed;
            }
          }
        } else if (e.strafeWeight > 0.25 && los) {
          // Tactical flank / strafe around player!
          const sx = -(dzP / Math.max(0.1, dist)) * e.strafeDir;
          const sz = (dxP / Math.max(0.1, dist)) * e.strafeDir;
          moveX = sx * e.speed * e.strafeWeight;
          moveZ = sz * e.speed * e.strafeWeight;
        }

        if (Math.abs(moveX) > 0.01 || Math.abs(moveZ) > 0.01) {
          const tx = e.wx + moveX * simDt;
          const tz = e.wz + moveZ * simDt;
          if (inDungeon || !isInSafeTown(tx, tz)) {
            const mv = resolveMovementWithColliders(e.wx, e.wz, tx, tz, e.clearance, colliders);
            if (mv.blocked) {
              this.navDebug.wallBlocks++;
              e.strafeDir *= -1;
              e.navReplanTimer = 0; // Immediately replan around wall!
            }
            e.wx = mv.x;
            e.wz = mv.z;
            if (!inDungeon) e.wy = sampleWorldHeight(e.wx, e.wz);
          }
        }
      }

      // Tick queued staggered fan-fire burst rounds on gunslingers/outlaws!
      if (e.pendingBurst && e.hp > 0 && !e.staggerTimer) {
        e.pendingBurst.timer -= simDt;
        if (e.pendingBurst.timer <= 0) {
          const b = e.pendingBurst;
          b.remaining--;
          b.timer = b.interval;
          if (!inTown && los) {
            const bAng = Math.atan2(dzP, dxP) + (Math.random() - 0.5) * (b.def.spread || 0.09);
            const pSpd = b.def.projSpeed || 31;
            const dN = Math.max(0.1, dist);
            this.enemyProjectiles.push({
              wx: e.wx, wy: e.wy + e.h * 0.62, wz: e.wz,
              vx: Math.cos(bAng) * pSpd,
              vy: ((playerPos.y + 1.3 - (e.wy + e.h * 0.62)) / dN) * pSpd,
              vz: Math.sin(bAng) * pSpd,
              dmg: b.dmgVal, occult: false, reflected: false, ownerId: e.id,
              srcX: e.wx, srcZ: e.wz, damageKind: 'bullet',
              tex: b.def.projTex || 'bd_spark', w: 0.36, h: 0.36, life: 2.4,
            });
            e.atkPoseTimer = 0.20;
            audio?.playAttackSfx('gun_enemy_fan', 0.62, { x: e.wx, y: e.wy + 1.4, z: e.wz });
          }
          if (b.remaining <= 0) e.pendingBurst = null;
        }
      }

      // Context-aware Attack Selection & Telegraphed Windup Start!
      if (!inTown) {
        const alliesHurt = e.attacks.includes('ally_heal_chant') && this.enemies.some((a) => a !== e && a.hp < a.maxHp * 0.85 && Math.hypot(a.wx - e.wx, a.wz - e.wz) < 18);
        const summonsCount = e.attacks.includes('summon_vermin') ? this.enemies.filter((a) => a.summonedBy === e.id).length : 0;
        const chosen = chooseEnemyAttack(e, dist, los, alliesHurt, summonsCount);
        if (chosen) {
          // Ranged/melee checks MUST respect solid walls!
          const needsLos = chosen.kind === 'ranged' || chosen.kind === 'volley' || chosen.kind === 'homing' || chosen.kind === 'cluster_bomb'
            || chosen.kind === 'melee' || chosen.kind === 'shield_melee' || chosen.kind === 'spread_projectile'
            || chosen.kind === 'burst_sequence' || chosen.kind === 'sniper_shot' || chosen.kind === 'close_blast' || chosen.kind === 'strafe_dash';
          if (!needsLos || los) {
            e.windup = { def: chosen, timer: chosen.windup || 0.25, maxTimer: chosen.windup || 0.25 };
            if (chosen.windupSfx) audio?.playAttackSfx(chosen.windupSfx, 0.55, { x: e.wx, y: e.wy + 1.4, z: e.wz });
          }
        }
      }
    }

    // Update creeping Seismic Fissure Ground Waves!
    for (let i = this.groundWaves.length - 1; i >= 0; i--) {
      const gw = this.groundWaves[i];
      gw.timer -= simDt;
      if (gw.timer <= 0) {
        gw.timer = gw.interval;
        gw.stepsLeft--;
        const wy = gw.inDungeon ? 0 : sampleWorldHeight(gw.wx, gw.wz);
        if (opts?.spawnFx) {
          opts.spawnFx('fx_flame', gw.wx, wy + 0.1, gw.wz, 2.2, 2.4, 0.45);
          opts.spawnFx('di_expl_burst', gw.wx, wy + 0.2, gw.wz, 1.9, 1.9, 0.36);
        }
        audio?.playAttackSfx('trap_blast', 0.58, { x: gw.wx, y: wy + 0.5, z: gw.wz });
        const dp = Math.hypot(playerPos.x - gw.wx, playerPos.z - gw.wz);
        if (!inTown && dp <= (gw.aoeRadius || 3.0)) {
          this.applyPlayerDamage(gw.dmg, gw.srcX, gw.srcZ, 'explosion', audio);
        }
        gw.wx += gw.dirX * gw.stepDist;
        gw.wz += gw.dirZ * gw.stepDist;
        if (gw.stepsLeft <= 0) this.groundWaves.splice(i, 1);
      }
    }

    // Update live Enemy / Reflected Projectiles (NOW BLOCKED BY SOLID WALLS, WITH GRAVITY & CURVE PHYSICS!)
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const pr = this.enemyProjectiles[i];
      pr.life -= simDt;
      if (pr.gravity) {
        pr.vy -= pr.gravity * simDt;
      }
      if (pr.curveRate && !pr.reflected) {
        const ang = pr.curveRate * simDt;
        const c = Math.cos(ang), s = Math.sin(ang);
        const nvx = pr.vx * c - pr.vz * s;
        const nvz = pr.vx * s + pr.vz * c;
        pr.vx = nvx; pr.vz = nvz;
      }
      if (pr.homing && !pr.reflected) {
        const hdx = playerPos.x - pr.wx, hdz = playerPos.z - pr.wz, hd = Math.hypot(hdx, hdz) || 1;
        const spd = Math.hypot(pr.vx, pr.vz) || 18;
        pr.vx += ((hdx / hd) * spd - pr.vx) * Math.min(1, simDt * 1.9);
        pr.vz += ((hdz / hd) * spd - pr.vz) * Math.min(1, simDt * 1.9);
      }
      const nextX = pr.wx + pr.vx * simDt;
      const nextY = pr.wy + pr.vy * simDt;
      const nextZ = pr.wz + pr.vz * simDt;

      // Ground impact check for arcing dynamite / low projectiles!
      const groundH = inDungeon ? 0 : sampleWorldHeight(nextX, nextZ);
      const hitGround = pr.gravity && nextY <= groundH + 0.15;

      // Solid wall check — projectiles NEVER travel through solid buildings/walls!
      const pCols = getCollidersAt ? getCollidersAt(pr.wx, pr.wz) : [];
      if (hitGround || segmentHitsSolidWall(pr.wx, pr.wy, pr.wz, nextX, nextY, nextZ, pCols)) {
        if (!hitGround) this.navDebug.projWallHits++;
        if (pr.explosive) {
          audio?.playEvent('weapon.grenade.explode', { volumeMult: 0.78 });
          if (opts?.spawnFx) opts.spawnFx('di_expl_burst', nextX, Math.max(groundH + 0.1, nextY), nextZ, 3.0, 3.0, 0.50);
          const dp = Math.hypot(nextX - playerPos.x, nextZ - playerPos.z);
          if (!inTown && dp <= (pr.aoeRadius || 4.8)) {
            this.applyPlayerDamage(Math.round(pr.dmg * Math.max(0.35, 1 - dp / ((pr.aoeRadius || 4.8) * 1.2))), nextX, nextZ, 'explosion', audio);
          }
        }
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      pr.wx = nextX; pr.wy = nextY; pr.wz = nextZ;
      if (pr.life <= 0) {
        if (pr.explosive && opts?.spawnFx) opts.spawnFx('di_expl_burst', pr.wx, Math.max(0.2, pr.wy - 0.4), pr.wz, 2.6, 2.6, 0.45);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (!pr.reflected) {
        const dp = Math.hypot(pr.wx - playerPos.x, pr.wz - playerPos.z);
        if (dp < 1.25 && Math.abs(pr.wy - (playerPos.y + 1.3)) < 1.6) {
          if (pr.explosive) {
            audio?.playReal('di_trap_blast', 0.72);
            if (opts?.spawnFx) opts.spawnFx('di_expl_burst', pr.wx, pr.wy - 0.4, pr.wz, 2.8, 2.8, 0.48);
          }
          if (!inTown) {
            this.applyPlayerDamage(pr.dmg, pr.srcX ?? pr.wx, pr.srcZ ?? pr.wz, pr.damageKind || 'gunfire', audio);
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

  // Authentic High Noon Drifter Bullwhip + ULTRAKILL Timed Parry (-24°/0°/+24° wide arc!)
  // STRICT rules:
  //   - Reflectable projectiles (not explosive/unparryable cluster bombs) reverse at 2.6x dmg
  //   - Parryable melee/charge attacks currently in windup are interrupted with 40 stagger dmg,
  //     1.9s stagger + 1.75x counter follow-up window!
  //   - Unblockable / AoE attacks (`unblockable: true`, `isAoE: true`) CANNOT be parried!
  deflectNearbyProjectiles(playerPos, camFwdX, camFwdZ, audio, opts = {}) {
    let deflected = 0;
    let meleeParried = 0;
    let unparryableBlocked = 0;
    const flen = Math.hypot(camFwdX, camFwdZ) || 1;
    const fx = camFwdX / flen, fz = camFwdZ / flen;

    for (const pr of this.enemyProjectiles) {
      if (pr.reflected) continue;
      const dx = pr.wx - playerPos.x, dz = pr.wz - playerPos.z;
      const dist = Math.hypot(dx, dz);
      const dot = (dx * fx + dz * fz) / Math.max(0.01, dist);
      if (dist <= 11.8 && (dot > 0.24 || dist < 3.8)) {
        if (pr.explosive || pr.reflectable === false) {
          unparryableBlocked++;
          continue; // Unparryable explosive / AoE cluster cannot be reflected!
        }
        pr.reflected = true;
        pr.parryBoost = true;
        let rvx = fx, rvz = fz;
        if (typeof pr.srcX === 'number' && typeof pr.srcZ === 'number') {
          const sx = pr.srcX - pr.wx, sz = pr.srcZ - pr.wz;
          const sl = Math.hypot(sx, sz);
          if (sl > 1.0) { rvx = sx / sl; rvz = sz / sl; }
        }
        pr.vx = rvx * 52;
        pr.vz = rvz * 52;
        pr.vy = (pr.vy || 0) * 0.15 + 0.18;
        pr.dmg = Math.round((pr.dmg || 14) * 2.6);
        pr.life = 3.0;
        deflected++;
      }
    }

    // ULTRAKILL Melee / Charge Parry Evaluation (checks enemy attack parryability metadata!)
    for (const e of this.enemies) {
      const dx = e.wx - playerPos.x, dz = e.wz - playerPos.z;
      const dist = Math.hypot(dx, dz);
      const dot = (dx * fx + dz * fz) / Math.max(0.01, dist);
      if (dist < 6.4 && dot > 0.32 && e.windup?.def) {
        const wDef = e.windup.def;
        if (wDef.unblockable || (wDef.isAoE && !wDef.parryable)) {
          // Unparryable AoE slam / explosion CANNOT be cancelled or parried by whip!
          unparryableBlocked++;
          continue;
        }
        if (wDef.parryable || wDef.interruptible) {
          e.windup = null;
          e.telegraphFlash = 0;
          e.staggerTimer = 1.9;
          e.counterMult = 1.75; // Follow-up firearm shot deals +75% counter damage!
          e.recoveryTimer = Math.max(e.recoveryTimer || 0, 1.15);
          e.hp = Math.max(1, e.hp - 40);
          e.hurtFlash = 1.0;
          meleeParried++;
        }
      }
    }

    const totalParries = deflected + meleeParried;
    if (totalParries > 0) {
      this.metrics.projectilesDeflected += deflected;
      this.metrics.meleeParries = (this.metrics.meleeParries || 0) + meleeParried;
      this.hp = Math.min(this.maxHp, this.hp + 18);
      this.stamina = Math.min(this.maxStamina, this.stamina + 25);
    }
    return opts.detailed ? { deflected, meleeParried, unparryableBlocked, total: totalParries } : totalParries;
  }

  killEnemy(index, stateStore, rpg, spawnDropFn) {
    const e = this.enemies[index];
    if (!e) return null;
    this.enemies.splice(index, 1);

    // DELIBERATE CORPSE RETENTION & DECAY: grounded corpse stays visible for retentionSeconds (45s)
    // instead of vanishing immediately; independent loot_satchel drop stays persisted across save/load!
    const groundedWy = (e.chunkKey === 'dungeon') ? 0 : sampleWorldHeight(e.wx, e.wz);
    this.corpses.push({
      id: `corpse_${e.id}`,
      tex: `${e.kind}_dead`, wx: e.wx, wy: groundedWy, wz: e.wz,
      w: e.boss ? 2.6 : 1.65, h: e.boss ? 1.4 : 0.9,
      name: e.name,
      questImportant: false,
      state: 'dying',
      age: 0,
      deathAnimTimer: this.corpseConfig.deathAnimDuration,
      retentionTimer: this.corpseConfig.retentionSeconds,
    });
    const maxCap = Math.max(1, this.corpseConfig.maxActiveCorpses || 16);
    while (this.corpses.length > maxCap) {
      this.corpses.shift();
      this.metrics.corpsesCleaned++;
    }

    // DOOMablo 6-tier rarity loot roll + DOOM Infinite Soul Shards!
    const rarity = rollRarityTier(e.tier || (e.boss ? 'legendary' : 'normal'), this.curseRank);
    const goldMult = (this.hasArtifact('cursed_doubloon') ? 2 : 1) * rarity.goldMult;
    const baseGold = Number.isFinite(e.gold) ? e.gold : 15;
    const reward = Math.round(baseGold * goldMult);
    this.gold = (Number.isFinite(this.gold) ? this.gold : 0) + reward;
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

    if (e.kind === 'bloom_tchernobog') {
      if (rpg) rpg.adjustRep('marshals', 35);
      this.unlockedArtifacts.add('eschaton_shard');
    }

    // Track Frontier Bounty Board contract completion!
    for (const b of FRONTIER_BOUNTIES) {
      const st = this.bounties[b.id];
      if (!st || st.status === 'claimed') continue;
      if (e.bountyId === b.id || (st.status === 'active' && e.kind === b.targetKind)) {
        st.kills = (st.kills || 0) + 1;
        st.status = 'completed';
        this.lastEncounterMsg = `BOUNTY SLAIN: ${b.title}! Return to any Frontier Bounty Board to claim $${b.rewardGold}!`;
      }
    }

    // DRLA & DOOM Infinite Armor Kill-Hooks (Blood Shroud HP-on-kill, Flesh Carapace Armor-on-kill!)
    if (this.equipmentRef && !e.wildlife) {
      const arm = this.equipmentRef.getArmor();
      if (arm?.healOnKill) {
        this.hp = Math.min(this.maxHp, this.hp + arm.healOnKill);
      }
      if (typeof this.equipmentRef.onEnemyKilled === 'function') {
        this.equipmentRef.onEnemyKilled();
      }
    }

    // Classic collectible Frontier Money Bag drop (remains AFTER enemy body dissolves!)
    let drlaDrop = null;
    if (spawnDropFn) {
      const lootItem = e.loot || 'ammo_lead';
      const spr = 'gold_bag';
      const qty = (lootItem.startsWith('ammo_') ? 6 : 1) + rarity.bonusQty;
      spawnDropFn(e.wx, e.wy, e.wz, lootItem, qty, spr, rarity);

      // Authentic DoomRL Arsenal & DOOM Infinite World Loot Drops (Modpacks [P/B/A/T/S], Armors, Boots, Rare Meds & Weapons!)
      if (!e.wildlife) {
        const drlaChance = e.boss ? 1.0 : e.elite ? 1.0 : (0.38 + this.curseRank * 0.05);
        if (Math.random() < drlaChance) {
          const MOD_POOL = [
            { id: 'mod_power',   spr: 'drla_mod_power',   label: 'Power Modpack [P]',   tier: 'exotic' },
            { id: 'mod_bulk',    spr: 'drla_mod_bulk',    label: 'Bulk Modpack [B]',    tier: 'exotic' },
            { id: 'mod_agility', spr: 'drla_mod_agility', label: 'Agility Modpack [A]', tier: 'exotic' },
            { id: 'mod_tech',    spr: 'drla_mod_tech',    label: 'Tech Modpack [T]',    tier: 'exotic' },
            { id: 'mod_silver',  spr: 'drla_mod_exotic',  label: 'Silver Modpack [S]',  tier: 'unique' },
          ];
          const ARMOR_POOL = [
            { id: 'armor:prospector_rig',       spr: 'drla_armor_green', label: 'Silverton Prospector Rig (DRLA Armor)',     tier: 'rare' },
            { id: 'armor:ashes_scavenger_mail', spr: 'ashes_armor',      label: 'Ashes Wasteland Leather Mail (DRLA)',       tier: 'rare' },
            { id: 'armor:marshal_cuirass',      spr: 'drla_armor_blue',  label: 'Marshal Ironclad Cuirass (DRLA Armor)',     tier: 'exotic' },
            { id: 'armor:hd_tactical_cuirass',  spr: 'hd_tactical_vest', label: 'HD Tactical Iron Vest (DRLA Armor)',        tier: 'exotic' },
            { id: 'armor:drla_power_cuirass',   spr: 'drla_armor_green', label: 'DRLA Commando Power Armor (OFFENSIVE)',     tier: 'exotic' },
            { id: 'armor:di_retaliation_plate', spr: 'drla_armor_blue',  label: 'DOOM Infinite Retaliation Plate (OFFENSIVE)', tier: 'unique' },
            { id: 'armor:di_flesh_carapace',    spr: 'ashes_armor',      label: 'DOOM Infinite Flesh Carapace (DEMONIC)',    tier: 'exotic' },
            { id: 'armor:di_survival_aegis',    spr: 'hd_tactical_vest', label: 'DOOM Infinite Survival Aegis (RELIC)',      tier: 'unique' },
            { id: 'armor:blood_shroud',         spr: 'ashes_armor',      label: 'Hollow Sun Blood Shroud (DEMONIC)',         tier: 'exotic' },
            { id: 'armor:brimstone_duster',     spr: 'hd_tactical_vest', label: 'Brimstone Ward Duster (UNIQUE)',            tier: 'unique' },
          ];
          const BOOTS_POOL = [
            { id: 'boots:dustwalker_spurs', spr: 'drla_boots_tactical', label: 'Dustwalker Silver Spurs (DRLA Boots)', tier: 'exotic' },
            { id: 'boots:ironshod_greaves', spr: 'drla_boots_steel',    label: 'Ironshod Miner Greaves (DRLA Boots)',  tier: 'rare' },
            { id: 'boots:marshal_spurs',    spr: 'drla_boots_tactical', label: 'Marshal Steel-Toe Boots (DRLA Boots)', tier: 'exotic' },
            { id: 'boots:brimstone_treads', spr: 'drla_boots_steel',    label: 'Brimstone Ward Treads (UNIQUE)',       tier: 'unique' },
          ];
          const rRoll = Math.random();
          let pick = null;
          if (e.boss) {
            // Boss always drops a Silver/Exotic Modpack OR Unowned Armor/Boots alongside boss identity reward!
            pick = rRoll < 0.55 ? MOD_POOL[4] : ARMOR_POOL[Math.floor(Math.random() * ARMOR_POOL.length)];
          } else if (e.elite) {
            // Elites rotate across Modpacks (50%), DRLA Armors (28%), and DRLA Boots (22%)!
            if (rRoll < 0.50) pick = MOD_POOL[Math.floor(Math.random() * MOD_POOL.length)];
            else if (rRoll < 0.78) pick = ARMOR_POOL[Math.floor(Math.random() * ARMOR_POOL.length)];
            else pick = BOOTS_POOL[Math.floor(Math.random() * BOOTS_POOL.length)];
          } else {
            // Regular enemies drop Modpacks (62%), DRLA Boots/Armors (20%), or rare Meds/Ammo (18%)!
            if (rRoll < 0.62) pick = MOD_POOL[Math.floor(Math.random() * 4)];
            else if (rRoll < 0.74) pick = BOOTS_POOL[Math.floor(Math.random() * BOOTS_POOL.length)];
            else if (rRoll < 0.84) pick = ARMOR_POOL[Math.floor(Math.random() * 4)];
            else pick = { id: Math.random() < 0.5 ? 'ashes_medkit' : 'bloom_doctor_bag', spr: Math.random() < 0.5 ? 'ashes_medkit' : 'bloom_doctor_bag', label: 'Field Medical Kit', tier: 'rare' };
          }
          if (pick) {
            const ang = Math.random() * Math.PI * 2;
            const ox = e.wx + Math.cos(ang) * 1.15;
            const oz = e.wz + Math.sin(ang) * 1.15;
            const oy = (e.chunkKey === 'dungeon') ? e.wy : sampleWorldHeight(ox, oz);
            const dropRarity = pick.tier === 'unique'
              ? { id: 'unique', label: 'UNIQUE', color: '#ff8a2a', tint: [1.55, 0.92, 0.32] }
              : pick.tier === 'exotic'
              ? { id: 'exotic', label: 'EXOTIC', color: '#cc66ff', tint: [1.32, 0.75, 1.55] }
              : { id: 'rare',   label: 'RARE',   color: '#4ea8ff', tint: [0.75, 1.15, 1.55] };
            spawnDropFn(ox, oy, oz, pick.id, 1, pick.spr, dropRarity);
            drlaDrop = pick;
            this.metrics.drlaDropsSpawned = (this.metrics.drlaDropsSpawned || 0) + 1;
          }
        }
      }
    }

    return { name: e.name, gold: reward, boss: e.boss, wildlife: e.wildlife, loot: e.loot, rarity, drlaDrop };
  }

  acceptBounty(bountyId, playerPos) {
    const def = FRONTIER_BOUNTIES.find((b) => b.id === bountyId);
    if (!def) return { ok: false, msg: 'Unknown bounty.' };
    const st = this.bounties[bountyId] || { status: 'available', kills: 0 };
    if (st.status === 'claimed') return { ok: false, msg: 'Bounty already claimed.' };
    st.status = 'active';
    this.bounties[bountyId] = st;
    this.activeBountyId = bountyId;
    const already = this.enemies.find((e) => e.bountyId === bountyId || (e.kind === def.targetKind && Math.hypot(e.wx - def.wx, e.wz - def.wz) < 35));
    if (!already) {
      this.spawnBountyTarget(def, playerPos);
    }
    return { ok: true, def, msg: `Accepted Bounty: ${def.title} (${def.locName}) — $${def.rewardGold} reward!` };
  }

  spawnBountyTarget(def) {
    const spec = ENEMY_TYPES[def.targetKind] || ENEMY_TYPES.bloom_beast;
    const tx = def.wx;
    const tz = def.wz;
    const ty = sampleWorldHeight(tx, tz);
    const id = `bounty_${def.id}_${Date.now()}`;
    const foe = this._enrichEnemyArchetype({
      id, spawnId: id, chunkKey: 'bounty_contract',
      kind: def.targetKind,
      name: `[WANTED] ${def.targetName}`,
      source: spec.source,
      tex: `${def.targetKind}_w1`,
      wx: tx, wy: ty, wz: tz,
      w: spec.w, h: spec.h,
      hp: Math.round(spec.hp * 1.15), maxHp: Math.round(spec.hp * 1.15),
      speed: spec.speed, dmg: spec.dmg, range: spec.range,
      gold: spec.gold, ranged: spec.ranged, occult: spec.occult,
      wildlife: false, boss: !!spec.boss, faction: spec.faction,
      loot: spec.loot, bossRewardWeapon: spec.bossRewardWeapon || null,
      tier: spec.boss ? 'legendary' : 'rare', elite: true,
      bountyId: def.id,
      atkTimer: 0.9, atkPoseTimer: 0, hurtFlash: 0, animTime: 0,
      alerted: false, alertTimer: 0, lockedTarget: false,
      homeX: tx, homeZ: tz,
    }, spec.boss ? 'legendary' : 'rare');
    if (this.enemies.length >= BUDGETS.MAX_ACTIVE_ENEMIES) {
      const idx = this.enemies.findIndex((e) => !e.boss && !e.bountyId);
      if (idx >= 0) this.enemies.splice(idx, 1);
    }
    this.enemies.push(foe);
    return foe;
  }

  claimBounty(bountyId, inventory, rpg) {
    const def = FRONTIER_BOUNTIES.find((b) => b.id === bountyId);
    const st = this.bounties[bountyId];
    if (!def || !st || st.status !== 'completed') return { ok: false, msg: 'Target not yet defeated.' };
    st.status = 'claimed';
    if (this.activeBountyId === bountyId) this.activeBountyId = null;
    this.gold += def.rewardGold;
    this.addXp(def.rewardXp);
    if (inventory && def.rewardItem) {
      inventory.addItem(def.rewardItem, def.rewardQty || 1, false);
      if (def.rewardItem === 'wep_drla_hells_reign' && !inventory.has('wep_winchester')) {
        inventory.addItem('wep_winchester', 1, false);
      }
    }
    if (rpg) rpg.adjustRep('marshals', 15);
    return { ok: true, def, msg: `BOUNTY CLAIMED! +$${def.rewardGold}, +${def.rewardXp} XP!` };
  }

  getActiveBounty() {
    if (!this.activeBountyId) return null;
    const def = FRONTIER_BOUNTIES.find((b) => b.id === this.activeBountyId);
    const st = this.bounties[this.activeBountyId];
    return def ? { ...def, ...(st || {}) } : null;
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
      bounties: JSON.parse(JSON.stringify(this.bounties || {})),
      activeBountyId: this.activeBountyId || null,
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
    if (d.bounties) this.bounties = { ...this.bounties, ...d.bounties };
    this.activeBountyId = d.activeBountyId || null;
    this.curseRank = d.curseRank ?? 0;
    this.equippedModId = d.equippedModId || 'silver_barrel';
    if (Array.isArray(d.unlockedMods)) this.unlockedMods = new Set(d.unlockedMods);
    if (Array.isArray(d.equippedArtifacts)) this.equippedArtifacts = d.equippedArtifacts.slice(0, 2);
    if (Array.isArray(d.unlockedArtifacts)) this.unlockedArtifacts = new Set(d.unlockedArtifacts);
    this.recomputeStats();
  }
}
