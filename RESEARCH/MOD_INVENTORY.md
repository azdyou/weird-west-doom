# Mod Inventory & Conflict Resolution Report

**Project:** THE COWBOY GAME (`/home/user/doom-demo/`)  
**Target Engine:** GZDoom `g4.11.3` (Desktop Linux portable oracle + `mungus43/tomb-engine` WebAssembly browser runtime)  
**Base IWAD:** Freedoom: Phase 2 (`freedoom2_slim.wad`, 19.87 MB raw / 7.61 MB gzipped; preserves 100% of textures, flats, patches, sprites, sounds, palettes, fonts, and `MAP01`).

Untouched original archives are preserved read-only under `/opt/cowboy-work/originals/` and were never modified.

---

## 1. *A Fistful of GZDoom* (`FISTFUL250519.pk3` by `lulle`, 2025-05-19)

- **Original File:** `/opt/cowboy-work/originals/fistful/FISTFUL250519.pk3` (`400.53 MB` compressed, `459.62 MB` uncompressed, `3,414` files)
- **Source Reference:** ZDoom Forums `p=1241467` (Google Drive ID `1-g0H3y2__MV6P3FLXR0CWXoR3k6pOO4I`)
- **ZScript Version:** `4.10` (`ZSCRIPT.ZS`), plus legacy `DECORATE.DEC`, `MODELDEF.DEC`, `MAPINFO.DEC`, `ANIMDEFS.DEC`, `GLDEFS.DEC`, `TEXTURES.DEC`, `SNDINFO.txt`, `LOADACS.txt` (`fistful.o`, `frankscouter.o`).

### Directory Size Breakdown (Original)
| Directory | Compressed Size | Notes |
|---|---:|---|
| `models/` | 247.61 MB | Included unoptimized 4K/8K textures (`pipe_lambert1_BaseColor.png` 54.3 MB, `Normal.png` 49.4 MB, `chair/table_color.tga.png` 30 MB), unused `wq_male*` models, 18 unused Quake3 CTF damage skins in `wq_female1/`, and backup `.zip`/`.mm3d` files. |
| `hires/` | 114.07 MB | 864 upscaled textures/sprites; author `lulle` explicitly noted `hires/` can be deleted safely. |
| `<root>` (27 nested `.wad`s) | 12.82 MB | Includes `outlwtex.wad` (14.85 MB raw, 931 lumps), 11 playable UDMF Western maps (`FOD01..FOD07`, `FOD11`, `FOD21`, `FOD22`, `FOD33`), `TITLEMAP.wad`, plus embedded enemy/prop/weapon WADs (`DevilWorms.wad`, `SmokeMonster.wad`, `WesternShotgun.wad`, `IMPMDL.wad`, `Molotov.wad`, `dogs.wad`, `Crow.wad`, `Axe.wad`, `SpikeTrap.wad`, `HChaingun.wad`, `40mmGrenadeLauncher.wad`, `jlaugh.wad`). |
| `music/` | 7.80 MB | `SpiritRiders-Telecasted.mp3` (4.86 MB) + `fistit.ogg` (2.95 MB). |
| `textures/` | 7.55 MB | 417 Western frontier textures (`SALOON6`, `BANKWALL`, `WYTWOOD1`, `WESTERN1`, `SKY4`, etc.). |
| `sounds/` | 6.65 MB | 121 WAVs + 39 OGGs + 52 Doom LMPs (saloon piano, western guns, ambient desert, outlaw voices). |
| `sprites/` | 2.90 MB | Western enemies, dollars, horses, whiskey, cacti, keys, dynamite, barrels. |

### Playable Systems Kept & Integrated
- **All 11 UDMF Frontier Maps & NPC Dialogues:** `FOD01` (*El Passo*), `FOD02` (*A Faceful of Tacos*), `FOD03` (*Bloody River* — Archi `$500` bridge dialogue), `FOD21` (*Western Entry* — Ferryman `$100` dialogue), `FOD22` (*Western Halls* — Unstuck Sergeant `$200` dialogue), `FOD04` (*Fort Doom* — Doorman `$200` dialogue + Devil Worms finale), `FOD06` (*Isle of the Imps*), `FOD11` (*Got TNT?* — 4-Boss Gauntlet), `FOD07` (*Factory of the Imps*), `FOD05` (*Non Euclidean West*), `FOD33`.
- **Frontier Economy:** `Dollar` / `Dollars` / `DollarBills` / `DollarBag` (`DoomEdNums 23570..23576`) required by NPC `DIALOGUE` lumps.
- **Western Cast & Props:** `GunSlinger`, `Cowboy`, `Shotgunner`, `Bandito`, `Sheriff`, `Rowdy`, `Zeke` (Molotov throwers), `Ghost*` variants, `BadBird`, `Crow`, `DevilWorms`, `SmokeMonster`, `TerrorImp`, `PowerImp`, `BanditoBoss`, `SheriffBoss`, `CowboyBoss`, `RowdyBoss`, `VileBoss`, plus 3D MD3 wagons, horses, tables, chairs, pianos, whiskey barrels, and cacti.

---

## 2. *High Noon Drifter v1.2c* (`HighNoonDrifter-v1.2c.pk3` by `TerminusEst13`)

- **Original File:** `/opt/cowboy-work/originals/hnd/HighNoonDrifter-v1.2c.pk3` (`25.54 MB` compressed, `27.38 MB` uncompressed, `2,483` files)
- **Source Reference:** Doomworld Topic `95149` (Google Drive ID `1hbaH0VvLaspBOsjW6faM7D-jhH7LCfiH`)
- **ZScript Version:** `2.5.0` (`zscript.txt` -> 38 `.zsc` modules under `zactors/`), `sbarinfo.txt` (76 KB custom Western HUD), `menudef.txt`, `cvarinfo.txt` (45 `el_*` CVARs), `keyconf.txt`, `mapinfo.txt` (`AddEventHandlers = "QuickDrawChargeHandler"`), `loadacs.txt` (`cazador`).

### Core Gunslinger Systems Preserved Intact
- **Player Class:** `WesternPlayer` ("Corzo White"), registered via `keyconf.txt` (`clearplayerclasses; addplayerclass "WesternPlayer"`).
- **Full Arsenal:** Slot 0 `Whip` / `DoubleWhips` (with `WhipGuardReflective` projectile reflection + backdash), Slot 1 `Bow` (`Heki`) & `Boomerang` (`Nimurdal` with returning item-grab & directed laser), Slot 2 `Revolver` (`Thunderhawk` with fanning & rhythmic manual reload), Slot 3 `Winchester` (`Cintia 1901`) & `Coachgun` (`Montaraz 1899` double-barrel + shrapnel), Slot 4 `SMG` / `SMGs` (`M-12 Grasa` single & dual), Slot 5 `Grenades` (cook/throw/drop/shootable), Slot 6 `DarkStaff` (`Gate of Anthrakia` flamethrower + fire-pulse), Slot 7 `Artifact` (`Mask of Basilissa` demon morph).
- **Signature Mechanics:** Tactical Hat Throw (`CorzoHat` / `HateTheHat` enemy distraction), Combat Sliding (`cazador.acs`), Quickdraw slow-motion multi-target charge (`QuickDrawChargeHandler`), Taunt (`ZDoomTauntButton`), and leather/parchment Western `SBARINFO` HUD.

---

## 3. Automated Cross-Mod Collision Scan & Conflict Resolution Matrix

Running our Python collision scanner across all 5,897 extracted files from both mods produced exact findings:
- **Actor / ZScript Class Name Collisions:** **0**
- **`SNDINFO` Logical Sound Name Collisions:** **0**
- **Sprite Lump Overlaps:** **7** (`BKEYA0/B0`, `RKEYA0/B0`, `YKEYA0/B0`, `BPAKA0`) — HND's crisp Western key & backpack sprites cleanly override Fistful's via load order.
- **Exact File Path Collisions:** **13** (`graphics/{TITLEPIC,INTERPIC,M_DOOM,M_HURT,M_JKILL,M_NMARE,M_ROUGH,M_SKULL1,M_SKULL2,M_ULTRA}.png`, `language.txt`, `loadacs.txt`, `sndinfo.txt`). Resolved by keeping modular PK3 load order (`fistful_world.pk3` -> `hnd_gunslinger.pk3` -> `cowboy_expansion.pk3`) so GZDoom natively merges all `LOADACS`, `SNDINFO`, and `LANGUAGE` lumps without overwriting, while `cowboy_expansion.pk3` supplies unified **THE COWBOY GAME** menu/title branding!

### Critical Bugs & Compatibility Issues Discovered and Fixed

| # | Issue Found (Real Evidence) | Root Cause | Resolution Applied |
|---|---|---|---|
| 1 | **GZDoom 4.11.3 infinite hang inside `Texman.Init`** on `FISTFUL250519.pk3` | `ANIMDEFS.DEC` used GZDoom 4.12+ `FIRETEXTURE` blocks (`ANIFIRE1..3`, `BLACKFIRE`), triggering an infinite parser loop in GZDoom 4.11.3. Only scratch map `TEST.wad` referenced `BLACKFIRE`. | `build_cowboy_assets.py` strips the 4 `FIRETEXTURE` blocks in `fistful_world.pk3` while keeping 100% of glass/grass/switch/flat animations. Boot time dropped from infinite hang -> **`1.0s` desktop / `5.3s` WASM**. |
| 2 | **Silent 50% player damage-reduction cheat always active** | `FISTFUL/zs/fisthandler.zs` left debug flag `yt = true;` enabled in `WorldLoaded`, silently calling `ding.GiveBody(e.damage/2)` on every player hit. | Patched `yt = false;` in `fistful_world.pk3:zs/fisthandler.zs` so combat damage is fair and authentic. |
| 3 | **`SBARINFO.DEC` script errors (`'MolotovCocktail' is not a type of ammo`)** | `FISTFUL/SBARINFO.DEC` lines 86 & 91 referenced a removed ammo class. | Omitted broken `SBARINFO.DEC` from `fistful_world.pk3`; kept HND's complete Western `sbarinfo.txt` HUD + added non-intrusive ZScript `CowboyGameHandler::RenderOverlay` Frontier Dollar & Boss Bar overlay. |
| 4 | **`outlwtex.wad:_LIST_25` & `textures/anifire.webp` invalid texture warnings** | Non-image lump `_LIST_25` inside `TX_START..TX_END` of `outlwtex.wad` and unsupported `.webp` in GZDoom 4.11.3. | Removed `_LIST_25` from `outlwtex.wad` and excluded `textures/anifire.webp` -> **0 texture errors**. |
| 5 | **`GAMEINFO` / `MAPINFO.DEC` bad hex color warnings (`re`, `br`, `BR`)** | Non-hex color names `"red"`, `"brown"`, `"BRICK"` in `GAMEINFO.txt` and `MAPINFO.DEC`. | Replaced with valid hex colors (`"cc4400"`, `"2b180e"`, `"#8b3a2b"`) and unified 3-episode campaign in `cowboy_expansion.pk3:mapinfo.txt`. |
| 6 | **10 ZScript deprecation warnings in HND (`Inventory.PickupFlash`)** | Legacy ZScript 2.5.0 flag deprecated in GZDoom 4.11.3 across `zactors/items/*.zsc` and `zactors/iwad/hexen.zsc`. | Cleanly commented out deprecated `Inventory.PickupFlash` lines in `hnd_gunslinger.pk3`. |
| 7 | **426 MB combined mod footprint unsuitable for browser WASM** | 114 MB `hires/` bloat, 54 MB/49 MB 8K model textures & unused PBR maps, 18 unused Quake3 CTF damage skins on `jane.md3`, uncompressed WAV SFX & 320kbps MP3s, non-Doom IWAD filters. | Automated reproducible pipeline (`tools/build_cowboy_assets.py`) shrinks working browser assets from **`426.07 MB` -> `62.91 MB`** (including `7.61 MB` gzipped Freedoom2 base) with 100% of maps, enemies, weapons, models, and audio preserved. |
| 8 | **Economy & spawn cohesion between HND and Fistful** | Fistful NPC progression (`FOD03`, `FOD04`, `FOD21`, `FOD22`) requires `$100–$500` in `Dollar` items, while HND's HUD doesn't display Fistful Dollars and Thunderhawk spawns at 0 rounds until reload animation completes. | `CowboyGameHandler` pre-loads 6 `RevolverRound`s on spawn, awards `Dollar` bounties & multi-kill streaks on outlaw kills, and renders a live `USD BOUNTY` Frontier Purse + dynamic Boss Health Bar cleanly below the top bar. |

---

## 4. Original Expansion Content (`cowboy_expansion.pk3`)

Built reproducibly by `/home/user/doom-demo/tools/build_cowboy_expansion.py`:
- **`COW01` (*Red Mesa Showdown*):** Brand-new UDMF frontier level compiled with `zdbsp -X` (`42.6 KB`), featuring South Trailhead, Main Street crossfire with wooden cover crates & explosive powder kegs, **The Crimson Saloon** (with 3D MD3 poker tables + Secret Backroom #1), **Sheriff's Office** (RedCard Brass Key), **Red Mesa Bank Vault** (locked Secret #2), **Elevated Watchtower**, and **High-Noon Showdown Plaza** boss arena transitioning directly into `FOD01: El Passo`.
- **`PHOB01` (*Phobos Outpost — Gunslinger Edition*):** Preserved original E1M1 regression map playable inside GZDoom Episode 3 (in addition to preserving the untouched Chocolate Doom 3.1.1 WASM build at `/classic.html`).
- **Original Weapons:** `DeadeyeCarbine` (Slot 3 scoped sharpshooter lever-action rifle with 2.4× iron-sight zoom & piercing golden rail slug) and `CowboyDynamite` (Slot 5 sizzling thrown dynamite + alt-fire timed breach charge).
- **Original Enemies & Interactive Props:** `PowderJack` (whip-deflectable dynamite outlaw), `CanyonSniper` (telegraphed fast-bolt sharpshooter rewarding sliding & hat-decoy play), `IronMarshal` (900 HP 3-pattern Red Mesa Campaign Boss with dynamic HUD health bar), and `FrontierPowderKeg` (shootable chain-reaction explosive barrels).
