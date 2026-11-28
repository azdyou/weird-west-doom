# THE WEIRD WEST — Survival, Harvesting, Crafting, Building & Revolver Test Report

**Modules Verified:** `game/zscript/ww_harvest_tools.zs`, `game/zscript/ww_structures_props.zs`, `game/zscript/ww_items.zs`, `game/zscript/ww_ui_handler.zs`  
**Live Test Harness:** `tests/test_weird_west_rebuild.py` (Chromium WebGL2 WASM)

---

## 1. Real Standing Tree Chopping (`WW_WoodAxe` — Slot 8)

- **Design:** Replaces v1 loose-log pickup with a genuine first-person swinging **Woodcutter's Axe** (`AXEG A..K`) hitting standing multi-species trees (`WW_PineTree`, `WW_OakTree`, `WW_JuniperTree`, `WW_DeadTree`).
- **Live Test Sequence (`WW02` Redbone Canyon Pine Ridge):**
  1. Warped facing standing Mountain Pine at `(-280, -780)` and equipped Slot `8` (`Digit8`).
  2. Swung Axe (`LMB` × 2): triggered `ww/axe/chop` DMX sound, wood-chip particle burst, notched trunk sprite transition (`WWTP B0`), and HUD feedback **`"CHOPPING MOUNTAIN PINE (2/4 HITS LEFT)"`** (`AFTER_SHOTS/04_axe_tree_chopping_and_stump.png`).
  3. Completed chop (`LMB` × 3): triggered `ww/tree/fall` crash sound, multi-frame falling sequence (`WWTP C..E`), persistent cut tree stump (`WWTP F0`), physical felled timber pickup drop, and **`"+1 CUT FRONTIER TIMBER"`** (`WOOD` increased `4 -> 5`, `STANDING TREES CHOPPED: 1`) (`AFTER_SHOTS/04b_felled_tree_stump_and_logs.png`).

---

## 2. Three-Stage Ore Vein Mining (`WW_MiningPickaxe` — Slot 9)

- **Design:** Dedicated first-person forged-steel **Miner's Iron Pickaxe** (`PKXG A..K`, visually refined with 3-tone shaded metal head & specular ridge) mining 3-stage `WW_IronVein`, `WW_SilverVein`, and `WW_CoalVein` deposits.
- **Live Test Sequence (`WW03` Black Hollow Mine):**
  1. Entered `WW03` and equipped Slot `9` (`Digit9`), verifying clean forged-iron pickaxe sprite framing down the steel mine track tunnel (`AFTER_SHOTS/05_ww03_black_hollow_mine_mining.png`).
  2. Swung Pickaxe (`LMB` × 4) directly on the Iron Ore Vein at `(-560, 116)`: triggered `ww/pick/hit` metallic clink, spark particles, 3-stage rock fracture, depletion sound `ww/ore/break`, **`"MINED IRON ORE DEPOSIT! +3 ORE CHUNKS DROPPED."`**, XP level-up to **`LV.2`**, and `MINERAL VEINS MINED: 1` (`AFTER_SHOTS/05b_ww03_pickaxe_ore_mined.png`).

---

## 3. Graphical Workbench Crafting & Survivalism Camp Building

- **Interactive Workbench UI (`WWUI_WORKBENCH`):**
  - 12 icon-rendered recipes across Ammo (`Silver-Cast Bullets`, `Consecrated Salt Rounds`, `.45 Lead Cartridges`), Aid (`Snake Oil Healing Tonic`, `Roast Turkey Ration`), Buildable Camp Kits (`Frontier Campfire Kit`, `Crafting Workbench Kit`, `Safe-Zone Stash Chest Kit`, `Spiked Timber Barricade Kit`, `Canvas Bedroll Kit`), and Replacement Tools (`Woodcutter's Axe`, `Miner's Pickaxe`).
  - Live-verified green `[READY]` / red `[NEED MATS]` evaluation linked via iAssist to Safe-Zone Shared Stash (`AFTER_SHOTS/10_workbench_crafting_ui.png`). Crafted `Silver-Cast Bullets x6` (bringing reserve `Silver` count from `5 -> 11`) and `Frontier Campfire Kit x1` (`ITEMS CRAFTED: 2`).
- **Placeable Camp Structures (`[V]`):**
  - Pressed `KeyV` in `WW01`: spawned an interactive animated `WW_Campfire` (`LOG2 A..D` flickering dynamic light) directly in front of the player (`BUILT FRONTIER CAMPFIRE! APPROACH AND PRESS [E] TO USE.`, context prompt `[E] FRONTIER CAMPFIRE (COOK RATIONS, BREW TONICS & WARMTH)`, `CAMP STRUCTURES BUILT: 1`) (`AFTER_SHOTS/11_built_camp_structures.png`).

---

## 4. Guns of Eschaton Mechanical Single-Action Revolver (`WW_Peacekeeper` — Slot 2)

- **Mechanical State Machine:** Tracks `hammerCocked` (bool), `cylIndex` (`0..5`), `chamber[6]` (`0=Empty, 1=.45 Lead, 2=Silver, 3=Consecrated Salt, 4=Spent Casing`), and `selectedAmmoType` (`1..3`).
- **Live Test Sequence (`WW01`):**
  1. Equipped Slot `2` (`Digit2`) -> visible mid-right 6-chamber revolving cylinder HUD (zero overlap with HND bottom-right weapon HUD).
  2. Pressed `RMB` -> played `ww/revolver/cock`, turned current chamber border crimson (`HAMMER: COCKED!`).
  3. Pressed `LMB` -> fired round, transitioned chamber to `4=Spent` (dark casing), lowered hammer to `RESTING`.
  4. Pressed `KeyG` (`Switch Ammo` -> `Silver`), pressed `KeyR` twice (eject spent casing -> load 1 Silver Bullet into chamber), pressed `RMB` -> **`HAMMER COCKED — CHAMBER 3: .45 LEAD`**, `LOAD: SILVER (11)` (`AFTER_SHOTS/13_guns_of_eschaton_revolver.png`).
  5. Verified Silver Bullets deal `2.5×` holy bonus damage to Undead/Occult horrors (`WW_DesertGhoul`, `WW_RiftGuardian`, `WW_CursedPreacher`, `TorturedSoul`, `Nightshade`).
