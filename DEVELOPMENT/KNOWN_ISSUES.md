# THE WEIRD WEST — Known Issues & Platform Notes (`DEVELOPMENT/KNOWN_ISSUES.md`)

**Status:** **0 Blocking / 0 Fatal / 0 Regression Issues.** All 5 live Playwright suites (24 Weird West rebuild shots + 4 preserved baseline suites) pass cleanly with 0 page errors and 0 engine script/sprite/audio errors.

---

## Resolved Issues (Fixed & Verified During Rebuild QA)

1. **FIXED — Missing-Flat Checkerboards (`WW_COBBLE`, `WW_REDDRT`):** Renamed to 8-character lumps `WW_COBBL` and `WW_REDDT` so GZDoom PK3 flat lookup resolves cleanly across all maps (`AFTER_SHOTS/01`, `02`, `03`, `04`).
2. **FIXED — DBP30 Partial Sprite Rotation Crash (`MFFT frame J`):** Seeded base IWAD rotation frames from `freedoom2_slim.wad` under mapped `MF**` prefixes in `tools/extract_dbp30.py` prior to DBP30 overlay.
3. **FIXED — `WW_SNDINFO` Lump Mapping:** Verified all 31 DBP30 DMX sound lump names against `dbp30_converted/sounds/` in `tools/build_weird_west.py`.
4. **FIXED — Revolver HUD Overlap & Missing `$` Font Glyph:** Repositioned the Guns of Eschaton 6-chamber cylinder HUD to Mid-Right `(992, 162)` (zero overlap with High Noon Drifter bottom-right HUD or top-right Bounty/Deadeye HUD) and formatted currency cleanly as `USD` for Doom SmallFont.
5. **FIXED — Modal Close Key vs. GZDoom `Esc` Menu:** Added `[Backspace]` (alongside toggle keys `[I]` / `[J]`) to close any open Weird West modal cleanly without triggering GZDoom's Pause Menu, and hid background HUD boxes while modals are active.
6. **FIXED — Pickaxe First-Person Proportions (`PKXG`):** Re-forged `make_pickaxe_frames()` in `tools/generate_retro_assets.py` to produce a compact, 3-tone shaded forged-iron pickhead matching the Woodcutter's Axe scale (`AFTER_SHOTS/05`, `05b`).

---

## Minor Platform / Non-Blocking Notes

- **SwiftShader Headless Frame Rate:** Headless Chromium software WebGL2 (`--use-angle=swiftshader`) renders 1280×720 at ~6–12 FPS during automated testing; real user browsers with hardware GPU WebGL2 run at full 60+ FPS.
- **Browser `Esc` Behavior:** In GZDoom, `Esc` is handled by `M_Responder` before `EventHandler.InputProcess` to open the engine Pause/Save Menu. Players should use `[Backspace]`, `[I]` (Satchel), or `[J]` (Journal) to close Weird West modal windows cleanly.
- **Brief Title Card on Map Entry:** `cowboy_expansion.pk3`'s preserved map title card appears briefly (~4.5s) upon first entering a new map and fades smoothly on its own.
- **Persisted Workspace Budget:** `/home/user` persisted footprint is ~120 MB / 128 MB cap (including `web/cowboy/weird_west.pk3` at 5.53 MB and all `DEVELOPMENT/` reports & screenshots).
