# Combat, Corpse Retention, Western Duels & Gameplay Systems

---

## 1. High Noon Drifter Arsenal & Progression (`web/openworld/gameplay/hndWeapons.js`)

- **Earned Revolver-Only Start:** New players begin strictly with the **Thunderhawk .45 Revolver** (`wep_revolver`), Timber Axe (`7`), Mining Pickaxe (`8`), and dedicated Whip (`F`/RMB). The hotbar dynamically displays only owned weapons (`TA03`).
- **Full 12-Slot Frontier Arsenal:** Additional firearms (Coachgun, Lever-Shotgun, Dual SMGs with independent L/R layers, Frontier Rifle, Dynamite, Occult Tome, etc.) are unlocked through bosses (`RewardDirector`), merchants, and legendary caches.
- **Cylinder Reload & Quickdraw (`[R]`, `[Q]`):** Guns of Eschaton individual-chamber cylinder reload + High Noon Drifter time-dilated Deadeye Quickdraw target lock (`A04`, `T31`, `T33`).

---

## 2. Dedicated Whip Quick-Melee & Ultrakill Parry (`F` / RMB)

- **Zero-Ammo Instant Cast:** Always available without switching away from the equipped firearm (`TA04`).
- **Projectile Reflection:** Parrying an incoming hostile projectile reflects it back at high speed, triggers crisp `0.075s` hitstop, heals the player, and awards style feedback (`TA05`).
- **Melee Windup Stagger:** Parrying an enemy during its melee windup window deals heavy counter damage and applies a `1.9s` stagger with `1.75×` follow-up vulnerability (`TA06`).
- **Unblockable AOE Rejection:** Heavy ground-slam/explosive AOEs strictly reject parry (`TA07`), preserving combat readability and risk/reward.

---

## 3. Deliberate Grounded Corpse Retention & Decay (`doomInfiniteDirector.js`)

Replaced earlier instant corpse deletion with deliberate battlefield persistence:

- **Lifecycle States:** Slain enemies enter `state: 'dying'` (`0.55s` collapse animation) -> `state: 'settled'` (grounded fallen corpse sprite anchored cleanly to terrain `wy`).
- **Configurable Retention & LRU Cap:** Defaults to `retentionSeconds = 45.0` and `maxActiveCorpses = 16` (runtime configurable via `setCorpseRetention(seconds, maxActive)`). When a corpse expires or exceeds the LRU cap, it cleans up deterministically and increments `corpsesCleaned`.
- **Independent Loot Persistence:** Loot satchels (`gold_bag` / `loot_satchel`) spawn independently of the corpse body and persist across save/load even after corpses decay (`P1_01`, `T11`, `T12`).
- **QA Inspector Visibility:** Dev World QA Mode labels active corpses with violet `CORPSE: <kind>` badges and bounding wireframes (`11_world_qa_mode_overlay.jpg`).

---

## 4. Guns of Eschaton High-Noon Western Duels (`westernDuel.js`)

Clean deterministic state machine: `idle -> staredown -> draw_window -> resolved`.

- **3 Canonical Frontier Challengers:**
  - `duel_reyes`: **Mateo "Red Sun" Reyes** — open desert flat south of Dustwater rail (`12, 86`), normal tier, `$115` wager/bounty.
  - `duel_graves`: **Silas "Dead-Eye" Graves** — Fort Rio Lobo crossroads (`126, 20`), veteran tier.
  - `duel_blackthorn`: **Marshal-Killer Blackthorn** — Corbucci approach (`-262, -16`), legendary tier.
- **Fair Staredown Guard:** While `phase === 'staredown'`, the challenger holds fire (`duelHold = true`) until the audio/visual **`DRAW!`** cue triggers.
- **Early-Draw Dishonor Penalty:** Firing before `DRAW!` resolves as `early_draw`, penalizing Marshals reputation (`-5`) and forfeiting the honorable duel bonus.
- **Quick-Draw Victory:** Firing cleanly during `draw_window` records reaction time (`ms`), awards gold payout + Marshals standing, and triggers crisp victory feedback (`P1_02`, `10_sunset_duel_staredown.jpg`).

---

## 5. Enemy AI, Navigation, Survivalism, DRLA & Omens

- **12 Combat Archetypes & 18 Attacks (`enemyBehaviors.js`):** Outlaws, Banditos, Rats (strictly melee bite SFX — never gunshot), TNT Exploders with fuse telegraphs, Void-Blink Teleporters, Hex Trappers, Summoners, Frontal Shield Defenders, Aerial Wraiths, and DOOM Infinite Desperation Elites.
- **A* Pathfinding & Wall LOS (`navPathfinder.js`):** Enemies cannot walk through or shoot through building walls (`T18..T20`).
- **Survivalism (`settlementBuilder.js`, `worldStateStore.js`):** Species-matched tree stumps + 4-stage sapling regrowth, iron/silver/coal ore veins, 3D ghost placement with rotation & dismantle refund (`10+` buildables including walls, doors, spikes, farm plots, workbenches, fueled furnaces, cabins, watchtowers).
- **Clean-Room DRLA & Corruption Omens (`equipmentAndMods.js`, `corruptionOmens.js`, `rewardDirector.js`):** Equipable armor/boots with Marshal set bonus, weapon modpack assemblies (`exorcist_peacemaker`), 8-card Omen shrine deck, and capability-expanding boss trophies.
