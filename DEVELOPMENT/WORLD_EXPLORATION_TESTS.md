# THE WEIRD WEST — World Exploration, Dialogue, Barter & Kenshi World States Report

**Modules Verified:** `game/maps/build_weird_west_maps.py`, `game/zscript/ww_npcs_dialogue.zs`, `game/zscript/ww_ui_handler.zs`, `tools/build_weird_west.py` (`MAPINFO` Cluster 77 Hub)  
**Live Test Harness:** `tests/test_weird_west_rebuild.py` (Chromium WebGL2 WASM)

---

## 1. Nine-Region Interconnected Frontier Hub (Physical Road Travel Only)

All 9 regions belong to **`cluster = 77` (`hub`)** in `MAPINFO`. Signposts (`WW_Signpost`) **strictly display compass road directions and never teleport the player** (`AFTER_SHOTS/01b_ww01_signpost_directions_no_teleport.png`).

| Region | Map Code | Palette & Visual Identity | Physical World Exits (Walk-Through Roads/Passes/Tunnels) | Live Visual Proof |
|---|---|---|---|---|
| **Dustwater Crossing (Hub Town)** | `WW01` | Warm desert timber (`MFWEST05`/`MFWESTSA`), cobblestone plaza (`WW_COBBL`), oil lanterns, Monument Valley blue sky (`MFSKY1`) | **North Road Arch** -> `WW02` · **South Arch** -> `WW04` · **West Wagon Road** -> `MF01` · **East Pass** -> `MF04` | `01`, `01b`, `02`, `02b` |
| **Redbone Canyon & Pine Ridge** | `WW02` | Rust-red sandstone (`WW_REDDT`), sage-green pine glades (`WW_GRASS`), 18 choppable multi-species trees, storm sky (`MFSKY2`) | **South Trail** -> `WW01` · **East Mine Mouth** -> `WW03` · **West Pass** -> `MF03` · **North Canyon** -> `MF05` | `03`, `04`, `04b` |
| **Black Hollow Mine & Rift** | `WW03` | Charcoal basalt slate (`WW_SLATE`), steel mine rails (`WW_RAIL`), 12 ore veins, electric-blue occult rift chamber (`WW_RIFT` + `#44AAFF` light) | **West Mine Exit** -> `WW02` · **East Drainage Shortcut Tunnel** -> `WW04` | `05`, `05b`, `06` |
| **Weeping Cross Cemetery** | `WW04` | Mossy flagstone (`WW_COBBL`), grave mud (`WW_MUD`), gothic church, tombstones, starry night sky (`MFSKY3`) & indigo mist | **North Iron Gate** -> `WW01` · **West Mine Tunnel** -> `WW03` · **South Crypt Archway** -> `MF02` | `07` |
| **DBP30: Sunrise** | `MF01` | Authentic DBP30 frontier town, Roy's Saloon, Wanted posters, daylight desert sky (`MFSKY1`) | `WW_FrontierReturnArch` -> `WW01` + natural exit -> `MF02` | `15` |
| **DBP30: Tempio Del Diablo** | `MF02` | Underground temple & mine tracks, desert cultist ruins | `WW_FrontierReturnArch` -> `WW01` + natural exit -> `MF03` | `15b` |
| **DBP30: Chaco Canyon** | `MF03` | Deep mesa cliffs, dusty canyon town, saguaro cacti | `WW_FrontierReturnArch` -> `WW01` + natural exit -> `MF04` | `15c` |
| **DBP30: Assault On Rio Lobo** | `MF04` | Fortified timber/stone garrison, TNT crates, outlaw bastion | `WW_FrontierReturnArch` -> `WW01` + natural exit -> `MF05` | `15d` |
| **DBP30: Corbucci (Black Hand Burt)** | `MF05` | Midnight starry mesa (`MFSKY3`), telegraph poles, saguaro canyon & Black Hand Burt boss | `WW_FrontierReturnArch` -> `WW01` | `15e` |

- **Live Physical Road Travel Verified:** Walked forward physically (`KeyW`) through `WW01`'s North Canyon Gate (`y > 1060`) -> seamlessly transitioned directly into `WW02` Redbone Canyon & Pine Ridge (`AFTER_SHOTS/03_ww02_redbone_canyon_forest.png`). All 9 territories verified `[DISCOVERED]` inside the Frontier Journal (`9 / 9 DISCOVERED`, `AFTER_SHOTS/14_kenshi_journal_world_states.png`).

---

## 2. Fallout New Vegas Dialogue, Skill Checks & Barter Shop

Five named hub NPCs populate Dustwater Crossing (`Sheriff Silas Vance`, `Ada Holloway` Blacksmith, `Doc Harlan Reed` Saloon Doctor, `Preacher Caleb`, and `Old Jed` Prospector):
- **Skill Check Verification (`AFTER_SHOTS/12_new_vegas_dialogue_and_barter.png`):** Opened Sheriff Silas Vance's 4-option dialogue tree (`GUNS:42 BARTER:36 LORE:35 SURV:40`) and selected Option `[2] [BARTER 36/35] NEGOTIATE ADVANCE HAZARD PAY & FRONTIER AMMO` -> evaluated live against `st.skillBarter >= 35`, outputting **`"[BARTER SUCCEEDED!] ALRIGHT, SHARP TONGUE — HERE'S USD 40 ADVANCE AND 12 .45 LEAD CARTRIDGES. PUT 'EM TO WORK!"`** and crediting `+USD 40` (`85 -> 125`) + `12x .45 Lead`.
- **12-Row Icon Frontier Barter Exchange (`AFTER_SHOTS/12b_frontier_barter_shop.png`):** Opened Ada's Barter Exchange displaying all 12 trade goods with pixel-art icons, live `OWNED` counts, dynamic Barter-scaled green `BUY` prices and cyan `SELL` prices. Pressed `[B]` on `12X .45 LEAD CARTRIDGES` -> deducted `USD 24` (`YOUR PURSE: USD 101`), increased owned count to `48`, and printed **`"BOUGHT 12X .45 LEAD CARTRIDGES FOR USD 24!"`**.

---

## 3. Kenshi-Style Faction & Town World States (`[J]` Frontier Journal)

- Tracks 4 dynamic factions (`Dustwater Settlers`, `Black Hollow Miners`, `Black Hand Outlaws`, `Cursed Flock`) and 4 named bounty bosses (`Redbone Jack` in `WW02`, `Rift Guardian` in `WW03`, `Cursed Preacher` in `WW04`, `Black Hand Burt` in `MF05`).
- Defeating bosses dynamically advances Dustwater Crossing's Kenshi town state (`BESIEGED FRONTIER` -> `RECOVERING OUTPOST` -> `LIBERATED BOOMTOWN`), lowers trader prices, and spawns friendly Sheriff Patrol Deputies upon returning to `WW01`.
- All faction standings, boss flags, survival records, skills, and discovered territory flags verified persistent across real `.zds` SaveGame/LoadGame (`AFTER_SHOTS/14_kenshi_journal_world_states.png`).
