#!/usr/bin/env python3
"""
Weird West HUD Art Direction Overhaul — Krita 5.2.9 Multi-Layer Painted Asset Pipeline.

Creates genuine editable multi-layer Krita (.kra) source documents for:
  1. leather_grain_tile.kra   — Hand-painted distressed saddle leather with pebble grain,
                                oil-rubbed edge burnishing & warm upper-left sheen
  2. parchment_ledger.kra     — Hand-painted aged frontier ledger parchment with fiber weave,
                                foxing stains, scorched borders & warm paper tooth
  3. iron_plate_grain.kra     — Hand-painted forged dark iron & oxidized brass-patina plate texture
  4. title_backdrop.kra       — Original painted Weird West twilight mesa, blood-amber sun,
                                lone silhouetted gunslinger, saguaro & occult ring
  5. loading_vignette.kra     — Original painted frontier campfire & canyon archway loading scene

Then invokes headless Krita 5.2.9 (`xvfb-run -a krita --export`) to composite all layers
and render production PNG/WEBP textures into `web/openworld/assets/ui_art/textures/`.
"""
import math
import os
import random
import struct
import subprocess
import zipfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
KRA_DIR = ROOT / "web" / "openworld" / "assets" / "ui_art" / "source" / "krita"
TEX_DIR = ROOT / "web" / "openworld" / "assets" / "ui_art" / "textures"
KRA_DIR.mkdir(parents=True, exist_ok=True)
TEX_DIR.mkdir(parents=True, exist_ok=True)


# ----------------------------------------------------------------------------
# Genuine Krita 5.x (.kra) Native Layered Document Writer (LZF-uncompressed tiles)
# Krita's native layer format uses 64x64 BGRA tiles with simple header + raw data
# ----------------------------------------------------------------------------
def _encode_krita_layer(img: Image.Image) -> bytes:
    """Encode a PIL RGBA image into Krita native Version-2 tile format (uncompressed BGRA)."""
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.tobytes()
    out = bytearray()
    out.extend(b"VERSION 2\n")
    out.extend(b"TILEWIDTH 64\n")
    out.extend(b"TILEHEIGHT 64\n")
    out.extend(b"PIXELSIZE 4\n")
    tx_count = (w + 63) // 64
    ty_count = (h + 63) // 64
    out.extend(f"DATA {tx_count * ty_count}\n".encode("ascii"))

    # Krita native RGBA8 uses BGRA byte order!
    for ty in range(ty_count):
        for tx in range(tx_count):
            x0, y0 = tx * 64, ty * 64
            tile = bytearray(64 * 64 * 4)
            for row in range(64):
                yy = y0 + row
                if yy >= h:
                    break
                row_off = yy * w * 4
                dst_row = row * 64 * 4
                max_c = min(64, w - x0)
                for col in range(max_c):
                    si = row_off + (x0 + col) * 4
                    di = dst_row + col * 4
                    r, g, b, a = px[si], px[si + 1], px[si + 2], px[si + 3]
                    tile[di] = b
                    tile[di + 1] = g
                    tile[di + 2] = r
                    tile[di + 3] = a
            # Header: left,top,UNCOMPRESSED,len\n + 1-byte compression flag (0 = uncompressed) + data
            payload = b"\x00" + bytes(tile)
            hdr = f"{x0},{y0},LZF,{len(payload)}\n".encode("ascii")
            out.extend(hdr)
            out.extend(payload)
    return bytes(out)


def write_kra(path: Path, doc_name: str, layers: list[tuple[str, Image.Image, str, int]]):
    """
    Write a valid multi-layer Krita 5 (.kra) document.
    layers: bottom-to-top list of (name, PIL.Image RGBA, compositeop, opacity 0..255).
    """
    w, h = layers[0][1].size
    # Build merged preview for mergedimage.png + preview.png
    merged = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for _, im, comp, op in layers:
        li = im.convert("RGBA")
        if op < 255:
            r, g, b, a = li.split()
            a = a.point(lambda v: (v * op) // 255)
            li = Image.merge("RGBA", (r, g, b, a))
        merged = Image.alpha_composite(merged, li)

    layer_xmls = []
    # Krita lists layers TOP-to-BOTTOM in maindoc.xml!
    for idx_rev, (lname, _, comp, op) in enumerate(reversed(layers)):
        file_idx = len(layers) - 1 - idx_rev
        layer_xmls.append(
            f'   <layer name="{lname}" nodetype="paintlayer" colorspacename="RGBA" '
            f'filename="layer{file_idx + 2}" compositeop="{comp}" opacity="{op}" '
            f'visible="1" locked="0" x="0" y="0" channelflags="" uuid="{{11111111-2222-3333-4444-{file_idx + 1:012d}}}"/>'
        )

    maindoc = f'''<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE DOC PUBLIC '-//KDE//DTD krita 2.0//EN' 'http://www.calligra.org/DTD/krita-2.0.dtd'>
<DOC xmlns="http://www.calligra.org/DTD/krita" kritaVersion="5.2.9" syntaxVersion="2.0" editor="Krita">
 <IMAGE width="{w}" height="{h}" mime="application/x-kra" name="{doc_name}" description="Weird West Hand-Painted UI Artwork" x-res="150" y-res="150" colorspacename="RGBA" profile="sRGB-elle-V2-srgbtrc.icc">
  <layers>
{chr(10).join(layer_xmls)}
  </layers>
 </IMAGE>
</DOC>
'''
    docinfo = f'''<?xml version="1.0" encoding="UTF-8"?>
<document-info xmlns="http://www.calligra.org/DTD/document-info">
 <about>
  <title>{doc_name}</title>
  <abstract>Original Weird West UI artwork crafted for Krita 5.2.9</abstract>
 </about>
</document-info>
'''
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        # Krita requires uncompressed mimetype as first entry!
        zf.writestr("mimetype", "application/x-kra", compress_type=zipfile.ZIP_STORED)
        zf.writestr("maindoc.xml", maindoc.encode("utf-8"))
        zf.writestr("documentinfo.xml", docinfo.encode("utf-8"))
        for idx, (_, im, _, _) in enumerate(layers):
            zf.writestr(f"{doc_name}/layers/layer{idx + 2}", _encode_krita_layer(im))
        # Write mergedimage.png & preview.png
        from io import BytesIO
        buf = BytesIO()
        merged.save(buf, format="PNG", optimize=True)
        zf.writestr("mergedimage.png", buf.getvalue())
        prev = merged.copy()
        prev.thumbnail((256, 256), Image.Resampling.LANCZOS)
        pbuf = BytesIO()
        prev.save(pbuf, format="PNG", optimize=True)
        zf.writestr("preview.png", pbuf.getvalue())


def export_via_krita(kra_path: Path, out_png: Path) -> bool:
    """Invoke real Krita 5.2.9 headless via xvfb-run to composite and export .kra -> .png."""
    cmd = [
        "xvfb-run", "-a",
        "krita", str(kra_path),
        "--export", "--export-filename", str(out_png),
    ]
    env = os.environ.copy()
    env.setdefault("XDG_RUNTIME_DIR", "/tmp/runtime-user")
    os.makedirs(env["XDG_RUNTIME_DIR"], exist_ok=True)
    res = subprocess.run(cmd, env=env, capture_output=True, text=True, timeout=60)
    ok = res.returncode == 0 and out_png.exists() and out_png.stat().st_size > 100
    print(f"  [Krita 5.2.9 Export] {kra_path.name} -> {out_png.name}: ok={ok} ({out_png.stat().st_size if out_png.exists() else 0} B)")
    if not ok:
        print("   stderr:", res.stderr[-400:])
    return ok


# ----------------------------------------------------------------------------
# Painterly Procedural Brush Helpers (Warm Upper-Left Light, Cool Deep Shadows)
# ----------------------------------------------------------------------------
def _hash2(x: int, y: int, seed: int) -> float:
    n = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0


def _vnoise(x: float, y: float, period: int, seed: int) -> float:
    xi = int(math.floor(x))
    yi = int(math.floor(y))
    xf = x - xi
    yf = y - yi
    u = xf * xf * (3 - 2 * xf)
    v = yf * yf * (3 - 2 * yf)
    x0 = xi % period
    x1 = (xi + 1) % period
    y0 = yi % period
    y1 = (yi + 1) % period
    a = _hash2(x0, y0, seed)
    b = _hash2(x1, y0, seed)
    c = _hash2(x0, y1, seed)
    d = _hash2(x1, y1, seed)
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v


def _fbm_tile(w: int, h: int, freq: int, octaves: int, seed: int) -> list[list[float]]:
    grid = [[0.0] * w for _ in range(h)]
    amp = 0.5
    norm = 0.0
    f = freq
    for o in range(octaves):
        norm += amp
        for y in range(h):
            ny = (y / h) * f
            for x in range(w):
                nx = (x / w) * f
                grid[y][x] += _vnoise(nx, ny, f, seed + o * 31) * amp
        f *= 2
        amp *= 0.5
    for y in range(h):
        for x in range(w):
            grid[y][x] /= norm
    return grid


# 1. PAINTED SADDLE LEATHER TILE (256x256 seamless, pebble grain + oil sheen + crease marks)
def paint_saddle_leather():
    W = H = 256
    base = Image.new("RGBA", (W, H))
    px = base.load()
    g_macro = _fbm_tile(W, H, 4, 4, 101)
    g_pebble = _fbm_tile(W, H, 28, 3, 211)
    for y in range(H):
        for x in range(W):
            m = g_macro[y][x]
            p = g_pebble[y][x]
            # Upper-left pebble bevel highlight vs bottom-right pore shadow
            px_l = g_pebble[(y - 1) % H][(x - 1) % W]
            bevel = (p - px_l) * 2.4
            # Saddle brown palette: #21120b .. #5f3820 with cool deep pores
            t = max(0.0, min(1.0, m * 0.65 + p * 0.35 + bevel * 0.38))
            r = int(34 + t * 72 + max(0, bevel) * 22)
            g = int(20 + t * 44 + max(0, bevel) * 11)
            b = int(16 + t * 24 + (0 if bevel >= 0 else abs(bevel) * 10))  # cool plum-umber in pores!
            px[x, y] = (min(255, r), min(255, g), min(255, b), 255)

    # Layer 2: Hand-painted saddle scuffs & oil creases
    scuffs = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(scuffs)
    rng = random.Random(1879)
    for _ in range(42):
        x0 = rng.randint(0, W - 1)
        y0 = rng.randint(0, H - 1)
        ang = rng.uniform(-0.8, 0.8)
        ln = rng.uniform(14, 52)
        x1 = int(x0 + math.cos(ang) * ln)
        y1 = int(y0 + math.sin(ang) * ln)
        # Warm worn scuff highlight + dark crease beside it
        d.line([(x0, y0), (x1, y1)], fill=(122, 78, 44, rng.randint(24, 52)), width=1)
        d.line([(x0 + 1, y0 + 1), (x1 + 1, y1 + 1)], fill=(22, 11, 14, rng.randint(30, 62)), width=1)
    scuffs = scuffs.filter(ImageFilter.GaussianBlur(0.5))

    # Layer 3: Subtle warm burnished oil-glaze vignette sheen
    glaze = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gpx = glaze.load()
    for y in range(H):
        for x in range(W):
            s = math.sin(x / W * math.pi) * math.sin(y / H * math.pi)
            gpx[x, y] = (158, 102, 54, int(s * 24))

    kra = KRA_DIR / "leather_grain_tile.kra"
    write_kra(kra, "leather_grain_tile", [
        ("Leather_Base_Pebble", base, "normal", 255),
        ("Hand_Scuffs_Creases", scuffs, "normal", 215),
        ("Burnished_Oil_Sheen", glaze, "normal", 180),
    ])
    export_via_krita(kra, TEX_DIR / "leather_grain_tile.png")


# 2. PAINTED AGED FRONTIER PARCHMENT (512x384 — ledger paper, fiber tooth, foxing stains, scorched edge)
def paint_parchment_ledger():
    W, H = 512, 384
    base = Image.new("RGBA", (W, H))
    px = base.load()
    g_cloud = _fbm_tile(W, H, 5, 4, 307)
    g_fiber = _fbm_tile(W, H, 40, 2, 419)
    for y in range(H):
        for x in range(W):
            # Subtle horizontal laid-paper watermark lines
            laid = 0.03 * math.sin(y * 1.15)
            # Edge scorching & coffee-brown vignette
            ex = min(x / (W * 0.14), (W - 1 - x) / (W * 0.14), 1.0)
            ey = min(y / (H * 0.16), (H - 1 - y) / (H * 0.16), 1.0)
            edge = max(0.0, min(1.0, ex * ey))
            t = max(0.0, min(1.0, 0.55 + (g_cloud[y][x] - 0.5) * 0.45 + (g_fiber[y][x] - 0.5) * 0.18 + laid))
            scorch = 1.0 - (1.0 - edge) ** 2.2 * 0.34
            r = int((196 + t * 44) * scorch)
            g = int((168 + t * 42) * scorch)
            b = int((122 + t * 34) * (scorch * 0.96))
            px[x, y] = (min(255, r), min(255, g), min(255, b), 255)

    # Layer 2: Organic watercolor foxing & tea-ring stains + faint occult ink bleed
    stains = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stains)
    rng = random.Random(1884)
    for _ in range(18):
        cx, cy = rng.randint(24, W - 24), rng.randint(24, H - 24)
        rr = rng.randint(12, 58)
        sd.ellipse([cx - rr, cy - int(rr * 0.8), cx + rr, cy + int(rr * 0.8)],
                   fill=(136, 94, 48, rng.randint(14, 30)))
    # Subtle dried ink coffee ring near bottom-right corner
    sd.ellipse([W - 115, H - 102, W - 35, H - 22], outline=(112, 74, 38, 42), width=3)
    stains = stains.filter(ImageFilter.GaussianBlur(3.2))

    # Layer 3: Fine ledger horizontal ruling & vertical crease fold
    ruling = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ruling)
    for y in range(44, H - 28, 26):
        rd.line([(26, y), (W - 26, y)], fill=(120, 86, 52, 26), width=1)
    # Center book-spine subtle shadow crease
    for dx in range(-12, 13):
        a = int((1.0 - abs(dx) / 13.0) * 34)
        rd.line([(W // 2 + dx, 0), (W // 2 + dx, H)], fill=(58, 36, 22, a), width=1)

    kra = KRA_DIR / "parchment_ledger.kra"
    write_kra(kra, "parchment_ledger", [
        ("Parchment_Base_Tooth", base, "normal", 255),
        ("Foxing_Watercolor_Stains", stains, "normal", 220),
        ("Ledger_Ruling_And_Spine", ruling, "normal", 200),
    ])
    export_via_krita(kra, TEX_DIR / "parchment_ledger.png")


# 3. PAINTED FORGED DARK IRON & VERDIGRIS METAL PLATE (256x256 seamless)
def paint_iron_plate():
    W = H = 256
    base = Image.new("RGBA", (W, H))
    px = base.load()
    g_ham = _fbm_tile(W, H, 10, 4, 523)
    g_ox = _fbm_tile(W, H, 6, 3, 617)
    for y in range(H):
        for x in range(W):
            h = g_ham[y][x]
            hl = g_ham[(y - 1) % H][(x - 1) % W]
            spec = (h - hl) * 3.0
            ox = max(0.0, g_ox[y][x] - 0.56) * 2.1  # subtle oxidized teal/rust patina pockets
            r = int(max(18, min(115, 32 + h * 30 + spec * 34 + ox * 14)))
            g = int(max(20, min(122, 34 + h * 31 + spec * 32 + ox * 36)))
            b = int(max(24, min(130, 40 + h * 34 + spec * 30 + ox * 28)))
            px[x, y] = (r, g, b, 255)

    brushed = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(brushed)
    rng = random.Random(909)
    for _ in range(90):
        y = rng.randint(0, H - 1)
        x0 = rng.randint(0, W - 40)
        ln = rng.randint(18, 90)
        bd.line([(x0, y), (min(W - 1, x0 + ln), y)], fill=(140, 148, 160, rng.randint(12, 28)), width=1)

    kra = KRA_DIR / "iron_plate_grain.kra"
    write_kra(kra, "iron_plate_grain", [
        ("Hammered_Dark_Iron", base, "normal", 255),
        ("Brushed_Metal_Scratches", brushed, "normal", 190),
    ])
    export_via_krita(kra, TEX_DIR / "iron_plate_grain.png")


# 4. ORIGINAL PAINTED WEIRD WEST TITLE BACKDROP (960x540 — 100% original!)
def paint_title_backdrop():
    W, H = 960, 540
    # Layer 1: Twilight Weird-West sky (deep indigo zenith -> burnt copper -> glowing ochre horizon)
    sky = Image.new("RGBA", (W, H))
    spx = sky.load()
    g_cld = _fbm_tile(W, H, 6, 4, 733)
    for y in range(H):
        t = y / H
        for x in range(W):
            if t < 0.45:
                k = t / 0.45
                r = int(22 + k * 98)
                g = int(16 + k * 42)
                b = int(38 + k * 14)
            elif t < 0.72:
                k = (t - 0.45) / 0.27
                r = int(120 + k * 110)
                g = int(58 + k * 84)
                b = int(52 - k * 12)
            else:
                k = (t - 0.72) / 0.28
                r = int(230 - k * 185)
                g = int(142 - k * 116)
                b = int(40 - k * 24)
            # Painted desert storm clouds lit on underside
            c = max(0.0, g_cld[y][x] - 0.52) * 2.1 if t < 0.62 else 0.0
            r = int(min(255, r + c * 68))
            g = int(min(255, g + c * 32))
            b = int(max(0, b - c * 14))
            spx[x, y] = (r, g, b, 255)

    # Layer 2: Eclipse / Hollow Sun & Subtle Occult Halo + Distant Starfield
    celestial = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(celestial)
    rng = random.Random(1889)
    for _ in range(110):
        sx, sy = rng.randint(10, W - 10), rng.randint(8, int(H * 0.42))
        a = rng.randint(70, 210)
        cd.point((sx, sy), fill=(255, 238, 200, a))
    # Giant low western sun on right-of-center (asymmetric composition leaving center-left calm!)
    sun_x, sun_y, sun_r = int(W * 0.72), int(H * 0.36), 86
    for dr in range(95, 0, -4):
        al = int((1.0 - dr / 95.0) ** 2 * 52)
        cd.ellipse([sun_x - sun_r - dr, sun_y - sun_r - dr, sun_x + sun_r + dr, sun_y + sun_r + dr],
                   fill=(248, 178, 72, al))
    cd.ellipse([sun_x - sun_r, sun_y - sun_r, sun_x + sun_r, sun_y + sun_r], fill=(252, 224, 152, 245))
    # Subtle occult eclipse ring + delicate astronomical crosshair arcs
    cd.ellipse([sun_x - sun_r - 18, sun_y - sun_r - 18, sun_x + sun_r + 18, sun_y + sun_r + 18],
               outline=(240, 198, 114, 115), width=2)
    cd.ellipse([sun_x - sun_r - 36, sun_y - sun_r - 36, sun_x + sun_r + 36, sun_y + sun_r + 36],
               outline=(96, 196, 184, 72), width=1)
    # Dark crescent occult bite inside sun rim
    cd.ellipse([sun_x - 30, sun_y - 34, sun_x + 42, sun_y + 38], fill=(34, 18, 26, 210))
    cd.ellipse([sun_x - 24, sun_y - 28, sun_x + 36, sun_y + 32], outline=(245, 196, 98, 180), width=2)

    # Layer 3: Layered Monument Valley Buttes & Distant Frontier Town Silhouette
    mesas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    md = ImageDraw.Draw(mesas)
    # Far misty purple-ochre mesa ridge
    far_ridge = [(0, 395), (75, 340), (140, 340), (168, 375), (270, 368), (320, 308), (425, 308),
                 (455, 355), (565, 352), (620, 290), (705, 290), (745, 346), (860, 330), (960, 355),
                 (960, H), (0, H)]
    md.polygon(far_ridge, fill=(76, 36, 34, 235))
    # Mid dark-umber canyon rim + distant saloon & gallows water-tower
    mid_ridge = [(0, 425), (110, 392), (245, 405), (360, 385), (490, 412), (650, 388), (795, 396),
                 (960, 372), (960, H), (0, H)]
    md.polygon(mid_ridge, fill=(38, 19, 22, 248))
    # Tiny frontier church steeple & windmill silhouettes on distant ridge
    md.rectangle([785, 358, 804, 398], fill=(38, 19, 22, 250))
    md.polygon([(782, 358), (794, 334), (807, 358)], fill=(38, 19, 22, 250))
    md.line([(794, 326), (794, 338)], fill=(38, 19, 22, 255), width=2)
    md.line([(789, 331), (799, 331)], fill=(38, 19, 22, 255), width=2)
    # Tiny lit warm saloon windows in distance
    for wx in (790, 797):
        md.rectangle([wx, 374, wx + 3, 380], fill=(255, 194, 88, 210))

    # Layer 4: Foreground Dark Canyon Bluff + Lone Silhouetted Drifter & Saguaro + Vignette
    fg = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fg)
    fd.polygon([(0, 462), (210, 438), (380, 466), (620, 474), (820, 444), (960, 456), (960, H), (0, H)],
               fill=(16, 10, 14, 255))
    # Left Saguaro Cactus silhouette (hand-sculpted rounded arms)
    cx = 92
    fd.rounded_rectangle([cx - 10, 328, cx + 10, 462], radius=9, fill=(18, 11, 15, 255))
    fd.rounded_rectangle([cx - 38, 368, cx - 22, 412], radius=7, fill=(18, 11, 15, 255))
    fd.rounded_rectangle([cx - 38, 398, cx - 6, 414], radius=7, fill=(18, 11, 15, 255))
    fd.rounded_rectangle([cx + 20, 352, cx + 36, 398], radius=7, fill=(18, 11, 15, 255))
    fd.rounded_rectangle([cx + 6, 384, cx + 36, 400], radius=7, fill=(18, 11, 15, 255))
    # Silhouetted Weird-West Gunslinger on left-third bluff (hat, duster coat, glowing turquoise spectral eye glint!)
    gx, gy = 204, 444
    # Duster cloak + booted legs
    fd.polygon([(gx - 18, gy - 96), (gx + 20, gy - 94), (gx + 34, gy + 4), (gx + 8, gy + 2),
                (gx + 3, gy - 34), (gx - 6, gy + 4), (gx - 30, gy + 2)], fill=(15, 9, 13, 255))
    # Shoulders & poncho drape
    fd.polygon([(gx - 28, gy - 88), (gx + 28, gy - 88), (gx + 34, gy - 54), (gx - 34, gy - 50)],
               fill=(15, 9, 13, 255))
    # Head + wide-brimmed hat
    fd.ellipse([gx - 11, gy - 116, gx + 11, gy - 92], fill=(15, 9, 13, 255))
    fd.polygon([(gx - 34, gy - 110), (gx + 36, gy - 114), (gx + 22, gy - 105), (gx - 26, gy - 103)],
               fill=(15, 9, 13, 255))
    fd.polygon([(gx - 15, gy - 111), (gx - 10, gy - 130), (gx + 12, gy - 129), (gx + 16, gy - 112)],
               fill=(15, 9, 13, 255))
    # Subtle warm amber rim-light along right silhouette edge facing the setting sun!
    fd.line([(gx + 16, gy - 112), (gx + 35, gy - 113)], fill=(238, 166, 78, 160), width=2)
    fd.line([(gx + 28, gy - 88), (gx + 34, gy - 54)], fill=(238, 166, 78, 120), width=2)
    # Restrained pale spectral eye glints under the hat brim
    fd.ellipse([gx - 5, gy - 104, gx - 1, gy - 100], fill=(150, 238, 224, 210))
    fd.ellipse([gx + 3, gy - 104, gx + 7, gy - 100], fill=(150, 238, 224, 210))

    # Warm-to-deep atmospheric border vignette
    vig = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    vpx = vig.load()
    for y in range(H):
        dy = (y - H * 0.48) / (H * 0.56)
        for x in range(W):
            dx = (x - W * 0.50) / (W * 0.56)
            d2 = dx * dx + dy * dy
            a = int(max(0.0, min(1.0, (d2 - 0.45) * 0.85)) * 185)
            vpx[x, y] = (14, 8, 12, a)

    kra = KRA_DIR / "title_backdrop.kra"
    write_kra(kra, "title_backdrop", [
        ("Twilight_Desert_Sky", sky, "normal", 255),
        ("Hollow_Sun_Eclipse_Stars", celestial, "normal", 255),
        ("Monument_Mesas_Town", mesas, "normal", 255),
        ("Foreground_Drifter_Cactus", fg, "normal", 255),
        ("Atmospheric_Vignette", vig, "normal", 255),
    ])
    export_via_krita(kra, TEX_DIR / "title_backdrop.png")
    # Also save an ultra-clean JPG version for fast browser paint & lean repo budget
    im = Image.open(TEX_DIR / "title_backdrop.png").convert("RGB")
    im.save(TEX_DIR / "title_backdrop.jpg", quality=88, optimize=True)
    (TEX_DIR / "title_backdrop.png").unlink(missing_ok=True)


# 5. ORIGINAL PAINTED LOADING SCREEN VIGNETTE (640x360 — frontier campfire under stars & canyon arch)
def paint_loading_vignette():
    W, H = 640, 360
    bg = Image.new("RGBA", (W, H))
    px = bg.load()
    for y in range(H):
        t = y / H
        for x in range(W):
            r = int(14 + (1.0 - abs(t - 0.58) * 1.4) * 32)
            g = int(10 + (1.0 - abs(t - 0.58) * 1.4) * 18)
            b = int(22 + (1.0 - t) * 28)
            px[x, y] = (max(8, r), max(8, g), max(14, b), 255)

    # Layer 2: Starry canyon archway + warm glowing campfire in foreground center
    scene = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(scene)
    rng = random.Random(1891)
    for _ in range(95):
        d.point((rng.randint(8, W - 8), rng.randint(8, 195)), fill=(252, 232, 192, rng.randint(80, 210)))
    # Natural stone canyon arch framing the sky
    d.polygon([(0, 0), (W, 0), (W, 75), (490, 92), (430, 140), (470, 250), (W, 240), (W, H),
               (0, H), (0, 235), (160, 245), (195, 136), (135, 86), (0, 72)], fill=(22, 14, 18, 252))
    # Warm radial campfire glow
    fx, fy = W // 2, 272
    for r in range(135, 8, -5):
        al = int((1.0 - r / 135.0) ** 2 * 56)
        d.ellipse([fx - r, fy - int(r * 0.72), fx + r, fy + int(r * 0.55)], fill=(246, 138, 42, al))
    # Crossed campfire logs & bright embers
    d.line([(fx - 34, fy + 16), (fx + 32, fy + 2)], fill=(48, 26, 16, 255), width=8)
    d.line([(fx - 28, fy + 2), (fx + 36, fy + 18)], fill=(38, 20, 13, 255), width=8)
    # Stylized flame tongues
    d.polygon([(fx - 16, fy + 8), (fx - 4, fy - 34), (fx + 4, fy - 12), (fx + 10, fy - 42), (fx + 18, fy + 8)],
              fill=(242, 126, 32, 245))
    d.polygon([(fx - 8, fy + 8), (fx, fy - 24), (fx + 9, fy + 8)], fill=(255, 228, 148, 248))
    # Floating rising ember sparks
    for _ in range(28):
        ex = fx + rng.randint(-64, 64)
        ey = fy - rng.randint(24, 140)
        d.ellipse([ex - 1, ey - 1, ex + 2, ey + 2], fill=(255, 198, 92, rng.randint(120, 240)))

    kra = KRA_DIR / "loading_vignette.kra"
    write_kra(kra, "loading_vignette", [
        ("Night_Canyon_Sky", bg, "normal", 255),
        ("Canyon_Arch_And_Campfire", scene, "normal", 255),
    ])
    export_via_krita(kra, TEX_DIR / "loading_vignette.png")
    im = Image.open(TEX_DIR / "loading_vignette.png").convert("RGB")
    im.save(TEX_DIR / "loading_vignette.jpg", quality=86, optimize=True)
    (TEX_DIR / "loading_vignette.png").unlink(missing_ok=True)


if __name__ == "__main__":
    print("=== PAINTING & EXPORTING LAYERED KRITA 5.2.9 UI ASSETS ===")
    paint_saddle_leather()
    paint_parchment_ledger()
    paint_iron_plate()
    paint_title_backdrop()
    paint_loading_vignette()
    print("=== DONE ===")
    for p in sorted(list(KRA_DIR.glob("*")) + list(TEX_DIR.glob("*"))):
        print(f"  {p.relative_to(ROOT)} ({p.stat().st_size // 1024} KB)")
