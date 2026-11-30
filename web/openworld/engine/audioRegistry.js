// ============================================================================
// THE WEIRD WEST — Centralized Audio Event Registry
// Every weapon discharge, mechanical handling action, melee/parry strike,
// enemy attack, wildlife vocalization, and world interaction maps to an
// explicit namespaced audio event with weighted variation banks, anti-repeat
// history, natural pitch/gain jitter, polyphony limits, and spatial defaults.
//
// Zero synthetic generic gunshots; zero unwanted dogs.wad::DSDOGSEE (`dog_bark`).
// ============================================================================

export const AUDIO_EVENTS = Object.freeze({
  // --- FIREARMS: REVOLVER (Thunderhawk .45 & Single-Action Variants) ---
  'weapon.revolver.fire': {
    clips: [
      { id: 'hnd_revolver_fire',  weight: 1.0 },
      { id: 'hnd_revolver_fire2', weight: 1.0 },
      { id: 'hnd_revolver_fire3', weight: 1.0 },
    ],
    volume: 0.80, pitchMin: 0.91, pitchMax: 1.09, maxVoices: 6, minGap: 0.018, priority: 10, reverbSend: 0.28,
  },
  'weapon.revolver.fan': {
    clips: [
      { id: 'hnd_revolver_fire2', weight: 1.0 },
      { id: 'hnd_revolver_fire3', weight: 1.0 },
      { id: 'hnd_revolver_fire',  weight: 0.9 },
    ],
    volume: 0.82, pitchMin: 0.96, pitchMax: 1.12, maxVoices: 6, minGap: 0.015, priority: 10, reverbSend: 0.30,
  },
  'weapon.revolver.cock': {
    clips: [
      { id: 'hnd_revolver_cock',  weight: 1.0 },
      { id: 'hnd_revolver_cock2', weight: 1.0 },
    ],
    volume: 0.54, pitchMin: 0.94, pitchMax: 1.06, maxVoices: 3, minGap: 0.025, priority: 7, reverbSend: 0.08,
  },
  'weapon.revolver.open':   { clips: [{ id: 'hnd_revolver_open',  weight: 1 }], volume: 0.56, pitchMin: 0.98, pitchMax: 1.02, maxVoices: 1, minGap: 0.08, priority: 6, reverbSend: 0.08 },
  'weapon.revolver.load':   { clips: [{ id: 'hnd_revolver_load',  weight: 1 }], volume: 0.56, pitchMin: 0.97, pitchMax: 1.04, maxVoices: 2, minGap: 0.06, priority: 6, reverbSend: 0.06 },
  'weapon.revolver.close':  { clips: [{ id: 'hnd_revolver_close', weight: 1 }], volume: 0.58, pitchMin: 0.98, pitchMax: 1.02, maxVoices: 1, minGap: 0.08, priority: 6, reverbSend: 0.10 },
  'weapon.revolver.spin':   { clips: [{ id: 'hnd_revolver_spin',  weight: 1 }], volume: 0.52, pitchMin: 0.97, pitchMax: 1.03, maxVoices: 1, minGap: 0.12, priority: 5, reverbSend: 0.06 },
  'weapon.revolver.dry':    { clips: [{ id: 'hnd_dry_click',      weight: 1 }], volume: 0.55, pitchMin: 0.98, pitchMax: 1.02, maxVoices: 1, minGap: 0.09, priority: 6, reverbSend: 0.05 },
  'weapon.revolver.casing': {
    clips: [
      { id: 'hnd_casing_brass1', weight: 1.0 },
      { id: 'hnd_casing_brass2', weight: 1.0 },
    ],
    volume: 0.30, pitchMin: 0.95, pitchMax: 1.06, maxVoices: 3, minGap: 0.05, priority: 2, reverbSend: 0.12,
  },

  // --- FIREARMS: WINCHESTER LEVER-ACTION RIFLE ---
  'weapon.rifle.fire': {
    clips: [
      { id: 'hnd_winchester_fire', weight: 1.0 },
      { id: 'fist_enemy_rifle1',   weight: 0.72 },
    ],
    volume: 0.82, pitchMin: 0.92, pitchMax: 1.07, maxVoices: 5, minGap: 0.025, priority: 10, reverbSend: 0.32,
  },
  'weapon.rifle.cock':   { clips: [{ id: 'hnd_winchester_cock',  weight: 1 }], volume: 0.58, pitchMin: 0.94, pitchMax: 1.05, maxVoices: 2, minGap: 0.05, priority: 7, reverbSend: 0.08 },
  'weapon.rifle.open':   { clips: [{ id: 'hnd_winchester_open',  weight: 1 }], volume: 0.52, pitchMin: 0.96, pitchMax: 1.04, maxVoices: 1, minGap: 0.06, priority: 6, reverbSend: 0.08 },
  'weapon.rifle.close':  { clips: [{ id: 'hnd_winchester_close', weight: 1 }], volume: 0.54, pitchMin: 0.96, pitchMax: 1.04, maxVoices: 1, minGap: 0.06, priority: 6, reverbSend: 0.08 },
  'weapon.rifle.reload': {
    clips: [
      { id: 'hnd_shell_load',  weight: 1.0 },
      { id: 'hnd_shell_load2', weight: 1.0 },
    ],
    volume: 0.55, pitchMin: 0.95, pitchMax: 1.06, maxVoices: 2, minGap: 0.05, priority: 6, reverbSend: 0.06,
  },
  'weapon.rifle.dry':    { clips: [{ id: 'hnd_dry_rifle',        weight: 1 }], volume: 0.54, pitchMin: 0.96, pitchMax: 1.04, maxVoices: 1, minGap: 0.08, priority: 6, reverbSend: 0.05 },
  'weapon.rifle.casing': { clips: [{ id: 'hnd_casing_shell1',    weight: 1 }], volume: 0.32, pitchMin: 0.93, pitchMax: 1.07, maxVoices: 3, minGap: 0.04, priority: 2, reverbSend: 0.12 },

  // --- FIREARMS: COACHGUN DOUBLE-BARREL SHOTGUN ---
  'weapon.shotgun.fire': {
    clips: [
      { id: 'hnd_coachgun_fire',  weight: 1.0 },
      { id: 'hnd_coachgun_fire2', weight: 1.0 },
    ],
    volume: 0.85, pitchMin: 0.92, pitchMax: 1.06, maxVoices: 4, minGap: 0.03, priority: 10, reverbSend: 0.36,
  },
  'weapon.shotgun.fire_both': {
    clips: [
      { id: 'hnd_coachgun_fire2', weight: 1.0 },
      { id: 'hnd_coachgun_fire',  weight: 0.65 },
    ],
    volume: 0.90, pitchMin: 0.86, pitchMax: 0.95, maxVoices: 3, minGap: 0.04, priority: 10, reverbSend: 0.42,
  },
  'weapon.shotgun.open':  { clips: [{ id: 'hnd_coachgun_open',  weight: 1 }], volume: 0.58, pitchMin: 0.96, pitchMax: 1.04, maxVoices: 1, minGap: 0.08, priority: 6, reverbSend: 0.08 },
  'weapon.shotgun.close': { clips: [{ id: 'hnd_coachgun_close', weight: 1 }], volume: 0.60, pitchMin: 0.96, pitchMax: 1.04, maxVoices: 1, minGap: 0.08, priority: 6, reverbSend: 0.08 },
  'weapon.shotgun.shell': { clips: [{ id: 'hnd_coachgun_shell', weight: 1 }], volume: 0.56, pitchMin: 0.95, pitchMax: 1.05, maxVoices: 2, minGap: 0.05, priority: 6, reverbSend: 0.08 },
  'weapon.shotgun.dry':   { clips: [{ id: 'hnd_dry_shotgun',    weight: 1 }], volume: 0.54, pitchMin: 0.96, pitchMax: 1.04, maxVoices: 1, minGap: 0.08, priority: 6, reverbSend: 0.05 },

  // --- FIREARMS: DUAL BANDITO SMGS (Independent Left & Right Panned Channels!) ---
  'weapon.dual.fire.left': {
    clips: [
      { id: 'hnd_smg_fire',  weight: 1.0 },
      { id: 'hnd_smg_fire2', weight: 0.95 },
    ],
    volume: 0.68, pitchMin: 0.92, pitchMax: 1.08, pan: -0.28, maxVoices: 5, minGap: 0.02, priority: 9, reverbSend: 0.24,
  },
  'weapon.dual.fire.right': {
    clips: [
      { id: 'hnd_smg_fire2', weight: 1.0 },
      { id: 'hnd_smg_fire',  weight: 0.95 },
    ],
    volume: 0.68, pitchMin: 0.92, pitchMax: 1.08, pan: 0.28, maxVoices: 5, minGap: 0.02, priority: 9, reverbSend: 0.24,
  },
  'weapon.dual.reload': {
    clips: [
      { id: 'hnd_smg_reload',  weight: 1.0 },
      { id: 'hnd_smg_reload2', weight: 1.0 },
    ],
    volume: 0.56, pitchMin: 0.98, pitchMax: 1.02, maxVoices: 1, minGap: 0.10, priority: 6, reverbSend: 0.08,
  },
  'weapon.dual.mag_drop': { clips: [{ id: 'hnd_mag_drop', weight: 1 }], volume: 0.36, pitchMin: 0.95, pitchMax: 1.05, maxVoices: 2, minGap: 0.08, priority: 3, reverbSend: 0.14 },
  'weapon.dual.dry':      { clips: [{ id: 'hnd_dry_smg',  weight: 1 }], volume: 0.52, pitchMin: 0.98, pitchMax: 1.02, maxVoices: 1, minGap: 0.09, priority: 6, reverbSend: 0.05 },

  // --- SPECIAL FRONTIER & OCCULT WEAPONS ---
  'weapon.bow.draw':         { clips: [{ id: 'hnd_bow_draw',        weight: 1 }], volume: 0.52, pitchMin: 0.97, pitchMax: 1.03, maxVoices: 1, minGap: 0.10, priority: 6, reverbSend: 0.05 },
  'weapon.bow.fire':         { clips: [{ id: 'hnd_bow_fire',        weight: 1 }], volume: 0.66, pitchMin: 0.96, pitchMax: 1.04, maxVoices: 2, minGap: 0.06, priority: 8, reverbSend: 0.14 },
  'weapon.bow.impact':       { clips: [{ id: 'hnd_arrow_hit',       weight: 1 }], volume: 0.58, pitchMin: 0.95, pitchMax: 1.05, maxVoices: 2, minGap: 0.05, priority: 5, reverbSend: 0.10 },
  'weapon.boomerang.throw':  { clips: [{ id: 'hnd_boomerang_throw', weight: 1 }], volume: 0.66, pitchMin: 0.97, pitchMax: 1.03, maxVoices: 1, minGap: 0.10, priority: 8, reverbSend: 0.12 },
  'weapon.boomerang.catch':  { clips: [{ id: 'hnd_boomerang_catch', weight: 1 }], volume: 0.60, pitchMin: 0.98, pitchMax: 1.03, maxVoices: 1, minGap: 0.10, priority: 6, reverbSend: 0.08 },
  'weapon.grenade.throw':    { clips: [{ id: 'hnd_grenade_throw',   weight: 1 }], volume: 0.66, pitchMin: 0.96, pitchMax: 1.04, maxVoices: 2, minGap: 0.10, priority: 8, reverbSend: 0.12 },
  'weapon.grenade.explode':  { clips: [{ id: 'hnd_grenade_boom',    weight: 1 }], volume: 0.86, pitchMin: 0.93, pitchMax: 1.04, maxVoices: 2, minGap: 0.08, priority: 10, reverbSend: 0.45 },
  'weapon.staff.fire':       { clips: [{ id: 'hnd_staff_fire',      weight: 1 }], volume: 0.72, pitchMin: 0.95, pitchMax: 1.05, maxVoices: 2, minGap: 0.08, priority: 9, reverbSend: 0.32 },
  'weapon.basilissa.morph':  { clips: [{ id: 'hnd_basilissa_morph', weight: 1 }], volume: 0.78, pitchMin: 0.97, pitchMax: 1.03, maxVoices: 1, minGap: 0.25, priority: 10, reverbSend: 0.35 },
  'weapon.basilissa.attack': { clips: [{ id: 'hnd_basilissa_attack', weight: 1 }, { id: 'hnd_claw_swing', weight: 0.8 }], volume: 0.72, pitchMin: 0.95, pitchMax: 1.05, maxVoices: 2, minGap: 0.08, priority: 9, reverbSend: 0.22 },

  // --- DEDICATED QUICK-MELEE WHIP & ULTRAKILL PARRY (ALL DISTINCT!) ---
  'melee.whip.swing': {
    clips: [
      { id: 'hnd_whip_swing',  weight: 1.0 },
      { id: 'hnd_whip_swing2', weight: 1.0 },
    ],
    volume: 0.74, pitchMin: 0.96, pitchMax: 1.05, maxVoices: 2, minGap: 0.08, priority: 9, reverbSend: 0.16,
  },
  'melee.whip.impact': {
    clips: [
      { id: 'hnd_whip_hit',  weight: 1.0 },
      { id: 'hnd_whip_hit2', weight: 1.0 },
    ],
    volume: 0.76, pitchMin: 0.96, pitchMax: 1.05, maxVoices: 2, minGap: 0.06, priority: 9, reverbSend: 0.18,
  },
  'melee.whip.world_impact': {
    clips: [{ id: 'hnd_whip_wall', weight: 1 }],
    volume: 0.60, pitchMin: 0.95, pitchMax: 1.05, maxVoices: 2, minGap: 0.06, priority: 6, reverbSend: 0.20,
  },
  'melee.whip.parry': {
    clips: [
      { id: 'hnd_whip_parry',  weight: 1.0 },
      { id: 'hnd_whip_parry2', weight: 1.0 },
    ],
    volume: 0.88, pitchMin: 0.98, pitchMax: 1.04, maxVoices: 2, minGap: 0.05, priority: 12, reverbSend: 0.34,
  },
  'melee.whip.dash': { clips: [{ id: 'hnd_whip_dash', weight: 1 }], volume: 0.62, pitchMin: 0.96, pitchMax: 1.04, maxVoices: 1, minGap: 0.12, priority: 7, reverbSend: 0.12 },

  // --- IMPACTS & RICOCHETS ---
  'impact.flesh': {
    clips: [
      { id: 'hnd_bullet_hit',  weight: 1.0 },
      { id: 'hnd_bullet_hit2', weight: 1.0 },
    ],
    volume: 0.60, pitchMin: 0.91, pitchMax: 1.09, maxVoices: 5, minGap: 0.015, priority: 6, reverbSend: 0.10,
  },
  'impact.headshot': {
    clips: [
      { id: 'fist_ricochet_metal', weight: 1.0 },
      { id: 'hnd_bullet_hit2',     weight: 0.6 },
    ],
    volume: 0.78, pitchMin: 1.18, pitchMax: 1.34, maxVoices: 4, minGap: 0.02, priority: 9, reverbSend: 0.22,
  },
  'impact.wall': {
    clips: [
      { id: 'hnd_wall_hit',  weight: 1.0 },
      { id: 'hnd_wall_hit2', weight: 1.0 },
    ],
    volume: 0.50, pitchMin: 0.90, pitchMax: 1.10, maxVoices: 5, minGap: 0.02, priority: 4, reverbSend: 0.20,
  },
  'impact.ricochet': {
    clips: [
      { id: 'fist_ricochet1',      weight: 1.0 },
      { id: 'fist_ricochet2',      weight: 1.0 },
      { id: 'fist_ricochet_metal', weight: 0.7 },
    ],
    volume: 0.52, pitchMin: 0.92, pitchMax: 1.08, maxVoices: 3, minGap: 0.04, priority: 5, reverbSend: 0.28,
  },

  // --- ENEMY ATTACKS (ZERO dog_bark! DISTINCT PER ENEMY WEAPON & ARCHETYPE!) ---
  'enemy.outlaw.revolver': {
    clips: [
      { id: 'fist_enemy_revolver1', weight: 1.0 },
      { id: 'fist_enemy_revolver2', weight: 1.0 },
      { id: 'fist_enemy_shot',      weight: 0.75 },
    ],
    volume: 0.64, pitchMin: 0.92, pitchMax: 1.08, maxVoices: 4, minGap: 0.045, priority: 7, reverbSend: 0.30, maxDist: 56,
  },
  'weapon.enemy_revolver': {
    clips: [
      { id: 'fist_enemy_revolver1', weight: 1.0 },
      { id: 'fist_enemy_revolver2', weight: 1.0 },
      { id: 'fist_enemy_shot',      weight: 0.75 },
    ],
    volume: 0.64, pitchMin: 0.92, pitchMax: 1.08, maxVoices: 4, minGap: 0.045, priority: 7, reverbSend: 0.30, maxDist: 56,
  },
  'enemy.outlaw.fan': {
    clips: [
      { id: 'fist_enemy_revolver2', weight: 1.0 },
      { id: 'fist_enemy_shot',      weight: 1.0 },
      { id: 'fist_enemy_revolver1', weight: 0.8 },
    ],
    volume: 0.68, pitchMin: 1.00, pitchMax: 1.15, maxVoices: 5, minGap: 0.025, priority: 8, reverbSend: 0.30, maxDist: 58,
  },
  'enemy.outlaw.sniper': {
    clips: [
      { id: 'fist_enemy_rifle1',   weight: 1.0 },
      { id: 'hnd_winchester_fire', weight: 0.6 },
    ],
    volume: 0.78, pitchMin: 0.84, pitchMax: 0.94, maxVoices: 2, minGap: 0.08, priority: 9, reverbSend: 0.42, maxDist: 75,
  },
  'enemy.outlaw.dynamite': {
    clips: [
      { id: 'hnd_grenade_throw',  weight: 1.0 },
      { id: 'hnd_grenade_throw', weight: 0.85 },
    ],
    volume: 0.66, pitchMin: 0.94, pitchMax: 1.06, maxVoices: 2, minGap: 0.12, priority: 8, reverbSend: 0.22, maxDist: 46,
  },
  'enemy.outlaw.rifle': {
    clips: [
      { id: 'fist_enemy_rifle1',    weight: 1.0 },
      { id: 'fist_enemy_revolver2', weight: 0.45 },
    ],
    volume: 0.68, pitchMin: 0.93, pitchMax: 1.06, maxVoices: 3, minGap: 0.06, priority: 7, reverbSend: 0.34, maxDist: 62,
  },
  'enemy.outlaw.shotgun': {
    clips: [{ id: 'fist_enemy_shotgun', weight: 1 }],
    volume: 0.74, pitchMin: 0.92, pitchMax: 1.06, maxVoices: 3, minGap: 0.08, priority: 8, reverbSend: 0.36, maxDist: 58,
  },
  'enemy.outlaw.gatling': {
    clips: [
      { id: 'fist_enemy_gatling1', weight: 1.0 },
      { id: 'fist_enemy_gatling2', weight: 1.0 },
    ],
    volume: 0.62, pitchMin: 0.93, pitchMax: 1.07, maxVoices: 4, minGap: 0.04, priority: 7, reverbSend: 0.28, maxDist: 56,
  },
  'enemy.growl': {
    clips: [
      { id: 'hnd_basilissa_attack', weight: 1.0 },
      { id: 'dog_bite',             weight: 0.5 },
    ],
    volume: 0.62, pitchMin: 0.78, pitchMax: 0.92, maxVoices: 2, minGap: 0.18, priority: 7, reverbSend: 0.26, maxDist: 42,
  },
  'enemy.roar': {
    clips: [
      { id: 'hnd_basilissa_attack', weight: 1.0 },
      { id: 'di_blitz',             weight: 0.7 },
    ],
    volume: 0.78, pitchMin: 0.72, pitchMax: 0.85, maxVoices: 2, minGap: 0.25, priority: 9, reverbSend: 0.40, maxDist: 64,
  },
  'enemy.occult.bolt': {
    clips: [
      { id: 'hnd_staff_fire', weight: 1.0 },
      { id: 'di_imp_charge',  weight: 0.7 },
    ],
    volume: 0.64, pitchMin: 0.92, pitchMax: 1.12, maxVoices: 4, minGap: 0.05, priority: 7, reverbSend: 0.36, maxDist: 48,
  },
  'enemy.occult.chant': {
    clips: [
      { id: 'hnd_staff_fire', weight: 1.0 },
      { id: 'di_imp_charge',  weight: 0.8 },
    ],
    volume: 0.66, pitchMin: 0.82, pitchMax: 0.96, maxVoices: 2, minGap: 0.16, priority: 8, reverbSend: 0.40, maxDist: 52,
  },
  'enemy.brute.windup': {
    clips: [{ id: 'hnd_claw_swing', weight: 1 }],
    volume: 0.56, pitchMin: 0.88, pitchMax: 0.96, maxVoices: 2, minGap: 0.20, priority: 7, reverbSend: 0.24, maxDist: 38,
  },
  'enemy.brute.slam': {
    clips: [
      { id: 'hnd_basilissa_attack', weight: 1.0 },
      { id: 'hnd_claw_hit',         weight: 0.85 },
    ],
    volume: 0.70, pitchMin: 0.92, pitchMax: 1.02, maxVoices: 2, minGap: 0.14, priority: 8, reverbSend: 0.32, maxDist: 42,
  },
  'enemy.hound.attack': {
    clips: [{ id: 'dog_bite', weight: 1 }],
    volume: 0.54, pitchMin: 0.94, pitchMax: 1.06, maxVoices: 2, minGap: 0.22, priority: 7, reverbSend: 0.16, maxDist: 30,
  },
  'enemy.hound.die': {
    clips: [{ id: 'dog_die', weight: 1 }],
    volume: 0.50, pitchMin: 0.95, pitchMax: 1.04, maxVoices: 1, minGap: 0.25, priority: 5, reverbSend: 0.18, maxDist: 30,
  },
  'enemy.rat.bite': {
    clips: [{ id: 'rat_bite', weight: 1 }],
    volume: 0.52, pitchMin: 0.95, pitchMax: 1.08, maxVoices: 2, minGap: 0.18, priority: 6, reverbSend: 0.10, maxDist: 22,
  },
  'enemy.claw.swipe': {
    clips: [
      { id: 'hnd_claw_swing', weight: 1.0 },
      { id: 'hnd_claw_hit',   weight: 0.8 },
    ],
    volume: 0.58, pitchMin: 0.94, pitchMax: 1.05, maxVoices: 2, minGap: 0.14, priority: 6, reverbSend: 0.18, maxDist: 30,
  },
  'enemy.occult.cast': {
    clips: [{ id: 'hnd_staff_fire', weight: 1 }],
    volume: 0.64, pitchMin: 0.94, pitchMax: 1.05, maxVoices: 2, minGap: 0.14, priority: 7, reverbSend: 0.36, maxDist: 46,
  },
  'enemy.occult.charge': {
    clips: [{ id: 'di_imp_charge', weight: 1 }],
    volume: 0.62, pitchMin: 0.95, pitchMax: 1.05, maxVoices: 2, minGap: 0.16, priority: 7, reverbSend: 0.36, maxDist: 46,
  },
  'enemy.occult.blitz': {
    clips: [{ id: 'di_blitz', weight: 1 }],
    volume: 0.66, pitchMin: 0.96, pitchMax: 1.04, maxVoices: 2, minGap: 0.18, priority: 8, reverbSend: 0.38, maxDist: 48,
  },
  'enemy.aerial.swoop': {
    clips: [{ id: 'hawk_screech', weight: 1 }],
    volume: 0.52, pitchMin: 0.94, pitchMax: 1.04, maxVoices: 1, minGap: 0.35, priority: 6, reverbSend: 0.25, maxDist: 45,
  },
  'enemy.trap.blast': {
    clips: [{ id: 'di_trap_blast', weight: 1 }],
    volume: 0.78, pitchMin: 0.95, pitchMax: 1.04, maxVoices: 2, minGap: 0.12, priority: 9, reverbSend: 0.42, maxDist: 52,
  },
  'enemy.trap.trigger': {
    clips: [{ id: 'di_trap_start', weight: 1 }],
    volume: 0.60, pitchMin: 0.97, pitchMax: 1.03, maxVoices: 2, minGap: 0.15, priority: 7, reverbSend: 0.28, maxDist: 34,
  },

  // --- ENVIRONMENT, HARVESTING & SURVIVALISM CONSTRUCTION ---
  'environment.tree.swing':  { clips: [{ id: 'surv_axe_swing',   weight: 1 }], volume: 0.60, pitchMin: 0.95, pitchMax: 1.06, maxVoices: 2, minGap: 0.08, priority: 6, reverbSend: 0.10 },
  'environment.tree.impact': { clips: [{ id: 'surv_axe_chop',    weight: 1 }], volume: 0.68, pitchMin: 0.94, pitchMax: 1.06, maxVoices: 2, minGap: 0.08, priority: 7, reverbSend: 0.18 },
  'environment.tree.fall':   { clips: [{ id: 'surv_wood_fall',   weight: 1 }], volume: 0.72, pitchMin: 0.94, pitchMax: 1.04, maxVoices: 2, minGap: 0.20, priority: 8, reverbSend: 0.24 },
  'environment.ore.impact':  { clips: [{ id: 'surv_pick_clang',  weight: 1 }], volume: 0.68, pitchMin: 0.93, pitchMax: 1.07, maxVoices: 2, minGap: 0.08, priority: 7, reverbSend: 0.28 },
  'environment.build.place': { clips: [{ id: 'surv_build_plank', weight: 1 }], volume: 0.68, pitchMin: 0.95, pitchMax: 1.05, maxVoices: 2, minGap: 0.08, priority: 7, reverbSend: 0.16 },
  'environment.loot.pickup': { clips: [{ id: 'surv_loot',        weight: 1 }], volume: 0.60, pitchMin: 0.97, pitchMax: 1.05, maxVoices: 2, minGap: 0.06, priority: 6, reverbSend: 0.08 },
  'environment.door.creak':  { clips: [{ id: 'fist_door_creak',  weight: 1 }], volume: 0.56, pitchMin: 0.96, pitchMax: 1.04, maxVoices: 1, minGap: 0.25, priority: 5, reverbSend: 0.22 },

  // --- WILDLIFE (Calm, Varied, Rate-Limited; ZERO dogs.wad::DSDOGSEE!) ---
  'wildlife.crow.caw':     { clips: [{ id: 'crow_caw',    weight: 1 }], volume: 0.42, pitchMin: 0.95, pitchMax: 1.05, maxVoices: 1, minGap: 0.90, priority: 3, reverbSend: 0.22, maxDist: 44 },
  'wildlife.crow.flap':    { clips: [{ id: 'crow_flap',   weight: 1 }], volume: 0.40, pitchMin: 0.95, pitchMax: 1.06, maxVoices: 2, minGap: 0.45, priority: 3, reverbSend: 0.12, maxDist: 34 },
  'wildlife.hawk.screech': { clips: [{ id: 'hawk_screech',weight: 1 }], volume: 0.44, pitchMin: 0.95, pitchMax: 1.04, maxVoices: 1, minGap: 1.60, priority: 3, reverbSend: 0.28, maxDist: 56 },
  'wildlife.bird.die':     { clips: [{ id: 'bird_die',    weight: 1 }], volume: 0.46, pitchMin: 0.95, pitchMax: 1.05, maxVoices: 1, minGap: 0.25, priority: 4, reverbSend: 0.14, maxDist: 30 },
  'wildlife.chicken':      { clips: [{ id: 'fist_chicken',weight: 1 }], volume: 0.42, pitchMin: 0.95, pitchMax: 1.06, maxVoices: 1, minGap: 0.85, priority: 3, reverbSend: 0.10, maxDist: 28 },
  'wildlife.horse':        { clips: [{ id: 'amb_horse',   weight: 1 }], volume: 0.46, pitchMin: 0.95, pitchMax: 1.05, maxVoices: 1, minGap: 2.00, priority: 4, reverbSend: 0.20, maxDist: 40 },

  // --- LOOT, CRAFTING, DOORS, OMENS & UI EVENTS ---
  'loot.pickup': {
    clips: [{ id: 'surv_loot', weight: 1 }],
    volume: 0.62, pitchMin: 0.96, pitchMax: 1.08, maxVoices: 3, minGap: 0.04, priority: 6, reverbSend: 0.08,
  },
  'loot.rare': {
    clips: [
      { id: 'di_powerup',         weight: 1.0 },
      { id: 'hnd_quickdraw_bell', weight: 0.4 },
    ],
    volume: 0.78, pitchMin: 0.98, pitchMax: 1.06, maxVoices: 2, minGap: 0.12, priority: 9, reverbSend: 0.28,
  },
  'craft.furnace': {
    clips: [
      { id: 'surv_pick_clang',  weight: 1.0 },
      { id: 'surv_build_plank', weight: 0.7 },
    ],
    volume: 0.68, pitchMin: 0.92, pitchMax: 1.06, maxVoices: 2, minGap: 0.08, priority: 7, reverbSend: 0.22,
  },
  'door.open': {
    clips: [{ id: 'fist_door_creak', weight: 1 }],
    volume: 0.58, pitchMin: 0.94, pitchMax: 1.06, maxVoices: 2, minGap: 0.15, priority: 5, reverbSend: 0.20,
  },
  'omen.curse': {
    clips: [
      { id: 'di_blitz',           weight: 1.0 },
      { id: 'fist_town_bell',     weight: 0.65 },
    ],
    volume: 0.72, pitchMin: 0.78, pitchMax: 0.90, maxVoices: 1, minGap: 0.25, priority: 9, reverbSend: 0.42,
  },
  'ui.error': {
    clips: [{ id: 'hnd_dry_click', weight: 1 }],
    volume: 0.48, pitchMin: 0.80, pitchMax: 0.88, maxVoices: 2, minGap: 0.08, priority: 5, reverbSend: 0.04,
  },
  'ui.weapon.draw': {
    clips: [
      { id: 'hnd_revolver_cock',   weight: 1.0 },
      { id: 'hnd_winchester_open', weight: 0.6 },
    ],
    volume: 0.44, pitchMin: 0.94, pitchMax: 1.08, maxVoices: 2, minGap: 0.05, priority: 6, reverbSend: 0.06,
  },
  'ui.assembly.forge': {
    clips: [{ id: 'di_powerup', weight: 1 }],
    volume: 0.84, pitchMin: 1.04, pitchMax: 1.12, maxVoices: 1, minGap: 0.20, priority: 10, reverbSend: 0.34,
  },
  'environment.wood.chop': {
    clips: [{ id: 'surv_axe_chop', weight: 1 }],
    volume: 0.68, pitchMin: 0.93, pitchMax: 1.07, maxVoices: 2, minGap: 0.08, priority: 7, reverbSend: 0.18,
  },
  'enemy.trap.slow': {
    clips: [{ id: 'di_trap_slow', weight: 1 }],
    volume: 0.60, pitchMin: 0.95, pitchMax: 1.05, maxVoices: 2, minGap: 0.14, priority: 7, reverbSend: 0.24, maxDist: 34,
  },
  'player.hat.throw':    { clips: [{ id: 'hnd_hat_throw',        weight: 1 }], volume: 0.62, pitchMin: 0.97, pitchMax: 1.03, maxVoices: 1, minGap: 0.15, priority: 6, reverbSend: 0.08 },
  'player.slide':        { clips: [{ id: 'hnd_combat_slide',     weight: 1 }], volume: 0.60, pitchMin: 0.96, pitchMax: 1.04, maxVoices: 1, minGap: 0.20, priority: 6, reverbSend: 0.14 },
  'ui.quickdraw.bell':   { clips: [{ id: 'hnd_quickdraw_bell',   weight: 1 }], volume: 0.72, pitchMin: 0.99, pitchMax: 1.01, maxVoices: 1, minGap: 0.20, priority: 9, reverbSend: 0.30 },
  'ui.quickdraw.slow':   { clips: [{ id: 'hnd_quickdraw_slow',   weight: 1 }], volume: 0.64, pitchMin: 0.99, pitchMax: 1.01, maxVoices: 1, minGap: 0.20, priority: 8, reverbSend: 0.22 },
  'ui.quickdraw.target': { clips: [{ id: 'hnd_quickdraw_target', weight: 1 }], volume: 0.66, pitchMin: 0.96, pitchMax: 1.08, maxVoices: 4, minGap: 0.025, priority: 8, reverbSend: 0.12 },
  'ui.powerup':          { clips: [{ id: 'di_powerup',           weight: 1 }], volume: 0.72, pitchMin: 0.98, pitchMax: 1.02, maxVoices: 1, minGap: 0.20, priority: 9, reverbSend: 0.25 },
  'ui.town_bell':        { clips: [{ id: 'fist_town_bell',       weight: 1 }], volume: 0.56, pitchMin: 0.98, pitchMax: 1.02, maxVoices: 1, minGap: 0.40, priority: 6, reverbSend: 0.35 },
});

export function getAllRegisteredClipIds() {
  const set = new Set([
    'fist_saloon_piano', 'fist_rattler', 'amb_bird', 'amb_drip', 'dog_idle', 'di_trap_slow',
  ]);
  for (const def of Object.values(AUDIO_EVENTS)) {
    for (const c of def.clips) set.add(c.id);
  }
  return Array.from(set);
}
