# Developer-Only World QA Mode & Visual Geometry Verification

**Primary Module:** `web/openworld/engine/worldQaInspector.js`  
**WebGL2 Wireframe Pass:** `web/openworld/engine/renderer.js` (`progDebugLines`, `debugLines`, `debugLinesXray`)  
**HUD DOM (Hidden by Default):** `web/index.html` (`#qa-overlay-canvas`, `#qa-panel`)  
**Test Suites:** `tests/test_world_qa_validators.py` (`13/13 PASS`), `tests/run_world_qa_suite.py` (`11/11 PASS`)

---

## 1. Strict Hidden-in-Normal-Play Guarantee

- Normal gameplay starts with `WorldQaInspector.enabled = false`.
- `#qa-panel` carries `.hidden`, `#qa-overlay-canvas` has `display: none`, and `renderer.stats.debugLineVerts === 0`.
- Verified automatically by `QA01_hidden_in_normal_play` (`{'qaEnabled': False, 'panelHidden': True, 'canvasDisplay': 'none'}`).
- Activation requires either URL parameter `?qa=1`, pressing developer hotkey **`F10`**, or calling `window.__FRONTIER_QA__.enable()` from automated test scripts.

---

## 2. Interactive Controls & 18 QA Toggles

| Category | Toggles / Controls |
|---|---|
| **3D Wireframe Overlays (`progDebugLines`)** | `colliders`, `structures`, `roadsAndRail`, `terrainGrid`, `propAnchors`, `corpsesAndLoot`, `spawnPoints`, `navPaths`, `dungeonRooms`, `xrayDepth` |
| **2D HUD & Telemetry** | `labels`, `inspector`, `validatorBadges`, `perfHud`, `minimapVectors`, `biomeTint`, `freezeAi`, `godMode` |
| **Live Navigation & Environment** | Preset location teleports (`Dustwater`, `Rio Lobo`, `Corbucci Fort`, `Black Hollow`, `Tempio Diablo`), time-of-day slider (`0..24h`), weather switcher (`sunny`, `sandstorm`, `eclipse`, `rain`), `Hide [F10]` toggle |
| **Center-Screen Object Inspector** | Live raycast inspecting structures, sprites, props, enemies, corpses, and interactables — prints exact `id`, `name`, `kind`, world `(wx, wy, wz)`, `terrainY`, `groundDeltaY`, `size`, `texKey`, and `biome` |

---

## 3. All 6 Geometry, Placement & Asset Validators

Every validator returns structured `{ id, status: 'PASS'|'WARN'|'FAIL', issueCount, issues: [{ code, id, wx, wz, detail }] }`:

1. **`grounding`:** Detects floating props (`FLOATING_PROP`, `groundDeltaY > 0.35m` unless explicitly `mounted: true` such as furnace flames, wall torches, altar sigils, or brazier fires) and sunken props (`SUNKEN_PROP`, `groundDeltaY < -0.45m`).
2. **`structures`:** Audits every registered structure in `ch.structures` for roof alignment gaps (`ROOF_ALIGNMENT_GAP`), unskirted hillside foundation gaps (`UNSKIRTED_FOUNDATION_GAP`), and undersized doorways (`DOORWAY_TOO_SMALL`).
3. **`roadsAndRail`:** Tests every registered structure footprint against all 5 `ROAD_PATHS` corridors and `RAILROAD_PATH` splines (`STRUCTURE_BLOCKS_ROAD`).
4. **`scaleBounds`:** Flags invalid or extreme sprite/actor dimensions (`INVALID_ENTITY_SCALE`, NaN/zero/absurd aspect ratios).
5. **`assetsAndShaders`:** Confirms all WebGL2 shaders compiled (`shaderCompiled`) and zero sprites or world meshes reference missing/unloaded texture keys (`MISSING_TEXTURES_REFERENCED`).
6. **`navigationAndWater`:** Validates water/shoreline clearances and non-degenerate collider bounds across loaded chunks.

---

## 4. Failure-Injection Proof (`tests/test_world_qa_validators.py`)

To prove the validators are **not** rubber-stamping a green badge, `tests/test_world_qa_validators.py` runs `6` targeted synthetic defect injections via `window.__FRONTIER_QA__.injectFailure(...)` and asserts every single one flips status to `FAIL` with the exact expected defect code:

- `QA02_clean_world_validators_pass`: Clean baseline -> `overall=PASS pass=6 warn=0 fail=0`
- `QA03`: Injected floating prop -> `FAIL ['FLOATING_PROP']`
- `QA04`: Injected sunken prop -> `FAIL ['SUNKEN_PROP']`
- `QA05`: Injected broken building -> `FAIL ['ROOF_ALIGNMENT_GAP', 'UNSKIRTED_FOUNDATION_GAP', 'DOORWAY_TOO_SMALL']`
- `QA06`: Injected road-blocking structure -> `FAIL ['STRUCTURE_BLOCKS_ROAD']`
- `QA07`: Injected invalid scale sprite -> `FAIL ['INVALID_ENTITY_SCALE']`
- `QA08`: Injected missing texture reference -> `FAIL ['MISSING_TEXTURES_REFERENCED']`
- `QA09`: Live center-screen raycast returns exact structure metadata (`bldg_dbp_jail_-14_13`, `groundDeltaY: 0`, `size: 11.0x6.6x9.5m`)
- `QA10`: Zero console errors, zero page errors (`console=[] page=[]`)

---

## 5. Automated 11-Location Visual QA Suite (`tests/run_world_qa_suite.py`)

Captures 11 deterministic 1280×720 screenshots into `artifacts/qa/shots/` and writes `artifacts/qa/world_qa_report.json`:

- **Latest Verified Result:** `11/11 PASS`, `totalFails=0`, `warns=0`, `blank=0`, `consoleErr=0`, `pageErr=0`, `DC=34..191`, `TRIS=2676..22452`, `stdLuma=18.2..46.3`.
