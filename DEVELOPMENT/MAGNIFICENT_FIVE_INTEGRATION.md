# DBP30: The Magnificent Five Integration Report

**Primary Modules:** `tools/build_unified_assets.py`, `web/openworld/world/worldConfig.js`, `web/openworld/world/settlementBuilder.js`, `web/openworld/world/dungeonGenerator.js`, `web/openworld/gameplay/doomInfiniteDirector.js`  
**Source Archive:** `/opt/cowboy-work/dbp30_converted/` (decoded via Doom `PLAYPAL` from `/opt/cowboy-work/freedoom2_slim.wad`)

---

## 1. All 5 DBP30 Maps (`MF01..MF05`) Integrated Into ONE Continuous Frontier

Every single map from **DBP30: The Magnificent Five** is accounted for and physically reachable via continuous roads, river crossings, and railroad lines on the unified Frontier Atlas (`uw_11_frontier_atlas_map.png`) — zero isolated campaign menus and zero teleportation shortcuts:

| DBP30 Map | Unified Region Name | World Coords | Role in Unified World & Verification Proof |
|---|---|---:|---|
| **`MF01` — Sunrise** | **Sunrise Mesa (MF01)** | `(230, -120)` | Eastern golden-mesa adobe settlement linked to Dustwater Crossing, Fort Rio Lobo, and Eschaton Monolith via the East-West Highway and Railroad. |
| **`MF02` — Tempio Del Diablo** | **Tempio Del Diablo (MF02)** | `(250, 195)` | Surface adobe devil chapel & shrine cross opening into an **enterable 7-room subterranean cult crypt** (`dungeonGenerator.js` with `chapel_wall` / `rift_stone`, `dbp_demon` / `r667_cultist`, TNT barrels, cursed shrine, and relic vault; verified live in `uw_08_dbp30_tempio_dungeon.png` with seamless coordinate-restoring surface exit). |
| **`MF03` — Chaco Canyon** | **Chaco Canyon Drift (MF03)** | `(-125, -290)` | Northern redrock canyon pass & enterable cliff mine drift guarded by Chaco Desperados (`dbp_desperado`), Cursed Gunslingers (`dbp_cursed`), and rich Silver Ore veins. |
| **`MF04` — Assault On Rio Lobo** | **Fort Rio Lobo (MF04 / FOD03)** | `(112, 36)` | Fortified Rio Rojo / Rio Lobo river crossing uniting DBP30's Rio Lobo garrison & `dbp_cannonier` heritage with Fistful's Broker Archi bridge charter quest. |
| **`MF05` — Corbucci** | **Corbucci Stronghold (MF05)** | `(-290, -30)` | Western badlands timber stockade citadel held by **Black Hand Burt** (`dbp_burt` Boss), Gatling Banditos (`dbp_gatling`), Chaco Desperados (`dbp_desperado`), and chain-detonating red TNT barrels (verified live with Quickdraw Deadeye in `uw_06_dbp30_corbucci_combat.png`). Defeating Black Hand Burt flips the **Kenshi World State** `corbucciCleared = true`, unlocking `$150` bounty payout & Marshal county reclamation! |

---

## 2. Doom Patch `.lmp` -> RGBA Extraction (`PLAYPAL` Decoding)

DBP30 stores its original enemy sprites, props, and architectural patches as classic Doom column-post `.lmp` lumps. `tools/build_unified_assets.py` reads the 768-byte `PLAYPAL` palette from `freedoom2_slim.wad`, decodes every column post cleanly with exact alpha cutout transparency, and packs all extracted assets into `web/openworld/assets/`:

- **All 8 Multi-Frame DBP30 Enemy Classes (`w1/w2/atk/dead` = 32 sprites):**
  1. `dbp_outlaw` — Sunrise Outlaw (`MF_Outlaw`)
  2. `dbp_deputy` — Renegade Deputy (`MF_RenegadeDeputy`)
  3. `dbp_gatling` — Gatling Bandito (`MF_GatlingBandito`)
  4. `dbp_desperado` — Chaco Desperado (`MF_Desperado`)
  5. `dbp_demon` — Tempio Desert Demon (`MF_DesertDemon`)
  6. `dbp_cannonier` — Rio Lobo Cannonier (`MF_Cannonier`)
  7. `dbp_cursed` — Cursed Gunslinger (`MF_CursedGunslinger`)
  8. `dbp_burt` — **Black Hand Burt Boss** (`MF_BlackHandBurt`, `360 HP`, drops bounty badge & unlocks `Eschaton Shard` artifact)
- **Iconic DBP30 Frontier Props & Textures:**
  - `wagon` (covered stagecoach wagon), `horse_bay`, `horse_pinto`, `poker_table`, `oak_barrel`, `tnt_barrel` (live shootable chain-explosive barrels!), `telegraph_sp` (lining the continuous railroad!), `frontier_dog`, `siesta_npc`, `cow`, `vulture`, `snake_oil`, `turkey_food`, `grave_cross`, `shrine_cross`, `cactus_tall`, `cactus_flwr`, plus architectural textures `dbp_hotel`, `dbp_jail`, `dbp_corral`.
