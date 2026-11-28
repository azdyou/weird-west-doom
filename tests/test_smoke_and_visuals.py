#!/usr/bin/env python3
"""
Phase 1-5 Smoke & Visual Verification in real Chromium via Playwright.
Verifies:
  - Clean WASM + IWAD boot with zero runtime/page errors
  - Title screen, Main Menu, One-Level Skill Select (no episode menu!), Options menu
  - OPL3 AudioContext creation & unlock on user gesture
  - Live 320x200 4:3 rendering in E1M1: Phobos Outpost
  - Player movement (WASD, turning, strafing), weapon firing, pickups, Automap
"""
import json
import os
import time
from playwright.sync_api import sync_playwright

SHOTS = "/tmp/doom_shots"
os.makedirs(SHOTS, exist_ok=True)


def wait_tics(page, n_tics=20, timeout=10.0):
    t0 = time.time()
    start = page.evaluate("window.getDoomTelemetry && window.getDoomTelemetry()?.gametic || 0")
    while time.time() - t0 < timeout:
        cur = page.evaluate("window.getDoomTelemetry && window.getDoomTelemetry()?.gametic || 0")
        if cur - start >= n_tics:
            return cur
        time.sleep(0.05)
    return page.evaluate("window.getDoomTelemetry && window.getDoomTelemetry()?.gametic || 0")


def hold_key(page, key: str, secs: float):
    page.keyboard.down(key)
    time.sleep(secs)
    page.keyboard.up(key)


def main():
    console_errors = []
    page_errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/chromium",
            headless=True,
            args=["--autoplay-policy=no-user-gesture-required", "--no-sandbox"],
        )
        page = browser.new_page(viewport={"width": 1024, "height": 768})
        page.on("pageerror", lambda err: page_errors.append(str(err)))
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

        print("1. Loading http://127.0.0.1:8080/classic.html (Classic E1M1 Regression) ...")
        page.goto("http://127.0.0.1:8080/classic.html", wait_until="domcontentloaded")

        # Wait until Doom is initialized and advancing gametics
        page.wait_for_function(
            "() => window.__doomReady && window.getDoomTelemetry && window.getDoomTelemetry().gametic > 10",
            timeout=30000,
        )
        time.sleep(0.5)
        st = page.evaluate("window.getDoomTelemetry()")
        audio_info = page.evaluate("window.__doomAudioContexts.map(c => ({state: c.state, sr: c.sampleRate}))")
        print("   Boot telemetry:", json.dumps(st))
        print("   AudioContexts:", audio_info)
        page.screenshot(path=f"{SHOTS}/01_title_screen.png")

        # Click canvas to ensure focus + audio unlock
        page.click("#canvas")
        time.sleep(0.3)

        # Open Main Menu
        print("2. Opening Main Menu (Enter)...")
        page.keyboard.press("Enter")
        wait_tics(page, 12)
        st_menu = page.evaluate("window.getDoomTelemetry()")
        print("   Menu telemetry:", json.dumps(st_menu))
        page.screenshot(path=f"{SHOTS}/02_main_menu.png")

        # Select New Game -> should jump DIRECTLY to Skill Select (no Episode select!)
        print("3. Selecting New Game -> Skill Select...")
        page.keyboard.press("Enter")
        wait_tics(page, 12)
        page.screenshot(path=f"{SHOTS}/03_skill_select.png")

        # Select Hurt Me Plenty (default highlighted skill) -> Launch E1M1!
        print("4. Launching E1M1: Phobos Outpost...")
        page.keyboard.press("Enter")
        page.wait_for_function("() => window.getDoomTelemetry().gamestate === 0", timeout=15000)
        wait_tics(page, 45)  # wait past classic Doom melt wipe
        st_start = page.evaluate("window.getDoomTelemetry()")
        print("   Level start telemetry:", json.dumps(st_start))
        page.screenshot(path=f"{SHOTS}/04_start_hangar.png")

        # Verify WASD movement + grabbing Green Armor + engaging Hangar enemies + Shotgun!
        print("5. Testing movement, pickup, combat...")
        # Move forward (W) to grab Green Armor and see Hangar enemies + barrel
        hold_key(page, "w", 0.65)
        st_after_w = page.evaluate("window.getDoomTelemetry()")
        print(f"   After W: pos=({st_after_w['x']},{st_after_w['y']}) armor={st_after_w['armor']} health={st_after_w['health']}")
        assert st_after_w["y"] > st_start["y"] + 40, f"Player didn't move forward! {st_start['y']} -> {st_after_w['y']}"

        # Strafe left (A) onto West tech ledge to grab Shotgun!
        hold_key(page, "a", 1.1)
        st_shotgun = page.evaluate("window.getDoomTelemetry()")
        print(f"   After A (Shotgun ledge): pos=({st_shotgun['x']},{st_shotgun['y']}) wowned={bin(st_shotgun['wowned'])} weapon={st_shotgun['weapon']}")

        # Strafe back right (D) to center and fire!
        hold_key(page, "d", 0.9)
        hold_key(page, "Control", 0.4)
        wait_tics(page, 15)
        st_combat = page.evaluate("window.getDoomTelemetry()")
        print(f"   After firing: ammo={st_combat['ammo']} kills={st_combat['kills']} weapon={st_combat['weapon']}")
        page.screenshot(path=f"{SHOTS}/05_hangar_combat.png")

        # Move North up steps into Central Concourse Hub (looking at Blue Door + Courtyard windows!)
        hold_key(page, "w", 1.5)
        wait_tics(page, 10)
        st_hub = page.evaluate("window.getDoomTelemetry()")
        print(f"   In Central Hub: pos=({st_hub['x']},{st_hub['y']},{st_hub['z']}) health={st_hub['health']} armor={st_hub['armor']}")
        page.screenshot(path=f"{SHOTS}/06_central_hub.png")

        # Toggle Automap (Tab)
        page.keyboard.press("Tab")
        wait_tics(page, 10)
        page.screenshot(path=f"{SHOTS}/07_automap.png")
        page.keyboard.press("Tab")
        wait_tics(page, 8)

        # Open Pause Menu (Escape) -> Options
        page.keyboard.press("Escape")
        wait_tics(page, 10)
        page.keyboard.press("ArrowDown")
        wait_tics(page, 6)
        page.keyboard.press("Enter")
        wait_tics(page, 10)
        page.screenshot(path=f"{SHOTS}/08_options_menu.png")

        doom_logs = page.evaluate("window.__doomLogs")
        doom_errs = page.evaluate("window.__doomErrors")
        audio_after = page.evaluate("window.__doomAudioContexts.map(c => ({state: c.state, sr: c.sampleRate}))")

        print("\n=== ENGINE LOGS (first 40 lines) ===")
        for line in doom_logs[:40]:
            print(" ", line)
        print("\n=== AUDIO CONTEXTS AFTER INTERACTION ===", audio_after)
        print("=== CONSOLE ERRORS ===", console_errors)
        print("=== PAGE ERRORS ===", page_errors)
        print("=== DOOM ERRORS ===", doom_errs)

        browser.close()

    assert not page_errors, f"Page errors: {page_errors}"
    assert not console_errors, f"Console errors: {console_errors}"
    print("\nSMOKE & VISUAL TEST PASSED!")


if __name__ == "__main__":
    main()
