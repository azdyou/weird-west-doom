# THE WEIRD WEST — DBP30 (*The Magnificent Five*) Integration Report

**Source Archive:** `/opt/cowboy-work/references/dbp30/DBP30.WAD`  
**Extractor / Converter:** `tools/extract_dbp30.py` -> `/opt/cowboy-work/dbp30_converted/`  
**Actor Definitions:** `game/zscript/ww_dbp30_actors.zs` (DoomEdNums `26001..26900`)  
**Live Browser Verification:** `tests/test_weird_west_rebuild.py` (`AFTER_SHOTS/15..15e`)

---

## 1. Full 5-Map Integration & Namespace Collision Prevention

To integrate ALL FIVE original *The Magnificent Five* maps into the shared GZDoom PK3 alongside `freedoom2_slim.wad`, `fistful_world.pk3`, `hnd_gunslinger.pk3`, and `cowboy_expansion.pk3` with **zero texture, flat, sprite, sound, or map-slot collisions**, `tools/extract_dbp30.py` performs deterministic namespace remapping:

| Original DBP30 Map | Integrated Map Slot | Title & Sky | Things / Size | Physical Hub Connection | Live Screenshot Proof |
|---|---|---|---|---|---|
| `MAP01` | `MF01` | **Sunrise** (`MFSKY1`) | `129` things / `275 KB` | West Wagon Road from `WW01` | `AFTER_SHOTS/15_dbp30_magnificent_five_gameplay.png` |
| `MAP02` | `MF02` | **Tempio Del Diablo** (`MFSKY1`) | `240` things / `219 KB` | South Crypt Archway from `WW04` (or `MF01` exit) | `AFTER_SHOTS/15b_dbp30_mf02_tempio_del_diablo.png` |
| `MAP03` | `MF03` | **Chaco Canyon** (`MFSKY2`) | `199` things / `130 KB` | West Canyon Pass from `WW02` (or `MF02` exit) | `AFTER_SHOTS/15c_dbp30_mf03_chaco_canyon.png` |
| `MAP04` | `MF04` | **Assault On Rio Lobo** (`MFSKY2`) | `227` things / `86 KB` | East Border Pass from `WW01` (or `MF03` exit) | `AFTER_SHOTS/15d_dbp30_mf04_rio_lobo.png` |
| `MAP05` | `MF05` | **Corbucci — Black Hand Burt** (`MFSKY3`) | `343` things / `340 KB` | North Canyon from `WW02` (or `MF04` exit) | `AFTER_SHOTS/15e_dbp30_mf05_corbucci.png` |

---

## 2. Remapped Content Pipeline

1. **Textures & Flats (`99` textures, `3` skies, `13` flats):**
   - Every DBP30 custom texture/patch was prefixed cleanly (`MF*`, <= 8 chars) and all `SIDEDEFS`/`SECTORS` across `MF01..MF05` were rewritten automatically so vanilla Doom textures are untouched while every DBP30 facade (`MFWESTSA`, `MFWANTED`, `MFBOTTLE`, `MFGUNS`, `MFJAILBA`, `MFCORRAL`, `MFSKY1..3`) renders natively in BOTH `MF01..MF05` and `WW01..WW04`.
2. **Sprites (`778` `.lmp` sprites + IWAD Rotation Seeding):**
   - Mapped DBP30 sprite prefixes (`POSS->MFPO`, `SPOS->MFSP`, `CPOS->MFCP`, `TROO->MFTR`, `SARG->MFSG`, `HEAD->MFHD`, `SKUL->MFSK`, `FATT->MFFT`, `PISG->MFP1`, `PISF->MFPF`, props -> `MFB1..MFW1`).
   - **Critical Fix Validated on Desktop GZDoom 4.11.3:** Because DBP30 partially overrides certain stock monster frames (e.g., `FATT` frame `J`), `tools/extract_dbp30.py` seeds base rotation frames from `freedoom2_slim.wad` under each mapped `MF**` prefix **before** overlaying DBP30's custom Western sprites -> permanently resolved `R_InstallSprite: Sprite MFFT frame J is missing rotations` (**0 sprite errors**).
3. **Enemies, Boss & World Props (`ww_dbp30_actors.zs`):**
   - Rewrote all `THINGS` in `MF01..MF05` to dedicated Weird West / DBP30 DoomEdNums (`26001..26900`): `WW_MFOutlaw`, `WW_MFDeputy`, `WW_MFDesperado`, `WW_MFBandito`, `WW_MFBlackHandBurt` (`26016`, final bounty boss linked directly to Kenshi World States!), `WW_MFTNTBarrel`, `WW_MFHorseBay`, `WW_MFHorsePinto`, `WW_MFCoveredWagon`, `WW_MFCactusTall`, `WW_MFPokerTable1/2`, `WW_MFTelegraphPole`, plus a `WW_FrontierReturnArch` (`26900`) near every `MF01..MF05` spawn allowing players to ride back to Dustwater Crossing (`WW01`) at any time.
4. **Audio (`31` DMX SFX + `5` Western MIDIs):**
   - All 5 authentic DBP30 Western MIDIs (`MF_MUS1..5`) play seamlessly across `WW01..WW04` and `MF01..MF05` via 44.1 kHz Stereo OPL3 Web Audio (`468` live audio buffers verified, peak `1.000`).
   - All 31 DBP30 DMX sound lumps were verified against `WW_SNDINFO` (`ww/mf/*`) with zero missing sound lump warnings.
5. **Launcher Integration (`web/index.html`):**
   - Added a dedicated **`MF01 · The Magnificent Five`** launcher mission card alongside the featured **`WW01 · The Weird West — Dustwater Crossing (9-Region Frontier)`** card while preserving all original Cowboy and Classic Doom cards intact.
