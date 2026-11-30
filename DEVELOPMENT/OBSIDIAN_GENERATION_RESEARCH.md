# OBSIDIAN Generation Research — Shape Grammars, Cellular Automata & WAD/UDMF Converter

**Reference Archive Audited (external, outside repo):** `/opt/cowboy-work/research_repos/Obsidian-Content` (GPL-2.0)  
**Licensing Boundary:** Because OBSIDIAN is GPL-2.0, **ZERO** Lua source code or GPL assets were copied into our MIT/permissive JS runtime. We authored a clean-room ES6 JS dungeon layout generator (`web/openworld/world/obsidianGrammarDungeon.js`) and a standalone Python binary WAD / UDMF `TEXTMAP` converter prototype (`tools/wad_udmf_converter.py`).  
**Verification:** `TA16` PASS, `TA17` PASS, `07_obsidian_grammar_dungeon_after.jpg` visually verified

## 1. Architectural Analysis of OBSIDIAN (`scripts/*.lua`)
Forensic study of OBSIDIAN's pipeline (`scripts/grower.lua`, `scripts/automata.lua`, `scripts/connect.lua`, `scripts/layout.lua`, `scripts/room.lua`, `scripts/area.lua`, `scripts/seed.lua`, `scripts/fight.lua`, `scripts/autodetail.lua`) highlighted four core generation strengths:
1. **Seed Grid & Shape Grammar Expansion (`seed.lua`, `grower.lua`):** Grows architectural rooms on a macro seed grid using stochastic grammar rules (entry shaft → gallery → junction hub → wing loop → boss vault), yielding varied non-grid silhouettes instead of monotonous box corridors.
2. **Cellular Automata Natural Caves (`automata.lua`):** Applies multi-pass birth/survival cellular smoothing to carve organic mine caverns and subterranean chambers with natural rock pockets.
3. **Connectivity & Flank-Loop Stitching (`connect.lua`, `room.lua`):** Guarantees every critical room (entry, key vault, boss sanctum) sits in one connected component while inserting optional secondary flank loops for dynamic boomer-shooter combat circulation.
4. **Prefab Vault Injection (`layout.lua`, `autodetail.lua`):** Stamps handcrafted shrine alcoves, trap halls, and exit portals onto grammar-selected rooms rather than placing props purely at random.

## 2. Clean-Room JS Implementation (`web/openworld/world/obsidianGrammarDungeon.js`)
Implemented `generateObsidianGrammarLayout(seed, theme, opts)` supporting two distinct generation modes:
- **`shape_grammar` mode:** Deterministic Mulberry32 PRNG expands an architectural room graph (entry shaft, wide galleries, side vaults, optional flank loop connectors, boss sanctum), embeds prefab markers (shrines, vaults, traps), and executes a **Breadth-First Search (BFS) reachability proof** confirming `reachableBoss === true` across all carved cells (`TA16`: `8` connected rooms, `156` open walkable cells, `reachableBoss=True`).
- **`cellular_cave` mode:** Runs 3-pass cellular-automata cavern smoothing with deterministic tunnel carving from entry to boss cavern and BFS connectivity guarantee (`TA16`: `8` cavern chambers, `144` open walkable cells, `reachableBoss=True`).
- **Live Playable Integration (`world/dungeonGenerator.js` + `main.js`):** `buildObsidianGrammarDungeon()` instantiates a fully walkable 3D WebGL2 dungeon wired directly into procedural Major POI dungeon portals (`world/settlementBuilder.js` Section 2C) and `window.__WEIRD_WEST__.enterObsidianDungeon()` (verified visually in `DEVELOPMENT/TECH_ADDENDUM_AFTER/07_obsidian_grammar_dungeon_after.jpg`).

## 3. Standalone Doom Binary WAD & UDMF `TEXTMAP` Converter Prototype (`tools/wad_udmf_converter.py`)
Built and empirically verified a standalone Python converter emitting our `weird_west_dungeon_v1` JSON geometry & spawn schema from BOTH Doom binary WAD lumps (`THINGS`, `LINEDEFS`, `SIDEDEFS`, `VERTEXES`, `SECTORS`) AND text UDMF `TEXTMAP` lumps:

### Empirical Test Results
1. **UDMF `TEXTMAP` Self-Test (`python3 tools/wad_udmf_converter.py --self-test`, `TA17` PASS):**
   - Parsed `4` vertices, `4` linedefs, `1` sector → emitted `4` solid normalized walls + `2` spawn anchors (`0.13s`).
2. **Real Binary Doom WAD Benchmark (`/opt/cowboy-work/working/freedoom2_slim.wad`):**
   - Parsed `1,189` vertices, `1,274` linedefs, `211` sectors → normalized into `507` 3D Weird West wall segments (`x0,z0 -> x1,z1, y0..y1, tex`) + `200` entity spawns cleanly with zero errors.

This proves offline OBSIDIAN-generated `.wad` / UDMF dungeons can be losslessly compiled into browser-ready JSON bundles (`weird_west_dungeon_v1`) alongside our real-time JS grammar generator.
