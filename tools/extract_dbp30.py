#!/usr/bin/env python3
"""Extract and integrate ALL FIVE maps and assets from DBP30.WAD (The Magnificent Five)
with 100% collision-safe naming so nothing conflicts with Fistful/High Noon Drifter/Freedoom."""

import gzip
import io
import json
import struct
from pathlib import Path
from PIL import Image

DBP_WAD = Path("/opt/cowboy-work/references/dbp30/DBP30.WAD")
FREEDOOM_GZ = Path("/home/user/doom-demo/web/cowboy/freedoom2_slim.wad.gz")
OUT_DIR = Path("/opt/cowboy-work/dbp30_converted")

# Collision-safe 4-letter sprite prefix mapping (DBP30 -> MF**)
SPRITE_PREFIX_MAP = {
    # Western Enemies & Bosses
    "POSS": "MFPS",  # Cowboy Outlaw
    "SPOS": "MFSP",  # Renegade Deputy
    "CPOS": "MFCP",  # Gatling Bandito
    "SARG": "MFSG",  # Knife/Six-shooter Desperado
    "TROO": "MFTR",  # Hat-wearing Desert Demon
    "HEAD": "MFHD",  # Weird-West Hat Caco
    "PAIN": "MFPA",  # Brimstone Elemental
    "BOS2": "MFB2",  # Frontier Bull Brute
    "FATT": "MFFT",  # Heavy Cannonier
    "BSPI": "MFBS",  # Mechanical Arachnid Outlaw
    "VILE": "MFVL",  # Black-Hat Necromancer
    "CYBR": "MFCY",  # BLACK HAND BURT (Boss)
    "FIRE": "MFFR",  # Vile flame
    # Western Props & Decor
    "BAR1": "MFBR",  # TNT Powder Barrel
    "BEXP": "MFBX",  # TNT Barrel Explosion
    "COLU": "MFWG",  # Covered Wagon
    "COL1": "MFT1",  # Green Poker Table
    "COL2": "MFC1",  # Saguaro Cactus 1
    "COL3": "MFT2",  # Poker Table w/ Bottle
    "COL4": "MFL1",  # Reclining Cowboy
    "COL5": "MFFL",  # Flour Sack
    "COL6": "MFPL",  # Carved Stone Pillar
    "TRE2": "MFC2",  # Tall Saguaro Cactus 2
    "POL4": "MFC3",  # Flowering Desert Cactus
    "POL1": "MFS1",  # Siesta Sombrero Cowboy 1
    "POL2": "MFS2",  # Siesta Sombrero Cowboy 2
    "POL6": "MFTL",  # Frontier Telegraph Pole
    "CBRA": "MFCR",  # Wooden Grave Cross
    "ELEC": "MFEL",  # Crucified Shrine
    "SMIT": "MFOK",  # Oak Water/Whiskey Barrel
    "TGRN": "MFH1",  # Bay Horse
    "TRED": "MFH2",  # Pinto Horse
    "CEYE": "MFVT",  # Desert Vulture
    "FCAN": "MFDG",  # Frontier Hound Dog
    "GOR4": "MFHB",  # Hanging Mine/Well Bucket
    "PSTR": "MFSK",  # Occult Pentagram Cattle Skull
    # Western Pickups
    "BON1": "MFB1",  # Snake Oil
    "BON2": "MFBH",  # Lucky Horseshoe
    "STIM": "MFCT",  # Tasty Carrots
    "MEDI": "MFTK",  # Roast Turkey Dinner
    "CELL": "MFGD",  # Bag of Gold
    "ARM1": "MFA1",  # Iron Stove Cover Armor
    "ARM2": "MFA2",  # Steel Chestplate Armor
    "BPAK": "MFBK",  # Frontier Saddlebag
    "BKEY": "MFKB",  # Blue Frontier Key
    "RKEY": "MFKR",  # Red Frontier Key
    "YKEY": "MFKY",  # Yellow Frontier Key
    "SOUL": "MFSL",  # Western Soul Sphere
    "MEGA": "MFMG",  # Western Megasphere
    "PINV": "MFIV",  # Western Invuln
    "PINS": "MFIS",  # Western Blur
    "CLIP": "MFCL",  # Cartridges
    "ROCK": "MFRK",  # Cannonball
    "BROK": "MFB0",  # Cannonball Crate
    "PISG": "MFP1",  # Western Single-Action Colt Revolver (for WW_Peacekeeper!)
    "PISF": "MFPF",  # Western Revolver Muzzle Flash
}

# DoomEdNum remapping inside MF01..MF05 so DBP30 maps spawn authentic DBP30 Western
# enemies, props, and pickups without clashing with COW01/FOD01/PHOB01!
THING_TYPE_REMAP = {
    # Enemies -> dedicated MF_* actors
    3004: 26004,  # Outlaw
    9:    26009,  # Renegade Deputy
    65:   26065,  # Gatling Bandito
    3002: 26002,  # Desperado
    58:   26058,  # Shadow Desperado
    3001: 26001,  # Desert Demon
    3005: 26005,  # Outlaw Caco
    71:   26071,  # Brimstone Elemental
    69:   26069,  # Frontier Bull Brute
    3003: 26069,  # Frontier Bull Brute
    67:   26067,  # Heavy Cannonier
    68:   26068,  # Arachno Outlaw
    64:   26064,  # Black-Hat Necromancer
    16:   26016,  # BLACK HAND BURT (Boss!)
    66:   26066,  # Bone Outlaw Revenant
    # Props -> dedicated MF_* Western props
    2035: 26100,  # TNT Powder Barrel (BAR1)
    2028: 26101,  # Covered Wagon (COLU)
    30:   26102,  # Poker Table (COL1)
    31:   26103,  # Saguaro Cactus (COL2)
    32:   26104,  # Poker Table w/ Bottle (COL3)
    33:   26105,  # Reclining Cowboy (COL4)
    36:   26106,  # Flour Sack (COL5)
    37:   26107,  # Carved Pillar (COL6)
    54:   26108,  # Tall Saguaro Cactus (TRE2)
    29:   26109,  # Flowering Cactus (POL4)
    25:   26110,  # Siesta Cowboy 1 (POL1)
    26:   26111,  # Siesta Cowboy 2 (POL2)
    27:   26112,  # Telegraph Pole (POL6)
    35:   26113,  # Wooden Grave Cross (CBRA)
    48:   26114,  # Crucified Shrine (ELEC)
    47:   26115,  # Oak Barrel (SMIT)
    45:   26116,  # Bay Horse (TGRN)
    46:   26117,  # Pinto Horse (TRED)
    41:   26118,  # Desert Vulture (CEYE)
    70:   26119,  # Frontier Hound (FCAN)
    52:   26120,  # Hanging Bucket (GOR4)
    # Western Pickups
    2014: 26201,  # Snake Oil (+2 HP + inventory loot)
    2015: 26202,  # Lucky Horseshoe (+2 Armor)
    2011: 26203,  # Tasty Carrots (+10 HP)
    2012: 26204,  # Roast Turkey Dinner (+25 HP)
    2047: 26205,  # Bag of Gold (+$25 + inventory Gold)
    2018: 26206,  # Iron Stove Cover (100 Armor)
    2019: 26207,  # Steel Chestplate (200 Armor)
    8:    26208,  # Frontier Saddlebag
}


def parse_wad(data: bytes):
    ident, cnt, doff = struct.unpack_from("<4sII", data, 0)
    assert ident in (b"IWAD", b"PWAD")
    lumps = []
    for i in range(cnt):
        off, sz, nm = struct.unpack_from("<II8s", data, doff + i * 16)
        lumps.append((nm.rstrip(b"\x00").decode("ascii", "ignore").upper(), data[off:off + sz]))
    return lumps


def build_wad(lumps: list[tuple[str, bytes]]) -> bytes:
    body = bytearray()
    directory = bytearray()
    offset = 12
    for name, raw in lumps:
        bname = name.upper().encode("ascii")[:8].ljust(8, b"\x00")
        body.extend(raw)
        directory.extend(struct.pack("<II8s", offset if len(raw) else 0, len(raw), bname))
        offset += len(raw)
    header = struct.pack("<4sII", b"PWAD", len(lumps), offset)
    return bytes(header + body + directory)


def decode_doom_patch(raw: bytes, pal: list[tuple[int, int, int, int]]) -> Image.Image | None:
    if len(raw) < 8:
        return None
    if raw[:8] == b"\x89PNG\r\n\x1a\n":
        return Image.open(io.BytesIO(raw)).convert("RGBA")
    w, h, _lx, _ty = struct.unpack_from("<HHhh", raw, 0)
    if w == 0 or h == 0 or w > 2048 or h > 2048 or 8 + w * 4 > len(raw):
        return None
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = img.load()
    for x in range(w):
        col_off = struct.unpack_from("<I", raw, 8 + x * 4)[0]
        if col_off >= len(raw):
            continue
        p = col_off
        while p < len(raw):
            td = raw[p]
            if td == 255 or p + 2 >= len(raw):
                break
            ln = raw[p + 1]
            p += 3
            for j in range(ln):
                if p + j >= len(raw):
                    break
                y = td + j
                if 0 <= y < h:
                    px[x, y] = pal[raw[p + j]]
            p += ln + 1
    return img


def decode_flat(raw: bytes, pal: list[tuple[int, int, int, int]]) -> Image.Image:
    img = Image.new("RGBA", (64, 64))
    px = img.load()
    for i in range(4096):
        px[i % 64, i // 64] = pal[raw[i]]
    return img


def main():
    if OUT_DIR.exists():
        import shutil
        shutil.rmtree(OUT_DIR)
    for sub in ["maps", "textures", "flats", "sprites", "sounds", "music"]:
        (OUT_DIR / sub).mkdir(parents=True, exist_ok=True)

    fd_lumps = parse_wad(gzip.decompress(FREEDOOM_GZ.read_bytes()))
    dbp_lumps = parse_wad(DBP_WAD.read_bytes())

    # Palette from Freedoom/DBP30 (use DBP30 PLAYPAL if present, else Freedoom)
    playpal = next((d for n, d in dbp_lumps if n == "PLAYPAL" and len(d) >= 768), None)
    if playpal is None:
        playpal = next(d for n, d in fd_lumps if n == "PLAYPAL")
    pal = [(playpal[i * 3], playpal[i * 3 + 1], playpal[i * 3 + 2], 255) for i in range(256)]

    # Collect patch lookup from Freedoom first, then override with DBP30 patches
    patch_map: dict[str, bytes] = {}
    for n, d in fd_lumps:
        if len(d) >= 16:
            patch_map[n] = d
    dbp_patches: set[str] = set()
    in_p = False
    for n, d in dbp_lumps:
        if n in ("P_START", "PP_START", "P1_START", "P2_START", "P3_START"):
            in_p = True
            continue
        if n in ("P_END", "PP_END", "P1_END", "P2_END", "P3_END"):
            in_p = False
            continue
        if in_p and len(d) >= 16:
            patch_map[n] = d
            dbp_patches.add(n)

    # 1. Composite all custom DBP30 textures + Skies into textures/MF*.png
    tex1 = next(d for n, d in dbp_lumps if n == "TEXTURE1")
    pnames_raw = next(d for n, d in dbp_lumps if n == "PNAMES")
    num_p = struct.unpack_from("<I", pnames_raw, 0)[0]
    pnames = [pnames_raw[4 + i * 8:12 + i * 8].rstrip(b"\x00").decode("ascii", "ignore").upper() for i in range(num_p)]

    num_t = struct.unpack_from("<I", tex1, 0)[0]
    tex_remap: dict[str, str] = {}
    custom_tex_count = 0
    for i in range(num_t):
        toff = struct.unpack_from("<I", tex1, 4 + i * 4)[0]
        tname = tex1[toff:toff + 8].rstrip(b"\x00").decode("ascii", "ignore").upper()
        w, h = struct.unpack_from("<HH", tex1, toff + 12)
        pcnt = struct.unpack_from("<H", tex1, toff + 20)
        patches = []
        uses_dbp = False
        for p in range(pcnt[0]):
            ox, oy, pidx = struct.unpack_from("<hhH", tex1, toff + 22 + p * 10)
            pname = pnames[pidx] if pidx < len(pnames) else ""
            if pname in dbp_patches:
                uses_dbp = True
            patches.append((ox, oy, pname))
        if not uses_dbp and tname not in ("SKY1", "SKY2", "SKY3"):
            continue
        # Composite texture PNG
        canvas = Image.new("RGBA", (max(1, w), max(1, h)), (0, 0, 0, 0))
        for ox, oy, pname in patches:
            praw = patch_map.get(pname)
            if not praw:
                continue
            pim = decode_doom_patch(praw, pal)
            if pim:
                canvas.alpha_composite(pim, (ox, oy))
        if tname in ("SKY1", "SKY2", "SKY3"):
            new_name = f"MF{tname}"
        else:
            # Stable 8-char collision-safe name: MF + 6 chars (or indexed if dup)
            base = "MF" + tname[:6]
            new_name = base
            n_idx = 0
            while new_name in tex_remap.values():
                n_idx += 1
                new_name = f"MF{tname[:4]}{n_idx:02d}"
            tex_remap[tname] = new_name
        canvas.save(OUT_DIR / "textures" / f"{new_name}.png", optimize=True)
        custom_tex_count += 1

    # 2. Extract all 12 custom DBP30 flats into flats/MFFL*.png
    flat_remap: dict[str, str] = {}
    in_f = False
    f_idx = 0
    for n, d in dbp_lumps:
        if n in ("F_START", "FF_START"):
            in_f = True
            continue
        if n in ("F_END", "FF_END"):
            in_f = False
            continue
        if in_f and len(d) == 4096:
            new_flat = f"MFFL{f_idx:02d}"
            f_idx += 1
            flat_remap[n] = new_flat
            decode_flat(d, pal).save(OUT_DIR / "flats" / f"{new_flat}.png", optimize=True)
    # Per DBP30 DEHACKED: SLIME16 -> CEIL3_4
    if "CEIL3_4" in flat_remap:
        flat_remap["SLIME16"] = flat_remap["CEIL3_4"]

    # 3. Extract all DBP30 sprites in native Doom .lmp format with collision-safe 4-char prefixes!
    # Seed missing rotations from freedoom2_slim first so partial DBP30 overrides (e.g. FATT/SPOS/VILE)
    # NEVER fail GZDoom's R_InstallSprite rotation completeness check!
    fd_in_s = False
    sprite_count = 0
    for n, d in fd_lumps:
        if n in ("S_START", "SS_START"):
            fd_in_s = True
            continue
        if n in ("S_END", "SS_END"):
            fd_in_s = False
            continue
        if not fd_in_s or len(d) < 16:
            continue
        pref = n[:4]
        new_pref = SPRITE_PREFIX_MAP.get(pref)
        if not new_pref:
            continue
        (OUT_DIR / "sprites" / f"{new_pref}{n[4:]}.lmp").write_bytes(d)

    in_s = False
    for n, d in dbp_lumps:
        if n in ("S_START", "SS_START"):
            in_s = True
            continue
        if n in ("S_END", "SS_END"):
            in_s = False
            continue
        if not in_s or len(d) < 16:
            continue
        pref = n[:4]
        new_pref = SPRITE_PREFIX_MAP.get(pref)
        if not new_pref:
            continue
        new_lump = new_pref + n[4:]
        (OUT_DIR / "sprites" / f"{new_lump}.lmp").write_bytes(d)
        sprite_count += 1

    # 4. Extract DBP30 Western DMX sounds (DS* -> MF*)
    sound_names = []
    for n, d in dbp_lumps:
        if n.startswith("DS") and len(d) > 8 and d[0:2] == b"\x03\x00":
            sname = "MF" + n[2:8]
            (OUT_DIR / "sounds" / f"{sname}.lmp").write_bytes(d)
            sound_names.append((n, sname))

    # 5. Extract DBP30 Western MIDI music for all 5 levels
    midi_map = {
        "D_RUNNIN": "MF_MUS01",
        "D_STALKS": "MF_MUS02",
        "D_COUNTD": "MF_MUS03",
        "D_BETWEE": "MF_MUS04",
        "D_DOOM":   "MF_MUS05",
    }
    midi_count = 0
    for n, d in dbp_lumps:
        if n in midi_map and len(d) > 32:
            (OUT_DIR / "music" / f"{midi_map[n]}.mid").write_bytes(d)
            midi_count += 1

    # 6. Extract & convert ALL FIVE PLAYABLE MAPS (MAP01..MAP05 -> MF01..MF05)!
    map_stats = {}
    map_lump_names = {"THINGS", "LINEDEFS", "SIDEDEFS", "VERTEXES", "SEGS", "SSECTORS", "NODES", "SECTORS", "REJECT", "BLOCKMAP"}
    for m_num in range(1, 6):
        src_map = f"MAP0{m_num}"
        dst_map = f"MF0{m_num}"
        idx = next(i for i, (n, _) in enumerate(dbp_lumps) if n == src_map)
        out_lumps: list[tuple[str, bytes]] = [(dst_map, b"")]
        remapped_things = 0
        remapped_tex = 0
        remapped_flats = 0
        p1_start = (0, 0, 0)

        for j in range(idx + 1, min(idx + 12, len(dbp_lumps))):
            lnm, raw = dbp_lumps[j]
            if lnm not in map_lump_names:
                break
            if lnm == "THINGS":
                buf = bytearray()
                for k in range(0, len(raw), 10):
                    x, y, ang, ttype, flags = struct.unpack_from("<hhhHH", raw, k)
                    if ttype == 1:
                        p1_start = (x, y, ang)
                    new_t = THING_TYPE_REMAP.get(ttype, ttype)
                    if new_t != ttype:
                        remapped_things += 1
                    buf.extend(struct.pack("<hhhHH", x, y, ang, new_t, flags))
                # Place a physical Frontier Return Trail Gate 112 units behind/beside Player 1 Start
                # so the player can physically return to Dustwater Crossing at any time!
                import math
                rad = math.radians(p1_start[2] + 180)
                rx = int(p1_start[0] + math.cos(rad) * 108)
                ry = int(p1_start[1] + math.sin(rad) * 108)
                # DoomEdNum 26900 = WW_FrontierReturnArch (physical walk-up return trail arch!)
                buf.extend(struct.pack("<hhhHH", rx, ry, p1_start[2], 26900, 7))
                raw = bytes(buf)
            elif lnm == "SIDEDEFS":
                buf = bytearray(raw)
                for k in range(0, len(raw), 30):
                    for s_off in (4, 12, 20):
                        tn = raw[k + s_off:k + s_off + 8].rstrip(b"\x00").decode("ascii", "ignore").upper()
                        if tn in tex_remap:
                            nt = tex_remap[tn].encode("ascii")[:8].ljust(8, b"\x00")
                            buf[k + s_off:k + s_off + 8] = nt
                            remapped_tex += 1
                raw = bytes(buf)
            elif lnm == "SECTORS":
                buf = bytearray(raw)
                for k in range(0, len(raw), 26):
                    for f_off in (4, 12):
                        fn = raw[k + f_off:k + f_off + 8].rstrip(b"\x00").decode("ascii", "ignore").upper()
                        if fn in flat_remap:
                            nf = flat_remap[fn].encode("ascii")[:8].ljust(8, b"\x00")
                            buf[k + f_off:k + f_off + 8] = nf
                            remapped_flats += 1
                raw = bytes(buf)
            out_lumps.append((lnm, raw))

        wad_bytes = build_wad(out_lumps)
        (OUT_DIR / "maps" / f"{dst_map}.wad").write_bytes(wad_bytes)
        map_stats[dst_map] = {
            "source": src_map,
            "size_bytes": len(wad_bytes),
            "remapped_things": remapped_things,
            "remapped_tex": remapped_tex,
            "remapped_flats": remapped_flats,
            "p1_start": p1_start,
        }

    manifest = {
        "custom_textures": custom_tex_count,
        "tex_remap": tex_remap,
        "flat_remap": flat_remap,
        "sprites": sprite_count,
        "sounds": sound_names,
        "midis": midi_count,
        "maps": map_stats,
    }
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2))
    print(f"DBP30 conversion complete! textures={custom_tex_count} flats={len(flat_remap)} sprites={sprite_count} sounds={len(sound_names)} midis={midi_count}")
    for m, st in map_stats.items():
        print(f"  {m} ({st['source']}): {st['size_bytes']//1024} KB | things={st['remapped_things']} tex={st['remapped_tex']} flats={st['remapped_flats']} start={st['p1_start']}")


if __name__ == "__main__":
    main()
