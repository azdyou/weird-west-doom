# THE WEIRD WEST — Visual Asset Integration & Quality Audit

**Palette & Aesthetic Standard:** `ASSETS/PALETTE_AND_MATERIAL_GUIDE.md`  
**Contact Sheets Audited Visually:** `ASSETS/CONTACT_SHEETS/` (10 rendered sheets inspected pixel-by-pixel via `read_file`).  
**Master Packager:** `tools/build_weird_west.py` -> `web/cowboy/weird_west.pk3` (**5.53 MB**).

---

## 1. Integrated Asset Inventory by Source

| Source Archive / Generator | Integrated Assets | Target Namespace / Path in `weird_west.pk3` | Visual QA Verification |
|---|---|---|---|
| **DBP30 (*The Magnificent Five*)** (`tools/extract_dbp30.py`) | **5 full maps** (`MF01..MF05`), **99 Western wall/sign/balcony/door/saloon/wanted textures**, **3 panoramic Western skies** (`MFSKY1` Monument Valley Day, `MFSKY2` Canyon Storm, `MFSKY3` Starry Night), **13 Western flats**, **778 Doom-patch `.lmp` sprites** (Cowboys, Banditos, Desperados, Black Hand Burt, Horses, Covered Wagons, Saguaro Cacti, Poker Tables, Barrels, TNT, Telegraph Poles, `MFP1`/`MFPF` Revolver frames + IWAD rotation seeds), **31 DMX SFX**, **5 Western MIDIs** (`MF_MUS1..5`). | `maps/MF01..MF05.wad`, `textures/dbp30/`, `flats/dbp30/`, `sprites/dbp30/`, `sounds/dbp30/`, `music/` | Audited via `ASSETS/CONTACT_SHEETS/dbp30_sprites_01..03.png` and `dbp30_textures_01.png`; live verified in `AFTER_SHOTS/01..15e`. |
| **Survivalism (`asantoni/survivalism`) + Retro Generator** (`tools/generate_retro_assets.py`) | **361 retro 2D pixel sprites**: swinging first-person Woodcutter's Axe (`AXEG A..K`), re-forged 3-tone shaded Miner's Iron Pickaxe (`PKXG A..K`), 11-frame falling Dead Tree (`NTRE A..K`), custom 6-frame standing->notched->leaning->crashing->stump animations for Pine (`WWTP`), Oak (`WWTO`), Juniper (`WWTJ`), 3-stage Iron/Silver/Coal ore veins (`IRRK`/`SCRK`/`COVK`), animated Campfire (`LOG2 A..D`), Workbench (`WWWB`), Anvil (`WWAV`), Iron-Banded Stash Chest (`WWCH A/B`), Oil Lantern (`WWLN A/B`), Mine Cart (`WWMC`), Bedroll (`WWBD`), Spiked Barricade (`WWBR`), Signpost (`WWSG`), Herbs/Shrubs/Rocks, plus **239 retro 2D horror monster frames** (`GHUL`, `INCA`, `SHDW`, `ROTD`). | `sprites/ww/` | Audited via `ASSETS/CONTACT_SHEETS/weird_west_rebuilt_props_tools.png` & live Chromium captures (`02`, `04`, `04b`, `05`, `05b`, `07`, `11`). |
| **Custom Retro Pixel-Art UI & Biome Pack** (`tools/generate_retro_assets.py`) | **24 crisp 32×32 inventory icons** (`WWI_REV`, `WWI_AXE`, `WWI_PICK`, `WWI_LEAD`, `WWI_SILV`, `WWI_SALT`, `WWI_WOOD`, `WWI_IRON`, `WWI_SORE`, `WWI_COAL`, `WWI_HERB`, `WWI_BONE`, `WWI_TONI`, `WWI_FOOD`, `WWI_CAMP`, `WWI_BNCH`, `WWI_CHST`, `WWI_BARR`, `WWI_BEDR`, `WWI_BONT`, `WWI_RELC`, `WWI_KEY1`, `WWI_KEY2`, `WWI_GOLD`), **11 8-character biome flats** (`WW_DIRT1`, `WW_REDDT`, `WW_PLANK`, `WW_GRASS`, `WW_COBBL`, `WW_ROOF1`, `WW_SLATE`, `WW_RAIL`, `WW_RIFT`, `WW_MOSS`, `WW_MUD`), **14 authentic 11025 Hz DMX SFX** (axe chop, tree crash, pickaxe clink, ore break, hammer cock, anvil forge, campfire crackle, UI clicks, loot, level up). | `graphics/ww/`, `flats/ww/`, `sounds/ww/` | Audited via `ASSETS/CONTACT_SHEETS/weird_west_icons_and_flats.png`; live verified in `AFTER_SHOTS/01..14`. |
| **Realm667 Weird West Horrors** (`tools/build_weird_west.py`) | **375 files** merged cleanly: `TorturedSoul` (ZScript), `Nightshade` (ZScript), `UndeadPriest` (DECORATE -> `WW_CursedPreacher`), `Cultist`, `Hellhound`, `UndeadHunter`, `Ghostly`, plus custom `WW_SNDINFO`, `WW_GLDEFS` dynamic point lights, and transcoded DMX audio. | `sprites/r667/`, `sounds/r667/`, `DECORATE`, `ZSCRIPT`, `GLDEFS` | Verified live in `AFTER_SHOTS/03`, `04b`, `06`, `07` with zero missing frames or audio errors. |
| **Fistful of Doom & High Noon Drifter** (Preserved Base PK3s) | Base frontier runtime, High Noon Drifter gunslinger weapons, Whip deflect, Hat decoy, Deadeye Quickdraw, Combat Slide, Western saloon textures & ambient music — 100% preserved untouched. | `web/cowboy/fistful_world.pk3`, `hnd_gunslinger.pk3`, `cowboy_expansion.pk3` | Verified via 4/4 baseline Playwright regression suites passing 100%. |

---

## 2. Rejected Placeholder Assets (Explicitly Excluded)

During our visual contact-sheet QA (`DEVELOPMENT/IMPLEMENTATION_AUDIT.md`), the following low-quality / stub assets were visually caught and **permanently excluded** from all maps and actors:
- **Fistful 3D-Model Stub Sprites (`STN1`, `NOOS`, `WTBL`, `PIAN`, `COFI`):** Render as flat untextured grey circles/silhouettes in Doom 2D mode. Replaced by authentic 2D DBP30 poker tables (`MF_POKER1/2`), whiskey bottle wall shelves (`MFBOTTLE`), wagons, barrels, and custom retro props.
- **Survivalism Minecraft-Block Cubes (`CRFT`, `FURN`):** Boxy voxel blocks clash with 1990s Western sprite art. Replaced by hand-crafted wooden `WW_Workbench` (`WWWB`) and blacksmith `WW_Anvil` (`WWAV`).
- **Repeating Text Wall (`SALOON6`) & Striped Floor Flats (`DRYGRAS1..4`):** Replaced by authentic DBP30 `MFWESTSA` / `MFWEST05` saloon facades and seamless noise-dithered `WW_DIRT1` / `WW_GRASS` / `WW_COBBL` / `WW_REDDT` biome flats.
- **Over-Length Flat Names (`WW_COBBLE`, `WW_REDDRT`):** Exceeded Doom's 8-char flat lump limit; renamed to `WW_COBBL` and `WW_REDDT` so every floor flat resolves with zero checkerboards.
