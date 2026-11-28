# DEVELOPMENT/MODLOG.md — Development Changelog

## Phase 2: PROJECT: THE WEIRD WEST (2026-11-28)
- Created pre-Weird-West backup at `/opt/cowboy-work/backups/doom-demo-pre-weirdwest.tar.gz` (75 MB).
- Initialized Git repo (`main`), `.gitignore`, and LFS-ready `.gitattributes` (`.git` = 540 KB).
- Audited `Survivalism` source (`/opt/cowboy-work/research/survivalism/`), *Doom Free Roam Pack* design, *LiTDoom* crafting, *Doom of the Dead*, and *The Magnificent Five* (`DBP30.WAD`).
- Authored `ART_DIRECTION.md`, `RESEARCH/*.md`, `ASSETS/*.md`, and generated visual sprite contact sheets (`ASSETS/CONTACT_SHEETS/`).
- Curated 6 Doom/Blood/Daggerfall-compatible Realm667 2D supernatural actors (rejecting palette-clashing `Chiller` & `Phantom`).
- **Completed & Verified Live in Chromium (2026-11-28):**
  - Built all 7 modular ZScript gameplay files under `game/zscript/`: `ww_worldstate.zs`, `ww_resources.zs`, `ww_crafting.zs`, `ww_construction.zs`, `ww_npcs.zs`, `ww_horror.zs`, and `ww_hud.zs`.
  - Built planar grid-to-UDMF Hub world generator `game/maps/build_weird_west_maps.py` compiling 4 interconnected Cluster-10 Hub UDMF maps via `zdbsp -X`:
    * `WW01` Dustwater Crossing (safe hub with 4 open-sky 3D-roofed enterable Western buildings, Workbench, Stash Chest, 3 2D-sprite NPCs, 3 wide-open exit roads, and Dustwater Bluff Lift shortcut).
    * `WW02` Redbone Badlands & Outlaw Ridge (open desert basin, ruined homestead, dry canyon wash, terraced outlaw mesa, 2D Banditos/Gunslingers, and Canyon Ventilation Shaft shortcut).
    * `WW03` Blackvein Mine & Sunken Hollow (wide timber-shored silver mine galleries descending into eldritch cavern, Silver/Brimstone/Eldritch veins, 2D Realm667 horrors, Sunken Rift Guardian boss, and Rescue Lift unlock).
    * `WW04` Weeping Cross Cemetery & Sunken Chapel (foggy dusk graveyard, stone headstones, 2D Cultists/Nightshades/Shades, Ruined Chapel + Cursed Preacher boss, and Sunken Crypt Tunnel unlock).
  - Built reproducible PK3 packager `tools/build_weird_west.py` -> `web/cowboy/weird_west.pk3` (1.4 MB) bundling 375 curated Realm667 2D horror sprites/brightmaps with 35 SFX transcoded to 22050 Hz TPDF-dithered DMX `.lmp`, 4 DBP30 Western Standard MIDIs (`WW_TOWN`, `WW_BADL`, `WW_MINE`, `WW_CHAP`), and 22 custom retro 2D pixel-art sprites with Doom `grAb` ground-alignment offsets.
  - Wired `weird_west.pk3`, featured `WW01` launcher card, and Weird West survival keybinds (`K/J/B/N/H/M/O`) cleanly into `web/index.html` while preserving all existing Cowboy/Fistful missions and `/classic.html`.
  - Verified live in headless Chromium (`tests/test_weird_west_world.py`: **14/14 checks PASSED** — gathering/depletion, Trader Silas, Stash deposit/withdraw, crafting, persistent Barricade/Campfire construction, physical open-road walkover `WW01 -> WW02`, all 4 regions `WW01..WW04`, Hub Cluster 10 persistence on return, Dark-Souls Bluff Lift shortcut lock/unlock, `.zds` Save/Load persistence, DBP30 Western MIDIs + Realm667 DMX SFX).
  - Visually inspected all live Chromium screenshots (`01_ww01_dustwater_town.png` through `05_ww04_weeping_cross_cemetery.png`) and resolved HUD top-bar clearance, repeating Saloon sign walls, and Cemetery floor texture tiling.
  - Re-ran ALL 4 pre-existing browser regression suites (`test_smoke_and_visuals.py`, `test_cowboy_game.py`, `test_controls_playtest.py`, `test_audio_playtest.py`): **100% PASSED, 0 regressions**.

## Phase 1: THE COWBOY GAME Baseline (Completed & Preserved)
- GZDoom 4.11.3 WASM browser runtime + *A Fistful of GZDoom* + *High Noon Drifter v1.2c* + `cowboy_expansion.pk3` (`COW01`, `PHOB01`) + preserved Chocolate Doom `/classic.html`.
- Fixed all 7 interactive gunslinger controls (`R`, `RMB`, `F`, `Q`, `W+C`, `Z`, `3+RMB`) and transcoded 100% of audio to native WASM `.voc`/DMX `.lmp`/OPL3 `.mid`.
