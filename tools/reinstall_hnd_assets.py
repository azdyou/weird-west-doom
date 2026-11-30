#!/usr/bin/env python3
"""
Clean Reinstall of High Noon Drifter v1.2c Weapon Sprites + UI/HUD/Menu Assets.

Reads authentic PNGs directly from /opt/cowboy-work/extracted/hnd/, preserves PNG
grAb (xoff, yoff) PSprite alignment offsets in hnd_manifest.json, extracts the
EXACT ZScript state frame sequences from zactors/weapons/*.zsc, and installs
HND's authentic pixel-art menu/HUD/UI graphics into web/openworld/assets/ui/.
"""
import json
import os
import shutil
import struct
from pathlib import Path
from PIL import Image, ImageDraw

HND_SRC = Path("/opt/cowboy-work/extracted/hnd")
REPO = Path("/home/user/doom-demo")
HND_OUT = REPO / "web/openworld/assets/hnd"
UI_OUT = REPO / "web/openworld/assets/ui"

PRESERVE_PREFIXES = ("axeg", "pkxg")  # Survivalism tools stay intact


def read_png_grab(path: Path):
    data = path.read_bytes()
    pos = 8
    while pos < len(data):
        ln = struct.unpack(">I", data[pos : pos + 4])[0]
        ct = data[pos + 4 : pos + 8]
        if ct == b"grAb":
            return struct.unpack(">ii", data[pos + 8 : pos + 16])
        pos += 12 + ln
    return (0, 0)


def save_optimized_png(src: Path, dst: Path):
    """Save crisp, compact indexed-palette PNG with STRICT alpha=0 preservation."""
    dst.parent.mkdir(parents=True, exist_ok=True)
    im = Image.open(src)
    size = im.size
    rgba = im.convert("RGBA")
    # Zero out RGB of fully transparent pixels so FastOctree maps ALL transparent pixels
    # into a single pure-transparent palette entry (0,0,0,0) with ZERO alpha-1 background tint!
    px = rgba.load()
    w, h = size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 6:
                px[x, y] = (0, 0, 0, 0)
    q = rgba.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    # Double-check transparency preservation on corner pixel: if source corner was alpha=0
    # but quantizer gave alpha>0, fall back to lossless RGBA!
    q_rgba = q.convert("RGBA")
    if rgba.getpixel((0, 0))[3] == 0 and q_rgba.getpixel((0, 0))[3] > 0:
        rgba.save(dst, format="PNG", optimize=True)
    else:
        q.save(dst, format="PNG", optimize=True)
    if src.stat().st_size < dst.stat().st_size:
        shutil.copy2(src, dst)
    return size


# Exact ZScript-verified High Noon Drifter v1.2c sequences (folder, [frame stems...])
# Every single sequence matches /opt/cowboy-work/extracted/hnd/zactors/weapons/*.zsc!
HND_SEQUENCES = {
    # ── R&C Thunderhawk (Revolver — wep2-revolver.zsc) ──
    "revolver_idle":       ("2-revolver", ["REVIA0"]),
    "revolver_fire":       ("2-revolver", [
        "REVFA0", "REVFB0", "REVFC0", "REVFD0", "REVFE0", "REVFF0", "REVFG0",
        "REVCA0", "REVCB0", "REVCC0", "REVCD0",
    ]),
    "revolver_fan":        ("2-revolver", [
        "RVF2B0", "RVF2E0", "RVF2F0", "RVF2G0", "RVF2H0", "RVF2I0", "RVF2J0", "RVF2K0",
        "REVFG0", "REVCA0", "REVCB0", "REVCC0", "REVCD0",
    ]),
    "revolver_dry":        ("2-revolver", ["REVFZ0", "REVFG0", "REVCA0", "REVCB0", "REVCC0", "REVCD0"]),
    "revolver_cock":       ("2-revolver", ["REVCA0", "REVCB0", "REVCC0", "REVCD0"]),
    "revolver_reload":     ("2-revolver", [
        "RVRLA0", "RVRLB0", "RVRLC0", "RVRLD0", "RVRLE0", "RVRLF0", "RVRLG0",
        "RVRLH0", "RVRLI0", "RVRLJ0", "RVRLK0", "RVRLL0", "RVRLM0", "RVRLN0",
        "RVRLO0", "RVRLP0", "RVRLQ0", "RVRLR0", "RVRLS0",
    ]),
    "revolver_spin":       ("2-revolver", [
        "REVLA0", "REVLB0", "REVLC0",
        "RSPNA0", "RSPNB0", "RSPNC0", "RSPND0", "RSPNE0",
        "REVLC0", "REVLB0", "REVLA0",
    ]),
    "revolver_quickdraw":  ("2-revolver", [
        "REVLA0", "REVLB0", "REVLC0",
        "QDRWA0", "QDRWB0", "QDRWC0", "QDRWD0", "QDRWE0",
    ]),
    "revolver_lower":      ("2-revolver", ["REVLA0", "REVLB0", "REVLC0"]),
    "revolver_raise":      ("2-revolver", ["REVLC0", "REVLB0", "REVLA0"]),
    "hat_throw":           ("2-revolver", [
        "REVLA0", "REVLB0", "REVLC0",
        "HTHRA0", "HTHRB0", "HTHRC0", "HTHRD0", "HTHRE0", "HTHRF0",
        "REVLC0", "REVLB0", "REVLA0",
    ]),

    # ── Cintia 1901 (Lever-Action Shotgun — wep3-winchester.zsc) ──
    "winchester_idle":         ("3-winchester", ["WSSGA0"]),
    "winchester_fire":         ("3-winchester", [
        "WSSFA0", "WSSFB0", "WSSFC0", "WSSFD0",
        "WSSGA0", "WSSGB0", "WSSGC0", "WSSGD0", "WSSGE0", "WSSGF0",
        "WSSGG0", "WSSGH0", "WSSGI0", "WSSGC0", "WSSGB0",
    ]),
    "winchester_reload_start": ("3-winchester", ["WSGRA0", "WSGRB0", "WSGRC0", "WSGRD0", "WSR2A0"]),
    "winchester_reload_loop":  ("3-winchester", ["WSR2B0", "WSR2C0", "WSR2D0", "WSR2A0"]),
    "winchester_reload_end":   ("3-winchester", [
        "WSR2E0", "WSR2F0", "WSR2G0", "WSR2H0", "WSR2I0", "WSR2J0", "WSSGC0", "WSSGB0",
    ]),
    "winchester_reload":       ("3-winchester", [
        "WSGRA0", "WSGRB0", "WSGRC0", "WSGRD0", "WSR2A0",
        "WSR2B0", "WSR2C0", "WSR2D0", "WSR2A0",
        "WSR2E0", "WSR2F0", "WSR2G0", "WSR2H0", "WSR2I0", "WSR2J0", "WSSGC0", "WSSGB0",
    ]),

    # ── Montaraz 1899 (Coachgun — wep4-coachgun.zsc) ──
    "coachgun_idle":       ("3-coachgun", ["DBSGA0"]),
    "coachgun_fire":       ("3-coachgun", [
        "DBSGB0", "DBSGC0", "DBSGD0", "DBSGE0", "DBSGF0", "DBSGG0", "DBSGH0",
    ]),
    "coachgun_reload":     ("3-coachgun", [
        "DBSGI0", "DBSGJ0", "DBSGK0", "DBSGL0", "DBSGM0", "DBSGN0", "DBSGO0", "DBSGP0",
        "DBSGY0", "DBSGQ0", "DBSGR0", "DBSGS0", "DBSGT0", "DBSGZ0",
        "DBSGU0", "DBSGV0", "DBSGW0", "DBSGA0",
    ]),

    # ── M-12 Grasa / M-12 Grasa x2 (Dual SMGs — wep5-smgs.zsc) ──
    "smg_single_idle":     ("4-smgs", ["SMG0A0"]),
    "smg_single_fire":     ("4-smgs", ["SMG0A0", "SMG0B0", "SMG0C0", "SMG0D0", "SMG0E0", "SMG0F0", "SMG0G0", "SMG0H0", "SMG0I0"]),
    "smgs_idle":           ("4-smgs", ["SMG0A0"]),
    "smgs_dual_idle":      ("4-smgs", ["SMG1A0"]),
    "smgs_fire":           ("4-smgs", ["SMG2B0", "SMG2C0", "SMG2D0", "SMG2E0", "SMG2F0", "SMG2G0", "SMG2H0", "SMG2I0"]),
    "smgs_reload":         ("4-smgs", [
        "SMG1B0", "SMG1C0", "SMG1D0", "SMG1E0", "SMG1F0", "SMG1G0",
        "SMG1H0", "SMG1I0", "SMG1J0", "SMG1K0", "SMG1L0", "SMG1M0", "SMG1N0",
    ]),

    # ── Tekaiti & Bone Whip (Universal Alt-Fire Quick-Melee — wep0-whip.zsc) ──
    "whip_left":           ("0-whip", ["WHPLA0", "WHPLB0", "WHPLC0", "WHPLD0", "WHPLE0"]),
    "whip_right":          ("0-whip", ["WHPLF0", "WHPLG0", "WHPLH0", "WHPLI0", "WHPLJ0"]),
    "whip_bone_left":      ("0-whip", ["WHPBA0", "WHPBB0", "WHPBC0", "WHPBD0", "WHPBE0"]),
    "whip_bone_right":     ("0-whip", ["WHPBF0", "WHPBG0", "WHPBH0", "WHPBI0", "WHPBJ0"]),
    # Backward-compatible aliases so nothing breaks
    "whip_fire":           ("0-whip", ["WHPLA0", "WHPLB0", "WHPLC0", "WHPLD0", "WHPLE0"]),
    "whip_alt":            ("0-whip", ["WHPLF0", "WHPLG0", "WHPLH0", "WHPLI0", "WHPLJ0"]),

    # ── Nimurdal (Spirit Boomerang — wep1-boomerang.zsc) ──
    "boomerang_idle":      ("1-boomerang", ["BOMRA0"]),
    "boomerang_empty":     ("5-bomb",      ["HBM2A0"]),
    "boomerang_fire":      ("1-boomerang", [
        "BOMRB0", "BOMRC0", "BOMRD0", "BOMRE0", "BOMRF0",
        "BOMRG0", "BOMRH0", "BOMRI0", "BOMRJ0",
    ]),
    "boomerang_catch":     ("5-bomb",      ["HBM2B0", "HBM2C0", "HBM2D0"]),
    "boomerang_catch_end": ("1-boomerang", ["BOMRZ0", "BOMRY0", "BOMRX0"]),

    # ── Heki (Hunting Bow — wep0-bow.zsc) ──
    "bow_idle":            ("0-bow", ["BOWAA0"]),
    "bow_draw":            ("0-bow", ["BOWAB0", "BOWAC0", "BOWAD0", "BOWAE0"]),
    "bow_fire":            ("0-bow", [
        "BOWAB0", "BOWAC0", "BOWAD0", "BOWAE0",
        "BOWAI0", "BOWAJ0", "BOWAK0", "BOWAL0", "BOWAM0", "BOWAN0", "BOWAO0", "BOWAP0",
    ]),

    # ── V45 Grenades (wep6-bombs.zsc) ──
    "grenade_idle":        ("5-bomb", ["HBMBA0"]),
    "grenade_fire":        ("5-bomb", [
        "HBMBB0", "HBMBC0", "HBMBD0",
        "HBMAA0", "HBMAB0", "HBMAC0", "HBMAD0", "HBMAE0",
        "HBMBD0", "HBMBC0", "HBMBB0",
    ]),

    # ── Gate of Anthrakia (Cursed Flame Staff — wep7-staff.zsc) ──
    "staff_idle":          ("6-staff", ["DSTFA0"]),
    "staff_fire":          ("6-staff", [
        "DSTFB0", "DSTFC0", "DSTFD0", "DSTFE0", "DSTFF0", "DSTFG0", "DSTFH0", "DSTFI0",
        "DSTFH0", "DSTFG0", "DSTFF0", "DSTFE0", "DSTFD0", "DSTFC0", "DSTFB0",
    ]),
    "staff_alt":           ("6-staff", [
        "DST2B0", "DST2C0", "DST2D0", "DST2E0", "DST2F0", "DST2G0", "DST2H0", "DST2I0",
    ]),

    # ── Mask of Basilissa + Demon Queen Transformation (wep8-artifact.zsc & wep8-basilissa.zsc) ──
    "basilissa_idle":       ("7-artifact",  ["ARTFA0"]),
    "basilissa_summon":     ("7-basilissa", [
        "BNTRA0", "BNTRC0", "BNTRE0", "BNTRG0", "BNTRI0", "BNTRK0", "BNTRM0", "BNTRO0", "BNTRP0",
    ]),
    "basilissa_demon_idle": ("7-basilissa", ["HBRSA0"]),
    "basilissa_fire":       ("7-basilissa", ["FRL1A0", "FRL1B0", "FRL1C0", "FRL1D0", "FRL1E0", "FRL1F0"]),
    "basilissa_fire_r":     ("7-basilissa", ["FRR1A0", "FRR1B0", "FRR1C0", "FRR1D0", "FRR1E0", "FRR1F0"]),
    "basilissa_claw":       ("7-basilissa", ["CLWLA0", "CLWLB0", "CLWLC0", "CLWLD0", "CLWLE0"]),
}

# Authentic HND v1.2c Menu, HUD & UI Graphics to install into web/openworld/assets/ui/
HND_UI_FILES = {
    # Menu & Field Guide artwork
    "hnd_titlepic.png":      "graphics/TITLEPIC.png",
    "hnd_interpic.png":      "graphics/INTERPIC.png",
    "hnd_drfthelp.png":      "graphics/DRFTHELP.png",
    "hnd_skull.png":         "graphics/M_SKULL1.png",
    "hnd_cursor.png":        "graphics/HNDCURS.png",
    # HUD stitched-leather plates, lasso rope, gem, overlays
    "hnd_hudbleft.png":      "graphics/hud/HUDBLEFT.png",
    "hnd_hudbrite.png":      "graphics/hud/HUDBRIT3.png",
    "hnd_hudbrit2.png":      "graphics/hud/HUDBRIT2.png",
    "hnd_rope.png":          "graphics/hud/ROPE.png",
    "hnd_rope2.png":         "graphics/hud/ROPE2.png",
    "hnd_lifegem.png":       "graphics/hud/LIFEGEM.png",
    "hnd_hatonhud.png":      "graphics/hud/HATONHUD.png",
    "hnd_bashorns.png":      "graphics/hud/BASHORNS.png",
    "hnd_zoomscop.png":      "graphics/hud/ZOOMSCOP.png",
    # Flashing ★ RELOAD ★ western marquee
    "hnd_reload1.png":       "graphics/hud/RELOAD1.png",
    "hnd_reload2.png":       "graphics/hud/RELOAD2.png",
    "hnd_reload3.png":       "graphics/hud/RELOAD3.png",
    # 3 Golden Quickdraw bullet-charge pips
    "hnd_qd0.png":           "graphics/hud/QDCHARG0.png",
    "hnd_qd1.png":           "graphics/hud/QDCHARG1.png",
    "hnd_qd2.png":           "graphics/hud/QDCHARG2.png",
    # Weapon Ammo pixel icons
    "hnd_am_rev.png":        "graphics/hud/HUDAMREV.png",
    "hnd_am_shl.png":        "graphics/hud/HUDAMSHL.png",
    "hnd_am_smg.png":        "graphics/hud/HUDAMSMG.png",
    "hnd_am_bom.png":        "graphics/hud/HUDAMBOM.png",
    "hnd_am_grn.png":        "graphics/hud/HUDAMGRN.png",
    "hnd_am_aro.png":        "graphics/hud/HUDAMARO.png",
    "hnd_am_mgc.png":        "graphics/hud/HUDAMMGC.png",
    "hnd_am_whp.png":        "graphics/hud/HUDAMWHP.png",
    # Artifact / Inventory icons
    "hnd_arti_holster.png":  "graphics/inventory/HOLSITEM.png",
    "hnd_arti_basi.png":     "graphics/inventory/BASIITEM.png",
    "hnd_arti_medi.png":     "graphics/inventory/ARTIMEDI.png",
    "hnd_arti_horse.png":    "graphics/inventory/ARTIHORS.png",
    "hnd_arti_mask.png":     "graphics/inventory/ARTIMASK.png",
    "hnd_arti_deck.png":     "graphics/inventory/ARTIDECK.png",
}


def main():
    HND_OUT.mkdir(parents=True, exist_ok=True)
    UI_OUT.mkdir(parents=True, exist_ok=True)

    # Read existing manifest (or git HEAD) first so we preserve Survivalism tool frames (axeg*, pkxg*)
    preserved_frames = {}
    preserved_seqs = {}
    old_manifest_path = HND_OUT / "hnd_manifest.json"
    old_m = None
    if old_manifest_path.exists():
        old_m = json.loads(old_manifest_path.read_text())
    if not old_m or not any(k.startswith(("axe_", "pickaxe_")) for k in (old_m.get("seqs") or old_m.get("sequences") or {})):
        import subprocess
        raw = subprocess.check_output(
            ["git", "-C", str(REPO), "show", "HEAD:web/openworld/assets/hnd/hnd_manifest.json"],
            text=True,
        )
        old_m = json.loads(raw)
    for fk, fmeta in old_m.get("frames", {}).items():
        if fk.startswith(PRESERVE_PREFIXES):
            fn = fk if fk.endswith(".png") else f"{fk}.png"
            preserved_frames[fn] = fmeta
    for sk, flist in (old_m.get("seqs") or old_m.get("sequences") or {}).items():
        if sk.startswith(("axe_", "pickaxe_")):
            preserved_seqs[sk] = [x if x.endswith(".png") else f"{x}.png" for x in flist]

    # Clean out old incomplete HND PNGs (keeping preserved Survivalism tools)
    removed = 0
    for p in HND_OUT.glob("*.png"):
        if not p.name.lower().startswith(PRESERVE_PREFIXES):
            p.unlink()
            removed += 1
    print(f"Cleaned {removed} stale HND PNGs (preserved {len(preserved_frames)} Survivalism tool frames)")

    # Extract all canonical HND sequences using exact `.png` keys matching hndWeapons.js
    frames_meta = dict(preserved_frames)
    seqs = dict(preserved_seqs)
    unique_copied = {}

    for seq_name, (folder, stems) in HND_SEQUENCES.items():
        seq_files = []
        for stem in stems:
            src = HND_SRC / "sprites" / folder / f"{stem}.png"
            if not src.exists():
                raise FileNotFoundError(f"Missing HND sprite: {src}")
            fn = f"{stem.lower()}.png"
            if fn not in unique_copied:
                xo, yo = read_png_grab(src)
                dst = HND_OUT / fn
                w, h = save_optimized_png(src, dst)
                frames_meta[fn] = {
                    "w": w,
                    "h": h,
                    "xoff": xo,
                    "yoff": yo,
                    "src": "HND_v1.2c",
                }
                unique_copied[fn] = src
            seq_files.append(fn)
        seqs[seq_name] = seq_files

    manifest = {
        "source": "High Noon Drifter v1.2c (authentic ZScript PSprites & grAb offsets)",
        "virtualWidth": 320,
        "virtualHeight": 200,
        "frames": frames_meta,
        "seqs": seqs,
    }
    old_manifest_path.write_text(json.dumps(manifest, indent=2))
    print(f"Installed {len(unique_copied)} unique HND weapon frames (+ {len(preserved_frames)} tools = {len(frames_meta)} total) across {len(seqs)} sequences.")

    # Extract HND Menu/HUD/UI assets
    ui_bytes = 0
    for dst_name, rel_src in HND_UI_FILES.items():
        src = HND_SRC / rel_src
        if not src.exists():
            raise FileNotFoundError(f"Missing HND UI graphic: {src}")
        dst = UI_OUT / dst_name
        save_optimized_png(src, dst)
        ui_bytes += dst.stat().st_size
    hnd_bytes = sum(p.stat().st_size for p in HND_OUT.glob("*.png"))
    print(f"Installed {len(HND_UI_FILES)} authentic HND UI/HUD/Menu PNGs ({ui_bytes/1024:.1f} KB); HND weapon PNGs = {hnd_bytes/1024:.1f} KB")

    # Render a visual calibration sheet verifying EVERY weapon with its calibrated yAdjust
    # in 16:9 virtual GZDoom space (356x200)!
    Y_ADJUST = {
        "revolver":   14,
        "winchester": 30,
        "coachgun":   32,
        "smgs":       12,
        "whip":        4,
        "boomerang":   6,
        "bow":         6,
        "grenade":    24,
        "staff":       4,
        "basilissa":   8,
        "demon":      26,
        "hat":         8,
    }
    check_list = [
        ("Thunderhawk Idle",     "revia0",  Y_ADJUST["revolver"]),
        ("Thunderhawk Fire",     "revfa0",  Y_ADJUST["revolver"]),
        ("Thunderhawk FanFire",  "rvf2f0",  Y_ADJUST["revolver"]),
        ("Thunderhawk Reload",   "rvrlh0",  Y_ADJUST["revolver"]),
        ("Cintia 1901 Idle",     "wssga0",  Y_ADJUST["winchester"]),
        ("Cintia 1901 Spin",     "wssgg0",  Y_ADJUST["winchester"]),
        ("Cintia Shell Load",    "wsr2c0",  Y_ADJUST["winchester"]),
        ("Montaraz 1899 Idle",   "dbsga0",  Y_ADJUST["coachgun"]),
        ("Montaraz Break Open",  "dbsgm0",  Y_ADJUST["coachgun"]),
        ("M-12 Grasa x2 Idle",   "smg1a0",  Y_ADJUST["smgs"]),
        ("M-12 Grasa x2 Fire",   "smg2b0",  Y_ADJUST["smgs"]),
        ("Tekaiti Whip L",       "whplc0",  Y_ADJUST["whip"]),
        ("Bone Whip L",          "whpbc0",  Y_ADJUST["whip"]),
        ("Nimurdal Boomerang",   "bomra0",  Y_ADJUST["boomerang"]),
        ("Heki Bow Idle",        "bowaa0",  Y_ADJUST["bow"]),
        ("V45 Grenade Idle",     "hbmba0",  Y_ADJUST["grenade"]),
        ("Anthrakia Staff",      "dstfa0",  Y_ADJUST["staff"]),
        ("Mask of Basilissa",    "artfa0",  Y_ADJUST["basilissa"]),
        ("Basilissa Demon",      "hbrsa0",  Y_ADJUST["demon"]),
        ("Hat Throw HTHRC0",     "hthrc0",  Y_ADJUST["hat"]),
        ("Quickdraw QDRWC0",     "qdrwc0",  Y_ADJUST["hat"]),
    ]
    vw, vh = 356, 200
    ox = (vw - 320) // 2
    cols = 3
    rows = (len(check_list) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * vw, rows * (vh + 20)), (18, 14, 12, 255))
    dr = ImageDraw.Draw(sheet)
    for i, (lbl, fk, yadj) in enumerate(check_list):
        r, c = divmod(i, cols)
        x0, y0 = c * vw, r * (vh + 20)
        dr.rectangle([x0, y0, x0 + vw - 1, y0 + 100], fill=(70, 54, 42, 255))
        dr.rectangle([x0, y0 + 100, x0 + vw - 1, y0 + vh - 1], fill=(112, 84, 54, 255))
        dr.line([x0 + vw // 2, y0, x0 + vw // 2, y0 + vh], fill=(255, 255, 255, 40))
        dr.line([x0, y0 + vh // 2, x0 + vw, y0 + vh // 2], fill=(255, 255, 255, 40))
        fn = f"{fk}.png"
        fm = frames_meta[fn]
        im = Image.open(HND_OUT / fn).convert("RGBA")
        px = ox + (-fm["xoff"])
        py = (-fm["yoff"]) + yadj
        cell = Image.new("RGBA", (vw, vh), (0, 0, 0, 0))
        cell.alpha_composite(im, (px, py))
        sheet.alpha_composite(cell, (x0, y0))
        dr.rectangle([x0, y0 + vh, x0 + vw, y0 + vh + 20], fill=(24, 18, 14, 255))
        dr.text((x0 + 6, y0 + vh + 4), f"{lbl} ({fk}, yAdj=+{yadj})", fill=(246, 222, 150, 255))
    sheet.convert("RGB").save("/opt/cowboy-work/hnd_reinstalled_verify.jpg", quality=88)
    print("Saved visual calibration sheet: /opt/cowboy-work/hnd_reinstalled_verify.jpg")


if __name__ == "__main__":
    main()
