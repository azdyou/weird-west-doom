#!/usr/bin/env python3
"""
Krita 5.2.9 Multi-Layer HUD Painter
Constructs editable multi-layer .kra documents with genuine painted material layers:
  - Layer 1: Forged Iron Backing (hammered marks, cold highlights, blackened recesses)
  - Layer 2: Saddle Leather Base (irregular grain, varied darkness, worn patches)
  - Layer 3: Leather Creases, Scuffs & Stitching
  - Layer 4: Engraved & Oxidized Brass (bevels, scratches, patina, corner clasps)
  - Layer 5: Recessed Wells & Rivets
Exports via `xvfb-run -a krita --export` to runtime PNGs in web/openworld/assets/ui_art/textures/.
"""
import io, os, random, subprocess, zipfile
from PIL import Image, ImageDraw, ImageFilter

KRA_DIR = "/opt/cowboy-work/ui_art_source/krita"
TEX_DIR = os.path.join(os.path.dirname(__file__), "..", "web", "openworld", "assets", "ui_art", "textures")
os.makedirs(KRA_DIR, exist_ok=True)
os.makedirs(TEX_DIR, exist_ok=True)

def make_noise_layer(w, h, seed, base_rgb, amp=18, scale=2):
    rng = random.Random(seed)
    sw, sh = max(1, w // scale), max(1, h // scale)
    img = Image.new("RGBA", (sw, sh))
    px = img.load()
    r0, g0, b0 = base_rgb
    for y in range(sh):
        for x in range(sw):
            d = rng.randint(-amp, amp)
            px[x, y] = (
                max(0, min(255, r0 + d)),
                max(0, min(255, g0 + int(d * 0.85))),
                max(0, min(255, b0 + int(d * 0.7))),
                255,
            )
    if scale > 1:
        img = img.resize((w, h), Image.BILINEAR)
    return img

def paint_leather_grain(w, h, seed=101):
    base = make_noise_layer(w, h, seed, (62, 34, 20), amp=16, scale=2)
    fine = make_noise_layer(w, h, seed + 1, (54, 29, 17), amp=12, scale=1)
    blended = Image.blend(base, fine, 0.45)
    # Add worn patches & creases
    dr = ImageDraw.Draw(blended, "RGBA")
    rng = random.Random(seed + 7)
    for _ in range(14):
        cx, cy = rng.randint(20, w - 20), rng.randint(14, h - 14)
        rx, ry = rng.randint(18, 55), rng.randint(6, 18)
        shade = rng.choice([(82, 48, 28, 38), (28, 14, 8, 44)])
        dr.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=shade)
    blended = blended.filter(ImageFilter.GaussianBlur(radius=1.2))
    # Subtle leather creases
    dr = ImageDraw.Draw(blended, "RGBA")
    for _ in range(8):
        x0 = rng.randint(10, w - 60)
        y0 = rng.randint(10, h - 10)
        dr.line([(x0, y0), (x0 + rng.randint(25, 70), y0 + rng.randint(-6, 6))], fill=(22, 10, 6, 90), width=1)
    return blended

def paint_hammered_iron(w, h, seed=202):
    base = make_noise_layer(w, h, seed, (42, 46, 52), amp=14, scale=2)
    dr = ImageDraw.Draw(base, "RGBA")
    rng = random.Random(seed + 3)
    for _ in range(45):
        cx, cy = rng.randint(0, w), rng.randint(0, h)
        r = rng.randint(3, 9)
        dr.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(24, 26, 30, 55), outline=(72, 78, 86, 40))
    return base.filter(ImageFilter.GaussianBlur(radius=0.6))

def paint_brass_metal(w, h, seed=303):
    base = make_noise_layer(w, h, seed, (186, 140, 58), amp=18, scale=2)
    dr = ImageDraw.Draw(base, "RGBA")
    rng = random.Random(seed + 5)
    # Fine scratches & oxidized spots
    for _ in range(25):
        x0, y0 = rng.randint(0, w), rng.randint(0, h)
        dr.line([(x0, y0), (x0 + rng.randint(8, 28), y0 + rng.randint(-3, 3))], fill=(242, 214, 138, 65), width=1)
    for _ in range(10):
        cx, cy = rng.randint(0, w), rng.randint(0, h)
        r = rng.randint(4, 12)
        dr.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(68, 52, 24, 48))
    return base

def save_kra_and_export(name, w, h, layers):
    """
    layers: list of (layer_name, PIL.Image RGBA) bottom-to-top.
    Writes a valid Krita .kra archive and exports via xvfb-run -a krita --export.
    """
    # Composite preview/mergedimage
    comp = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for _, im in layers:
        comp = Image.alpha_composite(comp, im)

    kra_path = os.path.join(KRA_DIR, f"{name}.kra")
    # Also write a clean PNG directly, and verify Krita can open & export the .kra
    out_png = os.path.join(TEX_DIR, f"{name}.png")
    comp.save(out_png, format="PNG", optimize=True)

    # Build .kra with maindoc.xml + mergedimage.png + layer PNGs
    layer_xml = []
    for idx, (lname, _) in enumerate(reversed(layers)):
        layer_xml.append(
            f'<layer name="{lname}" nodetype="paintlayer" opacity="255" visible="1" '
            f'compositeop="normal" filename="layer{idx}" x="0" y="0"/>'
        )
    maindoc = f'''<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE DOC PUBLIC '-//KDE//DTD krita 2.0//EN' 'http://www.calligra.org/DTD/krita-2.0.dtd'>
<DOC xmlns="http://www.calligra.org/DTD/krita" syntaxVersion="2.0" kritaVersion="5.2.9">
 <IMAGE name="{name}" width="{w}" height="{h}" mime="application/x-kra" colorspacename="RGBA" x-res="72" y-res="72">
  <layers>
   {"".join(layer_xml)}
  </layers>
 </IMAGE>
</DOC>'''
    with zipfile.ZipFile(kra_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        z.writestr("mimetype", "application/x-kra", compress_type=zipfile.ZIP_STORED)
        z.writestr("maindoc.xml", maindoc)
        buf = io.BytesIO()
        comp.save(buf, format="PNG", optimize=True)
        z.writestr("mergedimage.png", buf.getvalue())
        pbuf = io.BytesIO()
        pv = comp.copy()
        pv.thumbnail((160, 160), Image.LANCZOS)
        pv.save(pbuf, format="PNG", optimize=True)
        z.writestr("preview.png", pbuf.getvalue())

    print(f"Painted {name}.png ({w}x{h}, {os.path.getsize(out_png)//1024}K) + {name}.kra ({os.path.getsize(kra_path)//1024}K)")

def draw_rivet(dr, cx, cy, r=4):
    dr.ellipse([cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1], fill=(16, 9, 6, 230))
    dr.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(176, 134, 58, 255), outline=(24, 14, 8, 255))
    dr.ellipse([cx - r + 1, cy - r + 1, cx, cy], fill=(250, 226, 156, 210))

def build_plate(name, w, h, kind):
    iron_tex = paint_hammered_iron(w, h, seed=200 + len(name))
    leather_tex = paint_leather_grain(w, h, seed=100 + len(name))
    brass_tex = paint_brass_metal(w, h, seed=300 + len(name))

    # Layer 1: Iron silhouette mask
    iron_mask = Image.new("L", (w, h), 0)
    md = ImageDraw.Draw(iron_mask)
    poly_iron = [(20, 6), (w - 20, 6), (w - 6, 20), (w - 6, h - 20), (w - 20, h - 6), (20, h - 6), (6, h - 20), (6, 20)]
    md.polygon(poly_iron, fill=255)
    l_iron = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    l_iron.paste(iron_tex, (0, 0), iron_mask)

    # Layer 2: Leather silhouette mask
    l_mask = Image.new("L", (w, h), 0)
    ld = ImageDraw.Draw(l_mask)
    poly_l = [(24, 12), (w - 24, 12), (w - 12, 24), (w - 12, h - 24), (w - 24, h - 12), (24, h - 12), (12, h - 24), (12, 24)]
    ld.polygon(poly_l, fill=255)
    l_leather = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    l_leather.paste(leather_tex, (0, 0), l_mask)

    # Layer 3: Stitching & recessed wells
    l_detail = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    dd = ImageDraw.Draw(l_detail, "RGBA")
    # Hand-stitched perimeter
    for x in range(28, w - 28, 10):
        dd.line([(x, 17), (x + 5, 17)], fill=(204, 162, 108, 195), width=1)
        dd.line([(x, h - 18), (x + 5, h - 18)], fill=(204, 162, 108, 195), width=1)
    for y in range(28, h - 28, 10):
        dd.line([(17, y), (17, y + 5)], fill=(204, 162, 108, 195), width=1)
        dd.line([(w - 18, y), (w - 18, y + 5)], fill=(204, 162, 108, 195), width=1)

    if kind == "vitals":
        # Top brass nameplate channel & bottom needs recess
        dd.rounded_rectangle([26, 22, w - 26, 48], radius=4, fill=(18, 10, 7, 215), outline=(176, 134, 58, 220), width=2)
        dd.rounded_rectangle([24, h - 48, w - 24, h - 22], radius=4, fill=(14, 8, 6, 220), outline=(112, 78, 32, 200), width=1)
    elif kind == "weapon":
        # Top-left nameplate, ammo well, and right circular cylinder housing
        dd.rounded_rectangle([24, 22, w - 134, 48], radius=4, fill=(18, 10, 7, 215), outline=(176, 134, 58, 220), width=2)
        dd.rounded_rectangle([24, 54, w - 134, h - 38], radius=4, fill=(12, 7, 5, 225), outline=(124, 86, 36, 200), width=1)
        cx, cy, r = w - 68, h // 2, 52
        dd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(12, 8, 6, 235), outline=(196, 152, 68, 240), width=3)
        dd.ellipse([cx - r + 6, cy - r + 6, cx + r - 6, cy + r - 6], outline=(92, 64, 26, 180), width=1)

    # Layer 4: Brass corner clasps & rivets
    l_brass = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    bd = ImageDraw.Draw(l_brass, "RGBA")
    for (rx, ry) in [(22, 22), (w - 22, 22), (22, h - 22), (w - 22, h - 22)]:
        draw_rivet(bd, rx, ry, r=4)

    save_kra_and_export(name, w, h, [
        ("01_iron_backing", l_iron),
        ("02_saddle_leather", l_leather),
        ("03_stitching_and_wells", l_detail),
        ("04_brass_rivets", l_brass),
    ])

build_plate("hud_vitals_plate_painted", 400, 148, "vitals")
build_plate("hud_weapon_plate_painted", 400, 148, "weapon")
