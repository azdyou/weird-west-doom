# IMPLEMENTATION ROADMAP — UNIFIED WEIRD WEST V2

Execution order strictly following Section 17 of the Master Implementation Brief:

## Phase 1 — Preserve & Audit (COMPLETED)
- [x] Create recovery branch `backup/pre-master-brief` @ `aee8c9b`.
- [x] Verify canonical repository paths (`web/cowboy/`, `web/chocolate-doom.*`, `web/openworld/`).
- [x] Deep-inspect HND ZScript, Fistful, DBP30, Survivalism, ULTRAKILL Demo, DFU-LocationLoader, World of Daggerfall, GIS Construction Set, Beautiful Cities/Villages, Luanti mapgen, DOOMablo, Hakros Enemy Cleaner, ZScript PSprite Overlays, and GZDoom `p_conversation.cpp`.
- [x] Write `MASTER_ASSET_REGISTRY.md`, `PROJECT_INTEGRATION_AUDIT.md`, `MOD_COMPATIBILITY_REPORT.md`, `TECHNICAL_REFERENCE_REGISTER.md`, and `IMPLEMENTATION_ROADMAP.md`.

## Phase 2 — Real Sourced Asset Rebuild & Missing-Asset Elimination
- [ ] Upgrade `tools/build_unified_assets.py` to replace ALL 8 ugly procedural placeholders (`campfire`, `shrine_altar`, `workbench`, `crate`, `bedroll`, `lantern`, `cactus`, `tree_scrub`) with real Survivalism / HND / Fistful / DBP30 assets.
- [ ] Cleanly rebuild Prospector Pickaxe (`pkxga0..j0.png`) with foreshortened forged-iron pick head aligned to every swing frame on Survivalism's wooden handle.
- [ ] Extract real Survivalism Saplings (`sapling_1..3`), Mine Ore Boulders (`IRRKA0`/`SCRKA0`), Construction Textures (`surv_craft`, `surv_furnace`, `surv_woodbox`, `surv_stonebox`, `surv_bed`), Fistful Ambient Foley (`amb_wind`, `amb_drip`, `amb_bird`, `amb_bell`, `amb_water`, `amb_horse`, `amb_fire`), Survivalism Nature Foley (`amb_nature_day`, `amb_nature_night`, `amb_swamp`), and human-composed `gify` regional/night/combat/boss OGG tracks (`assets/music/`).
- [ ] Run runtime texture/sprite/audio audit ensuring **0 missing assets & 0 blue boxes**.

## Phase 3 — Core Defect Fixes (Geometry, Weapons, Parry, Slide, NPCs, Dialogue, Corpses, Mine)
- [ ] Smooth terrain pads under all settlements/forts/mines/prefabs, refine road widths, enforce strict slope + road + structure clearance for every sprite/prop.
- [ ] Lower & slightly shrink first-person weapon viewmodel (`0.86x`, `+16px` lower) while preserving crisp pixel art proportions.
- [ ] Implement independent Left/Right ZScript PSprite overlay layers for Dual Bandito SMGs & Mask of Basilissa.
- [ ] Repair HND Whip alternating lash + implement ULTRAKILL timed Parry (`220ms` window, hitstop, flash, chime, heal, `2x` reticle-aimed projectile deflection, melee stagger) + ULTRAKILL momentum Slide (slope boost & slide-jump).
- [ ] Upgrade Friendly NPCs to multi-frame animated actors (`idle`, `walk`, `turn`, `talk`, `hurt`, `death`) and upgrade `NPC_DIALOGUES` to linked multi-node conversation graphs (`p_conversation.cpp` style).
- [ ] Implement Hakros Enemy Cleaner (staggered 30–60s visibility/distance checks, 3 grace retries, protects named/quest/unlooted bodies).
- [ ] Rebuild surface Mine exteriors (`Black Hollow Mine`, `Chaco Canyon`, procedural mines) with hillside spoil mound, timber A-frame portal, rails, 3D ore minecart, winch headframe, and lanterns.

## Phase 4 & 5 — World Generation, Daggerfall Prefabs, Dungeons, Survivalism Construction & DOOM Infinite Loot
- [ ] Implement deterministic seeded 7-pass world-gen pipeline (`setWorldSeed(seed)`), eroded terrain & 7 distinct visual biomes.
- [ ] Create `world/locationPrefabs.js` (`DFU-LocationLoader` + GIS exclusion + Witcher 3 POIs + Normal/Rare/Legendary tiers + organic Beautiful Cities/Villages outskirts & harvestable crops).
- [ ] Expand `world/dungeonGenerator.js` to **6 distinct room-hub + connecting-corridor dungeon archetypes** (`mine_tunnel`, `natural_cave`, `occult_crypt`, `ancient_ruins`, `fort_basement`, `supernatural_sanctum`).
- [ ] Implement full Survivalism **3D Ghost Blueprint Construction Mode** (`[B]` toggle, `[R]` rotate, valid/invalid terrain/road/overlap validation, `[LMB]` place multi-part 3D campfire/cabin/workbench/furnace/stash/barricade/watchtower/lantern, `[X]` dismantle, **Sapling planting & multi-stage tree regrowth**, full save/reload persistence).
- [ ] Implement Nighttime Danger Encounter Director (5-minute nighttime wilderness test!), Warm Ashes traveling merchants/patrols, Survivalism Vagrant Colonies, and DOOM Infinite / DOOMablo 6-tier weighted loot/affix/rarity tables!

## Phase 6 — Music & Environmental Audio Director
- [ ] Create `engine/musicDirector.js` orchestrating regional day/night/mountain/settlement/combat/boss music + intentional atmospheric silence + dynamic biome/weather/underground Foley layers.

## Phase 7 — Comprehensive Multi-Seed & Gameplay Proof Verification
- [ ] Run automated multi-seed world-generation validator across 10 seeds checking zero duplicate locations, zero road-through-building intersections, zero overlapping structures, zero invalid entrances, zero missing assets, and 6 distinct dungeon archetypes.
- [ ] Run end-to-end headless Chromium verification (`tests/test_master_weird_west.py`) verifying ALL 24 acceptance criteria (including 5-minute nighttime wilderness encounter test, whip parry, dual-wield timing, multi-node dialogue, animated NPCs, Hakros corpse cleanup, 3D blueprint building + dismantle + sapling planting, music/ambience transitions, Normal/Rare/Legendary locations, DOOM Infinite loot, save/reload persistence, 0 console/page/404 errors) and visually inspect every proof screenshot!
---
## Execution Status (2026-11-26)
- **Phase 1 (Preserve & Audit):** COMPLETED (`backup/pre-repair-brief` + `v-pre-repair-brief` at `a924f0d`; all 6 `DEVELOPMENT/` docs updated).
- **Phase 2 (Repair Playtest Defects, Sections 3–7):** COMPLETED (all 11 playtest bugs fixed & visually verified).
- **Phases 3–4 (Living Wildlife, 12 Combat Archetypes, DOOM Infinite, Full HND/Survivalism Integration):** COMPLETED.
- **Phase 5 (Macro Biomes, 18 Procedural POI Categories, 17-Category Room-Graph Dungeons):** COMPLETED (10-seed + 3-seed visual map verified).
- **Phase 6 (Audio & Visually Interactive Retro HUD/Inventory/Dialogue/Map):** COMPLETED.
- **Phase 7 (50-Point Live Verification):** COMPLETED — `50/50 PASSED` (`DEVELOPMENT/MASTER_REPAIR_BRIEF_FINAL_REPORT.md`).
