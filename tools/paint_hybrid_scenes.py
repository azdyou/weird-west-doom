#!/usr/bin/env python3
"""
Upgrades title_backdrop.kra & loading_vignette.kra by combining:
  1. Hand-crafted organic Bezier vector scenes (title_scene.svg, loading_scene.svg)
     refined & rasterized at 2x through Inkscape 1.4
  2. Multi-layer painterly Krita 5.2.9 compositing (painted cloud washes, desert dust
     atmosphere, warm rim lighting, film grain & subtle vignette) -> exported via Krita!
"""
import math
import os
import random
import subprocess
from pathlib import Path
from PIL import Image, ImageFilter

from paint_krita_ui_assets import (
    ROOT, KRA_DIR, TEX_DIR, write_kra, export_via_krita, _fbm_tile
)

SVG_SCENE_DIR = ROOT / "web" / "openworld" / "assets" / "ui_art" / "source" / "svg_masters"
SVG_SCENE_DIR.mkdir(parents=True, exist_ok=True)


TITLE_SCENE_SVG = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540">
  <defs>
    <linearGradient id="tb-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#130e1d"/>
      <stop offset="32%" stop-color="#3a1c28"/>
      <stop offset="60%" stop-color="#9e4326"/>
      <stop offset="78%" stop-color="#df8c3b"/>
      <stop offset="92%" stop-color="#f2c472"/>
      <stop offset="100%" stop-color="#4e2318"/>
    </linearGradient>
    <radialGradient id="tb-sun-glow" cx="72%" cy="46%" r="42%">
      <stop offset="0%" stop-color="#fff0c4" stop-opacity="0.88"/>
      <stop offset="28%" stop-color="#f2a246" stop-opacity="0.46"/>
      <stop offset="65%" stop-color="#a83e22" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#1a0d16" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="tb-sun-disc" cx="44%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#fff8de"/>
      <stop offset="60%" stop-color="#f5ca74"/>
      <stop offset="100%" stop-color="#d88234"/>
    </radialGradient>
    <linearGradient id="tb-mesa-far" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6b3228"/>
      <stop offset="100%" stop-color="#3b1b1c"/>
    </linearGradient>
    <linearGradient id="tb-mesa-mid" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3c1b1d"/>
      <stop offset="100%" stop-color="#1c0d13"/>
    </linearGradient>
    <linearGradient id="tb-rim" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#160c12"/>
      <stop offset="86%" stop-color="#1d1016"/>
      <stop offset="100%" stop-color="#c97938"/>
    </linearGradient>
    <filter id="tb-soft" x="-15%" y="-15%" width="130%" height="130%">
      <feGaussianBlur stdDeviation="2.5"/>
    </filter>
  </defs>

  <g id="sky-backdrop">
    <rect width="960" height="540" fill="url(#tb-sky)"/>
    <rect width="960" height="540" fill="url(#tb-sun-glow)"/>
    <!-- Painterly streaky twilight stratus clouds -->
    <path d="M-20,145 C110,122 220,162 360,136 C490,112 620,152 790,128 C860,118 920,132 980,124 L980,162 C820,174 680,156 510,168 C330,180 160,158 -20,174 Z" fill="#6e2a24" opacity="0.42" filter="url(#tb-soft)"/>
    <path d="M40,210 C190,192 310,224 480,202 C630,182 770,216 960,194 L960,226 C790,242 610,216 440,236 C280,252 150,228 40,234 Z" fill="#b8572b" opacity="0.34" filter="url(#tb-soft)"/>
    <path d="M-10,278 C170,262 340,290 540,268 C710,250 840,278 970,264 L970,288 C800,304 610,286 420,298 C240,308 100,294 -10,296 Z" fill="#e69a4a" opacity="0.28" filter="url(#tb-soft)"/>
  </g>

  <g id="celestial-sun-and-astrolabe">
    <!-- Restrained astronomical brass-hairline rings (subtle weird-west motif, NOT an eyeball!) -->
    <circle cx="692" cy="248" r="118" fill="none" stroke="#f0c878" stroke-width="0.9" opacity="0.26" stroke-dasharray="14 8 3 8"/>
    <circle cx="692" cy="248" r="144" fill="none" stroke="#7fd8ce" stroke-width="0.7" opacity="0.22" stroke-dasharray="4 10"/>
    <!-- Low desert sun partially dipping behind far mesa -->
    <circle cx="692" cy="248" r="76" fill="url(#tb-sun-disc)"/>
    <!-- Delicate crescent shadow eclipse kissing upper-left rim (NOT centered!) -->
    <path d="M645,196 A68,68 0 0,1 748,224 A62,62 0 0,0 645,196 Z" fill="#2a1420" opacity="0.32"/>
    <!-- Distant desert birds in flight across sun -->
    <path d="M612,212 Q618,206 624,212 Q630,206 636,213" fill="none" stroke="#36181a" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M648,186 Q652,182 657,186 Q661,182 666,187" fill="none" stroke="#36181a" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M582,232 Q586,228 590,232 Q594,228 598,233" fill="none" stroke="#36181a" stroke-width="1.3" stroke-linecap="round"/>
  </g>

  <g id="far-sandstone-mesas">
    <!-- Organic eroded Monument Valley mittens & canyon ridges -->
    <path d="M0,382 C42,374 62,366 78,342 C86,330 92,312 104,310 C128,306 146,312 154,324 C162,336 168,358 192,364 C236,374 268,364 294,344 C312,330 322,292 338,288 C362,282 396,286 416,294 C432,300 436,332 456,346 C488,366 534,362 572,348 C596,338 608,298 626,294 C652,288 678,292 692,306 C704,318 712,344 742,350 C786,358 824,332 858,318 C896,302 928,316 960,324 L960,540 L0,540 Z" fill="url(#tb-mesa-far)"/>
    <!-- Warm sunlit upper rim highlight along far mesas -->
    <path d="M338,288 C362,282 396,286 416,294 M626,294 C652,288 678,292 692,306 M104,310 C128,306 146,312 154,324" fill="none" stroke="#e49448" stroke-width="1.8" opacity="0.55"/>
  </g>

  <g id="midground-ridge-and-ghost-town">
    <path d="M0,418 C95,392 184,412 292,396 C394,382 478,408 594,390 C692,374 794,388 892,366 C926,358 946,362 960,368 L960,540 L0,540 Z" fill="url(#tb-mesa-mid)"/>
    <!-- Distant frontier church, water tower & telegraph poles on right bluff -->
    <g fill="#221016">
      <!-- False-front saloon & porch -->
      <path d="M760,382 L760,356 L786,356 L786,382 Z"/>
      <path d="M756,368 L790,368 L790,371 L756,371 Z"/>
      <!-- Frontier wooden church with slender belfry & cross -->
      <path d="M798,380 L798,352 L810,330 L822,352 L822,380 Z"/>
      <rect x="808.8" y="317" width="2.4" height="14"/>
      <rect x="804" y="321" width="12" height="2.2"/>
      <!-- Water tower trestle -->
      <rect x="838" y="346" width="16" height="15" rx="2"/>
      <path d="M836,346 L846,337 L856,346 Z"/>
      <path d="M840,361 L836,378 M852,361 L856,378 M846,361 L846,378" stroke="#221016" stroke-width="1.6"/>
      <!-- Telegraph poles receding across desert floor -->
      <path d="M645,388 L645,364 M639,368 L651,368 M705,382 L705,358 M699,362 L711,362" stroke="#281218" stroke-width="1.4"/>
      <path d="M645,368 Q675,376 705,362 Q732,370 760,360" fill="none" stroke="#281218" stroke-width="0.7" opacity="0.65"/>
    </g>
    <!-- Warm tiny lantern windows in the distant town -->
    <rect x="766" y="362" width="4" height="5" fill="#ffc466" opacity="0.85"/>
    <rect x="776" y="362" width="4" height="5" fill="#ffad48" opacity="0.75"/>
    <rect x="807" y="357" width="6" height="9" rx="3" fill="#ffd27d" opacity="0.82"/>
  </g>

  <g id="foreground-bluff-drifter-and-flora">
    <!-- Rocky foreground canyon ledge -->
    <path d="M0,458 C78,440 162,432 254,448 C358,466 476,482 612,470 C742,458 848,434 960,446 L960,540 L0,540 Z" fill="#120a10"/>
    <!-- Organic Saguaro Cactus on far left (curved ribbed silhouette, tapered crown) -->
    <path d="M74,458 C73,418 72,374 74,340 C75,328 89,328 90,340 C92,362 91,382 91,394 C98,394 106,392 108,384 C110,374 109,362 111,354 C113,346 123,346 124,355 C125,368 124,386 121,396 C116,408 102,409 91,408 L91,458 Z" fill="#130b11"/>
    <path d="M74,384 C64,384 56,382 54,374 C52,365 53,356 51,349 C49,342 40,343 39,351 C38,364 40,378 44,388 C49,398 63,399 74,398 Z" fill="#130b11"/>
    <!-- Subtle warm rim on cactus right edges -->
    <path d="M89,336 C91,356 91,376 91,392 M123,354 C124,368 123,384 120,395" fill="none" stroke="#cf7c38" stroke-width="1.2" opacity="0.45"/>

    <!-- Organic gnarled dead mesquite tree on far right bluff -->
    <path d="M902,454 C898,430 892,412 882,396 C872,382 858,376 846,374 M884,404 C894,390 908,382 924,378 M896,422 C908,414 922,412 934,404 M872,386 C866,374 868,364 874,358" fill="none" stroke="#130b11" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M882,396 C872,382 858,376 846,374 M884,404 C894,390 908,382 924,378" fill="none" stroke="#130b11" stroke-width="2.6" stroke-linecap="round"/>

    <!-- SILHOUETTED WEIRD-WEST DRIFTER IN CONTRAPPOSTO WITH BILLOWING DUSTER COAT -->
    <g id="drifter-silhouette" transform="translate(178, 304)">
      <!-- Billowing long duster coat swept left by desert wind -->
      <path d="M12,42 C-6,52 -24,78 -42,118 C-48,130 -34,138 -20,136 C-8,134 2,126 8,112 L10,144 L24,144 L28,108 L36,144 L50,144 C50,122 52,102 48,82 C54,74 58,64 56,54 C54,44 44,38 34,36 Z" fill="url(#tb-rim)"/>
      <!-- Layered riding poncho mantle draped over shoulders -->
      <path d="M8,36 C-4,40 -14,50 -18,64 C-6,70 10,72 28,70 C44,68 54,62 58,54 C54,42 42,34 30,33 Z" fill="#140b11"/>
      <!-- Right arm poised low near holstered revolver on hip -->
      <path d="M46,48 C56,60 60,76 54,90 C50,96 44,94 44,86 C46,74 44,64 40,56 Z" fill="#140b11"/>
      <!-- Holstered revolver barrel peeking below duster edge -->
      <path d="M48,86 L62,102 L57,106 L44,91 Z" fill="#1a0f14"/>
      <!-- Scarf tail whipping in the wind -->
      <path d="M14,34 C-4,34 -22,28 -38,34 C-24,42 -4,44 14,40 Z" fill="#1d0f15"/>
      <!-- Head & curved wide-brimmed gunslinger hat with pinched crown & lone hawk feather -->
      <ellipse cx="26" cy="24" rx="10" ry="12" fill="#12090e"/>
      <!-- Hat crown (organic pinched gambler crown) -->
      <path d="M12,18 C13,6 18,0 26,1 C34,2 39,7 40,18 Z" fill="#12090e"/>
      <!-- Curved sweeping brim -->
      <path d="M-8,20 C8,14 28,13 58,16 C62,17 60,21 52,22 C30,20 8,21 -4,25 C-10,26 -12,22 -8,20 Z" fill="#12090e"/>
      <!-- Feather tucked into hatband -->
      <path d="M16,14 C10,6 4,0 -4,-4 C4,-3 12,2 18,12 Z" fill="#1e1017"/>
      <!-- Warm sunlit rim accent kissing hat crown, poncho & boot right edge -->
      <path d="M36,4 C39,9 40,14 40,18 M42,16 C48,16 54,16 58,17 M46,38 C53,43 57,49 58,54 M52,60 C57,70 57,80 53,89" fill="none" stroke="#f0a854" stroke-width="1.6" stroke-linecap="round" opacity="0.72"/>
      <!-- Subtle turquoise spectral glint beneath hat brim (tiny, eerie, restrained!) -->
      <ellipse cx="29" cy="23.5" rx="2.1" ry="1.1" fill="#8ff2e8" opacity="0.88"/>
      <ellipse cx="35.5" cy="23.5" rx="1.8" ry="1.0" fill="#8ff2e8" opacity="0.82"/>
    </g>

    <!-- Desert sagebrush tufts along bottom bluff -->
    <path d="M292,456 C288,446 280,442 276,444 M294,456 C296,444 304,440 310,444 M293,456 L293,440" fill="none" stroke="#120a10" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M742,462 C738,452 730,448 726,450 M744,462 C748,450 756,446 762,450" fill="none" stroke="#120a10" stroke-width="2.0" stroke-linecap="round"/>
  </g>
</svg>
'''

LOADING_SCENE_SVG = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
  <defs>
    <linearGradient id="ld-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0b0914"/>
      <stop offset="55%" stop-color="#1c1428"/>
      <stop offset="100%" stop-color="#361c22"/>
    </linearGradient>
    <radialGradient id="ld-fireglow" cx="50%" cy="74%" r="48%">
      <stop offset="0%" stop-color="#ffba54" stop-opacity="0.72"/>
      <stop offset="35%" stop-color="#c95a22" stop-opacity="0.34"/>
      <stop offset="72%" stop-color="#3d171a" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#0e0910" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ld-flame-outer" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="#c93b1a"/>
      <stop offset="55%" stop-color="#f28c28"/>
      <stop offset="100%" stop-color="#ffe285"/>
    </linearGradient>
    <linearGradient id="ld-flame-core" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="#ffba42"/>
      <stop offset="100%" stop-color="#fff8d6"/>
    </linearGradient>
    <filter id="ld-blur" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="4"/>
    </filter>
  </defs>
  <rect width="640" height="360" fill="url(#ld-sky)"/>
  <!-- Delicate crescent moon & starry frontier sky -->
  <path d="M510,56 A22,22 0 1,0 532,84 A17,17 0 1,1 510,56 Z" fill="#f2deb0" opacity="0.85"/>
  <!-- Distant desert mesas under starlight -->
  <path d="M0,248 C72,226 146,232 214,202 C248,188 286,192 318,212 C384,228 446,196 512,188 C558,182 602,202 640,210 L640,360 L0,360 Z" fill="#18101c"/>
  <!-- Foreground desert camp ground & warm campfire light pool -->
  <path d="M0,276 C150,256 320,254 480,262 C560,266 608,262 640,258 L640,360 L0,360 Z" fill="#140c11"/>
  <rect width="640" height="360" fill="url(#ld-fireglow)"/>

  <!-- Silhouetted Frontier Saddle & Leaning Lever-Action Rifle on Left -->
  <g fill="#1c1010" stroke="#9e5828" stroke-width="0.9" stroke-opacity="0.55">
    <path d="M138,292 C142,272 152,262 162,260 C168,268 176,272 186,270 C196,268 202,262 208,268 C214,276 214,288 208,294 Z"/>
    <path d="M158,262 C156,252 164,250 166,260 Z"/>
  </g>
  <!-- Silhouetted Broken Wagon Wheel on Right -->
  <g transform="translate(490, 272)" stroke="#231312" fill="none">
    <circle r="38" stroke-width="5"/>
    <circle r="7" fill="#231312"/>
    <path d="M-36,0 L36,0 M0,-36 L0,36 M-26,-26 L26,26 M-26,26 L26,-26" stroke-width="2.4"/>
    <circle r="38" stroke="#c47234" stroke-width="1" stroke-dasharray="30 180" opacity="0.5"/>
  </g>

  <!-- Stone Campfire Ring & Crossed Split Logs -->
  <g transform="translate(320, 278)">
    <ellipse cx="0" cy="14" rx="56" ry="13" fill="#2b140d" opacity="0.8"/>
    <!-- Stones around hearth -->
    <ellipse cx="-38" cy="14" rx="11" ry="6" fill="#2a1c19"/>
    <ellipse cx="-18" cy="20" rx="12" ry="6.5" fill="#32201b"/>
    <ellipse cx="6" cy="21" rx="13" ry="6.5" fill="#2e1d18"/>
    <ellipse cx="29" cy="17" rx="11" ry="6" fill="#271916"/>
    <ellipse cx="42" cy="10" rx="9" ry="5" fill="#211412"/>
    <!-- Crossed firewood logs -->
    <path d="M-36,12 L34,-2 L36,6 L-34,20 Z" fill="#3a1d11" stroke="#6e361c" stroke-width="0.8"/>
    <path d="M-32,-1 L36,13 L33,21 L-35,7 Z" fill="#2d150c" stroke="#5c2b16" stroke-width="0.8"/>
    <!-- Glowing coal bed -->
    <ellipse cx="0" cy="11" rx="22" ry="6" fill="#ff7822" filter="url(#ld-blur)" opacity="0.8"/>
    <!-- Organic curved flame tongues -->
    <path d="M-20,10 C-24,-10 -12,-24 -8,-42 C-2,-28 2,-18 4,-26 C8,-40 6,-52 10,-62 C18,-44 24,-22 20,10 Z" fill="url(#ld-flame-outer)"/>
    <path d="M-10,10 C-12,-4 -4,-18 2,-36 C8,-20 12,-6 10,10 Z" fill="url(#ld-flame-core)"/>
    <!-- Rising soft campfire sparks -->
    <circle cx="-18" cy="-58" r="1.8" fill="#ffd978" opacity="0.85"/>
    <circle cx="14" cy="-78" r="2.0" fill="#ffbe54" opacity="0.8"/>
    <circle cx="-4" cy="-94" r="1.4" fill="#ffe8a6" opacity="0.7"/>
    <circle cx="26" cy="-52" r="1.5" fill="#ff9e38" opacity="0.75"/>
    <circle cx="-28" cy="-36" r="1.3" fill="#ffc964" opacity="0.65"/>
    <circle cx="6" cy="-118" r="1.2" fill="#ffd978" opacity="0.5"/>
  </g>
</svg>
'''


def render_svg_via_inkscape(svg_path: Path, png_path: Path, w: int, h: int):
    cmd = ["inkscape", str(svg_path), "--export-type=png", f"--export-filename={png_path}",
           f"--export-width={w}", f"--export-height={h}"]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    ok = res.returncode == 0 and png_path.exists()
    print(f"  [Inkscape 1.4 Render] {svg_path.name} -> {png_path.name} ({w}x{h}): ok={ok}")
    if not ok:
        raise RuntimeError(res.stderr)


def build_hybrid_scene(name: str, svg_text: str, w: int, h: int, seed: int):
    svg_path = SVG_SCENE_DIR / f"{name}.svg"
    svg_path.write_text(svg_text, encoding="utf-8")
    tmp_png = Path(f"/tmp/{name}_ink.png")
    render_svg_via_inkscape(svg_path, tmp_png, w, h)
    base = Image.open(tmp_png).convert("RGBA")

    # Layer 2 in Krita: Hand-painted warm desert grain + starlight speckles + atmospheric haze
    grain = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gpx = grain.load()
    grid = _fbm_tile(w, h, 8, 3, seed)
    rng = random.Random(seed)
    for y in range(h):
        for x in range(w):
            v = grid[y][x]
            if v > 0.54:
                gpx[x, y] = (242, 186, 114, int((v - 0.54) * 56))
            elif v < 0.44:
                gpx[x, y] = (18, 10, 22, int((0.44 - v) * 68))
    # Tiny hand-scattered crisp stars in upper sky
    for _ in range(95):
        sx, sy = rng.randint(8, w - 8), rng.randint(6, int(h * 0.42))
        gpx[sx, sy] = (255, 240, 206, rng.randint(90, 210))

    # Layer 3 in Krita: Subtle painted border vignette
    vig = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    vpx = vig.load()
    for y in range(h):
        dy = (y - h * 0.48) / (h * 0.56)
        for x in range(w):
            dx = (x - w * 0.50) / (w * 0.56)
            d = max(0.0, (dx * dx + dy * dy) - 0.42)
            vpx[x, y] = (12, 7, 11, int(min(1.0, d * 0.85) * 180))

    kra = KRA_DIR / f"{name}.kra"
    write_kra(kra, name, [
        ("Inkscape_Vector_Scene", base, "normal", 255),
        ("Krita_Painted_Atmosphere_Grain", grain, "normal", 215),
        ("Krita_Edge_Vignette", vig, "normal", 255),
    ])
    out_png = TEX_DIR / f"{name}.png"
    export_via_krita(kra, out_png)
    Image.open(out_png).convert("RGB").save(TEX_DIR / f"{name}.jpg", quality=90, optimize=True)
    out_png.unlink(missing_ok=True)
    tmp_png.unlink(missing_ok=True)


if __name__ == "__main__":
    print("=== BUILDING INKSCAPE + KRITA HYBRID PAINTED SCENES ===")
    build_hybrid_scene("title_backdrop", TITLE_SCENE_SVG, 960, 540, 1889)
    build_hybrid_scene("loading_vignette", LOADING_SCENE_SVG, 640, 360, 1891)
    print("DONE!")
