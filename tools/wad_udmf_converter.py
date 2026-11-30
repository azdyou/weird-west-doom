#!/usr/bin/env python3
"""
THE WEIRD WEST — Doom WAD & UDMF TEXTMAP -> Unified WebGL2 Dungeon Converter Prototype.

Clean-room conversion research tool validating OBSIDIAN / Doom map import feasibility:
  1. Parses classic binary Doom PWAD lumps (VERTEXES, LINEDEFS, SIDEDEFS, SECTORS, THINGS)
  2. Parses ZDoom UDMF `TEXTMAP` blocks (vertex, linedef, sidedef, sector, thing)
  3. Maps Doom coordinates (1/32 scale -> meters) and emits a compact JSON room/wall/spawn
     bundle directly loadable by `web/openworld/world/dungeonGenerator.js`.
"""

import json
import os
import re
import struct
import sys
from pathlib import Path

DOOM_UNITS_PER_METER = 32.0


def parse_udmf_textmap(text: str) -> dict:
    """Parse ZDoom UDMF TEXTMAP syntax into vertices, linedefs, sidedefs, sectors, things."""
    result = {"vertex": [], "linedef": [], "sidedef": [], "sector": [], "thing": []}
    block_re = re.compile(r"\b(vertex|linedef|sidedef|sector|thing)\s*\{([^}]*)\}", re.IGNORECASE | re.DOTALL)
    kv_re = re.compile(r"([A-Za-z0-9_]+)\s*=\s*(\"[^\"]*\"|[^;\s]+)\s*;")

    for m in block_re.finditer(text):
        kind = m.group(1).lower()
        body = m.group(2)
        obj = {}
        for km in kv_re.finditer(body):
            k = km.group(1).lower()
            v = km.group(2)
            if v.startswith('"') and v.endswith('"'):
                obj[k] = v[1:-1]
            elif v.lower() in ("true", "false"):
                obj[k] = v.lower() == "true"
            else:
                try:
                    obj[k] = float(v) if "." in v else int(v)
                except ValueError:
                    obj[k] = v
        result[kind].append(obj)
    return result


def parse_binary_wad(wad_path: str, map_name: str = None) -> dict:
    """Parse classic Doom IWAD/PWAD map lumps (VERTEXES/LINEDEFS/SIDEDEFS/SECTORS/THINGS)."""
    data = Path(wad_path).read_bytes()
    ident, num_lumps, dir_off = struct.unpack_from("<4sII", data, 0)
    if ident not in (b"PWAD", b"IWAD"):
        raise ValueError(f"Not a valid Doom WAD file: {ident!r}")

    lumps = []
    for i in range(num_lumps):
        off, size, raw_name = struct.unpack_from("<II8s", data, dir_off + i * 16)
        name = raw_name.split(b"\x00", 1)[0].decode("ascii", "ignore").upper()
        lumps.append((name, off, size))

    # Locate map header lump (e.g. MAP01, E1M1, or first lump preceding THINGS/LINEDEFS/TEXTMAP)
    start_idx = None
    for idx, (name, off, size) in enumerate(lumps):
        if map_name and name == map_name.upper():
            start_idx = idx
            break
        if not map_name and idx + 1 < len(lumps) and lumps[idx + 1][0] in ("THINGS", "TEXTMAP"):
            start_idx = idx
            break
    if start_idx is None:
        raise ValueError("No map header lump found in WAD.")

    sub = {}
    for name, off, size in lumps[start_idx + 1 : start_idx + 14]:
        if name in ("THINGS", "LINEDEFS", "SIDEDEFS", "VERTEXES", "SECTORS", "TEXTMAP"):
            sub[name] = data[off : off + size]
        elif name == "ENDMAP":
            break

    if "TEXTMAP" in sub:
        return parse_udmf_textmap(sub["TEXTMAP"].decode("utf-8", "ignore"))

    verts = []
    vb = sub.get("VERTEXES", b"")
    for i in range(0, len(vb) - 3, 4):
        vx, vy = struct.unpack_from("<hh", vb, i)
        verts.append({"x": vx, "y": vy})

    sectors = []
    sb = sub.get("SECTORS", b"")
    for i in range(0, len(sb) - 25, 26):
        fh, ch, ft, ct, light, spec, tag = struct.unpack_from("<hh8s8shhh", sb, i)
        sectors.append({
            "heightfloor": fh, "heightceiling": ch,
            "texturefloor": ft.split(b"\x00", 1)[0].decode("ascii", "ignore"),
            "textureceiling": ct.split(b"\x00", 1)[0].decode("ascii", "ignore"),
            "lightlevel": light, "special": spec, "id": tag,
        })

    sidedefs = []
    sdb = sub.get("SIDEDEFS", b"")
    for i in range(0, len(sdb) - 29, 30):
        xo, yo, ut, lt, mt, sec = struct.unpack_from("<hh8s8s8sh", sdb, i)
        sidedefs.append({
            "texturemiddle": mt.split(b"\x00", 1)[0].decode("ascii", "ignore"),
            "sector": sec,
        })

    linedefs = []
    lb = sub.get("LINEDEFS", b"")
    for i in range(0, len(lb) - 13, 14):
        v1, v2, flags, spec, tag, sfront, sback = struct.unpack_from("<HHHHHhh", lb, i)
        linedefs.append({
            "v1": v1, "v2": v2, "flags": flags, "special": spec,
            "sidefront": sfront, "sideback": sback,
        })

    things = []
    tb = sub.get("THINGS", b"")
    for i in range(0, len(tb) - 9, 10):
        tx, ty, ang, ttype, flags = struct.unpack_from("<hhhHH", tb, i)
        things.append({"x": tx, "y": ty, "angle": ang, "type": ttype, "flags": flags})

    return {"vertex": verts, "linedef": linedefs, "sidedef": sidedefs, "sector": sectors, "thing": things}


def convert_to_weird_west_bundle(parsed: dict, scale: float = DOOM_UNITS_PER_METER) -> dict:
    """Convert parsed WAD/UDMF topology into normalized Weird West 3D wall segments & spawns."""
    verts = parsed["vertex"]
    sidedefs = parsed["sidedef"]
    sectors = parsed["sector"]
    walls = []
    spawns = []

    for ld in parsed["linedef"]:
        v1_idx, v2_idx = ld.get("v1", -1), ld.get("v2", -1)
        if not (0 <= v1_idx < len(verts) and 0 <= v2_idx < len(verts)):
            continue
        sf = ld.get("sidefront", -1)
        sb = ld.get("sideback", -1)
        # Emit 1-sided solid walls & 2-sided step walls
        if sb < 0 or ld.get("twosided") is False:
            sec_idx = sidedefs[sf]["sector"] if 0 <= sf < len(sidedefs) else 0
            sec = sectors[sec_idx] if 0 <= sec_idx < len(sectors) else {"heightfloor": 0, "heightceiling": 128}
            v1, v2 = verts[v1_idx], verts[v2_idx]
            walls.append({
                "x0": round(v1["x"] / scale, 2), "z0": round(-v1["y"] / scale, 2),
                "x1": round(v2["x"] / scale, 2), "z1": round(-v2["y"] / scale, 2),
                "y0": round(sec.get("heightfloor", 0) / scale, 2),
                "y1": round(sec.get("heightceiling", 128) / scale, 2),
                "tex": (sidedefs[sf].get("texturemiddle", "bank_stone") if 0 <= sf < len(sidedefs) else "bank_stone") or "bank_stone",
            })

    # Map DoomED thing numbers to Weird West roles
    DOOM_THING_ROLE = {1: "player_start", 11: "dm_start", 3004: "dbp_outlaw", 9: "dbp_deputy", 3001: "dbp_demon", 3002: "r667_ghoul", 3003: "dbp_burt", 2001: "wep_winchester", 82: "wep_coachgun"}
    for th in parsed["thing"]:
        role = DOOM_THING_ROLE.get(th.get("type", 0), f"prop_{th.get('type', 0)}")
        spawns.append({
            "wx": round(th["x"] / scale, 2),
            "wz": round(-th["y"] / scale, 2),
            "angle": th.get("angle", 0),
            "role": role,
        })

    return {
        "schema": "weird_west_dungeon_v1",
        "stats": {
            "vertices": len(verts),
            "linedefs": len(parsed["linedef"]),
            "sectors": len(sectors),
            "solid_walls": len(walls),
            "spawns": len(spawns),
        },
        "walls": walls,
        "spawns": spawns,
    }


def self_test() -> dict:
    """Validate converter on a minimal UDMF TEXTMAP room + real DBP30 WAD if present."""
    sample_udmf = """
    namespace = "zdoom";
    vertex { x = 0.0; y = 0.0; }
    vertex { x = 512.0; y = 0.0; }
    vertex { x = 512.0; y = 384.0; }
    vertex { x = 0.0; y = 384.0; }
    sector { heightfloor = 0; heightceiling = 144; texturefloor = "FLOOR4_8"; textureceiling = "CEIL3_5"; }
    sidedef { sector = 0; texturemiddle = "STONE2"; }
    linedef { v1 = 0; v2 = 1; sidefront = 0; }
    linedef { v1 = 1; v2 = 2; sidefront = 0; }
    linedef { v1 = 2; v2 = 3; sidefront = 0; }
    linedef { v1 = 3; v2 = 0; sidefront = 0; }
    thing { x = 64.0; y = 192.0; type = 1; angle = 0; }
    thing { x = 384.0; y = 192.0; type = 3004; angle = 180; }
    """
    udmf_bundle = convert_to_weird_west_bundle(parse_udmf_textmap(sample_udmf))
    out = {"udmf_self_test": udmf_bundle["stats"]}
    # Test against real DBP30 WAD in /opt/cowboy-work if available
    dbp_wad = "/opt/cowboy-work/references/dbp30/DBP_30.wad"
    if os.path.exists(dbp_wad):
        try:
            wad_bundle = convert_to_weird_west_bundle(parse_binary_wad(dbp_wad, "MAP01"))
            out["real_dbp30_map01_test"] = wad_bundle["stats"]
        except Exception as exc:
            out["real_dbp30_map01_error"] = str(exc)
    return out


if __name__ == "__main__":
    if len(sys.argv) >= 2 and sys.argv[1] != "--self-test":
        inp = sys.argv[1]
        if inp.lower().endswith(".wad"):
            parsed = parse_binary_wad(inp, sys.argv[2] if len(sys.argv) > 2 else None)
        else:
            parsed = parse_udmf_textmap(Path(inp).read_text(encoding="utf-8", errors="ignore"))
        print(json.dumps(convert_to_weird_west_bundle(parsed), indent=2))
    else:
        print(json.dumps(self_test(), indent=2))
