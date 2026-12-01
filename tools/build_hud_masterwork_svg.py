#!/usr/bin/env python3
"""
Crafted Gameplay HUD SVG Masterworks (Frontier Grimoire & Gunslinger Tack)
Generates 5 deeply illustrated, layered SVG frames for the Gameplay HUD:
  - hud_vitals_plate.svg     (Left Player Status Plate: stitched leather, brass nameplate, recessed bezels)
  - hud_weapon_bandolier.svg (Right Weapon Plate: gunsmith's leather & iron, recessed cylinder housing)
  - hud_hotbar_rail.svg      (Bottom Gunbelt: contoured leather belt, brass buckle, holster loops)
  - hud_compass_bezel.svg    (Top Compass: engraved brass sighting instrument, compass rose & needle)
  - hud_location_ribbon.svg  (Location Plaque: aged parchment & brass-riveted nameplate)
"""
import os

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "web", "openworld", "assets", "ui_art", "frames")
os.makedirs(OUT_DIR, exist_ok=True)

SHARED_DEFS = """
  <defs>
    <linearGradient id="leatherGrad" x1="0" y1="0" x2="0.15" y2="1">
      <stop offset="0%" stop-color="#4e2d1a"/>
      <stop offset="45%" stop-color="#351d11"/>
      <stop offset="100%" stop-color="#1e0f09"/>
    </linearGradient>
    <linearGradient id="leatherDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2a160d"/>
      <stop offset="100%" stop-color="#140905"/>
    </linearGradient>
    <linearGradient id="brassGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f2d68a"/>
      <stop offset="28%" stop-color="#c99b44"/>
      <stop offset="68%" stop-color="#8a6020"/>
      <stop offset="100%" stop-color="#4f330d"/>
    </linearGradient>
    <linearGradient id="brassBevel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffe7a3"/>
      <stop offset="50%" stop-color="#b58634"/>
      <stop offset="100%" stop-color="#5c3b10"/>
    </linearGradient>
    <linearGradient id="ironGrad" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="#484e58"/>
      <stop offset="45%" stop-color="#25282e"/>
      <stop offset="100%" stop-color="#111217"/>
    </linearGradient>
    <linearGradient id="parchmentGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#dfc99f"/>
      <stop offset="50%" stop-color="#c4a774"/>
      <stop offset="100%" stop-color="#967443"/>
    </linearGradient>
    <radialGradient id="recessGlow" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#1d1815"/>
      <stop offset="75%" stop-color="#120d0b"/>
      <stop offset="100%" stop-color="#090605"/>
    </radialGradient>
    <filter id="dropShadow" x="-4%" y="-4%" width="108%" height="112%">
      <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#080403" flood-opacity="0.75"/>
    </filter>
  </defs>
"""

def rivet(cx, cy, r=3.2):
    return (
        f'<g class="rivet">'
        f'<circle cx="{cx}" cy="{cy}" r="{r+1.1}" fill="#140b07"/>'
        f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#brassBevel)" stroke="#160e0b" stroke-width="0.9"/>'
        f'<circle cx="{cx-0.8}" cy="{cy-0.8}" r="{r*0.36}" fill="#fff1c4" opacity="0.75"/>'
        f'</g>'
    )

def write_svg(name, body):
    path = os.path.join(OUT_DIR, name)
    with open(path, "w", encoding="utf-8") as f:
        f.write(body.strip() + "\n")
    print(f"Wrote {name} ({os.path.getsize(path)} bytes)")

# 1. LEFT PLAYER STATUS PLATE (hud_vitals_plate.svg) — 400x136
vitals_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 136" width="400" height="136">
  {SHARED_DEFS}
  <!-- Outer Forged Iron Backing -->
  <path d="M 16,6 L 378,6 L 394,22 L 394,116 L 378,130 L 14,130 L 4,118 L 4,20 Z"
        fill="url(#ironGrad)" stroke="#120b08" stroke-width="2.5" filter="url(#dropShadow)"/>
  <!-- Main Stitched Saddle Leather Body -->
  <path d="M 20,10 L 374,10 L 389,25 L 389,112 L 374,125 L 18,125 L 9,114 L 9,23 Z"
        fill="url(#leatherGrad)" stroke="#160e0b" stroke-width="1.8"/>
  <!-- Leather Creases & Worn Highlights -->
  <path d="M 24,18 Q 140,13 280,18 T 382,28" fill="none" stroke="#6b4027" stroke-width="1.2" opacity="0.45"/>
  <path d="M 14,108 Q 110,118 220,114 T 380,110" fill="none" stroke="#180b06" stroke-width="1.6" opacity="0.65"/>
  <!-- Hand-Stitched Perimeter -->
  <path d="M 23,14 L 371,14 L 384,27 L 384,109 L 371,121 L 21,121 L 13,111 L 13,25 Z"
        fill="none" stroke="#c89f6d" stroke-width="1.2" stroke-dasharray="5,3.5" opacity="0.72"/>
  <!-- Engraved Brass Corner Clasps -->
  <path d="M 8,24 L 8,10 L 26,10 L 22,16 L 14,16 L 14,22 Z" fill="url(#brassGrad)" stroke="#160e0b" stroke-width="1.1"/>
  <path d="M 372,10 L 390,10 L 390,26 L 384,22 L 384,16 L 376,16 Z" fill="url(#brassGrad)" stroke="#160e0b" stroke-width="1.1"/>
  <path d="M 8,112 L 8,126 L 26,126 L 22,120 L 14,120 L 14,114 Z" fill="url(#brassGrad)" stroke="#160e0b" stroke-width="1.1"/>
  <path d="M 372,126 L 390,126 L 390,110 L 384,114 L 384,120 L 376,120 Z" fill="url(#brassGrad)" stroke="#160e0b" stroke-width="1.1"/>
  <!-- Top Brass Nameplate Channel -->
  <path d="M 28,17 L 368,17 L 374,23 L 374,35 L 368,40 L 28,40 L 22,35 L 22,23 Z"
        fill="url(#leatherDark)" stroke="url(#brassBevel)" stroke-width="1.4"/>
  <!-- Bottom Recessed Needs & Ledger Channel -->
  <path d="M 24,96 L 374,96 L 379,101 L 379,115 L 374,119 L 24,119 L 19,115 L 19,101 Z"
        fill="url(#recessGlow)" stroke="#5c3b10" stroke-width="1.2"/>
  <!-- Corner Rivets -->
  {rivet(18, 18, 2.8)}
  {rivet(380, 18, 2.8)}
  {rivet(18, 118, 2.8)}
  {rivet(380, 118, 2.8)}
</svg>"""
write_svg("hud_vitals_plate.svg", vitals_svg)

# 2. RIGHT WEAPON INFORMATION PLATE (hud_weapon_bandolier.svg) — 400x136
weapon_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 136" width="400" height="136">
  {SHARED_DEFS}
  <!-- Outer Forged Iron Backing -->
  <path d="M 22,6 L 384,6 L 396,20 L 396,118 L 384,130 L 22,130 L 6,116 L 6,22 Z"
        fill="url(#ironGrad)" stroke="#120b08" stroke-width="2.5" filter="url(#dropShadow)"/>
  <!-- Main Stitched Saddle Leather Body -->
  <path d="M 26,10 L 380,10 L 391,23 L 391,114 L 380,125 L 26,125 L 11,112 L 11,25 Z"
        fill="url(#leatherGrad)" stroke="#160e0b" stroke-width="1.8"/>
  <!-- Hand-Stitched Perimeter -->
  <path d="M 29,14 L 377,14 L 387,25 L 387,111 L 377,121 L 29,121 L 16,109 L 16,27 Z"
        fill="none" stroke="#c89f6d" stroke-width="1.2" stroke-dasharray="5,3.5" opacity="0.72"/>
  <!-- Recessed Gunsmith's Cylinder Housing (Right Side) -->
  <circle cx="332" cy="68" r="46" fill="url(#recessGlow)" stroke="url(#brassBevel)" stroke-width="2.4"/>
  <circle cx="332" cy="68" r="41" fill="none" stroke="#5c3b10" stroke-width="1.1" stroke-dasharray="3,4"/>
  <circle cx="332" cy="68" r="35" fill="none" stroke="#2f241c" stroke-width="1"/>
  <!-- Brass Nameplate & Caliber Channel (Left Side) -->
  <path d="M 26,17 L 274,17 L 280,23 L 280,38 L 274,43 L 26,43 L 20,38 L 20,23 Z"
        fill="url(#leatherDark)" stroke="url(#brassBevel)" stroke-width="1.4"/>
  <!-- Recessed Ammo Tally Well -->
  <path d="M 24,49 L 276,49 L 281,54 L 281,92 L 276,97 L 24,97 L 19,92 L 19,54 Z"
        fill="url(#recessGlow)" stroke="#6e4a1b" stroke-width="1.3"/>
  <!-- Engraved Brass Divider -->
  <line x1="24" y1="103" x2="276" y2="103" stroke="url(#brassGrad)" stroke-width="1.4" opacity="0.8"/>
  <!-- Corner Rivets -->
  {rivet(20, 18, 2.8)}
  {rivet(382, 18, 2.8)}
  {rivet(20, 118, 2.8)}
  {rivet(382, 118, 2.8)}
</svg>"""
write_svg("hud_weapon_bandolier.svg", weapon_svg)

# 3. BOTTOM GUNBELT HOTBAR RAIL (hud_hotbar_rail.svg) — 460x68
hotbar_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 68" width="460" height="68">
  {SHARED_DEFS}
  <!-- Contoured Leather Gunbelt Silhouette -->
  <path d="M 18,12 Q 230,4 442,12 L 454,34 L 442,58 Q 230,64 18,58 L 6,34 Z"
        fill="url(#leatherGrad)" stroke="#140b07" stroke-width="2.4" filter="url(#dropShadow)"/>
  <!-- Belt Edge Bevel & Stitching -->
  <path d="M 22,16 Q 230,9 438,16 L 448,34 L 438,54 Q 230,59 22,54 L 12,34 Z"
        fill="none" stroke="#c89f6d" stroke-width="1.1" stroke-dasharray="5,3.5" opacity="0.7"/>
  <!-- Left & Right Brass Belt Buckles / Keepers -->
  <rect x="8" y="22" width="12" height="24" rx="3" fill="url(#brassGrad)" stroke="#160e0b" stroke-width="1.3"/>
  <rect x="440" y="22" width="12" height="24" rx="3" fill="url(#brassGrad)" stroke="#160e0b" stroke-width="1.3"/>
  {rivet(28, 34, 2.4)}
  {rivet(432, 34, 2.4)}
</svg>"""
write_svg("hud_hotbar_rail.svg", hotbar_svg)

# 4. TOP ENGRAVED BRASS COMPASS BEZEL (hud_compass_bezel.svg) — 360x58
compass_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 58" width="360" height="58">
  {SHARED_DEFS}
  <!-- Outer Forged Iron & Brass Sighting Bar -->
  <path d="M 22,12 L 152,12 L 164,4 L 196,4 L 208,12 L 338,12 L 352,26 L 338,40 L 208,40 L 196,50 L 164,50 L 152,40 L 22,40 L 8,26 Z"
        fill="url(#ironGrad)" stroke="#120b08" stroke-width="2" filter="url(#dropShadow)"/>
  <!-- Recessed Compass Dial Strip -->
  <path d="M 26,16 L 334,16 L 344,26 L 334,36 L 26,36 L 16,26 Z"
        fill="url(#recessGlow)" stroke="url(#brassBevel)" stroke-width="1.4"/>
  <!-- Engraved Degree Ticks -->
  <g stroke="#c99b44" stroke-width="1" opacity="0.55">
    <line x1="45" y1="17" x2="45" y2="22"/><line x1="65" y1="17" x2="65" y2="21"/>
    <line x1="85" y1="17" x2="85" y2="22"/><line x1="105" y1="17" x2="105" y2="21"/>
    <line x1="125" y1="17" x2="125" y2="22"/><line x1="235" y1="17" x2="235" y2="22"/>
    <line x1="255" y1="17" x2="255" y2="21"/><line x1="275" y1="17" x2="275" y2="22"/>
    <line x1="295" y1="17" x2="295" y2="21"/><line x1="315" y1="17" x2="315" y2="22"/>
  </g>
  <!-- Center Engraved Brass Compass Rose Housing -->
  <circle cx="180" cy="27" r="22" fill="url(#leatherDark)" stroke="url(#brassBevel)" stroke-width="2.2"/>
  <circle cx="180" cy="27" r="17" fill="none" stroke="#8a6020" stroke-width="1" stroke-dasharray="2,2"/>
  <!-- Compass Rose Star & Needle -->
  <polygon points="180,9 183,24 196,27 183,30 180,45 177,30 164,27 177,24" fill="url(#brassGrad)" stroke="#160e0b" stroke-width="0.9"/>
  <polygon points="180,11 182,25 178,25" fill="#d94e38"/>
  <circle cx="180" cy="27" r="2.6" fill="#fff0c2" stroke="#160e0b" stroke-width="0.9"/>
  {rivet(20, 26, 2.3)}
  {rivet(340, 26, 2.3)}
</svg>"""
write_svg("hud_compass_bezel.svg", compass_svg)

# 5. LOCATION & TIME PLAQUE (hud_location_ribbon.svg) — 300x36
loc_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 36" width="300" height="36">
  {SHARED_DEFS}
  <path d="M 14,4 L 286,4 L 296,18 L 286,32 L 14,32 L 4,18 Z"
        fill="url(#leatherDark)" stroke="url(#brassBevel)" stroke-width="1.6" filter="url(#dropShadow)"/>
  <path d="M 18,7 L 282,7 L 290,18 L 282,29 L 18,29 L 10,18 Z"
        fill="none" stroke="#8a6020" stroke-width="0.9" opacity="0.65"/>
  {rivet(14, 18, 2.2)}
  {rivet(286, 18, 2.2)}
</svg>"""
write_svg("hud_location_ribbon.svg", loc_svg)
