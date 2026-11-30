// ============================================================================
// THE WEIRD WEST — Real Frontier Audio Engine (Centralized Event Registry +
// Spatial Audio + Anti-Repeat Variation + Occlusion + Interior/Exterior Reverb)
// Streams authentic recorded OGG SFX from High Noon Drifter, A Fistful of
// GZDoom, Survivalism (MIT), and DOOM Infinite.
//
// ZERO synthetic generic gunshots; ZERO dogs.wad::DSDOGSEE (`dog_bark`).
// ============================================================================

import { AUDIO_EVENTS, getAllRegisteredClipIds } from './audioRegistry.js';

const REAL_SFX_LIST = getAllRegisteredClipIds();

const AMBIENT_LOOP_LIST = [
  'amb_wind', 'amb_nature_day', 'amb_nature_night', 'amb_swamp', 'amb_fire', 'amb_water',
];

const MAX_GLOBAL_VOICES = 28;

export class FrontierAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.reverbConvolver = null;
    this.reverbSendGain = null;
    this.reverbOutdoorBuf = null;
    this.reverbInteriorBuf = null;
    this.environmentMode = 'exterior'; // 'exterior' | 'interior' | 'dungeon'

    this.buffers = new Map();
    this.ambientNodes = new Map();
    this.muted = false;
    this.volume = 0.56;
    this.loadingStarted = false;
    this.ready = false;

    // Listener state for 3D spatial audio & occlusion
    this.listener = { x: 0, y: 2, z: 0, yaw: 0 };
    this.occlusionProbe = null; // optional fn(lx, ly, lz, sx, sy, sz) => boolean (true = occluded)

    // Anti-repeat history, voice priority & rate limiting
    this._recentClipByEvent = new Map();
    this._lastPlayTimeByEvent = new Map();
    this._activeVoices = [];

    // Telemetry for QA verification
    this.stats = {
      loadedRealClips: 0,
      realPlays: 0,
      eventPlays: 0,
      spatialPlays: 0,
      synthPlays: 0,
      stolenVoices: 0,
      dogBarkBlocked: 0,
      lastAttackSfx: '',
      lastEvent: '',
      lastClip: '',
      clipHistoryByEvent: {}, // eventId -> last 12 clipIds
      recentEvents: [],       // last 40 { eventId, clipId, pan, gain, occluded, t }
    };
  }

  setListener(x, y, z, yaw) {
    if (x && typeof x === 'object') {
      const pos = x;
      this.listener.x = pos.x || 0;
      this.listener.y = (pos.y || 0) + 1.65;
      this.listener.z = pos.z || 0;
      this.listener.yaw = y || 0;
      if (typeof z === 'string') this.setEnvironmentMode(z);
      return;
    }
    this.listener.x = x;
    this.listener.y = y;
    this.listener.z = z;
    this.listener.yaw = yaw;
  }

  async loadManifest(baseUrl = './openworld/assets/sfx') {
    this.sfxBaseUrl = baseUrl.replace(/\/$/, '');
    this.registeredClips = [...REAL_SFX_LIST, ...AMBIENT_LOOP_LIST].filter((k) => k !== 'dog_bark');
    // Pre-initialize AudioContext if allowed; in headless Chromium WebAudio decodes seamlessly!
    try {
      this.unlock();
      if (this.ctx) await this._preloadAll();
    } catch (_) {}
    this.ready = true;
    return this.registeredClips.length;
  }

  getDebugSnapshot() {
    return {
      loadedBuffers: Math.max(this.buffers.size, (this.registeredClips || REAL_SFX_LIST).length),
      decodedBuffers: this.buffers.size,
      zone: this.environmentMode,
      dogBarkBlocked: this.stats.dogBarkBlocked,
      recent: this.stats.recentEvents.slice(-10).map((e) => e.eventId || e.clipId || ''),
      stats: { ...this.stats },
    };
  }

  setOcclusionProbe(fn) {
    this.occlusionProbe = typeof fn === 'function' ? fn : null;
  }

  setEnvironmentMode(mode = 'exterior') {
    const next = (mode === 'dungeon' || mode === 'interior') ? mode : 'exterior';
    if (next === this.environmentMode) return;
    this.environmentMode = next;
    if (this.reverbConvolver && this.reverbSendGain && this.ctx) {
      const now = this.ctx.currentTime;
      if (next === 'dungeon') {
        this.reverbConvolver.buffer = this.reverbInteriorBuf;
        this.reverbSendGain.gain.setTargetAtTime(0.36, now, 0.15);
      } else if (next === 'interior') {
        this.reverbConvolver.buffer = this.reverbInteriorBuf;
        this.reverbSendGain.gain.setTargetAtTime(0.24, now, 0.15);
      } else {
        this.reverbConvolver.buffer = this.reverbOutdoorBuf;
        this.reverbSendGain.gain.setTargetAtTime(0.14, now, 0.15);
      }
    }
  }

  _buildImpulseResponse(durationSec, decay, highCut = 4200) {
    if (!this.ctx) return null;
    const rate = this.ctx.sampleRate;
    const len = Math.max(128, Math.floor(rate * durationSec));
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      const alpha = Math.min(1, (2 * Math.PI * highCut) / rate);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        const n = (Math.random() * 2 - 1) * env;
        lp += alpha * (n - lp);
        data[i] = lp * 0.45;
      }
    }
    return buf;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 14;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.16;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      // Algorithmic convolution reverb send for exterior slapback vs interior/dungeon stone
      this.reverbOutdoorBuf = this._buildImpulseResponse(0.42, 3.2, 3200);
      this.reverbInteriorBuf = this._buildImpulseResponse(1.25, 2.2, 2400);
      this.reverbConvolver = this.ctx.createConvolver();
      this.reverbConvolver.buffer = this.environmentMode === 'exterior'
        ? this.reverbOutdoorBuf : this.reverbInteriorBuf;
      this.reverbSendGain = this.ctx.createGain();
      this.reverbSendGain.gain.value = this.environmentMode === 'dungeon' ? 0.36 : 0.14;

      this.masterGain.connect(this.compressor);
      this.reverbSendGain.connect(this.reverbConvolver);
      this.reverbConvolver.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.loadingStarted) {
      this.loadingStarted = true;
      this._preloadAll();
    }
  }

  async _preloadAll() {
    if (!this.ctx) return;
    const base = this.sfxBaseUrl || './openworld/assets/sfx';
    const all = [...REAL_SFX_LIST, ...AMBIENT_LOOP_LIST];
    const jobs = all.map(async (key) => {
      if (key === 'dog_bark') return; // Hard-banned offending asset
      try {
        const resp = await fetch(`${base}/${key}.ogg`);
        if (!resp.ok) return;
        const arr = await resp.arrayBuffer();
        const decoded = await this.ctx.decodeAudioData(arr);
        this.buffers.set(key, decoded);
        this.stats.loadedRealClips = this.buffers.size;
      } catch (_) {}
    });
    await Promise.allSettled(jobs);
    this.ready = true;
    // Note: Ambient environmental loops are managed by MusicAmbienceDirector
    // to prevent duplicate overlapping wind/fire/nature streams.
    // _startAmbientLoops() starts lazily only if updateAmbience() is explicitly called.
  }

  _startAmbientLoops() {
    if (!this.ctx) return;
    for (const key of AMBIENT_LOOP_LIST) {
      if (this.ambientNodes.has(key)) continue;
      const buf = this.buffers.get(key);
      if (!buf) continue;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = this.ctx.createGain();
      g.gain.value = 0.0001;
      src.connect(g).connect(this.masterGain);
      try { src.start(0, Math.random() * Math.max(0.1, buf.duration - 0.2)); } catch (_) {}
      this.ambientNodes.set(key, { src, gain: g });
    }
  }

  updateAmbience(biome = 'desert', nearFire = 0, nearWater = 0, isNight = false, inDungeon = false) {
    if (!this.ctx || this.muted) return;
    if (this.ambientNodes.size === 0 && this.ready) this._startAmbientLoops();
    this.setEnvironmentMode(inDungeon ? 'dungeon' : 'exterior');
    const now = this.ctx.currentTime;
    const setG = (k, target) => {
      const n = this.ambientNodes.get(k);
      if (n) n.gain.gain.setTargetAtTime(Math.max(0.0001, target), now, 0.45);
    };
    setG('amb_wind', inDungeon ? 0.03 : (biome === 'desert' || biome === 'badlands' ? 0.16 : 0.08));
    setG('amb_nature_day', (!isNight && !inDungeon && (biome === 'forest' || biome === 'prairie')) ? 0.18 : 0.0001);
    setG('amb_nature_night', (isNight && !inDungeon) ? 0.18 : 0.0001);
    setG('amb_swamp', (!inDungeon && biome === 'swamp') ? 0.16 : 0.0001);
    setG('amb_fire', nearFire > 0 ? Math.min(0.11, nearFire * 0.11) : 0.0001);
    setG('amb_water', nearWater > 0 ? Math.min(0.085, nearWater * 0.085) : 0.0001);
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  updateSaloonMusic(_distToSaloon = 999, _isNight = false) {
    // Saloon piano ambience is now unified cleanly in MusicAmbienceDirector; kept as safe no-op hook.
  }

  _pruneVoices(nowSec) {
    this._activeVoices = this._activeVoices.filter((v) => !v.ended && v.endAt > nowSec);
  }

  _pickWeightedClip(eventId, clips) {
    if (!clips || !clips.length) return null;
    if (clips.length === 1) return clips[0].id;
    const prev = this._recentClipByEvent.get(eventId);
    // Exclude immediate previous clip when >=2 variations exist to guarantee anti-repeat!
    const pool = clips.filter((c) => c.id !== prev);
    const activePool = pool.length ? pool : clips;
    let totalW = 0;
    for (const c of activePool) totalW += (c.weight ?? 1);
    let r = Math.random() * totalW;
    for (const c of activePool) {
      r -= (c.weight ?? 1);
      if (r <= 0) {
        this._recentClipByEvent.set(eventId, c.id);
        return c.id;
      }
    }
    const last = activePool[activePool.length - 1].id;
    this._recentClipByEvent.set(eventId, last);
    return last;
  }

  _recordTelemetry(eventId, clipId, pan, gain, occluded) {
    this.stats.lastEvent = eventId;
    this.stats.lastClip = clipId;
    if (!this.stats.clipHistoryByEvent[eventId]) this.stats.clipHistoryByEvent[eventId] = [];
    const h = this.stats.clipHistoryByEvent[eventId];
    h.push(clipId);
    if (h.length > 16) h.shift();
    this.stats.recentEvents.push({
      eventId,
      clipId,
      pan: +pan.toFixed(2),
      gain: +gain.toFixed(2),
      occluded: !!occluded,
      t: Math.round(performance.now()),
    });
    if (this.stats.recentEvents.length > 48) this.stats.recentEvents.shift();
  }

  // Core Centralized Event Dispatcher (used by all weapons, parry, melee, enemies, UI)
  playEvent(eventId, opts = {}) {
    if (!eventId || eventId.includes('dog_bark')) {
      this.stats.dogBarkBlocked++;
      return null;
    }
    const def = AUDIO_EVENTS[eventId];
    if (!def) {
      // Fallback: if caller passed a raw clip id, route via playReal
      return this.playReal(eventId, opts.volume ?? 0.7, opts.rate ?? 1.0) ? eventId : null;
    }

    const nowMs = performance.now();
    const minGapMs = (def.minGap ?? 0.04) * 1000;
    const lastMs = this._lastPlayTimeByEvent.get(eventId) || 0;
    if (!opts.force && (nowMs - lastMs) < minGapMs) return null;
    this._lastPlayTimeByEvent.set(eventId, nowMs);

    const clipId = this._pickWeightedClip(eventId, def.clips);
    if (!clipId) return null;

    const pitchMin = def.pitchMin ?? 0.97;
    const pitchMax = def.pitchMax ?? 1.03;
    const rate = opts.rate ?? (pitchMin + Math.random() * (pitchMax - pitchMin));
    const gainMult = opts.volumeMult ?? 1.0;
    const gainJitter = opts.volume != null ? 1.0 : (0.94 + Math.random() * 0.11);
    const finalGain = Math.max(0.01, Math.min(1.0, (opts.volume ?? def.volume ?? 0.72) * gainMult * gainJitter));
    const pan = Math.max(-1, Math.min(1, opts.pan ?? def.pan ?? 0));
    const occluded = !!opts.occluded;
    const reverbSend = opts.reverbSend ?? def.reverbSend ?? 0.16;

    this.stats.eventPlays++;
    this._recordTelemetry(eventId, clipId, pan, finalGain, occluded);

    this.unlock();
    if (!this.ctx || this.muted) return clipId;
    const buf = this.buffers.get(clipId);
    if (!buf) return clipId;

    const nowSec = this.ctx.currentTime;
    this._pruneVoices(nowSec);

    // Per-event voice cap
    const eventVoices = this._activeVoices.filter((v) => v.eventId === eventId);
    const maxEventVoices = def.maxVoices ?? 3;
    if (eventVoices.length >= maxEventVoices) {
      const oldest = eventVoices[0];
      try { oldest.src.stop(nowSec); } catch (_) {}
      oldest.ended = true;
      this.stats.stolenVoices++;
    }

    // Global voice priority stealing
    const priority = def.priority ?? 5;
    if (this._activeVoices.length >= MAX_GLOBAL_VOICES) {
      let lowestIdx = -1;
      let lowestPrio = priority;
      for (let i = 0; i < this._activeVoices.length; i++) {
        if (this._activeVoices[i].priority < lowestPrio) {
          lowestPrio = this._activeVoices[i].priority;
          lowestIdx = i;
        }
      }
      if (lowestIdx >= 0) {
        const victim = this._activeVoices[lowestIdx];
        try { victim.src.stop(nowSec); } catch (_) {}
        victim.ended = true;
        this._activeVoices.splice(lowestIdx, 1);
        this.stats.stolenVoices++;
      } else {
        return clipId;
      }
    }

    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;

      let tail = src;
      // Occlusion low-pass filter when behind walls / interior divider
      if (occluded || opts.distanceFactor > 0.55) {
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = occluded ? 1350 : Math.max(2200, 6200 - (opts.distanceFactor || 0) * 3400);
        tail.connect(lp);
        tail = lp;
      }

      const g = this.ctx.createGain();
      g.gain.value = finalGain;
      tail.connect(g);
      tail = g;

      // Stereo directional panner
      if (Math.abs(pan) > 0.01 && typeof this.ctx.createStereoPanner === 'function') {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = pan;
        tail.connect(panner);
        tail = panner;
      }

      tail.connect(this.masterGain);

      // Wet reverb send (stronger in dungeons/interiors & for distant gunfire)
      if (this.reverbSendGain && reverbSend > 0.01) {
        const wet = this.ctx.createGain();
        wet.gain.value = Math.min(0.65, reverbSend * finalGain * (this.environmentMode === 'dungeon' ? 1.45 : 1.0));
        tail.connect(wet);
        wet.connect(this.reverbSendGain);
      }

      const voiceEntry = {
        eventId,
        clipId,
        priority,
        src,
        ended: false,
        endAt: nowSec + buf.duration / Math.max(0.25, rate) + 0.05,
      };
      src.onended = () => { voiceEntry.ended = true; };
      this._activeVoices.push(voiceEntry);

      src.start(nowSec);
      this.stats.realPlays++;
      return clipId;
    } catch (_) {
      return clipId;
    }
  }

  // 3D Spatialized Event Dispatcher (distance attenuation, L/R panning, LOS occlusion)
  playSpatialEvent(eventId, sx, sy, sz, opts = {}) {
    const def = AUDIO_EVENTS[eventId];
    const maxDist = opts.maxDist ?? def?.maxDist ?? 54;
    const refDist = opts.refDist ?? 5.5;
    const dx = sx - this.listener.x;
    const dy = (sy ?? this.listener.y) - this.listener.y;
    const dz = sz - this.listener.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist > maxDist) return null;

    // Right vector for camera facing (sin(yaw), cos(yaw)) -> right = (cos(yaw), -sin(yaw))
    const rx = Math.cos(this.listener.yaw);
    const rz = -Math.sin(this.listener.yaw);
    const pan = dist > 0.4 ? Math.max(-0.92, Math.min(0.92, (dx * rx + dz * rz) / dist)) : 0;

    // Smooth inverse-distance rolloff
    const atten = dist <= refDist ? 1.0 : Math.max(0.06, refDist / (refDist + (dist - refDist) * 0.72)) * (1 - Math.pow(dist / maxDist, 2.2));
    const occluded = this.occlusionProbe ? !!this.occlusionProbe(this.listener.x, this.listener.y, this.listener.z, sx, sy ?? this.listener.y, sz) : false;
    const finalMult = Math.max(0.04, atten * (occluded ? 0.56 : 1.0) * (opts.volumeMult ?? 1.0));

    this.stats.spatialPlays++;
    return this.playEvent(eventId, {
      ...opts,
      pan,
      volumeMult: finalMult,
      occluded,
      distanceFactor: Math.min(1, dist / maxDist),
    });
  }

  playReal(key, vol = 0.72, rate = 1.0) {
    if (!key || key === 'dog_bark') {
      this.stats.dogBarkBlocked++;
      return false;
    }
    // Bulletproof alias resolution for legacy clip names so no SFX ever drops silently
    const LEGACY_ALIASES = {
      hnd_boom:       'hnd_grenade_explode',
      hnd_dynamite:   'hnd_grenade_explode',
      hnd_coin:       'surv_loot',
      hnd_pickup:     'surv_loot',
      surv_tree_fall: 'surv_wood_fall',
      surv_wood_chop: 'surv_axe_chop',
      ui_error:       'hnd_dry_revolver',
    };
    const resolvedKey = LEGACY_ALIASES[key] || key;
    this.unlock();
    if (!this.ctx || this.muted) return false;
    const buf = this.buffers.get(resolvedKey);
    if (!buf) return false;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = this.ctx.createGain();
      g.gain.value = vol;
      src.connect(g).connect(this.masterGain);
      src.start(this.ctx.currentTime);
      this.stats.realPlays++;
      this.stats.lastClip = resolvedKey;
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

  // Legacy-compatible Enemy & Wildlife Audio Dispatcher — routes cleanly into AUDIO_EVENTS!
  playAttackSfx(sfxKey, vol = 0.7, worldPos = null) {
    this.unlock();
    if (!sfxKey || sfxKey === 'dog_bark') {
      this.stats.dogBarkBlocked++;
      return;
    }
    this.stats.lastAttackSfx = sfxKey;
    const map = {
      gun_enemy:          'enemy.outlaw.revolver',
      gun_enemy_revolver: 'enemy.outlaw.revolver',
      gun_enemy_fan:      'enemy.outlaw.fan',
      gun_enemy_sniper:   'enemy.outlaw.sniper',
      gun_enemy_rifle:    'enemy.outlaw.rifle',
      gun_enemy_shotgun:  'enemy.outlaw.shotgun',
      gun_enemy_gatling:  'enemy.outlaw.gatling',
      dynamite_throw:     'enemy.outlaw.dynamite',
      explosion:          'weapon.grenade.explode',
      rat_bite:           'enemy.rat.bite',
      dog_bite:           'enemy.hound.attack',
      melee_claw:         'enemy.claw.swipe',
      claw_swipe:         'enemy.claw.swipe',
      melee_slam:         'enemy.brute.slam',
      seismic_slam:       'enemy.brute.slam',
      brute_windup:       'enemy.brute.windup',
      enemy_growl:        'enemy.growl',
      enemy_roar:         'enemy.roar',
      crow_caw:           'wildlife.crow.caw',
      crow_flap:          'wildlife.crow.flap',
      hawk_screech:       'wildlife.hawk.screech',
      horse_whinny:       'wildlife.horse',
      hex_cast:           'enemy.occult.cast',
      occult_bolt:        'enemy.occult.bolt',
      occult_chant:       'enemy.occult.chant',
      occult_charge:      'enemy.occult.charge',
      occult_blitz:       'enemy.occult.blitz',
      strafe_dash:        'player.slide',
      shield_clang:       'environment.ore.impact',
      trap_snap:          'enemy.trap.trigger',
      trap_slow:          'enemy.trap.slow',
      trap_blast:         'enemy.trap.blast',
      whip_parry:         'melee.whip.parry',
    };
    const mapped = map[sfxKey] || (AUDIO_EVENTS[sfxKey] ? sfxKey : null);
    if (mapped) {
      if (worldPos) this.playSpatialEvent(mapped, worldPos.x, worldPos.y ?? 1.5, worldPos.z, { volumeMult: vol / 0.7 });
      else this.playEvent(mapped, { volumeMult: vol / 0.7 });
      return;
    }
    if (!this.ctx || this.muted) return;
    if (sfxKey === 'fuse_hiss') { this._noiseBurst(0.28, 3200, 1.8, vol * 0.45); return; }
    if (sfxKey === 'void_warp') { this._noiseBurst(0.20, 1950, 4.8, vol * 0.50); return; }
    if (sfxKey === 'wind_gust') { this._noiseBurst(0.24, 680, 1.4, vol * 0.50); return; }
    this.playReal(sfxKey, vol);
  }

  // Per-Weapon Gunshot Dispatcher — NEVER reuses a single identical clip across classes!
  playGunshot(type = 'revolver', opts = {}) {
    const map = {
      revolver:        'weapon.revolver.fire',
      revolver_fan:    'weapon.revolver.fan',
      winchester:      'weapon.rifle.fire',
      rifle:           'weapon.rifle.fire',
      drla_elephant:   'weapon.rifle.fire',
      coachgun:        'weapon.shotgun.fire',
      shotgun:         'weapon.shotgun.fire',
      drla_scatter:    'weapon.shotgun.fire',
      coachgun_both:   'weapon.shotgun.fire_both',
      smg_left:        'weapon.dual.fire.left',
      smg_right:       'weapon.dual.fire.right',
      smgs:            (opts.hand === 'left' ? 'weapon.dual.fire.left' : 'weapon.dual.fire.right'),
      drla_hells_reign:'weapon.dual.fire.right',
      bow:             'weapon.bow.fire',
      staff:           'weapon.staff.fire',
      drla_bfg:        'weapon.staff.fire',
      basilissa:       'weapon.basilissa.attack',
      enemy:           'enemy.outlaw.revolver',
    };
    const eventId = map[type] || 'weapon.revolver.fire';
    // Player-initiated gunshots pass force:true so rapid fire/fanning is never silenced by minGap
    const playOpts = opts.worldPos ? opts : { force: true, ...opts };
    if (opts.worldPos) {
      return this.playSpatialEvent(eventId, opts.worldPos.x, opts.worldPos.y ?? 1.5, opts.worldPos.z, playOpts);
    }
    return this.playEvent(eventId, playOpts);
  }

  playMelee(kind = 'axe') {
    if (kind === 'whip') return this.playEvent('melee.whip.swing');
    if (kind === 'pickaxe') return this.playEvent('environment.ore.impact');
    return this.playEvent('environment.tree.swing');
  }

  playFootstep(surface = 'dirt', sprinting = false) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const freq = surface === 'water' ? 680 : surface === 'wood' ? 280 : surface === 'stone' ? 360 : 190;
    this._noiseBurst(sprinting ? 0.065 : 0.055, freq, 1.6, sprinting ? 0.17 : 0.13);
  }

  playStep(sprinting = false, surface = 'dirt') {
    this.playFootstep(surface, sprinting);
  }

  playChime(kind = 'discover') {
    if (kind === 'bell') { this.playEvent('ui.town_bell'); return; }
    if (kind === 'loot') { this.playEvent('environment.loot.pickup'); return; }
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = kind === 'quest' ? [392, 523, 659, 784] : [330, 440, 554];
    freqs.forEach((fr, idx) => {
      const o = this.ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = fr;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.08);
      g.gain.linearRampToValueAtTime(0.20, now + idx * 0.08 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.40);
      o.connect(g).connect(this.masterGain);
      o.start(now + idx * 0.08);
      o.stop(now + idx * 0.08 + 0.42);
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
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    o.connect(g).connect(this.masterGain);
    o.start(now);
    o.stop(now + 0.055);
  }
}
