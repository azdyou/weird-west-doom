# Survivalism Single-Player Integration Report

**Source Reference Cloned & Audited:** `https://github.com/asantoni/survivalism` (`/opt/cowboy-work/research_repos/survivalism`)  
**Primary Modules:** `web/openworld/world/settlementBuilder.js`, `web/openworld/main.js`, `web/openworld/gameplay/unifiedInventory.js`, `web/openworld/gameplay/rpgSystems.js`, `web/openworld/ui/westernHud.js`

---

## 1. Upstream Survivalism Audit & Single-Player Adaptation

Upstream Survivalism is a multiplayer GZDoom survival mod containing ZScript woodcutting, ore mining, hunger/thirst, campfire cooking, item crafting, and base construction. Rather than leaving it as a disconnected multiplayer sub-mode, its core assets and survival loops were extracted and cleanly adapted into the single-player continuous Weird West world:

- **Extracted Real Tool Animations (`web/openworld/assets/hnd/`):**
  - **Woodsman Felling Axe** (Slot `8`, `axega0..axegj0`, 10 multi-frame swing PNGs).
  - **Prospector Pickaxe** (Slot `9`, `pkxga0..pkxgj0`, 10 multi-frame swing PNGs; upstream palette ghost outline specks cleaned programmatically for crisp alpha presentation).
- **Extracted Real World Nodes & Props (`web/openworld/assets/spr/`):**
  - Choppable Daggerfall/Survivalism standing trees (`df_tree_pine`, `df_tree_oak`, `tree_pine`, `tree_dead`, `tree_gnarled`), persistent `tree_stump`, physical ground `timber_log` pickups, mineable `ore_iron`, `ore_silver`, `ore_coal` veins, and forageable `berry_bush` nodes.
  - Note: upstream Survivalism `sprites/monsters/crow/CRW1A0B0.png` is malformed (`UnidentifiedImageError`) and was cleanly substituted with Fistful's authentic `BBRDA1` blackbird (`crow_bird`).
- **Extracted Real Survivalism Audio (`web/openworld/assets/sfx/`):**
  - `surv_axe_swing.ogg`, `surv_axe_chop.ogg`, `surv_pick_clang.ogg`, `surv_wood_fall.ogg`, `surv_build_plank.ogg`, `surv_loot.ogg`.

---

## 2. Real Tree Chopping & Falling Sequence (Zero Fake Spawned Logs!)

Every standing pine, oak, and frontier timber tree across Silverton Timber Basin, Copperhead Lumber Mill, and the badlands is registered as a real destructible `harvestNode` (`hp: 100, maxHp: 100`) inside its streamed chunk (`settlementBuilder.js`):

1. **Tool Swing & Impact Feedback:** Striking a real tree with the **Woodsman Felling Axe (`8`)** plays the multi-frame `axe_fire` swing animation, triggers `surv_axe_swing`/`surv_axe_chop`, bursts 14 wood-chip particles across the reticle (`hud.spawnImpactParticles('wood')`), and displays a live progress meter (`Frontier Pine Tree — 65% -> 30%`).
2. **Real Falling Tree Physics:** At `hp <= 0`, `_strikeHarvestNode` removes the standing tree and its `[E]` prompt, pushes a real `fallingTrees` animation record rendered with accelerating rotational tilt (`tilt = p*p * Math.PI * 0.48`) in `renderer.js`, and plays `surv_wood_fall.ogg` (captured right mid-fall with axe mid-swing, fresh stump, and felled logs in `uw_04_survivalism_tree_felling.png`!).
3. **Persistent Stump & Ground Drops:** The felled tree is immediately replaced by a permanent `tree_stump` recorded in `worldStateStore.markHarvested(chunkKey, node.id)` (surviving chunk unload/reload AND full browser save/load!), awards `+2 Seasoned Timber Logs` into the satchel, and spawns 2 additional physical pickable `timber_log` world drops on the grass (`[F]` Quick-Loot or Boomerang retrieval!).

---

## 3. Real Ore Mining, Hunger, Workbench Crafting & Live Camp Construction

- **Real Ore Vein Mining:** Striking Iron (`ore_iron`), Silver (`ore_silver`), or Brimstone Coal (`ore_coal`) veins with the **Prospector Pickaxe (`9`)** emits metallic sparks, plays `surv_pick_clang.ogg`, removes the mined vein persistently in `worldStateStore`, adds `+3` ore to the unified satchel, and drops extra rock loot (`uw_05_survivalism_ore_mining.png`).
- **Gentle Single-Player Hunger & Hunting:** `director.hunger` drains gently over ~28 minutes of active exploration; players hunt real Fistful Prairie Hens (`raw_meat`) and Rattlesnakes (`pelt`), forage Wild Berries, and cook `Campfire Roast Rations (+55 Hunger)` or `Berry Mash (+32 Hunger)`.
- **Workbench Crafting (`K`, `uw_10_crafting_building_ui.png`):** Pulls ingredients seamlessly from **both Satchel + Blood West Shared Stash** across 9 recipes (`.45 Lead`, `.45 Silver`, `.45 Consecrated Salt`, `12ga Shells`, `Hunting Arrows`, `Frontier Dynamite`, `Frontier Salve Tonic`, `Campfire Roast`, `Berry Mash`).
- **Live World Camp Construction (`K` -> Build Here):** Consumes real harvested timber/ore/pelts and constructs **persistent 3D structures directly into the live streamed chunk** (`Frontier Campfire`, `Frontier Bedroll`, `Shared Stash Chest`, `Timber Barricade`, `Brass Lantern Post`), immediately rebuilding the chunk GPU mesh and persisting across saves (`F5`/`F9`).
