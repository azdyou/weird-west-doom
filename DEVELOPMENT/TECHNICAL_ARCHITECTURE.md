# TECHNICAL ARCHITECTURE — THE WEIRD WEST

**Runtime:** Pure ES6 WebGL2 + Canvas2D HUD + Web Audio API (zero bundler, zero CDN dependency)  
**Server:** Static HTTP serving `web/` on `0.0.0.0:8080` (Chocolate Doom WASM preserved at `web/classic.html` and `web/cowboy/`).

## Core Modules & Status
| Subsystem | Primary Files | Status |
|---|---|---|
| WebGL2 Renderer & Dynamic Sprite/Mesh Pipeline | `web/openworld/engine/renderer.js` (`309` live GPU textures) | `Verified complete` |
| Continuous WorldGen & Hermite Pad Flattening | `web/openworld/world/worldConfig.js`, `worldGen.js` | `Verified complete` |
| Chunk Streamer (Floating-Origin + Sync Teleport Ring) | `web/openworld/world/chunkStreamer.js` | `Verified complete` |
| Settlement Builder & Enterable 3D Architecture | `web/openworld/world/settlementBuilder.js` | `Verified complete` |
| Obsidian Shape-Grammar & DOOM Infinite Dungeons | `web/openworld/world/obsidianGrammarDungeon.js`, `dungeonGenerator.js` | `Verified complete` |
| Weapon Engine & Dedicated Whip Parry | `web/openworld/gameplay/hndWeapons.js` | `Verified complete` |
| AI Archetypes, Cosmic Horrors & Bounty Contracts | `web/openworld/gameplay/enemyBehaviors.js`, `doomInfiniteDirector.js` | `Verified complete` |
| A* Obstacle Pathfinding & Line-of-Sight Solver | `web/openworld/gameplay/navPathfinder.js` | `Verified complete` |
| Unified Inventory, Equipment Modpacks & Stash | `web/openworld/gameplay/unifiedInventory.js`, `equipmentAndMods.js` | `Verified complete` |
| Audio Registry, Footsteps & Adaptive Music | `web/openworld/engine/audio.js`, `audioRegistry.js`, `musicDirector.js` | `Verified complete` |
| RDR-Inspired Western HUD & Bounty Board UI | `web/index.html`, `web/openworld/ui/westernHud.js` | `Verified complete` |
| Developer-Only World QA Mode (`?qa=1`) | `web/openworld/engine/worldQaInspector.js` | `Verified complete` |
| Offline Sprite Asset Processor | `tools/process_weird_west_assets.py` | `Verified complete` |

## Recent Architectural Improvements
1. **Enterable 3D Western Architecture:** `addWesternBuilding()` generates hollow 4-wall rooms with `2.64m` framed doorways, 5 perimeter wall colliders, interior hardwood floors/ceilings, role-specific 3D furniture (`saloon`, `general`, `jail`, `hotel`), and interior floor elevation + wood footstep audio in `main.js`.
2. **Synchronous Inner-Ring Chunk Build:** `ChunkStreamer.update()` detects sparse/teleport chunk transitions (`step.shifted && chunks.size < 9`) and synchronously builds the immediate `3×3` inner chunk ring (`>= 9` chunks) to eliminate pop-in and `INSUFFICIENT_STREAMED_CHUNKS`.
3. **Braced Mine Headframe Engineering:** `addMineAdit()` West winch derrick now features stone footings, 4-face diagonal X-bracing, horizontal tie girts, angled ground-anchored timber backstays, crown sheave wheel, hoist cable, and grounded winch house.
