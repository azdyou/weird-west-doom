// ============================================================================
// THE WEIRD WEST — Unified Real + Procedural Web Audio Engine
// Loads & plays ACTUAL extracted OGG sounds from High Noon Drifter v1.2c,
// A Fistful of GZDoom (including Saloon Ragtime Piano!), and Survivalism,
// with zero-latency procedural synthesis fallback before buffers finish decoding.
// ============================================================================

const REAL_SFX_LIST = [
  'hnd_revolver_fire', 'hnd_revolver_cock', 'hnd_revolver_open', 'hnd_revolver_load',
  'hnd_revolver_close', 'hnd_revolver_spin', 'hnd_dry_click',
  'hnd_quickdraw_bell', 'hnd_quickdraw_slow', 'hnd_quickdraw_target',
  'hnd_winchester_fire', 'hnd_winchester_cock', 'hnd_shell_load',
  'hnd_coachgun_fire', 'hnd_coachgun_open',
  'hnd_smg_fire', 'hnd_smg_reload',
  'hnd_whip_swing', 'hnd_whip_hit',
  'hnd_boomerang_throw', 'hnd_boomerang_catch',
  'hnd_bow_fire', 'hnd_bow_draw',
  'hnd_grenade_throw', 'hnd_grenade_boom',
  'hnd_staff_fire', 'hnd_basilissa_morph', 'hnd_basilissa_attack',
  'hnd_hat_throw', 'hnd_combat_slide', 'hnd_bullet_hit',
  'fist_saloon_piano', 'fist_town_bell', 'fist_door_creak',
  'fist_chicken', 'fist_rattler', 'fist_enemy_shot',
  'surv_axe_swing', 'surv_axe_chop', 'surv_pick_clang',
  'surv_wood_fall', 'surv_build_plank', 'surv_loot',
  'rat_bite', 'dog_bark', 'dog_bite', 'dog_die', 'dog_idle',
  'crow_caw', 'crow_flap', 'hawk_screech', 'bird_die',
  'amb_horse', 'amb_bird', 'amb_drip',
  'di_trap_start', 'di_trap_blast', 'di_trap_slow', 'di_blitz', 'di_imp_charge', 'di_powerup',
];

export class FrontierAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.windGain = null;
    this.saloonGain = null;
    this.saloonSource = null;
    this.buffers = new Map();
    this.lastPlayTime = new Map();
    this.compressor = null;
    this.loadingStarted = false;
    this.stats = { loadedClips: 0, realPlays: 0, synthPlays: 0, lastClip: '' };
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      // Soft DynamicsCompressor bus prevents clipping/harshness when gunshots & explosions overlap!
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 14;
      this.compressor.ratio.value = 8;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.14;
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
      this._startAmbientWind();
      this._preloadRealSfx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime, 0.04);
    }
  }

  async _preloadRealSfx() {
    if (this.loadingStarted || !this.ctx) return;
    this.loadingStarted = true;
    const base = '/openworld/assets/sfx/';
    await Promise.all(REAL_SFX_LIST.map(async (key) => {
      try {
        const res = await fetch(`${base}${key}.ogg`);
        if (!res.ok) return;
        const ab = await res.arrayBuffer();
        const buf = await this.ctx.decodeAudioData(ab);
        this.buffers.set(key, buf);
        this.stats.loadedClips = this.buffers.size;
        if (key === 'fist_saloon_piano') this._startSaloonLoop();
      } catch (_) { /* graceful synth fallback */ }
    }));
  }

  _startAmbientWind() {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = sr * 2;
    const buf = this.ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.025 * w) / 1.025;
      d[i] = last * 2.8;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 310;
    filt.Q.value = 1.4;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.07;
    src.connect(filt).connect(this.windGain).connect(this.masterGain);
    src.start();
  }

  _startSaloonLoop() {
    if (!this.ctx || this.saloonSource || !this.buffers.has('fist_saloon_piano')) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.get('fist_saloon_piano');
      src.loop = true;
      this.saloonGain = this.ctx.createGain();
      this.saloonGain.gain.value = 0.0;
      src.connect(this.saloonGain).connect(this.masterGain);
      src.start();
      this.saloonSource = src;
    } catch (_) {}
  }

  setAtmosphere(windIntensity = 0.1, saloonProximity = 0.0) {
    if (!this.ctx) return;
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(0.04 + windIntensity * 0.14, this.ctx.currentTime, 0.25);
    }
    if (this.saloonGain) {
      this.saloonGain.gain.setTargetAtTime(Math.max(0, Math.min(0.28, saloonProximity * 0.28)), this.ctx.currentTime, 0.35);
    }
  }

  async loadManifest() {
    this.stats.loaded = REAL_SFX_LIST.length;
    if (this.ctx) await this._preloadRealSfx();
  }

  updateSaloonMusic(distToSaloon) {
    const prox = Math.max(0, Math.min(1, 1 - distToSaloon / 42));
    this.setAtmosphere(0.18, prox);
  }

  playStep(sprinting = false) {
    this.playFootstep(sprinting ? 'sprint' : 'dirt');
  }

  playReal(key, vol = 0.72, rate = 1.0) {
    const aliases = {
      surv_wood_chop: 'surv_axe_swing',
      surv_ore_mine: 'surv_pick_clang',
      hnd_boom: 'hnd_grenade_boom',
      hnd_slide: 'hnd_combat_slide',
      hnd_bullet_hit: 'hnd_whip_hit',
      hnd_pickup: 'surv_loot',
      surv_eat: 'surv_loot',
      hnd_coin: 'surv_loot',
      melee_bite: 'rat_bite',
      melee_claw: 'dog_bite',
    };
    const resolved = aliases[key] || key;
    this.unlock();
    if (!this.ctx || this.muted) return false;
    const buf = this.buffers.get(resolved) || this.buffers.get(key);
    if (!buf) return false;
    // Per-clip anti-spam cooldown prevents overlapping audio bursts & harsh static!
    const now = this.ctx.currentTime;
    const isWildlife = resolved.startsWith('dog_') || resolved.startsWith('crow_') || resolved.startsWith('hawk_') || resolved.startsWith('amb_');
    const minGap = isWildlife ? 0.38 : 0.045;
    const prev = this.lastPlayTime.get(resolved) || 0;
    if (now - prev < minGap) return true;
    this.lastPlayTime.set(resolved, now);
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = Math.max(0.45, Math.min(1.6, rate));
      const g = this.ctx.createGain();
      const gainCap = isWildlife ? 0.55 : 0.88;
      g.gain.value = Math.max(0.02, Math.min(gainCap, vol));
      src.connect(g).connect(this.masterGain);
      src.start();
      this.stats.realPlays++;
      this.stats.lastClip = resolved;
      return true;
    } catch (_) {
      return false;
    }
  }

  _noiseBurst(dur, freq, q, vol) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.max(64, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(f).connect(g).connect(this.masterGain);
    src.start(now);
    this.stats.synthPlays++;
  }

  // Explicit Per-Attack & Wildlife Audio Dispatcher (GUARANTEES rat bites NEVER play gunshots!)
  playAttackSfx(sfxKey, vol = 0.7) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    this.stats.lastAttackSfx = sfxKey;
    if (sfxKey === 'gun_enemy') { this.playGunshot('enemy'); return; }
    if (sfxKey === 'explosion') { if (!this.playReal('hnd_grenade_boom', vol)) this._noiseBurst(0.55, 140, 0.8, vol); return; }
    if (sfxKey === 'rat_bite') {
      if (!this.playReal('rat_bite', vol, 1.18)) this._noiseBurst(0.09, 1450, 3.5, vol * 0.65);
      return;
    }
    if (sfxKey === 'dog_bite' || sfxKey === 'melee_claw') {
      if (!this.playReal('dog_bite', vol, 1.0)) this._noiseBurst(0.11, 680, 2.0, vol * 0.7);
      return;
    }
    if (sfxKey === 'dog_bark') { if (!this.playReal('dog_bark', vol, 0.95 + Math.random() * 0.15)) this._noiseBurst(0.12, 520, 2.2, vol * 0.6); return; }
    if (sfxKey === 'crow_caw') { if (!this.playReal('crow_caw', vol, 0.92 + Math.random() * 0.16)) this._noiseBurst(0.16, 1280, 4.0, vol * 0.45); return; }
    if (sfxKey === 'crow_flap') { if (!this.playReal('crow_flap', vol, 1.0)) this._noiseBurst(0.14, 340, 1.2, vol * 0.4); return; }
    if (sfxKey === 'hawk_screech') { if (!this.playReal('hawk_screech', vol, 1.0)) this._noiseBurst(0.22, 1850, 4.5, vol * 0.55); return; }
    if (sfxKey === 'horse_whinny') { if (!this.playReal('amb_horse', vol, 0.95 + Math.random() * 0.1)) this._noiseBurst(0.26, 780, 3.0, vol * 0.45); return; }
    if (sfxKey === 'fuse_hiss') { this._noiseBurst(0.32, 3400, 1.8, vol * 0.52); return; }
    if (sfxKey === 'void_warp') { this._noiseBurst(0.22, 2100, 5.2, vol * 0.6); return; }
    if (sfxKey === 'melee_slam') { this._noiseBurst(0.34, 110, 0.9, vol * 0.9); return; }
    if (sfxKey === 'shield_clang') { if (!this.playReal('surv_pick_clang', vol, 1.25)) this._noiseBurst(0.14, 2400, 6.0, vol * 0.6); return; }
    if (sfxKey === 'hex_cast') { if (!this.playReal('hnd_staff_fire', vol * 0.85, 1.15)) this._noiseBurst(0.22, 920, 3.0, vol * 0.5); return; }
    if (sfxKey === 'trap_snap') { if (!this.playReal('surv_pick_clang', vol, 0.85)) this._noiseBurst(0.10, 1600, 3.0, vol * 0.7); return; }
    if (sfxKey === 'wind_gust') { this._noiseBurst(0.28, 720, 1.4, vol * 0.65); return; }
    if (!this.playReal(sfxKey, vol)) this._noiseBurst(0.12, 520, 1.8, vol * 0.55);
  }

  playGunshot(type = 'revolver') {
    const map = {
      revolver:   'hnd_revolver_fire',
      winchester: 'hnd_winchester_fire',
      coachgun:   'hnd_coachgun_fire',
      shotgun:    'hnd_coachgun_fire',
      smgs:       'hnd_smg_fire',
      rifle:      'hnd_winchester_fire',
      bow:        'hnd_bow_fire',
      staff:      'hnd_staff_fire',
      basilissa:  'hnd_basilissa_attack',
      enemy:      'fist_enemy_shot',
    };
    const key = map[type] || 'hnd_revolver_fire';
    if (this.playReal(key, type === 'enemy' ? 0.42 : 0.78, 0.96 + Math.random() * 0.08)) return;
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(type === 'coachgun' ? 140 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.17);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.23);
    this._noiseBurst(0.2, 850, 0.8, 0.6);
  }

  playMelee(kind = 'axe') {
    const key = kind === 'whip' ? 'hnd_whip_swing' : kind === 'pickaxe' ? 'surv_pick_clang' : 'surv_axe_swing';
    if (this.playReal(key, 0.75)) return;
    this._noiseBurst(0.12, 420, 1.5, 0.45);
  }

  playFootstep(surface = 'dirt') {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const freq = surface === 'water' ? 680 : surface === 'wood' ? 280 : 190;
    this._noiseBurst(0.055, freq, 1.6, 0.14);
  }

  playChime(kind = 'discover') {
    if (kind === 'bell' && this.playReal('fist_town_bell', 0.55)) return;
    if (kind === 'loot' && this.playReal('surv_loot', 0.65)) return;
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = kind === 'loot' ? [523, 659] : kind === 'quest' ? [392, 523, 659, 784] : [330, 440, 554];
    freqs.forEach((fr, idx) => {
      const o = this.ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = fr;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.08);
      g.gain.linearRampToValueAtTime(0.22, now + idx * 0.08 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.42);
      o.connect(g).connect(this.masterGain);
      o.start(now + idx * 0.08);
      o.stop(now + idx * 0.08 + 0.45);
    });
  }

  playUiClick() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(620, now);
    o.frequency.exponentialRampToValueAtTime(240, now + 0.045);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.15, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    o.connect(g).connect(this.masterGain);
    o.start(now);
    o.stop(now + 0.055);
  }
}
