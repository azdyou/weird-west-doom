# ASSET PIPELINE & AUTHENTIC MOD INTEGRATION — THE WEIRD WEST

## Standing Asset Policy (Strictly Enforced)
- **Zero AI-Generated Assets:** All 21 AI-generated sprites created in commit `41d4cd9` and `tools/process_weird_west_assets.py` have been permanently removed.
- **100% Authentic User-Provided Mod Sources:** Every sprite, texture, weapon, prop, sound, and music track in `web/openworld/assets/` is extracted directly from the real community mod archives and repositories staged under `/opt/cowboy-work/`.
- **Exact Pixel Fidelity:** Sprites retain their authentic retro hand-drawn pixel art, original aspect ratios, and clean alpha transparency (`tools/extract_real_mod_assets.py`, `tools/build_unified_assets.py`).

## Active Extraction Pipeline (`tools/extract_real_mod_assets.py`)
1. Read genuine `.png` / `.lmp` sprites and textures directly from `/opt/cowboy-work/` (`BloomProject`, `extracted/fistful`, `dbp30_converted`, `extracted/doomrl_arsenal`, `extracted/corruption_cards`, `extracted/hnd`, `extracted/doom_infinite_098`, `references/realm667`, `research_repos/survivalism`).
2. Trim transparent margins cleanly (and for `Fistful` `SALDOR1.png`, key the pure-black doorway void to alpha `0` so the saloon interior is visible above/below the batwing doors).
3. Save lossless indexed-palette PNGs (`<= 255` colors + exact transparency index) and register exact `src` and `orig` provenance in `web/openworld/assets/spr/spr_manifest.json`.
4. Visually inspect both extracted contact sheets and live Chromium Playwright in-game renders (`test_master_directive_weird_west.py`).

## Integrated Authentic Asset Families
| Source Mod | Integrated Assets | Footprint | Status |
|---|---|---|---|
| **BLOOM** (`BloomProject`) | 16 animated monster frames (`bloom_beast`, `bloom_phantasm`, `bloom_tchernobog`, `bloom_gargoyle`), 3 lighting props (`bloom_chandelier`, `bloom_candelabra`, `bloom_street_lamp`), 1 occult relic (`bloom_life_leech`) | 85.4 KB | `Verified complete` |
| **A Fistful of GZDoom** (`FISTFUL250519.pk3`) | `fist_swing_doors` (`SALDOR1.png`), `fist_whiskey_bottle` (`whisA0.png`), `fist_wanted` (`WANTED1.png` on 3D Bounty Board), `fist_bottles` (`BOTTLES.png` back-bar wall), plus 39 sprites, wildlife, horses, dogs, textures | ~1.4 MB | `Verified complete` |
| **DBP30: The Magnificent Five** (`DBP30.WAD`) | `dbp_saloon_pic` (`MFPANPIC.png`), `dbp_gun_rack` (`MFGUNS.png`), `dbp_bank_safe` (`MFSAFE.png`), plus 53 Western outlaw/prop sprites & facades | ~0.9 MB | `Verified complete` |
| **DOOMRL Arsenal 1.1.5** (`doomrl_arsenal_1.1.5.pk3`) | `drla_hells_reign` (`HELRA0.png` boss trophy relic) + all 5 consumable Modpacks (`drla_mod_power/bulk/agility/tech/exotic` from `PMOD/BMOD/AMOD/TMOD/SMOD`) | 10.7 KB | `Verified complete` |
| **Corruption Cards v5.5** (`corruptioncards.pk3`) | 6 authentic Omen Card illustrations (`ccard_01/02/04/05/06/15` from `CARD01..CARD15.png`) | 16.5 KB | `Verified complete` |
| **High Noon Drifter v1.2c / DOOM Infinite / Realm667 / Survivalism** | 171 HND weapon frames, 24 Realm667 undead/occult sprites, 21 Survivalism props/flora, 13 DOOM Infinite sprites + 22 dungeon textures, 105 SFX + 6 music OGGs | ~4.8 MB | `Verified complete` |
