// ============================================================================
// THE FRONTIER — Guns of Eschaton Western Duel System
// Seamlessly integrated into the single continuous open world (NO separate mode!)
// Phases: IDLE -> STAREDOWN (bluff twitches + trigger discipline) -> DRAW_WINDOW
// (sharp cue + high-stakes draw) -> RESOLVED (instant honor kill OR live duel).
// ============================================================================

export const DUEL_CHALLENGERS = Object.freeze([
  {
    id: 'duel_reyes',
    name: 'Black-Hat Reyes',
    title: 'Syndicate Six-Gun',
    wx: 12, wz: 86,
    enemyKind: 'dbp_outlaw',
    bountyGold: 85,
    honorBonus: 10,
    staredownSec: 2.4,
    drawWindowSec: 0.78,
    bluffAtSec: 1.15,
    taunt: '"Step into the dust, stranger. Let\'s see whose iron clears leather first."',
    defeatLine: 'Black-Hat Reyes drops his Colt before the hammer falls — DUEL WON!',
  },
  {
    id: 'duel_vance',
    name: 'Deacon Vance',
    title: 'Corbucci Gunslinger',
    wx: -286, wz: -14,
    enemyKind: 'fist_gunslinger',
    bountyGold: 120,
    honorBonus: 14,
    staredownSec: 2.8,
    drawWindowSec: 0.70,
    bluffAtSec: 1.45,
    taunt: '"No tricks, drifter. Wait for the bell, then draw."',
    defeatLine: 'Deacon Vance\'s hat spins into the canyon wind — DUEL WON!',
  },
  {
    id: 'duel_ashen_kid',
    name: 'The Ashen Kid',
    title: 'Cursed Duelist',
    wx: 150, wz: 86,
    enemyKind: 'dbp_cursed',
    bountyGold: 150,
    honorBonus: 18,
    staredownSec: 2.2,
    drawWindowSec: 0.64,
    bluffAtSec: 0.95,
    taunt: '"Silver or lead, it all sings the same at High Noon."',
    defeatLine: 'The Ashen Kid collapses in a puff of brimstone — DUEL WON!',
  },
]);

export class WesternDuelManager {
  constructor() {
    this.active = null; // { challenger, enemyId, phase, timer, bluffShown, outcome, reactionMs }
    this.completed = new Set();
    this.history = [];
  }

  getChallengers() {
    return DUEL_CHALLENGERS;
  }

  isActive() {
    return !!this.active && this.active.phase !== 'resolved';
  }

  // Hide static duelist NPC whenever he has stepped into a live duel, is still fighting, or was defeated!
  isChallengerHidden(challengerId, enemies = []) {
    if (this.completed.has(challengerId)) return true;
    if (this.active && this.active.challenger?.id === challengerId && this.active.phase !== 'resolved') return true;
    if (Array.isArray(enemies) && enemies.some((e) => e.duelChallengerId === challengerId && e.hp > 0)) return true;
    return false;
  }

  startDuel(challengerId, spawnEnemyFn, playerPos, audio, toastFn) {
    const ch = DUEL_CHALLENGERS.find((c) => c.id === challengerId) || DUEL_CHALLENGERS[0];
    if (!ch) return null;

    // The Challenger HIMSELF steps forward at his exact duel position (ZERO twin clone!),
    // while the player takes 11 paces back down the street facing him!
    const ox = ch.wx;
    const oz = ch.wz;
    const dx = playerPos.x - ox;
    const dz = playerPos.z - oz;
    const dist = Math.hypot(dx, dz);
    const dirX = dist > 0.25 ? dx / dist : 0;
    const dirZ = dist > 0.25 ? dz / dist : 1;
    const standoff = 11.0;
    const playerTargetX = dist < 8.5 ? ox + dirX * standoff : playerPos.x;
    const playerTargetZ = dist < 8.5 ? oz + dirZ * standoff : playerPos.z;
    const playerYaw = Math.atan2(ox - playerTargetX, -(oz - playerTargetZ));

    const foe = spawnEnemyFn ? spawnEnemyFn(ch.enemyKind, ox, oz, true, ch.name) : null;
    if (foe) {
      foe.duelChallengerId = ch.id;
      foe.duelHold = true; // Holds fire until draw window!
      foe.name = `${ch.name} (${ch.title})`;
    }

    this.active = {
      challenger: ch,
      enemyId: foe ? foe.id : null,
      enemy: foe,
      ox, oz,
      playerTargetX,
      playerTargetZ,
      playerYaw,
      phase: 'staredown',
      elapsed: 0,
      staredownSec: ch.staredownSec,
      drawWindowSec: ch.drawWindowSec,
      drawElapsed: 0,
      bluffShown: false,
      outcome: null,
      reactionMs: null,
    };

    audio?.playEvent?.('ui_quest', { volume: 0.65 });
    toastFn?.(`WESTERN DUEL: ${ch.name} — HOLD YOUR FIRE UNTIL "DRAW!"`);
    return this.active;
  }

  update(dt, audio, toastFn, onOpponentDrawFire) {
    if (!this.active || this.active.phase === 'resolved') return;
    const d = this.active;
    d.elapsed += dt;

    if (d.phase === 'staredown') {
      if (!d.bluffShown && d.elapsed >= d.challenger.bluffAtSec) {
        d.bluffShown = true;
        if (d.enemy) d.enemy.telegraphFlash = 0.25;
        toastFn?.(`${d.challenger.name}'s fingers twitch near his holster... HOLD!`);
      }
      if (d.elapsed >= d.staredownSec) {
        d.phase = 'draw_window';
        d.drawElapsed = 0;
        if (d.enemy) d.enemy.telegraphFlash = 0.75;
        audio?.playEvent?.('parry_clang', { volume: 0.85 });
        toastFn?.('★ DRAW!! FIRE NOW! ★');
      }
    } else if (d.phase === 'draw_window') {
      d.drawElapsed += dt;
      if (d.drawElapsed >= d.drawWindowSec) {
        // Player was too slow — duelist fires first and normal live combat resumes!
        d.phase = 'resolved';
        d.outcome = 'opponent_drew_first';
        if (d.enemy) d.enemy.duelHold = false;
        this.history.push({ id: d.challenger.id, outcome: d.outcome, t: Date.now() });
        toastFn?.(`${d.challenger.name} beat you to the draw! Parry [F] or return fire!`);
        onOpponentDrawFire?.(d.enemy);
      }
    }
  }

  onPlayerFired(director, rpg, audio, toastFn, killEnemyByIdFn) {
    if (!this.active || this.active.phase === 'resolved') return null;
    const d = this.active;

    if (d.phase === 'staredown') {
      // Dishonorable early draw!
      d.phase = 'resolved';
      d.outcome = 'early_draw';
      if (d.enemy) d.enemy.duelHold = false;
      rpg?.adjustRep?.('marshals', -5);
      this.history.push({ id: d.challenger.id, outcome: 'early_draw', t: Date.now() });
      toastFn?.(`DISHONORABLE EARLY SHOT! ${d.challenger.name} dives for cover (-5 Marshal Rep).`);
      return { outcome: 'early_draw', bonusKill: false };
    }

    if (d.phase === 'draw_window') {
      d.phase = 'resolved';
      d.outcome = 'victory';
      d.reactionMs = Math.round(d.drawElapsed * 1000);
      this.completed.add(d.challenger.id);
      if (director) {
        director.gold += d.challenger.bountyGold;
        director.soulShards += 1;
      }
      rpg?.adjustRep?.('marshals', d.challenger.honorBonus);
      if (d.enemy && killEnemyByIdFn) {
        killEnemyByIdFn(d.enemy.id);
      }
      audio?.playEvent?.('ui_quest', { volume: 0.8 });
      this.history.push({ id: d.challenger.id, outcome: 'victory', reactionMs: d.reactionMs, t: Date.now() });
      toastFn?.(`${d.challenger.defeatLine} (${d.reactionMs}ms | +$${d.challenger.bountyGold} | +${d.challenger.honorBonus} Honor)`);
      return { outcome: 'victory', bonusKill: true, reactionMs: d.reactionMs, gold: d.challenger.bountyGold };
    }
    return null;
  }

  getHudState() {
    if (!this.active) return null;
    return {
      challengerId: this.active.challenger.id,
      name: this.active.challenger.name,
      title: this.active.challenger.title,
      phase: this.active.phase,
      bluffShown: this.active.bluffShown,
      elapsed: +this.active.elapsed.toFixed(2),
      drawElapsed: +this.active.drawElapsed.toFixed(2),
      outcome: this.active.outcome,
      reactionMs: this.active.reactionMs,
      completedCount: this.completed.size,
    };
  }

  serialize() {
    return { completed: Array.from(this.completed), history: this.history.slice(-16) };
  }

  deserialize(data) {
    if (!data) return;
    this.completed = new Set(data.completed || []);
    this.history = Array.isArray(data.history) ? data.history : [];
  }
}
