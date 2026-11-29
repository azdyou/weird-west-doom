// ============================================================================
// THE WEIRD WEST — High Noon Drifter v1.2c + Guns of Eschaton Weapon Engine
// Integrates ALL 12 actual HND weapons & Survivalism harvesting tools with:
//   - Real multi-frame PNG animation sequences & exact Doom grAb offsets
//   - Guns of Eschaton individual 8-chamber Revolver cylinder (Lead/Silver/Salt),
//     manual hammer cocking, spent-casing extraction, and individual round loading
//   - High Noon Drifter special mechanics: Deadeye Quickdraw slow-time lock-on [Z],
//     Bullwhip projectile deflection [1 / RMB], Returning Boomerang loot-fetch [6],
//     Hat Throw enemy distraction [T], Combat Slide [W+C], Revolver Gun Spin [X],
//     and Mask of Basilissa demonic transformation [=]!
// ============================================================================

export const UNIFIED_WEAPONS = [
  {
    id: 'whip', key: '1', name: "Corzo's Bullwhip", itemId: 'wep_whip',
    ammoItem: null, magSize: 0, fireRate: 0.34, damage: 28, range: 6.2, spread: 0.04, pellets: 1,
    altDesc: 'Right-Lash & Deflect Projectiles', melee: true, deflects: true,
    idleSeq: 'whip_idle', fireSeq: 'whip_fire', altSeq: 'whip_alt', reloadSeq: null,
    fireSfx: 'hnd_whip_swing',
  },
  {
    id: 'revolver', key: '2', name: 'Thunderhawk .45', itemId: 'wep_revolver',
    ammoItem: 'ammo_lead', magSize: 8, fireRate: 0.30, damage: 36, range: 82, spread: 0.012, pellets: 1,
    altDesc: 'Quick Whip Deflect · [V] Cock · [G] Lead/Silver/Salt · [X] Spin',
    idleSeq: 'revolver_idle', fireSeq: 'revolver_fire', cockSeq: 'revolver_cock',
    reloadSeq: 'revolver_reload', spinSeq: 'revolver_spin', quickdrawSeq: 'revolver_quickdraw',
    fireSfx: 'hnd_revolver_fire',
  },
  {
    id: 'winchester', key: '3', name: 'Winchester Lever-Shotgun', itemId: 'wep_winchester',
    ammoItem: 'ammo_shells', magSize: 6, fireRate: 0.62, damage: 18, range: 44, spread: 0.068, pellets: 6,
    altDesc: 'Precision Slug Buckshot',
    idleSeq: 'winchester_idle', fireSeq: 'winchester_fire', reloadSeq: 'winchester_reload',
    fireSfx: 'hnd_winchester_fire',
  },
  {
    id: 'coachgun', key: '4', name: 'Coachgun Double-Barrel', itemId: 'wep_coachgun',
    ammoItem: 'ammo_shells', magSize: 2, fireRate: 0.45, damage: 21, range: 32, spread: 0.105, pellets: 8,
    altDesc: 'Twin-Barrel Devastation Blast',
    idleSeq: 'coachgun_idle', fireSeq: 'coachgun_fire', reloadSeq: 'coachgun_reload',
    fireSfx: 'hnd_coachgun_fire',
  },
  {
    id: 'smgs', key: '5', name: 'Dual Bandito SMGs', itemId: 'wep_smgs',
    ammoItem: 'ammo_smg', magSize: 32, fireRate: 0.11, damage: 14, range: 64, spread: 0.042, pellets: 1,
    altDesc: 'Twin Burst Spray',
    idleSeq: 'smgs_idle', fireSeq: 'smgs_fire', reloadSeq: 'smgs_reload',
    fireSfx: 'hnd_smg_fire',
  },
  {
    id: 'boomerang', key: '6', name: 'Returning Boomerang', itemId: 'wep_boomerang',
    ammoItem: null, magSize: 1, fireRate: 0.55, damage: 32, range: 45, spread: 0.01, pellets: 1,
    altDesc: 'Wide Loot-Retrieval Arc', projectile: 'boomerang',
    idleSeq: 'boomerang_idle', fireSeq: 'boomerang_fire', reloadSeq: null,
    fireSfx: 'hnd_boomerang_throw',
  },
  {
    id: 'bow', key: '7', name: 'Frontier Hunting Bow', itemId: 'wep_bow',
    ammoItem: 'ammo_arrows', magSize: 1, fireRate: 0.55, damage: 54, range: 95, spread: 0.004, pellets: 1,
    altDesc: 'Silent 2.2x Stealth Arrow', projectile: 'arrow', silent: true,
    idleSeq: 'bow_idle', fireSeq: 'bow_fire', reloadSeq: null,
    fireSfx: 'hnd_bow_fire',
  },
  {
    id: 'axe', key: '8', name: 'Woodsman Felling Axe', itemId: 'wep_axe',
    ammoItem: null, magSize: 0, fireRate: 0.44, damage: 34, range: 4.5, spread: 0.02, pellets: 1,
    altDesc: 'Heavy Tree-Felling Chop', melee: true, harvestTool: 'wood',
    idleSeq: 'axe_idle', fireSeq: 'axe_fire', reloadSeq: null,
    fireSfx: 'surv_axe_swing',
  },
  {
    id: 'pickaxe', key: '9', name: 'Prospector Pickaxe', itemId: 'wep_pickaxe',
    ammoItem: null, magSize: 0, fireRate: 0.46, damage: 30, range: 4.5, spread: 0.02, pellets: 1,
    altDesc: 'Deep Ore-Vein Strike', melee: true, harvestTool: 'ore',
    idleSeq: 'pickaxe_idle', fireSeq: 'pickaxe_fire', reloadSeq: null,
    fireSfx: 'surv_pick_clang',
  },
  {
    id: 'grenade', key: '0', name: 'Frontier Grenades', itemId: 'wep_grenade',
    ammoItem: 'ammo_grenades', magSize: 1, fireRate: 0.72, damage: 95, range: 40, spread: 0.01, pellets: 1,
    altDesc: 'Low-Bounce Roll Charge', projectile: 'grenade',
    idleSeq: 'grenade_idle', fireSeq: 'grenade_fire', reloadSeq: null,
    fireSfx: 'hnd_grenade_throw',
  },
  {
    id: 'staff', key: '-', name: 'Dark Occult Staff', itemId: 'wep_staff',
    ammoItem: 'ammo_fuel', magSize: 20, fireRate: 0.22, damage: 42, range: 52, spread: 0.03, pellets: 1,
    altDesc: 'Brimstone Wave', projectile: 'flame',
    idleSeq: 'staff_idle', fireSeq: 'staff_fire', reloadSeq: null,
    fireSfx: 'hnd_staff_fire',
  },
  {
    id: 'basilissa', key: '=', name: 'Mask of Basilissa', itemId: 'wep_basilissa',
    ammoItem: 'ammo_fuel', magSize: 0, fireRate: 0.34, damage: 64, range: 26, spread: 0.04, pellets: 1,
    altDesc: 'Transform Into Demon Basilissa', transform: true,
    idleSeq: 'basilissa_idle', fireSeq: 'basilissa_fire', reloadSeq: null,
    fireSfx: 'hnd_basilissa_attack',
  },
];

// Guns of Eschaton individual chamber codes
export const CHAMBER = { EMPTY: 0, LEAD: 1, SILVER: 2, SALT: 3, SPENT: 4 };
export const CHAMBER_LABELS = { 0: 'Empty', 1: '.45 Lead', 2: '.45 Silver', 3: '.45 Salt', 4: 'Spent Casing' };
export const CHAMBER_AMMO_ITEM = { 1: 'ammo_lead', 2: 'ammo_silver', 3: 'ammo_salt' };
export const AMMO_TYPES = {
  lead:   { code: 1, label: '.45 Lead',   itemId: 'ammo_lead' },
  silver: { code: 2, label: '.45 Silver', itemId: 'ammo_silver' },
  salt:   { code: 3, label: '.45 Salt',   itemId: 'ammo_salt' },
};

export class HndWeaponController {
  constructor() {
    this.manifest = null;
    this.images = new Map();
    this.loadedCount = 0;

    this.activeIdx = 1; // Starts holding High Noon Drifter Thunderhawk .45 Revolver!
    this.mags = { winchester: 6, coachgun: 2, smgs: 32, staff: 20 };

    // Guns of Eschaton 8-chamber Thunderhawk Cylinder
    this.chambers = [1, 1, 1, 1, 2, 2, 3, 1]; // 5 Lead, 2 Silver, 1 Salt loaded at start!
    this.cylIdx = 0;
    this.hammerCocked = true;
    this.selectedRoundType = CHAMBER.LEAD; // 1=Lead, 2=Silver, 3=Salt

    // Live Multi-Frame Sprite Animation State Machine
    this.animState = 'idle'; // idle | fire | alt | reload | cock | spin | quickdraw | hat
    this.animSeq = 'revolver_idle';
    this.animFrame = 0;
    this.animTimer = 0;
    this.animFrameDur = 0.055;
    this.cooldown = 0;
    this.recoil = 0;
    this.muzzleFlash = 0;
    this.switchProgress = 1.0;

    // ZScript-style Independent Left & Right PSprite Overlay Layers (Dual Bandito SMGs!)
    this.dualTurn = 0; // 0 = left hand next, 1 = right hand next
    this.dualLeft  = { firing: false, frame: 0, timer: 0, recoil: 0, muzzleFlash: 0 };
    this.dualRight = { firing: false, frame: 0, timer: 0, recoil: 0, muzzleFlash: 0 };

    // ULTRAKILL-Inspired Timed Parry & Hitstop + Whip Quick-Lash Overlay
    this.parryWindow = 0;
    this.parryCooldown = 0;
    this.parryFlash = 0;
    this.hitstopTimer = 0;
    this.whipOverlayTimer = 0;

    // High Noon Drifter Special Character Mechanics + ULTRAKILL Momentum Slide
    this.quickdrawActive = false;
    this.quickdrawTimer = 0;
    this.quickdrawTargets = []; // Array<{ foeId, name }>
    this.basilissaActive = false;
    this.basilissaTimer = 0;
    this.slideTimer = 0;
    this.slideDir = { x: 0, z: 0 };
    this.slideSpeed = 0;
    this.boomerangOut = false;
    this.hatOut = false;
    this.hatOverlayTimer = 0;
    this.crouching = false;

    // Live 3D World Projectiles (Boomerang, Thrown Hat, Arrows, Grenades, Flames, Enemy Fireballs!)
    this.projectiles = [];
    // Live Visual World FX (Explosions, Woodchips, Sparks, Muzzle Pops)
    this.effects = [];
  }

  async loadAssets() {
    try {
      const res = await fetch('/openworld/assets/hnd/hnd_manifest.json');
      if (!res.ok) return;
      this.manifest = await res.json();
      const entries = Object.keys(this.manifest.frames);
      await Promise.all(entries.map((fn) => new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          this.images.set(fn, img);
          this.loadedCount = this.images.size;
          resolve();
        };
        img.onerror = () => resolve();
        img.src = `/openworld/assets/hnd/${fn}`;
      })));
    } catch (_) {}
  }

  getActive() {
    return UNIFIED_WEAPONS[this.activeIdx] || UNIFIED_WEAPONS[1];
  }

  selectByIndex(idx, inv) {
    if (idx < 0 || idx >= UNIFIED_WEAPONS.length) return false;
    const wep = UNIFIED_WEAPONS[idx];
    if (inv && wep.itemId && !inv.has(wep.itemId)) return false;
    this.activeIdx = idx;
    this.animState = 'idle';
    this.animSeq = wep.idleSeq;
    this.animFrame = 0;
    this.cooldown = 0.16;
    this.switchProgress = 0.0;
    this.dualLeft.firing = false; this.dualLeft.frame = 0; this.dualLeft.recoil = 0; this.dualLeft.muzzleFlash = 0;
    this.dualRight.firing = false; this.dualRight.frame = 0; this.dualRight.recoil = 0; this.dualRight.muzzleFlash = 0;
    return true;
  }

  selectById(id, inv) {
    const idx = UNIFIED_WEAPONS.findIndex((w) => w.id === id);
    if (idx >= 0) return this.selectByIndex(idx, inv);
    return false;
  }

  playAnim(state, seqName, frameDur = 0.055) {
    const frames = this.manifest?.seqs?.[seqName];
    this.animState = state;
    this.animSeq = seqName;
    this.animFrame = 0;
    this.animTimer = 0;
    this.animFrameDur = frameDur;
    if (!frames || frames.length === 0) {
      this.animState = 'idle';
      this.animSeq = this.getActive().idleSeq;
    }
  }

  getCurrentSpriteInfo() {
    // Hat throw overlay momentarily overrides left hand if active
    const seq = this.hatOverlayTimer > 0 ? 'hat_throw' : (this.animSeq || this.getActive().idleSeq);
    const list = this.manifest?.seqs?.[seq] || this.manifest?.seqs?.[this.getActive().idleSeq];
    if (!list || list.length === 0) return null;
    const idx = Math.min(list.length - 1, Math.max(0, this.animFrame));
    const fn = list[idx];
    const img = this.images.get(fn);
    const meta = this.manifest?.frames?.[fn];
    if (!img || !meta) return null;
    return { fn, img, meta, seq, frameIdx: idx, frameCount: list.length };
  }

  getLoadedChamberCount() {
    return this.chambers.filter((c) => c === CHAMBER.LEAD || c === CHAMBER.SILVER || c === CHAMBER.SALT).length;
  }

  getCurrentChamber() {
    return this.chambers[this.cylIdx];
  }

  cycleRevolverAmmoType(audio) {
    this.selectedRoundType = (this.selectedRoundType % 3) + 1;
    audio?.playUiClick();
    return CHAMBER_LABELS[this.selectedRoundType];
  }

  cockHammer(audio) {
    if (this.getActive().id !== 'revolver') return false;
    this.hammerCocked = true;
    this.playAnim('cock', 'revolver_cock', 0.055);
    audio?.playReal('hnd_revolver_cock', 0.72);
    return true;
  }

  triggerGunSpin(audio) {
    if (this.getActive().id !== 'revolver') return false;
    this.playAnim('spin', 'revolver_spin', 0.065);
    audio?.playReal('hnd_revolver_spin', 0.7);
    return true;
  }

  // Guns of Eschaton Revolver Reload (ejects spent casings & loads chosen Lead/Silver/Salt rounds!)
  // or standard magazine/shell reload for Winchester, Coachgun, Dual SMGs, Dark Staff
  reload(inv, audio) {
    const wep = this.getActive();
    if (wep.id === 'revolver') {
      const ammoItem = CHAMBER_AMMO_ITEM[this.selectedRoundType];
      let loaded = 0;
      let ejected = 0;
      for (let i = 0; i < 8; i++) {
        if (this.chambers[i] === CHAMBER.SPENT) {
          this.chambers[i] = CHAMBER.EMPTY;
          ejected++;
        }
        if (this.chambers[i] === CHAMBER.EMPTY && inv.has(ammoItem, 1)) {
          inv.removeItem(ammoItem, 1);
          this.chambers[i] = this.selectedRoundType;
          loaded++;
        }
      }
      if (loaded > 0 || ejected > 0) {
        this.hammerCocked = true;
        this.playAnim('reload', 'revolver_reload', 0.068);
        this.cooldown = 0.78;
        audio?.playReal('hnd_revolver_open', 0.68);
        setTimeout(() => audio?.playReal('hnd_revolver_load', 0.65), 220);
        setTimeout(() => audio?.playReal('hnd_revolver_close', 0.68), 520);
        return `Thunderhawk: ejected ${ejected}, loaded ${loaded} ${CHAMBER_LABELS[this.selectedRoundType]}`;
      }
      return `Cylinder full or out of ${CHAMBER_LABELS[this.selectedRoundType]}`;
    }

    if (!wep.ammoItem || wep.magSize <= 1) return null;
    const cur = this.mags[wep.id] ?? 0;
    const need = wep.magSize - cur;
    if (need <= 0) return null;
    const avail = inv.count(wep.ammoItem);
    const take = Math.min(need, avail);
    if (take <= 0) return 'Out of ammunition!';
    inv.removeItem(wep.ammoItem, take);
    this.mags[wep.id] = cur + take;
    if (wep.reloadSeq) this.playAnim('reload', wep.reloadSeq, 0.075);
    this.cooldown = 0.65;
    if (wep.id === 'winchester') audio?.playReal('hnd_shell_load', 0.72);
    else if (wep.id === 'coachgun') audio?.playReal('hnd_coachgun_open', 0.72);
    else if (wep.id === 'smgs') audio?.playReal('hnd_smg_reload', 0.72);
    return `Reloaded ${wep.name} (${this.mags[wep.id]}/${wep.magSize})`;
  }

  startQuickdraw(audio) {
    if (this.quickdrawActive) return false;
    this.quickdrawActive = true;
    this.quickdrawTimer = 4.2;
    this.quickdrawTargets = [];
    this.quickdrawBurstQueue = [];
    this.quickdrawBurstTimer = 0;
    this.activeIdx = 1; // Draw Thunderhawk Revolver in HND QDRW stance!
    this.playAnim('quickdraw', 'revolver_quickdraw', 0.07);
    audio?.playReal('hnd_quickdraw_slow', 0.72);
    audio?.playReal('hnd_quickdraw_bell', 0.62);
    return true;
  }

  toggleBasilissa(inv, audio) {
    if (this.basilissaActive) {
      this.basilissaActive = false;
      this.basilissaTimer = 0;
      return 'Mask of Basilissa sealed.';
    }
    if (!inv.has('ammo_fuel', 5)) return 'Need 5 Brimstone Essence to awaken Basilissa!';
    inv.removeItem('ammo_fuel', 5);
    this.basilissaActive = true;
    this.basilissaTimer = 18.0;
    this.activeIdx = UNIFIED_WEAPONS.findIndex((w) => w.id === 'basilissa');
    this.playAnim('fire', 'basilissa_fire', 0.065);
    audio?.playReal('hnd_basilissa_morph', 0.85);
    return 'MASK OF BASILISSA AWAKENED! (+45% Speed, +80% Demon Claw Power!)';
  }

  startCombatSlide(dirX, dirZ, audio) {
    if (this.slideTimer > 0) return false;
    const len = Math.hypot(dirX, dirZ);
    const nx = len > 0.01 ? dirX / len : 0;
    const nz = len > 0.01 ? dirZ / len : -1;
    this.slideTimer = 0.68;
    this.slideDir = { x: nx, z: nz };
    this.slideSpeed = 14.8; // Crisp ULTRAKILL-inspired slide burst momentum!
    audio?.playReal('hnd_combat_slide', 0.72);
    return true;
  }

  triggerParrySuccess(audio) {
    this.hitstopTimer = 0.085; // 85ms crunchy ULTRAKILL hitstop freeze!
    this.parryFlash = 0.30;
    this.parryWindow = 0;
    audio?.playReal('hnd_quickdraw_bell', 0.85) || audio?.playUiClick();
  }

  triggerWhipParryOverlay(audio) {
    if (this.parryCooldown > 0) return false;
    this.parryWindow = 0.32; // Generous 320ms HND Bullwhip parry window!
    this.parryCooldown = 0.42;
    this.whipOverlayTimer = 0.34;
    this.playAnim('alt', 'whip_alt', 0.046);
    audio?.playReal('hnd_whip_swing', 0.78);
    return true;
  }

  _updateDualLayer(layer, dt) {
    layer.recoil = Math.max(0, layer.recoil - dt * 6.4);
    layer.muzzleFlash = Math.max(0, layer.muzzleFlash - dt * 14.0);
    if (!layer.firing) return;
    const seq = this.manifest?.seqs?.smg_single_fire;
    layer.timer += dt;
    if (layer.timer >= 0.044) {
      layer.timer -= 0.044;
      layer.frame++;
      if (!seq || layer.frame >= seq.length) {
        layer.firing = false;
        layer.frame = 0;
      }
    }
  }

  getDualDrawInfo() {
    if (this.getActive().id !== 'smgs' || this.animState === 'reload') return null;
    const seq = this.manifest?.seqs?.smg_single_fire;
    const idleFn = this.manifest?.seqs?.smgs_idle?.[0] || 'smg0a0.png';
    if (!seq || seq.length === 0) return null;
    const pickLayer = (layer) => {
      const fn = layer.firing ? seq[Math.min(seq.length - 1, Math.max(0, layer.frame))] : idleFn;
      const img = this.images.get(fn);
      const meta = this.manifest?.frames?.[fn];
      if (!img || !meta) return null;
      return { img, w: meta.w, h: meta.h, recoil: layer.recoil, muzzleFlash: layer.muzzleFlash, firing: layer.firing };
    };
    const left = pickLayer(this.dualLeft);
    const right = pickLayer(this.dualRight);
    if (!left || !right) return null;
    return { left, right };
  }

  update(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.recoil = Math.max(0, this.recoil - dt * 5.2);
    this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 11.5);
    this.switchProgress = Math.min(1.0, this.switchProgress + dt * 5.6);
    this.hatOverlayTimer = Math.max(0, this.hatOverlayTimer - dt);
    this.whipOverlayTimer = Math.max(0, this.whipOverlayTimer - dt);
    this.parryWindow = Math.max(0, this.parryWindow - dt);
    this.parryCooldown = Math.max(0, this.parryCooldown - dt);
    this.parryFlash = Math.max(0, this.parryFlash - dt);
    this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    this.slideTimer = Math.max(0, this.slideTimer - dt);
    if (this.slideTimer <= 0) this.slideSpeed = Math.max(0, this.slideSpeed - dt * 24);

    // Advance independent ZScript-style Left & Right PSprite layers!
    this._updateDualLayer(this.dualLeft, dt);
    this._updateDualLayer(this.dualRight, dt);

    if (this.basilissaActive) {
      this.basilissaTimer -= dt;
      if (this.basilissaTimer <= 0) this.basilissaActive = false;
    }

    // Advance multi-frame weapon sprite animation
    if (this.animState !== 'idle') {
      const seq = this.manifest?.seqs?.[this.animSeq];
      this.animTimer += dt;
      if (this.animTimer >= this.animFrameDur) {
        this.animTimer -= this.animFrameDur;
        this.animFrame++;
        if (!seq || this.animFrame >= seq.length) {
          this.animState = 'idle';
          this.animSeq = this.getActive().idleSeq;
          this.animFrame = 0;
        }
      }
    }

    // Advance short-lived 3D effects (explosions, woodchips, sparks)
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.life -= dt;
      fx.wy += (fx.vy || 0) * dt;
      if (fx.gravity) fx.vy -= fx.gravity * dt;
      fx.wx += (fx.vx || 0) * dt;
      fx.wz += (fx.vz || 0) * dt;
      if (fx.life <= 0) this.effects.splice(i, 1);
    }
  }

  // ---- Unified Controller Facade for Main Loop, HUD & Save/Load ----
  async load() { return this.loadAssets(); }
  get currentSlot() { return this.activeIdx; }
  get state() { return this.animState; }
  get cylIndex() { return this.cylIdx; }
  get revolverCocked() { return this.hammerCocked; }
  get drawProgress() { return Math.max(0, Math.min(1, this.switchProgress)); }
  get recoilKick() { return this.recoil; }
  get hatActive() { return this.hatOut; }
  set hatActive(v) { this.hatOut = !!v; }
  get selectedAmmoType() {
    return this.selectedRoundType === 2 ? 'silver' : this.selectedRoundType === 3 ? 'salt' : 'lead';
  }
  get cylinder() {
    const names = ['empty', 'lead', 'silver', 'salt', 'spent'];
    return this.chambers.map((c) => names[c] || 'empty');
  }
  get magAmmo() {
    return { ...this.mags, revolver: this.getLoadedChamberCount() };
  }

  getWeaponDef() {
    const w = this.getActive();
    const kind = w.harvestTool ? 'tool' : w.melee ? 'melee' : w.projectile === 'boomerang' ? 'boomerang'
      : w.projectile === 'arrow' ? 'arrow' : w.projectile === 'grenade' ? 'grenade'
      : w.projectile === 'flame' || w.transform ? 'staff' : 'gun';
    return {
      ...w,
      key: w.id,
      kind,
      dmg: w.damage,
      mag: w.magSize,
      auto: w.id === 'smgs',
      source: w.harvestTool ? 'Survivalism' : 'High Noon Drifter',
    };
  }

  selectSlot(idx, audio) {
    if (this.selectByIndex(idx)) {
      audio?.playUiClick();
      return true;
    }
    return false;
  }

  cycleAmmoType(toastFn) {
    const lbl = this.cycleRevolverAmmoType();
    toastFn?.(`Cylinder round type: ${lbl}`);
  }

  toggleQuickdraw(audio, toastFn) {
    if (this.quickdrawActive) {
      this.quickdrawActive = false;
      this.quickdrawTimer = 0;
      toastFn?.('Quickdraw ended.');
    } else {
      this.startQuickdraw(audio);
      toastFn?.('QUICKDRAW DEADEYE — sweep targets & fire!');
    }
  }

  spinWeapon(audio) { return this.triggerGunSpin(audio); }

  activateMaskOfBasilissa(audio, toastFn) {
    this.basilissaActive = !this.basilissaActive;
    this.basilissaTimer = this.basilissaActive ? 18.0 : 0;
    if (this.basilissaActive) {
      this.activeIdx = UNIFIED_WEAPONS.findIndex((w) => w.id === 'basilissa');
      this.playAnim('fire', 'basilissa_fire', 0.065);
      audio?.playReal('hnd_basilissa_morph', 0.85);
      toastFn?.('MASK OF BASILISSA AWAKENED! (+60% Weapon Power!)');
    } else {
      toastFn?.('Mask of Basilissa sealed.');
    }
  }

  startSlide(audio) { return this.startCombatSlide(0, -1, audio); }

  getTimeScale() { return this.quickdrawActive ? 0.18 : 1.0; }

  getDrawInfo() {
    const sp = this.getCurrentSpriteInfo();
    if (!sp) return null;
    const { img, meta } = sp;
    const isStandard = (meta.w <= 260 && meta.h <= 165);
    return { img, w: meta.w, h: meta.h, xoff: meta.xoff || 0, yoff: meta.yoff || 0, isStandard };
  }

  fire(inv, audio, isAlt = false, toastFn = null) {
    if (this.cooldown > 0) return null;
    const def = this.getWeaponDef();

    // 1. Thunderhawk Revolver (Guns of Eschaton 8-chamber Lead/Silver/Salt cylinder!)
    if (def.key === 'revolver') {
      if (isAlt) {
        // Right-Click quick-whip timed ULTRAKILL parry & melee lash while holding Revolver!
        this.triggerWhipParryOverlay(audio);
        this.cooldown = 0.34;
        return { kind: 'melee', weapon: 'whip', dmg: 26, parryActive: true, isQuickWhip: true };
      }
      const ch = this.chambers[this.cylIdx];
      if (ch === CHAMBER.EMPTY || ch === CHAMBER.SPENT) {
        let found = -1;
        for (let i = 1; i <= 8; i++) {
          const ci = (this.cylIdx + i) % 8;
          if (this.chambers[ci] >= 1 && this.chambers[ci] <= 3) { found = ci; break; }
        }
        if (found < 0) {
          audio?.playReal('hnd_revolver_cock', 0.45);
          toastFn?.('Thunderhawk cylinder empty — press [R] to reload!');
          return null;
        }
        this.cylIdx = found;
      }
      const round = this.chambers[this.cylIdx];
      this.chambers[this.cylIdx] = CHAMBER.SPENT;
      this.cylIdx = (this.cylIdx + 1) % 8;
      this.hammerCocked = false;
      this.cooldown = def.fireRate;
      this.recoil = 1.0;
      this.muzzleFlash = 1.0;
      this.playAnim('fire', def.fireSeq, 0.050);
      audio?.playReal(def.fireSfx, 0.78) || audio?.playGunshot('revolver');
      const ammoType = round === CHAMBER.SILVER ? 'silver' : round === CHAMBER.SALT ? 'salt' : 'lead';
      return { kind: 'gun', weapon: 'revolver', dmg: def.dmg, pellets: 1, spread: def.spread, ammoType };
    }

    // 2. Magazine firearms (Winchester, Coachgun, Independent-Layer Dual SMGs!)
    if (def.kind === 'gun') {
      const cur = this.mags[def.key] ?? 0;
      if (cur <= 0) {
        const msg = this.reload(inv, audio);
        if (msg) toastFn?.(msg);
        return null;
      }
      if (def.key === 'smgs') {
        const twin = isAlt && cur >= 2;
        const spend = twin ? 2 : 1;
        this.mags.smgs = cur - spend;
        this.cooldown = twin ? 0.17 : def.fireRate;
        this.recoil = twin ? 0.85 : 0.48;
        this.muzzleFlash = 1.0;
        if (twin) {
          this.dualLeft.firing = true;  this.dualLeft.frame = 1;  this.dualLeft.timer = 0;  this.dualLeft.recoil = 1.0;  this.dualLeft.muzzleFlash = 1.0;
          this.dualRight.firing = true; this.dualRight.frame = 1; this.dualRight.timer = 0; this.dualRight.recoil = 1.0; this.dualRight.muzzleFlash = 1.0;
        } else {
          const layer = this.dualTurn === 0 ? this.dualLeft : this.dualRight;
          this.dualTurn = 1 - this.dualTurn;
          layer.firing = true; layer.frame = 1; layer.timer = 0; layer.recoil = 1.0; layer.muzzleFlash = 1.0;
        }
        audio?.playReal(def.fireSfx, 0.76) || audio?.playGunshot('smgs');
        return { kind: 'gun', weapon: 'smgs', dmg: def.dmg, pellets: spend, spread: twin ? def.spread * 1.35 : def.spread, hand: twin ? 'both' : (this.dualTurn === 1 ? 'left' : 'right') };
      }
      const spend = (def.key === 'coachgun' && isAlt && cur >= 2) ? 2 : 1;
      this.mags[def.key] = cur - spend;
      this.cooldown = def.fireRate;
      this.recoil = spend > 1 ? 1.5 : 1.0;
      this.muzzleFlash = 1.0;
      this.playAnim('fire', def.fireSeq, 0.052);
      audio?.playReal(def.fireSfx, 0.78) || audio?.playGunshot(def.key);
      return { kind: 'gun', weapon: def.key, dmg: def.dmg, pellets: def.pellets * spend, spread: def.spread };
    }

    // 3. Survivalism Harvesting Tools (Woodsman's Axe & Prospector's Pickaxe)
    if (def.kind === 'tool') {
      this.cooldown = def.fireRate;
      this.recoil = 0.6;
      this.playAnim('fire', def.fireSeq, 0.056);
      audio?.playReal(def.fireSfx, 0.75) || audio?.playMelee(def.key);
      return { kind: 'tool', weapon: def.key, dmg: def.dmg };
    }

    // 4. Corzo's Bullwhip (Authentic HND wide-arc -24/0/+24 deg projectile parry + melee lash!)
    if (def.key === 'whip') {
      this.cooldown = def.fireRate;
      this.recoil = 0.55;
      this.parryWindow = 0.32; // Generous 320ms reliable timed parry window!
      this.parryCooldown = 0.36;
      this.playAnim(isAlt ? 'alt' : 'fire', (isAlt && def.altSeq) ? def.altSeq : def.fireSeq, 0.048);
      audio?.playReal(def.fireSfx, 0.80);
      return { kind: 'melee', weapon: 'whip', dmg: isAlt ? def.dmg * 1.15 : def.dmg, parryActive: true, range: def.range };
    }

    // 5. Boomerang / Bow / Grenades / Dark Staff / Basilissa
    if (def.ammoItem && !inv.has(def.ammoItem, 1)) {
      toastFn?.(`Out of ${def.ammoItem}!`);
      return null;
    }
    if (def.ammoItem) inv.removeItem(def.ammoItem, 1);
    this.cooldown = def.fireRate;
    this.recoil = 0.7;
    this.playAnim('fire', (isAlt && def.altSeq) ? def.altSeq : def.fireSeq, 0.055);
    audio?.playReal(def.fireSfx, 0.76);
    return { kind: def.kind, weapon: def.key, dmg: def.dmg, pellets: 1, spread: def.spread };
  }

  serialize() {
    return {
      activeIdx: this.activeIdx,
      mags: { ...this.mags },
      chambers: [...this.chambers],
      cylIdx: this.cylIdx,
      selectedRoundType: this.selectedRoundType,
    };
  }

  deserialize(d) {
    if (!d) return;
    if (typeof d.activeIdx === 'number') this.activeIdx = d.activeIdx;
    if (d.mags) this.mags = { ...this.mags, ...d.mags };
    if (Array.isArray(d.chambers) && d.chambers.length === 8) this.chambers = [...d.chambers];
    if (typeof d.cylIdx === 'number') this.cylIdx = d.cylIdx % 8;
    if (typeof d.selectedRoundType === 'number') this.selectedRoundType = d.selectedRoundType;
  }
}
