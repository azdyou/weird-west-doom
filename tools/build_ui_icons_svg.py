#!/usr/bin/env python3
"""
Weird West HUD Art Direction Overhaul — Complete Original Hand-Illustrated SVG Icon Set.

Produces 48 original, cohesive, transparent-background editable SVG icons across:
  - Vitals & Survival (8): health, armor, stamina, hunger, curse, purse, souls, hat
  - Status Effects (6): bleed, burn, shock, corrosive, hex, quickdraw
  - Custom Ammunition Symbols (6): revolver, shell, smg, arrow, grenade, occult
  - Hand-Illustrated Weapons & Tools (11): revolver, winchester, coachgun, smgs,
    bow, staff, mask, whip, boomerang, axe, pickaxe
  - Items & Equipment (8): elixir, bandage, timber, ore, modpack, armor_off, armor_def, boots
  - Map Markers & UI Navigation (9): map_town, map_mine, map_sanctum, map_fort,
    map_quest, nav_satchel, nav_craft, nav_atlas, nav_journal, nav_thoughts, nav_bounty, nav_settings

Design system rules (draw-better-svg + game-ui-skill):
  - Unified 48x48 viewBox with >= 3px safe padding (never clips!)
  - Single forged-ink outline (#160e0b, stroke-width 1.8..2.2, round joins/caps)
  - Consistent upper-left warm key light -> warm highlight, local midtone, cool deep shadow
  - Recognizable by silhouette alone at 24px gameplay size!
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ICONS_DIR = ROOT / "web" / "openworld" / "assets" / "ui_art" / "icons"
ICONS_DIR.mkdir(parents=True, exist_ok=True)


def wrap_icon(name: str, body: str, extra_defs: str = "") -> str:
    pfx = name.replace("_", "")[:8]
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48">
  <defs>
    <linearGradient id="{pfx}-brass" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stop-color="#fff0c0"/>
      <stop offset="32%" stop-color="#e0aa48"/>
      <stop offset="76%" stop-color="#96631c"/>
      <stop offset="100%" stop-color="#5a3810"/>
    </linearGradient>
    <linearGradient id="{pfx}-iron" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stop-color="#9ca5b0"/>
      <stop offset="38%" stop-color="#545b66"/>
      <stop offset="82%" stop-color="#2a2d36"/>
      <stop offset="100%" stop-color="#181922"/>
    </linearGradient>
    <linearGradient id="{pfx}-leather" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stop-color="#9c6238"/>
      <stop offset="45%" stop-color="#683b1e"/>
      <stop offset="100%" stop-color="#32180e"/>
    </linearGradient>
    <linearGradient id="{pfx}-crimson" x1="0.15" y1="0.05" x2="0.85" y2="0.95">
      <stop offset="0%" stop-color="#ff8a73"/>
      <stop offset="35%" stop-color="#d43d32"/>
      <stop offset="82%" stop-color="#7c1c1e"/>
      <stop offset="100%" stop-color="#481016"/>
    </linearGradient>
    <linearGradient id="{pfx}-turq" x1="0.15" y1="0.05" x2="0.85" y2="0.95">
      <stop offset="0%" stop-color="#ccfff6"/>
      <stop offset="38%" stop-color="#4dc9bc"/>
      <stop offset="85%" stop-color="#1c6466"/>
      <stop offset="100%" stop-color="#10363e"/>
    </linearGradient>
    <linearGradient id="{pfx}-parch" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stop-color="#f5e6c4"/>
      <stop offset="55%" stop-color="#d6b989"/>
      <stop offset="100%" stop-color="#947144"/>
    </linearGradient>
    <linearGradient id="{pfx}-wood" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#b87e48"/>
      <stop offset="55%" stop-color="#784923"/>
      <stop offset="100%" stop-color="#422411"/>
    </linearGradient>
    {extra_defs}
  </defs>
  <g id="icon-{name}" stroke="#160e0b" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
{body}
  </g>
</svg>
'''


def p(name: str) -> str:
    return name.replace("_", "")[:8]


ICONS = {}

# ===================== 1. VITALS & SURVIVAL (8) =====================
# Health: Anatomical crimson frontier heart-medallion set in engraved brass cross
ICONS["stat_health"] = wrap_icon("stat_health", f'''
    <path d="M24,41 C13,34 6,26 6,17 C6,10.5 11,6.5 16.5,6.5 C20.2,6.5 22.8,8.5 24,11.2 C25.2,8.5 27.8,6.5 31.5,6.5 C37,6.5 42,10.5 42,17 C42,26 35,34 24,41 Z" fill="url(#{p("stat_health")}-crimson)"/>
    <path d="M12,15 C12,11.5 14.5,10 17,10.5" fill="none" stroke="#ffd2c2" stroke-width="2" opacity="0.8"/>
    <path d="M21.5,16 L26.5,16 L26.5,21 L31.5,21 L31.5,26 L26.5,26 L26.5,31 L21.5,31 L21.5,26 L16.5,26 L16.5,21 L21.5,21 Z" fill="url(#{p("stat_health")}-brass)" stroke-width="1.4"/>
''')

# Armor: Riveted forged-iron marshal shield with brass star badge
ICONS["stat_armor"] = wrap_icon("stat_armor", f'''
    <path d="M24,5 L40,11 L38,26 C37,34 31,40 24,43 C17,40 11,34 10,26 L8,11 Z" fill="url(#{p("stat_armor")}-iron)"/>
    <path d="M24,9 L36,13.5 L34.5,25.5 C33.8,31.5 29.2,36.2 24,38.8 C18.8,36.2 14.2,31.5 13.5,25.5 L12,13.5 Z" fill="none" stroke="url(#{p("stat_armor")}-brass)" stroke-width="1.6"/>
    <polygon points="24,14 26.5,20.5 33,20.8 27.8,24.8 29.6,31 24,27.2 18.4,31 20.2,24.8 15,20.8 21.5,20.5" fill="url(#{p("stat_armor")}-brass)" stroke-width="1.3"/>
''')

# Stamina: Hand-forged prairie lightning spur
ICONS["stat_stamina"] = wrap_icon("stat_stamina", f'''
    <path d="M28,5 L11,26 L22,26 L18,43 L37,21 L25,21 Z" fill="url(#{p("stat_stamina")}-brass)"/>
    <path d="M25,11 L16,23" fill="none" stroke="#fff7d6" stroke-width="1.8" opacity="0.8"/>
''')

# Hunger: Frontier tin camp-ration & crossed knife-fork silhouette (high-contrast forged outline)
ICONS["stat_hunger"] = wrap_icon("stat_hunger", f'''
    <path d="M13,8 L13,19 C13,22 15,24 19,24 C23,24 25,22 25,19 L25,8 M19,8 L19,41" fill="none" stroke="#160e0b" stroke-width="5.2"/>
    <path d="M13,8 L13,19 C13,22 15,24 19,24 C23,24 25,22 25,19 L25,8 M19,8 L19,41" fill="none" stroke="url(#{p("stat_hunger")}-parch)" stroke-width="2.4"/>
    <path d="M33,8 C37,10 38,18 36,26 L36,41 L31,41 L31,26 L31,8 Z" fill="url(#{p("stat_hunger")}-iron)"/>
    <line x1="33" y1="11" x2="33" y2="23" stroke="#d5dde6" stroke-width="1.2" opacity="0.7"/>
''')

# Curse / Occult Infection: Waxing occult crescent moon cradling a weeping turquoise eye
ICONS["stat_curse"] = wrap_icon("stat_curse", f'''
    <path d="M30,8 C19,9 11,17 11,26 C11,35 19,42 29,41 C34,40.5 38,38 40,35 C34,36.5 27,34 24,28 C21,22 23,13 30,8 Z" fill="url(#{p("stat_curse")}-turq)"/>
    <path d="M27,22 C31,18 37,18 41,22 C37,26 31,26 27,22 Z" fill="url(#{p("stat_curse")}-parch)" stroke-width="1.5"/>
    <circle cx="34" cy="22" r="2.6" fill="#180e16" stroke="none"/>
    <circle cx="33.2" cy="21.2" r="0.9" fill="#ccfff6" stroke="none"/>
''')

# Purse: Stitched rawhide coin pouch tied with leather cord & gleaming gold coin
ICONS["stat_purse"] = wrap_icon("stat_purse", f'''
    <path d="M18,12 L15,7 L24,10 L33,7 L30,12 Z" fill="url(#{p("stat_purse")}-leather)"/>
    <path d="M17,15 C10,20 8,30 11,37 C14,42 34,42 37,37 C40,30 38,20 31,15 Z" fill="url(#{p("stat_purse")}-leather)"/>
    <rect x="16" y="12" width="16" height="4.5" rx="2" fill="url(#{p("stat_purse")}-brass)"/>
    <circle cx="24" cy="29" r="6.5" fill="url(#{p("stat_purse")}-brass)" stroke-width="1.4"/>
    <path d="M24,24.5 L24,33.5 M21.5,27 C21.5,25.5 26.5,25.5 26.5,27.3 C26.5,29 21.5,29 21.5,31 C21.5,32.5 26.5,32.5 26.5,31" fill="none" stroke="#3c240a" stroke-width="1.3"/>
''')

# Souls: Spectral frontier soul-lantern flame in brass cage
ICONS["stat_souls"] = wrap_icon("stat_souls", f'''
    <path d="M16,12 L32,12 L35,17 L13,17 Z" fill="url(#{p("stat_souls")}-brass)"/>
    <path d="M19,12 C19,7 29,7 29,12" fill="none" stroke="url(#{p("stat_souls")}-brass)" stroke-width="2.2"/>
    <path d="M15,17 L33,17 L31,37 L17,37 Z" fill="#14292e" stroke="url(#{p("stat_souls")}-brass)" stroke-width="1.8"/>
    <path d="M24,20 C20,24 19,29 21,33 C23,35 25,35 27,33 C29,29 28,24 24,20 Z" fill="url(#{p("stat_souls")}-turq)" stroke-width="1.2"/>
    <path d="M14,37 L34,37 L36,42 L12,42 Z" fill="url(#{p("stat_souls")}-brass)"/>
''')

# Hat: Drifter's wide-brimmed slouch hat with leather band & buckle
ICONS["stat_hat"] = wrap_icon("stat_hat", f'''
    <path d="M14,26 C15,14 19,10 24,11 C29,10 33,14 34,26 Z" fill="url(#{p("stat_hat")}-leather)"/>
    <path d="M14.5,22 L33.5,22 L34,26.5 L14,26.5 Z" fill="url(#{p("stat_hat")}-brass)" stroke-width="1.3"/>
    <path d="M4,29 C14,24 34,24 44,29 C40,34 32,35 24,34.5 C16,35 8,34 4,29 Z" fill="url(#{p("stat_hat")}-leather)"/>
    <path d="M16,14 C19,12 22,12 24,13" fill="none" stroke="#c98e5c" stroke-width="1.4" opacity="0.7"/>
''')

# ===================== 2. STATUS EFFECTS (6) =====================
ICONS["status_bleed"] = wrap_icon("status_bleed", f'''
    <path d="M24,6 C24,6 37,20 37,30 C37,37.2 31.2,42 24,42 C16.8,42 11,37.2 11,30 C11,20 24,6 24,6 Z" fill="url(#{p("status_bleed")}-crimson)"/>
    <path d="M17,29 C17,24 20,18 22,15" fill="none" stroke="#ffc6ba" stroke-width="2" opacity="0.78"/>
''')

ICONS["status_burn"] = wrap_icon("status_burn", f'''
    <path d="M24,5 C29,13 38,18 37,30 C36.5,37 31,42 24,42 C16,42 11,36 11,29 C11,22 15,18 18,14 C18,19 20,21 22,18 C23,13 21,9 24,5 Z" fill="url(#{p("status_burn")}-crimson)"/>
    <path d="M24,20 C27,25 30,28 29,34 C28.5,37.5 26.5,39.5 24,39.5 C21,39.5 19,37 19,33.5 C19,29 22,25 24,20 Z" fill="url(#{p("status_burn")}-brass)" stroke-width="1.2"/>
''')

ICONS["status_shock"] = wrap_icon("status_shock", f'''
    <circle cx="24" cy="24" r="18" fill="#132b34" stroke="url(#{p("status_shock")}-turq)" stroke-width="2"/>
    <path d="M27,7 L14,25 L23,25 L20,41 L34,22 L25,22 Z" fill="url(#{p("status_shock")}-turq)"/>
''')

ICONS["status_corrosive"] = wrap_icon("status_corrosive", f'''
    <path d="M19,7 L29,7 L28,16 L38,34 C40,38 37,42 33,42 L15,42 C11,42 8,38 10,34 L20,16 Z" fill="#2c4422"/>
    <path d="M13,31 L35,31 L37.5,36 C38.5,38.5 36.5,41 33,41 L15,41 C11.5,41 9.5,38.5 10.5,36 Z" fill="#82d64f" stroke-width="1.3"/>
    <rect x="17" y="5" width="14" height="4" rx="1.5" fill="url(#{p("status_corrosive")}-brass)"/>
    <circle cx="21" cy="35" r="2" fill="#dcffb8" stroke="none"/>
    <circle cx="28" cy="37" r="1.5" fill="#dcffb8" stroke="none"/>
    <circle cx="25" cy="24" r="2.2" fill="#9ee868" stroke="#160e0b" stroke-width="1.2"/>
''')

ICONS["status_hex"] = wrap_icon("status_hex", f'''
    <circle cx="24" cy="24" r="18" fill="#24132c" stroke="#c884eb" stroke-width="1.9"/>
    <polygon points="24,8 28,20 40,20 30,27 34,39 24,31 14,39 18,27 8,20 20,20" fill="none" stroke="#e4b2ff" stroke-width="1.7"/>
    <circle cx="24" cy="24" r="4" fill="#e4b2ff" stroke="#1a0d22" stroke-width="1.2"/>
''')

ICONS["status_quickdraw"] = wrap_icon("status_quickdraw", f'''
    <circle cx="24" cy="26" r="15" fill="url(#{p("status_quickdraw")}-brass)"/>
    <circle cx="24" cy="26" r="11" fill="url(#{p("status_quickdraw")}-parch)" stroke-width="1.4"/>
    <path d="M20,6 L28,6 L26,11 L22,11 Z" fill="url(#{p("status_quickdraw")}-brass)"/>
    <path d="M24,18 L24,26 L30,29" fill="none" stroke="#24120a" stroke-width="2.2"/>
    <circle cx="24" cy="26" r="1.8" fill="#c9382e" stroke="none"/>
''')

# ===================== 3. CUSTOM AMMUNITION SYMBOLS (6) =====================
ICONS["ammo_revolver"] = wrap_icon("ammo_revolver", f'''
    <g transform="rotate(-35 24 24)">
      <path d="M19,17 L29,17 L29,39 L19,39 Z" fill="url(#{p("ammo_revolver")}-brass)"/>
      <path d="M19,17 C19,9 21.5,5 24,5 C26.5,5 29,9 29,17 Z" fill="url(#{p("ammo_revolver")}-iron)"/>
      <rect x="17" y="38" width="14" height="4" rx="1" fill="url(#{p("ammo_revolver")}-brass)"/>
      <line x1="22" y1="19" x2="22" y2="36" stroke="#fff6d4" stroke-width="1.4" opacity="0.7"/>
    </g>
''')

ICONS["ammo_shell"] = wrap_icon("ammo_shell", f'''
    <g transform="translate(-5,2) rotate(-14 24 24)">
      <rect x="17" y="8" width="12" height="23" rx="2" fill="url(#{p("ammo_shell")}-crimson)"/>
      <rect x="16" y="30" width="14" height="10" rx="1" fill="url(#{p("ammo_shell")}-brass)"/>
      <line x1="20" y1="11" x2="20" y2="27" stroke="#ffb2a0" stroke-width="1.3" opacity="0.7"/>
    </g>
    <g transform="translate(8,0) rotate(10 24 24)">
      <rect x="17" y="8" width="12" height="23" rx="2" fill="url(#{p("ammo_shell")}-crimson)"/>
      <rect x="16" y="30" width="14" height="10" rx="1" fill="url(#{p("ammo_shell")}-brass)"/>
      <line x1="20" y1="11" x2="20" y2="27" stroke="#ffb2a0" stroke-width="1.3" opacity="0.7"/>
    </g>
''')

ICONS["ammo_smg"] = wrap_icon("ammo_smg", f'''
    <g fill="url(#{p("ammo_smg")}-brass)">
      <path d="M10,19 C10,12 12,9 14,9 C16,9 18,12 18,19 L18,38 L10,38 Z"/>
      <path d="M20,16 C20,9 22,6 24,6 C26,6 28,9 28,16 L28,38 L20,38 Z"/>
      <path d="M30,19 C30,12 32,9 34,9 C36,9 38,12 38,19 L38,38 L30,38 Z"/>
    </g>
    <rect x="8" y="35" width="32" height="6" rx="1.5" fill="url(#{p("ammo_smg")}-iron)"/>
''')

ICONS["ammo_arrow"] = wrap_icon("ammo_arrow", f'''
    <line x1="9" y1="39" x2="36" y2="12" stroke="#160e0b" stroke-width="6.2"/>
    <line x1="9" y1="39" x2="36" y2="12" stroke="url(#{p("ammo_arrow")}-wood)" stroke-width="3.2"/>
    <polygon points="41,7 30,10 38,18" fill="url(#{p("ammo_arrow")}-iron)"/>
    <path d="M14,34 L6,31 L10,38 L17,42 L18,35 Z" fill="url(#{p("ammo_arrow")}-crimson)" stroke-width="1.5"/>
    <path d="M20,28 L12,25 L16,32" fill="url(#{p("ammo_arrow")}-parch)" stroke-width="1.4"/>
''')

ICONS["ammo_grenade"] = wrap_icon("ammo_grenade", f'''
    <ellipse cx="24" cy="28" rx="12" ry="14" fill="url(#{p("ammo_grenade")}-iron)"/>
    <line x1="13" y1="24" x2="35" y2="24" stroke="#181210" stroke-width="1.5"/>
    <line x1="13" y1="32" x2="35" y2="32" stroke="#181210" stroke-width="1.5"/>
    <line x1="24" y1="14" x2="24" y2="42" stroke="#181210" stroke-width="1.5"/>
    <rect x="19" y="10" width="10" height="5" rx="1.5" fill="url(#{p("ammo_grenade")}-brass)"/>
    <path d="M24,10 C25,5 31,4 35,7" fill="none" stroke="url(#{p("ammo_grenade")}-parch)" stroke-width="2"/>
    <circle cx="36" cy="8" r="3" fill="#ffbe42" stroke="#c9382e" stroke-width="1.2"/>
''')

ICONS["ammo_occult"] = wrap_icon("ammo_occult", f'''
    <polygon points="24,5 36,19 30,42 18,42 12,19" fill="url(#{p("ammo_occult")}-turq)"/>
    <polygon points="24,5 30,19 24,42 18,19" fill="#9cf7ee" fill-opacity="0.38" stroke-width="1.2"/>
    <line x1="12" y1="19" x2="36" y2="19" stroke="#153c40" stroke-width="1.2"/>
''')

# ===================== 4. HAND-ILLUSTRATED WEAPONS & TOOLS (11) =====================
ICONS["wep_revolver"] = wrap_icon("wep_revolver", f'''
    <!-- Classic Peacemaker six-shooter profile -->
    <path d="M16,15 L43,15 L43,20 L27,20 L25,25 L16,25 Z" fill="url(#{p("wep_revolver")}-iron)"/>
    <rect x="17" y="15" width="11" height="9" rx="1.5" fill="url(#{p("wep_revolver")}-brass)"/>
    <path d="M16,22 C13,22 10,27 7,37 C9,39 14,39 16,37 L19,27 L23,27 C24,25 23,22 20,22 Z" fill="url(#{p("wep_revolver")}-wood)"/>
    <path d="M19,26 C21,30 25,30 26,25" fill="none" stroke="url(#{p("wep_revolver")}-brass)" stroke-width="1.6"/>
    <path d="M15,15 L12,12" stroke="url(#{p("wep_revolver")}-brass)" stroke-width="2"/>
    <line x1="40" y1="13" x2="40" y2="15" stroke="url(#{p("wep_revolver")}-brass)" stroke-width="1.8"/>
''')

ICONS["wep_winchester"] = wrap_icon("wep_winchester", f'''
    <g transform="rotate(-24 24 24)">
      <path d="M3,25 L15,21 L17,27 L5,31 Z" fill="url(#{p("wep_winchester")}-wood)"/>
      <rect x="15" y="19.5" width="12" height="6.5" rx="1" fill="url(#{p("wep_winchester")}-brass)"/>
      <rect x="27" y="20" width="18" height="3.6" rx="1" fill="url(#{p("wep_winchester")}-iron)"/>
      <rect x="27" y="23.5" width="14" height="2.4" rx="0.8" fill="url(#{p("wep_winchester")}-wood)"/>
      <path d="M17,26 C18,31 24,31 25,26" fill="none" stroke="url(#{p("wep_winchester")}-brass)" stroke-width="1.8"/>
    </g>
''')

ICONS["wep_coachgun"] = wrap_icon("wep_coachgun", f'''
    <g transform="rotate(-22 24 24)">
      <path d="M4,26 L16,21 L18,27 L6,33 Z" fill="url(#{p("wep_coachgun")}-wood)"/>
      <rect x="16" y="19" width="9" height="7" rx="1.2" fill="url(#{p("wep_coachgun")}-brass)"/>
      <rect x="25" y="18.5" width="18" height="3.6" rx="1" fill="url(#{p("wep_coachgun")}-iron)"/>
      <rect x="25" y="22.1" width="18" height="3.6" rx="1" fill="url(#{p("wep_coachgun")}-iron)"/>
      <rect x="25" y="25.5" width="9" height="2.6" rx="1" fill="url(#{p("wep_coachgun")}-wood)"/>
    </g>
''')

ICONS["wep_smgs"] = wrap_icon("wep_smgs", f'''
    <path d="M7,16 L39,16 L39,23 L24,23 L22,38 L16,38 L17,24 L7,24 Z" fill="url(#{p("wep_smgs")}-iron)"/>
    <rect x="28" y="23" width="5.5" height="14" rx="1" fill="url(#{p("wep_smgs")}-brass)"/>
    <rect x="39" y="17.5" width="5" height="3.5" fill="url(#{p("wep_smgs")}-brass)"/>
    <line x1="12" y1="19" x2="34" y2="19" stroke="#aeb8c4" stroke-width="1.3" opacity="0.65"/>
''')

ICONS["wep_bow"] = wrap_icon("wep_bow", f'''
    <!-- Solid-outlined recurve frontier bow & nocked arrow -->
    <line x1="15" y1="8" x2="15" y2="40" stroke="#160e0b" stroke-width="3.4"/>
    <line x1="15" y1="8" x2="15" y2="40" stroke="url(#{p("wep_bow")}-parch)" stroke-width="1.6"/>
    <path d="M14,7 C30,11 35,19 35,24 C35,29 30,37 14,41" fill="none" stroke="#160e0b" stroke-width="7.2"/>
    <path d="M14,7 C30,11 35,19 35,24 C35,29 30,37 14,41" fill="none" stroke="url(#{p("wep_bow")}-wood)" stroke-width="4"/>
    <line x1="8" y1="24" x2="39" y2="24" stroke="#160e0b" stroke-width="5.2"/>
    <line x1="8" y1="24" x2="39" y2="24" stroke="url(#{p("wep_bow")}-brass)" stroke-width="2.4"/>
    <polygon points="43,24 34,19.5 34,28.5" fill="url(#{p("wep_bow")}-iron)"/>
    <polygon points="7,24 12,20 15,24 12,28" fill="url(#{p("wep_bow")}-crimson)" stroke-width="1.3"/>
''')

ICONS["wep_staff"] = wrap_icon("wep_staff", f'''
    <line x1="10" y1="41" x2="30" y2="18" stroke="#160e0b" stroke-width="6.8"/>
    <line x1="10" y1="41" x2="30" y2="18" stroke="url(#{p("wep_staff")}-wood)" stroke-width="3.6"/>
    <path d="M25,18 C22,11 26,6 32,7 C38,8 42,14 39,20 C36,24 31,23 29,20" fill="none" stroke="#160e0b" stroke-width="5.6"/>
    <path d="M25,18 C22,11 26,6 32,7 C38,8 42,14 39,20 C36,24 31,23 29,20" fill="none" stroke="url(#{p("wep_staff")}-brass)" stroke-width="2.8"/>
    <polygon points="32,9.5 36.5,15 32,20.5 27.5,15" fill="url(#{p("wep_staff")}-turq)" stroke-width="1.4"/>
''')

ICONS["wep_mask"] = wrap_icon("wep_mask", f'''
    <path d="M13,17 C9,11 7,6 11,6 C13,9 15,12 18,13" fill="url(#{p("wep_mask")}-parch)"/>
    <path d="M35,17 C39,11 41,6 37,6 C35,9 33,12 30,13" fill="url(#{p("wep_mask")}-parch)"/>
    <path d="M12,16 C12,12 36,12 36,16 C37,28 32,39 24,42 C16,39 11,28 12,16 Z" fill="url(#{p("wep_mask")}-crimson)"/>
    <path d="M16,23 L22,25 L17,27 Z M32,23 L26,25 L31,27 Z" fill="#fff2b0" stroke="none"/>
    <path d="M19,34 L24,32 L29,34" fill="none" stroke="url(#{p("wep_mask")}-brass)" stroke-width="1.8"/>
''')

ICONS["wep_whip"] = wrap_icon("wep_whip", f'''
    <!-- Coiled bullwhip with forged-ink outer contour + warm saddle-tan braided lash -->
    <path d="M19,30 C27,22 39,26 37,16 C35,8 21,6 14,13 C9,19 17,26 26,22 C33,18 32,12 24,13" fill="none" stroke="#160e0b" stroke-width="6.4"/>
    <path d="M19,30 C27,22 39,26 37,16 C35,8 21,6 14,13 C9,19 17,26 26,22 C33,18 32,12 24,13" fill="none" stroke="#d99a56" stroke-width="3.2"/>
    <path d="M12,39 L20,29" stroke="#160e0b" stroke-width="7.4"/>
    <path d="M12,39 L20,29" stroke="url(#{p("wep_whip")}-brass)" stroke-width="4.2"/>
    <circle cx="24" cy="13" r="2.2" fill="#ffe69c" stroke="#160e0b" stroke-width="1.2"/>
''')

ICONS["wep_boomerang"] = wrap_icon("wep_boomerang", f'''
    <path d="M9,35 C12,18 22,10 39,9 C40,13 38,16 34,17 C24,19 18,25 16,36 C13,39 9,38 9,35 Z" fill="url(#{p("wep_boomerang")}-wood)"/>
    <path d="M15,24 L21,21 M22,17 L27,16 M30,13 L34,13" stroke="url(#{p("wep_boomerang")}-turq)" stroke-width="1.8"/>
''')

ICONS["wep_axe"] = wrap_icon("wep_axe", f'''
    <line x1="10" y1="40" x2="34" y2="12" stroke="#160e0b" stroke-width="7"/>
    <line x1="10" y1="40" x2="34" y2="12" stroke="url(#{p("wep_axe")}-wood)" stroke-width="3.8"/>
    <path d="M24,10 C31,9 38,13 40,21 C34,23 28,22 25,18 L22,14 Z" fill="url(#{p("wep_axe")}-iron)"/>
    <path d="M36,13 C38,16 39,18 39,20" fill="none" stroke="#e4ecf2" stroke-width="1.5" opacity="0.85"/>
''')

ICONS["wep_pickaxe"] = wrap_icon("wep_pickaxe", f'''
    <line x1="10" y1="40" x2="33" y2="15" stroke="#160e0b" stroke-width="6.8"/>
    <line x1="10" y1="40" x2="33" y2="15" stroke="url(#{p("wep_pickaxe")}-wood)" stroke-width="3.6"/>
    <path d="M14,13 C23,8 34,11 41,23 C36,19 30,17 26,17 C21,17 17,18 14,13 Z" fill="url(#{p("wep_pickaxe")}-iron)"/>
    <rect x="25" y="12" width="6" height="6" rx="1" transform="rotate(42 28 15)" fill="url(#{p("wep_pickaxe")}-brass)"/>
''')

# ===================== 5. ITEMS & EQUIPMENT (8) =====================
ICONS["item_elixir"] = wrap_icon("item_elixir", f'''
    <rect x="20" y="6" width="8" height="5" rx="1" fill="url(#{p("item_elixir")}-wood)"/>
    <path d="M19,11 L29,11 L28,17 C34,20 37,26 36,34 C35.5,39 31,42 24,42 C17,42 12.5,39 12,34 C11,26 14,20 20,17 Z" fill="url(#{p("item_elixir")}-crimson)"/>
    <rect x="16" y="25" width="16" height="9" rx="1.5" fill="url(#{p("item_elixir")}-parch)" stroke-width="1.2"/>
    <line x1="19" y1="29.5" x2="29" y2="29.5" stroke="#5a3418" stroke-width="1.3"/>
''')

ICONS["item_bandage"] = wrap_icon("item_bandage", f'''
    <!-- Rolled apothecary gauze wrap with trailing cloth & crimson medical cross -->
    <path d="M18,37 L40,37 L42,27 L24,27 Z" fill="url(#{p("item_bandage")}-parch)"/>
    <path d="M10,16 L28,11 C34,11 36,20 34,27 C32,33 27,37 21,37 L10,33 Z" fill="url(#{p("item_bandage")}-parch)"/>
    <ellipse cx="14" cy="24.5" rx="7.5" ry="11" fill="#e8d6b2"/>
    <ellipse cx="14" cy="24.5" rx="3.2" ry="5" fill="#7c5d3a" stroke-width="1.3"/>
    <path d="M26,18 L30,18 L30,22 L34,22 L34,26 L30,26 L30,30 L26,30 L26,26 L22,26 L22,22 L26,22 Z" fill="url(#{p("item_bandage")}-crimson)" stroke-width="1.1"/>
''')

ICONS["item_timber"] = wrap_icon("item_timber", f'''
    <ellipse cx="15" cy="31" rx="7" ry="6" fill="url(#{p("item_timber")}-parch)"/>
    <path d="M15,25 L35,20 C39,20 41,26 39,30 L17,37" fill="url(#{p("item_timber")}-wood)"/>
    <ellipse cx="14" cy="31" rx="6" ry="5.5" fill="url(#{p("item_timber")}-parch)"/>
    <ellipse cx="22" cy="19" rx="6" ry="5.5" fill="url(#{p("item_timber")}-parch)"/>
    <path d="M22,13.5 L38,9 C41,9 43,14 41,18 L24,24.5" fill="url(#{p("item_timber")}-wood)"/>
    <ellipse cx="22" cy="19" rx="5.5" ry="5" fill="url(#{p("item_timber")}-parch)"/>
''')

ICONS["item_ore"] = wrap_icon("item_ore", f'''
    <polygon points="10,33 14,16 26,10 38,18 40,33 28,40 14,39" fill="url(#{p("item_ore")}-iron)"/>
    <polygon points="18,22 24,15 30,22 25,28" fill="url(#{p("item_ore")}-turq)" stroke-width="1.2"/>
    <polygon points="29,28 35,25 36,33 30,35" fill="#d8e6f2" stroke-width="1.2"/>
''')

ICONS["item_modpack"] = wrap_icon("item_modpack", f'''
    <rect x="7" y="14" width="34" height="26" rx="3" fill="url(#{p("item_modpack")}-leather)"/>
    <path d="M17,14 L17,9 L31,9 L31,14" fill="none" stroke="url(#{p("item_modpack")}-brass)" stroke-width="2.4"/>
    <rect x="7" y="21" width="34" height="4" fill="url(#{p("item_modpack")}-brass)" stroke-width="1.3"/>
    <circle cx="24" cy="27" r="5" fill="url(#{p("item_modpack")}-iron)" stroke="url(#{p("item_modpack")}-brass)" stroke-width="1.5"/>
    <circle cx="24" cy="27" r="2" fill="url(#{p("item_modpack")}-brass)" stroke="none"/>
''')

ICONS["item_armor_off"] = wrap_icon("item_armor_off", f'''
    <!-- Crimson & brass Outlaw Gunslinger Battle Vest (clearly distinct offense cuirass) -->
    <path d="M14,9 L19,14 L29,14 L34,9 L40,16 L36,38 L24,42 L12,38 L8,16 Z" fill="url(#{p("item_armor_off")}-crimson)"/>
    <path d="M13,14 L35,34 M35,14 L13,34" stroke="url(#{p("item_armor_off")}-brass)" stroke-width="2.4"/>
    <polygon points="24,18 27,23 24,28 21,23" fill="url(#{p("item_armor_off")}-brass)" stroke-width="1.2"/>
''')

ICONS["item_armor_def"] = wrap_icon("item_armor_def", f'''
    <path d="M14,10 L19,14 L29,14 L34,10 L39,17 L36,38 L24,42 L12,38 L9,17 Z" fill="url(#{p("item_armor_def")}-iron)"/>
    <path d="M17,19 L31,19 M16,27 L32,27 M24,14 L24,40" stroke="url(#{p("item_armor_def")}-brass)" stroke-width="1.6"/>
    <circle cx="24" cy="23" r="3" fill="url(#{p("item_armor_def")}-brass)"/>
''')

ICONS["item_boots"] = wrap_icon("item_boots", f'''
    <!-- Highlighted western riding boot with brass cuff & spur rowel -->
    <path d="M15,8 L29,8 L29,27 L39,31 C41,32 41,38 38,39 L13,39 L13,29 L15,26 Z" fill="url(#{p("item_boots")}-wood)"/>
    <path d="M15,12 L29,12 L29,16 L15,16 Z" fill="url(#{p("item_boots")}-brass)" stroke-width="1.2"/>
    <rect x="12" y="36" width="28" height="4" rx="1" fill="#321e14"/>
    <circle cx="8.5" cy="33" r="3.6" fill="url(#{p("item_boots")}-brass)" stroke-width="1.4"/>
    <line x1="12" y1="33" x2="15" y2="33" stroke="url(#{p("item_boots")}-brass)" stroke-width="2"/>
''')

# ===================== 6. MAP MARKERS & UI NAVIGATION (12) =====================
ICONS["map_town"] = wrap_icon("map_town", f'''
    <path d="M9,39 L9,18 L15,12 L33,12 L39,18 L39,39 Z" fill="url(#{p("map_town")}-wood)"/>
    <rect x="7" y="23" width="34" height="3.5" fill="url(#{p("map_town")}-brass)"/>
    <rect x="19" y="29" width="10" height="10" fill="#1b0e0a"/>
    <polygon points="24,14 25.5,18 29.5,18 26.2,20.2 27.5,24 24,21.8 20.5,24 21.8,20.2 18.5,18 22.5,18" fill="url(#{p("map_town")}-brass)" stroke-width="0.9"/>
''')

ICONS["map_mine"] = wrap_icon("map_mine", f'''
    <path d="M8,39 L8,24 C8,14 15,8 24,8 C33,8 40,14 40,24 L40,39 Z" fill="url(#{p("map_mine")}-wood)"/>
    <path d="M14,39 L14,25 C14,18 18,14 24,14 C30,14 34,18 34,25 L34,39 Z" fill="#130b0a"/>
    <line x1="17" y1="36" x2="21" y2="22" stroke="url(#{p("map_mine")}-iron)" stroke-width="1.8"/>
    <line x1="31" y1="36" x2="27" y2="22" stroke="url(#{p("map_mine")}-iron)" stroke-width="1.8"/>
''')

ICONS["map_sanctum"] = wrap_icon("map_sanctum", f'''
    <polygon points="24,6 31,15 33,40 15,40 17,15" fill="url(#{p("map_sanctum")}-iron)"/>
    <path d="M24,14 L27,22 L24,30 L21,22 Z" fill="url(#{p("map_sanctum")}-turq)" stroke-width="1.2"/>
    <path d="M11,40 L37,40" stroke="url(#{p("map_sanctum")}-brass)" stroke-width="2.6"/>
''')

ICONS["map_fort"] = wrap_icon("map_fort", f'''
    <path d="M8,39 L8,13 L15,13 L15,19 L21,19 L21,13 L27,13 L27,19 L33,19 L33,13 L40,13 L40,39 Z" fill="url(#{p("map_fort")}-parch)"/>
    <path d="M19,39 L19,29 C19,26 21,24 24,24 C27,24 29,26 29,29 L29,39 Z" fill="#23140c"/>
''')

ICONS["map_quest"] = wrap_icon("map_quest", f'''
    <polygon points="24,5 39,24 24,43 9,24" fill="url(#{p("map_quest")}-brass)"/>
    <polygon points="24,12 32,24 24,36 16,24" fill="url(#{p("map_quest")}-crimson)" stroke-width="1.3"/>
    <circle cx="24" cy="24" r="2.8" fill="#fff4cc" stroke="none"/>
''')

ICONS["nav_satchel"] = wrap_icon("nav_satchel", f'''
    <rect x="8" y="15" width="32" height="25" rx="4" fill="url(#{p("nav_satchel")}-leather)"/>
    <path d="M8,21 L24,28 L40,21 L40,16 C40,14 38,13 36,13 L12,13 C10,13 8,14 8,16 Z" fill="url(#{p("nav_satchel")}-wood)"/>
    <path d="M17,13 C17,7 31,7 31,13" fill="none" stroke="url(#{p("nav_satchel")}-leather)" stroke-width="2.6"/>
    <rect x="20.5" y="23" width="7" height="7" rx="1.5" fill="url(#{p("nav_satchel")}-brass)"/>
''')

ICONS["nav_craft"] = wrap_icon("nav_craft", f'''
    <path d="M7,21 L19,21 L21,15 L39,15 C41,19 38,24 32,25 L34,37 L14,37 L16,27 C11,26 7,24 7,21 Z" fill="url(#{p("nav_craft")}-iron)"/>
    <rect x="11" y="36" width="26" height="4" rx="1" fill="url(#{p("nav_craft")}-brass)"/>
''')

ICONS["nav_atlas"] = wrap_icon("nav_atlas", f'''
    <polygon points="7,12 18,9 30,13 41,9 41,36 30,40 18,36 7,39" fill="url(#{p("nav_atlas")}-parch)"/>
    <line x1="18" y1="9" x2="18" y2="36" stroke="#7c562c" stroke-width="1.4"/>
    <line x1="30" y1="13" x2="30" y2="40" stroke="#7c562c" stroke-width="1.4"/>
    <path d="M12,26 C18,22 22,28 28,23 C31,20 34,21 36,18" fill="none" stroke="#9e2f24" stroke-width="1.8" stroke-dasharray="3 2.5"/>
''')

ICONS["nav_journal"] = wrap_icon("nav_journal", f'''
    <rect x="11" y="7" width="26" height="34" rx="2.5" fill="url(#{p("nav_journal")}-leather)"/>
    <line x1="16" y1="7" x2="16" y2="41" stroke="url(#{p("nav_journal")}-brass)" stroke-width="2"/>
    <rect x="20" y="14" width="12" height="5" rx="1" fill="url(#{p("nav_journal")}-parch)" stroke-width="1.2"/>
    <line x1="20" y1="25" x2="32" y2="25" stroke="url(#{p("nav_journal")}-brass)" stroke-width="1.5"/>
    <line x1="20" y1="30" x2="29" y2="30" stroke="url(#{p("nav_journal")}-brass)" stroke-width="1.5"/>
''')

ICONS["nav_thoughts"] = wrap_icon("nav_thoughts", f'''
    <g stroke="#160e0b" stroke-width="4.4">
      <line x1="12" y1="24" x2="26" y2="12"/>
      <line x1="12" y1="24" x2="36" y2="24"/>
      <line x1="12" y1="24" x2="27" y2="36"/>
    </g>
    <g stroke="#f0c464" stroke-width="2.1">
      <line x1="12" y1="24" x2="26" y2="12"/>
      <line x1="12" y1="24" x2="36" y2="24"/>
      <line x1="12" y1="24" x2="27" y2="36"/>
    </g>
    <circle cx="12" cy="24" r="5.6" fill="url(#{p("nav_thoughts")}-brass)"/>
    <circle cx="26" cy="12" r="4.8" fill="url(#{p("nav_thoughts")}-turq)"/>
    <circle cx="36" cy="24" r="4.8" fill="url(#{p("nav_thoughts")}-parch)"/>
    <circle cx="27" cy="36" r="4.8" fill="url(#{p("nav_thoughts")}-crimson)"/>
''')

ICONS["nav_bounty"] = wrap_icon("nav_bounty", f'''
    <!-- Frontier WANTED parchment bill with outlaw silhouette & brass tack -->
    <rect x="9" y="6" width="30" height="36" rx="2" fill="url(#{p("nav_bounty")}-parch)"/>
    <circle cx="24" cy="9.5" r="2.2" fill="url(#{p("nav_bounty")}-crimson)" stroke-width="1.1"/>
    <!-- Outlaw slouch hat + shoulders portrait -->
    <path d="M18,17 L21,13 L27,13 L30,17 Z" fill="#2a160e" stroke-width="1.2"/>
    <line x1="14" y1="17.5" x2="34" y2="17.5" stroke="#1a0d0a" stroke-width="2.2"/>
    <circle cx="24" cy="22" r="4" fill="#3a2016" stroke-width="1.2"/>
    <path d="M16,30 C17,26 31,26 32,30 Z" fill="#3a2016" stroke-width="1.2"/>
    <line x1="14" y1="34" x2="34" y2="34" stroke="#7c3e18" stroke-width="2.2"/>
    <line x1="17" y1="38" x2="31" y2="38" stroke="#7c3e18" stroke-width="1.6"/>
''')

ICONS["nav_settings"] = wrap_icon("nav_settings", f'''
    <g transform="translate(24,24)">
      <path d="M-3,-18 L3,-18 L4.5,-13.5 L8.5,-12 L12.5,-14.5 L16.5,-10.5 L14,-6.5 L15.5,-2.5 L19.5,-1 L19.5,5 L15.5,6.5 L14,10.5 L16.5,14.5 L12.5,18.5 L8.5,16 L4.5,17.5 L3,21.5 L-3,21.5 L-4.5,17.5 L-8.5,16 L-12.5,18.5 L-16.5,14.5 L-14,10.5 L-15.5,6.5 L-19.5,5 L-19.5,-1 L-15.5,-2.5 L-14,-6.5 L-16.5,-10.5 L-12.5,-14.5 L-8.5,-12 L-4.5,-13.5 Z" transform="translate(0,-1.8) scale(0.86)" fill="url(#{p("nav_settings")}-brass)"/>
      <circle cx="0" cy="0" r="6" fill="url(#{p("nav_settings")}-iron)"/>
    </g>
''')

ICONS["nav_trade"] = wrap_icon("nav_trade", f'''
    <!-- Solid forged-brass frontier assay balance scales (pops on dark leather!) -->
    <rect x="21.5" y="9" width="5" height="29" rx="1.5" fill="url(#{p("nav_trade")}-brass)"/>
    <path d="M13,36 L35,36 L37,41 L11,41 Z" fill="url(#{p("nav_trade")}-brass)"/>
    <rect x="8" y="13" width="32" height="4.5" rx="2" fill="url(#{p("nav_trade")}-brass)"/>
    <circle cx="24" cy="11" r="3" fill="url(#{p("nav_trade")}-brass)"/>
    <line x1="11" y1="17.5" x2="7.5" y2="27" stroke="#f0c86e" stroke-width="1.6"/>
    <line x1="11" y1="17.5" x2="15" y2="27" stroke="#f0c86e" stroke-width="1.6"/>
    <line x1="37" y1="17.5" x2="33" y2="27" stroke="#f0c86e" stroke-width="1.6"/>
    <line x1="37" y1="17.5" x2="40.5" y2="27" stroke="#f0c86e" stroke-width="1.6"/>
    <path d="M5.5,27 L17,27 C16,32 6.5,32 5.5,27 Z" fill="url(#{p("nav_trade")}-brass)"/>
    <path d="M31,27 L42.5,27 C41.5,32 32,32 31,27 Z" fill="url(#{p("nav_trade")}-brass)"/>
''')


if __name__ == "__main__":
    for name, svg in ICONS.items():
        out = ICONS_DIR / f"{name}.svg"
        out.write_text(svg, encoding="utf-8")
    print(f"Total original hand-drawn SVG icons written: {len(ICONS)}")
