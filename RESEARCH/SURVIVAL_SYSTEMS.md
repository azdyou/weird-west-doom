# RESEARCH/SURVIVAL_SYSTEMS.md — Single-Player Frontier Survival Design

## 1. Inspected Reference Systems

### A. Survivalism (`https://github.com/asantoni/survivalism` — Cloned & Audited)
Inspected actual source files in `/opt/cowboy-work/research/survivalism/src/`:
- **Mining (`DECORATE.MINING`):** `MinableRock` and `MinableSilica` are `+SHOOTABLE +SOLID +NOBLOOD` actors with `PainChance 256` and `DamageFactor "Axe", 1.0`. Striking them spawns resource pickups (`CStoneBoxItem`, `Coal`, `Silica`) via `A_SpawnItemEx` and plays rock-cracking sound until depleted (`Death`).
- **Construction (`DECORATE.CBOX`, `DECORATE.CDOOR`, `DECORATE.CFLOOR`, `DECORATE.CPILLAR`):** Placeable 3D solid barricades/structures (`Health 500`, `+SOLID +SHOOTABLE +CANPASS +USESPECIAL`). Crucially, `src/baddies.acs` script 502/503 assigns `CONSTRUCTION_TID` so enemies actively attack player-built barricades (`Thing_Hate`)!
- **Crafting (`src/crafting.acs`, `src/basiccrafting.acs`, `src/furnace.acs`):** Station-based recipe arrays unlocking tools, torches, structures, furnaces, and weapons from gathered raw materials.
- **Multiplayer/Zandronum Dependencies Audited & Rejected:**
  - `ACSNET.acs`, `PlayerIsSpectator`, `PlayerIsPseudoSpec`, `PlayerCount()`, `PLAYER_MIN_TID + PlayerCount()`, Zandronum 2.0/3.0 clientside netcode workarounds, multi-server travel `Script 857`, and constant multiplayer hunger/XP grind loops.
  - **Decision:** Do NOT import Zandronum multiplayer ACS. Re-implement the best mechanics cleanly as **native single-player GZDoom 4.11.3 ZScript** (`zscript/ww_*.zs`) with zero network assumptions!

### B. Live Through DOOM (`LiTDoom` 0.5 Crafting Update)
- Introduced the **Recombiner** crafting station combining collected raw materials into medical supplies, ammunition, battle stimulants, and throwable explosives with concise visual feedback.
- **Takeaway Applied:** Keep crafting grounded in **practical, high-impact frontier recipes** (Ammo, Silvered Occult Rounds, Healing Salve, Dynamite, Timber Barricade Kits, Campfires, Occult Wards) rather than hundreds of chore recipes.

### C. Doom of the Dead
- Demonstrated defensive **barricade construction**, scarce survival supplies, and holding ground against waves of undead/horrors.
- **Takeaway Applied:** Player-placed **Timber Barricades** physically block outlaw/monster movement & gunfire, take damage cleanly, and persist in the Hub!

---

## 2. Our Single-Player Weird West Survival Architecture (No Survival Bloat!)
No annoying hunger spam, no constant thirst timers, no cluttered inventory grids. Every survival action directly empowers **exploration, preparation, and surviving Weird West horrors**:

### A. 6 Curated Frontier Materials (Stored in Player Pouch & Persistent Stash Chest)
1. **Timber (`WW_MatWood`)** — harvested from Fallen Timber Piles / Driftwood in `WW01`/`WW02`/`WW04`.
2. **Iron Ore (`WW_MatIron`)** — mined from Iron Veins in `WW02` canyon cliffs & `WW03` Blackvein Mine.
3. **Silver Ore (`WW_MatSilver`)** — mined from rare Silver Veins deep in `WW03` Blackvein Mine (crafts **Silvered Rounds** that deal bonus damage to supernatural creatures!).
4. **Brimstone (`WW_MatBrimstone`)** — mined from Sulfur/Brimstone deposits in `WW03` mines & volcanic rocks (crafts **Ammunition** & **Dynamite**).
5. **Desert Sage (`WW_MatHerbs`)** — gathered from Frontier Sage / Cactus clusters in `WW02` & `WW04` (crafts **Frontier Salve** healing tonics).
6. **Eldritch Shard (`WW_MatShard`)** — mined from cursed crystal fissures in `WW03` Sunken Hollow & dropped by supernatural horrors in `WW04` (crafts **Occult Silver Wards** & **Eldritch Rounds**).

### B. Gathering & Mining (`zscript/ww_resources.zs`)
- **Dual-Mode Interaction (Zero Friction!):**
  - Press **`[E]` (Use)** near any Resource Node to gather/mine with crisp audio + visual rock/wood sparks, **OR** strike Mineable Ore Veins directly with Melee/Whip/Pickaxe!
  - Nodes track remaining hits (`3` harvests per vein/pile) before visually breaking/depleting (`Depleted` state), and **stay depleted across Hub map travel and Save/Load**.

### C. Crafting (`zscript/ww_crafting.zs`)
- **8 Practical Frontier Recipes** usable at the **Dustwater Workbench (`[E]`)** or via Quick Craft cycle (**`[K]`** select recipe, **`[J]`** craft):
  1. **Revolver & Rifle Cartridges (+24 Bullets):** `1 Iron + 1 Brimstone`
  2. **Buckshot Shells (+8 Shells):** `1 Iron + 1 Brimstone`
  3. **Frontier Healing Salve (+40 HP):** `2 Desert Sage`
  4. **Dynamite Bundle (+2 Dynamite):** `1 Timber + 2 Brimstone`
  5. **Timber Barricade Kit (+1 Buildable Barricade):** `3 Timber + 1 Iron`
  6. **Field Campfire Kit (+1 Buildable Campfire):** `2 Timber + 1 Brimstone`
  7. **Silvered Occult Rounds (+12 Silver Bonus Damage Buff + 18 Bullets):** `1 Silver + 1 Brimstone`
  8. **Eldritch Ward (+35 Armor + Occult Protection):** `1 Silver + 1 Eldritch Shard`

### D. World Construction (`zscript/ww_construction.zs`)
- Press **`[B]`** to deploy a crafted **Timber Barricade** (`400 HP`, `+SOLID +SHOOTABLE`, physically blocks enemies & shots) or **`[N]`** to deploy a **Field Campfire** (emits warm dynamic light + gently restores HP up to 75 when standing near it in dark mines or wilderness!).
- Constructed actors live natively in the Hub map — leaving `WW02` -> visiting `WW03` -> returning to `WW02` (or `F5`/`F9` Save/Load) **preserves every placed structure in place!**

### E. Persistent Stash Chest & Safe Hub Services (`zscript/ww_npcs.zs`)
- Located in **Dustwater Crossing (`WW01`)**:
  - **Stash Chest (`[E]`):** Deposits excess survival materials safely into persistent Hub storage (or withdraws stored stock when empty), surviving death/map travel/savegames.
  - **Sheriff Harlan (`[E]`):** Frontier intel, active region bounties (Outlaw Ridge, Blackvein Rift, Weeping Cross Chapel), and cash/ammo rewards upon clearing threats!
  - **Trader Silas (`[E]`):** Exchanges earned frontier bounty dollars (`WW_BountyCash`) for supplies, ammunition, or raw materials.
