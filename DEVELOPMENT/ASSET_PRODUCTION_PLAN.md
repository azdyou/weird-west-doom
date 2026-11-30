# ASSET PRODUCTION PLAN & PIPELINE — THE WEIRD WEST

## Visual Target Specification
- **Art Style:** Cohesive 1997 retro first-person shooter painterly pixel art (Monolith *Blood* + *DOOM* + Weird West cosmic horror).
- **Palette:** Sun-bleached dust ochre, weathered mahogany, oxidized iron, antique brass, warm lantern amber, and eerie emerald/gold occult accents.
- **Technical Standards:** Clean `#FF00FF` chroma flood-fill + 2-pass edge de-fringing (`0` pink fringe pixels verified), tight alpha crop, exact natural pixel aspect ratios preserved in 3D world quads, indexed palette PNG (`128–192` colors, `2–10 KB/sprite`).

## Production Pipeline (`tools/process_weird_west_assets.py`)
1. Generate raw isolated sprites outside git (`/opt/cowboy-work/raw_ai_assets/`).
2. Inspect every raw asset visually before keying; reject/regenerate defects.
3. Run deterministic flood-fill chroma keying, interior cutout cleanup, edge de-fringing, aspect-preserving downscale (`<= 192px`), animation-frame derivation (`_w1`, `_w2`, `_atk`, `_dead`), palette quantization, and `spr_manifest.json` registration.
4. Inspect processed contact sheet visually on checkerboard background, then inspect live in-game screenshots via Playwright.

## Coherent Asset Families & Status
| Asset Family | Integrated Count | Footprint | Status |
|---|---|---|---|
| Weird West Cosmic Horror Bestiary (`eldritch_wendigo`, `hollow_preacher`, `star_leviathan` + `_w1/_w2/_atk/_dead`) | 15 sprites | 97.6 KB | `Verified complete` |
| Frontier Town & Saloon Interior Props (`bounty_board`, `saloon_chandelier`, `saloon_bottles`, `saloon_swing_doors`, `street_lamp`) | 5 sprites | 23.0 KB | `Verified complete` |
| Cosmic Horror Trophy Weapon Relic (`biomech_repeater`) | 1 sprite | 3.0 KB | `Verified complete` |
| Existing Mod-Integrated Frontier Sprites, Textures & HND Weapons | 219 sprites + 63 tex + 171 HND | 4.8 MB | `Verified complete` |
| Dedicated First-Person Viewmodel Frames for Void-Spine Repeater | 0 frames | — | `Not started` |
| Regional Interior Props (Bank Vault Safe, Chapel Organ, Telegraph Desk) | 0 sprites | — | `Not started` |
