// ============================================================================
// THE WEIRD WEST — ONE UNIFIED GAME CONTROLLER
// Fuses:
//   - Continuous Daggerfall-scale WebGL2 Open World (16 regions, physical travel)
//   - High Noon Drifter (All 10 real multi-frame weapons + Whip deflect + Boomerang +
//     Hat distraction + Quickdraw Deadeye + Combat Slide + Gun Spin + Mask of Basilissa)
//   - Guns of Eschaton (8-chamber Lead/Silver/Salt cylinder, manual cocking & reload)
//   - A Fistful of GZDoom & DBP30: The Magnificent Five (All 5 maps MF01..MF05,
//     real Western architecture, props, TNT barrels, Saloon Piano, 20-class bestiary)
//   - Survivalism (Real tree chopping -> falling trees -> stumps -> timber logs,
//     ore mining, hunting, hunger, workbench crafting, camp construction)
//   - Deus Ex + New Vegas Inventory, Blood West Shared Stash, Fallout: New Vegas
//     dialogue/skill-checks/barter/quests, Kenshi factions & dynamic world states!
// ============================================================================

import { clamp, lerp } from './engine/math.js';
import { FrontierRenderer, WEATHER_MODES } from './engine/renderer.js';
import { FrontierAudio } from './engine/audio.js';
import {
  BIOMES, CHUNK_SIZE, FRONTIER_LOCATIONS,
  getLocationAt, getNearestLocation, getWorldRegionName,
} from './world/worldConfig.js';
import { sampleBiome, sampleWorldHeight } from './world/worldGen.js';
import { WorldStateStore } from './world/worldStateStore.js';
import { ChunkStreamer } from './world/chunkStreamer.js';
import { DungeonExpedition } from './world/dungeonGenerator.js';
import { DoomInfiniteDirector } from './gameplay/doomInfiniteDirector.js';
import { UnifiedInventory, ITEM_DEFS } from './gameplay/unifiedInventory.js';
import { HndWeaponController, UNIFIED_WEAPONS } from './gameplay/hndWeapons.js';
import { RpgWorldSimulation, CRAFTING_RECIPES, BUILD_STRUCTURES } from './gameplay/rpgSystems.js';
import { WesternHud } from './ui/westernHud.js';

const SAVE_KEY = 'weird_west_unified_save_v1';

class UnifiedWeirdWestGame {
  constructor() {
    this.canvas = document.getElementById('gl-canvas');
    this.renderer = new FrontierRenderer(this.canvas);
    this.audio = new FrontierAudio();
    this.minuteOfDay = 10.25 * 60; // Crisp sunlit 10:15 AM Frontier morning!
    this.weatherIdx = 0;           // WEATHER_MODES[0] = Clear Frontier
    this.stateStore = new WorldStateStore();
    this.streamer = new ChunkStreamer(this.renderer, this.stateStore);
    this.director = new DoomInfiniteDirector();
    this.inventory = new UnifiedInventory();
    this.weapons = new HndWeaponController();
    this.rpg = new RpgWorldSimulation();

    this.hud = new WesternHud({
      getSnapshot: () => ({
        playerPos: this.player.pos,
        yaw: this.player.yaw,
        director: this.director,
        inventory: this.inventory,
        rpg: this.rpg,
        stateStore: this.stateStore,
        weapons: this.weapons,
      }),
      useInventoryItem: (id) => this.useInventoryItem(id),
      dropInventoryItem: (id) => this.dropInventoryItem(id),
      craftRecipe: (id) => this.craftRecipe(id),
      buildStructure: (id) => this.buildStructure(id),
      equipMod: (id) => {
        if (this.director.equipOrBuyMod(id)) {
          this.audio.playReal('hnd_coin', 0.6);
          this.hud.toast(`Equipped modpack: ${this.director.getEquippedMod().name}`);
        } else {
          this.hud.toast('Not enough gold for that modpack!');
        }
      },
      toggleArtifact: (id) => {
        if (this.director.toggleArtifact(id)) {
          this.audio.playReal('hnd_pickup', 0.6);
          this.hud.toast('Updated equipped Occult Artifacts.');
        }
      },
      handleDialogueAction: (act, npcId) => this.handleDialogueAction(act, npcId),
    });

    // Player physical state — starts on the sunlit Dustwater Crossing main street facing the Saloon & Frontier!
    const spawnX = 0, spawnZ = 34;
    this.player = {
      pos: { x: spawnX, y: sampleWorldHeight(spawnX, spawnZ), z: spawnZ },
      vel: { x: 0, y: 0, z: 0 },
      yaw: 0,      // Facing North (-Z) right down Main Street toward Saloon, Frontier Trail & Black Hollow!
      pitch: -0.02,
      onGround: true,
      crouching: false,
      eyeHeight: 1.72,
      moveBob: 0,
      stepTimer: 0,
    };

    // Active world simulation objects
    this.inDungeon = false;
    this.dungeon = null;
    this.savedExterior = null;
    this.dungeonVisits = {};

    this.worldDrops = [];       // Physical pickable 3D drops (timber_log, ore, gold, meat, whiskey)
    this.fallingTrees = [];     // Active real Survivalism falling-tree tilt animations!
    this.playerProjectiles = [];// Boomerang, Bow Arrows, Bouncing TNT Grenades, Hat, Dark Staff Flames!
    this.fxBursts = [];         // Animated 3D explosion bursts (fx_expl_1..3)
    this.activeHat = null;      // { wx, wy, wz, vx, vy, vz, landed, life }
    this.harvestTarget = null;  // Currently aimed/damaged tree or ore node for HUD meter
    this.nearestInteract = null;

    this.keys = new Set();
    this.mouseDown = false;
    this.pointerLocked = false;
    this.running = false;       // False while on Unified Main Menu
    this.lastTime = 0;
    this.fpsEma = 60;
    this.frameCount = 0;
    this.autosaveTimer = 0;
    this.ready = false;

    this._bindInputs();
    this._bindMenu();
    this._exposeDiagnostics();
  }

  async init() {
    const statusEl = document.getElementById('menu-load-status');
    const setStatus = (t) => { if (statusEl) statusEl.textContent = t; };
    setStatus('Loading real Western textures, 143 animated sprites, HND weapon frames & frontier audio...');

    await Promise.all([
      this.renderer.loadAssets('/openworld/assets'),
      this.weapons.load('/openworld/assets/hnd'),
      this.audio.loadManifest('/openworld/assets/sfx'),
    ]);

    // Stream initial frontier chunks right behind the live main-menu vista!
    this.streamer.initAtWorld(this.player.pos.x, this.player.pos.z);
    for (let i = 0; i < 12; i++) {
      const sp = this.streamer.streaming.worldToScene(this.player.pos.x, this.player.pos.z);
      this.streamer.update(sp.x, sp.z, 0, 0, 4);
    }
    this.stateStore.discover('dustwater_crossing');
    this.ready = true;

    const hasSave = !!localStorage.getItem(SAVE_KEY);
    const contBtn = document.getElementById('btn-continue-game');
    if (contBtn) contBtn.classList.toggle('hidden', !hasSave);
    setStatus('Frontier ready — 16 unified regions, 12 real HND/Survivalism weapons & 20 animated foe classes loaded.');

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _bindMenu() {
    const menuEl = document.getElementById('unified-main-menu');
    const startGame = (loadSaved) => {
      this.audio.unlock();
      if (loadSaved) this.loadGame();
      this.running = true;
      if (menuEl) menuEl.classList.add('hidden');
      document.getElementById('hud-root')?.classList.remove('hidden');
      this.canvas.requestPointerLock?.();
      this.hud.toast(loadSaved ? 'Welcome back to the Weird West!' : 'Welcome to Dustwater Crossing — explore, chop timber, hunt & gun down the Syndicate!');
    };

    document.getElementById('btn-new-game')?.addEventListener('click', () => startGame(false));
    document.getElementById('btn-continue-game')?.addEventListener('click', () => startGame(true));
    document.getElementById('btn-toggle-controls')?.addEventListener('click', () => {
      document.getElementById('menu-controls-card')?.classList.toggle('hidden');
    });
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (code === 'Tab') { e.preventDefault(); if (this.running) this.hud.openTab('inventory'); return; }
      if (!this.running) return;
      if (code === 'Escape') {
        if (this.hud.isModalOpen()) { this.hud.closeLedger(); return; }
      }
      if (code === 'KeyI') { this.hud.openTab('inventory'); return; }
      if (code === 'KeyM') { this.hud.openTab('map'); return; }
      if (code === 'KeyJ') { this.hud.openTab('quests'); return; }
      if (code === 'KeyK') { this.hud.openTab('crafting'); return; }
      if (this.hud.isModalOpen()) return;

      this.keys.add(code);

      // Weapon Slots 1..9, 0, -, = (All 12 unified real HND + Survivalism weapons!)
      const slotKeys = ['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal'];
      const sIdx = slotKeys.indexOf(code);
      if (sIdx >= 0) { this.weapons.selectSlot(sIdx, this.audio); return; }

      if (code === 'KeyR') this.weapons.reload(this.inventory, this.audio, (m) => this.hud.toast(m));
      if (code === 'KeyX') this.weapons.cycleAmmoType((m) => this.hud.toast(m));
      if (code === 'KeyQ') this.weapons.toggleQuickdraw(this.audio, (m) => this.hud.toast(m));
      if (code === 'KeyV') this.weapons.spinWeapon(this.audio);
      if (code === 'KeyB') this.weapons.activateMaskOfBasilissa(this.audio, (m) => this.hud.toast(m));
      if (code === 'KeyC') this._triggerSlideOrCrouch();
      if (code === 'KeyG') this._handleHatThrow();
      if (code === 'KeyF') this._handleHammerOrQuickLoot();
      if (code === 'KeyE') this._handleInteract();
      if (code === 'F5') { e.preventDefault(); this.saveGame(true); }
      if (code === 'F9') { e.preventDefault(); this.loadGame(); }
      if (code === 'KeyT') { this.minuteOfDay = (this.minuteOfDay + 120) % 1440; this.hud.toast(`Time advanced to ${this._formatClock()}`); }
      if (code === 'KeyU') { this.weatherIdx = (this.weatherIdx + 1) % WEATHER_MODES.length; this.hud.toast(`Weather: ${WEATHER_MODES[this.weatherIdx].name}`); }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'ControlLeft') this.player.crouching = false;
    });

    window.addEventListener('wheel', (e) => {
      if (!this.running || this.hud.isModalOpen()) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      const next = (this.weapons.currentSlot + dir + UNIFIED_WEAPONS.length) % UNIFIED_WEAPONS.length;
      this.weapons.selectSlot(next, this.audio);
    }, { passive: true });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.running || this.hud.isModalOpen()) return;
      this.audio.unlock();
      if (!this.pointerLocked) { this.canvas.requestPointerLock?.(); }
      if (e.button === 0) {
        this.mouseDown = true;
        this._fireCurrentWeapon(false);
      } else if (e.button === 2) {
        this._fireCurrentWeapon(true); // Alt-fire: Whip Deflect / Fan Hammer / Charged Shot!
      }
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.mouseDown = false; });
    window.addEventListener('contextmenu', (e) => e.preventDefault());

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = (document.pointerLockElement === this.canvas);
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.pointerLocked || !this.running || this.hud.isModalOpen()) return;
      this.player.yaw += e.movementX * 0.0022;
      this.player.pitch = clamp(this.player.pitch - e.movementY * 0.0022, -1.25, 1.25);
    });
  }

  _triggerSlideOrCrouch() {
    const moving = this.keys.has('KeyW') || this.keys.has('KeyS') || this.keys.has('KeyA') || this.keys.has('KeyD');
    if (moving && this.director.stamina >= 18) {
      if (this.weapons.startSlide(this.audio)) {
        this.director.stamina -= 18;
        this.hud.toast('Gunslinger Combat Slide!');
      }
    } else {
      this.player.crouching = !this.player.crouching;
      this.hud.toast(this.player.crouching ? 'Blood West Stealth Crouch ON' : 'Standing');
    }
  }

  _handleHatThrow() {
    if (this.activeHat) {
      // Recall hat!
      this.activeHat = null;
      this.weapons.hatActive = false;
      this.audio.playReal('hnd_pickup', 0.6);
      this.hud.toast("Retrieved Corzo's Hat.");
      return;
    }
    const dir = this._getAimDir();
    this.activeHat = {
      wx: this.player.pos.x + dir.x * 1.2,
      wy: this.player.pos.y + 1.5,
      wz: this.player.pos.z + dir.z * 1.2,
      vx: dir.x * 20, vy: dir.y * 12 + 3.2, vz: dir.z * 20,
      landed: false, life: 18,
    };
    this.weapons.hatActive = true;
    this.audio.playReal('hnd_hat_throw', 0.72);
    this.hud.toast('Threw Hat — nearby outlaws turn to investigate!');
  }

  _handleHammerOrQuickLoot() {
    // 1. Check nearby world drops first (Quick-Loot [F]!)
    let picked = 0;
    for (let i = this.worldDrops.length - 1; i >= 0; i--) {
      const d = this.worldDrops[i];
      if (Math.hypot(d.wx - this.player.pos.x, d.wz - this.player.pos.z) <= 5.5) {
        this.inventory.add(d.itemId, d.qty);
        this.worldDrops.splice(i, 1);
        picked++;
      }
    }
    if (picked > 0) {
      this.audio.playReal('hnd_pickup', 0.68);
      this.hud.toast(`Quick-looted ${picked} frontier item${picked > 1 ? 's' : ''}!`);
      return;
    }
    // 2. Otherwise cock the Guns of Eschaton Thunderhawk Revolver hammer!
    if (this.weapons.getWeaponDef().key === 'revolver') {
      this.weapons.cockHammer(this.audio);
      this.hud.toast('Thunderhawk Hammer Cocked!');
    }
  }

  _getAimDir() {
    const cy = Math.cos(this.player.yaw), sy = Math.sin(this.player.yaw);
    const cp = Math.cos(this.player.pitch), sp = Math.sin(this.player.pitch);
    // Forward vector matching FrontierRenderer camera (yaw=0 looks -Z!)
    return { x: sy * cp, y: sp, z: -cy * cp };
  }

  // ============================================================================
  // UNIFIED WEAPON FIRE, HND SPECIALS, TNT BARRELS & REAL SURVIVALISM HARVESTING
  // ============================================================================
  _fireCurrentWeapon(isAlt = false) {
    const def = this.weapons.getWeaponDef();

    // Quickdraw Deadeye burst execution when firing while Quickdraw is active!
    if (this.weapons.quickdrawActive && def.kind === 'gun') {
      const locked = this.director.enemies.filter((e) => e.lockedTarget);
      if (locked.length > 0) {
        for (const e of locked) {
          e.lockedTarget = false;
          const idx = this.director.enemies.indexOf(e);
          if (idx >= 0) {
            this._damageEnemy(idx, Math.round(def.dmg * 1.85), true);
          }
        }
        this.weapons.toggleQuickdraw(this.audio);
        this.audio.playGunshot(def.key);
        this.hud.toast(`QUICKDRAW DEADEYE — ${locked.length} target${locked.length > 1 ? 's' : ''} dropped!`);
        return;
      }
    }

    const res = this.weapons.fire(this.inventory, this.audio, isAlt, (m) => this.hud.toast(m));
    if (!res) return;

    const dir = this._getAimDir();
    const eye = { x: this.player.pos.x, y: this.player.pos.y + this.player.eyeHeight, z: this.player.pos.z };

    // 1. REAL SURVIVALISM TREE CHOPPING & ORE MINING (Woodsman's Axe / Prospector's Pickaxe!)
    if (res.kind === 'tool') {
      const hitHarvest = this._strikeHarvestNode(eye, dir, res.weapon);
      if (hitHarvest) return;
      // Also allow melee whack on close enemies!
      this._fireHitscan(eye, dir, res.dmg, 1, 3.8, 0.02, false);
      return;
    }

    // 2. CORZO'S BULLWHIP — Melee crack + Projectile Deflection!
    if (res.kind === 'melee') {
      const deflected = this.director.deflectNearbyProjectiles(this.player.pos, dir.x, dir.z, this.audio);
      if (deflected > 0) this.hud.toast(`BULLWHIP DEFLECTED ${deflected} PROJECTILE${deflected > 1 ? 'S' : ''}!`);
      this._fireHitscan(eye, dir, res.dmg, 1, 5.2, 0.04, false);
      return;
    }

    // 3. RETURNING BOOMERANG (Flies out, hits enemies, retrieves drops, returns to hand!)
    if (res.kind === 'boomerang') {
      this.playerProjectiles.push({
        kind: 'boomerang', tex: 'proj_boomerang',
        wx: eye.x + dir.x * 1.1, wy: eye.y - 0.15, wz: eye.z + dir.z * 1.1,
        vx: dir.x * 26, vy: dir.y * 12, vz: dir.z * 26,
        dmg: res.dmg, life: 2.2, returning: false, t: 0, w: 0.9, h: 0.55,
      });
      return;
    }

    // 4. BOW ARROW / TNT GRENADE / DARK STAFF FLAME PROJECTILES
    if (res.kind === 'arrow') {
      this.playerProjectiles.push({
        kind: 'arrow', tex: 'proj_arrow',
        wx: eye.x + dir.x * 1.1, wy: eye.y - 0.1, wz: eye.z + dir.z * 1.1,
        vx: dir.x * 38, vy: dir.y * 38 + 2.5, vz: dir.z * 38,
        dmg: res.dmg, life: 2.5, w: 0.7, h: 0.45,
      });
      return;
    }
    if (res.kind === 'grenade') {
      this.playerProjectiles.push({
        kind: 'grenade', tex: 'proj_grenade',
        wx: eye.x + dir.x * 1.0, wy: eye.y - 0.1, wz: eye.z + dir.z * 1.0,
        vx: dir.x * 19, vy: dir.y * 14 + 5.5, vz: dir.z * 19,
        dmg: res.dmg, life: 1.5, w: 0.55, h: 0.65,
      });
      return;
    }
    if (res.kind === 'staff') {
      this.playerProjectiles.push({
        kind: 'staff', tex: 'fx_flame',
        wx: eye.x + dir.x * 1.2, wy: eye.y - 0.1, wz: eye.z + dir.z * 1.2,
        vx: dir.x * 28, vy: dir.y * 28, vz: dir.z * 28,
        dmg: res.dmg, life: 1.8, w: 1.1, h: 1.1, emissive: true,
      });
      return;
    }

    // 5. HITSCAN FIREARMS (Thunderhawk, Winchester, Coachgun, Dual SMGs) + TNT Barrel Detonation!
    const mod = this.director.getEquippedMod();
    let dmg = res.dmg;
    if (this.weapons.basilissaTimer > 0) dmg = Math.round(dmg * 1.6);
    if (mod.id === 'brimstone_choke') dmg += 12;
    this._fireHitscan(eye, dir, dmg, res.pellets || 1, 75, res.spread || 0.015, res.ammoType === 'silver');
    this.rpg.skills.guns = Math.min(100, this.rpg.skills.guns + 0.15);
  }

  _fireHitscan(eye, dir, dmg, pellets, maxRange, spread, isSilver) {
    for (let p = 0; p < pellets; p++) {
      const dx = dir.x + (Math.random() - 0.5) * spread;
      const dy = dir.y + (Math.random() - 0.5) * spread;
      const dz = dir.z + (Math.random() - 0.5) * spread;
      const len = Math.hypot(dx, dy, dz) || 1;
      const rx = dx / len, ry = dy / len, rz = dz / len;

      // Check explosive Fistful/DBP30 TNT Barrels first!
      const hitBarrel = this._raycastTntBarrel(eye, rx, ry, rz, maxRange);
      if (hitBarrel) { this._detonateBarrel(hitBarrel); continue; }

      // Raycast active enemies
      let bestIdx = -1, bestT = maxRange;
      for (let i = 0; i < this.director.enemies.length; i++) {
        const e = this.director.enemies[i];
        const ex = e.wx - eye.x, ey = (e.wy + e.h * 0.55) - eye.y, ez = e.wz - eye.z;
        const proj = ex * rx + ey * ry + ez * rz;
        if (proj < 0.4 || proj > bestT) continue;
        const perpX = ex - rx * proj, perpY = ey - ry * proj, perpZ = ez - rz * proj;
        const hitR = Math.max(0.72, e.w * 0.48);
        if (Math.hypot(perpX, perpZ) <= hitR && Math.abs(perpY) <= e.h * 0.58) {
          bestT = proj;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        this._damageEnemy(bestIdx, dmg, isSilver);
      }
    }
  }

  _damageEnemy(idx, baseDmg, isSilver) {
    const e = this.director.enemies[idx];
    if (!e) return;
    const mod = this.director.getEquippedMod();
    let mult = 1.0;
    if (e.occult && (isSilver || mod.id === 'silver_barrel')) mult *= 1.45;
    if (e.occult && this.director.hasArtifact('preacher_rosary')) mult *= 1.35;
    if (this.player.crouching && !e.alerted) mult *= 1.75; // Blood West Stealth Ambush Crit!

    const finalDmg = Math.max(1, Math.round(baseDmg * mult));
    e.hp -= finalDmg;
    e.hurtFlash = 1.0;
    e.alerted = true;
    this.director.hitMarker = 1.0;
    this.hud.spawnImpactParticles('blood', 7);
    this.audio.playReal('hnd_bullet_hit', 0.52);

    if (e.hp <= 0) {
      const res = this.director.killEnemy(idx, this.stateStore, this.rpg, (wx, wy, wz, itemId, qty, tex) => {
        this.worldDrops.push({ wx, wy, wz, itemId, qty, tex, bob: Math.random() * 6 });
      });
      if (res) {
        this.hud.toast(res.wildlife
          ? `Hunted ${res.name} — loot dropped! [F]`
          : `Defeated ${res.name}! +$${res.gold}`);
      }
    }
  }

  _raycastTntBarrel(eye, rx, ry, rz, maxRange) {
    for (const ch of this.streamer.chunks.values()) {
      for (const b of (ch.tntBarrels || [])) {
        if (b.exploded) continue;
        const bx = b.wx - eye.x, by = (b.wy + 0.7) - eye.y, bz = b.wz - eye.z;
        const proj = bx * rx + by * ry + bz * rz;
        if (proj < 0.5 || proj > maxRange) continue;
        if (Math.hypot(bx - rx * proj, bz - rz * proj) < 0.9 && Math.abs(by - ry * proj) < 1.0) {
          return { barrel: b, chunk: ch };
        }
      }
    }
    return null;
  }

  _detonateBarrel({ barrel, chunk }) {
    barrel.exploded = true;
    const sIdx = chunk.sprites.findIndex((s) => s.id === barrel.id);
    if (sIdx >= 0) chunk.sprites.splice(sIdx, 1);
    this._triggerExplosion(barrel.wx, barrel.wy + 0.8, barrel.wz, 9.5, 95);
  }

  _triggerExplosion(wx, wy, wz, radius, dmg) {
    this.audio.playReal('hnd_boom', 0.85);
    this.fxBursts.push({ wx, wy, wz, t: 0, dur: 0.45, size: 3.4 });
    for (let i = this.director.enemies.length - 1; i >= 0; i--) {
      const e = this.director.enemies[i];
      const d = Math.hypot(e.wx - wx, e.wz - wz);
      if (d <= radius) this._damageEnemy(i, Math.round(dmg * (1 - d / (radius * 1.25))), false);
    }
    // Chain-react nearby TNT barrels!
    for (const ch of this.streamer.chunks.values()) {
      for (const b of (ch.tntBarrels || [])) {
        if (!b.exploded && Math.hypot(b.wx - wx, b.wz - wz) <= radius) {
          this._detonateBarrel({ barrel: b, chunk: ch });
        }
      }
    }
  }

  // ============================================================================
  // REAL SURVIVALISM TREE CHOPPING -> FALLING TREE -> STUMP -> TIMBER LOG DROPS
  // AND REAL ORE VEIN MINING WITH SPARKS & PERSISTENT STATE!
  // ============================================================================
  _strikeHarvestNode(eye, dir, weaponKey) {
    const fwdX = Math.sin(this.player.yaw), fwdZ = -Math.cos(this.player.yaw);
    let best = null, bestDist = 5.6;
    for (const ch of this.streamer.chunks.values()) {
      for (const node of (ch.harvestNodes || [])) {
        if (node.harvested) continue;
        const dx = node.wx - eye.x, dz = node.wz - eye.z;
        const dist = Math.hypot(dx, dz);
        if (dist > bestDist) continue;
        const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.01, dist);
        if (dot > 0.65) { bestDist = dist; best = { node, chunk: ch }; }
      }
    }
    if (!best) return false;

    const { node, chunk } = best;
    const isTree = node.kind === 'tree';
    const toolBonus = (isTree && weaponKey === 'axe') || (!isTree && weaponKey === 'pickaxe') ? 35 : 15;
    node.hp -= toolBonus;
    this.harvestTarget = node;
    this.hud.spawnImpactParticles(isTree ? 'wood' : 'ore', 14);
    this.audio.playReal(isTree ? 'surv_wood_chop' : 'surv_ore_mine', 0.8);

    if (node.hp <= 0) {
      node.harvested = true;
      this.harvestTarget = null;
      this.stateStore.markHarvested(chunk.key, node.id);

      // Remove standing tree/vein sprite & interact prompt from chunk immediately!
      const sIdx = chunk.sprites.findIndex((s) => s.id === node.id);
      if (sIdx >= 0) chunk.sprites.splice(sIdx, 1);
      const iIdx = chunk.interactables.findIndex((it) => it.id === node.id);
      if (iIdx >= 0) chunk.interactables.splice(iIdx, 1);

      if (isTree) {
        // 1. REAL FALLING TREE SEQUENCE (Tilts 0 -> 86° over 1.05s with timber crash!)
        this.fallingTrees.push({
          tex: node.tex, wx: node.wx, wy: node.wy, wz: node.wz,
          w: node.w, h: node.h, t: 0, dur: 1.05,
        });
        // 2. Replace with permanent Tree Stump right in the world!
        chunk.sprites.push({
          id: `${node.id}_stump`, tex: 'tree_stump',
          wx: node.wx, wy: node.wy, wz: node.wz, w: 1.25, h: 0.95,
        });
        // 3. Spawn 3 physical pickable Timber Logs on the ground (plus auto-harvest 1 log!)
        this.inventory.add('wood', 2);
        for (let k = 0; k < 2; k++) {
          const ang = k * 2.1 + 0.4;
          this.worldDrops.push({
            wx: node.wx + Math.cos(ang) * 1.4,
            wy: sampleWorldHeight(node.wx + Math.cos(ang) * 1.4, node.wz + Math.sin(ang) * 1.4),
            wz: node.wz + Math.sin(ang) * 1.4,
            itemId: 'wood', qty: 2, tex: 'timber_log', bob: k,
          });
        }
        this.stateStore.stats.treesFelled = (this.stateStore.stats.treesFelled || 0) + 1;
        this.rpg.skills.survival = Math.min(100, this.rpg.skills.survival + 2);
        this.audio.playReal('surv_tree_fall', 0.85);
        this.hud.toast(`TIMBER! Felled ${node.label} (+2 Timber Logs + felled logs on ground [F])`);
      } else {
        // Real Ore Vein / Berry Bush harvest!
        const itemId = node.yieldItem || 'iron_ore';
        this.inventory.add(itemId, 3);
        this.worldDrops.push({
          wx: node.wx + 0.6, wy: node.wy, wz: node.wz + 0.5,
          itemId: 'stone', qty: 2, tex: 'rock_prop', bob: 0,
        });
        this.stateStore.stats.oresMined = (this.stateStore.stats.oresMined || 0) + 1;
        this.rpg.skills.survival = Math.min(100, this.rpg.skills.survival + 2);
        this.audio.playReal('hnd_coin', 0.72);
        this.hud.toast(`Mined ${node.label}! +3 ${ITEM_DEFS[itemId].name}`);
      }
      this.director.addXp(18);
    }
    return true;
  }

  // ============================================================================
  // INTERACTIONS, DIALOGUE, INVENTORY USE, CRAFTING, CONSTRUCTION & DUNGEONS
  // ============================================================================
  _handleInteract() {
    if (!this.nearestInteract) return;
    const it = this.nearestInteract;

    if (it.kind === 'npc' || it.kind === 'npc_dialogue') {
      this.hud.openDialogue(it.npcId || 'sheriff_vance');
      return;
    }
    if (it.kind === 'workbench' || it.kind === 'campfire') {
      this.hud.openTab('crafting');
      return;
    }
    if (it.kind === 'stash') {
      this.hud.openTab('inventory');
      return;
    }
    if (it.kind === 'bedroll') {
      this.minuteOfDay = (this.minuteOfDay + 360) % 1440;
      this.director.hp = this.director.maxHp;
      this.director.stamina = this.director.maxStamina;
      this.saveGame(false);
      this.hud.toast(`Rested until ${this._formatClock()} — Health & Stamina restored & saved!`);
      return;
    }
    if (it.kind === 'bounty_board') {
      this.hud.openTab('quests');
      return;
    }
    if (it.kind === 'dungeon_enter' || it.kind === 'dungeon_portal') {
      this._enterDungeon(it.dungeonId || it.locId);
      return;
    }
    if (it.kind === 'dungeon_exit') {
      this._exitDungeon();
      return;
    }
    if (it.kind === 'occult_shrine') {
      this.director.gold += 65;
      this.director.addPressure(22);
      this.audio.playReal('hnd_pickup', 0.8);
      this.hud.toast('Activated Cursed Altar! +$65 Gold, +22 Supernatural Pressure!');
      return;
    }
    if (it.kind === 'dungeon_chest') {
      this.director.gold += 140;
      this.director.addXp(120);
      this.inventory.add('silver_ore', 4);
      this.inventory.add('ammo_silver', 12);
      this.rpg.worldStates.blackHollowCleansed = true;
      this.audio.playReal('hnd_coin', 0.85);
      this.hud.toast('Claimed Expedition Relic Vault! +$140 Gold, +4 Silver Ore, +12 Silver Rounds!');
      return;
    }
    if (it.kind === 'ore_silver' || it.kind === 'harvest_berry') {
      const rewardId = it.kind === 'ore_silver' ? 'silver_ore' : 'herb';
      this.inventory.add(rewardId, 2);
      this.audio.playReal('hnd_pickup', 0.7);
      this.hud.toast(`Gathered +2 ${ITEM_DEFS[rewardId].name}!`);
    }
  }

  handleDialogueAction(action) {
    if (action === 'accept_bounty_burt') {
      this.hud.waypointId = 'corbucci_fort';
      this.hud.toast('Bounty accepted: Corbucci Fort (DBP30 MF05) marked on your compass!');
    } else if (action === 'accept_quest_mine') {
      this.hud.waypointId = 'black_hollow_mine';
      this.hud.toast('Quest tracked: Black Hollow Silver Mine marked on your compass!');
    } else if (action === 'accept_quest_tacos') {
      this.hud.waypointId = 'tacos_canyon';
      this.hud.toast('Quest tracked: Faceful of Tacos Canyon (Fistful) marked on your compass!');
    } else if (action === 'claim_burt_reward') {
      if (this.rpg.worldStates.corbucciCleared) {
        this.director.gold += 250;
        this.director.addXp(220);
        const q = this.rpg.quests.find((x) => x.id === 'bounty_burt');
        if (q) q.status = 'completed';
        this.hud.toast('Black Hand Burt bounty paid! +$250 Gold, +220 XP!');
      } else {
        this.hud.toast('Black Hand Burt still holds Corbucci Fort to the northeast!');
      }
    } else if (action === 'give_silver_bonus') {
      this.inventory.add('ammo_silver', 12);
      this.hud.toast('Marshal Vance handed you +12 Silver .45 Rounds!');
    } else if (action === 'give_bandage_bonus') {
      this.inventory.add('bandage', 2);
      this.hud.toast('Doc Hollister gave you +2 Frontier Bandages!');
    } else if (action === 'heal_full') {
      this.director.hp = this.director.maxHp;
      this.director.hunger = this.director.maxHunger;
      this.hud.toast('Patched up! Full Health & Hunger restored.');
    }
  }

  useInventoryItem(id) {
    const def = ITEM_DEFS[id];
    if (!def) return;
    if (def.cat === 'weapons' || def.cat === 'tools' || def.cat === 'relics') {
      const idx = UNIFIED_WEAPONS.findIndex((w) => w.id === def.weaponId);
      if (idx >= 0) {
        this.weapons.selectSlot(idx, this.audio);
        this.hud.closeLedger();
      }
      return;
    }
    if (def.cat === 'consumables' && this.inventory.remove(id, 1)) {
      if (def.healHp) this.director.hp = Math.min(this.director.maxHp, this.director.hp + def.healHp);
      if (def.healHunger) this.director.hunger = Math.min(this.director.maxHunger, this.director.hunger + def.healHunger);
      if (def.healStam) this.director.stamina = Math.min(this.director.maxStamina, this.director.stamina + def.healStam);
      this.audio.playReal(def.healHunger ? 'surv_eat' : 'hnd_pickup', 0.72);
      this.hud.toast(`Used ${def.name}!`);
    }
  }

  dropInventoryItem(id) {
    if (this.inventory.remove(id, 1)) {
      const dir = this._getAimDir();
      const wx = this.player.pos.x + dir.x * 2.0;
      const wz = this.player.pos.z + dir.z * 2.0;
      this.worldDrops.push({
        wx, wy: this.inDungeon ? 0 : sampleWorldHeight(wx, wz), wz,
        itemId: id, qty: 1, tex: id === 'wood' ? 'timber_log' : 'gold_bag', bob: 0,
      });
      this.hud.toast(`Dropped ${ITEM_DEFS[id].name} onto the ground.`);
    }
  }

  craftRecipe(recipeId) {
    const r = CRAFTING_RECIPES.find((x) => x.id === recipeId);
    if (!r) return;
    const reqs = r.in || {};
    if (!Object.entries(reqs).every(([k, v]) => this.inventory.countAll(k) >= v)) {
      this.hud.toast('Missing required materials!');
      return;
    }
    for (const [k, v] of Object.entries(reqs)) this.inventory.consumeFromAll(k, v);
    for (const [k, v] of Object.entries(r.out || {})) this.inventory.add(k, v);
    this.rpg.skills.survival = Math.min(100, this.rpg.skills.survival + 2);
    this.audio.playReal('hnd_pickup', 0.75);
    this.hud.toast(`Crafted ${r.name}!`);
  }

  buildStructure(structId) {
    const b = BUILD_STRUCTURES.find((x) => x.id === structId);
    if (!b || this.inDungeon) { this.hud.toast('Build camps outdoors on the frontier!'); return; }
    if (!Object.entries(b.cost).every(([k, v]) => this.inventory.countAll(k) >= v)) {
      this.hud.toast('Not enough materials to construct that!');
      return;
    }
    for (const [k, v] of Object.entries(b.cost)) this.inventory.consumeFromAll(k, v);
    const dir = this._getAimDir();
    const wx = this.player.pos.x + dir.x * 3.8;
    const wz = this.player.pos.z + dir.z * 3.8;
    const wy = sampleWorldHeight(wx, wz);
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    const key = `${cx},${cz}`;
    this.stateStore.addCamp(key, wx, wy, wz, b.id);
    // Force immediate chunk rebuild so the constructed Campfire/Bedroll/Stash/Barricade renders live!
    const existing = this.streamer.chunks.get(key);
    if (existing) {
      this.streamer._disposeChunkRecord(existing);
      this.streamer.chunks.delete(key);
      this.streamer._buildChunk(cx, cz, 0);
    }
    this.audio.playReal('surv_wood_chop', 0.8);
    this.hud.toast(`Constructed ${b.name} right into the persistent frontier!`);
  }

  _enterDungeon(locId) {
    const loc = FRONTIER_LOCATIONS.find((l) => l.id === locId);
    if (!loc) return;
    this.savedExterior = {
      x: this.player.pos.x, y: this.player.pos.y, z: this.player.pos.z,
      yaw: this.player.yaw, pitch: this.player.pitch,
    };
    this.dungeonVisits[locId] = (this.dungeonVisits[locId] || 0) + 1;
    this.dungeon = new DungeonExpedition(loc, this.dungeonVisits[locId]);
    this.dungeonMeshes = [];
    for (const [texKey, batch] of this.dungeon.builder.buckets.entries()) {
      if (batch.indices.length > 0) {
        this.dungeonMeshes.push(
          this.renderer.createBuildingMesh(new Float32Array(batch.verts), new Uint16Array(batch.indices), texKey)
        );
      }
    }
    this.inDungeon = true;
    this.director.enemies = [];
    this.director.corpses = [];
    this.director.enemyProjectiles = [];
    this.director.spawnedIds.clear();
    this.player.pos = { ...this.dungeon.spawnPos };
    this.player.yaw = 0;
    this.hud.toast(`Entered ${loc.name} — Mutations: ${this.dungeon.mutations.map((m) => m.name).join(' + ')}`);
  }

  _exitDungeon() {
    if (!this.inDungeon) return;
    this.inDungeon = false;
    if (this.dungeonMeshes) {
      for (const m of this.dungeonMeshes) this.renderer.disposeMesh(m);
      this.dungeonMeshes = [];
    }
    this.dungeon = null;
    this.director.enemies = [];
    this.director.corpses = [];
    this.director.enemyProjectiles = [];
    this.director.spawnedIds.clear();
    if (this.savedExterior) {
      this.player.pos = { x: this.savedExterior.x, y: this.savedExterior.y, z: this.savedExterior.z };
      this.player.yaw = this.savedExterior.yaw;
      this.player.pitch = this.savedExterior.pitch;
      this.streamer.initAtWorld(this.player.pos.x, this.player.pos.z);
    }
    this.hud.toast('Returned to the Frontier Surface!');
  }

  _formatClock() {
    const m = Math.floor(((this.minuteOfDay % 1440) + 1440) % 1440);
    const h24 = Math.floor(m / 60);
    const min = String(m % 60).padStart(2, '0');
    const ap = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 || 12;
    return `${h12}:${min} ${ap}`;
  }

  saveGame(showToast = true) {
    const payload = {
      version: 1,
      player: { pos: this.player.pos, yaw: this.player.yaw, pitch: this.player.pitch },
      minuteOfDay: this.minuteOfDay,
      weatherIdx: this.weatherIdx,
      director: this.director.serialize(),
      inventory: this.inventory.serialize(),
      weapons: this.weapons.serialize(),
      rpg: this.rpg.serialize(),
      worldState: this.stateStore.serialize(),
      waypointId: this.hud.waypointId,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    if (showToast) this.hud.toast('Unified Frontier Saved [F5]!');
  }

  loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (d.player?.pos) {
        this.player.pos = { ...d.player.pos };
        this.player.yaw = d.player.yaw ?? 0;
        this.player.pitch = d.player.pitch ?? 0;
      }
      if (typeof d.minuteOfDay === 'number') this.minuteOfDay = d.minuteOfDay;
      if (typeof d.weatherIdx === 'number') this.weatherIdx = d.weatherIdx;
      this.director.deserialize(d.director);
      this.inventory.deserialize(d.inventory);
      this.weapons.deserialize(d.weapons);
      this.rpg.deserialize(d.rpg);
      this.stateStore.deserialize(d.worldState);
      if (d.waypointId) this.hud.waypointId = d.waypointId;
      this.streamer.initAtWorld(this.player.pos.x, this.player.pos.z);
      for (let i = 0; i < 8; i++) {
        const sp = this.streamer.streaming.worldToScene(this.player.pos.x, this.player.pos.z);
        this.streamer.update(sp.x, sp.z, 0, 0, 4);
      }
      this.hud.toast('Loaded Unified Frontier Save [F9]!');
      return true;
    } catch (_) { return false; }
  }

  // ============================================================================
  // MAIN 60FPS SIMULATION & RENDER LOOP
  // ============================================================================
  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.ready) return;

    this.frameCount++;
    if (dt > 0.001) this.fpsEma = lerp(this.fpsEma, 1 / dt, 0.08);
    const timeScale = this.weapons.getTimeScale();

    if (this.running && !this.hud.isModalOpen()) {
      this._updatePlayer(dt);
      this.minuteOfDay = (this.minuteOfDay + dt * timeScale * 1.1) % 1440;
      this.weapons.update(dt, this.audio);

      // Auto-fire for held full-auto Dual SMGs!
      if (this.mouseDown && this.weapons.getWeaponDef().auto && this.weapons.state === 'idle') {
        this._fireCurrentWeapon(false);
      }

      // Quickdraw Deadeye target painting near center reticle!
      if (this.weapons.quickdrawActive) {
        const dir = this._getAimDir();
        for (const e of this.director.enemies) {
          const dx = e.wx - this.player.pos.x, dz = e.wz - this.player.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 42 && (dx * dir.x + dz * dir.z) / Math.max(0.1, dist) > 0.92) {
            e.lockedTarget = true;
          }
        }
      }

      // Continuous Open-World Streaming & Discovery
      if (!this.inDungeon) {
        const sp = this.streamer.streaming.worldToScene(this.player.pos.x, this.player.pos.z);
        this.streamer.update(sp.x, sp.z, this.player.vel.x, this.player.vel.z, 2);
        const loc = getLocationAt(this.player.pos.x, this.player.pos.z);
        if (loc && this.stateStore.discover(loc.id)) {
          this.hud.toast(`Discovered ${loc.name} (${loc.source})!`);
          this.director.addXp(30);
        }
        // Spatialized Fistful Saloon Ragtime Piano near Dustwater & El Passo Saloons!
        const dDust = Math.hypot(this.player.pos.x - (-15), this.player.pos.z - (-15));
        const dElP = Math.hypot(this.player.pos.x - (-275), this.player.pos.z - (-115));
        this.audio.updateSaloonMusic(Math.min(dDust, dElP));
      }

      // Update active unified enemies, wildlife, Hat distraction & deflectable projectiles!
      this.director.syncSpawnsFromChunks(
        this.streamer.chunks, this.player.pos, this.stateStore,
        this.inDungeon, this.dungeon?.spawnPoints || null
      );
      this.director.update(dt, this.player.pos, this.keys.has('ShiftLeft') && this.director.stamina > 5, this.inDungeon, this.audio, {
        timeScale,
        crouching: this.player.crouching,
        hatPos: this.activeHat,
      });

      this._updateDynamicWorld(dt * timeScale);
      this._scanNearestInteractable();

      // Gentle 45s autosave
      this.autosaveTimer += dt;
      if (this.autosaveTimer > 45) { this.autosaveTimer = 0; this.saveGame(false); }
    } else if (!this.running) {
      // Gentle scenic camera sway on the live Unified Main Menu!
      this.player.yaw = Math.sin(now * 0.00018) * 0.16;
    }

    // Build dynamic 3D sprite batch (falling trees, thrown hat, boomerang, arrows, grenades, flames, explosions, enemy projectiles, ground loot drops!)
    const dynamicSprites = this._gatherDynamicSprites();

    // Render 3D WebGL2 World via FrontierRenderer.renderFrame!
    const pressureTier = this.director.getPressureTier();
    const eyeY = this.player.pos.y + (this.weapons.slideTimer > 0 ? 0.92 : this.player.crouching ? 1.15 : this.player.eyeHeight);
    const camScene = this.inDungeon
      ? { x: this.player.pos.x, z: this.player.pos.z }
      : this.streamer.streaming.worldToScene(this.player.pos.x, this.player.pos.z);

    this.renderer.renderFrame({
      camPos: [camScene.x, eyeY, camScene.z],
      yaw: this.player.yaw,
      pitch: this.player.pitch,
      timeSec: now * 0.001,
      minuteOfDay: this.minuteOfDay,
      weather: WEATHER_MODES[this.weatherIdx],
      pressureTier,
      inDungeon: this.inDungeon,
      dungeonMeshes: this.dungeonMeshes || [],
      dungeonSprites: this.dungeon?.sprites || null,
      dungeonLights: this.dungeon?.lights || null,
      dungeonFogTint: this.dungeon?.mutations[0]?.fogTint || null,
      streamer: this.streamer,
      enemies: this.director.enemies,
      corpses: this.director.corpses,
      dynamicSprites,
      worldToScene: (wx, wz) => this.streamer.streaming.worldToScene(wx, wz),
    });

    // Render Unified Western HUD + Real HND Multi-Frame Weapon Viewmodel!
    if (this.running) {
      this.hud.renderFrame(dt, {
        director: this.director,
        weapons: this.weapons,
        inventory: this.inventory,
        playerPos: this.player.pos,
        yaw: this.player.yaw,
        timeStr: this._formatClock(),
        regionName: this.inDungeon ? this.dungeon.location.name : getWorldRegionName(this.player.pos.x, this.player.pos.z),
        interactPrompt: this.nearestInteract ? `[E] ${this.nearestInteract.label}` : null,
        harvestTarget: this.harvestTarget,
        inDungeon: this.inDungeon,
        moveBob: this.player.moveBob,
      });
    }
  }

  _updatePlayer(dt) {
    const fwdX = Math.sin(this.player.yaw), fwdZ = -Math.cos(this.player.yaw);
    const rightX = Math.cos(this.player.yaw), rightZ = Math.sin(this.player.yaw);

    let mx = 0, mz = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp'))    { mx += fwdX; mz += fwdZ; }
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown'))  { mx -= fwdX; mz -= fwdZ; }
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) { mx += rightX; mz += rightZ; }
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft'))  { mx -= rightX; mz -= rightZ; }
    const mLen = Math.hypot(mx, mz);
    if (mLen > 0.01) { mx /= mLen; mz /= mLen; }

    const sprinting = this.keys.has('ShiftLeft') && this.director.stamina > 6 && !this.player.crouching;
    const speed = (this.weapons.slideTimer > 0 ? 15.5 : sprinting ? 12.2 : this.player.crouching ? 4.6 : 7.8)
      * this.director.getMoveSpeedMult() * (this.weapons.basilissaTimer > 0 ? 1.25 : 1.0);

    const nx = this.player.pos.x + mx * speed * dt;
    const nz = this.player.pos.z + mz * speed * dt;
    const colls = this.inDungeon ? this.dungeon.colliders : this.streamer.getNearbyColliders(nx, nz);

    const tryMove = (tx, tz) => {
      for (const c of colls) {
        if (tx + 0.45 > c.minX && tx - 0.45 < c.maxX && tz + 0.45 > c.minZ && tz - 0.45 < c.maxZ) return false;
      }
      return true;
    };
    if (tryMove(nx, this.player.pos.z)) this.player.pos.x = nx;
    if (tryMove(this.player.pos.x, nz)) this.player.pos.z = nz;

    // Gravity + Jump
    if (this.keys.has('Space') && this.player.onGround) {
      this.player.vel.y = 7.6;
      this.player.onGround = false;
    }
    this.player.vel.y -= 20 * dt;
    this.player.pos.y += this.player.vel.y * dt;

    const floorY = this.inDungeon ? 0 : sampleWorldHeight(this.player.pos.x, this.player.pos.z);
    if (this.player.pos.y <= floorY) {
      this.player.pos.y = floorY;
      this.player.vel.y = 0;
      this.player.onGround = true;
    }

    if (mLen > 0.01 && this.player.onGround) {
      this.player.moveBob += dt * (sprinting ? 14 : 9);
      this.player.stepTimer -= dt;
      if (this.player.stepTimer <= 0) {
        this.player.stepTimer = sprinting ? 0.30 : 0.45;
        this.audio.playStep(sprinting);
      }
    }
  }

  _updateDynamicWorld(dt) {
    // 1. Real Falling Trees Animation!
    for (let i = this.fallingTrees.length - 1; i >= 0; i--) {
      const f = this.fallingTrees[i];
      f.t += dt;
      if (f.t >= f.dur) this.fallingTrees.splice(i, 1);
    }

    // 2. Active Thrown Western Hat Physics!
    if (this.activeHat) {
      const h = this.activeHat;
      h.life -= dt;
      if (!h.landed) {
        h.vy -= 16 * dt;
        h.wx += h.vx * dt; h.wy += h.vy * dt; h.wz += h.vz * dt;
        const gY = this.inDungeon ? 0 : sampleWorldHeight(h.wx, h.wz);
        if (h.wy <= gY + 0.1) { h.wy = gY + 0.1; h.landed = true; h.vx = h.vy = h.vz = 0; }
      }
      if (h.life <= 0) { this.activeHat = null; this.weapons.hatActive = false; }
    }

    // 3. Active Player Projectiles (Returning Boomerang, Arrows, TNT Grenades, Dark Staff Flames)
    for (let i = this.playerProjectiles.length - 1; i >= 0; i--) {
      const p = this.playerProjectiles[i];
      p.life -= dt;
      p.t = (p.t || 0) + dt;

      if (p.kind === 'boomerang') {
        if (p.t > 0.55) p.returning = true;
        if (p.returning) {
          const dx = this.player.pos.x - p.wx, dy = (this.player.pos.y + 1.3) - p.wy, dz = this.player.pos.z - p.wz;
          const d = Math.hypot(dx, dy, dz) || 1;
          p.vx = (dx / d) * 28; p.vy = (dy / d) * 28; p.vz = (dz / d) * 28;
          if (d < 1.5) { this.playerProjectiles.splice(i, 1); continue; }
        }
        // Boomerang physically retrieves frontier loot drops back to Corzo!
        for (let k = this.worldDrops.length - 1; k >= 0; k--) {
          const dr = this.worldDrops[k];
          if (Math.hypot(dr.wx - p.wx, dr.wz - p.wz) < 3.0) {
            this.inventory.add(dr.itemId, dr.qty);
            this.worldDrops.splice(k, 1);
            this.audio.playReal('hnd_pickup', 0.65);
            this.hud.toast(`Boomerang fetched ${ITEM_DEFS[dr.itemId].name}!`);
          }
        }
      } else if (p.kind === 'grenade') {
        p.vy -= 18 * dt;
        const gY = this.inDungeon ? 0 : sampleWorldHeight(p.wx, p.wz);
        if (p.wy <= gY + 0.25 && p.vy < 0) { p.wy = gY + 0.25; p.vy = -p.vy * 0.45; p.vx *= 0.65; p.vz *= 0.65; }
      } else if (p.kind === 'arrow') {
        p.vy -= 9 * dt;
      }

      p.wx += p.vx * dt; p.wy += p.vy * dt; p.wz += p.vz * dt;

      // Enemy collision check
      let hit = false;
      for (let j = this.director.enemies.length - 1; j >= 0; j--) {
        const e = this.director.enemies[j];
        if (Math.hypot(p.wx - e.wx, p.wz - e.wz) < 1.5 && Math.abs(p.wy - (e.wy + e.h * 0.5)) < e.h * 0.6) {
          this._damageEnemy(j, p.dmg, false);
          if (p.kind === 'boomerang') p.returning = true;
          else { hit = true; break; }
        }
      }

      if (hit || p.life <= 0) {
        if (p.kind === 'grenade') this._triggerExplosion(p.wx, p.wy, p.wz, 9.0, p.dmg);
        if (p.kind === 'staff') this._triggerExplosion(p.wx, p.wy, p.wz, 4.5, 40);
        this.playerProjectiles.splice(i, 1);
      }
    }

    // 4. Active 3D Explosion FX bursts
    for (let i = this.fxBursts.length - 1; i >= 0; i--) {
      this.fxBursts[i].t += dt;
      if (this.fxBursts[i].t >= this.fxBursts[i].dur) this.fxBursts.splice(i, 1);
    }

    // 5. Auto-pickup world drops if player walks right over them (<1.5m)
    for (let i = this.worldDrops.length - 1; i >= 0; i--) {
      const dr = this.worldDrops[i];
      dr.bob += dt * 3;
      if (Math.hypot(dr.wx - this.player.pos.x, dr.wz - this.player.pos.z) < 1.6) {
        this.inventory.add(dr.itemId, dr.qty);
        this.worldDrops.splice(i, 1);
        this.audio.playReal('hnd_pickup', 0.6);
        this.hud.toast(`Picked up ${ITEM_DEFS[dr.itemId].name} ×${dr.qty}`);
      }
    }
  }

  _gatherDynamicSprites() {
    const list = [];
    for (const f of this.fallingTrees) {
      const p = Math.min(1, f.t / f.dur);
      const tilt = p * p * (Math.PI * 0.48); // Accelerating gravity tree fall!
      list.push({ tex: f.tex, wx: f.wx, wy: f.wy, wz: f.wz, w: f.w, h: f.h, tilt });
    }
    if (this.activeHat) {
      list.push({ tex: 'proj_hat', wx: this.activeHat.wx, wy: this.activeHat.wy, wz: this.activeHat.wz, w: 0.78, h: 0.52 });
    }
    for (const p of this.playerProjectiles) {
      list.push({ tex: p.tex, wx: p.wx, wy: p.wy, wz: p.wz, w: p.w, h: p.h, emissive: !!p.emissive });
    }
    for (const ep of this.director.enemyProjectiles) {
      list.push({ tex: ep.tex, wx: ep.wx, wy: ep.wy, wz: ep.wz, w: 0.75, h: 0.75, emissive: true });
    }
    for (const b of this.fxBursts) {
      const frame = b.t < 0.22 ? 'fx_expl_1' : 'fx_expl_2';
      list.push({ tex: frame, wx: b.wx, wy: b.wy - 0.8, wz: b.wz, w: b.size, h: b.size, emissive: true });
    }
    for (const dr of this.worldDrops) {
      list.push({ tex: dr.tex, wx: dr.wx, wy: dr.wy + Math.sin(dr.bob) * 0.08, wz: dr.wz, w: 0.95, h: 0.8 });
    }
    return list;
  }

  _scanNearestInteractable() {
    const sources = this.inDungeon ? this.dungeon.interactables : (() => {
      const arr = [];
      for (const ch of this.streamer.chunks.values()) for (const it of ch.interactables) arr.push(it);
      return arr;
    })();
    let best = null, bestD = 999;
    for (const it of sources) {
      const d = Math.hypot(it.wx - this.player.pos.x, it.wz - this.player.pos.z);
      if (d <= (it.radius || 3.5) && d < bestD) { bestD = d; best = it; }
    }
    this.nearestInteract = best;
  }

  // Diagnostic & Automated Gameplay Proof Bridge
  _exposeDiagnostics() {
    window.__WEIRD_WEST__ = {
      startGame: () => document.getElementById('btn-new-game')?.click(),
      getState: () => ({
        ready: this.ready,
        running: this.running,
        pos: { ...this.player.pos },
        yaw: this.player.yaw,
        region: getWorldRegionName(this.player.pos.x, this.player.pos.z),
        inDungeon: this.inDungeon,
        fps: Math.round(this.fpsEma),
        drawCalls: this.renderer.stats.drawCalls,
        loadedTextures: this.renderer.textures.size,
        loadedHndFrames: this.weapons.images.size,
        loadedAudioClips: this.audio.stats.loaded,
        activeWeapon: this.weapons.getWeaponDef().name,
        weaponState: this.weapons.state,
        cylinder: [...this.weapons.cylinder],
        enemiesCount: this.director.enemies.length,
        enemyTypesPresent: [...new Set(this.director.enemies.map((e) => e.kind))],
        corpsesCount: this.director.corpses.length,
        fallingTreesCount: this.fallingTrees.length,
        worldDropsCount: this.worldDrops.length,
        treesFelled: this.stateStore.stats.treesFelled || 0,
        oresMined: this.stateStore.stats.oresMined || 0,
        foesDefeated: this.stateStore.stats.foesDefeated,
        gold: this.director.gold,
        hp: Math.round(this.director.hp),
        hunger: Math.round(this.director.hunger),
        woodCount: this.inventory.countAll('wood'),
        silverOreCount: this.inventory.countAll('silver_ore'),
        discoveredCount: this.stateStore.discovered.size,
        activeTab: this.hud.activeTab,
        hatActive: !!this.activeHat,
        quickdrawActive: this.weapons.quickdrawActive,
        projectilesDeflected: this.director.metrics.projectilesDeflected,
        loadedChunks: this.streamer.chunks.size,
      }),
      moveTo: (x, z, yaw = 0) => {
        this.player.pos.x = x;
        this.player.pos.z = z;
        this.player.pos.y = sampleWorldHeight(x, z);
        this.player.yaw = yaw;
        this.player.pitch = -0.02;
        this.streamer.initAtWorld(x, z);
        for (let i = 0; i < 8; i++) {
          const sp = this.streamer.streaming.worldToScene(x, z);
          this.streamer.update(sp.x, sp.z, 0, 0, 4);
        }
        this.director.syncSpawnsFromChunks(this.streamer.chunks, this.player.pos, this.stateStore, false, null);
      },
      selectWeapon: (slot) => this.weapons.selectSlot(slot, this.audio),
      fireWeapon: (alt = false) => this._fireCurrentWeapon(alt),
      reloadWeapon: () => this.weapons.reload(this.inventory, this.audio, (m) => this.hud.toast(m)),
      throwHat: () => this._handleHatThrow(),
      toggleQuickdraw: () => this.weapons.toggleQuickdraw(this.audio, (m) => this.hud.toast(m)),
      startSlide: () => this.weapons.startSlide(this.audio),
      openTab: (tab) => this.hud.openTab(tab),
      closeLedger: () => this.hud.closeLedger(),
      openDialogue: (npcId) => this.hud.openDialogue(npcId),
      craftRecipe: (id) => this.craftRecipe(id),
      buildStructure: (id) => this.buildStructure(id),
      enterDungeon: (locId) => this._enterDungeon(locId),
      exitDungeon: () => this._exitDungeon(),
      saveGame: () => this.saveGame(true),
      loadGame: () => this.loadGame(),
      findNearestTree: () => {
        let best = null, bd = 9999;
        for (const ch of this.streamer.chunks.values()) {
          for (const n of (ch.harvestNodes || [])) {
            if (n.harvested || n.kind !== 'tree') continue;
            const d = Math.hypot(n.wx - this.player.pos.x, n.wz - this.player.pos.z);
            if (d < bd) { bd = d; best = n; }
          }
        }
        return best;
      },
      findNearestOre: () => {
        let best = null, bd = 9999;
        for (const ch of this.streamer.chunks.values()) {
          for (const n of (ch.harvestNodes || [])) {
            if (n.harvested || n.kind === 'tree') continue;
            const d = Math.hypot(n.wx - this.player.pos.x, n.wz - this.player.pos.z);
            if (d < bd) { bd = d; best = n; }
          }
        }
        return best;
      },
      aimAt: (wx, wy, wz) => {
        const dx = wx - this.player.pos.x;
        const dz = wz - this.player.pos.z;
        const dy = wy - (this.player.pos.y + this.player.eyeHeight);
        this.player.yaw = Math.atan2(dx, -dz);
        this.player.pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -1.1, 1.1);
      },
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const game = new UnifiedWeirdWestGame();
  game.init();
});
