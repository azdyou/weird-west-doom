// ============================================================================
// THE WEIRD WEST — Unified Western HUD, Real HND Multi-Frame Weapon Renderer,
// Guns of Eschaton Cylinder Wheel, Quickdraw Overlay, Survivalism Harvest Meter,
// Deus Ex + New Vegas Inventory/Stash/Crafting/Atlas/Quests/Dialogue Ledger.
// ============================================================================

import { BIOMES, FRONTIER_LOCATIONS, ROAD_PATHS, RAILROAD_PATH, RIVER_PATH, WORLD_HALF } from '../world/worldConfig.js';
import { getWorldPrefabInstances } from '../world/locationPrefabs.js';
import { WEAPON_MODS, OCCULT_ARTIFACTS } from '../gameplay/doomInfiniteDirector.js';
import { UNIFIED_WEAPONS, AMMO_TYPES } from '../gameplay/hndWeapons.js';
import { ITEM_DEFS } from '../gameplay/unifiedInventory.js';
import { FACTIONS, CRAFTING_RECIPES, BUILD_STRUCTURES, BARTER_STOCK, NPC_DIALOGUES } from '../gameplay/rpgSystems.js';

export class WesternHud {
  constructor(callbacks) {
    this.cb = callbacks;
    this.canvas = document.getElementById('hud-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.toastText = '';
    this.toastTimer = 0;
    this.activeTab = null; // null | 'inventory' | 'crafting' | 'map' | 'quests' | 'dialogue'
    this.invCategory = 'all';
    this.activeDialogue = null; // { npcId, nodeId, shopMode }
    this.waypointId = 'corbucci_fort'; // Default trail compass marker (physical travel!)
    this.particles2d = []; // Wood chips, ore sparks, muzzle sparks!

    this.ledgerEl = document.getElementById('frontier-ledger');
    this.ledgerTitleEl = document.getElementById('ledger-title');
    this.ledgerBodyEl = document.getElementById('ledger-body');
    this.promptEl = document.getElementById('interact-prompt');
    this.hudTopEl = document.getElementById('hud-region-banner');
    this.hudVitalsEl = document.getElementById('hud-vitals');
    this.hudWeaponEl = document.getElementById('hud-weapon-plate');
    this.hudHotbarEl = document.getElementById('hud-hotbar');

    document.querySelectorAll('[data-ledger-tab]').forEach((btn) => {
      btn.addEventListener('click', () => this.openTab(btn.dataset.ledgerTab));
    });
    const closeBtn = document.getElementById('ledger-close');
    if (closeBtn) closeBtn.addEventListener('click', () => this.closeLedger());

    this.resize();
    window.addEventListener('resize', () => this.resize());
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
    this.ledgerEl.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
    document.querySelectorAll('[data-ledger-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.ledgerTab === tab);
    });
    this.refreshLedger();
  }

  openDialogue(npcId) {
    this.activeTab = 'dialogue';
    this.activeDialogue = { npcId, nodeId: 'root', shopMode: false, replyText: null, turns: 0 };
    this.ledgerEl.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
    document.querySelectorAll('[data-ledger-tab]').forEach((b) => b.classList.remove('active'));
    this.refreshLedger();
  }

  closeLedger() {
    this.activeTab = null;
    this.activeDialogue = null;
    this.ledgerEl.classList.add('hidden');
  }

  isModalOpen() { return this.activeTab !== null; }

  refreshLedger() {
    if (!this.activeTab) return;
    const snap = this.cb.getSnapshot();
    const titles = {
      inventory: 'Frontier Satchel & Shared Stash (Deus Ex + New Vegas)',
      crafting: 'Camp Workbench, Construction, Modpacks & Occult Relics',
      map: 'Unified Frontier Atlas — 16 Connected Regions (Physical Travel)',
      quests: 'Bounties, Quests & Kenshi Frontier World States',
      dialogue: 'Frontier Parley & Barter Ledger',
    };
    this.ledgerTitleEl.textContent = titles[this.activeTab] || 'Frontier Ledger';
    if (this.activeTab === 'inventory') this._renderInventory(snap);
    else if (this.activeTab === 'crafting') this._renderCrafting(snap);
    else if (this.activeTab === 'map') this._renderWorldMap(snap);
    else if (this.activeTab === 'quests') this._renderQuestsFactions(snap);
    else if (this.activeTab === 'dialogue') this._renderDialogue(snap);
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

    this.ledgerBodyEl.innerHTML = `
      <div class="ledger-summary-bar">
        <span>Satchel Slots: <b>${inv.usedSlots()}/${inv.maxSlots}</b></span>
        <span>Weight: <b>${inv.totalWeight().toFixed(1)}/${inv.maxWeight} lb</b></span>
        <span>Gold: <b>$${dir.gold}</b></span>
        <span>HP: <b>${Math.round(dir.hp)}/${dir.maxHp}</b></span>
        <span>Hunger: <b>${Math.round(dir.hunger)}%</b></span>
        <button class="ww-btn-sm" id="btn-sort-inv">Sort</button>
        <button class="ww-btn-sm" id="btn-stash-mats">Stash All Materials</button>
        <button class="ww-btn-sm" id="btn-take-similar">Take Similar</button>
      </div>
      <div class="inv-cat-row">
        ${cats.map(([k, l]) => `<button class="ww-tab-mini ${this.invCategory === k ? 'active' : ''}" data-inv-cat="${k}">${l}</button>`).join('')}
      </div>
      <div class="ledger-split-2">
        <div class="ledger-col">
          <h4>Drifter Satchel (${items.length} stacks)</h4>
          <div class="inv-list">
            ${items.length === 0 ? '<div class="empty-note">No items in this category.</div>' : items.map((s) => {
              const def = ITEM_DEFS[s.id];
              if (!def) return '';
              const actLabel = (def.cat === 'weapons' || def.cat === 'tools' || def.cat === 'relics') ? 'Equip'
                : def.cat === 'consumables' ? 'Use' : null;
              const wt = ((def.slots || 1) * 0.45 * Math.min(10, s.qty)).toFixed(1);
              return `
                <div class="inv-row">
                  <div class="inv-main">
                    <span class="inv-name">${def.name} ${s.qty > 1 ? `×${s.qty}` : ''}</span>
                    <span class="inv-meta">${def.slots || 1} slot · ${wt} lb · $${def.value}</span>
                    <div class="inv-desc">${def.desc}</div>
                  </div>
                  <div class="inv-actions">
                    ${actLabel ? `<button class="ww-btn-sm" data-inv-use="${s.id}">${actLabel}</button>` : ''}
                    ${s.qty > 1 ? `<button class="ww-btn-sm" data-inv-split="${s.id}">Split</button>` : ''}
                    <button class="ww-btn-sm" data-inv-stash="${s.id}">Stash</button>
                    <button class="ww-btn-sm danger" data-inv-drop="${s.id}">Drop</button>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>
        <div class="ledger-col">
          <h4>Blood West Shared Frontier Stash (${stashItems.length} stacks)</h4>
          <div class="inv-note">Accessible across every safe camp & town stash. Crafting pulls from satchel + stash!</div>
          <div class="inv-list">
            ${stashItems.length === 0 ? '<div class="empty-note">Shared Stash is empty.</div>' : stashItems.map((s) => {
              const def = ITEM_DEFS[s.id];
              return `
                <div class="inv-row">
                  <div class="inv-main">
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
  }

  // ---- TAB 2: SURVIVALISM CRAFTING, CAMP CONSTRUCTION, MODPACKS & ARTIFACTS ----
  _renderCrafting(snap) {
    const inv = snap.inventory;
    const dir = snap.director;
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
          <h4>DOOM Infinite Weapon Modpacks (Active: ${dir.getEquippedMod().name})</h4>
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
    this.ledgerBodyEl.querySelectorAll('[data-mod]').forEach((b) => {
      b.onclick = () => { this.cb.equipMod(b.dataset.mod); this.refreshLedger(); };
    });
    this.ledgerBodyEl.querySelectorAll('[data-art]').forEach((b) => {
      b.onclick = () => { this.cb.toggleArtifact(b.dataset.art); this.refreshLedger(); };
    });
  }

  // ---- TAB 3: UNIFIED FRONTIER ATLAS (16 REGIONS — NO TELEPORT SHORTCUTS!) ----
  _renderWorldMap(snap) {
    const discovered = snap.stateStore.discovered;
    const wp = FRONTIER_LOCATIONS.find((l) => l.id === this.waypointId);
    this.ledgerBodyEl.innerHTML = `
      <div class="map-wrap">
        <canvas id="world-map-canvas" width="540" height="440"></canvas>
        <div class="map-sidebar">
          <h4>Unified Weird West Regions (${discovered.size}/${FRONTIER_LOCATIONS.length} Discovered)</h4>
          <p class="inv-note">Doom Free Roam travel: click any destination to set your <b>Compass Trail Waypoint</b>, then ride or walk there across the continuous frontier.</p>
          <div class="map-loc-list">
            ${FRONTIER_LOCATIONS.map((loc) => {
              const dist = Math.round(Math.hypot(loc.x - snap.playerPos.x, loc.z - snap.playerPos.z));
              const isWp = this.waypointId === loc.id;
              return `
                <button class="map-loc-btn ${isWp ? 'active' : ''}" data-wp="${loc.id}">
                  <div class="map-loc-top"><span>${loc.name}</span><span class="src-tag">${loc.source}</span></div>
                  <div class="map-loc-sub">${loc.kind} · ${dist}m ${discovered.has(loc.id) ? '· Discovered' : ''}</div>
                </button>`;
            }).join('')}
          </div>
          ${wp ? `<div class="wp-card"><b>Active Compass Trail:</b> ${wp.name}<br><span>${wp.desc}</span></div>` : ''}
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
    const toX = (wx) => ((wx + WORLD_HALF) / (WORLD_HALF * 2)) * (W - 40) + 20;
    const toY = (wz) => ((wz + WORLD_HALF) / (WORLD_HALF * 2)) * (H - 40) + 20;

    // Parchment background
    g.fillStyle = '#d7be92';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#6c4924';
    g.lineWidth = 4;
    g.strokeRect(6, 6, W - 12, H - 12);

    // River (Rio Lobo)
    g.strokeStyle = '#4e7e8c';
    g.lineWidth = 6;
    g.beginPath();
    RIVER_PATH.forEach(([x, z], i) => (i === 0 ? g.moveTo(toX(x), toY(z)) : g.lineTo(toX(x), toY(z))));
    g.stroke();

    // Dirt Stagecoach Roads
    g.strokeStyle = '#8b643b';
    g.lineWidth = 2.5;
    for (const seg of ROAD_PATHS) {
      g.beginPath();
      seg.forEach(([x, z], i) => (i === 0 ? g.moveTo(toX(x), toY(z)) : g.lineTo(toX(x), toY(z))));
      g.stroke();
    }

    // Iron Railroad Line
    g.strokeStyle = '#3c322a';
    g.setLineDash([6, 4]);
    g.lineWidth = 2.5;
    g.beginPath();
    RAILROAD_PATH.forEach(([x, z], i) => (i === 0 ? g.moveTo(toX(x), toY(z)) : g.lineTo(toX(x), toY(z))));
    g.stroke();
    g.setLineDash([]);

    // Procedural Daggerfall LocationPrefab POIs (Normal / Rare / Legendary + Vagrant Colonies!)
    const prefabs = getWorldPrefabInstances();
    for (const p of prefabs) {
      const lx = toX(p.x), ly = toY(p.z);
      g.fillStyle = p.tier === 'legendary' ? '#e69f00' : p.tier === 'rare' ? '#2e86de' : '#6c5840';
      g.fillRect(lx - 2.5, ly - 2.5, 5, 5);
    }

    // Frontier Locations (all 16!)
    for (const loc of FRONTIER_LOCATIONS) {
      const lx = toX(loc.x), ly = toY(loc.z);
      const isWp = loc.id === this.waypointId;
      g.fillStyle = loc.source.startsWith('DBP30') ? '#b63322'
        : loc.source.startsWith('Fistful') ? '#9e5c1b'
        : loc.kind === 'town' ? '#2c6c3b' : '#6b2a7d';
      g.beginPath();
      g.arc(lx, ly, isWp ? 7 : 5, 0, Math.PI * 2);
      g.fill();
      if (isWp) {
        g.strokeStyle = '#ffe169';
        g.lineWidth = 2.5;
        g.beginPath(); g.arc(lx, ly, 11, 0, Math.PI * 2); g.stroke();
      }
      g.fillStyle = '#241508';
      g.font = 'bold 10px Georgia, serif';
      g.fillText(loc.name.split(' (')[0], lx + 8, ly + 3);
    }

    // Player Marker + Facing Cone
    const px = toX(snap.playerPos.x), py = toY(snap.playerPos.z);
    g.fillStyle = '#141414';
    g.beginPath(); g.arc(px, py, 6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd659';
    g.beginPath(); g.arc(px, py, 3.8, 0, Math.PI * 2); g.fill();
  }

  // ---- TAB 4: NEW VEGAS QUESTS & KENSHI FACTIONS / WORLD STATES ----
  _renderQuestsFactions(snap) {
    const rpg = snap.rpg;
    const stats = snap.stateStore.stats;
    const standingLabel = (r) => r >= 40 ? 'Idolized' : r >= 15 ? 'Accepted' : r <= -40 ? 'Vilified' : r <= -10 ? 'Hostile' : 'Neutral';
    const fCol = { marshals: '#e0b050', miners: '#6fb4d8', syndicate: '#d9534f', cult: '#a855c9' };
    this.ledgerBodyEl.innerHTML = `
      <div class="ledger-split-2">
        <div class="ledger-col">
          <h4>Active Bounties & Frontier Quests (State: ${rpg.getTownStateLabel()})</h4>
          ${rpg.quests.map((q) => `
            <div class="inv-row ${q.status === 'completed' ? 'active-card' : ''}">
              <div class="inv-main">
                <span class="inv-name">${q.title} [${q.status.toUpperCase()}]</span>
                <div class="inv-desc">${q.desc}</div>
                <span class="inv-meta">Reward: ${q.reward}</span>
              </div>
              <button class="ww-btn-sm" data-track="${q.id}">Track</button>
            </div>`).join('')}

          <h4 style="margin-top:14px;">Kenshi Dynamic World States</h4>
          <div class="inv-row"><div class="inv-main">
            <span class="inv-name">Corbucci Stronghold (DBP30 MF05)</span>
            <div class="inv-desc">${rpg.worldStates.corbucciCleared ? 'LIBERATED — Marshal patrols reclaim the frontier!' : 'OCCUPIED — Black Hand Burt holds Corbucci Stronghold.'}</div>
          </div></div>
          <div class="inv-row"><div class="inv-main">
            <span class="inv-name">Survivalism & Frontier Progress</span>
            <div class="inv-desc">Timber Felled: ${stats.treesFelled || 0} · Ore Mined: ${stats.oresMined || 0} · Game Hunted: ${rpg.worldStates.wildlifeHunted} · Foes Defeated: ${stats.foesDefeated}</div>
          </div></div>
        </div>

        <div class="ledger-col">
          <h4>Frontier Faction Reputation (Kenshi + New Vegas)</h4>
          ${rpg.factions.map((f) => {
            const pct = Math.max(0, Math.min(100, (f.rep + 100) / 2));
            const col = fCol[f.id] || '#d8a33a';
            return `
              <div class="inv-row">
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

          <h4 style="margin-top:14px;">Drifter Skills (New Vegas Checks · ${rpg.skillPoints} pts)</h4>
          <div class="inv-row"><div class="inv-main">
            <span class="inv-name">Guns: ${Math.round(rpg.skills.guns)} · Barter: ${Math.round(rpg.skills.barter)} · Survival: ${Math.round(rpg.skills.survival)} · Occult: ${Math.round(rpg.skills.occult)}</span>
            <div class="inv-desc">Used in NPC dialogue skill checks across Dustwater Crossing, El Passo & Fort Rio Lobo!</div>
          </div></div>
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
  }

  // ---- TAB 5: FALLOUT: NEW VEGAS DIALOGUE & BARTER ----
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
          <span>Your Gold: <b>$${dir.gold}</b></span>
          <span>Barter Skill: <b>${Math.round(rpg.skills.barter)}</b></span>
          <button class="ww-btn-sm" id="btn-back-talk">Back to Parley</button>
        </div>
        <div class="ledger-split-2">
          <div class="ledger-col">
            <h4>${npc.name} — Frontier Stock (Buy)</h4>
            ${BARTER_STOCK.map((itemId) => {
              const def = ITEM_DEFS[itemId];
              if (!def) return '';
              const qty = def.cat === 'ammo' ? 8 : 1;
              const price = Math.max(2, Math.round(def.value * qty * mult));
              return `<div class="inv-row">
                <div class="inv-main"><span class="inv-name">${def.name} ×${qty}</span><div class="inv-desc">${def.desc}</div></div>
                <button class="ww-btn-sm" data-buy="${itemId}" data-price="${price}" data-qty="${qty}">Buy $${price}</button>
              </div>`;
            }).join('')}
          </div>
          <div class="ledger-col">
            <h4>Your Satchel (Sell)</h4>
            ${inv.items.filter((s) => ITEM_DEFS[s.id] && ITEM_DEFS[s.id].cat !== 'weapons' && ITEM_DEFS[s.id].cat !== 'tools').map((s) => {
              const def = ITEM_DEFS[s.id];
              const sp = Math.max(2, Math.round(def.value * 0.65));
              return `<div class="inv-row">
                <div class="inv-main"><span class="inv-name">${def.name} ×${s.qty}</span></div>
                <button class="ww-btn-sm" data-sell="${s.id}" data-price="${sp}">Sell 1 ($${sp})</button>
              </div>`;
            }).join('')}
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

    const nodeId = this.activeDialogue.nodeId || 'root';
    const node = (npc.nodes && (npc.nodes[nodeId] || npc.nodes.root)) || { text: npc.greeting, options: npc.options };
    const nodeOpts = node.options || [];
    const baseText = typeof node.text === 'function' ? node.text(rpg, inv, dir) : (node.text || '');
    const bodyText = replyText || baseText;
    const hasBarterOpt = nodeOpts.some((o) => o.openBarter);
    const hasCloseOpt = nodeOpts.some((o) => o.close);
    this.ledgerBodyEl.innerHTML = `
      <div class="dlg-box" data-dlg-node="${nodeId}" data-dlg-turns="${this.activeDialogue.turns || 0}">
        <div class="dlg-header"><b>${npc.name}</b> — <span>${npc.role}</span> <span style="opacity:.65;font-size:11px">[Topic: ${nodeId}]</span></div>
        <p class="dlg-text">"${bodyText}"</p>
        <div class="dlg-choices">
          ${nodeOpts.map((opt, idx) => {
            const sc = opt.skillCheck;
            const tag = sc ? `[${sc.skill.toUpperCase()} ${Math.round(rpg.skills[sc.skill])}/${sc.req}] ` : '';
            const cleanLbl = sc ? opt.label.replace(/^\[[^\]]+\]\s*/, '') : opt.label;
            return `<button class="dlg-choice-btn" data-choice="${idx}" data-opt-id="${opt.id}">${tag}${cleanLbl}</button>`;
          }).join('')}
          ${hasBarterOpt ? '' : '<button class="dlg-choice-btn" id="btn-open-barter">[Barter] Let\'s trade frontier supplies &amp; ammunition.</button>'}
          ${hasCloseOpt ? '' : '<button class="dlg-choice-btn" id="btn-close-dlg">Take care out there. [Leave]</button>'}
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

  // ============================================================================
  // LIVE FRAME HUD + REAL HIGH NOON DRIFTER MULTI-FRAME WEAPON RENDERER
  // ============================================================================
  renderFrame(dt, state) {
    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);

    const { director, weapons, playerPos, yaw, timeStr, regionName, interactPrompt, harvestTarget, inDungeon, moveBob, buildMode } = state;

    // 1. Quickdraw Vignette, Basilissa Aura, Damage Flash & ULTRAKILL Parry Impact Flash!
    if (weapons.quickdrawActive) {
      const grad = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.2, W * 0.5, H * 0.5, W * 0.7);
      grad.addColorStop(0, 'rgba(255, 200, 80, 0.04)');
      grad.addColorStop(1, 'rgba(130, 62, 12, 0.42)');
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
    if (director.damageFlash > 0) {
      ctx.fillStyle = `rgba(185, 20, 15, ${director.damageFlash * 0.35})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. REAL HIGH NOON DRIFTER + SURVIVALISM MULTI-FRAME FIRST-PERSON WEAPON
    //    Slightly smaller (0.85x) & lowered (+18px) preserving crisp aspect proportions,
    //    PLUS Independent Left/Right ZScript-Style PSprite Overlays for Dual Bandito SMGs!
    const dualDraw = weapons.getDualDrawInfo ? weapons.getDualDrawInfo() : null;
    const draw = dualDraw ? null : weapons.getDrawInfo();

    const slideRoll = weapons.slideTimer > 0 ? -0.15 : 0;
    const bobX = Math.sin(moveBob * 0.5) * 8;
    const bobY = Math.abs(Math.cos(moveBob * 0.5)) * 7 + (weapons.drawProgress < 1 ? (1 - weapons.drawProgress) * 150 : 0);

    if (dualDraw) {
      // INDEPENDENT LEFT & RIGHT DUAL-WIELD PSPRITE OVERLAY LAYERS (Grasa M-12!)
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (slideRoll !== 0) {
        ctx.translate(W * 0.5, H * 0.68); ctx.rotate(slideRoll); ctx.translate(-W * 0.5, -H * 0.68);
      }
      const smgScale = (H / 200) * 0.84;
      const drawHand = (hand, cxFrac, mirror) => {
        const w = hand.w * smgScale;
        const h = hand.h * smgScale;
        const hx = W * cxFrac + bobX * (mirror ? 0.8 : 1.0);
        const hy = H - h + 20 + bobY + hand.recoil * 26;
        if (hand.muzzleFlash > 0.15) {
          const mg = ctx.createRadialGradient(hx, hy + h * 0.16, 4, hx, hy + h * 0.16, 70 * hand.muzzleFlash);
          mg.addColorStop(0, `rgba(255, 245, 190, ${0.72 * hand.muzzleFlash})`);
          mg.addColorStop(1, 'rgba(255, 140, 20, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(hx, hy + h * 0.16, 72 * hand.muzzleFlash, 0, Math.PI * 2); ctx.fill();
        }
        ctx.save();
        ctx.translate(hx, hy);
        if (mirror) ctx.scale(-1, 1);
        ctx.drawImage(hand.img, -w * 0.5, 0, w, h);
        ctx.restore();
      };
      drawHand(dualDraw.left, 0.32, true);
      drawHand(dualDraw.right, 0.68, false);
      ctx.restore();
    } else if (draw && draw.img) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const scale = (H / 200) * 0.85; // Lowered & slightly smaller preserving authentic proportions!

      if (slideRoll !== 0) {
        ctx.translate(W * 0.5, H * 0.68);
        ctx.rotate(slideRoll);
        ctx.translate(-W * 0.5, -H * 0.68);
      }

      if (draw.isStandard) {
        const doomLeft = (W - 320 * scale) * 0.5;
        const dx = doomLeft + (-draw.xoff) * scale + bobX;
        const rawDy = (-draw.yoff) * scale;
        const bottomGap = H - (rawDy + draw.h * scale);
        const statusbarShift = bottomGap > 0 ? Math.min(bottomGap + 22, 46 * scale) : 18;
        const dy = rawDy + statusbarShift + bobY + (weapons.recoilKick * 18);
        if (weapons.muzzleFlash > 0.25 && weapons.getWeaponDef().kind === 'gun') {
          const mx = dx + draw.w * scale * 0.48;
          const my = dy + draw.h * scale * 0.18;
          const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 85 * weapons.muzzleFlash);
          mg.addColorStop(0, `rgba(255, 242, 185, ${0.65 * weapons.muzzleFlash})`);
          mg.addColorStop(1, 'rgba(255, 130, 25, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(mx, my, 85 * weapons.muzzleFlash, 0, Math.PI * 2); ctx.fill();
        }
        ctx.drawImage(draw.img, dx, dy, draw.w * scale, draw.h * scale);
      } else {
        // Hi-res / wide frames (Bow, Mask of Basilissa, Dark Staff, Axe, Pickaxe, 2x Reloads)
        const targetH = Math.min(H * 0.54, draw.h * (H / 385));
        const aspect = draw.w / Math.max(1, draw.h);
        const targetW = targetH * aspect;
        const dx = (W - targetW) * 0.5 + bobX;
        const dy = H - targetH + 22 + bobY + (weapons.recoilKick * 20);
        ctx.drawImage(draw.img, dx, dy, targetW, targetH);
      }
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

    // 4. Clean Red Dead Reticle + Hitmarker + Quickdraw Lock Indicator
    const cx = W * 0.5, cy = H * 0.5;
    ctx.strokeStyle = weapons.quickdrawActive ? '#ffd659' : 'rgba(255, 240, 200, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, weapons.quickdrawActive ? 14 : 3.5, 0, Math.PI * 2);
    ctx.stroke();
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
    this._drawCompass(ctx, W, yaw, playerPos);

    // 7. Center Toast Banner
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.toastTimer * 2);
      ctx.font = 'bold 14px Georgia, serif';
      const tw = ctx.measureText(this.toastText).width + 32;
      ctx.fillStyle = 'rgba(20, 12, 7, 0.84)';
      ctx.fillRect(cx - tw * 0.5, 64, tw, 30);
      ctx.strokeStyle = '#c89242';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cx - tw * 0.5, 64, tw, 30);
      ctx.fillStyle = '#f6dfb0';
      ctx.textAlign = 'center';
      ctx.fillText(this.toastText, cx, 84);
      ctx.restore();
    }

    // 8. Update DOM Minimal Western HUD Plates (fast text sync)
    if (this.hudTopEl) {
      const qdTxt = weapons.quickdrawActive ? ' · QUICKDRAW DEADEYE' : '';
      const maskTxt = weapons.basilissaTimer > 0 ? ` · BASILISSA ${weapons.basilissaTimer.toFixed(0)}s` : '';
      this.hudTopEl.textContent = `${regionName} · ${timeStr}${inDungeon ? ' [SUBTERRANEAN]' : ''}${qdTxt}${maskTxt}`;
    }

    if (this.hudVitalsEl) {
      const pt = director.getPressureTier();
      this.hudVitalsEl.innerHTML = `
        <div class="v-row"><span>HP</span><div class="v-bar"><div style="width:${(director.hp/director.maxHp)*100}%;background:#c9382b"></div></div><b>${Math.round(director.hp)}</b></div>
        <div class="v-row"><span>STM</span><div class="v-bar"><div style="width:${director.stamina}%;background:#d8a33a"></div></div><b>${Math.round(director.stamina)}</b></div>
        <div class="v-row"><span>HGR</span><div class="v-bar"><div style="width:${director.hunger}%;background:#7aa84d"></div></div><b>${Math.round(director.hunger)}</b></div>
        <div class="v-row"><span>OMN</span><div class="v-bar"><div style="width:${director.pressure}%;background:#9b45b8"></div></div><b>${pt.name}</b></div>
        <div class="v-meta">Gold <b>$${director.gold}</b> · Lv <b>${director.level}</b> · ${weapons.hatActive ? 'Hat Deployed!' : '[G] Hat'}</div>
      `;
    }

    if (this.hudWeaponEl) {
      const def = weapons.getWeaponDef();
      const ammoReserve = def.ammoItem ? state.inventory.count(def.ammoItem) : '∞';
      let cylHtml = '';
      if (def.key === 'revolver') {
        const dots = weapons.cylinder.map((c, idx) => {
          const cls = c === 'lead' ? 'c-lead' : c === 'silver' ? 'c-silver' : c === 'salt' ? 'c-salt' : c === 'spent' ? 'c-spent' : 'c-empty';
          return `<span class="cyl-dot ${cls} ${idx === weapons.cylIndex ? 'cur' : ''}" title="${c}"></span>`;
        }).join('');
        const ammoInfo = AMMO_TYPES[weapons.selectedAmmoType];
        cylHtml = `<div class="cyl-row">${dots} <span class="cyl-tag">${ammoInfo.label} [X] · ${weapons.revolverCocked ? 'COCKED' : 'HAMMER [F]'}</span></div>`;
      }
      this.hudWeaponEl.innerHTML = `
        <div class="wp-title">${def.name} <span class="wp-src">${def.source}</span></div>
        <div class="wp-ammo">${def.mag > 0 ? `${weapons.magAmmo[def.key] ?? 0} / ${ammoReserve}` : ammoReserve} <span class="wp-st">${weapons.state.toUpperCase()}</span></div>
        ${cylHtml}
        <div class="wp-hints">[R] Reload · [Q] Quickdraw · [C] Slide · [B] Build · [X] Dismantle · [N] Music · [Tab] Ledger</div>
      `;
    }

    if (this.hudHotbarEl) {
      this.hudHotbarEl.innerHTML = UNIFIED_WEAPONS.map((w, idx) => {
        const active = idx === weapons.currentSlot;
        const lbl = idx < 9 ? `${idx + 1}` : idx === 9 ? '0' : idx === 10 ? '-' : '=';
        return `<span class="hb-slot ${active ? 'active' : ''}"><b>${lbl}</b> ${w.name.split(' ')[0]}</span>`;
      }).join('');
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

  _drawCompass(ctx, W, yaw, playerPos) {
    const cx = W * 0.5, y = 22, halfW = 175;
    ctx.save();
    ctx.fillStyle = 'rgba(18, 11, 6, 0.72)';
    ctx.fillRect(cx - halfW, y - 10, halfW * 2, 22);
    ctx.strokeStyle = 'rgba(210, 160, 82, 0.55)';
    ctx.strokeRect(cx - halfW, y - 10, halfW * 2, 22);

    ctx.beginPath();
    ctx.rect(cx - halfW + 4, y - 10, halfW * 2 - 8, 22);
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
        ctx.fillStyle = label === 'N' ? '#ffcf6e' : '#dbc49a';
        ctx.fillText(label, sx, y + 5);
      }
    }

    // Active Compass Trail Waypoint Diamond!
    const wp = FRONTIER_LOCATIONS.find((l) => l.id === this.waypointId);
    if (wp) {
      const angTo = Math.atan2(wp.z - playerPos.z, wp.x - playerPos.x);
      const diff = normAng(angTo - forwardAng);
      const sx = cx + Math.max(-halfW + 10, Math.min(halfW - 10, (diff / (Math.PI * 0.55)) * halfW));
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.moveTo(sx, y - 6); ctx.lineTo(sx + 5, y); ctx.lineTo(sx, y + 6); ctx.lineTo(sx - 5, y);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}
