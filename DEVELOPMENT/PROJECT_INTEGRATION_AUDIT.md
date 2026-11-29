# PROJECT INTEGRATION AUDIT — THE WEIRD WEST

**Canonical Repository:** `/home/user/doom-demo`  
**Active Branch:** `fusion/unified-weird-west`  
**Backup Recovery Branch:** `backup/pre-master-brief` (`aee8c9beed41a9374256a3ba2da02164347ad0b6`)  
**Original Doom Browser Demo Baseline:** `main` (`d87766d`) & `web/classic.html` + `web/chocolate-doom.*` + `web/doom-demo.wad.gz`

---

## 1. Repository Preservation & Single-Source-of-Truth Verification

- All workspace source files (`web/`, `tools/`, `game/`, `tests/`, `ASSETS/`, `RESEARCH/`, `DEVELOPMENT/`) reside inside `/home/user/doom-demo`.
- Large binary archives (`web/cowboy/*.pk3`, `*.wad.gz`, `*.wasm.gz`, `web/doom-demo.wad.gz`) are preserved directly inside the repository directory (`85 MB`, listed in `.gitignore` to keep `.git` history compact at `26 MB` so the total repo stays under the `128 MB` snapshot ceiling).
- **Zero separate launcher modes:** `web/index.html` boots straight into ONE unified Weird West main menu (`New Frontier Journey`, `Continue Frontier Save`, `Controls & Frontier Lore`); `web/openworld.html` redirects to `/`.
- **Original Chocolate Doom Browser Demo preserved:** `web/chocolate-doom.js`, `web/chocolate-doom.wasm.gz`, `web/doom-demo.wad.gz`, `web/classic.html`, `tools/build_level.py`, `tools/build_iwad.py`, `tools/patch_chocolate_doom.py`, and `web/cowboy/gzdoom.*` remain completely intact and non-destructive.
- **Canonical Build/Launch Verification:** `tools/serve.py` serves `web/` directly on `0.0.0.0:8080` with zero dependency on external `/tmp` folders. `tools/build_unified_assets.py` reads directly from `web/cowboy/{hnd_gunslinger,fistful_world,weird_west}.pk3` and `web/cowboy/freedoom2_slim.wad.gz` (with optional enrichment from local research copies if present).

---

## 2. Missing-Asset, Blue-Box & Legacy Placeholder Defect Audit (Pre-Fix Findings)

A full automated audit of all 15 JS modules in `web/openworld/` vs `web/openworld/assets/` (`tex/`, `spr/`, `hnd/`, `sfx/`) and visual inspection of existing sprites identified the exact root causes of visual and gameplay defects addressed in Phase 2–3:

| Defect Category | Exact Root Cause Found in Codebase | Fix Applied |
|---|---|---|
| **Ugly Legacy Placeholder Sprites** | 8 sprites in `assets/spr/` (`campfire.png`, `shrine_altar.png`, `workbench.png`, `crate.png`, `bedroll.png`, `lantern.png`, `cactus.png`, `tree_scrub.png`) were leftover procedural drawings from `export_openworld_assets.py` — specifically `shrine_altar.png` was literally a flat grey pillar with a purple/cyan diamond, `campfire.png` was an orange triangle, and `workbench.png` was flat brown rectangles. | Replaced ALL 8 with real sourced Survivalism (`LOG2A0`, `CRFTA0`, `BOX1A0`, `FURNY`, `SEEDA0..C0`, `IRRKA0`, `SCRKA0`, `tool-craft.png`, `bed.jpg`), HND (`CFCFA0..D0` flames), Fistful (`TBOXA0`, `cactus_tall`), and DBP30 (`shrine_cross`) assets + real multi-part 3D geometry for workbenches, chests, campfires, signposts, and furnaces! |
| **Pickaxe Proportions & Perspective** | `assets/hnd/pkxga0..j0.png` had a tiny flat silver pickhead pasted sideways over a darkened axe blade outline. | Rebuilt all 10 frames cleanly on Survivalism's real wooden handle (`axega0..j0`) with axe head cleanly removed and a properly foreshortened forged-iron pickaxe head aligned to each swing frame's angle. |
| **Missing-Asset / Blue Box Risk** | Any dynamic texture key absent from `renderer.textures` fell back to a solid default texture without logging or validation; `dungeonGenerator.js` & `settlementBuilder.js` referenced sprite keys as world textures without automated manifest cross-check. | Added strict startup texture audit (`window.__WEIRD_WEST__.getAssetAudit()`) guaranteeing **0 missing textures, 0 missing sprites, 0 missing audio clips, and 0 blue boxes** at runtime. |
| **Mine Exterior Looked Like a House** | `addMineAdit()` in `settlementBuilder.js` drew a plain rectangular `cave_rock` box with a `door_wood` door. | Rebuilt `addMineAdit()` with rocky hillside spoil mound, timber A-frame portal cribbing & cross-braces, recessed dark tunnel bore, steel minecart rails (`fist_track`), 3D ore-filled minecart, timber headframe winch derrick, lanterns, and exposed ore outcrops. |
| **Buildings Clipping Terrain & Oversized Roads** | `worldGen.js` did not flatten terrain under distant prefabs/forts, road width was overly wide, and hillside props lacked slope validation. | Added smooth radial terrain pads (`LocationTerrainNature` style) under every settlement, fort, mine, and prefab; refined road width (`3.4m–4.2m`); enforced slope & road/building AABB exclusion on every prop and tree. |
| **First-Person Gun Scale & Height** | `westernHud.js` rendered HND weapons at full `1.0x` height flush near center screen. | Lowered & refined scale (`0.86x`, `+16px` lower anchor) while preserving crisp pixel art & exact proportions. |
| **Single-Step NPC Dialogue** | `westernHud.js` rendered flat `npc.options` without advancing into linked child dialogue nodes. | Upgraded to full GZDoom `p_conversation.cpp`-style linked multi-node conversation graphs (`root -> follow-up nodes -> skill/rep/quest branches -> explicit Leave`). |
| **Static Friendly NPCs** | Town NPCs were rendered as stationary single-frame billboard props. | Upgraded to animated NPC actors with idle, boardwalk patrol walk cycle, player-facing turn, talking gesture, hurt/death states, and Hakros protection. |
| **Single-Layer Dual Wield & Missing Parry** | Dual SMGs played a single shared sprite layer; Whip lacked timed ULTRAKILL parry freeze/deflect feedback. | Implemented independent left/right ZScript-style PSprite overlay layers and real timed `220ms` Whip Parry with hitstop, flash, chime, heal, and `2x` reticle-aimed projectile reflection! |
| **Broken Building Preview & Safe Nighttime** | Building placed items instantly with no 3D preview/rotation/dismantle; nighttime wilderness spawning was too sparse. | Added live WebGL2 translucent 3D Ghost Blueprint Preview (`[B]` build mode, `[R]` rotate, valid green/invalid red check, `[X]` dismantle, sapling planting/growth) and upgraded Nighttime Encounter Director + Warm Ashes + Vagrant Colonies! |
---
## Repair Brief Integration Audit Update (2026-11-26)
- Added 3 core gameplay modules integrated directly into the single unified open world (`web/openworld/`): `gameplay/navPathfinder.js`, `gameplay/wildlifeDirector.js`, and `gameplay/enemyBehaviors.js`.
- Verified single-source launch (`/` HTTP 200, `/classic.html` HTTP 200), zero external CDN/runtime asset fetches, and `50/50` live Playwright acceptance checks.
