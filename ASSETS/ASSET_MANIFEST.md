# ASSETS/ASSET_MANIFEST.md — Approved Asset Manifest for THE WEIRD WEST

## 1. Staged Runtime Packages (`web/cowboy/`)
- `freedoom2_slim.wad.gz` (7.3 MB) — Slimmed Freedoom Phase 2 IWAD (109 DMX SFX, PLAYPAL, base resources).
- `fistful_world.pk3` (33 MB) — Western architecture textures (`outlwtex.wad`, `wwood*`, `BRICK*`), 2D directional Western sprites (`SHRF`, `BEGR`, `BNDT`, `RWDY`, `GNSL`, `BBRD`, `RATT`), DMX SFX, Western MIDI.
- `hnd_gunslinger.pk3` (25 MB) — High Noon Drifter v1.2c 2D FPS weapons, animations, combat abilities, 197 16-bit VOC + 309 DMX SFX, Western MIDI.
- `cowboy_expansion.pk3` (79 KB) — Unified starter gear, `DeadeyeCarbine`, `HatThrow`, HUD pills, `COW01` Red Mesa Showdown, `PHOB01` E1M1 regression map.
- `weird_west.pk3` (~1.5 MB) — **PROJECT: THE WEIRD WEST** core module:
  - 4 interconnected persistent Hub UDMF maps (`WW01` Dustwater Crossing, `WW02` Redbone Badlands, `WW03` Blackvein Mine & Sunken Hollow, `WW04` Weeping Cross Cemetery & Sunken Chapel).
  - Curated 2D Realm667 supernatural actors (`UndeadPriest`, `UndeadHunter`, `Thrall`/Cultist, `Nightshade`, `TorturedSoul`, `Shade`) with all audio transcoded to WASM-native DMX `.lmp`.
  - Original procedural retro pixel-art 2D sprites for Weird West Survival items & world nodes (Iron Vein, Silver Vein, Brimstone Deposit, Eldritch Crystal Fissure, Timber Pile, Desert Sage, Workbench, Stash Chest, Timber Barricade, Field Campfire, Frontier Signpost) matching `ART_DIRECTION.md`.
  - Modular ZScript systems (`zscript/ww_worldstate.zs`, `ww_resources.zs`, `ww_crafting.zs`, `ww_construction.zs`, `ww_npcs.zs`, `ww_horror.zs`, `ww_hud.zs`).
  - Curated Western & Cosmic Horror MIDI tracks (`WW_TOWN.mid`, `WW_BADL.mid`, `WW_MINE.mid`, `WW_CHAP.mid`).

## 2. Contact Sheets (`ASSETS/CONTACT_SHEETS/`)
- `weird_west_frontier_sprites.png` — Visual audit of Fistful 2D Western NPC/outlaw/wildlife sprites.
- `weird_west_horror_sprites.png` — Visual audit of Realm667 2D supernatural sprites (showing approved vs rejected actors).
