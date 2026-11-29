# THE WEIRD WEST — Current Bugs, Root Causes & Reproductions

**Audit Commit (Backup Point):** `a924f0d` (`backup/pre-repair-brief` / tag `v-pre-repair-brief`)  
**Engine Architecture:** Hand-rolled WebGL2 (`GLSL 300 es`) continuous floating-origin chunk streamer (`web/openworld/`) + preserved Chocolate Doom WASM browser demo (`/classic.html`). Zero Three.js or Unity runtime dependency — all geometry, frustum culling, AABB collision, navigation, and batched billboard rendering live directly in `web/openworld/engine/`, `world/`, `gameplay/`, and `ui/`.

---

## 1. Buildings Disappearing When Approached
- **Severity:** Critical
- **Root Cause:** `world/chunkStreamer.js:331` hardcoded every chunk's frustum culling AABB to `[0, minY - 2, 0, CHUNK_SIZE, maxY + 18, CHUNK_SIZE]` (`[0..64, 0..64]`), ignoring actual emitted vertices in `content.builder.buckets`! Canonical settlements like Dustwater Crossing (`loc.x = 0, loc.z = 0`, assigned to chunk `(0,0)`) place buildings extending into `x ∈ [-35, +36]`, `z ∈ [-28, +32]`. When the player walks west/north of `(0,0)` and looks directly at the Saloon (`x = -14`) or Sheriff Office, `[0..64]` falls completely behind the camera frustum, `aabbOutside()` returns `true`, and chunk `(0,0)`'s entire building mesh vanishes!
- **Reproduction:** Spawn at Dustwater Crossing `(0, 16)`, walk to `(-12, 4)`, face West (`yaw = -π/2`) toward Roy's Saloon — the Saloon and corral vanish immediately.
- **Fix:** Compute exact per-chunk bounds (`bMinX..bMaxZ`, `bMinY..bMaxY`) across ALL emitted vertices in `content.builder.buckets` AND ALL sprites in `content.sprites` (in chunk-local coordinates), unioned with terrain `[0..CHUNK_SIZE]`, keeping Gribb/Hartmann frustum culling accurate without disabling culling.

## 2. Magnificent Five (DBP30) Enemy Sprites Appearing Pink
- **Severity:** High
- **Root Cause:** Forensic inspection of `DBP30.WAD` confirmed the raw sprites decode cleanly with `0.0%` pink pixels (`dbp_outlaw_w1.png`..`dbp_burt_w1.png` are authentic western browns/tans/blacks). The pink rendering bug was caused in `engine/renderer.js:907`:
  `e.elite ? [1.25 * foeLight, 0.72 * foeLight, 1.22 * foeLight] : ...`
  Multiplying RGB by `[1.25, 0.72, 1.22]` tinted every elite DBP30 outlaw, deputy, desperado, and boss (72% of legendary spawns and 100% of bosses) bright magenta-pink!
- **Reproduction:** Visit Corbucci Stronghold or Sunrise Mesa and observe any elite/boss DBP30 cowboy — sprite renders bright pink instead of original brown/tan western palette.
- **Fix:** Preserve authentic original sprite RGB (`[foeLight, foeLight, foeLight]`) for all enemies; communicate elite/trait identity via subtle diegetic warm brass/ember aura ring or overhead elite trait tag without distorting authentic pixel art colors.

## 3. Enemies Walking Through Solid Building Walls & Shooting Through Walls
- **Severity:** Critical
- **Root Cause:** `gameplay/doomInfiniteDirector.js:579-585` moved enemies directly along `(dxP, dzP)` toward the player with **zero building/wall/fence collider queries**, **zero A* pathfinding**, and **zero line-of-sight wall occlusion checks** on enemy ranged projectiles!
- **Reproduction:** Aggro an outlaw behind a building wall or inside a dungeon corridor — enemy walks straight through solid timber/stone walls and projectiles pass right through walls.
- **Fix:** Build `gameplay/navPathfinder.js` with local grid A* pathfinding respecting per-agent clearance radius (rat `0.35m`, human `0.65m`, heavy boss `1.15m`), strict swept AABB collider resolution on every movement tick, wall-impact collision on every projectile, separate LOS raycast (`hasLineOfSight`), and `[F3]` developer navigation/collider debug overlay.

## 4. Rat Enemy Plays Gunshot Sound When Biting Player
- **Severity:** High
- **Root Cause:** `gameplay/doomInfiniteDirector.js:76` assigned the extracted Fistful rat sprite (`sprites/rat/RATTA1.png`) as `'Desert Rattlesnake'`, and line `601` played `audio.playReal('hnd_bullet_hit', 0.55)` (a bullet impact sound) for ALL melee hits! Meanwhile `FISTFUL250519.pk3` contains genuine `sounds/DSRATACT.wav`, `dogs.wad/DSDOGATK`, and `Crow.wad/CRWCAW1..3`.
- **Reproduction:** Let a rat (`fist_rattler`) close distance to `<3.5m` and bite — plays gunshot/bullet-hit audio.
- **Fix:** Extract authentic rat (`DSRATACT.wav`), dog (`DSDOGATK`/`DSDOGSEE`/`DSDOGDIE`), bird (`CRWCAW1..3`/`CRWFLP`/`BMPESIT`), and melee claw/bite/fuse/teleport audio; implement per-attack definitions (`ATTACK_DEFS`) in `gameplay/enemyBehaviors.js` where every attack triggers ONLY its own explicit impact/windup SFX.

## 5. Static / Lifeless Animals, Legless Horse-Fence Object, Oversized Dog & Floating Cow Skull
- **Severity:** High
- **Root Causes:**
  - **Legless Horse / Fence Object:** `settlementBuilder.js:296-311` (`addCorralFence`) emitted two floating horizontal rails (`y+0.65`, `y+1.25`) with **zero vertical fence posts** and **zero colliders**, while placing static horse sprites at the corral center height `cyCorral` instead of per-horse ground height!
  - **Oversized Dog:** `settlementBuilder.js:618` rendered `frontier_dog` at `w: 1.4, h: 1.1` (waist-high giant static sitting dog!) instead of realistic `w: 0.78, h: 0.68` animated with `dogs.wad` (`JACKA..M`).
  - **Oversized Floating Cow Skull:** `settlementBuilder.js:940` rendered `occult_skull` at `w: 1.4, h: 1.8` (a 1.8m-tall skull!) with untrimmed bottom alpha padding causing visible floating above terrain.
  - **Static Birds:** `settlementBuilder.js:930` spawned `vulture` & `crow_bird` as completely static ground billboards that never fly away when approached.
- **Fix:** Add vertical grounded fence posts + colliders to `addCorralFence`; auto-trim bottom transparent rows on all grounded prop/animal sprites in `build_unified_assets.py`; fix cow skull scale (`0.68×0.56`) and dog scale (`0.78×0.68`); extract full multi-frame animations for Horses (`HRS1A0..D0`, `HRS2A0..D0`), Dogs (`dogs.wad` `JACKA..M`), and Birds (`Crow.wad` `CRW1A0..N0` + `BBRDA1..L0`) and drive them with live AI & collision in `gameplay/wildlifeDirector.js`.

## 6. Simplistic Tree Stumps
- **Severity:** Medium
- **Root Cause:** `web/openworld/assets/spr/tree_stump.png` was a crude flat brown trapezoid (`329 B`) used uniformly for all tree species.
- **Fix:** Replace with **real 3D species-matched tree stumps** (`addRealTreeStump` in `settlementBuilder.js`) built from real Fistful/Survivalism bark textures (`dark_timber`, `fist_planks`, `wood_wall`) with flared buttress roots, cut heartwood ring top face, and wood-chip ground blending — plus species-matched bark sprites for distant stumps!

## 7. Missing Directional Damage Indicator
- **Severity:** High
- **Root Cause:** `doomInfiniteDirector.js` only triggered a non-directional full-screen `damageFlash` red vignette, leaving players unable to tell whether gunfire/bites/explosions came from front, rear, left, or right.
- **Fix:** Track active directional damage events `{ srcX, srcZ, kind, amount, timer, maxTimer }` and render crisp, subtle directional edge arcs around center view in `westernHud.js` rotated by signed angle relative to `player.yaw`, scaled by damage & distinguished by type (gunfire/melee/explosion/env).

## 8. Corpse Disappearance & Independent Persistent Loot (Latest Specification)
- **Severity:** High
- **Root Cause:** Previous Hakros corpse cleaner left corpses on the ground for 30–60s; loot wasn't separated cleanly from death completion in all cases and dropped world loot wasn't serialized into save data.
- **Fix:** On lethal damage: (1) play enemy death animation & sound; (2) immediately disable AI/attacks/collision; (3) after death animation completes (~0.95s), remove ordinary enemy body sprite; (4) spawn a separate collectible persistent loot satchel (`worldDrops`) persisted through save/load; (5) preserve quest-critical boss/NPC story states.

## 9. Generic Fireball-Only Enemy AI
- **Severity:** High
- **Root Cause:** `doomInfiniteDirector.js` only differentiated `ranged: true` (single projectile) vs `ranged: false` (straight rush + instant melee hit).
- **Fix:** Implement `gameplay/enemyBehaviors.js` with all **12 distinct combat archetypes** (Aggressive Melee, Heavy Bruiser, Ambusher, Ranged Shooter, Exploder/Sapper, Teleporter, Support/Preacher, Summoner, Trapper, Aerial Swooper, Shield Defender, Sound-Hunting Stalker), context-aware multi-attack bosses, and weighted DOOM Infinite traits/curses with readable telegraphs & counterplay.

## 10. Small Fragmented Biomes, Semi-Fixed POIs, & Simple Text UI
- **Severity:** High
- **Root Causes:**
  - `worldGen.js` `sampleBiome` used high-frequency noise (`0.0024..0.003`), fragmenting biomes into ~90m blotches. Also `sampleRiverInfo` omitted `waterDepth` needed by build validation.
  - `locationPrefabs.js` needed broader algorithmic template pools (`16+` categories), stronger multi-seed divergence, and visible environmental discovery clues (smoke plumes, circling birds, broken wagons, strange lights).
  - `dungeonGenerator.js` needed full room-graph modular assembly across 17 room categories with branches/loops/secrets and guaranteed BFS reachability.
  - `westernHud.js` rendered Inventory, Crafting, Loot, and Dialogue largely as text lists instead of tactile visual icon tiles, animated NPC portraits, real biome-rendered regional atlas, and weapon-icon hotbar.
- **Fix:** Overhaul `worldGen.js`, `locationPrefabs.js`, `dungeonGenerator.js`, and `westernHud.js` across Phases 2–6 and prove every single item via our **50-Point Acceptance Verification Suite**!
---
## Resolution Update (2026-11-26 — 50/50 Live Verification PASSED)
All 11 playtest defects cataloged above have been permanently resolved at root cause and verified live via `tests/test_repair_brief_50pt.py` (`50/50 PASS`, `0` console/asset errors):
- Disappearing buildings fixed via exact chunk vertex+sprite AABB (`world/chunkStreamer.js`, `T04`).
- Pink DBP30 sprites fixed by removing magenta elite RGB tint (`engine/renderer.js`, `T08` = `0.0%` pink).
- Corral fence posts & colliders + articulated multi-state horses (`settlementBuilder.js`, `wildlifeDirector.js`, `T05`/`T13`).
- Realistic dog scale (`0.78×0.68m`) + staggered non-synchronized bird takeoffs (`wildlifeDirector.js`, `T14`/`T15`).
- Ground-flush `0.68×0.54m` cow skull & 3D species-matched flared-root bark stumps (`settlementBuilder.js`, `T06`/`T07`).
- Latest corpse rule: death anim -> ordinary body removed -> independent persistent `loot_satchel` drop surviving `[F5]`/`[F9]` (`T11`/`T12`).
- Subtle directional damage edge arcs replacing generic red screen flash (`ui/westernHud.js`, `T16`/`T17`).
- Real A* pathfinding, swept wall collision, separate wall-blocked LOS & projectiles + `[F3]` nav debug radar (`gameplay/navPathfinder.js`, `T18–T21`).
- Explicit per-attack audio (`ATTACK_DEFS`, `playAttackSfx`): rat bites play `rat_bite.ogg`, `0` gunshots (`T22`).
