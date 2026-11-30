# Visual Inspection Fixes Report (Issues 1–6)

**Branch:** `fusion/unified-weird-west` | **Date:** 2026-11-26  
**AFTER Screenshots:** `DEVELOPMENT/TECH_ADDENDUM_AFTER/01..07_*.jpg` (all visually inspected via `read_file`)  
**Verification:** `TA03`–`TA09` PASS, `A01`–`A07` PASS, `T01`–`T50` PASS

## Issue 1 — Western Buildings, Roofs & False-Front Protrusions (`world/settlementBuilder.js`)
- **Defect Identified:** Pitched gable roofs previously overlapped with elevated Western false-front parapets, causing protruding rafters, mismatched gable textures, and cramped upper signage.
- **Fix Applied:** Rebuilt `addPitchedRoof()` and `addWesternBuilding()` with **strict mutual exclusivity** between true pitched-roof structures and classic flat/false-front storefronts:
  - False-front buildings cap cleanly with dark timber cornice molding, flush corner pilasters, recessed framed signage mounted directly on the upper parapet fascia, and sloped front porch awnings with soffits.
  - Pitched-roof cabins/barns use wall-matched triangular gable ends and overhanging dark shingle eaves without false-front overlap.
- **Visual Verification (`01_buildings_roofs_signs_after.jpg`, `02_town_workbench_furnace_barrel_after.jpg`):** Dustwater Crossing storefronts, General Store porch sign, and pitched roofs render crisply with zero z-fighting or intersecting rafters.

## Issue 2 — Town Crafting Stations & Barrel Spacing (`world/settlementBuilder.js`)
- **Defect Identified:** The legacy smelting furnace was a solid textured block without a recessed fire cavity, and an oak supply barrel sat too close to the workbench/porch edge.
- **Fix Applied:**
  - Rewrote `addRealFurnace()` as a **3D recessed masonry hearth** with thick stone side piers, arched hearth lintel, stepped brick chimney flue, dark ash bed, and an emissive glowing flame core seated cleanly inside the firebox.
  - Upgraded `addRealWorkbench()` with cantilevered hardwood tabletop, heavy braced legs, lower tool shelf, and iron vise detail.
  - Shifted the General Store `oak_barrel` to `x + 11.4, z - 2.6` (seated squarely on the front porch clear of the furnace & walkway).
- **Visual Verification (`02_town_workbench_furnace_barrel_after.jpg`):** Recessed 3D hearth flame, masonry chimney, clean porch sign, and separated oak barrel verified pixel-by-pixel.

## Issue 3 — Watchtower Truss & Structural Alignment (`world/settlementBuilder.js`)
- **Defect Identified:** Earlier watchtower braces extended slightly past outer vertical posts and used segmented corner columns.
- **Fix Applied:** Rebuilt `addRealWatchtower()` with grounded stone footings, **4 continuous full-height vertical corner posts** (`±1.76m`) from ground to roof eave, horizontal mid-girts, **2-tier recessed non-overhanging X-bracing**, rungged timber access ladder aligned to the platform opening, flush lookout parapet, and hipped shingle roof.
- **Visual Verification (`03_watchtower_clean_trusses_after.jpg`):** Unobstructed view of Corbucci Stronghold's rebuilt watchtower confirms continuous corner posts, grounded footings, flush ladder, and zero protruding beams.

## Issue 4 — Desert & Prairie Biome Flora Separation & Scale Harmonization (`world/settlementBuilder.js`)
- **Defect Identified:** Pine/oak trees leaked into arid prairie/desert transitions, while desert cacti and deadwood appeared undersized next to rocks.
- **Fix Applied:**
  - Separated `biome.id === 'prairie'` strictly from dense pine/oak timberlands (limiting prairie to golden scrub, wildflowers, and lone wind-bent deadwood).
  - Re-proportioned desert/badlands flora to authentic Western scale: tall saguaro cacti (`2.45–3.30m`), gnarled desert deadwood (`3.10–4.20m`), and grounded desert boulders (`1.16–1.42m`).
- **Visual Verification (`04_desert_prairie_flora_scale_after.jpg`):** Redrock/Badlands vista shows zero misplaced pine trees, well-proportioned cacti & deadwood, soaring hawks, and a procedural wooden signpost trail clue.

## Issue 5 — Mine / Fortress Entrances & Aspect-Matched Enemy Sprites (`world/settlementBuilder.js`, `gameplay/doomInfiniteDirector.js`)
- **Defect Identified:** Guards spawned directly inside the mine portal threshold, and several enemy billboards used uniform width/height boxes that distorted wide or tall PNG sprites.
- **Fix Applied:**
  - Upgraded `addMineAdit()` with heavy fortified masonry bastions, wall-mounted flaming sconces flanking a deep dark tunnel portal, timber rail tracks exiting onto the apron, an east-spur minecart clear of the walkway, and silver/iron ore outcrops.
  - Offset flanking dungeon guards cleanly to `loc.x ± 8.2, loc.z + 11.5/+12.2`.
  - Audited all 25 enemy sprite sheets (`/tmp/audit_enemies_sheet.png`) and calibrated all **22 `ENEMY_TYPES` `w`/`h` dimensions** in `gameplay/doomInfiniteDirector.js` to match their true PNG aspect ratios + real-world silhouette heights.
- **Visual Verification (`05_fortress_mine_entrance_guards_after.jpg`, `07_obsidian_grammar_dungeon_after.jpg`):** Mine bastion, lit sconces, east-spur cart, offset guards, and natural-proportioned dungeon skeletons/cultists confirmed crisp and unstretched.

## Issue 6 — Revolver-Only Starter Arsenal & Dedicated Quick-Melee Whip (`gameplay/hndWeapons.js`, `gameplay/unifiedInventory.js`, `ui/westernHud.js`, `main.js`)
- **Defect Identified:** New Game previously unlocked all firearms immediately and placed the Bullwhip in Slot 1 (`Digit1`), forcing a weapon switch to parry.
- **Fix Applied:**
  - New Game now starts with **ONLY `wep_revolver` (`Thunderhawk .45`)** as the owned firearm (plus starter Woodsman's Axe, Prospector's Pickaxe, and `.45` ammunition). Unowned weapons are strictly blocked on hotkeys, mouse wheel, and hotbar display until earned via bosses, POI caches, or barter.
  - Removed the Bullwhip from `UNIFIED_WEAPONS` entirely and bound it to a **dedicated zero-ammo Quick-Melee & ULTRAKILL Timed Parry** (`[F]` / `[RMB]`) that renders as an independent left-hand overlay (`getWhipOverlayDrawInfo()`) over ANY equipped firearm, with a strict `220ms` parry window, `75ms` hit-stop, `2.6×` projectile deflection, `1.9s` melee stagger (`1.75×` counter-damage), and strict rejection of `unblockable`/AoE attacks.
- **Visual Verification (`06_whip_overlay_and_owned_hotbar_after.jpg`, `07_obsidian_grammar_dungeon_after.jpg`):** Owned-only hotbar displays `[1 Revolver] [7 Axe] [8 Pick] [F Whip]` at New Game, expands dynamically to `[1 Revolver] [3 Coach] [7 Axe] [8 Pick] [F Whip]` upon defeating Black Hand Burt, and renders the bullwhip cracking diagonally over the equipped revolver.
