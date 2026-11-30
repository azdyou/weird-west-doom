# Engineering Roadmap — THE FRONTIER

---

## Completed Coherent Increments

- **Baseline (`402a474`):** Unified Weird West WebGL2 open world, HND arsenal, Survivalism, DOOM Infinite crypts, living wildlife, A* navigation, multi-res HUD (`68/68 PASS`).
- **Technical Addendum (`18753de`):** Audio overhaul (`105` OGGs, `dog_bark.ogg` eradicated), Ultrakill Whip parry, DRLA clean-room armor/modpacks, Corruption Omens, Weather Manager, Boss capability rewards, Regional Populator, Obsidian shape-grammar dungeons, Python WAD/UDMF converter (`88/88 PASS`).
- **Master Development Prompt — Increments 1 & 2 (Current Release):**
  - Installed `34` curated non-generative AI engineering skills (`.agents/skills/` + custom `frontier-webgl2-engine`).
  - Built complete **Developer-Only World QA Mode** (`F10` / `?qa=1`), WebGL2 `progDebugLines` wireframe pass, 18 interactive toggles, live center-screen Object Inspector, `6` geometry/placement/asset validators proven via failure-injection (`13/13 PASS`), and automated 11-location visual QA suite (`11/11 PASS`).
  - Replaced instant corpse deletion with **Deliberate Grounded Corpse Retention & Decay** (`45s` default, LRU cap `16`, persistent independent loot satchels).
  - Implemented **Guns of Eschaton Western Duels** (`westernDuel.js`, 3 challengers, fair staredown, early-draw dishonor penalty, reaction timing & payout).
  - Implemented **Readable Frontier Lore Documents & Ledger Journal** (`loreDocuments.js`, 6 world documents, `[E]` parchment reader, Ledger `[J]` archive, save/load persistence).
  - Fixed all `8` real world/visual defects uncovered by QA validators and screenshot review (`112/112 PASS` across all 6 Playwright suites).

---

## Planned Next Increments (Honest Scope)

- **Increment 3 — Boss Arenas & Multi-Phase Encounters:** Dedicated telegraph phases, destructible cover pillars, and environmental hazards for *Black Hand Burt* (Corbucci Stronghold) and *Iron Maulotaur* (Fort Cinder).
- **Increment 4 — Town Life & Saloon Economy:** Time-of-day NPC schedules (saloon evenings vs daytime patrol), bounty board contract generation, and interactive saloon poker/dice wagers.
- **Increment 5 — Live WAD/UDMF JSON Level Streaming:** Connect `tools/wad_udmf_converter.py` JSON output directly into `dungeonGenerator.js` as a selectable custom delve loader alongside procedural Obsidian Grammar and Cellular Cave layouts.
- **Increment 6 — Audio & Combat Polish:** Biome-reactive footstep surface materials (dirt, boardwalk timber, stone, shallow water), spatial ambient occlusion cues, and optional player settings menu (mouse sensitivity, FOV, corpse retention duration slider, audio bus sliders).
