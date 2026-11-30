# Changelog — THE FRONTIER (Unified Weird West)

## Full Multi-Mod Visual, Terrain Shader & Cross-Mod Gameplay Overhaul (2026-11-26)

### Added & Replaced (`tools/overhaul_mod_assets.py` -> `699.7 KB`, `385` GPU textures, `0` AI assets)
- **WebGL2 Multi-Biome Terrain Splatting Shader (`web/openworld/engine/renderer.js`):** Replaced untextured vertex-colored terrain in `TERRAIN_FS` with 5-texture `GL_NEAREST` biome ground splatting + tri-planar cliff projection (`desert_dirt`, `prairie_grass`, `mesa_rock`, `swamp_mud`, `badlands_rock` bound on `TEXTURE0..4`), eliminating mushy vertex terrain across the entire continuous frontier.
- **24 Replaced + 12 New Authentic Architectural & Terrain Textures (`web/openworld/assets/tex/`, `86` total):** Replaced procedural ground flats, timber, planks, shingles, railroad ties, hotel sign, trap plates (`di_trap_plate_{expl,poison,slow,spikes}`), furnace, bed, and stump top with crisp pixel-art textures from **Fistful of GZDoom**, **DBP30**, **DFU (`rmb-resource-pack`)**, **BLOOM**, and **Ashes 2063**; added `badlands_rock`, `dfu_dungeon_stone`, `saloon_carpet`, `saloon_floor`, `dbp30_vault_safe`, `dbp30_wanted_wall`, `dbp30_gun_rack`, `dbp30_ammo_cab`, `dbp30_ok_corral`, `dbp30_dentist_sign`, `ashes_warn_sign`, and `bloom_occult_arch`.
- **11 Replaced + 46 New Authentic Sprites (`web/openworld/assets/spr/`, `299` in `spr_manifest.json`):**
  - Replaced misnamed/crude sprites (`cow` -> Survivalism hog, `loot_satchel`, `smoke_puff`, `lantern`, `hex_trap`, `gravestone`, `grave_cross`, `shrine_altar`, `furnace`, `bedroll`, `di_trap_spikes`).
  - Added 3 animated enemy classes (`bloom_reaper`, flying `bloom_cacoyle`, `ashes_raider`) wired into `ENEMY_TYPES`, `ENEMY_ARCHETYPE_MAP`, day/night biome pools, and 2 new Frontier Bounties (`bounty_ashes_raider`, `bounty_bloom_reaper`; `6` total).
  - Added **Beautiful-Doom** (GPLv3) torches & hitscan gunshot VFX (`bd_spark`, `smoke_puff`, `bd_casing` in `main.js`), **Hideous Destructor** tactical gear + bleeding trauma (`bleedRate`, `[H]` `applyBandage()`, HUD bleeding badge in `westernHud.js`), **DRLA 1.1.5** armor/boot sprites + 3 basic assemblies (`drla_elephant_gun` `[PP]`, `drla_shredder_coachgun` `[PT]`, `drla_silenced_revolver` `[TT]`), **Ashes 2063** scavenger gear (`ashes_medkit`, `ashes_scavenger_mail`), **DFU** statues & village banners, and **Fistful** town chickens, rat, bell, TNT box & street NPCs.
- **Interior, Settlement & Dungeon Polish (`settlementBuilder.js`, `dungeonGenerator.js`):** Added `BoxBatchBuilder.addSideSignQuad()` for exact `0..1` UV wall signage so the Saloon Wanted poster, OK Corral marquee, Gunsmith 3-rifle Winchester rack, Sheriff Vault Safe, Ammo Cabinet, and Ashes warning sign render full, crisp, uncropped artwork; upgraded shrines and Obsidian/DOOM Infinite dungeons with DFU stone/statues, BLOOM archways/braziers/tomes, DBP30 safes, and Beautiful-Doom torches.
- **Automated Regression Verification:** **`126 / 126 PASS`** across all 8 Playwright suites (including new `M08_overhaul_cross_mod_integration` test), `0` console/page errors, `385` GPU textures (`0` failed/missing), `repoSizeMB=125`.

## Authentic User-Source Mod Asset Replacement & Interior Ceiling Polish (2026-11-26)

### Removed
- Permanently deleted all 21 AI-generated sprites introduced in commit `41d4cd9` (`eldritch_wendigo*`, `hollow_preacher*`, `star_leviathan*`, `bounty_board`, `saloon_chandelier`, `saloon_bottles`, `saloon_swing_doors`, `street_lamp`, `biomech_repeater`), `tools/process_weird_west_assets.py`, and `/opt/cowboy-work/raw_ai_assets/` per user directive.

### Added / Replaced (100% Real Assets Extracted from User-Provided Sources via `tools/extract_real_mod_assets.py`)
- **BLOOM (`BloomProject` — Monolith *Blood* + DOOM):**
  - 16 animated monster & boss frames (`bloom_beast` = Blood Beast Stalker, `bloom_phantasm` = Hooded Scythe Phantasm, `bloom_gargoyle` = Winged Abyssal Stone Gargoyle, `bloom_tchernobog` = Tchernobog, The Dark God Final Boss).
  - 3 authentic lighting props (`bloom_chandelier` `OILMA0.png`, `bloom_candelabra` `XANDA0.png`, `bloom_street_lamp` `XLP2A0.png`) + `bloom_life_leech` (`LLSPA0.png`) occult relic.
- **A Fistful of GZDoom (`FISTFUL250519.pk3`):**
  - `fist_swing_doors` (`SALDOR1.png` batwing saloon doors), `fist_whiskey_bottle` (`whisA0.png` counter/table bottles), `fist_bottles` back-bar shelf panel inside Roy's Saloon, and a **3D timber-frame Frontier Bounty Board** displaying `fist_wanted` (`WANTED1.png`) on twin posts beneath a shingled rain hood.
- **DBP30: The Magnificent Five (`DBP30.WAD`):**
  - `dbp_saloon_pic` (`MFPANPIC.png` framed painting in Roy's Saloon), `dbp_gun_rack` (`MFGUNS.png` rifle rack in General Store), `dbp_bank_safe` (`MFSAFE.png` steel safe in Sheriff's Jail).
- **DOOMRL Arsenal 1.1.5 (`doomrl_arsenal_1.1.5.pk3`):**
  - `drla_hells_reign` (`HELRA0.png` Tchernobog Boss Trophy Relic) + all 5 real Modpack sprites (`drla_mod_power/bulk/agility/tech/exotic` from `PMOD/BMOD/AMOD/TMOD/SMODA0.png`).
- **Corruption Cards v5.5 (`corruptioncards.pk3`):**
  - 6 authentic Omen Card illustrations (`ccard_01/02/04/05/06/15` from `CARD01..CARD15.png`) wired into `corruptionOmens.js` and rendered in the Quests & Omens Ledger.

### Fixed
- **Enterable Building Interior Ceilings (`settlementBuilder.js`):** Enabled bottom (`ny: 1`) faces on ceiling slabs, doorway lintels, Bounty Board rain hoods, and added exposed dark-timber ceiling rafters across all enterable Saloons, General Stores, Jails, and Hotels — eliminating sky visibility from inside interiors.
- **Bounty Board Modal Header Spacing (`westernHud.js`):** Shortened header title to `"Frontier Bounty Board"` to prevent crowding against the `"Satchel [I]"` tab button.
- **Automated Regression Verification:** `125 / 125 PASS` across all 8 Playwright suites (`325` GPU textures, `0` console errors, `0` missing textures, `0` AI assets, `<= 125 MB` repo budget).

## Master Directive Production Sprint 1 — Architecture, Enterable 3D Interiors, Bounty Board & RDR HUD Overhaul (2026-11-26)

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
