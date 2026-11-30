# Survivalism Deep Integration Report

**Reference Archive Audited (external, outside repo):** `/opt/cowboy-work/research_repos/survivalism` & `/opt/cowboy-work/research_repos/survivalism-tools` (**MIT License**)  
**Modified Modules:** `web/openworld/gameplay/rpgSystems.js`, `web/openworld/world/settlementBuilder.js`, `web/openworld/gameplay/unifiedInventory.js`, `web/openworld/main.js`  
**Verification:** `TA10` PASS, `T07` PASS, `T34`–`T36` PASS, `A02` PASS

## 1. Upstream Survivalism (MIT) Architecture Audit
Inspecting the MIT-licensed Survivalism repository (`src/furnace.acs`, `src/DECORATE.FURNACE`, `src/DECORATE.CDOOR`, `src/DECORATE.CFLOOR`, `src/DECORATE.CPILLAR`, `src/DECORATE.THINGS`, `src/baddies.acs`, `src/quests.acs`) verified:
- **Crafting & Smelting Depth:** `19` workbench/hand crafting recipes + `7` fueled furnace smelting recipes (`furnace.acs` burns timber/coal fuel over time to smelt raw ores into usable ingots).
- **Modular Construction Catalog:** `5` buildable structural box/wall types (wood, stone, pillars, floors), toggleable hinged doors (`DECORATE.CDOOR`), defensive perimeter hazards, terrain/support validation (`CheckSupport`), and grid/rotation snapping (`48u` Doom grid).
- **Renewable Frontier Ecology:** Tool-based tree felling → falling timber → stumps → replanted saplings that mature into harvestable trees, plus tilled crop plots for sustainable rations.

## 2. Deep Weird West Runtime Implementation

### A. Expanded Construction Catalog (`BUILD_STRUCTURES` & `world/settlementBuilder.js`)
Expanded our 3D rotatable ghost-blueprint builder (`[B]` toggle, `[R]` rotate, `[Q/E]` cycle, `[LMB]` place, `[X]` dismantle) with four new functional Survivalism structures alongside Campfire, Bedroll, Workbench, Furnace, Shared Stash, Timber Palisade, Lantern, Cabin, Watchtower, and Pine Sapling:
1. **`stone_wall` (`addRealStoneWall`):** Heavy coursed masonry wall (`DECORATE.CBOX` Stone equivalent) with solid AABB collider (`maxSlope: 0.45`, cost `4× stone`).
2. **`door` (`addRealDoor`):** Framed timber threshold with interactive hinged door (`DECORATE.CDOOR` equivalent) toggled open/shut via `[E]` (`player_door` handler in `main.js`, cost `3× timber, 1× iron_ore`).
3. **`spikes` (`addRealSpikes`):** Angled sharpened defense stakes (`role: 'hazard'`) creating tactical perimeter choke points around player camps (`cost: 2× timber, 1× iron_ore`).
4. **`farm_plot` (`addRealFarmPlot`):** Framed tilled soil bed with sprouting frontier crops (`herb_seeds`) that yields renewable `+2 Wild Berries` and `+1 Herb Seeds` on harvest (`[E]`, `maxSlope: 0.30`).

### B. Placement Validation, Fuelled Furnace & Station-Gated Crafting
- **Strict Ground/Slope/Water Validation (`main.js::_updateBuildGhost`):** Enforces per-blueprint `maxSlope` (e.g., `0.28` cabin, `0.30` watchtower/farm plot, `0.45` stone wall/spikes), blocks water immersion (`waterDepth > 0.12`), blocks road/railway encroachment, and checks AABB overlap against existing colliders — visually verified when attempting to place a watchtower on a steep hillside (`"Cannot place Frontier Watchtower: Ground too steep!"`).
- **Fueled Smelting Furnace (`furnaceFuelTimer`):** Town & player furnaces burn fuel over time and can be stoked at `[E]` with `1× Timber Log` (`+300s` burn window) to smelt `iron_ore` / `silver_ore` into `iron_ingot` / `silver_ingot` and `.45 Silver Rounds`.
- **Station Proximity Validation (`main.js::_hasStationNearby`):** `craftRecipe()` enforces station requirements (`hand` anywhere; `campfire`, `workbench`, `furnace` within `24m` of a matching world/player station).
- **Dismantle & 50% Salvage Refund (`main.js::dismantleNearestStructure`):** Pressing `[X]` near any player-placed structure removes it cleanly from `WorldStateStore`, rebuilds the chunk mesh/colliders, and refunds `50%` of its material cost.
- **Tool-Only Harvesting (`A02` PASS):** Trees (`284` verified nodes) and ore veins are harvested strictly by swinging the Woodsman's Axe or Prospector's Pickaxe (zero `[E]` prompt spam).

## 3. Verification Summary
- `TA10_survivalism_expanded_buildables_and_dismantle`: **PASS** (`stone_wall`, `door`, `spikes`, `farm_plot` all placed cleanly + `dismantleNearest()` refunded materials).
- `T07`, `T34`, `T35`, `T36`, `A02`: **ALL PASS** (chopping, falling trees, species-matched stumps, sapling regrowth after 26h, ore mining, ghost building, dismantle).
