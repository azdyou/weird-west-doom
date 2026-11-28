# ASSETS/ASSET_CONVERSION_LOG.md — Asset Transcoding & Optimization Log

- **2026-11-28 — Native GZDoom WASM Audio Transcoding (`tools/build_cowboy_assets.py`):**
  - `hnd_gunslinger.pk3`: 197 hero weapon/player SFX -> 16-bit Signed PCM Creative `.voc` @ 22050 Hz (5.61 MB zipped); 309 other SFX -> TPDF-dithered Doom DMX `.lmp` (6.22 MB zipped); 3 `.ogg` music tracks -> General MIDI `.mid`.
  - `fistful_world.pk3`: 160 loose `.ogg`/`.wav` SFX -> TPDF-dithered Doom DMX `.lmp` (3.96 MB zipped); 70+ embedded `.ogg`/`.wav`/`.flac`/`.mp3` lumps across 11 nested `.wad`s -> DMX `.lmp`; 2 `.ogg` music tracks -> General MIDI `.mid`.
- **2026-11-28 — Realm667 Supernatural Actor Curation (`tools/build_weird_west.py`):**
  - Extracting 6 approved Realm667 actors (`UndeadPriest`, `UndeadHunter`, `Cultist/Thrall`, `Nightshade`, `TorturedSoul`, `Shade`) cleanly into `weird_west.pk3` with zero class-name or sprite-name collisions against Fistful/HND.
  - Converting all bundled Realm667 `.ogg` and `.wav` sounds into WASM-native 22050 Hz TPDF-dithered Doom DMX `.lmp` so every supernatural enemy's sight/attack/pain/death sound plays in the browser.
  - Generating retro pixel-art 2D sprites (`32×32` to `64×64` nearest-neighbor PNGs) for Survival Nodes & Constructions (`WW_IronVein`, `WW_SilverVein`, `WW_BrimstoneVein`, `WW_EldritchVein`, `WW_TimberPile`, `WW_SageBush`, `WW_Workbench`, `WW_StashChest`, `WW_Barricade`, `WW_Campfire`, `WW_TrailSign`, `WW_ShortcutGate`).
