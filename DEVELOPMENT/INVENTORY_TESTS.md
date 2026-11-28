# THE WEIRD WEST — Inventory, Shared Stash & Persistence Test Report

**Modules Verified:** `game/zscript/ww_items.zs`, `game/zscript/ww_ui_handler.zs`  
**Live Test Harness:** `tests/test_weird_west_rebuild.py` (Chromium WebGL2 WASM against live `weird_west.pk3`)

---

## 1. Architecture & Persistence Guarantee

All player inventory slots, Safe-Zone Shared Stash slots, currency (`dollars`), skill values (`Guns`, `Barter`, `Lore`, `Survival`), Kenshi world states, discovered territories, and Guns of Eschaton cylinder chambers are stored inside a single **`+INVENTORY.UNDROPPABLE` `WW_PlayerState : Inventory`** carried directly on the `PlayerPawn`.

- **Why this matters:** GZDoom `StaticEventHandler` fields reset across `.zds` SaveGame/LoadGame reloads, whereas `Inventory` items on `PlayerPawn` are natively serialized by GZDoom across **both** Hub `ChangeLevel` transitions (`WW01..WW04` + `MF01..MF05`) **and** `save` / `load` (`F5`/`F9`).
- **UI Safety:** `RenderOverlay` (UI context) accesses `WW_PlayerState.Find(mo)` (`clearscope`) read-only, while all mutations occur cleanly inside `NetworkProcess` (`play` scope).

---

## 2. Verified Test Matrix

| # | Feature & Inspiration | Live Chromium Action Executed | Verified Result & Visual Proof |
|---|---|---|---|
| 1 | **6×6 Visual Grid Inventory (`[I]`)** *(Deus Ex 1-Slot Rule)* | Pressed `KeyI` in `WW01` | Opened 36-slot visual grid displaying crisp `WWI_*` pixel-art icons (`Peacekeeper x1`, `Woodcutter's Axe x1`, `Miner's Pickaxe x1`, `.45 Lead x24`, `Silver x6`, `Salt x6`, `Tonic x2`, `Stew x1`, `Timber x4`, `Iron Ore x2`, `Coal x2`, `Bounty Contract x1`), 6 Category Tabs (`[1] ALL .. [6] KITS/QUEST`), and magnified Item Inspector (`AFTER_SHOTS/08_grid_inventory_ui.png`). |
| 2 | **Stack Split (`[P]`), Sort (`[O]`), Physical Drop (`[X]`)** | Navigated cursor (`ArrowRight x3` -> `.45 Lead x24`), pressed `KeyP`, `KeyO`, `KeyX` | Split stack cleanly, sorted/compacted slots by category, and dropped `1x .45 Lead Cartridges` physically onto the world floor (`STATUS: DROPPED 1X .45 LEAD CARTRIDGES ON THE GROUND.`). |
| 3 | **Fallout NV iAssist Quick Loot (`[F]`)** | Closed Satchel (`Backspace`), pressed `KeyF` near dropped item | Swept nearby world loot directly into matching stackable satchel slot (`IASSIST QUICK LOOT: GATHERED 1 NEARBY ITEMS INTO SATCHEL!`). |
| 4 | **Blood West 2-Pane Safe-Zone Shared Stash** | Opened Shared Stash (`ww_open:stash` / `[E]` on `WW_StashChest`), pressed `KeyQ`, `Tab`, `Enter` | Rendered dual 6×6 panes (`PLAYER SATCHEL 36 SLOTS` left in gold, `SHARED SAFE-ZONE STASH` right in blue) + Item Inspector; `[Q]` executed **iAssist Store All Materials** (`DEPOSITED 8 RESOURCE UNITS INTO SHARED STASH!`), moving Timber/Iron/Coal into Shared Stash while preserving weapons/ammo/aid (`AFTER_SHOTS/09_two_pane_stash_transfer.png`); `Tab` + `Enter` withdrew `18x .45 Lead` back into Satchel (`RESULT: RETRIEVED 18X .45 LEAD CARTRIDGES INTO SATCHEL.`). |
| 5 | **iAssist Auto-Pull Crafting from Stash** | Opened Workbench (`10_workbench_crafting_ui.png`) immediately after depositing all raw materials into Shared Stash | Workbench displayed `BLACK HOLLOW SILVER ORE: 2 / 1` and `BLACK ANTHRACITE COAL: 5 / 1` directly from Shared Stash, marked 11/12 recipes `[READY]`, and successfully crafted **Silver-Cast Bullets (x6)** and **Frontier Campfire Kit (x1)** without requiring manual withdrawal. |
| 6 | **Hub Travel & SaveGame / LoadGame Persistence** | Traveled across all 9 Hub maps (`WW01..WW04` + `MF01..MF05`), ran `save ww_rebuild_test` (`F6`) -> `load ww_rebuild_test` (`F7`), opened `[J]` | 100% of player state survived both 9-map Hub transitions AND real `.zds` Save/Load reload: `LEVEL: 2`, `PURSE: USD 116`, `SKILLS: GUNS 48 / BARTER 41 / LORE 40 / SURVIVAL 45`, `TREES CHOPPED: 1`, `VEINS MINED: 1`, `ITEMS CRAFTED: 2`, `CAMP STRUCTURES BUILT: 1`, `9/9 TERRITORIES DISCOVERED` (`AFTER_SHOTS/14_kenshi_journal_world_states.png`). |
