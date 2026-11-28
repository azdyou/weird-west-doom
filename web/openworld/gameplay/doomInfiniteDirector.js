// Centralized DOOM Infinite-Inspired Gameplay Director for THE WEIRD WEST
// Integrates additive replayability & combat depth over our persistent Daggerfall open world:
//   - 4 Frontier Weapons with genuine Alt-Fire modes
//   - 5 Equippable Weapon Mods (meaningful mechanical shifts)
//   - 5 Occult Artifacts (Holy / Cursed / Legendary) with explicit Buff + Tradeoff (max 2 active)
//   - Supernatural Pressure Escalation (0..100, Tiers 0..4) calming to 0 inside safe Frontier Towns (Limbo hub)
//   - STRICT EXPLICIT BUDGETS: MAX_ACTIVE_ENEMIES = 12, MAX_PER_CHUNK = 2, MAX_CORPSES = 10,
//     AI distance culling > 85m, ZERO hostile spawns inside safe towns!

import { clamp } from '../engine/math.js';
import { isInSafeTown, sampleWorldHeight } from '../world/worldGen.js';

export const BUDGETS = Object.freeze({
  MAX_ACTIVE_ENEMIES: 12,
  MAX_ENEMIES_PER_CHUNK: 2,
  MAX_CORPSES: 10,
  AI_ACTIVE_RADIUS: 85,
  ENEMY_DESPAWN_RADIUS: 145,
});

export const WEAPONS = Object.freeze([
  {
    id: 'revolver', slot: 1, name: 'Peacekeeper .45', ammoType: 'lead',
    magSize: 6, damage: 34, pellets: 1, spread: 0.015, fireDelay: 0.36, reloadTime: 1.15, range: 78,
    altName: 'Fan-the-Hammer', altDesc: 'Rapid 3-round burst with wider spread',
  },
  {
    id: 'shotgun', slot: 2, name: 'Coach Double-Barrel', ammoType: 'shells',
    magSize: 2, damage: 18, pellets: 6, spread: 0.075, fireDelay: 0.55, reloadTime: 1.35, range: 36,
    altName: 'Both Barrels', altDesc: 'Fires both shells at once for devastating knockback',
  },
  {
    id: 'rifle', slot: 3, name: 'Frontier Repeater', ammoType: 'rifle',
    magSize: 8, damage: 54, pellets: 1, spread: 0.006, fireDelay: 0.58, reloadTime: 1.45, range: 120,
    altName: 'Deadeye Sight', altDesc: 'Concentrated high-crit shot (costs 18 Stamina)',
  },
  {
    id: 'axe', slot: 4, name: 'Woodsman Axe / Pick', ammoType: null,
    magSize: 0, damage: 42, pellets: 1, spread: 0.0, fireDelay: 0.48, reloadTime: 0, range: 4.5,
    altName: 'Heavy Cleave', altDesc: 'Overhead strike dealing 1.6x damage & instant harvest',
  },
]);

export const WEAPON_MODS = Object.freeze([
  {
    id: 'silver_barrel', name: 'Silver-Inlaid Barrel', cost: 45,
    buff: '+40% damage vs Occult & Undead foes', tradeoff: 'Slightly heavier draw (+8% fire delay)',
    apply: { occultMult: 1.40, fireDelayMult: 1.08 },
  },
  {
    id: 'hair_trigger', name: 'Hair-Trigger Sear', cost: 40,
    buff: '+30% faster fire rate', tradeoff: '+25% weapon spread / recoil',
    apply: { fireDelayMult: 0.72, spreadMult: 1.25 },
  },
  {
    id: 'brimstone_choke', name: 'Brimstone Choke', cost: 55,
    buff: '-30% spread & ignites targets (+12 burn)', tradeoff: '-12% base range',
    apply: { spreadMult: 0.70, burnBonus: 12, rangeMult: 0.88 },
  },
  {
    id: 'extended_cyl', name: 'Extended Cylinder', cost: 50,
    buff: '+2 magazine / cylinder capacity', tradeoff: '+20% reload time',
    apply: { magBonus: 2, reloadMult: 1.20 },
  },
  {
    id: 'witch_sight', name: 'Witch-Sight Aperture', cost: 65,
    buff: '+45% critical hit damage', tradeoff: '+10% stamina drain on alt-fire',
    apply: { critMult: 1.45, altStaminaMult: 1.10 },
  },
]);

export const OCCULT_ARTIFACTS = Object.freeze([
  {
    id: 'pale_spur', name: "Pale Rider's Spur", rarity: 'Relic',
    buff: '+26% movement speed & +40% stamina regen', tradeoff: '-15 Maximum Health',
    speedMult: 1.26, stamRegenMult: 1.40, maxHpDelta: -15,
  },
  {
    id: 'iron_rosary', name: "Preacher's Iron Rosary", rarity: 'Holy',
    buff: '+35% damage vs Occult, Undead & Bosses', tradeoff: '-15% weapon fire rate',
    occultDmgMult: 1.35, fireDelayMult: 1.15,
  },
  {
    id: 'cursed_doubloon', name: 'Cursed Spanish Doubloon', rarity: 'Cursed',
    buff: '+100% Gold & loot value from foes & chests', tradeoff: '+50% Supernatural Pressure buildup',
    goldMult: 2.0, pressureRateMult: 1.5,
  },
  {
    id: 'brimstone_lantern', name: 'Brimstone Lantern', rarity: 'Cursed',
    buff: 'Reveals hidden shrines & ruins on World Map & Compass', tradeoff: '+25% enemy detection radius',
    revealsHidden: true, detectMult: 1.25,
  },
  {
    id: 'eschaton_shard', name: 'Eschaton Shard', rarity: 'Legendary',
    buff: 'Every 3rd shot erupts with +60% occult shockwave', tradeoff: 'Costs 3 HP per shockwave',
    shockwave: true,
  },
]);

export const PRESSURE_TIERS = Object.freeze([
  { tier: 0, min: 0,  name: 'Frontier Calm',   lootMult: 1.0, fogTint: [0, 0, 0] },
  { tier: 1, min: 20, name: 'Whispering Dust', lootMult: 1.2, fogTint: [0.06, 0.02, 0.04] },
  { tier: 2, min: 45, name: 'Pale Mist',       lootMult: 1.45, fogTint: [0.12, 0.05, 0.11] },
  { tier: 3, min: 70, name: 'Brimstone Omen',  lootMult: 1.75, fogTint: [0.22, 0.06, 0.08] },
  { tier: 4, min: 90, name: 'Red Eclipse',     lootMult: 2.1, fogTint: [0.34, 0.05, 0.09] },
]);

export class DoomInfiniteDirector {
  constructor() {
    this.reset();
  }

  reset() {
    this.level = 1;
    this.xp = 0;
    this.gold = 85;
    this.hp = 100;
    this.stamina = 100;
    this.pressure = 0; // 0..100 Supernatural Pressure (DOOM Infinite Curse Rank adaptation)

    this.weaponIndex = 0;
    this.magAmmo = { revolver: 6, shotgun: 2, rifle: 8, axe: 0 };
    this.reserveAmmo = { lead: 36, shells: 16, rifle: 24 };
    this.materials = { timber: 4, iron: 3, silver: 2, tonics: 2 };

    this.unlockedMods = new Set(['silver_barrel', 'hair_trigger']);
    this.equippedModId = 'silver_barrel';

    this.unlockedArtifacts = new Set(['pale_spur', 'iron_rosary', 'cursed_doubloon', 'brimstone_lantern']);
    this.equippedArtifacts = []; // Max 2 simultaneously!

    this.shotCounter = 0;
    this.fireCooldown = 0;
    this.reloadTimer = 0;
    this.muzzleFlash = 0;
    this.recoilKick = 0;
    this.hitMarkerTimer = 0;

    // Active enemies & corpses (strictly capped by BUDGETS!)
    this.enemies = [];
    this.corpses = [];
    this.aiTickedLastFrame = 0;
  }

  getActiveWeapon() {
    return WEAPONS[this.weaponIndex] || WEAPONS[0];
  }

  getEquippedMod() {
    return WEAPON_MODS.find((m) => m.id === this.equippedModId) || null;
  }

  getArtifactObjects() {
    return this.equippedArtifacts.map((id) => OCCULT_ARTIFACTS.find((a) => a.id === id)).filter(Boolean);
  }

  hasArtifact(id) {
    return this.equippedArtifacts.includes(id);
  }

  toggleArtifact(id) {
    if (!this.unlockedArtifacts.has(id)) return false;
    const idx = this.equippedArtifacts.indexOf(id);
    if (idx >= 0) {
      this.equippedArtifacts.splice(idx, 1);
    } else {
      if (this.equippedArtifacts.length >= 2) this.equippedArtifacts.shift();
      this.equippedArtifacts.push(id);
    }
    this.hp = Math.min(this.hp, this.getMaxHp());
    return true;
  }

  equipMod(id) {
    if (!this.unlockedMods.has(id)) return false;
    this.equippedModId = this.equippedModId === id ? null : id;
    return true;
  }

  buyOrEquipMod(id) {
    const mod = WEAPON_MODS.find((m) => m.id === id);
    if (!mod) return { ok: false, msg: 'Unknown mod.' };
    if (this.unlockedMods.has(id)) {
      this.equipMod(id);
      return { ok: true, msg: this.equippedModId === id ? `Equipped ${mod.name}.` : `Unequipped ${mod.name}.` };
    }
    if (this.gold < mod.cost) return { ok: false, msg: `Need $${mod.cost} (have $${this.gold}).` };
    this.gold -= mod.cost;
    this.unlockedMods.add(id);
    this.equippedModId = id;
    return { ok: true, msg: `Purchased & fitted ${mod.name}!` };
  }

  getMaxHp() {
    let m = 100 + (this.level - 1) * 10;
    for (const a of this.getArtifactObjects()) if (a.maxHpDelta) m += a.maxHpDelta;
    return Math.max(40, m);
  }

  getMoveSpeedMult() {
    let s = 1.0;
    for (const a of this.getArtifactObjects()) if (a.speedMult) s *= a.speedMult;
    return s;
  }

  getStaminaRegenMult() {
    let s = 1.0;
    for (const a of this.getArtifactObjects()) if (a.stamRegenMult) s *= a.stamRegenMult;
    return s;
  }

  getGoldMult() {
    let g = this.getPressureTier().lootMult;
    for (const a of this.getArtifactObjects()) if (a.goldMult) g *= a.goldMult;
    return g;
  }

  getEffectiveMagSize(w = this.getActiveWeapon()) {
    if (!w.ammoType) return 0;
    const mod = this.getEquippedMod();
    return w.magSize + (mod?.apply.magBonus || 0);
  }

  getPressureTier() {
    let cur = PRESSURE_TIERS[0];
    for (const t of PRESSURE_TIERS) {
      if (this.pressure >= t.min) cur = t;
    }
    return cur;
  }

  grantXp(amount) {
    this.xp += amount;
    let leveled = false;
    while (this.xp >= this.level * 120) {
      this.xp -= this.level * 120;
      this.level++;
      this.hp = this.getMaxHp();
      leveled = true;
    }
    return leveled;
  }

  useTonic() {
    if (this.materials.tonics <= 0 || this.hp >= this.getMaxHp()) return false;
    this.materials.tonics--;
    this.hp = Math.min(this.getMaxHp(), this.hp + 45);
    this.stamina = Math.min(100, this.stamina + 35);
    return true;
  }

  // Update Supernatural Pressure (calms inside Safe Towns like Limbo; climbs slowly at night / mines / cursed wastes)
  tickPressureAndVitals(dt, wx, wz, inDungeon, isNight, biomeKey, sprinting) {
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 8);
    if (this.recoilKick > 0) this.recoilKick = Math.max(0, this.recoilKick - dt * 6);
    if (this.hitMarkerTimer > 0) this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);

    // Reload completion
    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloadTimer = 0;
        this._finishReload();
      }
    }

    // Stamina drain & regen
    if (sprinting) {
      this.stamina = Math.max(0, this.stamina - dt * 22);
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 16 * this.getStaminaRegenMult());
    }

    // Supernatural Pressure dynamics
    const safeTown = !inDungeon && isInSafeTown(wx, wz);
    if (safeTown) {
      this.pressure = Math.max(0, this.pressure - dt * 14.0);
    } else {
      let rate = 0;
      if (inDungeon) rate += 1.6;
      if (isNight) rate += 0.9;
      if (biomeKey === 'ashen' || biomeKey === 'swamp') rate += 0.8;
      for (const a of this.getArtifactObjects()) if (a.pressureRateMult) rate *= a.pressureRateMult;
      if (rate > 0) {
        this.pressure = clamp(this.pressure + rate * dt, 0, 100);
      } else {
        this.pressure = Math.max(0, this.pressure - dt * 0.5);
      }
    }
  }

  startReload() {
    const w = this.getActiveWeapon();
    if (!w.ammoType || this.reloadTimer > 0) return false;
    const cap = this.getEffectiveMagSize(w);
    if (this.magAmmo[w.id] >= cap) return false;
    if ((this.reserveAmmo[w.ammoType] || 0) <= 0) return false;
    const mod = this.getEquippedMod();
    this.reloadTimer = w.reloadTime * (mod?.apply.reloadMult || 1.0);
    return true;
  }

  _finishReload() {
    const w = this.getActiveWeapon();
    if (!w.ammoType) return;
    const cap = this.getEffectiveMagSize(w);
    const need = cap - this.magAmmo[w.id];
    const avail = this.reserveAmmo[w.ammoType] || 0;
    const take = Math.min(need, avail);
    this.magAmmo[w.id] += take;
    this.reserveAmmo[w.ammoType] -= take;
  }

  // Attempt weapon primary or Alt-Fire attack; returns hitscan shot descriptor or null
  tryFire(alt = false) {
    const w = this.getActiveWeapon();
    if (this.fireCooldown > 0 || this.reloadTimer > 0) return null;

    const mod = this.getEquippedMod();
    let delay = w.fireDelay * (mod?.apply.fireDelayMult || 1.0);
    for (const a of this.getArtifactObjects()) if (a.fireDelayMult) delay *= a.fireDelayMult;

    let rounds = 1;
    let dmgMult = 1.0;
    let spread = w.spread * (mod?.apply.spreadMult || 1.0);
    let critMult = mod?.apply.critMult || 1.25;
    let range = w.range * (mod?.apply.rangeMult || 1.0);

    if (w.ammoType) {
      if (this.magAmmo[w.id] <= 0) {
        this.startReload();
        return null;
      }
      if (alt) {
        const stamCost = (w.id === 'rifle' ? 18 : 12) * (mod?.apply.altStaminaMult || 1.0);
        if (this.stamina >= stamCost) {
          this.stamina -= stamCost;
          if (w.id === 'revolver') {
            rounds = Math.min(3, this.magAmmo[w.id]);
            spread *= 1.8;
            delay *= 1.25;
          } else if (w.id === 'shotgun') {
            rounds = Math.min(2, this.magAmmo[w.id]);
            dmgMult = 1.15;
            delay *= 1.4;
          } else if (w.id === 'rifle') {
            dmgMult = 1.45 * critMult;
            spread *= 0.2;
          }
        }
      }
      this.magAmmo[w.id] -= rounds;
      if (this.magAmmo[w.id] === 0 && (this.reserveAmmo[w.ammoType] || 0) > 0) {
        // Queue gentle auto-reload after brief kick
      }
    } else if (alt && this.stamina >= 16) {
      this.stamina -= 16;
      dmgMult = 1.6;
      delay *= 1.25;
    }

    this.shotCounter++;
    let shockwave = false;
    if (this.hasArtifact('eschaton_shard') && (this.shotCounter % 3 === 0) && this.hp > 6) {
      shockwave = true;
      dmgMult *= 1.6;
      this.hp -= 3;
    }

    this.fireCooldown = delay;
    this.muzzleFlash = w.ammoType ? 1.0 : 0.0;
    this.recoilKick = w.id === 'shotgun' ? 1.0 : w.id === 'rifle' ? 0.72 : 0.55;

    let occultMult = mod?.apply.occultMult || 1.0;
    for (const a of this.getArtifactObjects()) if (a.occultDmgMult) occultMult *= a.occultDmgMult;

    return {
      weaponId: w.id,
      alt,
      rounds,
      pellets: w.pellets * rounds,
      damage: w.damage * dmgMult,
      occultMult,
      burnBonus: mod?.apply.burnBonus || 0,
      spread,
      range,
      shockwave,
      isMelee: !w.ammoType,
    };
  }

  // ---- STRICT-BUDGET ENEMY SPAWNING & AI MANAGER ----
  syncExteriorSpawns(chunksMap, playerWx, playerWz, isNight) {
    // 1. Despawn enemies far behind player or inside safe towns
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const d = Math.hypot(e.wx - playerWx, e.wz - playerWz);
      if (d > BUDGETS.ENEMY_DESPAWN_RADIUS || isInSafeTown(e.wx, e.wz)) {
        this.enemies.splice(i, 1);
      }
    }

    if (this.enemies.length >= BUDGETS.MAX_ACTIVE_ENEMIES) return;

    const tier = this.getPressureTier().tier;
    for (const ch of chunksMap.values()) {
      if (this.enemies.length >= BUDGETS.MAX_ACTIVE_ENEMIES) break;
      if (!ch.spawnPoints || ch.spawnPoints.length === 0) continue;

      // Count active enemies already belonging to this chunk
      let inChunk = 0;
      for (const e of this.enemies) if (e.chunkKey === ch.key) inChunk++;
      if (inChunk >= BUDGETS.MAX_ENEMIES_PER_CHUNK) continue;

      for (const sp of ch.spawnPoints) {
        if (this.enemies.length >= BUDGETS.MAX_ACTIVE_ENEMIES || inChunk >= BUDGETS.MAX_ENEMIES_PER_CHUNK) break;
        const dist = Math.hypot(sp.wx - playerWx, sp.wz - playerWz);
        if (dist < 28 || dist > 118) continue;
        if (isInSafeTown(sp.wx, sp.wz)) continue;
        if (this.enemies.some((e) => e.id === sp.id)) continue;

        this.enemies.push(this._createEnemy(sp, tier, isNight));
        inChunk++;
      }
    }
  }

  spawnDungeonEnemies(spawnPoints) {
    this.enemies = [];
    this.corpses = [];
    const tier = this.getPressureTier().tier;
    for (const sp of spawnPoints) {
      if (this.enemies.length >= 8) break;
      this.enemies.push(this._createEnemy(sp, tier, true));
    }
  }

  _createEnemy(sp, pressureTier, isNight) {
    const isOccult = sp.boss || isNight || pressureTier >= 2 || sp.biome === 'swamp' || sp.biome === 'ashen' || sp.biome === 'mine';
    const elite = sp.boss || (pressureTier >= 3 && (sp.id.charCodeAt(sp.id.length - 1) % 3 === 0));
    let name = 'Frontier Outlaw';
    let tex = 'foe_outlaw';
    let hp = 70;
    let speed = 4.6;
    let dmg = 9;
    let w = 1.6, h = 2.4;

    if (sp.boss) {
      name = 'Brimstone Warden';
      tex = 'foe_horror';
      hp = 195 + pressureTier * 20;
      speed = 4.0;
      dmg = 16;
      w = 2.6; h = 2.9;
    } else if (sp.biome === 'ashen' || (isOccult && pressureTier >= 3)) {
      name = 'Cursed Preacher';
      tex = 'foe_preacher';
      hp = 92;
      speed = 4.4;
      dmg = 12;
    } else if (sp.biome === 'swamp' || sp.biome === 'mine') {
      name = isNight ? 'Hollow Wraith' : 'Dust Ghoul';
      tex = isNight ? 'foe_wraith' : 'foe_ghoul';
      hp = 82;
      speed = 5.1;
      dmg = 11;
    } else if (isNight) {
      name = 'Shadow Stalker';
      tex = 'foe_shadow';
      hp = 78;
      speed = 5.4;
      dmg = 10;
    }

    if (elite && !sp.boss) {
      name = `Cursed ${name}`;
      hp = Math.round(hp * 1.35);
      dmg = Math.round(dmg * 1.2);
    }

    return {
      id: sp.id,
      chunkKey: sp.chunkKey || 'dungeon',
      name, tex, isOccult, elite, boss: !!sp.boss,
      wx: sp.wx, wy: sp.wy, wz: sp.wz,
      homeX: sp.wx, homeZ: sp.wz,
      hp, maxHp: hp, speed, dmg, w, h,
      attackCd: 1.0,
      hurtFlash: 0,
      burnTimer: 0,
      state: 'idle',
    };
  }

  // Budgeted Enemy AI tick (distance-gated <= AI_ACTIVE_RADIUS, respects safe town perimeters!)
  tickEnemies(dt, playerWx, playerWy, playerWz, inDungeon, onPlayerHit) {
    let ticked = 0;
    let detectRange = 42;
    for (const a of this.getArtifactObjects()) if (a.detectMult) detectRange *= a.detectMult;
    const playerSafe = !inDungeon && !!isInSafeTown(playerWx, playerWz);

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hurtFlash > 0) e.hurtFlash = Math.max(0, e.hurtFlash - dt * 5);
      if (e.attackCd > 0) e.attackCd -= dt;
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.hp -= dt * 8;
        if (e.hp <= 0) {
          this.killEnemy(i, null);
          continue;
        }
      }

      const dx = playerWx - e.wx;
      const dz = playerWz - e.wz;
      const dist = Math.hypot(dx, dz);
      if (dist > BUDGETS.AI_ACTIVE_RADIUS) continue; // Distance-gated AI budget!
      ticked++;

      if (playerSafe) {
        e.state = 'idle';
        continue;
      }

      if (dist < detectRange) e.state = 'chase';
      if (e.state === 'chase' && dist > 2.3) {
        const nx = dx / dist;
        const nz = dz / dist;
        const nextX = e.wx + nx * e.speed * dt;
        const nextZ = e.wz + nz * e.speed * dt;
        if (inDungeon || !isInSafeTown(nextX, nextZ)) {
          e.wx = nextX;
          e.wz = nextZ;
          e.wy = inDungeon ? 0 : sampleWorldHeight(e.wx, e.wz);
        }
      } else if (e.state === 'chase' && dist <= 2.7 && e.attackCd <= 0) {
        e.attackCd = 1.35;
        this.hp = Math.max(0, this.hp - e.dmg);
        if (onPlayerHit) onPlayerHit(e.dmg, e.name);
      }
    }
    this.aiTickedLastFrame = ticked;

    // Gentle corpse decay so corpse pool stays strictly <= MAX_CORPSES
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      this.corpses[i].ttl -= dt;
      if (this.corpses[i].ttl <= 0) this.corpses.splice(i, 1);
    }
  }

  killEnemy(index, stateStore) {
    const e = this.enemies[index];
    if (!e) return null;
    this.enemies.splice(index, 1);

    // FIFO capped corpse pool (NEVER leaks!)
    this.corpses.push({ wx: e.wx, wy: e.wy, wz: e.wz, tex: e.tex, ttl: 45 });
    while (this.corpses.length > BUDGETS.MAX_CORPSES) this.corpses.shift();

    if (stateStore && e.chunkKey !== 'dungeon') {
      stateStore.markFoeCleared(e.chunkKey, e.id);
      stateStore.stats.foesDefeated++;
    } else if (stateStore) {
      stateStore.stats.foesDefeated++;
    }

    const rewardGold = Math.round((e.boss ? 65 : e.elite ? 28 : 14) * this.getGoldMult());
    const rewardXp = e.boss ? 95 : e.elite ? 45 : 24;
    this.gold += rewardGold;
    const leveled = this.grantXp(rewardXp);
    // Drop a small ammo top-up
    this.reserveAmmo.lead += 3;
    if (e.boss) {
      this.materials.silver += 3;
      this.unlockedArtifacts.add('eschaton_shard');
    }
    return { name: e.name, rewardGold, rewardXp, leveled, boss: e.boss };
  }

  serialize() {
    return {
      level: this.level, xp: this.xp, gold: this.gold,
      hp: this.hp, stamina: this.stamina, pressure: this.pressure,
      weaponIndex: this.weaponIndex,
      magAmmo: { ...this.magAmmo },
      reserveAmmo: { ...this.reserveAmmo },
      materials: { ...this.materials },
      unlockedMods: [...this.unlockedMods],
      equippedModId: this.equippedModId,
      unlockedArtifacts: [...this.unlockedArtifacts],
      equippedArtifacts: [...this.equippedArtifacts],
    };
  }

  deserialize(d) {
    if (!d) return;
    this.level = d.level ?? 1;
    this.xp = d.xp ?? 0;
    this.gold = d.gold ?? 85;
    this.hp = d.hp ?? 100;
    this.stamina = d.stamina ?? 100;
    this.pressure = d.pressure ?? 0;
    this.weaponIndex = d.weaponIndex ?? 0;
    if (d.magAmmo) this.magAmmo = { ...this.magAmmo, ...d.magAmmo };
    if (d.reserveAmmo) this.reserveAmmo = { ...this.reserveAmmo, ...d.reserveAmmo };
    if (d.materials) this.materials = { ...this.materials, ...d.materials };
    if (Array.isArray(d.unlockedMods)) this.unlockedMods = new Set(d.unlockedMods);
    this.equippedModId = d.equippedModId ?? null;
    if (Array.isArray(d.unlockedArtifacts)) this.unlockedArtifacts = new Set(d.unlockedArtifacts);
    this.equippedArtifacts = Array.isArray(d.equippedArtifacts) ? d.equippedArtifacts.slice(0, 2) : [];
  }
}
