#!/usr/bin/env python3
"""
THE WEIRD WEST — Complete Rebuilt Master PK3 Packager
Orchestrates and bundles into `/home/user/doom-demo/web/cowboy/weird_west.pk3`:
  1. DBP30: The Magnificent Five (`MF01..MF05`, 99 Western textures, 12 flats, 3 skies,
     772+ Western sprites, 31 DMX sounds, 5 MIDIs) — 100% collision-safe `MF*` namespace!
  2. Survivalism + Curated Retro 2D Assets (falling multi-species trees, 3-stage ore veins,
     11-frame swinging Axe & Pickaxe, Campfire, 4 extra 2D horrors, Tombstones, Workbench,
     Anvil, Stash Chest, Lanterns, Mine Carts, 24 Inventory Icons, 11 Varied Biome Flats, 14 DMX SFX)
  3. 6 Curated Realm667 2D Supernatural Actors (UndeadPriest, UndeadHunter, TorturedSoul,
     Nightshade, Shade, Cultist) with 100% DMX audio
  4. 4 Architectural Multi-Palette UDMF Frontier Maps (`WW01..WW04`)
  5. 7 Rebuilt Modular ZScript Systems (Real Grid Inventory, 2-Pane Shared Stash, Quick Loot,
     Real Tree Chopping & Pickaxe Mining, Guns of Eschaton Revolver, Graphical Workbench UI,
     Fallout NV Dialogue & Barter, Kenshi World States, Physical Road Travel)
"""

from __future__ import annotations

import os
import random
import re
import struct
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

ROOT = Path("/home/user/doom-demo")
WORK = Path("/opt/cowboy-work")
OUT_PK3 = ROOT / "web" / "cowboy" / "weird_west.pk3"
DBP30_DIR = WORK / "dbp30_converted"
WW_ASSETS_DIR = WORK / "ww_assets"
WW_MAPS_DIR = WORK / "weird_west_maps"
R667_BASE = WORK / "references" / "realm667" / "extracted"


def read_wad_lumps(data: bytes) -> list[tuple[str, bytes]]:
    magic, count, diroff = struct.unpack_from("<4sII", data, 0)
    assert magic in (b"IWAD", b"PWAD")
    out = []
    for i in range(count):
        off, sz, raw_nm = struct.unpack_from("<II8s", data, diroff + i * 16)
        out.append((raw_nm.rstrip(b"\x00").decode("ascii", "ignore"), data[off:off + sz]))
    return out


def pcm16_to_dmx(pcm_s16: bytes, sample_rate: int = 11025) -> bytes:
    n = len(pcm_s16) // 2
    if n == 0:
        return struct.pack("<HHI", 3, sample_rate, 32) + bytes([128] * 32)
    samples = struct.unpack(f"<{n}h", pcm_s16)
    rng = random.Random(1885)
    u8 = bytearray(n + 32)
    for i in range(16):
        u8[i] = 128
    for i, s in enumerate(samples):
        d = rng.random() - rng.random()
        v = int(round((s / 256.0) + 128.0 + d))
        u8[16 + i] = 0 if v < 0 else (255 if v > 255 else v)
    for i in range(16):
        u8[16 + n + i] = 128
    return struct.pack("<HHI", 3, sample_rate, n + 32) + bytes(u8)


def ensure_dmx_sound(raw: bytes) -> bytes:
    if len(raw) >= 8:
        fmt, rate, count = struct.unpack_from("<HHI", raw, 0)
        if fmt == 3 and 4000 <= rate <= 44100 and count <= len(raw) - 8 and raw[:4] not in (b"RIFF", b"OggS", b"fLaC"):
            return raw
    with tempfile.NamedTemporaryFile(suffix=".snd", delete=False) as tf:
        tf.write(raw)
        tmp_in = tf.name
    try:
        proc = subprocess.run(
            ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", tmp_in,
             "-ac", "1", "-ar", "11025", "-f", "s16le", "pipe:1"],
            capture_output=True, check=True,
        )
        return pcm16_to_dmx(proc.stdout, 11025)
    finally:
        if os.path.exists(tmp_in):
            os.unlink(tmp_in)


def strip_ednum(decorate_text: str) -> str:
    return re.sub(
        r"(?im)^(\s*actor\s+[A-Za-z0-9_]+(?:\s*:\s*[A-Za-z0-9_]+)?)\s+\d+(\s*(?://.*)?)$",
        r"\1\2",
        decorate_text,
    )


def collect_realm667_assets():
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

    for label, wpath in wad_packs:
        lumps = read_wad_lumps(wpath.read_bytes())
        in_sp = False
        for nm, data in lumps:
            u = nm.upper()
            if u in ("S_START", "SS_START"):
                in_sp = True
                continue
            if u in ("S_END", "SS_END"):
                in_sp = False
                continue
            if not data:
                continue
            if in_sp:
                ext = ".png" if data[:8] == b"\x89PNG\r\n\x1a\n" else ".lmp"
                files[f"sprites/r667/{u}{ext}"] = data
            elif u == "DECORATE":
                decorate_blocks.append(f"// --- Realm667: {label} ---\n" + strip_ednum(data.decode("utf-8", "ignore")))
            elif u == "ZSCRIPT":
                zscript_blocks.append(f"// --- Realm667: {label} ---\n" + data.decode("utf-8", "ignore"))
            elif u == "SNDINFO":
                sndinfo_blocks.append(f"// --- Realm667: {label} ---\n" + data.decode("utf-8", "ignore"))
            elif u == "GLDEFS":
                gldefs_blocks.append(f"// --- Realm667: {label} ---\n" + data.decode("utf-8", "ignore"))
            elif u.startswith("DS") or data[:4] in (b"RIFF", b"OggS", b"fLaC"):
                files[f"sounds/r667/{u}.lmp"] = ensure_dmx_sound(data)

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
                    files[f"sprites/r667/{Path(name).name}"] = data
                elif low.startswith("brightmaps/"):
                    files[name] = data
                elif low.startswith("sounds/"):
                    if base_u == "DSSLOP":
                        continue
                    files[f"sounds/r667/{base_u}.lmp"] = ensure_dmx_sound(data)
                elif low == "decorate":
                    decorate_blocks.append(f"// --- Realm667: {label} ---\n" + strip_ednum(data.decode("utf-8", "ignore")))
                elif low == "zscript":
                    zscript_blocks.append(f"// --- Realm667: {label} ---\n" + data.decode("utf-8", "ignore"))
                elif low == "sndinfo":
                    lines = [ln for ln in data.decode("utf-8", "ignore").splitlines() if "misc/gibbed" not in ln.lower()]
                    sndinfo_blocks.append(f"// --- Realm667: {label} ---\n" + "\n".join(lines))
                elif low == "gldefs":
                    gldefs_blocks.append(f"// --- Realm667: {label} ---\n" + data.decode("utf-8", "ignore"))

    return files, zscript_blocks, decorate_blocks, sndinfo_blocks, gldefs_blocks


MAPINFO_TEXT = """\
GameInfo
{
    AddEventHandlers = "WW_MasterHandler"
}

DoomEdNums
{
    // Interactive Frontier Stations, Signposts & Survival Structures
    25001 = WW_Workbench
    25002 = WW_Anvil
    25003 = WW_StashChest
    25004 = WW_LootContainer
    25005 = WW_MineLocker
    25006 = WW_CryptReliquary
    25007 = WW_Campfire
    25008 = WW_Bedroll
    25009 = WW_Barricade
    25010 = WW_Signpost
    25011 = WW_HerbBush

    // Named Frontier NPCs
    25020 = WW_SheriffVance
    25021 = WW_BlacksmithAda
    25022 = WW_DocReed
    25023 = WW_PreacherCaleb
    25024 = WW_MinerJed

    // Standing Multi-Species Choppable Trees
    25030 = WW_PineTree
    25031 = WW_OakTree
    25032 = WW_JuniperTree
    25033 = WW_DeadTree

    // Pickaxe-Minable Multi-Stage Ore Veins
    25040 = WW_IronVein
    25041 = WW_SilverVein
    25042 = WW_CoalVein

    // Retro 2D Cemetery / Mine / Wilderness Props & Flora
    25050 = WW_Tombstone1
    25051 = WW_Tombstone2
    25052 = WW_Tombstone3
    25053 = WW_OilLantern
    25054 = WW_MineCart
    25055 = WW_BonePile
    25056 = WW_Bush1
    25057 = WW_DesertShrub
    25058 = WW_WildFlower
    25059 = WW_Fern
    25060 = WW_SwampTree1
    25061 = WW_SwampTree2
    25062 = WW_FallenLog
    25063 = WW_OldStump
    25064 = WW_BoulderRed
    25065 = WW_BoulderGrey
    25066 = WW_RockSpire
    25067 = WW_NecroRock1
    25068 = WW_NecroRock2
    25069 = WW_RootBoulder
    25070 = WW_DecidTree

    // Loose Pickable Items
    25080 = WW_DropTimber
    25081 = WW_DropIron
    25082 = WW_DropSilver
    25083 = WW_DropCoal
    25084 = WW_DropHerb
    25085 = WW_DropBone
    25086 = WW_DropSnakeOil
    25087 = WW_DropGold

    // Weird West Bosses & 2D Horror Bestiary
    25100 = WW_RedboneBoss
    25101 = WW_RiftGuardian
    25102 = WW_CursedPreacher
    25103 = WW_GraveShade
    25104 = WW_Cultist
    25105 = WW_UndeadHunter
    25106 = WW_DesertGhoul
    25107 = WW_DeathIncarnate
    25108 = WW_ShadowStalker
    25109 = WW_HellHound

    // DBP30: The Magnificent Five Authentic Western Enemies
    26001 = MF_DesertDemon
    26002 = MF_Desperado
    26004 = MF_Outlaw
    26005 = MF_OutlawCaco
    26009 = MF_RenegadeDeputy
    26016 = MF_BlackHandBurt
    26058 = MF_ShadowDesperado
    26064 = MF_CursedGunslinger
    26065 = MF_GatlingBandito
    26066 = WW_DeathIncarnate
    26067 = MF_Cannonier
    26068 = MF_ArachnoOutlaw
    26069 = MF_BullBrute
    26071 = MF_BrimstoneElemental

    // DBP30: The Magnificent Five Authentic Western Props
    26100 = MF_TNTBarrel
    26101 = MF_CoveredWagon
    26102 = MF_PokerTable
    26103 = MF_Cactus1
    26104 = MF_PokerTableBtl
    26105 = MF_RecliningCow
    26106 = MF_FlourSack
    26107 = MF_CarvedPillar
    26108 = MF_CactusTall
    26109 = MF_CactusFlower
    26110 = MF_Siesta1
    26111 = MF_Siesta2
    26112 = MF_TelegraphPole
    26113 = MF_GraveCross
    26114 = MF_ShrineCross
    26115 = MF_OakBarrel
    26116 = MF_BayHorse
    26117 = MF_PintoHorse
    26118 = MF_Vulture
    26119 = MF_FrontierDog
    26120 = MF_HangingBucket
    26121 = MF_OccultSkull

    // DBP30 Western Pickups
    26201 = MF_SnakeOilPickup
    26202 = MF_HorseshoePickup
    26203 = MF_CarrotsPickup
    26204 = MF_TurkeyPickup
    26205 = MF_GoldBagPickup
    26206 = MF_StoveArmorPickup
    26207 = MF_SteelPlatePickup
    26208 = MF_SaddlebagPickup

    // Physical Return Trail Arch inside MF01..MF05
    26900 = WW_FrontierReturnArch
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

// ---- CORE FRONTIER REGIONS (WW01..WW04) ----
map WW01 "Dustwater Crossing (Frontier Hub)"
{
    levelnum = 1
    cluster = 10
    sky1 = "MFSKY1", 0.0
    music = "MF_MUS02"
    next = "WW02"
    nointermission
    allowjump
    allowcrouch
    allowfreelook
}

map WW02 "Redbone Canyon & Pine Ridge"
{
    levelnum = 2
    cluster = 10
    sky1 = "MFSKY2", 0.0
    music = "MF_MUS03"
    next = "WW03"
    nointermission
    allowjump
    allowcrouch
    allowfreelook
}

map WW03 "Black Hollow Mine & Rift Cavern"
{
    levelnum = 3
    cluster = 10
    sky1 = "MFSKY3", 0.0
    music = "MF_MUS04"
    fade = "10 14 22"
    next = "WW04"
    nointermission
    allowjump
    allowcrouch
    allowfreelook
}

map WW04 "Weeping Cross Cemetery & Church"
{
    levelnum = 4
    cluster = 10
    sky1 = "MFSKY3", 0.0
    music = "MF_MUS05"
    fade = "16 20 38"
    next = "MF02"
    nointermission
    allowjump
    allowcrouch
    allowfreelook
}

// ---- DBP30: THE MAGNIFICENT FIVE (ALL FIVE PLAYABLE FRONTIER MAPS IN HUB CLUSTER 10!) ----
map MF01 "Sunrise (The Magnificent Five I)"
{
    levelnum = 11
    cluster = 10
    sky1 = "MFSKY1", 0.0
    music = "MF_MUS01"
    next = "MF02"
    nointermission
    allowjump
    allowcrouch
    allowfreelook
}

map MF02 "Tempio Del Diablo (The Magnificent Five II)"
{
    levelnum = 12
    cluster = 10
    sky1 = "MFSKY1", 0.0
    music = "MF_MUS02"
    next = "MF03"
    nointermission
    allowjump
    allowcrouch
    allowfreelook
}

map MF03 "Chaco Canyon (The Magnificent Five III)"
{
    levelnum = 13
    cluster = 10
    sky1 = "MFSKY2", 0.0
    music = "MF_MUS03"
    next = "MF04"
    nointermission
    allowjump
    allowcrouch
    allowfreelook
}

map MF04 "Assault On Rio Lobo (The Magnificent Five IV)"
{
    levelnum = 14
    cluster = 10
    sky1 = "MFSKY2", 0.0
    music = "MF_MUS04"
    next = "MF05"
    nointermission
    allowjump
    allowcrouch
    allowfreelook
}

map MF05 "Corbucci — Black Hand Burt (The Magnificent Five V)"
{
    levelnum = 15
    cluster = 10
    sky1 = "MFSKY3", 0.0
    music = "MF_MUS05"
    next = "WW01"
    nointermission
    allowjump
    allowcrouch
    allowfreelook
}
"""

WW_SNDINFO = """\
// ---- Weird West Survival Tools, Felling, Mining, UI & Guns of Eschaton Revolver ----
ww/axe/draw      WWAXDRW
ww/axe/swish     WWAXSWI
ww/axe/chop      WWAXCHP
ww/tree/fall     WWTRFAL
ww/pick/clang    WWPKCLG
ww/rock/break    WWRKBRK
ww/build/wood    WWBLDWD
ww/loot          WWLOOT1
ww/revolver/cock WWGCOCK
ww/revolver/load WWGLOAD
ww/revolver/eject WWGEJCT
ww/revolver/shot WWGSHOT
ww/ui/click      WWUICLK
ww/quest/up      WWQSTUP

// ---- DBP30: The Magnificent Five Native Western DMX Sounds ----
mf/outlaw/sight  MFPOSIT1
mf/outlaw/shot   MFPISTOL
mf/outlaw/pain   MFPLDETH
mf/outlaw/death  MFPODTH1
mf/outlaw/active MFPOSACT
mf/deputy/shot   MFSHOTGN
mf/desperado/sight MFSGTSIT
mf/desperado/atk MFSGTATK
mf/desperado/pain MFDMACT
mf/desperado/death MFSGTDTH
mf/demon/sight   MFSKESIT
mf/demon/death   MFKNTDTH
mf/burt/sight    MFKNTSIT
mf/burt/death    MFKNTDTH
"""

EXTRA_DECORATE = """\
// --- Weird West Occult Chapel Boss & Cultists (inheriting Realm667 DECORATE actors) ---
Actor WW_CursedPreacher : UndeadPriest
{
    Tag "Brother Malachi, Cursed Preacher"
    Health 420
    Scale 1.12
    Speed 9
    PainChance 70
    DamageFactor "WWSilver", 2.5
    DamageFactor "WWSalt", 2.0
    +BOSS
    DropItem "WW_DropBone", 255
    Obituary "%o received cursed last rites from Brother Malachi."
}

Actor WW_Cultist : Thrall
{
    Tag "Weeping Cross Cultist"
    Health 85
    DamageFactor "WWSilver", 2.4
    DamageFactor "WWSalt", 2.0
    DropItem "WW_DropBone", 140
}

Actor WW_UndeadHunter : UndeadHunter
{
    Tag "Risen Bounty Hunter"
    Health 140
    DamageFactor "WWSilver", 2.4
    DropItem "WW_DropGold", 160
}
"""


def main():
    print("=== REBUILDING THE WEIRD WEST -> web/cowboy/weird_west.pk3 ===")
    # Step 1: Run all 3 generator pipelines freshly!
    subprocess.run([sys.executable, str(ROOT / "tools/extract_dbp30.py")], check=True)
    subprocess.run([sys.executable, str(ROOT / "tools/generate_retro_assets.py")], check=True)
    subprocess.run([sys.executable, str(ROOT / "game/maps/build_weird_west_maps.py")], check=True)

    # Step 2: Collect Realm667 supernatural 2D packs
    r667_files, r667_zs, r667_dec, r667_snd, r667_gl = collect_realm667_assets()
    print(f"  Realm667 collected: {len(r667_files)} files")

    zs_dir = ROOT / "game/zscript"
    zs_modules = [
        "ww_items.zs",
        "ww_harvest_tools.zs",
        "ww_structures_props.zs",
        "ww_dbp30_actors.zs",
        "ww_horrors.zs",
        "ww_npcs_dialogue.zs",
        "ww_ui_handler.zs",
    ]
    root_zscript = [
        'version "4.11"',
        "",
        '#include "zscript/r667_actors.zs"',
    ] + [f'#include "zscript/{m}"' for m in zs_modules]

    OUT_PK3.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(OUT_PK3, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        zf.writestr("MAPINFO", MAPINFO_TEXT)
        zf.writestr("ZSCRIPT", "\n".join(root_zscript) + "\n")
        zf.writestr("zscript/r667_actors.zs", "\n\n".join(r667_zs) + "\n")
        for m in zs_modules:
            zf.writestr(f"zscript/{m}", (zs_dir / m).read_text(encoding="utf-8"))
        zf.writestr("DECORATE", "\n\n".join(r667_dec) + "\n\n" + EXTRA_DECORATE)
        zf.writestr("SNDINFO", WW_SNDINFO + "\n\n" + "\n\n".join(r667_snd) + "\n")
        zf.writestr("GLDEFS", "\n\n".join(r667_gl) + "\n")

        # 4 Rebuilt Multi-Palette UDMF Frontier Maps (WW01..WW04)
        for wp in sorted(WW_MAPS_DIR.glob("WW0*.wad")):
            zf.writestr(f"maps/{wp.name}", wp.read_bytes())

        # ALL FIVE DBP30: The Magnificent Five Playable Maps (MF01..MF05)
        for wp in sorted((DBP30_DIR / "maps").glob("MF0*.wad")):
            zf.writestr(f"maps/{wp.name}", wp.read_bytes())

        # DBP30 Textures, Skies, Flats, Sprites, Sounds, MIDIs
        for sub in ("textures", "flats", "sprites", "sounds", "music"):
            for fp in sorted((DBP30_DIR / sub).glob("*")):
                zf.writestr(f"{sub}/dbp30/{fp.name}" if sub != "music" else f"music/{fp.name}", fp.read_bytes())

        # Survivalism + Custom Retro 2D Assets (Trees, Ore Veins, Axe, Pickaxe, Horrors, Props, Icons, Flats, Textures, SFX)
        for sub in ("sprites", "flats", "textures", "graphics", "sounds"):
            for fp in sorted((WW_ASSETS_DIR / sub).glob("*")):
                zf.writestr(f"{sub}/ww/{fp.name}" if sub != "graphics" else f"graphics/{fp.name}", fp.read_bytes())

        # Realm667 2D Horrors (Sprites, Brightmaps, DMX Sounds)
        for k, v in sorted(r667_files.items()):
            zf.writestr(k, v)

    size_mb = OUT_PK3.stat().st_size / (1024.0 * 1024.0)
    print(f"=== SUCCESS! Built {OUT_PK3} ({size_mb:.2f} MB) ===")


if __name__ == "__main__":
    main()
