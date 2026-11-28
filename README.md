# THE COWBOY GAME — A Fistful of High Noon

A cohesive, browser-playable Western first-person shooter running on **GZDoom 4.11.3 WebAssembly** (`WebGL2` + `OffscreenCanvas` Web Worker + `Web Audio` + `IDBFS` persistent saves), built by expanding `/home/user/doom-demo/` and cleanly integrating:

1. ***A Fistful of GZDoom*** (`lulle`, 2025) — UDMF Western frontier towns (`FOD01..FOD33`), 3D floors, MD3 Western props, NPC dollar-bribe dialogues, outlaw cast, and Western audio.
2. ***High Noon Drifter v1.2c*** (`TerminusEst13`) — Corzo White gunslinger combat, `Thunderhawk` Revolver, `Winchester` & `Coachgun`, `Whip` projectile deflection, `Boomerang`, `Bow`, `SMGs`, `Dark Staff`, `Mask of Basilissa`, Hat Throw distraction, Combat Sliding, Quickdraw, and leather/parchment HUD.
3. **Original Expansion (`cowboy_expansion.pk3`)** — Brand-new UDMF frontier level **`COW01: Red Mesa Showdown`** (Crimson Saloon, Sheriff's Office, locked Bank Vault, Watchtower, chain-reaction Powder Kegs, and **The Iron Marshal** boss fight), **`Deadeye Carbine`** (scoped lever-action rifle), **`Frontier Dynamite`** (thrown & breach charges), **`Powder Jack`** (whip-deflectable dynamite outlaw), **`Canyon Deadeye`** (telegraphed sniper), live **Frontier Bounty Ledger & Kill-Streak economy**, dynamic **Boss Health Bar**, and unified Western branding.
4. **Preserved E1M1 Regression Level** — Available **both** inside GZDoom Episode 3 (`PHOB01: Phobos Outpost — Gunslinger Edition`) **and** via the untouched Chocolate Doom 3.1.1 WASM build at `/classic.html`.

---

## Quick Start

Serve locally (already running live on `0.0.0.0:8080`):
```bash
python3 /home/user/doom-demo/tools/serve.py
```
- **THE COWBOY GAME:** `http://127.0.0.1:8080/` (supports `?autostart=1&map=COW01&res=1280x720&skill=2`)
- **Classic E1M1 Regression (Chocolate Doom 3.1.1 WASM):** `http://127.0.0.1:8080/classic.html`

### Browser Requirements
- Chromium / Chrome 125+ or Edge 119+ with **WebGL2**, **WebAssembly JSPI**, **OffscreenCanvas**, and **`DecompressionStream`** (no `COOP/COEP` headers required).

---

## Controls

| Key / Input | Action |
|---|---|
| `W A S D` / Arrows | Move & Strafe |
| Mouse + Click Canvas | Pointer-Lock Aim & Look |
| Left Click / `Ctrl` | Primary Fire |
| Right Click / `V` | Alt-Fire (Whip Reflect on Revolver · 2.4× Iron-Sight Zoom on Deadeye Carbine · Breach Charge on Dynamite · Weapon Alt-Fire) |
| `R` | Manual Reload (Thunderhawk 8-shot cylinder, Deadeye Carbine 6-round tube, Shotguns, SMGs) |
| `F` | Throw Hat (Enemy Distraction Decoy — works on every weapon!) |
| `W + C` | Combat Slide (hold Forward `W` and tap `C`) |
| `Q` / `0` | Double Whips (melee + reflects enemy projectiles & dynamite!) |
| `Z` / `G` | Deadeye Quickdraw (Slow-Motion Multi-Target Lock-On — paint outlaws & click LMB to execute!) |
| `X` | Revolver Gun Spin |
| `Space` | Jump |
| `E` | Open Doors, Switches & Talk to Frontier NPCs |
| `1` – `7` | Weapon Slots (Bow/Boomerang, Revolver, Deadeye Carbine/Shotguns, SMGs, Dynamite/Grenades, Staff, Mask) |
| `F5` / `F9` | Quick-Save / Quick-Load (persisted via IndexedDB `IDBFS`) |

> **Tip (Remote Asset Hosting / Repo Workflow):** `index.html` supports `?assetBase=https://<your-cdn-or-release>/` so heavy `.pk3`/`.wad.gz`/`.wasm.gz` binaries can be hosted externally (GitHub Releases, Cloudflare R2, etc.) while keeping the repo and workspace under 1 MB.

---

## Reproducible Build & Verification Pipeline

```bash
# 1. Rebuild optimized working mod layers from untouched originals (/opt/cowboy-work/originals/)
python3 /home/user/doom-demo/tools/build_cowboy_assets.py

# 2. Rebuild original expansion PK3 (COW01 UDMF + PHOB01 + ZScript + Western branding)
python3 /home/user/doom-demo/tools/build_cowboy_expansion.py

# 3. Verify THE COWBOY GAME end-to-end in headless Chromium (Launcher, COW01, FOD01, FOD03, PHOB01)
python3 /home/user/doom-demo/tests/test_cowboy_game.py

# 4. Verify preserved Classic E1M1 Phobos Outpost regression in Chocolate Doom WASM
python3 /home/user/doom-demo/tests/test_smoke_and_visuals.py
```

---

## Research & Architecture Docs

- [`RESEARCH/MOD_INVENTORY.md`](RESEARCH/MOD_INVENTORY.md) — Complete file/system inventory, automated collision scan, and bug/conflict fixes.
- [`RESEARCH/ENGINE_COMPARISON.md`](RESEARCH/ENGINE_COMPARISON.md) — Empirical browser WASM engine evaluation (`Chocolate Doom` vs `tomb-engine` vs `uzdoom-wasm`).
- [`RESEARCH/ADDITIONAL_RESOURCES.md`](RESEARCH/ADDITIONAL_RESOURCES.md) — Evaluated free/open community resources and licenses.
