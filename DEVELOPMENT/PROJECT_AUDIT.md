# Honest Project Audit — THE FRONTIER (Unified Weird West)

**Date:** 2026-11-26  
**Repository:** `/home/user/doom-demo` (branch `fusion/unified-weird-west`)  
**Baseline Checkpoint:** `v-pre-master-dev-prompt` / `backup/pre-master-dev-prompt` (`18753de`)

---

## 1. Verified Runtime Reality (Zero Assumptions)

- **Primary Game Engine:** Pure zero-bundler ES6 **WebGL2 (`GLSL 300 es`)** runtime served statically from `/home/user/doom-demo/web/index.html` and `/home/user/doom-demo/web/openworld/`. There is **no** `package.json`, `vite.config`, `webpack.config`, or `tsconfig.json`.
- **Preserved Legacy Runtime:** The original Chocolate Doom browser WASM build (`web/chocolate-doom.js`, `web/chocolate-doom.wasm.gz`, `web/doom-demo.wad.gz`, `web/classic.html`) remains intact and verified (`HTTP 200`, `T48_chocolate_doom_wasm_preserved`).
- **Live Local Preview:** Served over HTTP on `0.0.0.0:8080` (`http://127.0.0.1:8080/index.html`, verified `LIVE_HTTP=200`).
- **Tooling Verified in Sandbox:** `node v20.20.2`, `python3 3.13.18`, Playwright + Chromium (`/usr/lib/chromium/chromium` / `/usr/bin/chromium`), Pillow.

---

## 2. What Is Actually Working & Verified

| Domain | Verified Implementation | Proof |
|---|---|---|
| **WebGL2 World & Streaming** | 880m×880m continuous frontier, 7 macro biomes, 16 canonical frontier settlements/forts/mines, Catmull-Rom railroad with embankment skirts & trestle bents, 5 continuous dirt road corridors, dynamic day/dusk/night + weather (`sunny`, `sandstorm`, `eclipse`, `rain`), 3D debug wireframe pass | `run_world_qa_suite.py` (11/11), `test_repair_brief_50pt.py` (`T37..T40`) |
| **Developer-Only World QA Mode** | Hidden in normal play (`?qa=1` / `F10`), 18 interactive toggles, live center-screen object inspector raycast, 6 geometry/placement/asset validators, failure-injection harness, 11-location automated visual QA suite | `test_world_qa_validators.py` (13/13), `run_world_qa_suite.py` (11/11) |
| **Combat, Arsenals & Whip Parry** | Revolver-only start, 12-slot HND arsenal progression, dedicated `[F]`/RMB Whip melee/parry (0 ammo), Ultrakill projectile reflection + hitstop + heal + melee windup stagger + unblockable AOE rejection, A* pathfinding + wall LOS blocking | `test_technical_addendum_20pt.py` (`TA03..TA07`), `test_repair_brief_50pt.py` (`T18..T33`) |
| **Deliberate Corpse Retention & Decay** | Slain foes transition `dying -> settled` grounded corpses that remain visible for configurable `45s` (`maxActiveCorpses=16` LRU cap) before cleaning up cleanly while independent `loot_satchel` drops persist across save/load | `test_world_qa_validators.py` (`P1_01`), `test_repair_brief_50pt.py` (`T11`, `T12`) |
| **Western High-Noon Duels** | Clean `WesternDuelManager` (`westernDuel.js`): `challenge -> staredown -> draw_window -> resolved`, early-draw dishonor penalty (`-5` Marshals rep), timed reaction victory + gold/reputation payout, 3 challengers | `test_world_qa_validators.py` (`P1_02`), `artifacts/qa/shots/10_sunset_duel_staredown.jpg` |
| **Readable Frontier Lore & Journal** | `LoreDocumentManager` (`loreDocuments.js`): 6 grounded world lore documents, `[E]` modal reader, Ledger `[J]` Frontier Journal archive, full save/load persistence | `test_world_qa_validators.py` (`P1_03`), `westernHud.js` |
| **Survivalism, DRLA & Omens** | Tree chopping + stump/sapling regrowth, ore mining + smelting, 3D ghost placement/rotation/dismantle (`10+` buildables), clean-room DRLA armor/boots/modpacks/assemblies, Corruption Omens shrine deck (`8` cards), Souls-like boss capability rewards | `test_technical_addendum_20pt.py` (`TA10..TA15`), `test_repair_brief_50pt.py` (`T34..T36`) |
| **Procedural Dungeons & WAD/UDMF** | Connected room-graph mines/crypts/caves + Obsidian shape-grammar & cellular cave generators with grounded 3D stone-and-timber fire braziers + Python `tools/wad_udmf_converter.py` verified on self-test & `freedoom2_slim.wad` | `test_technical_addendum_20pt.py` (`TA16`, `TA17`), `test_playtest_polish_di.py` (`P06..P10`), `artifacts/qa/shots/08_obsidian_dungeon_interior.jpg` |
| **Audio & Wildlife** | `105` normalized OGG SFX + `6` music tracks, spatial 3D WebAudio + interior/exterior reverb, `dog_bark.ogg` permanently eradicated; living horses, calm friendly town dogs, staggered bird takeoffs | `test_technical_addendum_20pt.py` (`TA01`, `TA02`), `test_visual_qa_audit.py` (`A01`, `A03`) |

---

## 3. Honest Gaps & Known Limitations

- **2.5D Billboard Actors & Flora:** Enemies, NPCs, wildlife, corpses, and flora use classic retro pixel-art camera-facing billboards (`WebGL2` batched quads) rather than skeletal 3D meshes. This is an intentional retro Doom/Weird West aesthetic decision, though silhouette depth from extreme vertical pitches remains flat.
- **No Full Live GZDoom ZScript Runtime:** Upstream mods (`DOOM Infinite 0.98`, `DRLA 1.1.5`, `Corruption Cards v5.5`, `BLOOM`, `Survivalism`) are **never** executed as GZDoom ZScript inside the browser. Their verified mechanics are cleanly re-implemented in original ES6 modules without copying restricted binaries.
- **Automated Audio Perceptual Verification:** Automated Playwright tests validate WebAudio buffer loading (`105` OGGs), event firing, spatial/reverb state, and RMS/dB normalization, but cannot substitute for human listening across speakers/headphones.
- **Single-Player Local Persistence Only:** Save state lives in browser `localStorage` (`weird_west_save_v4`), with no cloud sync or multiplayer networking.
- **Next-Increment Content Depth:** Multi-phase boss arenas, expanded saloon minigames (poker/bounty boards), deeper town NPC schedules, and full multi-level WAD/UDMF streaming into the WebGL2 dungeon loader remain planned roadmap items (see `DEVELOPMENT/ROADMAP.md`).
