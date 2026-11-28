#!/usr/bin/env python3
"""Package curated Survivalism 2D trees, foliage, rocks, axe, campfire, extra horrors,
DMX SFX, plus palette-coherent retro 2D pixel sprites, inventory icons, and varied flats
into /opt/cowboy-work/ww_assets/ for inclusion in weird_west.pk3."""

import io
import math
import random
import shutil
import struct
import subprocess
import zlib
from pathlib import Path
from PIL import Image, ImageDraw

SURV = Path("/opt/cowboy-work/research/survivalism/src")
OUT = Path("/opt/cowboy-work/ww_assets")


def write_png_with_grab(img: Image.Image, path: Path, off_x: int | None = None, off_y: int | None = None):
    """Save RGBA PNG with GZDoom grAb offset chunk so 2D sprites anchor cleanly on the floor."""
    if off_x is None:
        off_x = img.width // 2
    if off_y is None:
        off_y = img.height
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    raw = buf.getvalue()
    # Insert grAb chunk right after IHDR (byte 33)
    grab_data = struct.pack(">ii", off_x, off_y)
    crc = zlib.crc32(b"grAb" + grab_data) & 0xFFFFFFFF
    grab_chunk = struct.pack(">I", 8) + b"grAb" + grab_data + struct.pack(">I", crc)
    out = raw[:33] + grab_chunk + raw[33:]
    path.write_bytes(out)


def convert_to_dmx(src: Path, dst: Path):
    """Convert any audio (.ogg/.wav/raw) to 11025 Hz 8-bit unsigned PCM Doom DMX .lmp for WASM compatibility."""
    tmp_raw = dst.with_suffix(".u8")
    res = subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src),
         "-ac", "1", "-ar", "11025", "-f", "u8", str(tmp_raw)],
        capture_output=True
    )
    if res.returncode != 0 or not tmp_raw.exists():
        # Check if src is ALREADY native DMX!
        raw = src.read_bytes()
        if len(raw) > 8 and raw[:2] == b"\x03\x00":
            dst.write_bytes(raw)
            return True
        return False
    pcm = tmp_raw.read_bytes()
    tmp_raw.unlink(missing_ok=True)
    # Trim very long sounds to max 2.5s to keep PK3 tiny
    pcm = pcm[:27562]
    # DMX format: uint16(3), uint16(rate=11025), uint32(len + 32), 16 pad bytes (0x80), pcm, 16 pad bytes
    header = struct.pack("<HHI", 3, 11025, len(pcm) + 32)
    dst.write_bytes(header + b"\x80" * 16 + pcm + b"\x80" * 16)
    return True


def synth_dmx_tone(dst: Path, samples_fn, duration=0.18, rate=11025):
    n = int(duration * rate)
    pcm = bytearray(n)
    for i in range(n):
        t = i / rate
        v = samples_fn(t, duration)
        pcm[i] = max(0, min(255, int(128 + v * 115)))
    header = struct.pack("<HHI", 3, rate, len(pcm) + 32)
    dst.write_bytes(header + b"\x80" * 16 + bytes(pcm) + b"\x80" * 16)


def make_falling_tree_frames(src_img: Image.Image, prefix: str, sp_dir: Path):
    """Generate 6 crisp progressive chop/falling animation frames (A=standing, B=notched,
    C=leaning 22deg, D=falling 50deg, E=crashing 82deg, F=cut stump) from a standing tree sprite."""
    im = src_img.convert("RGBA")
    w, h = im.size
    # Frame A: intact standing tree
    write_png_with_grab(im, sp_dir / f"{prefix}A0.png", w // 2, h)

    # Frame B: notched trunk near base + slight shudder
    notched = im.copy()
    d = ImageDraw.Draw(notched)
    cy = int(h * 0.84)
    cx = w // 2
    d.polygon([(cx - 10, cy - 6), (cx + 2, cy), (cx - 10, cy + 5)], fill=(0, 0, 0, 0))
    d.line([(cx - 9, cy - 5), (cx + 1, cy)], fill=(215, 175, 115, 255), width=2)
    write_png_with_grab(notched, sp_dir / f"{prefix}B0.png", w // 2, h)

    # Frames C, D, E: visible tilting/falling around trunk base pivot!
    cw = max(w, h) + 24
    ch = max(w, h) + 24
    for frame_ch, ang in [("C", -22), ("D", -52), ("E", -84)]:
        canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        # Place tree so its bottom-center sits at (cw//2, ch - 12)
        base_x, base_y = cw // 2, ch - 14
        tmp = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        tmp.alpha_composite(notched, (base_x - w // 2, base_y - h))
        rot = tmp.rotate(ang, resample=Image.NEAREST, center=(base_x, base_y))
        canvas.alpha_composite(rot)
        # Keep small cut stump at base!
        sd = ImageDraw.Draw(canvas)
        sd.rectangle([base_x - 8, base_y - 10, base_x + 8, base_y], fill=(92, 62, 36, 255))
        sd.ellipse([base_x - 8, base_y - 13, base_x + 8, base_y - 7], fill=(212, 172, 112, 255), outline=(74, 48, 26, 255))
        write_png_with_grab(canvas, sp_dir / f"{prefix}{frame_ch}0.png", base_x, base_y)

    # Frame F: clean cut persistent stump
    stump = Image.new("RGBA", (36, 26), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stump)
    sd.polygon([(6, 24), (10, 8), (26, 8), (30, 24)], fill=(86, 56, 32, 255), outline=(42, 26, 14, 255))
    sd.line([(13, 10), (11, 23)], fill=(62, 38, 20, 255))
    sd.line([(20, 10), (21, 23)], fill=(110, 74, 44, 255))
    sd.line([(24, 10), (27, 23)], fill=(58, 36, 18, 255))
    sd.ellipse([9, 4, 27, 12], fill=(214, 174, 114, 255), outline=(72, 46, 24, 255))
    sd.ellipse([13, 6, 23, 10], outline=(168, 126, 72, 255))
    write_png_with_grab(stump, sp_dir / f"{prefix}F0.png", 18, 25)


def make_pickaxe_frames(axe_dir: Path, sp_dir: Path):
    """Create matching 11-frame retro pixel-art first-person Pickaxe (PKXGA0..K0 + PKXPA0)
    by re-forging Survivalism's AXEG blade head into a curved forged-steel mining pickhead."""
    for p in sorted(axe_dir.glob("AXEG*.png")):
        im = Image.open(p).convert("RGBA")
        # Read existing grAb chunk if present!
        raw = p.read_bytes()
        ox, oy = 0, 0
        pos = 8
        while pos + 8 <= len(raw):
            clen = struct.unpack_from(">I", raw, pos)[0]
            ctype = raw[pos + 4:pos + 8]
            if ctype == b"grAb" and clen == 8:
                ox, oy = struct.unpack_from(">ii", raw, pos + 8)
                break
            pos += 12 + clen
        # Find metallic grey pixels (axe head) vs brown/skin pixels (handle & hand)
        px = im.load()
        w, h = im.size
        metal_pts = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a > 128 and abs(r - g) < 20 and abs(g - b) < 22 and 45 < (r + g + b) // 3 < 220:
                    metal_pts.append((x, y))
        out_im = im.copy()
        opx = out_im.load()
        if metal_pts:
            # Clear wide flat axe blade and forge a pointed twin-prong mining pickhead!
            cx = sum(x for x, _ in metal_pts) // len(metal_pts)
            cy = sum(y for _, y in metal_pts) // len(metal_pts)
            xs = [x for x, _ in metal_pts]
            ys = [y for _, y in metal_pts]
            span = min(max(36, max(xs) - min(xs)), 58)
            for x, y in metal_pts:
                opx[x, y] = (0, 0, 0, 0)
            d = ImageDraw.Draw(out_im)
            # Slender, realistically-proportioned forged-iron mining pickaxe head (3-tone shaded!)
            hw = int(span * 0.78)
            outer_pts = [
                (cx - hw, cy + int(span * 0.24)),
                (cx - int(hw * 0.50), cy - int(span * 0.08)),
                (cx, cy - int(span * 0.14)),
                (cx + int(hw * 0.50), cy - int(span * 0.06)),
                (cx + hw, cy + int(span * 0.20)),
                (cx + int(hw * 0.48), cy + int(span * 0.06)),
                (cx, cy + int(span * 0.08)),
                (cx - int(hw * 0.48), cy + int(span * 0.08)),
            ]
            d.polygon(outer_pts, fill=(84, 88, 96, 255), outline=(28, 30, 34, 255))
            mid_pts = [
                (cx - int(hw * 0.84), cy + int(span * 0.17)),
                (cx - int(hw * 0.46), cy - int(span * 0.06)),
                (cx, cy - int(span * 0.12)),
                (cx + int(hw * 0.46), cy - int(span * 0.04)),
                (cx + int(hw * 0.84), cy + int(span * 0.14)),
                (cx + int(hw * 0.44), cy + 1),
                (cx, cy - 1),
                (cx - int(hw * 0.44), cy + 1),
            ]
            d.polygon(mid_pts, fill=(138, 144, 152, 255))
            d.line([outer_pts[0], outer_pts[1], outer_pts[2], outer_pts[3], outer_pts[4]], fill=(208, 214, 222, 255), width=2)
            # Riveted iron collar socket & hickory handle cap
            d.rectangle([cx - 6, cy - 8, cx + 6, cy + 8], fill=(64, 68, 74, 255), outline=(24, 26, 30, 255))
            d.rectangle([cx - 3, cy - 11, cx + 3, cy - 6], fill=(128, 84, 44, 255), outline=(44, 28, 14, 255))
            for gx in range(cx - hw + 3, cx + hw - 3, 2):
                for gy in range(cy - 12, cy + 16, 2):
                    if 0 <= gx < w and 0 <= gy < h and opx[gx, gy][3] > 200:
                        pr, pg, pb, pa = opx[gx, gy]
                        if abs(pr - pg) < 16 and pr > 45:
                            delta = -16 if ((gx * 7 + gy * 13) % 3 == 0) else 12
                            opx[gx, gy] = (max(20, min(235, pr + delta)), max(20, min(235, pg + delta)), max(20, min(235, pb + delta)), pa)
        dst = sp_dir / p.name.replace("AXEG", "PKXG")
        write_png_with_grab(out_im, dst, ox, oy)

    # Pickup icon PKXPA0
    pkp = Image.new("RGBA", (36, 44), (0, 0, 0, 0))
    d = ImageDraw.Draw(pkp)
    d.line([(18, 42), (18, 10)], fill=(122, 78, 42, 255), width=4)
    d.line([(17, 42), (17, 10)], fill=(158, 106, 60, 255), width=1)
    d.polygon([(3, 18), (11, 9), (18, 7), (25, 9), (33, 18), (24, 14), (18, 14), (12, 14)],
              fill=(150, 162, 178, 255), outline=(42, 46, 54, 255))
    d.line([(4, 17), (12, 10), (18, 8), (24, 10), (32, 17)], fill=(224, 232, 240, 255), width=1)
    write_png_with_grab(pkp, sp_dir / "PKXPA0.png", 18, 43)


def make_ore_vein_stages(sp_dir: Path):
    """Create 3-stage Pickaxe-minable Iron (IRRK/IRR2/IRR3), Silver (SCRK A/B/C), and Coal (COVK A/B/C) ore rocks."""
    # Iron vein stages from Survivalism's IRRKA0.png
    ir_src = Image.open(SURV / "sprites/vegetation/minerocks/IRRKA0.png").convert("RGBA")
    w, h = ir_src.size
    write_png_with_grab(ir_src, sp_dir / "WWIRA0.png", w // 2, h)
    # Stage B (partially mined — top chipped off, metallic streaks)
    ir_b = ir_src.copy()
    d = ImageDraw.Draw(ir_b)
    d.rectangle([0, 0, w, int(h * 0.34)], fill=(0, 0, 0, 0))
    d.polygon([(int(w * 0.2), int(h * 0.38)), (int(w * 0.5), int(h * 0.28)), (int(w * 0.8), int(h * 0.42))],
              fill=(176, 98, 52, 255), outline=(64, 34, 22, 255))
    write_png_with_grab(ir_b, sp_dir / "WWIRB0.png", w // 2, h)
    # Stage C (depleted rubble mound)
    ir_c = Image.new("RGBA", (44, 22), (0, 0, 0, 0))
    d = ImageDraw.Draw(ir_c)
    d.polygon([(4, 20), (12, 10), (24, 8), (36, 12), (41, 20)], fill=(78, 66, 60, 255), outline=(34, 28, 24, 255))
    d.polygon([(14, 18), (20, 11), (28, 14), (32, 19)], fill=(102, 86, 78, 255))
    write_png_with_grab(ir_c, sp_dir / "WWIRC0.png", 22, 21)

    # Silver/Quartz vein straight from Survivalism's SCRKA0/B0/C0!
    for ch in ("A", "B", "C"):
        sc = Image.open(SURV / f"sprites/vegetation/minerocks/SCRK{ch}0.png").convert("RGBA")
        # Give subtle gleaming silver-cyan sheen on top crystals
        px = sc.load()
        for y in range(sc.height):
            for x in range(sc.width):
                r, g, b, a = px[x, y]
                if a > 128 and r > 120:
                    px[x, y] = (min(255, r + 14), min(255, g + 22), min(255, b + 36), a)
        write_png_with_grab(sc, sp_dir / f"WWSV{ch}0.png", sc.width // 2, sc.height)

    # Coal vein (dark obsidian-black rock seam with glossy anthracite highlights)
    for ch, sc_src in [("A", "SCRKA0.png"), ("B", "SCRKB0.png"), ("C", "SCRKC0.png")]:
        src = Image.open(SURV / f"sprites/vegetation/minerocks/{sc_src}").convert("RGBA")
        px = src.load()
        for y in range(src.height):
            for x in range(src.width):
                r, g, b, a = px[x, y]
                if a > 128:
                    lum = (r + g + b) // 3
                    c = max(14, min(115, int(lum * 0.42)))
                    px[x, y] = (c, c, min(130, c + 8), a)
        write_png_with_grab(src, sp_dir / f"WWCL{ch}0.png", src.width // 2, src.height)


def make_retro_props(sp_dir: Path):
    """Create crisp Doom/Blood-style retro 2D pixel sprites for Workbench, Anvil, Stash Chest,
    Tombstones (3 variants), Oil Lantern, Mine Cart, Bedroll, Barricade, Bone Pile, Signpost, Trail Gate."""

    # 1. Three distinct weathered stone Tombstones (WWTMA0, WWTMB0, WWTMC0)
    # Variant A: Classic Arched Slate Tombstone
    im = Image.new("RGBA", (36, 52), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([5, 6, 31, 48], radius=12, fill=(104, 108, 114, 255), outline=(38, 40, 44, 255))
    d.rectangle([3, 44, 33, 50], fill=(78, 82, 86, 255), outline=(32, 34, 38, 255))
    d.line([(12, 16), (24, 16)], fill=(62, 66, 70, 255), width=2)
    d.line([(18, 12), (18, 26)], fill=(62, 66, 70, 255), width=2)
    d.line([(10, 32), (26, 32)], fill=(74, 78, 82, 255))
    d.line([(12, 37), (24, 37)], fill=(74, 78, 82, 255))
    # Moss patches
    for mx, my in [(7, 42), (9, 43), (26, 41), (10, 12)]:
        d.rectangle([mx, my, mx + 3, my + 2], fill=(64, 92, 54, 255))
    write_png_with_grab(im, sp_dir / "WWTMA0.png", 18, 50)

    # Variant B: Cracked Gothic Obelisk Headstone
    im = Image.new("RGBA", (38, 58), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(19, 3), (30, 16), (30, 52), (8, 52), (8, 16)], fill=(122, 118, 112, 255), outline=(42, 40, 38, 255))
    d.rectangle([4, 50, 34, 56], fill=(86, 84, 80, 255), outline=(34, 32, 30, 255))
    d.line([(19, 10), (19, 28)], fill=(58, 56, 52, 255), width=2)
    d.line([(13, 17), (25, 17)], fill=(58, 56, 52, 255), width=2)
    d.line([(28, 22), (22, 31), (25, 38)], fill=(46, 44, 42, 255))
    write_png_with_grab(im, sp_dir / "WWTMB0.png", 19, 56)

    # Variant C: Tilted Weathered Cemetery Slab with Carved Skull
    im = Image.new("RGBA", (42, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(9, 8), (33, 12), (31, 45), (7, 43)], fill=(92, 96, 102, 255), outline=(36, 38, 42, 255))
    d.ellipse([16, 17, 25, 25], fill=(136, 138, 140, 255), outline=(46, 48, 52, 255))
    d.rectangle([18, 20, 19, 21], fill=(32, 32, 36, 255))
    d.rectangle([22, 20, 23, 21], fill=(32, 32, 36, 255))
    d.line([(12, 30), (27, 32)], fill=(56, 58, 62, 255))
    d.line([(12, 35), (25, 37)], fill=(56, 58, 62, 255))
    write_png_with_grab(im, sp_dir / "WWTMC0.png", 21, 46)

    # 2. Frontier Crafting Workbench (WWWBA0) — heavy timber table with vise, saw, hammer, oil lamp!
    im = Image.new("RGBA", (68, 50), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # Four sturdy legs + lower tool shelf
    d.rectangle([6, 24, 13, 48], fill=(92, 58, 32, 255), outline=(42, 26, 14, 255))
    d.rectangle([55, 24, 62, 48], fill=(92, 58, 32, 255), outline=(42, 26, 14, 255))
    d.rectangle([12, 37, 56, 42], fill=(78, 48, 26, 255), outline=(40, 24, 12, 255))
    # Thick plank tabletop
    d.rectangle([2, 18, 66, 26], fill=(144, 96, 52, 255), outline=(48, 30, 16, 255))
    d.line([(3, 21), (65, 21)], fill=(176, 122, 68, 255))
    # Iron vise clamped on left side
    d.rectangle([5, 11, 15, 20], fill=(88, 96, 106, 255), outline=(32, 36, 42, 255))
    d.line([(3, 15), (17, 15)], fill=(168, 178, 190, 255), width=2)
    # Tool rack pegboard rising behind bench with saw & wrench
    d.rectangle([16, 4, 52, 18], fill=(104, 68, 38, 255), outline=(44, 28, 14, 255))
    d.polygon([(20, 8), (38, 8), (38, 14), (20, 12)], fill=(176, 184, 194, 255), outline=(56, 60, 68, 255))
    d.rectangle([18, 7, 22, 14], fill=(148, 84, 38, 255))
    # Hammer & blueprint scroll on tabletop
    d.rectangle([28, 15, 44, 19], fill=(232, 216, 172, 255), outline=(128, 102, 62, 255))
    # Warm glowing brass lantern on right end of workbench
    d.rectangle([52, 8, 60, 18], fill=(246, 196, 78, 255), outline=(112, 76, 24, 255))
    d.rectangle([54, 10, 58, 16], fill=(255, 242, 168, 255))
    d.rectangle([51, 6, 61, 9], fill=(96, 74, 42, 255))
    write_png_with_grab(im, sp_dir / "WWWBA0.png", 34, 49)

    # 3. Blacksmith Iron Anvil on Oak Block (WWANA0)
    im = Image.new("RGBA", (48, 44), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([11, 24, 37, 43], fill=(108, 68, 38, 255), outline=(46, 28, 14, 255))
    d.line([(16, 25), (16, 42)], fill=(78, 48, 24, 255))
    d.line([(31, 25), (31, 42)], fill=(78, 48, 24, 255))
    # Iron anvil body & horn
    d.polygon([(4, 14), (16, 10), (42, 10), (44, 16), (34, 18), (36, 24), (12, 24), (14, 18)],
              fill=(82, 90, 102, 255), outline=(28, 32, 38, 255))
    d.line([(10, 12), (41, 12)], fill=(176, 188, 204, 255), width=2)
    write_png_with_grab(im, sp_dir / "WWANA0.png", 24, 43)

    # 4. Iron-Bound Safe-Zone Stash Chest (WWCHA0 closed, WWCHB0 open)
    for ch, is_open in [("A", False), ("B", True)]:
        im = Image.new("RGBA", (50, 38), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        # Chest base
        d.rectangle([5, 16, 45, 36], fill=(116, 72, 36, 255), outline=(42, 26, 12, 255))
        if not is_open:
            d.rounded_rectangle([4, 8, 46, 18], radius=4, fill=(138, 88, 44, 255), outline=(42, 26, 12, 255))
        else:
            d.rectangle([5, 4, 45, 14], fill=(64, 38, 18, 255), outline=(42, 26, 12, 255))
            # Gold glint inside open chest
            d.ellipse([14, 11, 36, 18], fill=(242, 198, 66, 255))
        # Twin vertical iron bands + brass padlock
        for bx in (11, 36):
            d.rectangle([bx, 9 if not is_open else 15, bx + 4, 36], fill=(76, 82, 90, 255), outline=(30, 34, 38, 255))
        d.rectangle([21, 15, 29, 23], fill=(224, 178, 62, 255), outline=(92, 64, 18, 255))
        write_png_with_grab(im, sp_dir / f"WWCH{ch}0.png", 25, 37)

    # 5. Flickering Brass Oil Lantern (WWLNA0, WWLNB0)
    for ch, glow in [("A", (255, 224, 96, 255)), ("B", (255, 176, 56, 255))]:
        im = Image.new("RGBA", (24, 36), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.arc([7, 2, 17, 12], 180, 360, fill=(142, 112, 52, 255), width=2)
        d.rectangle([6, 9, 18, 13], fill=(138, 102, 42, 255), outline=(56, 40, 16, 255))
        d.rectangle([7, 13, 17, 28], fill=glow, outline=(124, 86, 32, 255))
        d.ellipse([9, 16, 15, 24], fill=(255, 252, 210, 255))
        d.rectangle([5, 28, 19, 34], fill=(116, 84, 36, 255), outline=(48, 34, 14, 255))
        write_png_with_grab(im, sp_dir / f"WWLN{ch}0.png", 12, 35)

    # 6. Iron Mine Ore Cart (WWMCA0)
    im = Image.new("RGBA", (62, 44), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # Mound of iron & coal ore sticking out top
    d.polygon([(12, 14), (22, 5), (34, 4), (46, 8), (52, 15)], fill=(72, 68, 72, 255), outline=(30, 28, 30, 255))
    d.polygon([(24, 12), (30, 7), (38, 11)], fill=(184, 102, 54, 255))
    d.polygon([(38, 13), (44, 9), (48, 13)], fill=(188, 214, 236, 255))
    # Trapezoid riveted steel hopper
    d.polygon([(6, 14), (56, 14), (50, 34), (12, 34)], fill=(86, 92, 100, 255), outline=(32, 34, 38, 255))
    d.line([(10, 22), (52, 22)], fill=(54, 58, 64, 255), width=2)
    # Iron wheels
    for wx in (18, 44):
        d.ellipse([wx - 7, 30, wx + 7, 43], fill=(56, 58, 62, 255), outline=(24, 24, 28, 255))
        d.ellipse([wx - 3, 34, wx + 3, 39], fill=(132, 138, 146, 255))
    write_png_with_grab(im, sp_dir / "WWMCA0.png", 31, 43)

    # 7. Canvas Frontier Bedroll (WWBDA0)
    im = Image.new("RGBA", (54, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(4, 21), (10, 10), (48, 10), (52, 21)], fill=(166, 146, 108, 255), outline=(72, 58, 38, 255))
    d.rounded_rectangle([6, 6, 20, 17], radius=4, fill=(142, 52, 42, 255), outline=(64, 22, 18, 255))
    d.line([(22, 13), (47, 13)], fill=(128, 108, 76, 255))
    write_png_with_grab(im, sp_dir / "WWBDA0.png", 27, 23)

    # 8. Spiked Timber Barricade (WWBRA0)
    im = Image.new("RGBA", (68, 52), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for x in (10, 22, 34, 46, 58):
        d.polygon([(x - 4, 50), (x - 4, 14), (x, 4), (x + 4, 14), (x + 4, 50)],
                  fill=(116, 78, 42, 255), outline=(46, 30, 14, 255))
    d.rectangle([4, 22, 64, 29], fill=(92, 60, 32, 255), outline=(38, 24, 12, 255))
    d.rectangle([4, 38, 64, 45], fill=(92, 60, 32, 255), outline=(38, 24, 12, 255))
    write_png_with_grab(im, sp_dir / "WWBRA0.png", 34, 51)

    # 9. Bleached Skulls & Bone Pile (WWBNA0)
    im = Image.new("RGBA", (42, 26), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.line([(6, 22), (34, 14)], fill=(214, 204, 182, 255), width=3)
    d.line([(10, 14), (36, 22)], fill=(198, 188, 166, 255), width=3)
    d.ellipse([15, 6, 28, 19], fill=(228, 218, 194, 255), outline=(92, 84, 70, 255))
    d.rectangle([18, 11, 20, 14], fill=(42, 38, 34, 255))
    d.rectangle([23, 11, 25, 14], fill=(42, 38, 34, 255))
    write_png_with_grab(im, sp_dir / "WWBNA0.png", 21, 25)

    # 10. Directional Wooden Trail Signpost (WWSGA0 — readable directions ONLY, zero teleport!)
    im = Image.new("RGBA", (54, 68), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([24, 12, 30, 66], fill=(108, 72, 38, 255), outline=(44, 28, 14, 255))
    # Right-pointing plank
    d.polygon([(14, 16), (44, 16), (51, 22), (44, 28), (14, 28)], fill=(158, 112, 62, 255), outline=(54, 36, 18, 255))
    # Left-pointing plank
    d.polygon([(40, 31), (10, 31), (3, 37), (10, 43), (40, 43)], fill=(142, 98, 52, 255), outline=(54, 36, 18, 255))
    d.line([(18, 22), (42, 22)], fill=(58, 38, 18, 255), width=2)
    d.line([(12, 37), (36, 37)], fill=(58, 38, 18, 255), width=2)
    write_png_with_grab(im, sp_dir / "WWSGA0.png", 27, 67)

    # 11. Frontier Trail Boundary Arch Post (WWGAA0) for MF01..MF05 physical return trail
    im = Image.new("RGBA", (64, 76), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([6, 10, 14, 75], fill=(104, 68, 36, 255), outline=(42, 26, 12, 255))
    d.rectangle([50, 10, 58, 75], fill=(104, 68, 36, 255), outline=(42, 26, 12, 255))
    d.rectangle([4, 6, 60, 18], fill=(138, 92, 46, 255), outline=(44, 28, 14, 255))
    # Hanging lantern under arch
    d.line([(32, 18), (32, 26)], fill=(60, 60, 64, 255), width=2)
    d.rectangle([28, 26, 36, 36], fill=(255, 212, 86, 255), outline=(104, 72, 24, 255))
    write_png_with_grab(im, sp_dir / "WWGAA0.png", 32, 75)

    # 12. Pickable world loot items (Timber Log, Iron Ore, Silver Ore, Coal, Desert Herb, Cursed Bone, Snake Oil)
    # Log from Survivalism LOGITEM
    log_p = SURV / "sprites/LOGITEM"
    if log_p.exists():
        lim = Image.open(log_p).convert("RGBA").resize((24, 22), Image.NEAREST)
        write_png_with_grab(lim, sp_dir / "WWLOA0.png", 12, 22)
    # Iron Ore from Survivalism IRONA0
    ir_p = SURV / "sprites/IRONA0.png"
    if ir_p.exists():
        iim = Image.open(ir_p).convert("RGBA").resize((24, 20), Image.NEAREST)
        write_png_with_grab(iim, sp_dir / "WWIOA0.png", 12, 20)
    # Coal from Survivalism COALA0
    cl_p = SURV / "sprites/COALA0.png"
    if cl_p.exists():
        cim = Image.open(cl_p).convert("RGBA").resize((24, 20), Image.NEAREST)
        write_png_with_grab(cim, sp_dir / "WWCOA0.png", 12, 20)
    # Silver Ore Nugget
    sim = Image.new("RGBA", (24, 20), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sim)
    sd.polygon([(4, 16), (8, 6), (16, 4), (21, 10), (18, 18), (8, 18)], fill=(198, 222, 244, 255), outline=(66, 82, 104, 255))
    sd.polygon([(9, 8), (15, 6), (17, 11), (11, 13)], fill=(242, 252, 255, 255))
    write_png_with_grab(sim, sp_dir / "WWSOA0.png", 12, 20)
    # Desert Sage Herb
    him = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    hd = ImageDraw.Draw(him)
    hd.line([(12, 22), (12, 6)], fill=(66, 128, 56, 255), width=2)
    for lx, ly in [(6, 14), (17, 13), (7, 9), (16, 8)]:
        hd.ellipse([lx - 3, ly - 2, lx + 3, ly + 2], fill=(92, 178, 76, 255), outline=(36, 78, 32, 255))
    hd.ellipse([9, 3, 15, 8], fill=(224, 168, 242, 255))
    write_png_with_grab(him, sp_dir / "WWHBA0.png", 12, 24)
    # Cursed Bone Relic
    bim = Image.new("RGBA", (24, 20), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bim)
    bd.line([(5, 15), (19, 6)], fill=(226, 214, 188, 255), width=4)
    bd.ellipse([2, 12, 8, 18], fill=(226, 214, 188, 255), outline=(88, 78, 62, 255))
    bd.ellipse([16, 3, 22, 9], fill=(226, 214, 188, 255), outline=(88, 78, 62, 255))
    bd.line([(9, 12), (15, 9)], fill=(156, 62, 214, 255), width=1)
    write_png_with_grab(bim, sp_dir / "WWBKA0.png", 12, 20)


def make_inventory_icons(gfx_dir: Path):
    """Generate crisp 32x32 retro pixel-art inventory icons (WWI_*.png) for all 24 inventory items."""
    def base(bg=(34, 26, 20, 255), rim=(96, 74, 48, 255)):
        im = Image.new("RGBA", (32, 32), bg)
        d = ImageDraw.Draw(im)
        d.rectangle([0, 0, 31, 31], outline=rim)
        return im, d

    icons = {}

    # 1. Peacekeeper Revolver
    im, d = base((38, 28, 22, 255), (180, 134, 62, 255))
    d.rectangle([6, 11, 26, 15], fill=(172, 180, 190, 255), outline=(44, 48, 54, 255))
    d.rectangle([10, 14, 18, 20], fill=(138, 146, 156, 255), outline=(44, 48, 54, 255))
    d.polygon([(7, 17), (13, 17), (11, 27), (5, 26)], fill=(136, 76, 36, 255), outline=(52, 28, 12, 255))
    icons["WWI_REV"] = im

    # 2. Woodcutter's Axe
    im, d = base()
    d.line([(9, 27), (22, 7)], fill=(142, 92, 46, 255), width=3)
    d.polygon([(16, 6), (26, 8), (27, 17), (18, 15)], fill=(176, 186, 198, 255), outline=(48, 54, 62, 255))
    d.line([(25, 9), (26, 16)], fill=(238, 244, 252, 255))
    icons["WWI_AXE"] = im

    # 3. Miner's Pickaxe
    im, d = base()
    d.line([(9, 27), (22, 10)], fill=(142, 92, 46, 255), width=3)
    d.polygon([(11, 7), (20, 6), (28, 15), (24, 17), (19, 11), (12, 11)], fill=(154, 168, 186, 255), outline=(42, 48, 56, 255))
    icons["WWI_PICK"] = im

    # 4. Lead .45 Cartridges
    im, d = base()
    for bx in (8, 15, 22):
        d.rectangle([bx, 12, bx + 4, 25], fill=(208, 164, 64, 255), outline=(84, 62, 20, 255))
        d.polygon([(bx, 12), (bx + 2, 7), (bx + 4, 12)], fill=(142, 146, 152, 255))
    icons["WWI_LEAD"] = im

    # 5. Silver Bullets
    im, d = base((24, 30, 42, 255), (120, 178, 224, 255))
    for bx in (8, 15, 22):
        d.rectangle([bx, 12, bx + 4, 25], fill=(196, 220, 244, 255), outline=(66, 88, 116, 255))
        d.polygon([(bx, 12), (bx + 2, 7), (bx + 4, 12)], fill=(244, 252, 255, 255))
    icons["WWI_SILV"] = im

    # 6. Consecrated Salt Rounds
    im, d = base((34, 24, 42, 255), (174, 112, 218, 255))
    for bx in (8, 15, 22):
        d.rectangle([bx, 12, bx + 4, 25], fill=(176, 122, 214, 255), outline=(66, 38, 88, 255))
        d.polygon([(bx, 12), (bx + 2, 7), (bx + 4, 12)], fill=(242, 224, 255, 255))
    icons["WWI_SALT"] = im

    # 7. Timber Log
    im, d = base()
    d.rectangle([5, 11, 24, 22], fill=(124, 78, 40, 255), outline=(48, 28, 14, 255))
    d.ellipse([20, 11, 27, 22], fill=(214, 174, 114, 255), outline=(68, 42, 20, 255))
    icons["WWI_WOOD"] = im

    # 8. Iron Ore
    im, d = base()
    d.polygon([(6, 22), (9, 10), (19, 7), (26, 14), (24, 24), (11, 25)], fill=(178, 92, 48, 255), outline=(58, 30, 16, 255))
    d.polygon([(11, 13), (18, 10), (21, 16)], fill=(224, 140, 76, 255))
    icons["WWI_IRON"] = im

    # 9. Silver Ore
    im, d = base()
    d.polygon([(6, 22), (10, 9), (19, 6), (26, 13), (23, 24), (11, 25)], fill=(178, 208, 236, 255), outline=(58, 76, 98, 255))
    d.polygon([(12, 11), (18, 9), (21, 15)], fill=(244, 252, 255, 255))
    icons["WWI_SORE"] = im

    # 10. Coal
    im, d = base()
    d.ellipse([6, 14, 18, 25], fill=(42, 44, 48, 255), outline=(18, 18, 22, 255))
    d.ellipse([13, 8, 26, 21], fill=(56, 58, 64, 255), outline=(22, 22, 26, 255))
    d.point([(18, 12), (19, 12), (18, 13)], fill=(138, 142, 152, 255))
    icons["WWI_COAL"] = im

    # 11. Desert Herb
    im, d = base()
    d.line([(16, 26), (16, 8)], fill=(76, 148, 62, 255), width=2)
    for lx, ly in [(10, 18), (21, 17), (11, 12), (20, 11)]:
        d.ellipse([lx - 3, ly - 2, lx + 3, ly + 2], fill=(104, 196, 84, 255))
    d.ellipse([13, 5, 19, 10], fill=(232, 174, 248, 255))
    icons["WWI_HERB"] = im

    # 12. Cursed Bone
    im, d = base((36, 22, 34, 255), (156, 78, 186, 255))
    d.line([(8, 23), (24, 9)], fill=(230, 220, 194, 255), width=4)
    d.ellipse([5, 20, 11, 26], fill=(230, 220, 194, 255))
    d.ellipse([21, 6, 27, 12], fill=(230, 220, 194, 255))
    icons["WWI_BONE"] = im

    # 13. Snake Oil Tonic
    im, d = base((22, 38, 24, 255), (88, 176, 92, 255))
    d.rectangle([13, 5, 19, 10], fill=(176, 124, 68, 255))
    d.rounded_rectangle([10, 10, 22, 27], radius=3, fill=(64, 172, 78, 255), outline=(28, 78, 34, 255))
    d.rectangle([12, 15, 20, 21], fill=(234, 218, 164, 255))
    icons["WWI_TONC"] = im

    # 14. Roast Turkey / Ration
    im, d = base()
    d.ellipse([6, 18, 26, 26], fill=(216, 216, 218, 255))
    d.ellipse([9, 11, 23, 22], fill=(184, 104, 42, 255), outline=(92, 48, 18, 255))
    icons["WWI_FOOD"] = im

    # 15. Campfire Kit
    im, d = base()
    d.line([(7, 25), (25, 20)], fill=(124, 74, 34, 255), width=4)
    d.line([(7, 20), (25, 25)], fill=(104, 60, 26, 255), width=4)
    d.polygon([(16, 5), (23, 19), (16, 22), (9, 19)], fill=(248, 134, 34, 255))
    d.polygon([(16, 10), (20, 19), (16, 21), (12, 19)], fill=(255, 232, 92, 255))
    icons["WWI_CAMP"] = im

    # 16. Workbench Kit
    im, d = base()
    d.rectangle([5, 13, 27, 18], fill=(154, 102, 54, 255), outline=(56, 36, 18, 255))
    d.rectangle([7, 18, 11, 27], fill=(108, 68, 34, 255))
    d.rectangle([21, 18, 25, 27], fill=(108, 68, 34, 255))
    d.rectangle([9, 7, 23, 12], fill=(172, 182, 194, 255))
    icons["WWI_WORK"] = im

    # 17. Stash Chest Kit
    im, d = base()
    d.rectangle([6, 10, 26, 25], fill=(134, 84, 42, 255), outline=(48, 28, 14, 255))
    d.rectangle([10, 10, 12, 25], fill=(82, 88, 96, 255))
    d.rectangle([20, 10, 22, 25], fill=(82, 88, 96, 255))
    d.rectangle([14, 15, 18, 19], fill=(238, 192, 62, 255))
    icons["WWI_CHST"] = im

    # 18. Barricade Kit
    im, d = base()
    for bx in (8, 15, 22):
        d.polygon([(bx, 26), (bx, 10), (bx + 2, 6), (bx + 4, 10), (bx + 4, 26)], fill=(132, 88, 46, 255))
    d.rectangle([5, 16, 27, 20], fill=(92, 58, 28, 255))
    icons["WWI_BARR"] = im

    # 19. Bedroll Kit
    im, d = base()
    d.rounded_rectangle([5, 13, 27, 24], radius=3, fill=(176, 152, 112, 255), outline=(76, 62, 42, 255))
    d.rounded_rectangle([6, 11, 14, 19], radius=2, fill=(156, 54, 44, 255))
    icons["WWI_BED"] = im

    # 20. Bounty Warrant / Quest Intel
    im, d = base((42, 34, 22, 255), (218, 178, 78, 255))
    d.rectangle([7, 5, 25, 27], fill=(228, 208, 164, 255), outline=(108, 84, 48, 255))
    d.line([(10, 10), (22, 10)], fill=(148, 38, 32, 255), width=2)
    d.line([(10, 15), (22, 15)], fill=(72, 56, 38, 255))
    d.line([(10, 19), (20, 19)], fill=(72, 56, 38, 255))
    d.ellipse([17, 21, 22, 25], fill=(176, 38, 32, 255))
    icons["WWI_WRNT"] = im

    # 21. Occult Rift Relic
    im, d = base((18, 26, 46, 255), (86, 168, 255, 255))
    d.polygon([(16, 4), (24, 16), (16, 28), (8, 16)], fill=(66, 174, 255, 255), outline=(198, 238, 255, 255))
    d.polygon([(16, 9), (20, 16), (16, 23), (12, 16)], fill=(214, 246, 255, 255))
    icons["WWI_RELC"] = im

    # 22. Gold Bag / Dollars
    im, d = base((42, 34, 16, 255), (236, 192, 64, 255))
    d.ellipse([7, 11, 25, 27], fill=(224, 178, 54, 255), outline=(112, 82, 20, 255))
    d.rectangle([12, 6, 20, 12], fill=(204, 158, 46, 255), outline=(104, 74, 18, 255))
    icons["WWI_GOLD"] = im

    # 23. Frontier Whiskey
    im, d = base()
    d.rectangle([13, 5, 19, 10], fill=(124, 72, 34, 255))
    d.rectangle([10, 10, 22, 27], fill=(184, 98, 34, 255), outline=(72, 38, 14, 255))
    d.rectangle([12, 15, 20, 22], fill=(238, 224, 182, 255))
    icons["WWI_WHIS"] = im

    # 24. Crypt Skeleton Key
    im, d = base((26, 28, 40, 255), (156, 168, 204, 255))
    d.ellipse([7, 10, 16, 19], outline=(218, 204, 142, 255), width=2)
    d.line([(16, 15), (26, 15)], fill=(218, 204, 142, 255), width=2)
    d.line([(22, 15), (22, 20)], fill=(218, 204, 142, 255), width=2)
    d.line([(25, 15), (25, 19)], fill=(218, 204, 142, 255), width=2)
    icons["WWI_KEY"] = im

    for name, im in icons.items():
        im.save(gfx_dir / f"{name}.png", optimize=True)
    return len(icons)


def make_varied_flats(fl_dir: Path):
    """Generate 11 rich, high-contrast 64x64 retro Doom-dithered flats for distinct regional palettes."""
    rng = random.Random(1879)

    def save_flat(name: str, fn):
        im = Image.new("RGB", (64, 64))
        px = im.load()
        for y in range(64):
            for x in range(64):
                px[x, y] = fn(x, y, rng)
        im.save(fl_dir / f"{name}.png", optimize=True)

    # 1. WW_DIRT1: Warm packed terracotta-brown frontier street dirt with pebbles & wheel ruts
    save_flat("WW_DIRT1", lambda x, y, r: (
        max(0, min(255, 118 + int(12 * math.sin(x * 0.2)) + r.randint(-14, 14))),
        max(0, min(255, 82 + int(8 * math.sin(x * 0.2)) + r.randint(-10, 10))),
        max(0, min(255, 56 + r.randint(-8, 8))),
    ))
    # 2. WW_REDDT: Deep rust-red Redbone Canyon sandstone earth (<= 8 chars!)
    save_flat("WW_REDDT", lambda x, y, r: (
        max(0, min(255, 146 + int(14 * math.sin((x + y) * 0.16)) + r.randint(-12, 12))),
        max(0, min(255, 68 + int(8 * math.cos(y * 0.2)) + r.randint(-9, 9))),
        max(0, min(255, 44 + r.randint(-7, 7))),
    ))
    # 3. WW_PLANK: Weathered dark walnut boardwalk planks with crisp plank seams & nails
    def plank(x, y, r):
        seam = (y % 16 == 0) or ((x + (y // 16) * 23) % 64 == 0)
        if seam:
            return (38, 24, 14)
        grain = int(10 * math.sin(x * 0.35 + (y // 16) * 1.7)) + r.randint(-7, 7)
        return (max(0, min(255, 108 + grain)), max(0, min(255, 72 + grain // 2)), max(0, min(255, 42 + grain // 3)))
    save_flat("WW_PLANK", plank)

    # 4. WW_GRASS: Sage-olive frontier scrub grass & earthy soil patches
    def grass(x, y, r):
        tuft = ((x * 7 + y * 13) % 19) < 11
        n = r.randint(-12, 12)
        return (max(0, min(255, (64 if tuft else 86) + n)),
                max(0, min(255, (92 if tuft else 74) + n)),
                max(0, min(255, (44 if tuft else 46) + n // 2)))
    save_flat("WW_GRASS", grass)

    # 5. WW_COBBL: Weathered frontier stone plaza cobbles (<= 8 chars!)
    def cobble(x, y, r):
        row = y // 16
        ox = (x + (row % 2) * 10) % 20
        oy = y % 16
        if ox in (0, 1) or oy in (0, 1):
            return (46, 44, 42)
        n = ((row * 31 + (x // 20) * 17) % 24) - 12 + r.randint(-6, 6)
        return (max(0, min(255, 114 + n)), max(0, min(255, 108 + n)), max(0, min(255, 98 + n)))
    save_flat("WW_COBBL", cobble)

    # 6. WW_ROOF1: Dark slate & cedar Western roof shingles
    def roof(x, y, r):
        row = y // 12
        ox = (x + (row % 2) * 8) % 16
        oy = y % 12
        if oy == 0 or ox == 0:
            return (32, 34, 42)
        shade = 58 + oy * 2 + r.randint(-6, 6)
        return (shade, shade + 4, shade + 14)
    save_flat("WW_ROOF1", roof)

    # 7. WW_SLATE: Cool charcoal Black Hollow Mine floor
    save_flat("WW_SLATE", lambda x, y, r: (
        max(0, min(255, 52 + int(8 * math.sin(x * 0.25) * math.cos(y * 0.25)) + r.randint(-8, 8))),
        max(0, min(255, 56 + r.randint(-8, 8))),
        max(0, min(255, 68 + r.randint(-8, 8))),
    ))

    # 8. WW_RAIL: Wooden mine ties + gleaming twin steel mine-cart rails!
    def rail(x, y, r):
        if x in (14, 15, 16, 47, 48, 49):
            return (168, 178, 192) if x in (15, 48) else (92, 98, 108)
        if (y % 16) in (4, 5, 6, 7, 8, 9) and 6 <= x <= 57:
            n = r.randint(-8, 8)
            return (86 + n, 58 + n // 2, 34 + n // 3)
        n = r.randint(-7, 7)
        return (54 + n, 56 + n, 64 + n)
    save_flat("WW_RAIL", rail)

    # 9. WW_RIFT: Obsidian cave floor veined with glowing electric-cyan occult rift fissures
    def rift(x, y, r):
        vein = abs(((x * 3 + y * 5) % 64) - 32) < 3 or abs(((x * 5 - y * 2) % 64) - 32) < 2
        if vein:
            return (54, 188, 255)
        n = r.randint(-6, 6)
        return (26 + n, 30 + n, 48 + n)
    save_flat("WW_RIFT", rift)

    # 10. WW_MOSS: Cold moonlit indigo-olive graveyard turf (Weeping Cross Cemetery!)
    save_flat("WW_MOSS", lambda x, y, r: (
        max(0, min(255, 42 + r.randint(-8, 8))),
        max(0, min(255, 58 + int(8 * math.sin((x + y) * 0.2)) + r.randint(-9, 9))),
        max(0, min(255, 52 + r.randint(-8, 8))),
    ))

    # 11. WW_MUD: Freshly turned dark cemetery grave soil
    save_flat("WW_MUD", lambda x, y, r: (
        max(0, min(255, 54 + r.randint(-9, 9))),
        max(0, min(255, 42 + r.randint(-7, 7))),
        max(0, min(255, 36 + r.randint(-6, 6))),
    ))


def make_natural_wall_textures(tex_dir: Path):
    """Generate seamless 128x128 natural canyon sandstone (WW_MESA1), basalt cavern rock (WW_CAVE1),
    and rough-hewn frontier log palisade (WW_TIMBR) — NEVER using windowed building walls on cliffs!"""
    def save_tex(name: str, fn):
        im = Image.new("RGB", (128, 128))
        px = im.load()
        rng = random.Random(hash(name) & 0xFFFFFFFF)
        for y in range(128):
            for x in range(128):
                px[x, y] = fn(x, y, rng)
        im.save(tex_dir / f"{name}.png")

    # 1. WW_MESA1: Monument Valley Stratified Terracotta / Red-Ochre Sandstone Cliff!
    def mesa(x, y, r):
        wave = int(4 * math.sin(x * 0.098) + 2 * math.cos(x * 0.245))
        sy = (y + wave) % 128
        # Horizontal sedimentary rock strata bands (terracotta, burnt sienna, warm ochre)
        band = int(26 * math.sin(sy * 0.18) + 12 * math.sin(sy * 0.49))
        # Natural vertical cliff fissures & ledge shadows
        crack = ((x + int(3 * math.sin(y * 0.14))) % 32 == 0) or (sy % 26 == 0)
        n = r.randint(-10, 10)
        if crack:
            return (max(24, 78 + band // 3 + n), max(16, 40 + band // 4 + n), max(12, 26 + n // 2))
        rr = max(48, min(230, 158 + band + n))
        gg = max(28, min(170, 86 + int(band * 0.58) + n // 2))
        bb = max(18, min(115, 52 + int(band * 0.34) + n // 3))
        return (rr, gg, bb)
    save_tex("WW_MESA1", mesa)

    # 2. WW_CAVE1: Rough Charcoal-Granite Subterranean Mine Rock Face with subtle ore flecks!
    def cave(x, y, r):
        wave = int(5 * math.sin(x * 0.14 + y * 0.05) + 3 * math.cos(y * 0.22))
        ridge = int(18 * math.sin((y + wave) * 0.22) + 10 * math.cos((x - wave) * 0.17))
        fissure = abs(((x + wave) % 24) - 12) == 0 and (y % 5 != 0)
        n = r.randint(-9, 9)
        if fissure:
            return (max(12, 30 + n), max(14, 32 + n), max(18, 38 + n))
        # Subtle mineral iron/silver sparkle
        if r.random() < 0.012:
            return (156, 178, 198)
        v = max(28, min(132, 66 + ridge + n))
        return (v, v + 2, v + 7)
    save_tex("WW_CAVE1", cave)

    # 3. WW_TIMBR: Weathered vertical frontier log stockade / mine timber shoring
    def timber(x, y, r):
        lx = x % 16
        seam = (lx == 0 or lx == 15)
        bark = int(14 * math.sin((lx / 15.0) * math.pi)) + int(6 * math.sin(y * 0.35 + (x // 16) * 2.1))
        n = r.randint(-8, 8)
        if seam:
            return (36, 24, 14)
        return (max(32, min(160, 88 + bark + n)), max(22, min(118, 58 + int(bark * 0.65) + n // 2)), max(12, min(78, 34 + int(bark * 0.4) + n // 3)))
    save_tex("WW_TIMBR", timber)


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    sp_dir = OUT / "sprites"
    fl_dir = OUT / "flats"
    tex_dir = OUT / "textures"
    gfx_dir = OUT / "graphics"
    snd_dir = OUT / "sounds"
    for d in (sp_dir, fl_dir, tex_dir, gfx_dir, snd_dir):
        d.mkdir(parents=True, exist_ok=True)

    # 1. Copy Survivalism Axe (AXEG A..K + AXEP) & generate matching Pickaxe (PKXG A..K + PKXP)
    axe_src = SURV / "sprites/weapons/axe"
    for p in sorted(axe_src.glob("*.png")):
        shutil.copy2(p, sp_dir / p.name)
    make_pickaxe_frames(axe_src, sp_dir)

    # 2. Copy Survivalism 11-frame falling Dead Tree (NTRE A..K) & dead swamp trees/stumps/fallen trees
    for p in sorted((SURV / "sprites/harvest/ndeadtree1").glob("NTRE*.png")):
        shutil.copy2(p, sp_dir / p.name)
    for fn in ["NTRFA0.png", "NTRGA0.png", "NTRHA0.png", "NTRIA0.png", "NTRJA0.png", "NTRKA0.png"]:
        src = SURV / "sprites/vegetation/deadswamptrees" / fn
        if src.exists():
            shutil.copy2(src, sp_dir / fn)

    # 3. Generate full standing -> notched -> leaning -> crashing -> stump falling animations for
    #    Daggerfall Pine (WWTP), Daggerfall Broadleaf Oak (WWTO), and High-Desert Juniper (WWTJ)!
    make_falling_tree_frames(Image.open(SURV / "sprites/vegetation/daggerfallfoliage/DFFBG0.png"), "WWTP", sp_dir)
    make_falling_tree_frames(Image.open(SURV / "sprites/vegetation/daggerfallfoliage/DFFAG0.png"), "WWTO", sp_dir)
    make_falling_tree_frames(Image.open(SURV / "sprites/vegetation/daggerfallfoliage/DFFBF0.png"), "WWTJ", sp_dir)
    # Also copy classic Deciduous Tree & Bush & Berry Bushes & Daggerfall rocks/shrubs/wildflowers
    extra_veg = [
        ("vegetation/smalltreesandbushes/TRENA0.png", "TRENA0.png"),
        ("vegetation/smalltreesandbushes/BUSNA0.png", "BUSNA0.png"),
        ("vegetation/berryplants/BPLNA0.png", "BPLNA0.png"),
        ("vegetation/berryplants/BPLNC0.png", "BPLNC0.png"),
        ("vegetation/daggerfallfoliage/DFFAC0.png", "DFFAC0.png"),
        ("vegetation/daggerfallfoliage/DFFAD0.png", "DFFAD0.png"),
        ("vegetation/daggerfallfoliage/DFFAE0.png", "DFFAE0.png"),
        ("vegetation/daggerfallfoliage/DFFAI0.png", "DFFAI0.png"),
        ("vegetation/daggerfallfoliage/DFFAX0.png", "DFFAX0.png"),
        ("vegetation/daggerfallfoliage/DFFAY0.png", "DFFAY0.png"),
        ("vegetation/daggerfallfoliage/DFFBA0.png", "DFFBA0.png"),
        ("vegetation/daggerfallfoliage/DFFBC0.png", "DFFBC0.png"),
        ("vegetation/daggerfallfoliage/DFFBH0.png", "DFFBH0.png"),
        ("vegetation/daggerfallfoliage/DFFBJ0.png", "DFFBJ0.png"),
        ("vegetation/daggerfallfoliage/DFFBM0.png", "DFFBM0.png"),
        ("vegetation/daggerfallfoliage/DFFBR0.png", "DFFBR0.png"),
    ]
    for rel, dst_nm in extra_veg:
        p = SURV / "sprites" / rel
        if p.exists():
            shutil.copy2(p, sp_dir / dst_nm)
    # NecroRocks (boulders)
    for p in sorted((SURV / "sprites/vegetation/necrorocks").glob("NROK*.png")):
        shutil.copy2(p, sp_dir / p.name)

    # 4. Animated Burning Campfire (LOG2 A..I)
    for p in sorted((SURV / "sprites/construction/firewood").glob("LOG2*.png")):
        shutil.copy2(p, sp_dir / p.name)

    # 5. Pickaxe-minable 3-stage Ore Veins (Iron, Silver, Coal)
    make_ore_vein_stages(sp_dir)

    # 6. Extra Survivalism 2D Horror Monsters (Ghoul, Death Incarnate, Shadow Stalker, Hellhound)
    monster_dirs = [
        ("monsters/ghoul", "GHUL"),
        ("monsters/deathincarnate", "INCA"),
        ("monsters/shadow", "SHDW"),
        ("monsters/rottweiler", "ROTD"),
    ]
    mon_sprites = 0
    for rel, pref in monster_dirs:
        mdir = SURV / "sprites" / rel
        if not mdir.exists():
            continue
        for p in sorted(mdir.rglob("*")):
            if p.is_file() and p.name.upper().startswith(pref):
                shutil.copy2(p, sp_dir / p.name)
                mon_sprites += 1

    # 7. Retro 2D Frontier Props + Inventory Icons + Varied Ground Flats + Natural Wall Textures
    make_retro_props(sp_dir)
    icon_cnt = make_inventory_icons(gfx_dir)
    make_varied_flats(fl_dir)
    make_natural_wall_textures(tex_dir)

    # 8. Convert Survivalism SFX to native 11025 Hz DMX .lmp (100% WASM WebAudio compatible!)
    sfx_map = [
        ("weapons/axe/AXDRAW.ogg", "WWAXDRW.lmp"),
        ("weapons/axe/SWISH.ogg",  "WWAXSWI.lmp"),
        ("weapons/axe/SPLICE.ogg", "WWAXCHP.lmp"),
        ("weapons/axe/CLANG.ogg",  "WWPKCLG.lmp"),
        ("TREEBRK",                "WWTRFAL.lmp"),
        ("ROCKS",                  "WWRKBRK.lmp"),
        ("construction/wood1.ogg", "WWBLDWD.lmp"),
        ("construction/loot1.ogg", "WWLOOT1.lmp"),
        ("guncock1.ogg",           "WWGCOCK.lmp"),
        ("guncock2.ogg",           "WWGLOAD.lmp"),
        ("CLICK",                  "WWUICLK.lmp"),
        ("QUESTOBJ",               "WWQSTUP.lmp"),
    ]
    sfx_ok = 0
    for rel, dst_nm in sfx_map:
        src = SURV / "sounds" / rel
        if src.exists() and convert_to_dmx(src, snd_dir / dst_nm):
            sfx_ok += 1
    # Synthesize crisp metallic brass casing eject sound (WWGEJCT.lmp) + Peacekeeper shot (WWGSHOT.lmp)
    synth_dmx_tone(snd_dir / "WWGEJCT.lmp",
                   lambda t, d: math.exp(-t * 28) * (0.6 * math.sin(2 * math.pi * 2450 * t) + 0.4 * math.sin(2 * math.pi * 3820 * t)),
                   duration=0.14)
    rng_s = random.Random(45)
    synth_dmx_tone(snd_dir / "WWGSHOT.lmp",
                   lambda t, d: math.exp(-t * 16) * (0.55 * rng_s.uniform(-1, 1) + 0.45 * math.sin(2 * math.pi * (210 * math.exp(-t * 12)) * t)),
                   duration=0.28)
    sfx_ok += 2

    print(f"Retro assets packaged cleanly! sprites={len(list(sp_dir.glob('*')))} (extra_monsters={mon_sprites}), icons={icon_cnt}, flats={len(list(fl_dir.glob('*')))}, sfx={sfx_ok}")


if __name__ == "__main__":
    main()
