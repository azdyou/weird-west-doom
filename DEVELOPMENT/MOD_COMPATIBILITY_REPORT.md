# MOD COMPATIBILITY & PERMISSIONS REPORT

Every external project, mod archive, and research repository referenced in the Master Implementation Brief has been audited for both **technical compatibility** with our WebGL2 / JavaScript browser runtime and **legal / Nexus / license permissions**.

---

## 1. Directly Integrated Source Packs (In-Repo)

| Mod / Resource | Technical Compatibility | License / Permissions | Integration Decision |
|---|---|---|---|
| **High Noon Drifter v1.2c** (`hnd_gunslinger.pk3`) | Sprites (PNG w/ `grAb`) & Audio (`.voc`/`.ogg`) directly usable after audio transcode; ZScript (`zactors/*.zsc`) is GZDoom-specific. | Community Doom gameplay mod (TerminusEst13); preserved with full credits. | **Integrated:** All 10 HND weapons, 147 frames, 33 sounds extracted; ZScript mechanics faithfully adapted in `hndWeapons.js`. |
| **A Fistful of GZDoom** (`fistful_world.pk3`) & **A Fistful of Doom (1995)** | PNG textures/sprites & DMX `.lmp` sounds reusable after conversion; MD3 models & ACS/DECORATE incompatible natively. | Community Western Doom TC; credits preserved. | **Integrated:** 19 architectural/sign textures, 40 animated actor frames, props (`TBOXA0`, barrels, cacti), spatialized Saloon Piano & ambient Foley (`WIND3`, `DSBELL`, `DSDRIP`, `BMPESIT`, `horse`, `waterfal`), and settlement layouts (`El Passo`, `Tacos`, `Rio Lobo`, `Fort Cinder`). |
| **DBP30: The Magnificent Five** (`DBP30.WAD`) | Classic Doom `.lmp` patches & flats decoded cleanly via Freedoom `PLAYPAL`; Boom/DeHackEd map format adapted geographically. | Community Doom mapping project (Doomer Boards). | **Integrated:** All 8 multi-frame enemy classes (incl. Black Hand Burt Boss), 17 frontier props (incl. live shootable TNT barrels), architectural patches, and all 5 map regions (`MF01..MF05`) woven into the continuous frontier. |
| **Survivalism** (`asantoni/survivalism` + `survivalism-tools`) | PNG/LMP sprites, model skin textures, OGG nature Foley & `gify` OGG soundtrack directly reusable; Zandronum multiplayer ACS/DECORATE incompatible directly with single-player WebGL2. | Open-source GitHub repo (`LICENSE` + detailed `src/CREDITS`: `bed.jpg` CC-BY Sitters Electronics, wood planks CC0 Fission9, music by `gify`). Corrupted `CRW1A0B0.png` excluded. | **Integrated:** Real Axe, rebuilt Pickaxe, Firewood/Campfire, Workbench (`tool-craft.png`/`CRFTA0`), Furnace, Chests (`BOX1A0`), Ore Veins (`IRRKA0`/`SCRKA0`), Saplings (`SEEDA0..C0`), Nature Foley, Exploration/Night/Mountain/Combat/Boss music, plus adapted 3D Ghost Blueprint Construction, Sapling Regrowth, MineManager, and Vagrant Colonies! |
| **Original Chocolate Doom WASM Demo** | Native Emscripten/WASM + `doom-demo.wad.gz`. | GPL-2.0 / Original workspace deliverables. | **Preserved untouched** in `web/` & `tools/`. |

---

## 2. Daggerfall Unity Ecosystem — Strict Permission Compliance Table

All open-source GitHub repositories were cloned locally to `/opt/cowboy-work/research_repos/` for deep architectural study. **Zero restricted assets were converted or copied without permission.**

| Daggerfall Mod / Tool | License / Nexus Permission Status | Technical Role | Compliance Action |
|---|---|---|---|
| **Daggerfall Unity** (`Interkarma/daggerfall-unity`) | Engine source: **MIT** (Bethesda game assets separate). | Reference for floating-origin streaming, RDB dungeon architecture, terrain smoothing. | Architecture studied & independently implemented in JS/WebGL2. |
| **Daggerfall Online** (`Lattymoy/daggerfall-js-source`) | Open-source snapshot: **MIT**. | Browser streaming-world & seamless town/wilderness exploration reference. | `StreamingWorldState` architecture adapted cleanly. |
| **DFU-LocationLoader** (`KABoissonneault/DFU-LocationLoader`) | Open-source C# mod & tutorial. | Reusable `LocationPrefab` + `LocationInstance` + terrain-smoothing architecture. | Implemented original JS `LocationPrefabRegistry` (`world/locationPrefabs.js`) modeled directly on `LocationData.cs` & `LocationTerrainNature.cs`. |
| **World of Daggerfall** (`drcarademono/world-of-daggerfall`) | **RESTRICTED:** Nexus permissions prohibit conversion/asset reuse without author permission. | Studied CSV instance distribution (`*_Locations.csv`, `*_BorderTowers.csv`, `*_Rocks.csv`) & prefab taxonomy. | **Zero assets copied.** Independently authored Western prefabs & placement generator using our own Fistful/DBP30/Survivalism assets. |
| **GIS Construction Set** (`drcarademono/GIS-construction-set`) & **QGIS** | World-authoring workflow & vector layer structure. | Road exclusion polygons, region masks, minimum-spacing mass placement. | Adapted into deterministic GIS-style spatial exclusion & spacing masks in `world/locationPrefabs.js`. |
| **Beautiful Villages** (`drcarademono/beautiful-villages`) & **Beautiful Cities** (`drcarademono/beautiful-cities`) | Author allows adaptation of linked RMB layouts with credit (third-party dependencies separate). | Studied non-rectangular street planning, town squares, farm outskirts, and reduced block repetition. | Applied organic settlement layout principles to Dustwater, El Passo, Sunrise, Silverton, and generated frontier villages. |
| **RMB Resource Pack** (`drcarademono/rmb-resource-pack`) & **DFU WorldData Editor** (`BadLuckBurt/dfu-worlddata-editor`, GPL-3.0) | Reference catalogs & JSON schema inspection. | Modular building block assembly & validated JSON location data schema. | Studied data structure; zero GPL code copied into runtime. |
| **Living Iliac Bay**, **Dungeons of Daggerfall (Vanilla Redux & 1272)**, **Dungeon Variety**, **Wilderness Overhaul**, **Interesting Eroded Terrain**, **Basic Roads**, **Low Poly Trees**, **Warm Ashes**, **WanderingNPCs**, **Wild Ingredients**, **The Long Road**, **Daggerfall Expanded Textures** | **RESTRICTED on Nexus:** Conversion and asset reuse prohibited without author permission (except Harvestable Crops with non-commercial credit terms). | Studied documented algorithms: 70/20/10 dungeon size weights, room-hub + connecting-corridor rules (no spaghetti!), 6 distinct dungeon types, eroded terrain, road graphs, cluster-based biome flora with road clearance, wandering merchants/patrols, night encounters, and survival camp building. | **Zero protected assets or code copied.** Every algorithm independently implemented in original JS using our permitted Fistful/DBP30/HND/Survivalism assets. |
| **Forts of Daggerfall** & **Distant Terrain of WoD** | **RESTRICTED & AI-Content Tagged:** Avoid AI-generated artwork; do not convert assets. | Studied faction fort occupation/liberation & horizon mountain silhouettes only. | Zero assets used; original pixel-art/sourced assets + geometric distant mesa/mountain horizon ring implemented. |

---

## 3. Additional Reference Systems (DOOM Infinite, DOOMablo, Minecraft, Luanti, ULTRAKILL, Hakros, GZDoom)

| Reference | Accessibility & License Status | Integration Approach |
|---|---|---|
| **DOOM Infinite Demo 0.978.6** | Direct ModDB download returned Cloudflare HTTP 403 challenge in sandbox (honest limitation documented); verified mechanics from public documentation & companion **DOOMablo** (`sidav/doomablo` cloned locally). | Implemented DOOM Infinite Curse/Omen escalation, DynaMap expedition mutations, weapon modpacks, tradeoff occult artifacts, elite champion affixes, and DOOMablo's exact 6-tier weighted rarity curve (`600/200/80/20/7/1`) across Normal/Rare/Legendary locations! |
| **Minecraft Jigsaw & Luanti Mapgen** (`luanti-org/luanti` `src/mapgen/` cloned locally, LGPL-2.1) | Studied `mapgen_valleys.cpp`, `mg_biome.cpp`, `cavegen.cpp`, `dungeongen.cpp`, `mg_ore.cpp`, `treegen.cpp` & Bedrock Jigsaw docs. | Implemented deterministic 7-pass world generation pipeline (`worldGen.js`, `locationPrefabs.js`, `dungeonGenerator.js`), heat/humidity biomes, eroded terrain, and Jigsaw room-connector dungeons. Zero copyrighted Minecraft source distributed. |
| **ULTRAKILL Demo** (`Ultrakill-Demo-Unity-Project` cloned locally for study only) | Proprietary game design study only — **zero code or assets redistributed**. | Independently implemented timed Whip Parry (`220ms` window, hitstop, flash, chime, `2x` reticle-aimed projectile deflection, heal) & momentum Combat Slide + slope boost + slide-jump! |
| **Hakros Enemy Cleaner** & **ZScript PSprite Guide** & **GZDoom `p_conversation.cpp`** | Fetched documentation & local GZDoom repo (`src/playsim/p_conversation.cpp`). | Independently implemented staggered visibility-checked corpse cleaner with 3 grace retries & quest/loot protection; independent Left/Right PSprite weapon overlays; linked multi-node dialogue state machine. |
---
## Repair Brief Compatibility & Permissions Confirmation (2026-11-26)
- Zero restricted Daggerfall Unity Nexus mod assets converted or redistributed (`World of Daggerfall`, `Living Iliac Bay`, `Dungeons of Daggerfall – Vanilla Redux`, `Forts of Daggerfall`, `The Long Road`, `Wild Ingredients`, `Low Poly Trees`, `Interesting Eroded Terrain` remain strictly clean-room behavioral/architectural references only).
- Zero commercial Minecraft or ULTRAKILL code/assets imported; all 12 combat archetypes, timed parry, slide momentum, and macro biome algorithms are original JavaScript implementations.
- Zero AI-generated music or copyrighted OST rips; all 6 music tracks are human-composed licensed Survivalism OGG tracks.
