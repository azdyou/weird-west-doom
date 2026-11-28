# RESEARCH/ENGINE_COMPATIBILITY.md — GZDoom 4.11.3 WASM & Workspace Storage Architecture

## 1. Verified Browser Runtime (`tomb-engine` GZDoom 4.11.3 WASM)
Tested and verified live in Chromium against `/home/user/doom-demo/web/cowboy/`:
- **ZScript (version `"4.11"`):** 100% working (custom `EventHandler`, `PlayerPawn` interactions, custom weapons, actors, `Screen.DrawText` HUD, `Level.ChangeLevel`).
- **DECORATE & GLDEFS:** 100% working (including Realm667 curated supernatural actors & brightmaps).
- **UDMF Maps (`zdbsp -X`):** 100% working (3D architecture, dynamic sector light/fog, custom linedef specials, multi-spawn `Player1Start` travel tags).
- **MAPINFO Hub Clusters (`cluster 10 { hub }`):** Persistent multi-region state, seamless `ChangeLevel` transitions with `CHANGELEVEL_NOINTERMISSION`, preserved actors/depletion/constructions.
- **Audio Codecs (Empirically Verified):**
  - **Supported natively:** **16-bit Signed PCM Creative `.voc` (Block Type 9)**, **8-bit Doom DMX `.lmp` (`fmt=3`)**, **General MIDI `.mid` / `.mus`** (Nuked OPL3 / ADLMIDI stereo 44.1 kHz).
  - **Unsupported (no `libsndfile.so.1` / `libmpg123.so.0` in WASM):** `.ogg`, `.wav`, `.flac`, `.mp3` — MUST be converted via `tools/build_cowboy_assets.py` or `tools/build_weird_west.py` during asset staging.
- **Save/Load (`F5` / `F9`):** Persisted in worker Emscripten MEMFS `/saves` during session; `Inventory`-backed global state + Hub cluster serialization preserves 100% of world & survival progress.
- **Classic E1M1 Regression (`/classic.html`):** Chocolate Doom 3.1.1 WASM + gzipped `doom-demo.wad.gz` + `PHOB01` inside GZDoom remain 100% intact.

---

## 2. Diagnosis of the 128 MB Workspace Restriction
- **What the limit actually is:**
  - Sandbox filesystem `/dev/root` has **`25 GB` total (`17 GB` free)** — `/opt/cowboy-work/` has ample room for original mod archives, cloned repositories, extracted source trees, and build intermediates.
  - The **`128 MB` / `10,000` files** limit is specifically the **Arena.ai persisted turn-end snapshot cap on `/home/user`** (excluding `.cache`, `.local`, `.npm`, `.arena`, `node_modules`, `__pycache__`, etc.).
- **Current Measured Usage:**
  - `/home/user` persisted total: **`95 MB / 128 MB`** (`81 MB` in `/home/user/doom-demo`, `14 MB` in two earlier `.tar.gz` backups).
  - Adding `weird_west.pk3` (curated Realm667 2D horror sprites + DMX sounds + 4 UDMF semi-open world maps + modular ZScript systems + Western/Horror MIDI) adds only **`~1.5–2.5 MB`**, keeping `/home/user` at **`~97 MB / 128 MB` (~31 MB free headroom!)**.

---

## 3. Git & Git LFS Workflow Setup
- Local Git repository initialized at `/home/user/doom-demo` (`branch: main`, `.git` = `540 KB`).
- **Why `.gitignore` excludes generated `.pk3`/`.wad.gz`/`.wasm.gz` by default locally:** Committing `73 MB` of generated binaries directly into local `.git/objects` without a remote LFS server would double `/home/user` usage to `168 MB` and exceed the 128 MB snapshot cap.
- **Connecting to a Private GitHub Repository (with Git LFS):**
  1. `.gitattributes` is already configured with `filter=lfs` rules for `*.pk3`, `*.wad`, `*.wad.gz`, `*.wasm.gz`, `*.voc`, `*.lmp`, `*.png`.
  2. No GitHub connector or PAT is currently attached in this sandbox (`gh` CLI not installed; `Connected apps: none`).
  3. On any machine (or once a GitHub PAT/SSH key is provided):
     ```bash
     git remote add origin git@github.com:<user>/the-weird-west.git
     git push -u origin main
     ```
  4. All binary `.pk3` assets can either be rebuilt cleanly via `tools/build_cowboy_assets.py` + `tools/build_weird_west.py`, or uploaded to GitHub Releases / CDN and loaded directly via `?assetBase=https://.../cowboy/`!
