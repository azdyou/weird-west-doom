# THE WEIRD WEST — Development Mod Log (`DEVELOPMENT/MODLOG.md`)

## 2026-11-26 — Seamless Open-World & 360° Visual Horizon Overhaul (v3)

### Summary
Eliminated the disconnected boxed maps and the giant `MFROCK1` perimeter/arch "big box building", replacing them with **one massive `5,600 × 5,600` contiguous open-world frontier (`WW01`, `web/cowboy/weird_west.pk3`, 5.63 MB)** with 360° unobstructed Monument Valley sky horizons, native GZDoom `Sector_Set3dFloor` freestanding roofs/verandahs/mine caverns, and zero loading screens between core biomes.

### Major Changes
- **Diagnosed & Eliminated "Big Box Building":** Audited 116 textures (`/tmp/rock_tex_audit.png`), confirmed `MFROCK1` is a flat adobe/plaster wall with beam slots (not canyon rock), and replaced solid full-height box borders with true 360° `F_SKY1`-to-`F_SKY1` open sky horizon skirts + ground-anchored split-rail fences (`MFFENCE`, `dontpegbottom = true`).
- **Natural Frontier Textures (`tools/generate_retro_assets.py`, `tools/build_weird_west.py`):** Added 3 seamless `128×128` 8-char textures packed in `textures/ww/`: `WW_MESA1` (stratified Monument Valley terracotta sandstone), `WW_CAVE1` (charcoal-granite cavern rock with ore flecks), and `WW_TIMBR` (weathered frontier log palisade).
- **Unified Seamless `WW01` Open World (`game/maps/build_weird_west_maps.py`):** Implemented `SeamlessUDMFBuilder` with automatic maximal-rectangle sector merging (`317` sectors across `5,600 × 5,600`) and 11 native GZDoom `Sector_Set3dFloor` (special `160`) roof/cavern control sectors (`tags 10..20`), uniting **Dustwater Crossing**, **Redbone Canyon & Pine Ridge**, **Black Hollow Mountain Mine & Electric-Blue Occult Rift**, **Subterranean Mine Drainage Tunnel**, and **Weeping Cross Cemetery & Gothic Bell-Tower Church** in one continuously visible, seamlessly walkable world.
- **Real-Time Seamless Region Detection & Safe Town Hub (`game/zscript/ww_ui_handler.zs`, `ww_structures_props.zs`):** Added live `(x, y)` seamless biome detection updating the top-left HUD, auto-marking `[DISCOVERED]` journal flags (`+25 XP`), popping seamless region banners with zero loading screens, fixing `WW_HerbBush` sprite (`DFFA X`), and adding invisible `blockmonsters` + `blocksound` Dustwater Town perimeter protection.
- **Full Live Browser & Regression QA (`tests/test_weird_west_rebuild.py`):** Verified **26/26 live Chromium WebGL2 screenshots** (`DEVELOPMENT/AFTER_SHOTS/`, `100 HP`, zero box walls, zero floating fences, zero `!` sprites, `513` live audio buffers peak `1.000`, `0` page errors, `0` fatal logs) and **4/4 preserved baseline Playwright suites** passing with zero regressions.

---

## 2026-11-26 — Major Project Correction & Complete Rebuild (v2)

### Summary
Executed a complete end-to-end visual, architectural, gameplay, UI, and content rebuild of **THE WEIRD WEST** (`web/cowboy/weird_west.pk3`, **5.53 MB**), replacing all v1 placeholder grid-box maps, loose-log gathering, signpost teleporters, text-cycled crafting, and missing inventory/DBP30 content with a deeply integrated, visually audited Weird West Frontier RPG running live in GZDoom 4.11.3 WebGL2 WASM.

### Major Changes
- **Visual Asset Audit & Guide:** Inspected 10 contact sheets in `ASSETS/CONTACT_SHEETS/`, authored `DEVELOPMENT/IMPLEMENTATION_AUDIT.md` and `ASSETS/PALETTE_AND_MATERIAL_GUIDE.md`, and permanently excluded placeholder stubs (`STN1`, `NOOS`, `WTBL`, `PIAN`, `COFI`, `CRFT`, `FURN`, `SALOON6`, `DRYGRAS1..4`).
- **DBP30 (*The Magnificent Five*) Pipeline (`tools/extract_dbp30.py`, `game/zscript/ww_dbp30_actors.zs`):** Extracted all 5 maps (`MF01..MF05`), 99 Western textures, 3 skies (`MFSKY1..3`), 13 flats, 778 `.lmp` sprites (with `PISG->MFP1`/`PISF->MFPF` and IWAD rotation seeding), 31 DMX sounds, and 5 MIDIs; wired into DoomEdNums `26001..26900` and physical 9-map Hub roads.
- **Retro 2D Assets (`tools/generate_retro_assets.py`):** Generated 361 retro/Survivalism sprites (swinging Woodcutter's Axe `AXEG`, 3-tone forged-iron Miner's Pickaxe `PKXG`, falling trees `WWTP`/`WWTO`/`WWTJ`/`NTRE`, 3-stage ore veins, campfire `LOG2`, custom Western props, 239 horror frames), 24 `WWI_*` 32×32 pixel-art icons, 11 8-char biome flats (`WW_DIRT1`, `WW_REDDT`, `WW_COBBL`, `WW_GRASS`, `WW_PLANK`, `WW_ROOF1`, `WW_SLATE`, `WW_RAIL`, `WW_RIFT`, `WW_MOSS`, `WW_MUD`), and 14 11025 Hz DMX SFX.
- **Exact Planar Subdivision UDMF Maps (`game/maps/build_weird_west_maps.py`):** Rebuilt `WW01` Dustwater Crossing (270 sectors / 1468 linedefs), `WW02` Redbone Canyon (88 / 522), `WW03` Black Hollow Mine & Rift (112 / 312), and `WW04` Weeping Cross Cemetery (111 / 734) with real two-story saloons, balconies, whiskey bottle shelves, poker tables, iron-barred jail, open blacksmith forge pavilion, pine ridges, rail mine tunnels, electric-blue occult rift, and moonlit gothic cemetery.
- **Rebuilt ZScript Gameplay Suite (`game/zscript/`):** Deleted all 7 obsolete v1 modules and wrote 7 GZDoom-validated modules: `ww_items.zs`, `ww_harvest_tools.zs`, `ww_structures_props.zs`, `ww_dbp30_actors.zs`, `ww_horrors.zs`, `ww_npcs_dialogue.zs`, `ww_ui_handler.zs`.
  - Real 6×6 Deus Ex Visual Grid Inventory (`[I]`) + 2-Pane Blood West Shared Stash + iAssist `[F]` Quick Loot / `[Q]` Store All Materials / Auto-Stash Crafting.
  - Real Interactive Graphical Workbench Crafting UI (12 recipes) + Survivalism placeable camp structures (`[V]`).
  - Real standing tree chopping (`[8]` Axe) + 3-stage ore vein mining (`[9]` Pickaxe).
  - Guns of Eschaton Mechanical Single-Action Peacekeeper .45 (`[2]`) with mid-right 6-chamber revolving cylinder HUD, manual hammer cock (`RMB`), per-chamber eject/load (`R`), and Lead/Silver/Salt switching (`G`).
  - Fallout New Vegas Dialogue Trees, Skill Checks (`[Barter 36/35]`, `[Lore]`, `[Guns]`), 12-row Barter Shop, Kenshi World States, and `[J]` Frontier Journal persisted via `WW_PlayerState : Inventory` across Hub travel and `.zds` Save/Load.
- **Launcher & Testing (`web/index.html`, `tests/test_weird_west_rebuild.py`):** Updated `WW01` featured card, added dedicated `MF01` *The Magnificent Five* card, updated `.key-legend`, verified **24 live Chromium screenshots** (`DEVELOPMENT/AFTER_SHOTS/`) + **468 audio buffers (peak 1.000)** + **4/4 preserved baseline Playwright suites passing with zero regressions**.

---

## Earlier History (Preserved Baseline — Commit `e4b50e3`)
- Chocolate Doom 3.1.1 WASM (`/classic.html`) + THE COWBOY GAME (`fistful_world.pk3`, `hnd_gunslinger.pk3`, `cowboy_expansion.pk3`), backed up to `/opt/cowboy-work/backups/doom-demo-pre-weirdwest.tar.gz`.
- Initial v1 Weird West prototype archived in `DEVELOPMENT/BEFORE_SHOTS/` (6 before-shots).
