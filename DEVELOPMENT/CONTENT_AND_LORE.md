# World Content, Factions, Lore Documents & Locations

---

## 1. Readable Frontier Lore Document System (`web/openworld/gameplay/loreDocuments.js`)

Players discover and read diegetic frontier documents (charters, dispatches, mine ledgers, occult primers, bandit orders) placed physically in settlements, strongholds, mines, and ruins.

- **Interaction:** Press **`[E]`** near any grounded document parcel to open the parchment `#lore-modal` reader (press **`[E]`**, **`[Esc]`**, or click **Close** to dismiss).
- **Journal Archive:** Every discovered document is permanently recorded in the **Ledger `[J]` -> Quests & Factions -> Frontier Journal & Lore** panel with one-click **Read** buttons (`westernHud.js`).
- **Persistence:** `discoveredIds` serialize cleanly into `weird_west_save_v4` (`P1_03_readable_lore_documents_and_save_persistence`).

### All 6 Implemented Frontier Lore Documents

| ID | Title | Location | Coords `(x, z)` | Category |
|---|---|---|---|---|
| `doc_dustwater_charter` | *Marshal's Notice: The Hollow West* | Dustwater Crossing | `(5.5, 19.5)` | Charter / Notice |
| `doc_black_hollow_ledger` | *Foreman's Last Tally — Vein Nine* | Black Hollow Silver Mine | `(108, -156)` | Mine Ledger |
| `doc_corbucci_dispatch` | *Black Hand Burt's Orders* | Corbucci Stronghold | `(-284, -22)` | Outlaw Dispatch |
| `doc_eschaton_primer` | *On Iron, Ash, and the High-Noon Covenant* | Dustwater Saloon Boardwalk | `(-6.5, 4.5)` | Occult Primer |
| `doc_rio_lobo_manifest` | *Rio Lobo Stagecoach Manifest* | Fort Rio Lobo | `(114, 42)` | Trade Manifest |
| `doc_tempio_warning` | *Torn Page from the Tempio Vault* | Tempio del Diablo | `(248, 212)` | Relic Fragment |

---

## 2. Canonical 16 Frontier Locations (`web/openworld/world/worldConfig.js`)

| Category | Locations |
|---|---|
| **Frontier Towns (Safe Hubs)** | Dustwater Crossing (Spawn Hub), Fort Rio Lobo (`MF04`/`FOD03`), Silverton Mining Camp, El Passo (`DBP30`) |
| **Outlaw Forts & Camps** | Corbucci Stronghold (`DBP30 MF05` — Black Hand Burt), Fort Cinder TNT Bastion (`FOD11` — Iron Maulotaur), Tacos Canyon Outpost (`FOD02`), Copperhead Lumber Mill |
| **Subterranean Dungeons** | Black Hollow Silver Mine (`mine_tunnel`), Tempio del Diablo (`occult_crypt`), Chaco Canyon Cavern (`natural_cave`) + procedural Obsidian Grammar & Cellular Cave delves |
| **Landmarks & Procedural POIs** | Dead Man's Trestle, Eschaton Monolith Ruins + `41` deterministic Daggerfall-style `LocationPrefab` POIs + hierarchical `RegionalPopulator` 3-tier POIs with circling-bird & smoke clues |

---

## 3. Factions, Skills & Dynamic World States (`web/openworld/gameplay/rpgSystems.js`)

- **4 Factions:** Frontier Marshals (`marshals`), Silverton Miners Guild (`miners`), Black Hand Syndicate (`syndicate`), Eschaton Cult (`cult`). Reputation scales from `-100` (Vilified) to `+100` (Idolized), influencing barter pricing, town state labels, and duel honor outcomes.
- **4 Drifter Skills:** `Guns`, `Barter`, `Survival`, `Occult` — checked dynamically inside branching NPC dialogue (`Sheriff Silas Vance`, `Roy "Doc" Hollister`, `Broker Archi`, `Foreman Buck Harlan`, `Clara "Red" Miller`).
- **Kenshi-Inspired World States:** Liberating Corbucci Stronghold shifts frontier patrol states and updates town notices dynamically.
