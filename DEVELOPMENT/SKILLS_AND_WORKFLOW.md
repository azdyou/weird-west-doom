# Curated AI Engineering Skills & Workflow

**Workspace Path:** `/home/user/doom-demo/.agents/skills/`  
**Total Installed Skills:** `34` (`1.7 MB` total)  
**Policy Compliance:** Strictly **ZERO** AI asset-generation skills (no ComfyUI, Stable Diffusion, Midjourney, Meshy, Tripo, AudioCraft, ElevenLabs, or procedural generative-art generators). Every skill is strictly engineering, architecture, debugging, game-design, modding-analysis, or QA discipline.

---

## 1. Upstream Sources & Provenance

Cloned cleanly into `/opt/cowboy-work/skills_repos/` (outside git) and copied selectively into `.agents/skills/`:

| Pack / Prefix | Upstream Repo & Verified Commit | Count | Purpose |
|---|---|---|---|
| `threejs-*` | `threejs-game-skills` (`8cbda8b`) | 7 | Graphics architecture, gameplay feel, VFX shader hygiene, performance profiling, visual QA & release verification |
| `gd-*` | `awesome-gamedev-agent-skills` (`fe33206`) | 11 | Game AI, procedural generation, level design, physics/collision, shader math, performance, UI/UX, audio architecture |
| `sp-*` | `superpowers` (`22f0b46`) | 7 | Systematic root-cause debugging, TDD/verification-before-completion, plan execution, code review discipline |
| `um-*` | `universal-modder` (curated local pack) | 8 | Mod forensic analysis, engine porting, mashup compatibility, clean-room reverse-engineering |
| `frontier-webgl2-engine` | Custom workspace skill (authored specifically for this repo) | 1 | Encodes THE FRONTIER's exact pure-ES6 WebGL2 engine boundaries, `ChunkStreamer` / `BoxBatchBuilder` structure registration, `WorldQaInspector` API, and Playwright visual verification gates |

---

## 2. How Skills Were Applied in Increments 1 & 2

1. **Systematic Debugging (`sp-systematic-debugging`):** Every failure during validation (e.g., `HndWeaponController.state` read-only getter, `shrine_altar` elevated pedestal flame false-positive, `ROAD_PATHS[2]`/`[4]` intersections, floating dungeon `lantern` sconces, `df_tree_pine` yucca sprite mis-assigned as a 5.7m forest tree) was traced to its exact code root cause before editing.
2. **Verification Before Completion (`sp-verification-before-completion`, `threejs-qa-release`):** No visual or gameplay fix was claimed complete until verified both programmatically (all 6 Playwright suites, `112/112 PASS`) AND visually via direct screenshot inspection (`read_file` on `artifacts/qa/shots/01..11_*.jpg`).
3. **Engine-Aware Invariants (`frontier-webgl2-engine`, `gd-level-design`, `gd-procedural-gen`):** Enforced single-source-of-truth structure registration (`BoxBatchBuilder.registerStructure`), terrain slope/road/rail clearance rules, and clean separation between normal gameplay and developer QA tooling.
