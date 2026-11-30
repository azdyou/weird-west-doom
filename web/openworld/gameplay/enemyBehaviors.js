// ============================================================================
// THE WEIRD WEST — Per-Attack Definitions, 12 Distinct Enemy Archetypes &
// DOOM Infinite Weighted Trait Modifiers (Minecraft Behavior + DOOM Infinite!)
// Every attack explicitly defines its own animation, range, windup, cooldown,
// recovery, sound effect, damage kind & counterplay — NEVER generic gunshots!
// ============================================================================

export const ATTACK_DEFS = Object.freeze({
  rat_bite: {
    id: 'rat_bite', kind: 'melee', anim: 'atk', damageKind: 'melee',
    damage: 6, range: 2.35, windup: 0.22, cooldown: 1.05, recovery: 0.30,
    sfx: 'rat_bite', counterplay: 'Sidestep or swing whip during lunge',
    parryable: true, reflectable: false, interruptible: true, unblockable: false, isAoE: false, isContact: true, parryFlash: 'yellow',
  },
  claw_swipe: {
    id: 'claw_swipe', kind: 'melee', anim: 'atk', damageKind: 'melee',
    damage: 11, range: 2.75, windup: 0.30, cooldown: 1.15, recovery: 0.32,
    sfx: 'melee_claw', counterplay: 'Timed whip parry during golden glint staggers & opens counter window!',
    parryable: true, reflectable: false, interruptible: true, unblockable: false, isAoE: false, isContact: true, parryFlash: 'yellow',
  },
  heavy_stomp: {
    id: 'heavy_stomp', kind: 'aoe_melee', anim: 'atk', damageKind: 'melee',
    damage: 20, range: 4.4, aoeRadius: 4.8, windup: 0.65, cooldown: 2.5, recovery: 0.60,
    sfx: 'melee_slam', windupSfx: 'brute_windup', counterplay: 'UNPARRYABLE ground shockwave — slide or jump away on blue flash!',
    parryable: false, reflectable: false, interruptible: false, unblockable: true, isAoE: true, isContact: false, parryFlash: 'blue',
  },
  revolver_shot: {
    id: 'revolver_shot', kind: 'ranged', anim: 'atk', damageKind: 'gunfire',
    damage: 10, range: 30, projSpeed: 30, projTex: 'fx_expl_1',
    windup: 0.34, cooldown: 1.75, recovery: 0.28,
    sfx: 'gun_enemy_revolver', counterplay: 'Use cover, strafe, or Bullwhip timed parry to reflect round!',
    parryable: true, reflectable: true, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'yellow',
  },
  gatling_volley: {
    id: 'gatling_volley', kind: 'volley', anim: 'atk', damageKind: 'gunfire',
    damage: 7, range: 32, projSpeed: 28, projCount: 3, spread: 0.14, projTex: 'fx_expl_1',
    windup: 0.52, cooldown: 2.35, recovery: 0.45,
    sfx: 'gun_enemy_gatling', counterplay: 'Break line of sight behind walls or parry lead shot back!',
    parryable: true, reflectable: true, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'yellow',
  },
  tnt_fuse_blast: {
    id: 'tnt_fuse_blast', kind: 'explode', anim: 'atk', damageKind: 'explosion',
    damage: 28, range: 4.2, aoeRadius: 6.2, windup: 1.15, cooldown: 3.0, recovery: 0.5,
    sfx: 'explosion', windupSfx: 'fuse_hiss', counterplay: 'UNPARRYABLE blast — sprint/slide out or shoot enemy before detonation!',
    parryable: false, reflectable: false, interruptible: true, unblockable: true, isAoE: true, isContact: false, parryFlash: 'blue',
  },
  void_blink_strike: {
    id: 'void_blink_strike', kind: 'teleport_strike', anim: 'atk', damageKind: 'melee',
    damage: 14, range: 18, windup: 0.42, cooldown: 3.4, recovery: 0.45,
    sfx: 'void_warp', impactSfx: 'melee_claw', counterplay: 'Listen for shimmer cue and whip-parry the emerging slash!',
    parryable: true, reflectable: false, interruptible: true, unblockable: false, isAoE: false, isContact: true, parryFlash: 'yellow',
  },
  hex_bolt: {
    id: 'hex_bolt', kind: 'homing', anim: 'atk', damageKind: 'occult',
    damage: 11, range: 28, projSpeed: 18, projTex: 'fx_flame',
    windup: 0.46, cooldown: 2.25, recovery: 0.35,
    sfx: 'hex_cast', counterplay: 'Bullwhip timed parry reflects guided hex bolt for 2.5x dmg!',
    parryable: true, reflectable: true, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'yellow',
  },
  ally_heal_chant: {
    id: 'ally_heal_chant', kind: 'support_heal', anim: 'atk', damageKind: 'occult',
    damage: 0, healAmount: 28, range: 18, windup: 0.55, cooldown: 5.5, recovery: 0.4,
    sfx: 'hex_cast', counterplay: 'Whip-interrupt or focus down the preacher before allies recover',
    parryable: false, reflectable: false, interruptible: true, unblockable: false, isAoE: true, isContact: false, parryFlash: 'none',
  },
  summon_vermin: {
    id: 'summon_vermin', kind: 'summon', anim: 'atk', damageKind: 'occult',
    damage: 0, range: 26, windup: 0.72, cooldown: 8.0, recovery: 0.5,
    sfx: 'hex_cast', counterplay: 'Interrupt channeling or clear summoned rats fast',
    parryable: false, reflectable: false, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'none',
  },
  lay_hex_trap: {
    id: 'lay_hex_trap', kind: 'trap', anim: 'atk', damageKind: 'melee',
    damage: 15, range: 14, windup: 0.35, cooldown: 5.5, recovery: 0.35,
    sfx: 'trap_snap', counterplay: 'Spot glowing iron hex traps on ground and shoot/avoid them',
    parryable: false, reflectable: false, interruptible: true, unblockable: true, isAoE: true, isContact: false, parryFlash: 'blue',
  },
  aerial_swoop: {
    id: 'aerial_swoop', kind: 'dive', anim: 'atk', damageKind: 'melee',
    damage: 12, range: 18, windup: 0.48, cooldown: 3.1, recovery: 0.55,
    sfx: 'hawk_screech', impactSfx: 'melee_claw', counterplay: 'Look up on screech cue and whip-parry mid-dive to ground it!',
    parryable: true, reflectable: false, interruptible: true, unblockable: false, isAoE: false, isContact: true, parryFlash: 'yellow',
  },
  shield_bash: {
    id: 'shield_bash', kind: 'shield_melee', anim: 'atk', damageKind: 'melee',
    damage: 14, range: 3.1, windup: 0.38, cooldown: 1.7, recovery: 0.4,
    sfx: 'shield_clang', counterplay: 'Timed whip parry shatters frontal guard & staggers!',
    parryable: true, reflectable: false, interruptible: true, unblockable: false, isAoE: false, isContact: true, parryFlash: 'yellow',
  },
  sound_lunge: {
    id: 'sound_lunge', kind: 'charge', anim: 'atk', damageKind: 'melee',
    damage: 18, range: 9.5, windup: 0.48, cooldown: 2.6, recovery: 0.55,
    sfx: 'melee_slam', windupSfx: 'brute_windup', counterplay: 'Parry the charge on golden flash or sidestep rush!',
    parryable: true, reflectable: false, interruptible: true, unblockable: false, isAoE: false, isContact: true, parryFlash: 'yellow',
  },
  // === AUTHENTIC DOOM INFINITE InfiniteMonster.OnAttack / AttackDesperation ATTACKS ===
  di_hellfire_spread: {
    id: 'di_hellfire_spread', kind: 'volley', anim: 'atk', damageKind: 'occult',
    damage: 11, range: 30, projSpeed: 22, projCount: 3, spread: 0.22, projTex: 'di_imp_fireball',
    windup: 0.46, cooldown: 2.35, recovery: 0.36,
    sfx: 'occult_charge', windupSfx: 'occult_charge', counterplay: 'Strafe between 3-orb hellfire spread or bullwhip parry!',
    parryable: true, reflectable: true, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'yellow',
  },
  di_nightmare_salvo: {
    id: 'di_nightmare_salvo', kind: 'homing', anim: 'atk', damageKind: 'occult',
    damage: 13, range: 32, projSpeed: 19, projTex: 'di_nightmare_orb',
    windup: 0.48, cooldown: 2.55, recovery: 0.38,
    sfx: 'occult_charge', counterplay: 'Break line of sight behind pillars or parry Nightmare Orb!',
    parryable: true, reflectable: true, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'yellow',
  },
  di_cluster_barrage: {
    id: 'di_cluster_barrage', kind: 'cluster_bomb', anim: 'atk', damageKind: 'explosion',
    damage: 18, range: 26, aoeRadius: 4.8, projSpeed: 17, projTex: 'di_cluster_bomb',
    windup: 0.58, cooldown: 3.4, recovery: 0.48,
    sfx: 'trap_blast', windupSfx: 'trap_snap', counterplay: 'UNPARRYABLE cluster detonation — slide out!',
    parryable: false, reflectable: false, interruptible: true, unblockable: true, isAoE: true, isContact: false, parryFlash: 'blue',
  },
  di_blitz_desperation: {
    id: 'di_blitz_desperation', kind: 'blitz_nova', anim: 'atk', damageKind: 'occult',
    damage: 12, range: 28, projSpeed: 21, projCount: 5, spread: 0.34, projTex: 'di_imp_fireball',
    windup: 0.38, cooldown: 99, recovery: 0.45,
    sfx: 'occult_blitz', windupSfx: 'occult_blitz', counterplay: 'Parry incoming nova bolt or burst enemy during Desperation Blitz!',
    parryable: true, reflectable: true, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'yellow',
  },
  // Original Weird West Cosmic Horror Signatures!
  wendigo_rend: {
    id: 'wendigo_rend', kind: 'lunge', anim: 'atk', damageKind: 'melee',
    damage: 19, range: 6.8, lungeDist: 5.2,
    windup: 0.34, cooldown: 2.1, recovery: 0.36,
    sfx: 'claw_swipe', windupSfx: 'enemy_growl', counterplay: 'Whip-parry [F/RMB] the Antlered Wendigo lunge on the yellow flash!',
    parryable: true, reflectable: false, interruptible: true, unblockable: false, isAoE: false, isContact: true, parryFlash: 'yellow',
  },
  preacher_censer_hex: {
    id: 'preacher_censer_hex', kind: 'spread_projectile', anim: 'atk', damageKind: 'occult',
    damage: 14, range: 30, projSpeed: 19, projCount: 3, spread: 0.24, projTex: 'di_nightmare_bolt',
    windup: 0.42, cooldown: 2.5, recovery: 0.38,
    sfx: 'occult_bolt', windupSfx: 'occult_chant', counterplay: 'Deflect the Hollow Preacher censer hex bolts back with Corzo Bullwhip [F/RMB]!',
    parryable: true, reflectable: true, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'yellow',
  },
  leviathan_star_maw: {
    id: 'leviathan_star_maw', kind: 'blitz_nova', anim: 'atk', damageKind: 'occult',
    damage: 17, range: 36, projSpeed: 20, projCount: 5, spread: 0.36, projTex: 'di_imp_fireball',
    windup: 0.50, cooldown: 3.0, recovery: 0.48,
    sfx: 'occult_blitz', windupSfx: 'enemy_roar', counterplay: 'Time a whip parry on the center star-orb or slide behind cover!',
    parryable: true, reflectable: true, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'yellow',
  },
  // === FRONTIER GUNFIGHTER & DOOM TACTICAL ATTACK PATTERNS ===
  fan_fire_burst: {
    id: 'fan_fire_burst', kind: 'burst_sequence', anim: 'atk', damageKind: 'bullet',
    damage: 7, range: 28, projSpeed: 31, burstCount: 4, burstInterval: 0.11, spread: 0.09, projTex: 'bd_spark',
    windup: 0.34, cooldown: 3.1, recovery: 0.42,
    sfx: 'gun_enemy_fan', windupSfx: 'gun_enemy_revolver', counterplay: 'Strafe sideways across the 4-round fan burst or parry the lead shot!',
    parryable: true, reflectable: true, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'yellow',
  },
  dynamite_lob: {
    id: 'dynamite_lob', kind: 'lob_arc', anim: 'atk', damageKind: 'explosion',
    damage: 18, range: 24, minRange: 9.5, aoeRadius: 4.2, projSpeed: 15.0, lobUpSpeed: 8.6, projTex: 'proj_grenade',
    windup: 0.62, cooldown: 9.5, recovery: 0.50,
    sfx: 'dynamite_throw', windupSfx: 'fuse_hiss', counterplay: 'Resourceful sapper dynamite — flushes cover! Sprint or slide [C/Shift] clear of the fuse!',
    parryable: false, reflectable: false, interruptible: true, unblockable: true, isAoE: true, isContact: false, parryFlash: 'blue',
  },
  deadeye_snipe: {
    id: 'deadeye_snipe', kind: 'sniper_shot', anim: 'atk', damageKind: 'bullet',
    damage: 19, range: 46, projSpeed: 46, projTex: 'bd_spark',
    windup: 0.78, cooldown: 4.0, recovery: 0.46,
    sfx: 'gun_enemy_sniper', windupSfx: 'gun_enemy_revolver', counterplay: 'Watch the golden glint & whip-parry [F/RMB] the sniper round for huge counter damage!',
    parryable: true, reflectable: true, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'yellow',
  },
  buckshot_blast: {
    id: 'buckshot_blast', kind: 'close_blast', anim: 'atk', damageKind: 'bullet',
    damage: 6, range: 11.5, projSpeed: 28, projCount: 5, spread: 0.28, projTex: 'bd_spark',
    windup: 0.36, cooldown: 2.8, recovery: 0.44,
    sfx: 'gun_enemy_shotgun', windupSfx: 'gun_enemy_shotgun', counterplay: 'Keep mid-range or parry-interrupt the close-quarters buckshot blast!',
    parryable: true, reflectable: true, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'yellow',
  },
  hellfire_spiral: {
    id: 'hellfire_spiral', kind: 'spiral_ring', anim: 'atk', damageKind: 'occult',
    damage: 11, range: 30, projSpeed: 17, projCount: 6, curveRate: 0.72, projTex: 'di_nightmare_orb',
    windup: 0.50, cooldown: 3.6, recovery: 0.42,
    sfx: 'occult_blitz', windupSfx: 'occult_chant', counterplay: 'Weave through the curving occult spiral or whip-parry a center orb!',
    parryable: true, reflectable: true, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'yellow',
  },
  seismic_fissure: {
    id: 'seismic_fissure', kind: 'ground_wave', anim: 'atk', damageKind: 'explosion',
    damage: 17, range: 20, aoeRadius: 3.0, waveSteps: 4, projTex: 'fx_flame',
    windup: 0.56, cooldown: 4.4, recovery: 0.52,
    sfx: 'seismic_slam', windupSfx: 'enemy_roar', counterplay: 'UNPARRYABLE creeping ground fissure — sidestep perpendicular to the flame line!',
    parryable: false, reflectable: false, interruptible: true, unblockable: true, isAoE: true, isContact: false, parryFlash: 'blue',
  },
  dash_evade_shot: {
    id: 'dash_evade_shot', kind: 'strafe_dash', anim: 'atk', damageKind: 'bullet',
    damage: 10, range: 26, projSpeed: 30, dashDist: 4.5, projTex: 'bd_spark',
    windup: 0.24, cooldown: 3.2, recovery: 0.30,
    sfx: 'gun_enemy_revolver', windupSfx: 'strafe_dash', counterplay: 'Track the gunslinger lateral roll and counter-shot!',
    parryable: true, reflectable: true, interruptible: true, unblockable: false, isAoE: false, isContact: false, parryFlash: 'yellow',
  },
});

// 12 Reusable Combat Archetypes (Minecraft Mob Behaviors + Weird West Identities)
export const ARCHETYPE_DEFS = Object.freeze({
  aggressive_melee: {
    id: 'aggressive_melee', label: 'Aggressive Melee', clearance: 0.42,
    preferredRange: 1.8, attacks: ['rat_bite', 'claw_swipe'], strafe: 0.45,
  },
  heavy_bruiser: {
    id: 'heavy_bruiser', label: 'Heavy Bruiser', clearance: 1.05,
    preferredRange: 3.0, attacks: ['heavy_stomp', 'claw_swipe'], strafe: 0.1,
  },
  ambusher: {
    id: 'ambusher', label: 'Flank Ambusher', clearance: 0.62,
    preferredRange: 10.5, attacks: ['revolver_shot', 'claw_swipe'], strafe: 0.85,
  },
  ranged_shooter: {
    id: 'ranged_shooter', label: 'Ranged Gunslinger', clearance: 0.62,
    preferredRange: 15.0, retreatDist: 7.5, attacks: ['revolver_shot'], strafe: 0.72,
  },
  exploder: {
    id: 'exploder', label: 'TNT Sapper (Exploder)', clearance: 0.62,
    preferredRange: 2.6, attacks: ['tnt_fuse_blast'], strafe: 0.2,
  },
  teleporter: {
    id: 'teleporter', label: 'Void Teleporter', clearance: 0.62,
    preferredRange: 8.0, attacks: ['void_blink_strike', 'hex_bolt'], strafe: 0.55,
  },
  support: {
    id: 'support', label: 'Cult Support', clearance: 0.62,
    preferredRange: 14.0, retreatDist: 8.5, attacks: ['ally_heal_chant', 'hex_bolt'], strafe: 0.5,
  },
  summoner: {
    id: 'summoner', label: 'Necromancer Summoner', clearance: 0.68,
    preferredRange: 15.0, retreatDist: 9.0, attacks: ['summon_vermin', 'hex_bolt'], strafe: 0.4,
  },
  trapper: {
    id: 'trapper', label: 'Hex Trapper', clearance: 0.62,
    preferredRange: 11.5, attacks: ['lay_hex_trap', 'revolver_shot'], strafe: 0.65,
  },
  aerial_attacker: {
    id: 'aerial_attacker', label: 'Aerial Swooper', clearance: 0.50,
    preferredRange: 12.0, flyAltitude: 1.35, attacks: ['aerial_swoop'], strafe: 0.9,
  },
  defender: {
    id: 'defender', label: 'Shield Defender', clearance: 0.72,
    preferredRange: 2.8, attacks: ['shield_bash', 'revolver_shot'], strafe: 0.25, hasShield: true,
  },
  stalker: {
    id: 'stalker', label: 'Sound-Hunting Stalker', clearance: 0.75,
    preferredRange: 2.6, soundSensitive: true, attacks: ['sound_lunge', 'claw_swipe'], strafe: 0.35,
  },
});

// Map every unified Weird West enemy kind -> its genuine combat archetype & explicit attacks!
export const ENEMY_ARCHETYPE_MAP = Object.freeze({
  fist_rattler:     { archetype: 'aggressive_melee', attacks: ['rat_bite'], clearance: 0.35, displayName: 'Canyon Plague Rat' },
  r667_ghoul:       { archetype: 'aggressive_melee', attacks: ['claw_swipe', 'sound_lunge'], clearance: 0.58 },
  r667_hound:       { archetype: 'stalker',          attacks: ['sound_lunge', 'claw_swipe'], clearance: 0.55 },
  dbp_outlaw:       { archetype: 'ranged_shooter',   attacks: ['fan_fire_burst', 'deadeye_snipe', 'dash_evade_shot', 'revolver_shot'], clearance: 0.62 },
  dbp_deputy:       { archetype: 'defender',         attacks: ['shield_bash', 'buckshot_blast', 'deadeye_snipe', 'revolver_shot'], clearance: 0.65 },
  dbp_desperado:    { archetype: 'ambusher',         attacks: ['buckshot_blast', 'dash_evade_shot', 'fan_fire_burst', 'claw_swipe'], clearance: 0.62 },
  dbp_gatling:      { archetype: 'ranged_shooter',   attacks: ['gatling_volley', 'fan_fire_burst', 'revolver_shot'], clearance: 0.70 },
  dbp_demon:        { archetype: 'heavy_bruiser',    attacks: ['heavy_stomp', 'seismic_fissure', 'di_hellfire_spread', 'claw_swipe'], clearance: 0.85 },
  dbp_cannonier:    { archetype: 'heavy_bruiser',    attacks: ['dynamite_lob', 'seismic_fissure', 'di_cluster_barrage', 'gatling_volley'], clearance: 1.05 },
  dbp_cursed:       { archetype: 'teleporter',       attacks: ['void_blink_strike', 'hellfire_spiral', 'di_nightmare_salvo'], clearance: 0.62 },
  dbp_burt:         { archetype: 'heavy_bruiser',    attacks: ['gatling_volley', 'dynamite_lob', 'seismic_fissure', 'di_cluster_barrage', 'heavy_stomp'], clearance: 1.05 },
  fist_bandito:     { archetype: 'trapper',          attacks: ['lay_hex_trap', 'dynamite_lob', 'fan_fire_burst', 'revolver_shot'], clearance: 0.62 },
  fist_rowdy:       { archetype: 'ambusher',         attacks: ['buckshot_blast', 'dash_evade_shot', 'fan_fire_burst', 'claw_swipe'], clearance: 0.62 },
  fist_gunslinger:  { archetype: 'ranged_shooter',   attacks: ['deadeye_snipe', 'fan_fire_burst', 'dash_evade_shot', 'revolver_shot'], clearance: 0.62 },
  fist_zeke:        { archetype: 'exploder',         attacks: ['tnt_fuse_blast', 'dynamite_lob', 'revolver_shot'], clearance: 0.62 },
  fist_wraith:      { archetype: 'aerial_attacker',  attacks: ['aerial_swoop', 'hellfire_spiral', 'di_nightmare_salvo'], clearance: 0.55 },
  fist_maulotaur:   { archetype: 'heavy_bruiser',    attacks: ['seismic_fissure', 'heavy_stomp', 'di_hellfire_spread', 'sound_lunge'], clearance: 1.15 },
  r667_cultist:     { archetype: 'support',          attacks: ['ally_heal_chant', 'hellfire_spiral', 'di_hellfire_spread'], clearance: 0.62 },
  r667_shadow:      { archetype: 'teleporter',       attacks: ['void_blink_strike', 'hellfire_spiral', 'di_nightmare_salvo'], clearance: 0.58, gazeTriggered: true },
  r667_priest:      { archetype: 'summoner',         attacks: ['summon_vermin', 'hellfire_spiral', 'preacher_censer_hex', 'ally_heal_chant'], clearance: 0.64 },
  r667_incarnate:   { archetype: 'stalker',          attacks: ['sound_lunge', 'seismic_fissure', 'di_cluster_barrage', 'void_blink_strike'], clearance: 0.95 },
  // Authentic BLOOM (Monolith Blood + DOOM) Cosmic Horrors & Bosses!
  bloom_beast:      { archetype: 'stalker',          attacks: ['wendigo_rend', 'void_blink_strike', 'claw_swipe'], clearance: 0.72, displayName: 'Blood Beast Stalker' },
  bloom_phantasm:   { archetype: 'support',          attacks: ['preacher_censer_hex', 'hellfire_spiral', 'ally_heal_chant', 'summon_vermin'], clearance: 0.68, displayName: 'Scythe Phantasm' },
  bloom_gargoyle:   { archetype: 'aerial_attacker',  attacks: ['aerial_swoop', 'di_hellfire_spread', 'hellfire_spiral'], clearance: 0.72, displayName: 'Abyssal Stone Gargoyle' },
  bloom_tchernobog: { archetype: 'heavy_bruiser',    attacks: ['leviathan_star_maw', 'seismic_fissure', 'hellfire_spiral', 'di_cluster_barrage', 'preacher_censer_hex'], clearance: 1.25, displayName: 'Tchernobog, The Dark God' },
  // NEW BLOOM Hybrid Monsters (GhostRevs + Cacoyles) & Ashes 2063 Wasteland Raider (RIP2)!
  bloom_reaper:     { archetype: 'teleporter',       attacks: ['void_blink_strike', 'preacher_censer_hex', 'wendigo_rend'], clearance: 0.68, gazeTriggered: true, displayName: 'Scythe Reaper (Gaze Stalker)' },
  bloom_cacoyle:    { archetype: 'aerial_attacker',  attacks: ['aerial_swoop', 'hellfire_spiral', 'di_nightmare_salvo'], clearance: 0.78, displayName: 'Horned Cacoyle (BLOOM Hybrid)' },
  ashes_raider:     { archetype: 'ranged_shooter',   attacks: ['buckshot_blast', 'dash_evade_shot', 'fan_fire_burst', 'gatling_volley'], clearance: 0.62, displayName: 'Wasteland Raider (Ashes 2063)' },
});

// Authentic DOOM Infinite Monster Traits ported directly from ZSCRIPT/zConstants.zsc (MTRAIT_*)!
export const DOOM_INFINITE_TRAITS = Object.freeze([
  { id: 'fast',      tag: '[FAST]',      weight: 20, speedMult: 1.26, hpMult: 0.96, dmgMult: 1.0,  cdMult: 0.88, compat: null },
  { id: 'super',     tag: '[SUPER]',     weight: 16, speedMult: 1.08, hpMult: 1.38, dmgMult: 1.18, cdMult: 0.92, extraProj: 1, desperation: true, compat: null },
  { id: 'nightmare', tag: '[NIGHTMARE]', weight: 14, speedMult: 1.16, hpMult: 1.28, dmgMult: 1.22, cdMult: 0.85, extraProj: 1, desperation: true, compat: null },
  { id: 'blitz',     tag: '[BLITZ]',     weight: 14, speedMult: 1.32, hpMult: 1.10, dmgMult: 1.18, cdMult: 0.82, desperation: true, compat: ['aggressive_melee','heavy_bruiser','stalker','ambusher'] },
  { id: 'regen',     tag: '[REGEN]',     weight: 13, speedMult: 1.00, hpMult: 1.22, dmgMult: 1.02, cdMult: 1.00, regenRate: 3.5, compat: null },
  { id: 'quantum',   tag: '[QUANTUM]',   weight: 11, speedMult: 1.12, hpMult: 1.08, dmgMult: 1.12, cdMult: 0.92, canBlink: true, compat: ['teleporter','ambusher','stalker','ranged_shooter'] },
  { id: 'vampiric',  tag: '[VAMPIRIC]',  weight: 11, speedMult: 1.05, hpMult: 1.18, dmgMult: 1.12, cdMult: 0.96, lifesteal: 0.35, compat: null },
  { id: 'undying',   tag: '[UNDYING]',   weight: 10, speedMult: 1.02, hpMult: 1.15, dmgMult: 1.08, cdMult: 0.98, undyingRevive: true, compat: null },
  { id: 'titan',     tag: '[TITAN]',     weight: 9,  speedMult: 0.88, hpMult: 1.48, dmgMult: 1.28, cdMult: 1.05, sizeMult: 1.22, compat: ['heavy_bruiser','stalker','defender'] },
  { id: 'volatile',  tag: '[VOLATILE]',  weight: 10, speedMult: 1.08, hpMult: 1.05, dmgMult: 1.15, cdMult: 1.0,  deathBurst: true, compat: ['exploder','aggressive_melee','heavy_bruiser'] },
]);

export function rollCompatibleTrait(archetypeId, curseRank = 0) {
  const pool = DOOM_INFINITE_TRAITS.filter((t) => !t.compat || t.compat.includes(archetypeId));
  const total = pool.reduce((s, t) => s + t.weight * (1 + curseRank * 0.1), 0);
  let r = Math.random() * total;
  for (const t of pool) {
    r -= t.weight * (1 + curseRank * 0.1);
    if (r <= 0) return t;
  }
  return pool[0];
}

// Context-aware multi-attack selector for enemies & bosses (rotates patterns organically!)
export function chooseEnemyAttack(enemy, dist, hasLos, alliesNeedingHeal, activeSummons) {
  const list = enemy.attacks || ['revolver_shot'];
  if (list.length === 1) {
    const only = ATTACK_DEFS[list[0]];
    return (only && dist <= only.range) ? only : null;
  }

  // Priority 1: Support heals injured ally if available and off-cooldown
  if (list.includes('ally_heal_chant') && alliesNeedingHeal && (enemy.attackCds?.ally_heal_chant || 0) <= 0) {
    return ATTACK_DEFS.ally_heal_chant;
  }
  // Priority 2: Summoner spawns vermin when below cap
  if (list.includes('summon_vermin') && activeSummons < 2 && dist > 6 && (enemy.attackCds?.summon_vermin || 0) <= 0) {
    return ATTACK_DEFS.summon_vermin;
  }
  // Priority 3: Trapper drops hex trap at mid-range
  if (list.includes('lay_hex_trap') && dist > 5 && dist < 16 && (enemy.attackCds?.lay_hex_trap || 0) <= 0 && enemy.lastAttackId !== 'lay_hex_trap') {
    return ATTACK_DEFS.lay_hex_trap;
  }

  const ready = [];
  const meleeKinds = new Set(['melee', 'aoe_melee', 'explode', 'shield_melee', 'close_blast']);
  const gapKinds = new Set(['teleport_strike', 'charge', 'lunge', 'dive', 'strafe_dash']);
  const rangedKinds = new Set([
    'ranged', 'volley', 'spread_projectile', 'homing', 'cluster_bomb',
    'blitz_nova', 'burst_sequence', 'lob_arc', 'sniper_shot', 'spiral_ring', 'ground_wave',
  ]);

  const desperate = (enemy.hp / Math.max(1, enemy.maxHp)) < 0.36;
  for (const id of list) {
    const def = ATTACK_DEFS[id];
    if (!def) continue;
    if ((enemy.attackCds?.[id] || 0) > 0) continue;
    if (dist > def.range) continue;
    if (def.minRange && dist < def.minRange) continue;

    // Resourceful Dynamite Logic: ONLY throw dynamite to flush player behind cover OR at tactical mid-long range!
    if (def.kind === 'lob_arc') {
      if (dist < 9.5) continue;
      const wLob = !hasLos ? 2.8 : 0.45;
      ready.push({ def, w: wLob });
      continue;
    }

    if (meleeKinds.has(def.kind)) {
      if (def.kind !== 'close_blast' || hasLos) {
        // DOOM Infinite AttackCloseRange bias when player closes distance!
        ready.push({ def, w: dist <= 7.0 ? 2.8 : 0.9 });
      }
    } else if (gapKinds.has(def.kind)) {
      if (def.kind === 'strafe_dash' && !hasLos) continue;
      ready.push({ def, w: desperate ? 2.2 : 1.55 });
    } else if (rangedKinds.has(def.kind)) {
      if (!hasLos && def.kind !== 'ground_wave') continue;
      // DOOM Infinite AttackLongRange & AttackDesperation weighting!
      let w = def.id === 'revolver_shot' ? 0.65 : 1.65;
      if (def.kind === 'sniper_shot' && dist >= 14) w = 2.4;
      if (desperate && (def.kind === 'blitz_nova' || def.kind === 'spiral_ring' || def.kind === 'cluster_bomb' || def.kind === 'burst_sequence')) {
        w *= 1.6;
      }
      ready.push({ def, w });
    }
  }

  if (ready.length === 0) return null;
  // Prefer variety: avoid repeating enemy.lastAttackId twice in a row whenever another attack is ready!
  const varied = ready.length > 1 ? ready.filter((c) => c.def.id !== enemy.lastAttackId) : ready;
  const pool = varied.length ? varied : ready;
  let total = 0;
  for (const c of pool) total += c.w;
  let r = Math.random() * total;
  for (const c of pool) {
    r -= c.w;
    if (r <= 0) return c.def;
  }
  return pool[0].def;
}
