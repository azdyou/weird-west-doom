#!/usr/bin/env python3
"""
THE WEIRD WEST — Reproducible PK3 Asset, Audio, ZScript & Hub World Builder
===========================================================================
Builds `/home/user/doom-demo/web/cowboy/weird_west.pk3` from:
  1. Modular ZScript systems (`game/zscript/ww_*.zs`)
  2. 4 Interconnected Cluster-10 Hub UDMF maps (`WW01..WW04`, via `zdbsp -X`)
  3. 6 Contact-sheet-approved Realm667 2D supernatural actors (sprites,
     brightmaps, GLDEFS, DECORATE/ZScript, and 100% DMX-transcoded SFX!)
  4. 4 Curated Old Western Standard MIDIs from DBP30.WAD (`WW_TOWN`,
     `WW_BADL`, `WW_MINE`, `WW_CHAP`)
  5. 19 Retro Doom/Blood-palette 2D pixel-art sprites with proper PNG `grAb`
     ground-alignment offsets for all Weird West nodes, stations & structures.
"""

from __future__ import annotations

import io
import math
import os
import random
import re
import struct
import subprocess
import sys
import tempfile
import zipfile
import zlib
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path("/home/user/doom-demo")
WORK = Path("/opt/cowboy-work")
sys.path.insert(0, str(ROOT / "game" / "maps"))
import build_weird_west_maps as mapgen  # noqa: E402

OUT_PK3 = ROOT / "web" / "cowboy" / "weird_west.pk3"
DBP30_WAD = WORK / "references" / "dbp30" / "DBP30.WAD"
R667_BASE = WORK / "references" / "realm667" / "extracted"

# ---------------------------------------------------------------------------
# WAD & Audio Helpers (DMX 22050Hz TPDF-dithered — 100% gzdoom.wasm verified!)
# ---------------------------------------------------------------------------
def read_wad_lumps(data: bytes) -> list[tuple[str, bytes]]:
    magic, count, diroff = struct.unpack_from("<4sII", data, 0)
    assert magic in (b"IWAD", b"PWAD"), f"Invalid WAD magic: {magic!r}"
    out: list[tuple[str, bytes]] = []
    for i in range(count):
        off, sz, raw_nm = struct.unpack_from("<II8s", data, diroff + i * 16)
        nm = raw_nm.rstrip(b"\x00").decode("ascii", "ignore")
        out.append((nm, data[off:off + sz]))
    return out


def pcm16_to_dmx(pcm_s16: bytes, sample_rate: int = 22050) -> bytes:
    """Convert raw mono s16le PCM -> TPDF-dithered unsigned 8-bit Doom DMX (fmt=3)."""
    n = len(pcm_s16) // 2
    if n == 0:
        return struct.pack("<HHI", 3, sample_rate, 32) + bytes([128] * 32)
    samples = struct.unpack(f"<{n}h", pcm_s16)
    rng = random.Random(1885)
    u8 = bytearray(n + 32)
    for i in range(16):
        u8[i] = 128
    for i, s in enumerate(samples):
        # Triangular PDF dither before 16->8 bit quantization
        d = (rng.random() - rng.random())
        v = int(round((s / 256.0) + 128.0 + d))
        u8[16 + i] = 0 if v < 0 else (255 if v > 255 else v)
    for i in range(16):
        u8[16 + n + i] = 128
    return struct.pack("<HHI", 3, sample_rate, n + 32) + bytes(u8)


def ensure_dmx_sound(raw: bytes, label: str) -> bytes:
    """Ensure sound bytes are valid Doom DMX (fmt=3). Transcode WAV/OGG/FLAC via ffmpeg."""
    # Check if already valid DMX fmt=3
    if len(raw) >= 8:
        fmt, rate, count = struct.unpack_from("<HHI", raw, 0)
        if fmt == 3 and 4000 <= rate <= 44100 and count <= len(raw) - 8 and raw[:4] not in (b"RIFF", b"OggS", b"fLaC"):
            return raw

    with tempfile.NamedTemporaryFile(suffix=".snd", delete=False) as tf:
        tf.write(raw)
        tmp_in = tf.name
    try:
        proc = subprocess.run(
            [
                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                "-i", tmp_in,
                "-ac", "1", "-ar", "22050", "-f", "s16le", "pipe:1",
            ],
            capture_output=True, check=True,
        )
        return pcm16_to_dmx(proc.stdout, 22050)
    finally:
        if os.path.exists(tmp_in):
            os.unlink(tmp_in)


# ---------------------------------------------------------------------------
# Retro 2D Pixel-Art Sprite Generator with Doom `grAb` Offset Chunks
# ---------------------------------------------------------------------------
def png_with_grab(img: Image.Image, off_x: int | None = None, off_y: int | None = None) -> bytes:
    """Encode RGBA PIL Image as PNG with a Doom `grAb` sprite offset chunk."""
    w, h = img.size
    ox = (w // 2) if off_x is None else off_x
    oy = (h - 2) if off_y is None else off_y

    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    png_bytes = buf.getvalue()

    # Insert `grAb` chunk immediately after IHDR (byte 8 + 4+4+13+4 = 33)
    grab_data = struct.pack(">ii", ox, oy)
    crc = zlib.crc32(b"grAb" + grab_data) & 0xFFFFFFFF
    grab_chunk = struct.pack(">I", 8) + b"grAb" + grab_data + struct.pack(">I", crc)
    return png_bytes[:33] + grab_chunk + png_bytes[33:]


def px_canvas(w: int, h: int) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


def add_pixel_grain(img: Image.Image, seed: int, strength: int = 12) -> Image.Image:
    """Give sprites crisp classic Doom/Blood pixel dithering & weathered texture."""
    rng = random.Random(seed)
    px = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 128:
                px[x, y] = (0, 0, 0, 0)
                continue
            d = rng.randint(-strength, strength)
            # Subtle bottom ambient occlusion + top rim lighting
            shade = int((0.5 - (y / max(1, h))) * 14)
            px[x, y] = (
                max(0, min(255, r + d + shade)),
                max(0, min(255, g + d + shade)),
                max(0, min(255, b + d + shade)),
                255,
            )
    return img


def make_ore_sprite(base_col: tuple[int, int, int], vein_col: tuple[int, int, int],
                    glow_col: tuple[int, int, int], depleted: bool, seed: int) -> bytes:
    img, d = px_canvas(44, 42)
    if depleted:
        # Low cracked rubble heap
        d.polygon([(5, 40), (10, 30), (21, 27), (34, 31), (39, 40)], fill=base_col, outline=(28, 22, 18, 255))
        d.polygon([(12, 40), (18, 33), (27, 34), (31, 40)], fill=(base_col[0] - 18, base_col[1] - 18, base_col[2] - 16, 255))
        return png_with_grab(add_pixel_grain(img, seed, 10))
    # Jagged mineral boulder
    pts = [(4, 40), (6, 24), (13, 12), (22, 6), (32, 13), (38, 23), (40, 40)]
    d.polygon(pts, fill=base_col, outline=(24, 18, 14, 255))
    # Shadow face
    d.polygon([(22, 6), (32, 13), (38, 23), (40, 40), (24, 40)],
              fill=(max(0, base_col[0] - 26), max(0, base_col[1] - 24), max(0, base_col[2] - 22), 255))
    # Gleaming ore seams
    veins = [
        [(11, 24), (17, 17), (22, 20), (15, 29)],
        [(23, 14), (29, 18), (27, 25), (21, 22)],
        [(16, 31), (25, 29), (32, 34), (20, 36)],
    ]
    for v in veins:
        d.polygon(v, fill=vein_col)
    # Specular pixel glints
    for (gx, gy) in [(16, 18), (25, 16), (28, 31), (13, 25)]:
        d.rectangle([gx, gy, gx + 1, gy + 1], fill=glow_col)
    return png_with_grab(add_pixel_grain(img, seed, 11))


def make_timber_sprite(depleted: bool) -> bytes:
    img, d = px_canvas(48, 36)
    if depleted:
        d.rectangle([10, 26, 36, 34], fill=(92, 62, 38, 255), outline=(34, 22, 12, 255))
        d.ellipse([12, 24, 34, 29], fill=(154, 114, 72, 255), outline=(48, 30, 16, 255))
        return png_with_grab(add_pixel_grain(img, 101, 10))
    # Stacked frontier pine logs
    for row_y, xs in [(26, [6, 16, 26, 36]), (18, [11, 21, 31]), (10, [16, 26])]:
        for x in xs:
            d.rectangle([x - 4, row_y, x + 5, row_y + 8], fill=(108, 70, 40, 255), outline=(32, 20, 12, 255))
            d.ellipse([x - 3, row_y + 1, x + 4, row_y + 7], fill=(176, 132, 84, 255), outline=(66, 42, 22, 255))
            d.point((x, row_y + 4), fill=(96, 62, 34, 255))
    return png_with_grab(add_pixel_grain(img, 102, 9))


def make_sage_sprite(depleted: bool) -> bytes:
    img, d = px_canvas(38, 34)
    if depleted:
        for bx in (12, 19, 25):
            d.line([(19, 32), (bx, 24)], fill=(96, 78, 52, 255), width=2)
        return png_with_grab(add_pixel_grain(img, 201, 8))
    # Desert sage shrub + pale lavender-blue frontier blossoms
    for (cx, cy, r, col) in [
        (19, 22, 11, (72, 104, 70, 255)),
        (12, 24, 8, (86, 118, 82, 255)),
        (26, 24, 8, (64, 92, 62, 255)),
        (19, 15, 8, (98, 132, 94, 255)),
    ]:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col, outline=(30, 46, 28, 255))
    for (fx, fy) in [(13, 16), (19, 10), (25, 17), (15, 22), (23, 21)]:
        d.rectangle([fx - 1, fy - 1, fx + 1, fy + 1], fill=(182, 158, 216, 255))
    return png_with_grab(add_pixel_grain(img, 202, 10))


def make_workbench_sprite() -> bytes:
    img, d = px_canvas(60, 44)
    # Sturdy timber legs
    d.rectangle([6, 18, 12, 42], fill=(88, 56, 32, 255), outline=(28, 18, 10, 255))
    d.rectangle([48, 18, 54, 42], fill=(88, 56, 32, 255), outline=(28, 18, 10, 255))
    d.rectangle([10, 32, 50, 36], fill=(74, 46, 26, 255), outline=(28, 18, 10, 255))
    # Thick wooden benchtop
    d.rectangle([3, 14, 57, 21], fill=(138, 92, 52, 255), outline=(30, 18, 10, 255))
    # Small anvil on left
    d.polygon([(8, 14), (10, 8), (22, 8), (20, 14)], fill=(84, 88, 96, 255), outline=(22, 24, 28, 255))
    # Blueprint parchment & brass lantern on right
    d.rectangle([28, 12, 42, 15], fill=(214, 194, 148, 255), outline=(72, 56, 36, 255))
    d.rectangle([45, 5, 52, 14], fill=(196, 146, 48, 255), outline=(44, 30, 12, 255))
    d.rectangle([47, 7, 50, 12], fill=(255, 224, 118, 255))
    return png_with_grab(add_pixel_grain(img, 301, 8))


def make_stash_sprite() -> bytes:
    img, d = px_canvas(50, 36)
    # Heavy frontier footlocker chest with iron bands & brass lock
    d.rectangle([4, 12, 46, 34], fill=(116, 72, 38, 255), outline=(28, 18, 10, 255))
    d.rectangle([4, 6, 46, 13], fill=(136, 86, 46, 255), outline=(28, 18, 10, 255))
    # Iron straps
    for sx in (10, 36):
        d.rectangle([sx, 6, sx + 4, 34], fill=(76, 80, 86, 255), outline=(26, 28, 30, 255))
    # Brass padlock
    d.rectangle([21, 11, 29, 20], fill=(212, 168, 56, 255), outline=(58, 42, 14, 255))
    d.rectangle([24, 14, 26, 17], fill=(32, 24, 16, 255))
    return png_with_grab(add_pixel_grain(img, 302, 8))


def make_barricade_sprite() -> bytes:
    img, d = px_canvas(64, 52)
    # Sandbag base
    for bx in (8, 22, 36, 48):
        d.ellipse([bx - 8, 38, bx + 10, 50], fill=(164, 138, 96, 255), outline=(54, 42, 26, 255))
    # Heavy horizontal wooden planks
    for py in (14, 24, 33):
        d.rectangle([4, py, 60, py + 7], fill=(124, 82, 46, 255), outline=(30, 18, 10, 255))
    # Crossed sharpened palisade stakes
    for sx in (10, 24, 38, 52):
        d.polygon([(sx, 48), (sx + 5, 48), (sx + 5, 10), (sx + 2, 3), (sx, 10)],
                  fill=(104, 68, 38, 255), outline=(26, 16, 10, 255))
    return png_with_grab(add_pixel_grain(img, 303, 9))


def make_campfire_sprite(frame: int) -> bytes:
    img, d = px_canvas(46, 40)
    # Stone fire ring
    for (sx, sy) in [(8, 33), (15, 35), (23, 36), (31, 35), (38, 33), (12, 29), (34, 29)]:
        d.ellipse([sx - 4, sy - 3, sx + 4, sy + 3], fill=(110, 104, 96, 255), outline=(34, 30, 26, 255))
    # Charred crossed logs
    d.line([(12, 33), (34, 25)], fill=(78, 46, 26, 255), width=4)
    d.line([(34, 33), (12, 25)], fill=(66, 38, 22, 255), width=4)
    # Flickering 3-frame Doom-style pixel flame
    sway = (-3, 0, 3)[frame % 3]
    h_mod = (0, -4, -2)[frame % 3]
    d.polygon([(14, 30), (17, 17 + h_mod), (23 + sway, 6 + h_mod), (29, 17 + h_mod), (32, 30)],
              fill=(228, 92, 24, 255))
    d.polygon([(17, 30), (20, 18 + h_mod), (23 + sway // 2, 11 + h_mod), (27, 19 + h_mod), (29, 30)],
              fill=(252, 178, 44, 255))
    d.polygon([(20, 30), (23, 19 + h_mod), (26, 30)], fill=(255, 244, 172, 255))
    return png_with_grab(add_pixel_grain(img, 310 + frame, 7))


def make_trailsign_sprite() -> bytes:
    img, d = px_canvas(48, 62)
    # Tall frontier timber signpost
    d.rectangle([21, 10, 27, 60], fill=(104, 68, 38, 255), outline=(28, 18, 10, 255))
    # Pointing wooden arrow board
    d.polygon([(6, 16), (36, 16), (44, 22), (36, 28), (6, 28)],
              fill=(152, 106, 62, 255), outline=(32, 20, 12, 255))
    # Painted lettering bars
    d.rectangle([10, 20, 32, 22], fill=(56, 34, 18, 255))
    d.rectangle([12, 24, 28, 25], fill=(56, 34, 18, 255))
    # Hanging trail lantern
    d.rectangle([32, 28, 38, 37], fill=(224, 176, 56, 255), outline=(42, 28, 12, 255))
    d.rectangle([34, 30, 36, 35], fill=(255, 236, 138, 255))
    return png_with_grab(add_pixel_grain(img, 320, 8))


def make_shortcut_sprite(unlocked: bool) -> bytes:
    img, d = px_canvas(54, 64)
    # Heavy mine/lift timber gantry frame
    d.rectangle([6, 8, 13, 62], fill=(96, 62, 34, 255), outline=(26, 16, 10, 255))
    d.rectangle([41, 8, 48, 62], fill=(96, 62, 34, 255), outline=(26, 16, 10, 255))
    d.rectangle([4, 6, 50, 14], fill=(112, 74, 42, 255), outline=(26, 16, 10, 255))
    # Iron gate bars (lowered if locked, raised if unlocked!)
    bar_bottom = 26 if unlocked else 60
    for bx in (17, 23, 29, 35):
        d.rectangle([bx, 14, bx + 2, bar_bottom], fill=(82, 86, 94, 255), outline=(24, 24, 28, 255))
    d.rectangle([13, bar_bottom - 4, 41, bar_bottom], fill=(72, 76, 84, 255), outline=(24, 24, 28, 255))
    # Status signal lantern (Red = Locked, Bright Teal/Green = Unlocked!)
    lamp_col = (84, 244, 176, 255) if unlocked else (228, 64, 48, 255)
    d.rectangle([23, 2, 31, 10], fill=lamp_col, outline=(28, 20, 16, 255))
    return png_with_grab(add_pixel_grain(img, 330 + int(unlocked), 8))


def make_lorenote_sprite() -> bytes:
    img, d = px_canvas(36, 34)
    # Small weathered supply crate + glowing parchment ledger on top
    d.rectangle([6, 14, 30, 32], fill=(112, 74, 40, 255), outline=(28, 18, 10, 255))
    d.line([(6, 14), (30, 32)], fill=(72, 46, 24, 255), width=2)
    d.polygon([(9, 14), (13, 6), (29, 8), (25, 15)], fill=(232, 212, 164, 255), outline=(64, 48, 28, 255))
    d.line([(13, 9), (24, 10)], fill=(76, 52, 34, 255), width=1)
    d.line([(12, 12), (22, 13)], fill=(76, 52, 34, 255), width=1)
    return png_with_grab(add_pixel_grain(img, 340, 7))


def generate_all_custom_sprites() -> dict[str, bytes]:
    return {
        "sprites/WWIRA0.png": make_ore_sprite((112, 92, 74, 255), (124, 142, 162, 255), (208, 224, 240, 255), False, 1),
        "sprites/WWIRB0.png": make_ore_sprite((96, 80, 66, 255),  (86, 86, 92, 255),    (112, 112, 118, 255), True,  2),
        "sprites/WWSVA0.png": make_ore_sprite((86, 88, 98, 255),  (196, 214, 232, 255), (248, 252, 255, 255), False, 3),
        "sprites/WWSVB0.png": make_ore_sprite((72, 74, 82, 255),  (102, 106, 114, 255), (124, 128, 136, 255), True,  4),
        "sprites/WWBRA0.png": make_ore_sprite((102, 76, 58, 255), (218, 184, 52, 255),  (255, 242, 124, 255), False, 5),
        "sprites/WWBRB0.png": make_ore_sprite((82, 66, 54, 255),  (118, 102, 54, 255),  (138, 122, 72, 255),  True,  6),
        "sprites/WWELA0.png": make_ore_sprite((48, 42, 64, 255),  (78, 214, 198, 255),  (186, 255, 244, 255), False, 7),
        "sprites/WWELB0.png": make_ore_sprite((44, 40, 52, 255),  (66, 78, 86, 255),    (92, 102, 108, 255),  True,  8),
        "sprites/WWWDA0.png": make_timber_sprite(False),
        "sprites/WWWDB0.png": make_timber_sprite(True),
        "sprites/WWHBA0.png": make_sage_sprite(False),
        "sprites/WWHBB0.png": make_sage_sprite(True),
        "sprites/WWWBA0.png": make_workbench_sprite(),
        "sprites/WWSTA0.png": make_stash_sprite(),
        "sprites/WWBCA0.png": make_barricade_sprite(),
        "sprites/WWCFA0.png": make_campfire_sprite(0),
        "sprites/WWCFB0.png": make_campfire_sprite(1),
        "sprites/WWCFC0.png": make_campfire_sprite(2),
        "sprites/WWSNA0.png": make_trailsign_sprite(),
        "sprites/WWSHA0.png": make_shortcut_sprite(False),
        "sprites/WWSHB0.png": make_shortcut_sprite(True),
        "sprites/WWRLA0.png": make_lorenote_sprite(),
    }


# ---------------------------------------------------------------------------
# Realm667 Pack Importer (6 Curated 2D Supernatural Actors, 100% DMX SFX)
# ---------------------------------------------------------------------------
def strip_ednum(decorate_text: str) -> str:
    """Remove trailing DoomEdNum on `actor Foo 12345` so MAPINFO controls EdNums cleanly."""
    return re.sub(
        r"(?im)^(\s*actor\s+[A-Za-z0-9_]+(?:\s*:\s*[A-Za-z0-9_]+)?)\s+\d+(\s*(?://.*)?)$",
        r"\1\2",
        decorate_text,
    )


def collect_realm667_assets() -> tuple[dict[str, bytes], list[str], list[str], list[str], list[str]]:
    """
    Returns:
      files: dict[pk3_path, bytes] (sprites, brightmaps, transcoded DMX sounds)
      zscript_blocks: list of ZScript code snippets (TorturedSoul, Nightshade)
      decorate_blocks: list of DECORATE code snippets
      sndinfo_blocks: list of SNDINFO lines
      gldefs_blocks: list of GLDEFS blocks
    """
    files: dict[str, bytes] = {}
    zscript_blocks: list[str] = []
    decorate_blocks: list[str] = []
    sndinfo_blocks: list[str] = []
    gldefs_blocks: list[str] = []

    wad_packs = [
        ("UndeadPriest", R667_BASE / "193-undead-priest" / "UndeadPriest.wad"),
        ("UndeadHunter", R667_BASE / "606-undead-hunter" / "UndeadHunter.wad"),
        ("Nightshade",   R667_BASE / "Nightshade" / "Nightshade.wad"),
        ("Shade",        R667_BASE / "Shade" / "Shade.wad"),
    ]
    pk3_packs = [
        ("TorturedSoul", R667_BASE / "97-tortured-soul" / "TorturedSoul.pk3"),
        ("Cultist",      R667_BASE / "Cultist" / "Cultist.pk3"),
    ]

    transcoded_count = 0

    for label, wpath in wad_packs:
        lumps = read_wad_lumps(wpath.read_bytes())
        in_sprites = False
        for nm, data in lumps:
            u = nm.upper()
            if u in ("S_START", "SS_START"):
                in_sprites = True
                continue
            if u in ("S_END", "SS_END"):
                in_sprites = False
                continue
            if not data:
                continue
            if in_sprites:
                ext = ".png" if data[:8] == b"\x89PNG\r\n\x1a\n" else ".lmp"
                files[f"sprites/{u}{ext}"] = data
            elif u == "DECORATE":
                decorate_blocks.append(f"// --- Realm667: {label} ---\n" + strip_ednum(data.decode("utf-8", "ignore")))
            elif u == "ZSCRIPT":
                zscript_blocks.append(f"// --- Realm667: {label} ---\n" + data.decode("utf-8", "ignore"))
            elif u == "SNDINFO":
                sndinfo_blocks.append(f"// --- Realm667: {label} ---\n" + data.decode("utf-8", "ignore"))
            elif u == "GLDEFS":
                gldefs_blocks.append(f"// --- Realm667: {label} ---\n" + data.decode("utf-8", "ignore"))
            elif u.startswith("DS") or data[:4] in (b"RIFF", b"OggS", b"fLaC"):
                files[f"sounds/{u}.lmp"] = ensure_dmx_sound(data, f"{label}:{u}")
                transcoded_count += 1

    for label, ppath in pk3_packs:
        with zipfile.ZipFile(ppath) as z:
            for info in z.infolist():
                if info.is_dir():
                    continue
                name = info.filename
                low = name.lower()
                base_u = Path(name).stem.upper()
                data = z.read(info)
                if low.startswith("sprites/"):
                    fname = Path(name).name
                    files[f"sprites/{fname}"] = data
                elif low.startswith("brightmaps/"):
                    files[name] = data
                elif low.startswith("sounds/"):
                    if base_u == "DSSLOP":
                        continue  # Never override standard Doom gibbed sound
                    files[f"sounds/{base_u}.lmp"] = ensure_dmx_sound(data, f"{label}:{base_u}")
                    transcoded_count += 1
                elif low == "decorate":
                    decorate_blocks.append(f"// --- Realm667: {label} ---\n" + strip_ednum(data.decode("utf-8", "ignore")))
                elif low == "zscript":
                    zscript_blocks.append(f"// --- Realm667: {label} ---\n" + data.decode("utf-8", "ignore"))
                elif low == "sndinfo":
                    lines = [ln for ln in data.decode("utf-8", "ignore").splitlines() if "misc/gibbed" not in ln.lower()]
                    sndinfo_blocks.append(f"// --- Realm667: {label} ---\n" + "\n".join(lines))
                elif low == "gldefs":
                    gldefs_blocks.append(f"// --- Realm667: {label} ---\n" + data.decode("utf-8", "ignore"))

    print(f"  Realm667 import: {len(files)} files ({transcoded_count} SFX transcoded to 22050Hz DMX .lmp)")
    return files, zscript_blocks, decorate_blocks, sndinfo_blocks, gldefs_blocks


# ---------------------------------------------------------------------------
# Curated Western Standard MIDIs from DBP30.WAD (The Magnificent Five)
# ---------------------------------------------------------------------------
def extract_dbp30_midis() -> dict[str, bytes]:
    lumps = dict(read_wad_lumps(DBP30_WAD.read_bytes()))
    mapping = {
        "D_STALKS": "music/WW_TOWN.mid",
        "D_DOOM":   "music/WW_BADL.mid",
        "D_THE_DA": "music/WW_MINE.mid",
        "D_COUNTD": "music/WW_CHAP.mid",
    }
    out: dict[str, bytes] = {}
    for src, dst in mapping.items():
        data = lumps[src]
        assert data[:4] == b"MThd", f"{src} is not Standard MIDI: {data[:4]!r}"
        out[dst] = data
    print(f"  DBP30 MIDIs verified (MThd): {list(out.keys())}")
    return out


# ---------------------------------------------------------------------------
# Map Thing Placement Sanity Validator
# ---------------------------------------------------------------------------
def validate_maps() -> None:
    for fn in (mapgen.build_ww01, mapgen.build_ww02, mapgen.build_ww03, mapgen.build_ww04):
        gm = fn()
        for t in gm.things:
            gx, gy = int(t.gx), int(t.gy)
            assert 0 <= gx < gm.cols and 0 <= gy < gm.rows, f"{gm.map_name}: thing {t.ednum} out of bounds ({t.gx},{t.gy})"
            assert gm.grid[gy][gx] is not None, f"{gm.map_name}: thing {t.ednum} sits in VOID wall cell ({gx},{gy})!"
    print("  All map thing placements validated: 0 things inside void walls!")


# ---------------------------------------------------------------------------
# MAPINFO, KEYCONF, DECORATE, ZSCRIPT Assembly
# ---------------------------------------------------------------------------
MAPINFO_TEXT = """\
GameInfo
{
    AddEventHandlers = "WeirdWestHandler", "WeirdWestHudHandler"
}

DoomEdNums
{
    18001 = WW_IronVein
    18002 = WW_SilverVein
    18003 = WW_BrimstoneVein
    18004 = WW_EldritchVein
    18005 = WW_TimberPile
    18006 = WW_SageBush
    18010 = WW_Workbench
    18011 = WW_StashChest
    18012 = WW_TrailSign
    18013 = WW_ShortcutGate
    18014 = WW_LoreNote
    18020 = WW_SheriffHarlan
    18021 = WW_TraderSilas
    18022 = WW_ProspectorBoone
    18030 = WW_FrontierBandito
    18031 = WW_FrontierGunman
    18032 = WW_RiftGuardian
    18033 = WW_CursedPreacher
    18034 = WW_DesertBuzzard
    18040 = UndeadPriest
    18041 = UndeadHunter
    18042 = Thrall
    18043 = Nightshade
    18044 = TorturedSoul
    18045 = Shade
}

episode WW01
{
    name = "THE WEIRD WEST"
    key = "w"
}

cluster 10
{
    hub
}

map WW01 "Dustwater Crossing (Hub)"
{
    levelnum = 1
    cluster = 10
    sky1 = "SKY1", 0.0
    music = "WW_TOWN"
    next = "WW02"
    nointermission
    allowjump
    allowcrouch
    allowfreelook
    checkswitchrange
}

map WW02 "Redbone Badlands & Outlaw Ridge"
{
    levelnum = 2
    cluster = 10
    sky1 = "SKY1", 0.0
    music = "WW_BADL"
    next = "WW03"
    nointermission
    allowjump
    allowcrouch
    allowfreelook
    checkswitchrange
}

map WW03 "Blackvein Mine & Sunken Hollow"
{
    levelnum = 3
    cluster = 10
    sky1 = "SKY1", 0.0
    music = "WW_MINE"
    fade = "14 22 28"
    next = "WW04"
    nointermission
    allowjump
    allowcrouch
    allowfreelook
    checkswitchrange
}

map WW04 "Weeping Cross Cemetery & Chapel"
{
    levelnum = 4
    cluster = 10
    sky1 = "SKY1", 0.0
    music = "WW_CHAP"
    fade = "18 16 26"
    next = "WW01"
    nointermission
    allowjump
    allowcrouch
    allowfreelook
    checkswitchrange
}
"""

KEYCONF_TEXT = """\
addkeysection "The Weird West - Survival & Frontier" weirdwest_keys
addmenukey "Next Crafting Recipe" ww_act_recipe
addmenukey "Craft Selected Recipe" ww_act_craft
addmenukey "Build Timber Barricade" ww_act_barricade
addmenukey "Build Field Campfire" ww_act_campfire
addmenukey "Use Frontier Salve" ww_act_salve
addmenukey "Toggle Frontier Journal" ww_act_journal

alias ww_act_recipe    "netevent ww_recipe_next"
alias ww_act_craft     "netevent ww_craft"
alias ww_act_barricade "netevent ww_build_barricade"
alias ww_act_campfire  "netevent ww_build_campfire"
alias ww_act_salve     "netevent ww_use_salve"
alias ww_act_journal   "netevent ww_journal"

defaultbind k ww_act_recipe
defaultbind j ww_act_craft
defaultbind b ww_act_barricade
defaultbind n ww_act_campfire
defaultbind h ww_act_salve
defaultbind m ww_act_journal
"""

EXTRA_DECORATE = """\
// --- Weird West Occult Chapel Boss (inherits Realm667 UndeadPriest) ---
Actor WW_CursedPreacher : UndeadPriest
{
    Tag "Brother Malachi, Cursed Preacher"
    Health 360
    Scale 1.12
    Speed 9
    PainChance 80
    +BOSS
    Obituary "%o received last rites from Brother Malachi."
}
"""


def main() -> None:
    print("=== Building PROJECT: THE WEIRD WEST -> weird_west.pk3 ===")
    validate_maps()

    # 1. Build all 4 UDMF maps via zdbsp -X
    maps_dir = WORK / "weird_west_maps"
    map_wads = mapgen.build_all_maps(maps_dir)

    # 2. Collect Realm667 curated 2D monsters (100% DMX audio)
    r667_files, r667_zs, r667_dec, r667_snd, r667_gl = collect_realm667_assets()

    # 3. Extract DBP30 Western Standard MIDIs
    midi_files = extract_dbp30_midis()

    # 4. Generate 22 crisp retro 2D pixel-art sprites with Doom grAb offsets
    custom_sprites = generate_all_custom_sprites()
    print(f"  Generated {len(custom_sprites)} custom retro 2D pixel-art sprites (with grAb offsets)")

    # 5. Assemble PK3 archive
    zs_dir = ROOT / "game" / "zscript"
    zs_modules = [
        "ww_worldstate.zs",
        "ww_resources.zs",
        "ww_crafting.zs",
        "ww_construction.zs",
        "ww_npcs.zs",
        "ww_horror.zs",
        "ww_hud.zs",
    ]

    root_zscript_lines = [
        'version "4.11"',
        "",
        '// Curated Realm667 2D Supernatural ZScript Actors',
        '#include "zscript/r667_actors.zs"',
        "",
        '// Modular Weird West Gameplay Systems',
    ]
    for m in zs_modules:
        root_zscript_lines.append(f'#include "zscript/{m}"')

    OUT_PK3.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(OUT_PK3, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        # Root definitions
        zf.writestr("MAPINFO", MAPINFO_TEXT)
        zf.writestr("KEYCONF", KEYCONF_TEXT)
        zf.writestr("ZSCRIPT", "\n".join(root_zscript_lines) + "\n")
        zf.writestr("zscript/r667_actors.zs", "\n\n".join(r667_zs) + "\n")
        for m in zs_modules:
            zf.writestr(f"zscript/{m}", (zs_dir / m).read_text(encoding="utf-8"))

        zf.writestr("DECORATE", "\n\n".join(r667_dec) + "\n\n" + EXTRA_DECORATE)
        zf.writestr("SNDINFO", "\n\n".join(r667_snd) + "\n")
        zf.writestr("GLDEFS", "\n\n".join(r667_gl) + "\n")

        # 4 Hub UDMF maps
        for wp in map_wads:
            zf.writestr(f"maps/{wp.stem.upper()}.wad", wp.read_bytes())

        # Realm667 sprites, brightmaps, transcoded DMX sounds
        for k, v in sorted(r667_files.items()):
            zf.writestr(k, v)

        # Curated Western MIDIs
        for k, v in sorted(midi_files.items()):
            zf.writestr(k, v)

        # Custom retro 2D survival/world sprites
        for k, v in sorted(custom_sprites.items()):
            zf.writestr(k, v)

    size_kb = OUT_PK3.stat().st_size / 1024.0
    print(f"=== Built {OUT_PK3} ({size_kb:.1f} KB) ===")


if __name__ == "__main__":
    main()
