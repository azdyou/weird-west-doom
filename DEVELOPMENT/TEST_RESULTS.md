# TEST RESULTS — THE WEIRD WEST

**Run Date:** 2026-11-26 | **Branch:** `fusion/unified-weird-west`  
**Runtime:** Live HTTP `http://127.0.0.1:8080/` (`HTTP 200`), Headless Chromium Playwright WebGL2  
**Repository Size:** `125 MB` (`127,760 KB <= 128,000 KB` — PASS `<= 125 MB` budget)  
**Console / Page Errors:** `0` across all 8 suites | **Missing / Failed Assets:** `0` (`385` GPU textures loaded; `0` AI-generated assets)

## Automated Playwright Suite Summary (**126 / 126 PASS**)
| # | Test Suite | Result | Key Verifications |
|---|---|---|---|
| 1 | `tests/test_master_directive_weird_west.py` | **8 / 8 PASS** | All **385 GPU textures** (`299` sprites + `86` textures across 10+ authentic mod sources: `BLOOM`, `Fistful`, `DBP30`, `Ashes 2063`, `Beautiful-Doom`, `Hideous Destructor`, `DRLA 1.1.5`, `DFU`, `Corruption Cards v5.5`, `Survivalism`, `HND`, `DOOM Infinite`, `Realm667`; `0` failed loads, `0` missing, `0` AI assets); walkable 3D Saloon/Jail/Hotel/General Store interiors (`addSignQuad`/`addSideSignQuad` `0..1` UVs); 6 Frontier Bounties accept -> spawn -> kill -> claim loop; `M08_overhaul_cross_mod_integration` (Hideous Destructor bleeding + `[H]` bandage + HUD badge, DRLA `[PP]`/`[PT]`/`[TT]` assemblies, new `bloom_reaper`/`bloom_cacoyle`/`ashes_raider` roster); braced mine headframe + `9`-chunk teleport ring; RDR HUD zero-overlap at `1024×768`, `1280×720`, `1920×1080`; revolver-only starter |
| 2 | `tests/test_exec001_poi_grounding.py` | **6 / 6 PASS** | POI grounding, Hermite pad flattening (`maxSpan=0m`), biome weight unity (`1.000`), zero sprites inside colliders |
| 3 | `tests/test_world_qa_validators.py` | **13 / 13 PASS** | World QA Mode validators, failure-injection checks, Western duel, lore modal, zero console errors |
| 4 | `tests/run_world_qa_suite.py` | **11 / 11 PASS** | 11-zone full-world screenshot & validator audit (`totalFails=0`, `blank=0`, `consoleErr=0`, `pageErr=0`) |
| 5 | `tests/test_technical_addendum_20pt.py` | **20 / 20 PASS** | Equipment/modpacks, corruption omens, weapon audio registry, save/load persistence, HUD checks |
| 6 | `tests/test_visual_qa_audit.py` | **7 / 7 PASS** | Catacomb 3D traps, Limbo Altar, multi-res zero scroll / zero overlap |
| 7 | `tests/test_playtest_polish_di.py` | **11 / 11 PASS** | HUD readability (`minFont >= 11px`), weapon lighting, DOOM Infinite multi-floor descent, skull key ambush, switches |
| 8 | `tests/test_repair_brief_50pt.py` | **50 / 50 PASS** | All 50 repair invariants including A* pathfinding, wall-blocked LOS, wildlife, combat archetypes, Chocolate Doom WASM (`HTTP 200`), and repo size (`125 MB`) |

## Visual QA Proof Artifacts
- **Full Multi-Mod Overhaul 6-Panel Showcase:** `artifacts/qa/overhaul_visual_showcase.jpg` (and `/opt/cowboy-work/overhaul_visual_showcase.jpg`) — visually inspected and verified: (1) Dustwater Main St with 5-texture `GL_NEAREST` biome terrain splatting, Fistful clapboard/chickens, Beautiful-Doom torch & DBP30 signs; (2) Enterable Saloon interior with crimson carpet, uncropped `WANTED DEAD OR ALIVE $1000` poster, back-bar bottles, doctor bag & BLOOM chandelier; (3) OK Corral `0..1` UV marquee, Survivalism hog & horses; (4) Gunsmith interior with 3-rifle DBP30 Winchester rack, DRLA Green Combat Armor & Steel Boots, Hideous Destructor .776 ammo & BLOOM candelabra; (5) New authentic enemies (`bloom_reaper`, flying `bloom_cacoyle`, `ashes_raider`) + active red `BLEEDING — [H] Bandage (4)` HUD badge; (6) Obsidian/DOOM Infinite dungeon with DFU stone masonry, skull frieze, BLOOM gargoyle braziers & gothic corridor.
- **Master Directive Contact Sheet:** `/opt/cowboy-work/master_directive_qa_sheet.jpg` (`artifacts/qa/master_directive_qa_sheet.jpg`).
