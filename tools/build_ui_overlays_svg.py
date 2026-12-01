#!/usr/bin/env python3
"""
Weird West HUD Art Direction Overhaul — Original Illustrated Overlays,
Dividers, Deadeye Cartridge Pips, Reload Stamp & Illustrated Field Guide Card.

100% original editable SVGs replacing every legacy HND UI image reference.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRAMES_DIR = ROOT / "web" / "openworld" / "assets" / "ui_art" / "frames"
FRAMES_DIR.mkdir(parents=True, exist_ok=True)

ASSETS = {}

# 1. Original Braided Hemp Rope & Brass Ferrule Divider
ASSETS["divider_rope.svg"] = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 18" width="420" height="18">
  <defs>
    <linearGradient id="rp-brass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff0c0"/>
      <stop offset="35%" stop-color="#d6a042"/>
      <stop offset="100%" stop-color="#6b4414"/>
    </linearGradient>
    <pattern id="rp-braid" width="18" height="12" patternUnits="userSpaceOnUse">
      <path d="M0,10 C4,2 10,2 14,10 M9,10 C13,2 18,2 22,10" fill="none" stroke="#c89e64" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M0,10 C4,2 10,2 14,10" fill="none" stroke="#5c3b1c" stroke-width="1" opacity="0.7"/>
    </pattern>
  </defs>
  <g id="rope-divider">
    <rect x="26" y="4" width="368" height="10" rx="5" fill="#462c14" stroke="#160d0a" stroke-width="1.3"/>
    <rect x="28" y="4" width="364" height="10" rx="5" fill="url(#rp-braid)"/>
    <!-- Brass end ferrules -->
    <path d="M4,9 L18,3 L32,3 L32,15 L18,15 Z" fill="url(#rp-brass)" stroke="#160d0a" stroke-width="1.2"/>
    <path d="M416,9 L402,3 L388,3 L388,15 L402,15 Z" fill="url(#rp-brass)" stroke="#160d0a" stroke-width="1.2"/>
    <!-- Center engraved brass clasp diamond -->
    <polygon points="210,1 224,9 210,17 196,9" fill="url(#rp-brass)" stroke="#160d0a" stroke-width="1.2"/>
    <polygon points="210,5 215,9 210,13 205,9" fill="#48c4b8" stroke="#160d0a" stroke-width="0.9"/>
  </g>
</svg>
'''

# 2. Original Deadeye Brass Cartridge Pips (Full / Partial / Empty)
ASSETS["hud_qd_pip_full.svg"] = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 16" width="36" height="16">
  <defs>
    <linearGradient id="qdf-b" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff7cf"/>
      <stop offset="35%" stop-color="#f0ba48"/>
      <stop offset="85%" stop-color="#9e6718"/>
      <stop offset="100%" stop-color="#5e3a0c"/>
    </linearGradient>
    <linearGradient id="qdf-tip" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff8dc"/>
      <stop offset="45%" stop-color="#e89a38"/>
      <stop offset="100%" stop-color="#874210"/>
    </linearGradient>
  </defs>
  <g stroke="#160d0a" stroke-width="1.4" stroke-linejoin="round">
    <rect x="2" y="2.5" width="4" height="11" rx="1" fill="url(#qdf-b)"/>
    <rect x="6" y="3.5" width="16" height="9" fill="url(#qdf-b)"/>
    <path d="M22,3.5 C28,3.5 33,5.5 34,8 C33,10.5 28,12.5 22,12.5 Z" fill="url(#qdf-tip)"/>
    <line x1="8" y1="5.8" x2="20" y2="5.8" stroke="#fffbe0" stroke-width="1" opacity="0.85"/>
  </g>
</svg>
'''

ASSETS["hud_qd_pip_empty.svg"] = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 16" width="36" height="16">
  <g stroke="#140c0a" stroke-width="1.3" stroke-linejoin="round" opacity="0.72">
    <rect x="2" y="2.5" width="4" height="11" rx="1" fill="#3a2819"/>
    <rect x="6" y="3.5" width="16" height="9" fill="#281a11"/>
    <path d="M22,3.5 C28,3.5 33,5.5 34,8 C33,10.5 28,12.5 22,12.5 Z" fill="#1d130d" stroke-dasharray="2.5 1.8"/>
  </g>
</svg>
'''

# 3. Original Stamped Brass & Crimson RELOAD Cartridge Banner
ASSETS["hud_reload_stamp.svg"] = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 46" width="240" height="46">
  <defs>
    <linearGradient id="rl-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8c231c"/>
      <stop offset="50%" stop-color="#5a1412"/>
      <stop offset="100%" stop-color="#300a0b"/>
    </linearGradient>
    <linearGradient id="rl-brass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fff2c4"/>
      <stop offset="40%" stop-color="#e0a844"/>
      <stop offset="100%" stop-color="#7c5016"/>
    </linearGradient>
  </defs>
  <g id="reload-stamp">
    <path d="M18,5 L222,5 L234,23 L222,41 L18,41 L6,23 Z" fill="url(#rl-bg)" stroke="url(#rl-brass)" stroke-width="2.4"/>
    <path d="M23,10 L217,10 L226,23 L217,36 L23,36 L14,23 Z" fill="none" stroke="#f0c46c" stroke-width="0.9" stroke-dasharray="4 3" opacity="0.72"/>
    <!-- Left & right brass stars -->
    <polygon points="34,15 36,20 41,20.5 37,24 38.5,29 34,26 29.5,29 31,24 27,20.5 32,20" fill="url(#rl-brass)" stroke="#180b08" stroke-width="0.9"/>
    <polygon points="206,15 208,20 213,20.5 209,24 210.5,29 206,26 201.5,29 203,24 199,20.5 204,20" fill="url(#rl-brass)" stroke="#180b08" stroke-width="0.9"/>
    <text x="120" y="29" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-weight="bold" letter-spacing="3.5" fill="#fff0c6" stroke="#180a08" stroke-width="2.4" paint-order="stroke">RELOAD [R]</text>
  </g>
</svg>
'''

# 4. Subtle Original Weathered Slouch-Hat Brim HUD Top Silhouette (transparent bottom 88%!)
ASSETS["overlay_hat_brim.svg"] = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720" preserveAspectRatio="none">
  <defs>
    <linearGradient id="hb-felt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#140c09"/>
      <stop offset="55%" stop-color="#281811"/>
      <stop offset="88%" stop-color="#3b2418"/>
      <stop offset="100%" stop-color="#1a0f0a"/>
    </linearGradient>
    <linearGradient id="hb-sh" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0d0706" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="#0d0706" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <!-- Soft brim shadow cast just beneath top rim -->
  <path d="M0,0 L1280,0 L1280,108 C1040,62 840,46 640,44 C440,46 240,62 0,108 Z" fill="url(#hb-sh)"/>
  <!-- Curved weathered felt hat brim hugging ONLY top outer corners so center viewport stays wide open! -->
  <path d="M0,0 L1280,0 L1280,74 C1060,34 860,20 640,18 C420,20 220,34 0,74 Z" fill="url(#hb-felt)" stroke="#120906" stroke-width="2.5"/>
  <!-- Subtle warm saddle-stitched leather brim edge binding -->
  <path d="M0,69 C220,29 420,16 640,14 C860,16 1060,29 1280,69" fill="none" stroke="#8c5f34" stroke-width="2" stroke-dasharray="9 6" opacity="0.58"/>
</svg>
'''

# 5. Original Engraved Brass Frontier Telescopic Sight Overlay (Heki Bow / Rifle Zoom)
ASSETS["overlay_zoom_scope.svg"] = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <radialGradient id="sc-vig" cx="50%" cy="50%" r="50%">
      <stop offset="76%" stop-color="#0a0605" stop-opacity="0"/>
      <stop offset="93%" stop-color="#0e0806" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#090504" stop-opacity="0.96"/>
    </radialGradient>
    <linearGradient id="sc-brass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f7da92"/>
      <stop offset="50%" stop-color="#b6822c"/>
      <stop offset="100%" stop-color="#5d3c12"/>
    </linearGradient>
  </defs>
  <circle cx="300" cy="300" r="286" fill="url(#sc-vig)" stroke="url(#sc-brass)" stroke-width="8"/>
  <circle cx="300" cy="300" r="274" fill="none" stroke="#180d09" stroke-width="3"/>
  <circle cx="300" cy="300" r="196" fill="none" stroke="#e8c26e" stroke-width="1" stroke-dasharray="6 10" opacity="0.48"/>
  <!-- Fine engraved crosshairs with open center aiming bead -->
  <g stroke="#140b08" stroke-width="3.2" opacity="0.75">
    <line x1="24" y1="300" x2="278" y2="300"/>
    <line x1="322" y1="300" x2="576" y2="300"/>
    <line x1="300" y1="24" x2="300" y2="278"/>
    <line x1="300" y1="322" x2="300" y2="576"/>
  </g>
  <g stroke="#f5d68a" stroke-width="1.3">
    <line x1="24" y1="300" x2="278" y2="300"/>
    <line x1="322" y1="300" x2="576" y2="300"/>
    <line x1="300" y1="24" x2="300" y2="278"/>
    <line x1="300" y1="322" x2="300" y2="576"/>
    <!-- Rangefinder mil ticks -->
    <line x1="292" y1="350" x2="308" y2="350"/>
    <line x1="294" y1="390" x2="306" y2="390"/>
    <line x1="296" y1="430" x2="304" y2="430"/>
  </g>
  <circle cx="300" cy="300" r="3" fill="#ffcf6e" stroke="#140a08" stroke-width="1.2"/>
</svg>
'''

# 6. Original Restrained Cursed-Mask Horn Edge Vignette (Basilissa Rage)
ASSETS["overlay_mask_horns.svg"] = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720" preserveAspectRatio="none">
  <defs>
    <radialGradient id="mh-aura" cx="50%" cy="50%" r="58%">
      <stop offset="68%" stop-color="#5c0a0a" stop-opacity="0"/>
      <stop offset="100%" stop-color="#4d080c" stop-opacity="0.62"/>
    </radialGradient>
    <linearGradient id="mh-horn" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f2dec0"/>
      <stop offset="48%" stop-color="#a86d48"/>
      <stop offset="86%" stop-color="#4e231c"/>
      <stop offset="100%" stop-color="#210b0c"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#mh-aura)"/>
  <!-- Sculpted sweeping curved bone horns with growth ridges arching along top corners -->
  <g stroke="#180808" stroke-width="3" stroke-linejoin="round" opacity="0.9">
    <path d="M-8,118 C22,74 72,38 148,18 C202,4 252,18 292,56 C236,34 176,34 128,58 C78,84 44,124 20,174 L-8,158 Z" fill="url(#mh-horn)"/>
    <path d="M54,72 L74,98 M96,46 L116,74 M144,28 L158,52 M194,24 L204,44" fill="none" stroke="#3c1814" stroke-width="2.5" opacity="0.65"/>
    <path d="M1288,118 C1258,74 1208,38 1132,18 C1078,4 1028,18 988,56 C1044,34 1104,34 1152,58 C1202,84 1236,124 1260,174 L1288,158 Z" fill="url(#mh-horn)"/>
    <path d="M1226,72 L1206,98 M1184,46 L1164,74 M1136,28 L1122,52 M1086,24 L1076,44" fill="none" stroke="#3c1814" stroke-width="2.5" opacity="0.65"/>
  </g>
</svg>
'''

# 7. Original Hand-Illustrated Weird West Drifter's Field Guide Card (Replaces copyrighted HND DRFTHELP!)
ASSETS["panel_field_guide.svg"] = '''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 420" width="340" height="420">
  <defs>
    <linearGradient id="fg-parch" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stop-color="#efe0bc"/>
      <stop offset="52%" stop-color="#dcc192"/>
      <stop offset="100%" stop-color="#b58f5c"/>
    </linearGradient>
    <linearGradient id="fg-brass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fff0c0"/>
      <stop offset="50%" stop-color="#cc9436"/>
      <stop offset="100%" stop-color="#6d4614"/>
    </linearGradient>
    <linearGradient id="fg-iron" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#7c8590"/>
      <stop offset="55%" stop-color="#3b4049"/>
      <stop offset="100%" stop-color="#1b1e24"/>
    </linearGradient>
  </defs>
  <!-- Aged parchment folio plate with brass corners -->
  <rect x="6" y="6" width="328" height="408" rx="6" fill="url(#fg-parch)" stroke="#3d2412" stroke-width="3"/>
  <rect x="14" y="14" width="312" height="392" rx="3" fill="none" stroke="#7c5426" stroke-width="1.3"/>
  <rect x="18" y="18" width="304" height="384" rx="2" fill="none" stroke="#7c5426" stroke-width="0.7" stroke-dasharray="5 3"/>
  <!-- Corner brass studs -->
  <circle cx="24" cy="24" r="3.5" fill="url(#fg-brass)" stroke="#24130a" stroke-width="1"/>
  <circle cx="316" cy="24" r="3.5" fill="url(#fg-brass)" stroke="#24130a" stroke-width="1"/>
  <circle cx="24" cy="396" r="3.5" fill="url(#fg-brass)" stroke="#24130a" stroke-width="1"/>
  <circle cx="316" cy="396" r="3.5" fill="url(#fg-brass)" stroke="#24130a" stroke-width="1"/>

  <!-- Engraved Title Header -->
  <text x="170" y="45" text-anchor="middle" font-family="Georgia, serif" font-size="11" letter-spacing="2.2" font-weight="bold" fill="#6b3e18">FRONTIER GUNSLINGER MANUAL</text>
  <text x="170" y="69" text-anchor="middle" font-family="Georgia, serif" font-size="19.5" font-weight="bold" fill="#231309">DRIFTER'S FIELD GUIDE</text>
  <line x1="36" y1="78" x2="304" y2="78" stroke="#6c451e" stroke-width="1.4"/>

  <!-- Section 1: Hand-illustrated 8-Chamber Cylinder & Fan-Fire diagram -->
  <g transform="translate(62, 134)">
    <circle cx="0" cy="0" r="31" fill="url(#fg-iron)" stroke="#1a0f0a" stroke-width="2"/>
    <circle cx="0" cy="0" r="6.5" fill="url(#fg-brass)" stroke="#1a0f0a" stroke-width="1.2"/>
    <circle cx="0" cy="-18.5" r="5.5" fill="#e8b244" stroke="#1a0f0a" stroke-width="1.3"/>
    <circle cx="13" cy="-13" r="5.5" fill="#e8b244" stroke="#1a0f0a" stroke-width="1.3"/>
    <circle cx="18.5" cy="0" r="5.5" fill="#a2e0f8" stroke="#1a0f0a" stroke-width="1.3"/>
    <circle cx="13" cy="13" r="5.5" fill="#f5efe0" stroke="#1a0f0a" stroke-width="1.3"/>
    <circle cx="0" cy="18.5" r="5.5" fill="#54381e" stroke="#1a0f0a" stroke-width="1.3"/>
    <circle cx="-13" cy="13" r="5.5" fill="#54381e" stroke="#1a0f0a" stroke-width="1.3"/>
    <circle cx="-18.5" cy="0" r="5.5" fill="#1c110a" stroke="#1a0f0a" stroke-width="1.3"/>
    <circle cx="-13" cy="-13" r="5.5" fill="#e8b244" stroke="#1a0f0a" stroke-width="1.3"/>
  </g>
  <g font-family="Georgia, serif" fill="#24140a">
    <text x="106" y="114" font-size="11.8" font-weight="bold">I. SIX-SHOOTER &amp; AMMO</text>
    <text x="106" y="131" font-size="10.2" fill="#462b14">• Rapid LMB: Fan-the-Hammer</text>
    <text x="106" y="146" font-size="10.2" fill="#462b14">• [X] Cycle Lead / Silver / Salt</text>
    <text x="106" y="161" font-size="10.2" fill="#462b14">• [R] Reload · [V] Gun Spin</text>
  </g>
  <line x1="34" y1="182" x2="306" y2="182" stroke="#8a6234" stroke-width="1" stroke-dasharray="4 3"/>

  <!-- Section 2: Bullwhip Timed Parry + Hat Throw -->
  <g transform="translate(62, 234)" stroke="#1c0f0a" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-20,18 L-7,5" stroke="#8a5420" stroke-width="5.6"/>
    <path d="M-7,5 C5,-8 25,-2 22,-17 C18,-28 -6,-28 -15,-17 C-22,-8 -9,4 5,-2 C16,-6 15,-15 4,-13" fill="none" stroke="#5a3114" stroke-width="4.4"/>
    <path d="M-7,5 C5,-8 25,-2 22,-17 C18,-28 -6,-28 -15,-17 C-22,-8 -9,4 5,-2 C16,-6 15,-15 4,-13" fill="none" stroke="#d49650" stroke-width="2.2"/>
  </g>
  <g font-family="Georgia, serif" fill="#24140a">
    <text x="106" y="210" font-size="11.8" font-weight="bold">II. BULLWHIP &amp; HAT TRICK</text>
    <text x="106" y="227" font-size="10.2" fill="#462b14">• [F / RMB] Whip &amp; Timed Parry</text>
    <text x="106" y="242" font-size="10.2" fill="#462b14">• 220ms Parry Deflects Shots</text>
    <text x="106" y="257" font-size="10.2" fill="#462b14">• [G] Throw Hat Distraction</text>
  </g>
  <line x1="34" y1="278" x2="306" y2="278" stroke="#8a6234" stroke-width="1" stroke-dasharray="4 3"/>

  <!-- Section 3: Deadeye Quickdraw & Frontier Ledger -->
  <g transform="translate(62, 330)">
    <circle cx="0" cy="0" r="26" fill="url(#fg-brass)" stroke="#1a0f0a" stroke-width="2"/>
    <circle cx="0" cy="0" r="19" fill="#2b170c" stroke="#1a0f0a" stroke-width="1.2"/>
    <polygon points="0,-15 4,-4 15,-4 6,3 9,14 0,7 -9,14 -6,3 -15,-4 -4,-4" fill="url(#fg-brass)" stroke="#1a0f0a" stroke-width="1"/>
  </g>
  <g font-family="Georgia, serif" fill="#24140a">
    <text x="106" y="306" font-size="11.8" font-weight="bold">III. DEADEYE &amp; SURVIVAL</text>
    <text x="106" y="323" font-size="10.2" fill="#462b14">• [Q] Deadeye (3 Brass Charges)</text>
    <text x="106" y="338" font-size="10.2" fill="#462b14">• [C] Slide / Crouch · [H] Bandage</text>
    <text x="106" y="353" font-size="10.2" fill="#462b14">• [I/K/M/J/L] Frontier Ledger</text>
    <text x="106" y="368" font-size="10.2" fill="#462b14">• [B] 3D Camp Build · [E] Interact</text>
  </g>
  <text x="170" y="396" text-anchor="middle" font-family="Georgia, serif" font-size="8.6" letter-spacing="1.2" fill="#6b441e">DUSTWATER CROSSING · TERRITORIAL SEAL</text>
</svg>
'''

if __name__ == "__main__":
    for fn, svg in ASSETS.items():
        p = FRAMES_DIR / fn
        p.write_text(svg, encoding="utf-8")
        print(f"  wrote {p.relative_to(ROOT)} ({len(svg)} B)")
    print(f"Total overlay/guide SVGs written: {len(ASSETS)}")
