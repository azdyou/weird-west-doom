# RESEARCH/WORLD_SYSTEMS.md — Semi-Open World Architecture & Persistence

## 1. Reference Analysis

### A. Doom Free Roam Pack (ddadd)
- **Files / Releases:** `Doom_Freeroam.zip` (5.3 MB), `Doom_Freeroam.3.zip` (9.24 MB), `Doom_Freeroam` New Hub + Mod Compatibility patch (19.27 MB, Mar 2021).
- **Key World Techniques Identified:**
  1. Breaks traditional linear Doom map progression by letting the player wander interconnected outdoor spaces and enter sub-locations from multiple directions (not only the canonical start room).
  2. Connects locations via **physical surface trails + secret underground tunnels**.
  3. Adds **friendly NPCs** positioned in settlements and hidden caches who converse with the player and sell weapons/supplies using earned bounty/score.
  4. Added a dedicated **Central Hub** in the 2021 update plus a no-scripts compatibility mode to prevent mod conflicts (critical lesson: keep world logic cleanly modular in ZScript so High Noon Drifter combat stays 100% compatible!).
- **Engine Limitation Observed:** Stitching many full Doom levels into a single giant map rapidly hits Doom's `±9400` coordinate blockmap/collision precision ceiling and hurts browser WebGL draw-call frame rates.

### B. Survivalism (asantoni — Inspected Source: `/opt/cowboy-work/research/survivalism/`)
- **From `Surivalism Mapping Notes.txt` (actual source inspection):**
  - **Coordinate Bound:** Keep all linedefs & actors inside `[-9400, +9400]` on both X and Y axes to avoid fixed-point collision and monster AI bugs.
  - **Outdoor/Indoor Lighting Separation:** Sector tag `0` = outdoor (dynamic time-of-day brightness); Sector tag `1` = indoor (stable lantern/interior brightness).
  - **Multi-Path Region Travel:** Pairs of maps can link via up to 5 named pathways (`Arg1=from, Arg2=to, Arg3=pathway`), allowing multiple routes and unlockable shortcuts between the same two regions.
  - **Obelisks (Boss-Gated Shortcuts):** Defeating a guardian raises/lowers a tagged barrier sector to unlock mine depths or shortcuts.
  - **Vagrant Colonies (`VagrantColonySpot`):** Outlaw/monster camps occupy open terrain and exert territorial pressure until cleared.

### C. Blood West & Dark Souls Design Principles Applied
- **Central Safe Settlement Hub (`WW01` Dustwater Crossing)** with NPC services, Workbench, and persistent Stash Chest.
- **Radiating Interconnected Frontier Regions (`WW02`, `WW03`, `WW04`)** with wide outdoor sightlines, landmarks, optional side locations, and **unlockable Dark-Souls-style looping shortcuts** back to the hub.

---

## 2. Chosen Engine Architecture for GZDoom 4.11.3 WASM
After comparing (1) one monolithic map vs (2) GZDoom Hub Cluster (`cluster N { hub }`), we selected **GZDoom Persistent Hub Cluster (`cluster 10 { hub }`) with Large Semi-Open Outdoor Regions (`~3600×3600` to `~4800×4800` map units each)**:

| Criterion | Single Giant Map (>12,000u) | Hub Cluster (`cluster 10 { hub }`) |
|---|---|---|
| Browser FPS (WebGL2/SwiftShader) | Drops sharply (>150k draws) | Smooth (`15–60+ FPS`, clean vis culling) |
| Coordinate Precision | Risks `±9400` blockmap glitches | Safely inside `±3000` per region |
| Region Identity (Sky/Fog/Music) | Single sky & music | Distinct sky, fog fade, & Western MIDI per region |
| Full Actor & World Persistence | Single map | **100% native GZDoom Hub serialization** (depleted ores, placed barricades, opened shortcuts, killed bosses survive map transitions & `F5`/`F9` saves!) |
| Multiple Entry Points & Shortcuts | Manual teleports | Native `Player1Start(arg0 = travelTag)` + `Level.ChangeLevel(map, travelTag, CHANGELEVEL_NOINTERMISSION)` |

---

## 3. Interconnected Frontier Topology (`Cluster 10` Hub)
```
                        [WW03: Blackvein Mine & Sunken Hollow]
                         (Iron/Silver/Brimstone -> Cosmic Rift)
                           ^          ^                  |
         North Mine Road   |          | Unlockable       | Unlockable Back-Tunnel
            (pos=0/2)      |          | Canyon Shaft     | Shortcut (pos=4)
                           v          | Shortcut (pos=2) v
[WW02: Redbone Badlands] <---> [WW01: Dustwater Crossing (HUB)] <---> [WW04: Weeping Cross]
  (Open Desert, Outlaw     West Trail     (Safe Settlement,       East Burial  (Cemetery, Ruined
   Camp, Timber, Herbs)    (pos=0/1)       Sheriff, Workbench,     Road        Chapel, Cultists,
                                           Trader, Stash Chest)    (pos=0/3)    Occult Shrine)
```

- **Global Persistence Layer:** Stored as native `Inventory` tokens on `PlayerPawn` (automatically serialized across all Hub transitions AND `F5`/`F9` GZDoom saves with zero custom save hacks) + native Hub map state serialization for every world actor!
