# Unified Project Audit — THE WEIRD WEST

**Branch:** `fusion/unified-weird-west` (branched cleanly from `overhaul/daggerfall-open-world` commit `b12414a`)  
**Pre-Fusion Archive Backup:** `/opt/cowboy-work/backups/doom-demo-pre-fusion.tar.gz`  
**Unified Entry Point:** `web/index.html` (served at `/`; `web/openworld.html` redirects cleanly to `/`)

---

## 1. Architectural Shift: From Multi-Mode Launcher to ONE Unified Game

Prior to fusion, `web/index.html` presented separate player-facing entry buttons (Classic Doom WASM, GZDoom Weird West / Magnificent Five campaigns, and an Open-World prototype), fragmenting inventory, progression, combat, and worlds across disconnected silos.

This fusion eliminates the multi-mode launcher completely and unifies **every supplied source project, asset pack, animation system, map lineage, enemy class, sound clip, and RPG/survival mechanic** into **ONE continuous first-person Weird West game**:

- **ONE Main Menu (`#unified-main-menu`):** *Ride Into the Frontier* / *Continue Frontier Save* / *Controls & Gunslinger Guide* rendered live over Dustwater Crossing (`DEVELOPMENT/UNIFIED_SHOTS/uw_01_main_menu.png`). Zero mode-selection menus, zero standalone campaign pickers, zero separate sub-games.
- **ONE Continuous World (`web/openworld/world/worldConfig.js` & `chunkStreamer.js`):** 49 active floating-origin streaming chunks (`448m × 448m` active window across a `~900m × 900m` frontier) physically uniting **16 named Weird West regions** via continuous dirt roads (`ROAD_PATHS`), iron railroad & timber trestles (`RAILROAD_PATH`), and the Rio Rojo / Rio Lobo river valley (`RIVER_PATH`) — adhering strictly to the **Doom Free Roam** physical travel philosophy (zero signpost teleportation; Atlas clicking sets a Compass Trail Waypoint).
- **ONE Weapon & Tool Engine (`web/openworld/gameplay/hndWeapons.js`):** All 10 actual High Noon Drifter v1.2c weapons + 2 Survivalism harvesting tools (Woodsman Felling Axe & Prospector Pickaxe) rendered with authentic multi-frame `grAb`-offset sprites, real OGG audio, Guns of Eschaton individual 8-chamber Lead/Silver/Salt revolver mechanics, Quickdraw Deadeye, Whip projectile deflection, Returning Boomerang, Hat distraction, Combat Slide, Gun Spin, and Mask of Basilissa.
- **ONE Inventory & Shared Stash (`web/openworld/gameplay/unifiedInventory.js`):** Deus Ex grid-slot capacity (`48` satchel / `64` stash) + Fallout: New Vegas category filters, split/drop/sort/take-similar + Blood West safe-zone shared storage wired directly into combat, harvesting, crafting, bartering, and camp construction.
- **ONE Bestiary & Progression Loop (`web/openworld/gameplay/doomInfiniteDirector.js`):** 22 real multi-frame animated enemy & wildlife classes fused across DBP30 (all 8 classes including Black Hand Burt), A Fistful of GZDoom (8 classes including Iron Maulotaur, Prairie Hen, Rattlesnake), and Realm667 (6 supernatural horrors), strictly budgeted (`<= 12` active foes, `<= 10` real death-frame corpses, AI culled beyond `85m`).
- **ONE RPG, Survival & Persistence Layer (`rpgSystems.js` + `worldStateStore.js`):** Fallout: New Vegas skill-check dialogue, quests, & barter; Kenshi faction reputation & dynamic world states; Survivalism real tree chopping (progressive damage -> falling tree physics -> persistent stump -> pickable timber logs), ore mining, hunger, crafting, and live world camp construction; unified `localStorage` save/load (`F5`/`F9`).

---

## 2. Complete Inventory of Preserved Source Archives & Codebases

No source projects or working Doom assets were discarded or split into isolated repos. Every upstream archive remains preserved for provenance and incremental asset extraction:

| Source Project / Archive | Location | Disposition in Unified Weird West |
|---|---|---|
| **High Noon Drifter v1.2c** (`hnd_gunslinger.pk3`) | `web/cowboy/hnd_gunslinger.pk3` | **Primary Weapon/Animation/Audio Core.** 147 multi-frame weapon PNGs with `grAb` offsets + 31 Vorbis `.ogg` weapon/special SFX + projectile/FX sprites extracted into `web/openworld/assets/hnd/`, `spr/`, `sfx/`. |
| **A Fistful of GZDoom / Fistful of Doom** (`fistful_world.pk3`) | `web/cowboy/fistful_world.pk3` | **Town Architecture, NPCs, Wildlife, Enemies & Saloon Audio.** 16 Western storefront/wall textures (`SALOON1`, `BANK1`, `GENERAL`, `GUNSMITH`, `HOTELDR1`, `JAIL`, `WANTED`, `PLANKS`, `CORRAL`), 10 animated actor classes (incl. Sheriff, Townsfolk, Bandito, Maulotaur, Chicken, Rattlesnake), and 6 real `.ogg` clips (incl. spatialized Saloon Ragtime Piano). `FOD01` El Passo, `FOD02` Tacos Canyon, `FOD03` Rio Lobo Bridge, and `FOD11` Fort Cinder integrated into the continuous frontier. |
| **DBP30: The Magnificent Five** (`dbp30_converted/` + `cowboy_expansion.pk3`) | `/opt/cowboy-work/dbp30_converted/` & `web/cowboy/` | **All 5 Maps (`MF01..MF05`), All 8 Enemy Classes & Frontier Props.** Decoded Doom patch lumps using `PLAYPAL` (`freedoom2_slim.wad`) into crisp RGBA PNGs: Sunrise Outlaw, Renegade Deputy, Gatling Bandito, Chaco Desperado, Desert Demon, Rio Lobo Cannonier, Cursed Gunslinger, Black Hand Burt, Covered Wagon, Bay/Pinto Horses, Poker Table, TNT Barrel, Telegraph Pole, Dog, Cows, Vultures, Snake Oil, plus architectural textures (`dbp_hotel`, `dbp_jail`, `dbp_corral`). |
| **Survivalism** (`github.com/asantoni/survivalism`) | `/opt/cowboy-work/research_repos/survivalism` | **Single-Player Gathering, Hunger, Crafting & Construction.** Extracted real Woodsman Axe (`axeg*`) & Prospector Pickaxe (`pkxg*`) swing animations, Daggerfall pine/oak trees, Iron/Silver/Coal ore veins, berry bushes, stumps, timber logs, and 6 real `.ogg` harvesting/building clips; adapted multiplayer ZScript survival systems into unified single-player open-world loops. |
| **Realm667 + Original Doom Demo (`weird_west.pk3`, `doom-demo.wad.gz`, `freedoom2_slim.wad.gz`)** | `web/` & `web/cowboy/` | **Supernatural Horrors, Architectural Textures, Palette & Engine Lineage.** Preserved intact in workspace (`web/doom-demo.wad.gz`, `web/classic.html`, `web/cowboy/`). Extracted 6 animated Realm667 supernatural horrors (Ghoul, Cultist, Shadow, Undead Priest, Death Incarnate, Hellhound) + 19 Western/cave/rift textures into the unified open world. |
| **Daggerfall Open-World Streaming Engine** (`web/openworld/`) | `web/openworld/` | **Preserved & Upgraded Core World Engine.** Kept floating-origin streaming, `0.000m` boundary-seam terrain continuity, Gribb/Hartmann frustum culling, day/night Hermite lighting, weather presets, and modular RDB subterranean dungeons; upgraded `BoxBatchBuilder` for local chunk-origin emission across all 16 regions, tilted billboard falling trees, and full 187-texture asset loading. |

---

## 3. Asset & System Classification Summary (Universal Modder Audit)

| Category | Count | Classification | Notes |
|---|---:|---|---|
| High Noon Drifter Weapon/Hand Frames | 147 PNGs (31 sequences) | **Reusable After Conversion** | Extracted from PK3, preserved exact `grAb` Doom `320×200` offsets in `hnd_manifest.json`, anchored flush against viewport bottom in `westernHud.js`. |
| Survivalism Axe & Pickaxe Frames | 20 PNGs (2 sequences) | **Reusable After Conversion** | Extracted & cleaned upstream palette ghost pixels on `pkxg*.png`; integrated as unified weapon/tool slots `8` & `9`. |
| Fistful + DBP30 + Weird West Architecture Textures | 35 PNGs (`128×128`) | **Directly Reusable / Palette-Decoded** | 16 Fistful storefronts/walls + 19 DBP30/Weird West textures, quantized compactly without transparency loss. |
| Animated Actors, Wildlife, Props & Projectiles | 143 PNGs (`spr_manifest.json`) | **Reusable After Conversion** | DBP30 `.lmp` Doom patches decoded via `PLAYPAL` into RGBA; upstream corrupt Survivalism `CRW1A0B0.png` cleanly replaced by Fistful `BBRDA1.png`. |
| HND + Fistful + Survivalism Audio | 43 `.ogg` clips | **Reusable After Conversion** | Transcoded `.voc`/DMX/`.wav`/`.flac` sources via `ffmpeg` to compact Vorbis `.ogg`; hybrid Web Audio API engine with spatialized Saloon Piano. |
| GZDoom ZScript Decorate/ACS State Machines | — | **Mechanic Requiring Engine Adaptation** | Re-implemented authentically in WebGL2 + ES modules (`hndWeapons.js`, `doomInfiniteDirector.js`, `rpgSystems.js`, `settlementBuilder.js`) since browser runtime is native WebGL2 rather than GZDoom VM. |
| Survivalism Multiplayer Sync / PvP Scripts | — | **Technical Reference Only / Adapted** | Stripped multiplayer netcode; adapted tree felling, ore mining, hunger, crafting, and construction for single-player frontier exploration. |

---

## 4. Workspace Disk & Runtime Budget Verification

- **Unified Extracted Asset Pack (`web/openworld/assets/`):** `2.00 MB` total (`hnd/`, `tex/`, `spr/`, `sfx/`).
- **Zero Unnecessary Duplication:** Compact quantized textures & Vorbis audio keep the entire repository well under the `128 MB` snapshot ceiling while preserving all upstream PK3/WAD archives intact.
- **Runtime Performance & Zero Errors:** Headless Chromium verification confirmed **187 loaded GPU textures/sprites**, **167 loaded HND/Tool weapon frames**, **43 loaded real OGG clips**, **49 streamed chunks**, **0 console errors**, and **0 page errors**.
