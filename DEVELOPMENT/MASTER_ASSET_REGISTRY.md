# Master Asset Registry — THE WEIRD WEST

**Extractor Pipeline:** `tools/build_unified_assets.py`  
**Unified Output Directory:** `web/openworld/assets/` (`2.00 MB` total on disk)  
**Runtime Telemetry Verified:** `loadedTextures: 187`, `loadedHndFrames: 167`, `loadedAudioClips: 43`, **0 HTTP 404s**.

---

## 1. First-Person Weapons & Tools (`web/openworld/assets/hnd/` — 167 PNGs, 33 Sequences)

All offsets are preserved verbatim from PNG `grAb` chunks in `web/openworld/assets/hnd/hnd_manifest.json`.

| Slot | Weapon / Tool | Source Archive | Sequences Extracted | Frame Count | Mechanics Wired |
|---:|---|---|---|---:|---|
| `1` | **Corzo's Bullwhip** | High Noon Drifter v1.2c | `whip_idle`, `whip_fire`, `whip_alt` | 15 | Melee crack + live enemy projectile deflection (`RMB` / `LMB`) |
| `2` | **Thunderhawk .45 Revolver** | High Noon Drifter v1.2c + Guns of Eschaton | `revolver_idle`, `revolver_fire`, `revolver_cock`, `revolver_reload`, `revolver_spin`, `revolver_quickdraw` | 35 | 8-chamber Lead/Silver/Salt cylinder, manual hammer cock (`F`), gun spin (`V`), Quickdraw Deadeye (`Q`), reload (`R`) |
| `3` | **Winchester Lever-Shotgun** | High Noon Drifter v1.2c | `winchester_idle`, `winchester_fire`, `winchester_reload` | 17 | Lever-action scattergun with multi-frame reload animation |
| `4` | **Coachgun Double-Barrel** | High Noon Drifter v1.2c | `coachgun_idle`, `coachgun_fire`, `coachgun_reload` | 15 | Single or twin-barrel alt-fire blast with break-open reload |
| `5` | **Dual Bandito SMGs** | High Noon Drifter v1.2c | `smgs_idle`, `smgs_fire`, `smgs_reload` | 13 | Full-auto akimbo spray & magazine reload |
| `6` | **Returning Boomerang** | High Noon Drifter v1.2c | `boomerang_idle`, `boomerang_fire` | 7 | Flying 3D `proj_boomerang` that damages foes & retrieves distant ground loot drops |
| `7` | **Frontier Hunting Bow** | High Noon Drifter v1.2c | `bow_idle`, `bow_fire` | 8 | Silent 3D `proj_arrow` with 1.75× Blood West crouch stealth crits |
| `8` | **Woodsman Felling Axe** | Survivalism (`axeg*`) | `axe_idle`, `axe_fire` | 10 | Real standing tree chopping -> wood chips -> falling tree physics -> stump + timber logs |
| `9` | **Prospector Pickaxe** | Survivalism (`pkxg*`, ghost-cleaned) | `pickaxe_idle`, `pickaxe_fire` | 10 | Real Iron/Silver/Coal ore vein mining -> metallic sparks -> ore drops |
| `0` | **Frontier Grenades** | High Noon Drifter v1.2c | `grenade_idle`, `grenade_fire` | 8 | Bouncing 3D `proj_grenade` with splash blast & TNT barrel chain detonation |
| `-` | **Dark Occult Staff** | High Noon Drifter v1.2c | `staff_idle`, `staff_fire` | 10 | Blazing 3D `fx_flame` occult bursts |
| `=` | **Mask of Basilissa** | High Noon Drifter v1.2c | `basilissa_idle`, `basilissa_fire` | 10 | Demon overdrive transformation (`B`) boosting speed & weapon damage |
| Special | **Corzo's Western Hat** | High Noon Drifter v1.2c | `hat_throw` (+ 3D `proj_hat`) | 9 | Thrown 3D hat (`G`) that physically lands and lures/distracts nearby enemies |

---

## 2. Architectural & World Textures (`web/openworld/assets/tex/` — 35 PNGs, 128×128)

### A Fistful of GZDoom / Fistful of Doom (16 Real Western Textures)
`fist_saloon`, `fist_bank`, `fist_bankwin`, `fist_general`, `fist_gunsmith`, `fist_hotel`, `fist_jail`, `fist_jailbars`, `fist_wanted`, `fist_planks`, `fist_corral`, `fist_bottles`, `fist_woodwin`, `fist_adobe`, `fist_door`, `fist_track`

### DBP30: The Magnificent Five & Weird West Architecture (19 Textures)
`dbp_hotel`, `dbp_jail`, `dbp_corral`, `wood_wall`, `saloon_wall`, `saloon_bar`, `chapel_wall`, `dark_timber`, `adobe_wall`, `bank_stone`, `roof_shingle`, `door_wood`, `mesa_rock`, `cave_rock`, `cobble`, `planks`, `rail_ties`, `rift_stone`, `fence`

---

## 3. Animated Bestiary, Wildlife, Props & Projectiles (`web/openworld/assets/spr/` — 143 PNGs)

Indexed via `web/openworld/assets/spr/spr_manifest.json` (`w1`, `w2`, `atk`, `dead` multi-frame animation sets per actor):

| Group | Source | Actors / Sprites Included |
|---|---|---|
| **DBP30 Outlaws & Horrors (8 actors × 4 frames)** | `dbp30_converted/` (`PLAYPAL`-decoded `.lmp`) | `dbp_outlaw`, `dbp_deputy`, `dbp_gatling`, `dbp_desperado`, `dbp_demon`, `dbp_cannonier`, `dbp_cursed`, `dbp_burt` (Black Hand Burt Boss) |
| **Fistful Outlaws, NPCs & Wildlife (10 actors × 4 frames)** | `fistful_world.pk3` | `fist_bandito`, `fist_rowdy`, `fist_gunslinger`, `fist_zeke`, `fist_wraith`, `fist_maulotaur` (Iron Maulotaur Boss), `fist_sheriff`, `fist_townsfolk`, `fist_chicken` (Huntable Prairie Hen), `fist_rattler` (Desert Rattlesnake) |
| **Realm667 Weird West Horrors (6 actors × 4 frames)** | `weird_west.pk3` | `r667_ghoul`, `r667_cultist`, `r667_shadow`, `r667_priest`, `r667_incarnate`, `r667_hellhound` |
| **DBP30 & Fistful Frontier Props** | `dbp30_converted/` + `fistful_world.pk3` | `wagon`, `horse_bay`, `horse_pinto`, `poker_table`, `oak_barrel`, `tnt_barrel`, `whiskey_btl`, `snake_oil`, `turkey_food`, `gold_bag`, `frontier_dog`, `siesta_npc`, `cow`, `vulture`, `crow_bird` (Fistful `BBRDA1` replacing corrupt upstream Survivalism crow), `telegraph_sp`, `cactus_tall`, `cactus_flwr`, `grave_cross`, `shrine_cross`, `occult_skull` |
| **Survivalism Trees, Ores & Camp Props** | `survivalism` + Daggerfall | `df_tree_pine`, `df_tree_oak`, `tree_pine`, `tree_dead`, `tree_gnarled`, `tree_swamp`, `tree_scrub`, `tree_stump`, `timber_log`, `ore_iron`, `ore_silver`, `ore_coal`, `berry_bush`, `bush`, `rock_prop`, `campfire`, `workbench`, `crate`, `bedroll`, `lantern`, `shrine_altar` |
| **HND 3D Projectiles & FX** | `hnd_gunslinger.pk3` | `proj_hat`, `proj_boomerang`, `proj_arrow`, `proj_grenade`, `fx_expl_1`, `fx_expl_2`, `fx_flame` |

---

## 4. Extracted Real Audio Clips (`web/openworld/assets/sfx/` — 43 Compact Vorbis `.ogg` Clips)

- **High Noon Drifter (31 clips):** `hnd_revolver_fire`, `hnd_revolver_cock`, `hnd_revolver_open`, `hnd_revolver_load`, `hnd_revolver_close`, `hnd_revolver_spin`, `hnd_dry_click`, `hnd_quickdraw_bell`, `hnd_quickdraw_slow`, `hnd_quickdraw_target`, `hnd_winchester_fire`, `hnd_winchester_cock`, `hnd_shell_load`, `hnd_coachgun_fire`, `hnd_coachgun_open`, `hnd_smg_fire`, `hnd_smg_reload`, `hnd_whip_swing`, `hnd_whip_hit`, `hnd_boomerang_throw`, `hnd_boomerang_catch`, `hnd_bow_fire`, `hnd_bow_draw`, `hnd_grenade_throw`, `hnd_grenade_boom`, `hnd_staff_fire`, `hnd_basilissa_morph`, `hnd_basilissa_attack`, `hnd_hat_throw`, `hnd_combat_slide`, `hnd_bullet_hit`.
- **A Fistful of GZDoom (6 clips):** `fist_saloon_piano` (spatialized looping Ragtime Saloon Piano near Dustwater & El Passo saloons!), `fist_town_bell`, `fist_door_creak`, `fist_chicken`, `fist_rattler`, `fist_enemy_shot`.
- **Survivalism (6 clips):** `surv_axe_swing`, `surv_axe_chop`, `surv_pick_clang`, `surv_wood_fall`, `surv_build_plank`, `surv_loot`.
