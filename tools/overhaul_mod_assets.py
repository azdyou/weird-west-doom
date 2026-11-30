#!/usr/bin/env python3
"""
Overhaul Asset Extraction & Replacement Pipeline (Universal Modder Powered)
===========================================================================
Replaces ALL simplistic, smooth, blurry, or mismatched textures & sprites in
web/openworld/assets/{tex,spr}/ with 100% authentic extracted community mod
assets across ALL user-mandated DOOM/GZDoom & Daggerfall Unity mods:

  - DBP30: The Magnificent Five (MF01..MF05 flats & western wall textures)
  - A Fistful of Doom (hires ground/biome/western walls, props, NPCs, smoke, wildlife)
  - BLOOM (Blood + DOOM textures, props, lights, flora, hazards, hybrid monsters)
  - Ashes 2063 Enriched (wasteland flats, brick/steel textures, signage, gear, raiders)
  - Beautiful Doom (GPLv3 VFX: burning forge drum, arcane/fire torches, flashes, casings)
  - Hideous Destructor (original tactical ammo boxes & iron plate vest)
  - DOOMRL Arsenal 1.1.5 (authentic DRLA armors & boots pickups)
  - Survivalism (authentic retro livestock sprite)
  - Daggerfall Unity Community Mods (rmb-resource-pack dungeon stone & statues,
    beautiful-villages banners — ZERO proprietary original Daggerfall art)

Uses Universal Modder (`um sprite`) CLI (`fit`, `pixelate`, `seamless`, `hard-alpha`, `info`)
for consistent crisp retro pixel-art normalization and seamless tiling verification.
"""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from PIL import Image, ImageEnhance

REPO = Path('/home/user/doom-demo')
TEX_DIR = REPO / 'web/openworld/assets/tex'
SPR_DIR = REPO / 'web/openworld/assets/spr'
MANIFEST_PATH = SPR_DIR / 'spr_manifest.json'
UM_ROOT = '/opt/cowboy-work/research_repos/universal-modder'

DBP30 = Path('/opt/cowboy-work/dbp30_converted')
FIST = Path('/opt/cowboy-work/extracted/fistful')
BLOOM = Path('/opt/cowboy-work/research_repos/BloomProject')
ASHES = Path('/opt/cowboy-work/extracted/ashes_2063')
BDOOM = Path('/opt/cowboy-work/research_repos/Beautiful-Doom')
HDEST = Path('/opt/cowboy-work/research_repos/HideousDestructor')
DRLA = Path('/opt/cowboy-work/extracted/doomrl_arsenal')
SURV = Path('/opt/cowboy-work/research_repos/survivalism')
RMB = Path('/opt/cowboy-work/research_repos/rmb-resource-pack')
BVIL = Path('/opt/cowboy-work/research_repos/beautiful-villages')


def run_um(*args):
    env = os.environ.copy()
    env['PYTHONPATH'] = UM_ROOT
    res = subprocess.run(
        [sys.executable, '-m', 'um', *args],
        env=env, capture_output=True, text=True, check=True
    )
    return res.stdout.strip()


def process_texture(src: Path, dst: Path, size=128, seamless=False, colors=None, tint=None, pixelate=False):
    """Normalize an authentic mod texture into crisp retro 128x128 RGB PNG via Universal Modder."""
    assert src.exists(), f'Missing source texture: {src}'
    with tempfile.TemporaryDirectory() as td:
        tmp0 = Path(td) / 'in.png'
        im = Image.open(src).convert('RGB')
        # For rectangular textures like signs, preserve readability while making crisp power-of-two
        if size is not None:
            if isinstance(size, tuple):
                tw, th = size
            else:
                tw, th = size, size
            im = im.resize((tw, th), Image.NEAREST if (im.width <= tw and im.height <= th) else Image.BOX)
        if tint is not None:
            r_m, g_m, b_m = tint
            px = im.load()
            for y in range(im.height):
                for x in range(im.width):
                    r, g, b = px[x, y]
                    px[x, y] = (
                        min(255, int(r * r_m)),
                        min(255, int(g * g_m)),
                        min(255, int(b * b_m)),
                    )
        im.save(tmp0)

        cur = tmp0
        if pixelate and colors:
            tmp1 = Path(td) / 'pix.png'
            w, h = im.size
            run_um('sprite', 'pixelate', str(cur), str(tmp1), '--size', f'{w}x{h}', '--colors', str(colors))
            cur = tmp1
        if seamless:
            tmp2 = Path(td) / 'seam.png'
            run_um('sprite', 'seamless', str(cur), str(tmp2))
            cur = tmp2

        out_im = Image.open(cur).convert('RGB')
        out_im.save(dst, format='PNG', optimize=True)
    return dst.stat().st_size


def process_sprite(src: Path, dst: Path, max_dim=128, hard_alpha=True):
    """Normalize an authentic mod sprite into crisp transparent RGBA PNG via Universal Modder."""
    assert src.exists(), f'Missing source sprite: {src}'
    with tempfile.TemporaryDirectory() as td:
        tmp0 = Path(td) / 'in.png'
        im = Image.open(src).convert('RGBA')
        # Trim empty borders tightly
        bbox = im.getbbox()
        if bbox:
            im = im.crop(bbox)
        # Scale down only if larger than max_dim (using nearest neighbour to preserve pixel crispness)
        w, h = im.size
        if max(w, h) > max_dim:
            sc = max_dim / max(w, h)
            w, h = max(1, int(round(w * sc))), max(1, int(round(h * sc)))
            im = im.resize((w, h), Image.NEAREST)
        im.save(tmp0)

        cur = tmp0
        if hard_alpha:
            tmp1 = Path(td) / 'ha.png'
            run_um('sprite', 'hard-alpha', str(cur), str(tmp1))
            cur = tmp1

        out_im = Image.open(cur).convert('RGBA')
        out_im.save(dst, format='PNG', optimize=True)
        return out_im.size, dst.stat().st_size


# =============================================================================
# 1. TEXTURES: REPLACE ALL 22 SIMPLISTIC/SMOOTH/MISMATCHED + ADD 12 NEW AUTHENTIC
# =============================================================================
# (key, src_path, size, seamless, colors_for_pixelate, tint, source_label)
TEXTURE_JOBS = [
    # --- REPLACING ALL SIMPLISTIC / SMOOTH / MISMATCHED TEXTURES ---
    ('desert_dirt',    DBP30 / 'flats/MFFL07.png',             128, True,  None, None,              'DBP30/flats/MFFL07.png'),
    ('prairie_grass',  FIST / 'hires/grass1.jpg',              128, True,  40,   None,              'Fistful/hires/grass1.jpg'),
    ('pine_moss',      FIST / 'hires/rrock19.jpg',             128, True,  40,   None,              'Fistful/hires/rrock19.jpg'),
    ('swamp_mud',      FIST / 'hires/rrock17.jpg',             128, True,  40,   None,              'Fistful/hires/rrock17.jpg'),
    ('mesa_rock',      DBP30 / 'flats/MFFL02.png',             128, True,  None, None,              'DBP30/flats/MFFL02.png'),
    ('cobble',         DBP30 / 'flats/MFFL03.png',             128, True,  None, None,              'DBP30/flats/MFFL03.png'),
    ('dark_timber',    DBP30 / 'flats/MFFL00.png',             128, False, None, None,              'DBP30/flats/MFFL00.png'),
    ('planks',         DBP30 / 'flats/MFFL11.png',             128, False, None, None,              'DBP30/flats/MFFL11.png'),
    ('wood_wall',      FIST / 'hires/WEST1.png',               128, False, 48,   None,              'Fistful/hires/WEST1.png'),
    ('saloon_wall',    FIST / 'hires/WESTERN1.png',            128, False, 48,   None,              'Fistful/hires/WESTERN1.png'),
    ('fist_planks',    DBP30 / 'flats/MFFL01.png',             128, False, None, None,              'DBP30/flats/MFFL01.png'),
    ('roof_shingle',   FIST / 'hires/brick1.png',              128, False, 40,   (0.68, 0.56, 0.50),'Fistful/hires/brick1.png (shingle slate)'),
    ('rail_ties',      DBP30 / 'flats/MFFL05.png',             128, False, None, None,              'DBP30/flats/MFFL05.png'),
    ('fist_hotel',     DBP30 / 'textures/MFSIGN1.png',         128, False, None, None,              'DBP30/textures/MFSIGN1.png (Texas Hotel)'),
    ('rift_stone',     FIST / 'hires/rrock07.jpg',             128, True,  44,   None,              'Fistful/hires/rrock07.jpg (Hellfire Rift)'),
    ('di_door',        FIST / 'hires/bigdoor7.jpg',            128, False, 48,   None,              'Fistful/hires/bigdoor7.jpg (Occult Skull Door)'),
    ('di_flat_tech',   ASHES / 'FLATS/FLAT23',                 128, False, None, None,              'Ashes2063/FLATS/FLAT23 (Diamond Steel)'),
    ('di_trap_plate_expl',ASHES / 'FLATS/FLOOR1_6',            128, False, None, (1.25, 0.72, 0.65),'Ashes2063/FLATS/FLOOR1_6 (Explosive Plate)'),
    ('di_trap_plate_poison',ASHES / 'FLATS/FLOOR0_3',            128, False, None, (0.72, 1.22, 0.68),'Ashes2063/FLATS/FLOOR0_3 (Poison Plate)'),
    ('di_trap_plate_slow',ASHES / 'FLATS/CEIL3_5',             128, False, None, (0.88, 0.76, 1.25),'Ashes2063/FLATS/CEIL3_5 (Hex Slow Plate)'),
    ('di_trap_plate_spikes',ASHES / 'FLATS/FLOOR1_7',            128, False, None, (1.15, 0.92, 0.72),'Ashes2063/FLATS/FLOOR1_7 (Spike Trap Plate)'),
    ('surv_furnace',   ASHES / 'Textures/BRIK41',              128, False, None, None,              'Ashes2063/Textures/BRIK41 (Forge Brick)'),
    ('surv_bed',       ASHES / 'FLATS/FLOOR1_1',               128, False, None, None,              'Ashes2063/FLATS/FLOOR1_1 (Woven Blanket)'),
    ('stump_top',      FIST / 'textures/woods.jpg',            128, False, 40,   None,              'Fistful/textures/woods.jpg (Cut Timber)'),

    # --- 12 NEW AUTHENTIC MOD ARCHITECTURAL / BIOME / STORYTELLING TEXTURES ---
    ('badlands_rock',    DBP30 / 'flats/MFFL08.png',           128, True,  None, None,              'DBP30/flats/MFFL08.png'),
    ('dfu_dungeon_stone',RMB / 'Assets/Textures/Buildings/1401_0-0.png', 128, True,  None, None,              'DFU rmb-resource-pack/1401_0-0.png'),
    ('saloon_carpet',    FIST / 'hires/flat5_3.jpg',           128, True,  36,   None,              'Fistful/hires/flat5_3.jpg'),
    ('saloon_floor',     FIST / 'hires/flat5_2.jpg',           128, False, 36,   None,              'Fistful/hires/flat5_2.jpg'),
    ('dbp30_vault_safe', DBP30 / 'textures/MFSAFE.png',        128, False, None, None,              'DBP30/textures/MFSAFE.png'),
    ('dbp30_wanted_wall',DBP30 / 'textures/MFPLAST6.png',      128, False, None, None,              'DBP30/textures/MFPLAST6.png'),
    ('dbp30_gun_rack',   DBP30 / 'textures/MFGUNS.png',        128, False, None, None,              'DBP30/textures/MFGUNS.png'),
    ('dbp30_ammo_cab',   DBP30 / 'textures/MFPAMMO1.png',      128, False, None, None,              'DBP30/textures/MFPAMMO1.png'),
    ('dbp30_ok_corral',  DBP30 / 'textures/MFCORR02.png',      128, False, None, None,              'DBP30/textures/MFCORR02.png'),
    ('dbp30_dentist_sign',DBP30 / 'textures/MFSIGN7.png',      128, False, None, None,              'DBP30/textures/MFSIGN7.png'),
    ('ashes_warn_sign',  ASHES / 'Textures/GUNSIGN',           128, False, None, None,              'Ashes2063/Textures/GUNSIGN'),
    ('bloom_occult_arch',BLOOM / 'Textures/YTEXTP68.png',      128, False, None, None,              'BLOOM/Textures/YTEXTP68.png'),
]

# =============================================================================
# 2. SPRITES: REPLACE ALL 11 SIMPLISTIC/MISMATCHED + ADD 41 NEW AUTHENTIC SPRITES
# =============================================================================
# (key, src_path, max_dim, source_label)
SPRITE_JOBS = [
    # --- REPLACING ALL 11 SIMPLISTIC / MISMATCHED SPRITES ---
    ('cow',              SURV / 'src/sprites/monsters/piggy/PIGYA1.png',                   96,  'Survivalism/piggy/PIGYA1.png'),
    ('loot_satchel',     BLOOM / 'Sprites/Items/BHEAA0.png',                               64,  'BLOOM/Sprites/Items/BHEAA0.png'),
    ('smoke_puff',       FIST / 'sprites/Smokes/SMOKB0.png',                               64,  'Fistful/sprites/Smokes/SMOKB0.png'),
    ('lantern',          BLOOM / 'Sprites/Lights/JILMA0.png',                              96,  'BLOOM/Sprites/Lights/JILMA0.png'),
    ('hex_trap',         BLOOM / 'Sprites/Hazard/SP2KA0.png',                              64,  'BLOOM/Sprites/Hazard/SP2KA0.png'),
    ('gravestone',       BLOOM / 'Sprites/Props/YCRSA0.png',                               96,  'BLOOM/Sprites/Props/YCRSA0.png'),
    ('grave_cross',      BLOOM / 'Sprites/Props/YCRWA0.png',                               96,  'BLOOM/Sprites/Props/YCRWA0.png'),
    ('shrine_altar',     BLOOM / 'Sprites/Lights/SKLCA0.png',                              96,  'BLOOM/Sprites/Lights/SKLCA0.png'),
    ('furnace',          BDOOM / 'Sprites/OBJECTS/LightSources/BurningBarrel2/BURBA0.png', 96,  'Beautiful-Doom/BurningBarrel2/BURBA0.png'),
    ('bedroll',          ASHES / 'Sprites/Items/BPAKA0.png',                               64,  'Ashes2063/Sprites/Items/BPAKA0.png'),
    ('di_trap_spikes',   BLOOM / 'Sprites/Hazard/SPIKA0.png',                              96,  'BLOOM/Sprites/Hazard/SPIKA0.png'),

    # --- NEW BLOOM PROPS, FLORA & LIGHTS (9) ---
    ('bloom_cow_skull',       BLOOM / 'Sprites/Props/WCOWA0.png',                          96,  'BLOOM/Sprites/Props/WCOWA0.png'),
    ('bloom_gargoyle_brazier',BLOOM / 'Sprites/Lights/FLV2A0.png',                         96,  'BLOOM/Sprites/Lights/FLV2A0.png'),
    ('bloom_doctor_bag',      BLOOM / 'Sprites/Items/DBAGA0.png',                          64,  'BLOOM/Sprites/Items/DBAGA0.png'),
    ('bloom_dead_tree',       BLOOM / 'Sprites/Flora/TREEA0.png',                         128,  'BLOOM/Sprites/Flora/TREEA0.png'),
    ('bloom_swamp_reeds',     BLOOM / 'Sprites/Flora/ARBXA0.png',                          96,  'BLOOM/Sprites/Flora/ARBXA0.png'),
    ('bloom_unholy_tome',     BLOOM / 'Sprites/Props/UNHBA0.png',                          64,  'BLOOM/Sprites/Props/UNHBA0.png'),
    ('bloom_grave_statue',    BLOOM / 'Sprites/Props/WSCHA0.png',                         128,  'BLOOM/Sprites/Props/WSCHA0.png'),
    ('bloom_burning_log',     BLOOM / 'Sprites/Flora/WOODA0.png',                          96,  'BLOOM/Sprites/Flora/WOODA0.png'),
    ('bloom_iron_torch',      BLOOM / 'Sprites/Lights/STORA0.png',                         96,  'BLOOM/Sprites/Lights/STORA0.png'),

    # --- NEW BLOOM HYBRID MONSTERS: GHOST REAPER (4) & CACOYLE GARGOYLE (4) ---
    ('bloom_reaper_w1',       BLOOM / 'Sprites/Monsters/Hybrid/GhostRevs/SKG2A1.png',     128,  'BLOOM/Hybrid/GhostRevs/SKG2A1.png'),
    ('bloom_reaper_w2',       BLOOM / 'Sprites/Monsters/Hybrid/GhostRevs/SKG2E1.png',     128,  'BLOOM/Hybrid/GhostRevs/SKG2E1.png'),
    ('bloom_reaper_atk',      BLOOM / 'Sprites/Monsters/Hybrid/GhostRevs/SKG2Q1.png',     128,  'BLOOM/Hybrid/GhostRevs/SKG2Q1.png'),
    ('bloom_reaper_dead',     BLOOM / 'Sprites/Monsters/Hybrid/GhostRevs/SKT2Q0.png',     128,  'BLOOM/Hybrid/GhostRevs/SKT2Q0.png'),
    ('bloom_cacoyle_w1',      BLOOM / 'Sprites/Monsters/Hybrid/Cacoyles/CHEOA1.png',      128,  'BLOOM/Hybrid/Cacoyles/CHEOA1.png'),
    ('bloom_cacoyle_w2',      BLOOM / 'Sprites/Monsters/Hybrid/Cacoyles/CHEOC1.png',      128,  'BLOOM/Hybrid/Cacoyles/CHEOC1.png'),
    ('bloom_cacoyle_atk',     BLOOM / 'Sprites/Monsters/Hybrid/Cacoyles/CHEOF1.png',      128,  'BLOOM/Hybrid/Cacoyles/CHEOF1.png'),
    ('bloom_cacoyle_dead',    BLOOM / 'Sprites/Monsters/Hybrid/Cacoyles/CHEDH0.png',      128,  'BLOOM/Hybrid/Cacoyles/CHEDH0.png'),

    # --- NEW ASHES 2063 ENRICHED: WASTELAND RAIDER (4) + PROPS/GEAR (3) ---
    ('ashes_raider_w1',       ASHES / 'Sprites/MONSTERS/RIP2A1.png',                      128,  'Ashes2063/MONSTERS/RIP2A1.png'),
    ('ashes_raider_w2',       ASHES / 'Sprites/MONSTERS/RIP2B1.png',                      128,  'Ashes2063/MONSTERS/RIP2B1.png'),
    ('ashes_raider_atk',      ASHES / 'Sprites/MONSTERS/RIP2F1.png',                      128,  'Ashes2063/MONSTERS/RIP2F1.png'),
    ('ashes_raider_dead',     ASHES / 'Sprites/MONSTERS/RIP2K0.png',                      128,  'Ashes2063/MONSTERS/RIP2K0.png'),
    ('ashes_medkit',          ASHES / 'Sprites/Items/INVMA0.png',                          64,  'Ashes2063/Sprites/Items/INVMA0.png'),
    ('ashes_armor',           ASHES / 'Sprites/Items/ARM1A0.png',                          64,  'Ashes2063/Sprites/Items/ARM1A0.png'),
    ('ashes_barrel',          ASHES / 'Sprites/PROPS/BAR1A0.png',                          96,  'Ashes2063/Sprites/PROPS/BAR1A0.png'),

    # --- NEW BEAUTIFUL DOOM (GPLv3): TORCHES & COMBAT VFX (5) ---
    ('bd_torch_red',          BDOOM / 'Sprites/OBJECTS/LightSources/torches/TTRRA0.png',   96,  'Beautiful-Doom/torches/TTRRA0.png'),
    ('bd_torch_blue',         BDOOM / 'Sprites/OBJECTS/LightSources/torches/TTRBA0.png',   96,  'Beautiful-Doom/torches/TTRBA0.png'),
    ('bd_muzzle_flash',       BDOOM / 'Sprites/SFX/BPUFA0.png',                            64,  'Beautiful-Doom/SFX/BPUFA0.png'),
    ('bd_spark',              BDOOM / 'Sprites/SFX/SPRKA0.png',                            48,  'Beautiful-Doom/SFX/SPRKA0.png'),
    ('bd_casing',             BDOOM / 'Sprites/Casings/CAS1A0.png',                        32,  'Beautiful-Doom/Casings/CAS1A0.png'),

    # --- NEW HIDEOUS DESTRUCTOR (ORIGINAL TACTICAL SPRITES) (3) ---
    ('hd_ammo_355',           HDEST / 'sprites/original/3boxa0.png',                       64,  'HideousDestructor/original/3boxa0.png'),
    ('hd_ammo_776',           HDEST / 'sprites/original/7boxa0.png',                       64,  'HideousDestructor/original/7boxa0.png'),
    ('hd_tactical_vest',      HDEST / 'sprites/original/armca0.png',                       64,  'HideousDestructor/original/armca0.png'),

    # --- NEW DOOMRL ARSENAL 1.1.5 (ARMORS & BOOTS) (4) ---
    ('drla_armor_green',      DRLA / 'sprites/armors/normal/ARM1A0.png',                   64,  'DRLA1.1.5/armors/ARM1A0.png'),
    ('drla_armor_blue',       DRLA / 'sprites/armors/normal/ARM2A0.png',                   64,  'DRLA1.1.5/armors/ARM2A0.png'),
    ('drla_boots_steel',      DRLA / 'sprites/boots/BOOTB0.png',                           64,  'DRLA1.1.5/boots/BOOTB0.png'),
    ('drla_boots_tactical',   DRLA / 'sprites/boots/BOOTG0.png',                           64,  'DRLA1.1.5/boots/BOOTG0.png'),

    # --- NEW FISTFUL OF DOOM (FRONTIER TOWN LIFE & FLORA) (7) ---
    ('fist_chicken',          FIST / 'sprites/chick/CHKNA1.png',                           64,  'Fistful/sprites/chick/CHKNA1.png'),
    ('fist_rat',              FIST / 'sprites/rat/RATTA1.png',                             48,  'Fistful/sprites/rat/RATTA1.png'),
    ('fist_grass_tuft',       FIST / 'sprites/grass/GRA1A0.png',                           64,  'Fistful/sprites/grass/GRA1A0.png'),
    ('fist_church_bell',      FIST / 'sprites/bell/BBLLA0.png',                            96,  'Fistful/sprites/bell/BBLLA0.png'),
    ('fist_tnt_box',          FIST / 'sprites/TBOXA0.png',                                 64,  'Fistful/sprites/TBOXA0.png'),
    ('fist_sheriff_npc',      FIST / 'sprites/sheriff/SHRFA1.png',                        128,  'Fistful/sprites/sheriff/SHRFA1.png'),
    ('fist_beggar_npc',       FIST / 'sprites/beggar/BEGRA1.png',                         128,  'Fistful/sprites/beggar/BEGRA1.png'),

    # --- NEW DFU COMMUNITY MODS (RMB RESOURCE PACK & BEAUTIFUL VILLAGES) (3) ---
    ('dfu_statue_bronze',     RMB / 'Assets/Textures/Miscellaneous/1230_10-0.png',        128,  'DFU rmb-resource-pack/1230_10-0.png'),
    ('dfu_statue_reaper',     RMB / 'Assets/Textures/Miscellaneous/1230_2-0.png',         128,  'DFU rmb-resource-pack/1230_2-0.png'),
    ('dfu_village_banner',    BVIL / 'Textures/5-1B.png',                                 128,  'DFU beautiful-villages/5-1B.png'),
]


def main():
    print('=== RUNNING UNIVERSAL MODDER OVERHAUL EXTRACTION ===')
    # Verify um CLI works
    um_ver = run_um('sprite', 'info', str(DBP30 / 'flats/MFFL07.png'))
    print('Universal Modder probe:', um_ver.splitlines()[0])

    # 1. Process Textures
    total_tex_bytes = 0
    for key, src, sz, seamless, colors, tint, label in TEXTURE_JOBS:
        dst = TEX_DIR / f'{key}.png'
        b = process_texture(src, dst, size=sz, seamless=seamless, colors=colors, tint=tint, pixelate=bool(colors))
        total_tex_bytes += b
        print(f'  [TEX] {key:20s} <- {label:42s} ({b/1024:5.1f} KB)')

    # 2. Process Sprites & Update spr_manifest.json
    manifest = json.loads(MANIFEST_PATH.read_text())
    sprites_map = manifest['sprites']
    total_spr_bytes = 0
    for key, src, max_dim, label in SPRITE_JOBS:
        dst = SPR_DIR / f'{key}.png'
        (w, h), b = process_sprite(src, dst, max_dim=max_dim, hard_alpha=True)
        total_spr_bytes += b
        sprites_map[key] = {'w': w, 'h': h, 'src': label, 'orig': src.name}
        print(f'  [SPR] {key:24s} <- {label:42s} ({w}x{h}, {b/1024:4.1f} KB)')

    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + '\n')
    print(f'\nDONE! Processed {len(TEXTURE_JOBS)} textures ({total_tex_bytes/1024:.1f} KB) + {len(SPRITE_JOBS)} sprites ({total_spr_bytes/1024:.1f} KB).')
    print(f'spr_manifest.json now has {len(sprites_map)} sprites.')


if __name__ == '__main__':
    main()
