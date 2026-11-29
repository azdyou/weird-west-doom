# High Noon Drifter v1.2c + Guns of Eschaton Integration Report

**Primary Modules:** `web/openworld/gameplay/hndWeapons.js`, `web/openworld/ui/westernHud.js`, `web/openworld/main.js`, `web/openworld/engine/audio.js`  
**Asset Pack:** `web/openworld/assets/hnd/` (`147` HND PNGs + `hnd_manifest.json`) & `web/openworld/assets/sfx/hnd_*.ogg` (`31` clips)

---

## 1. Original Multi-Frame Sprite & `grAb` Offset Preservation

Zero placeholder or static canvas gun cutouts were used. `tools/build_unified_assets.py` parsed every PNG's `grAb` offset chunk directly out of `web/cowboy/hnd_gunslinger.pk3` and exported all **31 original High Noon Drifter animation sequences** (idle, fire, alt-fire, cock, reload, spin, quickdraw, hat-throw, and Basilissa frames) into `hnd_manifest.json`.

In `westernHud.js`:
- Standard Doom `320×200` frames (`w <= 260 && h <= 165`) render with nearest-neighbor pixel fidelity (`imageSmoothingEnabled = false`) using their authentic `grAb` offsets (`x = doomLeft + (-xoff) * scale`, `y = (-yoff) * scale + statusbarShift`), compensating cleanly for classic Doom's 32px bottom statusbar so wrists and gunstocks anchor flush to the viewport bottom without floating gaps (verified in `uw_02_dustwater_hnd_revolver.png`, `uw_03_hnd_winchester_hat.png`, `uw_07_fistful_el_passo.png`, and `uw_08_dbp30_tempio_dungeon.png`).
- Hi-res/wide HND frames (`bow`, `staff`, `basilissa`) scale proportionally to viewport bottom-center with walk bob, recoil kick, and `-14%` camera roll during Combat Slides.

---

## 2. All 10 High Noon Drifter Weapons + Special Character Mechanics Verified

| Feature | Keybind | Real Implementation & Gameplay Effect |
|---|---|---|
| **Corzo's Bullwhip + Projectile Deflection** | `1` · `LMB`/`RMB` | Multi-frame whip lash (`whip_fire`/`whip_alt`) that strikes close foes AND physically reflects incoming 3D enemy projectiles within `7.5m` back toward enemies for `2.5×` damage (`director.deflectNearbyProjectiles`). |
| **Thunderhawk .45 + Guns of Eschaton Cylinder** | `2` · `LMB` · `F` · `X` · `R` · `V` | 8-chamber individual cylinder (`chambers[0..7]`) tracking `.45 Lead`, `.45 Silver` (`+45%` vs Occult), `.45 Consecrated Salt`, `Spent Casing`, and `Empty` rendered live as an 8-dot cylinder wheel in the HUD. Supports manual hammer cocking (`F`), ammo-type cycling (`X`), spent-casing ejection & reload (`R` with 3-stage open/load/close audio), and revolver gun spin (`V`). |
| **Deadeye Quickdraw** | `Q` | Slows world simulation to `0.28×` (`getTimeScale()`), triggers golden sepia vignette + `hnd_quickdraw_bell`/`slow` audio, paints glowing gold target locks onto enemies near reticle (`uw_06_dbp30_corbucci_combat.png`), and executes burst shots on trigger pull. |
| **Winchester Lever-Shotgun** | `3` | 6-shell buckshot spread with multi-frame lever fire & shell-load reload (`uw_03_hnd_winchester_hat.png`). |
| **Coachgun Double-Barrel** | `4` | Twin-barrel shotgun; `RMB` unleashes both barrels simultaneously (`uw_07_fistful_el_passo.png`). |
| **Dual Bandito SMGs** | `5` | Full-auto twin SMG spray with sustained hold-to-fire and reload sequence. |
| **Returning Boomerang** | `6` | Launches 3D `proj_boomerang` that slices enemies, arcs back to Corzo's hand, AND physically collects distant world loot drops mid-flight! |
| **Frontier Hunting Bow** | `7` | Launches silent 3D `proj_arrow` projectiles benefiting from `1.75×` Blood West crouch stealth ambush crits. |
| **Frontier Grenades** | `0` | Bouncing 3D `proj_grenade` with splash damage (`95` dmg, `9m` radius) that chain-detonates DBP30 TNT barrels. |
| **Dark Occult Staff** | `-` | Fires blazing 3D `fx_flame` occult bursts (`uw_08_dbp30_tempio_dungeon.png`). |
| **Mask of Basilissa** | `=` / `B` | Awakens 18s crimson-gold overdrive aura granting `+25%` movement speed and `+60%` weapon damage. |
| **Hat Throw Enemy Distraction** | `G` | Throws 3D `proj_hat` (`uw_03_hnd_winchester_hat.png`) onto the frontier ground; nearby outlaws within `26m` break off pursuit and walk over to investigate the hat! Press `G` again to retrieve it. |
| **Combat Slide** | `WASD + C` | High-speed `15.5 m/s` low-camera (`0.92m` eye height) tilted-viewmodel gunslinger slide costing stamina with `hnd_combat_slide.ogg`. |

---

## 3. Transparent Engine Adaptation Note

High Noon Drifter originally runs inside GZDoom's ZScript actor VM (`ACS`/`ZScript` weapon state ticks and 2.5D sectors). To fuse it seamlessly into the continuous 3D WebGL2 open world without splitting the game into a separate GZDoom launcher mode, every HND weapon's state machine, animation timings, `grAb` offsets, audio cues, and special mechanics (Quickdraw, Whip deflection, Boomerang loot fetch, Hat distraction, Combat Slide, Gun Spin, Basilissa) were faithfully re-implemented in `hndWeapons.js` & `main.js` using the **actual extracted HND sprites and sounds**.
