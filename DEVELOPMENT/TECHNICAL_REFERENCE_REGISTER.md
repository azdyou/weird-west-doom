# TECHNICAL REFERENCE REGISTER — INSPECTED SOURCE ALGORITHMS

This register records the exact files inspected in local repositories and archives and how each verified mechanism maps into our unified WebGL2 engine (`web/openworld/`).

---

## 1. High Noon Drifter v1.2c (`web/cowboy/hnd_gunslinger.pk3`)
- **`zactors/weapons/wep0-whip.zsc` (29 KB):** Alternates left-to-right lash (`WHPL A..E`, 1 tic/frame) and backhand lash (`WHPL F..J`) via `WhipSequence` flag; fires `WhipAttack` fast projectile on frame C/H that slices flesh and deflects incoming projectiles. -> Adapted in `hndWeapons.js` with full alternating lash + timed ULTRAKILL Parry!
- **`zactors/weapons/wep5-smgs.zsc` (31 KB):** Grasa M-12 single/dual SMGs (`SMG0`/`SMG1`/`SMGR`) with rapid fire, shell ejection, muzzle light flash, recoil, and reload. -> Upgraded with independent Left/Right PSprite overlay layers per `12_Weapons_Overlays_PSprite.html` (`PSP_Left`, `PSP_Right`)!
- **`zactors/weapons/wep2-revolver.zsc` (31 KB):** R&C Thunderhawk 8-shot `.500` revolver (`REVC`/`REVF`/`RVRL`/`RSPN`/`QDRW`) fused with Guns of Eschaton individual chamber loading (`Lead` / `Silver` / `Salt` / `Spent`).
- **`zactors/items/quickdraw.zsc` (19 KB) & `zactors/player.zsc` (15 KB):** Dead Man's Holster Quickdraw slow-time duel, Combat Slide, and Hat Throw (`BT_USER1` -> `NoHat`).

## 2. Survivalism (`/opt/cowboy-work/research_repos/survivalism/src/`)
- **`DECORATE.BOXPLACER` (8.8 KB) & `DECORATE.CBOX`/`CFLOOR`/`CKIT`:** `DoomZBoxPlacer` fires translucent ghost preview projectiles (`BoxPlacerWoodGhost`, `BoxPlacerStoneGhost`, etc.), snaps placement to a 48-unit grid & 90° angles (`-angle%90+((angle%90)>45)*90+180`), checks `ConstructionMutex` & resource counts, and spawns solid shootable/dismantlable 3D structures. -> Adapted into our WebGL2 **3D Ghost Blueprint Preview & Construction Mode** (`[B]` toggle, `[R]` rotate, valid/invalid terrain/slope/road check, `[LMB]` place, `[X]` dismantle)!
- **`DECORATE.CRAFTING` & `crafting.acs` (15.8 KB) & `DECORATE.FURNACE`:** Workbench (`CRFTA0` / `tool-craft.png`) & Furnace (`FURNY.png` / `tool-furnace.png`) with recipe ingredient checks and XP requirements.
- **`DECORATE.MINING` (6.5 KB) & `Surivalism Mapping Notes.txt`:** `MineManager` (`SilicaMineMananger`, `IronMineManager`, `MinableRock`, `MinableIron`, `MinableSilica`) spawns mineable ore boulders (`IRRKA0.png`, `SCRKA0.png`) in a 640-unit radius and drops stone/coal/iron/silica chunks on axe/pick strike. -> Adapted to persistent single-player ore deposits saved in `worldStateStore.js`!
- **`DECORATE.MONSTERSPAWNER` (`TreeCluster`, `TreeSpawnerProjectile`) & `sprites/SEEDA0..C0`:** Procedural tree clusters & plantable saplings (`SEED1..3` / `SEEDA0..C0`). -> Adapted into real sapling planting & multi-stage tree regrowth!
- **`Surivalism Mapping Notes.txt` (Vagrant Colonies & Loot Spawners):** Hostile colonies establish frontier camps, patrol them, and expand outward if left unchallenged; `LootSpawner` populates exploration supply caches. -> Implemented as live **Vagrant Colonies** in `doomInfiniteDirector.js` & `settlementBuilder.js`!

## 3. ULTRAKILL Demo (`/opt/cowboy-work/research_repos/Ultrakill-Demo-Unity-Project/`)
- **`Assets/Scripts/Assembly-CSharp/Punch.cs` (lines 255–276, 515–590):**
  - `ProjectileParryZone.CheckParryZone()` detects incoming hostile projectiles in front of the player.
  - `ParryProjectile(proj)` flips `proj.hittingPlayer = false; proj.friendly = true; proj.speed *= 2f;`, disables homing/gravity, raycasts along `camObj.forward` to redirect the projectile straight to the player's crosshair, triggers `ParryFlash()` (`0.10s` screen flash + chime + camera shake + `TrueStop` hitstop freeze), restores health, and awards `PARRY +100`!
- **`Assets/Scripts/Assembly-CSharp/NewMovement.cs` (lines 452–525, 798–895, 1168–1205):**
  - `StartSlide()` lowers player eye height smoothly, locks `dodgeDirection` with boost velocity (`boost = true`), accelerates faster down terrain slopes, sustains scrape audio/particles, and preserves burst momentum when jumping out of a slide (`slide-jump`)!

## 4. Daggerfall Ecosystem & Luanti Mapgen (`/opt/cowboy-work/research_repos/`)
- **`DFU-LocationLoader/Scripts/LocationData.cs`, `LocationLoader.cs`, `LocationTerrainNature.cs`:** Separates reusable `LocationPrefab` definitions (local object list, footprint `areaX/areaY`, smoothing radius) from `LocationInstance` placements (`worldX, worldZ, rotY, seed, tier`) with automatic terrain-pad smoothing so prefabs never clip hills. -> Directly implemented in `web/openworld/world/locationPrefabs.js`!
- **`GIS-construction-set` & `world-of-daggerfall/Locations/*/*.csv`:** Region polygons, road-exclusion buffers, minimum spacing between POI instances, and layered distribution (roadsides, border watchtowers, camps, ruins, rocky outcrops).
- **`beautiful-villages` & `beautiful-cities`:** Organic street curvature, central plaza, non-repetitive civic/commercial buildings, and rural outskirts with farms/corrals.
- **`luanti-mapgen/src/mapgen/mapgen_valleys.cpp` & `mg_biome.cpp` & `dungeongen.cpp`:** River-valley carving combined with ridged mountain elevation (`ridgeNoise2D`), 2D Heat × Humidity biome classification for crisp visual biome transitions, and room-plus-corridor underground generation.

## 5. DOOMablo, Hakros Enemy Cleaner, ZScript PSprites & GZDoom Conversations
- **`doomablo/rarity_weights_to_percentage.py` & `mapinfo.txt`:** Exact 6-tier rarity weights `[600, 200, 80, 20, 7, 1]` (`Common 66.1%`, `Uncommon 22.0%`, `Rare 8.8%`, `Epic 2.2%`, `Legendary 0.77%`, `Mythic 0.11%`) and monster affixes (`Anger`, `Drain`, `Horde`, `Thorns`, `Poison`).
- **`HakrosEnemyCleaner` (`hakros.itch.io`):** Random `30–60s` staggered timer per corpse, immediate cleanup if out-of-sight AND far away, up to 3 grace-period retries if still inside player's view, and explicit skip for named/quest/unlooted corpses.
- **`ZScript_Basics/12_Weapons_Overlays_PSprite.html`:** Independent PSprite overlay layers (`PSP_Weapon`, `PSP_Left`, `PSP_Right`, `PSP_Flash`) allowing simultaneous independent left/right weapon animation, offset, recoil, muzzle flash, and firing sound without blocking each other.
- **`gzdoom/src/playsim/p_conversation.cpp`:** Linked Strife/GZDoom dialogue node graph (`FStrifeDialogueNode` -> replies with `NextNode`, conditional item/skill/reputation checks, give/take actions, and explicit close).
---
## Repair Brief Architecture & Reference Implementation Register (2026-11-26)
- `gameplay/navPathfinder.js`: Swept axis-separated AABB movement, slab ray-AABB LOS/projectile wall blocking, bounded 8-directional Grid A* pathfinder with per-agent clearance (`0.35m` / `0.65m` / `1.15m`) + `[F3]` radar telemetry.
- `gameplay/wildlifeDirector.js`: Multi-state Horses, Dogs & Birds with speed-matched gait animation, corral containment, and staggered acoustic takeoffs.
- `gameplay/enemyBehaviors.js`: Explicit `ATTACK_DEFS` (14 attacks), `ARCHETYPE_DEFS` (12 combat archetypes), `DOOM_INFINITE_TRAITS`, and context-aware multi-attack selection.
- `world/locationPrefabs.js`: 18 algorithmic POI categories validated across 10 seeds (`1879..1888`) with `0` overlaps.
- `world/dungeonGenerator.js`: 17 modular room categories with branching/looping room graphs and guaranteed BFS reachability validation.
