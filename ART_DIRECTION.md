# ART_DIRECTION.md — PROJECT: THE WEIRD WEST
## Visual Style Bible (Doom / Blood / Daggerfall Retro FPS Direction)

### 1. Core Visual Philosophy
**THE WEIRD WEST** pairs **genuine 3D architectural and natural environments** (UDMF geometry, multi-story wooden frontier towns, timber-braced mines, desert canyons, mesas, ruined chapels) with **classic 2D hand-crafted pixel-art sprites** for every character, weapon, creature, pickup, and combat effect.

- **NO generic PSX/PS2 low-poly 3D character models.**
- **NO photorealistic or glossy PBR assets.**
- **NO AI-generated 3D character packs or mismatched high-resolution paintovers.**
- Every new asset must be visually inspected on a contact sheet (`ASSETS/CONTACT_SHEETS/`) before approval.

---

### 2. Visual Division Matrix
| Category | Treatment | Standard |
|---|---|---|
| Frontier Buildings & Towns | 3D UDMF geometry | Multi-story boardwalks, overhangs, peaked roofs, balconies, wooden posts |
| Wilderness, Canyons & Mesas | 3D stepped/terraced geometry | Wide outdoor skyboxes, cliff walls, boulders, sightline landmarks |
| Mines & Underground Passages | 3D timbered tunnels & caverns | Crossbeams, support struts, flickering lantern lighting, depth fog |
| First-Person Weapons & Hands | 2D animated pixel sprites | High Noon Drifter sprite scale (~320×200 virtual HUD frame, crisp nearest filtering) |
| Friendly NPCs & Townsfolk | 2D 8-way directional sprites | Earthy Western tones (`SHRF`, `BEGR`), readable silhouettes |
| Human Outlaws & Gunmen | 2D 8-way directional sprites | Muted leather/denim/dust (`BNDT`, `RWDY`, `GNSL`) |
| Supernatural & Cosmic Horror | 2D 8-way directional sprites | Blood/Hexen/Doom palette harmony (`UndeadPriest`, `UndeadHunter`, `Cultist`, `Nightshade`, `Shade`, `TorturedSoul`) |
| Resource Nodes & Craftables | 2D sprites / low-poly retro props | Crisp silhouette readability at 256–1024 map units |
| Gunfire, Sparks, Blood, Smoke | Classic retro sprites & particles | Fast punchy flashes, retro blood splatters, ember sparks |

---

### 3. Technical Standards
- **Texture Filtering:** `gl_texture_filter = 0` (**Nearest-Neighbor / crisp pixel texels**, zero blurry bilinear smear).
- **World Texture Resolution:** `64×64` to `256×256` Doom/Outlaws/OTEX-compatible texel density (~1–2 texels per map unit).
- **Sprite Resolution:** Classic Doom/Blood scale (`40–72 px` tall for humanoids, `1.0` actor scale ±15% max, preserving uniform pixel size).
- **Directional Sprites:** All walking NPCs, outlaws, and enemies MUST have 5-to-8 directional rotations (`A1..A8` or mirrored `A2A8/A3A7/A4A6`).
- **Palette & Color Identity:**
  - **Frontier Daylight (Dustwater Crossing / Redbone Badlands):** Sun-baked ochre, terracotta sandstone, weathered cedar, bleached bone, dusty sage, warm amber skies.
  - **Subterranean Frontier (Blackvein Mine):** Charcoal slate, rust iron, warm lantern amber transitioning downward into cold bruised indigo and sickly eldritch jade near the Sunken Rift.
  - **Occult Dusk (Weeping Cross Cemetery & Sunken Chapel):** Ash stone, slate mist, muted moonlight blue-gray, candle ochre, deep dried-crimson accents — **never neon purple glowspam**.
- **Lighting & Fog:**
  - Dynamic sector lighting + subtle regional `fade` fog (`#c89c68` desert dust haze in Badlands, `#141820` lantern gloom in Blackvein Mine, `#262a34` chill grave mist in Weeping Cross).
  - Outdoor sectors tagged cleanly so time-of-day brightness shifts affect outdoor terrain while leaving interior buildings warmly lit.

---

### 4. Asset Curation Decisions (Contact-Sheet Verified)
- **Approved 2D Western Actors (`ASSETS/CONTACT_SHEETS/weird_west_frontier_sprites.png`):**
  - `SHRF` (Sheriff NPC), `BEGR` (Prospector/Trader/Hermit NPC), `BNDT` (Bandito), `RWDY` (Outlaw Gunman), `GNSL` (Gunslinger), `BBRD` (Desert Buzzard), `RATT` (Mine Rat).
- **Approved 2D Supernatural Actors (`ASSETS/CONTACT_SHEETS/weird_west_horror_sprites.png`):**
  - `UndeadPriest` (Realm667 — hooded scattergun preacher), `UndeadHunter` (Realm667 — cloaked undead marksman), `Thrall`/Cultist (Realm667 — robed occultist), `Nightshade` (Realm667 — shadow-wraith), `Shade` (Realm667 — horned dark spirit), `TorturedSoul` (Realm667 — eldritch rift guardian).
- **Rejected During Contact-Sheet Review:**
  - `Chiller` (Heretic palette mismatch -> renders solid black under Doom PLAYPAL).
  - `Phantom` (Harsh pure-white palette clash against warm frontier earth tones).
  - `ZEKE` (Oversaturated neon orange/blue cartoon palette).
  - `jane.md3` / 3D character models (excluded from Weird West regions to preserve 2D-sprite + 3D-world visual unity).
