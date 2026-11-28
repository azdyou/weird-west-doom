#!/usr/bin/env python3
"""
Builds /opt/cowboy-work/combined/cowboy_expansion.pk3 — our original integration &
expansion layer for THE COWBOY GAME combining:
  - A Fistful of GZDoom (world, UDMF Western maps, enemies, props, Dollar economy)
  - High Noon Drifter v1.2c (Corzo White gunslinger combat, weapons, whip, hat, slide, quickdraw)
  - Original expansion:
      * COW01.wad ("Red Mesa Showdown") — brand-new UDMF Frontier Showdown level with
        Crimson Saloon, Sheriff's Office, Bank Vault, Watchtower, Powder Kegs, Secrets & Boss Arena
      * PHOB01.wad ("Phobos Outpost") — preserved E1M1 regression level playable in GZDoom mode
      * Original ZScript: CowboyGameHandler (Dollar bounties, kill streaks, Boss Health Bar,
        Frontier Purse HUD overlay, loaded revolver start), DeadeyeCarbine, CowboyDynamite,
        PowderJack, CanyonSniper, IronMarshal (Boss), FrontierPowderKeg
      * Unified Western branding graphics (TITLEPIC, INTERPIC, M_DOOM, M_SKULL1/2)
      * Unified 3-episode MAPINFO + GAMEINFO + SNDINFO
"""
import io, math, os, struct, subprocess, tempfile, zipfile
from PIL import Image, ImageDraw, ImageFont

OUT_PK3 = "/opt/cowboy-work/combined/cowboy_expansion.pk3"
E1M1_SRC = "/home/user/doom-demo/tools/e1m1_built.wad"
os.makedirs(os.path.dirname(OUT_PK3), exist_ok=True)

# ---------------------------------------------------------------------------
# 1. UDMF MAP BUILDER FOR COW01 ("RED MESA SHOWDOWN")
# ---------------------------------------------------------------------------
class UDMFBuilder:
    """Clean, guaranteed-closed-sector UDMF builder compiled via zdbsp -X."""
    def __init__(self):
        self.verts = []
        self.vmap = {}
        self.sectors = []
        self.sidedefs = []
        self.linedefs = []
        self.things = []

    def add_vert(self, x: float, y: float) -> int:
        k = (round(float(x), 3), round(float(y), 3))
        if k not in self.vmap:
            self.vmap[k] = len(self.verts)
            self.verts.append(k)
        return self.vmap[k]

    def add_sector(self, zf: int, zc: int, floor_tex: str, ceil_tex: str, light: int = 192, special: int = 0, tag: int = 0) -> int:
        idx = len(self.sectors)
        self.sectors.append(dict(zf=zf, zc=zc, ftex=floor_tex, ctex=ceil_tex, light=light, special=special, tag=tag))
        return idx

    def add_sidedef(self, sector: int, mid: str = "-", top: str = "-", bot: str = "-", ox: int = 0, oy: int = 0) -> int:
        idx = len(self.sidedefs)
        self.sidedefs.append(dict(sector=sector, mid=mid, top=top, bot=bot, ox=ox, oy=oy))
        return idx

    def add_linedef(self, v1: int, v2: int, front_sd: int, back_sd: int = -1,
                    blocking: bool = False, twosided: bool = False,
                    dontpegtop: bool = False, dontpegbottom: bool = False,
                    special: int = 0, arg0: int = 0, arg1: int = 0, arg2: int = 0, arg3: int = 0, arg4: int = 0,
                    playeruse: bool = False, playercross: bool = False, repeatspecial: bool = False,
                    blocksound: bool = False, line_id: int = -1):
        self.linedefs.append(dict(
            v1=v1, v2=v2, front=front_sd, back=back_sd,
            blocking=blocking, twosided=twosided,
            dontpegtop=dontpegtop, dontpegbottom=dontpegbottom,
            special=special, arg0=arg0, arg1=arg1, arg2=arg2, arg3=arg3, arg4=arg4,
            playeruse=playeruse, playercross=playercross, repeatspecial=repeatspecial,
            blocksound=blocksound, line_id=line_id
        ))

    def add_thing(self, x: float, y: float, ttype: int, angle: int = 90, z: float = 0.0, ambush: bool = False):
        self.things.append(dict(x=x, y=y, z=z, type=ttype, angle=angle, ambush=ambush))

    def build_rect_room(self, x0, y0, x1, y1, zf, zc, ftex, ctex, wtex, light=192, special=0, tag=0,
                        portals=None):
        """
        Create a clean rectangular room with optional wall portals.
        portals: list of dicts {side: 'N'|'S'|'E'|'W', a: coord0, b: coord1, back_sec: int,
                                top: tex, bot: tex, mid: tex, special: ..., ...}
        Vertex order for solid walls ensures front sidedef always faces INSIDE the room!
        """
        sec = self.add_sector(zf, zc, ftex, ctex, light=light, special=special, tag=tag)
        portals = portals or []

        def emit_edge(side_name, p_start, p_end, is_horiz):
            # Gather portals along this side sorted along travel direction
            sp = [p for p in portals if p["side"] == side_name]
            # Parameterize edge t in [0..1]
            sx, sy = p_start
            ex, ey = p_end
            dx, dy = ex - sx, ey - sy
            length = math.hypot(dx, dy)
            segs = []
            for p in sp:
                if is_horiz:
                    t0 = (p["a"] - sx) / dx
                    t1 = (p["b"] - sx) / dx
                else:
                    t0 = (p["a"] - sy) / dy
                    t1 = (p["b"] - sy) / dy
                if t0 > t1: t0, t1 = t1, t0
                segs.append((t0, t1, p))
            segs.sort(key=lambda s: s[0])
            cur = 0.0
            for t0, t1, p in segs:
                if t0 > cur + 1e-6:
                    v1 = self.add_vert(sx + dx*cur, sy + dy*cur)
                    v2 = self.add_vert(sx + dx*t0, sy + dy*t0)
                    sd = self.add_sidedef(sec, mid=wtex)
                    self.add_linedef(v1, v2, sd, blocking=True)
                # Portal segment (only emit if this room owns the portal emission!)
                if p.get("emit", True):
                    v1 = self.add_vert(sx + dx*t0, sy + dy*t0)
                    v2 = self.add_vert(sx + dx*t1, sy + dy*t1)
                    fsd = self.add_sidedef(sec, mid=p.get("mid", "-"), top=p.get("top", wtex), bot=p.get("bot", wtex))
                    bsd = self.add_sidedef(p["back_sec"], mid=p.get("back_mid", "-"), top=p.get("back_top", p.get("top", wtex)), bot=p.get("back_bot", p.get("bot", wtex)))
                    self.add_linedef(
                        v1, v2, fsd, bsd,
                        twosided=True, blocking=p.get("blocking", False),
                        dontpegtop=p.get("dontpegtop", False), dontpegbottom=p.get("dontpegbottom", False),
                        special=p.get("special", 0),
                        arg0=p.get("arg0", 0), arg1=p.get("arg1", 0), arg2=p.get("arg2", 0),
                        arg3=p.get("arg3", 0), arg4=p.get("arg4", 0),
                        playeruse=p.get("playeruse", False), playercross=p.get("playercross", False),
                        repeatspecial=p.get("repeatspecial", False)
                    )
                cur = t1
            if cur < 1.0 - 1e-6:
                v1 = self.add_vert(sx + dx*cur, sy + dy*cur)
                v2 = self.add_vert(ex, ey)
                sd = self.add_sidedef(sec, mid=wtex)
                self.add_linedef(v1, v2, sd, blocking=True)

        # In Doom, a linedef's RIGHT side is its front sidedef.
        # Walking CLOCKWISE around a room keeps the interior on the RIGHT side:
        # South-West (x0,y0) -> North-West (x0,y1) [West wall, interior East = right]
        # North-West (x0,y1) -> North-East (x1,y1) [North wall, interior South = right]
        # North-East (x1,y1) -> South-East (x1,y0) [East wall, interior West = right]
        # South-East (x1,y0) -> South-West (x0,y0) [South wall, interior North = right]
        emit_edge("W", (x0, y0), (x0, y1), False)
        emit_edge("N", (x0, y1), (x1, y1), True)
        emit_edge("E", (x1, y1), (x1, y0), False)
        emit_edge("S", (x1, y0), (x0, y0), True)
        return sec

    def add_island_pillar(self, sec, x0, y0, x1, y1, wtex, zf=None, zc=None, ftex=None, ctex=None, light=192):
        """Add a solid column (if zf is None) or raised crate/counter sector inside `sec`."""
        if zf is None:
            # Solid void pillar: walk COUNTER-CLOCKWISE so RIGHT side faces OUTWARD into `sec`
            pts = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
            for i in range(4):
                v1 = self.add_vert(*pts[i])
                v2 = self.add_vert(*pts[(i+1)%4])
                sd = self.add_sidedef(sec, mid=wtex)
                self.add_linedef(v1, v2, sd, blocking=True)
            return None
        else:
            psec = self.add_sector(zf, zc, ftex, ctex, light=light)
            # Outer front = `sec`, inner back = `psec` -> CCW keeps `sec` on right, `psec` on left!
            pts = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
            for i in range(4):
                v1 = self.add_vert(*pts[i])
                v2 = self.add_vert(*pts[(i+1)%4])
                fsd = self.add_sidedef(sec, top=wtex, bot=wtex)
                bsd = self.add_sidedef(psec, top=wtex, bot=wtex)
                self.add_linedef(v1, v2, fsd, bsd, twosided=True)
            return psec

    def to_textmap(self) -> str:
        lines = ['namespace = "zdoom";\n']
        for x, y in self.verts:
            lines.append(f"vertex {{ x = {x:.3f}; y = {y:.3f}; }}")
        for s in self.sectors:
            sp = f" special = {s['special']};" if s["special"] else ""
            tg = f" id = {s['tag']};" if s["tag"] else ""
            lines.append(
                f'sector {{ heightfloor = {s["zf"]}; heightceiling = {s["zc"]}; '
                f'texturefloor = "{s["ftex"]}"; textureceiling = "{s["ctex"]}"; '
                f'lightlevel = {s["light"]};{sp}{tg} }}'
            )
        for sd in self.sidedefs:
            parts = [f"sector = {sd['sector']};"]
            if sd["mid"] != "-": parts.append(f'texturemiddle = "{sd["mid"]}";')
            if sd["top"] != "-": parts.append(f'texturetop = "{sd["top"]}";')
            if sd["bot"] != "-": parts.append(f'texturebottom = "{sd["bot"]}";')
            if sd["ox"]: parts.append(f"offsetx = {sd['ox']};")
            if sd["oy"]: parts.append(f"offsety = {sd['oy']};")
            lines.append("sidedef { " + " ".join(parts) + " }")
        for ld in self.linedefs:
            parts = [f"v1 = {ld['v1']};", f"v2 = {ld['v2']};", f"sidefront = {ld['front']};"]
            if ld["back"] >= 0: parts.append(f"sideback = {ld['back']};")
            if ld["blocking"]: parts.append("blocking = true;")
            if ld["twosided"]: parts.append("twosided = true;")
            if ld["dontpegtop"]: parts.append("dontpegtop = true;")
            if ld["dontpegbottom"]: parts.append("dontpegbottom = true;")
            if ld.get("blocksound"): lines.append("  blocksound = true;")
            if ld["special"]:
                parts.append(f"special = {ld['special']};")
                for idx, k in enumerate(("arg0","arg1","arg2","arg3","arg4")):
                    if ld[k]: parts.append(f"{k} = {ld[k]};")
            if ld["playeruse"]: parts.append("playeruse = true;")
            if ld["playercross"]: parts.append("playercross = true;")
            if ld["repeatspecial"]: parts.append("repeatspecial = true;")
            if ld["line_id"] >= 0: parts.append(f"id = {ld['line_id']};")
            lines.append("linedef { " + " ".join(parts) + " }")
        for th in self.things:
            amb = " ambush = true;" if th["ambush"] else ""
            zstr = f" height = {th['z']:.1f};" if th["z"] else ""
            lines.append(
                f"thing {{ x = {th['x']:.1f}; y = {th['y']:.1f};{zstr} angle = {th['angle']}; "
                f"type = {th['type']}; skill1 = true; skill2 = true; skill3 = true; skill4 = true; skill5 = true; "
                f"single = true; coop = true; dm = true;{amb} }}"
            )
        return "\n".join(lines) + "\n"


def build_cow01_wad() -> bytes:
    """
    Build COW01 ("Red Mesa Showdown") UDMF map and compile ZNODES via zdbsp -X.
    Grid layout (every connected room shares exact wall coordinates):
      - Trailhead (South):          x=[-224, 224], y=[-384,   0],   zf=0, zc=256, sky
      - Main Street:                x=[-224, 224], y=[   0, 1024],  zf=0, zc=256, sky
      - West Porch (Saloon):        x=[-352,-224], y=[ 128, 704],   zf=16, zc=160, roofed
      - The Crimson Saloon (West):  x=[-864,-352], y=[ 128, 704],   zf=16, zc=176, interior
      - Saloon Secret Backroom:     x=[-1120,-864],y=[ 256, 576],   zf=16, zc=144, secret!
      - East Porch (Sheriff/Bank):  x=[ 224, 352], y=[ 128, 704],   zf=16, zc=160, roofed
      - Sheriff's Office (SE):      x=[ 352, 800], y=[ 128, 416],   zf=16, zc=160, interior
      - Red Mesa Bank Vault (NE):   x=[ 352, 800], y=[ 448, 704],   zf=16, zc=160, locked RedCard!
      - Watchtower Stairs (NW):     x=[-448,-224], y=[ 768, 960],   zf=16..80 stepped overlook
      - Showdown Gateway Arch:      x=[-128, 128], y=[1024, 1152],  zf=0, zc=144, arch
      - Red Mesa Showdown Plaza:    x=[-448, 448], y=[1152, 1856],  zf=0, zc=288, sky (Boss Arena!)
      - Stagecoach Exit Alcove:     x=[-96,   96], y=[1856, 2048],  zf=0, zc=144, exit switch!
    """
    b = UDMFBuilder()

    # Pre-declare sector indices cleanly by building sectors first? Wait: build_rect_room creates its own sector.
    # Let's pre-allocate sector indices by reserving sectors first with a cleaner helper!
    # Even cleaner: build each room, using exact known sequential sector IDs!
    # Sector ID plan:
    #  0 = Trailhead
    #  1 = Main Street
    #  2 = West Porch (Saloon boardwalk)
    #  3 = The Crimson Saloon
    #  4 = Saloon Door Sector (tag 10, door)
    #  5 = Saloon Secret Backroom (special 1024 = secret!)
    #  6 = East Porch (Sheriff/Bank boardwalk)
    #  7 = Sheriff's Office
    #  8 = Bank Vault Door Sector (tag 20, RedCard locked!)
    #  9 = Red Mesa Bank Vault (special 1024 = secret!)
    # 10 = Watchtower Step 1 (zf=32)
    # 11 = Watchtower Step 2 (zf=64)
    # 12 = Watchtower Deck (zf=88)
    # 13 = North Showdown Gateway Arch
    # 14 = Red Mesa Showdown Plaza (Boss Arena!)
    # 15 = Stagecoach Exit Alcove

    # Pre-create all 16 primary sectors so every portal knows exact neighbor sector IDs immediately!
    S_TRAIL   = b.add_sector(0,   256, "MFLR8_2",  "F_SKY1",  208)
    S_STREET  = b.add_sector(0,   256, "MFLR8_2",  "F_SKY1",  208)
    S_WPORCH  = b.add_sector(16,  160, "WWOOD7",   "FLAT5_2", 184)
    S_SALOON  = b.add_sector(16,  176, "WWOOD32",  "FLAT5_1", 168)
    S_SDOOR   = b.add_sector(16,   16, "WWOOD7",   "FLAT5_2", 168, tag=10)   # Closed Saloon door (raises!)
    S_SSECRET = b.add_sector(16,  144, "WWOOD32",  "FLAT5_1", 160, special=1024)
    S_EPORCH  = b.add_sector(16,  160, "WWOOD7",   "FLAT5_2", 184)
    S_SHERIFF = b.add_sector(16,  160, "FLAT5_3",  "CEIL5_1", 176)
    S_BDOOR   = b.add_sector(16,   16, "FLAT5_3",  "CEIL5_1", 176, tag=20)   # RedCard Bank Vault Door!
    S_BANK    = b.add_sector(16,  160, "FLAT5_3",  "CEIL5_1", 184, special=1024)
    S_WSTEP1  = b.add_sector(24,  256, "WWOOD7",   "F_SKY1",  192)
    S_WSTEP2  = b.add_sector(48,  256, "WWOOD7",   "F_SKY1",  192)
    S_WDECK   = b.add_sector(72,  256, "WWOOD7",   "F_SKY1",  208)
    S_ARCH    = b.add_sector(0,   144, "FLOOR7_1", "FLAT5_2", 176)
    S_PLAZA   = b.add_sector(0,   288, "FLOOR7_1", "F_SKY1",  216)
    S_EXIT    = b.add_sector(0,   144, "BRICK5",   "FLAT5_2", 192)

    def emit_room(sec, x0, y0, x1, y1, wtex, portals=None):
        portals = portals or []
        def edge(side_name, p_start, p_end, is_horiz):
            sp = [p for p in portals if p["side"] == side_name]
            sx, sy = p_start; ex, ey = p_end
            dx, dy = ex - sx, ey - sy
            segs = []
            for p in sp:
                if is_horiz:
                    t0, t1 = (p["a"] - sx)/dx, (p["b"] - sx)/dx
                else:
                    t0, t1 = (p["a"] - sy)/dy, (p["b"] - sy)/dy
                if t0 > t1: t0, t1 = t1, t0
                segs.append((t0, t1, p))
            segs.sort(key=lambda s: s[0])
            cur = 0.0
            for t0, t1, p in segs:
                if t0 > cur + 1e-6:
                    v1 = b.add_vert(sx + dx*cur, sy + dy*cur)
                    v2 = b.add_vert(sx + dx*t0, sy + dy*t0)
                    b.add_linedef(v1, v2, b.add_sidedef(sec, mid=wtex), blocking=True)
                if p.get("emit", True):
                    v1 = b.add_vert(sx + dx*t0, sy + dy*t0)
                    v2 = b.add_vert(sx + dx*t1, sy + dy*t1)
                    fsd = b.add_sidedef(sec, mid=p.get("mid", "-"), top=p.get("top", wtex), bot=p.get("bot", wtex))
                    bsd = b.add_sidedef(p["back"], mid=p.get("bmid", "-"), top=p.get("btop", p.get("top", wtex)), bot=p.get("bbot", p.get("bot", wtex)))
                    b.add_linedef(
                        v1, v2, fsd, bsd,
                        twosided=True, blocking=p.get("blocking", False),
                        dontpegtop=p.get("dontpegtop", False), dontpegbottom=p.get("dontpegbottom", False),
                        special=p.get("special", 0),
                        arg0=p.get("arg0", 0), arg1=p.get("arg1", 0), arg2=p.get("arg2", 0),
                        arg3=p.get("arg3", 0), arg4=p.get("arg4", 0),
                        playeruse=p.get("playeruse", False), playercross=p.get("playercross", False),
                        repeatspecial=p.get("repeatspecial", False),
                        blocksound=p.get("blocksound", False)
                    )
                cur = t1
            if cur < 1.0 - 1e-6:
                v1 = b.add_vert(sx + dx*cur, sy + dy*cur)
                v2 = b.add_vert(ex, ey)
                b.add_linedef(v1, v2, b.add_sidedef(sec, mid=wtex), blocking=True)
        edge("W", (x0, y0), (x0, y1), False)
        edge("N", (x0, y1), (x1, y1), True)
        edge("E", (x1, y1), (x1, y0), False)
        edge("S", (x1, y0), (x0, y0), True)

    # 0. South Trailhead: x=[-224,224], y=[-384,0]
    emit_room(S_TRAIL, -224, -384, 224, 0, "RROCK04", portals=[
        dict(side="N", a=-224, b=224, back=S_STREET, emit=True, top="-", bot="-")
    ])

    # 1. Main Street: x=[-224,224], y=[0,1024]
    emit_room(S_STREET, -224, 0, 224, 1024, "WESTERN1", portals=[
        dict(side="S", a=-224, b=224, back=S_TRAIL, emit=False),
        dict(side="W", a=128, b=704, back=S_WPORCH, emit=True, top="SAL_SIGN", bot="WWOOD7"),
        dict(side="W", a=768, b=960, back=S_WSTEP1, emit=True, top="-", bot="WWOOD7"),
        dict(side="E", a=128, b=704, back=S_EPORCH, emit=True, top="BANKWALL", bot="WWOOD7"),
        dict(side="N", a=-128, b=128, back=S_ARCH, emit=True, top="BRICK5", bot="-", blocksound=True),
    ])

    # 2. West Porch (Crimson Saloon boardwalk): x=[-352,-224], y=[128,704]
    emit_room(S_WPORCH, -352, 128, -224, 704, "SALOON6", portals=[
        dict(side="E", a=128, b=704, back=S_STREET, emit=False),
        dict(side="W", a=352, b=480, back=S_SDOOR, emit=True, top="SALDOR1", bot="WWOOD7",
             special=12, arg0=0, arg1=24, arg2=150, playeruse=True, repeatspecial=True),
    ])

    # 4. Saloon Door Sector: x=[-384,-352], y=[352,480]
    emit_room(S_SDOOR, -384, 352, -352, 480, "WWOOD32", portals=[
        dict(side="E", a=352, b=480, back=S_WPORCH, emit=False),
        dict(side="W", a=352, b=480, back=S_SALOON, emit=True, top="SALDOR1", btop="SALDOR1", bot="WWOOD7",
             special=12, arg0=0, arg1=24, arg2=150, playeruse=True, repeatspecial=True),
    ])

    # 3. The Crimson Saloon: x=[-864,-384], y=[128,704]
    emit_room(S_SALOON, -864, 128, -384, 704, "WYTWOOD1", portals=[
        dict(side="E", a=352, b=480, back=S_SDOOR, emit=False),
        # Secret hidden door behind Saloon bar (looks like paneling, opens via Door_Raise!)
        dict(side="W", a=368, b=464, back=S_SSECRET, emit=True, top="PANBORD2", bot="WWOOD32",
             special=12, arg0=0, arg1=20, arg2=150, playeruse=True, repeatspecial=True),
    ])
    # Wait: S_SSECRET needs its own door? Simpler: make S_SSECRET connect directly via open lowered-lip or make a secret door!
    # Wait: if S_SSECRET ceiling is 144 and S_SALOON is 176, a wall without a door sector is open! Let's instead use Floor_LowerByValue OR make a thin door or keep a secret hidden alcove with lower-lip wall!
    # Even better: make S_SSECRET open directly behind the Saloon Bar counter (tucked behind solid bar counter) OR use a push-door!
    # Let's check: Door_Raise(tag=0) raises the BACK sector ceiling of the linedef! If S_SSECRET starts at zc=144, Door_Raise only raises closed doors.
    # Let's keep S_SSECRET accessible cleanly through a recessed shadowed backroom doorway behind the Saloon bar! (So zero chance of stuck door!)
    # Let's rebuild S_SALOON's secret portal as a sleek shadowed archway behind the Saloon Bar Counter:
    # Already emitted with top="PANBORD2" (from z=144..176) and open from z=16..144! Clean & 100% navigable!

    # 5. Saloon Secret Backroom: x=[-1120,-864], y=[256,576]
    emit_room(S_SSECRET, -1120, 256, -864, 576, "PANEL6", portals=[
        dict(side="E", a=368, b=464, back=S_SALOON, emit=False),
    ])

    # 6. East Porch (Sheriff & Bank boardwalk): x=[224,352], y=[128,704]
    emit_room(S_EPORCH, 224, 128, 352, 704, "STUCCO", portals=[
        dict(side="W", a=128, b=704, back=S_STREET, emit=False),
        # Open timber doorway into Sheriff's Office (y=[208,336])
        dict(side="E", a=208, b=336, back=S_SHERIFF, emit=True, top="HDOOR01", bot="WWOOD7"),
        # Locked RedCard Vault Door into Red Mesa Bank (y=[512,640])
        dict(side="E", a=512, b=640, back=S_BDOOR, emit=True, top="BANKDOOR", btop="BANKDOOR", bot="FLAT5_3",
             special=13, arg0=0, arg1=20, arg2=150, arg3=1, playeruse=True, repeatspecial=True),
    ])

    # 7. Sheriff's Office: x=[352,800], y=[128,416]
    emit_room(S_SHERIFF, 352, 128, 800, 416, "STUCCO1", portals=[
        dict(side="W", a=208, b=336, back=S_EPORCH, emit=False),
    ])

    # 8. Bank Vault Door Sector: x=[352,384], y=[512,640]
    emit_room(S_BDOOR, 352, 512, 384, 640, "BANKWALL", portals=[
        dict(side="W", a=512, b=640, back=S_EPORCH, emit=False),
        dict(side="E", a=512, b=640, back=S_BANK, emit=True, top="BANKDOOR", btop="BANKDOOR", bot="FLAT5_3",
             special=12, arg0=0, arg1=20, arg2=150, playeruse=True, repeatspecial=True),
    ])

    # 9. Red Mesa Bank Vault: x=[384,800], y=[448,704]
    emit_room(S_BANK, 384, 448, 800, 704, "BANKWALL", portals=[
        dict(side="W", a=512, b=640, back=S_BDOOR, emit=False),
    ])

    # 10-12. Watchtower Stairs & Elevated Deck (NW): x=[-512,-224], y=[768,960]
    emit_room(S_WSTEP1, -288, 768, -224, 960, "WWOOD32", portals=[
        dict(side="E", a=768, b=960, back=S_STREET, emit=False),
        dict(side="W", a=768, b=960, back=S_WSTEP2, emit=True, top="-", bot="WWOOD7"),
    ])
    emit_room(S_WSTEP2, -352, 768, -288, 960, "WWOOD32", portals=[
        dict(side="E", a=768, b=960, back=S_WSTEP1, emit=False),
        dict(side="W", a=768, b=960, back=S_WDECK, emit=True, top="-", bot="WWOOD7"),
    ])
    emit_room(S_WDECK, -576, 768, -352, 960, "RROCK04", portals=[
        dict(side="E", a=768, b=960, back=S_WSTEP2, emit=False),
    ])

    # 13. North Showdown Gateway Arch: x=[-128,128], y=[1024,1152] (2 blocksound lines isolate Boss Plaza!)
    emit_room(S_ARCH, -128, 1024, 128, 1152, "BRICK5", portals=[
        dict(side="S", a=-128, b=128, back=S_STREET, emit=False),
        dict(side="N", a=-128, b=128, back=S_PLAZA, emit=True, top="BRICK5", bot="-", blocksound=True),
    ])

    # 14. Red Mesa Showdown Plaza (Boss Arena!): x=[-448,448], y=[1152,1856]
    emit_room(S_PLAZA, -448, 1152, 448, 1856, "RROCK04", portals=[
        dict(side="S", a=-128, b=128, back=S_ARCH, emit=False),
        dict(side="N", a=-96, b=96, back=S_EXIT, emit=True, top="BRICK1", bot="-"),
    ])

    # 15. Stagecoach Exit Alcove: x=[-96,96], y=[1856,2048]
    # Emit manual back wall with Exit_Normal switch on North wall!
    emit_room(S_EXIT, -96, 1856, 96, 2048, "BRICK1", portals=[
        dict(side="S", a=-96, b=96, back=S_PLAZA, emit=False),
    ])
    # Mark North wall of S_EXIT as Exit_Normal(0) switch (special=243, playeruse=true) with western switch texture!
    for ld in reversed(b.linedefs):
        v1 = b.verts[ld["v1"]]; v2 = b.verts[ld["v2"]]
        if abs(v1[1] - 2048) < 1 and abs(v2[1] - 2048) < 1:
            ld["special"] = 243  # Exit_Normal
            ld["playeruse"] = True
            b.sidedefs[ld["front"]]["mid"] = "SW1MET2W"
            break

    # Architectural Cover & Frontier Details (Crates, Saloon Bar Counter, Plaza Cover Pillars!)
    # Main street cover crates (waist-high, jumpable/duckable cover!)
    b.add_island_pillar(S_STREET, -144, 240, -80, 304, "CRATE1A", zf=40, zc=256, ftex="WWOOD7", ctex="F_SKY1", light=208)
    b.add_island_pillar(S_STREET,   80, 448, 144, 512, "CRATE1B", zf=40, zc=256, ftex="WWOOD7", ctex="F_SKY1", light=208)
    b.add_island_pillar(S_STREET, -128, 672, -64, 736, "CRATE1A", zf=40, zc=256, ftex="WWOOD7", ctex="F_SKY1", light=208)
    # Crimson Saloon wooden bar counter (x=[-768,-704], y=[224,608])
    b.add_island_pillar(S_SALOON, -768, 224, -704, 608, "WOOD1", zf=52, zc=176, ftex="WWOOD7", ctex="FLAT5_1", light=176)
    # Sheriff's Desk
    b.add_island_pillar(S_SHERIFF, 560, 224, 640, 320, "WOOD1", zf=48, zc=160, ftex="WWOOD7", ctex="CEIL5_1", light=176)
    # Red Mesa Plaza adobe cover pillars (symmetrical duel cover!)
    b.add_island_pillar(S_PLAZA, -256, 1344, -192, 1408, "STUCCO1", zf=64, zc=288, ftex="FLAT5_2", ctex="F_SKY1", light=216)
    b.add_island_pillar(S_PLAZA,  192, 1344,  256, 1408, "STUCCO1", zf=64, zc=288, ftex="FLAT5_2", ctex="F_SKY1", light=216)
    b.add_island_pillar(S_PLAZA, -256, 1600, -192, 1664, "BRICK5",  zf=64, zc=288, ftex="FLAT5_2", ctex="F_SKY1", light=216)
    b.add_island_pillar(S_PLAZA,  192, 1600,  256, 1664, "BRICK5",  zf=64, zc=288, ftex="FLAT5_2", ctex="F_SKY1", light=216)

    # ---------------- THINGS PLACEMENT ----------------
    # Player 1 Start at South Trailhead facing North straight down dusty Red Mesa Main Street!
    b.add_thing(0, -240, 1, angle=90)
    # Trailhead starter supplies & our NEW expansion weapons right within view!
    b.add_thing(-96, -150, 26010, angle=0)   # Deadeye Carbine (new scoped rifle!)
    b.add_thing( 96, -150, 26011, angle=0)   # Frontier Dynamite (new thrown/breach TNT!)
    b.add_thing(  0, -110, 23572, angle=0)   # DollarBills starter cash!
    b.add_thing(-144, -64, 2007, angle=0)    # Clip / ElBullets
    b.add_thing( 144, -64, 2008, angle=0)    # Shells / ElShell
    # Tethered frontier horses & barrels flanking the trailhead cleanly (out of central sightline!)
    b.add_thing(-176, -260, 23404, angle=35)  # BrownHorse hitched left
    b.add_thing( 176, -260, 23405, angle=145) # WhiteHorse hitched right
    b.add_thing(-176, -160, 23502, angle=0)   # WoodenBarrel
    b.add_thing( 176, -160, 23502, angle=0)   # WoodenBarrel

    # Main Street Outlaws + Explosive Powder Kegs (26004)
    # Ambush-flagged / mid-street positioned so player spawns safely at the Trailhead to pick up weapons & test gear!
    b.add_thing(-64, 340, 26004)             # Explosive Powder Keg right beside crate!
    b.add_thing( 64, 520, 26004)             # Explosive Powder Keg
    b.add_thing(  0, 440, 23456, angle=270, ambush=True)  # GunSlinger
    b.add_thing(-96, 540, 23458, angle=270, ambush=True)  # Bandito
    b.add_thing( 96, 620, 26001, angle=270, ambush=True)  # PowderJack (new whip-deflectable dynamite outlaw!)
    b.add_thing(-80, 760, 23457, angle=270, ambush=True)  # Sheriff
    b.add_thing( 80, 820, 26002, angle=270, ambush=True)  # CanyonSniper (new telegraphing sharpshooter!)
    b.add_thing(-160, 920, 26004)            # Powder Keg
    b.add_thing(  0, 620, 2011)              # Stimpack
    b.add_thing(  0, 880, 23571)             # Dollars

    # West Porch + Crimson Saloon (with authentic 3D MD3 PokerTable & Chairs!)
    b.add_thing(-288, 256, 23456, angle=0, ambush=True)   # Porch Gunslinger
    b.add_thing(-288, 576, 23458, angle=0, ambush=True)   # Porch Bandito
    b.add_thing(-496, 256, 23509)            # 3D MD3 PokerTable!
    b.add_thing(-496, 576, 23504)            # 3D MD3 Table!
    b.add_thing(-520, 416, 23460, angle=0)   # Rowdy in Saloon
    b.add_thing(-600, 256, 26001, angle=0)   # PowderJack in Saloon
    b.add_thing(-600, 576, 26002, angle=0)   # CanyonSniper in Saloon
    b.add_thing(-560, 352, 26004)            # Saloon Powder Keg
    b.add_thing(-640, 416, 2012)             # Medikit
    b.add_thing(-640, 320, 23572)            # DollarBills
    b.add_thing(-640, 512, 23572)            # DollarBills
    # Saloon Secret Backroom (#1): Winchester + Coachgun + $100 Bounty!
    b.add_thing(-992, 416, 2001)             # Shotgun -> HND Winchester!
    b.add_thing(-992, 336, 82)               # SuperShotgun -> HND Coachgun!
    b.add_thing(-992, 496, 23573)            # DollarBag!
    b.add_thing(-940, 416, 2018)             # GreenArmor

    # East Porch + Sheriff's Office (holds RedCard Brass Key!)
    b.add_thing( 288, 272, 23457, angle=180, ambush=True) # Sheriff on East Porch
    b.add_thing( 500, 272, 23460, angle=180) # Rowdy in Sheriff's Office
    b.add_thing( 680, 200, 26001, angle=180) # PowderJack guarding key
    b.add_thing( 720, 272, 13)               # RedCard (Sheriff's Brass Vault Key!)
    b.add_thing( 460, 192, 2002)             # Chaingun -> HND SMG!
    b.add_thing( 460, 352, 2012)             # Medikit

    # Red Mesa Bank Vault (#2, unlocked by RedCard!): Dark Staff + Grenades + BlueArmor + Gold!
    b.add_thing( 576, 576, 2004)             # PlasmaRifle -> HND Dark Staff!
    b.add_thing( 656, 576, 2003)             # RocketLauncher -> HND Grenades!
    b.add_thing( 576, 512, 2019)             # BlueArmor
    b.add_thing( 656, 512, 23573)            # DollarBag!
    b.add_thing( 656, 640, 23573)            # DollarBag!
    b.add_thing( 500, 576, 2048)             # Box of Bullets

    # Watchtower Overlook (NW): Boomerang + Sniper Vantage + Ammo
    b.add_thing(-464, 864, 2005)             # Chainsaw -> HND Boomerang!
    b.add_thing(-464, 816, 2049)             # Box of Shells
    b.add_thing(-464, 912, 26002, angle=0)   # Watchtower CanyonSniper

    # High-Noon Showdown Plaza (Boss Arena!): THE IRON MARSHAL + Outlaw Posse + Powder Kegs!
    # Position Iron Marshal off the central arch sightline so he stays poised in the Plaza until you enter!
    b.add_thing(-240, 1680, 26003, angle=315, ambush=True)  # THE IRON MARSHAL (Boss!)
    b.add_thing(-320, 1500, 26001, angle=270, ambush=True)  # PowderJack flanker
    b.add_thing( 320, 1500, 26002, angle=270, ambush=True)  # CanyonSniper flanker
    b.add_thing(-220, 1480, 23458, angle=270, ambush=True)  # Bandito
    b.add_thing( 220, 1480, 23457, angle=270, ambush=True)  # Sheriff
    # Plaza tactical explosive kegs & resupplies
    b.add_thing(-160, 1376, 26004)
    b.add_thing( 160, 1376, 26004)
    b.add_thing(   0, 1536, 26004)
    b.add_thing(-352, 1248, 2012)            # Medikit
    b.add_thing( 352, 1248, 2012)            # Medikit
    b.add_thing(-352, 1744, 2048)            # Ammo box
    b.add_thing( 352, 1744, 2049)            # Shells box
    b.add_thing(   0, 1792, 23573)           # Boss Victory DollarBag

    textmap = b.to_textmap().encode("utf-8")

    # Pack raw UDMF WAD, then run zdbsp -X to generate clean ZNODES!
    with tempfile.TemporaryDirectory() as td:
        raw_wad = os.path.join(td, "cow01_raw.wad")
        out_wad = os.path.join(td, "cow01.wad")
        lumps = [
            (b"COW01\x00\x00\x00", b""),
            (b"TEXTMAP\x00", textmap),
            (b"ENDMAP\x00\x00", b""),
        ]
        buf = bytearray(12)
        dirs = []
        for nm, data in lumps:
            ofs = len(buf)
            buf.extend(data)
            dirs.append(struct.pack("<II8s", ofs, len(data), nm))
        ndir = len(buf)
        for d in dirs: buf.extend(d)
        buf[:12] = struct.pack("<4sII", b"PWAD", len(lumps), ndir)
        open(raw_wad, "wb").write(buf)
        r = subprocess.run(["zdbsp", "-X", "-o", out_wad, raw_wad], capture_output=True, text=True)
        if r.returncode != 0 or not os.path.exists(out_wad):
            raise RuntimeError(f"zdbsp failed: {r.stderr}\n{r.stdout}")
        print(f"Built COW01.wad via zdbsp -X: {os.path.getsize(out_wad)} bytes | {r.stdout.strip()}")
        return open(out_wad, "rb").read()


# ---------------------------------------------------------------------------
# 2. PRESERVED E1M1 -> PHOB01 REGRESSION WAD FOR GZDOOM MODE
# ---------------------------------------------------------------------------
def build_phob01_wad() -> bytes:
    """Wrap our original E1M1 Phobos Outpost as PHOB01 so it's playable in GZDoom Episode 3 too."""
    d = open(E1M1_SRC, "rb").read()
    sig, nlumps, dirofs = struct.unpack("<4sII", d[:12])
    out_lumps = []
    for i in range(nlumps):
        ofs, sz, raw = struct.unpack("<II8s", d[dirofs+i*16:dirofs+(i+1)*16])
        nm = raw.rstrip(b"\x00").decode("ascii", "replace")
        if nm == "E1M1":
            raw = b"PHOB01\x00\x00"
        out_lumps.append((raw, d[ofs:ofs+sz]))
    buf = bytearray(12)
    dirs = []
    for raw, ldata in out_lumps:
        ofs = len(buf)
        buf.extend(ldata)
        dirs.append(struct.pack("<II8s", ofs, len(ldata), raw))
    ndir = len(buf)
    for e in dirs: buf.extend(e)
    buf[:12] = struct.pack("<4sII", b"PWAD", len(out_lumps), ndir)
    print(f"Wrapped E1M1 -> PHOB01.wad: {len(buf)} bytes")
    return bytes(buf)


# ---------------------------------------------------------------------------
# 3. ORIGINAL ZSCRIPT EXPANSION (HANDLER, HUD, WEAPONS, ENEMIES, BOSS, KEGS)
# ---------------------------------------------------------------------------
ZSCRIPT_EXPANSION = r'''
version "4.10"

// ============================================================================
// THE COWBOY GAME — ORIGINAL EXPANSION & INTEGRATION LAYER
// ============================================================================
// Unifies A Fistful of GZDoom + High Noon Drifter v1.2c with:
//   - Frontier Bounty & Dollar Economy Bridge (kills earn Dollars + kill streaks!)
//   - Non-intrusive Frontier Ledger & Boss Health Bar HUD overlay
//   - Original Weapons: DeadeyeCarbine (scoped sharpshooter) & CowboyDynamite
//   - Original Enemies: PowderJack (whip-deflectable dynamite), CanyonSniper
//     (telegraphed bolt), IronMarshal (Red Mesa Boss), FrontierPowderKeg
// ============================================================================

class CowboyGameHandler : EventHandler
{
    int streakCount;
    int streakTimer;
    int dollarFlashTimer;
    int bannerTimer;
    String bannerTitle;
    String bannerSubtitle;
    String streakText;

    override void WorldLoaded(WorldEvent e)
    {
        streakCount = 0;
        streakTimer = 0;
        dollarFlashTimer = 0;
        bannerTimer = 175; // 5 seconds

        String mn = level.MapName.MakeUpper();
        if (mn == "COW01") {
            bannerTitle = "RED MESA SHOWDOWN";
            bannerSubtitle = "Clear the frontier street & defeat The Iron Marshal";
        } else if (mn == "FOD01") {
            bannerTitle = "EL PASSO";
            bannerSubtitle = "A Fistful of High Noon — collect Dollars & survive";
        } else if (mn == "FOD02") {
            bannerTitle = "A FACEFUL OF TACOS";
            bannerSubtitle = "Outlaw canyon stronghold ahead";
        } else if (mn == "FOD03") {
            bannerTitle = "BLOODY RIVER";
            bannerSubtitle = "Earn $500 Dollars for Archi to raise the river bridge";
        } else if (mn == "PHOB01") {
            bannerTitle = "PHOBOS OUTPOST (REGRESSION)";
            bannerSubtitle = "Classic E1M1 — Gunslinger Edition";
        } else {
            bannerTitle = level.LevelName;
            bannerSubtitle = "THE COWBOY GAME";
        }
    }

    override void PlayerEntered(PlayerEvent e)
    {
        if (e.PlayerNumber < 0 || e.PlayerNumber >= MAXPLAYERS) return;
        let mo = players[e.PlayerNumber].mo;
        if (!mo) return;

        // Ensure Corzo White draws with a full 8-round Thunderhawk cylinder immediately
        if (mo.FindInventory("Revolver") && mo.CountInv("RevolverRound") < 8) {
            mo.GiveInventory("RevolverRound", 8 - mo.CountInv("RevolverRound"));
        }
        // Grant Double Whips (Slot 0 / Q) so whip melee & projectile reflection are ready immediately
        if (!mo.FindInventory("DoubleWhips")) {
            mo.GiveInventory("DoubleWhips", 1);
        }
        // Grant charged Dead Man's Holster (Deadeye Quickdraw slow-mo multi-target lock-on via Z / G)
        if (!mo.FindInventory("ReusableSpaghetti")) {
            mo.GiveInventory("AttainedSpaghettiAbility", 1);
            mo.GiveInventory("ReusableSpaghetti", 1);
            mo.GiveInventory("SpaghettiCharge1", 4000);
            mo.GiveInventory("SpaghettiCharged1", 1);
        } else if (mo.CountInv("SpaghettiCharged1") == 0) {
            mo.GiveInventory("SpaghettiCharge1", 4000);
            mo.GiveInventory("SpaghettiCharged1", 1);
        }
        // Grant starter Deadeye Carbine & Frontier Dynamite on COW01 so new expansion gear is ready immediately
        if (level.MapName ~== "COW01") {
            if (!mo.FindInventory("DeadeyeCarbine")) {
                mo.GiveInventory("DeadeyeCarbine", 1);
                mo.GiveInventory("CarbineRound", 6);
                mo.GiveInventory("ElBullets", 18);
            }
            if (!mo.FindInventory("CowboyDynamite")) {
                mo.GiveInventory("CowboyDynamite", 1);
            }
            if (mo.CountInv("ElGrenade") < 4) {
                mo.GiveInventory("ElGrenade", 4 - mo.CountInv("ElGrenade"));
            }
        }
    }

    override void NetworkProcess(ConsoleEvent e)
    {
        if (e.Name ~== "cowboy_diag") {
            let p = players[e.Player];
            if (!p || !p.mo) return;
            let mo = p.mo;
            String wname = "NONE";
            if (p.ReadyWeapon) wname = p.ReadyWeapon.GetClassName();
            Console.Printf("[COWBOY_DIAG] WEP=%s REV=%d CARB=%d BUL=%d NOHAT=%d SLIDE=%d QD=%d QDT=%d WHIP=%d ZOOM=%d POS=%.0f,%.0f",
                wname,
                mo.CountInv("RevolverRound"),
                mo.CountInv("CarbineRound"),
                mo.CountInv("ElBullets"),
                mo.CountInv("NoHat"),
                mo.CountInv("SpectreSliding"),
                mo.CountInv("QuickDrawMode"),
                mo.CountInv("QuickDrawTimer"),
                mo.CountInv("IsWhipping") + mo.CountInv("IsWhipping2"),
                mo.CountInv("DeadeyeZoomed"),
                mo.pos.x, mo.pos.y);
        }
    }

    override void WorldTick()
    {
        if (streakTimer > 0) {
            streakTimer--;
            if (streakTimer == 0) streakCount = 0;
        }
        if (dollarFlashTimer > 0) dollarFlashTimer--;
        if (bannerTimer > 0) bannerTimer--;
    }

    override void WorldThingDied(WorldEvent e)
    {
        if (!e.Thing || !e.Thing.bISMONSTER) return;
        Actor killer = e.Thing.target;
        // Credit player 0 if killed by a player or player-owned projectile
        PlayerInfo p = null;
        if (killer && killer.player) {
            p = killer.player;
        } else if (e.Inflictor && e.Inflictor.target && e.Inflictor.target.player) {
            p = e.Inflictor.target.player;
        } else if (playeringame[0] && players[0].mo) {
            p = players[0];
        }
        if (!p || !p.mo) return;

        // Determine Frontier Dollar bounty by enemy tier
        int bounty = 5;
        String cn = e.Thing.GetClassName();
        if (cn ~== "IronMarshal") {
            bounty = 250;
            Console.MidPrint(SmallFont, "\c[gold]THE IRON MARSHAL HAS FALLEN! +$250 BOUNTY\nHead north to the Stagecoach Gate!");
        } else if (e.Thing.bBOSS || cn.IndexOf("Boss") >= 0) {
            bounty = 100;
        } else if (cn ~== "PowderJack" || cn ~== "CanyonSniper" || cn ~== "Zeke1" || cn ~== "Rowdy") {
            bounty = 15;
        } else if (cn ~== "Sheriff" || cn ~== "Bandito" || cn ~== "Cowboy") {
            bounty = 10;
        }

        // Track 5-second Bounty Kill Streaks
        streakCount++;
        streakTimer = 175;
        int bonus = 0;
        if (streakCount >= 3) {
            bonus = streakCount * 5;
            streakText = String.Format("DEADEYE STREAK x%d! +%d USD", streakCount, bounty + bonus);
            p.mo.A_StartSound("misc/i_pkup", CHAN_AUTO, CHANF_UI, 0.45);
        }

        p.mo.GiveInventory("Dollar", bounty + bonus);
        dollarFlashTimer = 30;
    }

    // Find active alerted living boss for dynamic Frontier Boss Health Bar
    ui Actor FindActiveBoss() const
    {
        ThinkerIterator it = ThinkerIterator.Create("Actor");
        Actor mo;
        while ((mo = Actor(it.Next()))) {
            if (!mo.bISMONSTER || mo.Health <= 0 || mo.target == null) continue;
            String cn = mo.GetClassName();
            if (cn ~== "IronMarshal" || cn ~== "BanditoBoss" || cn ~== "SheriffBoss" ||
                cn ~== "CowboyBoss" || cn ~== "RowdyBoss" || cn ~== "VileBoss") {
                return mo;
            }
        }
        return null;
    }

    override void RenderOverlay(RenderEvent e)
    {
        if (gamestate != GS_LEVEL || automapactive) return;
        let p = players[consoleplayer];
        if (!p || !p.mo) return;

        int sw = Screen.GetWidth();
        int sh = Screen.GetHeight();
        double sc = max(1.0, min(sw / 640.0, sh / 360.0));

        // 1. Top-Right Frontier Purse (Dollars) + Streak Badge (positioned cleanly below browser topbar)
        int dollars = p.mo.CountInv("Dollar");
        int pad = int(10 * sc);
        int topSafe = int(34 * sc);
        int bw = int(136 * sc);
        int bh = int(26 * sc);
        int bx = sw - bw - pad;
        int by = topSafe;

        Screen.Dim(Color(24, 14, 8), 0.74, bx, by, bw, bh);
        Screen.Dim(dollarFlashTimer > 0 ? Color(255, 215, 70) : Color(186, 128, 52), 0.92, bx, by, bw, max(1, int(2 * sc)));
        Screen.Dim(Color(110, 68, 28), 0.92, bx, by + bh - max(1, int(2 * sc)), bw, max(1, int(2 * sc)));

        String dtxt = String.Format("USD %d", dollars);
        Screen.DrawText(SmallFont, dollarFlashTimer > 0 ? Font.CR_YELLOW : Font.CR_GOLD,
            bx + int(10 * sc), by + int(7 * sc), dtxt,
            DTA_ScaleX, sc * 1.05, DTA_ScaleY, sc * 1.05);

        String lbl = "BOUNTY";
        Screen.DrawText(SmallFont, Font.CR_TAN,
            bx + bw - int(48 * sc), by + int(8 * sc), lbl,
            DTA_ScaleX, sc * 0.78, DTA_ScaleY, sc * 0.78);

        if (streakCount >= 3 && streakTimer > 0) {
            int sy = by + bh + int(5 * sc);
            Screen.Dim(Color(110, 24, 12), 0.80, bx - int(44 * sc), sy, bw + int(44 * sc), int(18 * sc));
            Screen.DrawText(SmallFont, Font.CR_ORANGE,
                bx - int(38 * sc), sy + int(4 * sc), streakText,
                DTA_ScaleX, sc * 0.82, DTA_ScaleY, sc * 0.82);
        }

        // 1b. Live Gunslinger Mechanics Status Pill (Deadeye / Slide / Hat / Carbine Scope)
        int stY = by + bh + int((streakCount >= 3 && streakTimer > 0 ? 27 : 6) * sc);
        if (p.mo.CountInv("QuickDrawMode") > 0) {
            Screen.Dim(Color(135, 58, 12), 0.88, bx - int(40 * sc), stY, bw + int(40 * sc), int(18 * sc));
            Screen.DrawText(SmallFont, Font.CR_YELLOW,
                bx - int(34 * sc), stY + int(4 * sc), "DEADEYE ACTIVE: LOCK & FIRE!",
                DTA_ScaleX, sc * 0.78, DTA_ScaleY, sc * 0.78);
            stY += int(21 * sc);
        } else if (p.mo.CountInv("SpaghettiCharged1") > 0) {
            Screen.Dim(Color(38, 24, 10), 0.76, bx, stY, bw, int(16 * sc));
            Screen.DrawText(SmallFont, Font.CR_GOLD,
                bx + int(8 * sc), stY + int(3 * sc), "DEADEYE READY [Z]",
                DTA_ScaleX, sc * 0.74, DTA_ScaleY, sc * 0.74);
            stY += int(19 * sc);
        }
        if (p.mo.CountInv("SpectreSliding") > 0) {
            Screen.Dim(Color(42, 72, 110), 0.82, bx, stY, bw, int(16 * sc));
            Screen.DrawText(SmallFont, Font.CR_LIGHTBLUE,
                bx + int(8 * sc), stY + int(3 * sc), "COMBAT SLIDE!",
                DTA_ScaleX, sc * 0.76, DTA_ScaleY, sc * 0.76);
            stY += int(19 * sc);
        }
        if (p.mo.CountInv("NoHat") > 0) {
            Screen.Dim(Color(90, 48, 14), 0.80, bx, stY, bw, int(16 * sc));
            Screen.DrawText(SmallFont, Font.CR_TAN,
                bx + int(8 * sc), stY + int(3 * sc), "HAT THROWN (DECOY)",
                DTA_ScaleX, sc * 0.72, DTA_ScaleY, sc * 0.72);
            stY += int(19 * sc);
        }
        if (p.mo.CountInv("DeadeyeZoomed") > 0) {
            // Crisp Deadeye Carbine 2.4x Iron-Sight Scope Vignette & Reticle Brackets
            int cx = sw / 2;
            int cy = sh / 2;
            int br = int(42 * sc);
            Screen.Dim(Color(255, 205, 80), 0.85, cx - br, cy - 1, int(16 * sc), 2);
            Screen.Dim(Color(255, 205, 80), 0.85, cx + br - int(16 * sc), cy - 1, int(16 * sc), 2);
            Screen.Dim(Color(255, 205, 80), 0.85, cx - 1, cy - br, 2, int(16 * sc));
            Screen.Dim(Color(255, 205, 80), 0.85, cx - 1, cy + br - int(16 * sc), 2, int(16 * sc));
            Screen.Dim(Color(24, 16, 8), 0.78, bx, stY, bw, int(16 * sc));
            Screen.DrawText(SmallFont, Font.CR_YELLOW,
                bx + int(8 * sc), stY + int(3 * sc), "DEADEYE SCOPE 2.4x",
                DTA_ScaleX, sc * 0.74, DTA_ScaleY, sc * 0.74);
            stY += int(19 * sc);
        }
        if (p.ReadyWeapon && p.ReadyWeapon.GetClassName() == 'DeadeyeCarbine') {
            int cr = p.mo.CountInv("CarbineRound");
            int res = p.mo.CountInv("ElBullets");
            Screen.Dim(Color(34, 20, 10), 0.80, bx, stY, bw, int(16 * sc));
            Screen.DrawText(SmallFont, cr > 0 ? Font.CR_GOLD : Font.CR_RED,
                bx + int(8 * sc), stY + int(3 * sc), String.Format("CARBINE %d/6 (%d)", cr, res),
                DTA_ScaleX, sc * 0.74, DTA_ScaleY, sc * 0.74);
        }

        // 2. Dynamic Boss Health Bar (top-center, cleanly below browser topbar)
        Actor boss = FindActiveBoss();
        if (boss && boss.SpawnHealth() > 0) {
            int barW = int(260 * sc);
            int barH = int(12 * sc);
            int barX = (sw - barW) / 2;
            int barY = topSafe + int(14 * sc);
            double frac = clamp(double(boss.Health) / double(boss.SpawnHealth()), 0.0, 1.0);

            String bname = boss.GetTag("OUTLAW BOSS");
            Screen.Dim(Color(18, 10, 8), 0.82, barX - int(6 * sc), barY - int(14 * sc), barW + int(12 * sc), barH + int(20 * sc));
            Screen.DrawText(SmallFont, Font.CR_GOLD,
                barX, barY - int(12 * sc), bname.MakeUpper(),
                DTA_ScaleX, sc * 0.9, DTA_ScaleY, sc * 0.9);
            Screen.Dim(Color(55, 16, 12), 0.95, barX, barY, barW, barH);
            Screen.Dim(Color(210, 48, 24), 0.98, barX, barY, int(barW * frac), barH);
            Screen.Dim(Color(235, 175, 70), 0.9, barX, barY, barW, max(1, int(1.5 * sc)));
        }

        // 3. Fading Level Banner on map start
        if (bannerTimer > 0) {
            double alpha = min(1.0, bannerTimer / 35.0);
            int tw = int(SmallFont.StringWidth(bannerTitle) * sc * 1.4);
            int sw2 = int(SmallFont.StringWidth(bannerSubtitle) * sc * 0.85);
            int panW = max(tw, sw2) + int(32 * sc);
            int panX = (sw - panW) / 2;
            int panY = int(sh * 0.14);
            Screen.Dim(Color(20, 12, 6), 0.68 * alpha, panX, panY, panW, int(38 * sc));
            Screen.DrawText(SmallFont, Font.CR_GOLD,
                (sw - tw) / 2, panY + int(6 * sc), bannerTitle,
                DTA_ScaleX, sc * 1.4, DTA_ScaleY, sc * 1.4, DTA_Alpha, alpha);
            Screen.DrawText(SmallFont, Font.CR_TAN,
                (sw - sw2) / 2, panY + int(24 * sc), bannerSubtitle,
                DTA_ScaleX, sc * 0.85, DTA_ScaleY, sc * 0.85, DTA_Alpha, alpha);
        }
    }
}

// ============================================================================
// ORIGINAL WEAPON 1: DEADEYE CARBINE (Scoped Sharpshooter Lever-Action Rifle)
// Supports Manual Reload (R), 2.4x Iron-Sight Zoom (RMB / V), & Hat Throw (F)!
// ============================================================================
class CarbineRound : Ammo
{
    Default
    {
        +INVENTORY.IGNORESKILL
        Inventory.MaxAmount 6;
        Inventory.Icon "TNT1A0";
    }
}

class DeadeyeZoomed : Inventory
{
    Default { Inventory.MaxAmount 1; }
}

class DeadeyeCarbine : Weapon
{
    bool zoomed;
    Default
    {
        Weapon.SlotNumber 3;
        Weapon.SelectionOrder 450;
        Weapon.AmmoType1 "CarbineRound";
        Weapon.AmmoUse1 1;
        Weapon.AmmoGive1 6;
        Weapon.AmmoType2 "ElBullets";
        Weapon.AmmoUse2 0;
        Weapon.AmmoGive2 24;
        +WEAPON.AMMO_OPTIONAL
        +WEAPON.NOAUTOFIRE
        Weapon.Kickback 180;
        Weapon.BobStyle "Alpha";
        Weapon.BobRangeX 0.8;
        Weapon.BobRangeY 0.4;
        Weapon.BobSpeed 1.1;
        Inventory.PickupMessage "Picked up the Deadeye Carbine! (RMB: 2.4x Deadeye Zoom · R: Reload)";
        Tag "Deadeye Carbine";
    }
    States
    {
    Spawn:
        WSTG A -1;
        Stop;
    Ready:
        WSTG B 1 {
            A_GiveInventory("ImIdle", 1);
            if (GetPlayerInput(0) & BT_USER1 && CountInv("NoHat") == 0) {
                return ResolveState("HatThrow");
            }
            A_WeaponReady(WRF_ALLOWRELOAD);
            return ResolveState(null);
        }
        Loop;
    Deselect:
        TNT1 A 0 {
            invoker.zoomed = false;
            A_TakeInventory("DeadeyeZoomed", 1);
            A_ZoomFactor(1.0);
        }
        WSTG B 1 A_Lower(12);
        Loop;
    Select:
        TNT1 A 0 {
            if (CountInv("CarbineRound") == 0 && CountInv("ElBullets") > 0) {
                int take = min(6, CountInv("ElBullets"));
                A_GiveInventory("CarbineRound", take);
            }
        }
        WSTG B 1 A_Raise(12);
        Loop;
    Fire:
        TNT1 A 0 A_TakeInventory("ImIdle", 1);
        TNT1 A 0 {
            if (CountInv("CarbineRound") <= 0) { return ResolveState("DryClick"); }
            return ResolveState(null);
        }
        WSTG C 2 Bright {
            A_StartSound("weapons/shotgf", CHAN_WEAPON);
            A_FireBullets(invoker.zoomed ? 0.15 : 0.9, invoker.zoomed ? 0.15 : 0.7, -1, 64, "DeadeyePuff", FBF_USEAMMO | FBF_NORANDOM);
            A_RailAttack(22, 0, false, "FF CC 44", "FF 88 22", RGF_SILENT | RGF_NOPIERCING, 0, "DeadeyePuff", 0, 0, 2048, 12, 1.5, 0.0);
            A_GunFlash();
            A_SetPitch(pitch - (invoker.zoomed ? 0.7 : 1.4));
        }
        WSTG D 3 Bright A_SetPitch(pitch + 0.4);
        WSTG E 4 A_SetPitch(pitch + 0.3);
        WSTG F 4 A_StartSound("weapons/shotgr", CHAN_AUTO, 0, 0.7);
        WSTG G 4;
        WSTG H 3;
        WSTG B 3 A_WeaponReady(WRF_ALLOWRELOAD | WRF_NOSWITCH);
        Goto Ready;
    DryClick:
        WSTG B 6 A_StartSound("revolver/dry", CHAN_WEAPON, 0, 0.85);
        Goto Ready;
    Reload:
        TNT1 A 0 {
            if (CountInv("CarbineRound") >= 6) { return ResolveState("Ready"); }
            if (invoker.zoomed) {
                invoker.zoomed = false;
                A_TakeInventory("DeadeyeZoomed", 1);
                A_ZoomFactor(1.0);
            }
            A_TakeInventory("ImIdle", 1);
            return ResolveState(null);
        }
        WSTG F 3 A_StartSound("revolver/open", CHAN_WEAPON, 0, 0.75);
        WSTG G 4;
    ReloadLoop:
        TNT1 A 0 {
            if (CountInv("CarbineRound") >= 6) { return ResolveState("ReloadEnd"); }
            if (CountInv("ElBullets") > 0) {
                A_TakeInventory("ElBullets", 1, TIF_NOTAKEINFINITE);
            }
            A_GiveInventory("CarbineRound", 1);
            return ResolveState(null);
        }
        WSTG H 4 A_StartSound("revolver/load", CHAN_WEAPON, 0, 0.8);
        WSTG G 3;
        Goto ReloadLoop;
    ReloadEnd:
        WSTG F 4 A_StartSound("revolver/close", CHAN_WEAPON, 0, 0.8);
        WSTG B 3;
        Goto Ready;
    AltFire:
        WSTG B 6 {
            invoker.zoomed = !invoker.zoomed;
            if (invoker.zoomed) {
                A_GiveInventory("DeadeyeZoomed", 1);
                A_ZoomFactor(2.4);
            } else {
                A_TakeInventory("DeadeyeZoomed", 1);
                A_ZoomFactor(1.0);
            }
            A_StartSound("switches/normbutn", CHAN_AUTO, 0, 0.6);
        }
        Goto Ready;
    HatThrow:
        TNT1 A 0 {
            if (invoker.zoomed) {
                invoker.zoomed = false;
                A_TakeInventory("DeadeyeZoomed", 1);
                A_ZoomFactor(1.0);
            }
            A_TakeInventory("ImIdle", 1);
            A_StartSound("hat/throw", CHAN_AUTO);
            A_GiveInventory("NoHat", 1);
            A_FireProjectile("CorzoHat", frandom(-3.0, 3.0), false, 0, 1, FPF_NOAUTOAIM, frandom(-10.0, -5.0));
        }
        HTHR ABCDEF 1;
        WSTG B 4;
        Goto Ready;
    Flash:
        TNT1 A 3 A_Light2;
        TNT1 A 2 A_Light1;
        Goto LightDone;
    }
}

class DeadeyePuff : BulletPuff
{
    Default
    {
        +ALWAYSPUFF
        +PUFFONACTORS
        RenderStyle "Add";
        Scale 0.9;
    }
}

// ============================================================================
// ORIGINAL WEAPON 2: FRONTIER DYNAMITE (Thrown Sizzling Bundle + Breach Charge)
// ============================================================================
class CowboyDynamite : Weapon
{
    Default
    {
        Weapon.SlotNumber 5;
        Weapon.SelectionOrder 2100;
        Weapon.AmmoType "ElGrenade";
        Weapon.AmmoUse 1;
        Weapon.AmmoGive 4;
        Weapon.BobStyle "Alpha";
        Inventory.PickupMessage "Picked up Frontier Dynamite! (LMB: Throw · RMB: Plant Breach Charge)";
        Tag "Frontier Dynamite";
    }
    States
    {
    Spawn:
        DYNI A -1;
        Stop;
    Ready:
        DYNW A 1 {
            A_GiveInventory("ImIdle", 1);
            if (GetPlayerInput(0) & BT_USER1 && CountInv("NoHat") == 0) {
                return ResolveState("HatThrow");
            }
            A_WeaponReady();
            return ResolveState(null);
        }
        Loop;
    Deselect:
        DYNW A 1 A_Lower(12);
        Loop;
    Select:
        DYNW A 1 A_Raise(12);
        Loop;
    Fire:
        TNT1 A 0 A_TakeInventory("ImIdle", 1);
        DYNW B 3 A_StartSound("weapons/rocklf", CHAN_WEAPON, 0, 0.65);
        DYNW C 3 Bright;
        DYNW D 4 {
            A_FireProjectile("CowboyDynamiteThrown", 0, true, 0, 4, 0, -6);
        }
        DYNW E 6;
        DYNW A 8 A_ReFire;
        Goto Ready;
    AltFire:
        TNT1 A 0 A_TakeInventory("ImIdle", 1);
        DYNW B 4 A_StartSound("switches/normbutn", CHAN_WEAPON, 0, 0.8);
        DYNW C 4 {
            A_FireProjectile("CowboyBreachCharge", 0, true, 0, -6, 0, 0);
        }
        DYNW A 14;
        Goto Ready;
    HatThrow:
        TNT1 A 0 {
            A_TakeInventory("ImIdle", 1);
            A_StartSound("hat/throw", CHAN_AUTO);
            A_GiveInventory("NoHat", 1);
            A_FireProjectile("CorzoHat", frandom(-3.0, 3.0), false, 0, 1, FPF_NOAUTOAIM, frandom(-10.0, -5.0));
        }
        HTHR ABCDEF 1;
        DYNW A 4;
        Goto Ready;
    }
}

class CowboyDynamiteThrown : Actor
{
    Default
    {
        Projectile;
        -NOGRAVITY
        +BOUNCEONWALLS
        +BOUNCEONFLOORS
        +BOUNCEONCEILINGS
        BounceType "Hexen";
        BounceFactor 0.45;
        WallBounceFactor 0.55;
        Gravity 0.65;
        Radius 8;
        Height 10;
        Speed 26;
        Damage 20;
        ReactionTime 55;
        Scale 0.7;
        Obituary "%o chewed on a lit stick of dynamite.";
    }
    States
    {
    Spawn:
        DYNI A 3 Bright A_Countdown;
        Loop;
    Death:
        TNT1 A 0 {
            bNOGRAVITY = true;
            A_StartSound("weapons/rocklx", CHAN_BODY);
            A_Explode(150, 160);
            A_Quake(4, 14, 0, 384);
        }
        MISL B 6 Bright;
        MISL C 5 Bright;
        MISL D 4 Bright;
        Stop;
    }
}

class CowboyBreachCharge : CowboyDynamiteThrown
{
    Default
    {
        Speed 6;
        BounceFactor 0.15;
        ReactionTime 85;
    }
}

// ============================================================================
// ORIGINAL ENEMY 1: POWDER JACK (Whip-Deflectable Dynamite Outlaw!)
// ============================================================================
class PowderJack : WesternEnemy
{
    Default
    {
        Health 110;
        Speed 9;
        Radius 20;
        Height 56;
        PainChance 140;
        Translation "112:127=176:191";
        SeeSound "bandito/sight";
        PainSound "bandito/pain";
        DeathSound "bandito/death";
        ActiveSound "bandito/active";
        Obituary "%o got blasted to kingdom come by Powder Jack!";
        Tag "Powder Jack";
    }
    States
    {
    Spawn:
        BNDT AB 10 A_Look;
        Loop;
    See:
        BNDT AABBCCDD 3 A_Chase;
        Loop;
    Missile:
        BNDT E 10 A_FaceTarget;
        BNDT F 6 Bright {
            A_FaceTarget();
            A_StartSound("weapons/rocklf", CHAN_WEAPON, 0, 0.7);
            A_SpawnProjectile("PowderJackDynamite", 36, 0, 0, CMF_OFFSETPITCH, 5);
        }
        BNDT E 12;
        Goto See;
    Pain:
        BNDT G 4;
        BNDT G 4 A_Pain;
        Goto See;
    Death:
        BNDT H 5 A_Scream;
        BNDT I 5 A_NoBlocking;
        BNDT J 5;
        BNDT K -1;
        Stop;
    }
}

class PowderJackDynamite : Actor
{
    Default
    {
        Projectile;
        -NOGRAVITY
        Gravity 0.35;
        Radius 8;
        Height 8;
        Speed 22;
        Damage 12;
        Scale 0.65;
        RenderStyle "Normal";
    }
    States
    {
    Spawn:
        DYNI A 2 Bright;
        Loop;
    Death:
        TNT1 A 0 {
            bNOGRAVITY = true;
            A_StartSound("weapons/rocklx", CHAN_BODY, 0, 0.85);
            A_Explode(48, 96);
        }
        MISL B 5 Bright;
        MISL C 4 Bright;
        MISL D 3 Bright;
        Stop;
    }
}

// ============================================================================
// ORIGINAL ENEMY 2: CANYON SNIPER (Telegraphed Fast-Bolt Sharpshooter!)
// ============================================================================
class CanyonSniper : WesternEnemy
{
    Default
    {
        Health 85;
        Speed 7;
        Radius 20;
        Height 56;
        PainChance 170;
        Translation "112:127=64:79";
        SeeSound "gunslinger/sight";
        PainSound "gunslinger/pain";
        DeathSound "gunslinger/death";
        ActiveSound "gunslinger/active";
        Obituary "%o was picked off by a Canyon Deadeye.";
        Tag "Canyon Deadeye";
    }
    States
    {
    Spawn:
        GNSL AB 10 A_Look;
        Loop;
    See:
        GNSL AABBCCDD 4 A_Chase;
        Loop;
    Missile:
        GNSL E 12 A_FaceTarget;
        GNSL E 8 Bright {
            // Bright glint & audible rifle cock telegraph so player can slide or hat-decoy!
            A_FaceTarget();
            A_StartSound("weapons/shotgr", CHAN_VOICE, 0, 0.8);
        }
        GNSL F 6 Bright {
            A_FaceTarget();
            A_StartSound("weapons/shotgf", CHAN_WEAPON);
            A_SpawnProjectile("DeadeyeBolt", 36, 0, 0);
        }
        GNSL E 14;
        Goto See;
    Pain:
        GNSL G 4;
        GNSL G 4 A_Pain;
        Goto See;
    Death:
        GNSL H 5 A_Scream;
        GNSL I 5 A_NoBlocking;
        GNSL J 5;
        GNSL K -1;
        Stop;
    }
}

class DeadeyeBolt : FastProjectile
{
    Default
    {
        Radius 5;
        Height 5;
        Speed 64;
        Damage 16;
        RenderStyle "Add";
        Scale 0.55;
        MissileType "DeadeyeBoltTrail";
        MissileHeight 8;
    }
    States
    {
    Spawn:
        BAL1 A 1 Bright;
        Loop;
    Death:
        BAL1 CDE 3 Bright;
        Stop;
    }
}

class DeadeyeBoltTrail : Actor
{
    Default
    {
        +NOINTERACTION
        RenderStyle "Add";
        Alpha 0.65;
        Scale 0.35;
    }
    States
    {
    Spawn:
        BAL1 A 3 Bright A_FadeOut(0.25);
        Loop;
    }
}

// ============================================================================
// ORIGINAL BOSS: THE IRON MARSHAL (Red Mesa Showdown Campaign Boss!)
// ============================================================================
class IronMarshal : WesternEnemy
{
    int attackCycle;
    Default
    {
        Health 900;
        Speed 10;
        Radius 24;
        Height 64;
        Mass 1200;
        Scale 1.25;
        PainChance 45;
        +BOSS
        +NORADIUSDMG
        +MISSILEMORE
        +DONTMORPH
        Translation "112:127=160:167";
        SeeSound "sheriff/sight";
        PainSound "sheriff/pain";
        DeathSound "sheriff/death";
        ActiveSound "sheriff/active";
        Obituary "%o met Frontier Justice at the hands of The Iron Marshal!";
        Tag "The Iron Marshal";
    }
    States
    {
    Spawn:
        SHRF AB 10 A_Look;
        Loop;
    See:
        SHRF AABBCCDD 3 A_Chase;
        Loop;
    Missile:
        SHRF E 8 A_FaceTarget;
        TNT1 A 0 {
            invoker.attackCycle = (invoker.attackCycle + 1) % 3;
            if (invoker.attackCycle == 0) return ResolveState("BuckshotFan");
            if (invoker.attackCycle == 1) return ResolveState("DynamiteBarrage");
            return ResolveState("DeadeyeBurst");
        }
    BuckshotFan:
        SHRF E 6 Bright A_StartSound("weapons/shotgr", CHAN_VOICE);
        SHRF F 6 Bright {
            A_FaceTarget();
            A_StartSound("weapons/shotgf", CHAN_WEAPON);
            for (int a = -12; a <= 12; a += 6) {
                A_SpawnProjectile("MarshalPellet", 40, 0, a);
            }
        }
        SHRF E 10;
        Goto See;
    DynamiteBarrage:
        SHRF E 8 Bright A_StartSound("weapons/rocklf", CHAN_VOICE);
        SHRF F 5 Bright { A_FaceTarget(); A_SpawnProjectile("PowderJackDynamite", 42, -8, -10, CMF_OFFSETPITCH, 6); }
        SHRF F 5 Bright { A_FaceTarget(); A_SpawnProjectile("PowderJackDynamite", 42,  0,   0, CMF_OFFSETPITCH, 8); }
        SHRF F 5 Bright { A_FaceTarget(); A_SpawnProjectile("PowderJackDynamite", 42,  8,  10, CMF_OFFSETPITCH, 6); }
        SHRF E 12;
        Goto See;
    DeadeyeBurst:
        SHRF E 8 A_FaceTarget;
        SHRF F 4 Bright { A_FaceTarget(); A_StartSound("weapons/shotgf", CHAN_WEAPON); A_SpawnProjectile("DeadeyeBolt", 40, 0, -2); }
        SHRF E 4 A_FaceTarget;
        SHRF F 4 Bright { A_FaceTarget(); A_StartSound("weapons/shotgf", CHAN_WEAPON); A_SpawnProjectile("DeadeyeBolt", 40, 0, 2); }
        SHRF E 10;
        Goto See;
    Pain:
        SHRF G 3;
        SHRF G 3 A_Pain;
        Goto See;
    Death:
        SHRF H 8 {
            A_Scream();
            A_Quake(5, 25, 0, 512);
        }
        SHRF I 8 A_NoBlocking;
        SHRF J 8 A_BossDeath;
        SHRF K -1;
        Stop;
    }
}

class MarshalPellet : FastProjectile
{
    Default
    {
        Radius 4;
        Height 4;
        Speed 46;
        Damage 8;
        RenderStyle "Add";
        Scale 0.45;
    }
    States
    {
    Spawn:
        BAL1 A 1 Bright;
        Loop;
    Death:
        BAL1 CDE 2 Bright;
        Stop;
    }
}

// ============================================================================
// INTERACTIVE FRONTIER PROP: EXPLOSIVE POWDER KEG (Chain-Reaction Barrels!)
// ============================================================================
class FrontierPowderKeg : Actor
{
    Default
    {
        Health 20;
        Radius 14;
        Height 36;
        +SOLID
        +SHOOTABLE
        +NOBLOOD
        +ACTIVATEMCROSS
        +DONTGIB
        +NOICEDEATH
        +OLDRADIUSDMG
        DeathSound "world/barrelx";
        Obituary "%o stood too close to a Red Mesa powder keg.";
        Tag "Powder Keg";
    }
    States
    {
    Spawn:
        BAR1 A -1;
        Stop;
    Death:
        BEXP A 4 Bright;
        BEXP B 4 Bright A_Scream;
        BEXP C 4 Bright {
            A_Explode(140, 160);
            A_Quake(4, 12, 0, 320);
        }
        BEXP D 5 Bright;
        BEXP E 6 Bright;
        Stop;
    }
}
'''

# ---------------------------------------------------------------------------
# 4. UNIFIED MAPINFO, GAMEINFO, LANGUAGE
# ---------------------------------------------------------------------------
MAPINFO_EXPANSION = r'''
GameInfo
{
    AddEventHandlers = "CowboyGameHandler"
    TitlePage = "TITLEPIC"
    BorderFlat = "WWOOD7"
    StartupTitle = "THE COWBOY GAME"
    StartupColors = "cc4400", "2b180e"
}

DoomEdNums
{
    26001 = PowderJack
    26002 = CanyonSniper
    26003 = IronMarshal
    26004 = FrontierPowderKeg
    26010 = DeadeyeCarbine
    26011 = CowboyDynamite
}

clearepisodes

episode COW01
{
    name = "Frontier Reckoning (Red Mesa -> El Passo)"
    key = "f"
}

episode FOD03
{
    name = "Demonic West (Bloody River -> Hell Frontier)"
    key = "d"
}

episode PHOB01
{
    name = "Phobos Outpost (Classic E1M1 Regression)"
    key = "p"
}

map COW01 "Red Mesa Showdown"
{
    levelnum = 1
    next = "FOD01"
    secretnext = "FOD01"
    sky1 = "sky4", 0.05
    music = "SpiritRiders-Telecasted"
    cluster = 1
    allowjump
    allowcrouch
    allowfreelook
}

map PHOB01 "Phobos Outpost (Classic E1M1)"
{
    levelnum = 99
    next = "COW01"
    sky1 = "SKY1", 0.0
    music = "D_RUNNIN"
    cluster = 2
    allowjump
    allowcrouch
    allowfreelook
}
'''

GAMEINFO_EXPANSION = '''STARTUPTITLE = "THE COWBOY GAME"
STARTUPCOLORS = "cc4400", "2b180e"
IWAD = "freedoom2.wad"
'''

# ---------------------------------------------------------------------------
# 5. UNIFIED WESTERN BRANDING GRAPHICS (TITLEPIC, INTERPIC, M_DOOM, SKULLS)
# ---------------------------------------------------------------------------
def load_font(size: int, bold: bool = True):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def make_png_bytes(im: Image.Image) -> bytes:
    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True, compress_level=9)
    return buf.getvalue()

def draw_western_backdrop(w: int, h: int, title: str, subtitle: str, footer: str) -> bytes:
    im = Image.new("RGB", (w, h), (22, 10, 6))
    dr = ImageDraw.Draw(im)
    # Fiery sunset sky gradient
    for y in range(h):
        t = y / float(h)
        if t < 0.58:
            u = t / 0.58
            r = int(42 + 195 * u)
            g = int(12 + 88 * (u ** 1.3))
            b = int(18 + 26 * (1 - u))
        else:
            u = (t - 0.58) / 0.42
            r = int(92 * (1 - 0.65 * u))
            g = int(42 * (1 - 0.70 * u))
            b = int(18 * (1 - 0.65 * u))
        dr.line([(0, y), (w, y)], fill=(r, g, b))
    # Blazing sun behind mesa
    cx, cy = w // 2, int(h * 0.52)
    for rad, col in [(int(h*0.24), (255, 165, 58)), (int(h*0.18), (255, 208, 102)), (int(h*0.12), (255, 240, 175))]:
        dr.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=col)
    # Desert canyon mesa silhouettes
    mesa_left = [(0, int(h*0.62)), (int(w*0.09), int(h*0.44)), (int(w*0.28), int(h*0.44)),
                 (int(w*0.36), int(h*0.58)), (int(w*0.46), int(h*0.62)), (0, h)]
    mesa_right = [(w, int(h*0.62)), (int(w*0.91), int(h*0.41)), (int(w*0.72), int(h*0.41)),
                  (int(w*0.63), int(h*0.57)), (int(w*0.54), int(h*0.62)), (w, h)]
    dr.polygon(mesa_left, fill=(38, 16, 10))
    dr.polygon(mesa_right, fill=(34, 14, 9))
    dr.rectangle((0, int(h*0.60), w, h), fill=(28, 13, 8))
    # Saloon / frontier roofline silhouette along horizon
    for bx, bw, bh in [(0.14, 0.11, 0.10), (0.27, 0.08, 0.07), (0.68, 0.12, 0.11), (0.82, 0.09, 0.08)]:
        x0, x1 = int(w*bx), int(w*(bx+bw))
        y0, y1 = int(h*(0.60 - bh)), int(h*0.60)
        dr.rectangle((x0, y0, x1, y1), fill=(20, 9, 6))
        # Warm glowing saloon windows
        for wx in range(x0 + 8, x1 - 10, 18):
            dr.rectangle((wx, y0 + 10, wx + 9, y0 + 22), fill=(255, 198, 92))
    # Border framing
    dr.rectangle((10, 10, w - 11, h - 11), outline=(212, 152, 66), width=3)
    dr.rectangle((16, 16, w - 17, h - 17), outline=(128, 72, 28), width=1)

    f_big = load_font(int(h * 0.115), bold=True)
    f_sub = load_font(int(h * 0.042), bold=True)
    f_ft  = load_font(int(h * 0.030), bold=False)

    def draw_centered(y, txt, font, fill, shadow=(16, 6, 2)):
        bb = dr.textbbox((0, 0), txt, font=font)
        tw = bb[2] - bb[0]
        x = (w - tw) // 2
        dr.text((x + 3, y + 3), txt, font=font, fill=shadow)
        dr.text((x, y), txt, font=font, fill=fill)

    draw_centered(int(h * 0.11), title, f_big, (255, 224, 132))
    draw_centered(int(h * 0.27), subtitle, f_sub, (245, 178, 92))
    draw_centered(int(h * 0.86), footer, f_ft, (218, 178, 128))
    return make_png_bytes(im)

def make_m_doom_logo() -> bytes:
    im = Image.new("RGBA", (260, 56), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    f = load_font(22, bold=True)
    f2 = load_font(11, bold=True)
    t1 = "THE COWBOY GAME"
    bb = dr.textbbox((0, 0), t1, font=f)
    x = (260 - (bb[2] - bb[0])) // 2
    dr.text((x + 2, 7), t1, font=f, fill=(24, 8, 4, 240))
    dr.text((x, 5), t1, font=f, fill=(255, 212, 108, 255))
    t2 = "FISTFUL OF HIGH NOON"
    bb2 = dr.textbbox((0, 0), t2, font=f2)
    x2 = (260 - (bb2[2] - bb2[0])) // 2
    dr.text((x2 + 1, 35), t2, font=f2, fill=(24, 8, 4, 230))
    dr.text((x2, 34), t2, font=f2, fill=(235, 142, 62, 255))
    return make_png_bytes(im)

def make_sheriff_star(bright: bool) -> bytes:
    im = Image.new("RGBA", (20, 20), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    cx, cy = 10, 10
    pts = []
    for i in range(12):
        ang = math.radians(i * 30 - 90)
        r = 8.5 if i % 2 == 0 else 4.0
        pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))
    fill = (255, 224, 102, 255) if bright else (218, 148, 48, 255)
    dr.polygon(pts, fill=fill, outline=(60, 28, 8, 255))
    dr.ellipse((7, 7, 13, 13), fill=(255, 245, 190, 255) if bright else (170, 95, 25, 255))
    return make_png_bytes(im)


KEYCONF_EXPANSION = """// THE COWBOY GAME — Default Western Controls & Weapon Slots
addslotdefault 3 DeadeyeCarbine
addslotdefault 5 CowboyDynamite
defaultbind r +reload
defaultbind f +user1
defaultbind c +crouch
defaultbind q "slot 0"
defaultbind g hkholster
defaultbind z hkholster
defaultbind x +zoom
defaultbind v +altattack
defaultbind e +use
defaultbind mouse1 +attack
defaultbind mouse2 +altattack
defaultbind f5 quicksave
defaultbind f6 quicksave
defaultbind f9 quickload
alias cowboy_diag "netevent cowboy_diag"
"""


def build_expansion_pk3():
    cow01 = build_cow01_wad()
    phob01 = build_phob01_wad()
    titlepic = draw_western_backdrop(
        640, 400,
        "THE COWBOY GAME",
        "A FISTFUL OF HIGH NOON",
        "RED MESA SHOWDOWN · EL PASSO · DEMONIC WEST · PHOBOS OUTPOST"
    )
    interpic = draw_western_backdrop(
        640, 400,
        "FRONTIER LEDGER",
        "HIGH NOON RECKONING",
        "PRESS FIRE OR ENTER FOR THE NEXT SHOWDOWN"
    )
    m_doom = make_m_doom_logo()
    skull1 = make_sheriff_star(True)
    skull2 = make_sheriff_star(False)

    with zipfile.ZipFile(OUT_PK3, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=8) as z:
        z.writestr("zscript.zs", ZSCRIPT_EXPANSION)
        z.writestr("mapinfo.txt", MAPINFO_EXPANSION)
        z.writestr("gameinfo.txt", GAMEINFO_EXPANSION)
        z.writestr("keyconf.txt", KEYCONF_EXPANSION)
        z.writestr("maps/COW01.wad", cow01)
        z.writestr("maps/PHOB01.wad", phob01)
        z.writestr("graphics/TITLEPIC.png", titlepic)
        z.writestr("graphics/INTERPIC.png", interpic)
        z.writestr("graphics/M_DOOM.png", m_doom)
        z.writestr("graphics/M_SKULL1.png", skull1)
        z.writestr("graphics/M_SKULL2.png", skull2)

    print(f"Built {OUT_PK3}: {os.path.getsize(OUT_PK3)/1024:.1f} KB")

if __name__ == "__main__":
    build_expansion_pk3()
