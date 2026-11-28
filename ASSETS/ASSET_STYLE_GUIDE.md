# ASSETS/ASSET_STYLE_GUIDE.md — Quick Asset Acceptance Checklist

Every asset proposed for **THE WEIRD WEST** must pass all 7 checks before entering `weird_west.pk3`:

1. **Format Check:** 2D sprite (PNG or Doom Patch) for actors/items/weapons/effects; 3D UDMF geometry for architecture/terrain. No PSX/low-poly 3D character models.
2. **Contact Sheet Visual Check:** Rendered on `ASSETS/CONTACT_SHEETS/` under Doom `PLAYPAL` at 1:1 / integer nearest-neighbor scale.
3. **Palette Harmony:** Earthy frontier browns/ochres/slate/bone/crimson/muted occult tones — reject neon cartoon colors or broken non-Doom palettes.
4. **Directional Coverage:** Humanoids & monsters have 5–8 walk/idle rotations.
5. **Scale Consistency:** Humanoids `~48–64 px` tall (`Scale 0.9–1.1`), matching `SHRF`/`BNDT` and Doom player eye height (`41–56u`).
6. **WASM Audio Compliance:** Every accompanying sound converted to **16-bit Creative `.voc`** (Block 9) or **8-bit TPDF-dithered Doom DMX `.lmp`** (`fmt=3`) — zero `.ogg`/`.wav`/`.flac`/`.mp3`.
7. **Provenance Logged:** Source URL, author credits, and original archive path recorded in `ASSETS/ASSET_PROVENANCE.md`.
