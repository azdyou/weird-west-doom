# Seamless Open-World Exploration & Visual Horizon Overhaul

## Root Cause Analysis: What Was the "Big Box Building"?
The earlier v2 map build (`WW01..WW04`) had two visual/architectural flaws that broke immersion:
1. **The "Big Box Building" (`MFROCK1` perimeter wall + `ceil=148` portal arch):**
   - Visual texture auditing (`/tmp/rock_tex_audit.png`) revealed that DBP30's `MFROCK1` lump is **not natural canyon rock** — it is a flat adobe/plaster building wall with a horizontal band of rectangular timber beam slots.
   - Combined with solid full-height outer map walls (`solid=True`) and a `ceil=148` box archway across the end of Main Street, Dustwater Crossing looked boxed inside a giant rectangular adobe warehouse that blocked the sky and hid every neighboring biome.
   - **Important clarification:** This was **NOT** a hard GZDoom engine or performance limit! GZDoom natively renders **360° open sky horizons** (`F_SKY1`-to-`F_SKY1` ceiling-down-to-floor horizon skirts) and **freestanding 3D-floor buildings/mine caverns** (`Sector_Set3dFloor`, special `160`) while keeping sector counts tiny via maximal-rectangle sector merging.
2. **Disconnected separate maps (`WW01`, `WW02`, `WW03`, `WW04`):**
   - Walking past `y = ±1060` triggered `Level.ChangeLevel(...)` loading transitions between four isolated boxed rooms instead of letting the player see distant biomes and walk into them seamlessly.

---

## Seamless Open-World Architecture (`WW01` — 5,600 × 5,600 Contiguous Frontier)

All four core Weird West frontier territories are now unified inside **one massive, contiguous, 360° open-sky UDMF world (`WW01.wad`, 317 merged sectors, 4,820 linedefs, 198 living actors)** with **ZERO loading screens** between core biomes and **ZERO box walls**:

| Seamless Region | Coordinates in `WW01` | Visual Landmarks Visible from Main Street / Horizon | Gameplay & Seamless Transitions |
| :--- | :--- | :--- | :--- |
| **Dustwater Crossing (Hub)** | `[-880..880, -880..880]` | Freestanding 2-story **Roy's Saloon**, **Sheriff's Office & Jail**, **Ada's Open-Air Forge Pavilion**, **General Store** (all with native GZDoom `Sector_Set3dFloor` roofs & solid verandah posts under pure open sky). | Safe frontier hub (`blockmonsters` + `blocksound` invisible perimeter; players walk right through with zero cutoff). 5 named NPCs, Workbench, Anvil, Shared Stash, Campfire, Bedroll. |
| **Redbone Canyon & Pine Ridge** | `y > 880, x < 1024` | Unobstructed view straight **North** down Main Street to sage-green pine ridges (`WW_GRASS`), 24 choppable standing trees, terraced Monument Valley red sandstone buttes (`WW_MESA1`), and **Redbone Outlaw Stockade** (`WW_TIMBR`). | Walk seamlessly across `y = 880` -> top-left HUD switches to `REDBONE CANYON & PINE RIDGE`, marks `[DISCOVERED]`, grants `+25 XP`. |
| **Black Hollow Mountain, Mine & Occult Rift** | `x >= 1024, y >= 256` + Drainage Tunnel `x ∈ [1184..1568], y ∈ [-1472..448]` | Towering stratified terracotta sandstone mountain (`WW_MESA1`) visible **Northeast** from town with an open walk-under mine tunnel mouth (`Sector_Set3dFloor` ceiling tag `16`), steel rails (`WW_RAIL`), 12 Pickaxe ore veins, and vaulted **Electric-Blue Occult Rift Cavern** (`WW_RIFT` + `MFWFALL1` portal cascade, tag `17`). | Walk straight under the mountain cliff into the mine (`BLACK HOLLOW MINE & RIFT` -> `BLACK HOLLOW - OCCULT RIFT CAVERN`), or follow the **Subterranean Drainage Tunnel** (tag `18`) directly south into Weeping Cross Cemetery! |
| **Weeping Cross Cemetery & Gothic Church** | `y < -880, x ∈ [-1152..1184]` | Unobstructed view straight **South** down Main Street to stone gate pillars, ground-anchored wrought-iron spear fence (`MFZZWOLF`), stone mausoleums (tag `19`), carved tombstones, dead trees, and **freestanding Gothic Stone Church & Bell Steeple** (`MFZZWO05`/`MFZZWO04`, tag `15`). | Walk seamlessly across `y = -880` -> `WEEPING CROSS CEMETERY & CHURCH` `[DISCOVERED]` + `+25 XP`, and loop back into Black Hollow Mine via the East Drainage Tunnel. |
| **Frontier Campaign Trails (`MF01` / `MF04`)** | Far West `x < -2500` & Far East `x > 2500` | Low ground-anchored split-rail ranch fence (`MFFENCE`, `dontpegbottom = true`) opening onto vast open desert trails. | Physical desert trailheads smoothly transition into the optional 5-map **DBP30: The Magnificent Five** campaign (`MF01..MF05`). |

---

## Natural Material Upgrades (`textures/ww/*.png`)
Added three seamless `128×128` natural frontier wall textures (all `<= 8` chars for strict GZDoom lump compatibility) replacing every former `MFROCK1` cliff/wall:
- `WW_MESA1` — Stratified Monument Valley terracotta sandstone cliff layers.
- `WW_CAVE1` — Dark charcoal-granite subterranean mine cavern rock with subtle ore flecks.
- `WW_TIMBR` — Weathered vertical frontier pine log palisade / mine shoring timber.

---

## Live Chromium WebGL2 WASM Verification (`DEVELOPMENT/AFTER_SHOTS/`)
- **26/26 live screenshots** visually verified via `read_file`:
  - `01_ww01_dustwater_town_day.png`: Unobstructed North vista from Main Street (`100 HP`, zero box walls, zero floating fences, zero `!` sprites).
  - `01c_ww01_south_vista_to_cemetery.png`: Unobstructed South vista straight from Main Street to Weeping Cross Cemetery & Gothic Church Steeple.
  - `01d_ww01_ne_vista_mine_mountain.png`: Stratified `WW_MESA1` Black Hollow Mountain & open walk-under mine mouth.
  - `03_ww02_redbone_canyon_forest.png`, `04_axe_tree_chopping_and_stump.png`, `04b_felled_tree_stump_and_logs.png`: Seamless walk into Redbone Canyon + real standing Pine felled to stump.
  - `05_ww03_black_hollow_mine_mining.png`, `05b_ww03_pickaxe_ore_mined.png`, `06_ww03_rift_chamber_horrors.png`: Seamless walk under Black Hollow Mountain + Iron Ore mined (`+3 ORE CHUNKS DROPPED`) + Electric-Blue Occult Rift Cavern.
  - `07_ww04_weeping_cross_cemetery.png`: Freestanding Gothic Church & Cemetery seamlessly discovered (`+25 XP`).
  - `14_kenshi_journal_world_states.png`: Post-`save`/`load` Journal confirming all 4 seamless biomes `[DISCOVERED]`, `STANDING TREES CHOPPED: 1`, `MINERAL VEINS MINED: 1`, `ITEMS CRAFTED: 2`, `CAMP STRUCTURES BUILT: 1`.
- **Zero page errors, zero fatal logs, live Web Audio verified (`513 buffers, peak=1.000`).**
- **All 4 preserved baseline suites (`test_smoke_and_visuals.py`, `test_cowboy_game.py`, `test_controls_playtest.py`, `test_audio_playtest.py`) passed 100% with zero regressions.**
