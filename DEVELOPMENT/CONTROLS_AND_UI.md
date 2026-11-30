# Controls, HUD & User Interface Specification

**HUD Modules:** `web/index.html`, `web/openworld/ui/westernHud.js`  
**Verified Zero-Overlap Viewports:** `1024×768`, `1280×720`, `1920×1080` (`A06_multi_res_viewport_zero_scroll_zero_overlap`, `TA20_zero_hud_overlap_owned_hotbar_and_whip_badge`)

---

## 1. Verified Keybinds (Exposed In-Game on `#menu-controls-card`)

| Action | Input |
|---|---|
| **Move / Strafe** | `W` `A` `S` `D` |
| **Look / Aim** | Mouse (Pointer Lock in play) |
| **Fire Primary Weapon** | Left Mouse Button (`LMB`) |
| **Dedicated Whip Melee / Ultrakill Parry** | `F` or Right Mouse Button (`RMB`) (zero ammo, never switches firearm) |
| **Sprint / Ultrakill Slide / Jump** | `Shift` (sprint), `C` / `Ctrl` while sprinting (slide), `Space` (jump) |
| **Reload Cylinder / Switch Ammo Type** | `R` (cylinder reload), `X` (cycle ammo / dismantle hovered buildable) |
| **Deadeye Quickdraw / Throw Hat** | `Q` (Quickdraw slow-mo target lock), `G` (Hat Throw distraction) |
| **Select Owned Weapons & Tools** | `1`–`6` (owned firearms), `7` (Timber Axe), `8` (Mining Pickaxe), `Mouse Wheel` |
| **Interact (NPCs, Lore, Doors, Duels, Loot, Mines)** | `E` |
| **Build Mode (3D Ghost Placement)** | `B` (toggle build mode), `R` / `Q` (rotate ghost), `LMB` (place), `X` (dismantle) |
| **Frontier Ledger Tabs** | `I` / `Tab` (Inventory), `U` (Armor & DRLA Mods), `M` (World Atlas Map), `J` (Quests, Lore Journal & Factions) |
| **Quick Save / Pause / Dismiss Modal** | `F5` (Quick Save), `Esc` (Close Lore/Ledger or Pause Menu) |
| **Developer-Only Overlays (Hidden in Normal Play)** | `F3` (Nav/A* debug), `F10` or `?qa=1` (Full World QA Mode & Inspector) |

---

## 2. HUD Layout & Zero-Overlap Guarantees

- **Top Center:** Cardinal compass strip (`NW / N / NE / E`), region/time plaque, and transient toast banner (`top <= 104px`).
- **Duel Banner (`#duel-banner`):** Positioned at `top: 112px` so staredown & `DRAW!` cues sit cleanly below the compass/toast stack with zero collision (`10_sunset_duel_staredown.jpg`).
- **Bottom Left:** Vitals cluster (`HP`, `STM`, `HGR`, `OMN` danger gauge) + Gold, Level, and `[G] Hat` cue.
- **Bottom Center:** Dynamic owned-weapon hotbar — shows only currently owned weapons (`1 Revolver`, `7 Axe`, `8 Pick`, `F Whip` on a fresh start) so players never see unowned/locked weapon clutter.
- **Bottom Right:** Active weapon title, chamber pip indicator (`8 / 32`), ammo type (`[X]`), and compact quick-action reminder.
- **Zero Debug Leakage:** `#qa-panel` and `#qa-overlay-canvas` remain strictly hidden unless explicitly invoked via `?qa=1` or `F10`.
