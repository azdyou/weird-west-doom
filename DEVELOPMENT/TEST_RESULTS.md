# TEST RESULTS — THE WEIRD WEST

**Run Date:** 2026-11-26 | **Branch:** `fusion/unified-weird-west`  
**Runtime:** Live HTTP `http://127.0.0.1:8080/` (`HTTP 200`), Headless Chromium Playwright WebGL2  
**Repository Size:** `125 MB` (`<= 128,000 KB` — PASS `<= 125 MB` budget)  
**Console / Page Errors:** `0` across all 8 suites | **Missing / Failed Assets:** `0` (`325` GPU textures loaded; `0` AI-generated assets)

## Automated Playwright Suite Summary (**125 / 125 PASS**)
| # | Test Suite | Result | Key Verifications |
|---|---|---|---|
| 1 | `tests/test_master_directive_weird_west.py` | **7 / 7 PASS** | All 34 authentic mod sprites (`BLOOM`, `Fistful`, `DOOMRL Arsenal 1.1.5`, `Corruption Cards v5.5`) + 3 `DBP30` interior wall textures loaded (`0` failed loads, `0` leftover AI assets); walkable 3D Saloon interior with solid timber ceiling + rafters + floor step-up; interactive 3D timber Bounty Board accept -> spawn -> kill -> claim loop; `bloom_beast`, `bloom_phantasm`, `bloom_gargoyle`, `bloom_tchernobog` (`460 HP`, boss) + DRLA Hell's Reign Relic unlock; braced mine headframe + instant `9`-chunk teleport ring; RDR HUD zero-overlap at `1024×768`, `1280×720`, `1920×1080`; revolver-only starter invariant |
| 2 | `tests/test_exec001_poi_grounding.py` | **6 / 6 PASS** | POI grounding, Hermite pad flattening, biome weight unity (`1.000`), zero sprites inside colliders |
| 3 | `tests/test_world_qa_validators.py` | **13 / 13 PASS** | World QA Mode validators, failure-injection checks, Western duel, lore modal, zero console errors |
| 4 | `tests/run_world_qa_suite.py` | **11 / 11 PASS** | 11-zone full-world screenshot & validator audit (`totalFails=0`, `blank=0`, `consoleErr=0`, `pageErr=0`) |
| 5 | `tests/test_technical_addendum_20pt.py` | **20 / 20 PASS** | Equipment/modpacks, corruption omens, weapon audio registry, save/load persistence, HUD checks |
| 6 | `tests/test_visual_qa_audit.py` | **7 / 7 PASS** | Catacomb 3D traps, Limbo Altar, multi-res zero scroll / zero overlap |
| 7 | `tests/test_playtest_polish_di.py` | **11 / 11 PASS** | HUD readability (`minFont >= 11px`), weapon lighting, DOOM Infinite multi-floor descent, skull key ambush, switches |
| 8 | `tests/test_repair_brief_50pt.py` | **50 / 50 PASS** | All 50 repair invariants including A* pathfinding, wall-blocked LOS, wildlife, combat archetypes, Chocolate Doom WASM (`HTTP 200`), and repo size (`125 MB`) |

## Visual QA Proof Artifact
- Multi-panel live Playwright contact sheet verified and saved: `/opt/cowboy-work/master_directive_qa_sheet.jpg` (copied to gitignored `artifacts/qa/master_directive_qa_sheet.jpg` for presentation), confirming Dustwater's 3D timber Bounty Board (`Fistful` `WANTED1.png`) & `BLOOM` cast-iron street lamps, walkable Roy's Saloon interior (`Fistful` batwing doors, `Fistful` back-bar bottles, `BLOOM` brass chandelier & candelabra, solid raftered timber ceiling), Frontier Bounty Board UI (`BLOOM` portraits), all 4 `BLOOM` horrors (`BloodBeast`, `Phantasm`, `Gargoyle`, `Tchernobog`), braced mine headframe, and `1024×768` HUD zero-overlap.
