# BUG TRACKER — THE WEIRD WEST

## Fixed Bugs (Verified in Live Runtime & Playwright Suites)
| ID | Severity | Defect & Root Cause | Fix Applied | Verification |
|---|---|---|---|---|
| **BUG-01** | High | `TypeError: this.audio.playStep is not a function` at `main.js:1980` when player held movement keys past `stepTimer <= 0` (`audio.js` defined `playFootstep` instead of `playStep`). | Added `playStep()` alias + surface-aware `playFootstep(surface, sprinting)` (`wood` inside enterable buildings, `stone` in dungeons, `dirt` outdoors). | `Verified complete` (`M02`, all 8 suites, `0` console errors) |
| **BUG-02** | High | `inventory.hasItem is not a function` when claiming `bounty_leviathan` reward (`UnifiedInventory` uses `.has(id)`). | Changed `inventory.hasItem` -> `inventory.has` in `doomInfiniteDirector.js:claimBounty()`. | `Verified complete` (`M03`, `M04`) |
| **BUG-03** | High | `window.__WEIRD_WEST__.spawnEnemyKind` ignored `ENEMY_TYPES[kind]`, spawning `star_leviathan` at `85 HP` / `boss=false` / `2.35m` instead of `460 HP` / `boss=true` / `4.40m`. | Wired `spawnEnemyKind` to read full `ENEMY_TYPES[kind]` specifications and boss tiers. | `Verified complete` (`M04` + visual QA Shot 4) |
| **BUG-04** | High | Missing texture key `'bone_tex'` on 3D Saloon Upright Piano triggered `MISSING_TEXTURES_REFERENCED` across QA audits. | Replaced `'bone_tex'` with valid ivory-toned `'adobe_wall'` in `settlementBuilder.js`. | `Verified complete` (`totalFails=0`, `missing=[]`) |
| **BUG-05** | Medium | `addWesternBuilding` narrow `2.24m` doorway jamb colliders clipped `0.65m`-radius A* pathfinding tests (`T18`/`T20`) at `(-15, -3)`. | Widened framed Western doorway to `2.64m` (`doorHalfW = 1.32`) with flush jamb colliders & `2.52m` saloon swing doors. | `Verified complete` (`T18`, `T20`, `M02` PASS) |
| **BUG-06** | Medium | West mine headframe in `addMineAdit()` had an unbraced floating wooden box (`hy+1.1..hy+1.9`). | Grounded winch drum house on stone plinth, added 4-face structural X-bracing, horizontal tie girts, angled ground-anchored backstays, crown sheave & hoist cable. | `Verified complete` (Visual QA Shot 5) |
| **BUG-07** | Medium | Abrupt teleports to extreme map corners left `< 9` chunks loaded (`INSUFFICIENT_STREAMED_CHUNKS`). | Updated `ChunkStreamer.update()` to synchronously build the `3×3` inner chunk ring (`>= 9`) on sparse/teleport shifts. | `Verified complete` (`M05`, `loadedAfterSingleStep=9`) |
| **BUG-08** | Low | Minor sub-11px HUD micro-labels (`9.5px`/`10px`) tripped `P01` readability floor (`minFont >= 11px`). | Standardized all HUD typography in `web/index.html` & `westernHud.js` to `>= 11px` with zero overlap across `1024×768`, `1280×720`, and `1920×1080`. | `Verified complete` (`P01`, `A06`, `M06`) |

## Remaining Known Polish Items (Non-Blocking)
| ID | Severity | Description | Status |
|---|---|---|---|
| **POL-01** | Low | When multiple warm town point lights (campfire + streetlamp + porch light) overlap on a town NPC at close range, sprite shading warms strongly amber-red; clamping combined point-light intensity in `renderer.js` fragment shader would improve mid-day color neutrality. | `Tested, needs improvement` |
| **POL-02** | Low | `Void-Spine Lever Repeater` currently unlocks Winchester weapon slot + grants `+35%` Occult Firepower bonus and displays its custom `biomech_repeater.png` inventory/bounty icon; dedicated first-person viewmodel firing frames are planned for the next production pass. | `Tested, needs improvement` |
