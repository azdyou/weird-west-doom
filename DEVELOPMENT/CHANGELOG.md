# Changelog — THE FRONTIER (Unified Weird West)

## Master Directive Production Sprint 1 — Weird West Cosmic Horrors, Enterable 3D Interiors, Bounty Board & RDR HUD Overhaul (2026-11-26)

### Added
- **Coherent 21-Sprite Weird West & Cosmic Horror Asset Family (`web/openworld/assets/spr/`, `tools/process_weird_west_assets.py`, `spr_manifest.json` -> `240` sprites / `309` GPU textures, `123.6 KB`, `0` pink fringe):**
  - 3 original animated cosmic monsters/bosses: `eldritch_wendigo` (Antlered Wendigo Stalker), `hollow_preacher` (The Hollow Preacher), `star_leviathan` (Star-Spawned Railroad Leviathan Boss, `460 HP`, `4.4m`) with `_w1`, `_w2`, `_atk`, `_dead` frames and bespoke attacks (`wendigo_rend`, `preacher_censer_hex`, `leviathan_star_maw`).
  - 5 Frontier town & saloon interior props: `bounty_board`, `saloon_chandelier`, `saloon_bottles`, `saloon_swing_doors`, `street_lamp`.
  - 1 Cosmic Horror trophy relic: `biomech_repeater` (`wep_biomech_repeater` Void-Spine Lever Repeater, `+35%` Occult Firepower + Winchester unlock) plus trophy drops (`eldritch_antler`, `star_ichor`).
- **Enterable 3D Western Town Buildings (`settlementBuilder.js`, `main.js`):** Saloon, General Store, Sheriff Jailhouse, and Frontier Hotel rebuilt as hollow 4-wall walkable rooms with `2.64m` framed doorways, 5 perimeter wall colliders, interior floor step-up + wooden floorboard footstep SFX, 3D bar counters/stools/upright piano/poker table/iron jail cells/merchant counters/hotel bunks, and mounted interior sprites.
- **Interactive Frontier Bounty Board (`doomInfiniteDirector.js`, `westernHud.js`, `main.js`, `web/index.html`):** Physical `[E]` town Bounty Boards + Ledger tab featuring 4 persistent WANTED contracts, live target spawning, crimson compass tracker, active HUD bounty ribbon, kill completion tracking, and reward claims.
- **RDR-Inspired Aged-Brass & Saddle-Leather HUD Overhaul (`web/index.html`, `westernHud.js`):** Rotating SVG 8-chamber brass revolver cylinder gauge, icon-coded Drifter Cores, active bounty ribbon, directional damage arcs, and zero-overlap verification across `1024×768`, `1280×720`, and `1920×1080` (`minFont >= 11px`).
- **Automated Verification Suite (`tests/test_master_directive_weird_west.py`):** 7-point Playwright visual & functional regression suite (`125 / 125` total PASS across all 8 suites).

### Fixed
- **Braced Mine Headframe Derrick (`settlementBuilder.js`):** Grounded West winch house on stone plinth, added 4-face structural X-bracing, horizontal tie girts, angled ground-anchored timber backstays, crown sheave pulley, and hoist cable.
- **Zero-Pop-In Teleport Streaming (`chunkStreamer.js`):** Synchronous `3×3` inner chunk ring (`>= 9` chunks) on sparse/teleport shifts.
- **Player Walking Crash (`audio.js`, `main.js`):** Fixed `this.audio.playStep is not a function` with `playStep()` and surface-aware `playFootstep('wood'|'stone'|'dirt')`.
- **Bounty Claim Crash (`doomInfiniteDirector.js`):** Fixed `inventory.hasItem` -> `inventory.has`.
- **Boss Spawn Fidelity (`main.js`):** Fixed `spawnEnemyKind` to honor full `ENEMY_TYPES[kind]` dimensions, HP, and boss flags.

## Execution Order 001 — Systemic Procedural POI Grounding, Closed RotBox Geometry & Biome Weight Conservation (2026-11-26)

### Fixed (Root-Cause Source Changes)
- **Procedural POI Terrain Placement, Footprint Validation & Pad Flattening (`web/openworld/world/regionalPopulator.js`, `web/openworld/world/worldGen.js`):**
  - Switched `RegionalPopulator` candidate placement from `sampleWorldHeight` to `sampleNaturalHeight` (acyclic, matching `locationPrefabs.js`), enforcing `WORLD_HALF - 34` bounds, river exclusion, 5-point footprint elevation/slope validation, road & rail clearance, and `locationPrefabs` non-overlap (`29` bounds/clearance defects -> `0`).
  - Exported `getRegionalPoisNear(wx, wz)` and integrated Hermite plateau pad smoothing into `worldGen.js:sampleWorldHeight()` — reducing 6m footprint height span across all `38` procedural POIs from `17.04m` max (`41` failing POIs) to **`0.00m` (`0` fails)**.
- **Closed 6-Face Rotated Geometry & Slope-Grounded Cabins/Props (`web/openworld/world/settlementBuilder.js`):**
  - Added the missing underside (`ny`) quad to `BoxBatchBuilder.addRotBox()`, eliminating transparent sky gaps underneath rotated cabin roofs, beams, and lintels across the entire engine.
  - Upgraded `addRealTimberCabin()` with 4-corner slope sampling, grounded `bank_stone` foundation plinth (`minY - 1.65`), front eaves header beam, floor-anchored bedroll, rotated 3-wall AABB colliders, and `builder.registerStructure()` registration.
  - Added corner-sampled slope cribs/plinths to `addRealChest()` and `addRealShrine()`, per-boulder terrain grounding to `addRealCampfire()`, and `procPois` exclusion to `isBlockedPropSpot()`.
- **Biome Weight Unity Conservation (`web/openworld/world/worldGen.js`):**
  - Normalized overlapping special biome weights in `sampleBiomeWeights()` so total weight equals **`1.000000`** at every coordinate (`1,681/1,681` sampled grid points), resolving `INVALID_BIOME_WEIGHT_SUM` (`1.361..1.486`) at `eschaton_monolith`.
- **Cemetery Wall Clipping & Aerial Enemy Ground Validator (`web/openworld/world/settlementBuilder.js`, `web/openworld/engine/worldQaInspector.js`):**
  - Routed `weeping_cross` cemetery headstones around the open churchyard apron clear of solid crypt wall colliders (`grave_7` / `grave_8` wall clipping -> `0`).
  - Updated `worldQaInspector.js` enemy altitude check to account for deliberate `e.flyAltitude` (`1.35m` aerial wraiths).

### Added (Reproducible Regression Test & Evidence)
- `tests/test_exec001_poi_grounding.py` (**6/6 PASS**; confirmed failing `1/4` before fix, `6/6` after fix).
- Visual before-and-after proof: `artifacts/qa/exec001_before_after.jpg`.
- Full regression sweep: **118 / 118 PASS** across all **7** Playwright suites (`6 + 13 + 11 + 20 + 7 + 11 + 50`), `0` console/page errors.

---

## Unreleased / Master Development Prompt — Increments 1 & 2 (2026-11-26)

### Added
- **Developer-Only World QA Mode (`web/openworld/engine/worldQaInspector.js`, `renderer.js`, `index.html`):**
  - Hidden in normal play; activated via `F10` or `?qa=1`.
  - Added WebGL2 `progDebugLines` wireframe pass (`debugLines` & `debugLinesXray`), `shaderCompiled` & `textureMeta` tracking, and `stats.{triangles,vertices,debugLineVerts}` telemetry.
  - Added 18 interactive QA toggles, live center-screen raycast Object Inspector, location teleports, time/weather controls, 6 automated geometry/placement/asset validators, and synthetic failure-injection API (`window.__FRONTIER_QA__`).
- **Deliberate Corpse Retention & Decay (`web/openworld/gameplay/doomInfiniteDirector.js`):**
  - Slain enemies settle into grounded corpses for configurable `45s` (`maxActiveCorpses = 16` LRU eviction) instead of vanishing immediately; independent `loot_satchel` drops survive decay and save/load.
- **Western High-Noon Duels (`web/openworld/gameplay/westernDuel.js`):**
  - Added 3 challengers (`duel_reyes`, `duel_graves`, `duel_blackthorn`), fair `staredown` AI guard (`duelHold`), early-draw dishonor penalty (`-5` Marshals rep), timed `draw_window` reaction measurement, gold/reputation rewards, and unobstructed `#duel-banner` (`top: 112px`).
- **Readable Frontier Lore Documents & Journal (`web/openworld/gameplay/loreDocuments.js`, `westernHud.js`, `index.html`):**
  - Added 6 grounded frontier documents inspectable via `[E]` in parchment `#lore-modal`, archived permanently in Ledger `[J]` -> Frontier Journal & Lore, and persisted across save/load.
- **Curated Engineering Skills (`.agents/skills/`):**
  - Installed 34 non-generative AI engineering/QA/debugging/modding skills (`1.7 MB`, zero AI-asset-generation tools) including custom `frontier-webgl2-engine/SKILL.md`.
- **Automated Verification Suites:**
  - Added `tests/test_world_qa_validators.py` (`13/13 PASS`) and `tests/run_world_qa_suite.py` (`11/11 PASS` -> `artifacts/qa/world_qa_report.json` + `artifacts/qa/shots/01..11_*.jpg`).
  - Updated `T11` in `tests/test_repair_brief_50pt.py` for deliberate corpse retention & decay.
- **Documentation (`DEVELOPMENT/`):**
  - Authored/updated all 13 canonical audit, architecture, QA, gameplay, lore, controls, provenance, mod matrix, test report, roadmap, and changelog documents.

### Fixed (Real Defects Caught by World QA Validators & 11-Shot Visual Inspection)
- Re-routed `ROAD_PATHS[2]` and `ROAD_PATHS[4]` in `worldConfig.js` cleanly clear of `tempio_diablo`, `bldg_fist_wanted_264_193`, and Corbucci Fort (`0` road-blocker failures).
- Sealed Black Hollow Mine portal gable lintel (`gy + 5.74`, `cz + 0.40`) and shifted `mine_silver` clear of the parked 3D ore minecart (`settlementBuilder.js`).
- Replaced floating mid-air dungeon `lantern` billboards with grounded 3D stone-and-timber fire braziers and mounted flickering flames (`dungeonGenerator.js`).
- Replaced stretched `df_tree_pine` yucca stalk with crisp evergreen `df_tree_oak` pine and branching `tree_pine` oak in forested/riparian biomes, and added `7.5m` Catmull-Rom `stMeta` rail exclusion (`settlementBuilder.js`).
- Marked elevated altar/brazier/torch flames `mounted: true` so grounding validator distinguishes mounted light sources from floating props (`settlementBuilder.js`, `dungeonGenerator.js`).
- Relocated `duel_reyes` onto flat open desert `(12, 86)` clear of the rail embankment and lowered `#duel-banner` to `top: 112px` preventing HUD toast overlap (`westernDuel.js`, `index.html`).
- Fixed `HndWeaponController` duel readiness reset (`cooldown = 0; animState = 'idle'` instead of writing read-only getter `.state`) and QA hide button label `Hide [F9]` -> `Hide [F10]` (`main.js`, `worldQaInspector.js`).

---

## `18753de` — Technical Addendum Baseline (`v-pre-technical-addendum` -> `v-pre-master-dev-prompt`)
- Audio overhaul (`105` OGG SFX, `dog_bark.ogg` eradicated), Ultrakill Whip parry, DRLA clean-room equipment/modpacks, Corruption Omens, Weather Manager, Boss capability rewards, Regional Populator, Obsidian grammar dungeons, Python `tools/wad_udmf_converter.py` (`88/88 PASS`).

## `402a474` — Visual QA & Mod-Fidelity Overhaul Baseline
- Unified Weird West WebGL2 runtime, 50-point repair brief, playtest polish & visual QA audit (`68/68 PASS`).
