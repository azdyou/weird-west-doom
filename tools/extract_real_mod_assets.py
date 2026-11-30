#!/usr/bin/env python3
"""
Authentic Mod Asset Extractor for Weird West Frontier.
Copies and optimizes genuine hand-crafted sprites and textures directly from
the user-provided mod sources staged under /opt/cowboy-work/:
  - BLOOM (BloomProject — Monolith Blood + DOOM hybrid monsters, lights, weapons)
  - A Fistful of GZDoom (FISTFUL250519.pk3 — saloon swinging doors, whiskey bottle)
  - DBP30: The Magnificent Five (DBP30.WAD — saloon oil painting, gun rack, bank safe)
  - DOOMRL Arsenal 1.1.5 (doomrl_arsenal_1.1.5.pk3 — demonic relic weapon + modpacks)
  - Corruption Cards v5.5 (corruptioncards.pk3 — omen card illustrations)

ZERO AI-generated images. Every single pixel originates directly from the source files.
"""
import json
import os
from PIL import Image

REPO_ROOT = "/home/user/doom-demo"
SPR_DIR = os.path.join(REPO_ROOT, "web/openworld/assets/spr")
TEX_DIR = os.path.join(REPO_ROOT, "web/openworld/assets/tex")
MANIFEST_PATH = os.path.join(SPR_DIR, "spr_manifest.json")

BLOOM_SPR = "/opt/cowboy-work/research_repos/BloomProject/Sprites"
FISTFUL = "/opt/cowboy-work/extracted/fistful"
DBP30_TEX = "/opt/cowboy-work/dbp30_converted/textures"
DRLA_SPR = "/opt/cowboy-work/extracted/doomrl_arsenal/sprites"
CCARDS = "/opt/cowboy-work/extracted/corruption_cards/graphics/cards"

# (dest_key, source_mod_label, full_src_path, mode)
# mode: 'direct' = copy RGBA trimmed cleanly; 'swing_door' = key pure black doorway void to transparent
SPRITE_EXTRACT_LIST = [
    # 1. BLOOM — BloodBeast (Monolith Blood Werewolf/Beast)
    ("bloom_beast_w1",   "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Beast/BESWA1.png", "direct"),
    ("bloom_beast_w2",   "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Beast/BESWC1.png", "direct"),
    ("bloom_beast_atk",  "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Beast/BESCG1.png", "direct"),
    ("bloom_beast_dead", "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Beast/BESDF0.png", "direct"),

    # 2. BLOOM — Phantasm (Monolith Blood Hooded Scythe Preacher/Reaper)
    ("bloom_phantasm_w1",   "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Phantasm/PHANA1.png", "direct"),
    ("bloom_phantasm_w2",   "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Phantasm/PHANC1.png", "direct"),
    ("bloom_phantasm_atk",  "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Phantasm/PHANI1.png", "direct"),
    ("bloom_phantasm_dead", "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Phantasm/PHANO0.png", "direct"),

    # 3. BLOOM — Tchernobog (Monolith Blood Dark God Final Boss)
    ("bloom_tchernobog_w1",   "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Tchernobog/TCHRA1.png", "direct"),
    ("bloom_tchernobog_w2",   "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Tchernobog/TCHRD1.png", "direct"),
    ("bloom_tchernobog_atk",  "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Tchernobog/TCHRJ1.png", "direct"),
    ("bloom_tchernobog_dead", "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Tchernobog/TCHRQ0.png", "direct"),

    # 4. BLOOM — BloodGargoyle (Monolith Blood Winged Stone/Flesh Gargoyle)
    ("bloom_gargoyle_w1",   "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Gargoyles/BGARA1.png", "direct"),
    ("bloom_gargoyle_w2",   "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Gargoyles/BGARC1.png", "direct"),
    ("bloom_gargoyle_atk",  "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Gargoyles/BGARG1.png", "direct"),
    ("bloom_gargoyle_dead", "BLOOM", f"{BLOOM_SPR}/Monsters/Blood/Gargoyles/BGARR0.png", "direct"),

    # 5. BLOOM — Authentic Gothic/Western Lighting & Occult Relic Props
    ("bloom_chandelier",  "BLOOM", f"{BLOOM_SPR}/Lights/OILMA0.png", "direct"),
    ("bloom_candelabra",  "BLOOM", f"{BLOOM_SPR}/Lights/XANDA0.png", "direct"),
    ("bloom_street_lamp", "BLOOM", f"{BLOOM_SPR}/Lights/XLP2A0.png", "direct"),
    ("bloom_life_leech",  "BLOOM", f"{BLOOM_SPR}/Items/LLSPA0.png",  "direct"),

    # 6. A Fistful of GZDoom — Authentic Saloon Swinging Doors & Whiskey Bottle
    ("fist_swing_doors",    "FISTFUL", f"{FISTFUL}/textures/SALDOR1.png",       "swing_door"),
    ("fist_whiskey_bottle", "FISTFUL", f"{FISTFUL}/sprites/Whiskey/whisA0.png", "direct"),

    # 7. DOOMRL Arsenal 1.1.5 — Authentic Demonic Relic Weapon & Modpacks
    ("drla_hells_reign", "DOOMRL_ARSENAL_115", f"{DRLA_SPR}/weapons/demonic/hellsreign/HELRA0.png", "direct"),
    ("drla_mod_power",   "DOOMRL_ARSENAL_115", f"{DRLA_SPR}/modpacks/PMODA0.png", "direct"),
    ("drla_mod_bulk",    "DOOMRL_ARSENAL_115", f"{DRLA_SPR}/modpacks/BMODA0.png", "direct"),
    ("drla_mod_agility", "DOOMRL_ARSENAL_115", f"{DRLA_SPR}/modpacks/AMODA0.png", "direct"),
    ("drla_mod_tech",    "DOOMRL_ARSENAL_115", f"{DRLA_SPR}/modpacks/TMODA0.png", "direct"),
    ("drla_mod_exotic",  "DOOMRL_ARSENAL_115", f"{DRLA_SPR}/modpacks/SMODA0.png", "direct"),

    # 8. Corruption Cards v5.5 — Authentic Omen Card Artwork
    ("ccard_01", "CORRUPTION_CARDS_55", f"{CCARDS}/CARD01.png", "direct"),
    ("ccard_02", "CORRUPTION_CARDS_55", f"{CCARDS}/CARD02.png", "direct"),
    ("ccard_04", "CORRUPTION_CARDS_55", f"{CCARDS}/CARD04.png", "direct"),
    ("ccard_05", "CORRUPTION_CARDS_55", f"{CCARDS}/CARD05.png", "direct"),
    ("ccard_06", "CORRUPTION_CARDS_55", f"{CCARDS}/CARD06.png", "direct"),
    ("ccard_15", "CORRUPTION_CARDS_55", f"{CCARDS}/CARD15.png", "direct"),
]

# Authentic Interior Wall Textures from DBP30
TEX_EXTRACT_LIST = [
    ("dbp_saloon_pic", "DBP30", f"{DBP30_TEX}/MFPANPIC.png"),
    ("dbp_gun_rack",   "DBP30", f"{DBP30_TEX}/MFGUNS.png"),
    ("dbp_bank_safe",  "DBP30", f"{DBP30_TEX}/MFSAFE.png"),
]


def key_swing_door(img: Image.Image) -> Image.Image:
    """For Fistful SALDOR1.png, convert the pure-black doorway void above/below the batwings to alpha=0."""
    im = img.convert("RGBA")
    w, h = im.size
    # Crop off the top wall header so the swinging doors & wooden doorjamb fill the entrance cleanly
    # SALDOR1.png is 64x128: y=0..18 is outer plank header, y=18..127 is the wooden doorframe + twin batwings
    im = im.crop((0, 18, w, h))
    w, h = im.size
    px = im.load()
    # Flood-fill transparent from doorway void pixels (dark RGB < 14 inside frame x in 8..55)
    for y in range(h):
        for x in range(8, w - 8):
            r, g, b, a = px[x, y]
            if r < 14 and g < 14 and b < 14:
                px[x, y] = (0, 0, 0, 0)
    return im


def save_optimized_png(im: Image.Image, out_path: str):
    """Save crisp retro pixel-art PNG at smallest lossless/indexed size while keeping exact alpha."""
    if im.mode == "RGBA":
        # Preserve exact colors & 1-bit transparency via P-mode with transparency index if <= 255 colors
        rgba = im.convert("RGBA")
        # Split alpha: pixels with alpha < 128 become transparent index 0
        alpha = rgba.getchannel("A")
        rgb_colors = set()
        px = rgba.load()
        w, h = rgba.size
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a >= 128:
                    rgb_colors.add((r, g, b))
        if len(rgb_colors) <= 255:
            palette_list = [(0, 0, 0)] + sorted(rgb_colors)
            col_to_idx = {c: i + 1 for i, c in enumerate(sorted(rgb_colors))}
            p_im = Image.new("P", (w, h), 0)
            flat_pal = []
            for r, g, b in palette_list:
                flat_pal.extend([r, g, b])
            flat_pal.extend([0] * (768 - len(flat_pal)))
            p_im.putpalette(flat_pal)
            out_px = p_im.load()
            for y in range(h):
                for x in range(w):
                    r, g, b, a = px[x, y]
                    out_px[x, y] = col_to_idx[(r, g, b)] if a >= 128 else 0
            p_im.save(out_path, optimize=True, transparency=0)
            return
        rgba.save(out_path, optimize=True)
    else:
        im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(out_path, optimize=True)


def main():
    with open(MANIFEST_PATH, "r") as f:
        manifest = json.load(f)

    total_spr_bytes = 0
    for key, src_mod, src_path, mode in SPRITE_EXTRACT_LIST:
        assert os.path.exists(src_path), f"Missing authentic source file: {src_path}"
        im = Image.open(src_path).convert("RGBA")
        if mode == "swing_door":
            im = key_swing_door(im)
        else:
            bbox = im.getbbox()
            if bbox:
                im = im.crop(bbox)
        out_path = os.path.join(SPR_DIR, f"{key}.png")
        save_optimized_png(im, out_path)
        sz = os.path.getsize(out_path)
        total_spr_bytes += sz
        manifest["sprites"][key] = {
            "w": im.width,
            "h": im.height,
            "src": src_mod,
            "orig": os.path.basename(src_path),
        }
        print(f"  [SPR] {key:22s} <- {src_mod:20s} ({os.path.basename(src_path):12s}) {im.width:3d}x{im.height:3d}  {sz:5d} B")

    with open(MANIFEST_PATH, "w") as f:
        json.dump(manifest, f, indent=2)

    total_tex_bytes = 0
    for key, src_mod, src_path in TEX_EXTRACT_LIST:
        assert os.path.exists(src_path), f"Missing authentic texture file: {src_path}"
        im = Image.open(src_path).convert("RGB")
        out_path = os.path.join(TEX_DIR, f"{key}.png")
        save_optimized_png(im, out_path)
        sz = os.path.getsize(out_path)
        total_tex_bytes += sz
        print(f"  [TEX] {key:22s} <- {src_mod:20s} ({os.path.basename(src_path):12s}) {im.width:3d}x{im.height:3d}  {sz:5d} B")

    print(f"\nDONE: {len(SPRITE_EXTRACT_LIST)} authentic sprites ({total_spr_bytes/1024:.1f} KB) + {len(TEX_EXTRACT_LIST)} authentic textures ({total_tex_bytes/1024:.1f} KB)")
    print(f"Total sprites in spr_manifest.json: {len(manifest['sprites'])}")


if __name__ == "__main__":
    main()
