# Asset Provenance, Licensing & Registry

**Runtime Asset Directory:** `web/openworld/assets/` (`3.50 MB` total)  
**Builder Pipeline:** `tools/build_unified_assets.py` (deterministic asset extraction, palette-transparency keying, aspect-preserving sizing, and EBU/RMS audio normalization)

---

## 1. Verified Runtime Asset Inventory (`web/openworld/assets/`)

| Category | Path | Verified Count | Notes |
|---|---|---|---|
| **First-Person Weapon Frames (HND)** | `web/openworld/assets/hnd/` | `171` PNGs | Revolver, Coachgun, Lever-Shotgun, Dual SMGs, Rifle, Whip, Axe, Pickaxe, Dynamite, Quickdraw overlays |
| **World & Structure Textures** | `web/openworld/assets/tex/` | `63` PNGs | Desert mesa, redrock, adobe, saloon/bank timber, fort palisades, stone masonry, mine adits, dungeon tiles, rail tracks |
| **World Sprites & Actors** | `web/openworld/assets/spr/` | `232` PNGs | 22 enemy types, friendly townsfolk, horses, calm town dog, birds, flora (`df_tree_oak` pine, `tree_pine` oak, cacti, deadwood), loot satchels, campfires, wagons, barrels |
| **Normalized Sound Effects** | `web/openworld/assets/sfx/` | `105` OGGs | Weapon fire/reload, whip crack/parry, melee/rat bite, explosions, ambient wind/water (`-22.8 dB`), UI/duel bells. **`dog_bark.ogg` permanently deleted and verified absent (`TA01`).** |
| **Adaptive Music Tracks** | `web/openworld/assets/music/` | `6` OGGs | Exploration, town, combat, dusk, dungeon, boss states |

*Total active WebGL2 manifest textures verified loaded at runtime with zero missing keys:* **`288`** (`P03`, `T02`, `TA19`).

---

## 2. Strict Provenance & License Compliance

1. **Zero AI-Generated Assets:** No assets were produced by generative image, 3D, or audio AI models.
2. **Restricted Upstream Mods (`DRLA 1.1.5`, `BLOOM Project`):** Treated strictly as **clean-room design reference only** (stored outside git under `/opt/cowboy-work/`). **Zero** copyrighted sprites, audio files, or ZScript binaries from DRLA or BLOOM were copied into `/home/user/doom-demo`.
3. **Open / Permissive / Mod-Pack Assets:** Retro Western textures, sprites, and SFX originate from verified community/open-license sources documented in `THIRD_PARTY_LICENSES.md` and `DEVELOPMENT/MASTER_ASSET_REGISTRY.md` (`Freedoom`, `DBP30`, `A Fistful of GZDoom`, `High Noon Drifter`, `Survivalism` MIT, OpenGameArt / CC0 / CC-BY).
4. **Repository Size Compliance:** Preserving the original `web/cowboy/` and `web/chocolate-doom*` artifacts while optimizing QA screenshot compression keeps total repo footprint cleanly **`<= 125 MB`** (`T50_repo_size_and_clean_provenance`).
