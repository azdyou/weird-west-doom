# Engine & System Architecture — THE FRONTIER

**Engine Stack:** Zero-bundler ES6 Modules + WebGL2 (`GLSL 300 es`) + HTML5 Canvas 2D Overlay + WebAudio API  
**Entrypoint:** `web/index.html` -> `web/openworld/main.js`

---

## 1. High-Level Module Map

```text
web/
├── index.html                      # Shell HUD, Ledger modal, Lore modal, Duel banner, hidden Dev QA DOM
├── classic.html                    # Preserved Chocolate Doom WASM entry
└── openworld/
    ├── main.js                     # FrontierGame orchestrator, input, tick loop, save/load, test hooks
    ├── engine/
    │   ├── renderer.js             # WebGL2 world/sprite/weapon/sky/water/debug-line shaders & telemetry
    │   ├── worldQaInspector.js     # Dev-only World QA Mode (18 toggles, 6 validators, 3D wireframes, inspector)
    │   ├── audio.js                # WebAudio mixer, 3D spatial panner, reverb sends
    │   ├── audioRegistry.js        # Semantic SFX event map (105 OGGs, zero dog_bark)
    │   ├── musicDirector.js        # Adaptive exploration / town / combat / dungeon music crossfader
    │   ├── weatherManager.js       # Sunny / sandstorm / eclipse / rain lighting & wind envelopes
    │   └── math.js                 # Mat4 / Vec3 / deterministic PRNG helpers
    ├── world/
    │   ├── worldConfig.js          # 16 Frontier locations, 5 ROAD_PATHS, RAILROAD_PATH, RIVER_PATH, LAKE_BASINS
    │   ├── worldGen.js             # Heightfield, macro biome noise, road/rail/river distance fields
    │   ├── chunkStreamer.js        # 64m×64m streaming grid storing terrain, meshes, sprites, colliders, structures
    │   ├── settlementBuilder.js    # BoxBatchBuilder + structure registry, buildings, forts, mines, rail, flora
    │   ├── locationPrefabs.js      # Daggerfall-inspired procedural POI prefabs (normal/rare/legendary)
    │   ├── regionalPopulator.js    # Hierarchical deterministic 3-tier regional POIs & discovery clues
    │   ├── dungeonGenerator.js     # Connected room-graph mines/crypts/caves with grounded 3D braziers
    │   ├── obsidianGrammarDungeon.js # Shape-grammar + cellular automata dungeon layouts
    │   └── worldStateStore.js      # Persistent chunk deltas (harvests, saplings, placed structures, loot)
    ├── gameplay/
    │   ├── hndWeapons.js           # 12-slot arsenal, cylinder reload, Quickdraw, dedicated Whip parry
    │   ├── doomInfiniteDirector.js # Enemy AI, 12 archetypes, traits, deliberate corpse retention/decay, duelHold
    │   ├── enemyBehaviors.js       # 18 distinct attacks (melee, ballistic, traps, blink, TNT, occult)
    │   ├── westernDuel.js          # High-Noon Western Duel state machine (3 challengers)
    │   ├── loreDocuments.js        # 6 readable frontier lore documents & save serialization
    │   ├── navPathfinder.js        # Grid A* pathfinder + collider-aware line-of-sight checks
    │   ├── unifiedInventory.js     # Grid/list inventory, crafting, smelting, stash, loot tables
    │   ├── equipmentAndMods.js     # Clean-room DRLA armor, boots, set bonuses, modpacks & assemblies
    │   ├── corruptionOmens.js      # Clean-room 8-card Corruption Omen shrine deck
    │   ├── rewardDirector.js       # Souls-like capability-expanding boss trophies & progression unlocks
    │   ├── rpgSystems.js           # Factions, reputations, skills, quests, Kenshi world states
    │   └── wildlifeDirector.js     # Horses, calm friendly town dogs, circling/startled birds
    └── ui/
        └── westernHud.js           # Compass, bars, hotbar, Ledger (Inventory/Craft/Map/Quests+Lore/Dialogue)
```

---

## 2. Core Data Flows & Invariants

### Startup & Asset Loading
1. `FrontierGame.init()` builds the WebGL2 context (`WebGLRenderer`), compiles `progWorld`, `progSprite`, `progSky`, `progWater`, `progWeapon`, and `progDebugLines` (tracking `renderer.shaderCompiled`), and preloads all `288` manifest textures (`textureMeta` records natural pixel dimensions and load status) plus `105` OGG SFX and `6` music tracks.
2. `WorldStateStore` restores chunk deltas if a saved game is loaded; `ChunkStreamer` builds a `5×5` active radius of `64m` chunks around the player.

### Frame Update Loop (`_tick(dt)`)
1. `HitStop` freeze frames (from Ultrakill Whip parries) pause entity simulation briefly while preserving visual snap.
2. Player locomotion (WASD, sprint, crouch, slide, jump, collider resolution against chunk `colliders` and dungeon walls).
3. `WesternDuelManager.update(dt)` drives active staredowns, draw window timing, and resolution; while a duel is in `staredown`, `challenger.duelHold = true` prevents premature AI attacks.
4. `DoomInfiniteDirector.update()` ticks living foes (A* navigation, LOS checks, attack telegraphs) and grounded corpses (`dying -> settled`, decrementing `retentionTimer` and enforcing LRU `maxActiveCorpses = 16`).
5. `WebGLRenderer.render()` draws sky -> chunk world geometry -> water -> sorted sprites (billboards + corpses + drops + lore satchels) -> **optional Dev QA wireframe overlay (`debugLines` / `debugLinesXray`, 0 vertices in normal play)** -> first-person weapon viewmodel.
6. If `WorldQaInspector.enabled`, the 2D `#qa-overlay-canvas` renders live callouts, validator status pill, and center-screen raycast telemetry.

### Save/Load Persistence (`localStorage` key `weird_west_save_v4`)
Persists player position/stats, `UnifiedInventory` (owned weapons, ammo, armor, mods, assemblies), `RpgSystems` (factions, skills, quests, world states), `CorruptionOmenManager`, `WorldStateStore` (harvests, saplings, built structures, looted chests), independent `worldDrops`, and `LoreDocumentManager.discoveredIds`.
