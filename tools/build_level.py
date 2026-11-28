#!/usr/bin/env python3
"""
Deterministic, geometrically verified Doom 1 WAD level builder for:
  E1M1: PHOBOS OUTPOST (Classic DOOM One-Level Playable Demo)

Architecture:
  - Exact planar polygon-sector representation with automatic T-junction vertex
    splitting, exact shared-edge pairing into two-sided linedefs, and strict
    topological / texture / headroom / thing-clearance / progression validation.
  - Compiles standard Vanilla-compatible Doom BSP nodes, segs, subsectors,
    blockmap, and zero-filled reject table via `zdbsp -R -w`.
  - Exports a crisp top-down 2D architectural blueprint PNG for visual QA.
"""
import math
import os
import struct
import subprocess
import sys
from collections import defaultdict, deque
from dataclasses import dataclass, field
from typing import Optional

from PIL import Image, ImageDraw

FREEDOOM_WAD = "/usr/share/games/doom/freedoom1.wad"

# Linedef flags
ML_BLOCKING      = 0x0001
ML_BLOCKMONSTERS = 0x0002
ML_TWOSIDED      = 0x0004
ML_DONTPEGTOP    = 0x0008
ML_DONTPEGBOTTOM = 0x0010
ML_SECRET        = 0x0020
ML_SOUNDBLOCK    = 0x0040
ML_DONTDRAW      = 0x0080

# Thing flags
TF_EASY   = 0x0001
TF_MEDIUM = 0x0002
TF_HARD   = 0x0004
TF_ALL    = TF_EASY | TF_MEDIUM | TF_HARD
TF_AMBUSH = 0x0008

# DoomEdNums (verified against Chocolate Doom src/doom/info.c)
TH_PLAYER1     = 1
TH_BLUE_KEY    = 5
TH_YELLOW_KEY  = 6
TH_RED_KEY     = 13
TH_TELE_DEST   = 14
TH_BACKPACK    = 8
TH_SHOTGUY     = 9
TH_CELL_PACK   = 17
TH_TECH_COL    = 48
TH_SPECTRE     = 58
TH_SHOTGUN     = 2001
TH_CHAINGUN    = 2002
TH_ROCKET_LNCH = 2003
TH_PLASMA      = 2004
TH_CHAINSAW    = 2005
TH_BFG9000     = 2006
TH_CLIP        = 2007
TH_SHELLS      = 2008
TH_ROCKET      = 2010
TH_STIMPACK    = 2011
TH_MEDIKIT     = 2012
TH_SOULSPHERE  = 2013
TH_HEALTH_BON  = 2014
TH_ARMOR_BON   = 2015
TH_GREEN_ARMOR = 2018
TH_BLUE_ARMOR  = 2019
TH_RADSUIT     = 2025
TH_COMP_MAP    = 2026
TH_LAMP        = 2028
TH_BARREL      = 2035
TH_ROCKET_BOX  = 2046
TH_CELL        = 2047
TH_AMMO_BOX    = 2048
TH_SHELL_BOX   = 2049
TH_IMP         = 3001
TH_DEMON       = 3002
TH_BARON       = 3003
TH_ZOMBIEMAN   = 3004
TH_CACODEMON   = 3005
TH_LOST_SOUL   = 3006

# Monster/Thing collision radii for automated placement checks
THING_RADIUS = {
    TH_PLAYER1: 16, TH_ZOMBIEMAN: 20, TH_SHOTGUY: 20, TH_IMP: 20,
    TH_DEMON: 30, TH_SPECTRE: 30, TH_CACODEMON: 31, TH_BARON: 24,
    TH_LOST_SOUL: 16, TH_BARREL: 10, TH_LAMP: 16, TH_TECH_COL: 16,
}


def load_wad_assets(wad_path: str):
    """Read valid wall texture names and flat names from IWAD."""
    with open(wad_path, "rb") as f:
        data = f.read()
    _, numlumps, dirofs = struct.unpack_from("<4sII", data, 0)
    lumps = {}
    lump_list = []
    for i in range(numlumps):
        pos, sz, raw_name = struct.unpack_from("<II8s", data, dirofs + i * 16)
        name = raw_name.rstrip(b"\x00").decode("ascii", errors="replace")
        lumps[name] = (pos, sz)
        lump_list.append((name, pos, sz))

    textures = set()
    for tname in ("TEXTURE1", "TEXTURE2"):
        if tname not in lumps:
            continue
        pos, _ = lumps[tname]
        numtex, = struct.unpack_from("<I", data, pos)
        offsets = struct.unpack_from(f"<{numtex}I", data, pos + 4)
        for off in offsets:
            nm, = struct.unpack_from("<8s", data, pos + off)
            textures.add(nm.rstrip(b"\x00").decode("ascii"))

    flats = set()
    in_f = False
    for name, _, sz in lump_list:
        if name in ("F_START", "FF_START"):
            in_f = True
            continue
        if name in ("F_END", "FF_END"):
            in_f = False
            continue
        if in_f and sz == 4096:
            flats.add(name)
    flats.add("F_SKY1")
    return textures, flats


def poly_signed_area(pts):
    """Positive for CCW, negative for CW in standard Cartesian (+X right, +Y up)."""
    s = 0
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        s += x1 * y2 - x2 * y1
    return s / 2.0


def ensure_cw(pts):
    return list(pts) if poly_signed_area(pts) < 0 else list(reversed(pts))


def ensure_ccw(pts):
    return list(pts) if poly_signed_area(pts) > 0 else list(reversed(pts))


def rect_cw(x1, y1, x2, y2):
    assert x1 < x2 and y1 < y2, f"Bad rect ({x1},{y1},{x2},{y2})"
    return [(x1, y1), (x1, y2), (x2, y2), (x2, y1)]


def rect_ccw(x1, y1, x2, y2):
    assert x1 < x2 and y1 < y2, f"Bad rect ({x1},{y1},{x2},{y2})"
    return [(x1, y1), (x2, y1), (x2, y2), (x1, y2)]


def chamfer_rect_cw(x1, y1, x2, y2, c):
    """Octagonal chamfered rectangle (CW) — classic Romero techbase silhouette."""
    assert x1 + 2 * c < x2 and y1 + 2 * c < y2
    return [
        (x1 + c, y1), (x1, y1 + c),
        (x1, y2 - c), (x1 + c, y2),
        (x2 - c, y2), (x2, y2 - c),
        (x2, y1 + c), (x2 - c, y1),
    ]


def point_in_poly(x, y, poly):
    """Ray-casting point-in-polygon test (strict interior or boundary)."""
    inside = False
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        if ((y1 > y) != (y2 > y)) and (x < (x2 - x1) * (y - y1) / (y2 - y1) + x1):
            inside = not inside
    return inside


def point_on_seg_strict(p, a, b):
    """Return True if integer point p lies strictly between endpoints a and b."""
    px, py = p
    ax, ay = a
    bx, by = b
    if p == a or p == b:
        return False
    # Cross product == 0
    if (bx - ax) * (py - ay) != (by - ay) * (px - ax):
        return False
    return (min(ax, bx) <= px <= max(ax, bx)) and (min(ay, by) <= py <= max(ay, by))


def dist_point_to_seg(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    l2 = dx * dx + dy * dy
    if l2 == 0:
        return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / l2))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


@dataclass
class SectorDef:
    name: str
    outer: list  # CW list of (x, y)
    holes: list = field(default_factory=list)  # list of CCW (x, y) lists
    floor: int = 0
    ceil: int = 128
    ftex: str = "FLOOR4_8"
    ctex: str = "CEIL3_5"
    light: int = 160
    special: int = 0
    tag: int = 0
    wall_tex: str = "STARTAN3"
    upper_tex: str = "STARTAN3"
    lower_tex: str = "STEP4"

    def contains_point(self, x, y):
        if not point_in_poly(x, y, self.outer):
            return False
        for h in self.holes:
            if point_in_poly(x, y, h):
                return False
        return True


@dataclass
class EdgeRule:
    """Optional override applied to all compiled linedefs lying along segment (p1, p2)."""
    p1: tuple
    p2: tuple
    special: Optional[int] = None
    tag: Optional[int] = None
    flags_add: int = 0
    front_toward: Optional[tuple] = None  # point on the desired FRONT side
    front_mid: Optional[str] = None
    front_upper: Optional[str] = None
    front_lower: Optional[str] = None
    back_mid: Optional[str] = None
    back_upper: Optional[str] = None
    back_lower: Optional[str] = None
    front_xoff: Optional[int] = None
    front_yoff: Optional[int] = None
    back_xoff: Optional[int] = None
    back_yoff: Optional[int] = None


@dataclass
class ThingDef:
    x: int
    y: int
    angle: int
    type_id: int
    flags: int = TF_ALL
    label: str = ""


class DoomMapBuilder:
    def __init__(self, valid_textures: set, valid_flats: set):
        self.valid_textures = valid_textures
        self.valid_flats = valid_flats
        self.sectors: list[SectorDef] = []
        self.sector_by_name: dict[str, int] = {}
        self.edge_rules: list[EdgeRule] = []
        self.things: list[ThingDef] = []

    def add_sector(
        self,
        name: str,
        outer: list,
        holes: Optional[list] = None,
        floor: int = 0,
        ceil: int = 128,
        ftex: str = "FLOOR4_8",
        ctex: str = "CEIL3_5",
        light: int = 160,
        special: int = 0,
        tag: int = 0,
        wall_tex: str = "STARTAN3",
        upper_tex: Optional[str] = None,
        lower_tex: Optional[str] = None,
    ) -> int:
        assert name not in self.sector_by_name, f"Duplicate sector name: {name}"
        outer_cw = ensure_cw([(int(x), int(y)) for x, y in outer])
        holes_ccw = [ensure_ccw([(int(x), int(y)) for x, y in h]) for h in (holes or [])]
        sd = SectorDef(
            name=name,
            outer=outer_cw,
            holes=holes_ccw,
            floor=int(floor),
            ceil=int(ceil),
            ftex=ftex,
            ctex=ctex,
            light=int(light),
            special=int(special),
            tag=int(tag),
            wall_tex=wall_tex,
            upper_tex=upper_tex if upper_tex is not None else wall_tex,
            lower_tex=lower_tex if lower_tex is not None else "STEP4",
        )
        idx = len(self.sectors)
        self.sectors.append(sd)
        self.sector_by_name[name] = idx
        return idx

    def add_edge_rule(self, rule: EdgeRule):
        self.edge_rules.append(rule)

    def add_thing(self, x: int, y: int, angle: int, type_id: int, flags: int = TF_ALL, label: str = ""):
        self.things.append(ThingDef(int(x), int(y), int(angle), int(type_id), int(flags), label))

    def add_door(
        self,
        name: str,
        x1: int, y1: int, x2: int, y2: int,
        orientation: str,  # "NS" (walk North/South through door) or "EW" (walk East/West)
        floor: int,
        door_tex: str = "BIGDOOR2",
        track_tex: str = "DOORTRAK",
        special: int = 1,
        tag: int = 0,
        light: int = 144,
        ftex: str = "FLOOR4_8",
        ctex: str = "FLAT20",
        secret: bool = False,
        jamb_tex: Optional[str] = None,
    ):
        """
        Creates a closed door sector (ceil == floor) with properly oriented
        front-facing trigger faces and lower-unpegged DOORTRAK side jambs.
        """
        self.add_sector(
            name=name,
            outer=rect_cw(x1, y1, x2, y2),
            floor=floor,
            ceil=floor,  # CLOSED at level start!
            ftex=ftex,
            ctex=ctex,
            light=light,
            special=0,
            tag=tag,
            wall_tex=track_tex,
            upper_tex=door_tex,
            lower_tex=track_tex,
        )
        cx, cy = (x1 + x2) // 2, (y1 + y2) // 2
        extra_flags = ML_SECRET if secret else 0
        if orientation == "NS":
            # South & North faces are the door faces; West & East walls are DOORTRAK
            self.add_edge_rule(EdgeRule(
                (x1, y1), (x2, y1),
                special=special if tag == 0 else 0,
                tag=0,
                flags_add=extra_flags,
                front_toward=(cx, y1 - 32),
                front_upper=door_tex,
                back_upper=door_tex,
            ))
            self.add_edge_rule(EdgeRule(
                (x1, y2), (x2, y2),
                special=special if tag == 0 else 0,
                tag=0,
                flags_add=extra_flags,
                front_toward=(cx, y2 + 32),
                front_upper=door_tex,
                back_upper=door_tex,
            ))
            for sx in (x1, x2):
                self.add_edge_rule(EdgeRule(
                    (sx, y1), (sx, y2),
                    flags_add=ML_DONTPEGBOTTOM,
                    front_mid=jamb_tex or track_tex,
                ))
        elif orientation == "EW":
            # West & East faces are the door faces; South & North walls are DOORTRAK
            self.add_edge_rule(EdgeRule(
                (x1, y1), (x1, y2),
                special=special if tag == 0 else 0,
                tag=0,
                flags_add=extra_flags,
                front_toward=(x1 - 32, cy),
                front_upper=door_tex,
                back_upper=door_tex,
            ))
            self.add_edge_rule(EdgeRule(
                (x2, y1), (x2, y2),
                special=special if tag == 0 else 0,
                tag=0,
                flags_add=extra_flags,
                front_toward=(x2 + 32, cy),
                front_upper=door_tex,
                back_upper=door_tex,
            ))
            for sy in (y1, y2):
                self.add_edge_rule(EdgeRule(
                    (x1, sy), (x2, sy),
                    flags_add=ML_DONTPEGBOTTOM,
                    front_mid=jamb_tex or track_tex,
                ))
        else:
            raise ValueError(orientation)

    def _edge_matches_rule(self, a, b, rule: EdgeRule):
        """Return True if segment (a,b) is collinear with and contained within (rule.p1, rule.p2)."""
        r1, r2 = rule.p1, rule.p2
        for p in (a, b):
            if p != r1 and p != r2 and not point_on_seg_strict(p, r1, r2):
                return False
        return True

    def compile(self):
        """
        Subdivide all edges at all shared vertices, merge shared opposite edges
        into two-sided linedefs, apply edge rules, validate everything, and
        return (vertices, linedefs, sidedefs, sectors, things).
        """
        # 1. Gather all unique vertices across all sector boundaries (plus EdgeRule endpoints so trims auto-split!)
        all_verts = set()
        raw_edges = []  # list of (sector_idx, u, v)
        for sidx, sec in enumerate(self.sectors):
            for loop in [sec.outer] + sec.holes:
                n = len(loop)
                for i in range(n):
                    u = loop[i]
                    v = loop[(i + 1) % n]
                    assert u != v, f"Zero-length edge in sector {sec.name}"
                    all_verts.add(u)
                    all_verts.add(v)
                    raw_edges.append((sidx, u, v))
        for r in self.edge_rules:
            all_verts.add(r.p1)
            all_verts.add(r.p2)

        # 2. Split every raw edge at any vertex lying strictly inside it (eliminates T-junctions)
        split_edges = []  # (sidx, u, v)
        all_verts_list = list(all_verts)
        for sidx, u, v in raw_edges:
            midpts = [p for p in all_verts_list if point_on_seg_strict(p, u, v)]
            if not midpts:
                split_edges.append((sidx, u, v))
            else:
                ux, uy = u
                midpts.sort(key=lambda p: (p[0] - ux) ** 2 + (p[1] - uy) ** 2)
                chain = [u] + midpts + [v]
                for i in range(len(chain) - 1):
                    split_edges.append((sidx, chain[i], chain[i + 1]))

        # 3. Verify no duplicate same-direction edges (would mean overlapping sectors!)
        dir_map = {}
        for sidx, u, v in split_edges:
            if (u, v) in dir_map:
                s1 = self.sectors[dir_map[(u, v)]].name
                s2 = self.sectors[sidx].name
                raise RuntimeError(f"Overlapping directed edge {u}->{v} shared by {s1} and {s2}!")
            dir_map[(u, v)] = sidx

        # 4. Pair opposite directed edges into two-sided linedefs; unpaired become one-sided
        visited = set()
        vertex_list = []
        vertex_index = {}

        def get_vid(pt):
            if pt not in vertex_index:
                vertex_index[pt] = len(vertex_list)
                vertex_list.append(pt)
            return vertex_index[pt]

        sidedefs = []
        linedefs = []

        # Track which EdgeRules actually matched at least 1 linedef (catches typo/missing-vertex bugs!)
        rule_hits = [0] * len(self.edge_rules)

        for (u, v), f_sec_idx in dir_map.items():
            if (u, v) in visited:
                continue
            visited.add((u, v))
            b_sec_idx = dir_map.get((v, u))
            if b_sec_idx is not None:
                visited.add((v, u))

            # Collect matching edge rules
            matched_rules = []
            for ridx, r in enumerate(self.edge_rules):
                if self._edge_matches_rule(u, v, r):
                    matched_rules.append(r)
                    rule_hits[ridx] += 1

            # Determine orientation (flip if a rule specifies front_toward)
            front_toward = None
            for r in matched_rules:
                if r.front_toward is not None:
                    front_toward = r.front_toward

            if front_toward is not None and b_sec_idx is not None:
                # Right side of (u->v) has normal (dy, -dx). Dot with (front_toward - u).
                dx, dy = v[0] - u[0], v[1] - u[1]
                rx, ry = dy, -dx
                tx, ty = front_toward[0] - u[0], front_toward[1] - u[1]
                if rx * tx + ry * ty < 0:
                    # Flip direction and swap front/back sectors!
                    u, v = v, u
                    f_sec_idx, b_sec_idx = b_sec_idx, f_sec_idx

            f_sec = self.sectors[f_sec_idx]
            b_sec = self.sectors[b_sec_idx] if b_sec_idx is not None else None

            flags = 0
            special = 0
            tag = 0

            if b_sec is None:
                # One-sided solid wall
                flags = ML_BLOCKING
                f_upper = "-"
                f_lower = "-"
                f_mid = f_sec.wall_tex
                b_upper = b_lower = b_mid = "-"
            else:
                # Two-sided portal
                flags = ML_TWOSIDED
                f_mid = "-"
                b_mid = "-"
                both_sky = (f_sec.ctex == "F_SKY1" and b_sec.ctex == "F_SKY1")
                # Upper textures: needed on side with higher ceiling (unless both sky!)
                if not both_sky and f_sec.ceil > b_sec.ceil:
                    f_upper = b_sec.upper_tex if b_sec.ceil == b_sec.floor else f_sec.upper_tex
                else:
                    f_upper = "-"
                if not both_sky and b_sec.ceil > f_sec.ceil:
                    b_upper = f_sec.upper_tex if f_sec.ceil == f_sec.floor else b_sec.upper_tex
                else:
                    b_upper = "-"
                # Lower textures: needed on side with lower floor
                if f_sec.floor < b_sec.floor:
                    f_lower = b_sec.lower_tex
                else:
                    f_lower = "-"
                if b_sec.floor < f_sec.floor:
                    b_lower = f_sec.lower_tex
                else:
                    b_lower = "-"

            f_xoff = f_yoff = b_xoff = b_yoff = 0

            for r in matched_rules:
                if r.special is not None:
                    special = r.special
                if r.tag is not None:
                    tag = r.tag
                flags |= r.flags_add
                if r.front_mid is not None:
                    f_mid = r.front_mid
                if r.front_upper is not None:
                    f_upper = r.front_upper
                if r.front_lower is not None:
                    f_lower = r.front_lower
                if r.back_mid is not None:
                    b_mid = r.back_mid
                if r.back_upper is not None:
                    b_upper = r.back_upper
                if r.back_lower is not None:
                    b_lower = r.back_lower
                if r.front_xoff is not None:
                    f_xoff = r.front_xoff
                if r.front_yoff is not None:
                    f_yoff = r.front_yoff
                if r.back_xoff is not None:
                    b_xoff = r.back_xoff
                if r.back_yoff is not None:
                    b_yoff = r.back_yoff

            # Create sidedefs
            f_side_idx = len(sidedefs)
            sidedefs.append((f_xoff, f_yoff, f_upper, f_lower, f_mid, f_sec_idx))
            if b_sec is not None:
                b_side_idx = len(sidedefs)
                sidedefs.append((b_xoff, b_yoff, b_upper, b_lower, b_mid, b_sec_idx))
            else:
                b_side_idx = 0xFFFF

            v1 = get_vid(u)
            v2 = get_vid(v)
            linedefs.append((v1, v2, flags, special, tag, f_side_idx, b_side_idx))

        # Verify every EdgeRule actually matched at least 1 linedef!
        for ridx, hits in enumerate(rule_hits):
            if hits == 0:
                r = self.edge_rules[ridx]
                raise RuntimeError(f"EdgeRule #{ridx} ({r.p1}->{r.p2}) matched ZERO linedefs!")

        # 5. Validate everything strictly!
        self._validate(vertex_list, linedefs, sidedefs)
        return vertex_list, linedefs, sidedefs, self.sectors, self.things

    def _validate(self, verts, linedefs, sidedefs):
        errors = []
        # Check all textures & flats exist in IWAD
        for sec in self.sectors:
            if sec.ftex not in self.valid_flats:
                errors.append(f"Invalid floor flat '{sec.ftex}' in sector {sec.name}")
            if sec.ctex not in self.valid_flats:
                errors.append(f"Invalid ceil flat '{sec.ctex}' in sector {sec.name}")
            if sec.ceil < sec.floor:
                errors.append(f"Sector {sec.name} ceil ({sec.ceil}) < floor ({sec.floor})")

        for idx, (xo, yo, up, lo, mid, sidx) in enumerate(sidedefs):
            for t in (up, lo, mid):
                if t != "-" and t not in self.valid_textures:
                    errors.append(f"Invalid wall texture '{t}' on sidedef {idx} (sector {self.sectors[sidx].name})")

        # Check one-sided lines have mid textures & no missing upper/lower on portals
        one_sided_segs = []
        sector_tags = {s.tag for s in self.sectors if s.tag > 0}
        tele_dest_tags = set()

        for v1, v2, flags, spec, tag, fs, bs in linedefs:
            fside = sidedefs[fs]
            if bs == 0xFFFF:
                if fside[4] == "-":
                    errors.append(f"Missing mid texture on 1-sided line {verts[v1]}->{verts[v2]}")
                one_sided_segs.append((verts[v1], verts[v2]))
            else:
                bside = sidedefs[bs]
                fsec = self.sectors[fside[5]]
                bsec = self.sectors[bside[5]]
                both_sky = (fsec.ctex == "F_SKY1" and bsec.ctex == "F_SKY1")
                if not both_sky and fsec.ceil > bsec.ceil and fside[2] == "-":
                    errors.append(f"Missing front upper tex between {fsec.name} and {bsec.name}")
                if not both_sky and bsec.ceil > fsec.ceil and bside[2] == "-":
                    errors.append(f"Missing back upper tex between {fsec.name} and {bsec.name}")
                if fsec.floor < bsec.floor and fside[3] == "-":
                    errors.append(f"Missing front lower tex between {fsec.name} and {bsec.name}")
                if bsec.floor < fsec.floor and bside[3] == "-":
                    errors.append(f"Missing back lower tex between {fsec.name} and {bsec.name}")
            if tag > 0 and tag not in sector_tags:
                errors.append(f"Linedef special {spec} references non-existent sector tag {tag}")

        # Validate every thing is inside exactly ONE sector & clear of 1-sided walls
        for t in self.things:
            containing = [s for s in self.sectors if s.contains_point(t.x, t.y)]
            if len(containing) != 1:
                errors.append(
                    f"Thing type={t.type_id} ({t.label}) at ({t.x},{t.y}) is in {len(containing)} sectors: "
                    f"{[s.name for s in containing]}"
                )
                continue
            sec = containing[0]
            if t.type_id == TH_TELE_DEST and sec.tag > 0:
                tele_dest_tags.add(sec.tag)
            headroom = sec.ceil - sec.floor
            min_h = 64 if t.type_id == TH_BARON else 56
            if headroom < min_h:
                errors.append(f"Thing {t.type_id} ({t.label}) in {sec.name} has insufficient headroom {headroom} < {min_h}")
            rad = THING_RADIUS.get(t.type_id, 14)
            for a, b in one_sided_segs:
                d = dist_point_to_seg(t.x, t.y, a[0], a[1], b[0], b[1])
                if d < rad:
                    errors.append(
                        f"Thing {t.type_id} ({t.label}) at ({t.x},{t.y}) too close to wall {a}->{b}: d={d:.1f} < r={rad}"
                    )

        # Verify every teleporter linedef (special 97) has a Teleport Destination (14) in its tagged sector
        for _, _, _, spec, tag, _, _ in linedefs:
            if spec == 97 and tag not in tele_dest_tags:
                errors.append(f"Teleporter tag {tag} missing Teleport Destination (type 14) in tagged sector!")

        # Check pairwise sector overlap by sampling sector centroids + inset points
        for i, s in enumerate(self.sectors):
            cx = sum(p[0] for p in s.outer) / len(s.outer)
            cy = sum(p[1] for p in s.outer) / len(s.outer)
            if s.contains_point(cx, cy):
                for j, other in enumerate(self.sectors):
                    if i != j and other.contains_point(cx, cy):
                        errors.append(f"Sector overlap detected between '{s.name}' and '{other.name}' at ({cx:.1f},{cy:.1f})")

        # Connectivity BFS verification across walkable portals & progression
        adj = defaultdict(list)
        for v1, v2, flags, spec, tag, fs, bs in linedefs:
            if bs == 0xFFFF:
                continue
            if flags & ML_BLOCKING:
                continue
            s1 = sidedefs[fs][5]
            s2 = sidedefs[bs][5]
            sec1, sec2 = self.sectors[s1], self.sectors[s2]
            # Can walk from s1->s2 if step <= 24 or s2 is a lift (tag 10) or door (ceil == floor)
            def traversable(a, b):
                is_door = (b.ceil == b.floor) or (a.ceil == a.floor)
                is_lift = (b.tag == 10) or (a.tag == 10)
                if is_door or is_lift:
                    return True
                if b.floor - a.floor > 24:
                    return False
                if min(a.ceil, b.ceil) - max(a.floor, b.floor) < 56:
                    return False
                return True

            if traversable(sec1, sec2):
                adj[s1].append(s2)
            if traversable(sec2, sec1):
                adj[s2].append(s1)
            # Teleporter edge
            if spec == 97:
                for dst_idx, ds in enumerate(self.sectors):
                    if ds.tag == tag:
                        adj[s1].append(dst_idx)

        p1 = [t for t in self.things if t.type_id == TH_PLAYER1]
        assert len(p1) == 1, "Must have exactly 1 Player 1 Start"
        start_sec = [i for i, s in enumerate(self.sectors) if s.contains_point(p1[0].x, p1[0].y)][0]
        seen = {start_sec}
        q = deque([start_sec])
        while q:
            cur = q.popleft()
            for nxt in adj[cur]:
                if nxt not in seen:
                    seen.add(nxt)
                    q.append(nxt)

        exit_sec = self.sector_by_name.get("exit_chamber")
        if exit_sec is None or exit_sec not in seen:
            errors.append("CRITICAL: Exit chamber is NOT reachable from Player 1 Start!")

        # Check all key sectors & secret sectors are reachable
        for must_reach in ("blue_dais", "courtyard_bunker", "upper_balcony", "west_armory_altar", "secret1_chainsaw", "secret2_slime_cave", "secret3_bfg", "exit_chamber"):
            si = self.sector_by_name.get(must_reach)
            if si is None or si not in seen:
                errors.append(f"CRITICAL: Required area '{must_reach}' is NOT reachable from Player 1 Start!")

        if errors:
            print("LEVEL VALIDATION FAILED:")
            for e in errors:
                print("  ERROR:", e)
            raise RuntimeError(f"{len(errors)} validation errors found!")

        print(f"VALIDATION PASSED! {len(self.sectors)} sectors, {len(linedefs)} linedefs, "
              f"{len(sidedefs)} sidedefs, {len(verts)} vertices, {len(self.things)} things.")
        print(f"  Reachable sectors from Start: {len(seen)}/{len(self.sectors)} (Exit, Keys, Secrets ALL verified reachable!)")


def build_phobos_outpost(valid_textures: set, valid_flats: set) -> DoomMapBuilder:
    m = DoomMapBuilder(valid_textures, valid_flats)

    # =========================================================================
    # ZONE 1: HANGAR ENTRY BAY (Y = -256 .. 192, X = -256 .. 256)
    # Iconic Doom 1 opening room: blue carpet centerpiece, tech consoles,
    # sky-lit outdoor observation windows, steps up to Central Concourse Hub.
    # =========================================================================
    # Outer Hangar floor = -16, ceil = 128
    # Central carpet strip: X = -64..64, Y = -192..128 (floor -16, FLAT14)
    # West & East raised tech ledges: X=-256..-160 and X=160..256 (floor 0, FLOOR7_1)
    # West & East sky courtyards (decorative scenery outside windows!): X=-384..-288, X=288..384

    # Split Hangar cleanly into non-overlapping sectors:
    # 1a. Center Blue Carpet Strip
    m.add_sector(
        "hangar_carpet",
        rect_cw(-64, -192, 64, 128),
        floor=-16, ceil=128,
        ftex="FLAT14", ctex="CEIL5_2", light=176,
        wall_tex="STARTAN3", upper_tex="STARTAN3", lower_tex="STEP1",
    )
    # 1b. South Start Alcove (behind carpet)
    m.add_sector(
        "hangar_south",
        rect_cw(-160, -256, 160, -192),
        floor=-16, ceil=112,
        ftex="FLOOR7_1", ctex="CEIL3_5", light=144,
        wall_tex="STARTAN3", upper_tex="STARTAN3", lower_tex="STEP1",
    )
    # 1c. West Main Hangar Walkway
    m.add_sector(
        "hangar_west_floor",
        rect_cw(-160, -192, -64, 128),
        floor=-16, ceil=128,
        ftex="FLOOR4_8", ctex="CEIL3_5", light=152,
        wall_tex="STARTAN3", upper_tex="STARTAN3", lower_tex="STEP4",
    )
    # 1d. East Main Hangar Walkway
    m.add_sector(
        "hangar_east_floor",
        rect_cw(64, -192, 160, 128),
        floor=-16, ceil=128,
        ftex="FLOOR4_8", ctex="CEIL3_5", light=152,
        wall_tex="STARTAN3", upper_tex="STARTAN3", lower_tex="STEP4",
    )
    # 1e. West Tech Console Ledge (floor 0 — step height 16 <= 24, holds Shotgun & Armor bonuses!)
    m.add_sector(
        "hangar_west_ledge",
        rect_cw(-256, -160, -160, 96),
        floor=0, ceil=120,
        ftex="FLOOR7_1", ctex="TLITE6_4", light=192,
        wall_tex="COMPUTE1", upper_tex="STARTAN3", lower_tex="STEP4",
    )
    # 1f. East Tech Console Ledge (floor 0 — holds Health bonuses & Stimpack)
    m.add_sector(
        "hangar_east_ledge",
        rect_cw(160, -160, 256, 96),
        floor=0, ceil=120,
        ftex="FLOOR7_1", ctex="TLITE6_4", light=192,
        wall_tex="COMPSTA1", upper_tex="STARTAN3", lower_tex="STEP4",
    )
    # 1g. West & East Outdoor Sky Windows (impassable sill looking out at Phobos SKY1 canyon!)
    m.add_sector(
        "hangar_west_win",
        rect_cw(-288, -96, -256, 32),
        floor=32, ceil=104,
        ftex="FLOOR7_1", ctex="CEIL5_2", light=192,
        wall_tex="SUPPORT2", upper_tex="STARTAN3", lower_tex="STARTAN3",
    )
    m.add_sector(
        "hangar_west_sky",
        rect_cw(-416, -160, -288, 96),
        floor=-32, ceil=224,
        ftex="NUKAGE1", ctex="F_SKY1", light=208,
        wall_tex="BROWN1", upper_tex="BROWN1", lower_tex="BROWN1",
    )
    m.add_edge_rule(EdgeRule((-256, -96), (-256, 32), flags_add=ML_BLOCKING))

    m.add_sector(
        "hangar_east_win",
        rect_cw(256, -96, 288, 32),
        floor=32, ceil=104,
        ftex="FLOOR7_1", ctex="CEIL5_2", light=192,
        wall_tex="SUPPORT2", upper_tex="STARTAN3", lower_tex="STARTAN3",
    )
    m.add_sector(
        "hangar_east_sky",
        rect_cw(288, -160, 416, 96),
        floor=-32, ceil=224,
        ftex="NUKAGE1", ctex="F_SKY1", light=208,
        wall_tex="BROWN1", upper_tex="BROWN1", lower_tex="BROWN1",
    )
    m.add_edge_rule(EdgeRule((256, -96), (256, 32), flags_add=ML_BLOCKING))

    # 1h. Two smooth steps up from Hangar (-16) to Central Concourse Hub (0)
    m.add_sector(
        "hangar_step1",
        rect_cw(-128, 128, 128, 160),
        floor=-8, ceil=136,
        ftex="STEP1", ctex="CEIL3_5", light=160,
        wall_tex="STARGR1", upper_tex="STARTAN3", lower_tex="STEP4",
    )
    m.add_sector(
        "hangar_step2",
        rect_cw(-128, 160, 128, 192),
        floor=0, ceil=144,
        ftex="STEP1", ctex="CEIL3_5", light=168,
        wall_tex="STARGR1", upper_tex="STARTAN3", lower_tex="STEP4",
    )

    # =========================================================================
    # ZONE 2: CENTRAL CONCOURSE HUB (X = -320 .. 384, Y = 192 .. 544)
    # Interconnected hub with 2 industrial support pillars, central ceiling
    # skylight strip, North windows overlooking Nukage Courtyard, Blue Door (N),
    # Yellow Door (W), and wide entry into Computer Command Room (E).
    # =========================================================================
    hub_pillars = [
        rect_ccw(-224, 304, -160, 368),  # West Pillar
        rect_ccw(192, 304, 256, 368),    # East Pillar
    ]
    # Split Hub cleanly around a bright center lighting strip (X=-96..96, Y=256..480)
    # Actually even cleaner: keep Hub as a single polygon with 2 pillar holes,
    # plus recessed alcoves for the North Blue Door trim & East/West frames!
    m.add_sector(
        "central_hub",
        rect_cw(-320, 192, 384, 544),
        holes=hub_pillars,
        floor=0, ceil=144,
        ftex="FLOOR4_8", ctex="CEIL3_5", light=152,
        wall_tex="STARTAN3", upper_tex="STARTAN3", lower_tex="STEP4",
    )
    # Give pillars metallic SUPPORT2 texture!
    for px1, py1, px2, py2 in [(-224, 304, -160, 368), (192, 304, 256, 368)]:
        m.add_edge_rule(EdgeRule((px1, py1), (px2, py1), front_mid="SUPPORT2"))
        m.add_edge_rule(EdgeRule((px2, py1), (px2, py2), front_mid="SUPPORT2"))
        m.add_edge_rule(EdgeRule((px2, py2), (px1, py2), front_mid="SUPPORT2"))
        m.add_edge_rule(EdgeRule((px1, py2), (px1, py1), front_mid="SUPPORT2"))

    # North Observation Windows looking into the sunlit Nukage Courtyard!
    for idx, (wx1, wx2) in enumerate([(-256, -128), (128, 256)]):
        m.add_sector(
            f"hub_north_win_{idx}",
            rect_cw(wx1, 544, wx2, 576),
            floor=32, ceil=112,
            ftex="FLOOR7_1", ctex="CEIL5_2", light=192,
            wall_tex="SUPPORT2", upper_tex="STARGR1", lower_tex="STARGR1",
        )
        m.add_edge_rule(EdgeRule((wx1, 544), (wx2, 544), flags_add=ML_BLOCKING))

    # Blue Keycard Door (North of Hub -> Nukage Courtyard)
    # With DOORBLU2 16-wide side trim strips at X=-80..-64 and X=64..80!
    m.add_edge_rule(EdgeRule((-80, 544), (-64, 544), front_mid="DOORBLU2"))
    m.add_edge_rule(EdgeRule((64, 544), (80, 544), front_mid="DOORBLU2"))
    m.add_door(
        "door_blue",
        -64, 544, 64, 576,
        orientation="NS", floor=0,
        door_tex="BIGDOOR4", track_tex="DOORTRAK",
        special=26, tag=0, light=168,
    )

    # =========================================================================
    # ZONE 3: YELLOW BONUS SUPPLY VAULT (West of Hub, X = -640 .. -352)
    # Unlocked with Yellow Keycard (found on Upper Control Balcony).
    # =========================================================================
    m.add_edge_rule(EdgeRule((-320, 288), (-320, 304), front_mid="DOORYEL2"))
    m.add_edge_rule(EdgeRule((-320, 432), (-320, 448), front_mid="DOORYEL2"))
    m.add_door(
        "door_yellow",
        -352, 304, -320, 432,
        orientation="EW", floor=0,
        door_tex="BIGDOOR2", track_tex="DOORTRAK",
        special=27, tag=0, light=168,
    )
    m.add_sector(
        "yellow_vault",
        rect_cw(-640, 224, -352, 496),
        floor=0, ceil=128,
        ftex="FLAT18", ctex="CEIL5_1", light=176,
        wall_tex="SILVER2", upper_tex="SILVER2", lower_tex="STEP4",
    )

    # =========================================================================
    # ZONE 4: COMPUTER COMMAND ROOM (East of Hub, X = 384 .. 960, Y = 128 .. 448)
    # Atmospheric UAC computer lab with central mainframe pillar, raised
    # Chaingun dais, flickering light strip, and Secret #1 (Chainsaw Locker).
    # =========================================================================
    # Portal vestibule from Hub to Comp Room (creates crisp wall framing & step ceiling)
    m.add_sector(
        "hub_to_comp_arch",
        rect_cw(384, 256, 416, 384),
        floor=0, ceil=128,
        ftex="FLOOR5_2", ctex="CEIL5_2", light=160,
        wall_tex="SUPPORT2", upper_tex="STARTAN3", lower_tex="STEP4",
    )
    # Computer Room split into:
    # - Main room (X=416..960, Y=128..448) with cutout for raised Chaingun Dais & Mainframe Pillar!
    #   Wait: let's place Chaingun Dais at X=800..928, Y=224..352 (floor +16, light 208)
    #   and Computer Mainframe Pillar at X=544..640, Y=240..336 (hole!)
    m.add_sector(
        "comp_room",
        rect_cw(416, 128, 960, 448),
        holes=[
            rect_ccw(544, 240, 640, 336),  # Mainframe computer pillar
            rect_ccw(800, 224, 928, 352),  # Raised Chaingun dais cutout
        ],
        floor=0, ceil=136,
        ftex="FLOOR4_8", ctex="CEIL3_5", light=144,
        wall_tex="COMPTALL", upper_tex="COMPTALL", lower_tex="STEP4",
    )
    # Texture central computer pillar with COMPSTA1/COMPSTA2/COMPUTE1!
    m.add_edge_rule(EdgeRule((544, 240), (640, 240), front_mid="COMPSTA1"))
    m.add_edge_rule(EdgeRule((640, 240), (640, 336), front_mid="COMPSTA2"))
    m.add_edge_rule(EdgeRule((640, 336), (544, 336), front_mid="COMPUTE1"))
    m.add_edge_rule(EdgeRule((544, 336), (544, 240), front_mid="COMPSTA2"))
    # East wall highlight with COMPUTE3
    m.add_edge_rule(EdgeRule((960, 128), (960, 448), front_mid="COMPUTE3"))

    # Raised Chaingun Command Dais (flickering fluorescent panel overhead!)
    m.add_sector(
        "comp_dais",
        rect_cw(800, 224, 928, 352),
        floor=16, ceil=128,
        ftex="FLAT23", ctex="TLITE6_5", light=208, special=17,
        wall_tex="COMPBLUE", upper_tex="COMPBLUE", lower_tex="STEP6",
    )

    # SECRET #1: Hidden Computer Wall Door -> Chainsaw & Backpack Locker!
    m.add_door(
        "secret1_door",
        640, 96, 704, 128,
        orientation="NS", floor=0,
        door_tex="TEKWALL4", track_tex="DOORTRAK",
        special=1, tag=0, light=112, secret=True,
    )
    m.add_sector(
        "secret1_chainsaw",
        rect_cw(576, -64, 768, 96),
        floor=0, ceil=112,
        ftex="FLOOR5_1", ctex="CEIL5_1", light=128, special=9,  # SECRET!
        wall_tex="TEKWALL4", upper_tex="TEKWALL4", lower_tex="STEP4",
    )

    # =========================================================================
    # ZONE 5: DARK MAINTENANCE CORRIDOR (X = 640 .. 832, Y = 480 .. 704)
    # Standard tech door -> dark atmospheric passage with blinking strobe
    # strips & Spectre ambush leading to Blue Key Substation.
    # =========================================================================
    m.add_door(
        "door_comp_to_dark",
        672, 448, 800, 480,
        orientation="NS", floor=0,
        door_tex="BIGDOOR2", track_tex="DOORTRAK",
        special=1, tag=0, light=128,
    )
    m.add_sector(
        "dark_corr_1",
        rect_cw(640, 480, 832, 544),
        floor=0, ceil=112,
        ftex="FLOOR5_2", ctex="CEIL5_2", light=96,
        wall_tex="STARGR1", upper_tex="STARGR1", lower_tex="STEP4",
    )
    # Blinking strobe light strip! (Special 2 = Strobe Fast, contrasting light 208)
    m.add_sector(
        "dark_corr_strobe",
        rect_cw(640, 544, 832, 576),
        floor=0, ceil=112,
        ftex="FLAT18", ctex="TLITE6_4", light=208, special=2,
        wall_tex="LITE5", upper_tex="LITE5", lower_tex="STEP4",
    )
    m.add_sector(
        "dark_corr_2",
        rect_cw(640, 576, 832, 704),
        floor=0, ceil=112,
        ftex="FLOOR5_2", ctex="CEIL5_2", light=96,
        wall_tex="STARGR1", upper_tex="STARGR1", lower_tex="STEP4",
    )

    # =========================================================================
    # ZONE 6: BLUE KEYCARD SUBSTATION & MONSTER AMBUSH (X = 512..960, Y = 704..1088)
    # Dark industrial chamber with bright blue-lit central Blue Key dais.
    # Stepping onto dais triggers tag 11 (W1 Door Open Stay) opening West & East
    # hidden monster closets filled with Imps & a Pinky Demon!
    # =========================================================================
    m.add_sector(
        "blue_substation",
        rect_cw(576, 704, 896, 1088),
        holes=[rect_ccw(672, 832, 800, 960)],  # Blue key dais cutout
        floor=0, ceil=144,
        ftex="FLOOR5_1", ctex="CEIL5_2", light=112,
        wall_tex="BROWNGRN", upper_tex="BROWNGRN", lower_tex="STEP4",
    )
    m.add_sector(
        "blue_dais",
        rect_cw(672, 832, 800, 960),
        floor=16, ceil=136,
        ftex="FLAT14", ctex="TLITE6_6", light=224,
        wall_tex="LITEBLU4", upper_tex="LITEBLU4", lower_tex="STEP6",
    )
    # All 4 sides of Blue Key dais trigger W1 Door Open Stay (action 2, tag 11)!
    for p1, p2, toward in [
        ((672, 832), (800, 832), (736, 780)),
        ((800, 832), (800, 960), (850, 896)),
        ((800, 960), (672, 960), (736, 1010)),
        ((672, 960), (672, 832), (620, 896)),
    ]:
        m.add_edge_rule(EdgeRule(p1, p2, special=2, tag=11, front_toward=toward))

    # West Ambush Monster Closet (hidden behind tag 11 door facade matching BROWNGRN!)
    m.add_door(
        "ambush_west_door",
        560, 800, 576, 992,
        orientation="EW", floor=0,
        door_tex="BROWNGRN", track_tex="BROWNGRN",
        special=0, tag=11, light=112, secret=True,
    )
    m.add_sector(
        "ambush_west_closet",
        rect_cw(464, 800, 560, 992),
        floor=0, ceil=128,
        ftex="FLOOR5_1", ctex="CEIL5_2", light=128,
        wall_tex="BROWNGRN", upper_tex="BROWNGRN", lower_tex="STEP4",
    )
    # East Ambush Monster Closet (hidden behind tag 11 door facade!)
    m.add_door(
        "ambush_east_door",
        896, 800, 912, 992,
        orientation="EW", floor=0,
        door_tex="BROWNGRN", track_tex="BROWNGRN",
        special=0, tag=11, light=112, secret=True,
    )
    m.add_sector(
        "ambush_east_closet",
        rect_cw(912, 800, 1008, 992),
        floor=0, ceil=128,
        ftex="FLOOR5_1", ctex="CEIL5_2", light=128,
        wall_tex="BROWNGRN", upper_tex="BROWNGRN", lower_tex="STEP4",
    )

    # =========================================================================
    # ZONE 7: CENTRAL NUKAGE REACTOR COURTYARD (X = -320..384, Y = 576..1088)
    # Open sky (F_SKY1) arena! Radioactive nukage moat (floor -24, -5% dmg)
    # crossed by concrete walkways & central Rocket Launcher bunker island (+16),
    # with escape steps out of the slime, Secret #2 Slime Teleporter -> High
    # Plasma/Soulsphere Overlook Ledge (+64), and Mechanical Lift to Upper Balcony!
    # =========================================================================
    # Let's tile the Courtyard cleanly into exact non-overlapping rectangles so
    # EVERY boundary is crisp, Vanilla-visplane-friendly, and 100% bug-free!
    #
    # Layout inside X=[-320..384], Y=[576..1088]:
    #   Y=576..672:
    #     - X=-320..-192: Nukage SW corner (floor -24)
    #     - X=-192..256:  South Entry Landing (floor 0, safe concrete + Rad Suit!)
    #     - X=256..384:   SE HIGH OVERLOOK LEDGE (floor +64, tag 31 -> Plasma + Soulsphere!)
    #   Y=672..736:
    #     - X=-320..-128: Nukage West (floor -24)
    #     - X=-128..-64:  South Escape Step from slime (floor -12, STEP1)
    #     - X=-64..64:    South Bridge Walkway (floor 0)
    #     - X=64..256:    Nukage SE (floor -24)
    #     - X=256..384:   SE HIGH OVERLOOK LEDGE continues (Y=576..704) + Nukage (Y=704..736)
    #   Y=736..928:
    #     - X=-320..-96:  Nukage West-Mid (floor -24 — leads to Secret #2 west alcove!)
    #     - X=-96..128:   CENTRAL REACTOR BUNKER (floor +16 — Rocket Launcher!)
    #     - X=128..384:   Nukage East-Mid (floor -24)
    #   Y=928..992:
    #     - X=-320..64:   Nukage NW (floor -24)
    #     - X=64..128:    North Bridge Connector (floor 0 — connects Bunker to Lift Landing!)
    #     - X=128..192:   North Escape Step from slime (floor -12, STEP1)
    #     - X=192..384:   Nukage NE (floor -24)
    #   Y=992..1088:
    #     - X=-320..64:   Nukage North-West (floor -24)
    #     - X=64..352:    North Lift Landing (floor 0 — fronts PLAT1 Lift at X=192..320!)
    #     - X=352..384:   Nukage Far-NE strip (floor -24)

    # Wait: let's make sure the walkway from Central Bunker (floor +16) to North Lift Landing (floor 0)
    # has a generous width (128 wide: X=64..192, Y=928..992) and step diff is 16 <= 24!
    # And let's simplify the Nukage moat into just a FEW clean non-overlapping polygons (using holes
    # for the Bunker & Landings!) so visplane count stays SUPER low and clean!
    # Look how clean using 1 single Nukage Courtyard sector with holes for islands is:
    # Actually the walkways touch the outer perimeter walls (South Y=576, North Y=1088, SE X=384),
    # so let's split Nukage cleanly into 2 big contiguous polygons (West Nukage & East Nukage)!
    # Check it:
    # Central spine runs continuously from South (Y=576) to North (Y=1088):
    #   - South Landing:    X=-192..256, Y=576..672  (floor 0)
    #   - South Bridge:     X=-64..64,   Y=672..736  (floor 0)
    #   - Central Bunker:   X=-96..128,  Y=736..928  (floor +16)
    #   - North Bridge:     X=0..128,    Y=928..992  (floor 0)
    #   - North Lift Pad:   X=0..384,    Y=992..1088 (floor 0)
    #   - SE Overlook Ledge:X=256..384,  Y=576..704  (floor +64, tag 31!)
    #   - West Escape Step: X=-128..-64, Y=672..736  (floor -12)
    #   - East Escape Step: X=128..192,  Y=928..992  (floor -12)
    # Now look at the exact remaining spaces for West Nukage and East Nukage:
    #   WEST NUKAGE polygon (exact CCW/CW outline around left of spine):
    #     (-320, 576) -> (-320, 1088) -> (0, 1088) -> (0, 928) -> (-96, 928)
    #     -> (-96, 736) -> (-128, 736) -> (-128, 672) -> (-192, 672) -> (-192, 576)
    #   EAST NUKAGE polygon (exact outline around right of spine):
    #     (64, 672) -> (64, 736) -> (128, 736) -> (128, 928) -> (192, 928)
    #     -> (192, 992) -> (384, 992) -> (384, 704) -> (256, 704) -> (256, 672)
    # OH!! CHECK THAT GEOMETRY!!
    # Every single vertex aligns TO THE PIXEL! Only TWO Nukage sectors total! ZERO overlaps, ZERO cracks,
    # ultra-low Vanilla Doom visplane count, AND awesome asymmetric classic Doom silhouette!!

    m.add_sector(
        "courtyard_south_landing",
        rect_cw(-192, 576, 256, 672),
        floor=0, ceil=256,
        ftex="FLOOR7_1", ctex="F_SKY1", light=208,
        wall_tex="BROWN1", upper_tex="BROWN1", lower_tex="NUKE24",
    )
    m.add_sector(
        "courtyard_south_bridge",
        rect_cw(-64, 672, 64, 736),
        floor=0, ceil=256,
        ftex="FLOOR4_8", ctex="F_SKY1", light=208,
        wall_tex="BROWN1", upper_tex="BROWN1", lower_tex="NUKE24",
    )
    m.add_sector(
        "courtyard_west_step",
        rect_cw(-128, 672, -64, 736),
        floor=-12, ceil=256,
        ftex="STEP1", ctex="F_SKY1", light=192,
        wall_tex="BROWN1", upper_tex="BROWN1", lower_tex="STEP4",
    )
    m.add_sector(
        "courtyard_bunker",
        rect_cw(-96, 736, 128, 928),
        floor=16, ceil=256,
        ftex="FLAT23", ctex="F_SKY1", light=224,
        wall_tex="STARGR1", upper_tex="STARGR1", lower_tex="STEP6",
    )
    m.add_sector(
        "courtyard_north_bridge",
        rect_cw(0, 928, 128, 992),
        floor=0, ceil=256,
        ftex="FLOOR4_8", ctex="F_SKY1", light=208,
        wall_tex="BROWN1", upper_tex="BROWN1", lower_tex="NUKE24",
    )
    m.add_sector(
        "courtyard_east_step",
        rect_cw(128, 928, 192, 992),
        floor=-12, ceil=256,
        ftex="STEP1", ctex="F_SKY1", light=192,
        wall_tex="BROWN1", upper_tex="BROWN1", lower_tex="STEP4",
    )
    m.add_sector(
        "courtyard_north_landing",
        rect_cw(0, 992, 384, 1088),
        floor=0, ceil=256,
        ftex="FLOOR7_1", ctex="F_SKY1", light=208,
        wall_tex="BROWN1", upper_tex="BROWN1", lower_tex="NUKE24",
    )
    # SE High Overlook Ledge (Secret #2 Teleporter Destination — tag 31!)
    m.add_sector(
        "courtyard_secret_ledge",
        rect_cw(256, 576, 384, 704),
        floor=64, ceil=256,
        ftex="GATE3", ctex="F_SKY1", light=224, tag=31,
        wall_tex="STARGR1", upper_tex="STARGR1", lower_tex="SUPPORT2",
    )
    # West Nukage Slime Pool (-5% damage)
    m.add_sector(
        "courtyard_nukage_west",
        [
            (-320, 576), (-320, 1088), (0, 1088), (0, 928), (-96, 928),
            (-96, 736), (-128, 736), (-128, 672), (-192, 672), (-192, 576),
        ],
        floor=-24, ceil=256,
        ftex="NUKAGE1", ctex="F_SKY1", light=192, special=7,
        wall_tex="BROWN1", upper_tex="BROWN1", lower_tex="NUKE24",
    )
    # East Nukage Slime Pool (-5% damage)
    m.add_sector(
        "courtyard_nukage_east",
        [
            (64, 672), (64, 736), (128, 736), (128, 928), (192, 928),
            (192, 992), (384, 992), (384, 704), (256, 704), (256, 672),
        ],
        floor=-24, ceil=256,
        ftex="NUKAGE1", ctex="F_SKY1", light=192, special=7,
        wall_tex="BROWN1", upper_tex="BROWN1", lower_tex="NUKE24",
    )

    # SECRET #2: West Nukage Slime Cave -> GATE3 Teleporter (tag 31) to Plasma/Soulsphere Ledge!
    m.add_sector(
        "secret2_slime_cave",
        rect_cw(-576, 736, -320, 928),
        holes=[rect_ccw(-528, 784, -432, 880)],  # Teleporter pad cutout
        floor=-24, ceil=112,
        ftex="NUKAGE1", ctex="CEIL5_2", light=128, special=9,  # SECRET!
        wall_tex="SLADWALL", upper_tex="SLADWALL", lower_tex="SLADWALL",
    )
    m.add_sector(
        "secret2_telepad",
        rect_cw(-528, 784, -432, 880),
        floor=-16, ceil=112,
        ftex="GATE3", ctex="TLITE6_6", light=224,
        wall_tex="SLADWALL", upper_tex="SLADWALL", lower_tex="STEP4",
    )
    # All 4 sides of Secret #2 telepad warp to tag 31 (High Overlook Ledge!)
    for p1, p2, toward in [
        ((-528, 784), (-432, 784), (-480, 740)),
        ((-432, 784), (-432, 880), (-380, 832)),
        ((-432, 880), (-528, 880), (-480, 920)),
        ((-528, 880), (-528, 784), (-560, 832)),
    ]:
        m.add_edge_rule(EdgeRule(p1, p2, special=97, tag=31, front_toward=toward))

    # =========================================================================
    # ZONE 8: MECHANICAL LIFT & UPPER CONTROL BALCONY
    # Lift (X=192..320, Y=1088..1152, tag 10): connects Courtyard (0) to Balcony (+96).
    # Overlook Parapet (X=-256..128, Y=1088..1152): panoramic open window over Courtyard!
    # Upper Balcony (X=-320..384, Y=1152..1536, floor +96, ceil 224):
    #   - Wall Switch pillar (SW1COMP, action 103, tag 20) opens West Security Bulkhead!
    #   - East alcove holds Yellow Keycard (optional bonus)!
    #   - Return Teleporter Pad (GATE1, tag 30) receives player from Red Key Vault!
    #   - North Red Key Door (DOORRED2 jambs, action 28) leads to Final Extraction Airlock!
    # =========================================================================
    # Mechanical Lift Sector (tag 10, starts at top floor=+96, lowers to adjacent lowest floor=0!)
    m.add_sector(
        "courtyard_lift",
        rect_cw(192, 1088, 320, 1152),
        floor=96, ceil=224,
        ftex="FLAT20", ctex="CEIL5_2", light=192, tag=10,
        wall_tex="SUPPORT2", upper_tex="STARGR1", lower_tex="PLAT1",
    )
    # Bottom (South) face of lift: SR Lift Lower Wait Raise (62, tag 10), PLAT1 lower-unpegged!
    m.add_edge_rule(EdgeRule(
        (192, 1088), (320, 1088),
        special=62, tag=10, flags_add=ML_DONTPEGBOTTOM,
        front_toward=(256, 1040), front_lower="PLAT1",
    ))
    # Top (North) face of lift: ALSO SR Lift Lower Wait Raise (62, tag 10) so you can call it from top!
    m.add_edge_rule(EdgeRule(
        (192, 1152), (320, 1152),
        special=62, tag=10, flags_add=ML_DONTPEGBOTTOM,
        front_toward=(256, 1200),
    ))
    # Panoramic Overlook Window from Upper Balcony down into Nukage Courtyard!
    m.add_sector(
        "balcony_overlook_win",
        rect_cw(-256, 1088, 128, 1152),
        floor=128, ceil=216,  # 32 above balcony floor (+96) -> waist-high viewing gallery!
        ftex="FLOOR7_1", ctex="CEIL5_2", light=192,
        wall_tex="SUPPORT2", upper_tex="STARGR1", lower_tex="STARGR1",
    )
    m.add_edge_rule(EdgeRule((-256, 1152), (128, 1152), flags_add=ML_BLOCKING))

    # Upper Control Balcony main hall with cutouts for Switch Pillar & Return Pad
    m.add_sector(
        "upper_balcony",
        rect_cw(-320, 1152, 384, 1536),
        holes=[
            rect_ccw(-192, 1312, -128, 1376),  # Security Switch Pillar (64x64)
            rect_ccw(-48, 1216, 48, 1312),     # Return Teleporter Landing Pad (96x96)
        ],
        floor=96, ceil=224,
        ftex="FLOOR4_8", ctex="CEIL3_5", light=160,
        wall_tex="STARTAN3", upper_tex="STARTAN3", lower_tex="STEP4",
    )
    # Security Switch Pillar: East face has SW1COMP (64x128 fits exact 64w x 128h!), action 103 (S1 Open Stay, tag 20)!
    m.add_edge_rule(EdgeRule(
        (-128, 1312), (-128, 1376),
        special=103, tag=20,
        front_mid="SW1COMP",
        front_xoff=0, front_yoff=0,
    ))
    m.add_edge_rule(EdgeRule((-192, 1312), (-128, 1312), front_mid="COMPSPAN"))
    m.add_edge_rule(EdgeRule((-128, 1376), (-192, 1376), front_mid="COMPSPAN"))
    m.add_edge_rule(EdgeRule((-192, 1376), (-192, 1312), front_mid="COMPSTA1"))
    # Bright LITE3 trims flanking West Security Bulkhead so player sees it react to switch!
    m.add_edge_rule(EdgeRule((-320, 1264), (-320, 1280), front_mid="LITE3"))
    m.add_edge_rule(EdgeRule((-320, 1408), (-320, 1424), front_mid="LITE3"))

    # Return Teleporter Landing Pad (tag 30 — receives warp from Red Key Vault!)
    m.add_sector(
        "balcony_return_pad",
        rect_cw(-48, 1216, 48, 1312),
        floor=104, ceil=224,
        ftex="GATE1", ctex="TLITE6_6", light=224, tag=30,
        wall_tex="SUPPORT2", upper_tex="SUPPORT2", lower_tex="STEP4",
    )

    # =========================================================================
    # ZONE 9: WEST ARMORY & RED KEYCARD VAULT (X = -960 .. -352, Y = 1088 .. 1664)
    # Opened permanently by Upper Balcony Switch (tag 20)!
    # Heavy industrial metal stronghold, Baron of Hell + Lost Souls + Imps,
    # Red Keycard on western altar, Return Teleporter (tag 30), and Secret #3
    # (BFG 9000 + Cell Pack behind hidden north panel)!
    # =========================================================================
    m.add_door(
        "west_security_gate",
        -352, 1280, -320, 1408,
        orientation="EW", floor=96,
        door_tex="BIGDOOR4", track_tex="DOORTRAK",
        special=0, tag=20, light=160,  # Opened ONLY by Upper Balcony SW1COMP switch!
    )
    m.add_sector(
        "west_armory",
        rect_cw(-960, 1088, -352, 1664),
        holes=[
            rect_ccw(-576, 1216, -512, 1280),  # Crimson Pillar South
            rect_ccw(-576, 1472, -512, 1536),  # Crimson Pillar North
            rect_ccw(-928, 1312, -800, 1440),  # Raised Red Key Altar cutout
            rect_ccw(-896, 1120, -800, 1216),  # Return Teleporter Pad cutout
        ],
        floor=96, ceil=224,
        ftex="FLOOR5_1", ctex="CEIL5_2", light=128,
        wall_tex="METAL1", upper_tex="METAL1", lower_tex="STEP6",
    )
    # Style Armory pillars with SHAWN2 & LITERED crimson strips!
    for px1, py1, px2, py2 in [(-576, 1216, -512, 1280), (-576, 1472, -512, 1536)]:
        m.add_edge_rule(EdgeRule((px1, py1), (px2, py1), front_mid="SHAWN2"))
        m.add_edge_rule(EdgeRule((px2, py1), (px2, py2), front_mid="LITERED1"))
        m.add_edge_rule(EdgeRule((px2, py2), (px1, py2), front_mid="SHAWN2"))
        m.add_edge_rule(EdgeRule((px1, py2), (px1, py1), front_mid="LITERED1"))

    # Raised Red Key Altar (dramatic bright red-lit pedestal!)
    m.add_sector(
        "west_armory_altar",
        rect_cw(-928, 1312, -800, 1440),
        floor=112, ceil=216,
        ftex="FLAT23", ctex="TLITE6_5", light=224,
        wall_tex="REDWALL1", upper_tex="REDWALL1", lower_tex="STEP6",
    )
    # Return Teleporter Pad (GATE1, WR Teleport tag 30 -> back to Upper Balcony!)
    m.add_sector(
        "armory_telepad",
        rect_cw(-896, 1120, -800, 1216),
        floor=104, ceil=224,
        ftex="GATE1", ctex="TLITE6_6", light=224,
        wall_tex="METAL1", upper_tex="METAL1", lower_tex="STEP4",
    )
    for p1, p2, toward in [
        ((-896, 1120), (-800, 1120), (-848, 1096)),
        ((-800, 1120), (-800, 1216), (-760, 1168)),
        ((-800, 1216), (-896, 1216), (-848, 1256)),
        ((-896, 1216), (-896, 1120), (-936, 1168)),
    ]:
        m.add_edge_rule(EdgeRule(p1, p2, special=97, tag=30, front_toward=toward))

    # SECRET #3: Hidden Armory Panel -> BFG 9000 + Energy Cell Pack!
    m.add_door(
        "secret3_door",
        -704, 1664, -640, 1696,
        orientation="NS", floor=96,
        door_tex="SUPPORT3", track_tex="DOORTRAK",
        special=1, tag=0, light=128, secret=True,
    )
    m.add_sector(
        "secret3_bfg",
        rect_cw(-768, 1696, -576, 1856),
        floor=96, ceil=208,
        ftex="FLAT23", ctex="CEIL5_1", light=160, special=9,  # SECRET!
        wall_tex="SHAWN2", upper_tex="SHAWN2", lower_tex="STEP4",
    )

    # =========================================================================
    # ZONE 10: FINAL EXTRACTION AIRLOCK & EXIT CHAMBER (X = -192..192, Y = 1568..2112)
    # Unlocked with Red Keycard! Final ambush in Airlock Vestibule -> glowing
    # EXITSIGN beam -> EXITDOOR -> Classic Metallic Exit Chamber -> SW1EXIT!
    # =========================================================================
    m.add_edge_rule(EdgeRule((-80, 1536), (-64, 1536), front_mid="DOORRED2"))
    m.add_edge_rule(EdgeRule((64, 1536), (80, 1536), front_mid="DOORRED2"))
    m.add_door(
        "door_red",
        -64, 1536, 64, 1568,
        orientation="NS", floor=96,
        door_tex="BIGDOOR2", track_tex="DOORTRAK",
        special=28, tag=0, light=168,
    )
    # Airlock Combat Vestibule
    m.add_sector(
        "exit_vestibule",
        rect_cw(-192, 1568, 192, 1856),
        floor=96, ceil=192,
        ftex="FLOOR5_2", ctex="CEIL5_2", light=128,
        wall_tex="SHAWN2", upper_tex="SHAWN2", lower_tex="STEP4",
    )
    # Overhead EXITSIGN Header Frame (X=-64..64, Y=1856..1888, ceil 172 -> exact 76 headroom for 72-tall EXITDOOR!)
    m.add_sector(
        "exit_sign_beam",
        rect_cw(-64, 1856, 64, 1888),
        floor=96, ceil=172,
        ftex="FLAT20", ctex="CEIL5_1", light=192,
        wall_tex="SUPPORT2", upper_tex="EXITSIGN", lower_tex="STEP4",
    )
    # Put EXITSIGN cleanly on South face of header beam!
    m.add_edge_rule(EdgeRule(
        (-64, 1856), (64, 1856),
        front_toward=(0, 1800), front_upper="EXITSIGN",
    ))
    # Final Exit Door (EXITDOOR 128x72 — opens to 172 - 4 = 168 = exact 72 height!)
    m.add_door(
        "door_exit",
        -64, 1888, 64, 1920,
        orientation="NS", floor=96,
        door_tex="EXITDOOR", track_tex="DOORTRAK",
        special=1, tag=0, light=176,
    )
    # Classic Compact Metallic Exit Chamber
    m.add_sector(
        "exit_chamber",
        rect_cw(-128, 1920, 128, 2080),
        floor=96, ceil=172,
        ftex="FLAT20", ctex="TLITE6_5", light=192,
        wall_tex="EXITSTON", upper_tex="EXITSTON", lower_tex="STEP4",
    )
    # Dedicated 32-wide recessed Exit Switch Alcove on North wall (exact 32x72 fit for SW1EXIT!)
    m.add_sector(
        "exit_switch_niche",
        rect_cw(-16, 2080, 16, 2096),
        floor=96, ceil=168,  # 72 tall == exact height of SW1EXIT (32x72)!
        ftex="FLAT20", ctex="CEIL5_1", light=224,
        wall_tex="SUPPORT2", upper_tex="SUPPORT2", lower_tex="STEP4",
    )
    # The iconic Red-Handled EXIT SWITCH (action 11 = S1 Exit Level)!
    m.add_edge_rule(EdgeRule(
        (-16, 2096), (16, 2096),
        special=11, tag=0,
        front_mid="SW1EXIT",
        front_xoff=0, front_yoff=0,
    ))

    # =========================================================================
    # POPULATE THINGS: PLAYER, WEAPONS, AMMO, PICKUPS, BARRELS, ENEMIES, KEYS!
    # Every coordinate verified cleanly inside its sector with generous wall clearance.
    # =========================================================================

    # --- ZONE 1: HANGAR ENTRY BAY ---
    m.add_thing(0, -144, 90, TH_PLAYER1, TF_ALL, "Player 1 Start")
    m.add_thing(0, 16, 270, TH_GREEN_ARMOR, TF_ALL, "Start Green Armor")
    m.add_thing(-208, -64, 0, TH_SHOTGUN, TF_ALL, "Hangar Shotgun")
    m.add_thing(-208, 0, 0, TH_SHELLS, TF_ALL, "Hangar Shells")
    m.add_thing(-208, 48, 0, TH_ARMOR_BON, TF_ALL, "Armor Bonus")
    m.add_thing(208, -64, 180, TH_STIMPACK, TF_ALL, "Hangar Stimpack")
    m.add_thing(208, 0, 180, TH_HEALTH_BON, TF_ALL, "Health Bonus")
    m.add_thing(208, 48, 180, TH_HEALTH_BON, TF_ALL, "Health Bonus")
    m.add_thing(-96, 64, 270, TH_ZOMBIEMAN, TF_ALL, "Hangar Zombieman W")
    m.add_thing(96, 64, 270, TH_ZOMBIEMAN, TF_ALL, "Hangar Zombieman E")
    m.add_thing(48, 80, 0, TH_BARREL, TF_ALL, "Hangar Barrel")
    m.add_thing(-120, -144, 0, TH_LAMP, TF_ALL, "Hangar Lamp W")
    m.add_thing(120, -144, 0, TH_LAMP, TF_ALL, "Hangar Lamp E")

    # --- ZONE 2: CENTRAL CONCOURSE HUB ---
    m.add_thing(-96, 352, 270, TH_ZOMBIEMAN, TF_ALL, "Hub Zombieman")
    m.add_thing(96, 384, 270, TH_SHOTGUY, TF_ALL, "Hub Shotgun Guy")
    m.add_thing(0, 448, 270, TH_IMP, TF_MEDIUM | TF_HARD, "Hub Imp")
    m.add_thing(-256, 464, 0, TH_MEDIKIT, TF_ALL, "Hub Medikit")
    m.add_thing(-256, 240, 0, TH_CLIP, TF_ALL, "Hub Clip")
    m.add_thing(304, 464, 0, TH_SHELLS, TF_ALL, "Hub Shells")
    m.add_thing(112, 464, 0, TH_BARREL, TF_ALL, "Hub Barrel")

    # --- ZONE 3: YELLOW BONUS SUPPLY VAULT ---
    m.add_thing(-496, 360, 0, TH_CELL_PACK, TF_ALL, "Yellow Vault Cell Pack")
    m.add_thing(-560, 432, 0, TH_SHELL_BOX, TF_ALL, "Yellow Vault Shell Box")
    m.add_thing(-560, 288, 0, TH_MEDIKIT, TF_ALL, "Yellow Vault Medikit")
    m.add_thing(-432, 432, 0, TH_COMP_MAP, TF_ALL, "Computer Area Map")
    m.add_thing(-432, 288, 0, TH_AMMO_BOX, TF_ALL, "Yellow Vault Ammo Box")

    # --- ZONE 4: COMPUTER COMMAND ROOM & SECRET #1 ---
    m.add_thing(864, 288, 180, TH_CHAINGUN, TF_ALL, "Comp Room Chaingun")
    m.add_thing(480, 192, 180, TH_ZOMBIEMAN, TF_ALL, "Comp Zombieman")
    m.add_thing(720, 384, 180, TH_SHOTGUY, TF_ALL, "Comp Shotgun Guy")
    m.add_thing(720, 192, 180, TH_IMP, TF_ALL, "Comp Imp")
    m.add_thing(864, 176, 180, TH_SHOTGUY, TF_HARD, "Comp Hard Shotguy")
    m.add_thing(688, 288, 0, TH_BARREL, TF_ALL, "Comp Barrel 1")
    m.add_thing(480, 384, 0, TH_BARREL, TF_ALL, "Comp Barrel 2")
    m.add_thing(480, 400, 0, TH_AMMO_BOX, TF_ALL, "Comp Ammo Box")
    m.add_thing(896, 400, 0, TH_STIMPACK, TF_ALL, "Comp Stimpack")
    # Secret #1: Chainsaw + Backpack + Shells!
    m.add_thing(672, 16, 90, TH_CHAINSAW, TF_ALL, "Secret #1 Chainsaw")
    m.add_thing(624, -16, 90, TH_BACKPACK, TF_ALL, "Secret #1 Backpack")
    m.add_thing(720, -16, 90, TH_SHELL_BOX, TF_ALL, "Secret #1 Shell Box")
    m.add_thing(672, -32, 90, TH_STIMPACK, TF_ALL, "Secret #1 Stimpack")

    # --- ZONE 5: DARK MAINTENANCE CORRIDOR ---
    m.add_thing(736, 624, 270, TH_SPECTRE, TF_ALL | TF_AMBUSH, "Dark Corridor Spectre")
    m.add_thing(688, 512, 0, TH_STIMPACK, TF_ALL, "Dark Corr Stimpack")

    # --- ZONE 6: BLUE KEYCARD SUBSTATION & AMBUSH ---
    m.add_thing(736, 896, 270, TH_BLUE_KEY, TF_ALL, "Blue Keycard")
    m.add_thing(624, 752, 270, TH_IMP, TF_ALL, "Substation Imp W")
    m.add_thing(848, 752, 270, TH_SHOTGUY, TF_MEDIUM | TF_HARD, "Substation Shotguy E")
    m.add_thing(624, 1024, 0, TH_MEDIKIT, TF_ALL, "Substation Medikit")
    m.add_thing(848, 1024, 0, TH_SHELLS, TF_ALL, "Substation Shells")
    m.add_thing(624, 896, 0, TH_BARREL, TF_ALL, "Ambush Barrel W")
    m.add_thing(848, 896, 0, TH_BARREL, TF_ALL, "Ambush Barrel E")
    # Monsters inside West & East Ambush Closets (tag 11)!
    m.add_thing(512, 848, 0, TH_IMP, TF_ALL, "Ambush West Imp")
    m.add_thing(512, 936, 0, TH_DEMON, TF_ALL, "Ambush West Demon")
    m.add_thing(960, 848, 180, TH_IMP, TF_ALL, "Ambush East Imp")
    m.add_thing(960, 936, 180, TH_IMP, TF_MEDIUM | TF_HARD, "Ambush East Imp 2")

    # --- ZONE 7: CENTRAL NUKAGE REACTOR COURTYARD & SECRET #2 ---
    m.add_thing(-144, 624, 0, TH_RADSUIT, TF_ALL, "Courtyard Radiation Suit")
    m.add_thing(16, 832, 270, TH_ROCKET_LNCH, TF_ALL, "Courtyard Rocket Launcher")
    m.add_thing(-48, 832, 0, TH_ROCKET_BOX, TF_ALL, "Courtyard Rocket Box 1")
    m.add_thing(80, 832, 0, TH_ROCKET_BOX, TF_ALL, "Courtyard Rocket Box 2")
    m.add_thing(16, 768, 0, TH_STIMPACK, TF_ALL, "Bunker Stimpack")
    m.add_thing(144, 624, 270, TH_SHOTGUY, TF_ALL, "Courtyard Shotguy S")
    m.add_thing(64, 1040, 270, TH_DEMON, TF_ALL, "Courtyard Demon N")
    m.add_thing(-224, 832, 0, TH_CACODEMON, TF_ALL, "Courtyard Cacodemon")
    m.add_thing(256, 832, 180, TH_CACODEMON, TF_HARD, "Courtyard Hard Cacodemon")
    m.add_thing(288, 1040, 270, TH_IMP, TF_ALL, "Lift Guard Imp")
    m.add_thing(0, 704, 0, TH_BARREL, TF_ALL, "Bridge Barrel")
    m.add_thing(128, 1040, 0, TH_BARREL, TF_ALL, "Lift Landing Barrel")
    m.add_thing(336, 1040, 0, TH_MEDIKIT, TF_ALL, "Lift Landing Medikit")
    # Secret #2: Slime Cave Teleporter -> SE High Overlook Ledge (Plasma Rifle + Soulsphere!)
    m.add_thing(-384, 832, 0, TH_CELL, TF_ALL, "Secret #2 Cave Cell")
    m.add_thing(320, 640, 135, TH_TELE_DEST, TF_ALL, "Secret #2 Tele Dest")
    m.add_thing(320, 672, 135, TH_PLASMA, TF_ALL, "Secret #2 Plasma Rifle")
    m.add_thing(288, 608, 135, TH_SOULSPHERE, TF_ALL, "Secret #2 Soulsphere")
    m.add_thing(352, 608, 135, TH_CELL_PACK, TF_ALL, "Secret #2 Cell Pack")

    # --- ZONE 8: UPPER CONTROL BALCONY ---
    m.add_thing(0, 1264, 90, TH_TELE_DEST, TF_ALL, "Balcony Return Tele Dest")
    m.add_thing(320, 1472, 225, TH_YELLOW_KEY, TF_ALL, "Yellow Keycard")
    m.add_thing(256, 1440, 225, TH_IMP, TF_ALL, "Balcony Imp E")
    m.add_thing(-64, 1440, 270, TH_SHOTGUY, TF_ALL, "Balcony Shotguy N")
    m.add_thing(-256, 1440, 0, TH_IMP, TF_MEDIUM | TF_HARD, "Balcony Imp W")
    m.add_thing(320, 1216, 0, TH_MEDIKIT, TF_ALL, "Balcony Medikit")
    m.add_thing(144, 1472, 0, TH_SHELL_BOX, TF_ALL, "Balcony Shell Box")
    m.add_thing(-256, 1216, 0, TH_ROCKET_BOX, TF_ALL, "Balcony Rocket Box")

    # --- ZONE 9: WEST ARMORY & RED KEYCARD VAULT & SECRET #3 ---
    m.add_thing(-864, 1376, 0, TH_RED_KEY, TF_ALL, "Red Keycard")
    m.add_thing(-704, 1376, 0, TH_BARON, TF_MEDIUM | TF_HARD, "Armory Baron of Hell")
    m.add_thing(-704, 1376, 0, TH_DEMON, TF_EASY, "Armory Easy Demon")
    m.add_thing(-640, 1168, 45, TH_LOST_SOUL, TF_ALL, "Armory Lost Soul S")
    m.add_thing(-640, 1584, 315, TH_LOST_SOUL, TF_ALL, "Armory Lost Soul N")
    m.add_thing(-448, 1472, 270, TH_SHOTGUY, TF_ALL, "Armory Shotguy")
    m.add_thing(-448, 1248, 90, TH_IMP, TF_ALL, "Armory Imp")
    m.add_thing(-448, 1600, 0, TH_BLUE_ARMOR, TF_ALL, "Armory Megaarmor")
    m.add_thing(-448, 1152, 0, TH_MEDIKIT, TF_ALL, "Armory Medikit 1")
    m.add_thing(-880, 1584, 0, TH_MEDIKIT, TF_ALL, "Armory Medikit 2")
    m.add_thing(-736, 1584, 0, TH_ROCKET_BOX, TF_ALL, "Armory Rocket Box")
    m.add_thing(-736, 1168, 0, TH_CELL_PACK, TF_ALL, "Armory Cell Pack")
    m.add_thing(-640, 1376, 0, TH_BARREL, TF_ALL, "Armory Barrel")
    # Secret #3: BFG 9000 + Cell Pack!
    m.add_thing(-672, 1792, 270, TH_BFG9000, TF_ALL, "Secret #3 BFG 9000")
    m.add_thing(-624, 1744, 270, TH_CELL_PACK, TF_ALL, "Secret #3 Cell Pack")
    m.add_thing(-720, 1744, 270, TH_MEDIKIT, TF_ALL, "Secret #3 Medikit")

    # --- ZONE 10: FINAL EXTRACTION AIRLOCK & EXIT CHAMBER ---
    m.add_thing(-112, 1760, 270, TH_SHOTGUY, TF_ALL, "Airlock Shotguy W")
    m.add_thing(112, 1760, 270, TH_SHOTGUY, TF_ALL, "Airlock Shotguy E")
    m.add_thing(0, 1728, 270, TH_DEMON, TF_ALL, "Airlock Demon")
    m.add_thing(0, 1808, 270, TH_CACODEMON, TF_HARD, "Airlock Hard Cacodemon")
    m.add_thing(-96, 1648, 0, TH_BARREL, TF_ALL, "Airlock Barrel W")
    m.add_thing(96, 1648, 0, TH_BARREL, TF_ALL, "Airlock Barrel E")
    m.add_thing(-144, 1600, 0, TH_STIMPACK, TF_ALL, "Airlock Stimpack")
    m.add_thing(144, 1600, 0, TH_SHELLS, TF_ALL, "Airlock Shells")
    m.add_thing(-80, 1984, 0, TH_LAMP, TF_ALL, "Exit Lamp W")
    m.add_thing(80, 1984, 0, TH_LAMP, TF_ALL, "Exit Lamp E")

    return m


def pack_str8(s: str) -> bytes:
    b = s.upper().encode("ascii")[:8]
    return b + b"\x00" * (8 - len(b))


def write_pwad(out_path: str, map_name: str, verts, linedefs, sidedefs, sectors, things):
    """Write raw unbuilt map PWAD ready for zdbsp."""
    lumps = []

    # 1. Marker
    lumps.append((map_name, b""))

    # 2. THINGS (10 bytes each: x, y, angle, type, flags)
    b_things = bytearray()
    for t in things:
        b_things += struct.pack("<hhHHH", t.x, t.y, t.angle, t.type_id, t.flags)
    lumps.append(("THINGS", bytes(b_things)))

    # 3. LINEDEFS (14 bytes each: v1, v2, flags, special, tag, right, left)
    b_lines = bytearray()
    for v1, v2, flags, spec, tag, fs, bs in linedefs:
        b_lines += struct.pack("<HHHHHHH", v1, v2, flags, spec, tag, fs, bs)
    lumps.append(("LINEDEFS", bytes(b_lines)))

    # 4. SIDEDEFS (30 bytes each: xoff, yoff, upper[8], lower[8], mid[8], sector)
    b_sides = bytearray()
    for xo, yo, up, lo, mid, sec in sidedefs:
        b_sides += struct.pack("<hh8s8s8sH", xo, yo, pack_str8(up), pack_str8(lo), pack_str8(mid), sec)
    lumps.append(("SIDEDEFS", bytes(b_sides)))

    # 5. VERTEXES (4 bytes each: x, y)
    b_verts = bytearray()
    for x, y in verts:
        b_verts += struct.pack("<hh", x, y)
    lumps.append(("VERTEXES", bytes(b_verts)))

    # 6. Empty BSP placeholders (zdbsp fills these)
    lumps.append(("SEGS", b""))
    lumps.append(("SSECTORS", b""))
    lumps.append(("NODES", b""))

    # 7. SECTORS (26 bytes each: floor, ceil, ftex[8], ctex[8], light, special, tag)
    b_secs = bytearray()
    for s in sectors:
        b_secs += struct.pack(
            "<hh8s8sHHH",
            s.floor, s.ceil, pack_str8(s.ftex), pack_str8(s.ctex),
            s.light, s.special, s.tag,
        )
    lumps.append(("SECTORS", bytes(b_secs)))

    # 8. REJECT & BLOCKMAP placeholders
    lumps.append(("REJECT", b""))
    lumps.append(("BLOCKMAP", b""))

    # Assemble PWAD
    header_size = 12
    body = bytearray()
    directory = []
    for name, payload in lumps:
        pos = header_size + len(body)
        body += payload
        directory.append((pos, len(payload), pack_str8(name)))

    dir_ofs = header_size + len(body)
    out = bytearray()
    out += struct.pack("<4sII", b"PWAD", len(lumps), dir_ofs)
    out += body
    for pos, sz, nm in directory:
        out += struct.pack("<II8s", pos, sz, nm)

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with open(out_path, "wb") as f:
        f.write(out)


def render_blueprint(out_png: str, verts, linedefs, sidedefs, sectors, things):
    """Render a crisp 2D architectural floorplan PNG for visual verification."""
    xs = [x for x, _ in verts]
    ys = [y for _, y in verts]
    minx, maxx = min(xs) - 96, max(xs) + 96
    miny, maxy = min(ys) - 96, max(ys) + 96
    scale = 0.45
    W = int((maxx - minx) * scale)
    H = int((maxy - miny) * scale)

    def to_px(x, y):
        return (int((x - minx) * scale), int((maxy - y) * scale))

    img = Image.new("RGB", (W, H), (14, 16, 20))
    draw = ImageDraw.Draw(img)

    # Fill sectors by theme
    for s in sectors:
        pts = [to_px(x, y) for x, y in s.outer]
        if s.ftex.startswith("NUKAGE"):
            col = (24, 92, 34)
        elif s.special == 9:
            col = (88, 56, 112)
        elif s.ceil == s.floor:
            col = (140, 110, 40)
        elif s.tag == 10:
            col = (110, 88, 45)
        elif s.ftex.startswith("GATE"):
            col = (36, 130, 150)
        elif s.floor >= 96:
            col = (54, 58, 72)
        elif s.floor >= 16:
            col = (68, 72, 62)
        else:
            col = (42, 46, 52)
        draw.polygon(pts, fill=col)
        for h in s.holes:
            hpts = [to_px(x, y) for x, y in h]
            draw.polygon(hpts, fill=(14, 16, 20))

    # Draw linedefs
    for v1, v2, flags, spec, tag, fs, bs in linedefs:
        p1, p2 = to_px(*verts[v1]), to_px(*verts[v2])
        if spec == 11:
            col, w = (255, 60, 60), 4
        elif spec == 26:
            col, w = (80, 160, 255), 3
        elif spec == 27:
            col, w = (255, 220, 60), 3
        elif spec == 28:
            col, w = (255, 70, 70), 3
        elif spec in (97,):
            col, w = (60, 240, 220), 2
        elif spec in (62, 103, 2):
            col, w = (255, 160, 50), 2
        elif bs == 0xFFFF:
            col, w = (210, 215, 225), 2
        else:
            col, w = (105, 115, 130), 1
        draw.line([p1, p2], fill=col, width=w)

    # Draw things
    for t in things:
        cx, cy = to_px(t.x, t.y)
        if t.type_id == TH_PLAYER1:
            col, r = (50, 255, 90), 6
        elif t.type_id in (TH_BLUE_KEY, TH_YELLOW_KEY, TH_RED_KEY):
            col = {TH_BLUE_KEY: (70, 150, 255), TH_YELLOW_KEY: (255, 230, 50), TH_RED_KEY: (255, 60, 60)}[t.type_id]
            r = 6
        elif t.type_id in (TH_SHOTGUN, TH_CHAINGUN, TH_ROCKET_LNCH, TH_PLASMA, TH_CHAINSAW, TH_BFG9000):
            col, r = (255, 210, 90), 5
        elif t.type_id in (TH_ZOMBIEMAN, TH_SHOTGUY, TH_IMP, TH_DEMON, TH_SPECTRE, TH_CACODEMON, TH_BARON, TH_LOST_SOUL):
            col, r = (235, 70, 65), 4
        elif t.type_id == TH_BARREL:
            col, r = (130, 210, 70), 3
        elif t.type_id == TH_TELE_DEST:
            col, r = (60, 255, 255), 5
        else:
            col, r = (150, 190, 230), 2
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col, outline=(0, 0, 0))

    # Zone labels
    labels = [
        (0, -144, "START: HANGAR BAY"),
        (0, 360, "CENTRAL CONCOURSE HUB"),
        (-500, 360, "YELLOW VAULT"),
        (688, 288, "COMPUTER ROOM"),
        (672, 16, "SECRET #1: CHAINSAW"),
        (736, 560, "DARK STROBE CORR"),
        (736, 896, "BLUE KEY + AMBUSH"),
        (16, 832, "NUKAGE REACTOR COURTYARD"),
        (-480, 832, "SECRET #2 TELE"),
        (320, 640, "PLASMA/SOUL LEDGE"),
        (256, 1120, "LIFT"),
        (0, 1344, "UPPER CONTROL BALCONY"),
        (-672, 1376, "WEST ARMORY + RED KEY"),
        (-672, 1776, "SECRET #3: BFG 9000"),
        (0, 1728, "FINAL AIRLOCK"),
        (0, 2000, "EXIT ROOM"),
    ]
    for lx, ly, txt in labels:
        px, py = to_px(lx, ly)
        draw.text((px - len(txt) * 3, py - 6), txt, fill=(255, 255, 255))

    img.save(out_png)
    print(f"Blueprint saved: {out_png} ({W}x{H})")


def main():
    valid_textures, valid_flats = load_wad_assets(FREEDOOM_WAD)
    builder = build_phobos_outpost(valid_textures, valid_flats)
    verts, linedefs, sidedefs, sectors, things = builder.compile()

    raw_wad = "/tmp/e1m1_raw.wad"
    built_wad = "/home/user/doom-demo/tools/e1m1_built.wad"
    blueprint_png = "/home/user/doom-demo/tools/e1m1_blueprint.png"

    write_pwad(raw_wad, "E1M1", verts, linedefs, sidedefs, sectors, things)
    print(f"Running zdbsp -R -w -o {built_wad} {raw_wad} ...")
    res = subprocess.run(["zdbsp", "-R", "-w", "-o", built_wad, raw_wad], capture_output=True, text=True)
    print(res.stdout)
    if res.stderr:
        print("zdbsp stderr:", res.stderr)
    if res.returncode != 0:
        raise RuntimeError(f"zdbsp failed with code {res.returncode}")

    render_blueprint(blueprint_png, verts, linedefs, sidedefs, sectors, things)
    print("E1M1 built and BSP-compiled successfully ->", built_wad)


if __name__ == "__main__":
    main()
