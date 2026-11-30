# Visual & World Geometry Audit Log

**Report Artifact:** `artifacts/qa/world_qa_report.json`  
**Captured Screenshots:** `artifacts/qa/shots/01..11_*.jpg` (1280×720, every single image directly inspected via `read_file`)

---

## 1. Real World & Visual Defects Found and Fixed via Inspection

Running the newly built World QA validators and directly inspecting all 11 rendered screenshots surfaced **8 concrete, real defects** that automated numeric metrics alone would have missed. Every single one was traced to its root cause, fixed cleanly in code, re-captured, and visually re-verified:

| # | Defect Observed | Root Cause | Concrete Fix | Verified Artifact |
|---|---|---|---|---|
| 1 | **`STRUCTURE_BLOCKS_ROAD` at `tempio_diablo` & `bldg_fist_wanted_264_193`** | `ROAD_PATHS[2]` cut diagonally across `tempio_diablo` ruins and clipped the corner of a roadside building at `(264, 193)`. | Re-routed `ROAD_PATHS[2]` east cleanly around both footprints (`[250, 209] -> [278, 195] -> [274, 40]`) in `worldConfig.js`. | `world_qa_report.json` (`totalFails=0`) |
| 2 | **`STRUCTURE_BLOCKS_ROAD` at Corbucci Stronghold (`-290, -14`)** | `ROAD_PATHS[4]` skirted into the northeastern palisade bastion of Corbucci Fort. | Re-routed `ROAD_PATHS[4]` into the open South Gate approach (`[-255, -135] -> [-266, -24] -> [-290, -14]`) in `worldConfig.js`. | `06_corbucci_fort_and_watchtower.jpg` |
| 3 | **Sky sliver under mine portal gable peak + silver ore occluding parked minecart** | `addMineAdit` gable lintel sat slightly below the sloped ridge apex; `mine_silver` spawned right next to the 3D ore-filled minecart. | Raised lintel beam (`gy + 5.74`, `cz + 0.40`) sealing the peak solid and moved `mine_silver_${loc.id}` to `(loc.x + 7.4, loc.z + 5.0)` in `settlementBuilder.js`. | `07_black_hollow_mine_portal.jpg` |
| 4 | **Floating fire / lantern sprites mid-air inside subterranean dungeon rooms** | `dungeonGenerator.js` placed floating `lantern` billboards at `(cx ± 3.6, wy: 2.35, cz ± 3.6)` with no physical pedestal or wall mount. | Built grounded 3D stone-and-timber fire brazier pedestals (`di_stone_wall` / `bank_stone` / `dark_timber`) beneath every sconce and mounted flickering `campfire`/`campfire_f2` flames at `wy: 1.12` (`mounted: true`). | `08_obsidian_dungeon_interior.jpg` |
| 5 | **Weird giant V-shaped stalks towering beside the railroad in Shot #4** | `df_tree_pine.png` was actually a low-res desert yucca stalk stretched to `5.7m` height in `settlementBuilder.js:1465`, whereas `df_tree_oak.png` is the crisp conical evergreen pine and `tree_pine.png` is the branching oak; also added Catmull-Rom `stMeta` `7.5m` rail exclusion in `isBlockedPropSpot`. | Replaced tall `df_tree_pine` placements (`settlementBuilder.js:1404 & 1465`) with `df_tree_oak` (evergreen pine) + `tree_pine` (oak) and enforced `7.5m` curved spline rail clearance. | `04_redrock_mesa_and_wilderness.jpg` |
| 6 | **Combat demo Shot #9 framed awkwardly on a steep slope** | Camera stood downhill looking up into blank slope rather than showcasing live enemy, grounded retained corpse, and loot satchel clearly. | Reframed Shot #9 on level ground at `(0, -56)` in `run_world_qa_suite.py` showing live outlaw, settled slain bandito corpse, and gold `$` loot bag cleanly grounded. | `09_combat_whip_parry_and_corpse.jpg` |
| 7 | **Western Duel Shot #10 occluded by rail embankment & banner overlapping HUD toast** | `duel_reyes` stood at `(22, 62)` right on the railroad crest, and `#duel-banner` sat at `top: 72px` colliding with the top location toast. | Relocated `duel_reyes` to open desert at `(12, 86)` in `westernDuel.js`, moved `#duel-banner` to `top: 112px` in `web/index.html`, and framed Shot #10 at `(12, 97, hour=16.9)`. | `10_sunset_duel_staredown.jpg` |
| 8 | **QA panel hide button mislabeled `Hide [F9]` instead of `Hide [F10]`** | Typo in `worldQaInspector.js` panel header mismatched the actual `F10` toggle keybind. | Updated button label to `Hide [F10]` in `worldQaInspector.js`. | `11_world_qa_mode_overlay.jpg` |

---

## 2. Final Verified 11-Shot Summary

| # | Shot | Telemetry (`DC` / `TRIS` / `stdLuma`) | Validators | Visual Inspection Result |
|---|---|---|---|---|
| 01 | `01_spawn_dustwater_mainstreet.jpg` | `164` / `18,176` / `40.8` | `PASS (0F/0W)` | Clean Main Street sightline, crisp saloon/bank facades, zero HUD overlap |
| 02 | `02_saloon_and_town_buildings.jpg` | `135` / `12,898` / `40.4` | `PASS (0F/0W)` | Grounded boardwalk, recessed 3D hearth furnace, cleanly separated barrels & props |
| 03 | `03_road_and_rail_junction.jpg` | `191` / `22,452` / `36.7` | `PASS (0F/0W)` | Smooth Catmull-Rom track skirts, clean road crossing, no foliage on track |
| 04 | `04_redrock_mesa_and_wilderness.jpg` | `146` / `16,824` / `35.3` | `PASS (0F/0W)` | Crisp evergreen conifer pine beside sweeping rail, clean mesas & desert cacti |
| 05 | `05_river_and_biome_transition.jpg` | `117` / `11,362` / `39.6` | `PASS (0F/0W)` | Animated Rio Rojo water shader, smooth riparian bank transition |
| 06 | `06_corbucci_fort_and_watchtower.jpg` | `122` / `14,834` / `46.3` | `PASS (0F/0W)` | Continuous watchtower posts, clear road into South Gate, zero wall clipping |
| 07 | `07_black_hollow_mine_portal.jpg` | `112` / `13,456` / `40.5` | `PASS (0F/0W)` | Sealed timber-framed adit gable, clear ore-filled 3D minecart, unobstructed walkway |
| 08 | `08_obsidian_dungeon_interior.jpg` | `34` / `2,676` / `18.2` | `PASS (0F/0W)` | Grounded 3D stone-and-timber fire braziers with flickering mounted flames, zero floating sprites |
| 09 | `09_combat_whip_parry_and_corpse.jpg` | `149` / `15,600` / `27.5` | `PASS (0F/0W)` | Live outlaw, grounded retained slain bandito corpse, gold `$` loot bag |
| 10 | `10_sunset_duel_staredown.jpg` | `159` / `19,486` / `28.6` | `PASS (0F/0W)` | Golden-hour open-desert staredown, unobstructed duel banner cleanly below HUD |
| 11 | `11_world_qa_mode_overlay.jpg` | `144` / `14,722` / `44.0` | `PASS (0F/0W)` | Dev-only QA panel (`Hide [F10]`), green `QA:PASS (6P/0W/0F)` badge, 3D wireframes & violet corpse callout |
