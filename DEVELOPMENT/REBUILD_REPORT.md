# THE WEIRD WEST — Complete Project Rebuild Report

**Status:** COMPLETE & LIVE-VERIFIED IN CHROMIUM WEBGL2 WASM  
**Rebuilt Package:** `web/cowboy/weird_west.pk3` (**5.53 MB**)  
**Engine Validation:** Desktop GZDoom 4.11.3 (**0 errors** through `R_Init`, `P_Init`, `ParseSBarInfo`, `D_CheckNetGame`) + Headless Chromium WebGL2 WASM (**24 live screenshots**, **468 Web Audio buffers, peak 1.000**, **0 page errors**, **0 fatal engine logs**).  
**Regression Status:** ALL 4 preserved baseline suites (`test_smoke_and_visuals.py`, `test_cowboy_game.py`, `test_controls_playtest.py`, `test_audio_playtest.py`) **100% PASS** — zero regressions to Chocolate Doom Classic E1M1 (`/classic.html`) or THE COWBOY GAME (`COW01`, `FOD01..FOD03`, `PHOB01`).

---

## 1. Before vs. After Architecture Comparison

| Area | BEFORE (`DEVELOPMENT/BEFORE_SHOTS/`, v1 commit `e4b50e3`) | AFTER (`DEVELOPMENT/AFTER_SHOTS/`, Rebuilt v2) |
|---|---|---|
| **Town & World Geometry** | Monotone coarse 128-unit grid boxes with uniform brown/gray flats and repeating text wall textures (`01_ww01_dustwater_town.png`). | **Exact Rectilinear Planar Subdivision UDMF** (`game/maps/build_weird_west_maps.py`): two-story Roy's Saloon with wooden balcony, mahogany bar, whiskey bottle shelves & poker tables; Sheriff's Office with Wanted posters & iron-barred jail; open Blacksmith Forge Pavilion; multi-palette cobblestone plazas, red sandstone canyons, slate mine rails, electric-blue occult rift, and moonlit gothic cemetery (`01`, `02`, `02b`, `03`, `05`, `06`, `07`). |
| **Resource Gathering** | Pressing `[E]` on loose wooden logs/piles on the ground — zero real trees or physical tools. | **Dedicated first-person swinging Woodcutter's Axe (`Slot 8`) & forged-iron Miner's Pickaxe (`Slot 9`)** (`game/zscript/ww_harvest_tools.zs`): chop standing multi-species trees (`Pine`, `Oak`, `Juniper`, `Dead`) through notch -> falling -> persistent stump + timber drops (`04`, `04b`); mine 3-stage `Iron`, `Silver`, and `Coal` veins (`05`, `05b`). |
| **World Traversal** | Signposts functioned as instant teleporters between isolated maps. | **Physical Frontier Road/Canyon/Mine/Crypt Traversal** across all **9 interconnected Hub maps** (`WW01..WW04` + `MF01..MF05`). Signposts strictly display compass road directions with **zero teleportation** (`01b`, `03`). |
| **Inventory & Stash** | Flat invisible token counters printed as text; no graphical grid or item inspection. | **Real Graphical 6×6 Visual Grid Inventory (`[I]`)** (`08`) with 24 custom pixel-art icons (`WWI_*`), Deus Ex 1-slot rule, 6 category tabs, Split `[P]`, Sort `[O]`, Drop `[X]`, Fallout NV iAssist Quick Loot `[F]`, and **2-Pane Blood West Safe-Zone Shared Stash** (`09`) with `[Q]` Store All Materials. |
| **Crafting & Building** | Key-cycled text announcements (`[K]`/`[J]`). | **Full Interactive Graphical Workbench Crafting UI** (`10`) with 12 icon-rendered recipes, green `[READY]` / red `[NEED MATS]` indicators, ingredient breakdowns, iAssist auto-pull from Safe-Zone Stash, and **Survivalism placeable camp structures** (`11`: Campfire, Workbench, Stash Chest, Barricade, Bedroll). |
| **NPC Dialogue, Economy & World State** | One-liner proximity chatter with no choices, skill checks, or world reactions. | **Fallout New Vegas Dialogue Trees & Skill Checks** (`12`: `[Barter 36/35]`, `[Lore]`, `[Guns]`), **12-Row Icon Frontier Barter Exchange** (`12b`), and **Kenshi-Style World States & Frontier Journal (`[J]`)** (`14`) persisting across real `.zds` SaveGame/LoadGame. |
| **Signature Weapon** | Stock High Noon Drifter weapons only. | **Guns of Eschaton Mechanical Single-Action Peacekeeper .45 (`Slot 2`)** (`13`) with manual hammer cocking (`RMB`), visual 6-chamber revolving cylinder HUD, per-chamber eject/load (`R`), and `.45 Lead` / `Silver Bullets` / `Consecrated Salt` switching (`G`). |
| **DBP30 Integration** | Only borrowed a few textures/MIDIs; DBP30 maps and enemies were not playable. | **Full 5-Map DBP30 (*The Magnificent Five*) Integration (`MF01..MF05`)** (`15`, `15b..15e`): all 5 original maps, 99 textures, 3 skies, 778 sprites (with IWAD rotation seeding), 31 DMX SFX, 5 MIDIs, and Black Hand Burt boss physically wired into the 9-map Weird West Hub. |

---

## 2. Visual QA Inspection & Defects Caught Live (Iterative Polish Log)

Every single captured screenshot in `DEVELOPMENT/AFTER_SHOTS/` was visually inspected via `read_file`. Five real issues were caught and eliminated before sign-off:

1. **Missing-Flat Checkerboard on `WW_COBBLE` / `WW_REDDRT`:** GZDoom PK3 flat lookup requires `<= 8` character lump names; both 9-char names rendered green-white checkerboards in initial Run 1. Renamed to `WW_COBBL` and `WW_REDDT` -> verified clean cobblestone plazas (`01`, `02`) and rust-red sandstone (`03`, `04`).
2. **Revolver HUD Overlap & Missing `$` Glyph:** The Eschaton 6-chamber cylinder HUD originally sat at bottom-right `(992, 548)`, partially overlapping High Noon Drifter's weapon box, and Doom SmallFont lacked the `$` glyph. Moved Revolver HUD cleanly to Mid-Right `(992, 162)` (below `DEADEYE READY [Z]`, zero overlap) and standardized currency strings to `USD`.
3. **Saloon/Sheriff Sightline & Modal Close Key:** Removed oversized black vertical pillar strips blocking the Saloon/Sheriff balconies, shifted the crossroads signpost cleanly to `(124, 96)`, hid base HUD behind open modal windows, and bound `[Backspace]` alongside `[I]`/`[J]` so closing modals never triggers GZDoom's built-in `Esc` Pause Menu.
4. **Pickaxe First-Person Sprite Proportions (`PKXGA0..K0`):** Initial Run 2 showed an oversized flat olive-grey polygon for the pickaxe head. Re-forged `make_pickaxe_frames()` in `tools/generate_retro_assets.py` with a slender, 3-tone shaded gunmetal-steel pickhead, bright specular ridge, riveted iron collar, and hickory handle cap (`05`, `05b`).
5. **DBP30 Partial Sprite Rotation Crash (`MFFT frame J`) & Sound Lump Names:** Seeded base IWAD rotations from `freedoom2_slim.wad` under mapped `MF**` prefixes in `tools/extract_dbp30.py` and aligned 6 `WW_SNDINFO` lump names -> **0 startup errors** in desktop GZDoom 4.11.3 and Chromium WASM.

---

## 3. Complete Visual Proof Index (`DEVELOPMENT/AFTER_SHOTS/`)

- `01_ww01_dustwater_town_day.png` & `01b_ww01_signpost_directions_no_teleport.png` — Rebuilt Dustwater Crossing Main Street & read-only directional Signpost.
- `02_ww01_saloon_and_forge_interior.png` & `02b_ww01_roys_saloon_interior.png` — Ada's Forge Pavilion & Roy's Saloon interior (whiskey wall, poker tables, Doc Reed).
- `03_ww02_redbone_canyon_forest.png` — Physical road entry into Redbone Canyon & Pine Ridge.
- `04_axe_tree_chopping_and_stump.png` & `04b_felled_tree_stump_and_logs.png` — Live Woodcutter's Axe chopping standing Mountain Pine -> cut stump + timber pickup.
- `05_ww03_black_hollow_mine_mining.png` & `05b_ww03_pickaxe_ore_mined.png` — Black Hollow Mine rails, cart, forged-iron Pickaxe & mined Iron Ore deposit.
- `06_ww03_rift_chamber_horrors.png` — Electric-Blue Occult Rift Cavern with Tortured Soul & Silver-loaded Peacekeeper.
- `07_ww04_weeping_cross_cemetery.png` — Starry-night Weeping Cross Cemetery, tombstones, lanterns, church & Midnight Shadow Stalker.
- `08_grid_inventory_ui.png` — Real 6×6 Deus Ex Visual Grid Inventory (`[I]`) with custom icons, tabs & inspector.
- `09_two_pane_stash_transfer.png` — 2-Pane Blood West Safe-Zone Shared Stash + iAssist `[Q]` Store All Materials.
- `10_workbench_crafting_ui.png` — Interactive Graphical Workbench Crafting UI with 12 icon-rendered recipes & Stash auto-pull.
- `11_built_camp_structures.png` — Survivalism crafted Campfire placed live in the world.
- `12_new_vegas_dialogue_and_barter.png` & `12b_frontier_barter_shop.png` — Sheriff Vance `[Barter 36/35]` skill check & Ada's 12-row Barter Exchange.
- `13_guns_of_eschaton_revolver.png` — Mechanical Single-Action Peacekeeper .45 HUD (cocked red chamber, lead/silver/spent rounds).
- `14_kenshi_journal_world_states.png` — Post-Save/Load Frontier Journal showing 9/9 discovered territories, Level 2, Kenshi faction/boss states & survival counts.
- `15_dbp30_magnificent_five_gameplay.png` & `15b..15e` — All five DBP30 (*The Magnificent Five*) maps (`MF01..MF05`) running live.
