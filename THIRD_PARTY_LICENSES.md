# Third-Party Licenses & Provenance

All code, textures, sprites, audio, and reference tools used in **THE WEIRD WEST** are verified free and/or open-source community resources. Zero proprietary Bethesda / Daggerfall retail data files (`ARENA2`, `WOODS.WLD`, `BLOCKS.BSA`, etc.) or commercial third-party assets are included anywhere in this repository.

---

## 1. Original Project Code & Clean-Room WebGL2 Open-World Engine
- **Files:** `web/openworld/**`, `web/openworld.html`, `game/zscript/ww_*.zs`, `tools/*.py`, `tests/*.py`, `RESEARCH/*.md`, `DEVELOPMENT/*.md`
- **License:** MIT / Original project code created cleanly for this repository.
- **Architectural Inspiration (No Copied Retail Assets):**
  - **Daggerfall Unity** (`Interkarma/daggerfall-unity`, MIT License) — Studied for floating-origin streaming world (`StreamingWorld.cs`), terrain skirts (`DaggerfallTerrain.cs`), pooled world-height cache, modular `RMB`/`RDB` block streaming, and retro billboard architecture.
  - **Daggerfall-JS** (`Lattymoy/daggerfall-js-source`, MIT License) — Studied for WebGL browser runtime patterns, Chebyshev chunk streaming, velocity-biased time-sliced chunk preloading, procedural WebGL sky/weather/emissive lighting, and lightweight world-state persistence.
  - **Universal Modder** (`rehan-remade/universal-modder`, MIT License) — Studied for disciplined modding, visual verification, and zero-paid-dependency development workflows.
  - **DOOM Infinite** (Community GZDoom roguelike mod) — Studied at the design level for `DynaMap 2.0` expedition mutations, weapon modpacks, tradeoff occult artifacts, and escalating supernatural pressure adapted cleanly onto a persistent open world.

---

## 2. Browser Engines
- **GZDoom 4.11.3 WebAssembly** (`web/cowboy/gzdoom.js`, `gzdoom.wasm.gz`, `gzdoom.pk3`, `brightmaps.pk3`, `lights.pk3`, `game_support.pk3`)
  - Upstream: `ZDoom/gzdoom` (GPLv3 / BSD / ZDoom source licenses).
- **Chocolate Doom 3.1.1 WebAssembly** (`web/chocolate-doom.js`, `web/chocolate-doom.wasm.gz`)
  - Upstream: `chocolate-doom/chocolate-doom` (GNU GPLv2).

---

## 3. Free / Open Community Game Data & Retro Western Assets
- **Freedoom: Phase 1 & Phase 2** (`web/doom-demo.wad.gz`, `web/cowboy/freedoom2_slim.wad.gz`)
  - License: Modified 3-Clause BSD License (`https://freedoom.github.io/`).
- **DBP30: The Magnificent Five** (Doomer Boards Projects, free community Doom WAD — textures/flats/sprites/maps integrated into `web/cowboy/weird_west.pk3` and 25 retro Western PNGs exported into `web/openworld/assets/` via `tools/export_openworld_assets.py`)
  - License: Free community distribution with credit to Doomer Boards Projects / DBP30 authors.
- **A Fistful of GZDoom** (`lulle`, 2025 — `web/cowboy/fistful_world.pk3`)
  - License: Free community GZDoom mod with credit to author `lulle`.
- **High Noon Drifter v1.2c** (`TerminusEst13` — `web/cowboy/hnd_gunslinger.pk3`)
  - License: Free community GZDoom gameplay mod with credit to `TerminusEst13`.
- **Realm667 Community Bestiary & Original Retro Pixel Sprites** (bundled in `web/cowboy/weird_west.pk3` and exported to `web/openworld/assets/spr/`):
  - Free Doom community sprites credited to Realm667 contributors plus original procedural pixel-art Western props/icons generated cleanly by `tools/build_weird_west.py` and `tools/export_openworld_assets.py`.
