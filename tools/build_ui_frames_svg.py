#!/usr/bin/env python3
"""
Weird West HUD Art Direction Overhaul — Handcrafted Editable SVG Frames Builder.

Follows `draw-better-svg` composition -> structure -> geometry -> 5-value lighting -> review
principles:
  - Unified warm upper-left light vector (azimuth 225°, elevation 42°)
  - Consistent forged ink outline (#160e0c) + engraved brass bevels + cool deep shadows
  - Named semantic <g> layers & file-prefixed gradient/filter IDs (zero collisions)
  - 100% transparent backgrounds outside the diegetic leather/brass silhouettes
  - Refined & verified via Inkscape 1.4 and draw-better-svg audit_svg.py / path_audit.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRAMES_DIR = ROOT / "web" / "openworld" / "assets" / "ui_art" / "frames"
FRAMES_DIR.mkdir(parents=True, exist_ok=True)


def shared_brass_leather_defs(pfx: str) -> str:
    """Reusable 5-value Weird-West material gradients prefixed per file."""
    return f'''  <defs>
    <!-- Saddle leather: warm upper-left key light -> deep plum-umber shadow -->
    <linearGradient id="{pfx}-leather" x1="0.12" y1="0.05" x2="0.88" y2="0.95">
      <stop offset="0%" stop-color="#613920"/>
      <stop offset="28%" stop-color="#452715"/>
      <stop offset="70%" stop-color="#2c170e"/>
      <stop offset="100%" stop-color="#1c0e0c"/>
    </linearGradient>
    <linearGradient id="{pfx}-leather-dark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#180d0b"/>
      <stop offset="50%" stop-color="#25140e"/>
      <stop offset="100%" stop-color="#150b0a"/>
    </linearGradient>
    <!-- Engraved Brass: 6-stop metallic specular gradient (draw-better-svg effects.md) -->
    <linearGradient id="{pfx}-brass" x1="0.08" y1="0.0" x2="0.92" y2="1.0">
      <stop offset="0%" stop-color="#fff0c2"/>
      <stop offset="18%" stop-color="#e4b456"/>
      <stop offset="44%" stop-color="#b47f2a"/>
      <stop offset="68%" stop-color="#7c5218"/>
      <stop offset="86%" stop-color="#c9953c"/>
      <stop offset="100%" stop-color="#5a3912"/>
    </linearGradient>
    <linearGradient id="{pfx}-brass-v" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fce8b0"/>
      <stop offset="24%" stop-color="#d6a244"/>
      <stop offset="62%" stop-color="#875a1c"/>
      <stop offset="100%" stop-color="#523310"/>
    </linearGradient>
    <!-- Forged Dark Iron -->
    <linearGradient id="{pfx}-iron" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stop-color="#59606c"/>
      <stop offset="35%" stop-color="#31353e"/>
      <stop offset="82%" stop-color="#1d2028"/>
      <stop offset="100%" stop-color="#14141c"/>
    </linearGradient>
    <!-- Aged Parchment -->
    <linearGradient id="{pfx}-parch" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stop-color="#ebd8b3"/>
      <stop offset="48%" stop-color="#d7bc8e"/>
      <stop offset="88%" stop-color="#b99664"/>
      <stop offset="100%" stop-color="#9c7848"/>
    </linearGradient>
    <!-- Spectral Turquoise Gem (upper-left lit radial, r=78%) -->
    <radialGradient id="{pfx}-gem" cx="35%" cy="30%" r="76%" fx="28%" fy="24%">
      <stop offset="0%" stop-color="#c9fff7"/>
      <stop offset="32%" stop-color="#54cfc2"/>
      <stop offset="72%" stop-color="#1f6d6c"/>
      <stop offset="100%" stop-color="#11363c"/>
    </radialGradient>
    <!-- Brass Rivet (upper-left lit 5-value sphere) -->
    <radialGradient id="{pfx}-rivet" cx="34%" cy="30%" r="75%" fx="28%" fy="24%">
      <stop offset="0%" stop-color="#fff4ce"/>
      <stop offset="34%" stop-color="#d8a244"/>
      <stop offset="74%" stop-color="#6e4815"/>
      <stop offset="100%" stop-color="#3d240b"/>
    </radialGradient>
    <!-- Clipped subtle leather grain texture -->
    <filter id="{pfx}-grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="17" stitchTiles="stitch" result="n"/>
      <feColorMatrix in="n" type="saturate" values="0" result="m"/>
      <feComponentTransfer in="m" result="s">
        <feFuncR type="linear" slope="0.28" intercept="0.78"/>
        <feFuncG type="linear" slope="0.28" intercept="0.78"/>
        <feFuncB type="linear" slope="0.28" intercept="0.78"/>
      </feComponentTransfer>
      <feBlend in="SourceGraphic" in2="s" mode="multiply" result="b"/>
      <feComposite in="b" in2="SourceAlpha" operator="in"/>
    </filter>
    <!-- Tight drop shadow with cool plum tint -->
    <filter id="{pfx}-shadow" x="-8%" y="-10%" width="116%" height="126%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="2.6" result="bl"/>
      <feOffset in="bl" dx="1.5" dy="3" result="of"/>
      <feFlood flood-color="#130912" flood-opacity="0.55"/>
      <feComposite in2="of" operator="in" result="sh"/>
      <feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>'''


# ----------------------------------------------------------------------------
# 1. BOTTOM-LEFT GAMEPLAY HUD: Asymmetric Stitched Saddle-Leather & Brass Vitals Plate
# ----------------------------------------------------------------------------
HUD_VITALS_PLATE = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 372 144" width="372" height="144">
{shared_brass_leather_defs("vp")}
  <!-- Layer 1: Sculpted Asymmetric Saddle-Leather Backing (NOT a rectangle!) -->
  <g id="leather-body" filter="url(#vp-shadow)">
    <!-- Curved iron under-chassis -->
    <path d="M12,24 C12,13 21,8 34,8 L272,8 C286,8 298,16 306,27 L346,72 C353,80 354,90 352,102 L348,118 C346,125 339,128 330,128 L20,128 C12,128 8,122 8,114 Z" fill="url(#vp-iron)" stroke="#120a09" stroke-width="2.2"/>
    <!-- Tooled saddle-leather body inset -->
    <path d="M16,26 C16,17 24,12 35,12 L269,12 C281,12 292,19 300,29 L339,74 C345,81 346,90 344,100 L341,115 C340,121 334,123 326,123 L22,123 C16,123 13,119 13,112 Z" fill="url(#vp-leather)" filter="url(#vp-grain)" stroke="#1b0e09" stroke-width="1.4"/>
    <!-- Saddle-stitching running neatly along inner leather contour -->
    <path d="M21,29 C21,22 27,18 37,18 L266,18 C276,18 286,24 293,33 L332,77 C337,83 338,90 337,98 L334,112 C333,116 329,118 323,118 L25,118 C21,118 19,115 19,110 Z" fill="none" stroke="#c89f6d" stroke-width="1.15" stroke-dasharray="5.5 4.2" stroke-linecap="round" opacity="0.62"/>
  </g>

  <!-- Layer 2: Folded Stitched Leather Saddle-Pouch Flap on Left + Parchment Ledger Tab -->
  <g id="saddle-pouch-and-wells">
    <!-- Recessed burnt-leather HP & Armor readout bay (HND inspired diegetic cutout, 100% original silhouette!) -->
    <path d="M26,34 L144,34 C148,34 150,37 150,41 L150,74 C150,78 148,81 144,81 L26,81 C22,81 20,78 20,74 L20,41 C20,37 22,34 26,34 Z" fill="url(#vp-leather-dark)" stroke="url(#vp-brass)" stroke-width="1.6"/>
    <path d="M158,34 L274,34 C278,34 281,37 281,41 L281,74 C281,78 278,81 274,81 L158,81 C154,81 152,78 152,74 L152,41 C152,37 154,34 158,34 Z" fill="url(#vp-leather-dark)" stroke="url(#vp-brass)" stroke-width="1.6"/>
    <!-- Subtle warm upper bevel highlights inside readout windows -->
    <line x1="26" y1="36" x2="144" y2="36" stroke="#f5d27e" stroke-width="0.7" opacity="0.45"/>
    <line x1="158" y1="36" x2="274" y2="36" stroke="#f5d27e" stroke-width="0.7" opacity="0.45"/>
    <!-- Lower braided rawhide & iron rail for the 3 survival needs + purse/souls -->
    <path d="M22,88 L328,88 C332,88 334,91 334,95 L332,111 C331,114 328,116 324,116 L24,116 C20,116 18,113 18,109 L18,93 C18,90 20,88 22,88 Z" fill="#170c0a" fill-opacity="0.78" stroke="#7c5321" stroke-width="1.1"/>
  </g>

  <!-- Layer 3: Engraved Brass Corner Clasps, Filigree Crest & Turquoise Rivets -->
  <g id="brass-hardware">
    <!-- Top-left corner engraved brass bracket -->
    <path d="M9,40 L9,18 C9,10 16,6 26,6 L62,6 L54,14 L27,14 C21,14 17,17 17,23 L17,34 Z" fill="url(#vp-brass)" stroke="#160d09" stroke-width="1.3"/>
    <!-- Top engraved brass nameplate bar with restrained occult diamond emblem -->
    <path d="M68,5 L234,5 L242,14 L232,25 L70,25 L60,14 Z" fill="url(#vp-iron)" stroke="url(#vp-brass)" stroke-width="1.5"/>
    <path d="M68,8 L234,8" stroke="#fae0a0" stroke-width="0.8" opacity="0.6"/>
    <!-- Slanted upper-right brass strap reinforcing angled bevel -->
    <path d="M268,6 L284,6 C294,6 303,12 310,21 L350,67 L342,74 L302,27 C296,20 289,15 280,15 L268,15 Z" fill="url(#vp-brass)" stroke="#160d09" stroke-width="1.3"/>
    <!-- Bottom-left brass boot corner -->
    <path d="M8,98 L16,104 L16,115 C16,119 19,122 24,122 L54,122 L46,129 L20,129 C12,129 8,124 8,116 Z" fill="url(#vp-brass)" stroke="#160d09" stroke-width="1.2"/>
    <!-- Bottom-right brass shoe -->
    <path d="M348,96 L354,102 L350,119 C348,126 341,129 332,129 L300,129 L308,122 L331,122 C336,122 340,120 341,115 Z" fill="url(#vp-brass)" stroke="#160d09" stroke-width="1.2"/>
    <!-- Brass stud rivets -->
    <circle cx="22" cy="18" r="3.4" fill="url(#vp-rivet)" stroke="#1a0f09" stroke-width="0.9"/>
    <circle cx="285" cy="17" r="3.4" fill="url(#vp-rivet)" stroke="#1a0f09" stroke-width="0.9"/>
    <circle cx="337" cy="114" r="3.2" fill="url(#vp-rivet)" stroke="#1a0f09" stroke-width="0.9"/>
    <circle cx="21" cy="115" r="3.2" fill="url(#vp-rivet)" stroke="#1a0f09" stroke-width="0.9"/>
    <!-- Restrained spectral turquoise inlaid cabochon gems flanking the top bar -->
    <path d="M51,14 L57,9 L63,14 L57,19 Z" fill="url(#vp-gem)" stroke="#23140b" stroke-width="1"/>
    <path d="M239,14 L245,9 L251,14 L245,19 Z" fill="url(#vp-gem)" stroke="#23140b" stroke-width="1"/>
  </g>
</svg>
'''

# ----------------------------------------------------------------------------
# 2. BOTTOM-RIGHT GAMEPLAY HUD: Asymmetric Brass-Buckled Bandolier & Cylinder Plate
# ----------------------------------------------------------------------------
HUD_WEAPON_BANDOLIER = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 372 144" width="372" height="144">
{shared_brass_leather_defs("wb")}
  <g id="bandolier-chassis" filter="url(#wb-shadow)">
    <!-- Asymmetric mirrored bevel: slanted upper-left face keeps center viewport open! -->
    <path d="M18,72 L58,27 C66,16 78,8 92,8 L330,8 C343,8 352,13 352,24 L356,114 C356,122 352,128 344,128 L34,128 C25,128 18,125 16,118 L12,102 C10,90 11,80 18,72 Z" fill="url(#wb-iron)" stroke="#120a09" stroke-width="2.2"/>
    <path d="M25,74 L64,29 C72,19 83,12 95,12 L329,12 C340,12 348,17 348,26 L351,112 C351,119 348,123 342,123 L38,123 C30,123 24,121 23,115 L20,100 C18,90 19,81 25,74 Z" fill="url(#wb-leather)" filter="url(#wb-grain)" stroke="#1b0e09" stroke-width="1.4"/>
    <!-- Saddle stitch contour -->
    <path d="M32,77 L71,33 C78,24 88,18 98,18 L327,18 C337,18 343,22 343,29 L345,110 C345,115 343,118 339,118 L41,118 C35,118 31,116 30,112 L27,98 C26,90 27,83 32,77 Z" fill="none" stroke="#c89f6d" stroke-width="1.15" stroke-dasharray="5.5 4.2" stroke-linecap="round" opacity="0.62"/>
  </g>

  <g id="cylinder-well-and-ammo-bay">
    <!-- Sculpted engraved-brass circular revolver cylinder housing on left -->
    <circle cx="72" cy="76" r="36" fill="url(#wb-brass)" stroke="#160d09" stroke-width="1.8"/>
    <circle cx="72" cy="76" r="31" fill="url(#wb-iron)" stroke="#24160e" stroke-width="1.2"/>
    <circle cx="72" cy="76" r="27" fill="#130b0a" stroke="#7d551e" stroke-width="1"/>
    <!-- Subtle cardinal sight notches around brass cylinder ring -->
    <path d="M72,41 L72,46 M72,106 L72,111 M37,76 L42,76 M102,76 L107,76" stroke="#fff0c0" stroke-width="1.4" opacity="0.7"/>
    <!-- Recessed dark readout plate for weapon name, large ammo counter & chamber dots -->
    <path d="M118,34 L336,34 C340,34 342,37 342,41 L342,110 C342,114 340,116 336,116 L118,116 C114,116 112,114 112,110 L112,41 C112,37 114,34 118,34 Z" fill="url(#wb-leather-dark)" stroke="url(#wb-brass)" stroke-width="1.6"/>
    <line x1="120" y1="36" x2="334" y2="36" stroke="#f5d27e" stroke-width="0.7" opacity="0.45"/>
    <!-- Divider rule inside ammo bay separating count from chamber strip -->
    <line x1="122" y1="88" x2="332" y2="88" stroke="#7c5321" stroke-width="1" opacity="0.65"/>
  </g>

  <g id="deadeye-bandolier-top-loops">
    <!-- Slanted upper-left brass reinforcement strap -->
    <path d="M96,6 L80,6 C70,6 61,12 54,21 L14,67 L22,74 L62,27 C68,20 75,15 84,15 L96,15 Z" fill="url(#wb-brass)" stroke="#160d09" stroke-width="1.3"/>
    <!-- Top leather & brass Deadeye charge rack housing -->
    <path d="M108,4 L318,4 L326,14 L316,26 L110,26 L100,14 Z" fill="url(#wb-iron)" stroke="url(#wb-brass)" stroke-width="1.5"/>
    <!-- Top-right engraved brass corner clasp -->
    <path d="M355,40 L355,18 C355,10 348,6 338,6 L308,6 L316,14 L337,14 C343,14 347,17 347,23 L347,34 Z" fill="url(#wb-brass)" stroke="#160d09" stroke-width="1.3"/>
    <!-- Bottom brass corner shoes -->
    <path d="M356,98 L348,104 L348,115 C348,119 345,122 340,122 L310,122 L318,129 L344,129 C352,129 356,124 356,116 Z" fill="url(#wb-brass)" stroke="#160d09" stroke-width="1.2"/>
    <path d="M16,96 L10,102 L14,119 C16,126 23,129 32,129 L64,129 L56,122 L33,122 C28,122 24,120 23,115 Z" fill="url(#wb-brass)" stroke="#160d09" stroke-width="1.2"/>
    <!-- Stud rivets & turquoise diamond -->
    <circle cx="342" cy="18" r="3.4" fill="url(#wb-rivet)" stroke="#1a0f09" stroke-width="0.9"/>
    <circle cx="79" cy="17" r="3.4" fill="url(#wb-rivet)" stroke="#1a0f09" stroke-width="0.9"/>
    <circle cx="27" cy="114" r="3.2" fill="url(#wb-rivet)" stroke="#1a0f09" stroke-width="0.9"/>
    <circle cx="343" cy="115" r="3.2" fill="url(#wb-rivet)" stroke="#1a0f09" stroke-width="0.9"/>
    <path d="M326,14 L332,9 L338,14 L332,19 Z" fill="url(#wb-gem)" stroke="#23140b" stroke-width="1"/>
  </g>
</svg>
'''

# ----------------------------------------------------------------------------
# 3. TOP COMPASS BEZEL: Engraved Brass Sighting Compass Housing
# ----------------------------------------------------------------------------
HUD_COMPASS_BEZEL = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -4 472 58" width="472" height="58">
{shared_brass_leather_defs("cp")}
  <g id="compass-bezel" filter="url(#cp-shadow)">
    <!-- Tapered arrow-fin end caps -->
    <path d="M6,24 L26,12 L434,12 L454,24 L434,36 L26,36 Z" fill="url(#cp-iron)" stroke="url(#cp-brass)" stroke-width="1.8"/>
    <path d="M22,24 L34,15 L426,15 L438,24 L426,33 L34,33 Z" fill="#130b09" fill-opacity="0.92" stroke="#7d551e" stroke-width="0.9"/>
    <!-- Engraved side brass finials -->
    <path d="M4,24 L24,11 L32,16 L20,24 L32,32 L24,37 Z" fill="url(#cp-brass)" stroke="#160d09" stroke-width="1.1"/>
    <path d="M456,24 L436,11 L428,16 L440,24 L428,32 L436,37 Z" fill="url(#cp-brass)" stroke="#160d09" stroke-width="1.1"/>
    <!-- Center sighting brass needle crest (top & bottom pips) -->
    <path d="M222,4 L230,15 L238,4 L230,8 Z" fill="url(#cp-brass)" stroke="#160d09" stroke-width="1"/>
    <path d="M225,42 L230,34 L235,42 Z" fill="url(#cp-brass)" stroke="#160d09" stroke-width="0.9"/>
    <!-- Subtle brass rivets & turquoise tips -->
    <circle cx="17" cy="24" r="2.2" fill="url(#cp-gem)"/>
    <circle cx="443" cy="24" r="2.2" fill="url(#cp-gem)"/>
    <!-- Delicate hairline highlight along top brass bevel -->
    <line x1="40" y1="13" x2="420" y2="13" stroke="#fff0c0" stroke-width="0.7" opacity="0.55"/>
  </g>
</svg>
'''

# ----------------------------------------------------------------------------
# 4. CONTEXTUAL INTERACTION PROMPT: Deckled Parchment Scroll & Brass Clasps
# ----------------------------------------------------------------------------
HUD_INTERACT_SCROLL = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -4 412 64" width="412" height="64">
{shared_brass_leather_defs("ip")}
  <g id="interact-ribbon" filter="url(#ip-shadow)">
    <!-- Forged iron swallowtail base -->
    <path d="M8,27 L24,9 L376,9 L392,27 L376,45 L24,45 Z" fill="url(#ip-leather-dark)" stroke="url(#ip-brass)" stroke-width="1.8"/>
    <!-- Inner engraved double-rule gold trim -->
    <path d="M18,27 L30,14 L370,14 L382,27 L370,40 L30,40 Z" fill="none" stroke="#c8943c" stroke-width="0.8" opacity="0.55"/>
    <!-- Left & right brass spearhead clasps with rivets -->
    <path d="M4,27 L22,8 L29,13 L16,27 L29,41 L22,46 Z" fill="url(#ip-brass)" stroke="#160d09" stroke-width="1.1"/>
    <path d="M396,27 L378,8 L371,13 L384,27 L371,41 L378,46 Z" fill="url(#ip-brass)" stroke="#160d09" stroke-width="1.1"/>
    <circle cx="24" cy="27" r="2.8" fill="url(#ip-rivet)" stroke="#1a0e09" stroke-width="0.8"/>
    <circle cx="376" cy="27" r="2.8" fill="url(#ip-rivet)" stroke="#1a0e09" stroke-width="0.8"/>
  </g>
</svg>
'''

# ----------------------------------------------------------------------------
# 5. LOCATION & NOTIFICATION RIBBON: Winged Brass & Occult Sun Crest Banner
# ----------------------------------------------------------------------------
HUD_LOCATION_RIBBON = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 68" width="480" height="68">
{shared_brass_leather_defs("lr")}
  <g id="location-banner" filter="url(#lr-shadow)">
    <!-- Swallowtail outer ribbon ends -->
    <path d="M14,22 L52,22 L42,36 L52,50 L14,50 L26,36 Z" fill="url(#lr-leather)" stroke="url(#lr-brass)" stroke-width="1.3"/>
    <path d="M466,22 L428,22 L438,36 L428,50 L466,50 L454,36 Z" fill="url(#lr-leather)" stroke="url(#lr-brass)" stroke-width="1.3"/>
    <!-- Main engraved banner plate -->
    <path d="M44,18 L436,18 L448,36 L436,54 L44,54 L32,36 Z" fill="url(#lr-leather-dark)" stroke="url(#lr-brass)" stroke-width="1.9"/>
    <path d="M52,23 L428,23 M52,49 L428,49" stroke="#d9a448" stroke-width="0.75" opacity="0.55"/>
    <!-- Restrained top occult crescent & brass diamond crest -->
    <path d="M214,18 L240,4 L266,18 Z" fill="url(#lr-iron)" stroke="url(#lr-brass)" stroke-width="1.4"/>
    <path d="M240,8 L245,14 L240,20 L235,14 Z" fill="url(#lr-gem)" stroke="#1a0e0a" stroke-width="0.9"/>
    <!-- Brass end rivets -->
    <circle cx="48" cy="36" r="3" fill="url(#lr-rivet)" stroke="#180d09" stroke-width="0.8"/>
    <circle cx="432" cy="36" r="3" fill="url(#lr-rivet)" stroke="#180d09" stroke-width="0.8"/>
  </g>
</svg>
'''

# ----------------------------------------------------------------------------
# 6. WEAPON BELT / HOTBAR RAIL: Tooled Saddle-Leather Gunbelt Strip
# ----------------------------------------------------------------------------
HUD_HOTBAR_RAIL = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -4 392 56" width="392" height="56">
{shared_brass_leather_defs("hb")}
  <g id="gunbelt-rail" filter="url(#hb-shadow)">
    <!-- Tapered leather belt strap -->
    <path d="M24,6 L354,6 C362,6 372,14 374,23 C372,32 362,40 354,40 L24,40 C16,40 12,35 12,28 L12,18 C12,11 16,6 24,6 Z" fill="url(#hb-leather)" filter="url(#hb-grain)" stroke="#150b09" stroke-width="1.8"/>
    <!-- Saddle stitching -->
    <path d="M28,11 L352,11 M28,35 L352,35" stroke="#c89f6d" stroke-width="1" stroke-dasharray="5 3.8" opacity="0.58"/>
    <!-- Engraved brass gunbelt buckle on left end -->
    <rect x="4" y="8" width="22" height="30" rx="4" fill="none" stroke="url(#hb-brass)" stroke-width="3.6"/>
    <line x1="16" y1="8" x2="16" y2="38" stroke="url(#hb-brass)" stroke-width="2.2"/>
    <line x1="16" y1="23" x2="26" y2="23" stroke="#fff0c0" stroke-width="2" stroke-linecap="round"/>
    <!-- Brass belt-tip chape on right end -->
    <path d="M352,7 L366,14 C371,17 374,20 374,23 C374,26 371,29 366,32 L352,39 L358,23 Z" fill="url(#hb-brass)" stroke="#160d09" stroke-width="1.2"/>
  </g>
</svg>
'''

# ----------------------------------------------------------------------------
# 7. SUBTLE ENGRAVED BRASS IRON-SIGHT RETICLE
# ----------------------------------------------------------------------------
HUD_RETICLE = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48">
  <g id="reticle" fill="none" stroke-linecap="round">
    <!-- Subtle dark outer halo for guaranteed contrast on bright desert sand & dark caves -->
    <g stroke="#140c0a" stroke-width="3.2" opacity="0.65">
      <line x1="24" y1="6" x2="24" y2="15"/>
      <line x1="24" y1="33" x2="24" y2="42"/>
      <line x1="6" y1="24" x2="15" y2="24"/>
      <line x1="33" y1="24" x2="42" y2="24"/>
      <circle cx="24" cy="24" r="2.2"/>
    </g>
    <!-- Fine engraved pale-brass iron-sight lines -->
    <g stroke="#f6dfa8" stroke-width="1.4" opacity="0.92">
      <line x1="24" y1="7" x2="24" y2="15"/>
      <line x1="24" y1="33" x2="24" y2="41"/>
      <line x1="7" y1="24" x2="15" y2="24"/>
      <line x1="33" y1="24" x2="41" y2="24"/>
    </g>
    <!-- Center brass sighting bead -->
    <circle cx="24" cy="24" r="1.7" fill="#fff2cc" stroke="#180e0a" stroke-width="0.9"/>
  </g>
</svg>
'''

# ----------------------------------------------------------------------------
# 8. ORNAMENTAL CORNER CLASP & FILIGREE (Reusable across Inventory, Journal, Map, Settings, Shop)
# ----------------------------------------------------------------------------
PANEL_CORNER_CLASP = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72" width="72" height="72">
{shared_brass_leather_defs("cc")}
  <g id="brass-corner-clasp">
    <!-- Forged iron backing plate -->
    <path d="M2,2 L68,2 L58,14 L22,14 C17,14 14,17 14,22 L14,58 L2,68 Z" fill="url(#cc-iron)" stroke="#120908" stroke-width="1.6"/>
    <!-- Engraved brass beveled corner mount -->
    <path d="M4,4 L64,4 L54,12 L21,12 C16,12 12,16 12,21 L12,54 L4,64 Z" fill="url(#cc-brass)" stroke="#24150a" stroke-width="1.2"/>
    <!-- Delicate western scrollwork flourish tucked inside corner -->
    <path d="M18,28 C18,20 22,18 28,18 C24,22 22,26 26,28 C29,29 31,26 29,23" fill="none" stroke="url(#cc-brass)" stroke-width="1.6" stroke-linecap="round"/>
    <!-- Corner brass stud & tiny turquoise diamond -->
    <circle cx="11" cy="11" r="4" fill="url(#cc-rivet)" stroke="#1b0e08" stroke-width="1"/>
    <path d="M36,8 L41,5 L46,8 L41,11 Z" fill="url(#cc-gem)" stroke="#1d100a" stroke-width="0.7"/>
    <path d="M8,36 L5,41 L8,46 L11,41 Z" fill="url(#cc-gem)" stroke="#1d100a" stroke-width="0.7"/>
  </g>
</svg>
'''

# ----------------------------------------------------------------------------
# 9. CARTOGRAPHIC BRASS COMPASS ROSE (World Atlas Overlay)
# ----------------------------------------------------------------------------
PANEL_MAP_CARTOUCHE = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 148 148" width="148" height="148">
{shared_brass_leather_defs("mr")}
  <g id="compass-rose">
    <!-- Outer engraved degree ring -->
    <circle cx="64" cy="64" r="50" fill="#1e130c" fill-opacity="0.52" stroke="#9e6d2c" stroke-width="2"/>
    <circle cx="64" cy="64" r="44" fill="none" stroke="#cfa050" stroke-width="1" stroke-dasharray="3 4"/>
    <circle cx="64" cy="64" r="36" fill="none" stroke="#6f481c" stroke-width="1.2"/>
    <!-- Diagonal intercardinal iron/brass star points (NE, NW, SE, SW) -->
    <polygon points="64,64 91,37 70,58" fill="#8f6226" stroke="#1e1008" stroke-width="0.9"/>
    <polygon points="64,64 91,37 58,70" fill="#462b12" stroke="#1e1008" stroke-width="0.9"/>
    <polygon points="64,64 37,37 58,58" fill="#8f6226" stroke="#1e1008" stroke-width="0.9"/>
    <polygon points="64,64 37,37 70,70" fill="#462b12" stroke="#1e1008" stroke-width="0.9"/>
    <polygon points="64,64 91,91 70,70" fill="#8f6226" stroke="#1e1008" stroke-width="0.9"/>
    <polygon points="64,64 91,91 58,58" fill="#462b12" stroke="#1e1008" stroke-width="0.9"/>
    <polygon points="64,64 37,91 58,70" fill="#8f6226" stroke="#1e1008" stroke-width="0.9"/>
    <polygon points="64,64 37,91 70,58" fill="#462b12" stroke="#1e1008" stroke-width="0.9"/>
    <!-- Primary Cardinal Points (half-lit brass / half-dark umber engraving!) -->
    <!-- North (longest spear) -->
    <polygon points="64,12 57,56 64,64" fill="url(#mr-brass)" stroke="#1f1108" stroke-width="1"/>
    <polygon points="64,12 71,56 64,64" fill="#4a2c12" stroke="#1f1108" stroke-width="1"/>
    <!-- South -->
    <polygon points="64,116 71,72 64,64" fill="url(#mr-brass)" stroke="#1f1108" stroke-width="1"/>
    <polygon points="64,116 57,72 64,64" fill="#4a2c12" stroke="#1f1108" stroke-width="1"/>
    <!-- East -->
    <polygon points="116,64 72,57 64,64" fill="url(#mr-brass)" stroke="#1f1108" stroke-width="1"/>
    <polygon points="116,64 72,71 64,64" fill="#4a2c12" stroke="#1f1108" stroke-width="1"/>
    <!-- West -->
    <polygon points="12,64 56,71 64,64" fill="url(#mr-brass)" stroke="#1f1108" stroke-width="1"/>
    <polygon points="12,64 56,57 64,64" fill="#4a2c12" stroke="#1f1108" stroke-width="1"/>
    <!-- Center riveted turquoise jewel -->
    <circle cx="64" cy="64" r="7.5" fill="url(#mr-brass)" stroke="#1d1008" stroke-width="1.2"/>
    <circle cx="64" cy="64" r="4.2" fill="url(#mr-gem)" stroke="#1d1008" stroke-width="0.8"/>
    <!-- High-contrast engraved brass cardinal letters readable on both dark & parchment maps -->
    <g font-family="Georgia, serif" font-weight="bold" text-anchor="middle" fill="#f7dd94" stroke="#140a07" stroke-width="2.6" paint-order="stroke">
      <text x="64" y="6" font-size="13">N</text>
      <text x="64" y="130" font-size="12">S</text>
      <text x="125" y="68" font-size="12">E</text>
      <text x="3" y="68" font-size="12">W</text>
    </g>
  </g>
</svg>
'''

# ----------------------------------------------------------------------------
# 10. DIALOGUE PORTRAIT CAMEO FRAME (Pathologic-inspired Dark Iron & Engraved Brass)
# ----------------------------------------------------------------------------
PANEL_DIALOGUE_CAMEO = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 200" width="180" height="200">
{shared_brass_leather_defs("dc")}
  <g id="cameo-frame">
    <!-- Outer forged iron frame with arched corners -->
    <path d="M22,14 L158,14 L168,24 L168,176 L158,186 L22,186 L12,176 L12,24 Z" fill="none" stroke="url(#dc-brass)" stroke-width="2.6"/>
    <path d="M26,20 L154,20 L162,28 L162,172 L154,180 L26,180 L18,172 L18,28 Z" fill="none" stroke="#855a22" stroke-width="1"/>
    <!-- Subtle top lunar eclipse crest -->
    <path d="M68,14 L90,3 L112,14 Z" fill="url(#dc-iron)" stroke="url(#dc-brass)" stroke-width="1.4"/>
    <path d="M87,7 A5.5,5.5 0 1,0 94,13 A4.2,4.2 0 1,1 87,7 Z" fill="#f5d27a"/>
    <!-- Corner rivets -->
    <circle cx="17" cy="19" r="3" fill="url(#dc-rivet)" stroke="#160d09" stroke-width="0.8"/>
    <circle cx="163" cy="19" r="3" fill="url(#dc-rivet)" stroke="#160d09" stroke-width="0.8"/>
    <circle cx="17" cy="181" r="3" fill="url(#dc-rivet)" stroke="#160d09" stroke-width="0.8"/>
    <circle cx="163" cy="181" r="3" fill="url(#dc-rivet)" stroke="#160d09" stroke-width="0.8"/>
  </g>
</svg>
'''

# ----------------------------------------------------------------------------
# 11. ORIGINAL WEIRD WEST MAIN MENU & PAUSE CREST (Crossed Revolvers + Longhorn + Eclipse!)
# ----------------------------------------------------------------------------
PANEL_MENU_CREST = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -4 520 144" width="520" height="144">
{shared_brass_leather_defs("mc")}
  <g id="menu-crest" filter="url(#mc-shadow)">
    <!-- Winged filigree brass scroll bars extending left & right -->
    <path d="M26,74 C68,66 112,56 178,64 L178,70 C116,66 72,74 36,80 Z" fill="url(#mc-brass)" stroke="#180e0a" stroke-width="1.2"/>
    <path d="M494,74 C452,66 408,56 342,64 L342,70 C404,66 448,74 484,80 Z" fill="url(#mc-brass)" stroke="#180e0a" stroke-width="1.2"/>
    <path d="M62,88 C102,84 136,78 184,82" fill="none" stroke="#c8943c" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M458,88 C418,84 384,78 336,82" fill="none" stroke="#c8943c" stroke-width="1.5" stroke-linecap="round"/>

    <!-- Crossed hand-drawn frontier peacemaker silhouettes behind central medallion -->
    <g id="crossed-revolvers" stroke="#160c0a" stroke-width="1.5" stroke-linejoin="round">
      <!-- Left-to-right revolver -->
      <g transform="translate(260,68) rotate(-26)">
        <path d="M-76,-7 L18,-7 L18,2 L-16,2 L-22,12 L-38,12 L-48,30 L-62,28 L-52,4 L-76,1 Z" fill="url(#mc-iron)"/>
        <rect x="-44" y="-8" width="22" height="14" rx="2" fill="url(#mc-brass)"/>
        <path d="M-52,4 L-62,28 L-48,30 L-38,10 Z" fill="url(#mc-leather)"/>
      </g>
      <!-- Right-to-left revolver -->
      <g transform="translate(260,68) scale(-1,1) rotate(-26)">
        <path d="M-76,-7 L18,-7 L18,2 L-16,2 L-22,12 L-38,12 L-48,30 L-62,28 L-52,4 L-76,1 Z" fill="url(#mc-iron)"/>
        <rect x="-44" y="-8" width="22" height="14" rx="2" fill="url(#mc-brass)"/>
        <path d="M-52,4 L-62,28 L-48,30 L-38,10 Z" fill="url(#mc-leather)"/>
      </g>
    </g>

    <!-- Central Engraved Brass & Occult Eclipse Medallion + Stylized Weathered Longhorn Skull -->
    <circle cx="260" cy="66" r="46" fill="url(#mc-iron)" stroke="url(#mc-brass)" stroke-width="3.2"/>
    <circle cx="260" cy="66" r="39" fill="none" stroke="#9e7028" stroke-width="1" stroke-dasharray="4 3"/>
    <!-- Subtle occult sunrays behind skull -->
    <path d="M260,12 L264,22 L256,22 Z M260,120 L264,110 L256,110 Z M206,66 L216,62 L216,70 Z M314,66 L304,62 L304,70 Z" fill="url(#mc-brass)" stroke="#180d09" stroke-width="0.9"/>

    <!-- Sculpted anatomical weathered longhorn steer skull (flared cheekbones, sweeping curved horns, deep orbits) -->
    <g id="longhorn-skull" transform="translate(260, 68)" stroke="#180e0a" stroke-linejoin="round" stroke-linecap="round">
      <!-- Sweeping ribbed longhorns flaring outward & gracefully upward -->
      <path d="M-18,-15 C-36,-19 -54,-28 -72,-44 C-75,-46 -78,-43 -75,-38 C-62,-18 -42,-7 -22,-3 Z" fill="url(#mc-parch)" stroke-width="1.6"/>
      <path d="M18,-15 C36,-19 54,-28 72,-44 C75,-46 78,-43 75,-38 C62,-18 42,-7 22,-3 Z" fill="url(#mc-parch)" stroke-width="1.6"/>
      <!-- Horn growth rings -->
      <path d="M-36,-16 L-41,-8 M-50,-23 L-54,-15 M36,-16 L41,-8 M50,-23 L54,-15" fill="none" stroke="#805d34" stroke-width="1.3"/>
      <!-- Cranium, flared zygomatic arches & long tapered muzzle -->
      <path d="M-19,-18 C-9,-22 9,-22 19,-18 L24,-6 L29,3 C27,9 20,13 15,17 L10,33 C6,37 2,38 0,38 C-2,38 -6,37 -10,33 L-15,17 C-20,13 -27,9 -29,3 L-24,-6 Z" fill="url(#mc-parch)" stroke-width="1.8"/>
      <!-- Brow ridge & carved bone plane shadows -->
      <path d="M-18,-6 L0,-3 L18,-6" fill="none" stroke="#8f6c42" stroke-width="1.3"/>
      <path d="M-13,12 L-8,28 M13,12 L8,28" fill="none" stroke="#9e7a4e" stroke-width="1.1"/>
      <path d="M-1,-18 L1,-11 L-2,-5" fill="none" stroke="#422616" stroke-width="1.1"/>
      <!-- Deep angled hollow eye orbits -->
      <path d="M-21,1 C-17,-3 -10,0 -8,7 C-12,11 -19,9 -21,1 Z" fill="#160c0b" stroke-width="1.2"/>
      <path d="M21,1 C17,-3 10,0 8,7 C12,11 19,9 21,1 Z" fill="#160c0b" stroke-width="1.2"/>
      <!-- Sculpted inverted-heart nasal cleft -->
      <path d="M0,14 C4,19 5,25 2,28 C0,29 0,25 0,25 C0,25 0,29 -2,28 C-5,25 -4,19 0,14 Z" fill="#160c0b" stroke-width="1"/>
      <!-- Restrained spectral turquoise star-gem inlaid on brow -->
      <path d="M0,-16 L4,-10.5 L0,-5 L-4,-10.5 Z" fill="url(#mc-gem)" stroke="#1a0e0a" stroke-width="1"/>
    </g>

    <!-- Flanking rivets along wing tips -->
    <circle cx="48" cy="74" r="3.4" fill="url(#mc-rivet)" stroke="#180e0a" stroke-width="0.9"/>
    <circle cx="472" cy="74" r="3.4" fill="url(#mc-rivet)" stroke="#180e0a" stroke-width="0.9"/>
  </g>
</svg>
'''

# ----------------------------------------------------------------------------
# 12. REUSABLE INVENTORY SLOT FRAMES (Normal, Hover, Selected Brass Clasp, Tooltip)
# ----------------------------------------------------------------------------
SLOT_NORMAL_SVG = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72" width="72" height="72">
{shared_brass_leather_defs("sn")}
  <g id="slot-normal">
    <path d="M8,3 L64,3 L69,8 L69,64 L64,69 L8,69 L3,64 L3,8 Z" fill="url(#sn-leather-dark)" stroke="#6b4a22" stroke-width="1.6"/>
    <path d="M11,7 L61,7 L65,11 L65,61 L61,65 L11,65 L7,61 L7,11 Z" fill="none" stroke="#9e7442" stroke-width="0.8" stroke-dasharray="4 3" opacity="0.45"/>
    <circle cx="9" cy="9" r="1.8" fill="url(#sn-rivet)"/>
    <circle cx="63" cy="9" r="1.8" fill="url(#sn-rivet)"/>
    <circle cx="9" cy="63" r="1.8" fill="url(#sn-rivet)"/>
    <circle cx="63" cy="63" r="1.8" fill="url(#sn-rivet)"/>
  </g>
</svg>
'''

SLOT_SELECTED_SVG = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 76 76" width="76" height="76">
{shared_brass_leather_defs("ss")}
  <g id="slot-selected">
    <path d="M8,3 L64,3 L69,8 L69,64 L64,69 L8,69 L3,64 L3,8 Z" fill="#2c1a0e" stroke="url(#ss-brass)" stroke-width="2.4"/>
    <!-- Engraved brass corner clasps on all 4 corners -->
    <path d="M2,18 L2,6 L6,2 L18,2 L14,7 L7,7 L7,14 Z" fill="url(#ss-brass)" stroke="#1a0e08" stroke-width="0.9"/>
    <path d="M70,18 L70,6 L66,2 L54,2 L58,7 L65,7 L65,14 Z" fill="url(#ss-brass)" stroke="#1a0e08" stroke-width="0.9"/>
    <path d="M2,54 L2,66 L6,70 L18,70 L14,65 L7,65 L7,58 Z" fill="url(#ss-brass)" stroke="#1a0e08" stroke-width="0.9"/>
    <path d="M70,54 L70,66 L66,70 L54,70 L58,65 L65,65 L65,58 Z" fill="url(#ss-brass)" stroke="#1a0e08" stroke-width="0.9"/>
    <!-- Tiny top turquoise diamond indicator -->
    <path d="M36,1 L40,5 L36,9 L32,5 Z" fill="url(#ss-gem)" stroke="#1b0e09" stroke-width="0.8"/>
  </g>
</svg>
'''

FRAMES = {
    "hud_vitals_plate.svg": HUD_VITALS_PLATE,
    "hud_weapon_bandolier.svg": HUD_WEAPON_BANDOLIER,
    "hud_compass_bezel.svg": HUD_COMPASS_BEZEL,
    "hud_interact_scroll.svg": HUD_INTERACT_SCROLL,
    "hud_location_ribbon.svg": HUD_LOCATION_RIBBON,
    "hud_hotbar_rail.svg": HUD_HOTBAR_RAIL,
    "hud_reticle.svg": HUD_RETICLE,
    "panel_corner_clasp.svg": PANEL_CORNER_CLASP,
    "panel_map_cartouche.svg": PANEL_MAP_CARTOUCHE,
    "panel_dialogue_cameo.svg": PANEL_DIALOGUE_CAMEO,
    "panel_menu_crest.svg": PANEL_MENU_CREST,
    "slot_normal.svg": SLOT_NORMAL_SVG,
    "slot_selected.svg": SLOT_SELECTED_SVG,
}


if __name__ == "__main__":
    for fn, content in FRAMES.items():
        p = FRAMES_DIR / fn
        p.write_text(content, encoding="utf-8")
        print(f"  wrote {p.relative_to(ROOT)} ({len(content)} B)")
    print(f"Total UI frame SVGs written: {len(FRAMES)}")
