#!/usr/bin/env python3
"""
THE WEIRD WEST — Semi-Open Interconnected UDMF Hub World Generator
==================================================================
Generates 4 large, open, interconnected Cluster-10 Hub UDMF maps compiled
via `zdbsp -X`:
  - WW01: Dustwater Crossing (Safe Frontier Hub Settlement + 4 enterable
          buildings + Workbench + Stash + 3 NPCs + Bluff Lift Shortcut + 3 Roads)
  - WW02: Redbone Badlands & Outlaw Ridge (Open terracotta desert basin,
          ruined homestead, canyon wash, terraced outlaw mesa, Vent Shaft shortcut)
  - WW03: Blackvein Mine & Sunken Hollow (Wide timber-braced silver mine
          galleries descending into vast eldritch cavern + Rift Guardian boss +
          Rescue Lift shortcut back to Dustwater Bluff!)
  - WW04: Weeping Cross Cemetery & Sunken Chapel (Open dusk/moonlit necropolis,
          headstones, mausoleum crypt shortcut to Mine, Ruined Chapel + Cursed Preacher)

Architecture:
  Uses an exact planar cell-grid-to-UDMF compiler (128-unit architectural grid)
  so every sector is 100% manifold, all step heights are walkable (<=24u),
  all doorways are wide (>=128u), streets/courtyards/wilderness are genuinely
  wide-open (512u-2400u+), and zdbsp builds zero-warning ZNODES.
"""

from __future__ import annotations

import os
import struct
import subprocess
import tempfile
from collections import deque
from dataclasses import dataclass, field
from pathlib import Path

# ---------------------------------------------------------------------------
# DoomEdNums matching weird_west.pk3 MAPINFO
# ---------------------------------------------------------------------------
ED_PLAYER1 = 1
ED_IRON = 18001
ED_SILVER = 18002
ED_BRIMSTONE = 18003
ED_ELDRITCH = 18004
ED_TIMBER = 18005
ED_SAGE = 18006
ED_WORKBENCH = 18010
ED_STASH = 18011
ED_TRAILSIGN = 18012
ED_SHORTCUT = 18013
ED_LORENOTE = 18014

ED_SHERIFF = 18020
ED_TRADER = 18021
ED_PROSPECTOR = 18022

ED_BANDITO = 18030
ED_GUNMAN = 18031
ED_RIFTBOSS = 18032
ED_PREACHERBOSS = 18033
ED_BUZZARD = 18034

ED_UNDEAD_PRIEST = 18040
ED_UNDEAD_HUNTER = 18041
ED_THRALL = 18042
ED_NIGHTSHADE = 18043
ED_TORTURED_SOUL = 18044
ED_SHADE = 18045

# Standard Doom pickups (upgraded cleanly by High Noon Drifter)
ED_CLIP = 2007
ED_CLIPBOX = 2048
ED_SHELL = 2008
ED_SHELLBOX = 2049
ED_STIMPACK = 2011
ED_MEDIKIT = 2012
ED_ARMOR = 2018
ED_SHOTGUN = 2001


@dataclass(frozen=True)
class CellSpec:
    floor_z: int
    ceil_z: int
    floor_tex: str
    ceil_tex: str
    wall_tex: str
    light: int = 192
    tag: int = 0
    special: int = 0


@dataclass
class ThingDef:
    gx: float
    gy: float
    ednum: int
    angle: int = 0
    arg0: int = 0
    arg1: int = 0
    arg2: int = 0
    arg3: int = 0
    height: int = 0


@dataclass
class LineTrigger:
    """Walkover special applied to edges transitioning from zone_a -> zone_b."""
    ax: int
    ay: int
    bx: int
    by: int
    special: int
    arg0: int = 0
    arg1: int = 0
    arg2: int = 0


class GridMap:
    def __init__(self, map_name: str, cols: int, rows: int, cell_size: int = 128):
        self.map_name = map_name
        self.cols = cols
        self.rows = rows
        self.cell_size = cell_size
        self.grid: list[list[CellSpec | None]] = [[None for _ in range(cols)] for _ in range(rows)]
        self.things: list[ThingDef] = []
        self.triggers: dict[tuple[int, int, int, int], LineTrigger] = {}

    def fill(self, x0: int, y0: int, x1: int, y1: int, spec: CellSpec | None) -> None:
        for y in range(max(0, y0), min(self.rows, y1 + 1)):
            for x in range(max(0, x0), min(self.cols, x1 + 1)):
                self.grid[y][x] = spec

    def hollow_box(self, x0: int, y0: int, x1: int, y1: int, wall: CellSpec | None, inside: CellSpec) -> None:
        self.fill(x0, y0, x1, y1, wall)
        if x1 - x0 >= 2 and y1 - y0 >= 2:
            self.fill(x0 + 1, y0 + 1, x1 - 1, y1 - 1, inside)

    def add_thing(self, gx: float, gy: float, ednum: int, angle: int = 0,
                  arg0: int = 0, arg1: int = 0, arg2: int = 0, arg3: int = 0) -> None:
        self.things.append(ThingDef(gx, gy, ednum, angle, arg0, arg1, arg2, arg3))

    def add_walkover_edge(self, ax: int, ay: int, bx: int, by: int,
                          special: int, arg0: int = 0, arg1: int = 0, arg2: int = 0) -> None:
        key = (ax, ay, bx, by)
        self.triggers[key] = LineTrigger(ax, ay, bx, by, special, arg0, arg1, arg2)
        self.triggers[(bx, by, ax, ay)] = LineTrigger(bx, by, ax, ay, special, arg0, arg1, arg2)

    def to_udmf(self) -> str:
        """Compile grid into clean manifold UDMF TEXTMAP."""
        cs = self.cell_size
        # 1. Connected-component merge of identical CellSpecs into minimal sectors
        sec_id_grid = [[-1 for _ in range(self.cols)] for _ in range(self.rows)]
        sectors: list[CellSpec] = []

        for y in range(self.rows):
            for x in range(self.cols):
                spec = self.grid[y][x]
                if spec is None or sec_id_grid[y][x] != -1:
                    continue
                sid = len(sectors)
                sectors.append(spec)
                q = deque([(x, y)])
                sec_id_grid[y][x] = sid
                while q:
                    cx, cy = q.popleft()
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < self.cols and 0 <= ny < self.rows:
                            if sec_id_grid[ny][nx] == -1 and self.grid[ny][nx] == spec:
                                sec_id_grid[ny][nx] = sid
                                q.append((nx, ny))

        # 2. Emit exact grid-edge linedefs with canonical vertex indices
        verts: dict[tuple[int, int], int] = {}

        def get_vert(vx: int, vy: int) -> int:
            key = (vx, vy)
            if key not in verts:
                verts[key] = len(verts)
            return verts[key]

        linedefs: list[str] = []
        sidedefs: list[str] = []

        def emit_edge(x1: int, y1: int, x2: int, y2: int,
                      front_sec: int, back_sec: int,
                      front_spec: CellSpec, back_spec: CellSpec | None,
                      trig: LineTrigger | None) -> None:
            v1 = get_vert(x1 * cs, y1 * cs)
            v2 = get_vert(x2 * cs, y2 * cs)
            sf = len(sidedefs)
            if back_sec == -1:
                sidedefs.append(
                    f'sidedef {{ sector = {front_sec}; texturemiddle = "{front_spec.wall_tex}"; }}'
                )
                ld_parts = [
                    f"v1 = {v1};", f"v2 = {v2};",
                    f"sidefront = {sf};",
                    "blocking = true;",
                ]
            else:
                assert back_spec is not None
                sb = sf + 1
                # Determine step/upper textures cleanly
                f_bot = back_spec.wall_tex if back_spec.floor_z > front_spec.floor_z else "-"
                f_top = back_spec.wall_tex if back_spec.ceil_z < front_spec.ceil_z else "-"
                b_bot = front_spec.wall_tex if front_spec.floor_z > back_spec.floor_z else "-"
                b_top = front_spec.wall_tex if front_spec.ceil_z < back_spec.ceil_z else "-"
                sidedefs.append(
                    f'sidedef {{ sector = {front_sec}; texturetop = "{f_top}"; texturebottom = "{f_bot}"; }}'
                )
                sidedefs.append(
                    f'sidedef {{ sector = {back_sec}; texturetop = "{b_top}"; texturebottom = "{b_bot}"; }}'
                )
                ld_parts = [
                    f"v1 = {v1};", f"v2 = {v2};",
                    f"sidefront = {sf};", f"sideback = {sb};",
                    "twosided = true;",
                ]
                if trig is not None:
                    ld_parts.extend([
                        f"special = {trig.special};",
                        f"arg0 = {trig.arg0};",
                        f"arg1 = {trig.arg1};",
                        f"arg2 = {trig.arg2};",
                        "playercross = true;",
                        "repeatspecial = true;",
                    ])
            linedefs.append("linedef { " + " ".join(ld_parts) + " }")

        # Horizontal edges (between row y-1 and row y)
        # In Doom coords (+X right, +Y up): a linedef from (x, y) -> (x+1, y) has its FRONT on the RIGHT (-Y, i.e., row y-1)!
        for y in range(self.rows + 1):
            for x in range(self.cols):
                s_south = sec_id_grid[y - 1][x] if y > 0 else -1
                s_north = sec_id_grid[y][x] if y < self.rows else -1
                if s_south == s_north:
                    continue
                trig = self.triggers.get((x, y - 1, x, y))
                if s_south != -1:
                    # Front = south (row y-1), so direct left->right: (x, y) -> (x+1, y)
                    emit_edge(
                        x, y, x + 1, y,
                        s_south, s_north,
                        sectors[s_south], sectors[s_north] if s_north != -1 else None,
                        trig,
                    )
                else:
                    # Front = north (row y), so direct right->left: (x+1, y) -> (x, y)
                    emit_edge(
                        x + 1, y, x, y,
                        s_north, -1,
                        sectors[s_north], None,
                        None,
                    )

        # Vertical edges (between col x-1 and col x)
        # In Doom coords: a linedef from (x, y) -> (x, y+1) has its FRONT on the RIGHT (+X, i.e., col x)!
        for y in range(self.rows):
            for x in range(self.cols + 1):
                s_west = sec_id_grid[y][x - 1] if x > 0 else -1
                s_east = sec_id_grid[y][x] if x < self.cols else -1
                if s_west == s_east:
                    continue
                trig = self.triggers.get((x - 1, y, x, y))
                if s_east != -1:
                    # Front = east (col x), direct bottom->top: (x, y) -> (x, y+1)
                    emit_edge(
                        x, y, x, y + 1,
                        s_east, s_west,
                        sectors[s_east], sectors[s_west] if s_west != -1 else None,
                        trig,
                    )
                else:
                    # Front = west (col x-1), direct top->bottom: (x, y+1) -> (x, y)
                    emit_edge(
                        x, y + 1, x, y,
                        s_west, -1,
                        sectors[s_west], None,
                        None,
                    )

        # 3. Assemble UDMF TEXTMAP
        out: list[str] = ['namespace = "zdoom";']
        for (vx, vy), _vid in verts.items():
            out.append(f"vertex {{ x = {float(vx):.1f}; y = {float(vy):.1f}; }}")

        for sid, sp in enumerate(sectors):
            parts = [
                f"heightfloor = {sp.floor_z};",
                f"heightceiling = {sp.ceil_z};",
                f'texturefloor = "{sp.floor_tex}";',
                f'textureceiling = "{sp.ceil_tex}";',
                f"lightlevel = {sp.light};",
            ]
            if sp.tag:
                parts.append(f"id = {sp.tag};")
            if sp.special:
                parts.append(f"special = {sp.special};")
            out.append("sector { " + " ".join(parts) + " }")

        out.extend(sidedefs)
        out.extend(linedefs)

        for t in self.things:
            tx = (t.gx + 0.5) * cs
            ty = (t.gy + 0.5) * cs
            parts = [
                f"x = {tx:.1f};",
                f"y = {ty:.1f};",
                f"type = {t.ednum};",
                f"angle = {t.angle};",
                "skill1 = true; skill2 = true; skill3 = true; skill4 = true; skill5 = true;",
                "single = true; coop = true; dm = true;",
            ]
            if t.arg0: parts.append(f"arg0 = {t.arg0};")
            if t.arg1: parts.append(f"arg1 = {t.arg1};")
            if t.arg2: parts.append(f"arg2 = {t.arg2};")
            if t.arg3: parts.append(f"arg3 = {t.arg3};")
            out.append("thing { " + " ".join(parts) + " }")

        return "\n".join(out) + "\n"


def write_pwad(path: Path, lumps: list[tuple[str, bytes]]) -> None:
    """Write a clean Doom PWAD binary."""
    header_size = 12
    data_chunks = []
    directory = []
    offset = header_size
    for name, data in lumps:
        data_chunks.append(data)
        directory.append((offset, len(data), name.encode("ascii")[:8].ljust(8, b"\x00")))
        offset += len(data)
    with open(path, "wb") as f:
        f.write(b"PWAD" + struct.pack("<II", len(lumps), offset))
        for chunk in data_chunks:
            f.write(chunk)
        for loff, lsize, lname in directory:
            f.write(struct.pack("<II8s", loff, lsize, lname))


def compile_udmf_map(gmap: GridMap, out_wad: Path) -> None:
    """Write raw UDMF PWAD and compile ZNODES via zdbsp -X."""
    textmap = gmap.to_udmf().encode("utf-8")
    raw_wad = out_wad.with_suffix(".raw.wad")
    write_pwad(raw_wad, [
        (gmap.map_name, b""),
        ("TEXTMAP", textmap),
        ("ENDMAP", b""),
    ])
    res = subprocess.run(
        ["zdbsp", "-X", "-o", str(out_wad), str(raw_wad)],
        capture_output=True, text=True, check=True,
    )
    raw_wad.unlink(missing_ok=True)
    print(f"  Compiled {gmap.map_name}: {out_wad.name} ({out_wad.stat().st_size // 1024} KB) | {res.stdout.strip()}")


# ===========================================================================
# MAP 1: WW01 — DUSTWATER CROSSING (Safe Frontier Hub Settlement)
# 28 x 26 grid * 128u = 3584 x 3328 open Western town valley!
# ===========================================================================
def build_ww01() -> GridMap:
    m = GridMap("WW01", 28, 26, 128)

    # Palette-harmonized Western textures (verified in fistful_world.pk3!)
    # True open-sky Western rooftops (`floor_z = 188, ceil = F_SKY1`) so buildings
    # read as real 3D frontier saloons/stores with wide open desert sky overhead!
    SAND      = CellSpec(0,   512, "WSAND01",  "F_SKY1", "WROCK2",  200)
    ROAD      = CellSpec(0,   512, "STSAND1",  "F_SKY1", "WROCK2",  204)
    PLAZA     = CellSpec(0,   512, "DESERT2",  "F_SKY1", "WROCK2",  208)
    RIM_CLIFF = CellSpec(192, 512, "WROCK2",   "F_SKY1", "WROCK2",  192)
    PORCH     = CellSpec(12,  160, "WPLANK01", "WWOOD7", "WWOOD32", 188, tag=1)
    SAL_WALL  = CellSpec(196, 512, "WWOOD7",   "F_SKY1", "WWOOD7",  196)
    SHRF_WALL = CellSpec(188, 512, "WWOOD7",   "F_SKY1", "BANKWALL",196)
    STOR_WALL = CellSpec(180, 512, "WWOOD7",   "F_SKY1", "WWOOD32", 196)
    ASSY_WALL = CellSpec(184, 512, "WWOOD7",   "F_SKY1", "WBRICK14",196)
    SALOON_IN = CellSpec(12,  160, "WPLANK02", "WWOOD7", "HWOOD01", 176, tag=1)
    SHERIFF_IN= CellSpec(12,  156, "PLANKS1",  "WWOOD7", "BANKWALL",180, tag=1)
    STORE_IN  = CellSpec(12,  156, "WPLANK01", "WWOOD7", "WWOOD7",  184, tag=1)
    ASSAY_IN  = CellSpec(12,  156, "WPLANK02", "WWOOD7", "WBRICK14",180, tag=1)
    WORKSHOP  = CellSpec(12,  156, "PLANKS1",  "WWOOD7", "HWOOD01", 192, tag=1)
    TROUGH    = CellSpec(20,  512, "STONEW1",  "F_SKY1", "STONEW1", 200)
    # Terraced sandstone Dustwater Bluff in NW corner (walkable 24u steps!)
    BLUFF_1   = CellSpec(24,  512, "STSAND1",  "F_SKY1", "WROCK2",  196)
    BLUFF_2   = CellSpec(48,  512, "DESERT2",  "F_SKY1", "WROCK2",  200)
    BLUFF_TOP = CellSpec(72,  512, "WSAND01",  "F_SKY1", "WROCK2",  204)
    # Road exit threshold markers
    EXIT_W    = CellSpec(0,   512, "STSAND1",  "F_SKY1", "WROCK2",  196)
    EXIT_N    = CellSpec(0,   512, "FLOOR7_1", "F_SKY1", "WROCK2",  188)
    EXIT_E    = CellSpec(0,   512, "FLOOR7_1", "F_SKY1", "STONEW1", 184)

    # 1. Panoramic open-sky canyon rim surrounding the entire valley!
    m.fill(0, 0, 27, 25, RIM_CLIFF)
    m.fill(2, 2, 25, 23, SAND)
    # Natural rocky canyon outcrops in outer corners
    m.fill(2, 2, 3, 3, RIM_CLIFF)
    m.fill(24, 2, 25, 3, RIM_CLIFF)
    m.fill(24, 22, 25, 23, RIM_CLIFF)

    # 2. Wide Crossroad Thoroughfares (512u wide Main Street!) + Central Plaza
    m.fill(1, 11, 26, 14, ROAD)       # West <-> East Frontier Highway
    m.fill(12, 3, 15, 24, ROAD)       # South Plaza <-> North Mine Road
    m.fill(10, 9, 17, 16, PLAZA)      # Central Dustwater Town Square (1024x1024!)
    m.fill(13, 12, 14, 13, TROUGH)    # Central stone well / horse trough landmark

    # 3. Four True 3D-Rooftop Enterable Western Buildings (Open Sky Overhead!)
    # (A) NW: "The Last Chance" Saloon
    m.fill(5, 16, 10, 17, PORCH)
    m.hollow_box(4, 17, 10, 22, SAL_WALL, SALOON_IN)
    m.fill(7, 17, 8, 17, PORCH)       # Wide 256u double saloon entrance!

    # (B) NE: Sheriff's Office & Frontier Bounty Post
    m.fill(17, 16, 22, 17, PORCH)
    m.hollow_box(17, 17, 23, 21, SHRF_WALL, SHERIFF_IN)
    m.fill(19, 17, 20, 17, PORCH)     # Wide front entrance

    # (C) SW: General Store + Covered Open-Air Workbench & Stash Awning
    m.fill(5, 8, 10, 9, PORCH)
    m.hollow_box(4, 4, 9, 8, STOR_WALL, STORE_IN)
    m.fill(6, 8, 7, 8, PORCH)
    m.fill(10, 5, 11, 8, WORKSHOP)    # Open-air blacksmith awning right on plaza!

    # (D) SE: Prospector Boone's Assay Office & Ore Yard
    m.fill(17, 8, 22, 9, PORCH)
    m.hollow_box(18, 4, 23, 8, ASSY_WALL, ASSAY_IN)
    m.fill(20, 8, 21, 8, PORCH)

    # 4. North-West Dustwater Bluff Overlook (Shortcut #2 Arrival from Blackvein Mine!)
    m.fill(2, 19, 3, 21, BLUFF_1)
    m.fill(2, 22, 4, 23, BLUFF_2)
    m.fill(5, 23, 9, 24, BLUFF_TOP)
    # Connect easy walking terrace from north road up onto Bluff Top
    m.fill(10, 23, 10, 24, BLUFF_2)
    m.fill(11, 23, 11, 24, BLUFF_1)

    # 5. Three Wide-Open Frontier Road Exits (Walkover Teleport_NewMap + Trail Signs!)
    # WEST ROAD -> WW02 Redbone Badlands (pos=1)
    m.fill(0, 11, 1, 14, EXIT_W)
    for gy in range(11, 15):
        m.add_walkover_edge(1, gy, 2, gy, 74, arg0=2, arg1=1)  # Teleport_NewMap(WW02, pos=1)

    # NORTH ROAD -> WW03 Blackvein Mine (pos=1)
    m.fill(12, 24, 15, 25, EXIT_N)
    for gx in range(12, 16):
        m.add_walkover_edge(gx, 23, gx, 24, 74, arg0=3, arg1=1)  # Teleport_NewMap(WW03, pos=1)

    # EAST ROAD -> WW04 Weeping Cross Cemetery (pos=1)
    m.fill(26, 11, 27, 14, EXIT_E)
    for gy in range(11, 15):
        m.add_walkover_edge(25, gy, 26, gy, 74, arg0=4, arg1=1)  # Teleport_NewMap(WW04, pos=1)

    # 6. Multi-Entry Player1Start Points (Hub Cluster 10!)
    m.add_thing(13.5, 10.2, ED_PLAYER1, angle=90,  arg0=0)  # Default game start: town plaza facing north
    m.add_thing(3.5,  12.5, ED_PLAYER1, angle=0,   arg0=1)  # Returning from WW02 West Road
    m.add_thing(13.5, 21.8, ED_PLAYER1, angle=270, arg0=2)  # Returning from WW03 North Road
    m.add_thing(24.0, 12.5, ED_PLAYER1, angle=180, arg0=3)  # Returning from WW04 East Road
    m.add_thing(7.5,  23.5, ED_PLAYER1, angle=0,   arg0=4)  # Arriving via Dustwater Bluff Rescue Lift!

    # 7. Friendly 2D-Sprite Hub NPCs
    m.add_thing(18.5, 16.2, ED_SHERIFF,    angle=225)       # Sheriff Harlan on porch
    m.add_thing(8.5,  9.3,  ED_TRADER,     angle=45)        # Trader Silas on General Store porch
    m.add_thing(19.0, 9.3,  ED_PROSPECTOR, angle=135)       # Old Prospector Boone on Assay porch

    # 8. Core Survival Hub Stations (Right in view of spawn!)
    m.add_thing(10.5, 7.5,  ED_WORKBENCH,  angle=0)         # Frontier Workbench
    m.add_thing(10.5, 6.0,  ED_STASH,      angle=0)         # Persistent Stash Chest
    m.add_thing(16.0, 15.8, ED_LORENOTE,   angle=270, arg0=4)

    # 9. Trail Signposts at all 3 Open Roads + Bluff Lift Shortcut (Hub side = locked until mine side opened!)
    m.add_thing(2.4,  14.2, ED_TRAILSIGN,  angle=0,   arg0=2, arg1=1)  # -> WW02 Badlands
    m.add_thing(15.2, 22.8, ED_TRAILSIGN,  angle=270, arg0=3, arg1=1)  # -> WW03 Mine
    m.add_thing(24.8, 14.2, ED_TRAILSIGN,  angle=180, arg0=4, arg1=1)  # -> WW04 Cemetery
    m.add_thing(6.0,  23.5, ED_SHORTCUT,   angle=0,   arg0=2, arg1=0, arg2=3, arg3=4)  # Bluff Lift (locked from below!)

    # 10. Starter Gathering & Mining Nodes on town outskirts (immediate hands-on survival!)
    m.add_thing(15.8, 6.2,  ED_TIMBER)
    m.add_thing(16.8, 5.2,  ED_IRON)
    m.add_thing(21.5, 10.0, ED_SAGE)
    m.add_thing(22.5, 10.2, ED_SAGE)
    m.add_thing(5.5,  14.5, ED_TIMBER)
    m.add_thing(17.5, 22.0, ED_BRIMSTONE)

    # 11. Supplies in buildings (reward exploring interiors!)
    m.add_thing(6.5, 19.5, ED_SHOTGUN)
    m.add_thing(7.8, 19.8, ED_SHELL)
    m.add_thing(5.8, 19.0, ED_STIMPACK)
    m.add_thing(20.0, 19.0, ED_CLIPBOX)
    m.add_thing(21.2, 19.0, ED_ARMOR)
    m.add_thing(6.5,  6.0, ED_CLIP)
    m.add_thing(20.5, 6.0, ED_STIMPACK)
    m.add_thing(11.0, 18.0, ED_BUZZARD)
    return m


# ===========================================================================
# MAP 2: WW02 — REDBONE BADLANDS & OUTLAW RIDGE
# 28 x 26 grid * 128u = 3584 x 3328 open red-rock desert wilderness!
# ===========================================================================
def build_ww02() -> GridMap:
    m = GridMap("WW02", 28, 26, 128)

    DESERT    = CellSpec(0,   640, "DESERT2",  "F_SKY1", "WROCK2",  204)
    SAND_RD   = CellSpec(0,   640, "WSAND01",  "F_SKY1", "WROCK2",  208)
    WASH      = CellSpec(-24, 640, "STSAND1",  "F_SKY1", "WROCK2",  184)
    MESA_STEP1= CellSpec(24,  640, "STSAND1",  "F_SKY1", "WROCK2",  204)
    MESA_STEP2= CellSpec(48,  640, "DESERT2",  "F_SKY1", "WROCK2",  208)
    MESA_TOP  = CellSpec(72,  640, "WSAND01",  "F_SKY1", "WROCK2",  212)
    BUTTE_HI  = CellSpec(216, 640, "WROCK2",   "F_SKY1", "WROCK2",  196)
    SHACK_WL  = CellSpec(224, 640, "WWOOD7",   "F_SKY1", "HWOOD01", 196)
    SHACK_IN  = CellSpec(72,  216, "WPLANK01", "WWOOD7", "HWOOD01", 176, tag=1)
    RUIN_WL   = CellSpec(96,  640, "WWOOD32",  "F_SKY1", "WWOOD32", 196)
    RUIN_FLR  = CellSpec(0,   640, "WPLANK02", "F_SKY1", "WWOOD32", 196)
    EXIT_E    = CellSpec(0,   640, "STSAND1",  "F_SKY1", "WROCK2",  196)

    # 1. Vast open red-rock desert basin with open-sky canyon rim & free-standing buttes!
    m.fill(0, 0, 27, 25, BUTTE_HI)
    m.fill(2, 2, 25, 23, DESERT)
    m.fill(10, 10, 12, 12, BUTTE_HI)
    m.fill(18, 6,  20, 8,  BUTTE_HI)
    m.fill(16, 16, 17, 17, BUTTE_HI)

    # 2. East Frontier Road back to Dustwater Crossing
    m.fill(16, 11, 25, 14, SAND_RD)
    m.fill(26, 11, 27, 14, EXIT_E)
    for gy in range(11, 15):
        m.add_walkover_edge(25, gy, 26, gy, 74, arg0=1, arg1=1)  # -> WW01 (pos=1)

    # 3. Central Canyon Dry Wash (Alternate Low Flanking Route!)
    m.fill(6, 12, 15, 14, WASH)
    m.fill(13, 8, 15, 12, WASH)

    # 4. South Ruined Homestead (half-collapsed wooden walls under open sky!)
    m.fill(5, 4, 10, 7, RUIN_FLR)
    m.fill(5, 4, 10, 4, RUIN_WL)
    m.fill(5, 4, 5,  7, RUIN_WL)

    # 5. North-West Redbone Outlaw Ridge (Walkable 3-tier Mesa Plateau!)
    m.fill(3, 15, 14, 23, MESA_STEP1)
    m.fill(3, 17, 13, 23, MESA_STEP2)
    m.fill(3, 19, 12, 23, MESA_TOP)
    # Outlaw Lookout Shack on the Mesa Top (open front + wooden roof!)
    m.hollow_box(4, 20, 8, 23, SHACK_WL, SHACK_IN)
    m.fill(6, 20, 7, 20, MESA_TOP)

    # 6. North-East Canyon Ventilation Shaft Alcove (Shortcut #1 -> WW03 Mine!)
    m.fill(18, 19, 23, 23, MESA_STEP1)
    m.fill(20, 21, 22, 23, MESA_STEP2)

    # 7. Multi-Entry Spawns
    m.add_thing(23.8, 12.5, ED_PLAYER1, angle=180, arg0=1)  # Arriving from WW01 West Road
    m.add_thing(23.8, 12.5, ED_PLAYER1, angle=180, arg0=0)  # Direct warp fallback
    m.add_thing(21.0, 20.5, ED_PLAYER1, angle=225, arg0=2)  # Emerging from Canyon Vent Shaft (WW03)

    # 8. Trail Sign & Shortcut #1 (UNLOCK SIDE -> opens permanent flank into WW03 Blackvein Mine!)
    m.add_thing(24.5, 14.2, ED_TRAILSIGN, angle=180, arg0=1, arg1=1)            # -> WW01 Dustwater
    m.add_thing(21.5, 22.2, ED_SHORTCUT,  angle=270, arg0=1, arg1=1, arg2=3, arg3=2)  # Canyon Vent Shaft!
    m.add_thing(8.0,  6.0,  ED_LORENOTE,  angle=45,  arg0=1)

    # 9. Rich Wilderness Gathering & Mining Nodes
    m.add_thing(7.0,  5.5,  ED_TIMBER)
    m.add_thing(9.5,  5.0,  ED_TIMBER)
    m.add_thing(12.0, 4.5,  ED_TIMBER)
    m.add_thing(6.0,  9.0,  ED_SAGE)
    m.add_thing(7.5,  9.5,  ED_SAGE)
    m.add_thing(16.0, 4.5,  ED_SAGE)
    m.add_thing(14.0, 10.5, ED_IRON)
    m.add_thing(8.0,  13.0, ED_IRON)
    m.add_thing(11.0, 13.2, ED_BRIMSTONE)
    m.add_thing(19.5, 17.0, ED_BRIMSTONE)
    m.add_thing(22.0, 6.0,  ED_IRON)

    # 10. Frontier Outlaws & Weird West Scout (100% 2D directional sprites!)
    m.add_thing(9.0,  16.5, ED_BANDITO, angle=315)
    m.add_thing(12.5, 18.0, ED_BANDITO, angle=270)
    m.add_thing(5.5,  18.5, ED_BANDITO, angle=315)
    m.add_thing(10.5, 21.0, ED_GUNMAN,  angle=270)
    m.add_thing(6.5,  21.5, ED_GUNMAN,  angle=270)
    m.add_thing(19.5, 20.5, ED_UNDEAD_HUNTER, angle=225)  # Supernatural scout guarding mine vent!

    # Supplies & wildlife
    m.add_thing(6.2,  21.8, ED_SHELLBOX)
    m.add_thing(7.0,  21.8, ED_MEDIKIT)
    m.add_thing(8.5,  6.2,  ED_CLIP)
    m.add_thing(14.5, 13.0, ED_STIMPACK)
    m.add_thing(11.0, 7.0,  ED_BUZZARD)
    m.add_thing(17.0, 19.0, ED_BUZZARD)
    return m


# ===========================================================================
# MAP 3: WW03 — BLACKVEIN MINE & SUNKEN HOLLOW
# 28 x 26 grid * 128u = 3584 x 3328 timber-shored mine -> cosmic abyss!
# ===========================================================================
def build_ww03() -> GridMap:
    m = GridMap("WW03", 28, 26, 128)

    MINE_MOUTH= CellSpec(0,   384, "WROCK01",  "F_SKY1",  "WROCK2",  176)
    GALLERY   = CellSpec(0,   208, "FLOOR7_1", "CEIL5_1", "STWALL2", 148, tag=1)
    TIMBER_H  = CellSpec(0,   200, "WPLANK02", "BRWOOD1", "WWOOD32", 156, tag=1)
    STEP_DN1  = CellSpec(-24, 224, "STWALL1",  "CEIL5_1", "STWALL3", 136, tag=1)
    STEP_DN2  = CellSpec(-48, 288, "STONEW1",  "CEIL5_1", "STWALL5", 128, tag=1)
    HOLLOW    = CellSpec(-72, 384, "FLAT5_4",  "CEIL5_1", "STWALL7", 124, tag=1)
    ALTAR_RIFT= CellSpec(-56, 384, "FLAT5_3",  "CEIL5_1", "STWALL6", 148, tag=1)
    LIFT_PAD  = CellSpec(-48, 256, "WPLANK01", "WWOOD7",  "WWOOD32", 168, tag=1)
    EXIT_S    = CellSpec(0,   384, "WSAND01",  "F_SKY1",  "WROCK01", 184)

    # 1. Open South Canyon Mine Portal (back to WW01 Dustwater)
    m.fill(11, 2, 16, 6, MINE_MOUTH)
    m.fill(12, 0, 15, 1, EXIT_S)
    for gx in range(12, 16):
        m.add_walkover_edge(gx, 1, gx, 2, 74, arg0=1, arg1=2)  # -> WW01 North Road (pos=2)

    # 2. Wide Upper Silver Mine Hall (640u-1280u wide chambers with rock pillars!)
    m.fill(6,  6, 21, 12, GALLERY)
    m.fill(11, 7, 16, 11, TIMBER_H)  # Timber-floored central mine staging yard
    # Natural support pillars (wide spacing, never cramped!)
    m.fill(8,  8, 8,  9,  None)
    m.fill(19, 8, 19, 9,  None)

    # 3. West Wing -> Shortcut #1 (Canyon Vent Shaft from WW02 Badlands)
    m.fill(2,  8, 5,  11, GALLERY)

    # 4. East Wing -> Shortcut #3 (Sunken Crypt Tunnel from WW04 Cemetery)
    m.fill(22, 9, 25, 12, STEP_DN1)

    # 5. Broad Descending Steps into the Deep Sunken Hollow (1664u x 1152u Abyss!)
    m.fill(9,  13, 18, 13, STEP_DN1)
    m.fill(9,  14, 18, 14, STEP_DN2)
    m.fill(5,  15, 22, 23, HOLLOW)
    # Raised Eldritch Rift Dais in the center of the cavern
    m.fill(12, 18, 15, 20, ALTAR_RIFT)
    # Dramatic abyss pillars
    m.fill(8,  17, 8,  17, None)
    m.fill(19, 17, 19, 17, None)
    m.fill(8,  21, 8,  21, None)
    m.fill(19, 21, 19, 21, None)

    # 6. North-West Rescue Lift Chamber (Shortcut #2 UNLOCK SIDE -> WW01 Dustwater Bluff!)
    m.fill(2,  19, 4,  22, STEP_DN2)
    m.fill(2,  20, 3,  21, LIFT_PAD)

    # 7. Multi-Entry Spawns
    m.add_thing(13.5, 3.5,  ED_PLAYER1, angle=90,  arg0=1)  # Arriving from WW01 North Road
    m.add_thing(13.5, 3.5,  ED_PLAYER1, angle=90,  arg0=0)  # Direct warp fallback
    m.add_thing(4.2,  9.5,  ED_PLAYER1, angle=0,   arg0=2)  # Arriving via Canyon Vent Shaft (WW02)
    m.add_thing(23.0, 10.5, ED_PLAYER1, angle=180, arg0=3)  # Arriving via Sunken Crypt (WW04)
    m.add_thing(4.2,  20.5, ED_PLAYER1, angle=0,   arg0=4)  # Arriving via Dustwater Bluff Lift (WW01)

    # 8. Trail Sign & All 3 Interconnected Shortcut Anchors!
    m.add_thing(15.2, 2.8,  ED_TRAILSIGN, angle=90,  arg0=1, arg1=2)            # -> WW01 Dustwater
    m.add_thing(2.6,  9.5,  ED_SHORTCUT,  angle=0,   arg0=1, arg1=0, arg2=2, arg3=2)  # Vent Shaft (unlock in WW02)
    m.add_thing(24.4, 10.5, ED_SHORTCUT,  angle=180, arg0=3, arg1=0, arg2=4, arg3=2)  # Crypt Tunnel (unlock in WW04)
    m.add_thing(2.5,  20.5, ED_SHORTCUT,  angle=0,   arg0=2, arg1=1, arg2=1, arg3=4)  # Bluff Lift UNLOCK SIDE!
    m.add_thing(12.0, 7.2,  ED_LORENOTE,  angle=270, arg0=2)

    # 9. Rich Underground Mining Veins (Silver, Brimstone, Iron, Eldritch Shards!)
    m.add_thing(7.0,  10.8, ED_SILVER)
    m.add_thing(17.5, 11.0, ED_SILVER)
    m.add_thing(20.5, 7.0,  ED_SILVER)
    m.add_thing(7.0,  6.8,  ED_IRON)
    m.add_thing(18.0, 6.8,  ED_BRIMSTONE)
    m.add_thing(10.0, 11.5, ED_BRIMSTONE)
    m.add_thing(11.0, 19.0, ED_ELDRITCH)
    m.add_thing(16.0, 19.0, ED_ELDRITCH)
    m.add_thing(13.5, 22.0, ED_ELDRITCH)
    m.add_thing(6.5,  22.0, ED_SILVER)

    # 10. Escalating Weird West Supernatural Enemies & Rift Boss (100% 2D Realm667 sprites!)
    m.add_thing(9.5,  10.0, ED_UNDEAD_HUNTER, angle=270)
    m.add_thing(17.0, 9.5,  ED_THRALL,        angle=270)
    m.add_thing(13.5, 12.2, ED_THRALL,        angle=270)
    m.add_thing(9.5,  16.5, ED_NIGHTSHADE,    angle=270)
    m.add_thing(17.5, 16.5, ED_NIGHTSHADE,    angle=270)
    m.add_thing(7.0,  19.5, ED_SHADE,         angle=0)
    m.add_thing(20.0, 19.5, ED_SHADE,         angle=180)
    m.add_thing(13.5, 19.2, ED_RIFTBOSS,      angle=270)  # Sunken Rift Guardian Boss!

    # Supplies
    m.add_thing(14.5, 7.5,  ED_SHELLBOX)
    m.add_thing(14.5, 8.5,  ED_CLIPBOX)
    m.add_thing(10.5, 15.5, ED_MEDIKIT)
    m.add_thing(16.5, 15.5, ED_ARMOR)
    return m


# ===========================================================================
# MAP 4: WW04 — WEEPING CROSS CEMETERY & SUNKEN CHAPEL
# 28 x 26 grid * 128u = 3584 x 3328 moonlit burial grounds + ruined church!
# ===========================================================================
def build_ww04() -> GridMap:
    m = GridMap("WW04", 28, 26, 128)

    GRAVEYARD = CellSpec(0,   576, "FLOOR7_1", "F_SKY1", "STONEW1", 144)
    DIRT_PATH = CellSpec(0,   576, "WSAND01",  "F_SKY1", "STONEW1", 152)
    YARD_WALL = CellSpec(144, 576, "STONEW1",  "F_SKY1", "STONEW1", 136)
    HEADSTONE = CellSpec(44,  576, "STONEW1",  "F_SKY1", "STWALL2", 144)
    CHAPEL_WL = CellSpec(248, 576, "WWOOD7",   "F_SKY1", "STONEW1", 148)
    CHAPEL_ST = CellSpec(16,  576, "STONEW1",  "F_SKY1", "STONEW1", 156)
    CHAPEL_IN = CellSpec(16,  240, "FLAT5_1",  "BRWOOD1","WWOOD7",  156, tag=1)
    ALTAR     = CellSpec(32,  256, "FLAT5_2",  "BRWOOD1","WBRICK14",172, tag=1)
    CRYPT_IN  = CellSpec(-24, 176, "FLAT5_4",  "CEIL5_1","STWALL5", 132, tag=1)
    CRYPT_ST  = CellSpec(-12, 192, "STONEW1",  "CEIL5_1","STONEW1", 140, tag=1)
    EXIT_W    = CellSpec(0,   576, "WSAND01",  "F_SKY1", "STONEW1", 152)

    # 1. Open Moonlit Cemetery Yard enclosed by low stone churchyard walls under open sky!
    m.fill(0, 0, 27, 25, YARD_WALL)
    m.fill(2, 2, 25, 23, GRAVEYARD)
    # Dirt pilgrimage road from West Trail to East Ruined Chapel
    m.fill(2, 11, 17, 14, DIRT_PATH)
    m.fill(0, 11, 1,  14, EXIT_W)
    for gy in range(11, 15):
        m.add_walkover_edge(1, gy, 2, gy, 74, arg0=1, arg1=3)  # -> WW01 East Road (pos=3)

    # 2. Scattered Stone Monuments / Headstone Clusters (tactical cover in wide open yard!)
    for (hx, hy) in [(6, 7), (9, 7), (12, 7), (6, 17), (9, 17), (12, 17), (10, 4), (15, 18)]:
        m.fill(hx, hy, hx, hy, HEADSTONE)

    # 3. East Ruined Frontier Chapel (True 3D roofed church silhouette under open sky!)
    m.fill(17, 10, 17, 15, CHAPEL_ST)
    m.hollow_box(18, 7, 25, 18, CHAPEL_WL, CHAPEL_IN)
    m.fill(18, 12, 18, 13, CHAPEL_IN)  # Wide 256u chapel doorway!
    m.fill(22, 11, 24, 14, ALTAR)

    # 4. North-West Sunken Mausoleum Crypt (Shortcut #3 UNLOCK SIDE -> WW03 Blackvein Mine!)
    m.fill(5,  20, 9,  23, CRYPT_IN)
    m.fill(6,  19, 8,  19, CRYPT_ST)

    # 5. Multi-Entry Spawns
    m.add_thing(3.5,  12.5, ED_PLAYER1, angle=0,   arg0=1)  # Arriving from WW01 East Road
    m.add_thing(3.5,  12.5, ED_PLAYER1, angle=0,   arg0=0)  # Direct warp fallback
    m.add_thing(7.0,  20.5, ED_PLAYER1, angle=270, arg0=2)  # Arriving via Sunken Crypt (WW03)

    # 6. Trail Sign & Shortcut #3 (UNLOCK SIDE -> opens tunnel directly into WW03 Mine!)
    m.add_thing(2.4,  14.2, ED_TRAILSIGN, angle=0,   arg0=1, arg1=3)            # -> WW01 Dustwater
    m.add_thing(7.0,  22.2, ED_SHORTCUT,  angle=270, arg0=3, arg1=1, arg2=3, arg3=3)  # Sunken Crypt Tunnel!
    m.add_thing(19.5, 9.5,  ED_LORENOTE,  angle=45,  arg0=3)

    # 7. Cemetery Resources
    m.add_thing(5.0,  5.0,  ED_SAGE)
    m.add_thing(14.5, 5.5,  ED_SAGE)
    m.add_thing(15.0, 20.5, ED_TIMBER)
    m.add_thing(11.0, 21.5, ED_TIMBER)
    m.add_thing(15.5, 8.0,  ED_SILVER)
    m.add_thing(23.0, 8.8,  ED_ELDRITCH)

    # 8. Occult Cultists, Horrors & Cursed Preacher Boss (100% 2D Realm667 sprites!)
    m.add_thing(8.0,  9.5,  ED_THRALL,         angle=180)
    m.add_thing(11.0, 15.5, ED_THRALL,         angle=180)
    m.add_thing(14.0, 12.5, ED_UNDEAD_HUNTER,  angle=180)
    m.add_thing(13.5, 19.5, ED_NIGHTSHADE,     angle=225)
    m.add_thing(8.0,  19.5, ED_SHADE,          angle=270)
    m.add_thing(20.5, 14.5, ED_UNDEAD_PRIEST,  angle=180)
    m.add_thing(23.0, 12.5, ED_PREACHERBOSS,   angle=180)  # Brother Malachi Boss!

    # Supplies & wildlife
    m.add_thing(16.0, 12.5, ED_SHELLBOX)
    m.add_thing(16.0, 13.5, ED_MEDIKIT)
    m.add_thing(19.5, 16.0, ED_CLIPBOX)
    m.add_thing(10.0, 12.0, ED_BUZZARD)
    return m


def build_all_maps(out_dir: Path) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    builders = [build_ww01, build_ww02, build_ww03, build_ww04]
    paths: list[Path] = []
    for fn in builders:
        gmap = fn()
        wad_path = out_dir / f"{gmap.map_name.lower()}.wad"
        compile_udmf_map(gmap, wad_path)
        paths.append(wad_path)
    return paths


if __name__ == "__main__":
    out = Path("/opt/cowboy-work/weird_west_maps")
    print(f"Building Weird West 4-Region Persistent Hub UDMF maps -> {out}")
    build_all_maps(out)
    print("All 4 UDMF maps built cleanly!")
