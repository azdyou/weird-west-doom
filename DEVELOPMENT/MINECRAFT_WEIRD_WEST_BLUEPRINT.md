# Minecraft Whole-Game Blueprint & Weird West Frontier Equivalence
## Plus DOOM Infinite v0.98 + DoomRL Arsenal Systems Crossover Specification

---

## 1. Hostile, Neutral & Friendly Mob Archetype Matrix

Minecraft succeeds because **every mob occupies a distinct tactical, ecological, or economic role** rather than being an interchangeable reskin. Below is the full roster mapped into **The Weird West** (with live code bindings verified in `gameplay/enemyBehaviors.js`, `gameplay/doomInfiniteDirector.js`, and `gameplay/wildlifeDirector.js`):

| Minecraft Mob | Alignment | Core Gameplay Role / Rule | Weird West Equivalent | Live Implementation |
|---|---|---|---|---|
| **Enderman** | Neutral -> Hostile | Passive until player **stares directly into its eyes** (or strikes it), then shrieks & teleports behind player | **Scythe Reaper** (`bloom_reaper`) & **Shadow Stalker** (`r667_shadow`) | `gazeTriggered: true` in `enemyBehaviors.js` + camera dot-product gaze trigger & immediate void-blink flank in `doomInfiniteDirector.js` |
| **Creeper** | Hostile | Silent approach + telegraphed explosive breach; cancels fuse if player escapes blast radius | **TNT Sapper** (`fist_zeke`) | `exploder` archetype (`tnt_fuse_blast`) + fuse-cancel on distance escape + stagger interrupt on heavy damage |
| **Skeleton** | Hostile | Mid-long range strafing marksman applying constant line-of-sight pressure | **Gunslinger / Outlaw** (`dbp_outlaw`, `fist_gunslinger`) | `ranged_shooter` (`deadeye_snipe`, `fan_fire_burst`, `dash_evade_shot`, `retreatDist: 7.5`) |
| **Zombie** | Hostile | Relentless melee horde pressure forcing footwork & choke control | **Frontier Ghoul** (`r667_ghoul`) & **Canyon Rat** (`fist_rattler`) | `aggressive_melee` (`claw_swipe`, `rat_bite`) |
| **Warden** | Hostile | Sound-sensitive apex stalker hunting sprinting & loud footsteps | **Hellhound** (`r667_hound`) & **Incarnate** (`r667_incarnate`) | `stalker` (`soundSensitive: true`, `soundHearDist = 34m`, crouch stealth evades detection!) |
| **Witch** | Hostile | Ranged support healing allies & inflicting hexes/debuffs | **Blood Cultist** (`r667_cultist`) & **Scythe Phantasm** (`bloom_phantasm`) | `support` (`ally_heal_chant`, `preacher_censer_hex`, `hellfire_spiral`) |
| **Evoker** | Hostile | Summoner spawning nuisance minions & ground-line fang waves | **Cursed Priest** (`r667_priest`) | `summoner` (`summon_vermin` capped at 2 active, `preacher_censer_hex`) |
| **Phantom / Blaze** | Hostile | Elevated aerial threat bypassing ground cover & diving from above | **Gargoyle** (`bloom_gargoyle`), **Cacoyle** (`bloom_cacoyle`), **Wraith** (`fist_wraith`) | `aerial_attacker` (`flyAltitude: 1.35`, `aerial_swoop`) |
| **Pillager / Ravager** | Hostile | Organized raid patrols & heavy shield/ram bruisers | **Corbucci Cannonier / Burt / Deputy** (`dbp_burt`, `dbp_deputy`, `dbp_cannonier`) | `defender` (`shieldActive: true`, melted by Corrosive barrels!) & `heavy_bruiser` (`seismic_fissure`, resourceful cover-flushing `dynamite_lob`) |
| **Horse / Donkey** | Friendly / Utility | Frontier mounts & ranch livestock; spooked wild herds flee AWAY from player | **Bay & Pinto Horses** (`horse_bay`, `horse_pinto`) | 8-direction 3D-rendered MD3 sprites (`front`, `front_q`, `side`, `back_q`, `back` + `flipX`) in `wildlifeDirector.js`; sealed 3D corral gates in `settlementBuilder.js` |
| **Wolf / Dog** | Neutral / Guard | Town companions & territory guard dogs warning before biting | **Town Dog & Guard Hound** (`town_dog`, `guard_dog`) | Friendly vs territory-aggro AI in `wildlifeDirector.js` |
| **Chicken / Livestock** | Passive | Huntable frontier food source replenishing MAPMO Hunger | **Frontier Chickens** (`fist_chicken`) & **Hawks / Crows** | Drop Frontier Meat -> cooked into steaks/stew at campfires |
| **Villager / Wandering Trader** | Friendly | Safe-zone dialogue, economy, quests, barter & lore | **Marshal Vance, Clara Mae, Preacher & Frontier NPCs** | Pathologic 1 cinematic letterbox parley + barter + Pathologic 2 Mind Map clue unlocking |

---

## 2. Crafting Recipes, Economy & Capability Progression

Minecraft's crafting ladder turns raw world matter into **capability multipliers** (not flat stat bloat):

1. **Tier 0 — Immediate Frontier Survival (0–5 min):**
   - Chop Timber Trees (`Axe`) -> `Timber Logs` -> Campfire, Barricade, Cabin Walls (`[B]` live 3D Ghost Construction).
   - Hunt Chickens / Harvest Berries -> Cook `Frontier Stew` at Campfire -> restores **MAPMO Hunger** & Health.
   - Salvage intact Frontier Fuel Drums `[E]` -> `+1 Dynamite Bundle` + `+2 Coal` (or shoot to detonate Borderlands elemental blast!).
2. **Tier 1 — Ore Extraction & Gunsmithing (5–20 min):**
   - Mine Iron, Coal & Silver Veins (`Pickaxe`) -> Stoke Smelter -> Cast **Silver Rounds** (`+45%` anti-occult multiplier) & **Blackpowder**.
   - Craft **Field Bandages** (cures Hideous Destructor Bleeding trauma) & **Ashes Medkits**.
3. **Tier 2 — DoomRL Arsenal Modpacks & Weapon Assemblies (20–45 min):**
   - Defeat elites, claim Bounty Board contracts, and raid mines for **5 Consumable Modpacks**: Power `[P]`, Bulk `[B]`, Agility `[A]`, Technical `[T]`, Silver `[S]`.
   - Combine specific pairs at the **Workbench `[K]`** to forge transformative **Weapon Assemblies** (e.g., `P + S` on Revolver -> **Exorcist Peacemaker**; `A + T` -> **Fan-Hammer Deadeye**; `P + B` on Coachgun -> **Brimstone Elephant Gun**).
4. **Tier 3 — DOOM Infinite + DRLA Offensive & Defensive Armors + Eschaton Relics (Endgame):**
   - Equip purpose-built armors with **4-channel resistances** (`Ballistic / Melee / Fire / Occult`) and distinct **Offensive vs Defensive** roles:
     - **Offensive:** `di_retaliation_plate` (thorns shockwave on hit +15% weapon dmg), `drla_power_cuirass` (+22% weapon dmg + Overdrive active), `di_flesh_carapace` (+8 Armor & +4 HP on kill + 28% Whip dmg), `blood_shroud`.
     - **Defensive:** `di_survival_aegis` (Fatal-Hit Cheat-Death save every 45s + Aegis Dome), `marshal_cuirass`, `hd_tactical_cuirass`, `brimstone_duster`, `prospector_rig`.

---

## 3. Structures & "The Why" (Why Every POI Matters)

Every structure in Minecraft answers *"Why should I detour here right now?"* Every Weird West POI mirrors that rule:

| Structure / POI | Visual & Navigation Identity | The "Why" (Tactical & Progression Purpose) |
|---|---|---|
| **Dry Gulch (Safe Town)** | Sun-warmed timber Main Street, Saloon, Marshal Office, sealed Corral Gates, Bounty Board, Smelter | Safe night refuge, Barter economy, Pathologic 1 NPC leads, Bounty contracts, High Noon Duelist challenge |
| **Fort Corbucci Stronghold** | Red sandstone canyon fort with cannonier parapets & elemental fuel drums | Main Act II siege; defeating Burt Corbucci unlocks `eschaton_shard`, Marshal Rep +25, and reveals Black Hollow trail in Mind Map |
| **Black Hollow Mine (`mine_tunnel`)** | Warm amber timbered ore shafts, rails, golden lamps + cool-blue **Return Wayfinding Lanterns** | Silver Ore veins, Soul Shard caches, Skull Key vault, oscillating timber ore-lift platforms |
| **Crimson Cavern (`natural_cave`)** | Red sandstone stalagmite grotto, crimson mist, subterranean pools | Rare mineral deposits, mid-tier DRLA Modpacks & ambush encounters |
| **Hell Crypt (`occult_crypt`)** | Obsidian walls, brimstone fog, crimson torches, gargoyle braziers | High-density occult relics, Brimstone armor blueprints, explosive arena combat |
| **Eschaton Marble Sanctum (`ancient_ruins`)** | Pale temple stone, jade-teal mist, grand marble pillars | Relic vaults, Maulotaur guardian, moving marble platform arenas |
| **Iron Tech-Cellar (`fort_basement`)** | Riveted steel plates, slate-blue lanterns, cellblocks & vault doors | Ballistic armor drops, heavy ammo stockpiles, tight CQB breach arenas |
| **Cursed Infinity Sanctum (`supernatural_sanctum`)** | Astral violet monolith cathedral, sigil floors, levitating slabs | Endgame Tchernobog / Priest sanctum, Eschaton Shards & Survival Aegis drops |

---

## 4. Reverse-Engineered Minecraft 1.18+ Worldgen -> Weird West Terrain & Dungeons

Minecraft Java 1.18+ replaced legacy 2D heightmaps with a composable **Multi-Noise + DensityFunction** pipeline:

1. **6-Parameter Multi-Noise Climate (`NoiseRouter`):**
   - `Temperature`, `Humidity`, `Continentalness`, `Erosion`, `Weirdness (PV / Ridges)`, and `Depth`.
   - **Weird West Mapping (`world/worldConfig.js` & `world/regionalPopulator.js`):** Deterministic seeded multi-octave value noise blends **7 distinct Western biomes** (`desert_mesa`, `red_canyon`, `sage_badlands`, `pine_timber`, `river_valley`, `alkali_flats`, `occult_rift`) with terraced mesa continentalness, carved canyon erosion, continuous spline river/railroad corridors, and infinite chunk streaming (`ChunkStreamer`).
2. **Cubic-Spline Surface + 3D Cave Carving (`sloped_cheese` / Spaghetti & Noodle Caves):**
   - Surface elevation uses smooth ridge/erosion splines while underground caves carve connected chambers independent of surface height.
   - **Weird West Mapping (`world/dungeonGenerator.js` & `world/obsidianGrammarDungeon.js`):** Separate instanced 3D underground graphs (8–13 rooms per floor, BFS reachability proof, distinct room categories: `entrance_shaft`, `mine_cart_tunnel`, `trap_hall`, `key_vault`, `switch_gallery`, `arena_plaza`, `secret_cache`, `boss_chamber`), enhanced with **cool-blue Return Wayfinding Lanterns** so players can always orient back to the exit shaft.
3. **Jigsaw Structure Placement & Local Grounding:**
   - Structures snap to local terrain footprints with foundation skirts (`addBox` footings extending below ground) so buildings and fences never float on slopes.
   - **Weird West Mapping (`world/settlementBuilder.js`):** Slope-conforming fence rails (`addBeam` post-to-post), sealed 3D corral swing gates, enterable hardwood interiors, and automatic Borderlands elemental barrel registration (`fire`, `corrosive`, `shock`, `hex`).

---

## 5. DOOM Infinite v0.98 & DoomRL Arsenal Forensic Study -> Live Systems

Derived directly from auditing the local extracted scripts (`/opt/cowboy-work/extracted/di_098_scripts/ZSCRIPT/` and `/opt/cowboy-work/extracted/doomrl_arsenal/`):

- **Moving Vertical Parkour Terrain (`zGeometryManager.zsc` -> `Floor.floorMoveToValue`):**
  Implemented as `dynamicPlatforms[]` inside `world/dungeonGenerator.js` + `dungeonDynamicMeshes` in `engine/renderer.js` + live `getFloorHeightAt()` in `main.js`. Arena & Boss Sanctum floor slabs smoothly oscillate vertically during gunfights so players can jump, ride, and shoot from changing elevation!
- **Distance-Tiered & Desperation Monster AI (`zMonsters.zsc` -> `AttackCloseRange` / `AttackLongRange` / `AttackDesperation`):**
  Implemented in `chooseEnemyAttack()` (`gameplay/enemyBehaviors.js`): close-quarters enemies favor blasts/lunges, long-range foes favor deadeye snipes/spirals, low-HP elites unleash `di_blitz_desperation`, and dynamite throwing is strictly gated to resourceful sappers flushing cover (`9.5s` CD, `minRange: 9.5m`)!
- **Armor Archetypes (`zInfiniteArena.zsc` & `doomrl_arsenal/ArmorMechanics.txt`):**
  Implemented in `gameplay/equipmentAndMods.js` & `gameplay/doomInfiniteDirector.js`: 4-channel resistances (`Ballistic`, `Melee`, `Fire`, `Occult`), explicit `OFFENSIVE` vs `DEFENSIVE` roles, Retaliation shockwave, Survival Aegis fatal-hit cheat-death save, Flesh Carapace armor-on-kill, and Commando Overdrive.
