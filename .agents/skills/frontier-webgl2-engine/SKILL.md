---
name: frontier-webgl2-engine
description: Project-specific engineering, rendering, World QA Mode, and verification playbook for THE FRONTIER (The Hollow West) — custom pure ES6 native WebGL2 open-world Weird Western engine in /home/user/doom-demo.
---

# THE FRONTIER — Custom ES6 WebGL2 Engine Skill

## Verified Runtime Truth
- **Canonical Game Runtime:** `web/index.html` → `web/openworld/main.js` (zero-bundler pure ES6 modules, native WebGL2 GLSL 300 es renderer in `web/openworld/engine/renderer.js`, served from `web/` on `0.0.0.0:8080`).
- **Legacy Preserved Demo:** `web/classic.html` (`chocolate-doom.js`, `chocolate-doom.wasm.gz`, `doom-demo.wad.gz`) — separate runtime; never break or overwrite it, and never confuse it with the open-world engine.
- **No Node/Vite/Three.js build step:** Edit `web/openworld/**/*.js` and `web/index.html` directly; verify syntax with `node --check` and full runtime behavior via headless Playwright (`/usr/lib/chromium/chromium`).

## Standing Non-Negotiables
1. **Zero AI-generated or paid assets:** Never call FAL, image/3D/audio generation APIs, or paid services. Use verified repo/mod/free assets only.
2. **One unified open world:** Never split into disconnected selectable game modes.
3. **New game starting gear:** ONLY basic Revolver (`revolver`, slot 0). Dedicated `[F]` Whip quick-melee + precise 220ms ULTRAKILL timing parry (NOT a firearm hotbar slot, NOT hold-to-block).
4. **Audio hygiene:** `dog_bark` is permanently eradicated; rats never emit gunfire; weapon SFX sync to animation frames; spatial 3D distance/occlusion/reverb active.
5. **Corpse retention:** Slain enemies leave deliberate, grounded corpse sprites that persist for a configurable lifetime (and respect performance caps) instead of vanishing immediately.
6. **Repository size discipline:** Keep `/home/user/doom-demo` ≤ 125 MB (`du -sm`). Never commit re-encoded copies of unchanged binary screenshots/audio; place transient/large archives in `/opt/cowboy-work/`.

## World QA Mode Contract (Developer-Only)
- Hidden in normal play; gated behind URL param `?qa=1` OR dev console/keybind (`F9` when enabled, or `window.__FRONTIER_QA__`).
- Exposes real-time 3D WebGL2 wireframe debug lines/boxes (`renderer.drawDebugLines`), 2D projected overlay labels & telemetry (`#qa-overlay-canvas`), object inspector, teleportation, and automated validators (`runAllValidators()`):
  - Terrain & ground-contact / floating / sinking checks
  - Structural alignment, doorway clearance & roof/wall seam checks
  - Path/road connectivity & obstacle overlap checks
  - Scale & proportion sanity checks (doorways, buildings, props, enemies, horse)
  - Material/UV/texture-binding & shader compilation checks
  - Biome transition & chunk seam checks
  - Frame telemetry (draw calls, triangle/vertex count, FPS, billboards, particles, active corpses, console errors)

## Verification Workflow
1. Write or extend failing tests first (including failure-injection tests for QA validators).
2. Run deterministic Playwright QA capture (`tests/run_world_qa_suite.py`) writing `artifacts/qa/shots/*.jpg` and `artifacts/qa/world_qa_report.json`.
3. **Visually inspect EVERY captured screenshot via `read_file`** — never trust automated metrics alone.
4. Run full regression suites (`tests/test_world_qa_validators.py`, `tests/test_technical_addendum_20pt.py`, `tests/test_visual_qa_audit.py`, `tests/test_playtest_polish_di.py`, `tests/test_repair_brief_50pt.py`).
5. Confirm `LIVE_HTTP=200`, `0` console/page errors, clean `git status`, and repo size `<= 125 MB`.
