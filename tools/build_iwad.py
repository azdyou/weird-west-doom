#!/usr/bin/env python3
"""
Builds our compact, 100% permissively licensed single-level Doom 1 IWAD:
  /home/user/doom-demo/web/doom-demo.wad

Source assets: Freedoom Phase 1 (freedoom1.wad, BSD-3-Clause).
Custom map:    E1M1: PHOBOS OUTPOST (from tools/e1m1_built.wad).

Prunes E1M2..E4M9 campaign maps, unused campaign music, and old DEMO1..DEMO4 lumps
so the IWAD is strictly ONE LEVEL ONLY and compact for fast browser loading.
Generates authentic PLAYPAL-indexed Doom patch lumps for WILV00 ("PHOBOS OUTPOST"),
M_DOOM ("DOOM DEMO"), TITLEPIC, and CREDIT (with Chocolate Doom & Freedoom credits).
"""
import os
import struct
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FREEDOOM_WAD = "/usr/share/games/doom/freedoom1.wad"
E1M1_PWAD = "/home/user/doom-demo/tools/e1m1_built.wad"
OUT_IWAD = "/home/user/doom-demo/web/doom-demo.wad"

MAP_SUBLUMPS = {
    "THINGS", "LINEDEFS", "SIDEDEFS", "VERTEXES", "SEGS",
    "SSECTORS", "NODES", "SECTORS", "REJECT", "BLOCKMAP",
}


def read_wad(path: str):
    with open(path, "rb") as f:
        data = f.read()
    ident, numlumps, dirofs = struct.unpack_from("<4sII", data, 0)
    lumps = []
    for i in range(numlumps):
        pos, sz, raw_name = struct.unpack_from("<II8s", data, dirofs + i * 16)
        name = raw_name.rstrip(b"\x00").decode("ascii", errors="replace")
        lumps.append((name, data[pos:pos + sz]))
    return ident, lumps


def write_wad(path: str, ident: bytes, lumps: list[tuple[str, bytes]]):
    header_size = 12
    body = bytearray()
    directory = []
    for name, payload in lumps:
        pos = header_size + len(body)
        body += payload
        nb = name.upper().encode("ascii")[:8]
        nb += b"\x00" * (8 - len(nb))
        directory.append((pos, len(payload), nb))
    dirofs = header_size + len(body)
    out = bytearray()
    out += struct.pack("<4sII", ident, len(lumps), dirofs)
    out += body
    for pos, sz, nb in directory:
        out += struct.pack("<II8s", pos, sz, nb)
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "wb") as f:
        f.write(out)


def is_map_marker(name: str) -> bool:
    return len(name) == 4 and name[0] == "E" and name[1].isdigit() and name[2] == "M" and name[3].isdigit()


def decode_patch(raw: bytes, pal: np.ndarray) -> Image.Image:
    w, h, lo, to = struct.unpack_from("<HHhh", raw, 0)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = img.load()
    col_offs = struct.unpack_from(f"<{w}I", raw, 8)
    for x in range(w):
        o = col_offs[x]
        while True:
            topdelta = raw[o]
            if topdelta == 0xFF:
                break
            length = raw[o + 1]
            o += 3
            for y in range(length):
                c = raw[o + y]
                if topdelta + y < h:
                    r, g, b = int(pal[c, 0]), int(pal[c, 1]), int(pal[c, 2])
                    px[x, topdelta + y] = (r, g, b, 255)
            o += length + 1
    return img


def encode_patch(img: Image.Image, pal: np.ndarray, leftoffset: int = 0, topoffset: int = 0) -> bytes:
    """Encode an RGBA Pillow image into a classic Doom column-post patch quantized to PLAYPAL."""
    rgba = np.array(img.convert("RGBA"))
    h, w, _ = rgba.shape
    rgb = rgba[:, :, :3].astype(np.int32)
    alpha = rgba[:, :, 3]

    # Nearest-color quantization to PLAYPAL[0..255]
    # Note: index 247 is often cyan transparency convention in editors, fine in Doom patches since
    # Doom patches encode transparency structurally via post gaps!
    pal32 = pal.astype(np.int32)
    flat_rgb = rgb.reshape(-1, 3)
    # Chunked nearest-neighbor for fast vectorized mapping
    idx_flat = np.empty(flat_rgb.shape[0], dtype=np.uint8)
    chunk = 4096
    for i in range(0, flat_rgb.shape[0], chunk):
        sub = flat_rgb[i:i + chunk]
        diff = sub[:, None, :] - pal32[None, :, :]
        dist = (diff * diff).sum(axis=2)
        idx_flat[i:i + chunk] = np.argmin(dist, axis=1).astype(np.uint8)
    idx_map = idx_flat.reshape(h, w)

    # Encode column posts
    header_len = 8 + 4 * w
    col_data = bytearray()
    col_offsets = []

    for x in range(w):
        col_offsets.append(header_len + len(col_data))
        y = 0
        while y < h:
            # Skip transparent pixels
            while y < h and alpha[y, x] < 128:
                y += 1
            if y >= h:
                break
            run_start = y
            while y < h and alpha[y, x] >= 128 and (y - run_start) < 254:
                y += 1
            run_len = y - run_start
            # Post: topdelta, length, unused_pad, pixels..., unused_pad
            # Note: Doom patch topdelta <= 254 (our graphics are <= 200px tall!)
            col_data.append(run_start)
            col_data.append(run_len)
            col_data.append(0)
            for py in range(run_start, y):
                col_data.append(int(idx_map[py, x]))
            col_data.append(0)
        col_data.append(0xFF)

    out = bytearray()
    out += struct.pack("<HHhh", w, h, leftoffset, topoffset)
    for off in col_offsets:
        out += struct.pack("<I", off)
    out += col_data
    return bytes(out)


def draw_beveled_pixel_text(img: Image.Image, text: str, cx: int, cy: int, scale: int = 2,
                            top_col=(255, 225, 130), mid_col=(220, 120, 35), bot_col=(135, 32, 18),
                            outline_col=(18, 8, 8)):
    """Draw chunky classic 1993 Doom-style beveled pixel font centered at (cx, cy)."""
    # Crisp 5x7 classic bitmap glyphs
    FONT = {
        "A": ["01110","10001","10001","11111","10001","10001","10001"],
        "B": ["11110","10001","10001","11110","10001","10001","11110"],
        "C": ["01111","10000","10000","10000","10000","10000","01111"],
        "D": ["11110","10001","10001","10001","10001","10001","11110"],
        "E": ["11111","10000","10000","11110","10000","10000","11111"],
        "F": ["11111","10000","10000","11110","10000","10000","10000"],
        "G": ["01111","10000","10000","10111","10001","10001","01110"],
        "H": ["10001","10001","10001","11111","10001","10001","10001"],
        "I": ["11111","00100","00100","00100","00100","00100","11111"],
        "J": ["00111","00010","00010","00010","10010","10010","01100"],
        "K": ["10001","10010","10100","11000","10100","10010","10001"],
        "L": ["10000","10000","10000","10000","10000","10000","11111"],
        "M": ["10001","11011","10101","10101","10001","10001","10001"],
        "N": ["10001","11001","10101","10011","10001","10001","10001"],
        "O": ["01110","10001","10001","10001","10001","10001","01110"],
        "P": ["11110","10001","10001","11110","10000","10000","10000"],
        "Q": ["01110","10001","10001","10001","10101","10010","01101"],
        "R": ["11110","10001","10001","11110","10100","10010","10001"],
        "S": ["01111","10000","10000","01110","00001","00001","11110"],
        "T": ["11111","00100","00100","00100","00100","00100","00100"],
        "U": ["10001","10001","10001","10001","10001","10001","01110"],
        "V": ["10001","10001","10001","10001","10001","01010","00100"],
        "W": ["10001","10001","10001","10101","10101","11011","10001"],
        "X": ["10001","10001","01010","00100","01010","10001","10001"],
        "Y": ["10001","10001","01010","00100","00100","00100","00100"],
        "Z": ["11111","00001","00010","00100","01000","10000","11111"],
        "0": ["01110","10011","10101","10101","11001","10001","01110"],
        "1": ["00100","01100","00100","00100","00100","00100","01110"],
        "2": ["01110","10001","00001","00110","01000","10000","11111"],
        "3": ["11110","00001","00001","01110","00001","00001","11110"],
        "4": ["00010","00110","01010","10010","11111","00010","00010"],
        "5": ["11111","10000","11110","00001","00001","10001","01110"],
        "6": ["01110","10000","11110","10001","10001","10001","01110"],
        "7": ["11111","00001","00010","00100","01000","01000","01000"],
        "8": ["01110","10001","10001","01110","10001","10001","01110"],
        "9": ["01110","10001","10001","01111","00001","00001","01110"],
        ":": ["00000","00100","00100","00000","00100","00100","00000"],
        "-": ["00000","00000","00000","11111","00000","00000","00000"],
        "+": ["00000","00100","00100","11111","00100","00100","00000"],
        "/": ["00001","00010","00010","00100","01000","01000","10000"],
        ".": ["00000","00000","00000","00000","00000","01100","01100"],
        "!": ["00100","00100","00100","00100","00100","00000","00100"],
        " ": ["00000","00000","00000","00000","00000","00000","00000"],
    }
    text = text.upper()
    gw = 5 * scale
    gh = 7 * scale
    gap = 1 * scale
    total_w = len(text) * (gw + gap) - gap
    x0 = cx - total_w // 2
    y0 = cy - gh // 2
    px = img.load()
    W, H = img.size

    def paint_rect(rx, ry, rw, rh, col):
        for yy in range(max(0, ry), min(H, ry + rh)):
            for xx in range(max(0, rx), min(W, rx + rw)):
                px[xx, yy] = col + (255,)

    # Outline + drop shadow pass
    for ci, ch in enumerate(text):
        rows = FONT.get(ch, FONT[" "])
        gx = x0 + ci * (gw + gap)
        for ry, row in enumerate(rows):
            for rx, bit in enumerate(row):
                if bit == "1":
                    bx = gx + rx * scale
                    by = y0 + ry * scale
                    paint_rect(bx - 1, by - 1, scale + 2, scale + 2, outline_col)
                    paint_rect(bx + 1, by + 2, scale + 1, scale + 1, outline_col)

    # Vertical gradient beveled fill pass
    for ci, ch in enumerate(text):
        rows = FONT.get(ch, FONT[" "])
        gx = x0 + ci * (gw + gap)
        for ry, row in enumerate(rows):
            for rx, bit in enumerate(row):
                if bit == "1":
                    bx = gx + rx * scale
                    by = y0 + ry * scale
                    t = ry / 6.0
                    if t < 0.5:
                        u = t * 2.0
                        col = tuple(int(top_col[k] * (1 - u) + mid_col[k] * u) for k in range(3))
                    else:
                        u = (t - 0.5) * 2.0
                        col = tuple(int(mid_col[k] * (1 - u) + bot_col[k] * u) for k in range(3))
                    paint_rect(bx, by, scale, scale, col)


def make_custom_graphics(lump_dict: dict, pal: np.ndarray):
    """Build WILV00, M_DOOM, TITLEPIC, and CREDIT graphics quantized cleanly to Doom's PLAYPAL."""
    out = {}

    # 1. WILV00: "PHOBOS OUTPOST" (Intermission level title!)
    wilv = Image.new("RGBA", (180, 18), (0, 0, 0, 0))
    draw_beveled_pixel_text(
        wilv, "PHOBOS OUTPOST", 90, 9, scale=2,
        top_col=(240, 240, 240), mid_col=(185, 185, 195), bot_col=(95, 95, 105),
        outline_col=(15, 10, 10),
    )
    out["WILV00"] = encode_patch(wilv, pal)

    # 2. M_DOOM: Crisp metallic-flame menu header ("DOOM") aligned PIXEL-FOR-PIXEL with TITLEPIC!
    #    Doom draws M_DOOM at (94, 2), so width=132 centers at x=94+66=160 and cy=24 puts it at screen y=26!
    mdoom = Image.new("RGBA", (132, 48), (0, 0, 0, 0))
    draw_beveled_pixel_text(
        mdoom, "DOOM", 66, 24, scale=5,
        top_col=(255, 240, 150), mid_col=(235, 120, 28), bot_col=(165, 28, 16),
        outline_col=(18, 6, 6),
    )
    out["M_DOOM"] = encode_patch(mdoom, pal)

    # 3. TITLEPIC: Seamless 320x200 classic 1993 Doom-styled title screen using
    #    Freedoom's marine scene with feathered Hell-sky header & industrial footer plaque!
    base_title = decode_patch(lump_dict["TITLEPIC"], pal).convert("RGB")
    title_img = base_title.copy()
    px = title_img.load()
    # Seamless feathered dark crimson Hell-sky over upper band (y=0..76) — completely erases old logo!
    for y in range(76):
        for x in range(320):
            r0, g0, b0 = px[x, y]
            # Full crimson cover across the old logo band (y=0..58), smooth vertical fade y=58..76
            if y <= 58:
                alpha_top = 1.0 if (74 <= x <= 246) else max(0.0, 1.0 - max(0, y - 16) / 48.0)
                if 50 <= x < 74:
                    alpha_top = max(alpha_top, (x - 50) / 24.0)
                if 246 < x <= 270:
                    alpha_top = max(alpha_top, (270 - x) / 24.0)
            else:
                v_fade = (76 - y) / 18.0
                h_fade = 1.0 if (74 <= x <= 246) else (
                    max(0.0, (x - 50) / 24.0) if x < 74 else max(0.0, (270 - x) / 24.0)
                )
                alpha_top = v_fade * max(0.35, h_fade)
            alpha_top = min(1.0, max(0.0, alpha_top))
            # Match original Freedoom deep blood-red sky color smoothly
            wave = int(10 * np.sin(x * 0.045 + y * 0.07) + 6 * np.cos(x * 0.09 - y * 0.05))
            noise = ((x * 37 + y * 17) & 7) - 3
            sr = max(65, min(145, 110 + wave + noise - y // 3))
            sg = max(2, min(16, 6 + noise // 2))
            sb = max(2, min(16, 5 + noise // 2))
            px[x, y] = (
                int(r0 * (1 - alpha_top) + sr * alpha_top),
                int(g0 * (1 - alpha_top) + sg * alpha_top),
                int(b0 * (1 - alpha_top) + sb * alpha_top),
            )
    # Gritty metallic-iron footer plaque (y=154..200) cleanly covering old PHASE 1 / version stamps
    for y in range(154, 200):
        for x in range(320):
            if y == 154:
                px[x, y] = (120, 115, 110)  # Top metallic bevel highlight
            elif y == 155:
                px[x, y] = (55, 50, 48)
            elif y == 199:
                px[x, y] = (18, 16, 16)
            else:
                rivet = (y in (160, 194) and (x % 32 in (4, 5)))
                noise = ((x * 23 + y * 41) & 7) - 3
                base = 52 if rivet else (26 + (4 if ((x // 16) + (y // 16)) & 1 else 0))
                px[x, y] = (max(12, base + 4 + noise), max(10, base + noise), max(10, base + noise))

    title_rgba = title_img.convert("RGBA")
    draw_beveled_pixel_text(
        title_rgba, "DOOM", 160, 26, scale=5,
        top_col=(255, 240, 150), mid_col=(235, 120, 28), bot_col=(165, 28, 16),
        outline_col=(18, 6, 6),
    )
    draw_beveled_pixel_text(
        title_rgba, "E1M1: PHOBOS OUTPOST", 160, 169, scale=2,
        top_col=(245, 245, 250), mid_col=(190, 195, 205), bot_col=(105, 110, 120),
        outline_col=(12, 8, 8),
    )
    draw_beveled_pixel_text(
        title_rgba, "ONE-LEVEL PLAYABLE DEMO - PRESS ENTER", 160, 189, scale=1,
        top_col=(255, 215, 110), mid_col=(220, 150, 50), bot_col=(165, 85, 25),
        outline_col=(12, 8, 8),
    )
    out["TITLEPIC"] = encode_patch(title_rgba, pal)

    # 4. CREDIT: Clean classic Doom Victory/Credits screen with proper open-source attribution!
    cred = Image.new("RGBA", (320, 200), (24, 18, 18, 255))
    cpx = cred.load()
    # Subtle textured dark steel backdrop (classic Doom flat feel)
    for y in range(200):
        for x in range(320):
            checker = ((x // 32) + (y // 32)) & 1
            seam = (x % 32 == 0 or y % 32 == 0)
            noise = ((x * 19 + y * 43) & 7) - 3
            base = 22 if seam else (36 if checker else 32)
            cpx[x, y] = (max(10, base + 6 + noise), max(10, base + noise), max(10, base + noise), 255)

    draw_beveled_pixel_text(cred, "CLASSIC DOOM DEMO", 160, 24, scale=2,
                            top_col=(255, 235, 145), mid_col=(230, 115, 30), bot_col=(160, 28, 18))
    draw_beveled_pixel_text(cred, "E1M1: PHOBOS OUTPOST", 160, 48, scale=2,
                            top_col=(235, 240, 245), mid_col=(180, 185, 195), bot_col=(105, 110, 120))
    lines = [
        ("ENGINE: CHOCOLATE DOOM 3.1.1", 78),
        ("COMPILED TO WEBASSEMBLY VIA EMSCRIPTEN", 92),
        ("ASSETS: FREEDOOM PHASE 1 - BSD-3-CLAUSE", 110),
        ("AUDIO: SDL2 MIXER + NUKED OPL3 FM SYNTH", 124),
        ("CUSTOM LEVEL: PHOBOS OUTPOST", 142),
        ("WASD / ARROWS - MOUSE - SPACE / E - 1-7", 164),
        ("PRESS FIRE OR SPACE TO PLAY AGAIN", 184),
    ]
    for txt, yy in lines:
        col_top = (255, 215, 110) if yy >= 164 else (225, 225, 230)
        col_mid = (220, 145, 50) if yy >= 164 else (175, 175, 185)
        col_bot = (155, 75, 20) if yy >= 164 else (115, 115, 125)
        draw_beveled_pixel_text(cred, txt, 160, yy, scale=1, top_col=col_top, mid_col=col_mid, bot_col=col_bot)
    out["CREDIT"] = encode_patch(cred, pal)
    out["HELP2"] = out["CREDIT"]  # Doom 1 Ep 1 Finale Art Screen loads HELP2 in registered mode!

    # Save debug preview PNGs for visual inspection
    os.makedirs("/tmp/demo_gfx", exist_ok=True)
    wilv.save("/tmp/demo_gfx/WILV00.png")
    mdoom.save("/tmp/demo_gfx/M_DOOM.png")
    title_rgba.save("/tmp/demo_gfx/TITLEPIC.png")
    cred.save("/tmp/demo_gfx/CREDIT.png")
    return out


def main():
    ident, base_lumps = read_wad(FREEDOOM_WAD)
    _, e1m1_lumps = read_wad(E1M1_PWAD)
    base_dict = {name: payload for name, payload in base_lumps}

    # Extract PLAYPAL[0] (256 RGB colors)
    playpal = base_dict["PLAYPAL"]
    pal = np.frombuffer(playpal[:768], dtype=np.uint8).reshape(256, 3)

    custom_gfx = make_custom_graphics(base_dict, pal)

    # Customize DEHACKED strings for our Classic DOOM One-Level Demo (and remove vanilla warning line)
    if "DEHACKED" in base_dict:
        deh_lines = base_dict["DEHACKED"].decode("latin1").splitlines()
        deh_overrides = {
            "HUSTR_E1M1": "E1M1: Phobos Outpost",
            "GOTARMOR": "Picked up the armor.",
            "GOTMEGA": "Picked up the MegaArmor!",
            "GOTHTHBONUS": "Picked up a health bonus.",
            "GOTARMBONUS": "Picked up an armor bonus.",
            "GOTSTIM": "Picked up a stimpack.",
            "GOTMEDINEED": "Picked up a medikit that you REALLY need!",
            "GOTMEDIKIT": "Picked up a medikit.",
            "GOTSUPER": "Supercharge!",
            "GOTBLUECARD": "Picked up a blue keycard.",
            "GOTYELWCARD": "Picked up a yellow keycard.",
            "GOTREDCARD": "Picked up a red keycard.",
            "GOTSUIT": "Radiation Shielding Suit",
            "GOTMAP": "Computer Area Map",
            "GOTCLIP": "Picked up a clip.",
            "GOTCLIPBOX": "Picked up a box of bullets.",
            "GOTROCKET": "Picked up a rocket.",
            "GOTROCKBOX": "Picked up a box of rockets.",
            "GOTCELL": "Picked up an energy cell.",
            "GOTCELLBOX": "Picked up an energy cell pack.",
            "GOTSHELLS": "Picked up 4 shotgun shells.",
            "GOTSHELLBOX": "Picked up a box of shotgun shells.",
            "GOTBACKPACK": "Picked up a backpack full of ammo!",
            "GOTBFG9000": "You got the BFG9000! Oh, yes.",
            "GOTCHAINGUN": "You got the chaingun!",
            "GOTCHAINSAW": "A chainsaw! Find some meat!",
            "GOTLAUNCHER": "You got the rocket launcher!",
            "GOTPLASMA": "You got the plasma gun!",
            "GOTSHOTGUN": "You got the shotgun!",
        }
        cleaned_deh = []
        for line in deh_lines:
            # Drop Freedoom's oversized cheat line that triggers vanilla dehacked warning
            if line.strip().startswith("No Clipping 2 ="):
                continue
            key = line.split("=", 1)[0].strip() if "=" in line else ""
            if key in deh_overrides:
                cleaned_deh.append(f"{key} = {deh_overrides[key]}")
            else:
                cleaned_deh.append(line)
        custom_gfx["DEHACKED"] = ("\n".join(cleaned_deh) + "\n").encode("latin1")

    # Keep only essential music lumps for single-level demo
    keep_music = {"D_E1M1", "D_INTRO", "D_INTROA", "D_INTER", "D_VICTOR", "D_BUNNY"}

    new_lumps = []
    i = 0
    n = len(base_lumps)
    e1m1_inserted = False

    while i < n:
        name, payload = base_lumps[i]

        # Skip old campaign maps E1M2..E4M9; replace E1M1 with our custom built level!
        if is_map_marker(name):
            # Advance past map marker and all its sub-lumps
            j = i + 1
            while j < n and base_lumps[j][0] in MAP_SUBLUMPS:
                j += 1
            if name == "E1M1" and not e1m1_inserted:
                new_lumps.extend(e1m1_lumps)
                e1m1_inserted = True
            i = j
            continue

        # Skip old campaign demos (DEMO1..DEMO4) so attract mode never desyncs
        if name in ("DEMO1", "DEMO2", "DEMO3", "DEMO4"):
            i += 1
            continue

        # Prune unused E1M2..E4M9 music lumps to keep WAD compact
        if name.startswith("D_") and name not in keep_music:
            i += 1
            continue

        # Replace custom graphics
        if name in custom_gfx:
            new_lumps.append((name, custom_gfx[name]))
            i += 1
            continue

        new_lumps.append((name, payload))
        i += 1

    assert e1m1_inserted, "Failed to insert E1M1!"
    write_wad(OUT_IWAD, b"IWAD", new_lumps)
    sz_mb = os.path.getsize(OUT_IWAD) / (1024 * 1024)
    print(f"Built single-level IWAD: {OUT_IWAD} ({len(new_lumps)} lumps, {sz_mb:.2f} MB)")


if __name__ == "__main__":
    main()
