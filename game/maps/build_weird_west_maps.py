#!/usr/bin/env python3
"""
THE WEIRD WEST — Architectural Multi-Palette UDMF World Builder (WW01..WW04)
Generates 4 richly detailed, visually distinct, geometrically watertight UDMF maps:
  - WW01: Dustwater Crossing (2-Story Saloon w/ Balcony, Sheriff Jail, Blacksmith Forge,
          Whitewashed General Store, Horse Corral Stables, Chapel, Timber Grove, 4 Physical Roads)
  - WW02: Redbone Canyon & Pine Ridge (Multi-Elevation Rust-Red Mesas, Pine/Oak/Juniper Forests,
          Outlaw Stockade, Mine Mouth, 4 Physical Passes)
  - WW03: Black Hollow Mine & Rift Cavern (Timber-Braced Shafts, Steel Mine Rails, Ore Carts,
          Iron/Silver/Coal Veins, Electric-Blue Occult Rift Chamber, 2 Physical Tunnels)
  - WW04: Weeping Cross Cemetery & Blighted Church (Moonlit Night Sky, Indigo Mist, Rows of
          Tombstones & Crosses, Mausoleums, Gnarled Dead Trees, Gothic Church, 3 Physical Exits)

Uses an Exact Rectilinear Planar Subdivision (X/Y coordinate partition) engine so EVERY
shared wall, porch, balcony, boardwalk, road, window alcove, mine beam, and cliff ledge
has 100% watertight 2-sided linedefs with ZERO overlapping sectors and ZERO HOMs!
"""

import struct
from pathlib import Path

OUT_DIR = Path("/opt/cowboy-work/weird_west_maps")

# ---- Complete Weird West + DBP30 DoomEdNum Registry ----
ED = {
    # Standard Player Start
    "PLAYER1": 1,
    # Interactive Frontier Stations & Props (25000-series)
    "WORKBENCH":      25001,
    "ANVIL":          25002,
    "STASH_CHEST":    25003,
    "LOOT_SUPPLY":    25004,
    "MINE_LOCKER":    25005,
    "CRYPT_RELIQ":    25006,
    "CAMPFIRE":       25007,
    "BEDROLL":        25008,
    "BARRICADE":      25009,
    "SIGNPOST":       25010,
    "HERB_BUSH":      25011,
    # Named Town NPCs (25020-series)
    "NPC_SHERIFF":    25020,
    "NPC_ADA":        25021,
    "NPC_DOC":        25022,
    "NPC_PREACHER":   25023,
    "NPC_JED":        25024,
    # Real Standing Multi-Species Choppable Trees (25030-series)
    "TREE_PINE":      25030,
    "TREE_OAK":       25031,
    "TREE_JUNIPER":   25032,
    "TREE_DEAD":      25033,
    # Real Pickaxe-Minable 3-Stage Ore Veins (25040-series)
    "VEIN_IRON":      25040,
    "VEIN_SILVER":    25041,
    "VEIN_COAL":      25042,
    # Retro 2D Cemetery/Mine/Wilderness Props (25050-series)
    "TOMB1":          25050,
    "TOMB2":          25051,
    "TOMB3":          25052,
    "LANTERN":        25053,
    "MINECART":       25054,
    "BONEPILE":       25055,
    "BUSH1":          25056,
    "SHRUB":          25057,
    "WILDFLOWER":     25058,
    "FERN":           25059,
    "SWAMPTREE1":     25060,
    "SWAMPTREE2":     25061,
    "FALLENLOG":      25062,
    "OLDSTUMP":       25063,
    "BOULDER_RED":    25064,
    "BOULDER_GREY":   25065,
    "ROCK_SPIRE":     25066,
    "NECROROCK1":     25067,
    "NECROROCK2":     25068,
    "ROOT_BOULDER":   25069,
    "DECID_TREE":     25070,
    # World Loose Pickups (for Quick Loot testing & loot scatter)
    "DROP_TIMBER":    25080,
    "DROP_IRON":      25081,
    "DROP_SILVER":    25082,
    "DROP_COAL":      25083,
    "DROP_HERB":      25084,
    "DROP_BONE":      25085,
    "DROP_SNAKEOIL":  25086,
    "DROP_GOLD":      25087,
    # Weird West Horror Bestiary & Bosses (25100-series)
    "REDBONE_BOSS":   25100,
    "RIFT_GUARDIAN":  25101,
    "CURSED_PREACHER":25102,
    "GRAVE_SHADE":    25103,
    "CULTIST":        25104,
    "UNDEAD_HUNTER":  25105,
    "DESERT_GHOUL":   25106,
    "DEATH_INCARN":   25107,
    "SHADOW_STALKER": 25108,
    "HELL_HOUND":     25109,
    # DBP30 Authentic Western Enemies & Props (26000-series!)
    "MF_OUTLAW":      26004,
    "MF_DEPUTY":      26009,
    "MF_BANDITO":     26065,
    "MF_DESPERADO":   26002,
    "MF_DEMON":       26001,
    "MF_HEXER":       26064,
    "MF_TNT":         26100,
    "MF_WAGON":       26101,
    "MF_POKER1":      26102,
    "MF_CACTUS1":     26103,
    "MF_POKER2":      26104,
    "MF_FLOUR":       26106,
    "MF_PILLAR":      26107,
    "MF_CACTUS_TALL": 26108,
    "MF_CACTUS_FLW":  26109,
    "MF_TELEGRAPH":   26112,
    "MF_CROSS":       26113,
    "MF_SHRINE":      26114,
    "MF_BARREL":      26115,
    "MF_HORSE_BAY":   26116,
    "MF_HORSE_PINTO": 26117,
    "MF_VULTURE":     26118,
    "MF_DOG":         26119,
    "MF_BUCKET":      26120,
    "MF_SKULL":       26121,
}


class CellSpec:
    __slots__ = ("floor", "ceil", "ftex", "ctex", "light", "wtex", "utex", "ltex",
                 "solid", "color", "fade", "fog")
    def __init__(self, floor=0, ceil=320, ftex="WW_DIRT1", ctex="F_SKY1", light=196,
                 wtex="MFWEST05", utex=None, ltex=None, solid=False, color=None, fade=None, fog=None):
        self.floor = floor
        self.ceil = ceil
        self.ftex = ftex
        self.ctex = ctex
        self.light = light
        self.wtex = wtex
        self.utex = utex or wtex
        self.ltex = ltex or wtex
        self.solid = solid
        self.color = color
        self.fade = fade
        self.fog = fog


class PlanarUDMFBuilder:
    """
    Exact Rectilinear Planar Subdivision UDMF Builder.
    Define rectangular architectural zones (buildings, porches, balconies, roofs, walls,
    roads, boardwalks, mine tunnels, graves, canyon cliffs) + midtexture fences/balustrades/doors!
    Automatically splits all overlapping coordinates into a clean, watertight mesh of
    sectors and 1-sided/2-sided linedefs with custom wall/facade texture overrides!
    """
    def __init__(self, xmin, ymin, xmax, ymax, base_spec: CellSpec):
        self.xmin, self.ymin, self.xmax, self.ymax = xmin, ymin, xmax, ymax
        self.base_spec = base_spec
        self.rects: list[tuple[int, int, int, int, CellSpec]] = []
        self.edge_overrides: list[tuple[str, int, int, int, dict]] = []  # ('H'|'V', coord, a, b, props)
        self.things: list[tuple[int, int, int, int, dict]] = []

    def add_rect(self, x1, y1, x2, y2, spec: CellSpec):
        x1, x2 = max(self.xmin, min(x1, x2)), min(self.xmax, max(x1, x2))
        y1, y2 = max(self.ymin, min(y1, y2)), min(self.ymax, max(y1, y2))
        if x2 > x1 and y2 > y1:
            self.rects.append((int(x1), int(y1), int(x2), int(y2), spec))

    def add_edge(self, orient: str, coord: int, span_a: int, span_b: int, **props):
        """Override textures or add transparent midtex (balcony railing, fence, batwing doors,
        saloon sign, wanted poster, jail bars) along a horizontal ('H', y=coord, x in [a,b])
        or vertical ('V', x=coord, y in [a,b]) line segment!"""
        self.edge_overrides.append((orient, int(coord), int(min(span_a, span_b)), int(max(span_a, span_b)), props))

    def add_thing(self, x, y, angle, ednum, **extra):
        self.things.append((int(x), int(y), int(angle), int(ednum), extra))

    def build_udmf(self) -> str:
        xs = {self.xmin, self.xmax}
        ys = {self.ymin, self.ymax}
        for x1, y1, x2, y2, _ in self.rects:
            xs.add(x1); xs.add(x2)
            ys.add(y1); ys.add(y2)
        for orient, coord, a, b, _ in self.edge_overrides:
            if orient == "H":
                if self.ymin <= coord <= self.ymax: ys.add(coord)
                xs.add(max(self.xmin, a)); xs.add(min(self.xmax, b))
            else:
                if self.xmin <= coord <= self.xmax: xs.add(coord)
                ys.add(max(self.ymin, a)); ys.add(min(self.ymax, b))

        xs = sorted(xs)
        ys = sorted(ys)
        nx, ny = len(xs) - 1, len(ys) - 1

        # Paint cell grid (last added rect wins)
        grid = [[self.base_spec for _ in range(nx)] for _ in range(ny)]
        for x1, y1, x2, y2, spec in self.rects:
            ix1 = xs.index(x1); ix2 = xs.index(x2)
            iy1 = ys.index(y1); iy2 = ys.index(y2)
            for iy in range(iy1, iy2):
                row = grid[iy]
                for ix in range(ix1, ix2):
                    row[ix] = spec

        # Assign sector IDs to every non-solid cell (merging identical adjacent cells per row keeps sector count super compact!)
        sec_id = [[-1] * nx for _ in range(ny)]
        sectors: list[CellSpec] = []

        def spec_key(s: CellSpec):
            return (s.floor, s.ceil, s.ftex, s.ctex, s.light, s.color, s.fade, s.fog)

        for iy in range(ny):
            ix = 0
            while ix < nx:
                sp = grid[iy][ix]
                if sp.solid:
                    ix += 1
                    continue
                sid = len(sectors)
                sectors.append(sp)
                k = spec_key(sp)
                while ix < nx and not grid[iy][ix].solid and spec_key(grid[iy][ix]) == k:
                    sec_id[iy][ix] = sid
                    ix += 1

        # Vertex deduplication
        vmap: dict[tuple[int, int], int] = {}
        verts: list[tuple[int, int]] = []
        def vid(x, y):
            p = (x, y)
            if p not in vmap:
                vmap[p] = len(verts)
                verts.append(p)
            return vmap[p]

        def find_override(orient, coord, a, b):
            merged = {}
            for eo, ec, ea, eb, props in self.edge_overrides:
                if eo == orient and ec == coord and ea <= a and b <= eb:
                    merged.update(props)
            return merged

        linedefs = []
        sidedefs = []

        def emit_edge(x1, y1, x2, y2, left_cell, right_cell, left_sid, right_sid, ov):
            # In Doom UDMF: going from v1 -> v2, RIGHT side is front (sidefront), LEFT side is back (sideback)
            if left_sid == -1 and right_sid == -1:
                return
            # Skip internal split lines between identical sectors unless an edge override (fence/railing/door) exists!
            if left_sid == right_sid and not ov:
                return

            # If only left is playable (right is solid), flip edge direction so playable side is ALWAYS front!
            if right_sid == -1 and left_sid != -1:
                x1, y1, x2, y2 = x2, y2, x1, y1
                left_sid, right_sid = right_sid, left_sid
                left_cell, right_cell = right_cell, left_cell

            v1 = vid(x1, y1)
            v2 = vid(x2, y2)
            two_sided = (left_sid != -1)

            # Determine wall textures cleanly
            wall_src = left_cell if (left_cell and left_cell.solid) else right_cell
            f_mid = ov.get("mid", "-")
            f_top = ov.get("top", wall_src.utex if wall_src else "MFWEST05")
            f_bot = ov.get("bot", wall_src.ltex if wall_src else "MFWEST05")
            if not two_sided:
                f_mid = ov.get("wall", wall_src.wtex if wall_src else "MFWEST05")
                f_top = "-"
                f_bot = "-"
            else:
                # Choose the higher/lower neighbor's facade texture for stepped walls & roofs!
                if left_cell and right_cell:
                    if left_cell.ceil < right_cell.ceil:
                        f_top = ov.get("top", left_cell.utex)
                    if left_cell.floor > right_cell.floor:
                        f_bot = ov.get("bot", left_cell.ltex)

            sf_idx = len(sidedefs)
            sidedefs.append((right_sid, f_top, f_bot, f_mid, ov.get("offx", 0), ov.get("offy", 0)))

            sb_idx = -1
            if two_sided:
                b_top = ov.get("btop", right_cell.utex if right_cell else "MFWEST05")
                b_bot = ov.get("bbot", right_cell.ltex if right_cell else "MFWEST05")
                b_mid = ov.get("bmid", f_mid if f_mid != "-" else "-")
                sb_idx = len(sidedefs)
                sidedefs.append((left_sid, b_top, b_bot, b_mid, ov.get("offx", 0), ov.get("offy", 0)))

            blocking = (not two_sided) or bool(ov.get("blocking", False))
            linedefs.append((v1, v2, sf_idx, sb_idx, two_sided, blocking, ov.get("lowerunpegged", False)))

        # Emit all horizontal edges (y = ys[iy], between cell row iy-1 [south/right] and iy [north/left])
        for iy in range(ny + 1):
            y = ys[iy]
            for ix in range(nx):
                x1, x2 = xs[ix], xs[ix + 1]
                # Going West->East (x1->x2): LEFT is North (iy), RIGHT is South (iy-1)
                n_sid = sec_id[iy][ix] if iy < ny else -1
                s_sid = sec_id[iy - 1][ix] if iy > 0 else -1
                n_cell = grid[iy][ix] if iy < ny else None
                s_cell = grid[iy - 1][ix] if iy > 0 else None
                ov = find_override("H", y, x1, x2)
                emit_edge(x1, y, x2, y, n_cell, s_cell, n_sid, s_sid, ov)

        # Emit all vertical edges (x = xs[ix], between cell col ix-1 [west] and ix [east])
        for ix in range(nx + 1):
            x = xs[ix]
            for iy in range(ny):
                y1, y2 = ys[iy], ys[iy + 1]
                # Going South->North (y1->y2): LEFT is West (ix-1), RIGHT is East (ix)
                w_sid = sec_id[iy][ix - 1] if ix > 0 else -1
                e_sid = sec_id[iy][ix] if ix < nx else -1
                w_cell = grid[iy][ix - 1] if ix > 0 else None
                e_cell = grid[iy][ix] if ix < nx else None
                ov = find_override("V", x, y1, y2)
                emit_edge(x, y1, x, y2, w_cell, e_cell, w_sid, e_sid, ov)

        # Serialize UDMF TEXTMAP
        lines = ['namespace = "zdoom";']
        for vx, vy in verts:
            lines.append(f"vertex {{ x = {vx}.0; y = {vy}.0; }}")

        for s in sectors:
            extra = ""
            if s.color is not None:
                extra += f" lightcolor = {s.color};"
            if s.fade is not None:
                extra += f" fadecolor = {s.fade};"
            if s.fog is not None:
                extra += f" fogdensity = {s.fog};"
            lines.append(
                f'sector {{ heightfloor = {s.floor}; heightceiling = {s.ceil}; '
                f'texturefloor = "{s.ftex}"; textureceiling = "{s.ctex}"; '
                f'lightlevel = {s.light};{extra} }}'
            )

        for sid, top, bot, mid, ox, oy in sidedefs:
            parts = [f"sector = {sid};"]
            if top and top != "-": parts.append(f'texturetop = "{top}";')
            if bot and bot != "-": parts.append(f'texturebottom = "{bot}";')
            if mid and mid != "-": parts.append(f'texturemiddle = "{mid}";')
            if ox: parts.append(f"offsetx = {ox};")
            if oy: parts.append(f"offsety = {oy};")
            lines.append("sidedef { " + " ".join(parts) + " }")

        for v1, v2, sf, sb, two, blk, lup in linedefs:
            parts = [f"v1 = {v1};", f"v2 = {v2};", f"sidefront = {sf};"]
            if sb >= 0: parts.append(f"sideback = {sb};")
            if two: parts.append("twosided = true;")
            if blk: parts.append("blocking = true;")
            if lup: parts.append("dontpegbottom = true;")
            lines.append("linedef { " + " ".join(parts) + " }")

        for tx, ty, tang, ttype, extra in self.things:
            parts = [
                f"x = {tx}.0;", f"y = {ty}.0;", f"angle = {tang};", f"type = {ttype};",
                "skill1 = true;", "skill2 = true;", "skill3 = true;", "skill4 = true;", "skill5 = true;",
                "single = true;", "coop = true;", "dm = true;",
            ]
            for k, v in extra.items():
                parts.append(f"{k} = {v};")
            lines.append("thing { " + " ".join(parts) + " }")

        return "\n".join(lines) + "\n"


def write_udmf_wad(mapname: str, textmap: str, dst: Path):
    lumps = [(mapname, b""), ("TEXTMAP", textmap.encode("utf-8")), ("ENDMAP", b"")]
    body = bytearray()
    directory = bytearray()
    offset = 12
    for name, raw in lumps:
        bname = name.upper().encode("ascii")[:8].ljust(8, b"\x00")
        body.extend(raw)
        directory.extend(struct.pack("<II8s", offset if raw else 0, len(raw), bname))
        offset += len(raw)
    header = struct.pack("<4sII", b"PWAD", len(lumps), offset)
    dst.write_bytes(bytes(header + body + directory))


# ============================================================================
# MAP 1: WW01 — DUSTWATER CROSSING (Authentic Multi-Story Western Frontier Town)
# Palette: Terracotta Dirt Road, Dark Walnut Boardwalks, Cobble Plaza, Scrub Grass,
#          Two-Story Balcony Saloon, Whitewashed General Store, Stone Jail, Forge,
#          Horse Corral Stables, Timber Grove, Monument Valley Blue Sky (MFSKY1)
# ============================================================================
def build_ww01() -> str:
    # Base town perimeter: sage-olive grass scrub surrounded by Western mesa border
    grass = CellSpec(0, 384, "WW_GRASS", "F_SKY1", 204, "MFROCK1")
    b = PlanarUDMFBuilder(-1200, -1200, 1200, 1200, grass)

    # Outer canyon rim wall with 4 OPEN PHYSICAL ROADS (N/S/E/W)!
    rim = CellSpec(0, 0, "WW_DIRT1", "F_SKY1", 192, "MFROCK1", solid=True)
    # North rim (gap x in [-160, 160] for North Road -> WW02 Redbone Canyon!)
    b.add_rect(-1200, 1120, -160, 1200, rim); b.add_rect(160, 1120, 1200, 1200, rim)
    # South rim (gap x in [-160, 160] for South Trail -> WW04 Weeping Cross Cemetery!)
    b.add_rect(-1200, -1200, -160, -1120, rim); b.add_rect(160, -1200, 1200, -1120, rim)
    # West rim (gap y in [-160, 160] for West Road -> MF01 Sunrise!)
    b.add_rect(-1200, -1120, -1120, -160, rim); b.add_rect(-1200, 160, -1120, 1120, rim)
    # East rim (gap y in [-160, 160] for East Pass -> MF04 Rio Lobo!)
    b.add_rect(1120, -1120, 1200, -160, rim); b.add_rect(1120, 160, 1200, 1120, rim)

    # ---- Packed Reddish-Brown Frontier Crossroads & Town Plaza (ZERO yellow flat!) ----
    road = CellSpec(0, 384, "WW_DIRT1", "F_SKY1", 208, "MFROCK1")
    b.add_rect(-160, -1200, 160, 1200, road)   # North-South Main Street!
    b.add_rect(-1200, -160, 1200, 160, road)   # West-East Frontier Wagon Road!
    # Central Stone Cobble Plaza around Crossroads & Campfire
    plaza = CellSpec(2, 384, "WW_COBBL", "F_SKY1", 212, "MFBANKWA")
    b.add_rect(-224, -224, 224, 224, plaza)
    # Keep crossroads strips through plaza cleanly accented
    b.add_rect(-96, -224, 96, 224, road)
    b.add_rect(-224, -96, 224, 96, road)

    # Raised Wooden Boardwalks (+8) lining Main Street!
    walk = CellSpec(8, 384, "WW_PLANK", "F_SKY1", 204, "MFPLANKT")
    b.add_rect(-256, 224, -160, 864, walk)     # West North sidewalk
    b.add_rect(160, 224, 256, 864, walk)       # East North sidewalk
    b.add_rect(-256, -864, -160, -224, walk)   # West South sidewalk
    b.add_rect(160, -864, 256, -224, walk)     # East South sidewalk

    # ---- BUILDING 1: ROY'S TWO-STORY SALOON WITH PORCH, BALCONY & FURNISHED INTERIOR (NW Main St) ----
    # Covered Porch overhang (floor +8, ceil 128, dark wood ceiling) with Balcony Railing MFWESTBA above!
    sal_porch = CellSpec(8, 128, "WW_PLANK", "WW_PLANK", 184, "MFWEST05", utex="MFWESTSA", ltex="MFPLANKT")
    b.add_rect(-320, 256, -224, 704, sal_porch)
    # Balcony railing & ROY'S SALOON false-front pediment facing Main Street (x = -224)!
    b.add_edge("V", -224, 256, 704, top="MFWESTSA", mid="MFWESTBA")
    # Porch timber support pillars at corners
    post = CellSpec(0, 0, "WW_PLANK", "WW_PLANK", 160, "MFSUPPOR", solid=True)
    # Clean unobstructed Saloon porch overhang!

    # Saloon Interior (warm amber lantern glow 172, hardwood planks, bar counter & whiskey bottles!)
    sal_in = CellSpec(10, 144, "WW_PLANK", "WW_ROOF1", 172, "MFWEST05", utex="MFWEST05")
    b.add_rect(-768, 256, -320, 704, sal_in)
    # Saloon Exterior solid timber walls with Batwing Doorway opening (y in [416, 544]) & Framed Windows!
    sal_wall = CellSpec(0, 0, "WW_PLANK", "WW_ROOF1", 170, "MFWEST05", solid=True)
    b.add_rect(-352, 256, -320, 416, sal_wall)  # Front right wall
    b.add_rect(-352, 544, -320, 704, sal_wall)  # Front left wall
    b.add_rect(-768, 256, -352, 288, sal_wall)  # South wall
    b.add_rect(-768, 672, -352, 704, sal_wall)  # North wall
    b.add_rect(-768, 288, -736, 672, sal_wall)  # Back West wall
    # Swinging Batwing Doors midtex across entrance + SALOON window sign & framed windows!
    b.add_edge("V", -320, 416, 544, mid="MFHOTELD", top="MFWESTWI")
    b.add_edge("V", -320, 288, 416, wall="MFWEST06")
    b.add_edge("V", -320, 544, 672, wall="MFWESTWI")
    # Saloon Interior Mahogany Bar Counter (floor +42) & Bottle Shelf back wall (MFBOTTLE)!
    bar_cnt = CellSpec(42, 144, "WW_PLANK", "WW_ROOF1", 176, "MFWEST05", ltex="MFWEST05")
    b.add_rect(-672, 352, -624, 608, bar_cnt)
    b.add_edge("V", -736, 352, 608, wall="MFBOTTLE")

    # ---- BUILDING 2: SHERIFF'S OFFICE & IRON-BARRED JAIL (East Main Street, Opposite Saloon!) ----
    sh_porch = CellSpec(8, 128, "WW_PLANK", "WW_PLANK", 190, "MFPLASJA", utex="MFWEST03", ltex="MFPLANKT")
    b.add_rect(224, 256, 320, 672, sh_porch)
    b.add_edge("V", 224, 256, 672, top="MFWEST03", mid="MFWEST04")
    # Clean unobstructed Sheriff porch overhang!

    # Sheriff Interior (wood + stone jail room!)
    sh_in = CellSpec(10, 140, "WW_PLANK", "WW_ROOF1", 174, "MFPLASJA")
    b.add_rect(320, 256, 736, 672, sh_in)
    sh_wall = CellSpec(0, 0, "WW_PLANK", "WW_ROOF1", 168, "MFBANKWA", solid=True)
    b.add_rect(320, 256, 352, 416, sh_wall)
    b.add_rect(320, 512, 352, 672, sh_wall)
    b.add_rect(352, 256, 736, 288, sh_wall)
    b.add_rect(352, 640, 736, 672, sh_wall)
    b.add_rect(704, 288, 736, 640, sh_wall)
    b.add_edge("V", 320, 288, 416, wall="MFWANTED")
    b.add_edge("V", 320, 512, 640, wall="MFWEST06")
    b.add_edge("V", 704, 384, 544, wall="MFGUNS")
    # Interior Jail Cell separated by Iron Jail Bars (MFJAILBA blocking midtex)!
    jail_cell = CellSpec(10, 136, "WW_COBBL", "WW_ROOF1", 142, "MFPLASJA")
    b.add_rect(544, 288, 704, 448, jail_cell)
    b.add_edge("V", 544, 288, 448, mid="MFJAILDO", blocking=True)
    b.add_edge("H", 448, 544, 704, mid="MFJAILBA", blocking=True)

    # ---- BUILDING 3: ADA HOLLOWAY'S BLACKSMITH FORGE & WORKBENCH PAVILION (SE Main Plaza) ----
    # Open-air roofed timber forge shed so player immediately sees Workbench, Anvil, Stash Chest & Campfire!
    forge_fl = CellSpec(8, 148, "WW_COBBL", "WW_ROOF1", 196, "MFBANKWA")
    b.add_rect(256, -640, 672, -256, forge_fl)
    # Stone back wall + hearth chimney (warm orange forge light 216!)
    b.add_rect(640, -640, 672, -256, sh_wall)
    b.add_rect(256, -640, 640, -608, sh_wall)
    hearth = CellSpec(12, 148, "WW_COBBL", "WW_ROOF1", 220, "MFBANKWA", color=0xFFCC88)
    b.add_rect(544, -512, 640, -384, hearth)
    # Timber corner posts supporting the forge roof
    b.add_rect(256, -288, 288, -256, post); b.add_rect(256, -608, 288, -576, post)

    # ---- BUILDING 4: WHITEWASHED GENERAL STORE & ASSAY BANK (SW Main Street) ----
    gen_porch = CellSpec(8, 128, "WW_PLANK", "WW_PLANK", 198, "MFWYTWOO", utex="MFWYTGEN")
    b.add_rect(-320, -672, -224, -256, gen_porch)
    b.add_edge("V", -224, -672, -256, top="MFWYTGEN", mid="MFWEST01")
    # Clean unobstructed General Store porch overhang!

    gen_in = CellSpec(10, 140, "WW_PLANK", "WW_ROOF1", 180, "MFWYTWOO")
    b.add_rect(-704, -672, -320, -256, gen_in)
    gen_wall = CellSpec(0, 0, "WW_PLANK", "WW_ROOF1", 186, "MFWYTWOO", solid=True)
    b.add_rect(-352, -672, -320, -512, gen_wall)
    b.add_rect(-352, -416, -320, -256, gen_wall)
    b.add_rect(-704, -672, -352, -640, gen_wall)
    b.add_rect(-704, -288, -352, -256, gen_wall)
    b.add_rect(-704, -640, -672, -288, gen_wall)
    b.add_edge("V", -320, -640, -512, wall="MFWEST06")
    b.add_edge("V", -320, -416, -288, wall="MFWEST06")
    b.add_edge("V", -672, -528, -400, wall="MFSAFE")

    # ---- BUILDING 5: HORSE CORRAL & STABLES (Far Southeast Yard, transparent MFCORRAL fence!) ----
    corral = CellSpec(0, 384, "WW_DIRT1", "F_SKY1", 204, "MFCORRAL")
    b.add_rect(320, -1024, 960, -704, corral)
    b.add_edge("H", -704, 320, 576, mid="MFCORRAL", blocking=True)
    b.add_edge("H", -704, 704, 960, mid="MFCORRAL", blocking=True)
    b.add_edge("H", -1024, 320, 960, mid="MFCORRAL", blocking=True)
    b.add_edge("V", 960, -1024, -704, mid="MFCORRAL", blocking=True)
    b.add_edge("V", 320, -1024, -704, mid="MFCORRAL", blocking=True)

    # ---- BUILDING 6: TIMBER ARCHES OVER THE 4 PHYSICAL FRONTIER ROADS ----
    arch = CellSpec(0, 148, "WW_DIRT1", "WW_ROOF1", 188, "MFSUPPOR", utex="MFWEST05")
    b.add_rect(-160, 1024, 160, 1088, arch)    # North Road Arch -> WW02 Redbone Canyon
    b.add_rect(-160, -1088, 160, -1024, arch)  # South Road Arch -> WW04 Weeping Cross
    b.add_rect(-1088, -160, -1024, 160, arch)  # West Road Arch -> MF01 Sunrise
    b.add_rect(1024, -160, 1088, 160, arch)    # East Road Arch -> MF04 Rio Lobo

    # ---- POPULATE LIVING FRONTIER TOWN WITH ACTORS, NPCS, FURNITURE, HORSES, WAGONS & TREES! ----
    # Player 1 Start on Main Street looking NORTH toward Crossroads, Roy's Saloon (left), Sheriff Jail (right), & North Canyon Gate!
    b.add_thing(0, -140, 90, ED["PLAYER1"])

    # Town Plaza Centerpiece: Crossroads Directional Signpost (READ ONLY!) + Glowing Town Campfire + Lanterns
    b.add_thing(124, 96, 225, ED["SIGNPOST"], arg0=0)
    b.add_thing(-136, -136, 0, ED["CAMPFIRE"])
    b.add_thing(-168, -104, 315, ED["NPC_JED"])
    b.add_thing(-176, 176, 0, ED["LANTERN"])
    b.add_thing(176, 176, 0, ED["LANTERN"])
    b.add_thing(-176, -176, 0, ED["LANTERN"])
    b.add_thing(176, -176, 0, ED["LANTERN"])

    # Sheriff Silas Vance outside Sheriff's Jail Porch + Safe-Zone Stash Chest inside
    b.add_thing(200, 464, 180, ED["NPC_SHERIFF"])
    b.add_thing(448, 560, 270, ED["STASH_CHEST"])
    b.add_thing(400, 340, 0, ED["MF_POKER1"])
    b.add_thing(272, 320, 0, ED["MF_BARREL"])

    # Ada Holloway's Blacksmith Forge & Open Crafting Pavilion (immediately visible SE of Spawn!)
    b.add_thing(340, -340, 135, ED["NPC_ADA"])
    b.add_thing(416, -448, 180, ED["WORKBENCH"])
    b.add_thing(512, -448, 180, ED["ANVIL"])
    b.add_thing(352, -528, 90, ED["STASH_CHEST"])
    b.add_thing(560, -448, 0, ED["CAMPFIRE"])
    b.add_thing(448, -560, 0, ED["BEDROLL"])
    b.add_thing(304, -304, 0, ED["LANTERN"])
    b.add_thing(608, -320, 0, ED["MF_BARREL"])

    # Roy's Saloon Furnished Interior + Doc Harlan Reed!
    b.add_thing(-480, 480, 0, ED["NPC_DOC"])
    b.add_thing(-432, 368, 0, ED["MF_POKER2"])
    b.add_thing(-432, 592, 0, ED["MF_POKER1"])
    b.add_thing(-544, 368, 0, ED["MF_POKER1"])
    b.add_thing(-544, 592, 0, ED["MF_POKER2"])
    b.add_thing(-640, 320, 0, ED["MF_BARREL"])
    b.add_thing(-640, 640, 0, ED["MF_BARREL"])
    b.add_thing(-480, 480, 0, ED["LANTERN"])
    b.add_thing(-268, 340, 0, ED["MF_BARREL"])

    # General Store Interior & Preacher Caleb on SW Promenade
    b.add_thing(-200, -360, 0, ED["NPC_PREACHER"])
    b.add_thing(-480, -464, 0, ED["LOOT_SUPPLY"])
    b.add_thing(-576, -368, 0, ED["MF_FLOUR"])
    b.add_thing(-576, -560, 0, ED["MF_BARREL"])
    b.add_thing(-416, -592, 0, ED["MF_FLOUR"])

    # Covered Wagons, Horses, Telegraph Poles & Town Clutter!
    b.add_thing(-440, 48, 0, ED["MF_WAGON"])
    b.add_thing(480, -840, 90, ED["MF_HORSE_BAY"])
    b.add_thing(640, -860, 120, ED["MF_HORSE_PINTO"])
    b.add_thing(800, -820, 180, ED["MF_WAGON"])
    b.add_thing(380, -760, 45, ED["MF_DOG"])
    b.add_thing(-780, -180, 0, ED["MF_TELEGRAPH"])
    b.add_thing(-360, -180, 0, ED["MF_TELEGRAPH"])
    b.add_thing(360, 180, 0, ED["MF_TELEGRAPH"])
    b.add_thing(780, 180, 0, ED["MF_TELEGRAPH"])

    # REAL STANDING MULTI-SPECIES CHOPPABLE TIMBER GROVE (NE & NW outskirts — choppable with [8] Axe!)
    for tx, ty, sp in [
        (460, 820, "TREE_PINE"), (620, 880, "TREE_OAK"), (780, 760, "TREE_PINE"),
        (880, 560, "TREE_JUNIPER"), (920, 360, "TREE_OAK"), (840, 940, "TREE_DEAD"),
        (-520, 860, "TREE_OAK"), (-720, 900, "TREE_PINE"), (-900, 740, "TREE_JUNIPER"),
        (-920, -480, "TREE_JUNIPER"), (-840, -860, "TREE_OAK"), (-580, -920, "TREE_PINE"),
    ]:
        b.add_thing(tx, ty, 0, ED[sp])

    # Starter Pickaxe-Minable Iron & Coal Veins along NE rocky outcrop + loose herbs/pickups!
    b.add_thing(780, 300, 0, ED["VEIN_IRON"])
    b.add_thing(880, 260, 0, ED["VEIN_COAL"])
    b.add_thing(-840, 320, 0, ED["VEIN_IRON"])
    b.add_thing(-840, -260, 0, ED["HERB_BUSH"])
    b.add_thing(820, -260, 0, ED["HERB_BUSH"])
    b.add_thing(760, 820, 0, ED["BUSH1"])
    b.add_thing(-660, 820, 0, ED["BUSH1"])
    b.add_thing(-960, -800, 0, ED["MF_CACTUS1"])
    b.add_thing(960, -560, 0, ED["MF_CACTUS_TALL"])
    b.add_thing(860, 420, 0, ED["BOULDER_RED"])
    b.add_thing(-920, 480, 0, ED["BOULDER_RED"])
    # Loose test/flavor pickups near Forge for Quick Loot [F] demonstration
    b.add_thing(296, -420, 0, ED["DROP_TIMBER"])
    b.add_thing(312, -468, 0, ED["DROP_IRON"])

    # Readable Directional Signposts at ALL 4 Physical Frontier Gates (ZERO teleportation!)
    b.add_thing(-112, 920, 270, ED["SIGNPOST"], arg0=1)   # North -> Redbone Canyon
    b.add_thing(112, -920, 90, ED["SIGNPOST"], arg0=2)    # South -> Weeping Cross
    b.add_thing(-920, 112, 0, ED["SIGNPOST"], arg0=3)     # West -> DBP30 Sunrise (MF01)
    b.add_thing(920, -112, 180, ED["SIGNPOST"], arg0=4)   # East -> DBP30 Rio Lobo (MF04)

    return b.build_udmf()


# ============================================================================
# MAP 2: WW02 — REDBONE CANYON & PINE RIDGE
# Palette: Burnt Rust-Red Sandstone Earth (WW_REDDT), Sage-Green Pine Glades (WW_GRASS),
#          Cobbled Dry Creek (WW_COBBL), Fiery Canyon Storm Sky (MFSKY2)
# ============================================================================
def build_ww02() -> str:
    red = CellSpec(0, 416, "WW_REDDT", "F_SKY1", 190, "MFROCK1")
    b = PlanarUDMFBuilder(-1200, -1200, 1200, 1200, red)

    cliff = CellSpec(0, 0, "WW_REDDT", "F_SKY1", 160, "MFROCK1", solid=True)
    # Perimeter Canyon Walls with 4 Physical Passes!
    b.add_rect(-1200, -1200, -180, -1120, cliff); b.add_rect(180, -1200, 1200, -1120, cliff)  # South -> WW01
    b.add_rect(-1200, 1120, -180, 1200, cliff);   b.add_rect(180, 1120, 1200, 1200, cliff)    # North -> MF05 Corbucci
    b.add_rect(-1200, -1120, -1120, -180, cliff); b.add_rect(-1200, 180, -1120, 1120, cliff)  # West -> MF03 Chaco
    b.add_rect(1120, -1120, 1200, -180, cliff);   b.add_rect(1120, 180, 1200, 1120, cliff)    # East -> WW03 Mine

    # Raised Mesa Cliffs shaping natural canyon corridors (non-box organic layout!)
    b.add_rect(-960, -896, -512, -448, cliff)
    b.add_rect(512, -896, 960, -448, cliff)
    b.add_rect(-960, 448, -576, 896, cliff)
    b.add_rect(576, 448, 960, 896, cliff)

    # Winding Dusty Trail + Dry Cobbled Creekbed + Elevated Green Pine Glades!
    trail = CellSpec(0, 416, "WW_DIRT1", "F_SKY1", 198, "MFROCK1")
    b.add_rect(-144, -1200, 144, 1200, trail)
    b.add_rect(-1200, -144, 1200, 144, trail)

    creek = CellSpec(-12, 416, "WW_COBBL", "F_SKY1", 176, "MFROCK1")
    b.add_rect(-448, -320, -256, 384, creek)

    # Elevated Lush Pine & Oak Timber Ridges (+16 step!)
    glade = CellSpec(16, 416, "WW_GRASS", "F_SKY1", 184, "MFROCK1")
    b.add_rect(-480, -960, -160, -352, glade)  # SW Pine Timber Grove!
    b.add_rect(160, -960, 480, -352, glade)    # SE Oak & Juniper Ridge!
    b.add_rect(-512, 384, -192, 928, glade)    # NW Timber Ridge

    # Redbone Outlaw Stockade Fort (North-Central Mesa, raised +16 with MFCORRAL palisade!)
    fort = CellSpec(16, 416, "WW_DIRT1", "F_SKY1", 188, "MFWEST05")
    b.add_rect(-288, 256, 352, 768, fort)
    b.add_edge("H", 256, -288, -64, mid="MFCORRAL", blocking=True)
    b.add_edge("H", 256, 96, 352, mid="MFCORRAL", blocking=True)
    b.add_edge("V", -288, 256, 768, mid="MFCORRAL", blocking=True)
    b.add_edge("V", 352, 256, 768, mid="MFCORRAL", blocking=True)

    # East Timbered Mine Mouth Portal leading straight into Black Hollow Mine (WW03)!
    mine_mouth = CellSpec(0, 144, "WW_RAIL", "WW_SLATE", 140, "MFSUPPOR", utex="MFROCK1")
    b.add_rect(768, -144, 1200, 144, mine_mouth)

    # Player starts on South Canyon Trail looking North at Towering Pines, Red Cliffs & Outlaw Stockade!
    b.add_thing(0, -900, 90, ED["PLAYER1"])
    b.add_thing(-120, -760, 0, ED["SIGNPOST"], arg0=5)

    # ---- RICH MULTI-SPECIES CHOPPABLE FOREST (18 Standing Trees across 4 Species!) ----
    for tx, ty, sp in [
        (-280, -780, "TREE_PINE"), (-400, -680, "TREE_OAK"), (-240, -560, "TREE_PINE"),
        (-380, -440, "TREE_JUNIPER"), (260, -780, "TREE_OAK"), (380, -640, "TREE_PINE"),
        (240, -500, "TREE_JUNIPER"), (400, -420, "TREE_PINE"), (-360, 520, "TREE_PINE"),
        (-440, 680, "TREE_OAK"), (-280, 820, "TREE_DEAD"), (460, 320, "TREE_JUNIPER"),
        (-760, -240, "TREE_DEAD"), (-880, 220, "TREE_JUNIPER"), (680, -260, "TREE_PINE"),
        (760, 260, "TREE_OAK"), (-440, -860, "TREE_PINE"), (420, -840, "TREE_OAK"),
    ]:
        b.add_thing(tx, ty, 0, ED[sp])

    # Wilderness Flora, Cacti, Boulders, Skulls, Fallen Trees & Berry Herbs!
    for x, y, k in [
        (-192, -640, "BUSH1"), (192, -640, "SHRUB"), (-320, -220, "WILDFLOWER"),
        (280, -260, "HERB_BUSH"), (-640, -280, "MF_CACTUS_TALL"), (-720, 260, "MF_CACTUS1"),
        (480, -240, "MF_CACTUS_FLW"), (-520, -180, "BOULDER_RED"), (520, 220, "ROCK_SPIRE"),
        (-380, 180, "FALLENLOG"), (380, -340, "OLDSTUMP"), (-200, 180, "MF_SKULL"),
        (200, 180, "BONEPILE"), (-840, -60, "BOULDER_RED"), (640, 340, "HERB_BUSH"),
        (840, -100, "MINECART"), (840, 100, "LANTERN"), (960, -100, "LANTERN"),
    ]:
        b.add_thing(x, y, 0, ED[k])

    # Surface Iron & Coal Ore Veins near East Mine Approach!
    for x, y, k in [(620, -180, "VEIN_IRON"), (700, -220, "VEIN_COAL"), (620, 200, "VEIN_IRON"), (-640, 180, "VEIN_IRON")]:
        b.add_thing(x, y, 0, ED[k])

    # Redbone Outlaw Stockade Garrison + Bounty Boss Redbone Jack!
    b.add_thing(32, 520, 270, ED["CAMPFIRE"])
    b.add_thing(-180, 620, 315, ED["MF_WAGON"])
    b.add_thing(220, 640, 225, ED["LOOT_SUPPLY"])
    b.add_thing(-120, 320, 0, ED["MF_TNT"])
    b.add_thing(180, 320, 0, ED["MF_TNT"])
    b.add_thing(32, 660, 270, ED["REDBONE_BOSS"])     # BOUNTY BOSS!
    b.add_thing(-120, 440, 270, ED["MF_OUTLAW"])
    b.add_thing(160, 440, 270, ED["MF_DEPUTY"])
    b.add_thing(0, 200, 270, ED["MF_DESPERADO"])
    b.add_thing(-560, 0, 0, ED["WW_DESERT_GHOUL"] if "WW_DESERT_GHOUL" in ED else ED["DESERT_GHOUL"])
    b.add_thing(440, 0, 180, ED["MF_OUTLAW"])
    b.add_thing(-280, -200, 270, ED["HELL_HOUND"])
    b.add_thing(560, -120, 180, ED["DESERT_GHOUL"])

    return b.build_udmf()


# ============================================================================
# MAP 3: WW03 — BLACK HOLLOW MINE & RIFT CAVERN
# Palette: Charcoal Basalt Slate (WW_SLATE), Steel Mine Rails (WW_RAIL), Warm Lanterns,
#          Electric-Blue Occult Rift Chamber (WW_RIFT + cyan sector light #3c98ff)
# ============================================================================
def build_ww03() -> str:
    rock = CellSpec(0, 0, "WW_SLATE", "WW_SLATE", 104, "MFROCK1", solid=True)
    b = PlanarUDMFBuilder(-1120, -896, 1200, 896, rock)

    # Main East-West Rail Tunnel (Mine Entrance West -> Central Junction -> Blue Rift Cavern East -> Tunnel to WW04!)
    tunnel = CellSpec(0, 152, "WW_SLATE", "WW_SLATE", 128, "MFROCK1")
    b.add_rect(-1040, -160, 1140, 160, tunnel)
    # Twin Steel Mine Rails running down the entire center of the main haulage drift!
    rails = CellSpec(0, 152, "WW_RAIL", "WW_SLATE", 136, "MFROCK1")
    b.add_rect(-1040, -48, 520, 48, rails)

    # Timber Mine Support Arches (lower ceiling joists 124 + MFSUPPOR timber ribs every 224 units!)
    beam = CellSpec(0, 124, "WW_SLATE", "WW_PLANK", 146, "MFSUPPOR", utex="MFSUPPOR")
    for bx in (-768, -512, -256, 0, 256):
        b.add_rect(bx, -160, bx + 32, 160, beam)

    # North Iron & Coal Mining Drift (rich ore chamber!)
    drift_n = CellSpec(0, 160, "WW_SLATE", "WW_SLATE", 132, "MFROCK1")
    b.add_rect(-384, 160, 256, 704, drift_n)
    b.add_rect(-160, 160, 32, 640, rails)

    # South Silver & Prospector Camp Drift!
    drift_s = CellSpec(0, 160, "WW_SLATE", "WW_SLATE", 144, "MFROCK1")
    b.add_rect(-384, -704, 256, -160, drift_s)

    # East Electric-Blue Occult Rift Cavern (dramatic cyan light + obsidian rift floor!)
    rift = CellSpec(-8, 240, "WW_RIFT", "WW_SLATE", 168, "MFROCK1", color=0x44AAFF, fade=0x0E2244, fog=24)
    b.add_rect(448, -448, 960, 448, rift)
    # Raised Rift Altar Pedestal in center
    altar = CellSpec(16, 240, "WW_RIFT", "WW_SLATE", 196, "MFBANKWA", color=0x66CCFF)
    b.add_rect(640, -128, 800, 128, altar)
    # Subterranean East Drainage Tunnel -> Weeping Cross Cemetery (WW04)!
    east_tun = CellSpec(0, 136, "WW_MOSS", "WW_SLATE", 122, "MFROCK1")
    b.add_rect(960, -112, 1160, 112, east_tun)

    # Player Start inside West Mine Entrance looking East down Steel Rails & Timber Arches!
    b.add_thing(-840, 0, 0, ED["PLAYER1"])
    b.add_thing(-780, 96, 270, ED["SIGNPOST"], arg0=6)

    # Lanterns, Mine Carts, TNT Barrels, Prospector Camp & Workstations!
    for x, y, k in [
        (-700, -104, "LANTERN"), (-448, 104, "LANTERN"), (-192, -104, "LANTERN"),
        (96, 104, "LANTERN"), (352, -104, "LANTERN"), (-64, 480, "LANTERN"), (-64, -480, "LANTERN"),
        (-580, 0, "MINECART"), (-64, 340, "MINECART"), (192, 0, "MINECART"),
        (-320, -104, "MF_TNT"), (160, -104, "MF_TNT"), (512, -260, "MF_TNT"),
        (-288, -448, "CAMPFIRE"), (-224, -560, "WORKBENCH"), (-320, -560, "MINE_LOCKER"),
        (-160, -520, "BEDROLL"), (544, 288, "ROCK_SPIRE"), (864, -288, "ROCK_SPIRE"),
        (864, 288, "ROCK_SPIRE"), (544, -288, "NECROROCK1"), (640, 224, "BONEPILE"),
    ]:
        b.add_thing(x, y, 0, ED[k])

    # ---- RICH PICKAXE-MINABLE MINERAL VEINS (12 Veins: Iron, Silver & Coal!) ----
    for x, y, k in [
        (-560, 116, "VEIN_IRON"), (-420, -116, "VEIN_COAL"),
        (-320, 320, "VEIN_IRON"), (-320, 560, "VEIN_IRON"), (160, 560, "VEIN_COAL"), (160, 340, "VEIN_SILVER"),
        (-320, -280, "VEIN_COAL"), (160, -320, "VEIN_SILVER"), (160, -540, "VEIN_SILVER"), (-64, -620, "VEIN_IRON"),
        (520, 360, "VEIN_SILVER"), (520, -360, "VEIN_SILVER"),
    ]:
        b.add_thing(x, y, 0, ED[k])

    # Subterranean Horrors & Black Hollow Rift Guardian Boss!
    b.add_thing(-220, 480, 270, ED["DEATH_INCARN"])
    b.add_thing(96, 480, 270, ED["CULTIST"])
    b.add_thing(96, -420, 90, ED["GRAVE_SHADE"])
    b.add_thing(320, 0, 180, ED["MF_DEMON"])
    b.add_thing(600, 192, 180, ED["DEATH_INCARN"])
    b.add_thing(600, -192, 180, ED["CULTIST"])
    b.add_thing(720, 0, 180, ED["RIFT_GUARDIAN"])     # BOUNTY BOSS!

    return b.build_udmf()


# ============================================================================
# MAP 4: WW04 — WEEPING CROSS CEMETERY & BLIGHTED CHURCH
# Palette: Cold Indigo Moonlight (#99b8ff light, #182038 fog), Night Starry Sky (MFSKY3),
#          Damp Mossy Graveyard Turf (WW_MOSS), Fresh Grave Soil (WW_MUD), Stone Mausoleums
# ============================================================================
def build_ww04() -> str:
    moss = CellSpec(0, 384, "WW_MOSS", "F_SKY1", 132, "MFBANKWA", color=0xAABBEE, fade=0x161E34, fog=26)
    b = PlanarUDMFBuilder(-1120, -1120, 1120, 1120, moss)

    wall = CellSpec(0, 0, "WW_MOSS", "F_SKY1", 112, "MFBANKWA", solid=True)
    # Stone Graveyard Perimeter Wall with 3 Physical Gates!
    b.add_rect(-1120, 1040, -160, 1120, wall); b.add_rect(160, 1040, 1120, 1120, wall)   # North -> WW01
    b.add_rect(-1120, -1120, -160, -1040, wall); b.add_rect(160, -1120, 1120, -1040, wall) # South -> MF02 Tempio Del Diablo!
    b.add_rect(-1120, -1040, -1040, -160, wall); b.add_rect(-1120, 160, -1040, 1040, wall) # West -> WW03 Mine Tunnel
    b.add_rect(1040, -1040, 1120, 1040, wall)

    # Mossy Flagstone Path leading from North Iron Gate to Blighted Gothic Church & South Crypt!
    path = CellSpec(2, 384, "WW_COBBL", "F_SKY1", 142, "MFBANKWA", color=0xBBCCEE, fade=0x161E34, fog=24)
    b.add_rect(-112, -1120, 112, 1120, path)
    b.add_rect(-1120, -96, 1040, 96, path)

    # Freshly Dug Grave Soil Plots (WW_MUD) on West & East Cemetery Lawns!
    mud = CellSpec(-4, 384, "WW_MUD", "F_SKY1", 122, "MFBANKWA", color=0x99AADD, fade=0x161E34, fog=26)
    for gx in (-704, -512, -320, 224, 416, 608):
        b.add_rect(gx, 224, gx + 128, 384, mud)
        b.add_rect(gx, 512, gx + 128, 672, mud)
        b.add_rect(gx, -512, gx + 128, -320, mud)

    # Wrought-Iron Inner Cemetery Fences (MFJAILBA transparent iron bars!)
    b.add_edge("H", 768, -896, -144, mid="MFJAILBA", blocking=True)
    b.add_edge("H", 768, 144, 896, mid="MFJAILBA", blocking=True)

    # Two Stone Mausoleums (West & East)
    maus = CellSpec(8, 144, "WW_COBBL", "WW_ROOF1", 148, "MFBANKWA", color=0xFFDDAA)
    b.add_rect(-896, -288, -640, -96, maus)
    b.add_rect(-896, -288, -864, -96, wall); b.add_rect(-864, -288, -640, -256, wall)
    b.add_rect(640, -288, 896, -96, maus)
    b.add_rect(864, -288, 896, -96, wall); b.add_rect(640, -288, 864, -256, wall)

    # ---- BLIGHTED GOTHIC FRONTIER CHURCH (South-Central Sanctuary!) ----
    church_in = CellSpec(12, 224, "WW_PLANK", "WW_ROOF1", 158, "MFSTUCCO", color=0xFFD0A8, fade=0x1C1422, fog=18)
    b.add_rect(-384, -896, 384, -320, church_in)
    b.add_rect(-384, -896, -352, -320, wall)
    b.add_rect(352, -896, 384, -320, wall)
    b.add_rect(-352, -352, -112, -320, wall)
    b.add_rect(112, -352, 352, -320, wall)
    b.add_rect(-352, -896, -112, -864, wall)
    b.add_rect(112, -896, 352, -864, wall)
    # Gothic Church Altar Dais (+24)
    altar = CellSpec(24, 224, "WW_COBBL", "WW_ROOF1", 176, "MFBANKWA", color=0xFFAA88)
    b.add_rect(-128, -832, 128, -704, altar)

    # Player Start inside North Iron Cemetery Gate looking South across Moonlit Tombstones & Gothic Church!
    b.add_thing(0, 880, 270, ED["PLAYER1"])
    b.add_thing(128, 820, 180, ED["SIGNPOST"], arg0=7)

    # ---- DENSE ROWS OF WEATHERED TOMBSTONES, CROSSES, DEAD TREES, BONES & CANDLE LANTERNS! ----
    tomb_types = ["TOMB1", "TOMB2", "TOMB3", "MF_CROSS"]
    idx = 0
    for gx in (-640, -448, -256, 288, 480, 672):
        for gy in (304, 592, -416):
            b.add_thing(gx, gy, 90, ED[tomb_types[idx % 4]])
            idx += 1
            b.add_thing(gx + 54, gy - 28, 90, ED[tomb_types[(idx + 1) % 4]])

    # Gnarled Choppable Dead Trees + Twisted Swamp Trees + Skulls & Bones!
    for x, y, k in [
        (-860, 680, "TREE_DEAD"), (-820, 320, "SWAMPTREE1"), (840, 680, "TREE_DEAD"),
        (820, 320, "SWAMPTREE2"), (-540, 840, "SWAMPTREE1"), (540, 840, "TREE_DEAD"),
        (-520, -680, "SWAMPTREE2"), (520, -680, "TREE_DEAD"), (-860, -760, "SWAMPTREE1"),
        (860, -760, "SWAMPTREE2"), (0, 200, "MF_SHRINE"), (-160, 160, "MF_SKULL"),
        (160, 160, "MF_SKULL"), (-220, -240, "BONEPILE"), (220, -240, "BONEPILE"),
        (-760, -192, "CRYPT_RELIQ"), (760, -192, "LOOT_SUPPLY"),
        (-112, 740, "LANTERN"), (112, 740, "LANTERN"), (-112, 128, "LANTERN"), (112, 128, "LANTERN"),
        (-128, -304, "LANTERN"), (128, -304, "LANTERN"), (-192, -640, "LANTERN"), (192, -640, "LANTERN"),
        (0, -768, "MF_SKULL"), (-288, 448, "BONEPILE"), (320, 448, "BONEPILE"),
        (-780, 0, "LANTERN"), (-860, 96, "HERB_BUSH"), (860, 96, "HERB_BUSH"),
    ]:
        b.add_thing(x, y, 0, ED[k])

    # Moonlit Cemetery Horrors & Cursed Preacher Boss inside Blighted Church!
    b.add_thing(-360, 400, 90, ED["GRAVE_SHADE"])
    b.add_thing(360, 400, 90, ED["SHADOW_STALKER"])
    b.add_thing(-480, -160, 0, ED["HELL_HOUND"])
    b.add_thing(480, -160, 180, ED["DESERT_GHOUL"])
    b.add_thing(0, -160, 90, ED["MF_HEXER"])
    b.add_thing(-220, -560, 90, ED["CULTIST"])
    b.add_thing(220, -560, 90, ED["DEATH_INCARN"])
    b.add_thing(0, -760, 90, ED["CURSED_PREACHER"])   # BOUNTY BOSS!

    return b.build_udmf()


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    builders = [("WW01", build_ww01), ("WW02", build_ww02), ("WW03", build_ww03), ("WW04", build_ww04)]
    for mname, fn in builders:
        tm = fn()
        dst = OUT_DIR / f"{mname}.wad"
        write_udmf_wad(mname, tm, dst)
        n_sec = tm.count("sector {")
        n_lin = tm.count("linedef {")
        n_thg = tm.count("thing {")
        print(f"Built {mname}.wad: {dst.stat().st_size//1024} KB | sectors={n_sec} linedefs={n_lin} things={n_thg}")


if __name__ == "__main__":
    main()
