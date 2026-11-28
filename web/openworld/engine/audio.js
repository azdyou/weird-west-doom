// Procedural Web Audio Synthesizer for THE WEIRD WEST Continuous Open World
// Zero external audio dependencies; unlocks safely on first user gesture.

export class FrontierAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.windGain = null;
    this.noiseBuf = null;
    this.playCount = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.masterGain.connect(this.ctx.destination);

      // Shared 1.5s white-noise buffer for gunshots, wind, and footsteps
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 1.5);
      this.noiseBuf = this.ctx.createBuffer(1, len, sr);
      const ch = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;

      this._startAmbientWind();
    } catch {
      this.ctx = null;
    }
  }

  _startAmbientWind() {
    if (!this.ctx || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 340;
    bp.Q.value = 1.6;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.045;
    src.connect(bp);
    bp.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    src.start();
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.03);
    }
  }

  setWeatherIntensity(intensity = 0.2) {
    if (!this.windGain || !this.ctx) return;
    const g = 0.035 + Math.min(1, Math.max(0, intensity)) * 0.14;
    this.windGain.gain.setTargetAtTime(g, this.ctx.currentTime, 0.4);
  }

  playShot(weaponId = 'revolver', alt = false) {
    this.unlock();
    if (!this.ctx || !this.noiseBuf || this.muted) return;
    const now = this.ctx.currentTime;
    this.playCount++;

    // Noise burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    const dur = weaponId === 'shotgun' ? (alt ? 0.42 : 0.34) : weaponId === 'rifle' ? 0.24 : 0.18;
    filt.frequency.setValueAtTime(weaponId === 'shotgun' ? 1400 : 2800, now);
    filt.frequency.exponentialRampToValueAtTime(160, now + dur);

    const g = this.ctx.createGain();
    const peak = weaponId === 'shotgun' ? (alt ? 0.95 : 0.78) : 0.62;
    g.gain.setValueAtTime(peak, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Punchy low thump
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(weaponId === 'shotgun' ? 120 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
    og.gain.setValueAtTime(0.55, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playMelee(isPick = false) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this.playCount++;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isPick ? 'square' : 'sawtooth';
    osc.frequency.setValueAtTime(isPick ? 920 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(isPick ? 420 : 75, now + 0.11);
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playStep(surface = 'dirt') {
    if (!this.ctx || !this.noiseBuf || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = surface === 'water' ? 950 : surface === 'stone' ? 1200 : surface === 'wood' ? 420 : 620;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    src.start(now, Math.random() * 0.5, 0.07);
  }

  playChime(kind = 'discover') {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this.playCount++;
    const notes = kind === 'discover'
      ? [293.66, 349.23, 440.0, 587.33]   // D minor Western frontier chord
      : kind === 'occult'
      ? [220.0, 233.08, 329.63]           // Eerie minor-second occult sting
      : [440.0, 554.37];                  // Crisp loot/craft chime
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = kind === 'occult' ? 'sawtooth' : 'triangle';
      const t0 = now + idx * 0.08;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.18, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.52);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.55);
    });
  }

  playClick() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.04);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}
