# TEST RESULTS — THE WEIRD WEST

**Run Date:** 2026-11-26 | **Branch:** `fusion/unified-weird-west`  
**Runtime:** Live HTTP `http://127.0.0.1:8080/` (`HTTP 200`), Headless Chromium Playwright WebGL2  
**Repository Size:** `125 MB` (`127,740 KB` — PASS `<= 125 MB` budget)  
**Console / Page Errors:** `0` across all 8 suites | **Missing / Failed Assets:** `0` (`309` GPU textures loaded)

## Automated Playwright Suite Summary (**125 / 125 PASS**)
| # | Test Suite | Result | Key Verifications |
|---|---|---|---|
| 1 | `tests/test_master_directive_weird_west.py` | **7 / 7 PASS** | 21 new Weird West & Cosmic Horror sprites loaded (`0` pink fringe, `0` failed loads); walkable 3D Saloon interior + floor step-up; interactive Bounty Board accept -> spawn -> kill -> claim loop; `eldritch_wendigo`, `hollow_preacher`, `star_leviathan` (`460 HP`, `4.4m`, boss) + Void-Spine Repeater unlock; braced mine headframe + instant `9`-chunk teleport ring; RDR HUD zero-overlap at `1024×768`, `1280×720`, `1920×1080`; revolver-only starter invariant |
| 2 | `tests/test_exec001_poi_grounding.py` | **6 / 6 PASS** | POI grounding, Hermite pad flattening, biome weight unity (`1.000`), zero sprites inside colliders |
| 3 | `tests/test_world_qa_validators.py` | **13 / 13 PASS** | World QA Mode validators, failure-injection checks, Western duel, lore modal, zero console errors |
| 4 | `tests/run_world_qa_suite.py` | **11 / 11 PASS** | 11-zone full-world screenshot & validator audit (`totalFails=0`, `blank=0`, `consoleErr=0`, `pageErr=0`) |
| 5 | `tests/test_technical_addendum_20pt.py` | **20 / 20 PASS** | Equipment/modpacks, corruption omens, weapon audio registry, save/load persistence, HUD checks |
| 6 | `tests/test_visual_qa_audit.py` | **7 / 7 PASS** | Catacomb 3D traps, Limbo Altar, multi-res zero scroll / zero overlap |
| 7 | `tests/test_playtest_polish_di.py` | **11 / 11 PASS** | HUD readability (`minFont >= 11px`), weapon lighting, DOOM Infinite multi-floor descent, skull key ambush, switches |
| 8 | `tests/test_repair_brief_50pt.py` | **50 / 50 PASS** | All 50 repair invariants including A* pathfinding, wall-blocked LOS, wildlife, combat archetypes, Chocolate Doom WASM (`HTTP 200`), and repo size (`125 MB`) |

## Visual QA Proof Artifact
- Multi-panel in-game Playwright verification sheet saved and inspected: `artifacts/qa/master_directive_qa_sheet.jpg` (gitignored to keep repo `<= 125 MB`), verifying Dustwater Main Street + streetlamps + RDR HUD, walkable Saloon interior (bar, stools, back-bar bottles, chandelier, 3D piano), Bounty Board modal, Cosmic Horror trio + Star Leviathan boss, braced Black Hollow Mine headframe, and `1024×768` HUD layout.
