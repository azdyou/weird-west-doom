// Handcrafted Red Dead Redemption-Inspired Retro Western HUD,
// First-Person Frontier Weapon Viewmodel, and Interactive Daggerfall World Map Renderer.
// Strictly decluttered active gameplay HUD; all secondary data lives in dedicated menus ([M]/[I]/[J]/[C]/[ESC]).

import { clamp } from '../engine/math.js';
import {
  FRONTIER_LOCATIONS, ROAD_PATHS, RAILROAD_PATH, RIVER_PATH, LAKE_BASINS, WATER_LEVEL,
} from '../world/worldConfig.js';
import { sampleBiome, sampleWorldHeight } from '../world/worldGen.js';
import { WEAPON_MODS, OCCULT_ARTIFACTS } from '../gameplay/doomInfiniteDirector.js';

export class WesternHud {
  constructor(hudCanvas) {
    this.canvas = hudCanvas;
    this.ctx = hudCanvas.getContext('2d');
    this.banner = { title: '', subtitle: '', timer: 0, maxTimer: 3.6 };
    this.toast = { text: '', timer: 0 };
    this.showProfiler = false;
    this.mapCacheCanvas = null; // Pre-rendered parchment terrain biome base for ultra-fast interactive world map!
    this.mapView = { cx: 0, cz: 0, zoom: 1.0 }; // Pan & zoom state for [M] World Map
  }

  showRegionBanner(title, subtitle = '') {
    this.banner.title = title;
    this.banner.subtitle = subtitle;
    this.banner.timer = 3.6;
    this.banner.maxTimer = 3.6;
  }

  showToast(text, duration = 2.6) {
    this.toast.text = text;
    this.toast.timer = duration;
  }

  tick(dt) {
    if (this.banner.timer > 0) this.banner.timer = Math.max(0, this.banner.timer - dt);
    if (this.toast.timer > 0) this.toast.timer = Math.max(0, this.toast.timer - dt);
  }

  // ---- ACTIVE GAMEPLAY HUD RENDER (Clean, Uncluttered Red Dead Western Hierarchy!) ----
  renderGameplayHud(state) {
    const c = this.canvas;
    if (c.width !== c.clientWidth || c.height !== c.clientHeight) {
      c.width = Math.max(320, c.clientWidth);
      c.height = Math.max(200, c.clientHeight);
    }
    const ctx = this.ctx;
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);

    if (state.menuOpen) return; // Zero background HUD clutter behind menus!

    const { director, yaw, worldPos, minuteOfDay, day, weather, nearInteractable,
            inDungeon, dungeon, moveBob, stateStore, telemetry } = state;

    // 1. Subtle Warm Vignette (deepens gently under low HP or high Supernatural Pressure)
    const lowHp = clamp(1 - director.hp / director.getMaxHp(), 0, 1);
    const press = director.pressure / 100;
    if (lowHp > 0.45 || press > 0.25) {
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.34, w * 0.5, h * 0.5, w * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      const r = lowHp > 0.45 ? 120 : 88;
      const b = press > 0.25 && lowHp <= 0.45 ? 64 : 18;
      const a = Math.max(lowHp > 0.45 ? (lowHp - 0.45) * 0.65 : 0, press * 0.32);
      vig.addColorStop(1, `rgba(${r}, 14, ${b}, ${a.toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. First-Person Retro Frontier Weapon Viewmodel (Bottom-Right Foreground)
    this._drawWeaponViewmodel(ctx, w, h, director, moveBob);

    // 3. Minimalist Western Reticle (center dot + crisp subtle hitmarker)
    const cx = w * 0.5, cy = h * 0.5;
    ctx.save();
    ctx.fillStyle = 'rgba(248, 224, 174, 0.88)';
    ctx.strokeStyle = 'rgba(18, 10, 5, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (director.hitMarkerTimer > 0) {
      ctx.strokeStyle = 'rgba(226, 66, 44, 0.95)';
      ctx.lineWidth = 2;
      for (const [dx, dy] of [[-1,-1],[1,-1],[-1,1],[1,1]]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx * 5, cy + dy * 5);
        ctx.lineTo(cx + dx * 11, cy + dy * 11);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 4. Top-Center Minimalist Frontier Compass Ribbon (RDR/Daggerfall inspired)
    if (!inDungeon) {
      this._drawCompass(ctx, w, yaw, worldPos, stateStore, director);
    } else if (dungeon) {
      this._drawDungeonStrip(ctx, w, dungeon, director);
    }

    // 5. Bottom-Left RDR-Inspired Antique Brass Health & Stamina Core Rings
    this._drawRdrCores(ctx, h, director, day, minuteOfDay, weather);

    // 6. Bottom-Right Handcrafted Weapon Plate & Visual Brass Cylinder
    this._drawWeaponPlate(ctx, w, h, director);

    // 7. Contextual Interaction Prompt (ONLY when near an interactable!)
    if (nearInteractable) {
      this._drawContextPrompt(ctx, w, h, nearInteractable.label);
    }

    // 8. Fading Cinematic Frontier Region Discovery Banner
    if (this.banner.timer > 0) {
      this._drawRegionBanner(ctx, w, h);
    }

    // 9. Concise Action Toast (harvest/loot/save notification, bottom-center above prompt)
    if (this.toast.timer > 0) {
      this._drawToast(ctx, w, h);
    }

    // 10. Optional [F3] Compact Streaming Profiler (Hidden by default!)
    if (this.showProfiler && telemetry) {
      this._drawProfiler(ctx, telemetry);
    }
  }

  _drawRdrCores(ctx, h, director, day, minuteOfDay, weather) {
    const baseX = 48;
    const baseY = h - 54;
    const maxHp = director.getMaxHp();
    const hpFrac = clamp(director.hp / maxHp, 0, 1);
    const stFrac = clamp(director.stamina / 100, 0, 1);

    // Subtle dark leather backing plate behind the two core dials
    ctx.save();
    ctx.fillStyle = 'rgba(16, 10, 7, 0.72)';
    ctx.strokeStyle = 'rgba(184, 134, 62, 0.65)';
    ctx.lineWidth = 1.4;
    this._roundRect(ctx, 18, h - 92, 168, 76, 8);
    ctx.fill();
    ctx.stroke();

    // Helper for one sculpted circular RDR core ring
    const drawCore = (x, y, frac, ringCol, iconKind, valText) => {
      const rad = 21;
      // Outer dark track
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(22, 14, 10, 0.92)';
      ctx.fill();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(72, 54, 38, 0.65)';
      ctx.stroke();

      // Active value arc (clockwise from top)
      ctx.beginPath();
      ctx.arc(x, y, rad, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = ringCol;
      ctx.stroke();

      // Inner filigree brass rim
      ctx.beginPath();
      ctx.arc(x, y, rad - 4, 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(205, 162, 86, 0.45)';
      ctx.stroke();

      // Core Emblem
      ctx.fillStyle = frac < 0.25 ? '#e04234' : '#f1d8aa';
      if (iconKind === 'hp') {
        // Crisp frontier cross/heart emblem
        ctx.fillRect(x - 2.5, y - 8, 5, 16);
        ctx.fillRect(x - 8, y - 2.5, 16, 5);
      } else {
        // Crisp frontier spur/bolt emblem
        ctx.beginPath();
        ctx.moveTo(x + 2, y - 9);
        ctx.lineTo(x - 6, y + 1);
        ctx.lineTo(x, y + 1);
        ctx.lineTo(x - 2, y + 9);
        ctx.lineTo(x + 6, y - 1);
        ctx.lineTo(x, y - 1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.font = '600 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#dec498';
      ctx.fillText(valText, x, y + 32);
    };

    drawCore(baseX, baseY - 6, hpFrac, hpFrac < 0.3 ? '#d93829' : '#c84232', 'hp', `${Math.ceil(director.hp)}`);
    drawCore(baseX + 58, baseY - 6, stFrac, '#d9a441', 'stam', `${Math.ceil(director.stamina)}`);

    // Clean Frontier Clock & Dollars beside cores
    const hrs = Math.floor((minuteOfDay % 1440) / 60);
    const mins = Math.floor(minuteOfDay % 60);
    const ampm = hrs >= 12 ? 'PM' : 'AM';
    const h12 = hrs % 12 || 12;
    const tStr = `${h12}:${String(mins).padStart(2, '0')} ${ampm}`;

    ctx.textAlign = 'left';
    ctx.font = '700 12px Georgia, serif';
    ctx.fillStyle = '#f2cf82';
    ctx.fillText(`$${director.gold}`, 134, h - 66);
    ctx.font = '600 10px Georgia, serif';
    ctx.fillStyle = '#d4bc94';
    ctx.fillText(`Day ${day}`, 134, h - 50);
    ctx.fillStyle = '#a8906e';
    ctx.fillText(tStr, 134, h - 36);
    ctx.font = 'italic 9.5px Georgia, serif';
    ctx.fillStyle = '#9b8364';
    const shortWeather = weather.name.includes('Dust') ? 'Dust Storm' : weather.name.includes('Fog') ? 'Occult Fog' : 'Clear';
    ctx.fillText(shortWeather, 134, h - 23);
    ctx.restore();
  }

  _drawWeaponPlate(ctx, w, h, director) {
    const wep = director.getActiveWeapon();
    const mod = director.getEquippedMod();
    const pw = 216, ph = 78;
    const x0 = w - pw - 18, y0 = h - ph - 16;

    ctx.save();
    ctx.fillStyle = 'rgba(16, 10, 7, 0.76)';
    ctx.strokeStyle = 'rgba(184, 134, 62, 0.72)';
    ctx.lineWidth = 1.4;
    this._roundRect(ctx, x0, y0, pw, ph, 7);
    ctx.fill();
    ctx.stroke();

    // Ornamental top brass rule
    ctx.fillStyle = 'rgba(201, 138, 58, 0.22)';
    ctx.fillRect(x0 + 8, y0 + 23, pw - 16, 1);

    // Weapon Title
    ctx.font = '700 12px Georgia, serif';
    ctx.fillStyle = '#f5d287';
    ctx.textAlign = 'left';
    ctx.fillText(wep.name.toUpperCase(), x0 + 12, y0 + 17);

    // Equipped Weapon Mod tiny gold badge
    if (mod && wep.ammoType) {
      ctx.font = 'italic 10px Georgia, serif';
      ctx.fillStyle = '#cfa76b';
      ctx.fillText(mod.name, x0 + 12, y0 + 68);
    } else {
      ctx.font = 'italic 10px Georgia, serif';
      ctx.fillStyle = '#a98e6a';
      ctx.fillText(`Alt [RMB]: ${wep.altName}`, x0 + 12, y0 + 68);
    }

    if (wep.ammoType) {
      const cap = director.getEffectiveMagSize(wep);
      const cur = director.magAmmo[wep.id] || 0;
      const res = director.reserveAmmo[wep.ammoType] || 0;

      // Visual Brass Cylinder / Shell Indicator!
      const cylX = x0 + 38, cylY = y0 + 44, rad = 13;
      ctx.beginPath();
      ctx.arc(cylX, cylY, rad + 4, 0, Math.PI * 2);
      ctx.fillStyle = '#241810';
      ctx.fill();
      ctx.strokeStyle = '#9c7138';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      const dots = Math.min(8, cap);
      for (let i = 0; i < dots; i++) {
        const ang = -Math.PI * 0.5 + (i / dots) * Math.PI * 2;
        const dx = cylX + Math.cos(ang) * (rad - 2.5);
        const dy = cylY + Math.sin(ang) * (rad - 2.5);
        ctx.beginPath();
        ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = i < cur ? '#f0be52' : '#3a2b1e';
        ctx.fill();
      }

      // Large crisp Ammo Fraction
      ctx.textAlign = 'right';
      if (director.reloadTimer > 0) {
        ctx.font = '700 13px Georgia, serif';
        ctx.fillStyle = '#f09c42';
        ctx.fillText('RELOADING...', x0 + pw - 12, y0 + 48);
      } else {
        ctx.font = '700 22px Georgia, serif';
        ctx.fillStyle = cur === 0 ? '#d94834' : '#f7e5c3';
        ctx.fillText(`${cur}`, x0 + pw - 52, y0 + 50);
        ctx.font = '600 13px Georgia, serif';
        ctx.fillStyle = '#a98e6a';
        ctx.fillText(`/ ${res}`, x0 + pw - 12, y0 + 50);
      }
    } else {
      ctx.textAlign = 'right';
      ctx.font = '600 12px Georgia, serif';
      ctx.fillStyle = '#d9be92';
      ctx.fillText('HARVEST & MELEE', x0 + pw - 12, y0 + 47);
    }

    // Subtle menu shortcut hint line tucked cleanly below weapon plate
    ctx.textAlign = 'right';
    ctx.font = '600 9.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(218, 192, 148, 0.58)';
    ctx.fillText('[M] Map · [I] Satchel · [J] Journal · [C] Stats · [ESC] Camp', w - 20, h - 4);
    ctx.restore();
  }

  _drawCompass(ctx, w, yaw, worldPos, stateStore, director) {
    const cw = 320, ch = 26;
    const x0 = (w - cw) * 0.5, y0 = 12;

    ctx.save();
    ctx.fillStyle = 'rgba(16, 10, 7, 0.68)';
    ctx.strokeStyle = 'rgba(184, 134, 62, 0.55)';
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, x0, y0, cw, ch, 4);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.rect(x0 + 6, y0, cw - 12, ch);
    ctx.clip();

    // Forward vector is (sin(yaw), -cos(yaw)), so yaw=0 is North (-Z), yaw=PI/2 is East (+X)
    const headingDeg = ((yaw * 180 / Math.PI) % 360 + 360) % 360;
    const pxPerDeg = cw / 150;
    const cardinals = [
      { deg: 0, lbl: 'N' }, { deg: 45, lbl: 'NE' }, { deg: 90, lbl: 'E' }, { deg: 135, lbl: 'SE' },
      { deg: 180, lbl: 'S' }, { deg: 225, lbl: 'SW' }, { deg: 270, lbl: 'W' }, { deg: 315, lbl: 'NW' },
    ];
    ctx.textAlign = 'center';
    for (const c of cardinals) {
      let diff = ((c.deg - headingDeg + 540) % 360) - 180;
      const px = w * 0.5 + diff * pxPerDeg;
      ctx.font = c.lbl.length === 1 ? '700 11px Georgia, serif' : '600 9.5px Georgia, serif';
      ctx.fillStyle = c.lbl === 'N' ? '#f2ba59' : '#c7ae86';
      ctx.fillText(c.lbl, px, y0 + 17);
    }

    // Subtle landmark ticks on compass (discovered or nearby <= 220m, plus hidden shrines if Brimstone Lantern active!)
    const revealsHidden = director.hasArtifact('brimstone_lantern');
    for (const loc of FRONTIER_LOCATIONS) {
      const dist = Math.hypot(loc.x - worldPos.x, loc.z - worldPos.z);
      if (dist > 240 && !stateStore.discoveredLocations.has(loc.id)) continue;
      if (loc.hidden && !revealsHidden && !stateStore.discoveredLocations.has(loc.id) && dist > 75) continue;
      const ang = Math.atan2(loc.x - worldPos.x, -(loc.z - worldPos.z));
      const deg = ((ang * 180 / Math.PI) % 360 + 360) % 360;
      const diff = ((deg - headingDeg + 540) % 360) - 180;
      if (Math.abs(diff) > 74) continue;
      const px = w * 0.5 + diff * pxPerDeg;
      ctx.fillStyle = loc.safe ? '#ffd27d' : loc.dungeon ? '#72c8ff' : '#d66f42';
      ctx.beginPath();
      ctx.moveTo(px, y0 + 3);
      ctx.lineTo(px + 3.5, y0 + 7);
      ctx.lineTo(px, y0 + 11);
      ctx.lineTo(px - 3.5, y0 + 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Center brass notch
    ctx.fillStyle = '#ffd27d';
    ctx.beginPath();
    ctx.moveTo(w * 0.5, y0 + ch);
    ctx.lineTo(w * 0.5 - 4, y0 + ch + 5);
    ctx.lineTo(w * 0.5 + 4, y0 + ch + 5);
    ctx.closePath();
    ctx.fill();

    // Subtle Supernatural Pressure Omen Pill ONLY when pressure > 10
    if (director.pressure > 10) {
      const tier = director.getPressureTier();
      ctx.font = '700 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = tier.tier >= 3 ? '#f05a4f' : '#cc8bf0';
      ctx.fillText(`✦ ${tier.name.toUpperCase()} (${Math.round(director.pressure)}%) ✦`, w * 0.5, y0 + ch + 18);
    }
    ctx.restore();
  }

  _drawDungeonStrip(ctx, w, dungeon, director) {
    const cw = 390, ch = 36;
    const x0 = (w - cw) * 0.5, y0 = 12;
    ctx.save();
    ctx.fillStyle = 'rgba(18, 10, 12, 0.80)';
    ctx.strokeStyle = 'rgba(176, 114, 212, 0.72)';
    ctx.lineWidth = 1.3;
    this._roundRect(ctx, x0, y0, cw, ch, 5);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = '700 12px Georgia, serif';
    ctx.fillStyle = '#f2cf82';
    ctx.fillText(dungeon.location.name.toUpperCase(), w * 0.5, y0 + 15);
    ctx.font = 'italic 10px Georgia, serif';
    ctx.fillStyle = '#c89be8';
    const muts = dungeon.mutations.map((m) => m.name).join(' · ');
    ctx.fillText(`Expedition: ${muts} · Pressure ${Math.round(director.pressure)}%`, w * 0.5, y0 + 29);
    ctx.restore();
  }

  _drawContextPrompt(ctx, w, h, label) {
    ctx.save();
    ctx.font = '600 13px Georgia, serif';
    const text = `[E]  ${label}`;
    const tw = Math.max(210, ctx.measureText(text).width + 36);
    const x0 = (w - tw) * 0.5, y0 = h - 104;
    ctx.fillStyle = 'rgba(18, 11, 7, 0.84)';
    ctx.strokeStyle = '#d49a42';
    ctx.lineWidth = 1.4;
    this._roundRect(ctx, x0, y0, tw, 32, 5);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fae1ab';
    ctx.fillText(text, w * 0.5, y0 + 21);
    ctx.restore();
  }

  _drawRegionBanner(ctx, w, h) {
    const t = this.banner.timer;
    const alpha = t > 3.1 ? (3.6 - t) / 0.5 : t < 0.7 ? t / 0.7 : 1;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    const y = h * 0.19;
    ctx.textAlign = 'center';
    ctx.font = '700 26px Georgia, "Times New Roman", serif';
    ctx.fillStyle = '#180c05';
    ctx.fillText(this.banner.title.toUpperCase(), w * 0.5 + 2, y + 2);
    ctx.fillStyle = '#f6d58b';
    ctx.fillText(this.banner.title.toUpperCase(), w * 0.5, y);

    // Ornamental brass frontier rule
    ctx.strokeStyle = 'rgba(218, 162, 74, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 150, y + 10);
    ctx.lineTo(w * 0.5 + 150, y + 10);
    ctx.stroke();

    if (this.banner.subtitle) {
      ctx.font = 'italic 13px Georgia, serif';
      ctx.fillStyle = '#e6cfa8';
      ctx.fillText(this.banner.subtitle, w * 0.5, y + 28);
    }
    ctx.restore();
  }

  _drawToast(ctx, w, h) {
    const a = clamp(this.toast.timer / 0.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '600 12px Georgia, serif';
    const tw = Math.min(w - 60, ctx.measureText(this.toast.text).width + 32);
    const x0 = (w - tw) * 0.5, y0 = h - 142;
    ctx.fillStyle = 'rgba(18, 12, 8, 0.82)';
    ctx.strokeStyle = 'rgba(201, 138, 58, 0.65)';
    ctx.lineWidth = 1;
    this._roundRect(ctx, x0, y0, tw, 26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f3dcb0';
    ctx.fillText(this.toast.text, w * 0.5, y0 + 17);
    ctx.restore();
  }

  _drawWeaponViewmodel(ctx, w, h, director, moveBob) {
    const wep = director.getActiveWeapon();
    const kick = director.recoilKick;
    const relDip = director.reloadTimer > 0 ? Math.sin(director.reloadTimer * 5) * 32 + 46 : 0;
    const bx = Math.sin(moveBob * 0.5) * 8;
    const by = Math.abs(Math.cos(moveBob * 0.5)) * 7 + relDip;
    const cx = w * 0.65 + bx;
    const cy = h + 8 + by - kick * 28;
    const isSilver = director.equippedModId === 'silver_barrel';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-kick * 0.22);

    // Warm golden muzzle flash burst
    if (director.muzzleFlash > 0.1 && wep.ammoType) {
      const r = 42 + director.muzzleFlash * 46;
      const g = ctx.createRadialGradient(-34, -182, 5, -34, -182, r);
      g.addColorStop(0, 'rgba(255, 254, 224, 0.98)');
      g.addColorStop(0.42, 'rgba(255, 174, 48, 0.78)');
      g.addColorStop(1, 'rgba(255, 84, 18, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(-34, -182, r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (wep.id === 'revolver') {
      // Sculpted Peacekeeper .45 Single-Action Army Revolver + leather-gloved gunslinger hand!
      // Duster sleeve & leather glove gripping walnut butt
      ctx.fillStyle = '#3b2517';
      ctx.strokeStyle = '#140b06';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(26, 20); ctx.lineTo(106, 20); ctx.lineTo(74, -56); ctx.lineTo(14, -48); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Leather glove knuckles & thumb on hammer
      ctx.fillStyle = '#5c3820';
      ctx.beginPath();
      ctx.roundRect(10, -68, 48, 46, 10);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#472a16';
      ctx.fillRect(14, -56, 38, 8);
      ctx.fillRect(16, -42, 36, 8);
      // Checkered walnut revolver grip peeking from palm
      ctx.fillStyle = '#6c3a1d';
      ctx.beginPath();
      ctx.moveTo(14, -22); ctx.lineTo(42, -22); ctx.lineTo(30, -78); ctx.lineTo(4, -74); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Hammer spur & trigger guard
      ctx.fillStyle = '#8b929c';
      ctx.beginPath();
      ctx.moveTo(16, -86); ctx.lineTo(34, -104); ctx.lineTo(38, -96); ctx.lineTo(22, -78); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Main blued-steel / silver-inlaid frame
      const metalDark = isSilver ? '#8ea2b4' : '#3a4048';
      const metalMid  = isSilver ? '#c6d8e6' : '#58606b';
      const metalHi   = isSilver ? '#eef7ff' : '#8e98a6';
      ctx.fillStyle = metalMid;
      ctx.beginPath();
      ctx.moveTo(-14, -76); ctx.lineTo(28, -76); ctx.lineTo(22, -112); ctx.lineTo(-18, -112); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Fluted brass/silver revolving cylinder
      ctx.fillStyle = isSilver ? '#d8e4ee' : '#c6933d';
      ctx.beginPath();
      ctx.roundRect(-16, -122, 34, 38, 5);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = isSilver ? '#8d9eae' : '#8a6222';
      ctx.fillRect(-10, -118, 5, 30);
      ctx.fillRect(0, -118, 5, 30);
      ctx.fillRect(10, -118, 4, 30);
      // Long tapered octagonal Peacekeeper barrel + ejector rod
      ctx.fillStyle = metalDark;
      ctx.beginPath();
      ctx.moveTo(-14, -116); ctx.lineTo(-48, -196); ctx.lineTo(-24, -200); ctx.lineTo(14, -116); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Crisp top rib specular highlight
      ctx.fillStyle = metalHi;
      ctx.beginPath();
      ctx.moveTo(-6, -116); ctx.lineTo(-39, -197); ctx.lineTo(-32, -198); ctx.lineTo(2, -116); ctx.closePath();
      ctx.fill();
      // Brass blade front sight
      ctx.fillStyle = '#f6c859';
      ctx.fillRect(-40, -206, 5, 11);
      ctx.strokeRect(-40, -206, 5, 11);
    } else if (wep.id === 'shotgun') {
      // Coach Double-Barrel Shotgun with walnut forend, twin barrels & brass bead sight
      ctx.fillStyle = '#5a3118';
      ctx.strokeStyle = '#140b06';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(22, 24); ctx.lineTo(96, 24); ctx.lineTo(44, -84); ctx.lineTo(-4, -76); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Twin side-by-side barrels
      ctx.fillStyle = isSilver ? '#b8cad8' : '#353b42';
      ctx.beginPath();
      ctx.moveTo(-10, -78); ctx.lineTo(-52, -192); ctx.lineTo(-26, -196); ctx.lineTo(14, -78); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = isSilver ? '#d0e0ec' : '#4a525c';
      ctx.beginPath();
      ctx.moveTo(12, -78); ctx.lineTo(-26, -196); ctx.lineTo(-1, -198); ctx.lineTo(34, -78); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Center rib + brass bead
      ctx.fillStyle = '#c8973f';
      ctx.fillRect(-29, -200, 6, 6);
    } else if (wep.id === 'rifle') {
      // Frontier Lever-Action Repeater with brass Henry receiver
      ctx.fillStyle = '#60351a';
      ctx.strokeStyle = '#140b06';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(26, 24); ctx.lineTo(94, 24); ctx.lineTo(36, -84); ctx.lineTo(-2, -76); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ce9a3e';
      ctx.fillRect(-10, -118, 42, 46);
      ctx.strokeRect(-10, -118, 42, 46);
      ctx.fillStyle = isSilver ? '#c2d4e2' : '#3b414a';
      ctx.beginPath();
      ctx.moveTo(-4, -116); ctx.lineTo(-52, -214); ctx.lineTo(-32, -218); ctx.lineTo(16, -116); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else {
      // Frontier Woodsman Axe / Mining Pick with forged steel bevel
      ctx.fillStyle = '#6c4220';
      ctx.strokeStyle = '#180e08';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(20, 24); ctx.lineTo(44, 24); ctx.lineTo(-12, -168); ctx.lineTo(-30, -162); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7e8894';
      ctx.beginPath();
      ctx.moveTo(-20, -160); ctx.lineTo(-80, -184); ctx.lineTo(-74, -116); ctx.lineTo(-12, -130); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d8e2eb';
      ctx.beginPath();
      ctx.moveTo(-80, -184); ctx.lineTo(-74, -116); ctx.lineTo(-65, -120); ctx.lineTo(-70, -180); ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawProfiler(ctx, t) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 8, 6, 0.84)';
    ctx.strokeStyle = '#9c7138';
    ctx.lineWidth = 1;
    this._roundRect(ctx, 12, 12, 268, 148, 5);
    ctx.fill();
    ctx.stroke();
    ctx.font = '11px monospace';
    ctx.fillStyle = '#e7d1b0';
    ctx.textAlign = 'left';
    const lines = [
      `FPS: ${t.fps.toFixed(1)} | Draws: ${t.drawCalls} | Sprites: ${t.drawnSprites}`,
      `World: (${t.worldX.toFixed(1)}, ${t.worldZ.toFixed(1)}) Chunk (${t.chunkX},${t.chunkZ})`,
      `Chunks: ${t.loadedChunks} loaded (${t.drawnChunks} vis / ${t.culledChunks} culled)`,
      `Stream: +${t.totalLoads} loads / -${t.totalUnloads} unloads | Pool:${t.pooledBuffers}`,
      `GPU Meshes: ${t.activeGpuMeshes} (disposed:${t.disposedMeshes})`,
      `Seam Max Err: ${t.boundaryMaxError.toFixed(4)}m (${t.boundaryPairsChecked} edges)`,
      `Foes: ${t.activeEnemies}/12 (AI:${t.aiTicked}) | Corpses: ${t.activeCorpses}/10`,
      `Recenter Shifts: ${t.recenterCount} | Heap: ${t.jsHeapMB} MB`,
    ];
    lines.forEach((ln, i) => ctx.fillText(ln, 20, 30 + i * 16));
    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---- DAGGERFALL-STYLE INTERACTIVE PARCHMENT WORLD MAP RENDERER ([M]) ----
  _ensureMapBase() {
    if (this.mapCacheCanvas) return this.mapCacheCanvas;
    const sw = 330, sh = 200; // Full-bleed 16.5:10 aspect matching 660x400 map canvas!
    const cv = document.createElement('canvas');
    cv.width = sw; cv.height = sh;
    const c = cv.getContext('2d');
    const img = c.createImageData(sw, sh);
    const spanX = 1280, spanZ = 780;
    for (let py = 0; py < sh; py++) {
      const wz = (py / sh - 0.5) * spanZ;
      for (let px = 0; px < sw; px++) {
        const wx = (px / sw - 0.5) * spanX;
        const h = sampleWorldHeight(wx, wz);
        const b = sampleBiome(wx, wz);
        const idx = (py * sw + px) * 4;
        if (h <= WATER_LEVEL) {
          img.data[idx] = 56; img.data[idx + 1] = 104; img.data[idx + 2] = 122; img.data[idx + 3] = 255;
        } else {
          const elev = clamp((h - 2) / 26, 0, 1);
          const contour = (Math.floor(h * 0.5) % 2 === 0) ? 0.96 : 1.04;
          const r = (b.color[0] * 0.55 + 0.42) * (0.76 + elev * 0.32) * contour * 255;
          const g = (b.color[1] * 0.52 + 0.36) * (0.76 + elev * 0.32) * contour * 255;
          const bl = (b.color[2] * 0.45 + 0.25) * (0.76 + elev * 0.32) * contour * 255;
          img.data[idx] = clamp(r, 0, 255);
          img.data[idx + 1] = clamp(g, 0, 255);
          img.data[idx + 2] = clamp(bl, 0, 255);
          img.data[idx + 3] = 255;
        }
      }
    }
    c.putImageData(img, 0, 0);
    this.mapCacheCanvas = cv;
    return cv;
  }

  renderWorldMap(canvas, worldPos, yaw, stateStore, director) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const base = this._ensureMapBase();
    const scale = (w / 1280) * this.mapView.zoom;
    const toPx = (wx, wz) => [
      w * 0.5 + (wx - this.mapView.cx) * scale,
      h * 0.5 + (wz - this.mapView.cz) * scale,
    ];

    ctx.fillStyle = '#24180f';
    ctx.fillRect(0, 0, w, h);

    // Draw full-bleed antique parchment biome terrain raster
    const [bx0, bz0] = toPx(-640, -390);
    const [bx1, bz1] = toPx(640, 390);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(base, bx0, bz0, bx1 - bx0, bz1 - bz0);

    // Draw Rio Rojo River spine
    ctx.strokeStyle = '#3b7d94';
    ctx.lineWidth = Math.max(2, 5 * this.mapView.zoom);
    ctx.beginPath();
    RIVER_PATH.forEach(([x, z], i) => {
      const [px, pz] = toPx(x, z);
      if (i === 0) ctx.moveTo(px, pz); else ctx.lineTo(px, pz);
    });
    ctx.stroke();

    // Draw Lakes
    ctx.fillStyle = '#3b7d94';
    for (const lk of LAKE_BASINS) {
      const [px, pz] = toPx(lk.x, lk.z);
      ctx.beginPath();
      ctx.arc(px, pz, lk.radius * scale * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Frontier Dirt Road Network
    ctx.strokeStyle = 'rgba(84, 52, 26, 0.85)';
    ctx.lineWidth = Math.max(1.5, 2.2 * this.mapView.zoom);
    ctx.setLineDash([4, 3]);
    for (const road of ROAD_PATHS) {
      ctx.beginPath();
      road.forEach(([x, z], i) => {
        const [px, pz] = toPx(x, z);
        if (i === 0) ctx.moveTo(px, pz); else ctx.lineTo(px, pz);
      });
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Draw Continuous Iron Railroad Line
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = Math.max(2, 2.6 * this.mapView.zoom);
    ctx.beginPath();
    RAILROAD_PATH.forEach(([x, z], i) => {
      const [px, pz] = toPx(x, z);
      if (i === 0) ctx.moveTo(px, pz); else ctx.lineTo(px, pz);
    });
    ctx.stroke();

    // Draw Named Settlements, Mines, Cemeteries & Hidden Shrines
    const revealsHidden = director.hasArtifact('brimstone_lantern');
    const hitTargets = [];
    for (const loc of FRONTIER_LOCATIONS) {
      const disc = stateStore.discoveredLocations.has(loc.id);
      if (loc.hidden && !disc && !revealsHidden) continue;
      const [px, pz] = toPx(loc.x, loc.z);
      ctx.beginPath();
      ctx.arc(px, pz, loc.safe ? 6.5 : 5, 0, Math.PI * 2);
      ctx.fillStyle = loc.safe ? '#ffd27d' : loc.dungeon ? '#72c8ff' : '#d65c36';
      ctx.fill();
      ctx.strokeStyle = '#1a0e06';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.font = disc ? '700 11px Georgia, serif' : 'italic 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#160c05';
      ctx.fillText(loc.name, px + 1, pz - 9);
      ctx.fillStyle = disc ? '#fff2d2' : '#d9c09b';
      ctx.fillText(loc.name, px, pz - 10);
      hitTargets.push({ loc, px, pz, disc });
    }

    // Draw Player Directional Arrow
    const [plX, plZ] = toPx(worldPos.x, worldPos.z);
    ctx.save();
    ctx.translate(plX, plZ);
    ctx.rotate(yaw);
    ctx.fillStyle = '#ff3d2e';
    ctx.strokeStyle = '#fff2d0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // Antique parchment vignette + ornate Compass Rose & 100m Scale Bar
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, w * 0.62);
    vig.addColorStop(0, 'rgba(30, 16, 6, 0)');
    vig.addColorStop(1, 'rgba(22, 12, 5, 0.44)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Compass rose (bottom-right)
    const rx = w - 42, ry = h - 42;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.strokeStyle = 'rgba(246, 214, 152, 0.85)';
    ctx.fillStyle = 'rgba(24, 14, 7, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2c86b';
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(5, 0); ctx.lineTo(0, -4); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b99358';
    ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(4, 0); ctx.lineTo(-4, 0); ctx.closePath(); ctx.fill();
    ctx.font = '700 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fce5b3';
    ctx.fillText('N', 0, -25);
    ctx.restore();

    // Scale bar (bottom-left)
    const barPx = Math.max(24, Math.min(140, 100 * scale));
    ctx.fillStyle = 'rgba(22, 12, 6, 0.72)';
    ctx.fillRect(14, h - 30, barPx + 20, 20);
    ctx.strokeStyle = '#f0c775';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, h - 18); ctx.lineTo(24 + barPx, h - 18);
    ctx.moveTo(24, h - 22); ctx.lineTo(24, h - 14);
    ctx.moveTo(24 + barPx, h - 22); ctx.lineTo(24 + barPx, h - 14);
    ctx.stroke();
    ctx.font = '600 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5dfb2';
    ctx.fillText('100m', 24 + barPx * 0.5, h - 21);

    return hitTargets;
  }
}

export function renderInventoryHtml(director, stateStore) {
  const modsHtml = WEAPON_MODS.map((m) => {
    const owned = director.unlockedMods.has(m.id);
    const active = director.equippedModId === m.id;
    const btnText = active ? 'Equipped' : owned ? 'Equip Mod' : `Buy ($${m.cost})`;
    return `
      <div class="ledger-card ${active ? 'active' : ''}">
        <div class="lc-head"><strong>${m.name}</strong><span class="lc-tag">${owned ? 'Owned' : `$${m.cost}`}</span></div>
        <div class="lc-buff">▲ ${m.buff}</div>
        <div class="lc-trade">▼ ${m.tradeoff}</div>
        <button class="ww-btn" data-action="mod" data-id="${m.id}">${btnText}</button>
      </div>`;
  }).join('');

  const artHtml = OCCULT_ARTIFACTS.map((a) => {
    const owned = director.unlockedArtifacts.has(a.id);
    const active = director.hasArtifact(a.id);
    const btnText = !owned ? 'Locked (Defeat Boss)' : active ? 'Unequip' : 'Equip Relic';
    return `
      <div class="ledger-card ${active ? 'active' : ''} ${!owned ? 'locked' : ''}">
        <div class="lc-head"><strong>${a.name}</strong><span class="lc-tag rarity-${a.rarity.toLowerCase()}">${a.rarity}</span></div>
        <div class="lc-buff">▲ ${a.buff}</div>
        <div class="lc-trade">▼ ${a.tradeoff}</div>
        <button class="ww-btn" ${!owned ? 'disabled' : ''} data-action="artifact" data-id="${a.id}">${btnText}</button>
      </div>`;
  }).join('');

  return `
    <div class="inv-grid">
      <div class="inv-col">
        <h3>Frontier Satchel &amp; Supplies</h3>
        <div class="stat-list">
          <div><span>Frontier Dollars</span><strong>$${director.gold}</strong></div>
          <div><span>Timber Logs</span><strong>${director.materials.timber}</strong></div>
          <div><span>Iron Ore</span><strong>${director.materials.iron}</strong></div>
          <div><span>Silver Ore</span><strong>${director.materials.silver}</strong></div>
          <div><span>Frontier Tonics</span><strong>${director.materials.tonics}</strong></div>
          <div><span>.45 Lead / Shells / Rifle</span><strong>${director.reserveAmmo.lead} / ${director.reserveAmmo.shells} / ${director.reserveAmmo.rifle}</strong></div>
        </div>
        <div class="btn-stack">
          <button class="ww-btn primary" data-action="tonic">Drink Frontier Tonic (+45 HP / +35 Stamina)</button>
          <button class="ww-btn" data-action="craft_tonic">Craft Tonic (1 Timber + 1 Silver)</button>
          <button class="ww-btn" data-action="craft_ammo">Cast .45 &amp; Shells (1 Iron -> +12 Lead, +4 Shells)</button>
          <button class="ww-btn" data-action="place_camp">Build Persistent Campfire Here (2 Timber)</button>
        </div>
      </div>
      <div class="inv-col">
        <h3>Weapon Modpacks <small>(DOOM Infinite Layer)</small></h3>
        ${modsHtml}
      </div>
      <div class="inv-col">
        <h3>Occult Artifacts <small>(${director.equippedArtifacts.length}/2 Active)</small></h3>
        ${artHtml}
      </div>
    </div>`;
}
