# A Fistful of GZDoom & A Fistful of Doom Integration Report

**Primary Modules:** `web/openworld/world/worldConfig.js`, `web/openworld/world/settlementBuilder.js`, `web/openworld/gameplay/doomInfiniteDirector.js`, `web/openworld/engine/audio.js`  
**Source Archive:** `web/cowboy/fistful_world.pk3`

---

## 1. Integrated Fistful Locations in the Unified Open World

Rather than isolating Fistful maps as separate menu levels, their signature settlements, strongholds, and landmarks are stitched physically into the continuous 16-region frontier:

| Fistful Lineage | Unified World Region | World Coords | Integrated Features |
|---|---|---:|---|
| **`FOD01` — El Passo** | **El Passo Township (FOD01)** | `(-210, 220)` | Safe frontier boardwalk town built with real Fistful `fist_planks`, `fist_saloon`, `fist_bank`, `fist_general`, `fist_hotel`, `fist_adobe`, `fist_jail`, `fist_wanted`, corral horses, covered wagon, frontier dog, siesta NPC, campfire, workbench, shared stash, and spatialized Saloon Ragtime Piano (`uw_07_fistful_el_passo.png`). |
| **`FOD02` — A Faceful of Tacos** | **Tacos Canyon Outpost (FOD02)** | `(-145, 45)` | Dusty outlaw canyon compound populated by Fistful Banditos (`fist_bandito`), Rowdies (`fist_rowdy`), and Dynamite Zekes (`fist_zeke`) guarding the western highway into Dustwater. |
| **`FOD03` — Archi's River Bridge** | **Fort Rio Lobo (MF04 / FOD03)** | `(112, 36)` | Fortified river crossing along the continuous Rio Rojo / Rio Lobo river uniting Fistful's Broker Archi bridge charter quest with DBP30's Assault on Rio Lobo. |
| **`FOD11` — Got TNT?** | **Fort Cinder TNT Bastion (FOD11)** | `(175, 245)` | Explosive outlaw bastion packed with chain-detonating TNT barrels, Dynamite Zekes, Cannoniers, and the **Iron Maulotaur** (`fist_maulotaur`) boss! |
| **Dustwater Crossing (Hub)** | **Dustwater Crossing** | `(0, 0)` | Central starting hub combining Fistful's Sheriff Silas Vance (`fist_sheriff`), Roy's Saloon (`fist_saloon`), Bank (`fist_bank`), General Store (`fist_general`), Hotel, Wanted Posters, and Ragtime Saloon Piano (`uw_02_dustwater_hnd_revolver.png`). |

---

## 2. Extracted Real Fistful Textures, Actors, Wildlife & Audio

- **16 Authentic Western Textures (`web/openworld/assets/tex/fist_*.png`):** `fist_saloon`, `fist_bank`, `fist_bankwin`, `fist_general`, `fist_gunsmith`, `fist_hotel`, `fist_jail`, `fist_jailbars`, `fist_wanted`, `fist_planks`, `fist_corral`, `fist_bottles`, `fist_woodwin`, `fist_adobe`, `fist_door`, `fist_track` — mapped directly onto modular 3D buildings, porch signs (`addSign`), window grilles, and horse corrals in `settlementBuilder.js` (with chunk-local origin emission fixing multi-chunk alignment across all 16 regions).
- **10 Multi-Frame Animated Fistful Actors (`w1/w2/atk/dead`):**
  - **Hostiles:** `fist_bandito`, `fist_rowdy`, `fist_gunslinger`, `fist_zeke`, `fist_wraith`, `fist_maulotaur` (Boss).
  - **Friendly Town NPCs:** `fist_sheriff` (Sheriff Silas Vance with New Vegas skill-check dialogue & bounty payouts) and `fist_townsfolk` (Roy "Doc" Hollister & frontier traders).
  - **Huntable Wildlife:** `fist_chicken` (Prairie Hen — wanders/flees, drops `raw_meat` cookable at campfires into Roast Rations!) and `fist_rattler` (Desert Rattlesnake — drops `pelt` for Bedroll construction!).
  - **Ambient Bird Fix:** Fistful's real blackbird (`BBRDA1` -> `crow_bird`) also cleanly substitutes for the upstream malformed Survivalism crow PNG.
- **6 Real Fistful Audio Clips (`web/openworld/assets/sfx/fist_*.ogg`):** Including the iconic **Saloon Ragtime Piano** (`fist_saloon_piano.ogg`) spatially crossfaded by distance to Dustwater Crossing and El Passo saloons via `audio.updateSaloonMusic(dist)`.
