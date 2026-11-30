# WORLD GENERATION SPEC — THE WEIRD WEST

## Streaming World & Terrain (`worldConfig.js`, `worldGen.js`, `chunkStreamer.js`)
- **World Scale:** Continuous `960m × 960m` frontier (`WORLD_HALF = 480`, `CHUNK_SIZE = 64`, `VIEW_RADIUS = 3`) with floating-origin recentering and seamless chunk boundary stitching (`seamErr = 0.0000m`).
- **Biome System:** Unity-normalized multi-biome weights (`sum === 1.000` verified everywhere) covering Desert Mesa, Red Canyon, Sage Badlands, Pine Timber, River Valley, and Occult Rift.
- **Hermite Pad Flattening:** Canonical towns, mines, strongholds, location prefabs, and procedural POIs flatten terrain smoothly inside `sampleWorldHeight()` so foundations sit solidly anchored on slopes.
- **Teleport Inner-Ring Guarantee:** `ChunkStreamer.update()` synchronously builds `>= 9` inner-ring chunks on sparse/teleport shifts (`step.shifted && chunks.size < 9`), preventing `INSUFFICIENT_STREAMED_CHUNKS` pop-in.

## Settlement Architecture & Interiors (`settlementBuilder.js`)
- **Enterable 3D Town Buildings (`Verified complete`):** Saloon, General Store/Gunsmith, Sheriff Jailhouse, and Frontier Hotel across all frontier towns feature hollow 4-wall geometry, `2.64m` framed doorways, 5 perimeter wall colliders, interior hardwood plank floors (with player floor step-up & wood footstep SFX), role-specific 3D furniture (bar counter, stools, 3D upright honky-tonk piano, poker table, iron-barred jail cell, merchant counters, hotel bunks), and mounted new sprites (`saloon_swing_doors`, `saloon_bottles`, `saloon_chandelier`).
- **Town Landmarks (`Verified complete`):** Interactive `bounty_board` outside Sheriff's Jail + 4 glowing `street_lamp` fixtures lining Main Street in every town.
- **Mine Adit Structural Headframe (`Verified complete`):** Grounded stone winch footings, 4-face structural X-bracing, horizontal tie girts, angled ground-anchored timber backstays, overhead hoist sheave wheel, and vertical cable.
- **Cosmic Horror Regional Encounters (`Verified complete`):** `star_leviathan` boss & `hollow_preacher` guard `eschaton_monolith`; `eldritch_wendigo` stalks `weeping_cross` & `pine_timber`; `hollow_preacher` leads cultists at `tempio_diablo`.
