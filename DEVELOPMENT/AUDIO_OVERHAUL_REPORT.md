# Audio Overhaul Report — Centralized Registry, Spatial 3D Audio & `dog_bark` Eradication

**Branch:** `fusion/unified-weird-west` | **Date:** 2026-11-26  
**Verification:** `TA01` PASS, `TA02` PASS, `A01` PASS, `T17` PASS, `T22` PASS, `T46` PASS

## 1. Root-Cause Audit & Eradication of Offending `dog_bark.ogg`
Forensic inspection of the legacy asset pipeline (`tools/build_unified_assets.py`) confirmed that `web/openworld/assets/sfx/dog_bark.ogg` had been extracted verbatim from `Fistful/dogs.wad::DSDOGSEE` (a piercing, repetitive vintage WAD bark clip that triggered loudly during wildlife idling and combat).

### Remediation Executed
1. **Asset Pipeline Removal:** Removed the `DSDOGSEE` extraction entry from `tools/build_unified_assets.py` and rebuilt the unified audio pack (`105` SFX OGGs + `6` Music OGGs, `3.50 MB` total).
2. **Disk Deletion:** Permanently deleted `web/openworld/assets/sfx/dog_bark.ogg`. Verified `!exists('web/openworld/assets/sfx/dog_bark.ogg')` (`TA01`, `A01`).
3. **Codebase Removal:** Stripped all `dog_bark` triggers from `web/openworld/gameplay/enemyBehaviors.js` and `web/openworld/gameplay/wildlifeDirector.js` (friendly town dogs stay quiet at home; hostile wolves/coyotes use spatial bite/growl SFX only).
4. **Runtime Hard-Block:** `web/openworld/engine/audio.js` explicitly intercepts and blocks any legacy request targeting `dog_bark`, incrementing `stats.dogBarkBlocked` without creating an audio node (`TA01` verified).

## 2. Centralized Event Registry (`web/openworld/engine/audioRegistry.js`)
Replaced ad-hoc string triggers across gameplay modules with a declarative, namespaced `AUDIO_EVENTS` registry covering:
- **Player Firearms & Reloads:** `weapon.revolver.fire`, `weapon.rifle.fire`, `weapon.shotgun.fire`, `weapon.dual.fire.left`, `weapon.dual.fire.right`, `weapon.revolver.cock`, `weapon.revolver.reload`, `weapon.whip.crack`, `melee.whip.parry`.
- **Per-Weapon Enemy Gunfire:** `enemy.gun.revolver`, `enemy.gun.rifle`, `enemy.gun.shotgun`, `enemy.gun.smg`, `enemy.gun.occult` — replacing generic identical gunshot triggers with authentic per-archetype audio matching `ENEMY_TYPES[kind].gunClass` in `gameplay/doomInfiniteDirector.js`.
- **Melee, Impacts, Crafting, Doors & World Events:** `impact.flesh`, `impact.wood`, `impact.stone`, `craft.furnace`, `door.open`, `loot.pickup`, `loot.coin`, `loot.rare`, `omen.curse`, `ui.error`, `ui.town_bell`.

Each event defines multi-variation clip pools (`98` extracted real multi-variation OGGs from High Noon Drifter, A Fistful of GZDoom, Survivalism MIT, and DOOM Infinite), pitch jitter ranges, anti-repeat cooldown windows, priority tiers, and spatial attenuation defaults.

## 3. Spatial 3D Audio, Acoustic Occlusion & Reverb Zones (`web/openworld/engine/audio.js`)
Upgraded `FrontierAudio` to a full Web Audio spatial pipeline:
- **3D Stereo Panning & Distance Attenuation:** `playSpatialEvent(eventId, worldPos, opts)` projects source coordinates relative to `this.listener` (updated every frame via `audio.setListener(player.pos, player.yaw, envMode)` in `main.js`) into stereo `StereoPannerNode` pan + inverse-distance rolloff.
- **Line-of-Sight Acoustic Occlusion:** When `occlusionProbe` reports solid geometry between listener and sound source, a `BiquadFilterNode` low-pass filter (`~1100 Hz`) attenuates and muffles the voice realistically.
- **Algorithmic Convolution Reverb (`ConvolverNode`):** Generates distinct outdoor frontier slapback (`0.42s`, `3.2` decay) vs interior/dungeon stone cave (`1.25s`, `2.2` decay) impulse responses and crossfades `reverbSendGain` seamlessly on dungeon entry/exit (`exterior` `0.14` → `dungeon` `0.36`).
- **Voice Budget & Anti-Repeat Stealing:** Caps concurrent global voices (`MAX_GLOBAL_VOICES = 28`), tracks recent clip selections per event to prevent machine-gunning, and steals lowest-priority oldest voices under heavy combat load.
- **Loudness Normalization:** Verified `amb_water.ogg` normalized to `-22.8 dB` mean loudness (`A01` PASS).

## 4. Verification Summary
- `TA01_dog_bark_completely_eradicated`: **PASS** (`dogOggExists=False`, `105` buffers, `0` bark plays).
- `TA02_audio_registry_spatial_3d_and_reverb`: **PASS** (`105` clips registered, `zone=exterior`, spatial events dispatched cleanly).
- `A01_audio_water_and_dog_normalized`: **PASS** (`amb_water=-22.8dB`, `dog_bark_removed=True`).
- `T17_distinct_damage_audio_by_source` & `T22_rat_bite_plays_melee_never_gunshot`: **PASS**.
