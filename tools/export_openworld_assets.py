#!/usr/bin/env python3
"""
Export verified retro Weird West textures & sprites from web/cowboy/weird_west.pk3
into compact, web-ready PNGs under web/openworld/assets/ (free existing project assets only).
Also writes a contact sheet to /tmp/ow_assets_sheet.png for visual QA.
"""
import io
import os
import zipfile
from PIL import Image, ImageDraw

PK3_PATH = os.path.join("web", "cowboy", "weird_west.pk3")
OUT_TEX = os.path.join("web", "openworld", "assets", "tex")
OUT_SPR = os.path.join("web", "openworld", "assets", "spr")

TEX_MAP = {
    "wood_wall.png":    "flats/ww/WW_PLANK.png",
    "saloon_wall.png":  "textures/dbp30/MFPANWIN.png",
    "saloon_bar.png":   "textures/dbp30/MFPANBUL.png",
    "chapel_wall.png":  "textures/dbp30/MFZZWO05.png",
    "dark_timber.png":  "textures/ww/WW_TIMBR.png",
    "adobe_wall.png":   "textures/dbp30/MFSTUCWI.png",
    "bank_stone.png":   "textures/dbp30/MFBANKWA.png",
    "roof_shingle.png": "flats/ww/WW_ROOF1.png",
    "door_wood.png":    "textures/dbp30/MFDOOR1.png",
    "mesa_rock.png":    "textures/ww/WW_MESA1.png",
    "cave_rock.png":    "textures/ww/WW_CAVE1.png",
    "cobble.png":       "flats/ww/WW_COBBL.png",
    "planks.png":       "flats/ww/WW_PLANK.png",
    "rail_ties.png":    "flats/ww/WW_RAIL.png",
    "rift_stone.png":   "flats/ww/WW_RIFT.png",
    "fence.png":        "textures/dbp30/MFFENCE.png",
    "desert_dirt.png":  "flats/ww/WW_REDDT.png",
    "prairie_grass.png":"flats/ww/WW_GRASS.png",
    "swamp_mud.png":    "flats/ww/WW_MUD.png",
    "pine_moss.png":    "flats/ww/WW_MOSS.png",
}

SPR_MAP = {
    "tree_dead.png":    "sprites/ww/NTREA0.png",
    "tree_gnarled.png": "sprites/ww/NTRFA0.png",
    "tree_swamp.png":   "sprites/ww/NTRHA0.png",
    "tree_scrub.png":   "sprites/ww/NTRIA0.png",
    "bush.png":         "sprites/ww/BUSNA0.png",
    "rock_prop.png":    "sprites/ww/NROKA0.png",
    "ore_iron.png":     "sprites/ww/WWIRA0.png",
    "ore_silver.png":   "sprites/ww/WWSVA0.png",
    "ore_coal.png":     "sprites/ww/WWCLA0.png",
    "crate.png":        "sprites/ww/WWCHA0.png",
    "lantern.png":      "sprites/ww/WWLNA0.png",
    "workbench.png":    "sprites/ww/WWWBA0.png",
    "bedroll.png":      "sprites/ww/WWBDA0.png",
    "foe_outlaw.png":   "sprites/r667/DEHUA1.png",
    "foe_ghoul.png":    "sprites/ww/GHULA1C1.png",
    "foe_preacher.png": "sprites/r667/UNDPA1.png",
    "foe_wraith.png":   "sprites/r667/NSHAA1C1.png",
    "foe_horror.png":   "sprites/r667/TORTA1.png",
    "foe_shadow.png":   "sprites/ww/SHDWA1.png",
}


def make_cactus_sprite(path: str):
    """Crisp hand-crafted 48x64 retro pixel-art saguaro cactus matching our Western palette."""
    w, h = 48, 64
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = img.load()
    pal = [(34, 78, 42, 255), (52, 114, 58, 255), (76, 146, 74, 255), (24, 52, 28, 255)]

    def rect(x0, y0, x1, y1):
        for y in range(max(0, y0), min(h, y1)):
            for x in range(max(0, x0), min(w, x1)):
                if x == x0 or x == x1 - 1:
                    px[x, y] = pal[3]
                elif (x - x0) % 3 == 1:
                    px[x, y] = pal[2]
                elif (x - x0) % 3 == 0:
                    px[x, y] = pal[0]
                else:
                    px[x, y] = pal[1]

    # Main trunk
    rect(19, 8, 29, 63)
    rect(21, 5, 27, 9)
    # Left arm
    rect(8, 22, 15, 40)
    rect(10, 19, 14, 23)
    rect(11, 35, 20, 41)
    # Right arm
    rect(33, 15, 40, 34)
    rect(34, 12, 38, 16)
    rect(28, 29, 37, 35)
    img.save(path, optimize=True)


def make_gravestone_sprite(path: str):
    """Crisp 40x52 retro pixel-art frontier tombstone."""
    w, h = 40, 52
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([10, 16, 30, 50], fill=(116, 110, 102, 255), outline=(44, 40, 36, 255))
    d.pieslice([10, 8, 30, 24], 180, 360, fill=(116, 110, 102, 255), outline=(44, 40, 36, 255))
    d.line([14, 23, 26, 23], fill=(58, 52, 46, 255), width=2)
    d.line([16, 29, 24, 29], fill=(58, 52, 46, 255), width=2)
    d.line([15, 35, 25, 35], fill=(68, 62, 56, 255), width=1)
    img.save(path, optimize=True)


def make_pine_tree_sprite(path: str):
    """Crisp 64x96 retro frontier highland pine conifer."""
    w, h = 64, 96
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Trunk
    d.rectangle([28, 66, 36, 94], fill=(82, 52, 30, 255), outline=(42, 26, 14, 255))
    # Layered pine boughs
    tiers = [
        (32, 6, 14, 28, (32, 74, 40, 255), (46, 102, 54, 255)),
        (32, 18, 20, 44, (28, 66, 36, 255), (42, 92, 48, 255)),
        (32, 32, 25, 60, (24, 58, 32, 255), (38, 84, 44, 255)),
        (32, 46, 28, 76, (20, 48, 26, 255), (34, 72, 38, 255)),
    ]
    for cx, y0, hw, y1, dark, lit in tiers:
        d.polygon([(cx, y0), (cx - hw, y1), (cx + hw, y1)], fill=dark, outline=(14, 30, 18, 255))
        d.polygon([(cx, y0 + 2), (cx - hw + 5, y1 - 3), (cx + 2, y1 - 3)], fill=lit)
    img.save(path, optimize=True)


def make_campfire_sprite(path: str):
    """Crisp 48x48 retro glowing frontier campfire with stone ring & warm flames."""
    w, h = 48, 48
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Stone ring + crossed logs
    d.ellipse([6, 32, 42, 46], fill=(72, 64, 58, 255), outline=(32, 26, 22, 255))
    d.line([10, 38, 38, 34], fill=(88, 52, 24, 255), width=4)
    d.line([10, 34, 38, 38], fill=(74, 42, 20, 255), width=4)
    # Outer crimson/orange flame
    d.polygon([(24, 6), (13, 33), (35, 33)], fill=(235, 92, 24, 255))
    d.polygon([(17, 16), (11, 34), (24, 34)], fill=(245, 132, 32, 255))
    d.polygon([(31, 14), (24, 34), (37, 34)], fill=(245, 132, 32, 255))
    # Bright golden core
    d.polygon([(24, 15), (17, 33), (31, 33)], fill=(255, 220, 92, 255))
    d.polygon([(24, 22), (20, 33), (28, 33)], fill=(255, 248, 196, 255))
    img.save(path, optimize=True)


def make_sheriff_npc_sprite(path: str):
    """Crisp 48x72 retro Stetson-hatted frontier Sheriff / townsfolk sprite."""
    w, h = 48, 72
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Boots & denim/brown trousers
    d.rectangle([16, 48, 22, 70], fill=(72, 54, 42, 255), outline=(28, 20, 14, 255))
    d.rectangle([26, 48, 32, 70], fill=(72, 54, 42, 255), outline=(28, 20, 14, 255))
    d.rectangle([14, 64, 22, 71], fill=(46, 28, 18, 255))
    d.rectangle([26, 64, 34, 71], fill=(46, 28, 18, 255))
    # Duster coat & vest + brass badge
    d.rectangle([13, 25, 35, 52], fill=(116, 74, 44, 255), outline=(36, 22, 14, 255))
    d.rectangle([19, 27, 29, 46], fill=(214, 192, 158, 255))
    d.rectangle([14, 44, 34, 48], fill=(54, 34, 18, 255))  # gunbelt
    d.rectangle([22, 44, 26, 48], fill=(230, 186, 72, 255))  # buckle
    d.rectangle([27, 30, 31, 34], fill=(255, 214, 96, 255))  # sheriff star
    # Face & neck
    d.rectangle([19, 14, 29, 26], fill=(218, 174, 134, 255), outline=(74, 48, 30, 255))
    d.rectangle([21, 18, 23, 20], fill=(32, 24, 18, 255))
    d.rectangle([25, 18, 27, 20], fill=(32, 24, 18, 255))
    d.line([21, 22, 27, 22], fill=(92, 54, 30, 255), width=2)  # mustache
    # Wide-brim Western Stetson hat
    d.rectangle([9, 12, 39, 16], fill=(64, 42, 24, 255), outline=(28, 18, 10, 255))
    d.rectangle([15, 5, 33, 13], fill=(78, 52, 30, 255), outline=(28, 18, 10, 255))
    d.line([16, 11, 32, 11], fill=(198, 148, 56, 255), width=2)  # hatband
    img.save(path, optimize=True)


def make_shrine_sprite(path: str):
    """Crisp 48x72 retro occult Weird West carved stone altar / shrine."""
    w, h = 48, 72
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([8, 58, 40, 70], fill=(64, 58, 56, 255), outline=(24, 20, 20, 255))
    d.polygon([(14, 58), (18, 10), (24, 4), (30, 10), (34, 58)], fill=(86, 78, 82, 255), outline=(28, 24, 28, 255))
    # Glowing eldritch crimson/cyan sigil
    d.polygon([(24, 18), (19, 30), (24, 42), (29, 30)], fill=(190, 64, 235, 255))
    d.ellipse([21, 27, 27, 33], fill=(120, 235, 255, 255))
    img.save(path, optimize=True)


def main():
    os.makedirs(OUT_TEX, exist_ok=True)
    os.makedirs(OUT_SPR, exist_ok=True)
    exported = []
    with zipfile.ZipFile(PK3_PATH, "r") as z:
        names = set(z.namelist())
        for dst_name, src in TEX_MAP.items():
            if src not in names:
                raise FileNotFoundError(f"Missing texture in pk3: {src}")
            im = Image.open(io.BytesIO(z.read(src))).convert("RGBA")
            im = im.resize((128, 128), Image.NEAREST)
            out_path = os.path.join(OUT_TEX, dst_name)
            im.save(out_path, optimize=True)
            exported.append((dst_name, im))
        for dst_name, src in SPR_MAP.items():
            if src not in names:
                raise FileNotFoundError(f"Missing sprite in pk3: {src}")
            im = Image.open(io.BytesIO(z.read(src))).convert("RGBA")
            out_path = os.path.join(OUT_SPR, dst_name)
            im.save(out_path, optimize=True)
            exported.append((dst_name, im))

    # Remove stale wrongly named files if present
    for stale in ("tree_oak.png", "npc_frontier.png"):
        sp = os.path.join(OUT_SPR, stale)
        if os.path.exists(sp):
            os.remove(sp)

    for fname, fn in [
        ("tree_pine.png", make_pine_tree_sprite),
        ("cactus.png", make_cactus_sprite),
        ("gravestone.png", make_gravestone_sprite),
        ("campfire.png", make_campfire_sprite),
        ("npc_sheriff.png", make_sheriff_npc_sprite),
        ("shrine_altar.png", make_shrine_sprite),
    ]:
        p = os.path.join(OUT_SPR, fname)
        fn(p)
        exported.append((fname, Image.open(p)))

    # Build quick visual QA contact sheet in /tmp
    cols = 8
    rows = (len(exported) + cols - 1) // cols
    cell = 96
    sheet = Image.new("RGBA", (cols * cell, rows * cell), (28, 22, 18, 255))
    draw = ImageDraw.Draw(sheet)
    for idx, (label, im) in enumerate(exported):
        r, c = divmod(idx, cols)
        x0, y0 = c * cell, r * cell
        thumb = im.copy()
        thumb.thumbnail((cell - 12, cell - 22), Image.NEAREST)
        sheet.alpha_composite(thumb, (x0 + (cell - thumb.width) // 2, y0 + 4))
        draw.text((x0 + 4, y0 + cell - 14), label.replace(".png", "")[:14], fill=(245, 220, 170, 255))
    sheet.save("/tmp/ow_assets_sheet.png")

    total_bytes = sum(
        os.path.getsize(os.path.join(dp, f))
        for dp, _, fs in os.walk(os.path.join("web", "openworld", "assets"))
        for f in fs
    )
    print(f"Exported {len(exported)} assets -> web/openworld/assets/ ({total_bytes / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
