# THE WEIRD WEST — Endless Frontier Open World & GZDoom Campaign

A browser-playable Weird West first-person action-RPG & shooter running locally on WebGL2 + Web Audio, uniting **three complementary modes** in one clean workspace:

1. **★ Flagship Mode — Continuous Streaming Open World (`/openworld.html`)**
   - A hand-rolled, zero-dependency **WebGL2 (`GLSL 300 es`) continuous open-world frontier engine** engineered directly from source-level architectural analysis of **Daggerfall Unity**, **Daggerfall-JS**, **GZDoom**, and **DOOM Infinite**.
   - **Zero Loading Screens Across the Overworld:** Seamless 7×7 Chebyshev chunk streaming (`448m × 448m` live horizon), continuous floating-origin coordinate recentering (`StreamingWorldState`), LOD 0/1 terrain with vertical border skirts (`0.000m` verified chunk seam error), velocity-biased time-sliced preload (`<= 2 chunks/frame`), typed-array buffer pooling (`ArrayPool`), and explicit WebGL VBO/IBO disposal on unload (`peakLoadedChunks = 49`, `~10.6 MB` JS heap across 356 chunk loads).
   - **8 Continuous Frontier Biomes & Living Infrastructure:** Red Mesa Desert, Redrock Canyon, Pine Timber Highlands, Sagebrush Badlands, Alkali Salt Flats, Rio Rojo River Valley, Occult Rift Zone, and 5 safe Frontier Towns connected by continuous dirt roads, iron railroad & trestles, telegraph poles, and flowing river/lake basins.
   - **Dynamic Sky, Weather & Lighting:** Real-time Day/Night cycle with procedural sun/moon/starfield/clouds, warm night-emissive saloon & store windows, and Clear Frontier / Highland Dust Storm / Red Occult Fog weather presets.
   - **Daggerfall-Style Modular Subterranean Expeditions (`DynaMap 2.0`):** Enterable mines, crypts, and occult sanctums with procedural expedition mutations, silver veins, shrines, relic vaults, and seamless exit back onto the overworld.
   - **DOOM Infinite Combat & Progression Layer:** 4 weapons (`Peacekeeper .45`, `Coach Shotgun`, `Frontier Repeater`, `Woodsman Axe`) + alt-fire, 5 Weapon Modpacks with meaningful buffs & tradeoffs, 5 Occult Artifacts (max 2 active), escalating Supernatural Pressure (`Tiers 0–4`, calmed in safe towns), and strict performance budgets (`<= 12` active foes, `<= 10` FIFO corpses, AI culled beyond `85m`).
   - **Red Dead-Inspired Clean Western HUD & Handcrafted Menus:** Antique brass Health & Stamina core rings, 6-chamber revolving cylinder plate, slim compass ribbon, interactive antique parchment World Map & Fast Travel (`[M]`), Satchel/Mods/Artifacts (`[I]`), Journal (`[J]`), Character (`[C]`), Camp Save/Load (`[ESC]` / `localStorage`), and optional `[F3]` live streaming profiler.

2. **GZDoom 4.11.3 WASM — The Weird West & Cowboy Campaign (`/`)**
   - Runs **GZDoom 4.11.3 WebAssembly** (`WebGL2` + `OffscreenCanvas` Worker + `Web Audio` + `IDBFS` saves) featuring **Dustwater Crossing (`WW01–WW04`)** with a redesigned Red Dead-inspired decluttered HUD, all 5 maps of **DBP30: The Magnificent Five (`MF01–MF05`)**, **Red Mesa Showdown (`COW01`)**, **A Fistful of GZDoom (`FOD01..FOD11`)**, **High Noon Drifter**, and **Phobos Outpost (`PHOB01`)**.

3. **Classic E1M1 Regression (`/classic.html`)**
   - Preserved **Chocolate Doom 3.1.1 WASM** build running Freedoom E1M1.

---

## Quick Start

```bash
python3 /home/user/doom-demo/tools/serve.py
```

- **Continuous Open World (Flagship):** `http://127.0.0.1:8080/openworld.html`
- **Frontier Launcher & GZDoom WASM:** `http://127.0.0.1:8080/`
- **Classic E1M1 Regression:** `http://127.0.0.1:8080/classic.html`

---

## Controls — Continuous Open World (`/openworld.html`)

| Input | Action |
|---|---|
| `W A S D` / Arrows | Move & Strafe · `Shift` Sprint · `Space` Jump |
| Mouse (click viewport) | Pointer-Lock Free Look |
| Left Click | Primary Fire / Axe Swing |
| Right Click / `Q` | Alt-Fire (Fan the Hammer · Twin Blast · Deadeye Shot · Heavy Chop) |
| `1` – `4` / Wheel | Peacekeeper `.45` · Coach Shotgun · Frontier Repeater · Woodsman Axe |
| `R` | Reload Cylinder / Magazine |
| `E` | Interact (Town NPCs, Workbenches, Mines, Ore Veins, Trees, Campfires, Chests, Shrines) |
| `M` | Interactive Daggerfall-Style Parchment World Map & Fast Travel |
| `I` | Gunslinger Satchel, Crafting, Weapon Modpacks & Occult Artifacts |
| `J` / `C` / `ESC` | Frontier Journal / Character Sheet / Camp Menu (Save, Load, Time, Weather) |
| `F5` / `F9` | Quick-Save / Quick-Load (persists player state, discoveries & chunk mutations in `localStorage`) |
| `F3` | Toggle Live Streaming & Memory Profiler Overlay (hidden by default) |

---

## Build & Verification Pipeline

```bash
# Re-export verified retro Western open-world textures & sprites (45 PNGs, 272 KB)
python3 tools/export_openworld_assets.py

# Rebuild GZDoom Weird West PK3 (includes redesigned decluttered RDR-inspired HUD)
python3 tools/build_weird_west.py

# Run ALL 6 automated Chromium WebGL2 / WASM verification suites
python3 tests/test_daggerfall_openworld.py   # Open World streaming, seams, persistence, dungeon, HUD
python3 tests/test_cowboy_game.py            # Launcher, COW01, FOD01, FOD03, PHOB01
python3 tests/test_weird_west_rebuild.py     # Seamless WW01-WW04 + DBP30 MF01-MF05 + Web Audio
python3 tests/test_controls_playtest.py      # Interactive GZDoom gunslinger controls
python3 tests/test_audio_playtest.py         # 26 SFX + Stereo OPL3 Western Music + live actions
python3 tests/test_smoke_and_visuals.py      # Classic Chocolate Doom E1M1 regression
```

---

## Architecture & Research Documentation

- [`RESEARCH/DAGGERFALL_ARCHITECTURE_ANALYSIS.md`](RESEARCH/DAGGERFALL_ARCHITECTURE_ANALYSIS.md) — Source-verified 18-subsystem reverse-engineering study of `daggerfall-js-source`, `daggerfall-unity`, `gzdoom`, and `universal-modder`.
- [`RESEARCH/DOOM_INFINITE_ADAPTATION.md`](RESEARCH/DOOM_INFINITE_ADAPTATION.md) — Adaptation of DOOM Infinite's DynaMap 2.0, Weapon Modpacks, Tradeoff Artifacts, and Supernatural Pressure onto a persistent open world with strict performance budgets.
- [`DEVELOPMENT/DAGGERFALL_OVERHAUL_REPORT.md`](DEVELOPMENT/DAGGERFALL_OVERHAUL_REPORT.md) — Engineering summary, real Chromium streaming benchmarks, and before/after HUD visual audit.
- [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md) — Complete provenance & license attribution for all included free/open-source assets and reference architectures.
