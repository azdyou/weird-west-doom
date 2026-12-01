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
import { MusicAmbienceDirector } from './engine/musicDirector.js';
import {
  BIOMES, CHUNK_SIZE, FRONTIER_LOCATIONS, WATER_LEVEL,
  getLocationAt, getNearestLocation, getWorldRegionName, setWorldSeed, getWorldSeed,
} from './world/worldConfig.js';
import {
  sampleBiome, sampleWorldHeight, sampleRoadDistance, sampleRailDistance,
  sampleTerrainSlope, sampleRiverInfo, isInSafeTown,
} from './world/worldGen.js';
import { getWorldPrefabInstances, validateWorldSeed, clearPrefabCache } from './world/locationPrefabs.js';
import {
  BoxBatchBuilder, addRealWorkbench, addRealFurnace, addRealChest,
  addRealBedroll, addRealTimberCabin, addRealWatchtower,
  addRealStoneWall, addRealDoor, addRealSpikes, addRealFarmPlot,
} from './world/settlementBuilder.js';
import { WorldStateStore } from './world/worldStateStore.js';
import { ChunkStreamer } from './world/chunkStreamer.js';
import { DungeonExpedition, buildObsidianGrammarDungeon } from './world/dungeonGenerator.js';
import { generateObsidianGrammarLayout } from './world/obsidianGrammarDungeon.js';
import { getProceduralPoisForChunk, getRegionalSeedInfo } from './world/regionalPopulator.js';
import { DoomInfiniteDirector, ENEMY_TYPES, rollRarityTier } from './gameplay/doomInfiniteDirector.js';
import { WildlifeDirector } from './gameplay/wildlifeDirector.js';
import { segmentHitsSolidWall, findPathAStar, hasLineOfSight } from './gameplay/navPathfinder.js';
import { ATTACK_DEFS, ARCHETYPE_DEFS } from './gameplay/enemyBehaviors.js';
import { UnifiedInventory, ITEM_DEFS } from './gameplay/unifiedInventory.js';
import { HndWeaponController, UNIFIED_WEAPONS, DEDICATED_WHIP_DEF } from './gameplay/hndWeapons.js';
import { RpgWorldSimulation, CRAFTING_RECIPES, BUILD_STRUCTURES } from './gameplay/rpgSystems.js';
import { EquipmentAndModManager, ARMOR_CATALOG, BOOTS_CATALOG, MODPACK_DEFS, WEAPON_ASSEMBLIES } from './gameplay/equipmentAndMods.js';
import { CorruptionOmenManager, OMEN_DECK } from './gameplay/corruptionOmens.js';
import { SoulsLikeRewardDirector } from './gameplay/rewardDirector.js';
import { FrontierWeatherManager, WEATHER_PROFILES } from './engine/weatherManager.js';
import { WorldQaInspector } from './engine/worldQaInspector.js';
import { WesternDuelManager, DUEL_CHALLENGERS } from './gameplay/westernDuel.js';
import { LoreDocumentManager, LORE_DOCUMENTS } from './gameplay/loreDocuments.js';
import { MindMapManager } from './gameplay/mindMap.js';
import { WesternHud } from './ui/westernHud.js';

const SAVE_KEY = 'weird_west_unified_save_v2';

class UnifiedWeirdWestGame {
  constructor() {
    this.canvas = document.getElementById('gl-canvas');
    this.renderer = new FrontierRenderer(this.canvas);
    this.audio = new FrontierAudio();
    this.musicDirector = new MusicAmbienceDirector(this.audio);
    this.minuteOfDay = 10.25 * 60; // Crisp sunlit 10:15 AM Frontier morning!
    this.totalWorldHours = 10.25;
    this.weatherIdx = 0;           // WEATHER_MODES[0] = Clear Frontier
    this.stateStore = new WorldStateStore();
    this.streamer = new ChunkStreamer(this.renderer, this.stateStore);
    this.director = new DoomInfiniteDirector();
    this.wildlife = new WildlifeDirector();
    this.showNavDebug = false;
    this.inventory = new UnifiedInventory();
    this.weapons = new HndWeaponController();
    this.rpg = new RpgWorldSimulation();
    this.equipment = new EquipmentAndModManager();
    this.director.equipmentRef = this.equipment;
    this.omens = new CorruptionOmenManager();
    this.rewardDirector = new SoulsLikeRewardDirector();
    this.weatherManager = new FrontierWeatherManager();
    this.duel = new WesternDuelManager();
    this.lore = new LoreDocumentManager();
    this.mindMap = new MindMapManager();
    this.dungeonPlatformMeshes = [];
    this.qa = new WorldQaInspector(this);
    this.furnaceFuelTimer = 180; // Town smelter starts warm & ready; player furnaces can be stoked with timber!
    this.recoilPitchOffset = 0;  // Spring-damped camera recoil kick (returns cleanly to aim!)
    this.fovDeg = 66;            // Dynamic FOV (zooms smoothly to 59° in Deadeye, 69° sprinting!)
    this.fxTracers = [];         // 3D glowing bullet tracers, sniper lines & whip cracks

    // Animated Friendly Town NPCs (idle/walk/turn/talk/hurt/dead states!)
    this.friendlyNpcs = new Map();

    // Survivalism Live 3D Ghost Blueprint Construction Mode ([B] toggle, [R] rotate, [LMB] build, [X] dismantle!)
    this.buildMode = {
      active: false,
      bpIdx: 0,
      rotY: 0,
      wx: 0,
      wy: 0,
      wz: 0,
      valid: false,
      reason: '',
      meshes: [],
      builtSig: '',
    };

    this.hud = new WesternHud({
      getSnapshot: () => ({
        playerPos: this.player.pos,
        yaw: this.player.yaw,
        director: this.director,
        inventory: this.inventory,
        equipment: this.equipment,
        rpg: this.rpg,
        stateStore: this.stateStore,
        weapons: this.weapons,
        lore: this.lore,
        mindMap: this.mindMap,
        hndOptions: this.hndOptions,
        inDungeon: this.inDungeon,
      }),
      onToggleHndOption: (k) => this._toggleHndOption(k),
      openLoreDocument: (docId) => this.openLoreDocument(docId),
      useInventoryItem: (id) => this.useInventoryItem(id),
      dropInventoryItem: (id) => this.dropInventoryItem(id),
      craftRecipe: (id) => this.craftRecipe(id),
      buildStructure: (id) => this.buildStructure(id),
      equipArmor: (id) => {
        if (this.equipment.equipArmor(id)) {
          this.audio.playEvent('loot.pickup');
          const a = this.equipment.getArmor();
          const sb = this.equipment.getActiveSetBonus();
          this.hud.toast(`Equipped Armor: ${a.name}${sb ? ` · SET ACTIVE: ${sb.name}!` : ''}`);
        }
      },
      equipBoots: (id) => {
        if (this.equipment.equipBoots(id)) {
          this.audio.playEvent('loot.pickup');
          const b = this.equipment.getBoots();
          const sb = this.equipment.getActiveSetBonus();
          this.hud.toast(`Equipped Boots: ${b.name}${sb ? ` · SET ACTIVE: ${sb.name}!` : ''}`);
        }
      },
      applyModpack: (weaponId, modItemId) => {
        const res = this.equipment.applyModpackToWeapon(weaponId, modItemId, this.inventory);
        if (res.ok) {
          this.audio.playEvent(res.assembled ? 'ui.assembly.forge' : 'craft.furnace');
          this.hud.toast(res.msg);
        } else {
          this.audio.playEvent('ui.error');
          this.hud.toast(res.msg);
        }
        return res;
      },
      triggerArmorAbility: () => {
        const ab = this.equipment.triggerArmorAbility(this.director, this.audio);
        this.hud.toast(ab.msg || (ab.ok ? 'Activated Armor Ability!' : 'No active armor ability ready.'));
        return ab;
      },
      equipMod: (id) => {
        if (this.director.equipOrBuyMod(id)) {
          this.audio.playEvent('loot.pickup');
          this.hud.toast(`Equipped modpack: ${this.director.getEquippedMod().name}`);
        } else {
          this.audio.playEvent('ui.error');
          this.hud.toast('Not enough gold for that modpack!');
        }
      },
      toggleArtifact: (id) => {
        if (this.director.toggleArtifact(id)) {
          this.audio.playEvent('loot.pickup');
          this.hud.toast('Updated equipped Occult Artifacts.');
        }
      },
      acceptBounty: (id) => {
        const res = this.director.acceptBounty(id, this.player.pos);
        if (res.ok) {
          this.audio.playEvent('loot.pickup');
          this.hud.toast(res.msg);
        } else {
          this.hud.toast(res.msg);
        }
      },
      claimBounty: (id) => {
        const res = this.director.claimBounty(id, this.inventory, this.rpg);
        if (res.ok) {
          this.audio.playEvent('loot.rare');
          this.hud.toast(res.msg);
        } else {
          this.hud.toast(res.msg);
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
    this.fxBursts = [];         // Animated 3D explosion, muzzle spark, smoke & shell-casing bursts
    // Authentic High Noon Drifter CvarMenu-inspired gameplay & HUD preferences (persisted in localStorage)
    this.hndOptions = {
      hatOverlay: true,
      reloadMarquee: true,
      sparks: true,
      smoke: true,
      casings: true,
      autoReload: false,
      cameraRecoil: true,
      parryFlash: true,
    };
    try {
      const savedOpts = JSON.parse(localStorage.getItem('weird_west_hnd_options') || 'null');
      if (savedOpts && typeof savedOpts === 'object') Object.assign(this.hndOptions, savedOpts);
    } catch (_) {}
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
    const setStatus = (t, pct = 45) => {
      if (statusEl) statusEl.textContent = t;
      this.hud.setLoadingOverlay(true, pct, t);
    };
    setStatus('Loading frontier textures, animated sprites, firearms & western audio...', 28);

    await Promise.all([
      this.renderer.loadAssets('/openworld/assets'),
      this.weapons.load('/openworld/assets/hnd'),
      this.audio.loadManifest('/openworld/assets/sfx'),
    ]);
    setStatus('Streaming Dustwater Crossing & sixteen frontier regions...', 74);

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
    setStatus('Frontier ready — 16 unified regions, 12 weapons & 20 animated foe classes loaded.', 100);
    this.hud.setLoadingOverlay(false, 100);

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _bindMenu() {
    const menuEl = document.getElementById('unified-main-menu');
    const startGame = (loadSaved) => {
      this.audio.unlock();
      this.musicDirector.unlock();
      if (loadSaved) this.loadGame();
      this.running = true;
      this.hud.setPauseOpen(false);
      if (menuEl) menuEl.classList.add('hidden');
      document.getElementById('hud-root')?.classList.remove('hidden');
      this.canvas.requestPointerLock?.();
      this.hud.toast(loadSaved ? 'Returned to the Weird West.' : 'Dustwater Crossing — High Noon');
    };

    document.getElementById('btn-new-game')?.addEventListener('click', () => startGame(false));
    document.getElementById('btn-continue-game')?.addEventListener('click', () => startGame(true));
    document.getElementById('btn-toggle-controls')?.addEventListener('click', () => {
      document.getElementById('menu-options-card')?.classList.add('hidden');
      document.getElementById('menu-controls-card')?.classList.toggle('hidden');
    });
    document.getElementById('btn-toggle-options')?.addEventListener('click', () => {
      document.getElementById('menu-controls-card')?.classList.add('hidden');
      const card = document.getElementById('menu-options-card');
      if (card) {
        card.classList.toggle('hidden');
        this._renderMainMenuOptions(card);
      }
    });

    // Wire Illustrated Pause Menu Buttons
    document.getElementById('btn-pause-resume')?.addEventListener('click', () => {
      this.hud.setPauseOpen(false);
      this.canvas.requestPointerLock?.();
    });
    document.getElementById('btn-pause-satchel')?.addEventListener('click', () => {
      this.hud.setPauseOpen(false);
      this.hud.openTab('inventory');
    });
    document.getElementById('btn-pause-atlas')?.addEventListener('click', () => {
      this.hud.setPauseOpen(false);
      this.hud.openTab('map');
    });
    document.getElementById('btn-pause-options')?.addEventListener('click', () => {
      this.hud.setPauseOpen(false);
      this.hud.openTab('options');
    });
    document.getElementById('btn-pause-save')?.addEventListener('click', () => {
      this.saveGame();
      this.hud.setPauseOpen(false);
    });
    document.getElementById('btn-pause-load')?.addEventListener('click', () => {
      this.loadGame();
      this.hud.setPauseOpen(false);
    });
    document.getElementById('btn-pause-title')?.addEventListener('click', () => {
      this.hud.setPauseOpen(false);
      this.hud.closeLedger();
      this.running = false;
      document.getElementById('hud-root')?.classList.add('hidden');
      if (menuEl) menuEl.classList.remove('hidden');
    });
  }

  _toggleHndOption(key) {
    if (!(key in this.hndOptions)) return;
    this.hndOptions[key] = !this.hndOptions[key];
    this.weapons.whip.parryFlashEnabled = !!this.hndOptions.parryFlash;
    try { localStorage.setItem('weird_west_hnd_options', JSON.stringify(this.hndOptions)); } catch (_) {}
    this.audio?.playUiClick?.();
    const card = document.getElementById('menu-options-card');
    if (card && !card.classList.contains('hidden')) this._renderMainMenuOptions(card);
  }

  _renderMainMenuOptions(card) {
    const items = [
      ['hatOverlay',    "Drifter's Hat Brim Silhouette"],
      ['reloadMarquee', 'Stamped Brass RELOAD [R] Alert'],
      ['autoReload',    'Auto-Reload on Dry Click'],
      ['cameraRecoil',  'Firearm Camera Recoil'],
      ['sparks',        'Muzzle Flash Sparks'],
      ['smoke',         'Rising Gunsmoke Wisps'],
      ['casings',       'Ejected Brass Casings'],
      ['parryFlash',    'Whip Parry Rim Flash'],
    ];
    card.innerHTML = `
      <div class="hnd-opt-grid">
        ${items.map(([k, lbl]) => `
          <button class="hnd-opt-toggle ${this.hndOptions[k] ? 'on' : ''}" data-menu-opt="${k}">
            <span>${lbl}</span><b>${this.hndOptions[k] ? 'ON' : 'OFF'}</b>
          </button>
        `).join('')}
      </div>
    `;
    card.querySelectorAll('[data-menu-opt]').forEach((b) => {
      b.onclick = () => this._toggleHndOption(b.dataset.menuOpt);
    });
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (code === 'Tab') { e.preventDefault(); if (this.running) { this.hud.setPauseOpen(false); this.hud.openTab('inventory'); } return; }
      if (!this.running) return;
      if (code === 'Escape') {
        if (this.buildMode.active) { this._exitBuildMode(); return; }
        if (this.hud.activeTab !== null) { this.hud.closeLedger(); return; }
        if (this.hud.pauseOpen) { this.hud.setPauseOpen(false); return; }
        this.hud.setPauseOpen(true, `${this._getCurrentRegionName?.() || 'Dustwater Crossing'} · Lv.${this.director.level}`);
        return;
      }
      if (code === 'KeyP') {
        if (this.hud.activeTab !== null) this.hud.closeLedger();
        this.hud.setPauseOpen(!this.hud.pauseOpen, `${this._getCurrentRegionName?.() || 'Dustwater Crossing'} · Lv.${this.director.level}`);
        return;
      }
      if (code === 'KeyI') { this._exitBuildMode(); this.hud.openTab('inventory'); return; }
      if (code === 'KeyM') { this._exitBuildMode(); this.hud.openTab('map'); return; }
      if (code === 'KeyJ') { this._exitBuildMode(); this.hud.openTab('quests'); return; }
      if (code === 'KeyO') { this._exitBuildMode(); this.hud.openTab('options'); return; }
      if (code === 'KeyK') { this._exitBuildMode(); this.hud.openTab('crafting'); return; }
      if (code === 'KeyL') { this._exitBuildMode(); this.hud.openTab('mindmap'); return; }
      if (code === 'KeyN') {
        this.musicDirector.musicMuted = !this.musicDirector.musicMuted;
        this.hud.toast(this.musicDirector.musicMuted ? 'Music & Foley Muted [N]' : 'Music & Frontier Foley ON [N]');
        return;
      }
      if (code === 'F3') {
        e.preventDefault();
        this.showNavDebug = !this.showNavDebug;
        this.hud.toast(this.showNavDebug ? 'Nav & Collider Debug Overlay ON [F3]' : 'Nav & Collider Debug Overlay OFF [F3]');
        return;
      }
      if (this.hud.isModalOpen()) return;

      this.keys.add(code);

      // Survivalism Interactive 3D Blueprint Construction Mode ([B]!)
      if (code === 'KeyB') {
        if (this.buildMode.active) this._exitBuildMode();
        else this._enterBuildMode(this.buildMode.bpIdx);
        return;
      }
      if (this.buildMode.active) {
        if (code === 'KeyR') { this.rotateBlueprint(Math.PI / 4); return; }
        if (code === 'KeyQ') { this._cycleBlueprint(-1); return; }
        if (code === 'KeyE') { this._cycleBlueprint(1); return; }
        const bpKeys = ['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0'];
        const bi = bpKeys.indexOf(code);
        if (bi >= 0 && bi < BUILD_STRUCTURES.length) { this._enterBuildMode(bi); return; }
      }

      // Weapon Slots 1..9, 0, - (OWNED firearms & tools ONLY — Whip is dedicated quick-melee [F/RMB]!)
      const slotKeys = ['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus'];
      const sIdx = slotKeys.indexOf(code);
      if (sIdx >= 0) {
        this.weapons.selectSlot(sIdx, this.audio, this.inventory, (m) => this.hud.toast(m));
        return;
      }

      if (code === 'KeyR') {
        const rMsg = this.weapons.reload(this.inventory, this.audio);
        if (rMsg) this.hud.toast(rMsg);
      }
      if (code === 'KeyX') {
        if (this.nearestInteract && this.nearestInteract.structId) {
          this.dismantleNearestStructure();
        } else {
          this.weapons.cycleAmmoType((m) => this.hud.toast(m));
        }
      }
      if (code === 'KeyQ') this.weapons.toggleQuickdraw(this.audio, (m) => this.hud.toast(m), this.director.enemies);
      if (code === 'KeyV') {
        // [V] triggers Tekaiti Whip Parry / Strike (matches player muscle memory alongside [F] & [RMB]!)
        if (!e.repeat) this._triggerWhipQuickMelee(true);
      }
      if (code === 'KeyZ') {
        const z = this.weapons.toggleBowZoom(this.audio);
        if (this.weapons.getWeaponDef().key === 'bow') {
          this.hud.toast(z ? 'Heki Sight Scope ENGAGED' : 'Heki Sight Scope disengaged');
        }
      }
      if (code === 'KeyC') this._triggerSlideOrCrouch();
      if (code === 'KeyG') this._handleHatThrow();
      if (code === 'KeyH') {
        const res = this.director.applyBandage(this.inventory);
        this.audio.playEvent(res.ok ? 'loot.pickup' : 'ui.error');
        this.hud.toast(res.msg);
      }
      if (code === 'KeyF') {
        // 100% Dedicated Quick-Melee Tekaiti Bullwhip & ULTRAKILL Timed Parry (NEVER swallowed by loot!)
        if (!e.repeat) this._triggerWhipQuickMelee(true);
      }
      if (code === 'KeyE') {
        if (!this._pickupNearestDrop()) this._handleInteract();
      }
      if (code === 'Escape' && this.lore.activeDoc) { this.closeLoreDocument(); return; }
      if (code === 'F5') { e.preventDefault(); this.saveGame(true); }
      if (code === 'F9') { e.preventDefault(); this.loadGame(); }
      if (code === 'F10' && this.qa.unlocked) { e.preventDefault(); this.qa.toggleEnabled(); }
      if (code === 'KeyT') { this.minuteOfDay = (this.minuteOfDay + 120) % 1440; this.totalWorldHours += 2; this.hud.toast(`Time advanced to ${this._formatClock()}`); }
      if (code === 'KeyU') {
        const ab = this.equipment.triggerArmorAbility(this.director, this.audio);
        this.hud.toast(ab.msg || (ab.ok ? 'Activated Armor Ability!' : 'No active armor ability ready.'));
      }
      if (code === 'KeyY') {
        const w = this.weatherManager.cycleWeather();
        this.weatherIdx = (this.weatherIdx + 1) % WEATHER_MODES.length;
        this.hud.toast(`Weather: ${w.name}`);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'ControlLeft') this.player.crouching = false;
      if (e.code === 'KeyF' || e.code === 'KeyV') this.weapons.releaseWhipKey();
    });

    window.addEventListener('wheel', (e) => {
      if (!this.running || this.hud.isModalOpen()) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      if (this.buildMode.active) { this._cycleBlueprint(dir); return; }
      this.weapons.cycleOwnedSlot(dir, this.inventory, this.audio);
    }, { passive: true });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.running || this.hud.isModalOpen()) return;
      this.audio.unlock();
      this.musicDirector.unlock();
      if (!this.pointerLocked) { this.canvas.requestPointerLock?.(); }
      if (this.buildMode.active) {
        if (e.button === 0) this.confirmBuildPlacement();
        else if (e.button === 2) this.rotateBlueprint(Math.PI / 4);
        return;
      }
      if (e.button === 0) {
        this.mouseDown = true;
        this._fireCurrentWeapon(false);
      } else if (e.button === 2) {
        // Dedicated Quick-Melee Whip & ULTRAKILL Parry on RMB (except Coachgun double-barrel & Dual SMGs burst!)
        const curDef = this.weapons.getWeaponDef();
        if (curDef && (curDef.id === 'coachgun' || curDef.id === 'smgs')) {
          this._fireCurrentWeapon(true);
        } else {
          this._triggerWhipQuickMelee();
        }
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
      if (e.button === 2) this.weapons.releaseWhipKey();
    });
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
    const fwdX = Math.sin(this.player.yaw), fwdZ = -Math.cos(this.player.yaw);
    const rightX = Math.cos(this.player.yaw), rightZ = Math.sin(this.player.yaw);
    let sx = 0, sz = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp'))    { sx += fwdX; sz += fwdZ; }
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown'))  { sx -= fwdX; sz -= fwdZ; }
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) { sx += rightX; sz += rightZ; }
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft'))  { sx -= rightX; sz -= rightZ; }
    const moving = Math.hypot(sx, sz) > 0.05;
    if (moving && this.director.stamina >= 16) {
      if (this.weapons.startCombatSlide(sx, sz, this.audio)) {
        this.director.stamina -= 16;
        this.director.addNoise(14);
      }
    } else {
      this.player.crouching = !this.player.crouching;
    }
  }

  _handleHatThrow() {
    if (this.activeHat) {
      // Recall hat!
      this.activeHat = null;
      this.weapons.hatActive = false;
      this.audio.playEvent('loot.pickup');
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
    this.weapons.triggerHatThrowAnim();
    this.audio.playReal('hnd_hat_throw', 0.72);
    this.hud.toast("Threw Corzo's Hat — nearby outlaws turn to investigate!");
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
      this.audio.playEvent('loot.pickup');
      this.hud.toast(`Quick-looted ${picked} frontier item${picked > 1 ? 's' : ''}!`);
      return;
    }
    // 2. Otherwise cock the Guns of Eschaton Thunderhawk Revolver hammer!
    if (this.weapons.getWeaponDef().key === 'revolver') {
      this.weapons.cockHammer(this.audio);
    }
  }

  _getAimDir() {
    const cy = Math.cos(this.player.yaw), sy = Math.sin(this.player.yaw);
    const effPitch = clamp(this.player.pitch + (this.recoilPitchOffset || 0), -1.35, 1.35);
    const cp = Math.cos(effPitch), sp = Math.sin(effPitch);
    // Forward vector matching FrontierRenderer camera (yaw=0 looks -Z!)
    return { x: sy * cp, y: sp, z: -cy * cp };
  }

  _spawnTracer(x0, y0, z0, x1, y1, z1, color = [1.0, 0.90, 0.45], dur = 0.095) {
    this.fxTracers.push({ x0, y0, z0, x1, y1, z1, color, t: 0, dur });
    if (this.fxTracers.length > 28) this.fxTracers.shift();
  }

  // Safe unified world drop collector: handles Inventory items, DRLA Modpacks, DRLA Armors & DRLA Boots!
  _collectWorldDrop(dr, verb = 'Picked up') {
    if (!dr) return false;
    const id = String(dr.itemId || '');
    if (id.startsWith('armor:')) {
      const aId = id.slice(6);
      const spec = ARMOR_CATALOG[aId];
      const unlocked = this.equipment.unlockArmor(aId);
      if (this.equipment.equippedArmorId === 'none' && spec) this.equipment.equipArmor(aId);
      this.audio.playEvent('loot.rare');
      const label = spec ? spec.name : aId;
      this.hud.toast(unlocked
        ? `[DRLA ARMOR] ${verb} ${label}! (Press [I] Satchel to equip)`
        : `[DRLA ARMOR] ${label} salvaged (+$20)`);
      if (!unlocked) this.director.gold += 20;
      return true;
    }
    if (id.startsWith('boots:')) {
      const bId = id.slice(6);
      const spec = BOOTS_CATALOG[bId];
      const unlocked = this.equipment.unlockBoots(bId);
      if (this.equipment.equippedBootsId === 'worn_boots' && spec) this.equipment.equipBoots(bId);
      this.audio.playEvent('loot.rare');
      const label = spec ? spec.name : bId;
      this.hud.toast(unlocked
        ? `[DRLA BOOTS] ${verb} ${label}! (Press [I] Satchel to equip)`
        : `[DRLA BOOTS] ${label} salvaged (+$15)`);
      if (!unlocked) this.director.gold += 15;
      return true;
    }
    const qty = dr.qty || 1;
    this.inventory.add(id, qty);
    const isMod = id.startsWith('mod_') || id.startsWith('wep_');
    this.audio.playEvent(isMod ? 'loot.rare' : 'loot.pickup', { volume: isMod ? 0.80 : 0.72 });
    const name = ITEM_DEFS[id]?.name || MODPACK_DEFS[id]?.name || id;
    this.hud.toast(isMod
      ? `[DRLA LOOT] ${verb} ${name}! (Press [K] Workbench to mod weapons)`
      : `${verb} +${qty} ${name}`);
    return true;
  }

  _pickupNearestDrop() {
    for (let i = this.worldDrops.length - 1; i >= 0; i--) {
      const dr = this.worldDrops[i];
      if (Math.hypot(dr.wx - this.player.pos.x, dr.wz - this.player.pos.z) <= 3.6) {
        this.worldDrops.splice(i, 1);
        this._collectWorldDrop(dr, 'Picked up');
        return true;
      }
    }
    return false;
  }

  // ============================================================================
  // DEDICATED QUICK-MELEE TEKAITI BULLWHIP & ULTRAKILL TIMED PARRY (Zero Ammo!)
  // ============================================================================
  _triggerWhipQuickMelee(fromKeyHold = false) {
    const res = this.weapons.triggerWhipMeleeParry(this.audio, { fromKeyHold });
    if (!res) return null;

    const dir = this._getAimDir();
    const eye = { x: this.player.pos.x, y: this.player.pos.y + this.player.eyeHeight, z: this.player.pos.z };
    const parryRes = this.director.deflectNearbyProjectiles(this.player.pos, dir.x, dir.z, this.audio, { detailed: true });

    const totalParries = (typeof parryRes === 'number') ? parryRes : (parryRes.total || 0);
    const rejectedUnblockable = parryRes?.unparryableBlocked || 0;
    if (totalParries > 0) {
      const kindLabel = (parryRes.meleeParried > 0) ? '+ MELEE PARRY · STAGGER!' : '+ PARRY · DEFLECTED!';
      this.weapons.triggerParrySuccess(this.audio, kindLabel);
      this.stateStore.stats.parriesLanded = (this.stateStore.stats.parriesLanded || 0) + totalParries;
      this.hud.toast(`${kindLabel} (${totalParries} countered · +18 HP · +25 Stamina)`);
    } else if (rejectedUnblockable > 0) {
      this.audio.playEvent('ui.error', { volume: 0.50 });
      this.hud.toast('UNBLOCKABLE ATTACK — Dodge or Slide [C]!');
    }

    // 1. Wide-Arc Tekaiti / Bone Bullwhip Cleave (6.8m range, ±34° cone, knockback + stagger + whip impact SFX!)
    const whipRange = res.range || DEDICATED_WHIP_DEF.range || 6.8;
    const baseDmg = res.dmg || DEDICATED_WHIP_DEF.damage || 38;
    const wallCols = this.inDungeon ? this.dungeon.colliders : this.streamer.getNearbyColliders(eye.x, eye.z, 18);
    const boots = this.equipment.getBoots();
    const meleeBonus = boots?.meleeBonus || 1.0;
    const whipDmg = Math.round(baseDmg * meleeBonus);

    const struckIndices = [];
    for (let i = 0; i < this.director.enemies.length; i++) {
      const e = this.director.enemies[i];
      const dx = e.wx - eye.x;
      const dy = (e.wy + e.h * 0.52) - eye.y;
      const dz = e.wz - eye.z;
      const horizDist = Math.hypot(dx, dz);
      if (horizDist > whipRange + (e.w * 0.35)) continue;
      if (Math.abs(dy) > Math.max(2.2, e.h * 0.95)) continue;
      const invD = 1 / Math.max(0.05, Math.hypot(dx, dy, dz));
      const dot = (dx * dir.x + dy * dir.y + dz * dir.z) * invD;
      // Wide forgiving lash cone (~±34° or very close < 2.2m)
      if (dot < 0.80 && horizDist > 2.2) continue;
      if (segmentHitsSolidWall(eye.x, eye.y, eye.z, e.wx, e.wy + e.h * 0.5, e.wz, wallCols)) continue;
      struckIndices.push({ idx: i, dist: horizDist, enemy: e });
    }
    struckIndices.sort((a, b) => b.idx - a.idx); // Reverse index order so kills don't shift indices!

    let hits = 0;
    for (const s of struckIndices) {
      const e = s.enemy;
      // Apply knockback + brief lash stagger flinch
      const kdx = e.wx - eye.x, kdz = e.wz - eye.z, kd = Math.max(0.1, Math.hypot(kdx, kdz));
      const pushDist = e.boss ? 0.55 : (1.55 * meleeBonus);
      const nx = e.wx + (kdx / kd) * pushDist;
      const nz = e.wz + (kdz / kd) * pushDist;
      if (!segmentHitsSolidWall(e.wx, e.wy + 0.6, e.wz, nx, e.wy + 0.6, nz, wallCols)) {
        e.wx = nx; e.wz = nz;
        if (!this.inDungeon) e.wy = sampleWorldHeight(e.wx, e.wz);
      }
      if (!e.boss) e.staggerTimer = Math.max(e.staggerTimer || 0, 0.42);
      // Golden/crimson lash crack spark right on the struck target
      this.fxBursts.push({
        tex: 'bd_spark', wx: e.wx, wy: e.wy + e.h * 0.58, wz: e.wz,
        size: 0.72, h: 0.72, t: 0, dur: 0.14, shrinkFade: true, emissive: true,
      });
      this._spawnTracer(
        eye.x + dir.x * 0.5, eye.y - 0.18, eye.z + dir.z * 0.5,
        e.wx, e.wy + e.h * 0.58, e.wz,
        res.boneLifesteal > 0 ? [1.0, 0.30, 0.25] : [1.0, 0.82, 0.32], 0.11,
      );
      this._damageEnemy(s.idx, whipDmg, false, { silentHitSfx: true });
      hits++;
    }

    if (hits > 0) {
      this.weapons.whip.totalMeleeHits++;
      this.audio.playEvent('melee.whip.impact', { force: true });
      if (res.boneLifesteal > 0) {
        this.director.hp = Math.min(this.director.maxHp, this.director.hp + res.boneLifesteal * hits);
      }
    } else {
      // Check world impact (TNT barrel or wall/ground crack!)
      const hitBarrel = this._raycastTntBarrel(eye, dir.x, dir.y, dir.z, whipRange);
      if (hitBarrel) {
        this._detonateBarrel(hitBarrel);
      } else {
        const endX = eye.x + dir.x * whipRange;
        const endY = eye.y + dir.y * whipRange;
        const endZ = eye.z + dir.z * whipRange;
        const groundY = this.inDungeon ? 0 : sampleWorldHeight(endX, endZ);
        if (endY <= groundY + 0.35 || segmentHitsSolidWall(eye.x, eye.y, eye.z, endX, endY, endZ, wallCols)) {
          this.audio.playEvent('melee.whip.world_impact', { force: true });
          this.fxBursts.push({
            tex: 'bd_spark', wx: endX, wy: Math.max(groundY + 0.15, endY), wz: endZ,
            size: 0.45, h: 0.45, t: 0, dur: 0.12, shrinkFade: true, emissive: true,
          });
        }
      }
    }

    // 2. Classic HND Bullwhip Item Snatch: lash snags loot drops within 8.5m in front!
    for (let k = this.worldDrops.length - 1; k >= 0; k--) {
      const dr = this.worldDrops[k];
      const dx = dr.wx - eye.x, dz = dr.wz - eye.z, d = Math.hypot(dx, dz);
      if (d <= 8.5 && ((dx * dir.x + dz * dir.z) / Math.max(0.1, d) > 0.72 || d < 2.4)) {
        this.worldDrops.splice(k, 1);
        this._collectWorldDrop(dr, 'Whip-snatched');
      }
    }

    return { ok: true, hits, parryRes: { ...parryRes, rejectedUnblockable } };
  }

  // ============================================================================
  // UNIFIED WEAPON FIRE, HND SPECIALS, TNT BARRELS & REAL SURVIVALISM HARVESTING
  // ============================================================================
  _fireCurrentWeapon(isAlt = false) {
    const def = this.weapons.getWeaponDef();

    // Authentic High Noon Drifter Quickdraw Deadeye sequential execution!
    if (this.weapons.quickdrawActive && def.kind === 'gun') {
      const locked = this.director.enemies.filter((e) => e.lockedTarget);
      if (locked.length > 0) {
        const cap = Math.max(1, this.weapons.getQuickdrawAmmoCapacity());
        const targetsToFire = locked.slice(0, cap);
        // Clear any extra locked flags beyond remaining rounds
        for (let i = cap; i < locked.length; i++) { locked[i].lockedTarget = false; locked[i].lockCount = 0; }
        this.weapons.quickdrawBurstQueue = targetsToFire.map((e) => ({
          enemy: e,
          dmg: Math.round(def.dmg * 1.95),
          wepKey: def.key,
          fireSeq: def.fanSeq || def.fireSeq || 'revolver_fan',
        }));
        this.weapons.quickdrawBurstTimer = 0.01;
        this.weapons.quickdrawActive = false;
        this.weapons.quickdrawTimer = 0;
        this.hud.toast(`QUICKDRAW DEADEYE — Executing ${targetsToFire.length} marked target${targetsToFire.length > 1 ? 's' : ''}!`);
        return;
      } else {
        // Clicking LMB with 0 painted targets cleanly snaps out of Deadeye & fires a normal shot
        this.weapons.cancelQuickdraw(this.director.enemies, true);
      }
    }

    const eqWepMods = this.equipment.getWeaponModifiers(def?.key || 'revolver');
    const res = this.weapons.fire(this.inventory, this.audio, isAlt, (m) => this.hud.toast(m), {
      autoReload: !!this.hndOptions.autoReload,
      rateMult: eqWepMods?.rateMult || 1.0,
    });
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

    // 2. CORZO'S BULLWHIP — Melee crack + ULTRAKILL Timed Parry Projectile Deflection!
    if (res.kind === 'melee') {
      const deflected = this.director.deflectNearbyProjectiles(this.player.pos, dir.x, dir.z, this.audio);
      if (deflected > 0) {
        this.weapons.triggerParrySuccess(this.audio);
        this.stateStore.stats.parriesLanded = (this.stateStore.stats.parriesLanded || 0) + deflected;
        this.hud.toast(`PARRY! Deflected ${deflected} projectile${deflected > 1 ? 's' : ''} (+20 HP)!`);
      }
      this._fireHitscan(eye, dir, res.dmg, 1, res.range || 6.2, 0.04, false);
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
    if (this.duel.isActive()) {
      this.duel.onPlayerFired(
        this.director,
        this.rpg,
        this.audio,
        (m) => this.hud.toast(m),
        (enemyId) => {
          const idx = this.director.enemies.findIndex((e) => e.id === enemyId);
          if (idx >= 0) this.director.killEnemy(idx, this.stateStore, this.rpg, (wx, wy, wz, itemId, qty, tex, rarity) => {
            this.worldDrops.push({ id: `drop_${Date.now()}_${Math.random()}`, wx, wy, wz, itemId, qty, tex: tex || 'loot_satchel', rarity: rarity || 'rare', bob: 0 });
          });
        },
      );
      this._updateDuelBanner();
    }
    const mod = this.director.getEquippedMod();
    let dmg = res.dmg;
    if (this.weapons.basilissaTimer > 0) dmg = Math.round(dmg * 1.6);
    if (mod.id === 'brimstone_choke') dmg += 12;
    this.director.addNoise(36); // Gunshots alert nearby wilderness & nighttime stalkers!
    if (!this.inDungeon) this.wildlife.notifyLoudNoise(this.player.pos.x, this.player.pos.z, 44, this.audio);
    // Crisp retro gunshot VFX (offset translucent gunsmoke NEVER blocks crosshair!)
    const rightX = -dir.z, rightZ = dir.x;
    if (this.hndOptions.sparks) {
      this.fxBursts.push({
        tex: 'bd_spark',
        wx: eye.x + dir.x * 1.15 + rightX * 0.22,
        wy: eye.y - 0.16 + dir.y * 0.7,
        wz: eye.z + dir.z * 1.15 + rightZ * 0.22,
        vx: dir.x * 2.4, vy: 0.30, vz: dir.z * 2.4,
        size: 0.22, h: 0.22, yOffset: 0.0, t: 0, dur: 0.075, shrinkFade: true,
      });
    }
    if (this.hndOptions.smoke) {
      this.fxBursts.push({
        tex: 'smoke_puff',
        wx: eye.x + dir.x * 1.25 + rightX * 0.30,
        wy: eye.y - 0.16 + dir.y * 0.75,
        wz: eye.z + dir.z * 1.25 + rightZ * 0.30,
        vx: rightX * 0.45 + dir.x * 0.55 + (Math.random() - 0.5) * 0.25,
        vy: 1.25,
        vz: rightZ * 0.45 + dir.z * 0.55 + (Math.random() - 0.5) * 0.25,
        size: 0.18, h: 0.18, yOffset: 0.0, t: 0, dur: 0.22, growFade: true, emissive: false,
      });
    }
    if (this.hndOptions.casings && res.weapon !== 'revolver') {
      // Revolvers keep spent brass in cylinder until reload; Winchester/Coachgun/SMGs eject brass!
      this.fxBursts.push({
        tex: 'bd_casing',
        wx: eye.x + dir.x * 0.68 + rightX * 0.34,
        wy: eye.y - 0.24,
        wz: eye.z + dir.z * 0.68 + rightZ * 0.34,
        vx: rightX * (2.4 + Math.random() * 0.9) + dir.x * 0.5,
        vy: 1.75 + Math.random() * 0.55,
        vz: rightZ * (2.4 + Math.random() * 0.9) + dir.z * 0.5,
        gravity: 9.8,
        size: 0.14, h: 0.09, yOffset: 0.0, t: 0, dur: 0.52, shrinkFade: false, emissive: false,
      });
    }
    // Spring-damped camera recoil kick: feels punchy on every shot & recovers cleanly back to aim!
    if (this.hndOptions.cameraRecoil) {
      const kickPitch = res.weapon === 'coachgun' ? 0.042 : (res.weapon === 'winchester' ? 0.026 : (res.isFanFire ? 0.018 : 0.016));
      this.recoilPitchOffset = clamp((this.recoilPitchOffset || 0) + kickPitch, 0, 0.11);
    }
    const bootsSpread = this.equipment.getBoots()?.spreadMult || 1.0;
    const totalPellets = (res.pellets || 1) + (eqWepMods?.pelletsAdd || 0);
    const totalSpread = (res.spread || 0.015) * (eqWepMods?.spreadMult || 1.0) * bootsSpread;
    this._fireHitscan(eye, dir, dmg, totalPellets, 75, totalSpread, res.ammoType === 'silver', {
      tracerColor: res.ammoType === 'silver' ? [0.75, 0.92, 1.0] : [1.0, 0.88, 0.42],
      fromGun: true,
    });
    this.rpg.skills.guns = Math.min(100, this.rpg.skills.guns + 0.15);
  }

  _fireHitscan(eye, dir, dmg, pellets, maxRange, spread, isSilver, fxOpts = {}) {
    const rightX = -dir.z, rightZ = dir.x;
    const muzzleX = eye.x + dir.x * 0.85 + rightX * 0.18;
    const muzzleY = eye.y - 0.14 + dir.y * 0.65;
    const muzzleZ = eye.z + dir.z * 0.85 + rightZ * 0.18;

    for (let p = 0; p < pellets; p++) {
      const dx = dir.x + (Math.random() - 0.5) * spread;
      const dy = dir.y + (Math.random() - 0.5) * spread;
      const dz = dir.z + (Math.random() - 0.5) * spread;
      const len = Math.hypot(dx, dy, dz) || 1;
      const rx = dx / len, ry = dy / len, rz = dz / len;

      // Check explosive Fistful/DBP30 TNT Barrels first!
      const hitBarrel = this._raycastTntBarrel(eye, rx, ry, rz, maxRange);
      if (hitBarrel) {
        if (fxOpts.fromGun) this._spawnTracer(muzzleX, muzzleY, muzzleZ, hitBarrel.barrel.wx, hitBarrel.barrel.wy + 0.7, hitBarrel.barrel.wz, fxOpts.tracerColor, 0.09);
        this._detonateBarrel(hitBarrel);
        continue;
      }

      // Raycast active enemies AND living frontier wildlife (horses, friendly/guard dogs, birds!)
      const wallCols = this.inDungeon ? this.dungeon.colliders : this.streamer.getNearbyColliders(eye.x, eye.z, 40);
      let bestIdx = -1, bestT = maxRange, bestHeadshot = false;
      for (let i = 0; i < this.director.enemies.length; i++) {
        const e = this.director.enemies[i];
        const ex = e.wx - eye.x, ey = (e.wy + e.h * 0.55) - eye.y, ez = e.wz - eye.z;
        const proj = ex * rx + ey * ry + ez * rz;
        if (proj < 0.4 || proj > bestT) continue;
        const perpX = ex - rx * proj, perpY = ey - ry * proj, perpZ = ez - rz * proj;
        const hitR = Math.max(0.72, e.w * 0.48);
        if (Math.hypot(perpX, perpZ) <= hitR && Math.abs(perpY) <= e.h * 0.58) {
          const hitY = eye.y + ry * proj;
          if (segmentHitsSolidWall(eye.x, eye.y, eye.z, e.wx, e.wy + e.h * 0.5, e.wz, wallCols)) continue;
          bestT = proj;
          bestIdx = i;
          // Headshot crit zone: upper 28% of non-wildlife enemy height!
          bestHeadshot = !e.wildlife && (hitY >= e.wy + e.h * 0.72);
        }
      }
      let bestAnimal = null;
      if (!this.inDungeon) {
        for (const a of this.wildlife.animals.values()) {
          if (a.state === 'dead') continue;
          const ax = a.wx - eye.x, ay = (a.wy + a.h * 0.50) - eye.y, az = a.wz - eye.z;
          const proj = ax * rx + ay * ry + az * rz;
          if (proj < 0.4 || proj > bestT) continue;
          const perpX = ax - rx * proj, perpY = ay - ry * proj, perpZ = az - rz * proj;
          const hitR = Math.max(0.55, a.w * 0.52);
          if (Math.hypot(perpX, perpZ) <= hitR && Math.abs(perpY) <= Math.max(0.55, a.h * 0.62)) {
            if (segmentHitsSolidWall(eye.x, eye.y, eye.z, a.wx, a.wy + a.h * 0.45, a.wz, wallCols)) continue;
            bestT = proj;
            bestIdx = -1;
            bestAnimal = a;
            bestHeadshot = false;
          }
        }
      }
      if (bestIdx >= 0) {
        const hitX = eye.x + rx * bestT, hitY = eye.y + ry * bestT, hitZ = eye.z + rz * bestT;
        if (fxOpts.fromGun) this._spawnTracer(muzzleX, muzzleY, muzzleZ, hitX, hitY, hitZ, bestHeadshot ? [1.0, 0.96, 0.35] : fxOpts.tracerColor, 0.085);
        this.fxBursts.push({ tex: 'bd_spark', wx: hitX, wy: hitY, wz: hitZ, size: bestHeadshot ? 0.55 : 0.34, h: bestHeadshot ? 0.55 : 0.34, yOffset: 0.0, t: 0, dur: 0.10, shrinkFade: true });
        this._damageEnemy(bestIdx, dmg, isSilver, { headshot: bestHeadshot });
      } else if (bestAnimal) {
        const hitX = eye.x + rx * bestT, hitY = eye.y + ry * bestT, hitZ = eye.z + rz * bestT;
        if (fxOpts.fromGun) this._spawnTracer(muzzleX, muzzleY, muzzleZ, hitX, hitY, hitZ, fxOpts.tracerColor, 0.085);
        const killed = this.wildlife.damageAnimal(bestAnimal, dmg, this.audio);
        this.director.hitMarker = 1.0;
        this.hud.spawnImpactParticles('blood', 6);
        if (killed) {
          this.inventory.add('raw_meat', 1);
          this.hud.toast(`Killed ${bestAnimal.kind.replace('_', ' ')} (+1 Frontier Meat)`);
        }
      } else if (fxOpts.fromGun) {
        // World/Wall/Terrain impact ray march so missed shots still show crisp tracer + dust/spark impact!
        let impactT = Math.min(maxRange, 42);
        let hitWorld = false;
        const step = 1.6;
        for (let t = 1.6; t <= impactT; t += step) {
          const px = eye.x + rx * t, py = eye.y + ry * t, pz = eye.z + rz * t;
          const gY = this.inDungeon ? 0 : sampleWorldHeight(px, pz);
          if (py <= gY + 0.05 || segmentHitsSolidWall(px - rx * step, py - ry * step, pz - rz * step, px, py, pz, wallCols)) {
            impactT = t;
            hitWorld = true;
            break;
          }
        }
        const ix = eye.x + rx * impactT, iy = eye.y + ry * impactT, iz = eye.z + rz * impactT;
        if (p < 3) this._spawnTracer(muzzleX, muzzleY, muzzleZ, ix, iy, iz, fxOpts.tracerColor, 0.075);
        if (hitWorld && p === 0) {
          this.fxBursts.push({ tex: 'bd_spark', wx: ix, wy: iy + 0.05, wz: iz, size: 0.30, h: 0.30, yOffset: 0.0, t: 0, dur: 0.11, shrinkFade: true });
          this.fxBursts.push({ tex: 'smoke_puff', wx: ix, wy: iy + 0.08, wz: iz, vx: 0, vy: 0.8, vz: 0, size: 0.24, h: 0.24, yOffset: 0.0, t: 0, dur: 0.22, growFade: true, emissive: false });
          this.audio.playEvent('impact.wall', { volumeMult: 0.72 });
        }
      }
    }
  }

  _damageEnemy(idx, baseDmg, isSilver, dmgOpts = {}) {
    const e = this.director.enemies[idx];
    if (!e) return;
    const mod = this.director.getEquippedMod();
    const curWep = this.weapons.getWeaponDef();
    const eqWepStats = this.equipment.getWeaponModifiers(curWep?.id || 'revolver');
    const omenMods = this.omens.getEffectiveModifiers();

    let mult = (eqWepStats?.dmgMult || 1.0) * (omenMods.playerDmgMult || 1.0);
    const effectiveSilver = isSilver || !!(eqWepStats && eqWepStats.occultMult > 1.05);
    if (e.occult && (effectiveSilver || mod.id === 'silver_barrel')) {
      mult *= Math.max(1.45, eqWepStats?.occultMult || 1.45);
    }
    if (e.occult && this.director.hasArtifact('preacher_rosary')) mult *= 1.35;
    if (e.occult && this.inventory.has('wep_drla_hells_reign')) mult *= 1.35; // DOOMRL Arsenal Hell's Reign Demonic Relic!
    if (e.occult && this.inventory.has('relic_life_leech')) mult *= 1.25;     // BLOOM Cabal Life Leech Relic!
    const setBonus = this.equipment.getActiveSetBonus();
    if (e.occult && setBonus?.id === 'inquisitor') mult *= 1.30;
    if (this.player.crouching && !e.alerted) mult *= 1.75; // Blood West Stealth Ambush Crit!
    // Headshot Critical Hit (1.65x * DRLA Technical critMult!)
    if (dmgOpts.headshot) {
      mult *= 1.65 * (eqWepStats?.critMult || 1.0);
    }
    // ULTRAKILL Whip-Parry Stagger Counter-Damage Multiplier (1.75x!)
    if ((e.staggerTimer || 0) > 0 && (e.counterMult || 1.0) > 1.0) {
      mult *= e.counterMult * (eqWepStats?.critMult || 1.0);
    }
    // Borderlands Elemental Vulnerability Multipliers (Corrosive melts armor +35%, Hex/Slag +50%!)
    if ((e.statusCorrosive || 0) > 0) mult *= 1.35;
    if ((e.statusHex || 0) > 0) mult *= 1.50;

    // Shield Defender reduces frontal non-silver firearm hits unless staggered/flanked/corroded!
    if (e.shieldActive && !effectiveSilver && !e.windup && (e.staggerTimer || 0) <= 0) {
      mult *= 0.48;
      this.audio.playAttackSfx('shield_clang', 0.45);
    }

    const finalDmg = Math.max(1, Math.round(baseDmg * mult));
    e.hp -= finalDmg;
    e.hurtFlash = 1.0;
    e.alerted = true;
    // Shooting an exploder during its fuse stagger-interrupts if dealt heavy damage!
    if (e.windup?.def?.kind === 'explode' && finalDmg >= 28) {
      e.windup = null;
      e.telegraphFlash = 0;
    }
    this.director.hitMarker = dmgOpts.headshot ? 1.35 : 1.0;
    this.hud.spawnImpactParticles(dmgOpts.headshot ? 'gold' : 'blood', dmgOpts.headshot ? 11 : 7);
    if (!dmgOpts.silentHitSfx) {
      if (dmgOpts.headshot) {
        this.audio.playEvent('impact.headshot', { force: true });
      } else {
        this.audio.playEvent('impact.flesh', { volume: 0.58 });
      }
    }

    if (e.hp <= 0) {
      const deadKind = e.kind;
      const wasBoss = !!e.boss;
      const wasElite = !!e.elite;
      const res = this.director.killEnemy(idx, this.stateStore, this.rpg, (wx, wy, wz, itemId, qty, tex, rarity) => {
        this.worldDrops.push({ id: `drop_${Date.now()}_${Math.random()}`, wx, wy, wz, itemId, qty, tex, rarity: rarity?.id || 'common', tint: rarity?.tint || null, bob: Math.random() * 6 });
      });
      if (res) {
        this.weapons.addQuickdrawCharge(wasBoss ? 1.5 : 0.65); // Kills charge HND's 3 Quickdraw bullets!
        const drlaNote = res.drlaDrop ? ` · DROPPED ${res.drlaDrop.label}!` : '';
        this.hud.toast(res.wildlife
          ? `Hunted ${res.name} — loot dropped! [E]`
          : `${dmgOpts.headshot ? 'HEADSHOT! ' : ''}Defeated ${res.name}! +$${res.gold}${drlaNote}`);
        // Souls-like Capability-Expanding Boss & Champion Rewards (unlocks weapons, armor, boots, modpacks!)
        if (wasBoss || wasElite) {
          const bossRw = this.rewardDirector.grantBossReward(deadKind, this.inventory, this.equipment, this.director, (m) => this.hud.toast(m));
          if (bossRw && bossRw.granted) {
            this.audio.playEvent('loot.rare', { volume: 0.85 });
          }
        }
      }
    }
  }

  _raycastTntBarrel(eye, rx, ry, rz, maxRange) {
    const pools = this.inDungeon && this.dungeon
      ? [{ barrels: this.dungeon.tntBarrels || [], container: this.dungeon }]
      : [...this.streamer.chunks.values()].map((ch) => ({ barrels: ch.tntBarrels || [], container: ch }));
    for (const { barrels, container } of pools) {
      for (const b of barrels) {
        if (b.exploded) continue;
        const bx = b.wx - eye.x, by = (b.wy + 0.68) - eye.y, bz = b.wz - eye.z;
        const proj = bx * rx + by * ry + bz * rz;
        if (proj < 0.5 || proj > maxRange) continue;
        if (Math.hypot(bx - rx * proj, bz - rz * proj) < 1.05 && Math.abs(by - ry * proj) < 1.15) {
          return { barrel: b, chunk: container };
        }
      }
    }
    return null;
  }

  _detonateBarrel({ barrel, chunk }) {
    if (!barrel || barrel.exploded) return;
    barrel.exploded = true;
    if (chunk?.sprites) {
      const sIdx = chunk.sprites.findIndex((s) => s.id === barrel.id);
      if (sIdx >= 0) chunk.sprites.splice(sIdx, 1);
    }
    if (chunk?.interactables) {
      const iIdx = chunk.interactables.findIndex((it) => it.barrelId === barrel.id);
      if (iIdx >= 0) chunk.interactables.splice(iIdx, 1);
    }
    const el = barrel.element || 'fire';
    const radius = el === 'shock' ? 11.2 : 9.8;
    const dmg = el === 'fire' ? 115 : el === 'corrosive' ? 98 : el === 'shock' ? 90 : 96;
    this._triggerExplosion(barrel.wx, barrel.wy + 0.8, barrel.wz, radius, dmg, el);
    this.director.metrics.barrelsDetonated = (this.director.metrics.barrelsDetonated || 0) + 1;
    if (this.mindMap) this.mindMap.unlock('occult_barrels', 'resolved');
  }

  _triggerExplosion(wx, wy, wz, radius, dmg, element = 'fire') {
    this.audio.playEvent('weapon.grenade.explode', { force: true });
    const burstTex = element === 'corrosive' ? 'fx_poison_puff'
      : element === 'shock' ? 'bd_spark'
      : element === 'hex' ? 'di_nightmare_orb' : 'di_expl_burst';
    this.fxBursts.push({ tex: burstTex, wx, wy, wz, t: 0, dur: 0.52, size: element === 'shock' ? 4.0 : 3.5 });
    for (let i = this.director.enemies.length - 1; i >= 0; i--) {
      const e = this.director.enemies[i];
      const d = Math.hypot(e.wx - wx, e.wz - wz);
      if (d <= radius) {
        // Apply Borderlands Elemental Barrel Status Effect before damage!
        if (element === 'fire') e.statusBurn = Math.max(e.statusBurn || 0, 6.0);
        else if (element === 'corrosive') { e.statusCorrosive = Math.max(e.statusCorrosive || 0, 8.0); e.shieldActive = false; }
        else if (element === 'shock') { e.statusShock = Math.max(e.statusShock || 0, 4.5); e.staggerTimer = Math.max(e.staggerTimer || 0, 2.2); }
        else if (element === 'hex') e.statusHex = Math.max(e.statusHex || 0, 9.0);
        this._damageEnemy(i, Math.round(dmg * (1 - d / (radius * 1.25))), element === 'hex');
      }
    }
    if (!this.inDungeon) {
      for (const a of this.wildlife.animals.values()) {
        if (a.state === 'dead') continue;
        const d = Math.hypot(a.wx - wx, a.wz - wz);
        if (d <= radius) this.wildlife.damageAnimal(a, Math.round(dmg * (1 - d / (radius * 1.25))), this.audio);
      }
    }
    // Chain-react nearby TNT & elemental barrels (both Overworld AND Dungeons)!
    const pools = this.inDungeon && this.dungeon
      ? [{ barrels: this.dungeon.tntBarrels || [], container: this.dungeon }]
      : [...this.streamer.chunks.values()].map((ch) => ({ barrels: ch.tntBarrels || [], container: ch }));
    for (const { barrels, container } of pools) {
      for (const b of barrels) {
        if (!b.exploded && Math.hypot(b.wx - wx, b.wz - wz) <= radius) {
          this._detonateBarrel({ barrel: b, chunk: container });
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
    this.audio.playEvent(isTree ? 'environment.tree.impact' : 'environment.ore.impact');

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
        // 2. Rebuild chunk immediately so the REAL 3D flared-root species bark stump replaces the tree!
        this.streamer.rebuildChunk(chunk.key);
        // 3. Spawn physical pickable Timber Logs on the ground (plus auto-harvest 2 logs!)
        this.inventory.add('timber', 2);
        for (let k = 0; k < 2; k++) {
          const ang = k * 2.1 + 0.4;
          this.worldDrops.push({
            wx: node.wx + Math.cos(ang) * 1.4,
            wy: sampleWorldHeight(node.wx + Math.cos(ang) * 1.4, node.wz + Math.sin(ang) * 1.4),
            wz: node.wz + Math.sin(ang) * 1.4,
            itemId: 'timber', qty: 2, tex: 'timber_log', bob: k,
          });
        }
        this.stateStore.stats.treesFelled = (this.stateStore.stats.treesFelled || 0) + 1;
        this.rpg.skills.survival = Math.min(100, this.rpg.skills.survival + 2);
        this.audio.playEvent('environment.tree.fall');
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
        this.audio.playEvent('loot.pickup');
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
    if (it.kind === 'furnace') {
      if (this.inventory.countAll('wood') >= 1 && this.furnaceFuelTimer < 120) {
        this.inventory.consumeFromAll('wood', 1);
        this.furnaceFuelTimer = 300;
        this.audio.playEvent('craft.furnace', { volume: 0.72 });
        this.hud.toast('Stoked Smelting Furnace with 1× Timber Log (+5 min burn time)!');
      }
      this.hud.openTab('crafting');
      return;
    }
    if (it.kind === 'omen_altar') {
      const choices = this.omens.generateAltarChoices(it.seedKey || it.id, it.biomeId || 'badlands');
      if (choices.length > 0) {
        const res = this.omens.activateOmen(choices[0].id, (m) => this.hud.toast(m));
        this.audio.playEvent('omen.curse', { volume: 0.78 });
        if (!res) this.hud.toast('Omen already active!');
      }
      return;
    }
    if (it.kind === 'player_door') {
      it.open = !it.open;
      this.audio.playEvent('door.open', { volume: 0.68 });
      this.hud.toast(it.open ? 'Opened Frontier Door.' : 'Closed & Latched Frontier Door.');
      return;
    }
    if (it.kind === 'player_farm_plot') {
      this.inventory.add('wild_berries', 2);
      this.inventory.add('herb_seeds', 1);
      this.audio.playEvent('loot.pickup', { volume: 0.65 });
      this.hud.toast('Harvested Frontier Farm Plot (+2 Wild Berries, +1 Herb Seeds)!');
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
      this.hud.openBountyBoard();
      return;
    }
    if (it.kind === 'dungeon_enter' || it.kind === 'dungeon_portal') {
      if (it.dungeonMode === 'obsidian_grammar') {
        this._enterObsidianDungeon(
          it.dungeonSeed || 424242, 'shape_grammar', it.dungeonName || 'Procedural Frontier Delve',
          { id: it.dungeonId, name: it.dungeonName || 'Mine', x: it.wx, z: (it.wz ?? this.player.pos.z) - 2.0, prefabId: 'mine_headframe' },
        );
        return;
      }
      this._enterDungeon(it.dungeonId || it.locId, it.customLoc || null);
      return;
    }
    if (it.kind === 'dungeon_exit') {
      this._exitDungeon();
      return;
    }
    if (it.kind === 'di_skull_key' && this.dungeon) {
      const pk = this.dungeon.pickups.find((p) => p.id === 'di_skull_key');
      if (pk) pk.collected = true;
      this.dungeon.hasSkullKey = true;
      this.dungeon.interactables = this.dungeon.interactables.filter((x) => x.id !== 'di_skull_key');
      this.audio.playReal('di_powerup', 0.85);
      // Fire classic DOOM Skull Key Ambush!
      const amb = this.dungeon.ambushTriggers.find((a) => a.id === 'key_ambush' && !a.fired);
      if (amb) {
        amb.fired = true;
        for (const sp of amb.spawns) {
          this.dungeon.spawnPoints.push(sp);
        }
        this.director.syncSpawnsFromChunks(this.streamer.chunks, this.player.pos, this.stateStore, true, this.dungeon.spawnPoints);
        this.audio.playReal('di_blitz', 0.75);
        this.hud.toast('SKULL KEY ACQUIRED — AMBUSH! Demons surged into the chamber!');
      } else {
        this.hud.toast('DOOM Infinite Skull Key acquired — unlock the Guardian Sanctum!');
      }
      return;
    }
    if (it.kind === 'di_locked_door' && this.dungeon) {
      if (!this.dungeon.hasSkullKey) {
        this.audio.playReal('di_trap_slow', 0.65);
        this.hud.toast('Locked Skull Gate! Find the DOOM Infinite Skull Key in the key wing first.');
        return;
      }
      const bd = this.dungeon.dynamicDoors.find((d) => d.kind === 'locked_boss');
      if (bd) bd.open = true;
      this.dungeon.bossDoorOpen = true;
      this.dungeon.interactables = this.dungeon.interactables.filter((x) => x.id !== 'door_boss_locked');
      this._rebuildDungeonMeshes();
      this.audio.playReal('di_trap_start', 0.85);
      this.hud.toast('SKULL GATE OPENED! Face the Floor Guardian ahead!');
      return;
    }
    if (it.kind === 'di_wall_switch' && this.dungeon) {
      const sw = this.dungeon.switches.find((s) => s.id === it.switchId);
      if (sw && !sw.pulled) {
        sw.pulled = true;
        const sec = this.dungeon.dynamicDoors.find((d) => d.kind === 'secret_wall');
        if (sec) sec.open = true;
        this.dungeon.secretDoorOpen = true;
        for (const tr of this.dungeon.floorTraps) tr.disarmed = true;
        this.dungeon.interactables = this.dungeon.interactables.filter((x) => x.id !== sw.id);
        this._rebuildDungeonMeshes();
        this.audio.playReal('di_trap_start', 0.85);
        this.hud.toast('DOOM SWITCH ACTIVATED! Secret Relic Chamber opened & floor traps disarmed!');
      }
      return;
    }
    if (it.kind === 'di_secret_relic' && this.dungeon) {
      for (const p of this.dungeon.pickups) {
        if (p.kind === 'quad_relic' || p.kind === 'soul_token') p.collected = true;
      }
      this.dungeon.interactables = this.dungeon.interactables.filter((x) => x.id !== 'di_secret_cache');
      this.director.gold += 140;
      this.director.soulShards += 6;
      this.director.hp = this.director.maxHp;
      this.weapons.basilissaTimer = Math.max(this.weapons.basilissaTimer || 0, 18);
      this.audio.playReal('di_powerup', 0.9);
      this.hud.toast('SECRET FOUND! Claimed Quad Relic + Soul Token (+$140 Gold, +6 Soul Shards, Fury!)');
      return;
    }
    if (it.kind === 'di_floor_exit_switch' && this.dungeon) {
      const bossStillAlive = this.director.enemies.some((e) => e.boss);
      if (bossStillAlive) {
        this.audio.playReal('di_trap_slow', 0.65);
        this.hud.toast('Exit Switch locked — defeat the Floor Guardian first!');
        return;
      }
      const nextFloor = this.dungeon.floor + 1;
      const loc = this.dungeon.location;
      this.audio.playReal('di_powerup', 0.9);
      this._enterDungeon(loc.id, loc, nextFloor);
      return;
    }
    if (it.kind === 'occult_shrine' || it.kind === 'shrine') {
      this.director.gold += 65;
      this.director.soulShards += 3;
      this.director.hp = Math.min(this.director.maxHp, this.director.hp + 45);
      this.director.addPressure(15);
      this.audio.playReal('di_powerup', 0.8);
      this.hud.toast('Communed at Infinity Shrine! +$65 Gold, +3 Soul Shards, +45 HP!');
      return;
    }
    if (it.kind === 'chest' || it.kind === 'dungeon_chest') {
      const rarity = rollRarityTier(it.tier || (it.kind === 'dungeon_chest' ? 'rare' : 'normal'), this.director.curseRank);
      const goldGain = Math.round((it.kind === 'dungeon_chest' ? 120 : 45) * rarity.goldMult);
      this.director.gold += goldGain;
      this.director.addXp(it.kind === 'dungeon_chest' ? 120 : 40);
      this.inventory.add('silver_ore', 2 + rarity.bonusQty);
      this.inventory.add('ammo_silver', 6 + rarity.bonusQty * 2);
      if (it.kind === 'dungeon_chest') {
        this.rpg.worldStates.mineCleared = true;
        this.stateStore.clearedDungeons.add(this.dungeon?.location?.id || 'dungeon');
      } else {
        const cx = Math.floor(it.wx / CHUNK_SIZE), cz = Math.floor(it.wz / CHUNK_SIZE);
        this.stateStore.markLooted(`${cx},${cz}`, it.id);
        this.streamer.rebuildChunk(`${cx},${cz}`);
      }
      this.stateStore.stats.cratesOpened = (this.stateStore.stats.cratesOpened || 0) + 1;
      // Souls-like Capability-Expanding POI Cache Reward (unlocks new firearms, armor, boots, modpacks!)
      const poiTier = it.tier || (it.kind === 'dungeon_chest' ? 'legendary' : 'rare');
      const poiRw = this.rewardDirector.grantExplorationReward(it.id, poiTier, this.inventory, this.equipment, this.omens.getEffectiveModifiers());
      const bonusTxt = (poiRw && poiRw.msg) ? ` · ${poiRw.msg}` : '';
      this.audio.playEvent(poiRw?.msg ? 'loot.rare' : 'loot.coin', { volume: 0.85 });
      this.hud.toast(`[${rarity.name.toUpperCase()} LOOT] +$${goldGain} Gold, +${2 + rarity.bonusQty} Silver Ore${bonusTxt}`);
      return;
    }
    if (it.kind === 'di_limbo_altar' && this.dungeon) {
      if ((this.director.soulShards || 0) < 15) {
        this.audio.playReal('di_trap_slow', 0.55);
        this.hud.toast(`Limbo Soul Altar requires 15 Soul Shards (you have ${this.director.soulShards || 0}). Slay demons or raid secret caches!`);
        return;
      }
      this.director.soulShards -= 15;
      this.director.maxHp += 15;
      this.director.hp = this.director.maxHp;
      this.inventory.add('ammo_silver', 12);
      this.dungeon.limboShopUsed = (this.dungeon.limboShopUsed || 0) + 1;
      this.audio.playReal('di_powerup', 0.85);
      this.hud.toast(`LIMBO BLESSING! +15 Max HP (${this.director.maxHp}), Full Heal & +12 Silver Rounds!`);
      return;
    }
    if (it.kind === 'di_soul_cache' && this.dungeon) {
      const pk = this.dungeon.pickups.find((p) => p.id === it.id);
      if (pk) pk.collected = true;
      this.dungeon.interactables = this.dungeon.interactables.filter((x) => x.id !== it.id);
      this.director.soulShards += 12;
      this.inventory.add('silver_ore', 2);
      this.audio.playReal('di_powerup', 0.78);
      this.hud.toast('Claimed Soul Shard Cache! +12 Soul Shards & +2 Silver Ore!');
      return;
    }
    if (it.kind === 'lore_doc') {
      this.openLoreDocument(it.docId);
      return;
    }
    if (it.kind === 'salvage_barrel') {
      // Salvage intact frontier gas can / elemental canister for real supplies!
      for (const ch of this.streamer.chunks.values()) {
        const b = (ch.tntBarrels || []).find((x) => x.id === it.barrelId && !x.exploded);
        if (b) {
          b.exploded = true;
          const si = ch.sprites.findIndex((s) => s.id === b.id);
          if (si >= 0) ch.sprites.splice(si, 1);
          const ii = ch.interactables.findIndex((x) => x.id === it.id);
          if (ii >= 0) ch.interactables.splice(ii, 1);
          break;
        }
      }
      const el = it.element || 'fire';
      if (el === 'hex') {
        this.inventory.add('ammo_silver', 6);
        this.hud.toast('Salvaged Brimstone Hex Cask: +6 Silver Rounds!');
      } else if (el === 'shock') {
        this.inventory.add('ammo_shell', 4);
        this.director.stamina = this.director.maxStamina;
        this.hud.toast('Salvaged Storm Canister: +4 Shells & Stamina Surge!');
      } else {
        this.inventory.add('coal', 2);
        this.inventory.add('ammo_dynamite', 1);
        this.hud.toast('Salvaged Fuel Drum: +1 Dynamite Bundle & +2 Coal!');
      }
      this.audio.playEvent('loot.pickup');
      if (this.mindMap) this.mindMap.unlock('occult_barrels', 'resolved');
      return;
    }
    if (it.kind === 'duel_challenger') {
      this.startWesternDuel(it.challengerId);
      return;
    }
    if (it.kind === 'berries' || it.kind === 'harvest_berry') {
      this.inventory.add('wild_berries', 2);
      const cx = Math.floor(it.wx / CHUNK_SIZE), cz = Math.floor(it.wz / CHUNK_SIZE);
      this.stateStore.markHarvested(`${cx},${cz}`, it.id);
      this.streamer.rebuildChunk(`${cx},${cz}`);
      this.audio.playEvent('loot.pickup');
      this.hud.toast(`Foraged +2 ${ITEM_DEFS.wild_berries?.name || 'Wild Berries'}!`);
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
      this.audio.playEvent(def.healHunger ? 'loot.pickup' : 'loot.pickup');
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

  _hasStationNearby(station, maxDist = 24) {
    if (!station || station === 'hand') return true;
    const px = this.player.pos.x, pz = this.player.pos.z;
    for (const ch of this.streamer.chunks.values()) {
      for (const it of (ch.interactables || [])) {
        if (it.kind === station && Math.hypot(it.wx - px, it.wz - pz) <= maxDist) return true;
      }
    }
    return false;
  }

  craftRecipe(recipeId) {
    const r = CRAFTING_RECIPES.find((x) => x.id === recipeId);
    if (!r) return false;
    if (r.station && r.station !== 'hand' && !this._hasStationNearby(r.station)) {
      this.audio.playEvent('ui.error', { volume: 0.45 });
      this.hud.toast(`Requires nearby ${r.station.toUpperCase()} — build one with [B] or visit Dustwater Crossing!`);
      return false;
    }
    if (r.station === 'furnace' && (this.furnaceFuelTimer || 0) <= 0) {
      this.hud.toast('Furnace is cold — stoke it with 1× Timber Log first [E]!');
      return false;
    }
    const reqs = r.in || {};
    if (!Object.entries(reqs).every(([k, v]) => this.inventory.countAll(k) >= v)) {
      this.hud.toast('Missing required materials!');
      return false;
    }
    for (const [k, v] of Object.entries(reqs)) this.inventory.consumeFromAll(k, v);
    for (const [k, v] of Object.entries(r.out || {})) this.inventory.add(k, v);
    this.rpg.skills.survival = Math.min(100, this.rpg.skills.survival + 2);
    this.audio.playEvent('loot.pickup');
    this.hud.toast(`Crafted ${r.name}!`);
  }

  _disposeBuildGhostMeshes() {
    if (this.buildMode.meshes && this.buildMode.meshes.length) {
      for (const m of this.buildMode.meshes) this.renderer.disposeMesh(m);
    }
    this.buildMode.meshes = [];
  }

  _rebuildBuildGhostMeshes() {
    this._disposeBuildGhostMeshes();
    const bp = BUILD_STRUCTURES[this.buildMode.bpIdx] || BUILD_STRUCTURES[0];
    if (!bp) return;
    const b = new BoxBatchBuilder();
    const dummyCols = [], dummyLights = [];
    const rotY = this.buildMode.rotY || 0;
    const id = bp.id;
    let usedWorldY = false;
    if (id === 'workbench') { addRealWorkbench(b, dummyCols, 0, 0, rotY); usedWorldY = true; }
    else if (id === 'furnace') { addRealFurnace(b, dummyCols, dummyLights, 0, 0, rotY); usedWorldY = true; }
    else if (id === 'stash_chest') { addRealChest(b, dummyCols, 0, 0, rotY); usedWorldY = true; }
    else if (id === 'bedroll') { addRealBedroll(b, 0, 0, rotY); usedWorldY = true; }
    else if (id === 'cabin') { addRealTimberCabin(b, dummyCols, dummyLights, 0, 0, rotY); usedWorldY = true; }
    else if (id === 'watchtower') { addRealWatchtower(b, dummyCols, dummyLights, 0, 0, rotY); usedWorldY = true; }
    else if (id === 'stone_wall') { addRealStoneWall(b, dummyCols, 0, 0, rotY); usedWorldY = true; }
    else if (id === 'door') { addRealDoor(b, dummyCols, 0, 0, rotY, false); usedWorldY = true; }
    else if (id === 'spikes') { addRealSpikes(b, 0, 0, rotY); usedWorldY = true; }
    else if (id === 'farm_plot') { addRealFarmPlot(b, [], 0, 0, rotY, 1.0); usedWorldY = true; }
    else if (id === 'campfire') {
      for (let i = 0; i < 6; i++) {
        const a = rotY + (i / 6) * Math.PI * 2;
        b.addBox(Math.cos(a) * 0.52, 0.14, Math.sin(a) * 0.52, 0.34, 0.28, 0.34, 'stone_dark');
      }
      b.addBox(0, 0.18, 0, 0.65, 0.16, 0.2, 'timber_log');
      b.addBox(0, 0.18, 0, 0.2, 0.16, 0.65, 'timber_log');
    } else if (id === 'palisade') {
      const c = Math.cos(rotY), s = Math.sin(rotY);
      for (let i = -2; i <= 2; i++) {
        b.addBox(c * i * 0.68, 1.35, s * i * 0.68, 0.42, 2.7, 0.42, 'timber_log');
      }
    } else if (id === 'lantern_post') {
      b.addBox(0, 1.5, 0, 0.24, 3.0, 0.24, 'timber_log');
      b.addBox(Math.cos(rotY) * 0.55, 2.85, Math.sin(rotY) * 0.55, 0.95, 0.16, 0.18, 'wood_planks');
      b.addBox(Math.cos(rotY) * 0.9, 2.55, Math.sin(rotY) * 0.9, 0.28, 0.38, 0.28, 'window_warm', 0.95);
    } else if (id === 'sapling') {
      b.addBox(0, 0.45, 0, 0.22, 0.9, 0.22, 'timber_log');
      b.addBox(0, 1.05, 0, 0.85, 0.75, 0.85, 'grass_green');
    } else {
      b.addBox(0, 0.75, 0, 1.8, 1.5, 1.8, 'wood_planks');
    }

    const baseY = usedWorldY ? sampleWorldHeight(0, 0) : 0;
    const meshes = [];
    for (const [texKey, bucket] of b.buckets.entries()) {
      if (bucket.indices.length > 0) {
        const verts = new Float32Array(bucket.verts);
        if (baseY !== 0) {
          for (let i = 1; i < verts.length; i += 9) verts[i] -= baseY;
        }
        meshes.push(this.renderer.createBuildingMesh(verts, new Uint16Array(bucket.indices), texKey));
      }
    }
    this.buildMode.meshes = meshes;
  }

  _enterBuildMode(bpIdx = 0) {
    if (this.inDungeon) {
      this.hud.toast('Construction mode is only available outdoors on the frontier!');
      return;
    }
    const idx = Math.max(0, Math.min(BUILD_STRUCTURES.length - 1, bpIdx));
    this.buildMode.active = true;
    this.buildMode.bpIdx = idx;
    this.buildMode.bpId = BUILD_STRUCTURES[idx].id;
    this.hud.closeLedger();
    this._rebuildBuildGhostMeshes();
    this._updateBuildGhost();
    this.hud.toast(`Build Mode: ${BUILD_STRUCTURES[idx].name} — [LMB] Place · [R] Rotate · [Q/E] Blueprint · [Esc] Exit`);
  }

  _exitBuildMode() {
    if (!this.buildMode.active) return;
    this.buildMode.active = false;
    this._disposeBuildGhostMeshes();
  }

  rotateBlueprint(deltaRad) {
    this.buildMode.rotY = ((this.buildMode.rotY || 0) + deltaRad) % (Math.PI * 2);
    if (this.buildMode.active) {
      this._rebuildBuildGhostMeshes();
      this._updateBuildGhost();
    }
  }

  _updateBuildGhost() {
    if (!this.buildMode.active || this.inDungeon) return;
    const bp = BUILD_STRUCTURES[this.buildMode.bpIdx] || BUILD_STRUCTURES[0];
    this.buildMode.bpId = bp.id;
    const dir = this._getAimDir();
    const dist = Math.max(3.4, (bp.radius || 1.4) + 2.6);
    const wx = this.player.pos.x + dir.x * dist;
    const wz = this.player.pos.z + dir.z * dist;
    const wy = sampleWorldHeight(wx, wz);
    this.buildMode.wx = wx;
    this.buildMode.wy = wy;
    this.buildMode.wz = wz;

    const hasMats = Object.entries(bp.cost || {}).every(([k, v]) => this.inventory.countAll(k) >= v);
    const slope = sampleTerrainSlope(wx, wz);
    const waterDepth = sampleRiverInfo(wx, wz).waterDepth;
    const roadDist = sampleRoadDistance(wx, wz);
    const railDist = sampleRailDistance(wx, wz);
    const rad = bp.radius || 1.3;
    let collides = false;
    for (const c of this.streamer.getNearbyColliders(wx, wz, rad + 4)) {
      if (wx + rad > c.minX && wx - rad < c.maxX && wz + rad > c.minZ && wz - rad < c.maxZ) {
        collides = true; break;
      }
    }

    let reason = 'Valid placement';
    let valid = true;
    const maxAllowedSlope = bp.maxSlope || 0.58;
    if (!hasMats) { valid = false; reason = 'Insufficient materials'; }
    else if (waterDepth > 0.12) { valid = false; reason = 'Cannot build in water'; }
    else if (slope > maxAllowedSlope) { valid = false; reason = 'Ground too steep'; }
    else if (bp.id !== 'lantern_post' && (roadDist < 2.2 || railDist < 2.8)) { valid = false; reason = 'Too close to road or railway'; }
    else if (collides) { valid = false; reason = 'Blocked by existing structure'; }

    this.buildMode.valid = valid;
    this.buildMode.reason = reason;
  }

  confirmBuildPlacement() {
    if (!this.buildMode.active || this.inDungeon) return false;
    this._updateBuildGhost();
    const bp = BUILD_STRUCTURES[this.buildMode.bpIdx] || BUILD_STRUCTURES[0];
    if (!bp) return false;
    if (!this.buildMode.valid) {
      this.hud.toast(`Cannot place ${bp.name}: ${this.buildMode.reason}!`);
      return false;
    }
    // Deduct materials EXACTLY ONCE!
    for (const [k, v] of Object.entries(bp.cost || {})) {
      this.inventory.consumeFromAll(k, v);
    }
    const { wx, wy, wz, rotY } = this.buildMode;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    const key = `${cx},${cz}`;
    if (bp.id === 'sapling') {
      this.stateStore.addSapling(key, wx, wz, this.totalWorldHours);
      this.hud.toast('Planted Frontier Pine Sapling! It will mature into a choppable pine over ~6 in-game hours.');
    } else {
      this.stateStore.addCamp(key, wx, wy, wz, bp.id, rotY || 0);
      this.hud.toast(`Constructed ${bp.name} into the persistent frontier!`);
    }
    this.streamer.rebuildChunk(key);
    this.rpg.skills.survival = Math.min(100, this.rpg.skills.survival + 1);
    this.audio.playEvent('environment.build.place');
    this._exitBuildMode();
    return true;
  }

  dismantleNearestStructure() {
    if (this.inDungeon) return false;
    const px = this.player.pos.x, pz = this.player.pos.z;
    let best = null;
    let bestDist = 7.5;
    for (const [ck, ch] of this.stateStore.chunkDeltas.entries()) {
      for (const s of (ch.campfires || [])) {
        const d = Math.hypot(s.x - px, s.z - pz);
        if (d < bestDist) { bestDist = d; best = { ck, s }; }
      }
    }
    if (!best) return false;
    const removed = this.stateStore.removeStructure(best.ck, best.s.id);
    if (!removed) return false;
    const bp = BUILD_STRUCTURES.find((x) => x.id === best.s.kind);
    const refunded = [];
    if (bp && bp.cost) {
      for (const [k, v] of Object.entries(bp.cost)) {
        const qty = Math.max(1, Math.floor(v * 0.5));
        this.inventory.add(k, qty);
        refunded.push(`+${qty} ${ITEM_DEFS[k]?.name || k}`);
      }
    }
    this.streamer.rebuildChunk(best.ck);
    this.audio.playEvent('environment.wood.chop');
    this.hud.toast(`Dismantled ${bp ? bp.name : best.s.kind} (${refunded.join(', ') || 'salvaged'})`);
    return true;
  }

  buildStructure(structId, immediate = false) {
    const idx = BUILD_STRUCTURES.findIndex((x) => x.id === structId);
    if (idx < 0 || this.inDungeon) {
      this.hud.toast('Build camps outdoors on the frontier!');
      return false;
    }
    if (!immediate) {
      this._enterBuildMode(idx);
      return true;
    }
    this._enterBuildMode(idx);
    return this.confirmBuildPlacement();
  }

  _rebuildDungeonMeshes() {
    if (!this.dungeon) return;
    if (this.dungeonMeshes) {
      for (const m of this.dungeonMeshes) this.renderer.disposeMesh(m);
    }
    if (this.dungeonPlatformMeshes) {
      for (const pm of this.dungeonPlatformMeshes) {
        for (const m of (pm.meshes || [])) this.renderer.disposeMesh(m);
      }
    }
    this.dungeon.rebuildGeometry();
    this.dungeonMeshes = [];
    for (const [texKey, batch] of this.dungeon.builder.buckets.entries()) {
      if (batch.indices.length > 0) {
        this.dungeonMeshes.push(
          this.renderer.createBuildingMesh(new Float32Array(batch.verts), new Uint16Array(batch.indices), texKey)
        );
      }
    }
    // Build DOOM Infinite oscillating vertical parkour platform meshes!
    this.dungeonPlatformMeshes = typeof this.dungeon.buildDynamicPlatformMeshes === 'function'
      ? this.dungeon.buildDynamicPlatformMeshes(this.renderer)
      : [];
  }

  // BUG 2 FIX: Compute a guaranteed clear, OUTWARD-facing exterior exit pose so exiting
  // any mine, cave, chapel, fort, or Obsidian delve NEVER spawns the player facing a wall!
  _computeSafeExteriorExit(loc = null) {
    const px = this.player.pos.x;
    const pz = this.player.pos.z;
    const entryYaw = this.player.yaw || 0;
    const isSouthFacingPortal = !!(loc && (
      loc.prefabId === 'mine_headframe' || loc.prefabId === 'smuggler_cave'
      || loc.prefabId === 'ruined_chapel' || loc.prefabId === 'canyon_fort'
      || loc.type === 'dungeon' || loc.dungeonType
      || /mine|cave|chapel|fort|hollow|diablo|canyon|cross/i.test(`${loc.id || ''} ${loc.name || ''}`)
    ));

    let exitX = px;
    let exitZ = pz;
    let outYaw = (entryYaw + Math.PI) % (Math.PI * 2);

    if (isSouthFacingPortal && typeof loc.x === 'number' && typeof loc.z === 'number') {
      if (loc.prefabId === 'canyon_fort') {
        exitX = loc.x;
        exitZ = Math.min(pz - 2.6, loc.z - 6.8);
        outYaw = 0; // canyon fort cellar opens north (-Z) away from keep wall
      } else {
        // Mine adits & fortified portals open DUE SOUTH (+Z): step cleanly clear of both the
        // portal timber AND the 4.4m interact trigger radius, facing DUE SOUTH (yaw = Math.PI)!
        exitX = loc.x;
        exitZ = Math.max(pz + 3.2, loc.z + 6.8);
        outYaw = Math.PI;
      }
    } else {
      // Generic portal: step 3.2m backward along the opposite of entry facing!
      exitX = px + Math.sin(outYaw) * 3.2;
      exitZ = pz - Math.cos(outYaw) * 3.2;
    }

    const exitY = sampleWorldHeight(exitX, exitZ);
    const cols = this.streamer.getNearbyColliders(exitX, exitZ, 24);

    // Ensure exit point itself is not inside any solid collider
    for (const c of cols) {
      if (exitX >= c.minX - 0.6 && exitX <= c.maxX + 0.6 && exitZ >= c.minZ - 0.6 && exitZ <= c.maxZ + 0.6) {
        exitZ = c.maxZ + 2.2;
      }
    }

    // Verify 4.8m clear sightline ahead of outYaw — if blocked, rotate to clearest open direction!
    const eyeY = sampleWorldHeight(exitX, exitZ) + 1.45;
    const offsets = [0, 0.45, -0.45, 0.9, -0.9, 1.57, -1.57, Math.PI];
    for (const off of offsets) {
      const candYaw = outYaw + off;
      const fx = Math.sin(candYaw), fz = -Math.cos(candYaw);
      if (!segmentHitsSolidWall(exitX, eyeY, exitZ, exitX + fx * 4.8, eyeY, exitZ + fz * 4.8, cols)) {
        outYaw = candYaw;
        break;
      }
    }
    return {
      x: exitX,
      y: sampleWorldHeight(exitX, exitZ),
      z: exitZ,
      yaw: ((outYaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2),
      pitch: -0.02,
    };
  }

  _enterDungeon(locId, customLoc = null, floor = 1) {
    const loc = customLoc || FRONTIER_LOCATIONS.find((l) => l.id === locId);
    if (!loc) return;
    this._exitBuildMode();
    if (!this.inDungeon) {
      this.savedExterior = this._computeSafeExteriorExit(loc);
    }
    this.dungeonVisits[loc.id] = (this.dungeonVisits[loc.id] || 0) + 1;
    this.dungeon = new DungeonExpedition(loc, this.dungeonVisits[loc.id], floor);
    this._rebuildDungeonMeshes();
    this.inDungeon = true;
    this.director.enemies = [];
    this.director.corpses = [];
    this.director.enemyProjectiles = [];
    this.director.spawnedIds.clear();
    this.player.pos = { ...this.dungeon.spawnPos };
    this.player.yaw = 0;
    this.director.syncSpawnsFromChunks(this.streamer.chunks, this.player.pos, this.stateStore, true, this.dungeon.spawnPoints);
    this.duel.active = null;
    this._updateDuelBanner();
    this.hud.toast(`${loc.name} · Floor ${floor} (${this.dungeon.rooms.length} Rooms) — ${this.dungeon.curse.name}!`);
  }

  _enterObsidianDungeon(seed = 424242, mode = 'shape_grammar', name = 'Obsidian Grammar Delve', portalLoc = null) {
    this._exitBuildMode();
    if (!this.inDungeon) {
      this.savedExterior = this._computeSafeExteriorExit(portalLoc);
    }
    const inst = buildObsidianGrammarDungeon(this.renderer.gl, `obsidian_${seed}`, { seed, mode, name, floor: 1 });
    this.dungeon = inst;
    this._rebuildDungeonMeshes();
    this.inDungeon = true;
    this.director.enemies = [];
    this.director.corpses = [];
    this.director.enemyProjectiles = [];
    this.director.spawnedIds.clear();
    this.player.pos = { ...this.dungeon.spawnPos };
    this.player.yaw = 0;
    this.director.syncSpawnsFromChunks(this.streamer.chunks, this.player.pos, this.stateStore, true, this.dungeon.spawnPoints);
    this.hud.toast(`${name} [OBSIDIAN ${mode.toUpperCase()}] — ${inst.obsidianLayout?.rooms?.length || inst.rooms.length} Connected Rooms!`);
    return inst.obsidianLayout;
  }

  _exitDungeon() {
    if (!this.inDungeon) return;
    this.inDungeon = false;
    if (this.dungeonMeshes) {
      for (const m of this.dungeonMeshes) this.renderer.disposeMesh(m);
      this.dungeonMeshes = [];
    }
    if (this.dungeonPlatformMeshes) {
      for (const pm of this.dungeonPlatformMeshes) {
        for (const m of (pm.meshes || [])) this.renderer.disposeMesh(m);
      }
      this.dungeonPlatformMeshes = [];
    }
    this.dungeon = null;
    this.director.enemies = [];
    this.director.corpses = [];
    this.director.enemyProjectiles = [];
    this.director.spawnedIds.clear();
    if (this.savedExterior) {
      this.player.pos = {
        x: this.savedExterior.x,
        y: sampleWorldHeight(this.savedExterior.x, this.savedExterior.z),
        z: this.savedExterior.z,
      };
      this.player.yaw = this.savedExterior.yaw;
      this.player.pitch = this.savedExterior.pitch ?? -0.02;
      this.streamer.initAtWorld(this.player.pos.x, this.player.pos.z);
    }
    this.hud.toast('Emerged onto the Open Frontier!');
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
      version: 2,
      player: { pos: this.player.pos, yaw: this.player.yaw, pitch: this.player.pitch },
      minuteOfDay: this.minuteOfDay,
      totalWorldHours: this.totalWorldHours,
      weatherIdx: this.weatherIdx,
      director: this.director.serialize(),
      inventory: this.inventory.serialize(),
      weapons: this.weapons.serialize(),
      rpg: this.rpg.serialize(),
      equipment: this.equipment.serialize(),
      omens: this.omens.serialize(),
      rewardDirector: this.rewardDirector.serialize(),
      weather: this.weatherManager.serialize(),
      duel: this.duel.serialize(),
      lore: this.lore.serialize(),
      furnaceFuelTimer: this.furnaceFuelTimer,
      worldState: this.stateStore.serialize(),
      worldDrops: this.worldDrops.slice(0, 64).map((dr) => ({
        id: dr.id, wx: dr.wx, wy: dr.wy, wz: dr.wz, itemId: dr.itemId, qty: dr.qty, tex: dr.tex, rarity: dr.rarity || 'common',
      })),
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
      if (typeof d.totalWorldHours === 'number') this.totalWorldHours = d.totalWorldHours;
      if (typeof d.weatherIdx === 'number') this.weatherIdx = d.weatherIdx;
      this.director.deserialize(d.director);
      this.inventory.deserialize(d.inventory);
      this.weapons.deserialize(d.weapons);
      this.rpg.deserialize(d.rpg);
      if (d.equipment) this.equipment.deserialize(d.equipment);
      if (d.omens) this.omens.deserialize(d.omens);
      if (d.rewardDirector) this.rewardDirector.deserialize(d.rewardDirector);
      if (d.weather) this.weatherManager.deserialize(d.weather);
      if (d.duel) this.duel.deserialize(d.duel);
      if (d.lore) this.lore.deserialize(d.lore);
      if (typeof d.furnaceFuelTimer === 'number') this.furnaceFuelTimer = d.furnaceFuelTimer;
      this.stateStore.deserialize(d.worldState);
      if (Array.isArray(d.worldDrops)) {
        this.worldDrops = d.worldDrops.map((dr) => ({ ...dr, bob: Math.random() * 6 }));
      }
      if (d.waypointId) this.hud.waypointId = d.waypointId;
      this.friendlyNpcs.clear();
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
  // ANIMATED FRIENDLY TOWN NPCs (Idle / Walk Patrol / Turn / Talk / Hurt / Dead)
  // ============================================================================
  _syncAndUpdateFriendlyNpcs(dt) {
    if (this.inDungeon) return;
    const activeIds = new Set();
    for (const ch of this.streamer.chunks.values()) {
      for (const spec of (ch.npcs || [])) {
        activeIds.add(spec.id);
        if (!this.friendlyNpcs.has(spec.id)) {
          this.friendlyNpcs.set(spec.id, {
            ...spec,
            wy: sampleWorldHeight(spec.wx, spec.wz),
            hp: 100,
            state: 'idle', // idle | walk | turn | talk | hurt | dead
            patrolIdx: 1,
            pauseTimer: (this.friendlyNpcs.size % 3) * 0.65,
            animTime: Math.random() * 6,
            hurtFlash: 0,
            talking: false,
            tex: `${spec.spriteBase}_w1`,
            w: 1.7,
            h: 2.32,
          });
        }
      }
    }
    for (const id of this.friendlyNpcs.keys()) {
      if (!activeIds.has(id)) this.friendlyNpcs.delete(id);
    }

    const dlgNpcId = this.hud.activeDialogue?.npcId || null;
    for (const n of this.friendlyNpcs.values()) {
      if (n.state === 'dead') { n.tex = `${n.spriteBase}_dead`; continue; }
      n.hurtFlash = Math.max(0, n.hurtFlash - dt * 3);
      const dist = Math.hypot(this.player.pos.x - n.wx, this.player.pos.z - n.wz);
      n.talking = (dlgNpcId === n.npcId && dist < 8.0);

      if (n.hurtFlash > 0.1) {
        n.state = 'hurt';
        n.tex = `${n.spriteBase}_atk`;
        continue;
      }
      if (n.talking || dist < 4.4) {
        // Turn toward player & gesture while talking/greeting!
        n.state = n.talking ? 'talk' : 'turn';
        n.animTime += dt * (n.talking ? 3.2 : 1.2);
        n.tex = (n.talking && Math.floor(n.animTime) % 3 === 1) ? `${n.spriteBase}_atk` : `${n.spriteBase}_w1`;
        continue;
      }
      // Smooth boardwalk patrol between waypoints with natural idle pauses!
      const pts = n.patrolPts || [];
      if (pts.length > 1) {
        if (n.pauseTimer > 0) {
          n.pauseTimer -= dt;
          n.state = 'idle';
          n.tex = `${n.spriteBase}_w1`;
        } else {
          const tgt = pts[n.patrolIdx % pts.length];
          const dx = tgt.x - n.wx, dz = tgt.z - n.wz;
          const d = Math.hypot(dx, dz);
          if (d < 0.45) {
            n.patrolIdx = (n.patrolIdx + 1) % pts.length;
            n.pauseTimer = 2.0 + Math.random() * 2.5;
            n.state = 'idle';
          } else {
            const spd = 1.85;
            n.wx += (dx / d) * spd * dt;
            n.wz += (dz / d) * spd * dt;
            n.wy = sampleWorldHeight(n.wx, n.wz);
            n.state = 'walk';
            n.animTime += dt * 4.2;
            n.tex = (Math.floor(n.animTime) % 2 === 0) ? `${n.spriteBase}_w1` : `${n.spriteBase}_w2`;
          }
        }
      }
    }
  }

  // ============================================================================
  // MAIN 60FPS SIMULATION & RENDER LOOP
  // ============================================================================
  _stepWorldSimulation(dt) {
    const timeScale = this.weapons.getTimeScale();
    const fwdX = Math.sin(this.player.yaw), fwdZ = -Math.cos(this.player.yaw);

    // ULTRAKILL Hitstop micro-freeze on parry!
    if (this.weapons.hitstopTimer > 0) {
      this.weapons.update(dt, this.audio);
      return;
    }

    this._updatePlayer(dt);
    const deltaMin = dt * timeScale * 1.1;
    this.minuteOfDay = (this.minuteOfDay + deltaMin) % 1440;
    this.totalWorldHours += deltaMin / 60;
    this.weapons.update(dt, this.audio);

    // Active ULTRAKILL 220ms Timed Parry Window check!
    if (this.weapons.parryWindow > 0 && this.director.enemyProjectiles.length > 0) {
      const dir = this._getAimDir();
      const deflected = this.director.deflectNearbyProjectiles(this.player.pos, dir.x, dir.z, this.audio);
      if (deflected > 0) {
        this.weapons.triggerParrySuccess(this.audio);
        this.stateStore.stats.parriesLanded = (this.stateStore.stats.parriesLanded || 0) + deflected;
        this.hud.toast(`TIMED PARRY! Reflected ${deflected} shot${deflected > 1 ? 's' : ''} (+20 HP)!`);
      }
    }

    // Auto-fire for held full-auto Dual SMGs (independent Left/Right PSprite layers!)
    if (this.mouseDown && !this.buildMode.active && this.weapons.getWeaponDef().auto && this.weapons.cooldown <= 0) {
      this._fireCurrentWeapon(false);
    }

    if (this.buildMode.active) this._updateBuildGhost();

    // Authentic High Noon Drifter Quickdraw Deadeye target painting (3D LOS + pitch-aware, capped to loaded rounds!)
    if (this.weapons.quickdrawActive) {
      const dir = this._getAimDir();
      const eye = { x: this.player.pos.x, y: this.player.pos.y + this.player.eyeHeight, z: this.player.pos.z };
      const maxPaint = Math.max(1, Math.min(8, this.weapons.quickdrawMaxTargets || this.weapons.getQuickdrawAmmoCapacity() || 1));
      const wallCols = this.inDungeon ? this.dungeon.colliders : this.streamer.getNearbyColliders(eye.x, eye.z, 55);
      let lockedCount = this.director.enemies.filter((e) => e.lockedTarget).length;
      for (const e of this.director.enemies) {
        if (e.lockedTarget) {
          e.lockAge = (e.lockAge || 0) + dt;
          continue;
        }
        if (lockedCount >= maxPaint) break;
        const dx = e.wx - eye.x;
        const dy = (e.wy + e.h * 0.55) - eye.y;
        const dz = e.wz - eye.z;
        const dist3d = Math.hypot(dx, dy, dz);
        if (dist3d < 54 && (dx * dir.x + dy * dir.y + dz * dir.z) / Math.max(0.1, dist3d) > 0.90) {
          if (segmentHitsSolidWall(eye.x, eye.y, eye.z, e.wx, e.wy + e.h * 0.55, e.wz, wallCols)) continue;
          e.lockedTarget = true;
          e.lockAge = 0;
          lockedCount++;
          this.audio.playEvent('ui.quickdraw.target', { force: true });
        }
      }
      // Timer expiry: auto-execute burst if targets locked, otherwise cleanly exit Deadeye!
      if (this.weapons.quickdrawTimer <= 0.02) {
        if (lockedCount > 0) {
          const def = this.weapons.getWeaponDef();
          const locked = this.director.enemies.filter((e) => e.lockedTarget).slice(0, maxPaint);
          this.weapons.quickdrawBurstQueue = locked.map((e) => ({
            enemy: e,
            dmg: Math.round(def.dmg * 1.95),
            wepKey: def.key,
            fireSeq: def.fanSeq || def.fireSeq || 'revolver_fan',
          }));
          this.weapons.quickdrawBurstTimer = 0.01;
          this.weapons.quickdrawActive = false;
          this.weapons.quickdrawTimer = 0;
          this.hud.toast(`QUICKDRAW DEADEYE — Executing ${locked.length} marked target${locked.length > 1 ? 's' : ''}!`);
        } else {
          this.weapons.cancelQuickdraw(this.director.enemies, false);
          this.hud.toast('Quickdraw Deadeye faded.');
        }
      }
    }

    // Sequential HND Deadeye Burst Playback (consumes REAL ammo, uses active gun anim + varied playGunshot + golden tracers!)
    if (this.weapons.quickdrawBurstQueue && this.weapons.quickdrawBurstQueue.length > 0) {
      this.weapons.quickdrawBurstTimer -= dt;
      if (this.weapons.quickdrawBurstTimer <= 0) {
        this.weapons.quickdrawBurstTimer = 0.075;
        const shot = this.weapons.quickdrawBurstQueue.shift();
        if (shot && shot.enemy) {
          shot.enemy.lockedTarget = false;
          const ammoRes = this.weapons.consumeQuickdrawRound();
          if (ammoRes.ok) {
            const idx = this.director.enemies.indexOf(shot.enemy);
            const eye = { x: this.player.pos.x, y: this.player.pos.y + this.player.eyeHeight, z: this.player.pos.z };
            const dir = this._getAimDir();
            this.weapons.recoil = 0.85;
            this.weapons.muzzleFlash = 1.0;
            this.weapons.playAnim('fan', shot.fireSeq || 'revolver_fan', 0.030);
            this.audio.playGunshot(shot.wepKey === 'revolver' ? 'revolver_fan' : shot.wepKey);
            this._spawnTracer(
              eye.x + dir.x * 0.7, eye.y - 0.14, eye.z + dir.z * 0.7,
              shot.enemy.wx, shot.enemy.wy + shot.enemy.h * 0.68, shot.enemy.wz,
              [1.0, 0.90, 0.25], 0.14,
            );
            this.fxBursts.push({
              tex: 'bd_spark', wx: shot.enemy.wx, wy: shot.enemy.wy + shot.enemy.h * 0.68, wz: shot.enemy.wz,
              size: 0.60, h: 0.60, yOffset: 0.0, t: 0, dur: 0.12, shrinkFade: true,
            });
            if (idx >= 0) this._damageEnemy(idx, shot.dmg, ammoRes.ammoType === 'silver', { headshot: true });
          } else {
            // Ran out of loaded rounds mid-burst -> clear remaining marks cleanly
            for (const rem of this.weapons.quickdrawBurstQueue) {
              if (rem?.enemy) rem.enemy.lockedTarget = false;
            }
            this.weapons.quickdrawBurstQueue = [];
            this.audio.playEvent('weapon.revolver.dry');
          }
        }
      }
    }

    // Continuous Open-World Streaming, Sapling Regrowth, Animated Friendly NPCs & Audio
    if (!this.inDungeon) {
      const sp = this.streamer.streaming.worldToScene(this.player.pos.x, this.player.pos.z);
      this.streamer.update(sp.x, sp.z, this.player.vel.x, this.player.vel.z, 2);
      const loc = getLocationAt(this.player.pos.x, this.player.pos.z);
      if (loc && this.stateStore.discover(loc.id)) {
        this.hud.toast(`Discovered ${loc.name} (${loc.source || loc.tier || 'Frontier'})!`);
        this.director.addXp(30);
      }

      // Advance planted Survivalism Saplings!
      const sapGrowth = this.stateStore.advanceSaplings(this.totalWorldHours);
      if (sapGrowth.grewAny) {
        for (const ck of sapGrowth.grownChunks) this.streamer.rebuildChunk(ck);
      }

      this._syncAndUpdateFriendlyNpcs(dt);
      this.wildlife.update(dt, this.player.pos, this.streamer, this.director, this.audio);

      const dDust = Math.hypot(this.player.pos.x - (-15), this.player.pos.z - (-15));
      const dElP = Math.hypot(this.player.pos.x - (-210), this.player.pos.z - 220);
      this.audio.updateSaloonMusic(Math.min(dDust, dElP));
    }

    // Sync chunk spawns + Nighttime/Environmental Danger Encounter Director + Latest Corpse Rules!
    this.director.syncSpawnsFromChunks(
      this.streamer.chunks, this.player.pos, this.stateStore,
      this.inDungeon, this.dungeon?.spawnPoints || null
    );
    const sprinting = this.keys.has('ShiftLeft') && this.director.stamina > 5;
    if (sprinting) this.director.addNoise(dt * 12);

    this.director.update(dt, this.player.pos, sprinting, this.inDungeon, this.audio, {
      timeScale,
      crouching: this.player.crouching,
      camFwdX: fwdX,
      camFwdZ: fwdZ,
      hatPos: this.activeHat,
      getCollidersAt: (wx, wz) => this.inDungeon ? (this.dungeon?.colliders || []) : this.streamer.getNearbyColliders(wx, wz, 34),
      spawnFx: (tex, wx, wy, wz, w, h, dur = 0.48) => {
        this.fxBursts.push({ tex, wx, wy, wz, size: w, h: h || w, t: 0, dur });
      },
      spawnTracer: (x0, y0, z0, x1, y1, z1, col, dur) => this._spawnTracer(x0, y0, z0, x1, y1, z1, col, dur),
      onSelfDetonate: (eIdx) => {
        const e = this.director.enemies[eIdx];
        if (!e) return;
        this.fxBursts.push({ tex: 'di_expl_burst', wx: e.wx, wy: e.wy + 1.1, wz: e.wz, size: 3.4, t: 0, dur: 0.48 });
        this.director.killEnemy(eIdx, this.stateStore, this.rpg, (wx, wy, wz, itemId, qty, tex, rarity) => {
          this.worldDrops.push({ id: `drop_${Date.now()}_${Math.random()}`, wx, wy, wz, itemId, qty, tex, rarity: rarity?.id || 'common', tint: rarity?.tint || null, bob: Math.random() * 6 });
        });
      },
    });
    this.director.updateEncounterDirector(dt, this.player.pos, fwdX, fwdZ, this.minuteOfDay, this.inDungeon, (m) => this.hud.toast(m));
    this.director.updateCorpses(dt, this.player.pos, fwdX, fwdZ);

    // Dynamic Human-Composed Music & Biome/Weather Foley Director!
    const hour = (((this.minuteOfDay % 1440) + 1440) % 1440) / 60;
    const isNight = hour < 6 || hour >= 18;
    const inTown = !this.inDungeon && !!isInSafeTown(this.player.pos.x, this.player.pos.z);
    const biome = sampleBiome(this.player.pos.x, this.player.pos.z);
    const bossActive = this.director.enemies.some((e) => e.boss && e.alerted);
    const inCombat = this.director.enemies.some((e) => !e.wildlife && e.alerted && Math.hypot(e.wx - this.player.pos.x, e.wz - this.player.pos.z) < 42);
    const rDist = this.inDungeon ? 999 : sampleRiverInfo(this.player.pos.x, this.player.pos.z).rDist;
    const waterProximity = this.inDungeon ? 0 : Math.max(0, Math.min(1, 1 - (rDist - 5) / 14));
    const nearWater = waterProximity > 0.05;
    const nearFire = this.nearestInteract?.kind === 'campfire';
    this.musicDirector.update(dt, {
      bossActive, inCombat, inDungeon: this.inDungeon, inTown, isNight,
      biomeId: biome.id, pressure: this.director.pressure,
      weatherWind: WEATHER_MODES[this.weatherIdx].wind, nearWater, waterProximity, nearFire,
    });

    this._updateDynamicWorld(dt * timeScale);
    this._scanNearestInteractable();

    this.autosaveTimer += dt;
    if (this.autosaveTimer > 45) { this.autosaveTimer = 0; this.saveGame(false); }
  }

  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    const dt = Math.max(0, Math.min(0.05, (now - this.lastTime) / 1000));
    this.lastTime = now;
    if (!this.ready) return;

    this.frameCount++;
    if (dt > 0.001) this.fpsEma = lerp(this.fpsEma, 1 / dt, 0.08);

    if (this.running && !this.hud.isModalOpen()) {
      // Crisp ULTRAKILL Whip-Parry Hit-Stop (65–85ms freeze frame on successful timed parry!)
      if (this.weapons.hitstopTimer > 0) {
        this.weapons.hitstopTimer = Math.max(0, this.weapons.hitstopTimer - dt);
        this.weapons.parryFlash = Math.max(0, this.weapons.parryFlash - dt * 2.5);
      } else {
        this._stepWorldSimulation(dt);
      }
      // Update 3D spatial audio listener + acoustic reverb zone (exterior vs dungeon!)
      this.audio.setListener(this.player.pos, this.player.yaw, this.inDungeon ? 'dungeon' : 'exterior');
      // Update DOOM Infinite 0.98 Weather, DRLA Equipment cooldowns, Corruption Omens & Furnace fuel
      const inTownNow = !this.inDungeon && isInSafeTown(this.player.pos.x, this.player.pos.z);
      const curBiome = this.inDungeon ? 'dungeon' : sampleBiome(this.player.pos.x, this.player.pos.z).id;
      this.weatherManager.update(dt, curBiome, this.inDungeon, inTownNow, this.director.pressure || 0);
      this.equipment.update(dt);
      this.omens.updateSafeZoneGuard(inTownNow);
      if (this.duel.isActive()) {
        this.duel.update(dt, this.audio, (m) => this.hud.toast(m), (foe) => {
          if (foe) {
            const dx = this.player.pos.x - foe.wx, dz = this.player.pos.z - foe.wz;
            const len = Math.max(0.1, Math.hypot(dx, dz));
            this.director.enemyProjectiles.push({
              tex: 'fx_flame', wx: foe.wx, wy: foe.wy + 1.45, wz: foe.wz,
              vx: (dx / len) * 24, vy: 0, vz: (dz / len) * 24,
              dmg: 22, life: 2.5, reflected: false,
            });
            this.audio.playEvent('weapon.enemy_revolver', { volume: 0.8 });
          }
        });
        this._updateDuelBanner();
      }
      if (this.furnaceFuelTimer > 0) this.furnaceFuelTimer = Math.max(0, this.furnaceFuelTimer - dt * 0.15);
      // Smooth recoil recovery spring (camera kicks cleanly on gunfire and settles back on aim!)
      if (this.recoilPitchOffset > 0.0001) {
        this.recoilPitchOffset = Math.max(0, this.recoilPitchOffset - Math.max(0.012, this.recoilPitchOffset * 9.5) * dt);
      } else {
        this.recoilPitchOffset = 0;
      }
      // Smooth dynamic FOV (HND Deadeye 0.90x zoom -> 59°, Sprint -> 69°, Bow Heki Scope -> 50°)
      const sprintingNow = this.keys.has('ShiftLeft') && this.director.stamina > 6 && !this.player.crouching;
      const targetFov = this.weapons.bowZoom && this.weapons.getWeaponDef().key === 'bow' ? 50
        : this.weapons.quickdrawActive ? 59
        : (this.weapons.slideTimer > 0 ? 71 : sprintingNow ? 69 : 66);
      this.fovDeg = lerp(this.fovDeg || 66, targetFov, Math.min(1, dt * 11));
      // Tick active 3D bullet tracers
      for (let i = this.fxTracers.length - 1; i >= 0; i--) {
        this.fxTracers[i].t += dt;
        if (this.fxTracers[i].t >= this.fxTracers[i].dur) this.fxTracers.splice(i, 1);
      }
    } else if (!this.running) {
      this.player.yaw = Math.sin(now * 0.00018) * 0.16;
      this._syncAndUpdateFriendlyNpcs(dt);
    }

    const dynamicSprites = this._gatherDynamicSprites();
    const pressureTier = this.director.getPressureTier();
    const eyeY = this.player.pos.y + (this.weapons.slideTimer > 0 ? 0.92 : this.player.crouching ? 1.15 : this.player.eyeHeight);
    const camScene = this.inDungeon
      ? { x: this.player.pos.x, z: this.player.pos.z }
      : this.streamer.streaming.worldToScene(this.player.pos.x, this.player.pos.z);

    const qaGeom = this.qa.enabled ? this.qa.buildDebugGeometry() : { debugLines: null, debugLinesXray: null };

    // Pack glowing 3D bullet tracers into scene coordinates
    let fxTracerLines = null;
    if (this.fxTracers.length > 0) {
      fxTracerLines = new Float32Array(this.fxTracers.length * 12);
      let k = 0;
      for (const tr of this.fxTracers) {
        const fade = Math.max(0.12, 1.0 - tr.t / Math.max(0.01, tr.dur));
        const p0 = this.inDungeon ? { x: tr.x0, z: tr.z0 } : this.streamer.streaming.worldToScene(tr.x0, tr.z0);
        const p1 = this.inDungeon ? { x: tr.x1, z: tr.z1 } : this.streamer.streaming.worldToScene(tr.x1, tr.z1);
        fxTracerLines[k++] = p0.x; fxTracerLines[k++] = tr.y0; fxTracerLines[k++] = p0.z;
        fxTracerLines[k++] = tr.color[0] * fade * 0.55; fxTracerLines[k++] = tr.color[1] * fade * 0.55; fxTracerLines[k++] = tr.color[2] * fade * 0.55;
        fxTracerLines[k++] = p1.x; fxTracerLines[k++] = tr.y1; fxTracerLines[k++] = p1.z;
        fxTracerLines[k++] = tr.color[0] * fade; fxTracerLines[k++] = tr.color[1] * fade; fxTracerLines[k++] = tr.color[2] * fade;
      }
    }

    // Update DOOM Infinite oscillating vertical dungeon platforms & Pathologic 2 Mind Map state!
    if (this.inDungeon && this.dungeon?.updateDynamicPlatforms) {
      this.dungeon.updateDynamicPlatforms(now * 0.001);
    }
    this.mindMap?.syncFromWorld({
      rpg: this.rpg, director: this.director, duel: this.duel,
      equipment: this.equipment, inv: this.inventory, dungeonActive: this.inDungeon,
    });
    const dungeonDynamicMeshes = [];
    if (this.inDungeon && this.dungeonPlatformMeshes) {
      for (const pm of this.dungeonPlatformMeshes) {
        const oy = pm.plat?.curY || 0;
        for (const m of (pm.meshes || [])) dungeonDynamicMeshes.push({ mesh: m, ox: 0, oy, oz: 0 });
      }
    }

    this.renderer.renderFrame({
      camPos: [camScene.x, eyeY, camScene.z],
      yaw: this.player.yaw,
      pitch: clamp(this.player.pitch + (this.recoilPitchOffset || 0), -1.35, 1.35),
      fovDeg: this.fovDeg || 66,
      timeSec: now * 0.001,
      minuteOfDay: this.minuteOfDay,
      weather: WEATHER_MODES[this.weatherIdx],
      pressureTier,
      inDungeon: this.inDungeon,
      dungeonMeshes: this.dungeonMeshes || [],
      dungeonDynamicMeshes,
      dungeonSprites: this.dungeon ? this.dungeon.getLiveSprites() : null,
      dungeonLights: this.dungeon?.lights || null,
      dungeonFogTint: this.dungeon?.archetype?.fogTint || this.dungeon?.mutations?.[0]?.fogTint || null,
      streamer: this.streamer,
      enemies: this.director.enemies,
      friendlyNpcs: this.inDungeon ? [] : Array.from(this.friendlyNpcs.values()),
      wildlife: this.inDungeon ? [] : this.wildlife.getActiveList(),
      corpses: this.director.corpses,
      dynamicSprites,
      buildGhost: this.buildMode.active ? this.buildMode : null,
      debugLines: qaGeom.debugLines,
      debugLinesXray: qaGeom.debugLinesXray,
      fxTracerLines,
      worldToScene: (wx, wz) => this.streamer.streaming.worldToScene(wx, wz),
    });

    if (this.qa.enabled) {
      this.qa.renderOverlay();
    }

    if (this.running) {
      const bp = BUILD_STRUCTURES[this.buildMode.bpIdx] || BUILD_STRUCTURES[0];
      const debugColliders = this.showNavDebug
        ? (this.inDungeon ? (this.dungeon?.colliders || []) : this.streamer.getNearbyColliders(this.player.pos.x, this.player.pos.z, 42))
        : null;
      this.hud.renderFrame(dt, {
        director: this.director,
        weapons: this.weapons,
        inventory: this.inventory,
        equipment: this.equipment,
        playerPos: this.player.pos,
        yaw: this.player.yaw,
        timeStr: this._formatClock(),
        regionName: this.inDungeon ? this.dungeon.location.name : getWorldRegionName(this.player.pos.x, this.player.pos.z),
        interactPrompt: this.buildMode.active ? null : (this.nearestInteract ? `[E] ${this.nearestInteract.label}` : null),
        harvestTarget: this.harvestTarget,
        inDungeon: this.inDungeon,
        moveBob: this.player.moveBob,
        weaponLight: this.renderer.lastWeaponLight,
        dungeonInfo: (this.inDungeon && this.dungeon) ? this.dungeon.getHudSummary(this.director.enemies.length) : null,
        buildMode: this.buildMode.active ? { ...this.buildMode, blueprint: bp } : null,
        showNavDebug: this.showNavDebug,
        debugColliders,
        wildlifeCount: this.wildlife.animals.size,
        hndOptions: this.hndOptions,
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
    const eqSpeedMult = this.equipment?.getMoveSpeedMultiplier?.() || 1.0;
    const slideBonus = this.equipment?.getBoots?.()?.slideBonus || 1.0;
    let speed;
    if (this.weapons.slideTimer > 0) {
      // ULTRAKILL Momentum Slide: locked burst heading + downhill slope acceleration + DRLA Boot slide bonus!
      mx = this.weapons.slideDir.x || fwdX;
      mz = this.weapons.slideDir.z || fwdZ;
      const hNow = this.inDungeon ? 0 : sampleWorldHeight(this.player.pos.x, this.player.pos.z);
      const hAhead = this.inDungeon ? 0 : sampleWorldHeight(this.player.pos.x + mx * 1.5, this.player.pos.z + mz * 1.5);
      const downhill = Math.max(0, hNow - hAhead);
      this.weapons.slideSpeed = clamp((this.weapons.slideSpeed || 14.5) + downhill * 10 * dt, 12.5, 22.0);
      speed = this.weapons.slideSpeed * slideBonus;
    } else {
      speed = (sprinting ? 12.2 : this.player.crouching ? 4.6 : 7.8)
        * this.director.getMoveSpeedMult() * eqSpeedMult * (this.weapons.basilissaTimer > 0 ? 1.25 : 1.0);
    }

    const vx = mx * speed;
    const vz = mz * speed;
    this.player.vel.x = vx;
    this.player.vel.z = vz;
    const nx = this.player.pos.x + vx * dt;
    const nz = this.player.pos.z + vz * dt;
    const colls = this.inDungeon ? this.dungeon.colliders : this.streamer.getNearbyColliders(nx, nz);

    const tryMove = (tx, tz) => {
      for (const c of colls) {
        if (tx + 0.45 > c.minX && tx - 0.45 < c.maxX && tz + 0.45 > c.minZ && tz - 0.45 < c.maxZ) return false;
      }
      return true;
    };
    if (tryMove(nx, this.player.pos.z)) this.player.pos.x = nx;
    if (tryMove(this.player.pos.x, nz)) this.player.pos.z = nz;

    // Gravity + Jump + ULTRAKILL Slide-Jump Transition!
    if (this.keys.has('Space') && this.player.onGround) {
      const wasSliding = this.weapons.slideTimer > 0;
      this.player.vel.y = wasSliding ? 8.6 : 7.6;
      if (wasSliding) {
        this.weapons.slideTimer = 0; // Seamless jump-out preserving forward burst!
        this.player.pos.x += mx * 1.1;
        this.player.pos.z += mz * 1.1;
      }
      this.player.onGround = false;
    }
    this.player.vel.y -= 20 * dt;
    this.player.pos.y += this.player.vel.y * dt;

    let floorY = this.inDungeon
      ? (this.dungeon?.getFloorHeightAt ? this.dungeon.getFloorHeightAt(this.player.pos.x, this.player.pos.z, this.player.pos.y) : 0)
      : sampleWorldHeight(this.player.pos.x, this.player.pos.z);
    let onWoodFloor = false;
    if (!this.inDungeon) {
      // Smooth interior hardwood plank floor elevation when walking inside enterable Western buildings!
      for (const ch of this.streamer.chunks.values()) {
        for (const s of (ch.structures || [])) {
          if (!s.enterable) continue;
          if (this.player.pos.x >= s.x0 - 0.35 && this.player.pos.x <= s.x1 + 0.35 &&
              this.player.pos.z >= s.z0 - 2.55 && this.player.pos.z <= s.z1 + 2.55) {
            floorY = Math.max(floorY, (s.groundY ?? floorY) + 0.27);
            onWoodFloor = true;
            break;
          }
        }
      }
    }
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
        const surf = this.inDungeon ? 'stone' : onWoodFloor ? 'wood' : 'dirt';
        this.audio.playFootstep(surf, sprinting);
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

    // Hideous Destructor Bleeding Trauma Tick (gently drains HP until bandaged with [H]!)
    if (this.director.bleedRate > 0) {
      const floorHp = isInSafeTown(this.player.pos.x, this.player.pos.z) ? 15 : 1;
      this.director.hp = Math.max(floorHp, this.director.hp - this.director.bleedRate * dt * 0.55);
      this.director.bleedRate = Math.max(0, this.director.bleedRate - dt * 0.03);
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
          if (d < 1.6) {
            this.playerProjectiles.splice(i, 1);
            this.weapons.onBoomerangCaught(this.audio);
            continue;
          }
        }
        // Boomerang physically retrieves frontier loot drops back to Corzo!
        for (let k = this.worldDrops.length - 1; k >= 0; k--) {
          const dr = this.worldDrops[k];
          if (Math.hypot(dr.wx - p.wx, dr.wz - p.wz) < 3.0) {
            this.worldDrops.splice(k, 1);
            this._collectWorldDrop(dr, 'Boomerang fetched');
          }
        }
      } else if (p.kind === 'grenade') {
        p.vy -= 18 * dt;
        const gY = this.inDungeon ? 0 : sampleWorldHeight(p.wx, p.wz);
        if (p.wy <= gY + 0.25 && p.vy < 0) { p.wy = gY + 0.25; p.vy = -p.vy * 0.45; p.vx *= 0.65; p.vz *= 0.65; }
      } else if (p.kind === 'arrow') {
        p.vy -= 9 * dt;
      }

      const prevX = p.wx, prevY = p.wy, prevZ = p.wz;
      p.wx += p.vx * dt; p.wy += p.vy * dt; p.wz += p.vz * dt;

      // Ground & solid wall impact for arrows & dark staff bolts (never fly underground or through walls!)
      let hit = false;
      if (p.kind === 'arrow' || p.kind === 'staff') {
        const gY = this.inDungeon ? 0 : sampleWorldHeight(p.wx, p.wz);
        const pCols = this.inDungeon ? this.dungeon.colliders : this.streamer.getNearbyColliders(p.wx, p.wz, 18);
        if (p.wy <= gY + 0.08 || segmentHitsSolidWall(prevX, prevY, prevZ, p.wx, p.wy, p.wz, pCols)) {
          hit = true;
          this.fxBursts.push({ tex: 'bd_spark', wx: p.wx, wy: Math.max(gY + 0.1, p.wy), wz: p.wz, size: 0.35, h: 0.35, yOffset: 0.0, t: 0, dur: 0.12, shrinkFade: true });
          this.audio.playEvent('impact.wall', { volumeMult: 0.65 });
        }
      }

      // Enemy collision check
      if (!hit) {
        for (let j = this.director.enemies.length - 1; j >= 0; j--) {
          const e = this.director.enemies[j];
          if (Math.hypot(p.wx - e.wx, p.wz - e.wz) < 1.5 && Math.abs(p.wy - (e.wy + e.h * 0.5)) < e.h * 0.6) {
            this._damageEnemy(j, p.dmg, false);
            if (p.kind === 'boomerang') p.returning = true;
            else { hit = true; break; }
          }
        }
      }

      if (hit || p.life <= 0) {
        if (p.kind === 'boomerang') this.weapons.onBoomerangCaught(this.audio);
        if (p.kind === 'grenade') this._triggerExplosion(p.wx, p.wy, p.wz, 9.0, p.dmg);
        if (p.kind === 'staff') this._triggerExplosion(p.wx, p.wy, p.wz, 4.5, 40);
        this.playerProjectiles.splice(i, 1);
      }
    }

    // 4. Active 3D Explosion, Spark, Smoke & Shell Casing FX bursts (BUG 1 FIXED: safe dur fallback + ballistic physics!)
    for (let i = this.fxBursts.length - 1; i >= 0; i--) {
      const b = this.fxBursts[i];
      const dur = Math.max(0.05, Number(b.dur ?? b.life ?? 0.45));
      b.dur = dur;
      b.t = (b.t || 0) + dt;
      if (b.vx) b.wx += b.vx * dt;
      if (b.vy || b.gravity) {
        b.vy = (b.vy || 0) - (b.gravity || 0) * dt;
        b.wy += b.vy * dt;
        if (b.gravity) {
          const floorY = this.inDungeon ? 0.08 : sampleWorldHeight(b.wx, b.wz) + 0.08;
          if (b.wy < floorY) { b.wy = floorY; b.vy = Math.abs(b.vy) * 0.35; b.vx = (b.vx || 0) * 0.6; b.vz = (b.vz || 0) * 0.6; }
        }
      }
      if (b.vz) b.wz += b.vz * dt;
      if (b.t >= dur) this.fxBursts.splice(i, 1);
    }

    // 4B. Authentic DOOM Infinite Subterranean Room Tracking, Floor Traps & Boss Exit Activation!
    if (this.inDungeon && this.dungeon) {
      this.dungeon.trackPlayerRoom(this.player.pos.x, this.player.pos.z);
      // Automatically light up DOOM Exit Switch green once Floor Guardian falls!
      if (!this.dungeon.bossDefeated && this.dungeon.spawnPoints.some((s) => s.boss) && !this.director.enemies.some((e) => e.boss)) {
        this.dungeon.bossDefeated = true;
        this._rebuildDungeonMeshes();
        this.audio.playReal('di_powerup', 0.85);
        this.hud.toast(`FLOOR ${this.dungeon.floor} GUARDIAN SLAIN! DOOM Exit Switch activated!`);
      }
      // Step DOOM Infinite floor traps (explosive / poison / slow / spikes)
      for (const tr of this.dungeon.floorTraps) {
        if (tr.disarmed) continue;
        if (tr.cooldown > 0) { tr.cooldown = Math.max(0, tr.cooldown - dt); continue; }
        if (Math.hypot(this.player.pos.x - tr.wx, this.player.pos.z - tr.wz) < tr.radius) {
          tr.cooldown = 3.2;
          tr.triggeredCount++;
          this.audio.playReal(tr.sfx || 'di_trap_blast', 0.72);
          this.director.applyPlayerDamage(tr.dmg || 12, tr.wx, tr.wz, tr.kind === 'explosive' ? 'explosion' : 'occult', this.audio);
          if (tr.kind === 'explosive') {
            this.fxBursts.push({ tex: 'di_expl_burst', wx: tr.wx, wy: 0.4, wz: tr.wz, size: 3.1, t: 0, dur: 0.48 });
          }
          this.hud.toast(`Triggered ${tr.label}! (-${tr.dmg} HP)`);
        }
      }
    }

    // 5. Auto-pickup world drops if player walks right over them (<2.1m — safe for DRLA armor/boots/modpacks!)
    for (let i = this.worldDrops.length - 1; i >= 0; i--) {
      const dr = this.worldDrops[i];
      dr.bob += dt * 3;
      if (Math.hypot(dr.wx - this.player.pos.x, dr.wz - this.player.pos.z) < 2.1) {
        this.worldDrops.splice(i, 1);
        this._collectWorldDrop(dr, 'Picked up');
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
      list.push({ tex: ep.tex, wx: ep.wx, wy: ep.wy, wz: ep.wz, w: ep.w || 0.72, h: ep.h || 0.72, emissive: true });
    }
    for (const b of this.fxBursts) {
      const dur = Math.max(0.05, Number(b.dur ?? b.life ?? 0.45));
      const frac = Math.min(1, (b.t || 0) / dur);
      const frame = b.tex || (b.t < 0.22 ? 'fx_expl_1' : 'fx_expl_2');
      const baseW = b.size ?? b.w ?? 2.4;
      const baseH = b.h ?? baseW;
      const scaleMod = b.growFade
        ? (0.75 + frac * 0.65) * (1 - frac * 0.52)
        : (b.shrinkFade ? (1 - frac * 0.65) : 1.0);
      const szW = Math.min(3.8, Math.max(0.05, baseW * scaleMod));
      const szH = Math.min(3.8, Math.max(0.05, baseH * scaleMod));
      const yOff = b.yOffset !== undefined ? b.yOffset : 0.35;
      // Soft smoke alpha fade driven smoothly by vTint brightness in SPRITE_FS uAlphaMode==1!
      const smokeFade = frame === 'smoke_puff' ? Math.max(0.06, 1.0 - frac * 0.92) : null;
      list.push({
        tex: frame,
        wx: b.wx,
        wy: Math.max(0.05, b.wy - yOff),
        wz: b.wz,
        w: szW,
        h: szH,
        tint: smokeFade !== null ? [smokeFade, smokeFade * 0.96, smokeFade * 0.90] : undefined,
        emissive: b.emissive !== undefined ? !!b.emissive : true,
      });
    }
    for (const dr of this.worldDrops) {
      const isBag = dr.tex === 'gold_bag';
      const isDrla = String(dr.itemId || '').startsWith('mod_') || String(dr.itemId || '').startsWith('armor:') || String(dr.itemId || '').startsWith('boots:');
      const pulse = isDrla ? (1.05 + Math.sin((dr.bob || 0) * 1.8) * 0.22) : 1.0;
      const baseTint = dr.tint || (isDrla ? [1.28, 1.15, 1.42] : null);
      list.push({
        tex: dr.tex,
        wx: dr.wx,
        wy: dr.wy + Math.sin(dr.bob) * (isDrla ? 0.10 : 0.06),
        wz: dr.wz,
        w: isBag ? 0.68 : isDrla ? 0.88 : 0.80,
        h: isBag ? 0.76 : isDrla ? 0.88 : 0.76,
        tint: baseTint ? [baseTint[0] * pulse, baseTint[1] * pulse, baseTint[2] * pulse] : undefined,
        emissive: isDrla,
      });
    }
    // Readable Lore Document Satchels & Guns of Eschaton Duel Challengers in the continuous open world
    if (!this.inDungeon) {
      for (const doc of LORE_DOCUMENTS) {
        if ((doc.wx - this.player.pos.x) ** 2 + (doc.wz - this.player.pos.z) ** 2 > 90 * 90) continue;
        const wy = sampleWorldHeight(doc.wx, doc.wz);
        list.push({ tex: 'loot_satchel', wx: doc.wx, wy: wy + 0.02, wz: doc.wz, w: 0.72, h: 0.68, tint: [1.18, 1.05, 0.72] });
      }
      for (const ch of DUEL_CHALLENGERS) {
        // Hide static NPC cleanly whenever he is fighting live, in staredown, or defeated (ZERO twin clone!)
        if (this.duel.isChallengerHidden(ch.id, this.director.enemies)) continue;
        if ((ch.wx - this.player.pos.x) ** 2 + (ch.wz - this.player.pos.z) ** 2 > 110 * 110) continue;
        const wy = sampleWorldHeight(ch.wx, ch.wz);
        // Natural neutral tint so the duelist shades cleanly with dusk/moonlight (NO nighttime over-glow!)
        list.push({ tex: `${ch.enemyKind}_w1`, wx: ch.wx, wy, wz: ch.wz, w: 1.68, h: 2.24, tint: [1.0, 0.96, 0.90] });
      }
    }
    // Authentic HND Shrinking Gold Quickdraw Lock Reticle (`hnd_qd_target` / TRGTA0!) over marked foes
    if (this.weapons.quickdrawActive || (this.weapons.quickdrawBurstQueue && this.weapons.quickdrawBurstQueue.length > 0)) {
      for (const e of this.director.enemies) {
        if (!e.lockedTarget) continue;
        const shrink = Math.max(0.75, 1.55 - (e.lockAge || 0) * 1.4);
        list.push({
          tex: 'hnd_qd_target',
          wx: e.wx, wy: e.wy + e.h * 0.42, wz: e.wz,
          w: shrink, h: shrink, emissive: true,
        });
      }
    }
    return list;
  }

  _scanNearestInteractable() {
    const sources = this.inDungeon ? this.dungeon.interactables : (() => {
      const arr = [];
      for (const ch of this.streamer.chunks.values()) for (const it of ch.interactables) arr.push(it);
      // Include animated friendly town NPCs dynamically at their live patrol coordinates!
      for (const n of this.friendlyNpcs.values()) {
        if (n.state === 'dead') continue;
        arr.push({
          id: n.id, kind: 'npc', npcId: n.npcId,
          label: `Talk to ${n.name} (${n.locName}) [Dialogue / Barter]`,
          wx: n.wx, wy: n.wy + 1.2, wz: n.wz, radius: 4.0,
        });
      }
      // Readable Frontier Lore Documents placed physically in the world
      for (const doc of LORE_DOCUMENTS) {
        const wy = sampleWorldHeight(doc.wx, doc.wz);
        arr.push({
          id: doc.id, kind: 'lore_doc', docId: doc.id,
          label: `Read: ${doc.title} (${doc.category})`,
          wx: doc.wx, wy: wy + 0.8, wz: doc.wz, radius: 4.2,
        });
      }
      // Guns of Eschaton Western Duel Challengers (hidden if already fighting or defeated!)
      for (const ch of DUEL_CHALLENGERS) {
        if (this.duel.isChallengerHidden(ch.id, this.director.enemies)) continue;
        const wy = sampleWorldHeight(ch.wx, ch.wz);
        arr.push({
          id: ch.id, kind: 'duel_challenger', challengerId: ch.id,
          label: `Challenge ${ch.name} (${ch.title}) to a Western Duel`,
          wx: ch.wx, wy: wy + 1.4, wz: ch.wz, radius: 9.5,
        });
      }
      return arr;
    })();
    let best = null, bestD = 999;
    for (const it of sources) {
      const d = Math.hypot(it.wx - this.player.pos.x, it.wz - this.player.pos.z);
      if (d <= (it.radius || 3.5) && d < bestD) { bestD = d; best = it; }
    }
    this.nearestInteract = best;
  }

  openLoreDocument(docId) {
    const res = this.lore.readDocument(docId);
    if (!res) return null;
    const modal = document.getElementById('lore-modal');
    if (modal) {
      modal.innerHTML = `
        <div class="lore-sheet">
          <div class="lore-cat">${res.doc.category} · ${res.doc.locationName}</div>
          <h2 class="lore-title">${res.doc.title}</h2>
          <div class="lore-meta">By ${res.doc.author} · Frontier Journal (${res.discoveredCount}/${res.totalCount} discovered)</div>
          <div class="lore-body">${res.doc.body.map((p) => `<p>${p}</p>`).join('')}</div>
          <div style="text-align:right;margin-top:14px;">
            <button class="ww-btn secondary" id="btn-close-lore">Close &amp; Record in Journal [Esc]</button>
          </div>
        </div>
      `;
      modal.classList.remove('hidden');
      document.getElementById('btn-close-lore')?.addEventListener('click', () => this.closeLoreDocument());
    }
    this.audio.playEvent('loot.pickup', { volume: 0.6 });
    this.hud.toast(res.isNew ? `Recorded in Journal: ${res.doc.title} (${res.discoveredCount}/${res.totalCount})` : `Re-reading: ${res.doc.title}`);
    return res;
  }

  closeLoreDocument() {
    this.lore.closeDocument();
    document.getElementById('lore-modal')?.classList.add('hidden');
  }

  startWesternDuel(challengerId) {
    const act = this.duel.startDuel(
      challengerId,
      (kind, ox, oz, elite) => window.__WEIRD_WEST__.spawnEnemyKind(kind, ox, oz, elite),
      this.player.pos,
      this.audio,
      (m) => this.hud.toast(m),
    );
    if (act) {
      // Ready the drifter's iron cleanly & step back to proper 11-pace High Noon standoff facing HIM!
      this.weapons.cooldown = 0;
      this.weapons.animState = 'idle';
      if (typeof act.playerTargetX === 'number' && typeof act.playerTargetZ === 'number') {
        this.player.pos.x = act.playerTargetX;
        this.player.pos.z = act.playerTargetZ;
        this.player.pos.y = sampleWorldHeight(this.player.pos.x, this.player.pos.z);
      }
      const dx = act.ox - this.player.pos.x;
      const dz = act.oz - this.player.pos.z;
      this.player.yaw = Math.atan2(dx, -dz);
      this.player.pitch = -0.02;
      this._updateDuelBanner();
    }
    return act;
  }

  _updateDuelBanner() {
    const el = document.getElementById('duel-banner');
    if (!el) return;
    const st = this.duel.getHudState();
    if (!st || st.phase === 'resolved') {
      el.classList.add('hidden');
      el.classList.remove('draw-now');
      return;
    }
    el.classList.remove('hidden');
    if (st.phase === 'draw_window') {
      el.classList.add('draw-now');
      el.innerHTML = `<div class="duel-kicker">GUNS OF ESCHATON DUEL · ${st.name}</div><div class="duel-status">★ DRAW!! FIRE NOW! ★</div>`;
    } else {
      el.classList.remove('draw-now');
      const hint = st.bluffShown ? 'FINGERS TWITCHING... HOLD STEADY!' : 'HANDS OFF THE TRIGGER — WAIT FOR THE BELL...';
      el.innerHTML = `<div class="duel-kicker">HIGH NOON DUEL · ${st.name} (${st.title})</div><div class="duel-status">${hint}</div>`;
    }
  }

  // Diagnostic & Automated 24-Point Gameplay Proof Bridge
  _exposeDiagnostics() {
    window.__FRONTIER_QA__ = {
      enable: (on = true) => this.qa.enable(on),
      disable: () => this.qa.disable(),
      isEnabled: () => this.qa.enabled,
      setToggle: (name, val) => this.qa.setToggle(name, val),
      setAllToggles: (val) => this.qa.setAllToggles(val),
      getToggles: () => ({ ...this.qa.toggles }),
      runAllValidators: () => this.qa.runAllValidators(),
      inspectCrosshair: () => this.qa.inspectCrosshair(),
      injectDefect: (spec) => this.qa.injectDefect(spec),
      clearInjectedDefects: () => this.qa.clearInjectedDefects(),
      getLastReport: () => this.qa.lastReport,
      teleport: (x, z, yaw = 0, pitch = -0.03) => {
        window.__WEIRD_WEST__.moveTo(x, z, yaw);
        this.player.pitch = pitch;
      },
      setTime: (hour24) => window.__WEIRD_WEST__.setClock(hour24),
      setWeather: (id) => {
        const idx = WEATHER_MODES.findIndex((w) => w.id === id);
        if (idx >= 0) this.weatherIdx = idx;
        return this.weatherManager.setWeather(id);
      },
      enterDungeon: (locId, floor = 1) => this._enterDungeon(locId, null, floor),
      exitDungeon: () => this._exitDungeon(),
    };

    window.__WEIRD_WEST__ = {
      _app: this,
      startGame: () => document.getElementById('btn-new-game')?.click(),
      getState: () => ({
        ready: this.ready,
        running: this.running,
        seed: getWorldSeed(),
        pos: { ...this.player.pos },
        yaw: this.player.yaw,
        region: getWorldRegionName(this.player.pos.x, this.player.pos.z),
        biome: sampleBiome(this.player.pos.x, this.player.pos.z).id,
        clock: this._formatClock(),
        minuteOfDay: this.minuteOfDay,
        inDungeon: this.inDungeon,
        dungeonArchetype: this.dungeon?.dungeonType || null,
        dungeonSize: this.dungeon?.sizeClass || null,
        fps: Math.round(this.fpsEma),
        drawCalls: this.renderer.stats.drawCalls,
        loadedTextures: this.renderer.textures.size,
        missingAssets: Array.from(this.renderer.missingAssets),
        failedAssetLoads: [...this.renderer.failedAssetLoads],
        loadedHndFrames: this.weapons.images.size,
        loadedAudioClips: this.audio.stats.loadedRealClips,
        musicStatus: this.musicDirector.getStatus(),
        activeWeapon: this.weapons.getWeaponDef().name,
        weaponState: this.weapons.state,
        dualState: { left: { ...this.weapons.dualLeft }, right: { ...this.weapons.dualRight } },
        cylinder: [...this.weapons.cylinder],
        enemiesCount: this.director.enemies.length,
        enemyTypesPresent: [...new Set(this.director.enemies.map((e) => e.kind))],
        friendlyNpcs: Array.from(this.friendlyNpcs.values()).map((n) => ({
          id: n.id, name: n.name, state: n.state, tex: n.tex, wx: Math.round(n.wx * 10) / 10, wz: Math.round(n.wz * 10) / 10,
        })),
        corpsesCount: this.director.corpses.length,
        corpsesCleaned: this.director.metrics.corpsesCleaned,
        corpsesDisappearedAfterDeath: this.director.metrics.corpsesDisappearedAfterDeath || 0,
        corpseConfig: { ...this.director.corpseConfig },
        duelState: this.duel.getHudState(),
        loreDiscovered: Array.from(this.lore.discoveredIds),
        loreTotal: LORE_DOCUMENTS.length,
        qaEnabled: this.qa.enabled,
        wildlifeCount: this.wildlife.animals.size,
        wildlifeMetrics: { ...this.wildlife.metrics },
        wildlifeList: this.wildlife.getActiveList().map((a) => ({
          id: a.id, kind: a.kind, category: a.category, state: a.state, tex: a.tex,
          w: a.w, h: a.h, wx: Math.round(a.wx * 10) / 10, wy: Math.round(a.wy * 10) / 10, wz: Math.round(a.wz * 10) / 10,
          statesSeen: [...a.historyStates],
        })),
        navDebug: {
          wallBlocks: this.director.navDebug?.wallBlocks || 0,
          losBlocks: this.director.navDebug?.losBlocks || 0,
          projWallHits: this.director.navDebug?.projWallHits || 0,
          activePaths: (this.director.navDebug?.paths || []).length,
        },
        showNavDebug: this.showNavDebug,
        damageIndicators: this.director.damageIndicators.map((d) => ({ ...d })),
        attackAudioLog: this.director.attackAudioLog.slice(-20),
        attacksExecuted: { ...(this.director.metrics.attacksExecuted || {}) },
        archetypesDefined: Object.keys(ARCHETYPE_DEFS),
        attacksDefined: Object.keys(ATTACK_DEFS),
        trapsCount: (this.director.traps || []).length,
        dungeonReachable: this.dungeon?.reachabilityVerified ?? null,
        dungeonRoomCategories: this.dungeon?.roomCategoriesUsed ?? null,
        dungeonFloor: this.dungeon?.floor ?? null,
        dungeonSummary: this.dungeon ? this.dungeon.getHudSummary(this.director.enemies.length) : null,
        dungeonRoomsCount: this.dungeon?.rooms?.length ?? 0,
        dungeonInteractables: this.dungeon ? this.dungeon.interactables.map((it) => ({ id: it.id, kind: it.kind, wx: it.wx, wz: it.wz })) : [],
        worldDrops: this.worldDrops.map((d) => ({ tex: d.tex, itemId: d.itemId, wx: d.wx, wz: d.wz })),
        weaponLight: this.renderer.lastWeaponLight ? [...this.renderer.lastWeaponLight] : null,
        nightSpawns: this.director.metrics.nightSpawns,
        totalDynamicSpawns: this.director.metrics.totalDynamicSpawns,
        dangerRating: Math.round(this.director.metrics.dangerRating * 100) / 100,
        lastSpawnReason: this.director.metrics.lastSpawnReason,
        fallingTreesCount: this.fallingTrees.length,
        worldDropsCount: this.worldDrops.length,
        treesFelled: this.stateStore.stats.treesFelled || 0,
        saplingsPlanted: this.stateStore.stats.saplingsPlanted || 0,
        structuresBuilt: this.stateStore.stats.structuresBuilt || 0,
        oresMined: this.stateStore.stats.oresMined || 0,
        foesDefeated: this.stateStore.stats.foesDefeated,
        parriesLanded: this.stateStore.stats.parriesLanded || 0,
        gold: this.director.gold,
        soulShards: this.director.soulShards,
        curseRank: this.director.curseRank,
        hp: Math.round(this.director.hp),
        hunger: Math.round(this.director.hunger),
        timberCount: this.inventory.countAll('timber'),
        woodCount: this.inventory.countAll('timber'),
        silverOreCount: this.inventory.countAll('silver_ore'),
        discoveredCount: this.stateStore.discovered.size,
        prefabsCount: getWorldPrefabInstances().length,
        activeTab: this.hud.activeTab,
        dialogueState: this.hud.activeDialogue ? { ...this.hud.activeDialogue } : null,
        buildMode: { active: this.buildMode.active, bp: BUILD_STRUCTURES[this.buildMode.bpIdx]?.id, valid: this.buildMode.valid, reason: this.buildMode.reason, rotY: this.buildMode.rotY },
        hatActive: !!this.activeHat,
        quickdrawActive: this.weapons.quickdrawActive,
        slideTimer: this.weapons.slideTimer,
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
        this._syncAndUpdateFriendlyNpcs(0.05);
        this.director.syncSpawnsFromChunks(this.streamer.chunks, this.player.pos, this.stateStore, false, null);
      },
      setClock: (hour24) => {
        this.minuteOfDay = ((hour24 * 60) % 1440 + 1440) % 1440;
      },
      advanceHours: (hrs) => {
        this.totalWorldHours += hrs;
        this.minuteOfDay = (this.minuteOfDay + hrs * 60) % 1440;
        const g = this.stateStore.advanceSaplings(this.totalWorldHours);
        if (g.grewAny) for (const ck of g.grownChunks) this.streamer.rebuildChunk(ck);
        return g.grewAny;
      },
      stepSimulation: (seconds, stepDt = 0.25) => {
        const steps = Math.max(1, Math.round(seconds / stepDt));
        for (let i = 0; i < steps; i++) this._stepWorldSimulation(stepDt);
        return {
          enemiesCount: this.director.enemies.length,
          nightSpawns: this.director.metrics.nightSpawns,
          corpsesCount: this.director.corpses.length,
          corpsesCleaned: this.director.metrics.corpsesCleaned,
          dangerRating: this.director.metrics.dangerRating,
        };
      },
      spawnTestProjectile: () => {
        const dir = this._getAimDir();
        this.director.enemyProjectiles.push({
          tex: 'fx_flame',
          wx: this.player.pos.x + dir.x * 5.0,
          wy: this.player.pos.y + 1.5,
          wz: this.player.pos.z + dir.z * 5.0,
          vx: -dir.x * 16, vy: 0, vz: -dir.z * 16,
          dmg: 14, life: 3.0, reflected: false,
        });
      },
      spawnTestCorpse: (dist = 12, behind = true, isProtected = false) => {
        const dir = this._getAimDir();
        const mult = behind ? -dist : dist;
        const wx = this.player.pos.x + dir.x * mult;
        const wz = this.player.pos.z + dir.z * mult;
        this.director.corpses.push({
          id: `test_corpse_${Date.now()}_${Math.random()}`,
          tex: 'fist_bandito_dead', wx, wy: sampleWorldHeight(wx, wz), wz,
          w: 1.75, h: 0.95, protected: isProtected, hasUnlootedDrop: false,
          cleanTimer: 32, graceRetries: 3, name: 'Test Outlaw',
        });
      },
      toggleNavDebug: (on) => {
        this.showNavDebug = on !== undefined ? !!on : !this.showNavDebug;
        return this.showNavDebug;
      },
      triggerTestDamage: (srcX, srcZ, amount = 12, kind = 'gunfire') => {
        this.director.applyPlayerDamage(amount, srcX, srcZ, kind, this.audio);
        return this.director.damageIndicators.slice(-1)[0];
      },
      spawnEnemyKind: (kind, wx, wz, elite = false) => {
        const spec = ENEMY_TYPES[kind] || null;
        const sp = { id: `test_${kind}_${Date.now()}_${Math.floor(Math.random() * 999)}`, wx, wy: sampleWorldHeight(wx, wz), wz, kind, tier: elite ? 'rare' : 'normal' };
        const baseHp = spec ? spec.hp : (kind === 'fist_rattler' ? 26 : 85);
        this.director.enemies.push(this.director._enrichEnemyArchetype({
          id: sp.id, spawnId: sp.id, chunkKey: 'test', kind,
          name: spec ? spec.name : kind, source: spec ? spec.source : 'Test', tex: `${kind}_w1`,
          wx, wy: this.inDungeon ? 0 : sampleWorldHeight(wx, wz), wz,
          w: spec ? spec.w : (kind === 'fist_rattler' ? 0.72 : 1.8),
          h: spec ? spec.h : (kind === 'fist_rattler' ? 0.56 : 2.35),
          hp: baseHp, maxHp: baseHp,
          speed: spec ? spec.speed : 4.8, dmg: spec ? spec.dmg : 8,
          range: spec ? spec.range : (kind === 'fist_rattler' ? 2.35 : 26),
          gold: spec ? spec.gold : 12,
          ranged: spec ? spec.ranged : (kind !== 'fist_rattler' && kind !== 'r667_ghoul'),
          occult: spec ? !!spec.occult : false, wildlife: spec ? !!spec.wildlife : false,
          boss: spec ? !!spec.boss : false,
          faction: spec ? spec.faction : 'syndicate', loot: spec ? spec.loot : 'ammo_lead',
          tier: spec?.boss ? 'legendary' : (elite ? 'rare' : 'normal'), elite: elite || !!spec?.boss,
          atkTimer: 0.2, atkPoseTimer: 0, animTime: 0, hurtFlash: 0, alerted: true,
        }, elite, spec?.boss ? 'legendary' : 'normal'));
        return this.director.enemies[this.director.enemies.length - 1];
      },
      testPathAndLOS: (ax, az, bx, bz, radius = 0.65) => {
        const cols = this.inDungeon ? (this.dungeon?.colliders || []) : this.streamer.getNearbyColliders((ax + bx) * 0.5, (az + bz) * 0.5, 48);
        const los = hasLineOfSight(ax, az, bx, bz, cols, 1.5);
        const pathRes = findPathAStar(ax, az, bx, bz, radius, cols, { cellSize: 2.0, maxExpansions: 260 });
        return { los, ok: pathRes.ok, direct: !!pathRes.direct, pathLen: pathRes.path.length, collidersChecked: cols.length };
      },
      sampleBiomeGrid: (step = 40) => {
        const counts = {};
        for (let x = -400; x <= 400; x += step) {
          for (let z = -400; z <= 400; z += step) {
            const b = sampleBiome(x, z).id;
            counts[b] = (counts[b] || 0) + 1;
          }
        }
        return counts;
      },
      validateSeeds: (seeds = [1879, 1880, 1881, 1882, 1883, 1884, 1885, 1886, 1887, 1888]) => {
        const orig = getWorldSeed();
        const results = [];
        for (const s of seeds) {
          setWorldSeed(s);
          clearPrefabCache();
          results.push(validateWorldSeed(s));
        }
        setWorldSeed(orig);
        clearPrefabCache();
        return results;
      },
      enterBuildMode: (bpId) => {
        const idx = typeof bpId === 'number' ? bpId : BUILD_STRUCTURES.findIndex((b) => b.id === bpId);
        this._enterBuildMode(idx >= 0 ? idx : 0);
      },
      rotateBlueprint: (rad = Math.PI / 4) => this.rotateBlueprint(rad),
      confirmBuild: () => this.confirmBuildPlacement(),
      exitBuildMode: () => this._exitBuildMode(),
      dismantleNearest: () => { this._scanNearestInteractable(); return this.dismantleNearestStructure(); },
      selectWeapon: (slot, ignoreOwnership = false) => this.weapons.selectSlot(slot, this.audio, ignoreOwnership ? null : this.inventory),
      fireWeapon: (alt = false) => this._fireCurrentWeapon(alt),
      triggerWhipMelee: () => { this.weapons.releaseWhipKey(); return this._triggerWhipQuickMelee(); },
      getOwnedWeapons: () => this.inventory.getOwnedFirearms(),
      grantWeapon: (itemId) => { this.inventory.add(itemId, 1); return this.inventory.getOwnedFirearms(); },
      getAudioState: () => this.audio.getDebugSnapshot(),
      playAudioEvent: (eventId, opts = {}) => this.audio.playEvent(eventId, opts),
      getEquipmentState: () => ({
        armor: this.equipment.equippedArmorId,
        boots: this.equipment.equippedBootsId,
        setBonus: this.equipment.getActiveSetBonus(),
        abilityCooldown: this.equipment.abilityCooldown,
        moddedWeapons: this.equipment.weaponMods,
        assemblies: Object.fromEntries(
          Object.entries(this.equipment.weaponMods || {})
            .filter(([, v]) => v && v.assemblyId)
            .map(([k, v]) => [k, v.assemblyId]),
        ),
      }),
      equipArmor: (id) => { this.equipment.unlockArmor(id); return this.equipment.equipArmor(id); },
      equipBoots: (id) => { this.equipment.unlockBoots(id); return this.equipment.equipBoots(id); },
      applyModpack: (wepId, modId) => this.equipment.applyModpackToWeapon(wepId, modId, this.inventory),
      activateArmorAbility: () => this.equipment.triggerArmorAbility(this.director, this.audio),
      getOmenState: () => ({
        active: this.omens.activeOmens,
        mods: this.omens.getEffectiveModifiers(),
        deckSize: OMEN_DECK.length,
      }),
      rollOmens: (biomeId = 'desert_mesa') => this.omens.generateAltarChoices('test_shrine', biomeId),
      activateOmen: (id) => ({ ok: this.omens.activateOmen(id) }),
      getWeatherState: () => this.weatherManager.getSnapshot(),
      setWeather: (id) => this.weatherManager.setWeather(id),
      getProceduralPois: (cx, cz) => getProceduralPoisForChunk(cx, cz, CHUNK_SIZE),
      getRegionalSeedInfo: (cx, cz) => getRegionalSeedInfo(cx, cz, CHUNK_SIZE),
      enterObsidianDungeon: (seed = 424242, mode = 'shape_grammar') => this._enterObsidianDungeon(seed, mode),
      testObsidianLayout: (seed = 424242, mode = 'shape_grammar') => generateObsidianGrammarLayout(seed, 'mine_tunnel', { mode }),
      spawnUnblockableAoE: () => {
        const dir = this._getAimDir();
        this.director.enemyProjectiles.push({
          tex: 'fx_expl_1',
          wx: this.player.pos.x + dir.x * 4.2,
          wy: this.player.pos.y + 1.5,
          wz: this.player.pos.z + dir.z * 4.2,
          vx: -dir.x * 12, vy: 0, vz: -dir.z * 12,
          dmg: 22, life: 3.0, reflected: false,
          unblockable: true, isAoE: true, reflectable: false,
        });
      },
      spawnParryableMeleeWindup: () => {
        const dir = this._getAimDir();
        const wx = this.player.pos.x + dir.x * 3.0;
        const wz = this.player.pos.z + dir.z * 3.0;
        const foe = window.__WEIRD_WEST__.spawnEnemyKind('fist_bandito', wx, wz, false);
        foe.windup = { def: ATTACK_DEFS.claw_swipe, timer: 0.25, maxTimer: 0.44 };
        foe.telegraphFlash = 1.0;
        return foe;
      },
      reloadWeapon: () => this.weapons.reload(this.inventory, this.audio, (m) => this.hud.toast(m)),
      throwHat: () => this._handleHatThrow(),
      toggleQuickdraw: () => this.weapons.toggleQuickdraw(this.audio, (m) => this.hud.toast(m)),
      startSlide: () => this.weapons.startCombatSlide(Math.sin(this.player.yaw), -Math.cos(this.player.yaw), this.audio),
      openTab: (tab) => this.hud.openTab(tab),
      openBountyBoard: () => this.hud.openBountyBoard(),
      acceptBounty: (id) => {
        const res = this.director.acceptBounty(id, this.player.pos);
        if (this.hud.activeTab === 'bounties') this.hud.refreshLedger();
        return res;
      },
      claimBounty: (id) => {
        const res = this.director.claimBounty(id, this.inventory, this.rpg);
        if (this.hud.activeTab === 'bounties') this.hud.refreshLedger();
        return res;
      },
      listEnterableBuildings: () => {
        const out = [];
        for (const ch of this.streamer.chunks.values()) {
          for (const s of (ch.structures || [])) {
            if (s.enterable) out.push({ id: s.id, name: s.name, role: s.role, cx: (s.x0 + s.x1) * 0.5, cz: (s.z0 + s.z1) * 0.5, groundY: s.groundY, doorway: s.doorway });
          }
        }
        return out;
      },
      closeLedger: () => this.hud.closeLedger(),
      openMindMap: () => this.hud.openTab('mindmap'),
      openDialogue: (npcId) => this.hud.openDialogue(npcId),
      craftRecipe: (id) => this.craftRecipe(id),
      buildStructure: (id, immediate = true) => this.buildStructure(id, immediate),
      enterDungeon: (locId, floor = 1) => this._enterDungeon(locId, null, floor),
      exitDungeon: () => this._exitDungeon(),
      triggerInteract: () => { this._scanNearestInteractable(); this._handleInteract(); },
      moveInDungeon: (x, z, yaw = 0) => {
        if (!this.inDungeon) return;
        this.player.pos.x = x; this.player.pos.y = 0; this.player.pos.z = z;
        this.player.yaw = yaw; this.player.pitch = -0.04;
        this._scanNearestInteractable();
      },
      spawnFxBurst: (tex = 'fx_expl_1', dist = 5.0) => {
        const dir = this._getAimDir();
        const wx = this.player.pos.x + dir.x * dist;
        const wz = this.player.pos.z + dir.z * dist;
        const wy = (this.inDungeon ? 0 : sampleWorldHeight(wx, wz)) + 1.0;
        this.fxBursts.push({ tex, wx, wy, wz, size: 3.0, t: 0, dur: 2.5 });
      },
      startDuel: (challengerId = 'duel_reyes') => this.startWesternDuel(challengerId),
      stepDuel: (seconds, stepDt = 0.1) => {
        const steps = Math.max(1, Math.round(seconds / stepDt));
        for (let i = 0; i < steps; i++) this.duel.update(stepDt, this.audio, (m) => this.hud.toast(m));
        this._updateDuelBanner();
        return this.duel.getHudState();
      },
      openLore: (docId = 'doc_dustwater_charter') => this.openLoreDocument(docId),
      closeLore: () => this.closeLoreDocument(),
      setCorpseRetention: (sec, maxCap = 16) => {
        this.director.corpseConfig.retentionSeconds = sec;
        this.director.corpseConfig.maxActiveCorpses = maxCap;
        return { ...this.director.corpseConfig };
      },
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
