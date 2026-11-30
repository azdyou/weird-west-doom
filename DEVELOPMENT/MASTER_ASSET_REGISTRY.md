# MASTER ASSET REGISTRY — THE WEIRD WEST

## Full Multi-Mod Visual & Gameplay Overhaul (2026-11-26 — `tools/overhaul_mod_assets.py`)
Executed via `universal-modder` (`um sprite`) + PIL across **10+ staged community mod sources**, replacing **24 procedural textures** and **11 placeholder sprites** while adding **12 new architectural/terrain textures** and **46 new authentic sprites** (`699.7 KB` total; `spr_manifest.json` -> `299` sprites, `tex/` -> `86` textures, **`385` GPU textures loaded**, `0` failed loads, `0` missing assets, `0` AI assets). Upgraded `TERRAIN_FS` (`web/openworld/engine/renderer.js`) to 5-texture `GL_NEAREST` multi-biome ground + tri-planar cliff splatting (`desert_dirt`, `prairie_grass`, `mesa_rock`, `swamp_mud`, `badlands_rock`).

| Overhaul Group | Asset Key(s) | Exact Source Mod | License / Provenance | In-Game Wiring |
|---|---|---|---|---|
| **Terrain & Wood Overhaul (24 Replaced + 12 New Tex)** | `desert_dirt`, `prairie_grass`, `pine_moss`, `swamp_mud`, `mesa_rock`, `badlands_rock`, `cobble`, `dark_timber`, `planks`, `wood_wall`, `saloon_wall`, `fist_planks`, `roof_shingle`, `rail_ties`, `fist_hotel`, `saloon_floor`, `saloon_carpet`, `dfu_dungeon_stone`, `rift_stone`, `di_door`, `di_flat_tech`, `di_trap_plate_{expl,poison,slow,spikes}`, `surv_furnace`, `surv_bed`, `stump_top`, `dbp30_{vault_safe,wanted_wall,gun_rack,ammo_cab,ok_corral,dentist_sign}`, `ashes_warn_sign`, `bloom_occult_arch` | **Fistful**, **DBP30**, **DFU (`rmb-resource-pack`)**, **BLOOM**, **Ashes 2063** | Community mods / DFU open-source; Ashes 2063 strictly non-commercial local staging | `TERRAIN_FS` 5-texture biome splatting, enterable Saloon/Jail/Hotel/General Store interiors (`addSignQuad`/`addSideSignQuad` `0..1` UVs), OK Corral gateway, railroad ties, Obsidian/DI dungeons |
| **BLOOM Hybrid Enemies & Occult Props (17 Spr)** | `bloom_reaper_{w1,w2,atk,dead}`, `bloom_cacoyle_{w1,w2,atk,dead}`, `bloom_cow_skull`, `bloom_gargoyle_brazier`, `bloom_doctor_bag`, `bloom_dead_tree`, `bloom_swamp_reeds`, `bloom_unholy_tome`, `bloom_grave_statue`, `bloom_burning_log`, `bloom_iron_torch` | **BLOOM** (`BloomProject`) | Community Blood+DOOM mod | `ENEMY_TYPES` + `ENEMY_ARCHETYPE_MAP` (`teleporter`, `aerial_attacker`), `bounty_bloom_reaper`, shrines, Saloon counter, biome flora, dungeon braziers & tomes |
| **Ashes 2063 Wasteland Pack (7 Spr)** | `ashes_raider_{w1,w2,atk,dead}`, `ashes_medkit`, `ashes_armor`, `ashes_barrel` | **Ashes 2063 Enriched** (`Ashes2063Enriched.pk3`) | Vostyok / ReformedJoe — local non-commercial only (upstream commercial-heritage caution) | `ENEMY_TYPES` (`ranged_shooter`), `bounty_ashes_raider`, `ashes_medkit` bandage/heal item, `ashes_scavenger_mail` armor, Hotel & Main St props |
| **Beautiful-Doom VFX & Torches (5 Spr)** | `bd_torch_red`, `bd_torch_blue`, `bd_muzzle_flash`, `bd_spark`, `bd_casing` | **Beautiful-Doom** (`Z_BDoom`) | **GNU GPLv3** (Agent_Ash original VFX) | Main St & Shrine/Dungeon torches + live hitscan gunfire `fxBursts` (`bd_spark`, `smoke_puff`, `bd_casing` in `main.js`) |
| **Hideous Destructor Tactical Gear (3 Spr)** | `hd_ammo_355`, `hd_ammo_776`, `hd_tactical_vest` | **Hideous Destructor** | Open-source original sprites | Jail & Gunsmith interior displays, `hd_tactical_cuirass` armor, `ITEM_CATALOG` ammo + bleeding trauma (`bleedRate`, `[H]` `applyBandage()`, HUD indicator) |
| **DOOMRL Arsenal 1.1.5 Gear (4 Spr + 3 Assemblies)** | `drla_armor_green`, `drla_armor_blue`, `drla_boots_steel`, `drla_boots_tactical` | **DOOMRL Arsenal 1.1.5** | User-staged archive (non-commercial) | Gunsmith interior displays, `ARMOR_CATALOG`/`BOOTS_CATALOG` icons, `[PP]` Elephant Gun / `[PT]` Shredder Coachgun / `[TT]` Silenced Revolver assemblies |
| **Fistful, Survivalism & DFU Props (10 Spr + 11 Replacements)** | `fist_chicken`, `fist_rat`, `fist_grass_tuft`, `fist_church_bell`, `fist_tnt_box`, `fist_sheriff_npc`, `fist_beggar_npc`, `dfu_statue_bronze`, `dfu_statue_reaper`, `dfu_village_banner`, replaced `cow` (Survivalism hog), `loot_satchel`, `smoke_puff`, `lantern`, `hex_trap`, `gravestone`, `grave_cross`, `shrine_altar`, `furnace`, `bedroll`, `di_trap_spikes` | **Fistful**, **Survivalism**, **DFU (`rmb-resource-pack`, `beautiful-villages`)**, **BLOOM**, **Ashes 2063** | Community / MIT / CC-BY / DFU open-source | Dustwater street life, corral hog & chickens, bell frame, town banners, shrines, dungeon guardians, and realistic prop replacements |

---

## Authentic Mod Asset Expansion (2026-11-26 — 100% Real User-Provided Sources; ZERO AI Assets)
All 21 AI-generated sprites from commit `41d4cd9` and `tools/process_weird_west_assets.py` were permanently removed. Replaced with **34 authentic sprites (`116.9 KB`) + 3 authentic interior wall textures (`7.7 KB`)** extracted directly via `tools/extract_real_mod_assets.py` from the user's real staged mod sources (`spr_manifest.json` -> `253` sprites, `325` GPU textures, `0` AI assets, `0` failed loads).

| Asset Key(s) | Exact Source Mod | Original Source File(s) | Size | In-Game Placement & Usage |
|---|---|---|---|---|
| `bloom_beast_w1/w2/atk/dead` | **BLOOM** (`BloomProject`) | `Monsters/Blood/Beast/BESWA1,BESWC1,BESCG1,BESDF0.png` | 14.8 KB | Weeping Cross, Pine Timber, Bounty Contract #1 (`Blood Beast Stalker`) |
| `bloom_phantasm_w1/w2/atk/dead` | **BLOOM** (`BloomProject`) | `Monsters/Blood/Phantasm/PHANA1,PHANC1,PHANI1,PHANO0.png` | 21.3 KB | Tempio Diablo, Eschaton Monolith, Bounty Contract #2 (`Scythe Phantasm`) |
| `bloom_tchernobog_w1/w2/atk/dead` | **BLOOM** (`BloomProject`) | `Monsters/Blood/Tchernobog/TCHRA1,TCHRD1,TCHRJ1,TCHRQ0.png` | 27.9 KB | Eschaton Monolith Boss, Bounty Contract #3 (`Tchernobog, The Dark God`, `460 HP`) |
| `bloom_gargoyle_w1/w2/atk/dead` | **BLOOM** (`BloomProject`) | `Monsters/Blood/Gargoyles/BGARA1,BGARC1,BGARG1,BGARR0.png` | 19.4 KB | Tempio Diablo & Eschaton Monolith flying winged gargoyle |
| `bloom_chandelier` | **BLOOM** (`BloomProject`) | `Lights/OILMA0.png` (`46×128`) | 1.5 KB | Hanging brass candle chandelier inside enterable Saloons & Hotels |
| `bloom_candelabra` | **BLOOM** (`BloomProject`) | `Lights/XANDA0.png` (`26×45`) | 1.2 KB | Lit brass 3-candle candelabra on Saloon bar, poker table, and General Store counter |
| `bloom_street_lamp` | **BLOOM** (`BloomProject`) | `Lights/XLP2A0.png` (`15×75`) | 1.2 KB | 4 grounded cast-iron oil street lamps lining Main Street of every frontier town |
| `bloom_life_leech` | **BLOOM** (`BloomProject`) | `Items/LLSPA0.png` (`16×82`) | 1.4 KB | `relic_life_leech` (`Cabal Life Leech Staff`, `+25%` Occult Firepower) |
| `fist_swing_doors` | **A Fistful of GZDoom** | `textures/SALDOR1.png` (`64×110`) | 2.8 KB | Authentic slatted batwing saloon swinging doors across enterable Saloon entrances |
| `fist_whiskey_bottle` | **A Fistful of GZDoom** | `sprites/Whiskey/whisA0.png` (`12×28`) | 1.1 KB | Whiskey bottles placed on Saloon bar counter & poker tables + Inventory icon |
| `fist_wanted` & `fist_bottles` | **A Fistful of GZDoom** | `hires/WANTED1.png`, `hires/BOTTLES.png` | (existing tex) | Mounted on real 3D timber-frame Frontier Bounty Board & Saloon back-bar shelf wall |
| `dbp_saloon_pic`, `dbp_gun_rack`, `dbp_bank_safe` | **DBP30** (`DBP30.WAD`) | `MFPANPIC.png`, `MFGUNS.png`, `MFSAFE.png` | 7.7 KB | Saloon framed painting, General Store Winchester gun rack, Sheriff's Jail steel safe |
| `drla_hells_reign` | **DOOMRL Arsenal 1.1.5** | `weapons/demonic/hellsreign/HELRA0.png` | 5.8 KB | `wep_drla_hells_reign` (`Hell's Reign Demonic Relic`, Tchernobog Boss Bounty Reward) |
| `drla_mod_power/bulk/agility/tech/exotic` | **DOOMRL Arsenal 1.1.5** | `modpacks/{PMOD,BMOD,AMOD,TMOD,SMOD}A0.png` | 4.9 KB | Inventory & Workbench icons for `[P]`, `[B]`, `[A]`, `[T]`, `[S]` Modpacks |
| `ccard_01/02/04/05/06/15` | **Corruption Cards v5.5** | `graphics/cards/CARD{01,02,04,05,06,15}.png` | 16.5 KB | Authentic Corruption Omen Card artwork rendered in Quests & Omens Ledger |

---
 (UNIFIED OPEN-WORLD RPG)

**Canonical Repository:** `/home/user/doom-demo`  
**Recovery Checkpoint:** Branch `backup/pre-master-brief` @ commit `aee8c9beed41a9374256a3ba2da02164347ad0b6`  
**Asset Pipeline Script:** `tools/build_unified_assets.py` -> `web/openworld/assets/`

---

## Classification Legend
- **Class 1 — Directly Reusable:** Binary/text assets extracted and loaded directly in the unified WebGL2 runtime.
- **Class 2 — Reusable After Conversion:** Doom `.lmp` patches, `.voc` sounds, `.wav`/`.mp3`/`.ogg` audio, or multi-layer sprites decoded via `PLAYPAL` / `ffmpeg` / PIL into RGBA PNGs & Vorbis OGGs.
- **Class 3 — Mechanics / Algorithms Adapted:** Gameplay state machines, world-gen pipelines, PSprite overlays, dialogue graphs, parry/slide physics, and loot/colony logic reimplemented faithfully in our JS/WebGL2 architecture.
- **Class 4 — Technical Reference Only:** Studied locally for architecture/algorithms; zero proprietary assets redistributed.
- **Class 5 — Incompatible / Restricted:** Documented with exact technical or licensing reason.

---

## 1. High Noon Drifter v1.2c (`web/cowboy/hnd_gunslinger.pk3`, 25 MB, 2,303 entries)

| Asset / Script Group | Actual Source Path in Archive | Class | License / Provenance | Unified Integration |
|---|---|---|---|---|
| 10 First-Person Weapon Sprite Sets | `sprites/0-whip..8-basilissa/*.png` (147 frames) | **1** | HND v1.2c (TerminusEst13 / community mod pack) | Extracted to `assets/hnd/` with exact Doom `grAb` offsets (`hnd_manifest.json`). |
| Weapon & Character ZScript | `zactors/weapons/wep0-whip.zsc`, `wep2-revolver.zsc`, `wep3-winchester.zsc`, `wep4-coachgun.zsc`, `wep5-smgs.zsc`, `wep0-bow.zsc`, `wep1-boomerang.zsc`, `wep6-bombs.zsc`, `wep7-staff.zsc`, `wep8-basilissa.zsc`, `zactors/player.zsc`, `zactors/items/quickdraw.zsc` | **3** | ZScript (GZDoom-specific VM) | Adapted faithfully in `gameplay/hndWeapons.js` (12 slots, whip alternating lash & projectile deflection, dual SMG independent PSprite layers, Quickdraw slow-time, hat throw, boomerang loot-fetch, combat slide, Mask of Basilissa). |
| Weapon & Ability Audio (`.voc`/`.ogg`) | `sounds/weapons/*.voc`, `sounds/drifter/*` (33 clips) | **2** | HND v1.2c | Transcoded via `ffmpeg` to Vorbis `.ogg` in `assets/sfx/hnd_*.ogg`. |
| Projectile & Fire FX Sprites | `sprites/fire/CFCFA0..D0.png`, hat, boomerang, arrow, grenade, explosion | **1** | HND v1.2c | Extracted to `assets/spr/proj_*.png`, `fx_*.png`, and composited into animated real `campfire.png` / `campfire_f2.png`. |
| GZDoom `SBARINFO`/`MENUDEF`/IWAD patches | `sbarinfo.txt`, `zactors/iwad/*.zsc` | **5** | Incompatible: GZDoom engine-only HUD/IWAD bindings | Replaced by unified `ui/westernHud.js`. |

---

## 2. A Fistful of GZDoom (`web/cowboy/fistful_world.pk3`, 33 MB, 2,270 entries; original `FISTFUL250519.pk3`, 382 MB) & A Fistful of Doom (1995)

| Asset / Script Group | Actual Source Path | Class | License / Provenance | Unified Integration |
|---|---|---|---|---|
| Western Building Textures & Signs | `textures/add/WE70*`, `WE71*`, `TRACKLR/UD`, saloon/bank/general/gunsmith/hotel/jail/wanted/corral/planks | **1** | Fistful of GZDoom / 1995 Fistful of Doom heritage | Extracted to `assets/tex/fist_*.png` (`19` Western storefront & rail textures) used across Dustwater, El Passo, Sunrise, Fort Rio Lobo, and generated settlements. |
| Western Actors, NPCs & Wildlife | `sprites/` (Bandito, Rowdy, Gunslinger, Zeke, Wraith, Maulotaur, Sheriff, Townsfolk, Chicken, Rattler, Crow `BBRDA1`, `TBOXA0.png`, `phosfire/FLBE*`) | **1/2** | Fistful of GZDoom | Extracted to `assets/spr/fist_*.png` (40 animated actor frames + props + real wooden crate `TBOXA0`). |
| Environmental Foley & Saloon Piano | `sounds/DSSALOON.lmp`, `WIND3.lmp`, `DSBELL.lmp`, `Terrain/DSDRIP.lmp`, `bird/BMPESIT.lmp`, `horse.lmp`, `waterfal.lmp`, `DSLGFIRE.lmp` | **2** | Fistful of GZDoom | Transcoded from Doom DMX `.lmp` to Vorbis `.ogg` in `assets/sfx/` for spatialized Saloon piano & biome/weather/cave environmental audio. |
| Fistful Settlement Design (`El Passo`, `Faceful of Taccos`, `Rio Lobo`, `Fort Cinder`) | `INFO.TXT`, `MAPINFO.DEC`, `DECORATE.DEC` | **3** | Design reference | Populates connected regions in `worldConfig.js` & `settlementBuilder.js` (NOT separate campaign maps). |
| MD3 3D Models & `MODELDEF` | `models/players/wq_female1/*`, `models/switches/*` | **5** | Incompatible: Quake 3 MD3 binary format & GZDoom `MODELDEF` | Represented via unified WebGL2 billboard sprites & batched 3D box architecture. |

---

## 3. DBP30: The Magnificent Five (`/opt/cowboy-work/references/dbp30/DBP30.WAD`, 6.1 MB; converted in `/opt/cowboy-work/dbp30_converted/` & `web/cowboy/weird_west.pk3`)

| Asset / Script Group | Actual Source Path | Class | License / Provenance | Unified Integration |
|---|---|---|---|---|
| 8 Multi-Frame Enemy Classes | `dbp30_converted/sprites/` (`MF_Outlaw`, `MF_RenegadeDeputy`, `MF_GatlingBandito`, `MF_Desperado`, `MF_DesertDemon`, `MF_Cannonier`, `MF_CursedGunslinger`, `MF_BlackHandBurt`) | **2** | DBP30 community project (Doom `.lmp` decoded with Freedoom `PLAYPAL`) | 32 RGBA frames (`assets/spr/dbp_*.png`) active across Sunrise Mesa, Chaco Canyon, Tempio Del Diablo, Fort Rio Lobo & Corbucci Stronghold. |
| Western Props & Architectural Patches | `wagon`, `horse_bay`, `horse_pinto`, `poker_table`, `oak_barrel`, `tnt_barrel`, `telegraph_sp`, `frontier_dog`, `siesta_npc`, `cow`, `vulture`, `snake_oil`, `turkey_food`, `grave_cross`, `shrine_cross`, `cactus_tall`, `cactus_flwr`, `dbp_hotel`, `dbp_jail`, `dbp_corral` | **2** | DBP30 community project | Extracted directly to `assets/spr/` & `assets/tex/`; shootable chain-explosive TNT barrels live in forts & dungeons. |
| All 5 DBP30 Maps (`MF01..MF05`) | `maps/MF01.wad..MF05.wad`, `manifest.json` | **3** | DBP30 | Integrated geographically into the single continuous frontier (MF01 Sunrise Mesa, MF02 Tempio Del Diablo + crypt, MF03 Chaco Canyon + cave, MF04 Fort Rio Lobo, MF05 Corbucci Stronghold + cellar). |
| DBP30 MIDI Tracks (`MF_MUS01..05`) | `music/MF_MUS01.mid..05.mid` | **4** | Standard MIDI | Preserved in archive; regional audio uses human-composed Survivalism OGGs + Fistful spatial piano. |

---

## 4. Survivalism (`/opt/cowboy-work/research_repos/survivalism` & `survivalism-tools`)

| Asset / Script Group | Actual Source Path | Class | License / Provenance | Unified Integration |
|---|---|---|---|---|
| Felling Axe & Pickaxe Base Sprites | `src/sprites/weapons/axe/AXEGA0..J0` (10 frames) | **1/2** | Survivalism (`src/CREDITS`: Axe by TheMightyHeracross, Blue Shadow, Mike12, scalliano) | Axe extracted directly; Pickaxe (`pkxga0..j0`) rebuilt cleanly on the real wooden handle with properly foreshortened forged-iron pick head matching every swing angle. |
| Construction, Crafting, Furnace, Chest, Ore, Firewood & Sapling Sprites/Textures | `src/sprites/CRFTA0`, `BOX1A0`, `BOX2A0`, `FURNY.png`, `SEEDA0..C0`, `construction/firewood/LOG2A0.png`, `vegetation/minerocks/IRRKA0.png`, `SCRKA0.png`, `vegetation/smalltreesandbushes/*`, `src/models/tool-craft.png`, `tool-furnace.png`, `cube-wood.png`, `cube-stone.png`, `bed.jpg` | **1/2** | Survivalism (`src/CREDITS`: `bed.jpg` CC-BY Sitters Electronics; wood planks CC0 Fission9; Daggerfall foliage; Captain Toenail/Raven) | Replaces ALL ugly legacy placeholders (`campfire`, `workbench`, `crate`, `bedroll`, `shrine_altar`, `ore_iron/silver/coal`, `sapling_1..3`)! |
| Human-Composed Exploration & Combat Music | `src/music/day1.ogg`, `night1.ogg`, `mountain.ogg`, `boss1.ogg`, `boss2.ogg`, `theme.ogg` | **2** | Composed by `gify` for Survivalism (`src/CREDITS`, MIT/open-source mod repo) | Transcoded to compact 48kbps Vorbis in `assets/music/` powering regional/night/mountain/combat/boss soundtrack (NOT repetitive cowboy music, zero AI music!). |
| Nature & Survival Audio | `src/sounds/nature/ambi1.ogg`, `ambi2.ogg`, `swamp1.ogg`, `axe/*`, `ROCKS`, `TREEBRK`, `construction/*` | **2** | Survivalism (`src/CREDITS`) | Extracted to `assets/sfx/surv_*.ogg` & `amb_*.ogg`. |
| Construction, Mining, Trees, Colonies & Crafting Scripts | `DECORATE.BOXPLACER`, `DECORATE.CBOX`, `DECORATE.CKIT`, `DECORATE.CRAFTING`, `DECORATE.FURNACE`, `DECORATE.MINING`, `DECORATE.MONSTERSPAWNER`, `DECORATE.LOOTSPAWNER`, `crafting.acs`, `baddies.acs`, `doomzgame.acs`, `Surivalism Mapping Notes.txt` | **3** | Survivalism ACS/DECORATE (Zandronum multiplayer architecture) | Adapted cleanly to single-player persistent world: 3D ghost blueprint preview, grid/angle rotation, placement validation, dismantling, sapling growth, MineManager persistent ore deposits, Vagrant Colonies territorial expansion! |
| Malformed Asset: `CRW1A0B0.png` | `src/sprites/monsters/crow/CRW1A0B0.png` | **5** | Incompatible: corrupted PNG header (`UnidentifiedImageError`) | Substituted with Fistful authentic `BBRDA1` (`crow_bird.png`). |

---

## 5. Original Browser Doom Demos, DOOM Infinite, DOOMablo, Daggerfall, Minecraft, Luanti & ULTRAKILL

| Resource | Location / Source | Class | License / Permission Status | Role in Unified Project |
|---|---|---|---|---|
| Chocolate Doom WASM + Custom `E1M1` WAD | `web/chocolate-doom.js`, `chocolate-doom.wasm.gz`, `doom-demo.wad.gz`, `web/classic.html`, `tools/build_level.py`, `tools/build_iwad.py`, `tools/patch_chocolate_doom.py` | **1** | GPL-2.0 / Original project work | Fully preserved in repository (unmodified working Chocolate Doom WASM build & custom map toolchain). |
| GZDoom 4.11.3 WASM + `weird_west.pk3` | `web/cowboy/gzdoom.js`, `gzdoom.wasm.gz`, `weird_west.pk3`, `freedoom2_slim.wad.gz`, `game/zscript/`, `tools/build_weird_west.py` | **1** | GPL-3.0 / BSD-3 (Freedoom) | Preserved in repository as canonical source pack & reference toolchain. |
| Realm667 Supernatural Actors | `/opt/cowboy-work/references/realm667/` & `weird_west.pk3` | **2** | Realm667 community assets | 24 animated RGBA frames (`r667_ghoul`, `cultist`, `shadow`, `priest`, `incarnate`, `hellhound`). |
| DOOM Infinite (`demo 0.978.6`) | ModDB download blocked by Cloudflare HTTP 403 in headless sandbox; verified mechanics from public documentation + companion **DOOMablo** (`sidav/doomablo`) | **3/4** | ModDB demo proprietary pack; DOOMablo open-source repo | Curse/Omen escalation, DynaMap expedition mutations, weapon modpacks, tradeoff artifacts, elite monster affixes (`Anger`, `Drain`, `Thorns`, `Venomous`, `Horde`), weighted 6-tier rarity (`600/200/80/20/7/1`), and Normal/Rare/Legendary location tiers implemented in `doomInfiniteDirector.js` & `locationPrefabs.js`. |
| Daggerfall Unity & Daggerfall Online (`daggerfall-js-source`) | `/opt/cowboy-work/research_repos/daggerfall-unity` & `daggerfall-js-source` | **3/4** | MIT-licensed engine source (original Bethesda game data excluded) | Floating-origin chunk streaming, RDB room-hub dungeon composition, seamless exterior/interior travel. |
| DFU-LocationLoader, World of Daggerfall, GIS Construction Set, Beautiful Villages/Cities, RMB Resource Pack, DFU WorldData Editor | `/opt/cowboy-work/research_repos/*` | **3/4** | See `MOD_COMPATIBILITY_REPORT.md` — strict permission compliance! ZERO restricted assets copied! | Adapted reusable `LocationPrefab` + `LocationInstance` + terrain-smoothing architecture (`world/locationPrefabs.js`), GIS road/settlement exclusion masks, organic non-grid town layouts, and multi-archetype dungeon rules (`world/dungeonGenerator.js`). |
| Luanti Mapgen & Minecraft Jigsaw Principles | `/opt/cowboy-work/research_repos/luanti-mapgen/src/mapgen/` | **3/4** | LGPL-2.1 (Luanti); Microsoft Bedrock Jigsaw docs | Deterministic seeded 7-pass generation pipeline, eroded valleys/mesas (`mapgen_valleys.cpp`), heat/humidity biome fields (`mg_biome.cpp`), modular room-port Jigsaw connectors. |
| ULTRAKILL Demo (`Ultrakill-Demo-Unity-Project`) | `/opt/cowboy-work/research_repos/Ultrakill-Demo-Unity-Project/` (`Punch.cs`, `NewMovement.cs`) | **4** | Study reference only — ZERO proprietary code/assets redistributed | Independently reimplemented timed whip parry (`220ms` window, `2x` aim-directed projectile reflection, hitstop freeze, flash, chime, heal) and momentum slide + slope boost + slide-jump! |
| Hakros Enemy Cleaner & GZDoom `p_conversation.cpp` & ZScript PSprite Overlays | Fetched docs + `/opt/cowboy-work/research_repos/gzdoom/src/playsim/p_conversation.cpp` | **3/4** | Reference / GPL/BSD study | Staggered visibility-checked corpse cleanup with 3 grace retries & loot protection; linked multi-node dialogue trees; independent left/right weapon PSprite overlays! |
---
## Repair Brief Asset Rebuild Revision (2026-11-26)
- Rebuilt `web/openworld/assets/` via `tools/build_unified_assets.py` reading `/opt/cowboy-work/originals/fistful/FISTFUL250519.pk3`, `hnd_gunslinger.pk3`, `DBP30.WAD`, and local Survivalism source (`3.11 MB` total, `0` missing textures, `0` failed loads).
- **Totals verified live:** `251` WebGL textures loaded (`40` world textures incl. `bark_pine`, `bark_oak`, `bark_dead`, `stump_top`; `205` sprites incl. articulated `horse_bay_*`/`horse_pinto_*`, `town_dog_1..3`, `dog_*`, `crow_*`, `hawk_*`, `fist_rattler_*`, `tree_stump{,_pine,_dead}`, `loot_satchel`, `hex_trap`, `smoke_puff`), `171` HND/Survivalism weapon PNGs, `60` SFX/ambience OGGs (incl. `rat_bite`, `dog_*`, `crow_*`, `hawk_screech`, `bird_die`), `6` human-composed music OGGs.
- Unused gitignored GZDoom WASM binaries archived to `/opt/cowboy-work/backups/gzdoom_wasm_backup/`, keeping repo cleanly at `118 MB`.
