#!/usr/bin/env python3
"""
Renders authentic multi-angle directional horse sprites (front, front-quarter,
back-quarter, back + running rear legs!) directly from Fistful of Doom's
authentic 3D Quake3 MD3 horse models (horse_brown1.md3 & horse_white1.md3).
"""
import json
import math
import os
import struct
import numpy as np
from PIL import Image

SPR_DIR = '/home/user/doom-demo/web/openworld/assets/spr'
MANIFEST_PATH = os.path.join(SPR_DIR, 'spr_manifest.json')
SRC_DIR = '/opt/cowboy-work/extracted/fistful/models/horse'


def load_md3(path):
    with open(path, 'rb') as f:
        data = f.read()
    _, ver = struct.unpack_from('<4si', data, 0)
    num_frames, num_tags, num_surfs, _, ofs_frames, _, ofs_surfs, _ = struct.unpack_from('<8i', data, 76)
    ofs = ofs_surfs
    s_flags, s_frames, s_shaders, s_verts, s_tris, s_ofs_tris, s_ofs_sh, s_ofs_st, s_ofs_xyz, s_ofs_end = struct.unpack_from('<10i', data, ofs + 68)
    tris = np.frombuffer(data, dtype='<i4', count=s_tris * 3, offset=ofs + s_ofs_tris).reshape(s_tris, 3)
    uvs = np.frombuffer(data, dtype='<f4', count=s_verts * 2, offset=ofs + s_ofs_st).reshape(s_verts, 2).copy()
    frames = []
    xyz_base = ofs + s_ofs_xyz
    for fr in range(s_frames):
        raw = np.frombuffer(data, dtype='<i2', count=s_verts * 4, offset=xyz_base + fr * s_verts * 8).reshape(s_verts, 4)
        pts = raw[:, :3].astype(np.float32) * (1.0 / 64.0)
        # Decode MD3 spherical normals (lat, lng in byte 0, 1 of raw[:, 3])
        npacked = raw[:, 3].view(np.uint16)
        lat = ((npacked >> 8) & 0xFF).astype(np.float32) * (2.0 * math.pi / 255.0)
        lng = (npacked & 0xFF).astype(np.float32) * (2.0 * math.pi / 255.0)
        nx = np.cos(lat) * np.sin(lng)
        ny = np.sin(lat) * np.sin(lng)
        nz = np.cos(lng)
        norms = np.stack([nx, ny, nz], axis=1)
        frames.append((pts, norms))
    return tris, uvs, frames


def render_md3_angle(tris, uvs, pts, norms, tex_arr, yaw_deg, out_w=136, out_h=128):
    """Software orthographic-ish perspective rasterizer with z-buffer & directional shading."""
    # Center model horizontally, ground at min Z (MD3 Z is UP!)
    cx = (pts[:, 0].min() + pts[:, 0].max()) * 0.5
    cy = (pts[:, 1].min() + pts[:, 1].max()) * 0.5
    min_z = pts[:, 2].min()
    max_z = pts[:, 2].max()
    cz = (min_z + max_z) * 0.5
    rad_xy = max(pts[:, 0].max() - pts[:, 0].min(), pts[:, 1].max() - pts[:, 1].min(), max_z - min_z)

    p = pts.copy()
    p[:, 0] -= cx
    p[:, 1] -= cy
    p[:, 2] -= cz

    rad = math.radians(yaw_deg)
    ca, sa = math.cos(rad), math.sin(rad)
    # Rotate around Z (up axis): camera looks along +Y into -Y (or +X); rotate model so yaw_deg=0 faces camera
    rx = p[:, 0] * ca - p[:, 1] * sa
    ry = p[:, 0] * sa + p[:, 1] * ca
    rz = p[:, 2]

    # Subtle 8-degree downward camera tilt for natural FPS ground perspective
    tilt = math.radians(8.0)
    ct, st = math.cos(tilt), math.sin(tilt)
    cam_y = ry * ct + rz * st
    cam_z = -ry * st + rz * ct
    cam_x = rx

    # Rotate normals for warm desert sunlight
    nrx = norms[:, 0] * ca - norms[:, 1] * sa
    nry = norms[:, 0] * sa + norms[:, 1] * ca
    nrz = norms[:, 2]
    # Light from front-top-left
    lx, ly, lz = -0.35, -0.65, 0.67
    ndotl = np.clip(nrx * lx + nry * ly + nrz * lz, 0.0, 1.0)
    vlight = 0.48 + 0.58 * ndotl

    # Mild perspective projection
    cam_dist = rad_xy * 2.6
    depth = cam_dist + cam_y
    fov_scale = (out_h * 0.88) / (rad_xy * 0.96) * cam_dist
    sx = (out_w * 0.5) + (cam_x / np.maximum(1.0, depth)) * fov_scale
    sy = (out_h * 0.52) - (cam_z / np.maximum(1.0, depth)) * fov_scale

    th, tw, _ = tex_arr.shape
    zbuf = np.full((out_h, out_w), 1e9, dtype=np.float32)
    rgba = np.zeros((out_h, out_w, 4), dtype=np.uint8)

    for tri in tris:
        i0, i1, i2 = tri
        x0, y0, z0 = sx[i0], sy[i0], depth[i0]
        x1, y1, z1 = sx[i1], sy[i1], depth[i1]
        x2, y2, z2 = sx[i2], sy[i2], depth[i2]

        minx = max(0, int(math.floor(min(x0, x1, x2))))
        maxx = min(out_w - 1, int(math.ceil(max(x0, x1, x2))))
        miny = max(0, int(math.floor(min(y0, y1, y2))))
        maxy = min(out_h - 1, int(math.ceil(max(y0, y1, y2))))
        if minx > maxx or miny > maxy:
            continue

        area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)
        if abs(area) < 1e-4:
            continue
        inv_area = 1.0 / area

        xs = np.arange(minx, maxx + 1, dtype=np.float32)[None, :] + 0.5
        ys = np.arange(miny, maxy + 1, dtype=np.float32)[:, None] + 0.5
        w0 = ((x1 - xs) * (y2 - ys) - (y1 - ys) * (x2 - xs)) * inv_area
        w1 = ((x2 - xs) * (y0 - ys) - (y2 - ys) * (x0 - xs)) * inv_area
        w2 = 1.0 - w0 - w1
        mask = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not np.any(mask):
            continue

        zz = w0 * z0 + w1 * z1 + w2 * z2
        sub_z = zbuf[miny:maxy + 1, minx:maxx + 1]
        vis = mask & (zz < sub_z)
        if not np.any(vis):
            continue

        sub_z[vis] = zz[vis]
        u = w0 * uvs[i0, 0] + w1 * uvs[i1, 0] + w2 * uvs[i2, 0]
        v = w0 * uvs[i0, 1] + w1 * uvs[i1, 1] + w2 * uvs[i2, 1]
        ui = np.clip((u % 1.0) * (tw - 1), 0, tw - 1).astype(np.int32)
        vi = np.clip((v % 1.0) * (th - 1), 0, th - 1).astype(np.int32)
        lit = (w0 * vlight[i0] + w1 * vlight[i1] + w2 * vlight[i2])[vis]
        cols = tex_arr[vi[vis], ui[vis]].astype(np.float32) * lit[:, None]
        cols = np.clip(cols, 0, 255).astype(np.uint8)
        sub_rgba = rgba[miny:maxy + 1, minx:maxx + 1]
        sub_rgba[vis, :3] = cols
        sub_rgba[vis, 3] = 255

    # Tight crop with 2px padding & bottom-grounded alignment
    ys_nz, xs_nz = np.where(rgba[:, :, 3] > 0)
    if len(xs_nz) == 0:
        return Image.fromarray(rgba, 'RGBA')
    x0, x1 = max(0, xs_nz.min() - 2), min(out_w, xs_nz.max() + 3)
    y0, y1 = max(0, ys_nz.min() - 2), min(out_h, ys_nz.max() + 1)
    return Image.fromarray(rgba[y0:y1, x0:x1], 'RGBA')


def main():
    # First detect which axis the horse head points along (positive or negative X/Y)
    tris, uvs, frames = load_md3(os.path.join(SRC_DIR, 'horse_brown1.md3'))
    p0 = frames[0][0]
    print(f"Horse bounds X:[{p0[:,0].min():.1f},{p0[:,0].max():.1f}] Y:[{p0[:,1].min():.1f},{p0[:,1].max():.1f}] Z:[{p0[:,2].min():.1f},{p0[:,2].max():.1f}]")
    # Check where highest Z vertices (head/ears!) are located in X/Y!
    top_mask = p0[:, 2] > (p0[:, 2].max() - 8.0)
    head_xy = p0[top_mask, :2].mean(axis=0)
    print(f"Head center XY: {head_xy}")
    # Angle of head direction in XY plane
    head_ang = math.degrees(math.atan2(head_xy[1], head_xy[0]))
    # In our renderer, camera sits at -Y looking toward +Y. So to face camera (head toward -Y = -90 deg),
    # we rotate model by (-90 - head_ang).
    front_yaw = -90.0 - head_ang
    print(f"Computed head_ang={head_ang:.1f}deg -> front_yaw={front_yaw:.1f}deg")

    # Find distinct walk/gallop animation frames by comparing vertex displacement
    diffs = [float(np.abs(frames[i][0] - frames[0][0]).mean()) for i in range(len(frames))]
    # Pick 2 animated frames from middle/late frames with highest motion
    run_f1 = int(np.argmax(diffs[10:35])) + 10 if len(frames) > 35 else 1
    run_f2 = int(np.argmax(diffs[35:])) + 35 if len(frames) > 40 else min(len(frames) - 1, 2)
    print(f"Animation frames picked: idle=0, run1={run_f1} (diff={diffs[run_f1]:.2f}), run2={run_f2} (diff={diffs[run_f2]:.2f})")

    manifest = json.load(open(MANIFEST_PATH))
    models = [
        ('horse_bay', 'horse_brown1.md3', 'horse_brown.jpg'),
        ('horse_pinto', 'horse_white1.md3', 'horse_white.jpg'),
    ]
    # 5 canonical angles (mirrorable horizontally for full 8 directions!):
    # front (0), front_q (+45), side (+90 — already have, plus rear_q +135), back (+180), plus back_run1/back_run2!
    angles = [
        ('front',    front_yaw,       0),
        ('front_q',  front_yaw + 45,  0),
        ('back_q',   front_yaw + 135, 0),
        ('back',     front_yaw + 180, 0),
        ('back_run1', front_yaw + 180, run_f1),
        ('back_run2', front_yaw + 180, run_f2),
        ('back_q_run1', front_yaw + 135, run_f1),
    ]
    new_paths = []
    for prefix, md3_name, tex_name in models:
        m_tris, m_uvs, m_frames = load_md3(os.path.join(SRC_DIR, md3_name))
        tex_arr = np.array(Image.open(os.path.join(SRC_DIR, tex_name)).convert('RGB'))
        for suffix, yaw_d, f_idx in angles:
            pts, norms = m_frames[f_idx]
            img = render_md3_angle(m_tris, m_uvs, pts, norms, tex_arr, yaw_d)
            # Quantize to crisp 128-color palette PNG (tiny file size + retro pixel-art cohesion!)
            img_q = img.quantize(colors=128, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).convert('RGBA')
            # Keep original exact alpha
            img_q.putalpha(img.split()[3])
            key = f'{prefix}_{suffix}'
            out_path = os.path.join(SPR_DIR, f'{key}.png')
            img_q.save(out_path, optimize=True)
            manifest['sprites'][key] = {
                'w': img.width,
                'h': img.height,
                'src': 'Fistful_MD3',
                'orig': md3_name,
            }
            new_paths.append(out_path)
            print(f"  Saved {key}.png ({img.width}x{img.height}, {os.path.getsize(out_path)} B)")

    with open(MANIFEST_PATH, 'w') as f:
        json.dump(manifest, f, indent=2)
    print(f"Updated spr_manifest.json -> {len(manifest['sprites'])} sprites")


if __name__ == '__main__':
    main()
