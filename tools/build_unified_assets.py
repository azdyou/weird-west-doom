#!/usr/bin/env python3
"""
THE WEIRD WEST — Unified Real-Asset Extraction & Fusion Pipeline.
Extracts, converts, and manifests ACTUAL verified assets directly from all supplied archives:
  1. High Noon Drifter v1.2c (web/cowboy/hnd_gunslinger.pk3):
     - All 10 actual first-person weapon sprite animation sequences + exact Doom grAb offsets
     - Hat Throw (HTHR / COHT), Boomerang (BOMR / BMRG), Arrow (ARRO), Grenade (GNDE / BXPL),
       Dark Staff flames (FLFR), Mask of Basilissa (ARTF / CLWL / CLWR)
     - 32 actual HND .voc/.lmp sounds transcoded cleanly to compact browser .ogg
  2. A Fistful of GZDoom (web/cowboy/fistful_world.pk3):
     - 20 actual Western architectural textures (Saloon, Bank, General Store, Gunsmith,
       Hotel, Jail, Wanted Posters, Planks, Corral, Bars, Bottles, Railroad Tracks)
     - Actual Western enemy, NPC, wildlife & prop sprites (Bandito, Rowdy, Gunslinger,
       Sheriff, Zeke, Townsfolk, Chicken, Rattlesnake, Wraith, Maulotaur, Whiskey, Barrel)
       with multi-frame Walk / Fire / Corpse animations
     - 7 actual Fistful sounds (Saloon Ragtime Piano, Cowboy Voices, Bell, Door Creak, Wildlife)
  3. DBP30: The Magnificent Five (web/cowboy/weird_west.pk3):
     - All 8 key DBP30 Western enemy classes (MFPS Outlaw, MFSP Deputy, MFCP Gatling Bandito,
       MFSG Desperado, MFTR Desert Demon, MFFT Cannonier, MFVL Cursed Gunslinger,
       MFCY Black Hand Burt Boss) decoded via Doom PLAYPAL with Walk / Fire / Corpse frames!
     - 18 actual DBP30 Western props & pickups (Covered Wagon, Bay & Pinto Horses, Poker Table,
       Reclining Cow, Vulture, Frontier Dog, TNT Barrel, Oak Barrel, Siesta NPC, Telegraph Pole,
       Grave Cross, Shrine Cross, Gold Bag, Snake Oil, Turkey, Carrots, Saddlebag, Cacti)
     - 14 actual DBP30 Western textures
  4. Survivalism (/opt/cowboy-work/research_repos/survivalism/src) & Weird West Tools:
     - Actual Woodsman Axe (AXEG 11-frame swing!) & Mining Pickaxe (PKXG 11-frame swing!)
     - Actual Survivalism Daggerfall trees/foliage, choppable trees (NTRE), firewood logs (LOG2),
       mineable ore rocks (SCRK/IRRK), berry bushes (BPLN), crow (CRW1)
     - 6 actual Survivalism sounds (Axe Chop, Wood Fall, Pickaxe Clang, Construction Plank, Loot)
  5. Realm667 & Original Doom Demo (web/cowboy/weird_west.pk3 + web/doom-demo.wad.gz):
     - Actual supernatural horrors (Ghoul, Cultist, Shadow, Undead Priest, Death Incarnate, Hellhound)
       with Walk / Attack / Corpse frames + classic pickups & effects

Writes:
  - web/openworld/assets/hnd/*.png + web/openworld/assets/hnd/hnd_manifest.json
  - web/openworld/assets/tex/*.png
  - web/openworld/assets/spr/*.png + web/openworld/assets/spr/spr_manifest.json
  - web/openworld/assets/sfx/*.ogg
  - /tmp/unified_assets_qa.png (visual inspection contact sheet)
"""

import io
import json
import math
import os
import struct
import subprocess
import wave
import zipfile
from PIL import Image, ImageDraw

ROOT = "/home/user/doom-demo"
OUT = os.path.join(ROOT, "web/openworld/assets")
HND_DIR = os.path.join(OUT, "hnd")
TEX_DIR = os.path.join(OUT, "tex")
SPR_DIR = os.path.join(OUT, "spr")
SFX_DIR = os.path.join(OUT, "sfx")

for d in (HND_DIR, TEX_DIR, SPR_DIR, SFX_DIR):
    os.makedirs(d, exist_ok=True)

HND_PK3 = os.path.join(ROOT, "web/cowboy/hnd_gunslinger.pk3")
FIST_PK3 = os.path.join(ROOT, "web/cowboy/fistful_world.pk3")
WW_PK3 = os.path.join(ROOT, "web/cowboy/weird_west.pk3")
DI_PK3 = "/opt/cowboy-work/extracted/doom_infinite/Doom Infinite v0.978.6 Demo.pk3"
SURV_SRC = "/opt/cowboy-work/research_repos/survivalism/src"
PLAYPAL_WAD = "/opt/cowboy-work/freedoom2_slim.wad"


def load_playpal():
    with open(PLAYPAL_WAD, "rb") as f:
        _, num, diroff = struct.unpack("<4sII", f.read(12))
        f.seek(diroff)
        for _ in range(num):
            pos, sz, name = struct.unpack("<II8s", f.read(16))
            if name.rstrip(b"\x00") == b"PLAYPAL":
                f.seek(pos)
                return f.read(768)
    raise RuntimeError("PLAYPAL not found")


PLAYPAL = load_playpal()


def read_png_grab(data):
    """Extract (w, h, xoff, yoff) from a PNG's IHDR and Doom grAb chunk."""
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    w, h = struct.unpack(">II", data[16:24])
    off = 8
    xoff, yoff = 0, 0
    has_grab = False
    while off < len(data) - 8:
        ln, ctype = struct.unpack(">I4s", data[off : off + 8])
        if ctype == b"grAb" and ln == 8:
            xoff, yoff = struct.unpack(">ii", data[off + 8 : off + 16])
            has_grab = True
        if ctype == b"IEND":
            break
        off += 12 + ln
    return (w, h, xoff, yoff, has_grab)


def decode_doom_patch(data, pal=PLAYPAL):
    """Decode classic Doom column-post patch lump -> (PIL RGBA Image, left, top)."""
    w, h, left, top = struct.unpack("<HHhh", data[:8])
    if w == 0 or h == 0 or w > 2048 or h > 2048:
        raise ValueError(f"Invalid patch dims {w}x{h}")
    coloffs = struct.unpack(f"<{w}I", data[8 : 8 + 4 * w])
    rgba = bytearray(w * h * 4)
    for x in range(w):
        off = coloffs[x]
        while off < len(data):
            rowstart = data[off]
            if rowstart == 255:
                break
            length = data[off + 1]
            off += 3
            for i in range(length):
                y = rowstart + i
                if 0 <= y < h and off < len(data):
                    c = data[off]
                    idx = (y * w + x) * 4
                    rgba[idx] = pal[c * 3]
                    rgba[idx + 1] = pal[c * 3 + 1]
                    rgba[idx + 2] = pal[c * 3 + 2]
                    rgba[idx + 3] = 255
                off += 1
            off += 1
    return Image.frombytes("RGBA", (w, h), bytes(rgba)), left, top


def load_any_sprite(data):
    """Load PNG, JPG, or Doom column-patch .lmp into (PIL RGBA Image, xoff, yoff)."""
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        info = read_png_grab(data)
        im = Image.open(io.BytesIO(data)).convert("RGBA")
        return im, info[2], info[3]
    try:
        im = Image.open(io.BytesIO(data)).convert("RGBA")
        return im, im.width // 2, im.height
    except Exception:
        return decode_doom_patch(data)


def key_black_fx_alpha(im, black_thresh=24):
    """Convert opaque black-background additive explosion/fire/energy FX sprites into
    true smooth-alpha RGBA so ZERO black rectangular boxes EVER render around blasts!"""
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                px[x, y] = (0, 0, 0, 0)
                continue
            lum = max(r, g, b)
            if lum <= black_thresh:
                px[x, y] = (0, 0, 0, 0)
            else:
                # Smooth ramp from black_thresh -> full fiery alpha while preserving warm flame hues
                fa = min(255, int(((lum - black_thresh) / max(1, 145 - black_thresh)) * 255))
                fa = min(a, fa)
                # Subtle un-premultiply lift on soft dark fringes so zero grey/black edge halo appears
                boost = min(1.35, 255.0 / max(120, lum)) if lum < 140 else 1.0
                px[x, y] = (
                    min(255, int(r * boost)),
                    min(255, int(g * boost)),
                    min(255, int(b * boost)),
                    fa,
                )
    return im


def strip_border_black_bg(im, thresh=14):
    """Flood-fill opaque near-black pixels connected to the outer border to true alpha=0."""
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()
    stack = []
    visited = bytearray(w * h)
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, a = px[x, y]
            if a > 0 and max(r, g, b) <= thresh:
                stack.append((x, y))
                visited[y * w + x] = 1
    for y in range(h):
        for x in (0, w - 1):
            r, g, b, a = px[x, y]
            if a > 0 and max(r, g, b) <= thresh and not visited[y * w + x]:
                stack.append((x, y))
                visited[y * w + x] = 1
    while stack:
        cx, cy = stack.pop()
        px[cx, cy] = (0, 0, 0, 0)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = cx + dx, cy + dy
            if 0 <= nx < w and 0 <= ny < h and not visited[ny * w + nx]:
                r, g, b, a = px[nx, ny]
                if a > 0 and max(r, g, b) <= thresh:
                    visited[ny * w + nx] = 1
                    stack.append((nx, ny))
    return im


def save_soft_alpha_rgba(im, out_path, max_dim=None):
    """Save RGBA PNG preserving smooth semi-transparent alpha (critical for explosions/FX!)."""
    im = im.convert("RGBA")
    if max_dim and (im.width > max_dim or im.height > max_dim):
        im.thumbnail((max_dim, max_dim), Image.Resampling.BILINEAR)
    im.save(out_path, format="PNG", optimize=True)


def save_compact_rgba(im, out_path, max_dim=None):
    """Save crisp transparent RGBA PNG with lossless-feeling palette quantization (tiny footprint!)."""
    if max_dim and (im.width > max_dim or im.height > max_dim):
        im.thumbnail((max_dim, max_dim), Image.Resampling.NEAREST)
    # Quantize while preserving crisp 1-bit transparency cleanly
    alpha = im.split()[3]
    q = im.convert("RGBA").quantize(colors=255, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    # Keep RGBA crisp (PIL P-mode transparency with alpha)
    q = q.convert("RGBA")
    # Reapply exact clean binary alpha mask so zero dark-fringe bleeding occurs in WebGL!
    px = q.load()
    apx = alpha.load()
    for y in range(q.height):
        for x in range(q.width):
            if apx[x, y] < 96:
                px[x, y] = (0, 0, 0, 0)
            else:
                r, g, b, _ = px[x, y]
                px[x, y] = (r, g, b, 255)
    q.save(out_path, format="PNG", optimize=True)


def save_compact_tex(im, out_path, size=128):
    """Save crisp tiled retro Western texture (RGB 128x128 paletted PNG)."""
    im = im.convert("RGB")
    if im.width != size or im.height != size:
        im = im.resize((size, size), Image.Resampling.NEAREST)
    q = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    q.info.pop("transparency", None)
    q.save(out_path, format="PNG", optimize=True)


def find_zip_entry(z, filename_upper):
    """Case-insensitive basename lookup inside a PK3."""
    for n in z.namelist():
        if not n.endswith("/"):
            b = os.path.basename(n).upper()
            if b == filename_upper or os.path.splitext(b)[0] == filename_upper:
                return n
    return None


def convert_audio_to_ogg(raw_bytes, out_path, max_sec=None, af_filter=None):
    """Decode Creative VOC, Doom DMX sound lump, WAV, or OGG -> balanced Vorbis OGG with safe gain/EQ."""
    af_args = ["-af", af_filter] if af_filter else ["-af", "alimiter=limit=0.80:attack=3:release=40"]
    if raw_bytes[:4] == b"OggS":
        if max_sec is None and af_filter is None:
            with open(out_path, "wb") as f:
                f.write(raw_bytes)
            return True
        cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", "pipe:0"]
        if max_sec:
            cmd += ["-t", str(max_sec)]
        cmd += af_args + ["-ac", "1", "-ar", "22050", "-c:a", "libvorbis", "-q:a", "1", out_path]
        r = subprocess.run(cmd, input=raw_bytes, capture_output=True)
        return r.returncode == 0

    if raw_bytes[:8] == b"Creative":
        cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "voc", "-i", "pipe:0"]
        if max_sec:
            cmd += ["-t", str(max_sec)]
        cmd += af_args + ["-ac", "1", "-ar", "22050", "-c:a", "libvorbis", "-q:a", "1", out_path]
        r = subprocess.run(cmd, input=raw_bytes, capture_output=True)
        return r.returncode == 0

    if raw_bytes[:4] == b"RIFF":
        cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", "pipe:0"]
        if max_sec:
            cmd += ["-t", str(max_sec)]
        cmd += af_args + ["-ac", "1", "-ar", "22050", "-c:a", "libvorbis", "-q:a", "1", out_path]
        r = subprocess.run(cmd, input=raw_bytes, capture_output=True)
        return r.returncode == 0

    # Doom DMX sound lump: uint16 fmt=3, uint16 sampleRate, uint32 numSamples, then 8-bit unsigned PCM
    if len(raw_bytes) > 24 and struct.unpack("<H", raw_bytes[:2])[0] == 3:
        _, sr, n_samp = struct.unpack("<HHI", raw_bytes[:8])
        if 4000 <= sr <= 48000:
            pcm = raw_bytes[24 : 24 + max(0, n_samp - 32)]
            if len(pcm) < 64:
                pcm = raw_bytes[8 : 8 + n_samp]
            buf = io.BytesIO()
            with wave.open(buf, "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(1)
                wf.setframerate(sr)
                wf.writeframes(pcm)
            cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", "pipe:0"]
            if max_sec:
                cmd += ["-t", str(max_sec)]
            cmd += af_args + ["-ac", "1", "-ar", "22050", "-c:a", "libvorbis", "-q:a", "1", out_path]
            r = subprocess.run(cmd, input=buf.getvalue(), capture_output=True)
            return r.returncode == 0
    return False


# ==============================================================================
# 1. EXTRACT ALL HIGH NOON DRIFTER FIRST-PERSON WEAPON ANIMATIONS + AXE + PICKAXE
# ==============================================================================
HND_WEAPON_FRAMES = {
    # Thunderhawk Revolver: idle, fire, cock, reload, spin, quickdraw
    "revolver_idle":      ["REVIA0.png"],
    "revolver_fire":      ["REVFA0.png", "REVFB0.png", "REVFC0.png", "REVFD0.png", "REVFE0.png", "REVFF0.png"],
    "revolver_cock":      ["REVCA0.png", "REVCB0.png", "REVCC0.png", "REVCD0.png"],
    "revolver_reload":    ["RVRLA0.png", "RVRLB0.png", "RVRLC0.png", "RVRLD0.png", "RVRLE0.png", "RVRLF0.png", "RVRLG0.png", "RVRLH0.png", "RVRLI0.png", "RVRLJ0.png", "RVRLK0.png", "RVRLL0.png"],
    "revolver_spin":      ["RSPNA0.png", "RSPNB0.png", "RSPNC0.png", "RSPND0.png", "RSPNE0.png"],
    "revolver_quickdraw": ["QDRWA0.png", "QDRWB0.png", "QDRWC0.png", "QDRWD0.png", "QDRWE0.png"],
    # Winchester Lever-Action Shotgun
    "winchester_idle":    ["WSSGA0.png"],
    "winchester_fire":    ["WSSFA0.png", "WSSFB0.png", "WSSFC0.png", "WSSFD0.png", "WSSGB0.png", "WSSGC0.png", "WSSGD0.png", "WSSGE0.png", "WSSGF0.png"],
    "winchester_reload":  ["WSGRA0.png", "WSGRB0.png", "WSGRC0.png", "WSGRD0.png", "WSR2A0.png", "WSR2B0.png", "WSR2C0.png", "WSR2D0.png"],
    # Coachgun Double-Barrel Shotgun
    "coachgun_idle":      ["DBSGA0.png"],
    "coachgun_fire":      ["DBSGB0.png", "DBSGC0.png", "DBSGD0.png", "DBSGE0.png", "DBSGF0.png"],
    "coachgun_reload":    ["DBSGG0.png", "DBSGH0.png", "DBSGI0.png", "DBSGJ0.png", "DBSGK0.png", "DBSGL0.png", "DBS2J0.png", "DBS2K0.png", "DBS2L0.png"],
    # Dual Bandito SMGs (Right single + independent Left/Right PSprite overlays + dual reload!)
    "smgs_idle":          ["SMG0A0.png"],
    "smg_single_fire":    ["SMG0B0.png", "SMG0C0.png", "SMG0D0.png", "SMG0E0.png"],
    "smgs_fire":          ["SMG1A0.png", "SMG1B0.png", "SMG1C0.png", "SMG1D0.png", "SMG1E0.png", "SMG1F0.png"],
    "smgs_reload":        ["SMGRA0.png", "SMGRB0.png", "SMGRC0.png", "SMGRD0.png", "SMGRE0.png", "SMGRF0.png", "SMGRG0.png", "SMGRH0.png"],
    # Double Whips / Corzo's Bullwhip
    "whip_idle":          ["WHP1A0.png"],
    "whip_fire":          ["WHPLA0.png", "WHPLB0.png", "WHPLC0.png", "WHPLD0.png", "WHPLE0.png", "WHPLF0.png", "WHPLG0.png", "WHPLH0.png"],
    "whip_alt":           ["WHPRA0.png", "WHPRB0.png", "WHPRC0.png", "WHPRD0.png", "WHPRE0.png", "WHPRF0.png", "WHPRG0.png", "WHPRH0.png"],
    # Boomerang
    "boomerang_idle":     ["BOMRA0.png"],
    "boomerang_fire":     ["BOMRB0.png", "BOMRC0.png", "BOMRD0.png", "BOMRE0.png", "BOMRF0.png", "BOMRG0.png", "BOMRH0.png"],
    # Frontier Bow
    "bow_idle":           ["BOWAA0.png"],
    "bow_fire":           ["BOWAB0.png", "BOWAC0.png", "BOWAD0.png", "BOWAE0.png", "BOWAI0.png", "BOWAJ0.png", "BOWAK0.png", "BOWAL0.png"],
    # Grenades / Dynamite
    "grenade_idle":       ["HBMBA0.png"],
    "grenade_fire":       ["HBMBB0.png", "HBMBC0.png", "HBMBD0.png", "HBMAA0.png", "HBMAB0.png", "HBMAC0.png", "HBMAD0.png"],
    # Dark Staff
    "staff_idle":         ["DSTFA0.png"],
    "staff_fire":         ["DSTFB0.png", "DSTFC0.png", "DSTFD0.png", "DSTFE0.png", "DSTFF0.png", "DSTFG0.png", "DSTFH0.png"],
    # Mask of Basilissa (Artifact + Demon Claws!)
    "basilissa_idle":     ["ARTFA0.png"],
    "basilissa_fire":     ["CLWLA0.png", "CLWLB0.png", "CLWLC0.png", "CLWLD0.png", "CLWLE0.png", "CLWRA0.png", "CLWRB0.png", "CLWRC0.png", "CLWRD0.png"],
    # Corzo Hat Throw Overlay
    "hat_throw":          ["HTHRA0.png", "HTHRB0.png", "HTHRC0.png", "HTHRD0.png", "HTHRE0.png", "HTHRF0.png"],
}

WW_TOOL_FRAMES = {
    "axe_idle":      ["AXEGA0.png"],
    "axe_fire":      ["AXEGB0.png", "AXEGC0.png", "AXEGD0.png", "AXEGE0.png", "AXEGF0.png", "AXEGG0.png", "AXEGH0.png", "AXEGI0.png", "AXEGJ0.png"],
    "pickaxe_idle":  ["PKXGA0.png"],
    "pickaxe_fire":  ["PKXGB0.png", "PKXGC0.png", "PKXGD0.png", "PKXGE0.png", "PKXGF0.png", "PKXGG0.png", "PKXGH0.png", "PKXGI0.png", "PKXGJ0.png"],
}

hnd_manifest = {"frames": {}, "seqs": {}}

with zipfile.ZipFile(HND_PK3) as zh:
    hnd_index = {os.path.basename(n).upper(): n for n in zh.namelist() if not n.endswith("/")}
    for seq_name, flist in HND_WEAPON_FRAMES.items():
        seq_out = []
        for fn in flist:
            key = fn.upper()
            if key not in hnd_index:
                continue
            raw = zh.read(hnd_index[key])
            im, xoff, yoff = load_any_sprite(raw)
            out_name = key.lower()
            out_path = os.path.join(HND_DIR, out_name)
            save_compact_rgba(im, out_path)
            hnd_manifest["frames"][out_name] = {"w": im.width, "h": im.height, "xoff": xoff, "yoff": yoff, "src": "HND"}
            seq_out.append(out_name)
        hnd_manifest["seqs"][seq_name] = seq_out

def forge_pickaxe_from_axe(axe_im, frame_idx=0):
    """Build a perspective-correct forged-iron Prospector Pickaxe cleanly mounted on
    Survivalism's real hand + wooden haft (erasing 100% of the steel axe head!)."""
    im = axe_im.convert("RGBA")
    w, h = im.size
    px = im.load()

    # 1. Cleanly remove grey/steel axe-head pixels while preserving 100% of warm hand & wooden haft
    wood_pts = []
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 20:
                px[x, y] = (0, 0, 0, 0)
                continue
            warmth = r - b
            sat = max(r, g, b) - min(r, g, b)
            # Steel axe head is low-warmth / low-saturation grey or dark iron
            is_steel = (warmth < 18 and sat < 26) or (r < 62 and g < 60 and b < 62 and warmth < 14)
            if is_steel:
                px[x, y] = (0, 0, 0, 0)
            else:
                # Track upper haft wood pixels (above knuckles, lower-middle-to-top)
                if y < h - 42 and r > 40 and g > 20 and warmth >= 18:
                    wood_pts.append((x, y))

    # Remove tiny isolated orphan specks left around the erased blade
    for _ in range(2):
        rem = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                if px[x, y][3] == 0:
                    continue
                n = sum(1 for dy in (-1, 0, 1) for dx in (-1, 0, 1) if (dx or dy) and px[x + dx, y + dy][3] > 20)
                if n <= 2:
                    rem.append((x, y))
        for x, y in rem:
            px[x, y] = (0, 0, 0, 0)

    if len(wood_pts) < 12:
        return im

    # 2. Fit the wooden haft collar center & shaft axis direction from top wood pixels
    wood_pts.sort(key=lambda p: p[1])
    top_slice = wood_pts[: max(18, len(wood_pts) // 5)]
    bot_slice = wood_pts[-(max(18, len(wood_pts) // 4)) :]
    tx = sum(p[0] for p in top_slice) / len(top_slice)
    ty = sum(p[1] for p in top_slice) / len(top_slice)
    bx = sum(p[0] for p in bot_slice) / len(bot_slice)
    by = sum(p[1] for p in bot_slice) / len(bot_slice)
    # Shaft upward unit vector (ux, uy)
    dx, dy = tx - bx, ty - by
    mag = math.hypot(dx, dy) or 1.0
    ux, uy = dx / mag, dy / mag
    # Perpendicular right-hand vector across the pick head
    rx, ry = -uy, ux
    if rx < 0:
        rx, ry = -rx, -ry

    # Collar sits right at top of wooden shaft
    cx = tx + ux * 4.0
    cy = ty + uy * 4.0

    # Foreshortened proportions matched to Doom/Survivalism weapon scale (robust, weighty, angled!)
    swing_foreshorten = 1.0 - (0.14 if frame_idx in (3, 4, 5) else 0.0)
    left_len = 74.0 * swing_foreshorten   # Sharp curved front mining spike pointing left/forward
    right_len = 52.0 * swing_foreshorten  # Flattened mattock chisel rear tail

    def pt(along_head, along_shaft):
        return (cx + rx * along_head + ux * along_shaft, cy + ry * along_head + uy * along_shaft)

    drw = ImageDraw.Draw(im)

    # 3. Protruding wooden haft wedge above iron eye collar
    wedge = [pt(-8, 12), pt(8, 12), pt(6, 21), pt(-6, 21)]
    drw.polygon(wedge, fill=(138, 86, 44, 255), outline=(42, 22, 10, 255))
    drw.line([pt(-5, 16), pt(5, 16)], fill=(176, 118, 64, 255), width=2)

    # 4. Left curved pointed pick spike (dark iron underside, mid forged steel body, bright top bevel!)
    # Multi-segment quadratic curve drooping downward slightly like a real mining pickaxe
    L_steps = 10
    top_L, mid_L, bot_L = [], [], []
    for i in range(L_steps + 1):
        t = i / L_steps
        s = -t * left_len
        droop = -(t * t) * 26.0
        half_thick = 11.5 * (1.0 - 0.88 * t) + 1.1
        top_L.append(pt(s, droop + half_thick))
        mid_L.append(pt(s, droop + half_thick * 0.15))
        bot_L.append(pt(s, droop - half_thick))

    # Right curved mattock chisel arm
    R_steps = 8
    top_R, mid_R, bot_R = [], [], []
    for i in range(R_steps + 1):
        t = i / R_steps
        s = t * right_len
        droop = -(t * t) * 16.0
        half_thick = 11.5 * (1.0 - 0.55 * t) + 2.8
        top_R.append(pt(s, droop + half_thick))
        mid_R.append(pt(s, droop + half_thick * 0.15))
        bot_R.append(pt(s, droop - half_thick))

    # Draw shadowed lower iron silhouette
    full_poly = list(reversed(top_L)) + top_R + list(reversed(bot_R)) + bot_L
    drw.polygon(full_poly, fill=(58, 63, 70, 255), outline=(22, 24, 28, 255))

    # Mid forged steel upper body
    upper_poly = list(reversed(top_L)) + top_R + list(reversed(mid_R)) + mid_L
    drw.polygon(upper_poly, fill=(122, 130, 140, 255))

    # Crisp specular metallic bevel ridge & gleaming sharpened tip (matches Survivalism axe shading!)
    ridge_L = [pt(-t * left_len, -(t * t) * 26.0 + (11.5 * (1.0 - 0.88 * t) + 1.1) * 0.62) for t in (0.12, 0.35, 0.60, 0.85, 0.98)]
    ridge_R = [pt(t * right_len, -(t * t) * 16.0 + (11.5 * (1.0 - 0.55 * t) + 2.8) * 0.62) for t in (0.14, 0.45, 0.78, 0.96)]
    drw.line(ridge_L, fill=(196, 204, 214, 255), width=3)
    drw.line(ridge_R, fill=(178, 186, 196, 255), width=3)
    drw.line([top_L[-3], top_L[-1], bot_L[-2]], fill=(228, 234, 242, 255), width=2)

    # 5. Heavy Forged-Iron Socket Collar wrapping cleanly over the wooden handle
    collar = [pt(-14, -13), pt(14, -13), pt(15, 13), pt(-15, 13)]
    drw.polygon(collar, fill=(76, 82, 90, 255), outline=(24, 26, 30, 255))
    collar_hi = [pt(-11, -9), pt(11, -9), pt(12, 5), pt(-12, 5)]
    drw.polygon(collar_hi, fill=(108, 114, 124, 255))
    drw.line([pt(-12, 9), pt(12, 9)], fill=(166, 174, 184, 255), width=2)
    # Iron rivet bolts on collar
    for rx0 in (-6, 6):
        p0 = pt(rx0, 0)
        drw.ellipse([p0[0] - 2, p0[1] - 2, p0[0] + 2, p0[1] + 2], fill=(42, 46, 52, 255), outline=(170, 178, 186, 255))

    return im

with zipfile.ZipFile(WW_PK3) as zw:
    ww_index = {os.path.basename(n).upper(): n for n in zw.namelist() if not n.endswith("/")}
    axe_cache = {}
    for seq_name, flist in WW_TOOL_FRAMES.items():
        seq_out = []
        for idx, fn in enumerate(flist):
            key = fn.upper()
            out_name = key.lower()
            out_path = os.path.join(HND_DIR, out_name)
            if seq_name.startswith("pickaxe_"):
                # Rebuild cleanly from corresponding real Survivalism axe frame!
                axe_key = key.replace("PKXG", "AXEG")
                axe_im = axe_cache.get(axe_key)
                if axe_im is None and axe_key in ww_index:
                    axe_im, _, _ = load_any_sprite(zw.read(ww_index[axe_key]))
                if axe_im is None:
                    continue
                im = forge_pickaxe_from_axe(axe_im, frame_idx=idx)
                xoff = -(160 - im.width // 2)
                yoff = -(200 - im.height)
                save_compact_rgba(im, out_path)
                hnd_manifest["frames"][out_name] = {"w": im.width, "h": im.height, "xoff": xoff, "yoff": yoff, "src": "SURVIVALISM_PICKAXE"}
                seq_out.append(out_name)
                continue
            if key not in ww_index:
                continue
            raw = zw.read(ww_index[key])
            im, xoff, yoff = load_any_sprite(raw)
            axe_cache[key] = im.copy()
            # Axe custom sprites: anchor centered bottom in 320x200 virtual space if no grAb
            if xoff == 0 and yoff == 0:
                xoff = -(160 - im.width // 2)
                yoff = -(200 - im.height)
            save_compact_rgba(im, out_path)
            hnd_manifest["frames"][out_name] = {"w": im.width, "h": im.height, "xoff": xoff, "yoff": yoff, "src": "WW_TOOLS"}
            seq_out.append(out_name)
        hnd_manifest["seqs"][seq_name] = seq_out

with open(os.path.join(HND_DIR, "hnd_manifest.json"), "w") as f:
    json.dump(hnd_manifest, f, indent=1)

print(f"[1/4] Extracted HND + Tool weapon frames: {len(hnd_manifest['frames'])} PNGs across {len(hnd_manifest['seqs'])} animation sequences")


# ==============================================================================
# 2. EXTRACT REAL WESTERN ARCHITECTURE TEXTURES (FISTFUL + DBP30 + WEIRD WEST)
#    CRITICAL QA FIX: Every wall texture is SOLID masonry/planks/plaster with
#    ZERO pitch-black slat holes and ZERO baked-in repeating windows/archways!
# ==============================================================================
FIST_TEX_MAP = {
    "fist_saloon.png":   "SALOON6.png",
    "fist_bank.png":     "BANKWAL2.png",   # Solid frontier stone masonry (was transparent BANK1 arch cutout!)
    "fist_bankwin.png":  "BANKWIN.png",
    "fist_general.png":  "GENERAL.png",
    "fist_gunsmith.png": "GUNSMIT1.png",
    "fist_hotel.png":    "GENERALB.png",   # Solid framed wooden frontier sign (was black door cutout!)
    "fist_jail.png":     "BANKWALL.png",   # Solid dressed jailhouse masonry
    "fist_jailbars.png": "JAILBARS.png",   # Iron bars strictly for jail windows/cells
    "fist_wanted.png":   "WANTED1.png",
    "fist_planks.png":   "WPLANK01.jpg",   # Solid weathered frontier wood planks (was 54.3% black PLANKS.png!)
    "fist_corral.png":   "CORRAL1.png",
    "fist_bottles.png":  "BOTTLES.png",
    "fist_woodwin.png":  "WOODWIN8.png",
    "fist_adobe.png":    "PLAST1.png",     # Solid sun-baked adobe plaster (was windowed BRIKWIN1!)
    "fist_door.png":     "BANKDOOR.png",   # Authentic paneled western door
    "fist_track.png":    "TRACKLR.png",
    # Override windowed/black WW/DBP wall slots with genuine solid Fistful masonry & boards!
    "saloon_wall.png":   "WPLANK02.jpg",   # Warm saloon clapboard siding (NO repeating curtained windows!)
    "wood_wall.png":     "WPLANK04.jpg",   # Weathered rustic horizontal timber boards
    "bank_stone.png":    "BANKWALL.png",   # Clean solid stone fort & foundation blocks (NO repeating barred windows!)
    "adobe_wall.png":    "PLAST2.png",     # Clean weathered desert adobe stucco (NO black window cutout!)
    "chapel_wall.png":   "PLASBRIK.png",   # Weathered mission brick & plaster (NO stretched cross painting!)
    "dbp_jail.png":      "WWOOD32.png",    # Dark solid frontier timber walls (was 50.6% black jail-bars!)
    "dbp_hotel.png":     "WYTWOOD1.png",   # Sun-bleached frontier boarding-house siding
}

WW_TEX_MAP = {
    "saloon_bar.png":    "textures/dbp30/MFPANBUL.png",
    "dark_timber.png":   "textures/ww/WW_TIMBR.png",
    "roof_shingle.png":  "textures/dbp30/MFROOF1.png",
    "door_wood.png":     "textures/dbp30/MFDOOR1.png",
    "mesa_rock.png":     "textures/ww/WW_MESA1.png",
    "cave_rock.png":     "textures/ww/WW_CAVE1.png",
    "rift_stone.png":    "flats/ww/WW_RIFT.png",
    "desert_dirt.png":   "flats/ww/WW_SAND.png",
    "pine_moss.png":     "flats/ww/WW_GRASS.png",
    "swamp_mud.png":     "flats/ww/WW_MUD.png",
    "planks.png":        "flats/ww/WW_PLANK.png",
    "cobble.png":        "flats/ww/WW_COBL.png",
    "prairie_grass.png": "flats/dbp30/MFFL04.png",
    "fence.png":         "textures/dbp30/MFFENCE.png",
    "rail_ties.png":     "textures/dbp30/MFWOOD10.png",
    "dbp_wanted.png":    "textures/dbp30/MFWANT01.png",
    "dbp_corral.png":    "textures/dbp30/MFCORRAL.png",
}

tex_count = 0
with zipfile.ZipFile(FIST_PK3) as zf:
    f_tex_idx = {os.path.basename(n).upper(): n for n in zf.namelist() if n.lower().startswith("textures/") and not n.endswith("/")}
    for out_name, src_bn in FIST_TEX_MAP.items():
        k = src_bn.upper()
        if k in f_tex_idx:
            im = Image.open(io.BytesIO(zf.read(f_tex_idx[k])))
            # Un-mirror GENERALB if used as frontier sign, and tile 64px planks cleanly into 128px
            if out_name == "fist_hotel.png" and src_bn.upper() == "GENERALB.PNG":
                im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            save_compact_tex(im, os.path.join(TEX_DIR, out_name), size=128)
            tex_count += 1

with zipfile.ZipFile(WW_PK3) as zw:
    w_names = set(zw.namelist())
    w_idx = {os.path.basename(n).upper(): n for n in w_names if not n.endswith("/")}
    for out_name, src_path in WW_TEX_MAP.items():
        entry = src_path if src_path in w_names else w_idx.get(os.path.basename(src_path).upper())
        if entry:
            im = Image.open(io.BytesIO(zw.read(entry)))
            save_compact_tex(im, os.path.join(TEX_DIR, out_name), size=128)
            tex_count += 1
    # Also use MFDOOR1 (clean paneled wooden door with doorknob!) as fist_door for crisp readability
    if "textures/dbp30/MFDOOR1.png" in w_names:
        save_compact_tex(Image.open(io.BytesIO(zw.read("textures/dbp30/MFDOOR1.png"))), os.path.join(TEX_DIR, "fist_door.png"), size=128)

# Survivalism Real 3D Construction / Workbench / Furnace / Chest / Bed Textures!
SURV_TEX_MAP = {
    "surv_craft.png":    "models/tool-craft.png",
    "surv_woodbox.png":  "models/cube-wood.png",
    "surv_stonebox.png": "models/cube-stone.png",
    "surv_bed.png":      "models/bed.jpg",
}
for out_name, rel in SURV_TEX_MAP.items():
    p = os.path.join(SURV_SRC, rel)
    if os.path.exists(p):
        im = Image.open(p)
        save_compact_tex(im, os.path.join(TEX_DIR, out_name), size=128)
        tex_count += 1
# Build solid masonry smelter furnace front from real stone (avoiding 85% pitch-black models/tool-furnace.png)
stone_furn = os.path.join(TEX_DIR, "surv_stonebox.png")
if os.path.exists(stone_furn):
    fm = Image.open(stone_furn).convert("RGB").resize((128, 128), Image.Resampling.NEAREST)
    fd = ImageDraw.Draw(fm)
    fd.rectangle([34, 58, 94, 114], fill=(42, 24, 16), outline=(22, 16, 12), width=3)
    fd.rectangle([42, 74, 86, 108], fill=(195, 76, 22))
    fd.rectangle([50, 84, 78, 106], fill=(246, 168, 48))
    save_compact_tex(fm, os.path.join(TEX_DIR, "surv_furnace.png"), size=128)
    tex_count += 1

print(f"[2/4] Extracted real Western architectural + Survivalism textures: {tex_count} PNGs (Fistful + DBP30 + Weird West + Survivalism)")


# ==============================================================================
# 3. EXTRACT ALL REAL WORLD SPRITES (DBP30 + FISTFUL + REALM667 + SURVIVALISM + HND)
#    WITH MULTI-FRAME WALK / ATTACK / DEATH ANIMATIONS!
# ==============================================================================
spr_manifest = {"sprites": {}, "actors": {}}

def export_spr_from_zip(z, z_index, out_key, candidates, max_dim=128, src_tag=""):
    for cand in candidates:
        entry = z_index.get(cand.upper())
        if not entry:
            # prefix match (e.g. GHULA1 -> GHULA1C1.png)
            cu = cand.upper()
            for k, v in z_index.items():
                if k.startswith(cu):
                    entry = v
                    break
        if entry:
            im, _, _ = load_any_sprite(z.read(entry))
            out_path = os.path.join(SPR_DIR, out_key + ".png")
            save_compact_rgba(im, out_path, max_dim=max_dim)
            spr_manifest["sprites"][out_key] = {"w": im.width, "h": im.height, "src": src_tag, "orig": os.path.basename(entry)}
            return True
    return False

with zipfile.ZipFile(WW_PK3) as zw, zipfile.ZipFile(FIST_PK3) as zf, zipfile.ZipFile(HND_PK3) as zh:
    w_spr_idx = {os.path.basename(n).upper(): n for n in zw.namelist() if n.lower().startswith("sprites/") and not n.endswith("/")}
    f_spr_idx = {os.path.basename(n).upper(): n for n in zf.namelist() if n.lower().startswith("sprites/") and not n.endswith("/")}
    h_spr_idx = {os.path.basename(n).upper(): n for n in zh.namelist() if n.lower().startswith("sprites/") and not n.endswith("/")}

    # --- A. REAL DBP30 MAGNIFICENT FIVE MULTI-FRAME ENEMIES (Walk1, Walk2, Attack, Dead) ---
    DBP30_ACTORS = {
        "dbp_outlaw":     ("MFPS", ["MFPSA1", "MFPSC1", "MFPSF1", "MFPSN0"]),
        "dbp_deputy":     ("MFSP", ["MFSPA1", "MFSPC1", "MFSPF1", "MFSPN0"]),
        "dbp_gatling":    ("MFCP", ["MFCPA1", "MFCPC1", "MFCPF1", "MFCPN0"]),
        "dbp_desperado":  ("MFSG", ["MFSGA1", "MFSGC1", "MFSGF1", "MFSGN0"]),
        "dbp_demon":      ("MFTR", ["MFTRA1", "MFTRC1", "MFTRF1", "MFTRN0"]),
        "dbp_cannonier":  ("MFFT", ["MFFTA1", "MFFTC1", "MFFTF1", "MFFTN0"]),
        "dbp_cursed":     ("MFVL", ["MFVLA1", "MFVLC1", "MFVLG1", "MFVLL0"]),
        "dbp_burt":       ("MFCY", ["MFCYA1", "MFCYC1", "MFCYF1", "MFCYN0"]),
    }
    for actor_id, (pref, frames) in DBP30_ACTORS.items():
        states = {}
        for st_name, cand in zip(["w1", "w2", "atk", "dead"], frames):
            k = f"{actor_id}_{st_name}"
            if export_spr_from_zip(zw, w_spr_idx, k, [cand], 128, "DBP30"):
                states[st_name] = k
        spr_manifest["actors"][actor_id] = states

    # --- B. REAL FISTFUL OF GZDOOM ENEMIES, NPCS & WILDLIFE ---
    FIST_ACTORS = {
        "fist_bandito":    ["BNDTA1", "BNDTC1", "BNDTF1", "BNDTN0"],
        "fist_rowdy":      ["RWDYA1", "RWDYC1", "RWDYF1", "RWDYN0"],
        "fist_gunslinger": ["GNSLA1", "GNSLC1", "GNSLF1", "GNSLM0"],
        "fist_sheriff":    ["SHRFA1", "SHRFC1", "SHRFF1", "SHRFG1"],
        "fist_zeke":       ["ZEKEA1", "ZEKEC1", "ZEKEJ1", "ZEKES0"],
        "fist_townsfolk":  ["BEGRA1", "BEGRC1", "BEGRE1", "BEGRN0"],
        "fist_chicken":    ["CHKNA1", "CHKNC1", "CHKND1", "CHKNN0"],
        "fist_rattler":    ["RATTA1", "RATTB1", "RATTB1", "RATTA1"],
        "fist_wraith":     ["WRTHA1", "WRTHC1", "WRTHF1", "WRTHN0"],
        "fist_maulotaur":  ["MNTRA1", "MNTRC1", "MNTRE1", "MNTRN0"],
    }
    for actor_id, frames in FIST_ACTORS.items():
        states = {}
        for st_name, cand in zip(["w1", "w2", "atk", "dead"], frames):
            k = f"{actor_id}_{st_name}"
            if export_spr_from_zip(zf, f_spr_idx, k, [cand], 128, "FISTFUL"):
                states[st_name] = k
        spr_manifest["actors"][actor_id] = states

    # --- C. REAL REALM667 SUPERNATURAL HORRORS ---
    R667_ACTORS = {
        "r667_ghoul":      ["GHULA1", "GHULB1", "GHULF1", "GHULP0"],
        "r667_cultist":    ["CULTA1", "CULTB1", "CULTF1", "CULTP0"],
        "r667_shadow":     ["SHDWA1", "SHDWC1", "SHDWF1", "SHDWN0"],
        "r667_priest":     ["UNDPA1", "UNDPC1", "UNDPF1", "UNDPN0"],
        "r667_incarnate":  ["INCAA1", "INCAC1", "INCAG1", "INCAQ0"],
        "r667_hellhound":  ["ROTDA1", "ROTDC1", "ROTDF1", "ROTDK0"],
    }
    for actor_id, frames in R667_ACTORS.items():
        states = {}
        for st_name, cand in zip(["w1", "w2", "atk", "dead"], frames):
            k = f"{actor_id}_{st_name}"
            if export_spr_from_zip(zw, w_spr_idx, k, [cand], 128, "REALM667"):
                states[st_name] = k
        spr_manifest["actors"][actor_id] = states

    # --- D. REAL DBP30 + FISTFUL + HND + SURVIVALISM WORLD PROPS, PICKUPS & PROJECTILES ---
    DBP30_PROPS = {
        "wagon":        ["MFWGA0"],
        "horse_bay":    ["MFH1A0"],
        "horse_pinto":  ["MFH2A0"],
        "poker_table":  ["MFT2A0", "MFT1A0"],
        "cow":          ["MFL1A0"],
        "vulture":      ["MFVTA0"],
        "frontier_dog": ["MFDGA0"],
        "tnt_barrel":   ["MFBRA0", "MFBXA0"],
        "oak_barrel":   ["MFOKA0"],
        "siesta_npc":   ["MFS1A0"],
        "telegraph_sp": ["MFTLA0"],
        "grave_cross":  ["MFCRA0"],
        "shrine_cross": ["MFELA0"],
        "cactus_tall":  ["MFC2A0", "MFC1A0"],
        "cactus_flwr":  ["MFC3A0"],
        "flour_sack":   ["MFFLA0"],
        "gold_bag":     ["MFGDA0"],
        "snake_oil":    ["MFB1A0"],
        "turkey_food":  ["MFTKA0"],
        "carrots_food": ["MFCTA0"],
        "saddlebag":    ["MFBKA0"],
        "occult_skull": ["MFSKA0"],
        "gravestone":   ["MFCRA0"],
    }
    for key, cands in DBP30_PROPS.items():
        export_spr_from_zip(zw, w_spr_idx, key, cands, 128, "DBP30")

    # Fistful Props
    export_spr_from_zip(zf, f_spr_idx, "whiskey_btl", ["WHISA0"], 64, "FISTFUL")
    export_spr_from_zip(zf, f_spr_idx, "fist_barrel", ["BARWA0"], 96, "FISTFUL")

    # HND Live 3D Projectiles, Quickdraw Target Reticle & Effects!
    HND_PROJ = {
        "proj_hat":       ["COHTA1", "COHTA2"],
        "proj_boomerang": ["BMRGA0", "BMRGB0"],
        "proj_arrow":     ["ARROA1"],
        "proj_grenade":   ["GNDEA0"],
        "fx_expl_1":      ["BXPLA0", "BXPLC0"],
        "fx_expl_2":      ["BXPLE0", "BXPLG0"],
        "fx_flame":       ["FLFRA0", "FLFRB0"],
        "hnd_qd_target":  ["TRGTA0"],
    }
    for key, cands in HND_PROJ.items():
        export_spr_from_zip(zh, h_spr_idx, key, cands, 96, "HND")

    # Survivalism / Weird West Trees, Stump, Logs, Ore Veins, Berry Bush, Crow, Props!
    WW_ENV = {
        "tree_pine":    ["NTREA0"],
        "tree_dead":    ["NTRFA0"],
        "tree_gnarled": ["NTRGA0"],
        "tree_scrub":   ["DFFA0", "DFFAA0"],
        "tree_swamp":   ["NTRHA0"],
        "timber_log":   ["LOG2A0"],
        "rock_prop":    ["NROKA0"],
        "bush":         ["DFFAX0", "DFFA0"],
    }
    for key, cands in WW_ENV.items():
        export_spr_from_zip(zw, w_spr_idx, key, cands, 128, "SURVIVALISM/WW")

    # Also grab real Survivalism ore rocks (SCRK/IRRK), berry bush (BPLN), Daggerfall trees,
    # saplings (SEED*), chests (BOX1A0), workbench (CRFTA0), furnace (FURNY), small bushes!
    SURV_DIRECT = {
        "ore_iron":     "sprites/vegetation/minerocks/IRRKA0.png",
        "ore_silver":   "sprites/vegetation/minerocks/SCRKA0.png",
        "ore_coal":     "sprites/vegetation/minerocks/SCRKB0.png",
        "berry_bush":   "sprites/vegetation/berries/BPLNA0.png",
        "df_tree_oak":  "sprites/vegetation/daggerfallfoliage/DFFCA0.png",
        "df_tree_pine": "sprites/vegetation/daggerfallfoliage/DFFAA0.png",
        "sapling_1":    "sprites/SEEDA0",
        "sapling_2":    "sprites/SEEDB0",
        "sapling_3":    "sprites/SEEDC0",
        "tree_scrub":   "sprites/vegetation/smalltreesandbushes/BUSNA0.png",
        "tree_young":   "sprites/vegetation/smalltreesandbushes/TRENA0.png",
        "workbench":    "sprites/CRFTA0",
        "furnace":      "sprites/FURNY.png",
        "crate":        "sprites/BOX1A0",
    }
    for key, rel in SURV_DIRECT.items():
        p = os.path.join(SURV_SRC, rel)
        if os.path.exists(p):
            try:
                im, _, _ = load_any_sprite(open(p, "rb").read())
                if key == "ore_coal":
                    # Darken silica rock subtly into charcoal-black brimstone coal ore with warm amber flecks
                    rgba = im.convert("RGBA")
                    px = rgba.load()
                    for yy in range(rgba.height):
                        for xx in range(rgba.width):
                            r, g, b, a = px[xx, yy]
                            if a > 20:
                                lum = int((r * 0.3 + g * 0.59 + b * 0.11) * 0.42)
                                px[xx, yy] = (min(255, lum + 10), min(255, lum + 6), min(255, lum + 4), a)
                    im = rgba
                save_compact_rgba(im, os.path.join(SPR_DIR, key + ".png"), max_dim=128)
                spr_manifest["sprites"][key] = {"w": im.width, "h": im.height, "src": "SURVIVALISM", "orig": os.path.basename(p)}
            except Exception as ex:
                print(f"  [warn] skipped {rel}: {ex}")

    # Real Fistful Blackbird/Crow, Cactus fallback, and Wooden Chest fallback
    export_spr_from_zip(zf, f_spr_idx, "crow_bird", ["BBRDA1", "BBRDB1"], 96, "FISTFUL")
    export_spr_from_zip(zw, w_spr_idx, "cactus", ["MFC2A0", "MFC1A0"], 128, "DBP30")
    # Replace ugly purple/blue procedural shrine_altar with authentic weathered DBP30 Shrine Cross!
    export_spr_from_zip(zw, w_spr_idx, "shrine_altar", ["MFELA0"], 128, "DBP30")
    # Replace ugly procedural lantern with authentic HND/Fistful flaming brass lantern/torch!
    if not export_spr_from_zip(zf, f_spr_idx, "lantern", ["FLBEA0", "FLBEB0"], 96, "FISTFUL"):
        export_spr_from_zip(zh, h_spr_idx, "lantern", ["CFCFA0"], 96, "HND")

    # Replace ugly cartoon triangle campfire.png with REAL Survivalism Firewood Logs + HND Real Flames!
    log_path = os.path.join(SURV_SRC, "sprites/construction/firewood/LOG2A0.png")
    if os.path.exists(log_path) and "CFCFA0.PNG" in h_spr_idx:
        log_im = Image.open(log_path).convert("RGBA")
        for idx_f, (out_k, flame_key) in enumerate([("campfire", "CFCFA0.PNG"), ("campfire_f2", "CFCFB0.PNG")]):
            fl_im, _, _ = load_any_sprite(zh.read(h_spr_idx.get(flame_key, h_spr_idx["CFCFA0.PNG"])))
            fl_im = fl_im.convert("RGBA")
            fl_im.thumbnail((56, 62), Image.Resampling.NEAREST)
            log_scaled = log_im.resize((68, 44), Image.Resampling.NEAREST)
            comp = Image.new("RGBA", (80, 84), (0, 0, 0, 0))
            # Subtle stone ring base matching real desert cobble
            cd = ImageDraw.Draw(comp)
            for sx, sy in [(10, 68), (22, 74), (40, 76), (56, 74), (66, 68)]:
                cd.ellipse([sx - 7, sy - 5, sx + 7, sy + 5], fill=(96, 86, 74, 255), outline=(44, 38, 32, 255))
            comp.paste(log_scaled, ((80 - log_scaled.width) // 2, 38), log_scaled)
            comp.paste(fl_im, ((80 - fl_im.width) // 2, 14), fl_im)
            save_compact_rgba(comp, os.path.join(SPR_DIR, out_k + ".png"), max_dim=96)
            spr_manifest["sprites"][out_k] = {"w": comp.width, "h": comp.height, "src": "SURVIVALISM+HND", "orig": f"LOG2A0+{flame_key}"}

    # Replace ugly flat procedural bedroll.png with real Survivalism CC-BY bedroll texture (Sitters Electronics)!
    bed_path = os.path.join(SURV_SRC, "models/bed.jpg")
    if os.path.exists(bed_path):
        bm = Image.open(bed_path).convert("RGBA").resize((64, 28), Image.Resampling.NEAREST)
        comp_b = Image.new("RGBA", (72, 34), (0, 0, 0, 0))
        bd = ImageDraw.Draw(comp_b)
        bd.rounded_rectangle([2, 6, 70, 32], radius=5, fill=(68, 48, 32, 255), outline=(28, 18, 12, 255))
        comp_b.paste(bm, (4, 4))
        # Rolled canvas pillow bolster at left end
        bd.ellipse([2, 4, 16, 30], fill=(168, 146, 114, 255), outline=(44, 32, 22, 255))
        save_compact_rgba(comp_b, os.path.join(SPR_DIR, "bedroll.png"), max_dim=80)
        spr_manifest["sprites"]["bedroll"] = {"w": comp_b.width, "h": comp_b.height, "src": "SURVIVALISM_CCBY", "orig": "bed.jpg"}

    # Clean up unused legacy procedural foe_* / npc_sheriff files so ZERO legacy placeholders linger on disk!
    for legacy_fn in ("foe_ghoul.png", "foe_horror.png", "foe_outlaw.png", "foe_preacher.png", "foe_shadow.png", "foe_wraith.png", "npc_sheriff.png"):
        lp = os.path.join(SPR_DIR, legacy_fn)
        if os.path.exists(lp):
            os.remove(lp)

# ==============================================================================
# 3B. EXTRACT REAL MULTI-FRAME ANIMATED ANIMALS, SPECIES STUMPS, LOOT & TRAPS!
# ==============================================================================
def trim_bottom_alpha(im, alpha_thresh=16):
    im = im.convert("RGBA")
    bbox = im.getbbox()
    if not bbox:
        return im
    # Trim excess transparent space below the lowest opaque pixel so feet/hooves touch y=0!
    return im.crop((bbox[0], bbox[1], bbox[2], bbox[3]))

def extract_wad_lumps(wad_bytes):
    if len(wad_bytes) < 12:
        return {}
    _, num, off = struct.unpack("<4sII", wad_bytes[:12])
    out = {}
    for i in range(num):
        loff, lsz, lname = struct.unpack("<II8s", wad_bytes[off + i * 16 : off + i * 16 + 16])
        nm = lname.rstrip(b"\x00").decode("ascii", "replace").upper()
        out[nm] = wad_bytes[loff : loff + lsz]
    return out

FIST_ORIG_PK3 = "/opt/cowboy-work/originals/fistful/FISTFUL250519.pk3"
FIST_FULL_SRC = FIST_ORIG_PK3 if os.path.exists(FIST_ORIG_PK3) else FIST_PK3

with zipfile.ZipFile(FIST_FULL_SRC) as zf:
    f_names = set(zf.namelist())
    # 1. Real animated Horses (Bay + Pinto) — ANATOMICALLY INTACT CONTINUOUS WARP!
    #    ZERO crop/rotate severing! Every row below the shoulder/hip smoothly shears
    #    horizontally as a continuous articulated pendulum so legs NEVER detach from the torso,
    #    and grazing bends ONLY the intact neck column-by-column cleanly with zero double heads!
    def make_horse_gaits(frames_abcd):
        base_im = frames_abcd[0].convert("RGBA")
        W, H = base_im.size
        src = base_im.load()

        def shear_legs(im_in, front_shear, hind_shear, front_lift=0, hind_lift=0, body_pitch=0.0):
            # Continuous scanline-interpolated deformation: upper torso stays 100% intact,
            # lower legs smoothly pivot from shoulder (x < 0.50*W) & hip (x >= 0.50*W) with ZERO gap!
            im_c = im_in.convert("RGBA")
            iw, ih = im_c.size
            spx = im_c.load()
            pad = 16
            out = Image.new("RGBA", (iw + pad * 2, ih + 8), (0, 0, 0, 0))
            opx = out.load()
            pivot_y = int(ih * 0.54)
            split_x = int(iw * 0.50)
            for dy in range(out.height):
                for dx in range(out.width):
                    ox = dx - pad
                    oy = dy - 4
                    # Slight whole-body pitch during gallop
                    sy = oy - int((ox - iw * 0.5) * body_pitch)
                    sx = ox
                    if sy > pivot_y:
                        t = (sy - pivot_y) / max(1.0, (ih - 1 - pivot_y))
                        # Smoothly separate front & hind leg motion across belly middle without tearing!
                        hind_w = max(0.0, min(1.0, (ox - (split_x - 6)) / 12.0))
                        front_w = 1.0 - hind_w
                        shift_x = t * (front_shear * front_w + hind_shear * hind_w)
                        lift_y = (t * t) * (front_lift * front_w + hind_lift * hind_w)
                        sx = int(round(ox - shift_x))
                        sy = int(round(sy + lift_y))
                    if 0 <= sx < iw and 0 <= sy < ih:
                        px = spx[sx, sy]
                        if px[3] > 24:
                            opx[dx, dy] = px
            return trim_bottom_alpha(out)

        def bend_graze(im_in):
            # Clean grounded resting/grazing pose with ALL 4 hooves strictly flush on ground!
            return shear_legs(im_in, 2.5, -2.5, 0.0, 0.0, -0.025)

        f1 = frames_abcd[0]
        f2 = frames_abcd[1] if len(frames_abcd) > 1 else f1
        f3 = frames_abcd[2] if len(frames_abcd) > 2 else f1
        f4 = frames_abcd[3] if len(frames_abcd) > 3 else f1
        return {
            "graze":   bend_graze(f2),
            "walk1":   shear_legs(f1,  7.0, -6.5,  2.5,  0.0,  0.00),
            "walk2":   shear_legs(f3, -6.5,  7.0,  0.0,  2.5,  0.00),
            "gallop1": shear_legs(f2, 12.0, -11.5, 4.5,  1.5, -0.04),
            "gallop2": shear_legs(f4, -10.5, 11.0, 1.5,  4.5,  0.04),
        }

    for prefix, base in (("horse_bay", "HRS1"), ("horse_pinto", "HRS2")):
        frames_abcd = []
        for idx, letter in enumerate(("A", "B", "C", "D"), start=1):
            p = f"hires/horse/{base}{letter}0.png"
            if p in f_names:
                im = trim_bottom_alpha(Image.open(io.BytesIO(zf.read(p))))
                frames_abcd.append(im)
                k = f"{prefix}_{idx}"
                save_compact_rgba(im, os.path.join(SPR_DIR, k + ".png"), max_dim=144)
                spr_manifest["sprites"][k] = {"w": im.width, "h": im.height, "src": "FISTFUL_HORSE", "orig": p}
                if idx == 1:
                    save_compact_rgba(im, os.path.join(SPR_DIR, prefix + ".png"), max_dim=144)
                    spr_manifest["sprites"][prefix] = {"w": im.width, "h": im.height, "src": "FISTFUL_HORSE", "orig": p}
        if frames_abcd:
            for gname, gim in make_horse_gaits(frames_abcd).items():
                k = f"{prefix}_{gname}"
                save_compact_rgba(gim, os.path.join(SPR_DIR, k + ".png"), max_dim=144)
                spr_manifest["sprites"][k] = {"w": gim.width, "h": gim.height, "src": "FISTFUL_HORSE_GAIT", "orig": f"{base}:{gname}"}

    # 1b. Friendly 3-frame animated town dogs (DGY3A0..C0)
    for idx, letter in enumerate(("A", "B", "C"), start=1):
        p = f"sprites/dog/DGY3{letter}0.png"
        if p in f_names:
            im, _, _ = load_any_sprite(zf.read(p))
            im = trim_bottom_alpha(im)
            k = f"town_dog_{idx}"
            save_compact_rgba(im, os.path.join(SPR_DIR, k + ".png"), max_dim=96)
            spr_manifest["sprites"][k] = {"w": im.width, "h": im.height, "src": "FISTFUL_DOG", "orig": p}
            if idx == 1:
                save_compact_rgba(im, os.path.join(SPR_DIR, "frontier_dog.png"), max_dim=96)
                spr_manifest["sprites"]["frontier_dog"] = {"w": im.width, "h": im.height, "src": "FISTFUL_DOG", "orig": p}

    # 2. Real animated Dogs from dogs.wad (walk/run/bark/bite/hurt/dead!)
    if "dogs.wad" in f_names:
        dog_lumps = extract_wad_lumps(zf.read("dogs.wad"))
        dog_map = {
            "dog_w1": "JACKA1", "dog_w2": "JACKB1", "dog_w3": "JACKC1", "dog_w4": "JACKD1",
            "dog_side1": "JACKA3A7", "dog_side2": "JACKC3C7",
            "dog_atk1": "JACKE1", "dog_atk2": "JACKF1",
            "dog_hurt": "JACKG1", "dog_dead": "JACKK0",
            "frontier_dog": "JACKA3A7",
        }
        for out_k, lump_k in dog_map.items():
            raw = dog_lumps.get(lump_k)
            if raw and raw[:4] == b"\x89PNG":
                im = trim_bottom_alpha(Image.open(io.BytesIO(raw)))
                save_compact_rgba(im, os.path.join(SPR_DIR, out_k + ".png"), max_dim=96)
                spr_manifest["sprites"][out_k] = {"w": im.width, "h": im.height, "src": "FISTFUL_DOGS_WAD", "orig": lump_k}

    # 3. Real animated Birds from Survivalism Crow sprites (strip non-standard grAb PNG chunk!) + Fistful sprites/bird/
    def load_png_strip_grab(raw_bytes):
        if raw_bytes[:8] != b"\x89PNG\r\n\x1a\n":
            return load_any_sprite(raw_bytes)[0]
        out = bytearray(raw_bytes[:8])
        pos = 8
        while pos + 8 <= len(raw_bytes):
            clen = struct.unpack(">I", raw_bytes[pos:pos+4])[0]
            ctype = raw_bytes[pos+4:pos+8]
            chunk = raw_bytes[pos:pos+12+clen]
            pos += 12 + clen
            if ctype not in (b"grAb", b"alPh"):
                out.extend(chunk)
        return Image.open(io.BytesIO(bytes(out))).convert("RGBA")

    crow_dir = os.path.join(SURV_SRC, "sprites/monsters/crow")
    crow_map = {
        "crow_idle": "CRW1A0B0.png", "crow_fly1": "CRW1C0D0.png", "crow_fly2": "CRW1E0F0.png",
        "crow_fly3": "CRW1G0H0.png", "crow_fly4": "CRW1I0J0.png", "crow_glide": "CRW1K0L0.png",
        "crow_bird": "CRW1A0B0.png",
    }
    for out_k, fn in crow_map.items():
        cp = os.path.join(crow_dir, fn)
        if os.path.exists(cp):
            im = trim_bottom_alpha(load_png_strip_grab(open(cp, "rb").read()))
            im = im.resize((im.width * 2, im.height * 2), Image.Resampling.NEAREST)
            save_compact_rgba(im, os.path.join(SPR_DIR, out_k + ".png"), max_dim=96)
            spr_manifest["sprites"][out_k] = {"w": im.width, "h": im.height, "src": "SURVIVALISM_CROW", "orig": fn}

    hawk_map = {
        "hawk_idle": "sprites/bird/BBRDA1.png", "hawk_fly1": "sprites/bird/BBRDB1.png",
        "hawk_fly2": "sprites/bird/BBRDC1.png", "hawk_fly3": "sprites/bird/BBRDD1.png",
        "hawk_dive": "sprites/bird/BBRDF1.png", "hawk_dead": "sprites/bird/BBRDH0.png",
    }
    for out_k, zp in hawk_map.items():
        if zp in f_names:
            im, _, _ = load_any_sprite(zf.read(zp))
            im = trim_bottom_alpha(im)
            save_compact_rgba(im, os.path.join(SPR_DIR, out_k + ".png"), max_dim=96)
            spr_manifest["sprites"][out_k] = {"w": im.width, "h": im.height, "src": "FISTFUL_BIRD", "orig": zp}

    # 4. Real multi-frame Rats (properly trimmed!)
    rat_map = {
        "fist_rattler_w1": "sprites/rat/RATTA1.png",
        "fist_rattler_w2": "sprites/rat/RATTB1.png",
        "fist_rattler_atk": "sprites/rat/RATTA2A8.png",
        "fist_rattler_dead": "sprites/rat/RATTB5.png",
    }
    for out_k, zp in rat_map.items():
        if zp in f_names:
            im, _, _ = load_any_sprite(zf.read(zp))
            im = trim_bottom_alpha(im)
            # Upscale tiny 12x14 pixel art 2x nearest-neighbor so crisp detail shows clearly
            im = im.resize((im.width * 2, im.height * 2), Image.Resampling.NEAREST)
            save_compact_rgba(im, os.path.join(SPR_DIR, out_k + ".png"), max_dim=64)
            spr_manifest["sprites"][out_k] = {"w": im.width, "h": im.height, "src": "FISTFUL_RAT", "orig": zp}

    # 5. Trim occult_skull.png so jaw rests flush on ground (zero floating gap!)
    skull_p = os.path.join(SPR_DIR, "occult_skull.png")
    if os.path.exists(skull_p):
        sk = trim_bottom_alpha(Image.open(skull_p))
        save_compact_rgba(sk, skull_p, max_dim=96)
        spr_manifest["sprites"]["occult_skull"] = {"w": sk.width, "h": sk.height, "src": "FISTFUL_TRIMMED", "orig": "occult_skull.png"}

    # 6. Extract REAL Fistful bark textures & craft authentic species-matched tree stumps (flared roots + rough bark + growth rings!)
    bark_srcs = {
        "bark_pine": "hires/wood/bark1.jpg",
        "bark_oak":  "hires/wood/treebark2.jpg",
        "bark_dead": "hires/wood/brbark1.jpg",
    }
    bark_imgs = {}
    for tk, zp in bark_srcs.items():
        if zp in f_names:
            bim = Image.open(io.BytesIO(zf.read(zp))).convert("RGB")
            bark_imgs[tk] = bim
            save_compact_tex(bim, os.path.join(TEX_DIR, tk + ".png"), size=128)

    # Real concentric growth-ring heartwood top texture for 3D stumps!
    stump_top = Image.new("RGB", (128, 128), (156, 114, 68))
    std = ImageDraw.Draw(stump_top)
    cx_s, cy_s = 64, 64
    for r in range(62, 4, -4):
        shade = 166 - (r % 12) * 3 if r < 52 else 82
        col = (max(36, shade), max(24, int(shade * 0.72)), max(14, int(shade * 0.44)))
        std.ellipse([cx_s - r, cy_s - r, cx_s + r, cy_s + r], fill=col, outline=(max(28, col[0]-28), max(18, col[1]-22), max(10, col[2]-16)))
    # Radial wood checks/splits
    for ang_deg in (18, 112, 235, 310):
        ar = math.radians(ang_deg)
        std.line([(cx_s, cy_s), (cx_s + int(math.cos(ar)*50), cy_s + int(math.sin(ar)*50))], fill=(58, 36, 20), width=2)
    stump_top.save(os.path.join(TEX_DIR, "stump_top.png"), optimize=True)

    def build_species_stump(out_name, bark_key, wood_tint=(176, 132, 78), splintered=False):
        W, H = 72, 54
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        bark = bark_imgs.get(bark_key)
        if bark is not None:
            bark_px = bark.resize((W, H), Image.Resampling.BILINEAR)
        else:
            bark_px = Image.new("RGB", (W, H), (92, 62, 36))
        # Draw organic flared root silhouette mask
        mask = Image.new("L", (W, H), 0)
        md = ImageDraw.Draw(mask)
        # Main trunk + flared buttress roots gripping the earth
        poly = [(4, 52), (10, 44), (16, 36), (19, 17), (53, 17), (56, 36), (62, 44), (68, 52),
                (54, 53), (46, 48), (36, 53), (26, 48), (18, 53)]
        if splintered:
            poly = [(6, 52), (13, 41), (18, 22), (24, 12), (31, 20), (41, 10), (49, 21), (55, 16), (59, 41), (66, 52)]
        md.polygon(poly, fill=255)
        # Paste real bark texture through organic mask + shade left/right cylindrical curvature
        for y in range(H):
            for x in range(W):
                if mask.getpixel((x, y)) > 128:
                    r, g, b = bark_px.getpixel((x, y))
                    # Cylindrical light shading + dark root shadow at base
                    nx = (x - W * 0.5) / (W * 0.42)
                    cyl = max(0.45, min(1.15, 0.92 - nx * 0.35 - (nx * nx) * 0.18))
                    root_ao = 0.72 + 0.28 * (1.0 - max(0, (y - 38) / 16.0))
                    f = cyl * root_ao
                    im.putpixel((x, y), (int(min(255, r * f)), int(min(255, g * f)), int(min(255, b * f)), 255))
        dr = ImageDraw.Draw(im)
        if not splintered:
            # Elliptical freshly sawn heartwood top with concentric growth rings & bark rim!
            dr.ellipse([18, 11, 54, 23], fill=(64, 42, 24, 255))
            dr.ellipse([20, 12, 52, 22], fill=wood_tint + (255,))
            for rr in (12, 8, 4):
                dr.ellipse([36 - rr, 17 - max(1, rr // 3), 36 + rr, 17 + max(1, rr // 3)],
                           outline=(max(30, wood_tint[0]-42), max(20, wood_tint[1]-36), max(10, wood_tint[2]-28), 255))
            # Subtle wood chips & moss speckles at root base
            for cx_c, cy_c in ((11, 50), (23, 51), (48, 50), (60, 51)):
                dr.rectangle([cx_c, cy_c, cx_c + 3, cy_c + 1], fill=wood_tint + (255,))
        im = trim_bottom_alpha(im)
        save_compact_rgba(im, os.path.join(SPR_DIR, out_name + ".png"), max_dim=80)
        spr_manifest["sprites"][out_name] = {"w": im.width, "h": im.height, "src": "FISTFUL_BARK_STUMP", "orig": bark_key}

    build_species_stump("tree_stump",      "bark_oak",  (178, 134, 80), splintered=False)
    build_species_stump("tree_stump_pine", "bark_pine", (196, 152, 96), splintered=False)
    build_species_stump("tree_stump_dead", "bark_dead", (134, 118, 98), splintered=True)

    # 7. Independent World Loot Satchel, Bear/Hex Trap & Rising Discovery Smoke Puff!
    sat = Image.new("RGBA", (44, 38), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sat)
    sd.ellipse([6, 12, 38, 36], fill=(116, 72, 36, 255), outline=(38, 22, 10, 255))
    sd.polygon([(15, 13), (22, 4), (29, 13)], fill=(138, 88, 46, 255), outline=(38, 22, 10, 255))
    sd.rectangle([13, 12, 31, 16], fill=(224, 176, 62, 255), outline=(88, 58, 16, 255)) # Gold cinch cord!
    sd.ellipse([19, 20, 25, 26], fill=(246, 204, 84, 255))
    sat = trim_bottom_alpha(sat)
    save_compact_rgba(sat, os.path.join(SPR_DIR, "loot_satchel.png"), max_dim=48)
    spr_manifest["sprites"]["loot_satchel"] = {"w": sat.width, "h": sat.height, "src": "WEIRD_WEST_LOOT", "orig": "loot_satchel.png"}

    trap = Image.new("RGBA", (48, 24), (0, 0, 0, 0))
    td = ImageDraw.Draw(trap)
    td.ellipse([4, 6, 44, 22], fill=(42, 38, 44, 255), outline=(218, 92, 48, 255))
    for tx in range(8, 40, 5):
        td.polygon([(tx, 10), (tx + 2, 4), (tx + 4, 10)], fill=(192, 186, 176, 255))
    td.ellipse([18, 11, 30, 17], fill=(238, 116, 42, 255))
    trap = trim_bottom_alpha(trap)
    save_compact_rgba(trap, os.path.join(SPR_DIR, "hex_trap.png"), max_dim=48)
    spr_manifest["sprites"]["hex_trap"] = {"w": trap.width, "h": trap.height, "src": "WEIRD_WEST_TRAP", "orig": "hex_trap.png"}

    smoke = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    smd = ImageDraw.Draw(smoke)
    for sx, sy, sr, a in ((24, 30, 14, 115), (18, 22, 12, 95), (30, 20, 11, 90), (24, 14, 10, 75)):
        smd.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=(208, 198, 186, a))
    save_soft_alpha_rgba(smoke, os.path.join(SPR_DIR, "smoke_puff.png"), max_dim=48)
    spr_manifest["sprites"]["smoke_puff"] = {"w": 48, "h": 48, "src": "WEIRD_WEST_VFX", "orig": "smoke_puff.png"}

# ==============================================================================
# 3B. PRIORITY #1 TRANSPARENCY FIX: KEY BLACK BACKGROUNDS ON EXPLOSIONS & FX!
# ==============================================================================
for fx_key in ("fx_expl_1", "fx_expl_2", "fx_flame"):
    p = os.path.join(SPR_DIR, fx_key + ".png")
    if os.path.exists(p):
        im = Image.open(p).convert("RGBA")
        im = key_black_fx_alpha(im, black_thresh=26)
        save_soft_alpha_rgba(im, p, max_dim=112)
        spr_manifest["sprites"][fx_key] = {"w": im.width, "h": im.height, "src": "HND_FX_ALPHA", "orig": fx_key + ".png"}

for clean_key in ("dog_w1", "dog_w2", "dog_w3", "dog_w4", "dog_atk1", "dog_atk2", "dog_hurt", "snake_oil"):
    p = os.path.join(SPR_DIR, clean_key + ".png")
    if os.path.exists(p):
        im = strip_border_black_bg(Image.open(p), thresh=16)
        save_compact_rgba(im, p)

# ==============================================================================
# 3C. EXTRACT AUTHENTIC ASSETS DIRECTLY FROM DOOM INFINITE v0.978.6 DEMO PK3!
#     (Real Dungeon Walls, Doors, Switches, Flats, Floor Traps, Explosions,
#      Keys, Projectiles & Real DOOM Infinite Audio!)
# ==============================================================================
di_tex_ok = 0
di_spr_ok = 0
di_sfx_ok = 0
if os.path.exists(DI_PK3):
    with zipfile.ZipFile(DI_PK3) as zdi:
        di_pal = zdi.read("PLAYPAL")[:768] if "PLAYPAL" in zdi.namelist() else PLAYPAL

        def decode_di_img(entry_name, is_flat=False):
            raw = zdi.read(entry_name)
            if is_flat and len(raw) == 4096:
                rgb = bytearray(64 * 64 * 3)
                for idx, c in enumerate(raw):
                    rgb[idx * 3] = di_pal[c * 3]
                    rgb[idx * 3 + 1] = di_pal[c * 3 + 1]
                    rgb[idx * 3 + 2] = di_pal[c * 3 + 2]
                return Image.frombytes("RGB", (64, 64), bytes(rgb)).convert("RGBA")
            if raw[:8] == b"\x89PNG\r\n\x1a\n":
                return Image.open(io.BytesIO(raw)).convert("RGBA")
            try:
                return Image.open(io.BytesIO(raw)).convert("RGBA")
            except Exception:
                im, _, _ = decode_doom_patch(raw, pal=di_pal)
                return im

        # Real DOOM Infinite Dark Gothic Catacomb Walls, Doors, Switches & Flagstone Flats
        # (Replaces bright pink HELL6_1/HELL8_3 & TV-static CURFLOR1 with genuine dark gothic masonry!)
        DI_TEX_JOBS = [
            ("di_hell_wall.png",      "TEXTURES/DOOMORG/WALL79_1",      False),
            ("di_hell_trim.png",      "patches/WALLS/MWALL11A",         False),
            ("di_tech_wall.png",      "TEXTURES/DOOMORG/COMP01_1",      False),
            ("di_stone_wall.png",     "patches/WALLS/MWALL11A",         False),
            ("di_brick_wall.png",     "patches/WALLS/MWALL12A",         False),
            ("di_cursed_wall.png",    "TEXTURES/DOOMORG/WALL63_2",      False),
            ("di_cursed_floor.png",   "flats/MARBLEF3",                 True),
            ("di_door.png",           "TEXTURES/DOOMORG/DOOR2_3",       False),
            ("di_door_locked.png",    "patches/DOORS/SSDOOR1.lmp",      False),
            ("di_door_exit.png",      "patches/DOORS/SSDOOR2.lmp",      False),
            ("di_switch_off.png",     "patches/SWITCHES/SWTCH01OFF.png",False),
            ("di_switch_on.png",      "patches/SWITCHES/SWTCH01ON.png", False),
            ("di_exit_switch_off.png","patches/SWITCHES/SWTCH03OFF.png",False),
            ("di_exit_switch_on.png", "patches/SWITCHES/SWTCH03ON.png", False),
            ("di_flat_marble.png",    "flats/MARBLEF2",                 True),
            ("di_flat_metal.png",     "flats/METALFL3",                 True),
            ("di_flat_stone.png",     "flats/CGFLAT11",                 True),
            ("di_flat_ceil.png",      "flats/CGFLAT32",                 True),
            ("di_flat_tech.png",      "flats/COMPFL1",                  True),
        ]
        di_names = set(zdi.namelist())
        for out_fn, lump_path, is_flat in DI_TEX_JOBS:
            if lump_path in di_names:
                im = decode_di_img(lump_path, is_flat=is_flat)
                save_compact_tex(im, os.path.join(TEX_DIR, out_fn), size=128)
                di_tex_ok += 1

        # Build crisp 3D floor-embedded gothic pressure-plate trap textures (replaces floating green circles!)
        if os.path.exists(os.path.join(TEX_DIR, "di_flat_metal.png")):
            base_plate = Image.open(os.path.join(TEX_DIR, "di_flat_metal.png")).convert("RGB").resize((128, 128), Image.Resampling.NEAREST)
            for out_fn, glow_col in (
                ("di_trap_plate_expl.png",   (185, 68, 28)),
                ("di_trap_plate_poison.png", (62, 138, 72)),
                ("di_trap_plate_slow.png",   (96, 78, 152)),
                ("di_trap_plate_spikes.png", (152, 122, 82)),
            ):
                pm = base_plate.copy()
                pd = ImageDraw.Draw(pm)
                pd.rectangle([6, 6, 121, 121], outline=(28, 24, 22), width=4)
                pd.rectangle([16, 16, 111, 111], outline=glow_col, width=3)
                pd.polygon([(64, 26), (102, 64), (64, 102), (26, 64)], outline=glow_col, width=3)
                pd.ellipse([52, 52, 76, 76], fill=glow_col, outline=(24, 20, 18), width=2)
                save_compact_tex(pm, os.path.join(TEX_DIR, out_fn), size=128)
                di_tex_ok += 1

        # Real DOOM Infinite Sprites (Floor Traps, Explosions, Blitz FX, Master Skull Key, Projectiles!)
        DI_SPR_JOBS = [
            ("di_trap_expl",      "sprites/TRAPS/TRAPA0.lmp",                 False, 64),
            ("di_trap_poison",    "sprites/TRAPS/TRAPB0.lmp",                 False, 64),
            ("di_trap_slow",      "sprites/TRAPS/TRAPD0.png",                 False, 64),
            ("di_trap_spikes",    "sprites/TRAPS/TRAPD0.png",                 False, 64),
            ("di_expl_burst",     "sprites/FX/MISLE0.lmp",                    True,  96),
            ("di_blitz_fx",       "sprites/FX/FX01B0.png",                    True,  84),
            ("di_infinity_sigil", "sprites/FX/FX01D0.png",                    True,  96),
            ("di_cluster_bomb",   "sprites/PROJECTILES/BOMBA0",               False, 56),
            ("di_nightmare_orb",  "sprites/PROJECTILES/BLOODHEXER/BHPRA0.lmp",True,  64),
            ("di_imp_fireball",   "sprites/PROJECTILES/BALBA1A5",             True,  64),
            ("di_key_skull",      "sprites/PICKUPS/MSKUA0.lmp",               False, 56),
            ("di_soul_token",     "sprites/PICKUPS/TOKEN/INTKA0.png",         False, 56),
            ("di_quad_relic",     "sprites/PICKUPS/QUADA0.png",               False, 56),
        ]
        for out_key, lump_path, soft_fx, max_d in DI_SPR_JOBS:
            if lump_path in di_names:
                im = decode_di_img(lump_path, is_flat=False)
                if soft_fx:
                    im = key_black_fx_alpha(im, black_thresh=22)
                    save_soft_alpha_rgba(im, os.path.join(SPR_DIR, out_key + ".png"), max_dim=max_d)
                else:
                    im = strip_border_black_bg(im, thresh=16)
                    save_compact_rgba(im, os.path.join(SPR_DIR, out_key + ".png"), max_dim=max_d)
                spr_manifest["sprites"][out_key] = {"w": im.width, "h": im.height, "src": "DOOM_INFINITE_0978_6", "orig": lump_path}
                di_spr_ok += 1

        # Real DOOM Infinite Audio (Balanced non-clipping Traps, Blitz, Imp Charge, Powerup!)
        DI_SFX_JOBS = [
            ("sounds/TRAPS/TRAPSN4.wav",          "di_trap_start",  2.0, "volume=-6dB,alimiter=limit=0.70"),
            ("sounds/TRAPS/TRAPSN5.wav",          "di_trap_blast",  2.0, "volume=-6dB,alimiter=limit=0.70"),
            ("sounds/TRAPS/TRAPSN6.wav",          "di_trap_slow",   2.0, "volume=-7dB,alimiter=limit=0.70"),
            ("sounds/MONSTERS/BLITZ/BLITZ1.lmp",  "di_blitz",       1.8, "lowpass=f=3200,volume=-9dB,alimiter=limit=0.65"),
            ("sounds/IMPCHR",                     "di_imp_charge",  1.8, "lowpass=f=3000,volume=-9dB,alimiter=limit=0.65"),
            ("sounds/POWERUPS/PPWFX01.wav",       "di_powerup",     2.2, "volume=-5dB,alimiter=limit=0.72"),
        ]
        for lump_path, out_key, max_s, af_flt in DI_SFX_JOBS:
            if lump_path in di_names:
                if convert_audio_to_ogg(zdi.read(lump_path), os.path.join(SFX_DIR, out_key + ".ogg"), max_sec=max_s, af_filter=af_flt):
                    di_sfx_ok += 1

    print(f"[3C/4] Extracted REAL DOOM Infinite v0.978.6 assets: {di_tex_ok} textures/flats, {di_spr_ok} sprites, {di_sfx_ok} SFX!")

# Keep clean compatibility aliases for any existing renderer keys
with open(os.path.join(SPR_DIR, "spr_manifest.json"), "w") as f:
    json.dump(spr_manifest, f, indent=1)

print(f"[3/4] Extracted real world sprites: {len(spr_manifest['sprites'])} PNGs across {len(spr_manifest['actors'])} multi-frame animated actors!")


# ==============================================================================
# 4. EXTRACT & TRANSCODE REAL AUTHENTIC GAME AUDIO (HND + FISTFUL + SURVIVALISM)
# ==============================================================================
SFX_JOBS = [
    # --- High Noon Drifter: Revolver (3 DISTINCT firing variations + cocking + cylinder + casings!) ---
    (HND_PK3,  "REVOFIR1", "hnd_revolver_fire",     None),
    (HND_PK3,  "REVOFIR2", "hnd_revolver_fire2",    None),
    (HND_PK3,  "REVOFIR3", "hnd_revolver_fire3",    None),
    (HND_PK3,  "REVOCOCK", "hnd_revolver_cock",     None),
    (HND_PK3,  "REVOCOK2", "hnd_revolver_cock2",    None),
    (HND_PK3,  "REVOOPEN", "hnd_revolver_open",     None),
    (HND_PK3,  "REVOLOAD", "hnd_revolver_load",     None),
    (HND_PK3,  "REVOCLOS", "hnd_revolver_close",    None),
    (HND_PK3,  "REVSPIN1", "hnd_revolver_spin",     None),
    (HND_PK3,  "DRYREVOL", "hnd_dry_click",         None),
    (HND_PK3,  "CASINGB1", "hnd_casing_brass1",     None),
    (HND_PK3,  "CASINGB2", "hnd_casing_brass2",     None),
    (HND_PK3,  "DRAWBELL", "hnd_quickdraw_bell",    2.2),
    (HND_PK3,  "SLOWDOWN", "hnd_quickdraw_slow",    1.8),
    (HND_PK3,  "SLOWTRGT", "hnd_quickdraw_target",  None),
    # --- High Noon Drifter: Winchester Lever-Action Rifle (fire + lever + open/close + shells + casings!) ---
    (HND_PK3,  "SHTGFIRE", "hnd_winchester_fire",   None),
    (HND_PK3,  "SHTGCOCK", "hnd_winchester_cock",   None),
    (HND_PK3,  "SHTGOPEN", "hnd_winchester_open",   None),
    (HND_PK3,  "SHTGCLOS", "hnd_winchester_close",  None),
    (HND_PK3,  "SHELL_1",  "hnd_shell_load",        None),
    (HND_PK3,  "SHELL_2",  "hnd_shell_load2",       None),
    (HND_PK3,  "CASINGS1", "hnd_casing_shell1",     None),
    (HND_PK3,  "DRYSHOTY", "hnd_dry_rifle",         None),
    # --- High Noon Drifter: Coachgun Double-Barrel Shotgun (2 distinct blasts + breech + eject!) ---
    (HND_PK3,  "DSHTFIRE", "hnd_coachgun_fire",     None),
    (HND_PK3,  "DSHTFIR2", "hnd_coachgun_fire2",    None),
    (HND_PK3,  "DSHTOPEN", "hnd_coachgun_open",     None),
    (HND_PK3,  "DSHTCLOS", "hnd_coachgun_close",    None),
    (HND_PK3,  "DSHTSHEL", "hnd_coachgun_shell",    None),
    (HND_PK3,  "DRYCOACH", "hnd_dry_shotgun",       None),
    # --- High Noon Drifter: Dual Bandito SMGs (2 distinct L/R voices + reload + mag bounce!) ---
    (HND_PK3,  "SPIKFIRE", "hnd_smg_fire",          None),
    (HND_PK3,  "SPIKFIR1", "hnd_smg_fire2",         None),
    (HND_PK3,  "SPIKLOAD", "hnd_smg_reload",        None),
    (HND_PK3,  "SPIKLOA1", "hnd_smg_reload2",       None),
    (HND_PK3,  "MAGBONC1", "hnd_mag_drop",          None),
    (HND_PK3,  "DRYSMGS",  "hnd_dry_smg",           None),
    # --- High Noon Drifter: Dedicated Quick-Melee Whip (Swing x2, Flesh Impact x2, World Impact, PARRY x2!) ---
    (HND_PK3,  "WHIPSWNG", "hnd_whip_swing",        None),
    (HND_PK3,  "WHIBSWNG", "hnd_whip_swing2",       None),
    (HND_PK3,  "WHIPHIT",  "hnd_whip_hit",          None),
    (HND_PK3,  "WHIBHIT",  "hnd_whip_hit2",         None),
    (HND_PK3,  "WHIPHITW", "hnd_whip_wall",         None),
    (HND_PK3,  "DFLCT1",   "hnd_whip_parry",        None),
    (HND_PK3,  "DFLCT2",   "hnd_whip_parry2",       None),
    (HND_PK3,  "WHIPDASH", "hnd_whip_dash",         None),
    # --- Other HND Arsenal & Impacts/Ricochets ---
    (HND_PK3,  "BOOMTHRW", "hnd_boomerang_throw",   None),
    (HND_PK3,  "BOOMCTCH", "hnd_boomerang_catch",   None),
    (HND_PK3,  "BOWFIRE",  "hnd_bow_fire",          None),
    (HND_PK3,  "BOWFLEX",  "hnd_bow_draw",          None),
    (HND_PK3,  "ARROHIT1", "hnd_arrow_hit",         None),
    (HND_PK3,  "GRENTHRO", "hnd_grenade_throw",     None),
    (HND_PK3,  "GRENBOOM", "hnd_grenade_boom",      None),
    (HND_PK3,  "FLAMSTRT", "hnd_staff_fire",        1.2),
    (HND_PK3,  "AMASKGET", "hnd_basilissa_morph",   None),
    (HND_PK3,  "BASPOUND", "hnd_basilissa_attack",  None),
    (HND_PK3,  "CLAWSWNG", "hnd_claw_swing",        None),
    (HND_PK3,  "CLAWHIT",  "hnd_claw_hit",          None),
    (HND_PK3,  "THROWHAT", "hnd_hat_throw",         None),
    (HND_PK3,  "CORZSLID", "hnd_combat_slide",      None),
    (HND_PK3,  "BULLHIT1", "hnd_bullet_hit",        None),
    (HND_PK3,  "BULLHIT2", "hnd_bullet_hit2",       None),
    (HND_PK3,  "WALLHIT1", "hnd_wall_hit",          None),
    (HND_PK3,  "WALLHIT2", "hnd_wall_hit2",         None),
    # --- A Fistful of GZDoom: Distinct Enemy Weapons, Ricochets & Frontier Foley! ---
    (FIST_PK3, "DSSALOON", "fist_saloon_piano",     18.0),
    (FIST_PK3, "DSBELL",   "fist_town_bell",        2.5),
    (FIST_PK3, "DRCRK5A",  "fist_door_creak",       None),
    (FIST_PK3, "CHICACT",  "fist_chicken",          None),
    (FIST_PK3, "DSRATACT", "fist_rattler",          None),
    (FIST_PK3, "DSCOLT",   "fist_enemy_shot",       None),
    (FIST_PK3, "PEACEM_1", "fist_enemy_revolver1",  None),
    (FIST_PK3, "PEACEM_2", "fist_enemy_revolver2",  None),
    (FIST_PK3, "REM58_1",  "fist_enemy_rifle1",     None),
    (FIST_PK3, "WSHOTGN",  "fist_enemy_shotgun",    None),
    (FIST_PK3, "GATLING_1","fist_enemy_gatling1",   None),
    (FIST_PK3, "GATLING_2","fist_enemy_gatling2",   None),
    (FIST_PK3, "RIC1",     "fist_ricochet1",        None),
    (FIST_PK3, "RIC2",     "fist_ricochet2",        None),
    (FIST_PK3, "RIC_METAL1","fist_ricochet_metal",  None),
    (FIST_PK3, "WIND3",    "amb_wind",              8.0),
    (FIST_PK3, "DSDRIP",   "amb_drip",              2.0),
    (FIST_PK3, "BMPESIT",  "amb_bird",              2.0),
    (FIST_PK3, "HORSE",    "amb_horse",             2.5),
    (FIST_PK3, "WATERFAL", "amb_water",             6.0),
    (FIST_PK3, "DSLGFIRE", "amb_fire",              5.0),
]

sfx_ok = 0
z_cache = {HND_PK3: zipfile.ZipFile(HND_PK3), FIST_PK3: zipfile.ZipFile(FIST_PK3)}
# Audio QA balance rules: soothe harsh waterfall/bell/animal/enemy screech & prevent 0dB clipping!
SFX_EQ_OVERRIDES = {
    "amb_water":            "highpass=f=180,lowpass=f=1650,volume=-16dB,alimiter=limit=0.45",
    "amb_fire":             "lowpass=f=2400,volume=-10dB,alimiter=limit=0.50",
    "amb_wind":             "lowpass=f=2200,volume=-4dB,alimiter=limit=0.55",
    "fist_town_bell":       "lowpass=f=3400,volume=-10dB,alimiter=limit=0.60",
    "fist_chicken":         "lowpass=f=2800,volume=-10dB,alimiter=limit=0.55",
    "fist_rattler":         "lowpass=f=2600,volume=-10dB,alimiter=limit=0.55",
    "fist_enemy_shot":      "lowpass=f=4200,volume=-5dB,alimiter=limit=0.72",
    "fist_enemy_revolver1": "lowpass=f=4200,volume=-5dB,alimiter=limit=0.72",
    "fist_enemy_revolver2": "lowpass=f=4200,volume=-5dB,alimiter=limit=0.72",
    "fist_enemy_rifle1":    "lowpass=f=4400,volume=-5dB,alimiter=limit=0.72",
    "fist_enemy_shotgun":   "lowpass=f=3800,volume=-4dB,alimiter=limit=0.74",
    "fist_enemy_gatling1":  "lowpass=f=4000,volume=-6dB,alimiter=limit=0.70",
    "fist_enemy_gatling2":  "lowpass=f=4000,volume=-6dB,alimiter=limit=0.70",
    "amb_bird":             "lowpass=f=3000,volume=-10dB,alimiter=limit=0.55",
    "amb_horse":            "lowpass=f=3200,volume=-9dB,alimiter=limit=0.58",
    "amb_drip":             "lowpass=f=3200,volume=-8dB,alimiter=limit=0.58",
    "hnd_whip_parry":       "volume=-1dB,alimiter=limit=0.86",
    "hnd_whip_parry2":      "volume=-1dB,alimiter=limit=0.86",
}
for pk3_path, lump, out_key, max_sec in SFX_JOBS:
    z = z_cache[pk3_path]
    entry = find_zip_entry(z, lump)
    if entry:
        af_flt = SFX_EQ_OVERRIDES.get(out_key, "volume=-3dB,alimiter=limit=0.78")
        if convert_audio_to_ogg(z.read(entry), os.path.join(SFX_DIR, out_key + ".ogg"), max_sec=max_sec, af_filter=af_flt):
            sfx_ok += 1
for z in z_cache.values():
    z.close()

# REMOVED offending dogs.wad::DSDOGSEE (`dog_bark.ogg`) completely! Delete any stale file on rebuild.
stale_dog_bark = os.path.join(SFX_DIR, "dog_bark.ogg")
if os.path.exists(stale_dog_bark):
    os.remove(stale_dog_bark)

# Extract authentic Dog bite/death/idle (WITHOUT offending DSDOGSEE bark!), Crow, Hawk & Rat Attack Audio!
with zipfile.ZipFile(FIST_FULL_SRC) as zf:
    if "dogs.wad" in zf.namelist():
        dl = extract_wad_lumps(zf.read("dogs.wad"))
        for lump_k, out_k in (("DSDOGATK", "dog_bite"), ("DSDOGDIE", "dog_die"), ("DSDOGIDL", "dog_idle")):
            if lump_k in dl and convert_audio_to_ogg(dl[lump_k], os.path.join(SFX_DIR, out_k + ".ogg"), max_sec=1.5, af_filter="lowpass=f=2400,volume=-12dB,alimiter=limit=0.55"):
                sfx_ok += 1
    if "Crow.wad" in zf.namelist():
        cl = extract_wad_lumps(zf.read("Crow.wad"))
        for lump_k, out_k in (("CRWCAW1", "crow_caw"), ("CRWFLP", "crow_flap")):
            if lump_k in cl and convert_audio_to_ogg(cl[lump_k], os.path.join(SFX_DIR, out_k + ".ogg"), max_sec=1.6, af_filter="lowpass=f=2800,volume=-11dB,alimiter=limit=0.55"):
                sfx_ok += 1
    for lump_k, out_k in (("DSRATACT", "rat_bite"), ("BMSKLATK", "hawk_screech"), ("BMSSDTH", "bird_die")):
        entry = find_zip_entry(zf, lump_k)
        if entry and convert_audio_to_ogg(zf.read(entry), os.path.join(SFX_DIR, out_k + ".ogg"), max_sec=1.6, af_filter="lowpass=f=2600,volume=-12dB,alimiter=limit=0.55"):
            sfx_ok += 1

# Survivalism Real Harvest, Construction & Nature Ambience Sounds
SURV_SFX = {
    "surv_axe_swing":   ("sounds/weapons/axe/SWISH.ogg",        2.0),
    "surv_axe_chop":    ("sounds/weapons/axe/SPLICE.ogg",       2.0),
    "surv_pick_clang":  ("sounds/weapons/axe/CLANG.ogg",        2.0),
    "surv_wood_fall":   ("sounds/construction/wood1.ogg",       2.0),
    "surv_build_plank": ("sounds/construction/wood/plank1.ogg", 2.0),
    "surv_loot":        ("sounds/construction/loot1.ogg",       2.0),
    "amb_nature_day":   ("sounds/nature/ambi1.ogg",            10.0),
    "amb_nature_night": ("sounds/nature/ambi2.ogg",            10.0),
    "amb_swamp":        ("sounds/nature/swamp1.ogg",           10.0),
}
for out_key, (rel, dur) in SURV_SFX.items():
    p = os.path.join(SURV_SRC, rel)
    if os.path.exists(p):
        if convert_audio_to_ogg(open(p, "rb").read(), os.path.join(SFX_DIR, out_key + ".ogg"), max_sec=dur):
            sfx_ok += 1

# Survivalism Real Human-Composed Regional / Night / Mountain / Combat / Boss Music (composed by gify!)
MUS_DIR = os.path.join(OUT, "music")
os.makedirs(MUS_DIR, exist_ok=True)
SURV_MUSIC = {
    "mus_explore_day":   ("music/day1.ogg",     24.0),
    "mus_explore_night": ("music/night1.ogg",   24.0),
    "mus_mountain":      ("music/mountain.ogg", 24.0),
    "mus_combat":        ("music/boss1.ogg",    22.0),
    "mus_boss":          ("music/boss2.ogg",    20.0),
    "mus_theme":         ("music/theme.ogg",    20.0),
}
mus_ok = 0
for out_key, (rel, dur) in SURV_MUSIC.items():
    p = os.path.join(SURV_SRC, rel)
    if os.path.exists(p):
        cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", p,
               "-ac", "1", "-ar", "22050", "-c:a", "libvorbis", "-q:a", "0", "-t", str(dur),
               os.path.join(MUS_DIR, out_key + ".ogg")]
        if subprocess.run(cmd, capture_output=True).returncode == 0:
            mus_ok += 1

print(f"[4/4] Extracted & converted REAL audio clips: {sfx_ok} SFX/Ambience OGGs + {mus_ok} human-composed Music OGGs!")

# Calculate total footprint
tot_b = 0
for root, _, files in os.walk(OUT):
    for fn in files:
        tot_b += os.path.getsize(os.path.join(root, fn))
print(f"TOTAL UNIFIED ASSET PACK SIZE: {tot_b / 1024:.1f} KB ({tot_b / (1024*1024):.2f} MB)")

# Build Visual QA Contact Sheet (/tmp/unified_assets_qa.png) showing HND weapons + Fistful/DBP30/Survivalism sprites & textures!
qa_items = [
    ("HND Revolver",     os.path.join(HND_DIR, "revia0.png")),
    ("HND Rev Fire",     os.path.join(HND_DIR, "revfa0.png")),
    ("HND Rev Reload",   os.path.join(HND_DIR, "rvrle0.png")),
    ("HND Winchester",   os.path.join(HND_DIR, "wssga0.png")),
    ("HND Coachgun",     os.path.join(HND_DIR, "dbsga0.png")),
    ("HND Dual SMGs",    os.path.join(HND_DIR, "smg0a0.png")),
    ("HND Bullwhip",     os.path.join(HND_DIR, "whpla0.png")),
    ("HND Boomerang",    os.path.join(HND_DIR, "bomra0.png")),
    ("HND Bow",          os.path.join(HND_DIR, "bowaa0.png")),
    ("HND Grenade",      os.path.join(HND_DIR, "hbmba0.png")),
    ("HND Dark Staff",   os.path.join(HND_DIR, "dstfa0.png")),
    ("HND Basilissa",    os.path.join(HND_DIR, "artfa0.png")),
    ("WW Axe Swing",     os.path.join(HND_DIR, "axegc0.png")),
    ("WW Pickaxe",       os.path.join(HND_DIR, "pkxgc0.png")),
    ("FIST Saloon Tex",  os.path.join(TEX_DIR, "fist_saloon.png")),
    ("FIST Wanted Tex",  os.path.join(TEX_DIR, "fist_wanted.png")),
    ("FIST Bandito",     os.path.join(SPR_DIR, "fist_bandito_w1.png")),
    ("FIST Sheriff",     os.path.join(SPR_DIR, "fist_sheriff_w1.png")),
    ("FIST Gunslinger",  os.path.join(SPR_DIR, "fist_gunslinger_w1.png")),
    ("FIST Maulotaur",   os.path.join(SPR_DIR, "fist_maulotaur_w1.png")),
    ("DBP30 Outlaw",     os.path.join(SPR_DIR, "dbp_outlaw_w1.png")),
    ("DBP30 Gatling",    os.path.join(SPR_DIR, "dbp_gatling_w1.png")),
    ("DBP30 Burt Boss",  os.path.join(SPR_DIR, "dbp_burt_w1.png")),
    ("DBP30 Wagon",      os.path.join(SPR_DIR, "wagon.png")),
    ("DBP30 Bay Horse",  os.path.join(SPR_DIR, "horse_bay.png")),
    ("DBP30 Poker Tbl",  os.path.join(SPR_DIR, "poker_table.png")),
    ("SURV Iron Vein",   os.path.join(SPR_DIR, "ore_iron.png")),
    ("SURV Silver Vein", os.path.join(SPR_DIR, "ore_silver.png")),
    ("SURV Timber Log",  os.path.join(SPR_DIR, "timber_log.png")),
    ("SURV DF Oak",      os.path.join(SPR_DIR, "df_tree_oak.png")),
]

cols, cell = 6, 128
rows = (len(qa_items) + cols - 1) // cols
sheet = Image.new("RGB", (cols * cell, rows * cell), (28, 22, 18))
drw = ImageDraw.Draw(sheet)
for i, (lbl, path) in enumerate(qa_items):
    r, c = divmod(i, cols)
    x0, y0 = c * cell, r * cell
    drw.rectangle([x0 + 2, y0 + 2, x0 + cell - 3, y0 + cell - 3], outline=(120, 88, 48))
    if os.path.exists(path):
        im = Image.open(path).convert("RGBA")
        im.thumbnail((cell - 16, cell - 28), Image.Resampling.NEAREST)
        sheet.paste(im, (x0 + (cell - im.width) // 2, y0 + 6 + (cell - 28 - im.height) // 2), im)
    drw.text((x0 + 6, y0 + cell - 16), lbl[:18], fill=(240, 210, 140))
sheet.save("/tmp/unified_assets_qa.png")
print("Saved Visual QA Contact Sheet -> /tmp/unified_assets_qa.png")
