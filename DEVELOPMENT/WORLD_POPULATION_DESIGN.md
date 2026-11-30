# Living Procedural World Population Design

**Implementation:** `web/openworld/world/regionalPopulator.js` + `web/openworld/world/settlementBuilder.js` (Section 2C)  
**Verification:** `TA15` PASS, `T37`–`T39` PASS, `04_desert_prairie_flora_scale_after.jpg` visually verified

## 1. Design Philosophy: Sparse Solitude + Organic Discovery
To keep the Weird West frontier feeling vast, eerie, and handcrafted — rather than cluttered with Ubisoft-style icon spam — our procedural world populator blends three principles:
1. **Macro Solitude Spacing:** Wide stretches of open prairie, mesa canyon, pine forest, and alkali flats remain deliberately quiet between points of interest so riding across the frontier builds genuine anticipation.
2. **Hierarchical Deterministic Seed Chain:** Every region, POI, dungeon delve, encounter, and loot cache derives deterministically from a single immutable root seed so streamed chunks are 100% reproducible across visits, reloads, and coordinates.
3. **Witcher 3-Style Organic Environmental Clues:** Rather than littering the compass with question marks, procedural sites telegraph themselves naturally through the world: circling hawks/crows overhead (`circling_crows`), weathered wooden trail signposts (`signpost_clue`), glowing campfires/lanterns visible at dusk, and distant watchtower silhouettes.

## 2. Hierarchical Deterministic Seed Architecture (`world/regionalPopulator.js`)
```text
WORLD_MASTER_SEED (0x57455354 / 'WEST')
 └── deriveSeed(WORLD_MASTER_SEED, "region:rx,rz")      [192m × 192m macro region cell]
      ├── deriveSeed(regionSeed, "biome")               [biome-coherent template filter]
      └── deriveSeed(regionSeed, "poi:i")               [sparse 3-tier POI anchor]
           ├── deriveSeed(poiSeed, "dungeon")           [Obsidian Grammar Delve seed]
           ├── deriveSeed(poiSeed, "encounter")         [guard/bandit/occult roll]
           └── deriveSeed(poiSeed, "loot")              [Souls-like reward table roll]
```

### Guardrails Enforced Before Spawning Any POI
- **Safe-Town Buffer:** Never spawns hostile procedural camps or occult ruins inside Dustwater Crossing or named safe settlements.
- **Terrain & Hydrology Validation:** Rejects waterlogged riverbeds (`waterDepth > 0.1`), cliff faces (`slope > 0.36`), railway tracks (`railDist < 10m`), and major named landmark footprints (`FRONTIER_LOCATIONS` radius clearance).
- **Minimum Inter-POI Separation:** Enforces strict spacing between POIs within and across 192m macro cells.

## 3. Three-Tier Procedural POI Taxonomy
| Tier | Weight | Example Structures Built in `settlementBuilder.js` (Section 2C) | Gameplay Payoff |
|---|---|---|---|
| **Major** | Rare (~1 per several regions) | Fortified mine/occult ruin (`addMineAdit`) opening into a live **Obsidian Shape-Grammar Dungeon** (`dungeonMode: 'obsidian_grammar'`), OR Outpost Watchtower + Timber Cabin + Vault Chest | Playable procedural Obsidian dungeon delve + Legendary capability-expanding vault reward |
| **Secondary** | Uncommon | **Occult Omen Altar** (`addRealShrine` → `omen_altar` choice shrine) OR Bandit/Drifter Campfire + Cabin + Rare Cache | Regional Corruption Omen pact OR Rare weapon/armor/modpack cache |
| **Incidental** | Ambient discovery | Overturned Frontier Wagon (`wagon`), Lone Frontier Grave (`grave_cross`), or Abandoned Trail Campfire + Supply Cache | Environmental storytelling, ammo/rations, and tension pacing toward next major reward |

## 4. Empirical Verification (`TA15` PASS)
Scanning a `9×9` chunk grid (`cx, cz ∈ [-4..4]`, `576m × 576m` frontier span) in `TA15` confirmed:
- **100% Determinism:** Repeated queries returned byte-identical JSON across all 81 chunks.
- **Healthy Sparse Distribution:** `17` procedural POIs across `331,776 m²` (`1` Major, `9` Secondary, `7` Incidental — ~`1` discovery every ~`19,500 m²`, preserving wide open frontier vistas).
- **Visual Verification (`04_desert_prairie_flora_scale_after.jpg`):** Circling hawk over redrock ridge + weathered wooden signpost clue beside the railway confirmed in-engine.
