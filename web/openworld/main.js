// Main Game Loop & Orchestrator for THE WEIRD WEST — Daggerfall-Inspired Continuous Open World
// Connects:
//   - ChunkStreamer (floating-origin streaming, shared-edge heightmaps, GPU disposal & pooling)
//   - WorldStateStore (persistent chunk delta store & versioned localStorage Save/Load)
//   - DungeonGenerator (enterable modular RDB + DynaMap subterranean Mines & Crypts)
//   - DoomInfiniteDirector (weapons, alt-fire, weapon mods, tradeoff artifacts, strict enemy/corpse budgets)
//   - FrontierRenderer (hand-rolled WebGL2, procedural sky, weather, lighting, frustum culling)
//   - WesternHud (handcrafted Red Dead Redemption-inspired retro Western HUD & dedicated menus)
//   - Clean window.__weirdWestWorld API for live telemetry & automated Playwright acceptance tests!

import { clamp } from './engine/math.js';
import { FrontierAudio } from './engine/audio.js';
import { FrontierRenderer, WEATHER_MODES, evaluateDaylight } from './engine/renderer.js';
import { FRONTIER_LOCATIONS, LOCATION_BY_ID, VIEW_RADIUS, CHUNK_SIZE, WATER_LEVEL } from './world/worldConfig.js';
import { sampleBiome, sampleWorldHeight, getLocationAt, isInSafeTown, StreamingWorldState } from './world/worldGen.js';
import { WorldStateStore } from './world/worldStateStore.js';
import { ChunkStreamer } from './world/chunkStreamer.js';
import { DungeonExpedition } from './world/dungeonGenerator.js';
import { DoomInfiniteDirector, WEAPONS } from './gameplay/doomInfiniteDirector.js';
import { WesternHud, renderInventoryHtml } from './ui/westernHud.js';

export class WeirdWestOpenWorld {
  constructor() {
    this.glCanvas = document.getElementById('gl-canvas');
    this.hudCanvas = document.getElementById('hud-canvas');
    this.menuOverlay = document.getElementById('menu-overlay');
    this.menuBody = document.getElementById('menu-body');
    this.menuTitle = document.getElementById('menu-title');

    this.audio = new FrontierAudio();
    this.renderer = new FrontierRenderer(this.glCanvas);
    this.stateStore = new WorldStateStore();
    this.streamer = new ChunkStreamer(this.renderer, this.stateStore, VIEW_RADIUS);
    this.director = new DoomInfiniteDirector();
    this.hud = new WesternHud(this.hudCanvas);

    // Player physical state in floating-origin scene coordinates + persistent native world coords
    this.player = {
      sceneX: 0, sceneY: 7.5, sceneZ: 8,
      worldX: 0, worldZ: 8,
      vy: 0,
      yaw: 0, pitch: -0.04,
      eyeHeight: 1.72,
      onGround: true,
      moveBob: 0,
      velX: 0, velZ: 0,
    };

    // World Clock & Weather (Daggerfall WorldTime / WeatherManager)
    this.day = 1;
    this.minuteOfDay = 10 * 60 + 15; // 10:15 AM crisp sunlit frontier morning
    this.timeScale = 0.7; // Game minutes per real second
    this.weatherIndex = 0;

    // Dungeon / Mine interior state (preserves exact exterior return anchor!)
    this.inDungeon = false;
    this.dungeon = null;
    this.dungeonMeshes = [];
    this.exteriorReturn = null;
    this.dungeonVisits = new Map();

    // Input & UI state
    this.keys = new Set();
    this.activeMenu = null; // null | 'map' | 'inventory' | 'journal' | 'character' | 'settings'
    this.nearInteractable = null;
    this.lastLocationId = 'dustwater';
    this.lastBiomeKey = 'desert';

    // Frame timing & telemetry
    this.ready = false;
    this.running = false;
    this.frames = 0;
    this.fps = 60;
    this.timeSec = 0;
    this.stepAccum = 0;
    this.lastFrameTs = 0;
    this.errors = [];
    this.mapHitTargets = [];
  }

  async boot() {
    const texLoaded = await this.renderer.loadAssets('/openworld/assets');
    // Initialize streaming centered at Dustwater Crossing (0, 8) looking North down Main Street!
    const sp = this.streamer.initAtWorld(0, 8);
    this.player.sceneX = sp.sceneX;
    this.player.sceneZ = sp.sceneZ;
    this.player.worldX = 0;
    this.player.worldZ = 8;
    this.player.sceneY = sampleWorldHeight(0, 8);
    this.streamer.flushQueue(49); // Build full starting 7x7 horizon cleanly on boot!

    this._bindInputs();
    this.hud.showRegionBanner('Dustwater Crossing', 'Continuous Weird West Frontier · Safe Sanctuary');
    this.ready = true;
    this.running = true;
    this.lastFrameTs = performance.now();

    const loop = (ts) => {
      if (!this.running) return;
      const rawDt = (ts - this.lastFrameTs) / 1000;
      this.lastFrameTs = ts;
      const dt = Math.min(0.06, Math.max(0.001, rawDt));
      this.fps = this.fps * 0.9 + (1 / Math.max(0.005, rawDt)) * 0.1;
      try {
        this.step(dt);
        this.render();
      } catch (err) {
        this.errors.push(String(err));
        console.error('[WeirdWestOpenWorld]', err);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    return { texLoaded };
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (code === 'F3') {
        e.preventDefault();
        this.hud.showProfiler = !this.hud.showProfiler;
        return;
      }
      if (code === 'F5') { e.preventDefault(); this.quickSave(); return; }
      if (code === 'F9') { e.preventDefault(); this.quickLoad(); return; }

      if (code === 'Escape') {
        e.preventDefault();
        if (this.activeMenu) this.closeMenu();
        else this.openMenu('settings');
        return;
      }
      if (code === 'KeyM') { e.preventDefault(); this.toggleMenu('map'); return; }
      if (code === 'KeyI' || code === 'Tab') { e.preventDefault(); this.toggleMenu('inventory'); return; }
      if (code === 'KeyJ') { e.preventDefault(); this.toggleMenu('journal'); return; }
      if (code === 'KeyC') { e.preventDefault(); this.toggleMenu('character'); return; }

      if (this.activeMenu) return;

      this.keys.add(code);
      if (code === 'Digit1') this.director.weaponIndex = 0;
      if (code === 'Digit2') this.director.weaponIndex = 1;
      if (code === 'Digit3') this.director.weaponIndex = 2;
      if (code === 'Digit4') this.director.weaponIndex = 3;
      if (code === 'KeyR') {
        if (this.director.startReload()) {
          this.audio.playClick();
          this.hud.showToast('Reloading...');
        }
      }
      if (code === 'KeyE') this.interact();
      if (code === 'KeyH') {
        if (this.director.useTonic()) {
          this.audio.playChime('loot');
          this.hud.showToast('Drank Frontier Tonic (+45 HP, +35 Stamina)');
        }
      }
      if (code === 'KeyF') this.fireWeapon(false);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    this.hudCanvas.addEventListener('mousedown', (e) => {
      this.audio.unlock();
      if (this.activeMenu) return;
      if (document.pointerLockElement !== this.hudCanvas) {
        this.hudCanvas.requestPointerLock?.();
      }
      if (e.button === 0) this.fireWeapon(false);
      else if (e.button === 2) this.fireWeapon(true);
    });

    this.hudCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

    document.addEventListener('mousemove', (e) => {
      if (this.activeMenu) return;
      if (document.pointerLockElement === this.hudCanvas) {
        this.player.yaw += e.movementX * 0.0024;
        this.player.pitch = clamp(this.player.pitch - e.movementY * 0.0022, -1.2, 1.2);
      }
    });

    // Tab buttons inside dedicated Frontier Menu overlay
    document.querySelectorAll('.menu-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.openMenu(btn.dataset.tab);
      });
    });
    document.getElementById('menu-close')?.addEventListener('click', () => {
      this.audio.playClick();
      this.closeMenu();
    });
  }

  toggleMenu(tab) {
    if (this.activeMenu === tab) this.closeMenu();
    else this.openMenu(tab);
  }

  openMenu(tab) {
    this.activeMenu = tab;
    this.keys.clear();
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.menuOverlay.hidden = false;
    document.querySelectorAll('.menu-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    this._renderActiveMenu();
  }

  closeMenu() {
    this.activeMenu = null;
    this.menuOverlay.hidden = true;
  }

  _renderActiveMenu() {
    const tab = this.activeMenu;
    if (!tab) return;
    const titles = {
      map: 'FRONTIER ATLAS — WORLD MAP & FAST TRAVEL',
      inventory: 'GUNSLINGER SATCHEL — WEAPON MODS & OCCULT ARTIFACTS',
      journal: 'FRONTIER JOURNAL — DISCOVERIES & EXPEDITION LEDGER',
      character: 'CHARACTER SHEET — STATS & SUPERNATURAL PRESSURE',
      settings: 'FRONTIER CAMP — SAVES, WEATHER & ENGINE SETTINGS',
    };
    this.menuTitle.textContent = titles[tab] || 'FRONTIER MENU';

    if (tab === 'map') {
      this.hud.mapView.cx = clamp(this.player.worldX * 0.35, -240, 240);
      this.hud.mapView.cz = clamp(this.player.worldZ * 0.35, -240, 240);
      this.menuBody.innerHTML = `
        <div class="map-wrap">
          <canvas id="world-map-canvas" width="660" height="400"></canvas>
          <div class="map-side">
            <h3>Frontier Legend</h3>
            <p><span class="dot gold"></span> Safe Frontier Towns (Click to Fast Travel)</p>
            <p><span class="dot blue"></span> Enterable Mines &amp; Crypts</p>
            <p><span class="dot red"></span> Outlaw Camps &amp; Ruins</p>
            <div class="map-controls">
              <button class="ww-btn" id="map-zoom-in">Zoom +</button>
              <button class="ww-btn" id="map-zoom-out">Zoom −</button>
              <button class="ww-btn" id="map-center">Center Player</button>
            </div>
            <h3>Discovered Fast Travel</h3>
            <div class="ft-list" id="ft-list"></div>
          </div>
        </div>`;
      const mc = document.getElementById('world-map-canvas');
      const redraw = () => {
        this.mapHitTargets = this.hud.renderWorldMap(
          mc, { x: this.player.worldX, z: this.player.worldZ }, this.player.yaw, this.stateStore, this.director
        );
      };
      redraw();
      document.getElementById('map-zoom-in').onclick = () => { this.hud.mapView.zoom = clamp(this.hud.mapView.zoom * 1.3, 0.7, 3.2); redraw(); };
      document.getElementById('map-zoom-out').onclick = () => { this.hud.mapView.zoom = clamp(this.hud.mapView.zoom / 1.3, 0.7, 3.2); redraw(); };
      document.getElementById('map-center').onclick = () => { this.hud.mapView.cx = this.player.worldX; this.hud.mapView.cz = this.player.worldZ; redraw(); };
      mc.onclick = (ev) => {
        const rect = mc.getBoundingClientRect();
        const mx = (ev.clientX - rect.left) * (mc.width / rect.width);
        const my = (ev.clientY - rect.top) * (mc.height / rect.height);
        for (const t of this.mapHitTargets) {
          if (Math.hypot(mx - t.px, my - t.pz) < 16 && t.disc) {
            this.fastTravelTo(t.loc.id);
            return;
          }
        }
      };
      const ftList = document.getElementById('ft-list');
      for (const loc of FRONTIER_LOCATIONS) {
        if (!this.stateStore.discoveredLocations.has(loc.id)) continue;
        const btn = document.createElement('button');
        btn.className = 'ww-btn';
        btn.textContent = `${loc.safe ? '★ ' : '◈ '}${loc.name}`;
        btn.onclick = () => this.fastTravelTo(loc.id);
        ftList.appendChild(btn);
      }
    } else if (tab === 'inventory') {
      this.menuBody.innerHTML = renderInventoryHtml(this.director, this.stateStore);
      this.menuBody.querySelectorAll('button[data-action]').forEach((btn) => {
        btn.onclick = () => {
          const act = btn.dataset.action;
          const id = btn.dataset.id;
          if (act === 'mod') {
            const res = this.director.buyOrEquipMod(id);
            this.hud.showToast(res.msg);
          } else if (act === 'artifact') {
            this.director.toggleArtifact(id);
            this.hud.showToast('Updated active Occult Artifacts.');
          } else if (act === 'tonic') {
            this.hud.showToast(this.director.useTonic() ? 'Drank Frontier Tonic!' : 'No tonics or HP already full.');
          } else if (act === 'craft_tonic') {
            if (this.director.materials.timber >= 1 && this.director.materials.silver >= 1) {
              this.director.materials.timber--; this.director.materials.silver--;
              this.director.materials.tonics++;
              this.hud.showToast('Brewed +1 Frontier Tonic!');
            } else this.hud.showToast('Need 1 Timber + 1 Silver.');
          } else if (act === 'craft_ammo') {
            if (this.director.materials.iron >= 1) {
              this.director.materials.iron--;
              this.director.reserveAmmo.lead += 12;
              this.director.reserveAmmo.shells += 4;
              this.hud.showToast('Cast +12 .45 Lead & +4 Shotgun Shells!');
            } else this.hud.showToast('Need 1 Iron Ore.');
          } else if (act === 'place_camp') {
            this.placePersistentCampfire();
          }
          this.audio.playClick();
          this._renderActiveMenu();
        };
      });
    } else if (tab === 'journal') {
      const discCount = this.stateStore.discoveredLocations.size;
      const locItems = FRONTIER_LOCATIONS.map((l) => {
        const d = this.stateStore.discoveredLocations.has(l.id);
        const clr = this.stateStore.clearedDungeons.has(l.id);
        return `<div class="j-loc ${d ? 'done' : ''}">
          <strong>${d ? l.name : (l.hidden ? '??? (Hidden Shrine)' : l.name)}</strong>
          <span>${clr ? 'Cleared' : d ? 'Discovered' : 'Unexplored'} · ${l.type.replace('_', ' ')}</span>
        </div>`;
      }).join('');
      const entries = this.stateStore.journalEntries.map((e) => `
        <div class="j-entry"><strong>Day ${e.day} — ${e.title}</strong><p>${e.text}</p></div>
      `).join('');
      this.menuBody.innerHTML = `
        <div class="two-col">
          <div><h3>Frontier Log</h3>${entries}</div>
          <div><h3>Landmarks (${discCount} / ${FRONTIER_LOCATIONS.length})</h3><div class="j-locs">${locItems}</div></div>
        </div>`;
    } else if (tab === 'character') {
      const tier = this.director.getPressureTier();
      const mod = this.director.getEquippedMod();
      const arts = this.director.getArtifactObjects();
      this.menuBody.innerHTML = `
        <div class="two-col">
          <div class="stat-list">
            <h3>Gunslinger Profile</h3>
            <div><span>Level / XP</span><strong>Lv.${this.director.level} (${this.director.xp} / ${this.director.level * 120})</strong></div>
            <div><span>Health</span><strong>${Math.ceil(this.director.hp)} / ${this.director.getMaxHp()}</strong></div>
            <div><span>Movement Speed</span><strong>${Math.round(this.director.getMoveSpeedMult() * 100)}%</strong></div>
            <div><span>Stamina Regen</span><strong>${Math.round(this.director.getStaminaRegenMult() * 100)}%</strong></div>
            <div><span>Loot &amp; Gold Multiplier</span><strong>${this.director.getGoldMult().toFixed(2)}×</strong></div>
            <div><span>Supernatural Pressure</span><strong>${Math.round(this.director.pressure)}% (${tier.name})</strong></div>
            <div><span>Equipped Weapon Mod</span><strong>${mod ? mod.name : 'None'}</strong></div>
          </div>
          <div class="stat-list">
            <h3>Frontier Ledger</h3>
            <div><span>Distance Traversed</span><strong>${Math.round(this.stateStore.stats.distanceWalked)} m</strong></div>
            <div><span>Chunks Explored</span><strong>${this.stateStore.stats.chunksVisited.size}</strong></div>
            <div><span>Trees Chopped / Ore Mined</span><strong>${this.stateStore.stats.treesChopped} / ${this.stateStore.stats.oreMined}</strong></div>
            <div><span>Hostiles Defeated</span><strong>${this.stateStore.stats.foesDefeated}</strong></div>
            <div><span>Expeditions Cleared</span><strong>${this.stateStore.stats.expeditionsCleared}</strong></div>
            <div><span>Persisted World Mutations</span><strong>${this.stateStore.getPersistedMutationCount()}</strong></div>
            <div><span>Active Artifacts</span><strong>${arts.length ? arts.map((a) => a.name).join(', ') : 'None'}</strong></div>
          </div>
        </div>`;
    } else if (tab === 'settings') {
      const slots = this.stateStore.listSlots();
      const weatherBtns = WEATHER_MODES.map((m, idx) =>
        `<button class="ww-btn ${idx === this.weatherIndex ? 'primary' : ''}" data-weather="${idx}">${m.name}</button>`
      ).join('');
      const slotsHtml = slots.length
        ? slots.map((s) => `<div class="save-row"><span>${s.slot} · Day ${s.day} · ${s.location}</span><button class="ww-btn" data-load-slot="${s.slot}">Load</button></div>`).join('')
        : '<p class="muted">No saved frontier journeys yet. Press [F5] or click Save Below.</p>';
      this.menuBody.innerHTML = `
        <div class="two-col">
          <div>
            <h3>Frontier Saves (Browser Storage)</h3>
            <div class="btn-row">
              <button class="ww-btn primary" id="btn-qsave">Quick Save [F5]</button>
              <button class="ww-btn" id="btn-qload">Quick Load [F9]</button>
              <button class="ww-btn" id="btn-prof">Toggle Profiler [F3]</button>
            </div>
            <div class="save-list">${slotsHtml}</div>
            <h3>Switch Engine Mode</h3>
            <div class="btn-row">
              <a class="ww-btn" href="/">Frontier Launcher (GZDoom WASM)</a>
              <a class="ww-btn" href="/classic.html">Classic E1M1 (Chocolate Doom)</a>
            </div>
          </div>
          <div>
            <h3>Time of Day &amp; Weather</h3>
            <div class="btn-row">
              <button class="ww-btn" data-hour="7">Dawn (7:00)</button>
              <button class="ww-btn" data-hour="12">High Noon</button>
              <button class="ww-btn" data-hour="18">Crimson Dusk</button>
              <button class="ww-btn" data-hour="23">Starry Night</button>
            </div>
            <div class="btn-row" style="margin-top:8px;">${weatherBtns}</div>
            <h3>Audio &amp; Controls</h3>
            <div class="btn-row">
              <button class="ww-btn" id="btn-mute-ow">Audio: ${this.audio.muted ? 'MUTED' : 'ON'}</button>
            </div>
            <p class="muted" style="margin-top:10px;">WASD Move · Shift Sprint · Space Jump · Mouse Look · LMB Fire · RMB Alt-Fire · 1–4 Weapons · R Reload · E Interact · H Tonic · M Map · I Satchel · J Journal · C Stats</p>
          </div>
        </div>`;

      document.getElementById('btn-qsave').onclick = () => { this.quickSave(); this._renderActiveMenu(); };
      document.getElementById('btn-qload').onclick = () => { this.quickLoad(); this.closeMenu(); };
      document.getElementById('btn-prof').onclick = () => { this.hud.showProfiler = !this.hud.showProfiler; };
      document.getElementById('btn-mute-ow').onclick = () => { this.audio.setMuted(!this.audio.muted); this._renderActiveMenu(); };
      this.menuBody.querySelectorAll('[data-hour]').forEach((b) => {
        b.onclick = () => { this.minuteOfDay = Number(b.dataset.hour) * 60; this.hud.showToast(`Time set to ${b.textContent}`); };
      });
      this.menuBody.querySelectorAll('[data-weather]').forEach((b) => {
        b.onclick = () => { this.weatherIndex = Number(b.dataset.weather); this.audio.setWeatherIntensity(WEATHER_MODES[this.weatherIndex].wind); this._renderActiveMenu(); };
      });
      this.menuBody.querySelectorAll('[data-load-slot]').forEach((b) => {
        b.onclick = () => { this.loadSlot(b.dataset.loadSlot); this.closeMenu(); };
      });
    }
  }

  // ---- CORE SIMULATION STEP ----
  step(dt) {
    this.frames++;
    this.timeSec += dt;
    this.hud.tick(dt);
    if (this.activeMenu) return;

    // World Clock advancement
    this.minuteOfDay += dt * this.timeScale;
    if (this.minuteOfDay >= 1440) {
      this.minuteOfDay -= 1440;
      this.day++;
    }
    const dayInfo = evaluateDaylight(this.minuteOfDay);

    // Keyboard turning fallback (ArrowLeft / ArrowRight / Q / E-free turning)
    if (this.keys.has('ArrowLeft')) this.player.yaw -= 1.85 * dt;
    if (this.keys.has('ArrowRight')) this.player.yaw += 1.85 * dt;
    if (this.keys.has('ArrowUp')) this.player.pitch = clamp(this.player.pitch + 1.1 * dt, -1.1, 1.1);
    if (this.keys.has('ArrowDown')) this.player.pitch = clamp(this.player.pitch - 1.1 * dt, -1.1, 1.1);

    // Movement vector in XZ
    let fwd = 0, str = 0;
    if (this.keys.has('KeyW')) fwd += 1;
    if (this.keys.has('KeyS')) fwd -= 1;
    if (this.keys.has('KeyD')) str += 1;
    if (this.keys.has('KeyA')) str -= 1;

    const moving = fwd !== 0 || str !== 0;
    const sprinting = moving && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && this.director.stamina > 5;
    const baseSpeed = (sprinting ? 14.5 : 8.6) * this.director.getMoveSpeedMult();

    let dx = 0, dz = 0;
    if (moving) {
      const len = Math.hypot(fwd, str);
      fwd /= len; str /= len;
      const sy = Math.sin(this.player.yaw), cy = Math.cos(this.player.yaw);
      dx = (sy * fwd + cy * str) * baseSpeed * dt;
      dz = (-cy * fwd + sy * str) * baseSpeed * dt;
      this.player.velX = dx / dt;
      this.player.velZ = dz / dt;
      this.player.moveBob += dt * (sprinting ? 13 : 9);
      this.stepAccum += Math.hypot(dx, dz);
      if (this.stepAccum > 2.6) {
        this.stepAccum = 0;
        const surf = this.inDungeon ? 'stone' : (this.player.sceneY < WATER_LEVEL + 0.3 ? 'water' : 'dirt');
        this.audio.playStep(surf);
      }
    } else {
      this.player.velX *= 0.8;
      this.player.velZ *= 0.8;
    }

    // Apply collision resolution against nearby building/dungeon AABBs
    const colliders = this.inDungeon
      ? this.dungeon.colliders
      : this.streamer.getNearbyColliders(this.player.worldX, this.player.worldZ);
    const pad = 0.55;
    const curWx = this.inDungeon ? this.player.sceneX : this.player.worldX;
    const curWz = this.inDungeon ? this.player.sceneZ : this.player.worldZ;

    let tryX = curWx + dx;
    let tryZ = curWz + dz;
    for (const c of colliders) {
      if (tryX > c.minX - pad && tryX < c.maxX + pad && curWz > c.minZ - pad && curWz < c.maxZ + pad) tryX = curWx;
      if (tryX > c.minX - pad && tryX < c.maxX + pad && tryZ > c.minZ - pad && tryZ < c.maxZ + pad) tryZ = curWz;
    }
    const movedX = tryX - curWx;
    const movedZ = tryZ - curWz;
    this.player.sceneX += movedX;
    this.player.sceneZ += movedZ;
    this.stateStore.stats.distanceWalked += Math.hypot(movedX, movedZ);

    // Jump & Gravity
    if (this.keys.has('Space') && this.player.onGround) {
      this.player.vy = 6.8;
      this.player.onGround = false;
    }
    this.player.vy -= 18.0 * dt;
    this.player.sceneY += this.player.vy * dt;

    if (this.inDungeon) {
      if (this.player.sceneY <= 0) {
        this.player.sceneY = 0;
        this.player.vy = 0;
        this.player.onGround = true;
      }
    } else {
      // Update continuous chunk streaming & floating-origin recentering!
      const stepRes = this.streamer.update(this.player.sceneX, this.player.sceneZ, this.player.velX, this.player.velZ, 2);
      if (stepRes.shifted) {
        // Shift player's scene coordinates by exact floating-origin delta so world coords stay continuous!
        this.player.sceneX += stepRes.dx;
        this.player.sceneZ += stepRes.dz;
      }
      const wc = this.streamer.streaming.sceneToWorld(this.player.sceneX, this.player.sceneZ);
      this.player.worldX = wc.x;
      this.player.worldZ = wc.z;

      const groundY = Math.max(WATER_LEVEL - 0.55, sampleWorldHeight(wc.x, wc.z));
      if (this.player.sceneY <= groundY) {
        this.player.sceneY = groundY;
        this.player.vy = 0;
        this.player.onGround = true;
      }

      // Check Location Discovery & Region Banners
      const nearLoc = getLocationAt(wc.x, wc.z, 12);
      const biome = sampleBiome(wc.x, wc.z);
      if (nearLoc && nearLoc.loc.id !== this.lastLocationId) {
        this.lastLocationId = nearLoc.loc.id;
        const fresh = this.stateStore.discoverLocation(nearLoc.loc, this.day);
        if (fresh) {
          this.director.grantXp(40);
          this.audio.playChime('discover');
          this.hud.showRegionBanner(nearLoc.loc.name, `Discovered (+40 XP) · ${nearLoc.loc.safe ? 'Safe Frontier Sanctuary' : biome.name}`);
        } else {
          this.hud.showRegionBanner(nearLoc.loc.name, nearLoc.loc.safe ? 'Safe Frontier Sanctuary' : biome.name);
        }
      } else if (!nearLoc && this.lastLocationId !== null) {
        this.lastLocationId = null;
      }
      if (!nearLoc && biome.key !== this.lastBiomeKey) {
        this.lastBiomeKey = biome.key;
        this.hud.showRegionBanner(biome.name, 'Continuous Weird West Wilderness');
      }

      // Sync budgeted wilderness enemies
      this.director.syncExteriorSpawns(this.streamer.chunks, wc.x, wc.z, dayInfo.isNight);
    }

    // Tick DOOM Infinite Pressure, Vitals & Budgeted Enemy AI
    const curBiomeKey = this.inDungeon ? 'mine' : sampleBiome(this.player.worldX, this.player.worldZ).key;
    const pWx = this.inDungeon ? this.player.sceneX : this.player.worldX;
    const pWz = this.inDungeon ? this.player.sceneZ : this.player.worldZ;
    this.director.tickPressureAndVitals(dt, pWx, pWz, this.inDungeon, dayInfo.isNight, curBiomeKey, sprinting);
    this.director.tickEnemies(dt, pWx, this.player.sceneY, pWz, this.inDungeon, (dmg, foeName) => {
      this.hud.showToast(`${foeName} struck you (-${dmg} HP)`);
      if (this.director.hp <= 0) {
        // Respawn safely at Dustwater Crossing with intact persistent world!
        this.director.hp = this.director.getMaxHp();
        this.director.pressure = 0;
        if (this.inDungeon) this.exitDungeon();
        this.fastTravelTo('dustwater');
        this.hud.showRegionBanner('Dustwater Crossing', 'Revived at Frontier Sanctuary');
      }
    });

    // Find closest contextual [E] interactable
    const list = this.inDungeon
      ? this.dungeon.interactables
      : this.streamer.getNearbyInteractables(this.player.worldX, this.player.worldZ);
    let best = null, bestD = 999;
    for (const item of list) {
      const d = Math.hypot(item.wx - pWx, item.wz - pWz);
      if (d <= item.radius && d < bestD) { best = item; bestD = d; }
    }
    this.nearInteractable = best;
  }

  // ---- COMBAT, ALT-FIRE & HARVESTING ----
  fireWeapon(alt = false) {
    const shot = this.director.tryFire(alt);
    if (!shot) return;
    if (shot.isMelee) this.audio.playMelee(alt);
    else this.audio.playShot(shot.weaponId, alt);

    // If melee axe/pickaxe hits a nearby harvestable tree or ore vein, harvest it!
    if (shot.isMelee && this.nearInteractable && (this.nearInteractable.kind === 'tree' || this.nearInteractable.kind.startsWith('ore_'))) {
      this.interact();
      return;
    }

    // Raycast hitscan against active enemies
    const ox = this.inDungeon ? this.player.sceneX : this.player.worldX;
    const oy = this.player.sceneY + this.player.eyeHeight;
    const oz = this.inDungeon ? this.player.sceneZ : this.player.worldZ;
    const fx = Math.sin(this.player.yaw) * Math.cos(this.player.pitch);
    const fy = Math.sin(this.player.pitch);
    const fz = -Math.cos(this.player.yaw) * Math.cos(this.player.pitch);

    let hitIdx = -1, bestDist = shot.range;
    for (let i = 0; i < this.director.enemies.length; i++) {
      const e = this.director.enemies[i];
      const vx = e.wx - ox;
      const vy = (e.wy + e.h * 0.55) - oy;
      const vz = e.wz - oz;
      const proj = vx * fx + vy * fy + vz * fz;
      if (proj < 0.5 || proj > bestDist) continue;
      const perp2 = (vx - fx * proj) ** 2 + (vy - fy * proj) ** 2 + (vz - fz * proj) ** 2;
      const hitRad = Math.max(0.85, e.w * 0.6) + shot.spread * proj * 0.8;
      if (perp2 <= hitRad * hitRad) {
        bestDist = proj;
        hitIdx = i;
      }
    }

    if (hitIdx >= 0) {
      const e = this.director.enemies[hitIdx];
      let dmg = shot.damage * Math.max(1, shot.pellets * 0.65);
      if (e.isOccult) dmg *= shot.occultMult;
      e.hp -= dmg;
      e.hurtFlash = 1.0;
      e.state = 'chase';
      if (shot.burnBonus > 0) e.burnTimer = 2.5;
      this.director.hitMarkerTimer = 0.22;

      if (e.hp <= 0) {
        const res = this.director.killEnemy(hitIdx, this.stateStore);
        this.audio.playChime(res.boss ? 'discover' : 'loot');
        this.hud.showToast(`Defeated ${res.name} (+$${res.rewardGold}, +${res.rewardXp} XP${res.leveled ? ' — LEVEL UP!' : ''})`);
      }
    }
  }

  // ---- CONTEXTUAL [E] INTERACTION (Harvest, Loot, NPCs, Workbench, Campfire, Mines/Dungeons) ----
  interact() {
    const it = this.nearInteractable;
    if (!it) return;

    if (it.kind === 'tree' || it.kind === 'ore_iron' || it.kind === 'ore_silver') {
      this.audio.playMelee(it.kind !== 'tree');
      if (it.kind === 'tree') {
        this.director.materials.timber += 2;
        this.stateStore.stats.treesChopped++;
        this.hud.showToast('Harvested +2 Frontier Timber (Persisted in Chunk)');
      } else if (it.kind === 'ore_silver') {
        this.director.materials.silver += 2;
        this.stateStore.stats.oreMined++;
        this.hud.showToast('Mined +2 Silver Ore (Persisted in Chunk)');
      } else {
        this.director.materials.iron += 2;
        this.stateStore.stats.oreMined++;
        this.hud.showToast('Mined +2 Iron Ore (Persisted in Chunk)');
      }
      this.director.grantXp(12);
      if (this.inDungeon) {
        this.dungeon.sprites = this.dungeon.sprites.filter((s) => s.id !== it.id);
        this.dungeon.interactables = this.dungeon.interactables.filter((s) => s.id !== it.id);
      } else if (it.chunkKey) {
        this.stateStore.markHarvested(it.chunkKey, it.id);
        this.streamer.rebuildChunk(it.chunkKey);
      }
    } else if (it.kind === 'crate') {
      this.audio.playChime('loot');
      const bonus = Math.round(25 * this.director.getGoldMult());
      this.director.gold += bonus;
      this.director.reserveAmmo.lead += 8;
      this.director.materials.tonics += 1;
      this.stateStore.stats.cratesOpened++;
      this.hud.showToast(`Looted Frontier Chest (+$${bonus}, +8 .45 Lead, +1 Tonic)`);
      if (it.chunkKey) {
        this.stateStore.markLooted(it.chunkKey, it.id);
        this.streamer.rebuildChunk(it.chunkKey);
      }
    } else if (it.kind === 'workbench') {
      this.audio.playClick();
      this.openMenu('inventory');
    } else if (it.kind === 'rest_fire') {
      this.audio.playChime('discover');
      this.director.hp = this.director.getMaxHp();
      this.director.stamina = 100;
      this.director.pressure = Math.max(0, this.director.pressure - 40);
      this.minuteOfDay = (this.minuteOfDay + 240) % 1440;
      this.hud.showToast('Rested by the frontier fire — Health & Stamina restored.');
    } else if (it.kind === 'npc') {
      this.audio.playClick();
      this.hud.showToast(`${it.npcName}: "Check Black Hollow Mine to the NE or follow the rails east to Redrock Junction."`, 4.0);
    } else if (it.kind === 'occult_shrine') {
      this.audio.playChime('occult');
      const g = Math.round(45 * this.director.getGoldMult());
      this.director.gold += g;
      this.director.pressure = clamp(this.director.pressure + 25, 0, 100);
      this.director.unlockedArtifacts.add('eschaton_shard');
      this.hud.showToast(`Occult Altar answered: +$${g}, unlocked Eschaton Shard (+25% Supernatural Pressure)`);
    } else if (it.kind === 'dungeon_entrance') {
      this.enterDungeon(it.locationId);
    } else if (it.kind === 'dungeon_chest') {
      this.audio.playChime('discover');
      const g = Math.round(90 * this.director.getGoldMult());
      this.director.gold += g;
      this.director.materials.silver += 3;
      this.director.grantXp(85);
      this.stateStore.clearedDungeons.add(this.dungeon.location.id);
      this.stateStore.stats.expeditionsCleared++;
      this.dungeon.sprites = this.dungeon.sprites.filter((s) => s.id !== it.id);
      this.dungeon.interactables = this.dungeon.interactables.filter((s) => s.id !== it.id);
      this.hud.showToast(`Claimed Relic Vault (+$${g}, +3 Silver, +85 XP) — Expedition Cleared!`);
    } else if (it.kind === 'dungeon_exit') {
      this.exitDungeon();
    }
  }

  placePersistentCampfire() {
    if (this.inDungeon) { this.hud.showToast('Cannot build campfires underground.'); return; }
    if (this.director.materials.timber < 2) { this.hud.showToast('Need 2 Timber to build a campfire.'); return; }
    this.director.materials.timber -= 2;
    const cx = this.player.worldX + Math.sin(this.player.yaw) * 3.0;
    const cz = this.player.worldZ - Math.cos(this.player.yaw) * 3.0;
    const ch = StreamingWorldState.chunkOf(cx, cz);
    const key = StreamingWorldState.key(ch.x, ch.z);
    this.stateStore.addCampfire(key, cx, cz);
    this.streamer.rebuildChunk(key);
    this.hud.showToast('Built Persistent Frontier Campfire!');
  }

  // ---- ENTERABLE MODULAR MINE / CRYPT EXPEDITIONS (RDB + DynaMap) ----
  enterDungeon(locationId) {
    const loc = LOCATION_BY_ID[locationId];
    if (!loc) return;
    const visits = (this.dungeonVisits.get(locationId) || 0) + 1;
    this.dungeonVisits.set(locationId, visits);

    this.exteriorReturn = {
      worldX: this.player.worldX,
      worldZ: this.player.worldZ,
      yaw: this.player.yaw,
    };

    // Dispose any previous dungeon meshes
    for (const m of this.dungeonMeshes) this.renderer.disposeMesh(m);
    this.dungeonMeshes = [];

    this.dungeon = new DungeonExpedition(loc, visits);
    for (const [texKey, b] of this.dungeon.builder.buckets.entries()) {
      if (b.indices.length === 0) continue;
      this.dungeonMeshes.push(
        this.renderer.createBuildingMesh(new Float32Array(b.verts), new Uint16Array(b.indices), texKey)
      );
    }

    this.inDungeon = true;
    this.player.sceneX = this.dungeon.spawnPos.x;
    this.player.sceneY = 0;
    this.player.sceneZ = this.dungeon.spawnPos.z;
    this.player.yaw = 0;
    this.director.spawnDungeonEnemies(this.dungeon.spawnPoints);
    this.audio.playChime('occult');
    this.hud.showRegionBanner(loc.name, `Expedition · ${this.dungeon.mutations.map((m) => m.name).join(' + ')}`);
  }

  exitDungeon() {
    if (!this.inDungeon) return;
    for (const m of this.dungeonMeshes) this.renderer.disposeMesh(m);
    this.dungeonMeshes = [];
    this.inDungeon = false;
    this.dungeon = null;
    this.director.enemies = [];
    this.director.corpses = [];

    const ret = this.exteriorReturn || { worldX: 0, worldZ: 8, yaw: 0 };
    const sp = this.streamer.initAtWorld(ret.worldX, ret.worldZ);
    this.player.sceneX = sp.sceneX;
    this.player.sceneZ = sp.sceneZ;
    this.player.worldX = ret.worldX;
    this.player.worldZ = ret.worldZ;
    this.player.sceneY = sampleWorldHeight(ret.worldX, ret.worldZ);
    this.player.yaw = ret.yaw;
    this.streamer.flushQueue(49);
    this.audio.playChime('discover');
    this.hud.showRegionBanner('Returned to the Frontier', 'Exact exterior world coordinates restored');
  }

  // ---- FAST TRAVEL (Daggerfall World Map) ----
  fastTravelTo(locationId) {
    const loc = LOCATION_BY_ID[locationId];
    if (!loc) return;
    if (this.inDungeon) this.exitDungeon();
    this.closeMenu();
    const tx = loc.x;
    const tz = loc.z + (loc.safe ? 8 : 12);
    const sp = this.streamer.initAtWorld(tx, tz);
    this.player.sceneX = sp.sceneX;
    this.player.sceneZ = sp.sceneZ;
    this.player.worldX = tx;
    this.player.worldZ = tz;
    this.player.sceneY = sampleWorldHeight(tx, tz);
    this.player.yaw = 0;
    this.director.enemies = [];
    this.streamer.flushQueue(49);
    // Advance clock realistically based on distance traveled
    this.minuteOfDay = (this.minuteOfDay + 90) % 1440;
    this.audio.playChime('discover');
    this.hud.showRegionBanner(loc.name, loc.safe ? 'Fast Traveled · Safe Frontier Town' : 'Fast Traveled');
  }

  // ---- VERSIONED SAVE / LOAD ----
  quickSave(slot = 'QuickSave') {
    if (this.inDungeon) { this.hud.showToast('Exit the expedition to save on the frontier.'); return false; }
    const loc = getLocationAt(this.player.worldX, this.player.worldZ, 24);
    const res = this.stateStore.saveToSlot(slot, {
      locationName: loc ? loc.loc.name : sampleBiome(this.player.worldX, this.player.worldZ).name,
      day: this.day,
      minuteOfDay: this.minuteOfDay,
      weatherIndex: this.weatherIndex,
      player: {
        worldX: this.player.worldX,
        worldZ: this.player.worldZ,
        yaw: this.player.yaw,
        pitch: this.player.pitch,
      },
      director: this.director.serialize(),
    });
    this.hud.showToast(res.ok ? `Saved "${slot}" (${(res.bytes / 1024).toFixed(1)} KB)` : `Save failed: ${res.error}`);
    return res.ok;
  }

  quickLoad() {
    return this.loadSlot('QuickSave');
  }

  loadSlot(slot) {
    const data = this.stateStore.loadFromSlot(slot);
    if (!data) { this.hud.showToast(`No save found in "${slot}".`); return false; }
    if (this.inDungeon) this.exitDungeon();
    this.day = data.day || 1;
    this.minuteOfDay = data.minuteOfDay ?? 615;
    this.weatherIndex = data.weatherIndex ?? 0;
    this.director.deserialize(data.director);
    this.director.enemies = [];
    const wx = data.player?.worldX ?? 0;
    const wz = data.player?.worldZ ?? 8;
    const sp = this.streamer.initAtWorld(wx, wz);
    this.player.sceneX = sp.sceneX;
    this.player.sceneZ = sp.sceneZ;
    this.player.worldX = wx;
    this.player.worldZ = wz;
    this.player.sceneY = sampleWorldHeight(wx, wz);
    this.player.yaw = data.player?.yaw ?? 0;
    this.player.pitch = data.player?.pitch ?? -0.04;
    this.streamer.flushQueue(49);
    this.hud.showRegionBanner(`Loaded ${slot}`, data.locationName || 'Frontier');
    return true;
  }

  // ---- RENDER PASS ----
  render() {
    const weather = WEATHER_MODES[this.weatherIndex] || WEATHER_MODES[0];
    const camPos = [
      this.player.sceneX,
      this.player.sceneY + this.player.eyeHeight + Math.sin(this.player.moveBob) * 0.045,
      this.player.sceneZ,
    ];
    this.renderer.renderFrame({
      camPos,
      yaw: this.player.yaw,
      pitch: this.player.pitch,
      timeSec: this.timeSec,
      minuteOfDay: this.minuteOfDay,
      weather,
      pressureTier: this.director.getPressureTier(),
      inDungeon: this.inDungeon,
      dungeonMeshes: this.dungeonMeshes,
      dungeonLights: this.dungeon?.lights,
      dungeonSprites: this.dungeon?.sprites,
      dungeonFogTint: this.dungeon?.mutations?.[0]?.fogTint,
      streamer: this.streamer,
      enemies: this.director.enemies,
      corpses: this.director.corpses,
      worldToScene: (wx, wz) => this.streamer.streaming.worldToScene(wx, wz),
    });

    this.hud.renderGameplayHud({
      menuOpen: !!this.activeMenu,
      director: this.director,
      yaw: this.player.yaw,
      worldPos: { x: this.player.worldX, z: this.player.worldZ },
      minuteOfDay: this.minuteOfDay,
      day: this.day,
      weather,
      nearInteractable: this.nearInteractable,
      inDungeon: this.inDungeon,
      dungeon: this.dungeon,
      moveBob: this.player.moveBob,
      stateStore: this.stateStore,
      telemetry: this.hud.showProfiler ? this.getTelemetry() : null,
    });
  }

  // ---- LIVE TELEMETRY & AUTOMATION ORACLE ----
  getTelemetry() {
    const seam = this.streamer.verifyBoundaryContinuity();
    const mem = performance.memory ? +(performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1) : 0;
    return {
      ready: this.ready,
      frames: this.frames,
      fps: this.fps,
      errors: [...this.errors],
      inDungeon: this.inDungeon,
      dungeonName: this.dungeon ? this.dungeon.location.name : null,
      worldX: this.player.worldX,
      worldY: this.player.sceneY,
      worldZ: this.player.worldZ,
      sceneX: this.player.sceneX,
      sceneZ: this.player.sceneZ,
      chunkX: this.streamer.streaming.currentChunk.x,
      chunkZ: this.streamer.streaming.currentChunk.z,
      recenterCount: this.streamer.streaming.recenterCount,
      loadedChunks: this.streamer.chunks.size,
      peakLoadedChunks: this.streamer.metrics.peakLoadedChunks,
      totalLoads: this.streamer.metrics.totalLoads,
      totalUnloads: this.streamer.metrics.totalUnloads,
      pooledBuffers: this.streamer.arrayPool.getPooledCount(),
      poolReuses: this.streamer.arrayPool.reuses,
      activeGpuMeshes: this.renderer.stats.activeGpuMeshes,
      disposedMeshes: this.renderer.stats.disposedMeshes,
      drawCalls: this.renderer.stats.drawCalls,
      drawnChunks: this.renderer.stats.drawnChunks,
      culledChunks: this.renderer.stats.culledChunks,
      drawnSprites: this.renderer.stats.drawnSprites,
      boundaryMaxError: seam.maxErr,
      boundaryPairsChecked: seam.pairs,
      activeEnemies: this.director.enemies.length,
      activeCorpses: this.director.corpses.length,
      aiTicked: this.director.aiTickedLastFrame,
      hp: this.director.hp,
      maxHp: this.director.getMaxHp(),
      gold: this.director.gold,
      pressure: this.director.pressure,
      pressureTier: this.director.getPressureTier().name,
      equippedMod: this.director.equippedModId,
      equippedArtifacts: [...this.director.equippedArtifacts],
      discoveredLocations: [...this.stateStore.discoveredLocations],
      persistedMutations: this.stateStore.getPersistedMutationCount(),
      materials: { ...this.director.materials },
      biome: sampleBiome(this.player.worldX, this.player.worldZ).name,
      safeTown: !this.inDungeon && !!isInSafeTown(this.player.worldX, this.player.worldZ),
      nearInteractable: this.nearInteractable ? this.nearInteractable.label : null,
      jsHeapMB: mem,
    };
  }
}

// Boot immediately on page load and expose automation oracle cleanly
const app = new WeirdWestOpenWorld();
window.__weirdWestWorld = {
  app,
  getTelemetry: () => app.getTelemetry(),
  teleportWorld: (wx, wz, yaw = 0, pitch = -0.04) => {
    if (app.inDungeon) app.exitDungeon();
    const sp = app.streamer.initAtWorld(wx, wz);
    app.player.sceneX = sp.sceneX;
    app.player.sceneZ = sp.sceneZ;
    app.player.worldX = wx;
    app.player.worldZ = wz;
    app.player.sceneY = sampleWorldHeight(wx, wz);
    app.player.yaw = yaw;
    app.player.pitch = pitch;
    app.streamer.flushQueue(49);
    app.render();
    return app.getTelemetry();
  },
  // Continuous step-by-step walk along a vector (triggers real chunk streaming, floating origin & unload!)
  walkContinuous: (dx, dz, steps = 40) => {
    const sx = dx / steps, sz = dz / steps;
    for (let i = 0; i < steps; i++) {
      app.player.sceneX += sx;
      app.player.sceneZ += sz;
      const res = app.streamer.update(app.player.sceneX, app.player.sceneZ, sx * 20, sz * 20, 6);
      if (res.shifted) {
        app.player.sceneX += res.dx;
        app.player.sceneZ += res.dz;
      }
      const wc = app.streamer.streaming.sceneToWorld(app.player.sceneX, app.player.sceneZ);
      app.player.worldX = wc.x;
      app.player.worldZ = wc.z;
      app.player.sceneY = Math.max(WATER_LEVEL - 0.5, sampleWorldHeight(wc.x, wc.z));
      app.stateStore.stats.distanceWalked += Math.hypot(sx, sz);
      app.director.syncExteriorSpawns(app.streamer.chunks, wc.x, wc.z, evaluateDaylight(app.minuteOfDay).isNight);
    }
    app.streamer.flushQueue(49);
    app.step(0.016);
    app.render();
    return app.getTelemetry();
  },
  interact: () => { app.interact(); app.render(); return app.getTelemetry(); },
  fire: (alt = false) => { app.fireWeapon(alt); app.render(); return app.getTelemetry(); },
  setTime: (hour) => { app.minuteOfDay = hour * 60; app.render(); },
  setWeather: (idx) => { app.weatherIndex = idx; app.render(); },
  openMenu: (tab) => { app.openMenu(tab); app.render(); },
  closeMenu: () => { app.closeMenu(); app.render(); },
  toggleProfiler: (on) => { app.hud.showProfiler = on; app.render(); },
  enterDungeon: (id) => { app.enterDungeon(id); app.render(); return app.getTelemetry(); },
  exitDungeon: () => { app.exitDungeon(); app.render(); return app.getTelemetry(); },
  quickSave: () => app.quickSave(),
  quickLoad: () => app.quickLoad(),
};

app.boot().catch((e) => {
  app.errors.push(String(e));
  console.error(e);
});
