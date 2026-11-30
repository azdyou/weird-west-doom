// ============================================================================
// THE WEIRD WEST — Modular Weather & Atmosphere Manager
// Grounded directly in our audit of DOOM Infinite 0.98 PP2 H2's rewritten
// `zWeather.zsc` (1,405 lines) & `zAtmosphereManager.zsc` (1,514 lines).
//
// Features:
//   - Biome-appropriate frontier weather profiles (`clear`, `dust_haze`,
//     `sandstorm`, `ash_fall`, `thunder_squall`, `blood_eclipse`, `cold_mist`)
//   - Smooth cross-faded atmospheric fog tint, density, wind audio weight,
//     and subtle readable particle drift (NO screen-blinding spam!)
//   - Gameplay interplay: dust/sandstorms dampen stealth footstep noise,
//     blood eclipses subtly intensify occult pressure outside safe towns!
// ============================================================================

export const WEATHER_PROFILES = Object.freeze({
  clear: {
    id: 'clear', label: 'Clear Frontier Sky',
    fogMult: 1.0, fogTint: [0.0, 0.0, 0.0], tintWeight: 0.0,
    windGain: 0.14, particleKind: 'none', particleRate: 0,
    stealthBonus: 0.0, occultPressureRate: 0.0,
  },
  dust_haze: {
    id: 'dust_haze', label: 'Warm Alkali Dust Haze',
    fogMult: 1.18, fogTint: [0.76, 0.58, 0.38], tintWeight: 0.22,
    windGain: 0.24, particleKind: 'dust', particleRate: 18,
    stealthBonus: 0.08, occultPressureRate: 0.0,
  },
  sandstorm: {
    id: 'sandstorm', label: 'Redrock Sandstorm',
    fogMult: 1.55, fogTint: [0.74, 0.46, 0.26], tintWeight: 0.42,
    windGain: 0.36, particleKind: 'sand', particleRate: 44,
    stealthBonus: 0.22, occultPressureRate: 0.0,
  },
  ash_fall: {
    id: 'ash_fall', label: 'Cinder Ash Fall',
    fogMult: 1.32, fogTint: [0.34, 0.28, 0.28], tintWeight: 0.34,
    windGain: 0.20, particleKind: 'ash', particleRate: 28,
    stealthBonus: 0.12, occultPressureRate: 0.35,
  },
  cold_mist: {
    id: 'cold_mist', label: 'Timberland Morning Mist',
    fogMult: 1.36, fogTint: [0.58, 0.64, 0.66], tintWeight: 0.30,
    windGain: 0.16, particleKind: 'mist', particleRate: 14,
    stealthBonus: 0.18, occultPressureRate: 0.0,
  },
  thunder_squall: {
    id: 'thunder_squall', label: 'High-Plains Rain Squall',
    fogMult: 1.42, fogTint: [0.32, 0.38, 0.44], tintWeight: 0.38,
    windGain: 0.32, particleKind: 'rain', particleRate: 52,
    stealthBonus: 0.25, occultPressureRate: 0.0,
  },
  blood_eclipse: {
    id: 'blood_eclipse', label: 'Crimson Occult Squall',
    fogMult: 1.38, fogTint: [0.56, 0.16, 0.18], tintWeight: 0.36,
    windGain: 0.26, particleKind: 'ember', particleRate: 30,
    stealthBonus: 0.0, occultPressureRate: 0.65,
  },
});

const BIOME_WEATHER_TABLE = {
  desert_mesa:   ['clear', 'clear', 'dust_haze', 'sandstorm'],
  red_canyon:    ['clear', 'dust_haze', 'sandstorm', 'ash_fall'],
  sage_badlands: ['clear', 'dust_haze', 'sandstorm'],
  prairie:       ['clear', 'clear', 'dust_haze', 'thunder_squall'],
  pine_timber:   ['clear', 'cold_mist', 'thunder_squall'],
  river_valley:  ['clear', 'cold_mist', 'thunder_squall'],
  highlands:     ['clear', 'cold_mist', 'dust_haze'],
  occult_rift:   ['ash_fall', 'blood_eclipse', 'dust_haze'],
  swamp:         ['cold_mist', 'ash_fall', 'thunder_squall'],
};

export class FrontierWeatherManager {
  constructor() {
    this.currentId = 'clear';
    this.targetId = 'clear';
    this.blend = 1.0;
    this.transitionTimer = 95; // Seconds until next organic weather evaluation
    this.lightningFlash = 0;
    this.particles = [];
    this._seedParticles(60);
  }

  _seedParticles(count) {
    this.particles = [];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random(),
        y: Math.random(),
        vx: 0.18 + Math.random() * 0.22,
        vy: 0.08 + Math.random() * 0.18,
        size: 1.2 + Math.random() * 1.8,
        alpha: 0.25 + Math.random() * 0.45,
      });
    }
  }

  setWeather(weatherId) {
    if (!WEATHER_PROFILES[weatherId]) return false;
    this.targetId = weatherId;
    if (this.targetId !== this.currentId) this.blend = 0.0;
    return true;
  }

  getActiveProfile() {
    return WEATHER_PROFILES[this.targetId] || WEATHER_PROFILES.clear;
  }

  update(dt, biomeId = 'desert_mesa', inDungeon = false, inSafeTown = false, pressure = 0) {
    if (inDungeon) {
      this.lightningFlash = 0;
      return this.getActiveProfile();
    }

    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);
    if (this.blend < 1.0) {
      this.blend = Math.min(1.0, this.blend + dt * 0.18);
      if (this.blend >= 1.0) this.currentId = this.targetId;
    }

    this.transitionTimer -= dt;
    if (this.transitionTimer <= 0) {
      this.transitionTimer = 85 + Math.random() * 65;
      if (pressure >= 72 && !inSafeTown && Math.random() < 0.45) {
        this.setWeather('blood_eclipse');
      } else {
        const list = BIOME_WEATHER_TABLE[biomeId] || ['clear', 'dust_haze'];
        const pick = list[Math.floor(Math.random() * list.length)];
        this.setWeather(pick);
      }
    }

    const prof = this.getActiveProfile();
    if (prof.id === 'thunder_squall' && Math.random() < dt * 0.06) {
      this.lightningFlash = 0.55;
    }

    // Advance subtle screen-space weather particles
    const speedScale = prof.particleKind === 'rain' ? 3.2 : prof.particleKind === 'sand' ? 2.4 : 0.75;
    for (const p of this.particles) {
      p.x += (prof.particleKind === 'rain' ? -0.18 : p.vx) * speedScale * dt;
      p.y += (prof.particleKind === 'rain' ? 1.4 : prof.particleKind === 'ember' ? -0.22 : p.vy) * speedScale * dt;
      if (p.x > 1.05) p.x -= 1.1;
      if (p.x < -0.05) p.x += 1.1;
      if (p.y > 1.05) p.y -= 1.1;
      if (p.y < -0.05) p.y += 1.1;
    }
    return prof;
  }

  // Blend weather tint cleanly into base sky/fog color
  applyFogTint(baseRgb) {
    const prof = this.getActiveProfile();
    const w = prof.tintWeight * this.blend;
    if (w <= 0.001) return baseRgb;
    return [
      baseRgb[0] * (1 - w) + prof.fogTint[0] * w + this.lightningFlash * 0.25,
      baseRgb[1] * (1 - w) + prof.fogTint[1] * w + this.lightningFlash * 0.25,
      baseRgb[2] * (1 - w) + prof.fogTint[2] * w + this.lightningFlash * 0.30,
    ];
  }

  drawOverlay(ctx, W, H, inDungeon = false) {
    if (inDungeon) return;
    const prof = this.getActiveProfile();
    if (prof.particleKind === 'none' || prof.particleRate <= 0) return;
    const activeCount = Math.min(this.particles.length, Math.round(prof.particleRate * this.blend));
    ctx.save();
    for (let i = 0; i < activeCount; i++) {
      const p = this.particles[i];
      const px = p.x * W;
      const py = p.y * H;
      if (prof.particleKind === 'rain') {
        ctx.strokeStyle = `rgba(185,205,220,${(p.alpha * 0.45).toFixed(2)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 4, py + 16);
        ctx.stroke();
      } else if (prof.particleKind === 'ember') {
        ctx.fillStyle = `rgba(255,120,45,${(p.alpha * 0.72).toFixed(2)})`;
        ctx.fillRect(px, py, p.size * 1.4, p.size * 1.4);
      } else if (prof.particleKind === 'ash') {
        ctx.fillStyle = `rgba(195,188,182,${(p.alpha * 0.50).toFixed(2)})`;
        ctx.fillRect(px, py, p.size * 1.3, p.size * 1.3);
      } else {
        ctx.fillStyle = `rgba(212,175,130,${(p.alpha * 0.35).toFixed(2)})`;
        ctx.fillRect(px, py, p.size * 2.2, p.size * 0.9);
      }
    }
    if (this.lightningFlash > 0.02) {
      ctx.fillStyle = `rgba(215,228,255,${(this.lightningFlash * 0.18).toFixed(2)})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  cycleWeather() {
    const keys = Object.keys(WEATHER_PROFILES);
    const idx = keys.indexOf(this.currentId);
    const nextId = keys[(idx + 1) % keys.length];
    this.setWeather(nextId);
    return this.getActiveProfile();
  }

  getSnapshot() {
    const p = this.getActiveProfile();
    return {
      id: p.id,
      name: p.name,
      fogDensity: p.fogDensity,
      windGain: p.windGain,
      particleKind: p.particleKind,
      stealthVisibilityMult: p.stealthVisibilityMult,
    };
  }

  serialize() {
    return { currentId: this.currentId, targetId: this.targetId, blend: this.blend };
  }

  deserialize(d) {
    if (d?.currentId && WEATHER_PROFILES[d.currentId]) {
      this.currentId = d.currentId;
      this.targetId = d.targetId || d.currentId;
      this.blend = typeof d.blend === 'number' ? d.blend : 1.0;
    }
  }
}
