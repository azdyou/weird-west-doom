#!/usr/bin/env python3
"""
Builds optimized, cleanly patched browser-ready working packages for THE COWBOY GAME:
  1. /opt/cowboy-work/working/freedoom2_slim.wad (+ .gz = 7.6 MB for fast browser load)
  2. /opt/cowboy-work/working/fistful_world.pk3  (A Fistful of GZDoom world/maps/enemies/props)
  3. /opt/cowboy-work/working/hnd_gunslinger.pk3 (High Noon Drifter v1.2c gunslinger combat/HUD)

Untouched originals in /opt/cowboy-work/originals/ are NEVER modified.
"""
import gzip, io, os, re, struct, subprocess, tempfile, zipfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_western_midi

FF_SRC = "/opt/cowboy-work/originals/fistful/FISTFUL250519.pk3"
HND_SRC = "/opt/cowboy-work/originals/hnd/HighNoonDrifter-v1.2c.pk3"
FD2_SRC = "/usr/share/games/doom/freedoom2.wad"

WORK_DIR = "/opt/cowboy-work/working"
os.makedirs(WORK_DIR, exist_ok=True)

FD2_SLIM = os.path.join(WORK_DIR, "freedoom2_slim.wad")
FD2_SLIM_GZ = os.path.join(WORK_DIR, "freedoom2_slim.wad.gz")
FF_OUT = os.path.join(WORK_DIR, "fistful_world.pk3")
HND_OUT = os.path.join(WORK_DIR, "hnd_gunslinger.pk3")

PBR_SKIP_RE = re.compile(r"(normal|roughness|metalness|metallic|gloss|specular|_n\.|_s\.|_r\.|\.bip$|\.psd$|\.blend$|\.zip$|\.mm3d$|\.obj$|\.mtl$)", re.I)
JANE_KEEP_SKINS = {"holster.tga", "wq_female1_head_damage_2.tga", "wq_female1_lower_damage_2.tga", "wq_female1_upper_damage_2.tga", "janedef.dec", "jane.md3"}
BRAND_CONFLICT_GFX = {
    "graphics/titlepic.png", "graphics/interpic.png", "graphics/m_doom.png",
    "graphics/m_hurt.png", "graphics/m_jkill.png", "graphics/m_nmare.png",
    "graphics/m_rough.png", "graphics/m_skull1.png", "graphics/m_skull2.png", "graphics/m_ultra.png"
}

def build_slim_freedoom2():
    fd = open(FD2_SRC, "rb").read()
    sig, nlumps, dirofs = struct.unpack("<4sII", fd[:12])
    MAP_LUMPS = {"THINGS","LINEDEFS","SIDEDEFS","VERTEXES","SEGS","SSECTORS","NODES","SECTORS","REJECT","BLOCKMAP","BEHAVIOR","SCRIPTS"}
    out_lumps = []
    skip_map = False
    for i in range(nlumps):
        ofs, sz, raw = struct.unpack("<II8s", fd[dirofs+i*16:dirofs+(i+1)*16])
        nm = raw.rstrip(b"\x00").decode("ascii", "replace")
        m = re.match(r"^MAP(\d\d)$", nm)
        if m:
            skip_map = (m.group(1) != "01")
            if skip_map: continue
        elif skip_map and nm in MAP_LUMPS:
            continue
        else:
            skip_map = False
        out_lumps.append((raw, fd[ofs:ofs+sz]))

    buf = bytearray(12)
    dirs = []
    for raw, ldata in out_lumps:
        ofs = len(buf)
        buf.extend(ldata)
        dirs.append(struct.pack("<II8s", ofs, len(ldata), raw))
    ndir = len(buf)
    for e in dirs: buf.extend(e)
    buf[:12] = struct.pack("<4sII", sig, len(out_lumps), ndir)
    open(FD2_SLIM, "wb").write(buf)
    with gzip.open(FD2_SLIM_GZ, "wb", compresslevel=9) as gz:
        gz.write(buf)
    print(f"[1/3] Freedoom2 slim: {len(fd)/1e6:.2f} MB -> {len(buf)/1e6:.2f} MB (gz: {os.path.getsize(FD2_SLIM_GZ)/1e6:.2f} MB)")

def clean_outlwtex(data: bytes) -> bytes:
    sig, nlumps, dirofs = struct.unpack("<4sII", data[:12])
    lumps = []
    for i in range(nlumps):
        ofs, sz, raw_nm = struct.unpack("<II8s", data[dirofs + i*16 : dirofs + (i+1)*16])
        nm = raw_nm.rstrip(b"\x00").decode("ascii", "replace")
        if nm == "_LIST_25":
            continue
        lumps.append((raw_nm, data[ofs:ofs+sz]))
    out = bytearray(12)
    dirs = []
    for raw_nm, ldata in lumps:
        ofs = len(out)
        out.extend(ldata)
        dirs.append(struct.pack("<II8s", ofs, len(ldata), raw_nm))
    ndir = len(out)
    for e in dirs: out.extend(e)
    out[:12] = struct.pack("<4sII", sig, len(lumps), ndir)
    return bytes(out)

def fix_animdefs(text: str) -> str:
    out = []
    in_fire = False
    for line in text.splitlines():
        s = line.strip()
        up = s.upper()
        if up.startswith("FIRETEXTURE"):
            in_fire = True
            out.append(f"// [GZDoom 4.11.3 compat: omitted 4.12+ FIRETEXTURE] {s}")
            continue
        if in_fire:
            if up.startswith("COLOR ") or s == "":
                continue
            in_fire = False
        out.append(line)
    return "\n".join(out) + "\n"

def fix_fisthandler(text: str) -> str:
    return re.sub(r'\byt\s*=\s*true\s*;', 'yt = false; // [THE COWBOY GAME: disabled leftover debug half-damage cheat]', text)

def fix_gameinfo(text: str) -> str:
    return 'STARTUPTITLE = "THE COWBOY GAME"\nSTARTUPCOLORS = "cc4400", "2b180e"\nIWAD = "freedoom2.wad"\n'

def fix_mapinfo_dec(text: str) -> str:
    text = re.sub(r'borderflat\s*=\s*"?BRICK"?', 'borderflat = "wwood7"', text, flags=re.I)
    text = re.sub(r'"BRICK"', '"#8b3a2b"', text)
    text = re.sub(r'\bBRICK\b', '"#8b3a2b"', text)
    # Remove .ogg extensions on Music = lines so GZDoom resolves our native OPL3/ADLMIDI .mid tracks
    text = re.sub(r'(Music\s*=\s*"[^"]+)\.ogg"', r'\1"', text, flags=re.I)
    # Remove Fistful's Episode declarations because cowboy_expansion.pk3 defines the unified 3-episode structure
    text = re.sub(r'(?ms)^\s*clearepisodes\s*$', '// [unified in cowboy_expansion.pk3]', text)
    text = re.sub(r'(?ms)^\s*episode\s+\S+\s*\{[^}]*\}', '// [episode unified in cowboy_expansion.pk3]', text)
    return text


def is_valid_dmx(data: bytes) -> bool:
    if len(data) < 12:
        return False
    fmt, sr, n = struct.unpack("<HHI", data[:8])
    return fmt == 3 and 4000 <= sr <= 65535 and abs((len(data) - 8) - n) <= 64


def encode_dmx(pcm_u8: bytes, sr: int) -> bytes:
    """Wrap raw 8-bit unsigned mono PCM bytes in a Doom DMX (.lmp) header with 16-byte pad."""
    if not pcm_u8:
        pcm_u8 = b"\x80" * 32
    pad_l = bytes([pcm_u8[0]]) * 16
    pad_r = bytes([pcm_u8[-1]]) * 16
    body = pad_l + pcm_u8 + pad_r
    return struct.pack("<HHI", 3, sr, len(body)) + body


def encode_voc16(pcm_s16le: bytes, sr: int) -> bytes:
    """Wrap raw 16-bit signed LE mono PCM in Creative Voice File v1.20 Block Type 9 (.voc).
    Decoded natively by GZDoom 4.11.3's built-in oalsound.cpp VOC loader (zero libsndfile needed)."""
    if not pcm_s16le:
        pcm_s16le = b"\x00\x00" * 32
    hdr = b"Creative Voice File\x1a" + struct.pack("<HHH", 0x001A, 0x0114, (~0x0114 + 0x1234) & 0xFFFF)
    blen = 12 + len(pcm_s16le)
    b9_hdr = bytes([9, blen & 0xFF, (blen >> 8) & 0xFF, (blen >> 16) & 0xFF])
    b9_meta = struct.pack("<IBBHI", sr, 16, 1, 4, 0)
    return hdr + b9_hdr + b9_meta + pcm_s16le + b"\x00"


def convert_sfx_for_wasm(data: bytes, ext: str, prefer_voc16: bool = False) -> tuple[str, bytes]:
    """
    Convert any SFX (.ogg, .wav, .flac, .mp3, etc.) into a 100% native GZDoom WASM format:
      - Already-valid Doom DMX (.lmp) -> preserved untouched
      - Tier 1 (prefer_voc16=True and dur <= 4.0s): 16-bit signed PCM Creative .voc @ 22050 Hz
      - Tier 2 (dur <= 4.0s): 8-bit TPDF-dithered Doom DMX .lmp @ 22050 Hz
      - Tier 3 (dur >  4.0s): 8-bit TPDF-dithered Doom DMX .lmp @ 11025 Hz
    Returns (new_ext, encoded_bytes).
    """
    if ext == ".lmp" and is_valid_dmx(data):
        return ".lmp", data

    with tempfile.NamedTemporaryFile(suffix=(ext or ".bin"), delete=False) as tf_in:
        tf_in.write(data)
        in_path = tf_in.name
    try:
        # First decode to 22050 Hz 16-bit signed LE mono PCM via ffmpeg (fast, single decode!)
        p16 = subprocess.run(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", in_path,
             "-vn", "-ac", "1", "-ar", "22050", "-f", "s16le", "-acodec", "pcm_s16le", "pipe:1"],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=30
        )
        if p16.returncode != 0 or len(p16.stdout) < 4:
            return ext, data

        dur = (len(p16.stdout) // 2) / 22050.0
        if prefer_voc16 and dur <= 4.0:
            return ".voc", encode_voc16(p16.stdout, 22050)

        target_sr = 22050 if dur <= 4.0 else 11025
        p8 = subprocess.run(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", in_path,
             "-vn", "-ac", "1", "-af", f"aresample={target_sr}:dither_method=triangular",
             "-f", "u8", "-acodec", "pcm_u8", "pipe:1"],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=30
        )
        if p8.returncode == 0 and len(p8.stdout) >= 4:
            return ".lmp", encode_dmx(p8.stdout, target_sr)
    except Exception:
        pass
    finally:
        if os.path.exists(in_path):
            os.remove(in_path)
    return ext, data


def detect_embedded_audio_ext(ldata: bytes) -> str | None:
    """Identify non-DMX audio blobs inside nested PWADs by unambiguous magic bytes."""
    if len(ldata) < 16:
        return None
    b4 = ldata[:4]
    if b4 == b"OggS":
        return ".ogg"
    if b4 == b"RIFF" and ldata[8:12] == b"WAVE":
        return ".wav"
    if b4 == b"fLaC":
        return ".flac"
    if b4[:3] == b"ID3" and ldata[3] in (2, 3, 4):
        return ".mp3"
    return None


def convert_nested_wad_audio(wad_bytes: bytes) -> tuple[bytes, int]:
    """Scan all lumps inside a nested WAD and transcode OGG/WAV/FLAC/MP3 lumps to native Doom DMX."""
    if len(wad_bytes) < 12 or wad_bytes[:4] not in (b"PWAD", b"IWAD"):
        return wad_bytes, 0
    sig, nlumps, dirofs = struct.unpack("<4sII", wad_bytes[:12])
    lumps = []
    converted = 0
    for i in range(nlumps):
        ofs, sz, raw_nm = struct.unpack("<II8s", wad_bytes[dirofs + i*16 : dirofs + (i+1)*16])
        ldata = wad_bytes[ofs:ofs+sz]
        ext = detect_embedded_audio_ext(ldata)
        if ext is not None:
            new_ext, new_bytes = convert_sfx_for_wasm(ldata, ext, prefer_voc16=False)
            if new_ext in (".lmp", ".voc") and new_bytes is not ldata:
                ldata = new_bytes
                converted += 1
        lumps.append((raw_nm, ldata))
    if converted == 0:
        return wad_bytes, 0
    out = bytearray(12)
    dirs = []
    for raw_nm, ldata in lumps:
        ofs = len(out)
        out.extend(ldata)
        dirs.append(struct.pack("<II8s", ofs, len(ldata), raw_nm))
    ndir = len(out)
    for e in dirs:
        out.extend(e)
    out[:12] = struct.pack("<4sII", sig, len(lumps), ndir)
    return bytes(out), converted

def optimize_image(data: bytes, name: str, max_dim: int = 512, force_jpg_sky: bool = False) -> tuple[str, bytes]:
    try:
        im = Image.open(io.BytesIO(data))
        w, h = im.size
        if max(w, h) > max_dim:
            scale = max_dim / float(max(w, h))
            im = im.resize((max(1, int(w * scale)), max(1, int(h * scale))), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        ext = os.path.splitext(name)[1].lower()
        out_name = name
        if force_jpg_sky and im.mode in ("RGB", "RGBA") and (im.mode == "RGB" or im.getextrema()[3][0] == 255):
            im.convert("RGB").save(buf, format="JPEG", quality=82, optimize=True)
            out_name = os.path.splitext(name)[0] + ".jpg"
        elif ext in (".jpg", ".jpeg"):
            im.convert("RGB").save(buf, format="JPEG", quality=78, optimize=True)
        elif ext == ".tga":
            im.save(buf, format="TGA", compression="tga_rle")
        else:
            if im.mode not in ("RGBA", "RGB", "P", "L"):
                im = im.convert("RGBA")
            im.save(buf, format="PNG", optimize=True, compress_level=9)
        res = buf.getvalue()
        return (out_name, res) if len(res) < len(data) else (name, data)
    except Exception:
        return name, data

def build_fistful_world():
    with zipfile.ZipFile(FF_SRC, "r") as zin:
        modeldef_text = ""
        for info in zin.infolist():
            low = info.filename.lower()
            if "modeldef" in low or low.startswith("mdefs/") or low.endswith("janedef.dec"):
                modeldef_text += "\n" + zin.read(info).decode("utf-8", "ignore")
        ref_paths = set(m.lower().strip("/") for m in re.findall(r'path\s+"([^"]+)"', modeldef_text, re.I))

        def is_ref_model(low: str) -> bool:
            if not low.startswith("models/"):
                return True
            if low.startswith("models/players/wq_female1/"):
                return os.path.basename(low) in JANE_KEEP_SKINS
            d = os.path.dirname(low).strip("/")
            if d in ref_paths:
                return True
            for rp in ref_paths:
                if rp != "models" and (d == rp or d.startswith(rp + "/")):
                    return True
            return False

        # Track existing ogg names to prevent duplicate .wav->.ogg collisions (like rem_rld)
        existing_lower = set(i.filename.lower() for i in zin.infolist() if not i.is_dir())

        items = []
        for info in zin.infolist():
            if info.is_dir(): continue
            fn = info.filename
            low = fn.lower()
            if low.startswith("hires/"): continue
            if low == "sbarinfo.dec": continue
            if low == "textures/anifire.webp": continue  # GZDoom 4.11.3 does not decode WebP textures
            if low in ("test.wad", "fodtest.wad"): continue
            if low in BRAND_CONFLICT_GFX: continue
            if low.startswith("models/"):
                if not is_ref_model(low): continue
                if PBR_SKIP_RE.search(os.path.basename(low)) and os.path.basename(low) not in modeldef_text.lower():
                    continue
            if low.endswith(".wav") and (low[:-4] + ".ogg") in existing_lower:
                continue  # Prefer existing .ogg when both .wav and .ogg exist
            items.append((fn, zin.read(info)))

    midi_tracks = build_western_midi.generate_all(os.path.join(WORK_DIR, "midi"))

    def process_item(pair):
        fn, data = pair
        low = fn.lower()
        ext = os.path.splitext(low)[1]

        if low == "outlwtex.wad":
            data = clean_outlwtex(data)
        elif ext == ".wad":
            data, _n = convert_nested_wad_audio(data)
        elif low == "animdefs.dec":
            data = fix_animdefs(data.decode("utf-8", "replace")).encode("utf-8")
        elif low == "zs/fisthandler.zs":
            data = fix_fisthandler(data.decode("utf-8", "replace")).encode("utf-8")
        elif low == "gameinfo.txt":
            data = fix_gameinfo(data.decode("utf-8", "replace")).encode("utf-8")
        elif low == "mapinfo.dec":
            data = fix_mapinfo_dec(data.decode("utf-8", "replace")).encode("utf-8")
        elif ext in (".png", ".jpg", ".jpeg", ".tga"):
            if low.startswith("textures/sky/"):
                fn, data = optimize_image(data, fn, max_dim=512, force_jpg_sky=True)
            elif low.startswith("models/players/wq_female1/") and ext == ".tga":
                fn, data = optimize_image(data, fn, max_dim=256)
            elif low.startswith("models/") or len(data) > 160_000:
                max_d = 256 if low.startswith(("models/pipes/", "models/wagon/", "models/furni/", "models/piano/", "models/misc/", "models/boat/")) else 384
                fn, data = optimize_image(data, fn, max_dim=max_d)
        elif low.startswith("music/") and ext in (".ogg", ".mp3", ".wav", ".flac"):
            base = os.path.splitext(os.path.basename(fn))[0]
            mid_key = base + ".mid"
            fn = os.path.splitext(fn)[0] + ".mid"
            data = midi_tracks.get(mid_key, midi_tracks["fistit.mid"])
        elif low.startswith("sounds/") and ext in (".wav", ".mp3", ".ogg", ".flac", ".aiff", ".opus"):
            new_ext, new_d = convert_sfx_for_wasm(data, ext, prefer_voc16=False)
            fn = os.path.splitext(fn)[0] + new_ext
            data = new_d
        return fn, data

    with ThreadPoolExecutor(max_workers=6) as ex:
        processed = list(ex.map(process_item, items))

    seen = set()
    with zipfile.ZipFile(FF_OUT, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zout:
        for fn, data in processed:
            k = fn.lower()
            if k in seen: continue
            seen.add(k)
            zout.writestr(fn, data)
    print(f"[2/3] Fistful World PK3: {os.path.getsize(FF_SRC)/1e6:.2f} MB -> {os.path.getsize(FF_OUT)/1e6:.2f} MB ({len(seen)} files)")

def build_hnd_gunslinger():
    midi_tracks = build_western_midi.generate_all(os.path.join(WORK_DIR, "midi"))
    with zipfile.ZipFile(HND_SRC, "r") as zin:
        items = []
        for info in zin.infolist():
            if info.is_dir(): continue
            low = info.filename.lower()
            # Keep Doom/Freedoom support 100% intact; omit non-Doom IWAD filters (Chex/Heretic/Hexen/Strife)
            if low.startswith(("filter/game-chex/", "filter/game-heretic/", "filter/game-hexen/", "filter/game-strife/")):
                continue
            if low in BRAND_CONFLICT_GFX:
                continue
            items.append((info.filename, zin.read(info)))

    def process_hnd(pair):
        fn, data = pair
        low = fn.lower()
        if low.endswith(".zsc") and b"Inventory.PickupFlash" in data:
            txt = data.decode("utf-8", "replace")
            txt = re.sub(r'^\s*\+?Inventory\.PickupFlash\s*;?.*$', '// [4.11.3 compat: removed deprecated Inventory.PickupFlash]', txt, flags=re.M | re.I)
            data = txt.encode("utf-8")
        # Upgrade regular WhipGuard so Whip Deflect (RMB on Revolver / LMB+RMB on Double Whips)
        # actively reflects enemy projectiles & dynamite back at attackers even without Berserk!
        if low == "zactors/weapons/wep0-whip.zsc":
            txt = data.decode("utf-8", "replace")
            if "class WhipGuard : FastProjectile" in txt and "+MIRRORREFLECT" not in txt.split("class WhipGuardReflective")[0]:
                txt = txt.replace(
                    "-NOBLOCKMAP\n    }",
                    "-NOBLOCKMAP\n        +REFLECTIVE\n        +MIRRORREFLECT\n        +AIMREFLECT\n    }",
                    1,
                )
                txt = txt.replace(
                    "-NOBLOCKMAP\r\n    }",
                    "-NOBLOCKMAP\r\n        +REFLECTIVE\n        +MIRRORREFLECT\n        +AIMREFLECT\n    }",
                    1,
                )
                data = txt.encode("utf-8")
        ext = os.path.splitext(low)[1]
        if low.startswith("sounds/") and ext in (".ogg", ".wav", ".mp3", ".flac", ".aiff", ".opus"):
            # Hero weapon & player combat SFX get crisp 16-bit PCM Creative .voc @ 22050 Hz!
            # All other SFX get TPDF-dithered Doom DMX .lmp (22050 Hz short / 11025 Hz long).
            is_hero_sfx = low.startswith(("sounds/weapons/", "sounds/player/"))
            new_ext, new_d = convert_sfx_for_wasm(data, ext, prefer_voc16=is_hero_sfx)
            fn = os.path.splitext(fn)[0] + new_ext
            data = new_d
        elif low.startswith("music/") and ext in (".ogg", ".mp3", ".wav", ".flac"):
            base = os.path.splitext(os.path.basename(fn))[0]
            mid_key = base + ".mid"
            fn = os.path.splitext(fn)[0] + ".mid"
            data = midi_tracks.get(mid_key, midi_tracks["D_DM2TTL.mid"])
        return fn, data

    with ThreadPoolExecutor(max_workers=6) as ex:
        processed = list(ex.map(process_hnd, items))

    seen = set()
    with zipfile.ZipFile(HND_OUT, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zout:
        for fn, data in processed:
            k = fn.lower()
            if k in seen: continue
            seen.add(k)
            zout.writestr(fn, data)
    print(f"[3/3] HND Gunslinger PK3: {os.path.getsize(HND_SRC)/1e6:.2f} MB -> {os.path.getsize(HND_OUT)/1e6:.2f} MB ({len(seen)} files)")

if __name__ == "__main__":
    build_slim_freedoom2()
    build_fistful_world()
    build_hnd_gunslinger()
    tot = os.path.getsize(FD2_SLIM_GZ) + os.path.getsize(FF_OUT) + os.path.getsize(HND_OUT)
    print(f"\nTOTAL CORE DATA (gz IWAD + Fistful World + HND Gunslinger) = {tot/1e6:.2f} MB")
