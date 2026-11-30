// ============================================================================
// THE WEIRD WEST — Living Wildlife Ecosystem (Horses, Dogs & Birds!)
// Every frontier animal has genuine multi-state behavior, speed-matched gait
// animation, audio reactions, ground anchoring & solid wall/fence collision!
//   - Horses: idle breathing, grazing, looking, walk, trot, gallop, turn,
//             stop, threat reaction, flee & death animation
//   - Dogs:   realistic 0.78x0.68 scale, idle, sniff, walk, run, bark, follow,
//             flee, aggressive approach, bite attack & death
//   - Birds:  perched idle, hop, staggered takeoff on approach/gunfire,
//             wing-flapping ascent, gliding/circling & natural landing
// ============================================================================

import { sampleWorldHeight, isInSafeTown } from '../world/worldGen.js';
import { WATER_LEVEL } from '../world/worldConfig.js';
import { resolveMovementWithColliders } from './navPathfinder.js';

export class WildlifeDirector {
  constructor() {
    this.animals = new Map(); // id -> live animal actor
    this.metrics = {
      horsesActive: 0,
      dogsActive: 0,
      birdsActive: 0,
      birdsInFlight: 0,
      takeoffsTriggered: 0,
      dogBarks: 0,
      dogBites: 0,
    };
  }

  syncFromChunks(streamer) {
    if (!streamer) return;
    const validIds = new Set();
    for (const ch of streamer.chunks.values()) {
      for (const sp of (ch.wildlifeSpawns || [])) {
        validIds.add(sp.id);
        if (!this.animals.has(sp.id)) {
          this.animals.set(sp.id, this._createAnimal(sp));
        }
      }
    }
    // Keep flying birds alive briefly even across chunk borders; despawn distant animals
    for (const [id, a] of this.animals.entries()) {
      if (!validIds.has(id) && a.state !== 'takeoff' && a.state !== 'fly' && a.state !== 'glide') {
        this.animals.delete(id);
      }
    }
  }

  _createAnimal(sp) {
    const gy = sampleWorldHeight(sp.wx, sp.wz);
    const kind = sp.kind;
    const isHorse = kind === 'horse_bay' || kind === 'horse_pinto';
    const isDog = kind === 'town_dog' || kind === 'guard_dog';
    const isBird = kind === 'crow' || kind === 'hawk';

    const dims = isHorse
      ? { w: 2.35, h: 2.10, radius: 0.72 }       // Matches horse_bay_1 144x130 (aspect 1.11)
      : kind === 'guard_dog'
        ? { w: 0.52, h: 0.78, radius: 0.34 }     // Realistic hound silhouette matching dog_w1
        : isDog
          ? { w: 0.68, h: 0.76, radius: 0.34 }   // Matches town_dog_1 33x39 (aspect 0.85)
          : kind === 'hawk'
            ? { w: 1.95, h: 0.46, radius: 0.3 }  // Matches hawk_fly1 61x13 (wide wingspan!)
            : { w: 0.64, h: 0.56, radius: 0.25 }; // Matches crow_fly1 32x26

    const initState = isBird && sp.circling ? 'glide'
      : isHorse ? (Math.random() < 0.45 ? 'graze' : 'idle')
      : isDog ? (sp.friendly ? 'idle' : 'patrol')
      : 'perched';

    return {
      id: sp.id,
      kind,
      category: isHorse ? 'horse' : isDog ? 'dog' : 'bird',
      friendly: sp.friendly !== false && kind !== 'guard_dog',
      wx: sp.wx,
      wy: (isBird && sp.circling) ? gy + 5.8 + Math.random() * 2.2 : gy,
      wz: sp.wz,
      homeX: sp.homeX ?? sp.wx,
      homeZ: sp.homeZ ?? sp.wz,
      corralBounds: sp.corralBounds || null,
      vx: 0, vy: 0, vz: 0,
      yaw: Math.random() * Math.PI * 2,
      speed: 0,
      w: dims.w,
      h: dims.h,
      radius: dims.radius,
      hp: isHorse ? 110 : isDog ? 45 : 18,
      maxHp: isHorse ? 110 : isDog ? 45 : 18,
      state: initState,
      stateTimer: 1.2 + Math.random() * 3.5,
      animTime: Math.random() * 8,
      soundCd: 2 + Math.random() * 4,
      takeoffDelay: 0.08 + Math.random() * 0.42, // Staggered bird takeoffs (NEVER synchronized!)
      pendingTakeoff: false,
      flightAltitude: isBird && sp.circling ? 6.0 + Math.random() * 2.2 : 0,
      orbitAngle: Math.random() * Math.PI * 2,
      hurtFlash: 0,
      biteCd: 0,
      tilt: 0,
      tex: isHorse ? `${kind}_1` : kind === 'town_dog' ? 'town_dog_1' : kind === 'guard_dog' ? 'dog_w1' : kind === 'hawk' ? 'hawk_idle' : 'crow_idle',
      historyStates: new Set([initState]),
    };
  }

  // Trigger gunshot / explosion panic across nearby horses, dogs & birds!
  notifyLoudNoise(wx, wz, radius = 38, audio = null) {
    for (const a of this.animals.values()) {
      if (a.state === 'dead') continue;
      const d = Math.hypot(a.wx - wx, a.wz - wz);
      if (d > radius) continue;
      if (a.category === 'bird' && (a.state === 'perched' || a.state === 'hop')) {
        a.pendingTakeoff = true;
        a.takeoffDelay = 0.05 + Math.random() * 0.35;
      } else if (a.category === 'horse' && a.state !== 'flee') {
        a.state = 'flee';
        a.stateTimer = 4.2 + Math.random() * 2.5;
        a.yaw = Math.atan2(a.wz - wz, a.wx - wx) + (Math.random() - 0.5) * 0.6;
        a.historyStates.add('flee');
        a.historyStates.add('gallop');
        if (d < 22) audio?.playAttackSfx('horse_whinny', 0.48);
      } else if (a.category === 'dog' && a.friendly && a.state !== 'flee') {
        // Friendly town dogs stay calm & silent at their post (NEVER spam barking on every shot!)
        a.state = 'idle';
        a.stateTimer = 2.4;
      }
    }
  }

  // Allow player shots to injure/kill wildlife cleanly with death animation
  damageAnimal(animal, dmg, audio) {
    if (!animal || animal.state === 'dead') return false;
    animal.hp -= dmg;
    animal.hurtFlash = 1.0;
    if (animal.hp <= 0) {
      animal.state = 'dead';
      animal.speed = 0;
      animal.historyStates.add('dead');
      if (animal.category === 'dog') {
        animal.tex = 'dog_dead';
        animal.h = 0.42;
        audio?.playReal('dog_die', 0.65);
      } else if (animal.category === 'bird') {
        animal.tex = 'hawk_dead';
        animal.wy = sampleWorldHeight(animal.wx, animal.wz);
        audio?.playReal('bird_die', 0.55);
      } else {
        animal.tilt = 1.35;
        audio?.playAttackSfx('horse_whinny', 0.6);
      }
      return true;
    }
    if (animal.category === 'horse') {
      animal.state = 'flee';
      animal.stateTimer = 5.0;
      animal.historyStates.add('flee');
    } else if (animal.category === 'bird') {
      animal.state = 'takeoff';
      animal.historyStates.add('takeoff');
    } else if (animal.category === 'dog') {
      animal.state = animal.friendly ? 'flee' : 'approach';
      animal.stateTimer = 4.0;
    }
    return false;
  }

  update(dt, playerPos, streamer, director, audio) {
    if (!streamer) return;
    this.syncFromChunks(streamer);

    let horses = 0, dogs = 0, birds = 0, flying = 0;
    for (const a of this.animals.values()) {
      a.hurtFlash = Math.max(0, a.hurtFlash - dt * 3.5);
      a.soundCd = Math.max(0, a.soundCd - dt);
      a.biteCd = Math.max(0, a.biteCd - dt);

      if (a.category === 'horse') horses++;
      else if (a.category === 'dog') dogs++;
      else if (a.category === 'bird') birds++;

      if (a.state === 'dead') continue;

      const distP = Math.hypot(playerPos.x - a.wx, playerPos.z - a.wz);
      if (distP > 155) continue;

      const cols = streamer.getNearbyColliders(a.wx, a.wz);

      if (a.category === 'horse') {
        this._updateHorse(a, dt, playerPos, distP, cols, audio);
      } else if (a.category === 'dog') {
        this._updateDog(a, dt, playerPos, distP, cols, director, audio);
      } else if (a.category === 'bird') {
        this._updateBird(a, dt, playerPos, distP, audio);
        if (a.state === 'takeoff' || a.state === 'fly' || a.state === 'glide') flying++;
      }
    }

    this.metrics.horsesActive = horses;
    this.metrics.dogsActive = dogs;
    this.metrics.birdsActive = birds;
    this.metrics.birdsInFlight = flying;
  }

  _moveGrounded(a, targetSpeed, dt, cols) {
    a.speed += (targetSpeed - a.speed) * Math.min(1, dt * 6);
    if (a.speed < 0.05) { a.speed = 0; return false; }
    let nx = a.wx + Math.cos(a.yaw) * a.speed * dt;
    let nz = a.wz + Math.sin(a.yaw) * a.speed * dt;

    // Respect corral paddock bounds so corral horses NEVER clip fences!
    if (a.corralBounds) {
      const b = a.corralBounds;
      if (nx < b.minX || nx > b.maxX || nz < b.minZ || nz > b.maxZ) {
        a.yaw = Math.atan2(a.homeZ - a.wz, a.homeX - a.wx) + (Math.random() - 0.5) * 0.8;
        nx = Math.max(b.minX, Math.min(b.maxX, nx));
        nz = Math.max(b.minZ, Math.min(b.maxZ, nz));
      }
    }

    // Respect water depth
    const ny = sampleWorldHeight(nx, nz);
    if (ny < WATER_LEVEL + 0.35) {
      a.yaw += Math.PI * 0.75;
      return true;
    }

    const res = resolveMovementWithColliders(a.wx, a.wz, nx, nz, a.radius, cols);
    a.wx = res.x;
    a.wz = res.z;
    a.wy = sampleWorldHeight(a.wx, a.wz);
    if (res.blocked) a.yaw += Math.PI * 0.65 + (Math.random() - 0.5) * 0.4;
    return res.blocked;
  }

  _updateHorse(a, dt, playerPos, distP, cols, audio) {
    a.stateTimer -= dt;
    const base = a.kind; // horse_bay or horse_pinto

    // React if player rushes close to a wild horse — turn AWAY from player showing rear/rump!
    if (!a.corralBounds && distP < 8.0 && a.state !== 'flee') {
      a.state = 'flee';
      a.stateTimer = 3.8 + Math.random() * 2.0;
      a.yaw = Math.atan2(a.wz - playerPos.z, a.wx - playerPos.x) + (Math.random() - 0.5) * 0.25;
      a.historyStates.add('flee');
      a.historyStates.add('gallop');
      if (a.soundCd <= 0) { audio?.playAttackSfx('horse_whinny', 0.42); a.soundCd = 6; }
    } else if (a.state === 'flee' && distP < 18.0 && !a.corralBounds) {
      // Continuously steer cleanly away from player so fleeing horses NEVER crab-walk sideways!
      const awayYaw = Math.atan2(a.wz - playerPos.z, a.wx - playerPos.x);
      let turn = awayYaw - a.yaw;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      a.yaw += turn * Math.min(1, dt * 4.5);
    }

    if (a.stateTimer <= 0) {
      const r = Math.random();
      if (a.state === 'flee' || a.state === 'gallop') {
        a.state = 'trot';
        a.stateTimer = 1.6 + Math.random() * 1.4;
      } else if (a.state === 'trot') {
        a.state = 'stop';
        a.stateTimer = 1.2 + Math.random() * 1.0;
      } else if (r < 0.28) {
        a.state = 'graze';
        a.stateTimer = 2.6 + Math.random() * 3.0;
      } else if (r < 0.52) {
        a.state = 'walk';
        a.yaw = Math.atan2(a.homeZ - a.wz, a.homeX - a.wx) + (Math.random() - 0.5) * 2.2;
        a.stateTimer = 2.4 + Math.random() * 2.6;
      } else if (r < 0.72) {
        a.state = 'trot';
        a.yaw = Math.random() * Math.PI * 2;
        a.stateTimer = 2.0 + Math.random() * 2.0;
      } else if (r < 0.84 && !a.corralBounds) {
        a.state = 'gallop';
        a.yaw = Math.random() * Math.PI * 2;
        a.stateTimer = 2.0 + Math.random() * 1.8;
      } else {
        a.state = 'idle';
        a.stateTimer = 1.8 + Math.random() * 2.2;
      }
      a.historyStates.add(a.state);
    }

    const targetSpd = a.state === 'flee' || a.state === 'gallop' ? (a.corralBounds ? 4.4 : 7.8)
      : a.state === 'trot' ? (a.corralBounds ? 2.8 : 4.2)
      : a.state === 'walk' ? 1.85
      : 0;

    this._moveGrounded(a, targetSpd, dt, cols);

    // Speed-matched + TRUE 8-DIRECTION Camera-Relative Angle Sprites (from Fistful 3D MD3 models!)
    const strideRate = a.speed > 5.0 ? 11.5 : a.speed > 2.5 ? 7.8 : a.speed > 0.3 ? 4.8 : 1.6;
    a.animTime += dt * strideRate;
    const stepIdx = Math.floor(a.animTime) % 2;

    const angToPlayer = Math.atan2(playerPos.z - a.wz, playerPos.x - a.wx);
    let rel = a.yaw - angToPlayer;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const absRel = Math.abs(rel);
    // Screen-left/right sign: when rel > 0 horse moves to camera's LEFT; flipX mirrors right-facing textures cleanly
    const moveRight = rel < 0;

    if (a.state === 'graze' && absRel >= 0.85 && absRel <= 2.30) {
      a.tex = `${base}_graze`;
      a.w = 2.35; a.h = 2.10;
      a.flipX = moveRight;
      a.tilt = 0;
    } else if (absRel >= 2.58) {
      // Facing straight AWAY from player -> authentic 3D-rendered rear rump & swishing tail!
      a.tex = a.speed > 0.45
        ? (stepIdx === 0 ? `${base}_back_run1` : `${base}_back_run2`)
        : `${base}_back`;
      a.w = 0.96; a.h = 2.02;
      a.flipX = false;
      a.tilt = a.speed > 4.5 ? (stepIdx === 0 ? 0.035 : -0.035) : 0;
    } else if (absRel >= 1.98) {
      // Rear-quarter 3/4 view turning away from player (hindquarters & tail facing camera!)
      a.tex = (a.speed > 0.45 && stepIdx === 1) ? `${base}_back_q_run1` : `${base}_back_q`;
      a.w = 2.05; a.h = 2.02;
      a.flipX = !moveRight;
      a.tilt = a.speed > 4.5 ? (stepIdx === 0 ? 0.03 : -0.03) : 0;
    } else if (absRel <= 0.44) {
      // Facing directly AT player -> authentic 3D-rendered front chest & head!
      a.tex = `${base}_front`;
      a.w = 0.88; a.h = 2.12;
      a.flipX = false;
      a.tilt = a.speed > 4.5 ? (stepIdx === 0 ? 0.03 : -0.03) : 0;
    } else if (absRel <= 1.02) {
      // Front-quarter 3/4 view angling toward player!
      a.tex = `${base}_front_q`;
      a.w = 1.76; a.h = 2.10;
      a.flipX = !moveRight;
      a.tilt = 0;
    } else {
      // True broadside profile (parallel to camera!)
      a.w = 2.35; a.h = 2.10;
      a.flipX = moveRight;
      if (a.speed > 5.0) {
        a.tex = stepIdx === 0 ? `${base}_gallop1` : `${base}_gallop2`;
        a.tilt = stepIdx === 0 ? 0.04 : -0.04;
      } else if (a.speed > 0.35) {
        a.tex = stepIdx === 0 ? `${base}_walk1` : `${base}_walk2`;
        a.tilt = 0;
      } else {
        const idleIdx = (Math.floor(a.animTime) % 4) + 1;
        a.tex = `${base}_${idleIdx}`;
        a.tilt = 0;
      }
    }
  }

  _updateDog(a, dt, playerPos, distP, cols, director, audio) {
    a.stateTimer -= dt;
    const isGuard = a.kind === 'guard_dog';

    if (isGuard && distP < 16 && !isInSafeTown(playerPos.x, playerPos.z)) {
      // Aggressive guard hound: bark warning -> charge -> bite with real dog_bite SFX!
      a.yaw = Math.atan2(playerPos.z - a.wz, playerPos.x - a.wx);
      if (distP <= 2.3) {
        a.state = 'bite';
        a.historyStates.add('bite');
        this._moveGrounded(a, 0, dt, cols);
        if (a.biteCd <= 0) {
          a.biteCd = 1.25;
          this.metrics.dogBites++;
          if (audio?.playSpatialEvent) audio.playSpatialEvent('enemy.hound.attack', a.wx, a.wy, a.wz, { volumeMult: 0.9 });
          else audio?.playAttackSfx('dog_bite', 0.60);
          director?.applyPlayerDamage(7, a.wx, a.wz, 'melee', audio);
        }
      } else {
        a.state = 'run';
        a.historyStates.add('run');
        // Offending dogs.wad::DSDOGSEE (`dog_bark`) permanently removed — silent focused stalk/charge!
        this._moveGrounded(a, 5.4, dt, cols);
      }
    } else if (a.friendly) {
      // Friendly town dog stays calmly stationed right at its home spot (NO chasing/following/spam-barking!)
      const distHome = Math.hypot(a.homeX - a.wx, a.homeZ - a.wz);
      if (distHome > 2.2) {
        a.state = 'walk';
        a.yaw = Math.atan2(a.homeZ - a.wz, a.homeX - a.wx);
        this._moveGrounded(a, 1.4, dt, cols);
      } else {
        if (a.stateTimer <= 0) {
          a.state = Math.random() < 0.45 ? 'sniff' : 'idle';
          a.stateTimer = 2.6 + Math.random() * 3.2;
          a.historyStates.add(a.state);
        }
        this._moveGrounded(a, 0, dt, cols);
      }
    } else {
      if (a.stateTimer <= 0) {
        a.state = Math.random() < 0.55 ? 'walk' : 'sniff';
        a.yaw = Math.atan2(a.homeZ - a.wz, a.homeX - a.wx) + (Math.random() - 0.5) * 2.2;
        a.stateTimer = 2.2 + Math.random() * 2.5;
        a.historyStates.add(a.state);
      }
      this._moveGrounded(a, a.state === 'walk' ? 2.2 : 0, dt, cols);
    }

    a.animTime += dt * (a.speed > 3.5 ? 10 : a.speed > 0.3 ? 6.5 : 2.5);
    if (isGuard) {
      if (a.state === 'bite') a.tex = Math.floor(a.animTime) % 2 === 0 ? 'dog_atk1' : 'dog_atk2';
      else a.tex = `dog_w${(Math.floor(a.animTime) % 4) + 1}`;
    } else {
      // Friendly town dog cycles town_dog_1..3 & subtle trot bounce
      if (a.state === 'bark') a.tex = 'town_dog_2';
      else if (a.speed > 0.3) a.tex = `town_dog_${(Math.floor(a.animTime) % 3) + 1}`;
      else a.tex = Math.floor(a.animTime) % 3 === 1 ? 'town_dog_2' : 'town_dog_1';
      a.tilt = a.speed > 0.3 ? Math.sin(a.animTime * 2) * 0.05 : 0;
    }
  }

  _updateBird(a, dt, playerPos, distP, audio) {
    a.stateTimer -= dt;
    const isCrow = a.kind === 'crow';
    const gy = sampleWorldHeight(a.wx, a.wz);

    // Trigger natural staggered takeoff when player approaches a perched/hopping bird!
    if ((a.state === 'perched' || a.state === 'hop') && (distP < 13.5 || a.pendingTakeoff)) {
      a.pendingTakeoff = true;
      a.takeoffDelay -= dt;
      if (a.takeoffDelay <= 0) {
        a.pendingTakeoff = false;
        a.state = 'takeoff';
        a.stateTimer = 2.0 + Math.random() * 1.4;
        // Varied individual escape headings (NEVER identical synchronized flight!)
        a.yaw = Math.atan2(a.wz - playerPos.z, a.wx - playerPos.x) + (Math.random() - 0.5) * 1.3;
        a.flightAltitude = 7.5 + Math.random() * 6.5;
        a.historyStates.add('takeoff');
        this.metrics.takeoffsTriggered++;
        if (distP < 26) {
          audio?.playAttackSfx(isCrow ? 'crow_caw' : 'hawk_screech', 0.42);
          audio?.playAttackSfx('crow_flap', 0.38);
        }
      }
    }

    if (a.state === 'perched' || a.state === 'hop') {
      a.wy = gy;
      if (a.state === 'hop') {
        a.wx += Math.cos(a.yaw) * 1.4 * dt;
        a.wz += Math.sin(a.yaw) * 1.4 * dt;
        a.wy = sampleWorldHeight(a.wx, a.wz) + Math.abs(Math.sin(a.animTime * 7)) * 0.25;
      }
      if (a.stateTimer <= 0) {
        a.state = a.state === 'perched' ? 'hop' : 'perched';
        a.yaw = Math.random() * Math.PI * 2;
        a.stateTimer = a.state === 'hop' ? (0.8 + Math.random() * 0.9) : (2.2 + Math.random() * 3.0);
        a.historyStates.add(a.state);
      }
      a.animTime += dt * 3;
      a.tex = isCrow ? 'crow_idle' : 'hawk_idle';
      if (!isCrow) { a.w = 0.86; a.h = 0.56; } // Exact perched hawk_idle 47x30 aspect!
      else { a.w = 0.56; a.h = 0.56; }
      a.tilt = a.state === 'perched' ? Math.sin(a.animTime) * 0.04 : 0;
    } else if (a.state === 'takeoff' || a.state === 'fly') {
      const spd = isCrow ? 10.5 : 12.2;
      a.wx += Math.cos(a.yaw) * spd * dt;
      a.wz += Math.sin(a.yaw) * spd * dt;
      const targetY = sampleWorldHeight(a.wx, a.wz) + Math.min(8.2, a.flightAltitude);
      a.wy += (targetY - a.wy) * Math.min(1, dt * 2.4);
      a.animTime += dt * 11.5;
      a.tex = isCrow ? `crow_fly${(Math.floor(a.animTime) % 4) + 1}` : `hawk_fly${(Math.floor(a.animTime) % 3) + 1}`;
      if (!isCrow) { a.w = 1.95; a.h = 0.46; } // Exact wide soaring hawk wingspan (61x13)!
      else { a.w = 0.68; a.h = 0.56; }
      a.tilt = Math.sin(a.animTime) * 0.08;
      if (a.stateTimer <= 0) {
        a.state = 'glide';
        a.stateTimer = 4.5 + Math.random() * 4.0;
        a.orbitAngle = a.yaw;
        a.historyStates.add('glide');
      }
    } else if (a.state === 'glide') {
      // Wide natural thermal circling overhead at crisp readable height (NEVER a distant floating speck!)
      a.orbitAngle += dt * (isCrow ? 0.55 : 0.38);
      a.yaw = a.orbitAngle + Math.PI * 0.5;
      const spd = isCrow ? 7.2 : 8.6;
      a.wx += Math.cos(a.yaw) * spd * dt;
      a.wz += Math.sin(a.yaw) * spd * dt;
      const targetY = sampleWorldHeight(a.wx, a.wz) + Math.min(8.2, Math.max(5.5, a.flightAltitude));
      a.wy += (targetY - a.wy) * Math.min(1, dt * 1.5);
      a.animTime += dt * 4.5;
      a.tex = isCrow ? (Math.floor(a.animTime) % 4 === 0 ? 'crow_fly2' : 'crow_glide') : 'hawk_fly2';
      if (!isCrow) { a.w = 1.95; a.h = 0.46; }
      else { a.w = 0.68; a.h = 0.56; }
      a.tilt = 0.07;
      if (a.stateTimer <= 0 && distP > 22) {
        a.state = 'land';
        a.stateTimer = 2.5;
        a.historyStates.add('land');
      }
    } else if (a.state === 'land') {
      const targetY = sampleWorldHeight(a.wx, a.wz);
      a.wx += Math.cos(a.yaw) * 4.2 * dt;
      a.wz += Math.sin(a.yaw) * 4.2 * dt;
      a.wy += (targetY - a.wy) * Math.min(1, dt * 2.6);
      a.animTime += dt * 9.0;
      a.tex = isCrow ? `crow_fly${(Math.floor(a.animTime) % 4) + 1}` : `hawk_fly${(Math.floor(a.animTime) % 3) + 1}`;
      a.tilt = -0.05;
      if (Math.abs(a.wy - targetY) < 0.35 || a.stateTimer <= 0) {
        a.wy = targetY;
        a.state = 'perched';
        a.stateTimer = 3.0 + Math.random() * 4.0;
        a.takeoffDelay = 0.1 + Math.random() * 0.4;
        a.historyStates.add('perched');
      }
    }
  }

  getActiveList() {
    return Array.from(this.animals.values());
  }
}
