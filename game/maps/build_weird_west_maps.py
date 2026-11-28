#!/usr/bin/env python3
"""
THE WEIRD WEST — Seamless Open-World UDMF Builder (ZERO Box Walls, 360° Open Sky Horizons,
Real 3D-Floor Freestanding Western Buildings & Subterranean Mine/Rift Caverns!)
============================================================================================
Replaces the tiny boxed-in isolated maps with ONE massive, contiguous, seamless open-world
frontier in WW01 (5,600 x 5,600 units!) where the player can physically SEE all surrounding
regions from Main Street and WALK seamlessly between every biome with ZERO loading screens:

  1. CENTRAL HUB (-800..800, -800..800): DUSTWATER CROSSING
     - Freestanding 2-Story Roy's Saloon (3D-floor roof + balcony + false front under OPEN SKY!)
     - Freestanding Sheriff's Office & Iron-Barred Jail (3D-floor roof + Wanted posters)
     - Freestanding Open-Air Ada Holloway Blacksmith Forge Pavilion (Workbench, Anvil, Stash, Fire)
     - Freestanding Whitewashed General Store & Assay Bank (3D-floor roof + porch)
     - Open Main Street with UNOBSTRUCTED views straight North to Redbone Pine Forest & Red Mesas
       and straight South to Weeping Cross Cemetery & Gothic Church Steeple!

  2. NORTH & NORTHWEST (-2300..900, 880..2400): REDBONE CANYON & PINE RIDGE
     - Lush sage-green pine glades (WW_GRASS) & burnt rust-red sandstone dust (WW_REDDT)
     - Sculpted terraced Monument Valley sandstone buttes (WW_MESA1, +64/+136/+216 steps under sky)
     - 24 real standing multi-species choppable trees (Pine, Oak, Juniper, Dead)
     - Redbone Outlaw Stockade, wooden watchtower & Bounty Boss Redbone Jack!

  3. EAST & NORTHEAST (920..2440, -320..2200): BLACK HOLLOW MOUNTAIN, MINE & ELECTRIC-BLUE RIFT
     - Towering stratified sandstone & granite mountain visible from town with an OPEN timbered
       mine tunnel mouth punched straight into its western base (using GZDoom 3D Floor ceiling!)
     - Walk seamlessly right inside under the mountain rock into basalt tunnels (WW_CAVE1),
       steel mine rails (WW_RAIL), ore carts, lanterns & 12 Pickaxe-minable Iron/Silver/Coal veins!
     - Push deeper inside to the glowing ELECTRIC-BLUE OCCULT RIFT CAVERN (WW_RIFT + #44AAFF glow)
       guarded by Tortured Souls, Cultists & the Rift Guardian Boss!
     - Continue SOUTH through the Subterranean Mine Drainage Tunnel directly into Weeping Cross!

  4. SOUTH (-1200..1200, -2350..-880): WEEPING CROSS CEMETERY & GOTHIC CHURCH
     - Wrought-iron spear-tip cemetery fence (MFZZWOLF), carved tombstones, lanterns, stone mausoleums
     - Freestanding Gothic Stone Church with twin arched windows (MFZZWO05), portal (MFZZWO04),
       and a towering Gothic Bell Steeple (z=264) visible right down Dustwater Crossing Main Street!
     - Physically loops back into Black Hollow Mine via the East-South Subterranean Drainage Tunnel!

  5. WEST & FAR-EAST DESERT STAGECOACH TRAILS (open horizon canyons, ZERO box walls):
     - West Trail (x < -2460) -> Ride into DBP30: The Magnificent Five campaign (MF01 Sunrise)
     - Far-East Border Pass (x > 2460, y in [-820..-360]) -> Ride into DBP30 MF04 Assault On Rio Lobo

Also outputs upgraded sky-horizon standalone maps WW02/WW03/WW04 for direct-map compatibility.
"""

from __future__ import annotations
from dataclasses import dataclass
from pathlib import Path
import struct

OUT_DIR = Path("/opt/cowboy-work/weird_west_maps")
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Complete EXACT DoomEdNum Registry matching tools/build_weird_west.py MAPINFO!
ED = {
    "PLAYER1": 1,
    # Interactive Frontier Stations, Signposts & Survival Structures (25001..25011)
    "WORKBENCH": 25001, "ANVIL": 25002, "STASH_CHEST": 25003, "LOOT_SUPPLY": 25004,
    "MINE_LOCKER": 25005, "CRYPT_REL": 25006, "CAMPFIRE": 25007, "BEDROLL": 25008,
    "BARRICADE": 25009, "SIGNPOST": 25010, "HERB_BUSH": 25011,
    # Named Town NPCs (25020..25024)
    "NPC_SHERIFF": 25020, "NPC_ADA": 25021, "NPC_DOC": 25022, "NPC_PREACHER": 25023, "NPC_JED": 25024,
    # Standing Multi-Species Choppable Trees (Axe [8]: 25030..25033)
    "TREE_PINE": 25030, "TREE_OAK": 25031, "TREE_JUNIPER": 25032, "TREE_DEAD": 25033,
    # 3-Stage Pickaxe-Minable Ore Veins (Pickaxe [9]: 25040..25042)
    "VEIN_IRON": 25040, "VEIN_SILVER": 25041, "VEIN_COAL": 25042,
    # Atmospheric Retro 2D Cemetery / Mine / Wilderness Props & Flora (25050..25070)
    "GRAVESTONE1": 25050, "GRAVESTONE2": 25051, "GRAVESTONE3": 25052,
    "LANTERN": 25053, "MINECART": 25054, "BONEPILE": 25055,
    "BUSH1": 25056, "SHRUB": 25057, "WILDFLOWER": 25058, "FERN": 25059,
    "SWAMPTREE1": 25060, "SWAMPTREE2": 25061, "FALLENLOG": 25062, "OLDSTUMP": 25063,
    "BOULDER_RED": 25064, "BOULDER_GREY": 25065, "ROCK_SPIRE": 25066, "NECROROCK1": 25067,
    "DECID_TREE": 25070,
    # Weird West Bosses & 2D Horror Bestiary (25100..25109)
    "REDBONE_BOSS": 25100, "RIFT_GUARDIAN": 25101, "CURSED_PREACHER": 25102,
    "GRAVE_SHADE": 25103, "CULTIST": 25104, "UNDEAD_HUNTER": 25105,
    "DESERT_GHOUL": 25106, "DEATH_INCARN": 25107, "SHADOW_STALK": 25108, "HELL_HOUND": 25109,
    # Authentic DBP30: The Magnificent Five Western Enemies (26001..26065 — NEVER 26003 IronMarshal!)
    "MF_DEMON": 26001, "MF_DESPERADO": 26002, "MF_OUTLAW": 26004, "MF_DEPUTY": 26009, "MF_BANDITO": 26065,
    # Authentic DBP30: The Magnificent Five Western Props (26100..26121)
    "MF_TNT": 26100, "MF_WAGON": 26101, "MF_POKER1": 26102, "MF_CACTUS1": 26103,
    "MF_POKER2": 26104, "MF_COW": 26105, "MF_FLOUR": 26106, "MF_PILLAR": 26107,
    "MF_CACTUS_TALL": 26108, "MF_CACTUS_FLW": 26109, "MF_TELEGRAPH": 26112,
    "MF_GRAVECROSS": 26113, "MF_SHRINE": 26114, "MF_BARREL": 26115,
    "MF_HORSE_BAY": 26116, "MF_HORSE_PINTO": 26117, "MF_VULTURE": 26118,
    "MF_DOG": 26119, "MF_BUCKET": 26120, "MF_SKULL": 26121,
}

SKY_H = 512  # High sweeping sky ceiling so every freestanding building & mountain has pure open sky above!


@dataclass(frozen=True)
class CellSpec:
    floor: int
    ceil: int
    ftex: str
    ctex: str
    light: int
    ltex: str = "WW_MESA1"
    utex: str = "WW_MESA1"
    tag: int = 0
    color: int = 0
    fade: int = 0
    fog: int = 0
    horizon: bool = False  # True -> sky-down-to-ground open horizon skirt (ZERO upper wall!)


@dataclass
class Floor3DSpec:
    tag: int
    z_bot: int
    z_top: int
    bot_tex: str
    top_tex: str
    side_tex: str
    light: int = 180
    color: int = 0


class SeamlessUDMFBuilder:
    """
    Exact Rectilinear Planar Subdivision UDMF Builder with:
      - Automatic Maximal-Rectangle Sector Merging (5x fewer sectors -> high WASM FPS!)
      - True 360° Open Sky Horizon Skirts (F_SKY1 ceiling-down-to-floor, ZERO giant box walls!)
      - Native GZDoom 3D Floors (Sector_Set3dFloor special 160) for freestanding roofs,
        covered porches, balconies & walk-under mountain mine caverns!
    """
    def __init__(self, xmin: int, ymin: int, xmax: int, ymax: int, default: CellSpec):
        self.xmin, self.ymin, self.xmax, self.ymax = xmin, ymin, xmax, ymax
        self.default = default
        self.rects: list[tuple[int, int, int, int, CellSpec]] = []
        self.edges: list[tuple[str, int, int, int, dict]] = []
        self.things: list[tuple[int, int, int, int, int, int, bool]] = []
        self.floors3d: list[Floor3DSpec] = []

    def add_rect(self, x1: int, y1: int, x2: int, y2: int, spec: CellSpec):
        x1, x2 = max(self.xmin, min(x1, x2)), min(self.xmax, max(x1, x2))
        y1, y2 = max(self.ymin, min(y1, y2)), min(self.ymax, max(y1, y2))
        if x1 < x2 and y1 < y2:
            self.rects.append((x1, y1, x2, y2, spec))

    def add_edge(self, orient: str, pos: int, a: int, b: int, **props):
        a, b = min(a, b), max(a, b)
        if a < b:
            self.edges.append((orient, pos, a, b, props))

    def add_3d_floor(self, spec: Floor3DSpec):
        self.floors3d.append(spec)

    def add_thing(self, x: int, y: int, angle: int, ednum: int, z: int = 0, arg0: int = 0, ambush: bool = False):
        self.things.append((x, y, angle, ednum, z, arg0, ambush))

    def build_udmf(self) -> str:
        xs_set = {self.xmin, self.xmax}
        ys_set = {self.ymin, self.ymax}
        for x1, y1, x2, y2, _ in self.rects:
            xs_set.add(x1); xs_set.add(x2)
            ys_set.add(y1); ys_set.add(y2)
        for ori, pos, a, b, _ in self.edges:
            if ori == "V":
                xs_set.add(pos); ys_set.add(a); ys_set.add(b)
            else:
                ys_set.add(pos); xs_set.add(a); xs_set.add(b)
        xs = sorted(xs_set)
        ys = sorted(ys_set)
        nx, ny = len(xs) - 1, len(ys) - 1
        x_idx = {v: i for i, v in enumerate(xs)}
        y_idx = {v: j for j, v in enumerate(ys)}

        # Paint cell grid (later rects overwrite earlier rects)
        grid = [[self.default for _ in range(ny)] for _ in range(nx)]
        for x1, y1, x2, y2, spec in self.rects:
            ix1, ix2 = x_idx[x1], x_idx[x2]
            iy1, iy2 = y_idx[y1], y_idx[y2]
            for i in range(ix1, ix2):
                col = grid[i]
                for j in range(iy1, iy2):
                    col[j] = spec

        # Index custom edge overrides by grid edge key so sector merging NEVER crosses a fence/door/facade!
        v_edges: dict[tuple[int, int], dict] = {}
        h_edges: dict[tuple[int, int], dict] = {}
        for ori, pos, a, b, props in self.edges:
            if ori == "V":
                ix = x_idx[pos]
                for j in range(y_idx[a], y_idx[b]):
                    v_edges[(ix, j)] = props
            else:
                iy = y_idx[pos]
                for i in range(x_idx[a], x_idx[b]):
                    h_edges[(i, iy)] = props

        # ---- Greedy Maximal-Rectangle Sector Merging (cuts sector/linedef count by ~5x!) ----
        sec_id = [[-1 for _ in range(ny)] for _ in range(nx)]
        sec_specs: list[CellSpec] = []

        for j in range(ny):
            for i in range(nx):
                if sec_id[i][j] != -1:
                    continue
                sp = grid[i][j]
                # Expand right along row j while identical spec and no vertical custom edge splits cells
                i2 = i + 1
                while i2 < nx and sec_id[i2][j] == -1 and grid[i2][j] == sp and (i2, j) not in v_edges:
                    i2 += 1
                # Expand up along columns [i..i2-1] while whole row matches and no horizontal/vertical custom edge splits
                j2 = j + 1
                while j2 < ny:
                    ok = True
                    for c in range(i, i2):
                        if sec_id[c][j2] != -1 or grid[c][j2] != sp:
                            ok = False; break
                        if (c, j2) in h_edges:
                            ok = False; break
                        if c > i and (c, j2) in v_edges:
                            ok = False; break
                    if not ok:
                        break
                    j2 += 1
                sid = len(sec_specs)
                sec_specs.append(sp)
                for c in range(i, i2):
                    for r in range(j, j2):
                        sec_id[c][r] = sid

        verts: list[tuple[int, int]] = []
        v_map: dict[tuple[int, int], int] = {}

        def get_v(x: int, y: int) -> int:
            k = (x, y)
            if k not in v_map:
                v_map[k] = len(verts)
                verts.append(k)
            return v_map[k]

        sidedefs: list[dict] = []
        linedefs: list[dict] = []

        def add_side(s_id: int, mid: str = "", top: str = "", bot: str = "") -> int:
            idx = len(sidedefs)
            d: dict = {"sector": s_id}
            if mid: d["texturemiddle"] = mid
            if top: d["texturetop"] = top
            if bot: d["texturebottom"] = bot
            sidedefs.append(d)
            return idx

        def emit_edge(vx1: int, vy1: int, vx2: int, vy2: int,
                      left_id: int, right_id: int, props: dict | None):
            if left_id == right_id and not props:
                return
            props = props or {}
            v1 = get_v(vx1, vy1)
            v2 = get_v(vx2, vy2)

            # One-sided outer map boundary (horizon skirts always meet void cleanly on outer edge)
            if right_id == -1:
                sp = sec_specs[left_id]
                s_f = add_side(left_id, mid=props.get("wall", sp.ltex))
                linedefs.append({"v1": v1, "v2": v2, "sidefront": s_f, "blocking": True})
                return
            if left_id == -1:
                sp = sec_specs[right_id]
                s_f = add_side(right_id, mid=props.get("wall", sp.ltex))
                linedefs.append({"v1": v2, "v2": v1, "sidefront": s_f, "blocking": True})
                return

            # Two-sided boundary between two distinct sectors (or custom fence/door/facade!)
            sp_l = sec_specs[left_id]
            sp_r = sec_specs[right_id]
            f_top = f_bot = b_top = b_bot = ""
            f_mid = props.get("mid", "")
            b_mid = props.get("mid", "")

            # Lower wall texture whenever floors differ (this draws freestanding building walls & sandstone mesas!)
            if sp_r.floor > sp_l.floor:
                f_bot = props.get("lbot", props.get("wall", sp_r.ltex))
            if sp_l.floor > sp_r.floor:
                b_bot = props.get("rbot", props.get("wall", sp_l.ltex))

            # Upper wall texture ONLY when ceilings differ AND they are NOT both F_SKY1!
            # (Leaving texturetop EMPTY between two F_SKY1 sectors makes GZDoom render PURE OPEN SKY HORIZON!)
            both_sky = (sp_l.ctex == "F_SKY1" and sp_r.ctex == "F_SKY1")
            if not both_sky:
                if sp_r.ceil < sp_l.ceil:
                    f_top = props.get("top", props.get("wall", sp_r.utex))
                if sp_l.ceil < sp_r.ceil:
                    b_top = props.get("top", props.get("wall", sp_l.utex))
            elif "top" in props:
                f_top = props["top"]
                b_top = props["top"]

            sf = add_side(left_id, mid=f_mid, top=f_top, bot=f_bot)
            sb = add_side(right_id, mid=b_mid, top=b_top, bot=b_bot)
            ld: dict = {"v1": v1, "v2": v2, "sidefront": sf, "sideback": sb, "twosided": True}
            if props.get("blocking") or sp_l.horizon or sp_r.horizon:
                ld["blocking"] = True
            if props.get("blockmonsters"):
                ld["blockmonsters"] = True
            if props.get("blocksound"):
                ld["blocksound"] = True
            # Ground-anchor EVERY 2-sided fence/rail/jail-bar middle texture flush on floor (ZERO sky floating!)
            if f_mid or b_mid:
                ld["dontpegbottom"] = True
            if props.get("wrapmidtex"):
                ld["wrapmidtex"] = True
            linedefs.append(ld)

        # Emit minimal boundary linedefs (vertical + horizontal)
        for ix in range(nx + 1):
            x = xs[ix]
            for j in range(ny):
                l_id = sec_id[ix - 1][j] if ix > 0 else -1
                r_id = sec_id[ix][j] if ix < nx else -1
                props = v_edges.get((ix, j))
                if l_id != r_id or props:
                    # Front faces right (increasing X): v1=(x, y2) -> v2=(x, y1) puts right side = x+
                    # Wait: in Doom, front is to the RIGHT of v1->v2!
                    # Going UP (y1 -> y2): right side is +X (r_id), left side is -X (l_id)!
                    emit_edge(x, ys[j], x, ys[j + 1], r_id, l_id, props)

        for iy in range(ny + 1):
            y = ys[iy]
            for i in range(nx):
                b_id = sec_id[i][iy - 1] if iy > 0 else -1
                t_id = sec_id[i][iy] if iy < ny else -1
                props = h_edges.get((i, iy))
                if b_id != t_id or props:
                    # Going RIGHT (x1 -> x2): right side is -Y (b_id), left side is +Y (t_id)!
                    emit_edge(xs[i], y, xs[i + 1], y, b_id, t_id, props)

        # ---- Emit Off-Map Control Sectors for GZDoom Native 3D Floors (Special 160)! ----
        ctrl_x0 = self.xmax + 512
        ctrl_y0 = self.ymax + 512
        for idx, f3 in enumerate(self.floors3d):
            cx = ctrl_x0 + idx * 128
            cy = ctrl_y0
            csid = len(sec_specs)
            sec_specs.append(CellSpec(f3.z_bot, f3.z_top, f3.bot_tex, f3.top_tex, f3.light,
                                      f3.side_tex, f3.side_tex, 0, f3.color))
            cv0 = get_v(cx, cy)
            cv1 = get_v(cx, cy + 64)
            cv2 = get_v(cx + 64, cy + 64)
            cv3 = get_v(cx + 64, cy)
            # Clockwise winding -> front side faces INSIDE the control sector!
            for k, (va, vb) in enumerate([(cv0, cv1), (cv1, cv2), (cv2, cv3), (cv3, cv0)]):
                sf = add_side(csid, mid=f3.side_tex)
                ld: dict = {"v1": va, "v2": vb, "sidefront": sf, "blocking": True}
                if k == 0:
                    ld["special"] = 160      # Sector_Set3dFloor!
                    ld["arg0"] = f3.tag
                    ld["arg1"] = 1           # Solid 3D floor!
                    ld["arg2"] = 0           # Flags
                    ld["arg3"] = 255         # Alpha (fully opaque)
                linedefs.append(ld)

        # ---- Serialize Clean UDMF TEXTMAP ----
        out = ['namespace = "zdoom";', ""]
        for vx, vy in verts:
            out.append(f"vertex {{ x = {vx}.0; y = {vy}.0; }}")
        out.append("")
        for ld in linedefs:
            parts = [f"v1 = {ld['v1']};", f"v2 = {ld['v2']};", f"sidefront = {ld['sidefront']};"]
            if "sideback" in ld: parts.append(f"sideback = {ld['sideback']};")
            if ld.get("twosided"): parts.append("twosided = true;")
            if ld.get("blocking"): parts.append("blocking = true;")
            if ld.get("blockmonsters"): parts.append("blockmonsters = true;")
            if ld.get("blocksound"): parts.append("blocksound = true;")
            if ld.get("dontpegbottom"): parts.append("dontpegbottom = true;")
            if ld.get("wrapmidtex"): parts.append("wrapmidtex = true;")
            if "special" in ld:
                parts.append(f"special = {ld['special']};")
                parts.append(f"arg0 = {ld['arg0']};")
                parts.append(f"arg1 = {ld['arg1']};")
                parts.append(f"arg2 = {ld['arg2']};")
                parts.append(f"arg3 = {ld['arg3']};")
            out.append("linedef { " + " ".join(parts) + " }")
        out.append("")
        for sd in sidedefs:
            parts = [f"sector = {sd['sector']};"]
            if "texturemiddle" in sd: parts.append(f'texturemiddle = "{sd["texturemiddle"]}";')
            if "texturetop" in sd:    parts.append(f'texturetop = "{sd["texturetop"]}";')
            if "texturebottom" in sd: parts.append(f'texturebottom = "{sd["texturebottom"]}";')
            out.append("sidedef { " + " ".join(parts) + " }")
        out.append("")
        for sp in sec_specs:
            parts = [
                f"heightfloor = {sp.floor};",
                f"heightceiling = {sp.ceil};",
                f'texturefloor = "{sp.ftex}";',
                f'textureceiling = "{sp.ctex}";',
                f"lightlevel = {sp.light};",
            ]
            if sp.tag: parts.append(f"id = {sp.tag};")
            if sp.color: parts.append(f"lightcolor = {sp.color};")
            if sp.fade: parts.append(f"fadecolor = {sp.fade};")
            if sp.fog: parts.append(f"fogdensity = {sp.fog};")
            out.append("sector { " + " ".join(parts) + " }")
        out.append("")
        for tx, ty, ang, ed, tz, a0, amb in self.things:
            parts = [
                f"x = {tx}.0;", f"y = {ty}.0;", f"angle = {ang};", f"type = {ed};",
                "skill1 = true; skill2 = true; skill3 = true; skill4 = true; skill5 = true;",
                "single = true; coop = true;",
            ]
            if tz: parts.append(f"height = {tz}.0;")
            if a0: parts.append(f"arg0 = {a0};")
            if amb: parts.append("ambush = true;")
            out.append("thing { " + " ".join(parts) + " }")
        return "\n".join(out) + "\n"


def write_udmf_wad(map_lump: str, textmap: str, path: Path):
    lumps = [(map_lump, b""), ("TEXTMAP", textmap.encode("utf-8")), ("ENDMAP", b"")]
    body = bytearray()
    entries = []
    for name, payload in lumps:
        entries.append((12 + len(body), len(payload), name.encode("ascii")[:8].ljust(8, b"\x00")))
        body.extend(payload)
    header = struct.pack("<4sII", b"PWAD", len(lumps), 12 + len(body))
    directory = b"".join(struct.pack("<II8s", o, s, n) for o, s, n in entries)
    path.write_bytes(header + bytes(body) + directory)
    n_sec = textmap.count("\nsector {")
    n_ld = textmap.count("\nlinedef {")
    n_th = textmap.count("\nthing {")
    print(f"Built {path.name}: {path.stat().st_size // 1024} KB | sectors={n_sec} linedefs={n_ld} things={n_th}")


# ============================================================================
# WW01 — THE SEAMLESS WEIRD WEST FRONTIER (5,600 x 5,600 CONTIGUOUS OPEN WORLD!)
# ZERO Giant Box Walls! 360° Open Monument Valley Sky Horizon! Freestanding
# 3D-Floor Buildings! Walk seamlessly from Dustwater Town -> Redbone Pine Forest
# & Outlaw Canyon -> Black Hollow Mine & Blue Occult Rift -> Weeping Cross
# Cemetery & Gothic Church -> Back to Town with ZERO LOADING SCREENS!
# ============================================================================
def build_ww01_seamless_world() -> str:
    # Vast sunlit ochre frontier prairie under high sweeping Monument Valley Sky!
    prairie = CellSpec(0, SKY_H, "WW_DIRT1", "F_SKY1", 204, "WW_MESA1")
    b = SeamlessUDMFBuilder(-2800, -2800, 2800, 2800, prairie)

    # ---- 360° OPEN MONUMENT VALLEY SKY HORIZON SKIRT (NO BOX WALLS EVER!!) ----
    # Two-sided F_SKY1-to-F_SKY1 ceiling drop to floor=0 renders PURE SKY to the horizon!
    horiz = CellSpec(0, 0, "WW_DIRT1", "F_SKY1", 200, "WW_MESA1", horizon=True)
    b.add_rect(-2800, -2800, 2800, -2640, horiz)
    b.add_rect(-2800,  2640, 2800,  2800, horiz)
    b.add_rect(-2800, -2640, -2640, 2640, horiz)
    b.add_rect( 2640, -2640,  2800, 2640, horiz)

    # Low split-rail wooden frontier boundary fence around outer valley rim (you see RIGHT OVER it!)
    b.add_edge("H", -2560, -2560, 2560, mid="MFFENCE", blocking=True)
    b.add_edge("H",  2560, -2560, 2560, mid="MFFENCE", blocking=True)
    b.add_edge("V", -2560, -2560, -220, mid="MFFENCE", blocking=True)
    b.add_edge("V", -2560,   220, 2560, mid="MFFENCE", blocking=True)
    b.add_edge("V",  2560, -2560, -820, mid="MFFENCE", blocking=True)
    b.add_edge("V",  2560,  -380, 2560, mid="MFFENCE", blocking=True)

    # Invisible Safe-Town Monster Boundary around Dustwater Crossing Hub (players walk straight through
    # seamlessly with ZERO wall or cutoff; wilderness outlaws & undead cannot invade town!)
    b.add_edge("H",  880, -960, 960, blockmonsters=True, blocksound=True)
    b.add_edge("H", -880, -960, 960, blockmonsters=True, blocksound=True)
    b.add_edge("V", -960, -880, 880, blockmonsters=True, blocksound=True)
    b.add_edge("V",  960, -880, 880, blockmonsters=True, blocksound=True)

    # ==========================================================================
    # BIOME 1: CENTRAL HUB — DUSTWATER CROSSING (-800..800, -800..800)
    # ==========================================================================
    # Continuous North-South & West-East Frontier Wagon Roads (unobstructed all across the valley!)
    road = CellSpec(0, SKY_H, "WW_DIRT1", "F_SKY1", 212, "WW_MESA1")
    b.add_rect(-160, -1344, 160, 2100, road)    # Main Street straight North to Pine Canyon & South to Cemetery!
    b.add_rect(-2640, -160, 960, 160, road)     # West Wagon Trail -> Town Plaza -> East Mine Approach!
    b.add_rect(800, -760, 2640, -440, road)     # SE Frontier Pass Road -> Rio Lobo Border Trail!

    # Weathered Stone Cobble Crossroads Plaza (WW_COBBL — crisp 8-char flat!)
    plaza = CellSpec(2, SKY_H, "WW_COBBL", "F_SKY1", 216, "MFBANKWA")
    b.add_rect(-224, -224, 224, 224, plaza)
    b.add_rect(-96, -224, 96, 224, road)
    b.add_rect(-224, -96, 224, 96, road)

    # Raised Wooden Boardwalks flanking Main Street
    walk = CellSpec(8, SKY_H, "WW_PLANK", "F_SKY1", 204, "MFPLANKT")
    b.add_rect(-256, 224, -160, 736, walk)
    b.add_rect( 160, 224,  256, 704, walk)
    b.add_rect(-256, -704, -160, -224, walk)
    b.add_rect( 160, -704,  256, -224, walk)

    # ---- FREESTANDING BUILDING 1: ROY'S TWO-STORY SALOON (NW Main St, OPEN SKY ABOVE ROOF!) ----
    # 3D Floor Tag 10 = Saloon Interior Roof (z=144..160), Tag 11 = Covered Porch & Balcony (z=120..136)
    b.add_3d_floor(Floor3DSpec(10, 144, 160, "WW_PLANK", "WW_ROOF1", "MFWEST05", light=180))
    b.add_3d_floor(Floor3DSpec(11, 120, 136, "WW_PLANK", "WW_ROOF1", "MFWESTBA", light=196))

    sal_porch = CellSpec(8, SKY_H, "WW_PLANK", "F_SKY1", 192, "MFPLANKT", tag=11)
    b.add_rect(-320, 256, -224, 704, sal_porch)
    # Sturdy timber verandah posts supporting the covered boardwalk porch roofs (z=8..120)!
    ppost = CellSpec(120, SKY_H, "WW_ROOF1", "F_SKY1", 184, "WW_TIMBR")
    for py in (256, 400, 544, 688):
        b.add_rect(-240, py, -224, py + 16, ppost)
    # 2-Story Wooden Saloon Exterior Walls (FINITE height 160 — pure sky above 160!)
    sal_w = CellSpec(160, SKY_H, "WW_ROOF1", "F_SKY1", 196, "MFWEST05")
    # Classic taller Western False-Front Pediment on East face (height 208, ROY'S SALOON sign!)
    sal_front = CellSpec(208, SKY_H, "WW_ROOF1", "F_SKY1", 204, "MFWESTSA")
    # Saloon Interior (floor 10 under 3D Floor Roof Tag 10!)
    sal_in = CellSpec(10, SKY_H, "WW_PLANK", "F_SKY1", 176, "MFWEST05", tag=10)
    b.add_rect(-736, 256, -320, 704, sal_in)
    # Walls surrounding Saloon with wide open Saloon Doorway (y in [416, 544])!
    b.add_rect(-352, 256, -320, 416, sal_front)
    b.add_rect(-352, 544, -320, 704, sal_front)
    b.add_rect(-736, 256, -352, 288, sal_w)
    b.add_rect(-736, 672, -352, 704, sal_w)
    b.add_rect(-736, 288, -704, 672, sal_w)
    b.add_edge("V", -320, 288, 416, wall="MFWEST06")
    b.add_edge("V", -320, 544, 672, wall="MFWESTWI")
    # Mahogany Bar Counter + Whiskey Bottle Wall & Longhorn Skull inside Saloon!
    bar_cnt = CellSpec(42, SKY_H, "WW_PLANK", "F_SKY1", 178, "MFWEST05", tag=10)
    b.add_rect(-656, 352, -608, 608, bar_cnt)
    b.add_edge("V", -704, 352, 464, wall="MFBOTTLE")
    b.add_edge("V", -704, 464, 528, wall="MFPANBUL")
    b.add_edge("V", -704, 528, 608, wall="MFBOTTLE")

    # ---- FREESTANDING BUILDING 2: SHERIFF'S OFFICE & IRON-BARRED JAIL (NE Main St, SKY ABOVE!) ----
    b.add_3d_floor(Floor3DSpec(12, 140, 156, "WW_PLANK", "WW_ROOF1", "MFWEST03", light=184))
    sh_porch = CellSpec(8, SKY_H, "WW_PLANK", "F_SKY1", 196, "MFPLANKT", tag=11)
    b.add_rect(224, 256, 320, 672, sh_porch)
    for py in (256, 400, 512, 656):
        b.add_rect(224, py, 240, py + 16, ppost)
    sh_in = CellSpec(10, SKY_H, "WW_PLANK", "F_SKY1", 178, "MFPLASJA", tag=12)
    b.add_rect(320, 256, 704, 672, sh_in)
    sh_w = CellSpec(156, SKY_H, "WW_ROOF1", "F_SKY1", 192, "MFBANKWA")
    sh_front = CellSpec(192, SKY_H, "WW_ROOF1", "F_SKY1", 200, "MFWEST03")
    b.add_rect(320, 256, 352, 416, sh_front)
    b.add_rect(320, 512, 352, 672, sh_front)
    b.add_rect(352, 256, 704, 288, sh_w)
    b.add_rect(352, 640, 704, 672, sh_w)
    b.add_rect(672, 288, 704, 640, sh_w)
    b.add_edge("V", 320, 288, 416, wall="MFWANTED")
    b.add_edge("V", 320, 512, 640, wall="MFWEST06")
    b.add_edge("V", 672, 384, 544, wall="MFGUNS")
    jail_cell = CellSpec(10, SKY_H, "WW_COBBL", "F_SKY1", 148, "MFPLASJA", tag=12)
    b.add_rect(512, 288, 672, 448, jail_cell)
    b.add_edge("V", 512, 288, 448, mid="MFJAILDO", blocking=True)
    b.add_edge("H", 448, 512, 672, mid="MFJAILBA", blocking=True)

    # ---- FREESTANDING BUILDING 3: ADA HOLLOWAY'S BLACKSMITH FORGE PAVILION (SE Plaza!) ----
    b.add_3d_floor(Floor3DSpec(13, 136, 150, "WW_PLANK", "WW_ROOF1", "WW_TIMBR", light=196))
    forge_fl = CellSpec(8, SKY_H, "WW_COBBL", "F_SKY1", 204, "MFBANKWA", tag=13)
    b.add_rect(256, -640, 640, -256, forge_fl)
    b.add_rect(608, -640, 640, -256, sh_w)
    b.add_rect(256, -640, 608, -608, sh_w)
    hearth = CellSpec(12, SKY_H, "WW_COBBL", "F_SKY1", 224, "MFBANKWA", tag=13, color=0xFFCC88)
    b.add_rect(512, -512, 608, -384, hearth)
    # Slender corner support posts (finite height 136, stops cleanly at roof!)
    fpost = CellSpec(136, SKY_H, "WW_ROOF1", "F_SKY1", 180, "WW_TIMBR")
    b.add_rect(256, -280, 280, -256, fpost)
    b.add_rect(256, -608, 280, -584, fpost)

    # ---- FREESTANDING BUILDING 4: WHITEWASHED GENERAL STORE & ASSAY BANK (SW Main St!) ----
    b.add_3d_floor(Floor3DSpec(14, 140, 156, "WW_PLANK", "WW_ROOF1", "MFWYTWOO", light=190))
    gen_porch = CellSpec(8, SKY_H, "WW_PLANK", "F_SKY1", 200, "MFPLANKT", tag=11)
    b.add_rect(-320, -672, -224, -256, gen_porch)
    for py in (-672, -528, -416, -272):
        b.add_rect(-240, py, -224, py + 16, ppost)
    gen_in = CellSpec(10, SKY_H, "WW_PLANK", "F_SKY1", 184, "MFWYTWOO", tag=14)
    b.add_rect(-672, -672, -320, -256, gen_in)
    gen_w = CellSpec(156, SKY_H, "WW_ROOF1", "F_SKY1", 196, "MFWYTWOO")
    gen_front = CellSpec(196, SKY_H, "WW_ROOF1", "F_SKY1", 204, "MFWYTGEN")
    b.add_rect(-352, -672, -320, -512, gen_front)
    b.add_rect(-352, -416, -320, -256, gen_front)
    b.add_rect(-672, -672, -352, -640, gen_w)
    b.add_rect(-672, -288, -352, -256, gen_w)
    b.add_rect(-672, -640, -640, -288, gen_w)
    b.add_edge("V", -320, -640, -512, wall="MFWYTETE")
    b.add_edge("V", -320, -416, -288, wall="MFWANTED")

    # Open Wooden Horse Corral behind Forge (see right over low corral rails!)
    b.add_edge("H", -736, 288, 768, mid="MFCORRAL", blocking=True)
    b.add_edge("H", -960, 288, 768, mid="MFCORRAL", blocking=True)
    b.add_edge("V",  768, -960, -736, mid="MFCORRAL", blocking=True)

    # ==========================================================================
    # BIOME 2: NORTH & NW — REDBONE CANYON, PINE RIDGE & OUTLAW STOCKADE!
    # SEAMLESSLY VISIBLE RIGHT DOWN MAIN STREET FROM DUSTWATER CROSSING!!
    # ==========================================================================
    # Burnt Rust-Red Sandstone Canyon Floor (WW_REDDT!) stretching across North Frontier!
    red_earth = CellSpec(0, SKY_H, "WW_REDDT", "F_SKY1", 196, "WW_MESA1")
    b.add_rect(-2560, 880, 960, 2560, red_earth)
    # Keep Main Dirt Wagon Road smoothly connecting Town -> Pine Canyon -> Outlaw Camp!
    b.add_rect(-144, 880, 144, 2100, road)
    # East-West Canyon Spur Road connecting Redbone Canyon straight to Black Hollow Mine Mouth!
    b.add_rect(144, 880, 1024, 1120, road)

    # Lush Elevated Sage-Green Pine & Oak Timber Ridges (+16 natural step, WW_GRASS!)
    pine_glade = CellSpec(16, SKY_H, "WW_GRASS", "F_SKY1", 190, "WW_MESA1")
    b.add_rect(-1280, 928, -224, 1920, pine_glade)    # West Pine Ridge (visible from Main St!)
    b.add_rect(  224, 1184, 864, 1888, pine_glade)    # East Pine Ridge overlooking Canyon!
    b.add_rect(-1920, 448, -960, 1440, pine_glade)    # NW Timber Grove!

    # Sunken Cobbled Dry Creek Bed (-12 step, WW_COBBL!)
    creek = CellSpec(-12, SKY_H, "WW_COBBL", "F_SKY1", 180, "WW_MESA1")
    b.add_rect(-480, 1280, -320, 1888, creek)

    # SCULPTED TERRACED MONUMENT VALLEY RED SANDSTONE BUTTES (WW_MESA1 — REAL CANYON CLIFFS!)
    # Stepped heights (+72 -> +152 -> +232) with wide sky gaps between buttes so horizon shines!
    mesa1 = CellSpec( 72, SKY_H, "WW_REDDT", "F_SKY1", 192, "WW_MESA1")
    mesa2 = CellSpec(152, SKY_H, "WW_REDDT", "F_SKY1", 198, "WW_MESA1")
    mesa3 = CellSpec(232, SKY_H, "WW_REDDT", "F_SKY1", 206, "WW_MESA1")
    # NW Iconic Red Mesa Butte (framed beautifully against the sky!)
    b.add_rect(-2304, 1536, -1472, 2368, mesa1)
    b.add_rect(-2176, 1664, -1600, 2240, mesa2)
    b.add_rect(-2048, 1792, -1728, 2112, mesa3)
    # Far-North Twin Sentinel Buttes framing the Redbone Outlaw Stockade!
    b.add_rect(-1088, 2176, -448, 2496, mesa1)
    b.add_rect( -960, 2240, -576, 2432, mesa2)
    b.add_rect(  448, 2048, 960, 2496, mesa1)
    b.add_rect(  576, 2176, 832, 2368, mesa2)
    # SW Desert Butte (balances the open western horizon without blocking West Trail!)
    b.add_rect(-2304, -1920, -1536, -1216, mesa1)
    b.add_rect(-2176, -1792, -1664, -1344, mesa2)

    # Redbone Outlaw Timber Stockade + Watchtower (North Canyon Plateau, +20 step!)
    # Solid timber log palisade wall (WW_TIMBR, height=112) encloses the bandit garrison so
    # outlaws guard their stockade instead of sniping straight down peaceful Dustwater Main Street!
    b.add_3d_floor(Floor3DSpec(20, 108, 120, "WW_PLANK", "WW_PLANK", "WW_TIMBR", light=196))
    stockade = CellSpec(20, SKY_H, "WW_DIRT1", "F_SKY1", 196, "WW_TIMBR")
    b.add_rect(-384, 1728, 384, 2240, stockade)
    palisade = CellSpec(112, SKY_H, "WW_ROOF1", "F_SKY1", 188, "WW_TIMBR")
    b.add_rect(-384, 1728,  384, 1760, palisade)    # Solid South Stockade Fort Wall (blocks town sightline!)
    b.add_rect(-384, 1760, -352, 1920, palisade)    # West Palisade (wide gateway at y=1920..2080!)
    b.add_rect(-384, 2080, -352, 2240, palisade)
    b.add_rect( 352, 1760,  384, 2240, palisade)    # East Palisade
    tower = CellSpec(20, SKY_H, "WW_DIRT1", "F_SKY1", 196, "WW_TIMBR", tag=20)
    b.add_rect(256, 1792, 352, 1888, tower)

    # ==========================================================================
    # BIOME 3: EAST & NE — BLACK HOLLOW MOUNTAIN, MINE & ELECTRIC-BLUE RIFT!
    # A REAL SOLID ROCK MOUNTAIN YOU SEE FROM TOWN AND WALK RIGHT INSIDE!!
    # ==========================================================================
    # 3D Floor Tag 16 = Mountain Rock Ceiling over Mine Tunnels (z=148..264, slate underside, mesa rock above!)
    # 3D Floor Tag 17 = High Vaulted Ceiling over Electric-Blue Occult Rift Chamber (z=224..288!)
    # 3D Floor Tag 18 = Subterranean Mine Drainage Tunnel linking Mine -> Weeping Cross Cemetery (z=132..224!)
    b.add_3d_floor(Floor3DSpec(16, 148, 264, "WW_SLATE", "WW_REDDT", "WW_MESA1", light=150))
    b.add_3d_floor(Floor3DSpec(17, 224, 288, "WW_SLATE", "WW_REDDT", "WW_MESA1", light=168, color=0x55BBFF))
    b.add_3d_floor(Floor3DSpec(18, 132, 224, "WW_SLATE", "WW_REDDT", "MFZZWO06", light=132))

    # Outer Black Hollow Mountain Rock Mass (raised solid granite/mesa rock to z=264 — OPEN SKY ABOVE 264!)
    mtn_rock = CellSpec(264, SKY_H, "WW_REDDT", "F_SKY1", 172, "WW_CAVE1")
    mtn_outer = CellSpec(184, SKY_H, "WW_REDDT", "F_SKY1", 184, "WW_MESA1")
    b.add_rect(1024,  256, 2496, 1792, mtn_outer)
    b.add_rect(1120,  352, 2400, 1696, mtn_rock)

    # Open Timbered Mine Entrance Mouth on West Mountain Face (y in [880..1120], walk right in!)
    mine_rail = CellSpec(0, SKY_H, "WW_RAIL", "F_SKY1", 142, "WW_CAVE1", tag=16)
    mine_cav  = CellSpec(0, SKY_H, "WW_SLATE", "F_SKY1", 134, "WW_CAVE1", tag=16)
    b.add_rect(1024, 896, 1664, 1104, mine_cav)     # Main West-East Mine Tunnel!
    b.add_rect(1024, 960, 1664, 1040, mine_rail)    # Steel Mine Track Center Strip!
    # North Ore-Vein Drift Gallery (Iron & Coal Deposits!)
    b.add_rect(1216, 1104, 1568, 1568, mine_cav)
    b.add_rect(1344, 1104, 1440, 1504, mine_rail)
    # South Prospector Camp & Silver Vein Gallery (Workbench, Bedroll, Mine Locker!)
    mine_camp = CellSpec(0, SKY_H, "WW_SLATE", "F_SKY1", 156, "WW_CAVE1", tag=16, color=0xFFDDAA)
    b.add_rect(1216, 448, 1568, 896, mine_camp)

    # ELECTRIC-BLUE OCCULT RIFT CAVERN (deep inside mountain: x=1664..2304, y=640..1360!)
    rift_fl = CellSpec(-8, SKY_H, "WW_RIFT", "F_SKY1", 172, "WW_CAVE1", tag=17, color=0x44AAFF, fade=0x0E2244, fog=22)
    b.add_rect(1664, 640, 2304, 1360, rift_fl)
    rift_altar = CellSpec(16, SKY_H, "WW_RIFT", "F_SKY1", 198, "MFZZWO06", tag=17, color=0x66CCFF)
    b.add_rect(1920, 896, 2112, 1104, rift_altar)
    # Electric-Blue Rift Energy Cascade along far back wall!
    b.add_edge("V", 2304, 896, 1104, wall="MFWFALL1")

    # SUBTERRANEAN MINE DRAINAGE TUNNEL (Dark Souls Seamless Shortcut: Mine -> Weeping Cross Cemetery!)
    # Runs South from Mine Prospector Gallery (x=1344..1488, y=448 -> -1344) then curves West into Cemetery!
    tun_wall = CellSpec(224, SKY_H, "WW_DIRT1", "F_SKY1", 164, "MFZZWO06")
    drain_tun = CellSpec(-4, SKY_H, "WW_MOSS", "F_SKY1", 128, "WW_CAVE1", tag=18, color=0xBBCCEE, fade=0x141C30, fog=24)
    # Natural rocky hill ridge housing the underground tunnel (sits east of Dustwater Forge!)
    b.add_rect(1184, -1472, 1568, 256, tun_wall)
    b.add_rect(1280, -1408, 1472, 448, drain_tun)   # Walk straight down from Mine to Cemetery!
    b.add_rect( 960, -1408, 1280, -1216, drain_tun) # Emerges directly into East Weeping Cross Cemetery!

    # ==========================================================================
    # BIOME 4: SOUTH (-1152..1024, -2368..-960) — WEEPING CROSS CEMETERY & GOTHIC CHURCH!
    # SEAMLESSLY VISIBLE RIGHT DOWN SOUTH MAIN STREET FROM DUSTWATER CROSSING!!
    # ==========================================================================
    b.add_3d_floor(Floor3DSpec(15, 176, 196, "WW_PLANK", "WW_ROOF1", "MFZZWO06", light=154))
    b.add_3d_floor(Floor3DSpec(19, 136, 152, "WW_SLATE", "WW_ROOF1", "MFZZWO06", light=146))

    # Moonlit Indigo-Misted Cemetery Grounds (WW_MOSS + subtle eerie indigo fog!)
    cem_turf = CellSpec(0, SKY_H, "WW_MOSS", "F_SKY1", 140, "MFZZWO06", color=0xB8C8EE, fade=0x161E34, fog=20)
    b.add_rect(-1024, -2304, 1024, -960, cem_turf)
    # Mossy Flagstone Path leading straight from Dustwater South Main Street to Gothic Church!
    cem_path = CellSpec(2, SKY_H, "WW_COBBL", "F_SKY1", 152, "MFZZWO06", color=0xC4D4F4, fade=0x161E34, fog=18)
    b.add_rect(-128, -2176, 128, -960, cem_path)
    b.add_rect(-896, -1376, 960, -1248, cem_path)   # Cross-path connecting West Mausoleum to East Mine Tunnel!

    # Freshly Dug Grave Soil Plots (WW_MUD!)
    mud = CellSpec(-4, SKY_H, "WW_MUD", "F_SKY1", 128, "MFZZWO06", color=0xAABCE4, fade=0x141C30, fog=22)
    b.add_rect(-768, -1216, -224, -1024, mud)
    b.add_rect( 224, -1216,  768, -1024, mud)
    b.add_rect(-768, -1728, -288, -1440, mud)
    b.add_rect( 288, -1728,  768, -1440, mud)

    # Authentic Wrought-Iron Spear-Tip Cemetery Fence (MFZZWOLF — transparent, see Church right over it!)
    b.add_edge("H", -960, -1024, -144, mid="MFZZWOLF", blocking=True)
    b.add_edge("H", -960,   144, 1024, mid="MFZZWOLF", blocking=True)
    b.add_edge("V", -1024, -2304, -960, mid="MFZZWOLF", blocking=True)
    b.add_edge("H", -2304, -1024, 1024, mid="MFZZWOLF", blocking=True)
    b.add_edge("V",  1024, -2304, -1408, mid="MFZZWOLF", blocking=True)
    b.add_edge("V",  1024, -1216,  -960, mid="MFZZWOLF", blocking=True)

    # Low Stone Gate Pillars flanking North Cemetery Entrance
    gpill = CellSpec(104, SKY_H, "WW_ROOF1", "F_SKY1", 160, "MFZZWO06")
    b.add_rect(-176, -992, -128, -944, gpill)
    b.add_rect( 128, -992,  176, -944, gpill)

    # Two Freestanding Stone Mausoleums (3D-Floor Roof Tag 19, solid 3-sided crypt walls!)
    maus_w = CellSpec(152, SKY_H, "WW_ROOF1", "F_SKY1", 148, "MFZZWO06")
    maus_in = CellSpec(8, SKY_H, "WW_COBBL", "F_SKY1", 150, "MFZZWO06", tag=19, color=0xFFDDAA)
    b.add_rect(-896, -1632, -640, -1440, maus_in)
    b.add_rect(-896, -1632, -864, -1440, maus_w)
    b.add_rect(-864, -1632, -640, -1600, maus_w)
    b.add_rect(-672, -1632, -640, -1440, maus_w)
    b.add_rect( 640, -1632,  896, -1440, maus_in)
    b.add_rect( 864, -1632,  896, -1440, maus_w)
    b.add_rect( 640, -1632,  864, -1600, maus_w)
    b.add_rect( 640, -1632,  672, -1440, maus_w)

    # FREESTANDING GOTHIC STONE CHURCH & BELL STEEPLE (visible all the way from Main Street!)
    ch_in = CellSpec(12, SKY_H, "WW_PLANK", "F_SKY1", 154, "MFZZWO06", tag=15, color=0xFFD8B0)
    b.add_rect(-320, -2176, 320, -1664, ch_in)
    ch_w = CellSpec(196, SKY_H, "WW_ROOF1", "F_SKY1", 156, "MFZZWO06")
    b.add_rect(-320, -2176, -288, -1664, ch_w)
    b.add_rect( 288, -2176,  320, -1664, ch_w)
    b.add_rect(-320, -1696,  -96, -1664, ch_w)
    b.add_rect(  96, -1696,  320, -1664, ch_w)
    b.add_rect(-320, -2176,  320, -2144, ch_w)
    # Gothic Church Twin Arched Stained-Glass Windows on Front Facade & Iconic Tall Bell Tower Steeple (z=280)!
    b.add_edge("H", -1664, -288, -96, wall="MFZZWO05")
    b.add_edge("H", -1664,   96, 288, wall="MFZZWO05")
    steeple = CellSpec(280, SKY_H, "WW_ROOF1", "F_SKY1", 172, "MFZZWO04")
    b.add_rect(-96, -2240, 96, -2144, steeple)
    # Church Altar Dais (+24)
    altar = CellSpec(24, SKY_H, "WW_COBBL", "F_SKY1", 180, "MFZZWO06", tag=15, color=0xFFAA88)
    b.add_rect(-128, -2112, 128, -1984, altar)

    # ==========================================================================
    # POPULATE THE ENTIRE SEAMLESS LIVING FRONTIER WORLD!
    # ==========================================================================
    # Player 1 Start on Dustwater Crossing Main Street looking straight NORTH down the open valley!
    b.add_thing(0, -140, 90, ED["PLAYER1"])

    # ---- DUSTWATER CROSSING HUB PROPS, NPCS & FURNISHED INTERIORS ----
    b.add_thing(124, 96, 225, ED["SIGNPOST"], arg0=0)
    b.add_thing(-136, -136, 0, ED["CAMPFIRE"])
    b.add_thing(-172, -104, 315, ED["NPC_JED"])
    for lx, ly in [(-176, 176), (176, 176), (-176, -176), (176, -176), (-176, 760), (176, 760), (-176, -760), (176, -760)]:
        b.add_thing(lx, ly, 0, ED["LANTERN"])

    # Sheriff Silas Vance & Office Interior
    b.add_thing(200, 464, 180, ED["NPC_SHERIFF"])
    b.add_thing(432, 560, 270, ED["STASH_CHEST"])
    b.add_thing(400, 340, 0, ED["MF_POKER1"])
    b.add_thing(272, 320, 0, ED["MF_BARREL"])

    # Ada Holloway's Open-Air Blacksmith Forge & Crafting Pavilion
    b.add_thing(340, -340, 135, ED["NPC_ADA"])
    b.add_thing(416, -448, 180, ED["WORKBENCH"])
    b.add_thing(504, -448, 180, ED["ANVIL"])
    b.add_thing(352, -528, 90, ED["STASH_CHEST"])
    b.add_thing(552, -448, 0, ED["CAMPFIRE"])
    b.add_thing(448, -552, 0, ED["BEDROLL"])
    b.add_thing(304, -304, 0, ED["LANTERN"])
    b.add_thing(576, -320, 0, ED["MF_BARREL"])

    # Roy's Saloon Furnished Interior + Doc Harlan Reed
    b.add_thing(-472, 480, 0, ED["NPC_DOC"])
    b.add_thing(-432, 368, 0, ED["MF_POKER2"])
    b.add_thing(-432, 592, 0, ED["MF_POKER1"])
    b.add_thing(-544, 368, 0, ED["MF_POKER1"])
    b.add_thing(-544, 592, 0, ED["MF_POKER2"])
    b.add_thing(-624, 320, 0, ED["MF_BARREL"])
    b.add_thing(-624, 640, 0, ED["MF_BARREL"])
    b.add_thing(-472, 480, 0, ED["LANTERN"])
    b.add_thing(-268, 340, 0, ED["MF_BARREL"])

    # General Store & Preacher Caleb
    b.add_thing(-200, -360, 0, ED["NPC_PREACHER"])
    b.add_thing(-480, -464, 0, ED["LOOT_SUPPLY"])
    b.add_thing(-560, -368, 0, ED["MF_FLOUR"])
    b.add_thing(-560, -560, 0, ED["MF_BARREL"])

    # Town Outskirts: Covered Wagons, Horses, Telegraph Poles & Frontier Life!
    b.add_thing(-480, 64, 0, ED["MF_WAGON"])
    b.add_thing(440, -820, 90, ED["MF_HORSE_BAY"])
    b.add_thing(600, -840, 120, ED["MF_HORSE_PINTO"])
    b.add_thing(820, -820, 180, ED["MF_WAGON"])
    b.add_thing(360, -760, 45, ED["MF_DOG"])
    for tx, ty in [(-1800, -200), (-1100, -200), (-420, -200), (420, 200), (880, 200), (-200, 1080), (200, 1480)]:
        b.add_thing(tx, ty, 0, ED["MF_TELEGRAPH"])

    # West Frontier Trailhead Signpost (-> MF01 Sunrise) & East Trailhead Signpost (-> MF04 Rio Lobo)
    b.add_thing(-2320, 120, 0, ED["SIGNPOST"], arg0=3)
    b.add_thing( 2320, -420, 180, ED["SIGNPOST"], arg0=4)
    b.add_thing(-1600, 220, 0, ED["MF_WAGON"])
    b.add_thing(-1920, -260, 0, ED["MF_CACTUS_TALL"])
    b.add_thing(-1400, -320, 0, ED["MF_CACTUS_FLW"])
    b.add_thing( 1900, -360, 0, ED["MF_CACTUS_TALL"])

    # ---- REDBONE CANYON & PINE RIDGE: 24 REAL STANDING CHOPPABLE TREES (VISIBLE FROM TOWN!) ----
    for tx, ty, sp in [
        # Foreground treeline clearly visible straight north from Dustwater Crossing Main Street!
        (-340, 1020, "TREE_PINE"), (-480, 1120, "TREE_OAK"), (-280, 1220, "TREE_PINE"),
        (-620, 1060, "TREE_JUNIPER"), (-780, 1240, "TREE_PINE"), (-960, 1140, "TREE_OAK"),
        (-1120, 1340, "TREE_PINE"), (-860, 1540, "TREE_OAK"), (-640, 1620, "TREE_PINE"),
        (-360, 1520, "TREE_JUNIPER"), (-1080, 1740, "TREE_DEAD"), (-1200, 1040, "TREE_PINE"),
        # East pine ridge bordering the trail to Black Hollow Mountain!
        (320, 1280, "TREE_PINE"), (460, 1380, "TREE_OAK"), (640, 1300, "TREE_PINE"),
        (760, 1480, "TREE_JUNIPER"), (560, 1660, "TREE_PINE"), (360, 1600, "TREE_OAK"),
        # NW & Town-outskirt trees adding lush natural silhouettes on the horizon!
        (-1360, 680, "TREE_OAK"), (-1580, 880, "TREE_PINE"), (-1760, 1120, "TREE_JUNIPER"),
        (-960, 620, "TREE_PINE"), (-880, -480, "TREE_JUNIPER"), (820, 560, "TREE_OAK"),
    ]:
        b.add_thing(tx, ty, 0, ED[sp])

    # Canyon Flora, Cacti, Boulders, Skulls, Herbs & Outlaw Stockade Garrison!
    b.add_thing(-176, 1000, 0, ED["SIGNPOST"], arg0=5)
    for x, y, k in [
        (-220, 1120, "BUSH1"), (220, 1140, "SHRUB"), (-440, 1380, "WILDFLOWER"),
        (340, 1160, "HERB_BUSH"), (-1260, 1460, "MF_CACTUS_TALL"), (-1400, 1020, "MF_CACTUS1"),
        (680, 1120, "MF_CACTUS_FLW"), (-680, 1380, "BOULDER_RED"), (620, 1180, "ROCK_SPIRE"),
        (-400, 1680, "FALLENLOG"), (420, 1460, "OLDSTUMP"), (-220, 1560, "MF_SKULL"),
        (240, 1560, "BONEPILE"), (940, 880, "MINECART"), (940, 1120, "LANTERN"), (1060, 896, "LANTERN"),
    ]:
        b.add_thing(x, y, 0, ED[k])

    # Surface Iron & Coal Veins near Black Hollow Mountain approach
    for x, y, k in [(880, 780, "VEIN_IRON"), (940, 720, "VEIN_COAL"), (880, 1220, "VEIN_IRON")]:
        b.add_thing(x, y, 0, ED[k])

    # Redbone Outlaw Stockade Garrison & Bounty Boss Redbone Jack (deep inside stockade / north ridges!)
    b.add_thing(0, 1920, 270, ED["CAMPFIRE"])
    b.add_thing(-220, 2060, 315, ED["MF_WAGON"])
    b.add_thing(220, 2060, 225, ED["LOOT_SUPPLY"])
    b.add_thing(-140, 1780, 0, ED["MF_TNT"])
    b.add_thing(140, 1780, 0, ED["MF_TNT"])
    b.add_thing(0, 2080, 90, ED["REDBONE_BOSS"], ambush=True)
    b.add_thing(-140, 1920, 90, ED["MF_OUTLAW"], ambush=True)
    b.add_thing(140, 1920, 90, ED["MF_DEPUTY"], ambush=True)
    b.add_thing(-220, 1980, 90, ED["MF_DESPERADO"], ambush=True)
    b.add_thing(-1120, 1680, 90, ED["DESERT_GHOUL"], ambush=True)
    b.add_thing(620, 1820, 90, ED["MF_OUTLAW"], ambush=True)
    b.add_thing(-780, 1780, 90, ED["HELL_HOUND"], ambush=True)

    # ---- BLACK HOLLOW MINE & ELECTRIC-BLUE OCCULT RIFT (SEAMLESS INSIDE EAST MOUNTAIN!) ----
    b.add_thing(1060, 1080, 270, ED["SIGNPOST"], arg0=6)
    for x, y, k in [
        (1140, 916, "LANTERN"), (1380, 1084, "LANTERN"), (1600, 916, "LANTERN"),
        (1380, 1440, "LANTERN"), (1380, 560, "LANTERN"), (1376, -128, "LANTERN"),
        (1376, -640, "LANTERN"), (1376, -1240, "LANTERN"),
        (1240, 1000, "MINECART"), (1392, 1320, "MINECART"), (1560, 1000, "MINECART"),
        (1280, 916, "MF_TNT"), (1520, 1084, "MF_TNT"),
        (1320, 620, "CAMPFIRE"), (1460, 520, "WORKBENCH"), (1280, 520, "MINE_LOCKER"),
        (1480, 660, "BEDROLL"), (1780, 1220, "ROCK_SPIRE"), (2200, 740, "ROCK_SPIRE"),
        (2200, 1220, "ROCK_SPIRE"), (1780, 740, "NECROROCK1"), (1980, 1200, "BONEPILE"),
    ]:
        b.add_thing(x, y, 0, ED[k])

    # 12 Rich Pickaxe-Minable Iron, Silver & Coal Veins inside Black Hollow Mine!
    for x, y, k in [
        (1180, 1084, "VEIN_IRON"), (1320, 916, "VEIN_COAL"),
        (1260, 1260, "VEIN_IRON"), (1260, 1480, "VEIN_IRON"), (1520, 1480, "VEIN_COAL"), (1520, 1260, "VEIN_SILVER"),
        (1260, 780, "VEIN_COAL"), (1520, 760, "VEIN_SILVER"), (1520, 580, "VEIN_SILVER"), (1380, 480, "VEIN_IRON"),
        (1780, 1280, "VEIN_SILVER"), (1780, 720, "VEIN_SILVER"),
    ]:
        b.add_thing(x, y, 0, ED[k])

    # Subterranean Horrors & Black Hollow Rift Guardian Boss!
    b.add_thing(1380, 1400, 270, ED["DEATH_INCARN"], ambush=True)
    b.add_thing(1480, 1360, 270, ED["CULTIST"], ambush=True)
    b.add_thing(1480, 700, 90, ED["GRAVE_SHADE"], ambush=True)
    b.add_thing(1620, 1000, 180, ED["MF_DEMON"], ambush=True)
    b.add_thing(1840, 1140, 180, ED["DEATH_INCARN"], ambush=True)
    b.add_thing(1840, 860, 180, ED["CULTIST"], ambush=True)
    b.add_thing(2016, 1000, 180, ED["RIFT_GUARDIAN"], ambush=True)
    b.add_thing(2160, 1000, 180, ED["GRAVE_SHADE"], ambush=True)

    # ---- WEEPING CROSS CEMETERY & GOTHIC CHURCH (SEAMLESS SOUTH OF MAIN STREET!) ----
    b.add_thing(180, -1040, 180, ED["SIGNPOST"], arg0=7)
    for gx, gy, gk in [
        (-640, -1120, "GRAVESTONE1"), (-512, -1120, "GRAVESTONE2"), (-384, -1120, "GRAVESTONE3"),
        (-280, -1120, "GRAVESTONE1"), ( 280, -1120, "GRAVESTONE2"), ( 384, -1120, "GRAVESTONE3"),
        ( 512, -1120, "GRAVESTONE1"), ( 640, -1120, "GRAVESTONE2"),
        (-640, -1580, "GRAVESTONE3"), (-480, -1580, "GRAVESTONE1"), (-352, -1580, "GRAVESTONE2"),
        ( 352, -1580, "GRAVESTONE1"), ( 480, -1580, "GRAVESTONE3"), ( 640, -1580, "GRAVESTONE2"),
    ]:
        b.add_thing(gx, gy, 90, ED[gk])

    for tx, ty, tk in [
        (-860, -1080, "TREE_DEAD"), (860, -1080, "TREE_DEAD"), (-860, -1920, "TREE_DEAD"), (860, -1920, "TREE_DEAD"),
        (-480, -1960, "TREE_DEAD"), (480, -1960, "TREE_DEAD"),
        (-160, -1060, "LANTERN"), (160, -1060, "LANTERN"), (-160, -1480, "LANTERN"), (160, -1480, "LANTERN"),
        (-200, -1840, "LANTERN"), (200, -1840, "LANTERN"),
        (-760, -1536, "CRYPT_REL"), (760, -1536, "CRYPT_REL"),
        (-480, -1460, "HERB_BUSH"), (480, -1460, "HERB_BUSH"),
        (-200, -1380, "BONEPILE"), (200, -1380, "MF_SKULL"),
        (-360, -1820, "NECROROCK1"), (360, -1820, "NECROROCK1"),
        (0, -1780, "MF_SHRINE"),
    ]:
        b.add_thing(tx, ty, 0, ED[tk])

    # Weeping Cross Occult Horrors & Cursed Preacher Boss inside Gothic Church & Rear Crypts!
    b.add_thing(-520, -1720, 270, ED["DESERT_GHOUL"], ambush=True)
    b.add_thing( 520, -1720, 270, ED["DESERT_GHOUL"], ambush=True)
    b.add_thing(-420, -1840, 270, ED["SHADOW_STALK"], ambush=True)
    b.add_thing(-540, -1960, 270, ED["GRAVE_SHADE"], ambush=True)
    b.add_thing( 540, -1960, 270, ED["UNDEAD_HUNTER"], ambush=True)
    b.add_thing(-200, -1920, 270, ED["GRAVE_SHADE"], ambush=True)
    b.add_thing( 200, -1920, 270, ED["CULTIST"], ambush=True)
    b.add_thing(   0, -2064, 270, ED["CURSED_PREACHER"], ambush=True)

    return b.build_udmf()


# ============================================================================
# WW02 / WW03 / WW04 — Upgraded Sky-Horizon Standalone Compatibility Maps
# (Using real WW_MESA1/WW_CAVE1 + 360° sky horizon skirts — zero MFROCK1 boxes!)
# ============================================================================
def build_ww02_compat() -> str:
    red = CellSpec(0, SKY_H, "WW_REDDT", "F_SKY1", 196, "WW_MESA1")
    b = SeamlessUDMFBuilder(-1280, -1280, 1280, 1280, red)
    horiz = CellSpec(0, 0, "WW_REDDT", "F_SKY1", 196, "WW_MESA1", horizon=True)
    b.add_rect(-1280, -1280, 1280, -1152, horiz); b.add_rect(-1280, 1152, 1280, 1280, horiz)
    b.add_rect(-1280, -1152, -1152, 1152, horiz); b.add_rect(1152, -1152, 1280, 1152, horiz)
    glade = CellSpec(16, SKY_H, "WW_GRASS", "F_SKY1", 188, "WW_MESA1")
    b.add_rect(-896, -896, -192, 640, glade); b.add_rect(192, -896, 896, 640, glade)
    trail = CellSpec(0, SKY_H, "WW_DIRT1", "F_SKY1", 204, "WW_MESA1")
    b.add_rect(-144, -1152, 144, 1152, trail)
    mesa = CellSpec(144, SKY_H, "WW_REDDT", "F_SKY1", 196, "WW_MESA1")
    b.add_rect(-1088, 704, -512, 1088, mesa); b.add_rect(512, 704, 1088, 1088, mesa)
    b.add_thing(0, -900, 90, ED["PLAYER1"])
    for tx, ty, sp in [(-280, -780, "TREE_PINE"), (-400, -680, "TREE_OAK"), (260, -780, "TREE_OAK"), (380, -640, "TREE_PINE")]:
        b.add_thing(tx, ty, 0, ED[sp])
    b.add_thing(0, 540, 270, ED["REDBONE_BOSS"])
    return b.build_udmf()


def build_ww03_compat() -> str:
    rock = CellSpec(256, SKY_H, "WW_REDDT", "F_SKY1", 150, "WW_CAVE1")
    b = SeamlessUDMFBuilder(-1024, -768, 1024, 768, rock)
    b.add_3d_floor(Floor3DSpec(16, 148, 256, "WW_SLATE", "WW_REDDT", "WW_CAVE1", light=138))
    b.add_3d_floor(Floor3DSpec(17, 224, 256, "WW_SLATE", "WW_REDDT", "WW_CAVE1", light=168, color=0x44AAFF))
    cav = CellSpec(0, SKY_H, "WW_SLATE", "F_SKY1", 136, "WW_CAVE1", tag=16)
    rail = CellSpec(0, SKY_H, "WW_RAIL", "F_SKY1", 144, "WW_CAVE1", tag=16)
    b.add_rect(-896, -160, 384, 160, cav); b.add_rect(-896, -48, 384, 48, rail)
    rift = CellSpec(-8, SKY_H, "WW_RIFT", "F_SKY1", 174, "WW_CAVE1", tag=17, color=0x44AAFF, fade=0x0E2244, fog=22)
    b.add_rect(384, -384, 896, 384, rift)
    b.add_thing(-800, 0, 0, ED["PLAYER1"])
    b.add_thing(-560, 116, 0, ED["VEIN_IRON"]); b.add_thing(-420, -116, 0, ED["VEIN_COAL"])
    b.add_thing(640, 0, 180, ED["RIFT_GUARDIAN"])
    return b.build_udmf()


def build_ww04_compat() -> str:
    turf = CellSpec(0, SKY_H, "WW_MOSS", "F_SKY1", 142, "MFZZWO06", color=0xB8C8EE, fade=0x161E34, fog=20)
    b = SeamlessUDMFBuilder(-1152, -1152, 1152, 1152, turf)
    horiz = CellSpec(0, 0, "WW_MOSS", "F_SKY1", 140, "MFZZWO06", horizon=True)
    b.add_rect(-1152, -1152, 1152, -1024, horiz); b.add_rect(-1152, 1024, 1152, 1152, horiz)
    b.add_rect(-1152, -1024, -1024, 1024, horiz); b.add_rect(1024, -1024, 1152, 1024, horiz)
    path = CellSpec(2, SKY_H, "WW_COBBL", "F_SKY1", 150, "MFZZWO06", color=0xC4D4F4)
    b.add_rect(-112, -1024, 112, 1024, path)
    b.add_thing(0, 880, 270, ED["PLAYER1"])
    b.add_thing(0, -640, 90, ED["CURSED_PREACHER"])
    return b.build_udmf()


def main():
    write_udmf_wad("WW01", build_ww01_seamless_world(), OUT_DIR / "WW01.wad")
    write_udmf_wad("WW02", build_ww02_compat(), OUT_DIR / "WW02.wad")
    write_udmf_wad("WW03", build_ww03_compat(), OUT_DIR / "WW03.wad")
    write_udmf_wad("WW04", build_ww04_compat(), OUT_DIR / "WW04.wad")


if __name__ == "__main__":
    main()
