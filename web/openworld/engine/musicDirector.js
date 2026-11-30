// ============================================================================
// THE WEIRD WEST — Dynamic Music & Environmental Foley Ambience Director
// 100% Human-Composed Music (gify / Survivalism OGGs) + Real Fistful & Survivalism
// Ambient Foley Loops — ZERO AI-generated music, ZERO copyrighted OST copies!
//
// Tonal architecture inspired by Red Dead Redemption 1, King's Field, Bully & Berserk:
//   - Regional/biome exploration cues separated by intentional atmospheric silence (22..42s)
//   - Smooth crossfading between Settlement, Wilderness Day, Night/Occult, Mountain/Dungeon,
//     Combat & Boss Showdown states with 6s post-combat hysteresis
//   - Layered real environmental Foley (desert wind, timber birds, night crickets, swamp frogs,
//     river water, cavern water drips, crackling campfire, distant horse whinny)
// ============================================================================

const MUSIC_TRACKS = {
  explore_day:   '/openworld/assets/music/mus_explore_day.ogg',
  explore_night: '/openworld/assets/music/mus_explore_night.ogg',
  mountain:      '/openworld/assets/music/mus_mountain.ogg',
  combat:        '/openworld/assets/music/mus_combat.ogg',
  boss:          '/openworld/assets/music/mus_boss.ogg',
  town:          '/openworld/assets/music/mus_theme.ogg',
};

const AMBIENCE_LOOPS = {
  wind:         '/openworld/assets/sfx/amb_wind.ogg',
  nature_day:   '/openworld/assets/sfx/amb_nature_day.ogg',
  nature_night: '/openworld/assets/sfx/amb_nature_night.ogg',
  swamp:        '/openworld/assets/sfx/amb_swamp.ogg',
  water:        '/openworld/assets/sfx/amb_water.ogg',
  fire:         '/openworld/assets/sfx/amb_fire.ogg',
};

const AMBIENCE_ONESHOTS = {
  bird:  '/openworld/assets/sfx/amb_bird.ogg',
  drip:  '/openworld/assets/sfx/amb_drip.ogg',
  horse: '/openworld/assets/sfx/amb_horse.ogg',
};

export class MusicAmbienceDirector {
  constructor(audioEngine) {
    this.audio = audioEngine;
    this.started = false;
    this.musicMuted = false;
    this.musicVol = 0.28;
    this.ambVol = 0.24;

    this.currentState = 'silence';
    this.currentTrackKey = null;
    this.currentEl = null;
    this.fadeOutEl = null;
    this.silenceTimer = 2.0; // Brief atmospheric opening breath before first motif enters
    this.combatHoldTimer = 0;

    this.musicEls = new Map();
    this.ambEls = new Map();
    this.oneshotTimer = 7.0;
    this.activeAmbienceLabel = 'Frontier Wind';
  }

  unlock() {
    if (this.started) return;
    this.started = true;
    // Lazy-prepare HTMLAudioElement pools (lightweight, streamed OGG, zero huge PCM RAM spike!)
    for (const [k, url] of Object.entries(MUSIC_TRACKS)) {
      const el = new Audio(url);
      el.loop = (k === 'combat' || k === 'boss');
      el.volume = 0;
      el.preload = 'none';
      el.addEventListener('ended', () => {
        if (this.currentTrackKey === k && !el.loop) {
          // Intentional atmospheric silence breath (RDR1 / King's Field pacing!)
          this.currentTrackKey = null;
          this.currentEl = null;
          this.silenceTimer = 22 + Math.random() * 18;
        }
      });
      this.musicEls.set(k, el);
    }
    for (const [k, url] of Object.entries(AMBIENCE_LOOPS)) {
      const el = new Audio(url);
      el.loop = true;
      el.volume = 0;
      el.preload = 'none';
      this.ambEls.set(k, el);
    }
  }

  _selectDesiredMusic(ctx) {
    if (ctx.bossActive) return { state: 'boss', track: 'boss', urgent: true };
    if (ctx.inCombat) {
      this.combatHoldTimer = 6.0;
      return { state: 'combat', track: 'combat', urgent: true };
    }
    if (this.combatHoldTimer > 0) {
      return { state: 'combat', track: 'combat', urgent: true };
    }
    if (ctx.inDungeon) return { state: 'dungeon', track: 'mountain', urgent: false };
    if (ctx.inTown) return { state: 'town', track: 'town', urgent: false };
    if (ctx.isNight || ctx.biomeId === 'occult_rift' || ctx.pressure >= 60) {
      return { state: 'night', track: 'explore_night', urgent: false };
    }
    if (ctx.biomeId === 'pine_timber' || ctx.biomeId === 'red_canyon') {
      return { state: 'mountain', track: 'mountain', urgent: false };
    }
    return { state: 'wilderness', track: 'explore_day', urgent: false };
  }

  _startTrack(trackKey) {
    if (this.currentTrackKey === trackKey && this.currentEl && !this.currentEl.paused) return;
    if (this.currentEl && this.currentEl !== this.musicEls.get(trackKey)) {
      this.fadeOutEl = this.currentEl;
    }
    const next = this.musicEls.get(trackKey);
    if (!next) return;
    this.currentTrackKey = trackKey;
    this.currentEl = next;
    try {
      next.currentTime = 0;
      next.volume = 0.001;
      const p = next.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
  }

  update(dt, ctx) {
    if (!this.started) return;
    if (this.combatHoldTimer > 0) this.combatHoldTimer = Math.max(0, this.combatHoldTimer - dt);

    const desired = this._selectDesiredMusic(ctx);
    this.currentState = desired.state;

    if (this.musicMuted) {
      if (this.currentEl) this.currentEl.volume = 0;
    } else {
      if (desired.urgent) {
        this.silenceTimer = 0;
        this._startTrack(desired.track);
      } else if (!this.currentEl) {
        this.silenceTimer -= dt;
        if (this.silenceTimer <= 0) {
          this._startTrack(desired.track);
        }
      } else if (this.currentTrackKey !== desired.track && (this.currentTrackKey === 'combat' || this.currentTrackKey === 'boss')) {
        // Smooth transition out of combat back into atmospheric exploration or silence!
        this.fadeOutEl = this.currentEl;
        this.currentEl = null;
        this.currentTrackKey = null;
        this.silenceTimer = 8.0;
      }

      // Smooth crossfade volumes
      if (this.currentEl) {
        const target = this.musicVol * (desired.urgent ? 1.1 : 0.92);
        this.currentEl.volume = Math.min(target, this.currentEl.volume + dt * 0.14);
      }
      if (this.fadeOutEl && this.fadeOutEl !== this.currentEl) {
        this.fadeOutEl.volume = Math.max(0, this.fadeOutEl.volume - dt * 0.22);
        if (this.fadeOutEl.volume <= 0.002) {
          try { this.fadeOutEl.pause(); } catch (_) {}
          this.fadeOutEl = null;
        }
      }
    }

    // ---- Layered Real Biome, Weather, Water & Campfire Foley Ambience ----
    const targets = { wind: 0, nature_day: 0, nature_night: 0, swamp: 0, water: 0, fire: 0 };
    if (ctx.inDungeon) {
      targets.wind = 0.12;
      this.activeAmbienceLabel = 'Subterranean Cavern Drips';
    } else {
      const windBoost = ctx.weatherWind || 0.25;
      targets.wind = 0.16 + windBoost * 0.42;
      if (ctx.biomeId === 'occult_rift') {
        targets.swamp = 0.36;
        this.activeAmbienceLabel = 'Deadwood Marsh Chorus';
      } else if (ctx.isNight) {
        targets.nature_night = 0.34;
        this.activeAmbienceLabel = 'Nighttime Crickets & Wind';
      } else if (ctx.biomeId === 'pine_timber' || ctx.biomeId === 'river_valley') {
        targets.nature_day = 0.30;
        this.activeAmbienceLabel = 'Silverton Pine Birds & Wind';
      } else {
        this.activeAmbienceLabel = ctx.inTown ? 'Dustwater Frontier Breeze' : 'High Desert Wind';
      }
      // Smooth distance-attenuated water brook ambience (NEVER harsh loud radio static!)
      const wp = typeof ctx.waterProximity === 'number' ? ctx.waterProximity : (ctx.nearWater ? 0.55 : 0);
      if (wp > 0.02) targets.water = 0.13 * wp;
      if (ctx.nearFire)  targets.fire = 0.28;
    }

    for (const [k, el] of this.ambEls.entries()) {
      const tgt = this.musicMuted ? 0 : Math.min(0.42, (targets[k] || 0) * this.ambVol * 1.45);
      if (tgt > 0.01 && el.paused) {
        try {
          el.volume = 0.001;
          const p = el.play();
          if (p && p.catch) p.catch(() => {});
        } catch (_) {}
      }
      if (!el.paused) {
        if (el.volume < tgt) el.volume = Math.max(0, Math.min(1, Math.min(tgt, el.volume + dt * 0.18)));
        else el.volume = Math.max(0, Math.min(1, Math.max(tgt, el.volume - dt * 0.22)));
        if (el.volume <= 0.002 && tgt <= 0.002) {
          try { el.pause(); } catch (_) {}
        }
      }
    }

    // Occasional gentle Fistful Foley one-shots (cavern water drips, distant horses, desert birds!)
    this.oneshotTimer -= dt;
    if (this.oneshotTimer <= 0 && !this.musicMuted) {
      this.oneshotTimer = 11 + Math.random() * 15;
      if (ctx.inDungeon) this.audio?.playReal('amb_drip', 0.28);
      else if (ctx.inTown && Math.random() < 0.45) this.audio?.playReal('amb_horse', 0.20);
      else if (!ctx.isNight && Math.random() < 0.45) this.audio?.playReal('amb_bird', 0.20);
    }
  }

  getStatus() {
    return {
      started: this.started,
      state: this.currentState,
      track: this.currentTrackKey || (this.silenceTimer > 0 ? 'atmospheric_silence' : 'idle'),
      ambience: this.activeAmbienceLabel,
      muted: this.musicMuted,
      tracksAvailable: Object.keys(MUSIC_TRACKS).length,
      ambienceLayers: Object.keys(AMBIENCE_LOOPS).length + Object.keys(AMBIENCE_ONESHOTS).length,
    };
  }
}
