# DOOM Infinite — Subsystem Analysis & Weird West Open-World Adaptation

**Prepared on branch:** `overhaul/daggerfall-open-world`  
**Sources studied:** `moddb.com/mods/doom-infinite`, DOOM Infinite Wiki, Modstalgia deep-dive coverage, and our own existing Weird West GZDoom ZScript architecture (`game/zscript/ww_items.zs`, `ww_ui_handler.zs`, `ww_horrors.zs`).

---

## 1. Core DOOM Infinite Architecture & Subsystems

DOOM Infinite transforms classic Doom combat into a deeply replayable dark-fantasy/roguelike loop through six interlocking systems:

1. **Centralized Run/Flow Manager & Modular Subsystems:** One central orchestrator tracks global difficulty escalation, active modifiers, weapon states, active artifacts/curses, and map transitions so every subsystem reads a single authoritative state rather than ad-hoc scripts.
2. **DynaMap 2.0 (Dynamic Map Mutations):** Recognizable classic layouts remain recognizable, yet each visit mutates lighting, hazards, enemy rosters, blocked/opened passages, shrines, and secret caches so familiar territory stays surprising.
3. **Limbo Hub (Safe Sanctuary & Upgrade Center):** Between intense expeditions, players return to **Limbo**, where Curse buildup pauses/resets, Upgrade Chests & Weapon Mod benches are accessible, and risk-reward shrines (*Black Mirror*, *Blessed/Cursed Pools*) let players trade health, gold, or safety for power.
4. **Weapon Modpacks & Alt-Fire Transformations:** Firearms accept modular attachments/modpacks that meaningfully alter spread, damage type, fire rate, projectile behavior, recoil, and alternative firing modes rather than flat `+5%` stat bloat.
5. **Artifacts & Curses with Explicit Tradeoffs:** Powerups are categorized into **Holy**, **Cursed**, and **Legendary** relics where strong advantages carry deliberate mechanical downsides (reduced max HP, slower reload, louder profile/aggro range, self-damage on crit, faster curse accumulation).
6. **Curse Rank Escalation & Reward Economy:** Staying deep in hostile territory escalates **Curse Rank**, shifting atmosphere, spawning elite/cursed variants, and multiplying currency/loot payouts — rewarding bold expeditions while encouraging tactical extraction back to a safe hub.

---

## 2. How We Adapt DOOM Infinite Without Replacing Our Persistent Open World

> **Design Rule:** Our Weird West frontier remains a **persistent, continuous Daggerfall-style open world**. DOOM Infinite mechanics are integrated strictly as an **additive replayability & escalation layer** governed by explicit enemy, AI, and corpse budgets.

| DOOM Infinite Concept | Weird West Open-World Adaptation (`doomInfiniteDirector.js`) | Budget & Balance Guardrail |
|---|---|---|
| **Centralized Flow Manager** | `DoomInfiniteDirector` tracks Weapon Mods, equipped Tradeoff Artifacts, Supernatural Pressure (`0..100`, Tiers `0..4`), Landmark Modifiers, and Expedition state in one serializable store. | Zero duplicate global state; persists directly inside `WorldStateStore` saves. |
| **Limbo Safe Hub** | **Frontier Towns** (*Dustwater Crossing*, *Redrock Junction*, *Silverton Basin*, *Fort Cinder*, *St. Jude's Hollow*) serve as persistent safe sanctuaries: Supernatural Pressure calms back to `0` (`Frontier Calm`), Workbenches let you swap Weapon Mods & Artifacts, and Rest heals Health/Stamina. | `0` hostile spawns inside town safe radii; town perimeters block wilderness aggro. |
| **Modular Weapon Mods & Alt-Fire** | **4 Frontier Weapons** (*Peacekeeper .45 Revolver*, *Coach Double-Barrel Shotgun*, *Frontier Repeater Rifle*, *Woodsman Axe / Pickaxe*) with distinct **Alt-Fire** modes (Fan-the-Hammer, Twin-Barrel Blast, Iron-Sight Deadeye, Heavy Cleave/Mine) + **5 Equippable Weapon Mods**: *Silver-Inlaid Barrel* (+40% occult dmg), *Hair-Trigger Sear* (+35% fire rate, +18% recoil), *Brimstone Choke* (tight spread + burn DoT), *Extended Cylinder* (+2 capacity, slightly slower reload), *Witch-Sight Aperture* (+40% crit dmg). | Mods can be discovered in mines/ruins or unlocked at Workbenches with Frontier Dollars/Silver — never pay-to-win or infinite scaling. |
| **Artifacts & Curses (Tradeoffs)** | Up to **2 active Occult Artifacts** simultaneously, each pairing a real build-defining buff with a real downside: <br>• **Pale Rider's Spur** (*Relic*): `+28%` move speed & `+40%` stamina regen / `-15` Max HP <br>• **Preacher's Iron Rosary** (*Holy*): `+35%` dmg vs Occult/Undead / `-15%` fire rate <br>• **Cursed Spanish Doubloon** (*Cursed*): `+100%` Gold & Loot payout / `+50%` Supernatural Pressure gain <br>• **Brimstone Lantern** (*Cursed*): Reveals hidden ruins & caches on compass/map / `+25%` enemy detection radius <br>• **Eschaton Shard** (*Legendary*): Explosive occult crits (`+60%` AoE) / drains `3 HP` per triggered crit | Hard cap of `2` active slots prevents multiplicative stat breakage; every tradeoff is clearly displayed in `[I]` Inventory & `[C]` Character Sheet. |
| **DynaMap 2.0 + Modular Mines** | Entering any **Mine Shaft, Crypt, or Cult Sanctum** generates a modular `RDB`-inspired dungeon grid overlaid with `1–2` active **Expedition Mutations** (*Brimstone Seepage*, *Rich Silver Vein*, *Blood Moon Vigil*, *Collapsed Shortcut*, *Cursed Altar Shrine*). Revisitable outdoor POIs also roll periodic Weird West **Frontier Conditions** (Fog Shroud, Outlaw Toll, Dust Devil, Occult Cache) while preserving your persistent harvested/discovered deltas! | Dungeon rooms are capped at `6–9` interconnected chambers with clear exits back to exact exterior world coordinates. |
| **Curse Rank Escalation** | **Supernatural Pressure (`0..100`)** rises slowly at night, inside mines, in the Cursed Ashen Wastes, or while carrying Cursed artifacts — progressing through 5 atmospheric tiers: `0: Frontier Calm`, `1: Whispering Dust`, `2: Pale Mist`, `3: Brimstone Omen`, `4: Red Eclipse`. Higher tiers tint horizon fog subtly, upgrade a bounded subset of foes to *Cursed/Occult Champions*, and boost gold/relic drops up to `2.0×`. | **HARD CAPS NEVER EXCEEDED:** `MAX_ACTIVE_ENEMIES = 12` globally (`<= 2` per exterior chunk, `<= 8` inside a mine expedition), `MAX_CORPSES = 10` FIFO pool, AI tick culling beyond `85m`, and instant calm-down inside safe Frontier Towns. |

---

## 3. Synergy with Existing GZDoom `weird_west.pk3` Mode

In addition to powering our flagship Continuous WebGL2 Open World (`/openworld.html`), the same Red Dead Redemption-inspired HUD decluttering and clear Frontier hierarchy are applied directly to `game/zscript/ww_ui_handler.zs` in `web/cowboy/weird_west.pk3`, ensuring visual unity across all play modes without disturbing any existing GZDoom or Classic Doom regressions.
