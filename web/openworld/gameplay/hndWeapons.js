// ============================================================================
// THE WEIRD WEST — High Noon Drifter v1.2c + Guns of Eschaton Weapon Engine
//   - Starting Firearm: ONLY basic Thunderhawk .45 Revolver (slot 0 / Key [1])!
//     All other firearms/occult weapons acquired naturally via shops, crafting,
//     world stashes, quests, and boss/enemy drops!
//   - Corzo's Bullwhip: Dedicated Quick-Melee & ULTRAKILL Timed Parry action
//     ([F] or [RMB]), REMOVED from firearm slots/wheel, ZERO ammo cost,
//     strict 220ms parry window (NO hold-to-block, NO failed-parry immunity!),
//     authentic HND whip animation & DFLCT1/2 parry audio + hit-stop + stagger!
//   - Frame-synced distinct weapon audio via Centralized Audio Event Registry,
//     including independent Left & Right Dual SMG audio & PSprite layers!
// ============================================================================

export const UNIFIED_WEAPONS = [
  {
    id: 'revolver', key: '1', name: 'R&C Thunderhawk .45', itemId: 'wep_revolver',
    isFirearm: true, starterOwned: true,
    ammoItem: 'ammo_lead', magSize: 8, fireRate: 0.30, fanFireRate: 0.14, damage: 36, range: 82, spread: 0.012, pellets: 1,
    ammoIcon: 'ammo_revolver', yAdjust: 14,
    altDesc: 'Rapid-Click Fan-the-Hammer · [F/RMB] Tekaiti Whip Parry · [V] Spin · [X] Lead/Silver/Salt · [Q] Quickdraw',
    idleSeq: 'revolver_idle', fireSeq: 'revolver_fire', fanSeq: 'revolver_fan', drySeq: 'revolver_dry',
    cockSeq: 'revolver_cock', reloadSeq: 'revolver_reload', spinSeq: 'revolver_spin', quickdrawSeq: 'revolver_quickdraw',
    fireEvent: 'weapon.revolver.fire',
  },
  {
    id: 'winchester', key: '2', name: 'Cintia 1901 Lever-Shotgun', itemId: 'wep_winchester',
    isFirearm: true, starterOwned: false,
    ammoItem: 'ammo_shells', magSize: 10, fireRate: 0.62, damage: 18, range: 44, spread: 0.062, pellets: 6,
    ammoIcon: 'ammo_shell', yAdjust: 30,
    altDesc: 'Lever-Spin Buckshot & Interruptible Shell Reload · [F/RMB] Whip Parry',
    idleSeq: 'winchester_idle', fireSeq: 'winchester_fire', reloadSeq: 'winchester_reload',
    fireEvent: 'weapon.rifle.fire',
  },
  {
    id: 'coachgun', key: '3', name: 'Montaraz 1899 Coachgun', itemId: 'wep_coachgun',
    isFirearm: true, starterOwned: false,
    ammoItem: 'ammo_shells', magSize: 2, fireRate: 0.45, damage: 21, range: 32, spread: 0.105, pellets: 8,
    ammoIcon: 'ammo_shell', yAdjust: 32,
    altDesc: 'Twin-Barrel Break-Action Blast (Tap [R] mid-reload for 3rd Bonus Shell!)',
    idleSeq: 'coachgun_idle', fireSeq: 'coachgun_fire', reloadSeq: 'coachgun_reload',
    fireEvent: 'weapon.shotgun.fire',
  },
  {
    id: 'smgs', key: '4', name: 'M-12 Grasa x2', itemId: 'wep_smgs',
    isFirearm: true, starterOwned: false,
    ammoItem: 'ammo_smg', magSize: 60, fireRate: 0.10, damage: 15, range: 64, spread: 0.042, pellets: 1,
    ammoIcon: 'ammo_smg', yAdjust: 12,
    altDesc: 'Akimbo Independent Left/Right Twin Spray · [RMB] Twin-Barrel Burst',
    idleSeq: 'smgs_idle', fireSeq: 'smgs_fire', reloadSeq: 'smgs_reload',
    fireEvent: 'weapon.dual.fire.left',
  },
  {
    id: 'boomerang', key: '5', name: 'Nimurdal Boomerang', itemId: 'wep_boomerang',
    isFirearm: false, starterOwned: false,
    ammoItem: null, magSize: 1, fireRate: 0.55, damage: 38, range: 48, spread: 0.01, pellets: 1,
    ammoIcon: 'wep_boomerang', yAdjust: 6,
    altDesc: 'Spirit Boomerang — Slices Foes & Returns to Hand', projectile: 'boomerang',
    idleSeq: 'boomerang_idle', emptySeq: 'boomerang_empty', fireSeq: 'boomerang_fire', catchSeq: 'boomerang_catch', reloadSeq: null,
    fireEvent: 'weapon.boomerang.throw',
  },
  {
    id: 'bow', key: '6', name: 'Heki Hunting Bow', itemId: 'wep_bow',
    isFirearm: false, starterOwned: false,
    ammoItem: 'ammo_arrows', magSize: 1, fireRate: 0.55, damage: 64, range: 95, spread: 0.004, pellets: 1,
    ammoIcon: 'ammo_arrow', yAdjust: 6,
    altDesc: 'Silent 2.2x Stealth Arrow · [Z] Sight Scope', projectile: 'arrow', silent: true,
    idleSeq: 'bow_idle', drawSeq: 'bow_draw', fireSeq: 'bow_fire', reloadSeq: null,
    fireEvent: 'weapon.bow.fire',
  },
  {
    id: 'axe', key: '7', name: 'Woodsman Felling Axe', itemId: 'wep_axe',
    isFirearm: false, starterOwned: true,
    ammoItem: null, magSize: 0, fireRate: 0.44, damage: 34, range: 4.5, spread: 0.02, pellets: 1,
    ammoIcon: 'wep_axe', yAdjust: 0,
    altDesc: 'Heavy Tree-Felling Chop (Survivalism Tool)', melee: true, harvestTool: 'wood',
    idleSeq: 'axe_idle', fireSeq: 'axe_fire', reloadSeq: null,
    fireEvent: 'environment.tree.swing',
  },
  {
    id: 'pickaxe', key: '8', name: 'Prospector Pickaxe', itemId: 'wep_pickaxe',
    isFirearm: false, starterOwned: true,
    ammoItem: null, magSize: 0, fireRate: 0.46, damage: 30, range: 4.5, spread: 0.02, pellets: 1,
    ammoIcon: 'wep_pickaxe', yAdjust: 0,
    altDesc: 'Deep Ore-Vein Strike (Survivalism Tool)', melee: true, harvestTool: 'ore',
    idleSeq: 'pickaxe_idle', fireSeq: 'pickaxe_fire', reloadSeq: null,
    fireEvent: 'environment.ore.impact',
  },
  {
    id: 'grenade', key: '9', name: 'V45 Grenades', itemId: 'wep_grenade',
    isFirearm: false, starterOwned: false,
    ammoItem: 'ammo_grenades', magSize: 1, fireRate: 0.72, damage: 110, range: 40, spread: 0.01, pellets: 1,
    ammoIcon: 'ammo_grenade', yAdjust: 24,
    altDesc: 'Pull-Pin High-Explosive Shrapnel Charge', projectile: 'grenade',
    idleSeq: 'grenade_idle', fireSeq: 'grenade_fire', reloadSeq: null,
    fireEvent: 'weapon.grenade.throw',
  },
  {
    id: 'staff', key: '0', name: 'Gate of Anthrakia', itemId: 'wep_staff',
    isFirearm: false, starterOwned: false,
    ammoItem: 'ammo_fuel', magSize: 20, fireRate: 0.24, damage: 46, range: 52, spread: 0.03, pellets: 1,
    ammoIcon: 'ammo_occult', yAdjust: 4,
    altDesc: 'Cursed Brimstone Flame Stream & Spinning Fire Ring', projectile: 'flame',
    idleSeq: 'staff_idle', fireSeq: 'staff_fire', altSeq: 'staff_alt', reloadSeq: null,
    fireEvent: 'weapon.staff.fire',
  },
  {
    id: 'basilissa', key: '-', name: 'Mask of Basilissa', itemId: 'wep_basilissa',
    isFirearm: false, starterOwned: false,
    ammoItem: 'ammo_fuel', magSize: 0, fireRate: 0.34, damage: 72, range: 28, spread: 0.04, pellets: 1,
    ammoIcon: 'ammo_occult', yAdjust: 8, demonYAdjust: 26,
    altDesc: 'Transform Into Demon Queen Basilissa (Horns + Bone Whip + Hellfire!)', transform: true,
    idleSeq: 'basilissa_idle', summonSeq: 'basilissa_summon', demonIdleSeq: 'basilissa_demon_idle',
    fireSeq: 'basilissa_fire', fireRightSeq: 'basilissa_fire_r', reloadSeq: null,
    fireEvent: 'weapon.basilissa.attack',
  },
];

// Dedicated Quick-Melee & ULTRAKILL Parry Whip Specification (NOT a firearm slot!)
export const DEDICATED_WHIP_DEF = Object.freeze({
  id: 'whip',
  name: 'Tekaiti Bullwhip',
  keybind: 'F / RMB',
  ammoCost: 0,
  damage: 32,
  parryCounterDamage: 45,
  range: 6.8,
  parryWindowSec: 0.24,      // Crisp timed parry window (no hold-to-block!)
  cooldownSec: 0.38,         // Snappy recovery prevents spam immunity while feeling responsive
  hitstopSec: 0.075,         // Crisp ULTRAKILL freeze frame
  parryHealHp: 18,           // Momentum heal reward on successful parry
  staggerSec: 1.9,           // Enemy stagger + counter vulnerability window
  counterDmgMult: 1.75,      // Bonus follow-up firearm damage on staggered foe
  yAdjust: 4,
  seqPrimary: 'whip_left',
  seqSwing: 'whip_right',
  seqBonePrimary: 'whip_bone_left',
  seqBoneSwing: 'whip_bone_right',
});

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

    // Slot 0 = R&C Thunderhawk .45 Revolver (ONLY starting firearm!)
    this.activeIdx = 0;
    this.mags = { winchester: 10, coachgun: 2, smgs: 60, staff: 20 };

    // Guns of Eschaton 8-chamber Thunderhawk Cylinder
    this.chambers = [1, 1, 1, 1, 1, 1, 2, 2]; // 6 Lead, 2 Silver loaded at start
    this.cylIdx = 0;
    this.hammerCocked = true;
    this.selectedRoundType = CHAMBER.LEAD;
    this.fanWindowTimer = 0;
    this.isFanning = false;
    this.coachExtraLoaded = false;

    // Live Multi-Frame Sprite Animation State Machine
    this.animState = 'idle';
    this.animSeq = 'revolver_idle';
    this.animFrame = 0;
    this.animTimer = 0;
    this.animFrameDur = 0.055;
    this.cooldown = 0;
    this.recoil = 0;
    this.muzzleFlash = 0;
    this.switchProgress = 1.0;

    // ZScript-style Independent Left & Right PSprite Overlay Layers (M-12 Grasa x2!)
    this.dualTurn = 0;
    this.dualLeft  = { firing: false, frame: 0, timer: 0, recoil: 0, muzzleFlash: 0 };
    this.dualRight = { firing: false, frame: 0, timer: 0, recoil: 0, muzzleFlash: 0 };

    // Dedicated Quick-Melee Tekaiti Bullwhip (+ Bone Whip when Demon Basilissa active!)
    this.whip = {
      active: false,
      boneMode: false,
      seq: DEDICATED_WHIP_DEF.seqPrimary,
      frame: 0,
      timer: 0,
      frameDur: 0.052,
      swingDuration: 0,
      recoveryTimer: 0,      // Failed-parry vulnerability recovery (NO immunity!)
      parryWindow: 0,        // Strictly 0.22s from discrete press — NEVER refreshed by holding key!
      cooldown: 0,
      keyHeld: false,        // Enforces discrete button press (NO hold-to-block!)
      parriedThisSwing: false,
      totalSwings: 0,
      totalParries: 0,
      totalMeleeHits: 0,
      totalFailedParrySwings: 0,
      parryFlashEnabled: true,
    };

    // Legacy alias mirrors kept synced for HUD & tests
    this.parryWindow = 0;
    this.parryCooldown = 0;
    this.parryFlash = 0;
    this.parryBannerTimer = 0;
    this.parryBannerText = '';
    this.hitstopTimer = 0;
    this.whipOverlayTimer = 0;
    this.cameraShake = 0;

    // High Noon Drifter v1.2c Signature Abilities + 3 Golden Quickdraw Charges (QDCHARG0..2)
    this.quickdrawActive = false;
    this.quickdrawTimer = 0;
    this.quickdrawTargets = [];
    this.qdCharges = 3.0;       // 0..3 golden Quickdraw bullets (recharged via kills, parries, time)
    this.qdMaxCharges = 3.0;
    this.basilissaActive = false;
    this.basilissaTimer = 0;
    this.basilissaAltHand = 0;
    this.slideTimer = 0;
    this.slideDir = { x: 0, z: 0 };
    this.slideSpeed = 0;
    this.boomerangOut = false;
    this.bowZoom = false;
    this.hatOut = false;
    this.hatOverlayTimer = 0;
    this.crouching = false;

    this.projectiles = [];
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
    return UNIFIED_WEAPONS[this.activeIdx] || UNIFIED_WEAPONS[0];
  }

  getOwnedSlots(inv) {
    if (!inv) return UNIFIED_WEAPONS.map((_, i) => i);
    const owned = [];
    for (let i = 0; i < UNIFIED_WEAPONS.length; i++) {
      const w = UNIFIED_WEAPONS[i];
      if (!w.itemId || inv.has(w.itemId)) owned.push(i);
    }
    return owned.length ? owned : [0];
  }

  getIdleSeqForActive() {
    const wep = this.getActive();
    if (wep.id === 'boomerang' && this.boomerangOut && wep.emptySeq) return wep.emptySeq;
    if (wep.id === 'basilissa' && this.basilissaActive && wep.demonIdleSeq) return wep.demonIdleSeq;
    return wep.idleSeq;
  }

  selectByIndex(idx, inv) {
    if (idx < 0 || idx >= UNIFIED_WEAPONS.length) return false;
    const wep = UNIFIED_WEAPONS[idx];
    if (inv && wep.itemId && !inv.has(wep.itemId)) return false;
    this.activeIdx = idx;
    this.bowZoom = false;
    this.fanWindowTimer = 0;
    this.isFanning = false;
    this.animState = 'idle';
    this.animSeq = this.getIdleSeqForActive();
    this.animFrame = 0;
    this.cooldown = 0.14;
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

  cycleOwnedWeapon(dir, inv, audio) {
    const owned = this.getOwnedSlots(inv);
    if (owned.length <= 1) return false;
    const curPos = Math.max(0, owned.indexOf(this.activeIdx));
    const nextIdx = owned[(curPos + dir + owned.length) % owned.length];
    if (this.selectByIndex(nextIdx, inv)) {
      audio?.playUiClick();
      return true;
    }
    return false;
  }

  cycleOwnedSlot(dir, inv, audio) {
    return this.cycleOwnedWeapon(dir, inv, audio);
  }

  addQuickdrawCharge(amount = 0.65) {
    this.qdCharges = Math.min(this.qdMaxCharges, (this.qdCharges || 0) + amount);
  }

  triggerHatThrowAnim() {
    this.hatOut = true;
    this.hatOverlayTimer = 0.44;
    this.playAnim('hat', 'hat_throw', 0.036);
  }

  onBoomerangCaught(audio) {
    this.boomerangOut = false;
    if (this.getActive().id === 'boomerang') {
      this.playAnim('catch', 'boomerang_catch', 0.055);
    }
    audio?.playReal?.('hnd_boomerang_catch', 0.62);
  }

  toggleBowZoom(audio) {
    if (this.getActive().id !== 'bow') {
      this.bowZoom = false;
      return false;
    }
    this.bowZoom = !this.bowZoom;
    audio?.playReal?.('hnd_bow_draw', 0.50);
    return this.bowZoom;
  }

  needsReload(inv = null) {
    const wep = this.getActive();
    if (!wep || !wep.magSize || wep.magSize <= 1) return false;
    if (wep.id === 'revolver') {
      return this.getLoadedChamberCount() <= 0;
    }
    const cur = this.mags[wep.id] ?? 0;
    if (cur > 0) return false;
    return !inv || !wep.ammoItem || inv.count(wep.ammoItem) > 0;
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
      this.animSeq = this.getIdleSeqForActive();
    }
  }

  getCurrentSpriteInfo() {
    const idleSeq = this.getIdleSeqForActive();
    const seq = this.hatOverlayTimer > 0 ? 'hat_throw' : (this.animSeq || idleSeq);
    const list = this.manifest?.seqs?.[seq] || this.manifest?.seqs?.[idleSeq];
    if (!list || list.length === 0) return null;
    const idx = Math.min(list.length - 1, Math.max(0, this.animFrame));
    const fn = list[idx];
    const img = this.images.get(fn);
    const meta = this.manifest?.frames?.[fn];
    if (!img || !meta) return null;
    return { fn, img, meta, seq, frameIdx: idx, frameCount: list.length };
  }

  // Independent Dedicated Whip Overlay Sprite Info (renders cleanly with firearm dropped below viewport!)
  getWhipOverlayDrawInfo() {
    if (!this.whip.active && this.whipOverlayTimer <= 0) return null;
    const rawSeq = this.manifest?.seqs?.[this.whip.seq] || this.manifest?.seqs?.whip_left || this.manifest?.seqs?.whip_right;
    if (!rawSeq || rawSeq.length === 0) return null;
    const isRightSwing = this.whip.seq.includes('right');
    // Skip floating cropped windup frames (whpla0/b0) on left swing so EVERY rendered frame anchors flush to edge!
    const seq = (!isRightSwing && rawSeq.length >= 4) ? rawSeq.slice(2) : rawSeq;
    const idx = Math.min(seq.length - 1, Math.max(0, Math.floor((this.whip.frame / Math.max(1, rawSeq.length)) * seq.length)));
    const fn = seq[idx];
    const img = this.images.get(fn);
    const meta = this.manifest?.frames?.[fn];
    if (!img || !meta) return null;
    return {
      fn, img, w: meta.w, h: meta.h, xoff: meta.xoff || 0, yoff: meta.yoff || 0,
      yAdjust: DEDICATED_WHIP_DEF.yAdjust,
      frameIdx: idx,
      frameCount: seq.length,
      progress: (idx + (this.whip.timer / Math.max(0.01, this.whip.frameDur))) / Math.max(1, seq.length),
      isRightSwing,
      boneMode: !!this.whip.boneMode,
      parryActive: this.whip.parryWindow > 0,
      parried: this.whip.parriedThisSwing,
    };
  }

  // Trigger Dedicated Quick-Melee Tekaiti Bullwhip (+ Bone Whip when Basilissa Demon active!)
  triggerWhipMeleeParry(audio, opts = {}) {
    if (typeof opts === 'function') opts = {};
    if (opts && opts.fromKeyHold && this.whip.keyHeld) return null; // NO hold-to-block!
    if (this.whip.cooldown > 0) return null;
    if (opts && opts.fromKeyHold) this.whip.keyHeld = true;

    const isBone = this.basilissaActive || this.basilissaTimer > 0;
    this.whip.active = true;
    this.whip.boneMode = isBone;
    this.whip.seq = isBone
      ? ((this.whip.totalSwings % 2 === 0) ? DEDICATED_WHIP_DEF.seqBonePrimary : DEDICATED_WHIP_DEF.seqBoneSwing)
      : ((this.whip.totalSwings % 2 === 0) ? DEDICATED_WHIP_DEF.seqPrimary : DEDICATED_WHIP_DEF.seqSwing);
    this.whip.frame = 0;
    this.whip.timer = 0;
    this.whip.swingDuration = 0.28;
    this.whip.parryWindow = DEDICATED_WHIP_DEF.parryWindowSec;
    this.whip.cooldown = DEDICATED_WHIP_DEF.cooldownSec;
    this.whip.recoveryTimer = DEDICATED_WHIP_DEF.cooldownSec - DEDICATED_WHIP_DEF.parryWindowSec;
    this.whip.parriedThisSwing = false;
    this.whip.totalSwings++;

    this.parryWindow = this.whip.parryWindow;
    this.parryCooldown = this.whip.cooldown;
    this.whipOverlayTimer = 0.28;
    this.recoil = Math.max(this.recoil, 0.30);

    audio?.playEvent('melee.whip.swing', { force: true });
    return {
      kind: 'whip_quick_melee',
      weapon: 'whip',
      dmg: isBone ? Math.round(DEDICATED_WHIP_DEF.damage * 1.45) : DEDICATED_WHIP_DEF.damage,
      boneLifesteal: isBone ? 10 : 0,
      range: DEDICATED_WHIP_DEF.range,
      parryActive: true,
      ammoCost: 0,
    };
  }

  releaseWhipKey() {
    this.whip.keyHeld = false;
  }

  // Called ONLY when a valid parryable projectile or parryable enemy melee intersects the active 220ms window!
  triggerParrySuccess(audio, label = '+ PARRY!') {
    this.whip.parriedThisSwing = true;
    this.whip.parryWindow = 0;
    this.whip.totalParries++;
    this.parryWindow = 0;
    this.hitstopTimer = DEDICATED_WHIP_DEF.hitstopSec; // 75ms crunchy ULTRAKILL hitstop!
    this.parryFlash = this.whip.parryFlashEnabled ? 0.20 : 0.0;
    this.parryBannerTimer = 1.05;
    this.parryBannerText = label;
    this.recoil = 0.65;
    this.cameraShake = 0.14; // Crisp punch, NOT excessive!
    this.addQuickdrawCharge(1.0); // Parrying earns +1 Golden Quickdraw Charge!
    // Authentic HND DFLCT1/DFLCT2 metallic parry ring!
    audio?.playEvent('melee.whip.parry', { force: true });
  }

  // Legacy alias used by older call paths -> routes to dedicated non-firearm whip!
  triggerWhipParryOverlay(audio) {
    return !!this.triggerWhipMeleeParry(audio);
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
    audio?.playEvent('weapon.revolver.cock');
    return true;
  }

  triggerGunSpin(audio) {
    if (this.getActive().id !== 'revolver') return false;
    this.playAnim('spin', 'revolver_spin', 0.065);
    audio?.playEvent('weapon.revolver.spin');
    return true;
  }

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
        this.isFanning = false;
        this.playAnim('reload', 'revolver_reload', 0.048); // Full 19-frame authentic RVRL A..S!
        this.cooldown = 0.88;
        audio?.playEvent('weapon.revolver.open');
        if (ejected > 0) setTimeout(() => audio?.playEvent('weapon.revolver.casing'), 150);
        setTimeout(() => audio?.playEvent('weapon.revolver.load'), 340);
        setTimeout(() => audio?.playEvent('weapon.revolver.close'), 640);
        return `R&C Thunderhawk: ejected ${ejected}, loaded ${loaded} ${CHAMBER_LABELS[this.selectedRoundType]}`;
      }
      return `Cylinder full or out of ${CHAMBER_LABELS[this.selectedRoundType]}`;
    }

    // Authentic Montaraz 1899 HND Easter Egg: tapping [R] mid-reload slips a bonus 3rd shell into the breech!
    if (wep.id === 'coachgun' && this.animState === 'reload' && !this.coachExtraLoaded && inv.has(wep.ammoItem, 1)) {
      this.coachExtraLoaded = true;
      inv.removeItem(wep.ammoItem, 1);
      this.mags.coachgun = Math.min(3, (this.mags.coachgun || 0) + 1);
      audio?.playEvent('weapon.shotgun.shell');
      return 'Montaraz 1899 — slipped a complimentary 3rd shell into the breech!';
    }

    if (!wep.ammoItem || wep.magSize <= 1) return null;
    const cur = this.mags[wep.id] ?? 0;
    const need = wep.magSize - cur;
    if (need <= 0) return null;
    const avail = inv.count(wep.ammoItem);
    const take = Math.min(need, avail);
    if (take <= 0) {
      audio?.playEvent(wep.id === 'winchester' ? 'weapon.rifle.dry' : wep.id === 'coachgun' ? 'weapon.shotgun.dry' : 'weapon.dual.dry');
      return 'Out of ammunition!';
    }
    inv.removeItem(wep.ammoItem, take);
    this.mags[wep.id] = cur + take;
    if (wep.id === 'coachgun') this.coachExtraLoaded = false;
    if (wep.reloadSeq) {
      const fDur = wep.id === 'coachgun' ? 0.048 : wep.id === 'winchester' ? 0.046 : 0.054;
      this.playAnim('reload', wep.reloadSeq, fDur);
    }
    this.cooldown = wep.id === 'coachgun' ? 0.84 : (wep.id === 'winchester' ? 0.68 : 0.72);
    if (wep.id === 'winchester') {
      audio?.playEvent('weapon.rifle.open');
      setTimeout(() => audio?.playEvent('weapon.rifle.reload'), 180);
      setTimeout(() => audio?.playEvent('weapon.rifle.close'), 480);
    } else if (wep.id === 'coachgun') {
      audio?.playEvent('weapon.shotgun.open');
      setTimeout(() => audio?.playEvent('weapon.shotgun.shell'), 260);
      setTimeout(() => audio?.playEvent('weapon.shotgun.shell'), 460);
      setTimeout(() => audio?.playEvent('weapon.shotgun.close'), 680);
    } else if (wep.id === 'smgs') {
      audio?.playEvent('weapon.dual.mag_drop');
      setTimeout(() => audio?.playEvent('weapon.dual.reload'), 220);
    }
    return `Reloaded ${wep.name} (${this.mags[wep.id]}/${wep.magSize})`;
  }

  getQuickdrawAmmoCapacity() {
    const wep = this.getActive();
    if (wep.id === 'revolver') return Math.max(0, this.getLoadedChamberCount());
    if (wep.id === 'winchester' || wep.id === 'coachgun' || wep.id === 'smgs') {
      return Math.max(0, Math.min(8, this.mags[wep.id] || 0));
    }
    return Math.max(0, this.getLoadedChamberCount());
  }

  consumeQuickdrawRound() {
    const wep = this.getActive();
    if (wep.id === 'revolver') {
      let found = -1;
      for (let i = 0; i < 8; i++) {
        const ci = (this.cylIdx + i) % 8;
        if (this.chambers[ci] >= 1 && this.chambers[ci] <= 3) { found = ci; break; }
      }
      if (found < 0) return { ok: false, ammoType: 'lead' };
      const round = this.chambers[found];
      this.chambers[found] = CHAMBER.SPENT;
      this.cylIdx = (found + 1) % 8;
      return {
        ok: true,
        ammoType: round === CHAMBER.SILVER ? 'silver' : round === CHAMBER.SALT ? 'salt' : 'lead',
      };
    }
    if (wep.id === 'winchester' || wep.id === 'coachgun' || wep.id === 'smgs') {
      if ((this.mags[wep.id] || 0) <= 0) return { ok: false, ammoType: 'lead' };
      this.mags[wep.id] = Math.max(0, (this.mags[wep.id] || 0) - 1);
      return { ok: true, ammoType: 'lead' };
    }
    return { ok: true, ammoType: 'lead' };
  }

  startQuickdraw(audio, toastFn = null) {
    if (this.quickdrawActive) return false;
    if ((this.qdCharges || 0) < 1.0) {
      audio?.playEvent('ui.error');
      toastFn?.('Need 1 Golden Quickdraw Charge! (Earn via kills, whip parries, or recharge)');
      return false;
    }
    const cur = this.getActive();
    const gunIds = ['revolver', 'winchester', 'coachgun', 'smgs'];
    if (!gunIds.includes(cur.id)) {
      this.activeIdx = 0; // Draw R&C Thunderhawk if holding a tool/grenade/bow
    }
    const cap = this.getQuickdrawAmmoCapacity();
    if (cap <= 0) {
      audio?.playEvent('weapon.revolver.dry');
      toastFn?.('Reload your firearm [R] before entering Quickdraw Deadeye!');
      return false;
    }
    this.qdCharges = Math.max(0, (this.qdCharges || 0) - 1.0);
    this.quickdrawActive = true;
    this.quickdrawMaxTime = 4.5;
    this.quickdrawTimer = 4.5;
    this.quickdrawWeaponId = this.getActive().id;
    this.quickdrawMaxTargets = Math.min(8, cap);
    this.quickdrawTargets = [];
    this.quickdrawBurstQueue = [];
    this.quickdrawBurstTimer = 0;
    this.playAnim('quickdraw', 'revolver_quickdraw', 0.040);
    audio?.playEvent('ui.quickdraw.slow', { force: true });
    audio?.playEvent('ui.quickdraw.bell', { force: true });
    return true;
  }

  cancelQuickdraw(enemies = null, refundUnused = true) {
    const hadTargets = (this.quickdrawTargets?.length || 0) > 0;
    this.quickdrawActive = false;
    this.quickdrawTimer = 0;
    this.quickdrawTargets = [];
    if (refundUnused && !hadTargets) {
      this.qdCharges = Math.min(this.qdMaxCharges, (this.qdCharges || 0) + 0.5);
    }
    if (enemies) {
      for (const e of enemies) {
        e.lockedTarget = false;
        e.lockCount = 0;
      }
    }
    if (this.animState === 'quickdraw') {
      this.animState = 'idle';
      this.animSeq = this.getIdleSeqForActive();
      this.animFrame = 0;
    }
  }

  toggleBasilissa(inv, audio) {
    if (this.basilissaActive) {
      this.basilissaActive = false;
      this.basilissaTimer = 0;
      if (this.getActive().id === 'basilissa') {
        this.animState = 'idle';
        this.animSeq = 'basilissa_idle';
      }
      return 'Mask of Basilissa sealed.';
    }
    if (!inv.has('wep_basilissa')) return 'You have not discovered the Mask of Basilissa yet!';
    if (!inv.has('ammo_fuel', 5)) return 'Need 5 Brimstone Essence to awaken Basilissa!';
    inv.removeItem('ammo_fuel', 5);
    this.basilissaActive = true;
    this.basilissaTimer = 18.0;
    this.activeIdx = UNIFIED_WEAPONS.findIndex((w) => w.id === 'basilissa');
    this.playAnim('summon', 'basilissa_summon', 0.055);
    audio?.playEvent('weapon.basilissa.morph');
    return 'MASK OF BASILISSA AWAKENED! (Demon Queen Horns, Hellfire & Bone Whip Lifesteal!)';
  }

  startCombatSlide(dirX, dirZ, audio) {
    if (this.slideTimer > 0) return false;
    const len = Math.hypot(dirX, dirZ);
    const nx = len > 0.01 ? dirX / len : 0;
    const nz = len > 0.01 ? dirZ / len : -1;
    this.slideTimer = 0.68;
    this.slideDir = { x: nx, z: nz };
    this.slideSpeed = 14.8;
    audio?.playEvent('player.slide');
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
    const idleFn = this.manifest?.seqs?.smg_single_idle?.[0] || this.manifest?.seqs?.smgs_idle?.[0] || 'smg0a0.png';
    if (!seq || seq.length === 0) return null;
    const pickLayer = (layer) => {
      const fn = layer.firing ? seq[Math.min(seq.length - 1, Math.max(0, layer.frame))] : idleFn;
      const img = this.images.get(fn);
      const meta = this.manifest?.frames?.[fn];
      if (!img || !meta) return null;
      return {
        img, w: meta.w, h: meta.h, xoff: meta.xoff || 0, yoff: meta.yoff || 0,
        yAdjust: 12, recoil: layer.recoil, muzzleFlash: layer.muzzleFlash, firing: layer.firing,
      };
    };
    const left = pickLayer(this.dualLeft);
    const right = pickLayer(this.dualRight);
    if (!left || !right) return null;
    return { left, right };
  }

  update(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.fanWindowTimer = Math.max(0, this.fanWindowTimer - dt);
    this.recoil = Math.max(0, this.recoil - dt * 5.2);
    this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 11.5);
    this.switchProgress = Math.min(1.0, this.switchProgress + dt * 5.6);
    this.hatOverlayTimer = Math.max(0, this.hatOverlayTimer - dt);
    this.whipOverlayTimer = Math.max(0, this.whipOverlayTimer - dt);
    this.parryFlash = Math.max(0, this.parryFlash - dt);
    this.parryBannerTimer = Math.max(0, this.parryBannerTimer - dt);
    this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    this.cameraShake = Math.max(0, this.cameraShake - dt * 0.9);
    this.slideTimer = Math.max(0, this.slideTimer - dt);
    if (this.slideTimer <= 0) this.slideSpeed = Math.max(0, this.slideSpeed - dt * 24);
    // Passive recharge of HND's 3 Golden Quickdraw Bullet Charges (~1 charge / 12s)
    if (this.quickdrawActive) {
      this.quickdrawTimer = Math.max(0, this.quickdrawTimer - dt);
    } else if (this.qdCharges < this.qdMaxCharges) {
      this.qdCharges = Math.min(this.qdMaxCharges, this.qdCharges + dt * 0.08);
    }

    // Update Dedicated Quick-Melee Whip state
    const prevWin = this.whip.parryWindow;
    this.whip.parryWindow = Math.max(0, this.whip.parryWindow - dt);
    this.whip.cooldown = Math.max(0, this.whip.cooldown - dt);
    this.whip.recoveryTimer = Math.max(0, this.whip.recoveryTimer - dt);
    if (prevWin > 0 && this.whip.parryWindow <= 0 && !this.whip.parriedThisSwing) {
      this.whip.totalFailedParrySwings++;
    }
    this.parryWindow = this.whip.parryWindow;
    this.parryCooldown = this.whip.cooldown;

    if (this.whip.active) {
      const seq = this.manifest?.seqs?.[this.whip.seq];
      this.whip.timer += dt;
      if (this.whip.timer >= this.whip.frameDur) {
        this.whip.timer -= this.whip.frameDur;
        this.whip.frame++;
        if (!seq || this.whip.frame >= seq.length) {
          this.whip.active = false;
          this.whip.frame = 0;
        }
      }
    }

    this._updateDualLayer(this.dualLeft, dt);
    this._updateDualLayer(this.dualRight, dt);

    if (this.basilissaActive) {
      this.basilissaTimer -= dt;
      if (this.basilissaTimer <= 0) {
        this.basilissaActive = false;
        if (this.getActive().id === 'basilissa' && this.animState === 'idle') {
          this.animSeq = 'basilissa_idle';
        }
      }
    }

    if (this.animState !== 'idle') {
      const seq = this.manifest?.seqs?.[this.animSeq];
      this.animTimer += dt;
      if (this.animTimer >= this.animFrameDur) {
        this.animTimer -= this.animFrameDur;
        this.animFrame++;
        if (!seq || this.animFrame >= seq.length) {
          // Authentic HND wep2-revolver.zsc DrawLoop: hold final gloved holster-hand pose (qdrwe0) while Deadeye is active!
          if (this.quickdrawActive && this.animState === 'quickdraw' && seq && seq.length > 0) {
            this.animFrame = seq.length - 1;
          } else {
            this.animState = 'idle';
            this.isFanning = false;
            this.animSeq = this.getIdleSeqForActive();
            this.animFrame = 0;
          }
        }
      }
    }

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

  selectSlot(idx, audio, inv = null) {
    if (this.selectByIndex(idx, inv)) {
      audio?.playEvent('ui.weapon.draw');
      return true;
    }
    return false;
  }

  cycleAmmoType(toastFn) {
    const lbl = this.cycleRevolverAmmoType();
    toastFn?.(`Cylinder round type: ${lbl}`);
  }

  toggleQuickdraw(audio, toastFn, enemies = null) {
    if (this.quickdrawActive) {
      this.cancelQuickdraw(enemies, true);
      toastFn?.('Quickdraw ended.');
      return false;
    } else {
      const ok = this.startQuickdraw(audio, toastFn);
      if (ok) toastFn?.(`QUICKDRAW DEADEYE (${this.quickdrawMaxTargets} ROUNDS) — sweep targets & press [LMB] to execute!`);
      return ok;
    }
  }

  spinWeapon(audio) { return this.triggerGunSpin(audio); }

  activateMaskOfBasilissa(audio, toastFn, inv = null) {
    if (inv && !inv.has('wep_basilissa')) {
      toastFn?.('Mask of Basilissa not yet discovered! Defeat an Apex Boss or explore Obsidian Ruins.');
      return;
    }
    this.basilissaActive = !this.basilissaActive;
    this.basilissaTimer = this.basilissaActive ? 18.0 : 0;
    if (this.basilissaActive) {
      this.activeIdx = UNIFIED_WEAPONS.findIndex((w) => w.id === 'basilissa');
      this.playAnim('fire', 'basilissa_fire', 0.065);
      audio?.playEvent('weapon.basilissa.morph');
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
    const { img, meta, seq } = sp;
    const wep = this.getActive();
    let yAdjust = wep.yAdjust ?? 12;
    if (seq === 'hat_throw' || seq === 'revolver_quickdraw') yAdjust = 8;
    else if (wep.id === 'basilissa' && (this.basilissaActive || seq === 'basilissa_summon' || seq === 'basilissa_demon_idle' || seq === 'basilissa_fire' || seq === 'basilissa_fire_r')) {
      yAdjust = wep.demonYAdjust ?? 26;
    }
    const isStandard = (meta.w <= 260 && meta.h <= 165);
    return {
      img, w: meta.w, h: meta.h, xoff: meta.xoff || 0, yoff: meta.yoff || 0,
      yAdjust, seq, isTool: !!wep.harvestTool, isStandard,
    };
  }

  fire(inv, audio, isAlt = false, toastFn = null, opts = {}) {
    const def = this.getWeaponDef();

    // Right-click (isAlt) triggers Dedicated Quick-Melee Whip on Revolver/Rifle/Bow/Tools (unless Coachgun twin-blast or Dual SMG twin-burst)
    if (isAlt && def.key !== 'coachgun' && def.key !== 'smgs' && def.key !== 'staff') {
      return this.triggerWhipMeleeParry(audio);
    }

    // Authentic Cintia 1901 interruptible reload: clicking Fire mid-reload cancels reload & fires immediately!
    if (def.key === 'winchester' && this.animState === 'reload' && (this.mags.winchester || 0) > 0) {
      this.animState = 'idle';
      this.cooldown = 0;
    }

    // Authentic R&C Thunderhawk Fan-the-Hammer: clicking during the post-shot window triggers RVF2 rapid fan-fire!
    const wantFan = (def.key === 'revolver') && (
      !!opts.fanFire || (this.fanWindowTimer > 0 && (this.animState === 'fire' || this.animState === 'fan') && this.cooldown <= 0.17)
    );
    if (!wantFan && this.cooldown > 0) return null;
    if (wantFan && this.cooldown > 0.17) return null;

    // 1. R&C Thunderhawk Revolver (Guns of Eschaton 8-chamber Lead/Silver/Salt cylinder + Fan-the-Hammer!)
    if (def.key === 'revolver') {
      const ch = this.chambers[this.cylIdx];
      if (ch === CHAMBER.EMPTY || ch === CHAMBER.SPENT) {
        let found = -1;
        for (let i = 1; i <= 8; i++) {
          const ci = (this.cylIdx + i) % 8;
          if (this.chambers[ci] >= 1 && this.chambers[ci] <= 3) { found = ci; break; }
        }
        if (found < 0) {
          audio?.playEvent('weapon.revolver.dry');
          if (def.drySeq) this.playAnim('dry', def.drySeq, 0.048);
          this.cooldown = 0.24;
          if (opts.autoReload) {
            const msg = this.reload(inv, audio);
            if (msg) toastFn?.(msg);
          } else {
            toastFn?.('Thunderhawk cylinder empty — press [R] to reload!');
          }
          return null;
        }
        this.cylIdx = found;
      }
      const round = this.chambers[this.cylIdx];
      this.chambers[this.cylIdx] = CHAMBER.SPENT;
      this.cylIdx = (this.cylIdx + 1) % 8;
      this.hammerCocked = false;
      this.isFanning = wantFan;
      this.fanWindowTimer = 0.36;
      const rateMult = opts.rateMult || 1.0;
      this.cooldown = (wantFan ? (def.fanFireRate || 0.14) : def.fireRate) * rateMult;
      this.recoil = wantFan ? 0.72 : 1.0;
      this.muzzleFlash = 1.0;
      this.playAnim(wantFan ? 'fan' : 'fire', wantFan ? (def.fanSeq || def.fireSeq) : def.fireSeq, wantFan ? 0.032 : 0.040);
      audio?.playGunshot(wantFan ? 'revolver_fan' : 'revolver');
      if (wantFan) audio?.playEvent('weapon.revolver.cock', { force: true });
      const ammoType = round === CHAMBER.SILVER ? 'silver' : round === CHAMBER.SALT ? 'salt' : 'lead';
      return {
        kind: 'gun', weapon: 'revolver',
        dmg: wantFan ? Math.round(def.dmg * 0.92) : def.dmg,
        pellets: 1, spread: wantFan ? 0.046 : def.spread,
        ammoType, isFanFire: wantFan,
      };
    }

    // 2. Magazine firearms (Cintia 1901, Montaraz 1899, Independent-Layer M-12 Grasa x2!)
    if (def.kind === 'gun') {
      const cur = this.mags[def.key] ?? 0;
      if (cur <= 0) {
        const msg = this.reload(inv, audio);
        if (msg) toastFn?.(msg);
        return null;
      }
      const rateMult = opts.rateMult || 1.0;
      if (def.key === 'smgs') {
        const twin = isAlt && cur >= 2;
        const spend = twin ? 2 : 1;
        this.mags.smgs = cur - spend;
        this.cooldown = (twin ? 0.16 : def.fireRate) * rateMult;
        this.recoil = twin ? 0.85 : 0.48;
        this.muzzleFlash = 1.0;
        if (twin) {
          this.dualLeft.firing = true;  this.dualLeft.frame = 1;  this.dualLeft.timer = 0;  this.dualLeft.recoil = 1.0;  this.dualLeft.muzzleFlash = 1.0;
          this.dualRight.firing = true; this.dualRight.frame = 1; this.dualRight.timer = 0; this.dualRight.recoil = 1.0; this.dualRight.muzzleFlash = 1.0;
          audio?.playEvent('weapon.dual.fire.left', { force: true });
          setTimeout(() => audio?.playEvent('weapon.dual.fire.right', { force: true }), 26);
        } else {
          const firedHand = this.dualTurn === 0 ? 'left' : 'right';
          const layer = this.dualTurn === 0 ? this.dualLeft : this.dualRight;
          this.dualTurn = 1 - this.dualTurn;
          layer.firing = true; layer.frame = 1; layer.timer = 0; layer.recoil = 1.0; layer.muzzleFlash = 1.0;
          audio?.playEvent(firedHand === 'left' ? 'weapon.dual.fire.left' : 'weapon.dual.fire.right', { force: true });
        }
        return { kind: 'gun', weapon: 'smgs', dmg: def.dmg, pellets: spend, spread: twin ? def.spread * 1.35 : def.spread, hand: twin ? 'both' : (this.dualTurn === 1 ? 'left' : 'right') };
      }
      const spend = (def.key === 'coachgun' && cur >= 2) ? (isAlt ? 2 : 1) : 1;
      this.mags[def.key] = cur - spend;
      this.cooldown = def.fireRate * rateMult;
      this.recoil = spend > 1 ? 1.5 : 1.0;
      this.muzzleFlash = 1.0;
      // Cintia 1901 plays 15-frame fire + Terminator-2 lever spin (0.040s/frame = 0.60s!)
      this.playAnim('fire', def.fireSeq, def.key === 'winchester' ? 0.040 : 0.048);
      if (def.key === 'coachgun') {
        audio?.playEvent(spend > 1 ? 'weapon.shotgun.fire_both' : 'weapon.shotgun.fire', { force: true });
        // Auto break-action reload when both Montaraz barrels empty!
        if (this.mags.coachgun <= 0 && inv.count(def.ammoItem) > 0) {
          setTimeout(() => {
            if (this.getActive().id === 'coachgun' && this.mags.coachgun <= 0 && this.animState !== 'reload') {
              const msg = this.reload(inv, audio);
              if (msg) toastFn?.(msg);
            }
          }, 300);
        }
      } else if (def.key === 'winchester') {
        audio?.playEvent('weapon.rifle.fire', { force: true });
        setTimeout(() => audio?.playEvent('weapon.rifle.cock', { force: true }), 220);
        setTimeout(() => audio?.playEvent('weapon.rifle.casing'), 300);
      } else {
        audio?.playEvent(def.fireEvent, { force: true });
      }
      return { kind: 'gun', weapon: def.key, dmg: def.dmg, pellets: def.pellets * spend, spread: def.spread };
    }

    // 3. Survivalism Harvesting Tools (Woodsman's Axe & Prospector's Pickaxe)
    if (def.kind === 'tool') {
      this.cooldown = def.fireRate;
      this.recoil = 0.6;
      this.playAnim('fire', def.fireSeq, 0.056);
      audio?.playEvent(def.fireEvent);
      return { kind: 'tool', weapon: def.key, dmg: def.dmg };
    }

    // 4. Mask of Basilissa Demon Queen Transformation + Alternating Hellfire Claws!
    if (def.key === 'basilissa') {
      if (def.ammoItem && !inv.has(def.ammoItem, 1)) {
        toastFn?.(`Out of ${def.ammoItem}!`);
        return null;
      }
      if (def.ammoItem) inv.removeItem(def.ammoItem, 1);
      const justTransformed = !this.basilissaActive;
      this.basilissaActive = true;
      this.basilissaTimer = Math.max(this.basilissaTimer, 18.0);
      this.cooldown = justTransformed ? 0.50 : def.fireRate;
      this.recoil = 0.78;
      if (justTransformed) {
        this.playAnim('summon', def.summonSeq || 'basilissa_summon', 0.052);
        audio?.playEvent('weapon.basilissa.morph');
        toastFn?.('MASK OF BASILISSA AWAKENED! Demon Queen Horns, Hellfire & Bone Whip active!');
      } else {
        this.basilissaAltHand = 1 - this.basilissaAltHand;
        this.playAnim('fire', this.basilissaAltHand ? (def.fireRightSeq || def.fireSeq) : def.fireSeq, 0.050);
        audio?.playEvent(def.fireEvent);
      }
      return { kind: def.kind, weapon: def.key, dmg: def.dmg, pellets: 1, spread: def.spread };
    }

    // 5. Nimurdal Boomerang / Heki Bow / V45 Grenades / Gate of Anthrakia
    if (def.key === 'boomerang' && this.boomerangOut) {
      toastFn?.('Nimurdal is already mid-flight!');
      return null;
    }
    if (def.ammoItem && !inv.has(def.ammoItem, 1)) {
      toastFn?.(`Out of ${def.ammoItem}!`);
      return null;
    }
    if (def.ammoItem) inv.removeItem(def.ammoItem, 1);
    if (def.key === 'boomerang') this.boomerangOut = true;
    this.cooldown = def.fireRate;
    this.recoil = 0.7;
    this.playAnim('fire', (isAlt && def.altSeq) ? def.altSeq : def.fireSeq, def.key === 'bow' || def.key === 'grenade' ? 0.044 : 0.050);
    audio?.playEvent(def.fireEvent);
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
    if (typeof d.activeIdx === 'number') this.activeIdx = Math.min(UNIFIED_WEAPONS.length - 1, Math.max(0, d.activeIdx));
    if (d.mags) this.mags = { ...this.mags, ...d.mags };
    if (Array.isArray(d.chambers) && d.chambers.length === 8) this.chambers = [...d.chambers];
    if (typeof d.cylIdx === 'number') this.cylIdx = d.cylIdx % 8;
    if (typeof d.selectedRoundType === 'number') this.selectedRoundType = d.selectedRoundType;
  }
}
