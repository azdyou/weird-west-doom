# Browser Engine Evaluation & Comparison Report

**Date:** 2026-11-26  
**Objective:** Evaluate viable WebAssembly Doom/GZDoom engines against real *A Fistful of GZDoom* + *High Noon Drifter v1.2c* + *THE COWBOY GAME* expansion payloads, document browser requirements, and select the winning runtime for `/home/user/doom-demo/`.

---

## 1. Candidate Comparison Matrix

| Criterion | Chocolate Doom 3.1.1 WASM *(Existing Demo)* | `mungus43/tomb-engine` *(GZDoom 4.11.3 WASM)* — **SELECTED** | `abootnet/uzdoom-wasm` *(UZDoom WASM)* | Desktop GZDoom `g4.11.3` *(Linux Portable)* |
|---|---|---|---|---|
| **UDMF Maps & 3D Floors (`FOD01..FOD33`, `COW01`)** | ❌ Not supported (vanilla limits) | ✅ **Verified live in Chromium** (`COW01`, `FOD01`, `FOD03`, `PHOB01`) | ⚠️ Supported in engine source (no prebuilt WASM binary) | ✅ Verified (`<1.2s` headless oracle) |
| **ZScript / DECORATE / ACS / SBARINFO / MD3** | ❌ Not supported | ✅ **Verified live** (`260 ms` ZScript compile, 0 errors, MD3 + HND HUD working) | ⚠️ Supported in source | ✅ Verified (`245 ms` ZScript compile) |
| **Prebuilt WASM Binary Available** | ✅ Already built (`web/chocolate-doom.wasm`) | ✅ Yes (`gzdoom.wasm` 7.8 MB raw -> **2.6 MB** `.gz` via `Module.wasmBinary`) | ❌ None on GitHub Releases (requires full Emscripten C++ build) | ✅ Native Linux x86_64 binary |
| **COOP / COEP Headers Required?** | ❌ No | ✅ **No** (single-threaded worker + JSPI; iframe/preview safe!) | ❌ **Yes** (pthreads + `SharedArrayBuffer` requires COOP/COEP + HTTPS/localhost + iframe `allow="cross-origin-isolated"`) | N/A |
| **Browser Requirements** | Any WebAssembly browser | Chrome 125+ / Edge 119+ (JSPI + WebGL2 + OffscreenCanvas + `DecompressionStream`) | Cross-origin isolated browser with SharedArrayBuffer + WebGL2 | Linux desktop / Xvfb |
| **Rendering Backend & Performance** | Software 320×200 SDL2 | WebGL2 GLES (`+vid_preferbackend 1`, `+gl_bloom 0`) in Web Worker OffscreenCanvas | WebGL2 + Emscripten pthreads | OpenGL / GLES2 / Software |
| **Audio Architecture** | SDL2 OPL3 -> WebAudio (44.1 kHz) | Worker OpenAL shim -> Main-thread `AudioContext` + `guardAudioParam()` NaN-clamp (**verified `running`, 49+ real SFX/music plays**) | Emscripten OpenAL + `guardAudioParam()` (adopted into our shell!) | OpenAL / ZMusic |
| **Save Persistence** | MEMFS / config | **IDBFS (`/saves`)** mounted in `engine.worker.js` with periodic `FS.syncfs` | IDBFS (`/home/web_user/.config`) | Local filesystem |
| **Role in Final Deliverable** | **Preserved intact at `/classic.html`** for authentic E1M1 Phobos Outpost regression testing | **Primary production engine on `/index.html`** powering **THE COWBOY GAME** | Source-inspected (`web/serve.py`, `uzdoom-loader.js`); adopted its `guardAudioParam()` WebAudio NaN guard | Rapid local verification oracle during mod & map builds |

---

## 2. Empirical Browser Benchmarks (Headless Chromium 156 + SwiftShader WebGL2)

Measured live via `/home/user/doom-demo/tests/test_cowboy_game.py` against `http://127.0.0.1:8080/` (`960×540` GLES2):

| Mission | Engine | Boot to 16 Frames | WebGL2 Draw Calls | AudioContext | Console / Page / GZDoom Errors | Status |
|---|---|---:|---:|---|---|---|
| `COW01` (*Red Mesa Showdown*) | GZDoom 4.11.3 WASM | **5.3 s** | 5,089+ | `running` (49 plays) | 0 / 0 / 0 | **PASS** |
| `FOD01` (*El Passo*) | GZDoom 4.11.3 WASM | **7.6 s** | 31,860+ | `running` (23 plays) | 0 / 0 / 0 | **PASS** |
| `FOD03` (*Bloody River*) | GZDoom 4.11.3 WASM | **13.6 s** | 123,397 | `running` (4 plays) | 0 / 0 / 0 | **PASS** |
| `PHOB01` (*Phobos Outpost GZDoom*) | GZDoom 4.11.3 WASM | **6.7 s** | 6,645 | `running` (22 plays) | 0 / 0 / 0 | **PASS** |
| `E1M1` (`/classic.html` Regression) | Chocolate Doom 3.1.1 WASM | **~2.0 s** | Software 320×200 | `running` (44.1 kHz) | 0 / 0 / 0 | **PASS** |

*Note:* Headless Chromium runs software SwiftShader (~5–23 FPS); on hardware-accelerated desktop GPUs `tomb-engine` achieves 60–98 FPS with `+vid_preferbackend 1` (GLES2) and `+gl_bloom 0`.

---

## 3. Tooling Audits (Universal Modder & REA)

- **Universal Modder (`um` 0.2.0):**
  - `um scan /home/user/doom-demo` identified `id Tech / Doom family [70%]` -> Route 1 (WAD/PK3/PK4 modular loading).
  - Consulted `universal-modder/skills/mashup-mods/SKILL.md` and `misc-engines.md` to design a non-destructive 3-layer PK3 stack (`fistful_world.pk3` -> `hnd_gunslinger.pk3` -> `cowboy_expansion.pk3`) with automated cross-mod collision scanning before merging.
- **REA (`rea-agents@6.10.1` on Node `v22.23.5`):**
  - `rea doctor`, `rea capabilities`, and `rea audit-release-exposure /home/user/doom-demo/web` confirmed zero leaked secrets, credentials, or exposed source maps in the served web directory.
  - Guided engine-layer code inspection of `tomb-engine/demo/engine.worker.js` and `uzdoom-wasm/web/uzdoom-loader.js`, catching and fixing two subtle upstream JS issues: (1) duplicate `window`+`document` keydown listeners in `tomb-engine`'s demo harness, and (2) OpenAL zero-distance doppler `NaN` propagation into WebAudio `AudioParam` setters.
