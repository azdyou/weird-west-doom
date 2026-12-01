// ============================================================================
// THE WEIRD WEST — Unified Western HUD, Real HND Multi-Frame Weapon Renderer,
// Guns of Eschaton Cylinder Wheel, Quickdraw Overlay, Survivalism Harvest Meter,
// Deus Ex + New Vegas Inventory/Stash/Crafting/Atlas/Quests/Dialogue Ledger.
// ============================================================================

import { BIOMES, FRONTIER_LOCATIONS, ROAD_PATHS, RAILROAD_PATH, RIVER_PATH, WORLD_HALF } from '../world/worldConfig.js';
import { getWorldPrefabInstances } from '../world/locationPrefabs.js';
import { WEAPON_MODS, OCCULT_ARTIFACTS, FRONTIER_BOUNTIES } from '../gameplay/doomInfiniteDirector.js';
import { UNIFIED_WEAPONS, AMMO_TYPES } from '../gameplay/hndWeapons.js';
import { ITEM_DEFS } from '../gameplay/unifiedInventory.js';
import { FACTIONS, CRAFTING_RECIPES, BUILD_STRUCTURES, BARTER_STOCK, NPC_DIALOGUES } from '../gameplay/rpgSystems.js';
import { OMEN_DECK } from '../gameplay/corruptionOmens.js';
import { ARMOR_CATALOG, BOOTS_CATALOG, MODPACK_DEFS, WEAPON_ASSEMBLIES, RARITY_IDENTITY } from '../gameplay/equipmentAndMods.js';
import { MIND_ACTS } from '../gameplay/mindMap.js';

// MAPMO-Style Liquid-Filling Silhouette Need Icon (FNV MAPMO v6.4 inspired — NO bar clutter!)
function renderMapmoNeedSvg(uid, kind, pct, invertWarn = false) {
  const p = Math.max(0, Math.min(100, Math.round(pct)));
  // For Stamina & Hunger: high % = good/gold-green, low % = amber/crimson.
  // For Omen/Pressure (invertWarn): low % = calm, high % = amber/crimson!
  const stress = invertWarn ? p : (100 - p);
  const fillCol = stress >= 70 ? '#e3493b' : stress >= 40 ? '#e69d3b' : (kind === 'hunger' ? '#85c458' : kind === 'stamina' ? '#f0c454' : '#b26ae6');
  const cls = stress >= 70 ? 'crit' : stress >= 40 ? 'warn' : 'calm';
  // Bottom-to-top liquid fill gradient stop
  const paths = {
    stamina: 'M13 2L4 13h6l-1 9 9-11h-6l1-9z',
    hunger:  'M7 2v7a2 2 0 0 1-2 2v11h2V11a2 2 0 0 1-2-2V2h2zm3 0v7a1 1 0 0 0 2 0V2h-2zm6 0c-1.8 0-3 2.2-3 5.5 0 2.1.7 3.7 2 4.3V22h2V2h-1z',
    omen:    'M15.5 3.2A8.5 8.5 0 1 0 20.8 15 6.8 6.8 0 0 1 15.5 3.2z',
  };
  const d = paths[kind] || paths.stamina;
  const title = kind === 'stamina' ? `Stamina ${p}%` : kind === 'hunger' ? `Hunger ${p}%` : `Omen ${p}%`;
  return `
    <div class="mapmo-need ${cls}" title="${title}">
      <svg class="mapmo-svg" viewBox="0 0 24 24" aria-label="${title}">
        <defs>
          <linearGradient id="mp_${uid}" x1="0" y1="1" x2="0" y2="0">
            <stop offset="${p}%" stop-color="${fillCol}"/>
            <stop offset="${p}%" stop-color="rgba(34,22,13,0.88)"/>
          </linearGradient>
        </defs>
        <path d="${d}" fill="url(#mp_${uid})" stroke="#d9b26a" stroke-width="1.25" stroke-linejoin="round"/>
      </svg>
      <span class="mapmo-pct">${p}%</span>
    </div>`;
}

const UI_ICO = '/openworld/assets/ui_art/icons';
const UI_FRM = '/openworld/assets/ui_art/frames';
const UI_TEX = '/openworld/assets/ui_art/textures';

function weaponIconSvg(id) {
  const map = {
    revolver: `${UI_ICO}/wep_revolver.svg`,
    winchester: `${UI_ICO}/wep_winchester.svg`,
    coachgun: `${UI_ICO}/wep_coachgun.svg`,
    smgs: `${UI_ICO}/wep_smgs.svg`,
    boomerang: `${UI_ICO}/wep_boomerang.svg`,
    bow: `${UI_ICO}/wep_bow.svg`,
    axe: `${UI_ICO}/wep_axe.svg`,
    pickaxe: `${UI_ICO}/wep_pickaxe.svg`,
    grenade: `${UI_ICO}/ammo_grenade.svg`,
    staff: `${UI_ICO}/wep_staff.svg`,
    basilissa: `${UI_ICO}/wep_mask.svg`,
    whip: `${UI_ICO}/wep_whip.svg`,
  };
  return map[id] || `${UI_ICO}/wep_revolver.svg`;
}

function ammoIconSvg(def) {
  const key = def?.ammoItem || def?.ammoIcon || '';
  if (key.includes('shell') || key.includes('shl')) return `${UI_ICO}/ammo_shell.svg`;
  if (key.includes('smg')) return `${UI_ICO}/ammo_smg.svg`;
  if (key.includes('arrow') || key.includes('aro')) return `${UI_ICO}/ammo_arrow.svg`;
  if (key.includes('grenade') || key.includes('grn')) return `${UI_ICO}/ammo_grenade.svg`;
  if (key.includes('fuel') || key.includes('mgc') || def?.id === 'staff' || def?.id === 'basilissa') return `${UI_ICO}/ammo_occult.svg`;
  if (def?.id === 'axe') return `${UI_ICO}/wep_axe.svg`;
  if (def?.id === 'pickaxe') return `${UI_ICO}/wep_pickaxe.svg`;
  if (def?.id === 'boomerang') return `${UI_ICO}/wep_boomerang.svg`;
  return `${UI_ICO}/ammo_revolver.svg`;
}

function mindNodeIconSvg(node) {
  const id = String(node?.id || '').toLowerCase();
  if (id.includes('burt') || id.includes('bounty') || id.includes('fort')) return `${UI_ICO}/nav_bounty.svg`;
  if (id.includes('mine') || id.includes('silver') || id.includes('ore')) return `${UI_ICO}/map_mine.svg`;
  if (id.includes('cult') || id.includes('tempio') || id.includes('omen') || id.includes('curse')) return `${UI_ICO}/stat_curse.svg`;
  if (id.includes('soul') || id.includes('sanctum') || id.includes('dungeon')) return `${UI_ICO}/map_sanctum.svg`;
  if (id.includes('gun') || id.includes('duel') || id.includes('marshal') || id.includes('sheriff')) return `${UI_ICO}/wep_revolver.svg`;
  if (id.includes('town') || id.includes('dustwater') || id.includes('saloon') || id.includes('bridge')) return `${UI_ICO}/map_town.svg`;
  return node?.state === 'urgent' ? `${UI_ICO}/map_quest.svg` : `${UI_ICO}/nav_thoughts.svg`;
}

function locKindIconKey(loc) {
  if (!loc) return 'map_town';
  if (loc.kind === 'mine' || loc.id?.includes('mine')) return 'map_mine';
  if (loc.kind === 'fort' || loc.id?.includes('fort') || loc.source?.startsWith('DBP30')) return 'map_fort';
  if (loc.kind === 'dungeon' || loc.kind === 'sanctum' || loc.id?.includes('tempio') || loc.id?.includes('altar')) return 'map_sanctum';
  return 'map_town';
}

function itemSpriteUrl(id) {
  const map = {
    wep_whip: `${UI_ICO}/wep_whip.svg`,
    wep_revolver: `${UI_ICO}/wep_revolver.svg`,
    wep_winchester: `${UI_ICO}/wep_winchester.svg`,
    wep_coachgun: `${UI_ICO}/wep_coachgun.svg`,
    wep_smgs: `${UI_ICO}/wep_smgs.svg`,
    wep_boomerang: `${UI_ICO}/wep_boomerang.svg`,
    wep_bow: `${UI_ICO}/wep_bow.svg`,
    wep_axe: `${UI_ICO}/wep_axe.svg`,
    wep_pickaxe: `${UI_ICO}/wep_pickaxe.svg`,
    wep_grenade: `${UI_ICO}/ammo_grenade.svg`,
    wep_staff: `${UI_ICO}/wep_staff.svg`,
    wep_basilissa: `${UI_ICO}/wep_mask.svg`,
    wep_drla_hells_reign: `${UI_ICO}/ammo_occult.svg`,
    relic_life_leech: `${UI_ICO}/stat_souls.svg`,
    mod_power: `${UI_ICO}/item_modpack.svg`,
    mod_bulk: `${UI_ICO}/item_modpack.svg`,
    mod_agility: `${UI_ICO}/item_modpack.svg`,
    mod_tech: `${UI_ICO}/item_modpack.svg`,
    mod_silver: `${UI_ICO}/item_modpack.svg`,
    ashes_medkit: `${UI_ICO}/item_bandage.svg`,
    bloom_doctor_bag: `${UI_ICO}/item_bandage.svg`,
    bloom_beast_fang: `${UI_ICO}/status_bleed.svg`,
    tchernobog_sigil: `${UI_ICO}/stat_curse.svg`,
    frontier_tonic: `${UI_ICO}/item_bandage.svg`,
    whiskey: `${UI_ICO}/item_elixir.svg`,
    snake_oil: `${UI_ICO}/item_elixir.svg`,
    roast_turkey: `${UI_ICO}/stat_hunger.svg`,
    carrots: `${UI_ICO}/stat_hunger.svg`,
    berry_mash: `${UI_ICO}/stat_hunger.svg`,
    raw_meat: `${UI_ICO}/stat_hunger.svg`,
    cooked_meat: `${UI_ICO}/stat_hunger.svg`,
    wild_berries: `${UI_ICO}/stat_hunger.svg`,
    herb_seeds: `${UI_ICO}/stat_hunger.svg`,
    frontier_stew: `${UI_ICO}/stat_hunger.svg`,
    timber: `${UI_ICO}/item_timber.svg`,
    stone: `${UI_ICO}/item_ore.svg`,
    iron_ore: `${UI_ICO}/item_ore.svg`,
    iron_ingot: `${UI_ICO}/item_ore.svg`,
    silver_ore: `${UI_ICO}/item_ore.svg`,
    silver_ingot: `${UI_ICO}/item_ore.svg`,
    coal: `${UI_ICO}/item_ore.svg`,
    pelt: `${UI_ICO}/item_armor_def.svg`,
    burt_badge: `${UI_ICO}/stat_armor.svg`,
    rio_deed: `${UI_ICO}/nav_journal.svg`,
    hd_ammo_355: `${UI_ICO}/ammo_revolver.svg`,
    hd_ammo_776: `${UI_ICO}/ammo_revolver.svg`,
    ammo_lead: `${UI_ICO}/ammo_revolver.svg`,
    ammo_silver: `${UI_ICO}/ammo_revolver.svg`,
    ammo_salt: `${UI_ICO}/ammo_revolver.svg`,
    ammo_shells: `${UI_ICO}/ammo_shell.svg`,
    ammo_smg: `${UI_ICO}/ammo_smg.svg`,
    ammo_arrows: `${UI_ICO}/ammo_arrow.svg`,
    ammo_grenades: `${UI_ICO}/ammo_grenade.svg`,
    ammo_fuel: `${UI_ICO}/ammo_occult.svg`,
  };
  return map[id] || `${UI_ICO}/nav_satchel.svg`;
}

function npcPortraitUrl(npcId) {
  if (npcId.includes('sheriff') || npcId.includes('marshal') || npcId.includes('vance')) return '/openworld/assets/spr/fist_sheriff_w1.png';
  if (npcId.includes('saloon') || npcId.includes('mae') || npcId.includes('bartend') || npcId.includes('clara')) return '/openworld/assets/spr/siesta_npc.png';
  if (npcId.includes('preacher') || npcId.includes('father')) return '/openworld/assets/spr/r667_priest_w1.png';
  if (npcId.includes('miner') || npcId.includes('cole') || npcId.includes('prospect')) return '/openworld/assets/spr/fist_gunslinger_w1.png';
  return '/openworld/assets/spr/dbp_deputy_w1.png';
}

export class WesternHud {
  constructor(callbacks) {
    this.cb = callbacks;
    this.canvas = document.getElementById('hud-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.toastText = '';
    this.toastTimer = 0;
    this.activeTab = null; // null | 'inventory' | 'crafting' | 'map' | 'quests' | 'mindmap' | 'dialogue'
    this.invCategory = 'all';
    this.selectedInvId = null;
    this.activeDialogue = null; // { npcId, nodeId, shopMode, history }
    this.waypointId = 'corbucci_fort'; // Default trail compass marker (physical travel!)
    this.customPin = null; // Optional Mind Map compass pin { x, z, label }
    this.particles2d = []; // Wood chips, ore sparks, muzzle sparks!
    this.pauseOpen = false;

    this.ledgerEl = document.getElementById('frontier-ledger');
    this.ledgerTitleEl = document.getElementById('ledger-title-text') || document.getElementById('ledger-title');
    this.ledgerBodyEl = document.getElementById('ledger-body');
    this.promptEl = document.getElementById('interact-prompt');
    this.hudTopEl = document.getElementById('hud-region-banner');
    this.hudBountyEl = document.getElementById('hud-bounty-ribbon');
    this.hudDungeonEl = document.getElementById('hud-dungeon-status');
    this.hudVitalsEl = document.getElementById('hud-vitals');
    this.hudWeaponEl = document.getElementById('hud-weapon-plate');
    this.hudHotbarEl = document.getElementById('hud-hotbar');
    this.pauseEl = document.getElementById('pause-overlay');
    this.loadingEl = document.getElementById('loading-screen');
    // Reusable offscreen buffer for world-lit first-person weapon compositing (zero per-frame GC!)
    this._wepBuf = document.createElement('canvas');
    this._wepBuf.width = 512;
    this._wepBuf.height = 512;
    // Preload 100% original Weird West SVG frames, overlays, map markers & Krita parchment for Canvas2D!
    this._uiImgs = new Map();
    const preload = [
      ['compass_bezel', `${UI_FRM}/hud_compass_bezel.svg`],
      ['reticle',       `${UI_FRM}/hud_reticle.svg`],
      ['hat_brim',      `${UI_FRM}/overlay_hat_brim.svg`],
      ['zoom_scope',    `${UI_FRM}/overlay_zoom_scope.svg`],
      ['mask_horns',    `${UI_FRM}/overlay_mask_horns.svg`],
      ['parchment',     `${UI_TEX}/parchment_ledger.png`],
      ['map_town',      `${UI_ICO}/map_town.svg`],
      ['map_mine',      `${UI_ICO}/map_mine.svg`],
      ['map_sanctum',   `${UI_ICO}/map_sanctum.svg`],
      ['map_fort',      `${UI_ICO}/map_fort.svg`],
      ['map_quest',     `${UI_ICO}/map_quest.svg`],
    ];
    for (const [key, src] of preload) {
      const im = new Image();
      im.onload = () => this._uiImgs.set(key, im);
      im.src = src;
    }
    this._wepCtx = this._wepBuf.getContext('2d');

    document.querySelectorAll('[data-ledger-tab]').forEach((btn) => {
      btn.addEventListener('click', () => this.openTab(btn.dataset.ledgerTab));
    });
    const closeBtn = document.getElementById('ledger-close');
    if (closeBtn) closeBtn.addEventListener('click', () => this.closeLedger());

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  setLoadingOverlay(visible, pct = 100, statusText = null, tipText = null) {
    if (!this.loadingEl) return;
    this.loadingEl.classList.toggle('hidden', !visible);
    const fill = document.getElementById('loading-fill');
    if (fill) fill.style.width = `${Math.max(4, Math.min(100, pct))}%`;
    const st = document.getElementById('loading-status');
    if (st && statusText) st.textContent = statusText;
    const tp = document.getElementById('loading-tip');
    if (tp && tipText) tp.textContent = tipText;
  }

  setPauseOpen(open, regionLabel = null) {
    this.pauseOpen = !!open;
    if (!this.pauseEl) return;
    this.pauseEl.classList.toggle('hidden', !this.pauseOpen);
    const meta = document.getElementById('pause-meta-line');
    if (meta && regionLabel) meta.textContent = regionLabel;
    if (this.pauseOpen && document.pointerLockElement) document.exitPointerLock();
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  toast(msg, dur = 3.2) {
    this.toastText = msg;
    this.toastTimer = dur;
  }

  spawnImpactParticles(kind = 'wood', count = 12) {
    const cx = this.canvas.width * 0.5;
    const cy = this.canvas.height * 0.5;
    const palette = kind === 'wood' ? ['#b87d3b', '#8d5824', '#d8a866', '#5e3916']
      : kind === 'ore' ? ['#d4e4f2', '#ffd166', '#9ab0c4', '#ffffff']
      : kind === 'blood' ? ['#c4261f', '#8e1612', '#f05a30']
      : ['#ffcf64', '#ff7b29', '#fff2b2'];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 240;
      this.particles2d.push({
        x: cx + (Math.random() - 0.5) * 28,
        y: cy + (Math.random() - 0.5) * 22,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        size: 3 + Math.random() * 5,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 0.45 + Math.random() * 0.35,
      });
    }
  }

  openTab(tab) {
    if (this.activeTab === tab) { this.closeLedger(); return; }
    this.activeTab = tab;
    this.activeDialogue = null;
    this.ledgerEl.classList.remove('hidden', 'p1-dialogue-mode');
    if (document.pointerLockElement) document.exitPointerLock();
    document.querySelectorAll('[data-ledger-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.ledgerTab === tab);
    });
    this.refreshLedger();
  }

  openDialogue(npcId) {
    this.activeTab = 'dialogue';
    this.activeDialogue = { npcId, nodeId: 'root', shopMode: false, replyText: null, turns: 0, history: [] };
    this.ledgerEl.classList.remove('hidden');
    this.ledgerEl.classList.add('p1-dialogue-mode');
    if (document.pointerLockElement) document.exitPointerLock();
    document.querySelectorAll('[data-ledger-tab]').forEach((b) => b.classList.remove('active'));
    this.refreshLedger();
  }

  openBountyBoard() {
    this.activeTab = 'bounties';
    this.activeDialogue = null;
    this.ledgerEl.classList.remove('hidden', 'p1-dialogue-mode');
    if (document.pointerLockElement) document.exitPointerLock();
    document.querySelectorAll('[data-ledger-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.ledgerTab === 'bounties');
    });
    this.refreshLedger();
  }

  closeLedger() {
    this.activeTab = null;
    this.activeDialogue = null;
    this.ledgerEl.classList.add('hidden');
    this.ledgerEl.classList.remove('p1-dialogue-mode');
    const hr = document.getElementById('hud-root');
    if (hr) hr.classList.remove('hidden');
  }

  isModalOpen() { return this.activeTab !== null || this.pauseOpen; }

  refreshLedger() {
    if (!this.activeTab) return;
    const snap = this.cb.getSnapshot();
    const inP1Dialogue = this.activeTab === 'dialogue' && !this.activeDialogue?.shopMode;
    this.ledgerEl.classList.toggle('p1-dialogue-mode', inP1Dialogue);
    const hr = document.getElementById('hud-root');
    if (hr) hr.classList.toggle('hidden', inP1Dialogue);
    const titles = {
      inventory: 'Drifter Satchel & Frontier Equipment',
      crafting: 'Camp Workbench, Construction, Modpacks & Relics',
      map: 'Unified Frontier Atlas — 16 Connected Regions',
      quests: 'Frontier Journal, Quests & Faction Standing',
      mindmap: 'Thoughts — Frontier Deduction Mind Map',
      bounties: 'Frontier Bounty Board',
      options: 'Frontier Options & Drifter Field Guide',
      dialogue: 'Frontier Parley & Barter Ledger',
    };
    this.ledgerTitleEl.textContent = titles[this.activeTab] || 'Frontier Ledger';
    if (this.activeTab === 'inventory') this._renderInventory(snap);
    else if (this.activeTab === 'crafting') this._renderCrafting(snap);
    else if (this.activeTab === 'map') this._renderWorldMap(snap);
    else if (this.activeTab === 'quests') this._renderQuestsFactions(snap);
    else if (this.activeTab === 'mindmap') this._renderMindMap(snap);
    else if (this.activeTab === 'bounties') this._renderBountyBoard(snap);
    else if (this.activeTab === 'options') this._renderOptionsGuide(snap);
    else if (this.activeTab === 'dialogue') this._renderDialogue(snap);
  }

  _renderOptionsGuide(snap) {
    const opts = snap.hndOptions || {
      hatOverlay: true, reloadMarquee: true, sparks: true, smoke: true,
      casings: true, autoReload: false, cameraRecoil: true, parryFlash: true,
    };
    const rows = [
      ['hatOverlay',    "Drifter's Slouch-Hat Brim Silhouette",       'Subtle weathered felt hat brim framing top corners (vanishes when thrown with [G]).'],
      ['reloadMarquee', 'Stamped Brass RELOAD [R] Alert',             'Float the engraved brass & crimson reload banner above the bandolier when empty.'],
      ['autoReload',    'Auto-Reload on Dry Click',                   'Automatically trigger cylinder/magazine reload when clicking dry with reserve ammo.'],
      ['cameraRecoil',  'Firearm Camera Recoil Kick',                 'Authentic upward pitch kick on Thunderhawk, Cintia 1901, Montaraz 1899 & Grasa x2.'],
      ['sparks',        'Muzzle Flash Sparks',                        'Render crisp fleeting muzzle spark bursts when firing firearms.'],
      ['smoke',         'Rising Gunsmoke Wisps',                      'Render drifting gunpowder smoke clouds after each shot.'],
      ['casings',       'Ejected Brass Shell Casings',                'Eject bouncing brass casings from lever-action, coachgun & dual SMGs.'],
      ['parryFlash',    'Tekaiti Whip Parry Rim Flash',               'Gold screen rim pulse on timed [F/RMB] Tekaiti Bullwhip projectile & melee parries.'],
    ];
    this.ledgerBodyEl.innerHTML = `
      <div class="ledger-split-2">
        <div class="ledger-col">
          <h4><img src="${UI_ICO}/nav_settings.svg" class="ui-ico" alt=""> FRONTIER HUD &amp; GAMEPLAY OPTIONS</h4>
          <div class="inv-list">
            ${rows.map(([k, title, desc]) => `
              <div class="inv-row ${opts[k] ? 'active-card' : ''}">
                <div>
                  <span class="inv-name">${title}</span>
                  <div class="inv-desc">${desc}</div>
                </div>
                <div class="inv-actions">
                  <button class="ww-btn-sm ${opts[k] ? '' : 'danger'}" data-hnd-opt="${k}">${opts[k] ? 'ON' : 'OFF'}</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="ledger-col">
          <h4><img src="${UI_ICO}/nav_journal.svg" class="ui-ico" alt=""> DRIFTER'S ILLUSTRATED FIELD GUIDE</h4>
          <div class="field-guide-frame">
            <img src="${UI_FRM}/panel_field_guide.svg" alt="Drifter's Field Guide" class="field-guide-poster" style="max-height:285px;margin:0 auto;">
          </div>
          <div class="inv-desc" style="margin-top:8px;line-height:1.55;color:#e8d7b6;">
            <b style="color:#f0c36d;">Weird West Frontier Controls:</b><br>
            • <b>Rapid-Click LMB</b> on R&amp;C Thunderhawk: <b>Fan-the-Hammer</b><br>
            • <b>[F] / [RMB]</b>: <b>Tekaiti Bullwhip</b> Quick-Melee &amp; 220ms Timed Parry<br>
            • <b>[Q]</b>: <b>Deadeye Quickdraw</b> (3 Brass Charges) · <b>[G]</b>: Hat Throw · <b>[V]</b>: Gun Spin · <b>[X]</b>: Lead/Silver/Salt · <b>[Z]</b>: Bow Sight<br>
            • <b>[H]</b>: Bandage Bleeding · <b>[C]</b>: Slide / Stealth · <b>[B]</b>: 3D Camp Build · <b>[P / Esc]</b>: Pause Menu
          </div>
        </div>
      </div>
    `;
    this.ledgerBodyEl.querySelectorAll('[data-hnd-opt]').forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.hndOpt;
        this.cb.onToggleHndOption?.(k);
        this.refreshLedger();
      };
    });
  }

  _renderBountyBoard(snap) {
    const dir = snap.director;
    const activeB = dir.getActiveBounty();
    const sprFor = (kind) => `/openworld/assets/spr/${kind}_w1.png`;
    this.ledgerBodyEl.innerHTML = `
      <div class="ledger-summary-bar">
        <span>Active Contract: <b>${activeB ? `${activeB.title} (${activeB.status.toUpperCase()})` : 'None — pick a WANTED notice below'}</b></span>
        <span>Purse: <b>$${dir.gold}</b></span>
        <span>DRLA Hell's Reign Relic: <b>${snap.inventory.has('wep_drla_hells_reign') ? 'OWNED (+35% Occult Firepower)' : 'Bounty Boss Trophy'}</b></span>
      </div>
      <div class="bounty-grid">
        ${FRONTIER_BOUNTIES.map((b) => {
          const st = dir.bounties?.[b.id] || { status: 'available', kills: 0 };
          const dist = Math.round(Math.hypot(b.wx - snap.playerPos.x, b.wz - snap.playerPos.z));
          const btnHtml = st.status === 'claimed'
            ? `<button class="ww-btn-sm disabled" disabled>PAID &amp; SEALED</button>`
            : st.status === 'completed'
              ? `<button class="ww-btn-sm" style="background:#3e8c36;border-color:#98f28a;color:#fff;font-weight:bold;" data-claim-bounty="${b.id}">CLAIM $${b.rewardGold} REWARD</button>`
              : st.status === 'active'
                ? `<button class="ww-btn-sm" style="border-color:#ff7e5f;color:#ffccb8;" data-accept-bounty="${b.id}">ACTIVE · TRACKING (${dist}m)</button>`
                : `<button class="ww-btn-sm" style="background:#c68834;color:#1a0f06;font-weight:bold;" data-accept-bounty="${b.id}">ACCEPT CONTRACT</button>`;
          const rewardLabel = b.rewardItem === 'wep_drla_hells_reign'
            ? `$${b.rewardGold} + ${b.rewardXp} XP + Hell's Reign Relic (DRLA)`
            : `$${b.rewardGold} + ${b.rewardXp} XP + ${b.rewardQty}× ${ITEM_DEFS[b.rewardItem]?.name || b.rewardItem}`;
          return `
            <div class="bounty-poster ${st.status}">
              <img class="bounty-portrait" src="${sprFor(b.targetKind)}" alt="${b.targetName}" />
              <div style="flex:1;min-width:0;">
                <div class="bounty-danger">${b.danger} · ${b.locName} (${dist}m)</div>
                <div class="bounty-title">WANTED: ${b.title}</div>
                <div class="bounty-desc">${b.desc}</div>
                <div class="bounty-reward">Reward: ${rewardLabel}</div>
                <div>${btnHtml}</div>
              </div>
            </div>`;
        }).join('')}
      </div>
    `;
    this.ledgerBodyEl.querySelectorAll('[data-accept-bounty]').forEach((btn) => {
      btn.onclick = () => {
        if (this.cb.acceptBounty) this.cb.acceptBounty(btn.dataset.acceptBounty);
        this.refreshLedger();
      };
    });
    this.ledgerBodyEl.querySelectorAll('[data-claim-bounty]').forEach((btn) => {
      btn.onclick = () => {
        if (this.cb.claimBounty) this.cb.claimBounty(btn.dataset.claimBounty);
        this.refreshLedger();
      };
    });
  }

  // ---- TAB 1: DEUS EX + NEW VEGAS UNIFIED INVENTORY & BLOOD WEST STASH ----
  _renderInventory(snap) {
    const inv = snap.inventory;
    const dir = snap.director;
    const cats = [
      ['all', 'All'], ['weapon', 'Weapons'], ['tool', 'Tools'], ['ammo', 'Ammo'],
      ['consumable', 'Supplies'], ['material', 'Materials'], ['quest', 'Relics/Quest'],
    ];
    const items = inv.getFilteredItems(this.invCategory);
    const stashItems = inv.stash;
    if (!this.selectedInvId || !items.some((s) => s.id === this.selectedInvId)) {
      this.selectedInvId = items[0]?.id || null;
    }
    const selStack = items.find((s) => s.id === this.selectedInvId) || null;
    const selDef = selStack ? ITEM_DEFS[selStack.id] : null;
    const selActLabel = selDef
      ? ((selDef.cat === 'weapons' || selDef.cat === 'tools' || selDef.cat === 'relics') ? 'Equip'
        : selDef.cat === 'consumables' ? 'Use' : null)
      : null;

    this.ledgerBodyEl.innerHTML = `
      <div class="ledger-summary-bar">
        <span><img src="${UI_ICO}/nav_satchel.svg" class="ui-ico-sm" alt=""> Slots <b>${inv.usedSlots()}/${inv.maxSlots}</b></span>
        <span>Weight <b>${inv.totalWeight().toFixed(1)}/${inv.maxWeight} lb</b></span>
        <span><img src="${UI_ICO}/stat_purse.svg" class="ui-ico-sm" alt=""> Purse <b>$${dir.gold}</b></span>
        <span><img src="${UI_ICO}/stat_health.svg" class="ui-ico-sm" alt=""> HP <b>${Math.round(dir.hp)}/${dir.maxHp}</b></span>
        <button class="ww-btn-sm" id="btn-sort-inv">Sort</button>
        <button class="ww-btn-sm" id="btn-stash-mats">Stash Materials</button>
        <button class="ww-btn-sm" id="btn-take-similar">Take Similar</button>
      </div>
      <div class="inv-cat-row">
        ${cats.map(([k, l]) => `<button class="ww-tab-mini ${this.invCategory === k ? 'active' : ''}" data-inv-cat="${k}">${l}</button>`).join('')}
      </div>
      <div class="hnd-satchel-wrap">
        <div class="ledger-col">
          <h4><img src="${UI_ICO}/nav_satchel.svg" class="ui-ico" alt=""> Drifter Satchel (${items.length} stacks)</h4>
          <div class="hnd-icon-grid" id="hnd-satchel-grid">
            ${items.length === 0 ? '<div class="empty-note" style="grid-column:1/-1;padding:12px;">No items in this category.</div>' : items.map((s) => {
              const def = ITEM_DEFS[s.id];
              if (!def) return '';
              const isSel = s.id === this.selectedInvId;
              return `
                <button class="hnd-slot-tile ${isSel ? 'selected' : ''}" data-inv-select="${s.id}" title="${def.name}${s.qty > 1 ? ` ×${s.qty}` : ''} — ${def.desc}">
                  <img src="${itemSpriteUrl(s.id)}" alt="${def.name}" />
                  ${s.qty > 1 ? `<span class="hnd-slot-qty">${s.qty}</span>` : ''}
                </button>`;
            }).join('')}
          </div>
          ${selStack && selDef ? `
            <div class="hnd-inspector-card">
              <div style="display:flex;gap:12px;align-items:center;">
                <div class="hnd-slot-tile selected" style="width:64px;height:64px;flex-shrink:0;cursor:default;">
                  <img src="${itemSpriteUrl(selStack.id)}" alt="${selDef.name}" />
                </div>
                <div style="flex:1;min-width:0;">
                  <div class="inv-name" style="font-size:14.5px;color:#f8d986;">${selDef.name} ${selStack.qty > 1 ? `×${selStack.qty}` : ''}</div>
                  <div class="inv-meta">${selDef.cat.toUpperCase()} · ${selDef.slots || 1} slot · ${((selDef.slots || 1) * 0.45 * Math.min(10, selStack.qty)).toFixed(1)} lb · $${selDef.value}</div>
                  <div class="inv-desc" style="margin-top:4px;">${selDef.desc}</div>
                </div>
              </div>
              <div class="inv-actions" style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap;">
                ${selActLabel ? `<button class="ww-btn-sm" data-inv-use="${selStack.id}">${selActLabel}</button>` : ''}
                ${selStack.qty > 1 ? `<button class="ww-btn-sm" data-inv-split="${selStack.id}">Split</button>` : ''}
                <button class="ww-btn-sm" data-inv-stash="${selStack.id}">Move to Stash</button>
                <button class="ww-btn-sm danger" data-inv-drop="${selStack.id}">Drop</button>
              </div>
            </div>
          ` : ''}
        </div>
        <div class="ledger-col">
          ${(() => {
            const eq = snap.equipment;
            if (!eq) return '';
            const curArmor = eq.getArmor();
            const curBoots = eq.getBoots();
            const setB = eq.getActiveSetBonus();
            const ab = curArmor?.activeAbility;
            const abReady = ab && (eq.abilityCd || 0) <= 0.05;
            const durPct = Math.max(0, Math.min(100, Math.round(((eq.armorDurability || 0) / Math.max(1, curArmor.maxDurability || 60)) * 100)));
            const armRows = eq.ownedArmors.map((aId) => {
              const a = ARMOR_CATALOG[aId];
              if (!a) return '';
              const active = eq.equippedArmorId === aId;
              const rCol = RARITY_IDENTITY[a.rarity]?.color || '#e8d8b8';
              const role = a.role || 'balanced';
              const ico = role === 'offensive' ? `${UI_ICO}/item_armor_off.svg` : `${UI_ICO}/item_armor_def.svg`;
              const r = a.resist || {};
              return `<div class="inv-row ${active ? 'active-card' : ''}">
                <img src="${ico}" alt="" style="width:34px;height:34px;object-fit:contain;background:rgba(14,8,6,0.82);border:1.5px solid ${rCol};border-radius:4px;padding:3px;flex-shrink:0;" />
                <div class="inv-main" style="flex:1;min-width:0;">
                  <span class="inv-name" style="color:${rCol}">${a.name} ${active ? '[WORN]' : ''}<span class="hnd-role-badge ${role}">${role}</span></span>
                  <div class="inv-desc">${a.tradeoff}</div>
                  <div class="hnd-res-row">
                    <span class="hnd-res-chip">BAL ${Math.round((r.ballistic||0)*100)}%</span>
                    <span class="hnd-res-chip">MEL ${Math.round((r.melee||0)*100)}%</span>
                    <span class="hnd-res-chip">FIR ${Math.round((r.fire||0)*100)}%</span>
                    <span class="hnd-res-chip">OCC ${Math.round((r.occult||0)*100)}%</span>
                  </div>
                </div>
                <button class="ww-btn-sm" data-equip-armor="${aId}" ${active ? 'disabled' : ''}>${active ? 'Equipped' : 'Equip'}</button>
              </div>`;
            }).join('');
            const bootRows = eq.ownedBoots.map((bId) => {
              const b = BOOTS_CATALOG[bId];
              if (!b) return '';
              const active = eq.equippedBootsId === bId;
              const rCol = RARITY_IDENTITY[b.rarity]?.color || '#e8d8b8';
              return `<div class="inv-row ${active ? 'active-card' : ''}">
                <img src="${UI_ICO}/item_boots.svg" alt="" style="width:32px;height:32px;object-fit:contain;background:rgba(14,8,6,0.82);border:1.5px solid ${rCol};border-radius:4px;padding:3px;flex-shrink:0;" />
                <div class="inv-main" style="flex:1;min-width:0;">
                  <span class="inv-name" style="color:${rCol}">${b.name} ${active ? '[WORN]' : ''}</span>
                  <div class="inv-desc">${b.tradeoff}</div>
                </div>
                <button class="ww-btn-sm" data-equip-boots="${bId}" ${active ? 'disabled' : ''}>${active ? 'Equipped' : 'Equip'}</button>
              </div>`;
            }).join('');
            return `
              <h4><img src="${UI_ICO}/stat_armor.svg" class="ui-ico" alt=""> DoomRL Arsenal Armor &amp; DOOM Infinite Gear (${eq.ownedArmors.length} Armor · ${eq.ownedBoots.length} Boots)</h4>
              <div class="inv-row active-card" style="margin-bottom:8px;">
                <div class="inv-main" style="flex:1;">
                  <span class="inv-name">${curArmor.name} <span class="hnd-role-badge ${curArmor.role || 'balanced'}">${curArmor.role || 'balanced'}</span> · ${Math.round(eq.armorDurability)}/${curArmor.maxDurability}</span>
                  <div class="cond-bar" title="Armor Condition ${durPct}%"><div class="cond-fill" style="width:${durPct}%"></div></div>
                  <span class="inv-meta" style="display:block;margin-top:4px;">Boots: ${curBoots.name} · Move ${(eq.getMoveSpeedMultiplier() * 100).toFixed(0)}%</span>
                  <div class="inv-desc" style="color:${setB ? '#ffd966' : '#c8b290'}">${setB ? `SET BONUS — ${setB.name}: ${setB.desc}` : 'Pair matching Armor + Boots for Set Bonuses.'}</div>
                </div>
                ${ab ? `<button class="ww-btn-sm" id="btn-armor-active" ${abReady ? '' : 'disabled'}>${abReady ? `[U] ${ab.name}` : `${Math.ceil(eq.abilityCd)}s`}</button>` : ''}
              </div>
              <div class="inv-list" style="max-height:212px;overflow-y:auto;margin-bottom:10px;">
                ${armRows}${bootRows}
              </div>`;
          })()}

          <h4><img src="${UI_ICO}/item_modpack.svg" class="ui-ico" alt=""> Shared Frontier Stash (${stashItems.length} stacks)</h4>
          <div class="inv-list" style="max-height:145px;overflow-y:auto;">
            ${stashItems.length === 0 ? '<div class="empty-note">Shared Stash is empty.</div>' : stashItems.map((s) => {
              const def = ITEM_DEFS[s.id];
              return `
                <div class="inv-row">
                  <img src="${itemSpriteUrl(s.id)}" alt="" style="width:26px;height:26px;object-fit:contain;margin-right:4px;" />
                  <div class="inv-main" style="flex:1;">
                    <span class="inv-name">${def.name} ×${s.qty}</span>
                    <span class="inv-meta">${def.cat} · $${def.value}</span>
                  </div>
                  <div class="inv-actions">
                    <button class="ww-btn-sm" data-stash-take="${s.id}">Take</button>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    this.ledgerBodyEl.querySelectorAll('[data-inv-select]').forEach((b) => {
      b.onclick = () => { this.selectedInvId = b.dataset.invSelect; this.refreshLedger(); };
    });
    this.ledgerBodyEl.querySelectorAll('[data-inv-cat]').forEach((b) => {
      b.onclick = () => { this.invCategory = b.dataset.invCat; this.refreshLedger(); };
    });
    this.ledgerBodyEl.querySelector('#btn-sort-inv').onclick = () => { inv.sort(); this.refreshLedger(); };
    this.ledgerBodyEl.querySelector('#btn-stash-mats').onclick = () => {
      const n = inv.stashAllMaterials();
      this.toast(`Moved ${n} crafting materials to Shared Stash.`);
      this.refreshLedger();
    };
    this.ledgerBodyEl.querySelector('#btn-take-similar').onclick = () => {
      const n = inv.takeSimilarFromStash();
      this.toast(`Pulled ${n} matching stacks from Shared Stash.`);
      this.refreshLedger();
    };
    this.ledgerBodyEl.querySelectorAll('[data-inv-use]').forEach((b) => {
      b.onclick = () => { this.cb.useInventoryItem(b.dataset.invUse); this.refreshLedger(); };
    });
    this.ledgerBodyEl.querySelectorAll('[data-inv-split]').forEach((b) => {
      b.onclick = () => { inv.splitStack(b.dataset.invSplit); this.refreshLedger(); };
    });
    this.ledgerBodyEl.querySelectorAll('[data-inv-stash]').forEach((b) => {
      b.onclick = () => { inv.moveToStash(b.dataset.invStash, 1); this.refreshLedger(); };
    });
    this.ledgerBodyEl.querySelectorAll('[data-inv-drop]').forEach((b) => {
      b.onclick = () => { this.cb.dropInventoryItem(b.dataset.invDrop); this.refreshLedger(); };
    });
    this.ledgerBodyEl.querySelectorAll('[data-stash-take]').forEach((b) => {
      b.onclick = () => { inv.takeFromStash(b.dataset.stashTake, 1); this.refreshLedger(); };
    });
    this.ledgerBodyEl.querySelectorAll('[data-equip-armor]').forEach((b) => {
      b.onclick = () => { this.cb.equipArmor?.(b.dataset.equipArmor); this.refreshLedger(); };
    });
    this.ledgerBodyEl.querySelectorAll('[data-equip-boots]').forEach((b) => {
      b.onclick = () => { this.cb.equipBoots?.(b.dataset.equipBoots); this.refreshLedger(); };
    });
    const abBtn = this.ledgerBodyEl.querySelector('#btn-armor-active');
    if (abBtn) abBtn.onclick = () => { this.cb.triggerArmorAbility?.(); this.refreshLedger(); };
  }

  // ---- TAB 2: SURVIVALISM CRAFTING, CAMP CONSTRUCTION, DRLA MODPACKS & ARTIFACTS ----
  _renderCrafting(snap) {
    const inv = snap.inventory;
    const dir = snap.director;
    const eq = snap.equipment;
    if (!this.selectedModWeapon) this.selectedModWeapon = 'revolver';
    const moddableWeapons = UNIFIED_WEAPONS.filter((w) => !w.harvestTool && (w.id === 'revolver' || !w.itemId || inv.has(w.itemId)));
    if (!moddableWeapons.some((w) => w.id === this.selectedModWeapon)) {
      this.selectedModWeapon = moddableWeapons[0]?.id || 'revolver';
    }
    const selWep = moddableWeapons.find((w) => w.id === this.selectedModWeapon) || moddableWeapons[0];
    const selMods = eq ? eq.getWeaponModifiers(selWep?.id || 'revolver') : { codes: [], assemblyName: null };
    const selRecipes = WEAPON_ASSEMBLIES.filter((a) => a.weaponId === selWep?.id);
    const matSummary = ['timber', 'iron_ore', 'silver_ore', 'coal', 'raw_meat', 'wild_berries', 'pelt']
      .filter((id) => ITEM_DEFS[id])
      .map((id) => `${ITEM_DEFS[id].name.split(' ')[0]}: <b>${inv.countAll(id)}</b>`).join(' · ');

    this.ledgerBodyEl.innerHTML = `
      <div class="ledger-summary-bar"><span>Materials (Satchel+Stash): ${matSummary}</span></div>
      <div class="ledger-split-2">
        <div class="ledger-col">
          <h4>Survivalism Workbench & Campfire Crafting</h4>
          ${CRAFTING_RECIPES.map((r) => {
            const reqs = r.in || {};
            const ok = Object.entries(reqs).every(([k, v]) => inv.countAll(k) >= v);
            const costTxt = Object.entries(reqs).map(([k, v]) => `${v} ${ITEM_DEFS[k]?.name || k}`).join(', ');
            return `
              <div class="inv-row">
                <div class="inv-main">
                  <span class="inv-name">${r.name}</span>
                  <span class="inv-meta">Needs: ${costTxt}</span>
                  <div class="inv-desc">${r.desc}</div>
                </div>
                <button class="ww-btn-sm ${ok ? '' : 'disabled'}" data-craft="${r.id}" ${ok ? '' : 'disabled'}>Craft</button>
              </div>`;
          }).join('')}

          <h4 style="margin-top:14px;">Frontier Camp Construction (Places into Live World)</h4>
          ${BUILD_STRUCTURES.map((b) => {
            const ok = Object.entries(b.cost).every(([k, v]) => inv.countAll(k) >= v);
            const costTxt = Object.entries(b.cost).map(([k, v]) => `${v} ${ITEM_DEFS[k]?.name || k}`).join(', ');
            return `
              <div class="inv-row">
                <div class="inv-main">
                  <span class="inv-name">${b.name}</span>
                  <span class="inv-meta">Cost: ${costTxt}</span>
                  <div class="inv-desc">${b.desc}</div>
                </div>
                <button class="ww-btn-sm ${ok ? '' : 'disabled'}" data-build="${b.id}" ${ok ? '' : 'disabled'}>Build Here</button>
              </div>`;
          }).join('')}
        </div>

        <div class="ledger-col">
          ${eq ? `
            <h4>DoomRL Arsenal Modpacks &amp; Weapon Assemblies</h4>
            <div class="inv-cat-row" style="margin-bottom:6px;">
              ${moddableWeapons.map((w) => `<button class="ww-tab-mini ${w.id === selWep.id ? 'active' : ''}" data-sel-modwep="${w.id}">${w.shortName || w.name}</button>`).join('')}
            </div>
            <div class="inv-row active-card" style="margin-bottom:8px;">
              <div class="inv-main">
                <span class="inv-name" style="color:${selMods.assemblyName ? '#ffb938' : '#f6dfb0'}">${selMods.assemblyName ? `★ ${selMods.assemblyName} (${selWep.name})` : selWep.name}</span>
                <span class="inv-meta">Installed Mods (${selMods.codes.length}/${selMods.assemblyName ? 3 : 4}): <b>${selMods.codes.length ? selMods.codes.map((c) => `[${c}]`).join(' ') : 'None'}</b> · DMG ×${selMods.dmgMult.toFixed(2)} · Rate ×${selMods.rateMult.toFixed(2)}</span>
                <div class="inv-desc">${selRecipes.length ? `Assemblies: ${selRecipes.map((a) => `${a.name} ([${a.recipe.join(']+[')}])`).join(' · ')}` : 'Install Modpacks [P/B/A/T/S] dropped by enemies & caches to upgrade!'}</div>
              </div>
            </div>
            ${Object.entries(MODPACK_DEFS).map(([mId, m]) => {
              const ownedQty = inv.count(mId);
              return `
                <div class="inv-row">
                  <img class="inv-thumb" src="${itemSpriteUrl(mId)}" alt="" style="width:30px;height:30px;object-fit:contain;image-rendering:pixelated;background:rgba(12,8,5,0.75);border:1px solid #a87c38;border-radius:3px;padding:2px;margin-right:8px;flex-shrink:0;" />
                  <div class="inv-main">
                    <span class="inv-name">[${m.code}] ${m.name} (Owned: ${ownedQty})</span>
                    <div class="inv-desc">${m.desc}</div>
                  </div>
                  <button class="ww-btn-sm ${ownedQty > 0 ? '' : 'disabled'}" data-apply-modpack="${mId}" ${ownedQty > 0 ? '' : 'disabled'}>Install [${m.code}]</button>
                </div>`;
            }).join('')}
          ` : ''}

          <h4 style="margin-top:14px;">DOOM Infinite Barrel Upgrades (Active: ${dir.getEquippedMod().name})</h4>
          ${WEAPON_MODS.map((m) => {
            const owned = dir.unlockedMods.has(m.id);
            const active = dir.equippedModId === m.id;
            return `
              <div class="inv-row ${active ? 'active-card' : ''}">
                <div class="inv-main">
                  <span class="inv-name">${m.name} ${active ? '[EQUIPPED]' : ''}</span>
                  <div class="inv-desc">+ ${m.buff} | - ${m.tradeoff}</div>
                </div>
                <button class="ww-btn-sm" data-mod="${m.id}">${active ? 'Active' : owned ? 'Equip' : `Buy $${m.cost}`}</button>
              </div>`;
          }).join('')}

          <h4 style="margin-top:14px;">Occult Tradeoff Artifacts (${dir.equippedArtifacts.length}/2 Active)</h4>
          ${OCCULT_ARTIFACTS.map((a) => {
            const unlocked = dir.unlockedArtifacts.has(a.id);
            const equipped = dir.hasArtifact(a.id);
            return `
              <div class="inv-row ${equipped ? 'active-card' : ''}">
                <div class="inv-main">
                  <span class="inv-name">${a.name} (${a.rarity})</span>
                  <div class="inv-desc">+ ${a.buff} | - ${a.tradeoff}</div>
                </div>
                <button class="ww-btn-sm" data-art="${a.id}" ${unlocked ? '' : 'disabled'}>${!unlocked ? 'Locked' : equipped ? 'Unequip' : 'Equip'}</button>
              </div>`;
          }).join('')}
        </div>
      </div>
    `;

    this.ledgerBodyEl.querySelectorAll('[data-craft]').forEach((b) => {
      b.onclick = () => { this.cb.craftRecipe(b.dataset.craft); this.refreshLedger(); };
    });
    this.ledgerBodyEl.querySelectorAll('[data-build]').forEach((b) => {
      b.onclick = () => { this.cb.buildStructure(b.dataset.build); this.closeLedger(); };
    });
    this.ledgerBodyEl.querySelectorAll('[data-sel-modwep]').forEach((b) => {
      b.onclick = () => { this.selectedModWeapon = b.dataset.selModwep; this.refreshLedger(); };
    });
    this.ledgerBodyEl.querySelectorAll('[data-apply-modpack]').forEach((b) => {
      b.onclick = () => {
        this.cb.applyModpack?.(this.selectedModWeapon, b.dataset.applyModpack);
        this.refreshLedger();
      };
    });
    this.ledgerBodyEl.querySelectorAll('[data-mod]').forEach((b) => {
      b.onclick = () => { this.cb.equipMod(b.dataset.mod); this.refreshLedger(); };
    });
    this.ledgerBodyEl.querySelectorAll('[data-art]').forEach((b) => {
      b.onclick = () => { this.cb.toggleArtifact(b.dataset.art); this.refreshLedger(); };
    });
  }

  // ---- TAB 3: UNIFIED FRONTIER ATLAS (KRITA PARCHMENT + ORIGINAL SVG MARKERS + BRASS COMPASS ROSE) ----
  _renderWorldMap(snap) {
    const discovered = snap.stateStore.discovered;
    const wp = FRONTIER_LOCATIONS.find((l) => l.id === this.waypointId);
    this.ledgerBodyEl.innerHTML = `
      <div class="map-wrap">
        <div class="map-canvas-frame">
          <canvas id="world-map-canvas" width="536" height="436"></canvas>
          <img src="${UI_FRM}/panel_map_cartouche.svg" class="map-cartouche-rose" alt="Compass Rose">
        </div>
        <div class="map-sidebar">
          <h4><img src="${UI_ICO}/nav_atlas.svg" class="ui-ico" alt=""> Unified Weird West Regions (${discovered.size}/${FRONTIER_LOCATIONS.length} Discovered)</h4>
          <p class="inv-note">Click any frontier landmark to lock your <b>Brass Sighting Compass</b> trail, then ride or walk across the open territory.</p>
          <div class="map-loc-list">
            ${FRONTIER_LOCATIONS.map((loc) => {
              const dist = Math.round(Math.hypot(loc.x - snap.playerPos.x, loc.z - snap.playerPos.z));
              const isWp = this.waypointId === loc.id;
              const mKey = locKindIconKey(loc);
              return `
                <button class="map-loc-btn ${isWp ? 'active' : ''}" data-wp="${loc.id}">
                  <img src="${UI_ICO}/${mKey}.svg" class="ui-ico-md" alt="">
                  <div style="flex:1;min-width:0;">
                    <div class="map-loc-top"><span>${loc.name}</span><span class="src-tag">${loc.source}</span></div>
                    <div class="map-loc-sub">${loc.kind} · ${dist}m ${discovered.has(loc.id) ? '· Discovered' : ''}</div>
                  </div>
                </button>`;
            }).join('')}
          </div>
          ${wp ? `<div class="wp-card"><img src="${UI_ICO}/map_quest.svg" class="ui-ico-sm" alt=""> <b>Active Compass Trail:</b> ${wp.name}<br><span style="color:#d6c09d;">${wp.desc}</span></div>` : ''}
        </div>
      </div>
    `;

    this.ledgerBodyEl.querySelectorAll('[data-wp]').forEach((b) => {
      b.onclick = () => {
        this.waypointId = b.dataset.wp;
        const t = FRONTIER_LOCATIONS.find((l) => l.id === this.waypointId);
        this.toast(`Compass trail set to ${t.name} — follow the golden marker!`);
        this.refreshLedger();
      };
    });

    const mc = document.getElementById('world-map-canvas');
    if (!mc) return;
    const g = mc.getContext('2d');
    const W = mc.width, H = mc.height;
    const toX = (wx) => ((wx + WORLD_HALF) / (WORLD_HALF * 2)) * (W - 44) + 22;
    const toY = (wz) => ((wz + WORLD_HALF) / (WORLD_HALF * 2)) * (H - 44) + 22;

    // Krita Painted Aged Parchment Texture Backdrop + Engraved Survey Border
    const parchImg = this._uiImgs.get('parchment');
    if (parchImg) {
      g.drawImage(parchImg, 0, 0, W, H);
    } else {
      g.fillStyle = '#d7be92';
      g.fillRect(0, 0, W, H);
    }
    // Subtle cartographic survey latitude/longitude hairline grid
    g.strokeStyle = 'rgba(92, 58, 26, 0.16)';
    g.lineWidth = 1;
    for (let x = 54; x < W - 20; x += 68) {
      g.beginPath(); g.moveTo(x, 12); g.lineTo(x, H - 12); g.stroke();
    }
    for (let y = 54; y < H - 20; y += 68) {
      g.beginPath(); g.moveTo(12, y); g.lineTo(W - 12, y); g.stroke();
    }
    g.strokeStyle = '#6c451e';
    g.lineWidth = 3;
    g.strokeRect(7, 7, W - 14, H - 14);
    g.strokeStyle = 'rgba(108, 69, 30, 0.55)';
    g.lineWidth = 1;
    g.strokeRect(12, 12, W - 24, H - 24);

    // River (Rio Lobo) — hand-inked turquoise-blue ink wash
    g.strokeStyle = '#3f6f7e';
    g.lineWidth = 6.5;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    RIVER_PATH.forEach(([x, z], i) => (i === 0 ? g.moveTo(toX(x), toY(z)) : g.lineTo(toX(x), toY(z))));
    g.stroke();

    // Dirt Stagecoach Roads
    g.strokeStyle = '#7c532d';
    g.lineWidth = 2.4;
    for (const seg of ROAD_PATHS) {
      g.beginPath();
      seg.forEach(([x, z], i) => (i === 0 ? g.moveTo(toX(x), toY(z)) : g.lineTo(toX(x), toY(z))));
      g.stroke();
    }

    // Iron Railroad Line
    g.strokeStyle = '#342922';
    g.setLineDash([6, 4]);
    g.lineWidth = 2.4;
    g.beginPath();
    RAILROAD_PATH.forEach(([x, z], i) => (i === 0 ? g.moveTo(toX(x), toY(z)) : g.lineTo(toX(x), toY(z))));
    g.stroke();
    g.setLineDash([]);

    // Procedural Daggerfall LocationPrefab POIs
    const prefabs = getWorldPrefabInstances();
    for (const p of prefabs) {
      const lx = toX(p.x), ly = toY(p.z);
      g.fillStyle = p.tier === 'legendary' ? '#c97a00' : p.tier === 'rare' ? '#246fb8' : '#6c563d';
      g.fillRect(lx - 2, ly - 2, 4, 4);
    }

    // Frontier Locations — Rendered with our Original Illustrated SVG Map Markers!
    for (const loc of FRONTIER_LOCATIONS) {
      const lx = toX(loc.x), ly = toY(loc.z);
      const isWp = loc.id === this.waypointId;
      const mImg = this._uiImgs.get(locKindIconKey(loc));
      if (isWp) {
        g.strokeStyle = '#c43424';
        g.lineWidth = 2.4;
        g.beginPath(); g.arc(lx, ly, 13, 0, Math.PI * 2); g.stroke();
      }
      if (mImg) {
        const sz = isWp ? 22 : 17;
        g.drawImage(mImg, Math.round(lx - sz * 0.5), Math.round(ly - sz * 0.5), sz, sz);
      } else {
        g.fillStyle = '#6b2a1c';
        g.beginPath(); g.arc(lx, ly, isWp ? 7 : 5, 0, Math.PI * 2); g.fill();
      }
      const lbl = loc.name.split(' (')[0];
      g.font = isWp ? 'bold 10.5px Georgia, serif' : 'bold 9.5px Georgia, serif';
      const tw = g.measureText(lbl).width;
      // Keep every cartographic label cleanly inside the parchment margin & avoid Fort Rio Lobo / Trestle collision
      const flipLeft = (lx + 11 + tw + 12) > W - 10;
      const yBump = loc.id === 'fort_rio_lobo' ? 11 : (loc.id === 'dead_mans_trestle' ? -7 : 0);
      const tx = flipLeft ? Math.max(16, lx - tw - 14) : lx + 11;
      const ty = ly + yBump;
      g.fillStyle = 'rgba(239, 223, 188, 0.86)';
      g.fillRect(tx - 2, ty - 7, tw + 4, 12);
      g.fillStyle = isWp ? '#7c1a12' : '#241408';
      g.fillText(lbl, tx, ty + 2);
    }

    // Player Marker (Engraved Gold Wayfarer Pin)
    const px = toX(snap.playerPos.x), py = toY(snap.playerPos.z);
    g.fillStyle = '#140c09';
    g.beginPath(); g.arc(px, py, 6.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe066';
    g.beginPath(); g.arc(px, py, 4.2, 0, Math.PI * 2); g.fill();
  }

  // ---- TAB 4: FRONTIER JOURNAL, QUESTS & FACTION STANDING (KRITA PARCHMENT FOLIO) ----
  _renderQuestsFactions(snap) {
    const rpg = snap.rpg;
    const stats = snap.stateStore.stats;
    const standingLabel = (r) => r >= 40 ? 'Idolized' : r >= 15 ? 'Accepted' : r <= -40 ? 'Vilified' : r <= -10 ? 'Hostile' : 'Neutral';
    const fCol = { marshals: '#e0b050', miners: '#6fb4d8', syndicate: '#d9534f', cult: '#a855c9' };
    this.ledgerBodyEl.innerHTML = `
      <div class="ledger-split-2">
        <div class="ledger-col">
          <h4><img src="${UI_ICO}/map_quest.svg" class="ui-ico" alt=""> Active Bounties &amp; Frontier Quests (${rpg.getTownStateLabel()})</h4>
          <div class="inv-list" style="max-height:225px;">
          ${rpg.quests.map((q) => `
            <div class="journal-parch-card ${q.status === 'completed' ? 'done' : ''}">
              <img src="${UI_ICO}/map_quest.svg" class="ui-ico-md" alt="">
              <div style="flex:1;min-width:0;">
                <div class="j-title">${q.title} [${q.status.toUpperCase()}]</div>
                <div class="j-desc">${q.desc}</div>
                <div class="j-meta">Reward: ${q.reward}</div>
              </div>
              <button class="ww-btn-sm" data-track="${q.id}">Track</button>
            </div>`).join('')}
          </div>

          <h4 style="margin-top:12px;"><img src="${UI_ICO}/nav_bounty.svg" class="ui-ico" alt=""> Dynamic Frontier World States</h4>
          <div class="inv-row"><div class="inv-main">
            <span class="inv-name">Corbucci Stronghold (DBP30 MF05)</span>
            <div class="inv-desc">${rpg.worldStates.corbucciCleared ? 'LIBERATED — Marshal patrols reclaim the frontier!' : 'OCCUPIED — Black Hand Burt holds Corbucci Stronghold.'}</div>
          </div></div>
          <div class="inv-row" style="margin-top:6px;"><div class="inv-main">
            <span class="inv-name">Frontier Trail Ledger</span>
            <div class="inv-desc">Timber Felled: ${stats.treesFelled || 0} · Ore Mined: ${stats.oresMined || 0} · Game Hunted: ${rpg.worldStates.wildlifeHunted} · Foes Defeated: ${stats.foesDefeated}</div>
          </div></div>

          <h4 style="margin-top:12px;"><img src="${UI_ICO}/nav_journal.svg" class="ui-ico" alt=""> Frontier Journal &amp; Lore (${snap.lore ? snap.lore.discoveredIds.size : 0}/${snap.lore ? snap.lore.getAllDocuments().length : 0})</h4>
          ${(!snap.lore || snap.lore.getDiscoveredList().length === 0)
            ? '<div class="empty-note">Inspect satchels &amp; notices around towns, mines, and strongholds with [E] to record frontier lore.</div>'
            : snap.lore.getDiscoveredList().map((doc) => `
              <div class="journal-parch-card" style="margin-bottom:6px;">
                <div style="flex:1;">
                  <div class="j-title">${doc.title}</div>
                  <div class="j-desc">${doc.category} · ${doc.locationName} (${doc.author})</div>
                </div>
                <button class="ww-btn-sm" data-read-lore="${doc.id}">Read</button>
              </div>`).join('')}
        </div>

        <div class="ledger-col">
          <h4><img src="${UI_ICO}/stat_armor.svg" class="ui-ico" alt=""> Frontier Faction Reputation</h4>
          ${rpg.factions.map((f) => {
            const pct = Math.max(0, Math.min(100, (f.rep + 100) / 2));
            const col = fCol[f.id] || '#d8a33a';
            return `
              <div class="inv-row" style="margin-bottom:6px;">
                <div class="inv-main" style="width:100%">
                  <div style="display:flex;justify-content:space-between;">
                    <span class="inv-name" style="color:${col}">${f.name}</span>
                    <b>${standingLabel(f.rep)} (${f.rep >= 0 ? '+' : ''}${f.rep})</b>
                  </div>
                  <div class="rep-bar"><div class="rep-fill" style="width:${pct}%;background:${col}"></div></div>
                  <div class="inv-desc">${f.desc}</div>
                </div>
              </div>`;
          }).join('')}

          <h4 style="margin-top:12px;"><img src="${UI_ICO}/stat_hat.svg" class="ui-ico" alt=""> Drifter Character Skills (${rpg.skillPoints} pts)</h4>
          <div class="inv-row"><div class="inv-main">
            <span class="inv-name">Guns: ${Math.round(rpg.skills.guns)} · Barter: ${Math.round(rpg.skills.barter)} · Survival: ${Math.round(rpg.skills.survival)} · Occult: ${Math.round(rpg.skills.occult)}</span>
            <div class="inv-desc">Used in NPC dialogue skill checks across Dustwater Crossing, El Passo &amp; Fort Rio Lobo!</div>
          </div></div>

          <h4 style="margin-top:12px;"><img src="${UI_ICO}/stat_curse.svg" class="ui-ico" alt=""> Corruption Omens Deck</h4>
          ${OMEN_DECK.slice(0, 4).map((o) => {
            const art = `/openworld/assets/spr/${o.artSpr || 'ccard_01'}.png`;
            return `
              <div class="inv-row" style="margin-bottom:6px;">
                <img class="inv-spr" src="${art}" alt="${o.name}" style="width:34px;height:42px;object-fit:contain;image-rendering:pixelated;" />
                <div class="inv-main">
                  <span class="inv-name">${o.name} (Tier ${o.tier})</span>
                  <div class="inv-desc">${o.counterplay}</div>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>
    `;

    const qTargets = { clear_mine: 'black_hollow_mine', rio_bridge: 'rio_lobo', hunt_burt: 'corbucci_fort', seal_tempio: 'tempio_diablo' };
    this.ledgerBodyEl.querySelectorAll('[data-track]').forEach((b) => {
      b.onclick = () => {
        this.waypointId = qTargets[b.dataset.track] || 'corbucci_fort';
        this.toast('Compass trail locked onto quest region!');
        this.closeLedger();
      };
    });
    this.ledgerBodyEl.querySelectorAll('[data-read-lore]').forEach((b) => {
      b.onclick = () => {
        this.closeLedger();
        this.cb.openLoreDocument?.(b.dataset.readLore);
      };
    });
  }

  // ---- TAB 5: FALLOUT: NEW VEGAS DIALOGUE & BARTER ----
  // ---- PATHOLOGIC 2 INTERACTIVE "THOUGHTS" MIND MAP ----
  _renderMindMap(snap) {
    const mm = snap.mindMap;
    if (!mm) {
      this.ledgerBodyEl.innerHTML = '<div class="empty-note">Mind Map unavailable.</div>';
      return;
    }
    const nodes = mm.getNodesForAct(mm.activeAct);
    if (!nodes.some((n) => n.id === mm.selectedId)) {
      mm.selectedId = nodes[0]?.id || null;
    }
    const sel = nodes.find((n) => n.id === mm.selectedId) || nodes[0];
    const counts = mm.getSummaryCounts();
    const byId = new Map(nodes.map((n) => [n.id, n]));

    // Build SVG gossamer threads connecting nodes inside the active act
    const lines = [];
    for (const n of nodes) {
      for (const tid of (n.links || [])) {
        const target = byId.get(tid);
        if (!target) continue;
        const activeEdge = sel && (sel.id === n.id || sel.id === target.id);
        const bothResolved = n.state === 'resolved' && target.state === 'resolved';
        const stroke = activeEdge ? '#f5cf78' : bothResolved ? 'rgba(242,196,90,0.55)' : 'rgba(220,204,176,0.34)';
        const dash = (n.state === 'hinted' || target.state === 'hinted') ? 'stroke-dasharray="5 5"' : '';
        lines.push(`<line x1="${n.x}" y1="${n.y}" x2="${target.x}" y2="${target.y}" stroke="${stroke}" stroke-width="${activeEdge ? 2.0 : 1.25}" vector-effect="non-scaling-stroke" ${dash} />`);
      }
    }

    const stCol = sel?.state === 'resolved' ? '#f2c45a' : sel?.state === 'urgent' ? '#ff6f61' : sel?.state === 'known' ? '#f0e2c6' : '#9c8a70';
    const stLbl = sel?.state === 'resolved' ? 'RESOLVED DEDUCTION' : sel?.state === 'urgent' ? 'URGENT OMEN' : sel?.state === 'known' ? 'ACTIVE THOUGHT' : 'UNEXPLORED LEAD';

    this.ledgerBodyEl.innerHTML = `
      <div class="p2-layout" id="p2-mindmap-root">
        <div class="p2-sidebar">
          <div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#d6b06b;border-bottom:1px solid rgba(158,110,53,0.4);padding-bottom:5px;">Acts &amp; Threads</div>
          ${MIND_ACTS.map((a) => `
            <button class="p2-act-btn ${mm.activeAct === a.id ? 'active' : ''}" data-mm-act="${a.id}">
              <div><span class="p2-roman">${a.roman}.</span><b>${a.title}</b></div>
              <div style="font-size:11px;opacity:.76;margin-top:2px;">${a.subtitle}</div>
            </button>
          `).join('')}
          <div style="margin-top:auto;padding-top:8px;border-top:1px solid rgba(158,110,53,0.35);font-size:11.5px;color:#cbb592;line-height:1.5;">
            <div>Resolved: <b style="color:#f2c45a">${counts.resolved}</b> / ${counts.total}</div>
            <div>Urgent: <b style="color:#ff7b6b">${counts.urgent}</b></div>
            <div>Active: <b>${counts.known}</b></div>
          </div>
        </div>
        <div class="p2-stage">
          <svg class="p2-svg" viewBox="0 0 100 100" preserveAspectRatio="none">${lines.join('')}</svg>
          ${nodes.map((n) => `
            <button class="p2-node ${n.state} ${sel?.id === n.id ? 'selected' : ''}" data-mm-node="${n.id}" style="left:${n.x}%;top:${n.y}%;" title="${n.title}">
              <span class="p2-node-ico"><img src="${mindNodeIconSvg(n)}" alt="${n.title}" /></span>
              <span class="p2-node-lbl">${n.title}</span>
            </button>
          `).join('')}
        </div>
        <div class="p2-detail">
          ${sel ? `
            <div class="p2-detail-state" style="color:${stCol}">${stLbl}</div>
            <div class="p2-detail-title">${sel.title}</div>
            <div class="p2-detail-sum">"${sel.summary}"</div>
            <div class="p2-detail-body">${sel.detail}</div>
            ${sel.pin ? `
              <button class="ww-btn-sm" id="btn-mm-pin" style="margin-top:8px;">
                ${mm.pinnedId === sel.id ? '★ Pinned on Compass' : `Pin "${sel.pin.label}" to Compass`}
              </button>
            ` : ''}
          ` : '<div class="empty-note">Select a thought node.</div>'}
        </div>
      </div>
    `;

    this.ledgerBodyEl.querySelectorAll('[data-mm-act]').forEach((b) => {
      b.onclick = () => { mm.activeAct = b.dataset.mmAct; this.refreshLedger(); };
    });
    this.ledgerBodyEl.querySelectorAll('[data-mm-node]').forEach((b) => {
      b.onclick = () => { mm.selectedId = b.dataset.mmNode; this.refreshLedger(); };
    });
    const pinBtn = this.ledgerBodyEl.querySelector('#btn-mm-pin');
    if (pinBtn && sel?.pin) {
      pinBtn.onclick = () => {
        mm.pinnedId = sel.id;
        this.customPin = { ...sel.pin };
        this.toast(`Compass pinned: ${sel.pin.label}`);
        this.refreshLedger();
      };
    }
  }

  _renderDialogue(snap) {
    const { npcId, shopMode, replyText } = this.activeDialogue;
    const rpg = snap.rpg;
    const dir = snap.director;
    const inv = snap.inventory;
    const npc = NPC_DIALOGUES[npcId] || NPC_DIALOGUES.sheriff_vance;

    if (shopMode) {
      const mult = rpg.getPriceMultiplier ? rpg.getPriceMultiplier() : 1.0;
      this.ledgerBodyEl.innerHTML = `
        <div class="ledger-summary-bar">
          <span><img src="${UI_ICO}/nav_trade.svg" class="ui-ico" alt=""> <b>Frontier Assay &amp; Barter</b></span>
          <span><img src="${UI_ICO}/stat_purse.svg" class="ui-ico-sm" alt=""> Your Gold: <b>$${dir.gold}</b></span>
          <span>Barter Skill: <b>${Math.round(rpg.skills.barter)}</b></span>
          <button class="ww-btn-sm" id="btn-back-talk">Back to Parley</button>
        </div>
        <div class="ledger-split-2">
          <div class="ledger-col">
            <h4><img src="${UI_ICO}/nav_trade.svg" class="ui-ico" alt=""> ${npc.name} — Frontier Stock (Buy)</h4>
            <div class="inv-list">
            ${BARTER_STOCK.map((itemId) => {
              const def = ITEM_DEFS[itemId];
              if (!def) return '';
              const qty = def.cat === 'ammo' ? 8 : 1;
              const price = Math.max(2, Math.round(def.value * qty * mult));
              return `<div class="inv-row">
                <img src="${itemSpriteUrl(itemId)}" alt="" class="ui-ico-lg" style="background:rgba(14,8,6,0.8);border:1px solid #8a5e28;border-radius:3px;padding:3px;" />
                <div class="inv-main" style="flex:1;"><span class="inv-name">${def.name} ×${qty}</span><div class="inv-desc">${def.desc}</div></div>
                <button class="ww-btn-sm" data-buy="${itemId}" data-price="${price}" data-qty="${qty}">Buy $${price}</button>
              </div>`;
            }).join('')}
            </div>
          </div>
          <div class="ledger-col">
            <h4><img src="${UI_ICO}/nav_satchel.svg" class="ui-ico" alt=""> Your Satchel (Sell)</h4>
            <div class="inv-list">
            ${inv.items.filter((s) => ITEM_DEFS[s.id] && ITEM_DEFS[s.id].cat !== 'weapons' && ITEM_DEFS[s.id].cat !== 'tools').map((s) => {
              const def = ITEM_DEFS[s.id];
              const sp = Math.max(2, Math.round(def.value * 0.65));
              return `<div class="inv-row">
                <img src="${itemSpriteUrl(s.id)}" alt="" class="ui-ico-md" />
                <div class="inv-main" style="flex:1;"><span class="inv-name">${def.name} ×${s.qty}</span></div>
                <button class="ww-btn-sm" data-sell="${s.id}" data-price="${sp}">Sell 1 ($${sp})</button>
              </div>`;
            }).join('')}
            </div>
          </div>
        </div>`;
      this.ledgerBodyEl.querySelector('#btn-back-talk').onclick = () => {
        this.activeDialogue.shopMode = false; this.refreshLedger();
      };
      this.ledgerBodyEl.querySelectorAll('[data-buy]').forEach((b) => {
        b.onclick = () => {
          const price = Number(b.dataset.price), qty = Number(b.dataset.qty);
          if (dir.gold < price) { this.toast('Not enough gold!'); return; }
          dir.gold -= price; inv.add(b.dataset.buy, qty);
          rpg.skills.barter = Math.min(100, rpg.skills.barter + 1);
          this.toast(`Bought ${ITEM_DEFS[b.dataset.buy].name} ×${qty}!`);
          this.refreshLedger();
        };
      });
      this.ledgerBodyEl.querySelectorAll('[data-sell]').forEach((b) => {
        b.onclick = () => {
          const price = Number(b.dataset.price);
          if (inv.remove(b.dataset.sell, 1)) { dir.gold += price; this.toast(`Sold for $${price}.`); this.refreshLedger(); }
        };
      });
      return;
    }

    // AUTHENTIC PATHOLOGIC 1 CLASSIC HD CINEMATIC LETTERBOX DIALOGUE!
    const nodeId = this.activeDialogue.nodeId || 'root';
    const node = (npc.nodes && (npc.nodes[nodeId] || npc.nodes.root)) || { text: npc.greeting, options: npc.options };
    const nodeOpts = node.options || [];
    const baseText = typeof node.text === 'function' ? node.text(rpg, inv, dir) : (node.text || '');
    const bodyText = replyText || baseText;
    const hasBarterOpt = nodeOpts.some((o) => o.openBarter);
    const hasCloseOpt = nodeOpts.some((o) => o.close);
    const hist = this.activeDialogue.history || [];
    const logLines = hist.slice(-3);

    this.ledgerBodyEl.innerHTML = `
      <div class="p1-shell dlg-box" data-dlg-node="${nodeId}" data-dlg-turns="${this.activeDialogue.turns || 0}">
        <div class="p1-top-bar">
          ${logLines.length === 0
            ? `<div class="p1-log-line"><span class="p1-log-spk">${npc.name}</span><span>${npc.role} — Parley underway.</span></div>`
            : logLines.map((l) => `<div class="p1-log-line"><span class="p1-log-spk">${l.speaker}</span><span>${l.text}</span></div>`).join('')}
        </div>
        <div class="p1-open-stage"></div>
        <div class="p1-bottom-bar">
          <div class="p1-portrait-col">
            <div class="p1-portrait-frame">
              <img class="npc-spr" src="${npcPortraitUrl(npcId)}" alt="${npc.name}" />
              <img class="cameo-overlay" src="${UI_FRM}/panel_dialogue_cameo.svg" alt="" />
            </div>
            <div class="p1-npc-name">${npc.name}</div>
            <div class="p1-npc-role">${npc.role}</div>
          </div>
          <div class="p1-dialog-col">
            <div class="p1-speech dlg-text">"${bodyText}"</div>
            <div class="p1-choices dlg-choices">
              ${nodeOpts.map((opt, idx) => {
                const sc = opt.skillCheck;
                const tag = sc ? `[${sc.skill.toUpperCase()} ${Math.round(rpg.skills[sc.skill])}/${sc.req}] ` : '';
                const cleanLbl = sc ? opt.label.replace(/^\[[^\]]+\]\s*/, '') : opt.label;
                return `<button class="p1-choice dlg-choice-btn" data-choice="${idx}" data-opt-id="${opt.id}"><span class="p1-num">${idx + 1}.</span>${tag}${cleanLbl}</button>`;
              }).join('')}
              ${hasBarterOpt ? '' : `<button class="p1-choice dlg-choice-btn" id="btn-open-barter"><span class="p1-num">${nodeOpts.length + 1}.</span>[Barter] Show me your frontier stock.</button>`}
              ${hasCloseOpt ? '' : `<button class="p1-choice dlg-choice-btn" id="btn-close-dlg"><span class="p1-num">${nodeOpts.length + (hasBarterOpt ? 1 : 2)}.</span>I should be riding on. [Leave]</button>`}
            </div>
          </div>
        </div>
      </div>
    `;

    this.ledgerBodyEl.querySelectorAll('[data-choice]').forEach((b) => {
      b.onclick = () => {
        const opt = nodeOpts[Number(b.dataset.choice)];
        if (!opt) return;
        if (opt.close) { this.closeLedger(); return; }
        if (opt.openBarter) { this.activeDialogue.shopMode = true; this.refreshLedger(); return; }
        const sc = opt.skillCheck;
        const passed = !sc || (rpg.skills[sc.skill] >= sc.req);
        let customReply = null;
        if (typeof opt.effect === 'function') {
          customReply = opt.effect(rpg, inv, passed, dir);
        }
        this.activeDialogue.history = this.activeDialogue.history || [];
        this.activeDialogue.history.push({ speaker: 'Drifter', text: opt.label.replace(/^\[[^\]]+\]\s*/, '') });
        if (customReply) this.activeDialogue.history.push({ speaker: npc.name, text: customReply });
        if (npcId.includes('sheriff') || npcId.includes('vance')) {
          rpg.worldStates = rpg.worldStates || {};
          rpg.worldStates.talkedMarshal = true;
        }
        this.activeDialogue.turns = (this.activeDialogue.turns || 0) + 1;
        if (opt.nextNode && npc.nodes && npc.nodes[opt.nextNode]) {
          this.activeDialogue.nodeId = opt.nextNode;
          this.activeDialogue.replyText = customReply || null;
        } else {
          this.activeDialogue.replyText = customReply;
        }
        this.refreshLedger();
      };
    });
    const barterBtn = this.ledgerBodyEl.querySelector('#btn-open-barter');
    if (barterBtn) barterBtn.onclick = () => { this.activeDialogue.shopMode = true; this.refreshLedger(); };
    const closeDlgBtn = this.ledgerBodyEl.querySelector('#btn-close-dlg');
    if (closeDlgBtn) closeDlgBtn.onclick = () => this.closeLedger();
  }

  // Crisp world-lit retro pixel-art weapon compositing:
  // Tints at NATIVE sprite resolution (never clamping/squishing widescreen 489px HND sprites!)
  // then blits with nearest-neighbor integer snapping for razor-sharp Doom pixel art!
  _drawLitWeaponSprite(ctx, img, dx, dy, dw, dh, lightRgb, muzzleBoost = 0, mirror = false) {
    const nw = Math.max(1, img.naturalWidth || img.width || 1);
    const nh = Math.max(1, img.naturalHeight || img.height || 1);
    const wc = this._wepCtx;
    if (this._wepBuf.width < nw || this._wepBuf.height < nh) {
      this._wepBuf.width = Math.max(512, nw);
      this._wepBuf.height = Math.max(512, nh);
    }
    wc.clearRect(0, 0, nw, nh);
    wc.save();
    wc.imageSmoothingEnabled = false;
    if (mirror) {
      wc.translate(nw, 0);
      wc.scale(-1, 1);
    }
    wc.drawImage(img, 0, 0, nw, nh);
    // Multiply by live outdoor/dusk/night/dungeon ambient+sun lighting (+ warm muzzle flash bounce)
    const lr = Math.min(255, Math.round(Math.min(1.18, (lightRgb?.[0] ?? 0.96) + muzzleBoost * 0.42) * 255));
    const lg = Math.min(255, Math.round(Math.min(1.14, (lightRgb?.[1] ?? 0.92) + muzzleBoost * 0.34) * 255));
    const lb = Math.min(255, Math.round(Math.min(1.08, (lightRgb?.[2] ?? 0.86) + muzzleBoost * 0.18) * 255));
    wc.globalCompositeOperation = 'multiply';
    wc.fillStyle = `rgb(${lr},${lg},${lb})`;
    wc.fillRect(0, 0, nw, nh);
    // Clip multiply tint strictly back to original crisp sprite alpha silhouette!
    wc.globalCompositeOperation = 'destination-in';
    wc.drawImage(img, 0, 0, nw, nh);
    wc.restore();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowColor = 'rgba(8, 4, 2, 0.34)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    ctx.drawImage(this._wepBuf, 0, 0, nw, nh, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
    ctx.restore();
  }

  // ============================================================================
  // LIVE FRAME HUD + REAL HIGH NOON DRIFTER MULTI-FRAME WEAPON RENDERER
  // ============================================================================
  renderFrame(dt, state) {
    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);

    const {
      director, weapons, inventory: inv, playerPos, yaw, timeStr, regionName,
      interactPrompt, harvestTarget, inDungeon, moveBob, buildMode, weaponLight, dungeonInfo, hndOptions,
    } = state;
    const opts = hndOptions || { hatOverlay: true, reloadMarquee: true };

    // 1. Quickdraw Vignette, Basilissa Aura, Damage Flash & ULTRAKILL Parry Impact Flash!
    if (weapons.quickdrawActive) {
      const grad = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.2, W * 0.5, H * 0.5, W * 0.7);
      grad.addColorStop(0, 'rgba(255, 200, 80, 0.05)');
      grad.addColorStop(1, 'rgba(130, 62, 12, 0.44)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }
    if (weapons.parryFlash > 0) {
      ctx.fillStyle = `rgba(255, 244, 196, ${Math.min(0.45, weapons.parryFlash * 1.4)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffe57f';
      ctx.font = 'bold 24px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('PARRY!', W * 0.5, H * 0.38);
    }
    if (weapons.basilissaTimer > 0) {
      ctx.strokeStyle = `rgba(255, 70, 40, ${0.45 + Math.sin(performance.now() * 0.015) * 0.2})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, W - 10, H - 10);
    }
    // 1B. SUBTLE DIRECTIONAL DAMAGE INDICATOR (Section 5 — Replaces generic red screen flash!)
    if (director.damageIndicators && director.damageIndicators.length > 0) {
      this._drawDirectionalDamage(ctx, W, H, yaw, playerPos, director.damageIndicators);
    }

    // 2. AUTHENTIC HIGH NOON DRIFTER v1.2c GZDOOM 320x200 `grAb` PSPRITE RENDERER!
    //    Universal Doom PSprite coordinate mapping for EVERY weapon, widescreen sprite,
    //    whip sweep, revolver spin, fan-the-hammer, quickdraw, hat-throw & survival tool:
    //      dx = virtualOriginX + (-xoff) * psScale
    //      dy = virtualOriginY + (-yoff + yAdjust) * psScale
    const dualDraw = weapons.getDualDrawInfo ? weapons.getDualDrawInfo() : null;
    const draw = dualDraw ? null : weapons.getDrawInfo();
    const whipDraw = weapons.getWhipOverlayDrawInfo ? weapons.getWhipOverlayDrawInfo() : null;
    // Drop primary firearm COMPLETELY below viewport during whip lash so it NEVER clips behind the whip!
    const whipDipY = whipDraw ? Math.round(H * 0.62) : 0;

    const slideRoll = weapons.slideTimer > 0 ? -0.14 : 0;
    const psScale = (H / 200) * 0.86; // Faithful HND GZDoom scale (vs compact 0.62 tool/dual fallback)
    const virtualOriginX = (W - 320 * psScale) * 0.5;
    const virtualOriginY = H - 200 * psScale;
    const bobX = Math.sin(moveBob * 0.5) * 6.5;
    const bobY = Math.abs(Math.cos(moveBob * 0.5)) * 5.2 + (weapons.drawProgress < 1 ? (1 - weapons.drawProgress) * 140 : 0) + whipDipY;
    const wLight = weaponLight || [0.96, 0.92, 0.85];

    if (dualDraw) {
      ctx.save();
      if (slideRoll !== 0) {
        ctx.translate(W * 0.5, H * 0.72); ctx.rotate(slideRoll); ctx.translate(-W * 0.5, -H * 0.72);
      }
      const smgScale = (H / 200) * 0.74;
      const drawHand = (hand, cxFrac, mirror) => {
        const w = hand.w * smgScale;
        const h = hand.h * smgScale;
        const hx = W * cxFrac + bobX * (mirror ? 0.8 : 1.0);
        const hy = H - h - 10 + bobY + hand.recoil * 16;
        if (hand.muzzleFlash > 0.15) {
          const mg = ctx.createRadialGradient(hx, hy + h * 0.16, 4, hx, hy + h * 0.16, 56 * hand.muzzleFlash);
          mg.addColorStop(0, `rgba(255, 245, 190, ${0.70 * hand.muzzleFlash})`);
          mg.addColorStop(1, 'rgba(255, 140, 20, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(hx, hy + h * 0.16, 58 * hand.muzzleFlash, 0, Math.PI * 2); ctx.fill();
        }
        this._drawLitWeaponSprite(ctx, hand.img, hx - w * 0.5, hy, w, h, wLight, hand.muzzleFlash || 0, mirror);
      };
      drawHand(dualDraw.left, 0.35, true);
      drawHand(dualDraw.right, 0.65, false);
      ctx.restore();
    } else if (draw && draw.img) {
      ctx.save();
      if (slideRoll !== 0) {
        ctx.translate(W * 0.5, H * 0.72);
        ctx.rotate(slideRoll);
        ctx.translate(-W * 0.5, -H * 0.72);
      }
      const wepScale = draw.isTool ? (H / 200) * 0.62 : psScale;
      const originX = (W - 320 * wepScale) * 0.5;
      const originY = H - 200 * wepScale;
      const yAdj = draw.yAdjust ?? 12;
      const dw = draw.w * wepScale;
      const dh = draw.h * wepScale;
      let dx = originX + (-draw.xoff) * wepScale + bobX;
      let dy = originY + (-draw.yoff + yAdj) * wepScale + bobY + (weapons.recoilKick * 8);
      // Center gloved holster-hand stance cleanly during active Quickdraw Deadeye (qdrwe0.png)
      if (draw.seq === 'revolver_quickdraw') {
        const qScale = (H / 220) * 0.84;
        const qw = draw.w * qScale;
        const qh = draw.h * qScale;
        dx = W * 0.54 - qw * 0.38 + bobX * 0.4;
        dy = H - qh + 12 + bobY * 0.4;
        this._drawLitWeaponSprite(ctx, draw.img, dx, dy, qw, qh, [1.08, 0.96, 0.74], 0.14, false);
      } else {
        if (weapons.muzzleFlash > 0.25 && weapons.getWeaponDef().kind === 'gun') {
          const mx = dx + dw * 0.48;
          const my = dy + dh * 0.14;
          const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 64 * weapons.muzzleFlash);
          mg.addColorStop(0, `rgba(255, 244, 192, ${0.60 * weapons.muzzleFlash})`);
          mg.addColorStop(1, 'rgba(255, 130, 25, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(mx, my, 64 * weapons.muzzleFlash, 0, Math.PI * 2); ctx.fill();
        }
        this._drawLitWeaponSprite(ctx, draw.img, dx, dy, dw, dh, wLight, weapons.muzzleFlash || 0, false);
      }
      ctx.restore();
    }

    // 2A. Dedicated Quick-Melee Tekaiti Bullwhip (+ Bone Whip!) — Edge-Anchored Flush Sweep (ZERO cut edges!)
    if (whipDraw && whipDraw.img) {
      ctx.save();
      const prog = Math.max(0, Math.min(1, whipDraw.progress ?? 0.5));
      // Full-frame HND proportions anchored FLUSH to bottom & outer side edge so the leather wrist/forearm
      // emerges naturally off-screen with ZERO visible floating crop outline!
      const whipScale = Math.max((H / 185) * 0.94, (W / 380) * 0.82);
      const dw = whipDraw.w * whipScale;
      const dh = whipDraw.h * whipScale;
      // Anchor flush to viewport outer border (left-bottom on left swing, right-bottom on right swing!)
      const dx = whipDraw.isRightSwing
        ? Math.round(W - dw + Math.max(8, dw * 0.03) - Math.sin(prog * Math.PI) * W * 0.06)
        : Math.round(-Math.max(8, dw * 0.03) + Math.sin(prog * Math.PI) * W * 0.06);
      const dy = Math.round(H - dh + Math.max(10, dh * 0.04));

      // Crisp golden/crimson lash motion arc across crosshair during strike frames!
      if (prog > 0.16 && prog < 0.84) {
        const arcAlpha = Math.sin(((prog - 0.16) / 0.68) * Math.PI) * (whipDraw.parried ? 0.85 : 0.48);
        ctx.strokeStyle = whipDraw.boneMode
          ? `rgba(255, 92, 68, ${arcAlpha.toFixed(3)})`
          : `rgba(255, 214, 110, ${arcAlpha.toFixed(3)})`;
        ctx.lineWidth = whipDraw.parried ? 5.5 : 3.2;
        ctx.beginPath();
        const xStart = whipDraw.isRightSwing ? W * 0.82 : W * 0.18;
        const xEnd = whipDraw.isRightSwing ? W * 0.20 : W * 0.80;
        ctx.moveTo(xStart, H * 0.68);
        ctx.quadraticCurveTo(W * 0.5, H * 0.44, xEnd, H * 0.52);
        ctx.stroke();
      }

      this._drawLitWeaponSprite(ctx, whipDraw.img, dx, dy, dw, dh, wLight, whipDraw.parried ? 0.85 : (whipDraw.boneMode ? 0.38 : 0.16), false);
      ctx.restore();
    }

    // 2B. Golden Deadeye Timer Bar & Locked Targets Counter (drawn ABOVE weapon sprites, cleanly above hotbar!)
    if (weapons.quickdrawActive) {
      const lockedNow = (director.enemies || []).filter((e) => e.lockedTarget).length;
      const maxTargets = weapons.quickdrawMaxTargets || 8;
      const qFrac = Math.max(0, Math.min(1, (weapons.quickdrawTimer || 0) / (weapons.quickdrawMaxTime || 4.5)));
      const barW = 304, barH = 8, bx = (W - barW) * 0.5, by = H - 96;
      ctx.save();
      ctx.fillStyle = 'rgba(20, 11, 4, 0.88)';
      ctx.fillRect(bx - 8, by - 23, barW + 16, 40);
      ctx.strokeStyle = '#e6b244';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx - 8, by - 23, barW + 16, 40);
      ctx.fillStyle = '#ffe28a';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`DEADEYE · ${lockedNow}/${maxTargets} LOCKED · [LMB] FIRE · [Q] CANCEL`, W * 0.5, by - 7);
      ctx.fillStyle = 'rgba(70, 42, 12, 0.92)';
      ctx.fillRect(bx, by, barW, barH);
      ctx.fillStyle = qFrac < 0.25 ? '#ff5f38' : '#ffd257';
      ctx.fillRect(bx, by, Math.round(barW * qFrac), barH);
      ctx.restore();
    }

    // 2B. ORIGINAL WEIRD WEST FULLSCREEN OVERLAYS (Hat Brim / Brass Scope / Cursed Mask Horns)
    if (weapons.bowZoom) {
      const scop = this._uiImgs.get('zoom_scope');
      if (scop) {
        ctx.save();
        const sz = Math.min(W, H) * 0.84;
        ctx.drawImage(scop, Math.round((W - sz) * 0.5), Math.round((H - sz) * 0.5), Math.round(sz), Math.round(sz));
        ctx.restore();
      }
    }
    if (weapons.basilissaActive || weapons.basilissaTimer > 0) {
      const horns = this._uiImgs.get('mask_horns');
      if (horns) {
        ctx.save();
        ctx.globalAlpha = 0.86;
        ctx.drawImage(horns, 0, 0, W, H);
        ctx.restore();
      }
    } else if (!weapons.hatActive && opts.hatOverlay) {
      const hatImg = this._uiImgs.get('hat_brim');
      if (hatImg) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(hatImg, 0, 0, W, H);
        ctx.restore();
      }
    }
    // (Saloon ★ RELOAD ★ Marquee is rendered as a crisp anchored DOM badge above #hud-weapon-plate
    //  so it tracks every plate height & resolution cleanly without per-frame layout reflow!)

    // Crisp toggleable ULTRAKILL Parry Rim Flash + Style Banner (subtle, never blinding!)
    if (weapons.parryFlash > 0.01) {
      ctx.save();
      const alpha = Math.min(0.28, weapons.parryFlash * 1.15);
      ctx.strokeStyle = `rgba(255, 224, 110, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, W - 10, H - 10);
      ctx.restore();
    }
    if (weapons.parryBannerTimer > 0.01 && weapons.parryBannerText) {
      ctx.save();
      const a = Math.min(1, weapons.parryBannerTimer * 2.0);
      ctx.globalAlpha = a;
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1b1108';
      ctx.fillText(weapons.parryBannerText, W * 0.5 + 2, H * 0.34 + 2);
      ctx.fillStyle = '#ffd966';
      ctx.fillText(weapons.parryBannerText, W * 0.5, H * 0.34);
      ctx.restore();
    }

    // 2B. Survivalism 3D Ghost Blueprint Construction Banner (when [B] Build Mode active!)
    if (buildMode && buildMode.active) {
      const bp = buildMode.blueprint;
      const bw = 540, bh = 58, bx = (W - bw) * 0.5, by = H - 150;
      ctx.save();
      ctx.fillStyle = 'rgba(18, 12, 8, 0.88)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = buildMode.valid ? '#4cd964' : '#ff4d4d';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = '#f8e6c2';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      const costStr = Object.entries(bp.cost).map(([k, q]) => `${q}× ${ITEM_DEFS[k]?.name || k}`).join(', ');
      const deg = Math.round(((buildMode.rotY * 180 / Math.PI) % 360 + 360) % 360);
      ctx.fillText(`BUILD MODE: ${bp.name} (${deg}°) — Cost: ${costStr}`, W * 0.5, by + 20);
      ctx.fillStyle = buildMode.valid ? '#78f08a' : '#ff7b7b';
      ctx.font = '12px Georgia, serif';
      const statusStr = buildMode.valid
        ? 'VALID GROUND — [LMB] Construct · [R] Rotate 45° · [Q/E] Cycle Blueprint · [B] Exit'
        : `CANNOT BUILD: ${buildMode.reason || 'Blocked'} · [R] Rotate · [Q/E] Cycle · [B] Exit`;
      ctx.fillText(statusStr, W * 0.5, by + 42);
      ctx.restore();
    }

    // 3. 2D Wood-Chip / Ore-Spark / Muzzle Particles
    for (let i = this.particles2d.length - 1; i >= 0; i--) {
      const p = this.particles2d[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles2d.splice(i, 1); continue; }
      p.vy += 480 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }

    // 4. Subtle Engraved Brass Iron-Sight Reticle + Hitmarker + Quickdraw Ring
    const cx = W * 0.5, cy = H * 0.5;
    const retImg = this._uiImgs.get('reticle');
    if (retImg) {
      const rSz = weapons.quickdrawActive ? 42 : 30;
      ctx.save();
      ctx.globalAlpha = weapons.quickdrawActive ? 0.96 : 0.86;
      ctx.drawImage(retImg, Math.round(cx - rSz * 0.5), Math.round(cy - rSz * 0.5), rSz, rSz);
      ctx.restore();
    } else {
      ctx.strokeStyle = weapons.quickdrawActive ? '#ffd659' : 'rgba(255, 240, 200, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, weapons.quickdrawActive ? 14 : 3.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (weapons.quickdrawActive) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 214, 89, 0.82)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (director.hitMarker > 0) {
      ctx.strokeStyle = '#ff4b36';
      ctx.lineWidth = 2.2;
      for (const [sx, sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]) {
        ctx.beginPath(); ctx.moveTo(cx + sx * 6, cy + sy * 6); ctx.lineTo(cx + sx * 13, cy + sy * 13); ctx.stroke();
      }
    }

    // 5. Survivalism Real Tree / Ore Vein Harvest Progress Bar
    if (harvestTarget && harvestTarget.hp < harvestTarget.maxHp) {
      const pct = Math.max(0, harvestTarget.hp / harvestTarget.maxHp);
      const bw = 210, bh = 10, bx = cx - bw * 0.5, by = cy + 28;
      ctx.fillStyle = 'rgba(18, 12, 8, 0.82)';
      ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
      ctx.fillStyle = harvestTarget.kind === 'tree' ? '#c98838' : '#7ec2df';
      ctx.fillRect(bx, by, bw * pct, bh);
      ctx.fillStyle = '#f8e6c2';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${harvestTarget.label} — ${Math.round(pct * 100)}%`, cx, by - 6);
    }

    // 6. Top Compass Ribbon (Minimal Red Dead + Skyrim Frontier Compass)
    this._drawCompass(ctx, W, yaw, playerPos, director);

    // 6B. Developer Navigation & Collider Debug Overlay ([F3] toggle!)
    if (state.showNavDebug) {
      this._drawNavDebug(ctx, W, H, state);
    }

    // 7. Center Toast Banner
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.toastTimer * 2);
      ctx.font = 'bold 14px Georgia, serif';
      const tw = ctx.measureText(this.toastText).width + 32;
      ctx.fillStyle = 'rgba(20, 12, 7, 0.88)';
      ctx.fillRect(cx - tw * 0.5, 96, tw, 30);
      ctx.strokeStyle = '#c89242';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cx - tw * 0.5, 96, tw, 30);
      ctx.fillStyle = '#f6dfb0';
      ctx.textAlign = 'center';
      ctx.fillText(this.toastText, cx, 116);
      ctx.restore();
    }

    // 8. Update DOM RDR-Inspired Non-Overlapping Western HUD Plates
    if (this.hudTopEl) {
      const qdTxt = weapons.quickdrawActive ? ' · QUICKDRAW DEADEYE' : '';
      const maskTxt = weapons.basilissaTimer > 0 ? ` · BASILISSA ${weapons.basilissaTimer.toFixed(0)}s` : '';
      this.hudTopEl.textContent = `${regionName} · ${timeStr}${inDungeon ? ' · DOOM INFINITE DEPTHS' : ''}${qdTxt}${maskTxt}`;
    }

    if (this.hudBountyEl) {
      const ab = director.getActiveBounty ? director.getActiveBounty() : null;
      if (ab && ab.status !== 'claimed') {
        const dist = Math.round(Math.hypot(ab.wx - playerPos.x, ab.wz - playerPos.z));
        this.hudBountyEl.classList.remove('hidden');
        this.hudBountyEl.classList.toggle('ready', ab.status === 'completed');
        this.hudBountyEl.textContent = ab.status === 'completed'
          ? `★ BOUNTY SLAIN: ${ab.title} — Return to Bounty Board for $${ab.rewardGold}`
          : `☠ WANTED: ${ab.title} · ${ab.locName} (${dist}m)`;
      } else {
        this.hudBountyEl.classList.add('hidden');
      }
    }

    if (this.hudDungeonEl) {
      if (inDungeon && dungeonInfo) {
        this.hudDungeonEl.classList.remove('hidden');
        const keyTxt = dungeonInfo.hasSkullKey
          ? '<span class="di-ok">✓ SKULL KEY ACQUIRED</span>'
          : '<span class="di-warn">☐ FIND SKULL KEY</span>';
        const exitTxt = dungeonInfo.bossDefeated
          ? '<span class="di-ok">✓ EXIT UNLOCKED</span>'
          : (dungeonInfo.doorUnlocked ? '<span class="di-warn">☐ DEFEAT GUARDIAN</span>' : 'Locked');
        this.hudDungeonEl.innerHTML = `
          <div class="di-hdr">${dungeonInfo.title} · Floor ${dungeonInfo.floor}</div>
          <div>Curse: <b style="color:#e6a36c">${dungeonInfo.curseLabel}</b> · Souls: <b style="color:#8fd9e8">${director.soulShards || 0}</b></div>
          <div>Trial: <b>${dungeonInfo.challengeLabel || "Slayer's Purge"}</b> · Rooms: <b>${dungeonInfo.roomsDiscovered}/${dungeonInfo.totalRooms}</b> · Foes: <b>${dungeonInfo.enemiesAlive}</b></div>
          <div>${keyTxt} · Switches: <b>${dungeonInfo.switchesPulled}/${dungeonInfo.totalSwitches}</b> · Secret: <b>${dungeonInfo.secretFound ? 'Found' : 'Hidden'}</b></div>
          <div>Exit Gate: ${exitTxt} · Limbo Altar in Entry</div>
        `;
      } else {
        this.hudDungeonEl.classList.add('hidden');
      }
    }

    if (this.hudVitalsEl) {
      const eqArmor = state.equipment?.getArmor?.();
      const armCur = Math.round(state.equipment?.armorDurability ?? 0);
      const armMax = eqArmor?.maxDurability ?? 60;
      const hpNow = Math.round(director.hp);
      const hpLow = hpNow <= Math.round(director.maxHp * 0.3);
      const statusPills = [];
      if ((director.bleedRate || 0) > 0.05) {
        statusPills.push(`<span class="vp-status-pill"><img src="${UI_ICO}/status_bleed.svg" class="ui-ico-sm" alt="">BLEEDING (${director.bandages ?? 0} [H])</span>`);
      }
      if (weapons.quickdrawActive) {
        statusPills.push(`<span class="vp-status-pill quickdraw"><img src="${UI_ICO}/status_quickdraw.svg" class="ui-ico-sm" alt="">DEADEYE</span>`);
      }
      if (weapons.basilissaActive || weapons.basilissaTimer > 0) {
        statusPills.push(`<span class="vp-status-pill curse"><img src="${UI_ICO}/status_hex.svg" class="ui-ico-sm" alt="">BASILISSA</span>`);
      }
      const statusHtml = statusPills.length ? `<div class="vp-status-strip">${statusPills.join('')}</div>` : '';
      const vitalsHtml = `
        ${statusHtml}
        <div class="vp-plate-hdr">
          <span>DRIFTER</span>
          <span>LV.${director.level}</span>
        </div>
        <div class="vp-core-wells">
          <div class="vp-well hnd-medallion" title="Health">
            <img src="${UI_ICO}/stat_health.svg" alt="HP">
            <div><div class="vp-val ${hpLow ? 'low' : ''}">${hpNow}</div><div class="vp-sub">/${director.maxHp} HP</div></div>
          </div>
          <div class="vp-well hnd-medallion" title="${eqArmor?.name || 'Armor'}">
            <img src="${UI_ICO}/stat_armor.svg" alt="ARM">
            <div><div class="vp-val">${armCur}</div><div class="vp-sub">/${armMax} ARM</div></div>
          </div>
        </div>
        <div class="vp-needs-trough">
          ${renderMapmoNeedSvg('stm', 'stamina', director.stamina, false)}
          ${renderMapmoNeedSvg('hgr', 'hunger', director.hunger, false)}
          ${renderMapmoNeedSvg('omn', 'omen', director.pressure, true)}
          <span class="vp-purse-mini" title="Frontier Purse"><img src="${UI_ICO}/stat_purse.svg" class="ui-ico-sm" alt="">$${director.gold}</span>
          ${(director.soulShards || 0) > 0 ? `<span class="vp-purse-mini" style="color:#8af0e6;" title="Soul Shards"><img src="${UI_ICO}/stat_souls.svg" class="ui-ico-sm" alt="">${director.soulShards}</span>` : `<span class="vp-purse-mini" title="${weapons.hatActive ? 'Hat Thrown' : 'Hat Worn'}" style="opacity:${weapons.hatActive ? 0.45 : 0.92};"><img src="${UI_ICO}/stat_hat.svg" class="ui-ico-sm" alt=""></span>`}
        </div>
      `;
      if (this._lastVitalsHtml !== vitalsHtml) {
        this._lastVitalsHtml = vitalsHtml;
        this.hudVitalsEl.innerHTML = vitalsHtml;
      }
    }

    if (this.hudWeaponEl) {
      const def = weapons.getWeaponDef();
      const ammoReserve = def.ammoItem ? state.inventory.count(def.ammoItem) : '∞';
      // 3 Original Engraved Brass Deadeye Cartridge Charge Pips!
      const qdCh = weapons.qdCharges ?? 3;
      const qdPipsHtml = [0, 1, 2].map((i) => {
        const fill = Math.max(0, Math.min(1, qdCh - i));
        const charged = fill >= 0.99;
        const src = charged ? `${UI_FRM}/hud_qd_pip_full.svg` : `${UI_FRM}/hud_qd_pip_empty.svg`;
        return `<img src="${src}" class="qd-pip-ico ${charged ? 'charged' : ''}" alt="QD">`;
      }).join('');
      const ammoIcoUrl = ammoIconSvg(def);
      const wepIcoUrl = weaponIconSvg(def.id || def.key);
      let cylHtml = '';
      let cylSvg = '';
      if (def.key === 'revolver') {
        const dots = weapons.cylinder.map((c, idx) => {
          const cls = c === 'lead' ? 'c-lead' : c === 'silver' ? 'c-silver' : c === 'salt' ? 'c-salt' : c === 'spent' ? 'c-spent' : 'c-empty';
          return `<span class="cyl-dot ${cls} ${idx === weapons.cylIndex ? 'cur' : ''}" title="${c}"></span>`;
        }).join('');
        // Live Rotating Engraved Brass 8-Chamber Revolver Cylinder Gauge inside Medallion Well!
        const chColors = { lead: '#e0a63e', silver: '#a8e3ff', salt: '#f4efe0', spent: '#52391f', empty: '#1a1109' };
        const chambers = weapons.cylinder.map((c, idx) => {
          const ang = ((idx - weapons.cylIndex) / weapons.cylinder.length) * Math.PI * 2 - Math.PI * 0.5;
          const cx0 = (25 + Math.cos(ang) * 14.5).toFixed(1);
          const cy0 = (25 + Math.sin(ang) * 14.5).toFixed(1);
          const isCur = idx === weapons.cylIndex;
          return `<circle cx="${cx0}" cy="${cy0}" r="${isCur ? 4.2 : 3.5}" fill="${chColors[c] || '#1a1109'}" stroke="${isCur ? '#fff0a8' : '#7a5422'}" stroke-width="${isCur ? 1.6 : 1}" />`;
        }).join('');
        cylSvg = `<svg class="wp-cyl-svg" viewBox="0 0 50 50" aria-label="Revolver Cylinder"><circle cx="25" cy="25" r="22" fill="#24160d" stroke="#c8923a" stroke-width="2"/><circle cx="25" cy="25" r="5" fill="#9a6c2a" stroke="#ffe49c" stroke-width="1"/>${chambers}</svg>`;
        const ammoInfo = AMMO_TYPES[weapons.selectedAmmoType];
        cylHtml = `<div class="cyl-row">${dots}<span class="cyl-tag">${ammoInfo.label}${weapons.isFanning ? ' · FAN' : (weapons.revolverCocked ? ' · COCKED' : '')}</span></div>`;
      } else {
        cylHtml = `<div class="cyl-row"><span class="cyl-tag">${def.kind === 'gun' ? 'READY TO FIRE' : 'FRONTIER TOOL'}</span></div>`;
      }
      const eqWepMods = state.equipment?.getWeaponModifiers?.(def.key);
      const displayWepName = eqWepMods?.assemblyName
        ? `★ ${eqWepMods.assemblyName}`
        : (eqWepMods?.codes?.length ? `${def.name} [${eqWepMods.codes.join('')}]` : def.name);
      const stLabel = weapons.quickdrawActive ? 'DEADEYE' : (weapons.basilissaActive ? 'BASILISSA' : (weapons.isFanning ? 'FAN-FIRE' : weapons.state.toUpperCase()));
      const showReloadMarquee = !!(opts.reloadMarquee && weapons.needsReload && weapons.needsReload(state.inventory));
      const reloadMarqueeHtml = showReloadMarquee
        ? `<img src="${UI_FRM}/hud_reload_stamp.svg" class="hnd-reload-marquee" alt="RELOAD">`
        : '';
      const weaponHtml = `
        ${reloadMarqueeHtml}
        <div class="wp-qd-bar">
          <span class="wp-qd-lbl">DEADEYE</span>
          <span class="wp-qd-pips">${qdPipsHtml}</span>
        </div>
        <div class="wp-medallion-slot">
          ${cylSvg || `<img src="${wepIcoUrl}" class="wp-emblem-ico" alt="${def.name}">`}
        </div>
        <div class="wp-bay">
          <div class="wp-title" title="${displayWepName}">${displayWepName}</div>
          <div class="wp-ammo-row">
            <img src="${ammoIcoUrl}" class="wp-ammo-ico" alt="">
            <span class="wp-ammo">${def.mag > 0 ? `${weapons.magAmmo[def.key] ?? 0} / ${ammoReserve}` : ammoReserve}</span>
            <span class="wp-st">${stLabel}</span>
          </div>
          ${cylHtml}
        </div>
      `;
      if (this._lastWeaponHtml !== weaponHtml) {
        this._lastWeaponHtml = weaponHtml;
        this.hudWeaponEl.innerHTML = weaponHtml;
      }
    }

    if (this.hudHotbarEl) {
      const shortById = {
        revolver: 'Revolver', winchester: 'Cintia', coachgun: 'Montaraz', smgs: 'Grasa x2',
        boomerang: 'Nimurdal', bow: 'Heki', axe: 'Axe', pickaxe: 'Pick',
        grenade: 'V45', staff: 'Anthrakia', basilissa: 'Basilissa',
      };
      const ownedHtml = UNIFIED_WEAPONS.map((w, idx) => {
        const owned = !w.itemId || inv.has(w.itemId);
        if (!owned) return ''; // Show ONLY owned firearms & tools (Revolver-only starter!)
        const active = idx === weapons.currentSlot;
        return `<span class="hb-slot ${active ? 'active' : ''}"><img src="${weaponIconSvg(w.id)}" alt=""><b>${w.key}</b> ${shortById[w.id] || w.name.split(' ')[0]}</span>`;
      }).join('');
      const boneActive = !!(weapons.basilissaActive || weapons.basilissaTimer > 0);
      const whipBadge = `<span class="hb-slot whip-melee ${weapons.whip?.active ? 'active' : ''} ${boneActive ? 'bone-whip' : ''}" title="Dedicated Quick-Melee Tekaiti Bullwhip & 220ms Timed Parry (0 Ammo)"><img src="${UI_ICO}/wep_whip.svg" alt=""><b>F</b> ${boneActive ? 'Bone Whip' : 'Whip'}</span>`;
      const hotbarHtml = ownedHtml + whipBadge;
      if (this._lastHotbarHtml !== hotbarHtml) {
        this._lastHotbarHtml = hotbarHtml;
        this.hudHotbarEl.innerHTML = hotbarHtml;
      }
    }

    if (this.promptEl) {
      if (interactPrompt && !this.isModalOpen()) {
        this.promptEl.textContent = interactPrompt;
        this.promptEl.classList.remove('hidden');
      } else {
        this.promptEl.classList.add('hidden');
      }
    }
  }

  _drawCompass(ctx, W, yaw, playerPos, director = null) {
    const cx = W * 0.5, y = 23, halfW = 194;
    ctx.save();
    const bezel = this._uiImgs.get('compass_bezel');
    if (bezel) {
      ctx.drawImage(bezel, Math.round(cx - 236), 0, 472, 48);
    } else {
      ctx.fillStyle = 'rgba(20, 12, 7, 0.84)';
      ctx.fillRect(cx - halfW, y - 11, halfW * 2, 23);
      ctx.strokeStyle = 'rgba(204, 152, 74, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cx - halfW, y - 11, halfW * 2, 23);
    }

    ctx.beginPath();
    ctx.rect(cx - halfW + 10, y - 10, halfW * 2 - 20, 20);
    ctx.clip();

    const dirs = [['N', -Math.PI * 0.5], ['NE', -Math.PI * 0.25], ['E', 0], ['SE', Math.PI * 0.25], ['S', Math.PI * 0.5], ['SW', Math.PI * 0.75], ['W', Math.PI], ['NW', -Math.PI * 0.75]];
    const forwardAng = yaw - Math.PI * 0.5;
    const normAng = (a) => Math.atan2(Math.sin(a), Math.cos(a));

    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    for (const [label, ang] of dirs) {
      const diff = normAng(ang - forwardAng);
      const sx = cx + (diff / (Math.PI * 0.55)) * halfW;
      if (Math.abs(sx - cx) <= halfW) {
        ctx.fillStyle = label === 'N' ? '#ffda78' : '#e0c9a0';
        ctx.fillText(label, sx, y + 4);
      }
    }

    // Active Compass Trail Waypoint Diamond (Gold)
    const wp = FRONTIER_LOCATIONS.find((l) => l.id === this.waypointId);
    if (wp) {
      const angTo = Math.atan2(wp.z - playerPos.z, wp.x - playerPos.x);
      const diff = normAng(angTo - forwardAng);
      const sx = cx + Math.max(-halfW + 16, Math.min(halfW - 16, (diff / (Math.PI * 0.55)) * halfW));
      ctx.fillStyle = '#ffd54f';
      ctx.strokeStyle = '#180d08';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, y - 6); ctx.lineTo(sx + 5, y); ctx.lineTo(sx, y + 6); ctx.lineTo(sx - 5, y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // Active Frontier Bounty Target Diamond (Crimson)
    const ab = director?.getActiveBounty ? director.getActiveBounty() : null;
    if (ab && ab.status === 'active') {
      const angB = Math.atan2(ab.wz - playerPos.z, ab.wx - playerPos.x);
      const diffB = normAng(angB - forwardAng);
      const sbx = cx + Math.max(-halfW + 16, Math.min(halfW - 16, (diffB / (Math.PI * 0.55)) * halfW));
      ctx.fillStyle = '#ff4d3b';
      ctx.strokeStyle = '#ffe5b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sbx, y - 6.5); ctx.lineTo(sbx + 5.5, y); ctx.lineTo(sbx, y + 6.5); ctx.lineTo(sbx - 5.5, y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // SUBTLE DIRECTIONAL DAMAGE INDICATOR (Section 5!)
  // Draws a clean translucent curved edge arc oriented directly toward the damage source
  // relative to the player's camera forward vector — NEVER obscures center combat view!
  _drawDirectionalDamage(ctx, W, H, yaw, playerPos, indicators) {
    const cx = W * 0.5, cy = H * 0.5;
    const radius = Math.min(W, H) * 0.36;
    const forwardAng = yaw - Math.PI * 0.5;
    const normAng = (a) => Math.atan2(Math.sin(a), Math.cos(a));

    ctx.save();
    for (const ind of indicators) {
      const alpha = Math.max(0, Math.min(1, ind.timer / Math.max(0.1, ind.maxTimer)));
      const worldAng = Math.atan2((ind.srcZ ?? playerPos.z) - playerPos.z, (ind.srcX ?? playerPos.x) - playerPos.x);
      const rel = normAng(worldAng - forwardAng);
      // On screen: -PI/2 is TOP (ahead), 0 is RIGHT, +PI/2 is BOTTOM (behind), PI is LEFT
      const screenAng = -Math.PI * 0.5 + rel;
      const severity = Math.min(1.0, 0.35 + (ind.amount || 8) / 30);
      const arcSpan = 0.24 + severity * 0.16;
      const rgb = ind.kind === 'explosion' ? '245, 160, 45'
        : ind.kind === 'occult' ? '185, 90, 235'
        : '215, 42, 32';

      ctx.strokeStyle = `rgba(${rgb}, ${(alpha * (0.48 + severity * 0.32)).toFixed(3)})`;
      ctx.lineWidth = 6 + severity * 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, radius, screenAng - arcSpan, screenAng + arcSpan);
      ctx.stroke();

      // Subtle inner directional chevron tip pointing straight toward the threat!
      const tipR = radius + 12;
      const tx = cx + Math.cos(screenAng) * tipR;
      const ty = cy + Math.sin(screenAng) * tipR;
      ctx.fillStyle = `rgba(${rgb}, ${(alpha * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(tx, ty, 3.5 + severity * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // [F3] DEVELOPER NAVIGATION, COLLIDER & WILDLIFE DEBUG RADAR (Section 6!)
  _drawNavDebug(ctx, W, H, state) {
    const { playerPos, yaw, director, debugColliders, wildlifeCount } = state;
    const size = 210;
    const x0 = W - size - 16;
    const y0 = 16;
    const cx = x0 + size * 0.5;
    const cy = y0 + size * 0.5;
    const scale = 2.4; // 1m = 2.4px -> ~42m radius view

    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 18, 0.84)';
    ctx.fillRect(x0, y0, size, size + 36);
    ctx.strokeStyle = '#4ad2ff';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x0, y0, size, size + 36);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x0 + 2, y0 + 2, size - 4, size - 4);
    ctx.clip();

    // Solid building / fence colliders in cyan
    ctx.strokeStyle = 'rgba(74, 210, 255, 0.72)';
    ctx.fillStyle = 'rgba(74, 210, 255, 0.16)';
    for (const c of (debugColliders || [])) {
      const rx0 = cx + (c.minX - playerPos.x) * scale;
      const rz0 = cy + (c.minZ - playerPos.z) * scale;
      const rw = (c.maxX - c.minX) * scale;
      const rh = (c.maxZ - c.minZ) * scale;
      ctx.fillRect(rx0, rz0, rw, rh);
      ctx.strokeRect(rx0, rz0, rw, rh);
    }

    // Active A* Enemy Paths in amber + Enemy dots colored by LOS
    for (const p of (director.navDebug?.paths || [])) {
      ctx.strokeStyle = p.blocked ? '#ff5555' : '#ffbf40';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + (p.x - playerPos.x) * scale, cy + (p.z - playerPos.z) * scale);
      for (const pt of p.pts) {
        ctx.lineTo(cx + (pt.x - playerPos.x) * scale, cy + (pt.z - playerPos.z) * scale);
      }
      ctx.stroke();
      ctx.fillStyle = p.los ? '#ff4444' : '#66dd66';
      ctx.beginPath();
      ctx.arc(cx + (p.x - playerPos.x) * scale, cy + (p.z - playerPos.z) * scale, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player arrow
    const fwdAng = yaw - Math.PI * 0.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(fwdAng) * 12, cy + Math.sin(fwdAng) * 12);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#bfefff';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    const nd = director.navDebug || {};
    ctx.fillText(`[F3] NAV · Cols:${(debugColliders || []).length} · Paths:${(nd.paths || []).length}`, x0 + 6, y0 + size + 13);
    ctx.fillText(`Blk:${nd.wallBlocks || 0} LOS:${nd.losBlocks || 0} PWall:${nd.projWallHits || 0} Wild:${wildlifeCount || 0}`, x0 + 6, y0 + size + 27);
    ctx.restore();
  }
}
