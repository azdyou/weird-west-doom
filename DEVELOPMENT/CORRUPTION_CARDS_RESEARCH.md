# Corruption Cards Research — Data-Driven Regional Omens & Shrine Pacts

**Reference Archive Audited (external, outside repo):** `/opt/cowboy-work/extracted/corruption_cards` & `/opt/cowboy-work/research_repos/CorruptionCards` (Corruption Cards `v5.5`)  
**Implementation:** `web/openworld/gameplay/corruptionOmens.js` | **Verification:** `TA12` PASS, `TA18` PASS

## 1. Forensic Analysis of Corruption Cards `v5.5`
Auditing the upstream ZScript codebase identified **`297` `CCard_*` classes across `18` source files**, organized around three key replayability principles:
1. **Player-Visible Choice Drafts:** Rather than silently scaling enemy HP behind the scenes, Corruption Cards presents a readable draft of distinct rule-bending modifiers so the player actively weighs risk vs reward.
2. **Compatibility & Anti-Stacking Guards:** Cards declare exclusivity tags and biome/monster preconditions so mutually broken or unfair combinations cannot stack simultaneously.
3. **Rule Twists with Counterplay:** The best cards change *how* fights play out (e.g., volatile projectiles, cursed speed surges, enchanted champions) while granting clear counterplay or lucrative rewards.

## 2. Clean-Room Weird West Architecture (`gameplay/corruptionOmens.js`)
Rather than hardcoding 297 monolithic ZScript classes, we designed a **data-driven `OMEN_DECK`** (`8` distinct Weird West curses, combat mutators, boss modifiers, and optional shrine pacts) managed by `CorruptionOmenManager`:

| Category | Example Omens in `OMEN_DECK` | Mechanical Rule Twist & Counterplay / Reward |
|---|---|---|
| **Regional Curse** | *Blood Moon Bounty*, *Alkali Mirage* | Alters enemy aggression/visibility across outer badlands while boosting gold & silver drops |
| **Combat Mutator** | *Blackpowder Volatility*, *Brimstone Salvo* | Volatile enemy rounds & explosive hazards countered by Whip Parry (`2.6×` reflect) and Slide dodging |
| **Boss Modifier** | *Eschaton Champion*, *Ironclad Syndicate* | Empowers regional bosses with higher stagger thresholds & guaranteed **Modpack (`mod_tech`)** bonus drops |
| **Optional Shrine Pact** | *Gambler's Hex*, *Preacher's Penance* | High-risk shrine bargains granting increased player crit/occult lethality in exchange for higher Supernatural Pressure |

### Built-In Fairness & Engine Integration
- **Compatibility Matrix (`_isCompatible`):** Rejects duplicate active omens and mutually exclusive tag pairs (`incompatibleWith`) before rolling shrine choices (`generateAltarChoices`) or regional rolls (`rollRegionalOmens`).
- **Safe-Zone Guard (`updateSafeZoneGuard`):** Updated every frame in `main.js` `_loop()` via `isInSafeTown(player.pos.x, player.pos.z)` so active curses NEVER harass or damage the player inside peaceful settlements like Dustwater Crossing!
- **World & Combat Integration:**
  - Procedural `occult_shrine` POIs (`world/settlementBuilder.js` Section 2C) spawn interactive `omen_altar` shrines in outer biomes.
  - Active `getEffectiveModifiers()` multipliers flow directly into `_damageEnemy()` (`playerDmgMult`), chest/POI rewards (`guaranteedModpack` in `rewardDirector.js`), and Save/Load persistence (`TA18` PASS).

## 3. Verification Summary
- `TA12_corruption_omens_shrine_roll_and_modifiers`: **PASS** (`choicesCount=3`, `activated=True`, `activeCount=1`, `deckSize=8`).
- `TA18_save_load_persistence_all_new_systems`: **PASS** (active omens persist across `saveGame()` / `loadGame()`).
