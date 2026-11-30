# DOOM Infinite Version Diff — `v0.978.6` vs `v0.98 PP2 H2`

**Forensic Archive Location (external, outside repo):** `/opt/cowboy-work/extracted/di_0978_scripts` vs `/opt/cowboy-work/extracted/di_098_scripts`  
**Date:** 2026-11-26 | **Verification:** `TA13` PASS, `P05`–`P10` PASS

## 1. Quantitative Script & Architecture Diff
Forensic extraction and `comm` comparison between the two ZScript codebases reveals a major architectural refactoring in `0.98 PP2 H2`:

| Metric | DOOM Infinite `0.978.6` | DOOM Infinite `0.98 PP2 H2` | Delta |
|---|---:|---:|---:|
| ZScript `.zsc` modules | `48` | `73` | `+25` core managers (`+52%`) |
| Monolithic vs Modular Director | Coupled run loop & mutators | Split into dedicated `z*Manager.zsc` services | Major decoupling |
| Weather & Atmosphere | Static map tint / curse fog | Dedicated `zWeather.zsc` + `zAtmosphereManager.zsc` | Dynamic weather state machine |
| Map & Geometry Mutation | Static room mutation pass | `zDynaMap.zsc` + `zGeometryManager.zsc` + `zZoneManager.zsc` | Zone-aware live geometry & hazard layers |
| Acoustic & Reverb Layer | Flat sound triggers | `zReverb.zsc` + `zSound.zsc` | Zone-driven reverb & prioritized audio |
| Loot & Weapon Generation | Flat drop tables | `zLoot.zsc` + `zRandomManager.zsc` + `DIDLOOT` | Rarity-budgeted, weighted progression pools |
| Encounter AI & Pacing | Wave spawner | `zBaseDirector.zsc` + `zSituationManager.zsc` + `zMonsterManager.zsc` | Situation-driven pressure & desperation director |

### Exact New Modules Identified in `0.98 PP2 H2`
`zAccessManager.zsc`, `zAtmosphereManager.zsc`, `zBaseDirector.zsc`, `zBin.zsc`, `zDebris.zsc`, `zDynaMap.zsc`, `zGeometryManager.zsc`, `zHistoryManager.zsc`, `zLiquidManager.zsc`, `zLoot.zsc`, `zMinimap.zsc`, `zMixinThinkers.zsc`, `zMonsterManager.zsc`, `zOptions.zsc`, `zRandomManager.zsc`, `zReverb.zsc`, `zSituationManager.zsc`, `zSound.zsc`, `zStructs.zsc`, `zTextures.zsc`, `zTime.zsc`, `zTypes.zsc`, `zWaypoint.zsc`, `zWeather.zsc`, `zZoneManager.zsc`.

## 2. Clean-Room Weird West Integration Mapping
Rather than importing ZScript runtime code (incompatible with WebGL2/JS), we ported the high-impact `0.98 PP2 H2` architectural improvements natively into our Weird West engine:

1. **`zWeather.zsc` + `zAtmosphereManager.zsc` → `web/openworld/engine/weatherManager.js`**
   - Implemented `FrontierWeatherManager` with 7 biome-aware `WEATHER_PROFILES`: `clear`, `dust_haze`, `sandstorm`, `ash_fall`, `cold_mist`, `thunder_squall`, and `blood_eclipse`.
   - Smoothly blends fog density, atmospheric RGB fog tint, wind ambience gain, stealth visibility multiplier (`stealthVisibilityMult`), lightning flashes, and lightweight 2D screen particle overlays without ever obscuring enemy silhouettes (`TA13` PASS).
2. **`zReverb.zsc` + `zSound.zsc` → `web/openworld/engine/audio.js` + `audioRegistry.js`**
   - Implemented acoustic zone reverb switching (`exterior` slapback vs `interior` / `dungeon` stone convolution impulse), spatial attenuation, LOS low-pass occlusion, anti-repeat pools, and voice caps (`TA02` PASS).
3. **`zDynaMap.zsc` + `zZoneManager.zsc` → `web/openworld/world/dungeonGenerator.js` + `world/obsidianGrammarDungeon.js`**
   - Combined randomized multi-floor DOOM Infinite dungeons (curses, floor trials, Limbo Soul Altar, skull-key ambushes, switch-opened secrets, 3D beveled floor trap plates) with clean-room OBSIDIAN shape-grammar topology (`TA16`, `P06`–`P10` PASS).
4. **`zSituationManager.zsc` + `zMonsterManager.zsc` → `web/openworld/gameplay/doomInfiniteDirector.js`**
   - Preserved `AttackDesperation` (`<=25% HP` blitz surges), weighted elite traits (`undying`, `frenzied`, `occult`), out-of-FOV dynamic night encounters, and per-weapon spatial enemy gunfire (`P05`, `T29`, `T45` PASS).
5. **`zLoot.zsc` → `web/openworld/gameplay/rewardDirector.js`**
   - Replaced flat stat inflation with Souls-like capability-expanding boss & POI rewards (`TA14` PASS).
