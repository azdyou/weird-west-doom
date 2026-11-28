# THE WEIRD WEST — Development Mod Log (`DEVELOPMENT/MODLOG.md`)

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
