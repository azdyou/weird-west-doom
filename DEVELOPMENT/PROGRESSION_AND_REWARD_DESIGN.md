# Progression & Reward Design — Revolver-Only Start, Whip Mastery & Souls-Like Capability Unlocks

**Modified / Added Modules:** `web/openworld/gameplay/unifiedInventory.js`, `web/openworld/gameplay/hndWeapons.js`, `web/openworld/gameplay/rewardDirector.js`, `web/openworld/gameplay/equipmentAndMods.js`, `web/openworld/ui/westernHud.js`, `web/openworld/main.js`  
**Verification:** `TA03`–`TA07` PASS, `TA11` PASS, `TA14` PASS, `TA18` PASS

## 1. Core Progression Mandate: Earn Your Arsenal
Previously, starting a New Game handed the player all 12 weapons upfront, collapsing exploration motivation and cluttering the hotbar. Under the new unified Weird West progression loop:

1. **Revolver-Only Firearm Start (`unifiedInventory.js`):**
   - New Game grants **ONLY `wep_revolver` (`Thunderhawk .45`)** as the starting firearm, paired with basic frontier tools (`tool_axe`, `tool_pickaxe`) and starter `.45` rounds.
   - All unowned firearms (`wep_winchester`, `wep_coachgun`, `wep_smgs`, `wep_boomerang`, `wep_bow`, `wep_grenade`, `wep_staff`, `wep_basilissa`) are **strictly blocked** on hotkeys, mouse-wheel cycling, and hotbar UI until acquired through gameplay (`TA03` PASS: hotbar renders `'1 Revolver · 7 Axe · 8 Pick · F Whip'`).
2. **Always-Available Skill Expression via Dedicated Quick-Melee Whip (`hndWeapons.js`):**
   - Because the Bullwhip is now a **dedicated zero-ammo Quick-Melee & ULTRAKILL Timed Parry (`[F]` / `[RMB]`)** rather than a weapon slot, even a fresh Level-1 drifter with only a Revolver has a high-skill defensive/offensive mastery tool from minute one:
     - **Strict `220ms` Timed Parry Window** (no hold-to-block, no failed-parry immunity).
     - **Reflectable Projectiles:** Reverses at `2.6×` damage + `75ms` hit-stop + `+18 HP` / `+25` Stamina (`TA05` PASS).
     - **Parryable Melee Windups:** Interrupts enemy strikes for `40` dmg, `1.9s` stagger, and `1.75×` follow-up firearm counter-damage (`TA06` PASS).
     - **Unblockable / AoE Attacks:** Strictly rejected by whip parry, forcing clean movement/slide dodging `[C]` (`TA07` PASS).

## 2. Souls-Like Capability-Expanding Rewards (`gameplay/rewardDirector.js`)
Replacing generic "+3% stat stick" loot drops, `SoulsLikeRewardDirector` ensures major milestones unlock **new gameplay verbs and build options**:

### A. Identity-Bound Boss Trophies (`BOSS_IDENTITY_REWARDS`)
Each frontier boss drops signature equipment tied directly to their lore and combat silhouette:
- **Black Hand Burt (`dbp_burt`, Corbucci Stronghold):** Unlocks **`wep_coachgun`** (*Coachgun Double-Barrel*), `mod_power`, and Marshal Ironclad Cuirass (`marshal_cuirass`) — verified live in `TA14` (`ownedWeapons 1 -> 2`, hotbar immediately expands to `[1 Revolver] [3 Coach] [7 Axe] [8 Pick] [F Whip]` as captured in `07_obsidian_grammar_dungeon_after.jpg`).
- **Eschaton / Mine / Crypt Bosses (`r667_incarnate`, `dbp_demon`, `fist_maulotaur`, `r667_priest`):** Unlock signature mid/late-game capabilities (`wep_winchester`, `wep_smgs`, `wep_staff`, `wep_basilissa`, `brimstone_duster`, `blood_shroud`, `brimstone_treads`, rare modpacks).

### B. Variable-Pacing Exploration Pools (`POI_REWARD_POOLS`)
- **Incidental Caches:** Grant grounded frontier salvage (rations, ammo, ore, lore flavor) and increment `tensionStreak` without flooding inventory with duplicate guns.
- **Secondary & Major Caches:** Prioritize **unowned** firearms, DRLA-inspired armor, boots, and modpacks (`mod_power`, `mod_bulk`, `mod_agility`, `mod_tech`, `mod_silver`), ensuring every cleared fort, canyon ruin, or Obsidian Grammar Dungeon materially expands the player's tactical toolkit.
- **Omen Synergy:** Active high-risk Corruption Omens (`guaranteedModpack`) add bonus Technical Modpacks to major cleared caches, rewarding players who embrace frontier curses.

## 3. Horizontal Build Depth (Zero Classes, Zero Stat Bloat)
Combining **earned firearms** + **DRLA Armor/Boots 2-piece sets** + **active `[U]` armor abilities** + **multi-mod Weapon Assemblies** (e.g., `P + S` → *Exorcist's Peacemaker*) + **Eschaton Lead/Silver/Salt cylinder loading** lets players organically specialize into a duelist gunfighter, armored shotgunner, trap-immune miner, or occult inquisitor purely through exploration, boss hunts, and workbench craftsmanship (`TA11`, `TA14`, `TA18` PASS).
