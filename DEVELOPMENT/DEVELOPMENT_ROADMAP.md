# DEVELOPMENT ROADMAP — THE WEIRD WEST

## Completed & Verified Milestones
- [x] **Unified Weird West Open-World Foundation** (`Verified complete`) — Continuous streaming world, 16 landmarks, High Noon Drifter weapons, ULTRAKILL whip parry & slide, Survivalism harvesting/crafting/building, New Vegas dialogue/factions, DOOM Infinite multi-floor dungeons, World QA Mode (`118/118`).
- [x] **Master Directive Production Sprint 1** (`Verified complete`, `125/125 PASS`) —
  - Coherent 21-sprite retro Weird West & Cosmic Horror asset family (`eldritch_wendigo`, `hollow_preacher`, `star_leviathan` + animations/corpses, `bounty_board`, `saloon_chandelier`, `saloon_bottles`, `saloon_swing_doors`, `street_lamp`, `biomech_repeater`).
  - Enterable hollow 3D Western town buildings (`saloon`, `general`, `jail`, `hotel`) with role-specific 3D furniture, mounted interior sprites, smooth floor step-up, and wooden floorboard footstep audio.
  - Braced Black Hollow Mine headframe derrick & synchronous `3×3` teleport chunk-ring loading.
  - Interactive Frontier Bounty Board (`[E]` at town boards + Ledger tab) with 4 live persistent contracts, compass tracking, target spawning, and gold/XP/relic claims.
  - RDR-inspired aged-brass & saddle-leather HUD overhaul with rotating SVG 8-chamber revolver cylinder gauge & active bounty tracker ribbon.

## Next Concrete Tasks (Sprint 2)
1. **Dedicated First-Person Viewmodel for Void-Spine Lever Repeater** (`Not started`) — Generate & integrate idle, fire, lever-cycle, and reload PSprite frames so wielding the cosmic trophy weapon shows bespoke eldritch bone-and-brass first-person art.
2. **Additional Enterable Landmark Interiors** (`Not started`) — Make Chapel (`weeping_cross`), Fort Rio Lobo Bank Vault, and Stagecoach/Rail Depots enterable with custom furniture & lore/loot caches.
3. **Shader Point-Light Clamp & Night Lantern Atmosphere** (`Not started`) — Clamp additive town point lights in `renderer.js` so overlapping campfire/streetlamp zones keep crisp NPC color fidelity at midday while glowing warmly at dusk/night.
4. **Mountable Frontier Horses** (`Not started`) — Allow players to mount corralled town horses (`[E]`) for faster overland riding across the 16 connected frontier regions.
5. **Expanded Cosmic Horror Boss Mechanics** (`Not started`) — Add a Phase-2 rage transition (tentacle ring telegraph + summons) for `star_leviathan` at `50% HP` and bespoke boss audio cues.
