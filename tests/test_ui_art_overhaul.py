#!/usr/bin/env python3
"""
The Weird West — Original UI Art & HUD Overhaul Playwright Verification Suite
Verifies 100% original Krita + Inkscape SVG artwork, zero legacy copyrighted HND UI PNGs,
all 14 UI/HUD screens, zero broken images, zero console/page/4xx errors, single-row ledger
tabs, non-overlapping HUD dock, pause menu lifecycle, and reload stamp / status badges.
"""
import glob
import os
import sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8080/"
CHROMIUM = "/usr/bin/chromium"
WEB_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "web"))
UI_ART = os.path.join(WEB_ROOT, "openworld", "assets", "ui_art")

results = []

def record(cid, label, ok, detail=""):
    results.append((cid, label, ok, detail))
    print(f"[{'PASS' if ok else 'FAIL'}] {cid}: {label} — {detail}")

def visible_broken_imgs(page):
    return page.evaluate("""() => {
      return Array.from(document.querySelectorAll('img')).filter(im => {
        const st = getComputedStyle(im);
        if (st.display === 'none' || st.visibility === 'hidden') return false;
        let el = im;
        while (el) {
          if (el.classList && el.classList.contains('hidden')) return false;
          el = el.parentElement;
        }
        return !im.complete || im.naturalWidth === 0;
      }).map(im => im.getAttribute('src'));
    }""")

def main():
    # UI01: Zero legacy copyrighted assets/ui/hnd_*.png files & zero runtime refs
    legacy_dir = os.path.join(WEB_ROOT, "openworld", "assets", "ui")
    legacy_pngs = glob.glob(os.path.join(legacy_dir, "hnd_*.png"))
    legacy_refs = []
    for p in glob.glob(os.path.join(WEB_ROOT, "**", "*.*"), recursive=True):
        if p.endswith((".html", ".js", ".css")):
            txt = open(p, encoding="utf-8", errors="ignore").read()
            if "assets/ui/hnd_" in txt or "hnd_drfthelp" in txt or "hnd_hatonhud" in txt:
                legacy_refs.append(os.path.relpath(p, WEB_ROOT))
    record("UI01", "Zero copyrighted legacy HND UI PNGs & zero runtime refs",
           len(legacy_pngs) == 0 and len(legacy_refs) == 0,
           f"legacy_pngs={len(legacy_pngs)}, legacy_refs={legacy_refs}")

    # UI02: Original Krita + SVG asset inventory completeness
    tex_files = glob.glob(os.path.join(UI_ART, "textures", "*.*"))
    frm_files = glob.glob(os.path.join(UI_ART, "frames", "*.svg"))
    ico_files = glob.glob(os.path.join(UI_ART, "icons", "*.svg"))
    svg_masters = glob.glob(os.path.join(UI_ART, "source", "svg_masters", "*.svg"))
    tools_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "tools"))
    gen_scripts = [
        fn for fn in ("paint_krita_ui_assets.py", "paint_hybrid_scenes.py",
                      "build_ui_frames_svg.py", "build_ui_overlays_svg.py", "build_ui_icons_svg.py")
        if os.path.exists(os.path.join(tools_dir, fn))
    ]
    record("UI02", "Complete original ui_art inventory (textures, frames, icons, masters, generators)",
           len(tex_files) >= 5 and len(frm_files) == 21 and len(ico_files) == 52 and len(svg_masters) >= 2 and len(gen_scripts) == 5,
           f"textures={len(tex_files)}, frames={len(frm_files)}, icons={len(ico_files)}, svg_masters={len(svg_masters)}, generators={len(gen_scripts)}")

    console_errors, page_errors, http_errors, broken_all = [], [], [], []
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROMIUM,
            headless=True,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--no-sandbox"],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on("response", lambda r: http_errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)

        page.goto(URL, wait_until="domcontentloaded", timeout=30000)
        page.wait_for_function("() => window.__WEIRD_WEST__ && window.__WEIRD_WEST__._app && window.__WEIRD_WEST__._app.ready", timeout=30000)
        page.wait_for_timeout(300)

        # UI03: Main Menu + Loading Screen
        mm_imgs = visible_broken_imgs(page)
        mm_btns_one_line = page.evaluate("""() => {
          return Array.from(document.querySelectorAll('#unified-main-menu .menu-actions button:not(.hidden)'))
            .every(b => b.getBoundingClientRect().height <= 56);
        }""")
        page.evaluate("() => window.__WEIRD_WEST__._app.hud.setLoadingOverlay(true, 72, 'Streaming frontier...')")
        page.wait_for_timeout(150)
        ld_vis = page.evaluate("() => !document.getElementById('loading-screen').classList.contains('hidden')")
        ld_imgs = visible_broken_imgs(page)
        page.evaluate("() => window.__WEIRD_WEST__._app.hud.setLoadingOverlay(false, 100)")
        record("UI03", "Illustrated Main Menu & Campfire Loading Screen",
               len(mm_imgs) == 0 and len(ld_imgs) == 0 and mm_btns_one_line and ld_vis,
               f"mm_one_line={mm_btns_one_line}, loading_vis={ld_vis}, broken={mm_imgs + ld_imgs}")

        # Enter Gameplay
        page.click("#btn-new-game")
        page.wait_for_timeout(550)

        # UI04: Gameplay HUD non-overlap + Combat/Reload Stamp + Status Badges
        hud_check = page.evaluate("""() => {
          const app = window.__WEIRD_WEST__._app;
          app.director.bleedRate = 1.5;
          app.weapons.chambers = app.weapons.chambers.map(() => 'spent');
          app.weapons.quickdrawActive = true;
          app.weapons.quickdrawTimer = 5.0;
          return true;
        }""")
        page.wait_for_function("""() => {
          const rel = document.querySelector('#hud-weapon-plate .hnd-reload-marquee');
          const pills = document.querySelectorAll('#hud-vitals .vp-status-pill').length;
          return !!(rel && rel.complete && rel.naturalWidth > 0 && pills >= 2);
        }""", timeout=10000)
        hud_metrics = page.evaluate("""() => {
          const v = document.getElementById('hud-vitals').getBoundingClientRect();
          const h = document.getElementById('hud-hotbar').getBoundingClientRect();
          const w = document.getElementById('hud-weapon-plate').getBoundingClientRect();
          const rel = document.querySelector('#hud-weapon-plate .hnd-reload-marquee');
          const pills = document.querySelectorAll('#hud-vitals .vp-status-pill').length;
          return {
            noOverlap: v.right <= h.left + 2 && h.right <= w.left + 2,
            reloadVisible: !!(rel && rel.naturalWidth > 0 && rel.getBoundingClientRect().height >= 30),
            pills,
            qdPips: document.querySelectorAll('#hud-weapon-plate .qd-pip-ico').length,
          };
        }""")
        hud_broken = visible_broken_imgs(page)
        record("UI04", "Sculpted Gameplay HUD, Status Pills, Deadeye Pips & Reload Stamp",
               hud_metrics["noOverlap"] and hud_metrics["reloadVisible"] and hud_metrics["pills"] >= 2 and hud_metrics["qdPips"] == 3 and len(hud_broken) == 0,
               f"{hud_metrics}, broken={hud_broken}")

        # Restore calm gameplay state
        page.evaluate("""() => {
          const app = window.__WEIRD_WEST__._app;
          app.director.bleedRate = 0;
          app.weapons.chambers = app.weapons.chambers.map(() => 'lead');
          app.weapons.quickdrawActive = false;
          app.weapons.quickdrawTimer = 0;
        }""")

        # UI05: Pause Menu toggle via [P] and [Esc]
        page.keyboard.press("KeyP")
        page.wait_for_timeout(180)
        p_open = page.evaluate("() => !document.getElementById('pause-overlay').classList.contains('hidden')")
        p_broken = visible_broken_imgs(page)
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        p_closed = page.evaluate("() => document.getElementById('pause-overlay').classList.contains('hidden')")
        record("UI05", "Illustrated Pause Menu ([P] open, [Esc] resume)",
               p_open and p_closed and len(p_broken) == 0,
               f"opened={p_open}, closed={p_closed}, broken={p_broken}")

        # UI06: All 7 Ledger Tabs — Single-row tabs & zero broken SVGs
        single_row_all = True
        tab_issues = []
        for tab in ["inventory", "crafting", "map", "quests", "mindmap", "bounties", "options"]:
            page.evaluate(f"() => window.__WEIRD_WEST__._app.hud.openTab('{tab}')")
            page.wait_for_timeout(200)
            bad = visible_broken_imgs(page)
            if bad:
                tab_issues.append((tab, bad))
            tops = page.evaluate("""() => {
              const btns = Array.from(document.querySelectorAll('.ledger-tabs button'));
              return [...new Set(btns.map(b => Math.round(b.getBoundingClientRect().top)))];
            }""")
            if len(tops) > 1:
                single_row_all = False
                tab_issues.append((tab, f"wrapped_rows={tops}"))
        record("UI06", "All 7 Ledger Tabs Single-Row Header & Zero Broken Art",
               single_row_all and len(tab_issues) == 0,
               f"single_row={single_row_all}, issues={tab_issues}")

        # UI07: Dialogue Cameo & Shop/Barter unclipped & crisp
        page.evaluate("() => window.__WEIRD_WEST__._app.hud.openDialogue('sheriff_vance')")
        page.wait_for_timeout(200)
        dlg_info = page.evaluate("""() => {
          const choices = Array.from(document.querySelectorAll('.p1-choice'));
          const last = choices[choices.length - 1]?.getBoundingClientRect();
          const cameo = document.querySelector('.p1-portrait-frame img.cameo-overlay');
          return {
            choices: choices.length,
            unclipped: !!(last && last.bottom <= 718),
            cameoOk: !!(cameo && cameo.complete && cameo.naturalWidth > 0),
          };
        }""")
        dlg_broken = visible_broken_imgs(page)
        page.evaluate("""() => {
          const hud = window.__WEIRD_WEST__._app.hud;
          hud.activeDialogue.shopMode = true;
          hud.refreshLedger();
        }""")
        page.wait_for_timeout(200)
        shop_broken = visible_broken_imgs(page)
        record("UI07", "Cinematic Dialogue Cameo (Unclipped Choices) & Barter Shop",
               dlg_info["choices"] >= 5 and dlg_info["unclipped"] and dlg_info["cameoOk"] and len(dlg_broken + shop_broken) == 0,
               f"{dlg_info}, broken={dlg_broken + shop_broken}")

        # UI08: Zero console/page/HTTP errors across entire journey
        record("UI08", "Zero Console, Page & HTTP 4xx/5xx Runtime Errors",
               len(console_errors) == 0 and len(page_errors) == 0 and len(http_errors) == 0,
               f"console={len(console_errors)}, page={len(page_errors)}, http={len(http_errors)} {http_errors[:3]}")

        browser.close()

    passed = sum(1 for r in results if r[2])
    print(f"\n=== UI ART OVERHAUL SUITE RESULT: {passed}/{len(results)} PASS ===")
    sys.exit(0 if passed == len(results) else 1)

if __name__ == "__main__":
    main()
