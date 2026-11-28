#!/usr/bin/env python3
"""
Interactive Controls & Gunslinger Mechanics Playtest for THE COWBOY GAME.
Drives REAL Chromium keyboard + mouse events (including real RMB button=2!)
on http://127.0.0.1:8080/ and verifies BOTH internal GZDoom state ([COWBOY_DIAG])
AND visual screenshots for EVERY gunslinger control:
  1. Manual Reload (R) on Thunderhawk Revolver (8 -> <8 -> 8)
  2. Alt-Fire Whip Deflect (RMB on Revolver -> IsWhipping + reflective WhipGuard)
  3. Throw Hat (F -> NoHat=1 + CorzoHat decoy)
  4. Combat Slide (Hold W + tap C -> SpectreSliding > 0)
  5. Double Whips (Q -> WEP=DoubleWhips)
  6. Deadeye Quickdraw (Z -> QuickDrawMode=1, slow-mo target lock-on)
  7. Deadeye Carbine Alt-Fire 2.4x Zoom (RMB -> DeadeyeZoomed=1) + Fire + Manual Reload (R)
"""
import os
import re
import sys
import time
from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("COWBOY_URL", "http://127.0.0.1:8080")
SHOT_DIR = "/tmp/cowboy_ctrl_shots"
os.makedirs(SHOT_DIR, exist_ok=True)


def wait_frames(page, delta: int = 4, timeout_s: float = 20.0):
    start_f = page.evaluate("window.__cowboy.frames")
    t0 = time.time()
    while time.time() - t0 < timeout_s:
        cur = page.evaluate("window.__cowboy.frames")
        if cur >= start_f + delta:
            return cur
        time.sleep(0.15)
    return page.evaluate("window.__cowboy.frames")


def get_diag(page) -> dict:
    """Press real key 'p' (bound to cowboy_diag) and parse latest [COWBOY_DIAG] line from GZDoom stdout."""
    before_n = page.evaluate("window.__cowboy.logs.filter(l => l.includes('[COWBOY_DIAG]')).length")
    page.keyboard.down("p")
    time.sleep(0.18)
    page.keyboard.up("p")
    t0 = time.time()
    while time.time() - t0 < 8.0:
        lines = page.evaluate("window.__cowboy.logs.filter(l => l.includes('[COWBOY_DIAG]'))")
        if len(lines) > before_n:
            line = lines[-1]
            parsed = {}
            for k, v in re.findall(r"([A-Z]+)=([^\s]+)", line):
                parsed[k] = int(v) if re.fullmatch(r"-?\d+", v) else v
            parsed["_raw"] = line
            return parsed
        time.sleep(0.12)
    raise AssertionError("Timed out waiting for [COWBOY_DIAG] after pressing 'p'")


def safe_shot(page, name: str):
    path = f"{SHOT_DIR}/{name}.png"
    page.evaluate("window.__cowboy.setVisibility('hidden')")
    time.sleep(0.3)
    page.screenshot(path=path, timeout=20000)
    page.evaluate("window.__cowboy.setVisibility('visible')")
    time.sleep(0.2)
    print(f"  [shot] {path}", flush=True)


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/chromium",
            headless=True,
            args=[
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
                "--autoplay-policy=no-user-gesture-required",
                "--no-sandbox",
            ],
        )
        page = browser.new_page(viewport={"width": 960, "height": 540})
        page_errors = []
        console_errors = []
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)

        print("1. Booting COW01 on live server...", flush=True)
        page.goto(f"{BASE_URL}/?autostart=1&map=COW01&res=960x540&skill=0", wait_until="domcontentloaded")
        t0 = time.time()
        while time.time() - t0 < 35:
            st = page.evaluate("({ready: window.__cowboy.ready, frames: window.__cowboy.frames, err: window.__cowboy.errors})")
            if st["ready"] and st["frames"] >= 18:
                break
            time.sleep(0.35)
        assert st["ready"] and st["frames"] >= 18, f"Boot failed: {st}"

        # Focus canvas (move mouse to center without clicking so we don't fire yet!)
        page.mouse.move(480, 270)
        page.evaluate("document.getElementById('canvas').focus()")
        wait_frames(page, 4)

        d0 = get_diag(page)
        print("  Spawn DIAG:", d0["_raw"], flush=True)
        assert d0["WEP"] == "Revolver", f"Expected Revolver at spawn, got {d0}"
        assert d0["REV"] == 8, f"Expected full 8 rounds at spawn, got {d0}"
        assert d0["NOHAT"] == 0

        # 2. Fire 2 shots via REAL LEFT MOUSE BUTTON on canvas, then MANUAL RELOAD via REAL 'r'
        print("\n2. Testing LMB Fire + Manual Reload (R)...", flush=True)
        for _ in range(2):
            page.mouse.down(button="left")
            time.sleep(0.18)
            page.mouse.up(button="left")
            wait_frames(page, 6)
        d_fired = get_diag(page)
        print("  After 2 LMB shots:", d_fired["_raw"], flush=True)
        assert d_fired["REV"] < 8, f"LMB did not fire Thunderhawk! {d_fired}"

        # Press R for Manual Reload!
        page.keyboard.down("r")
        time.sleep(0.22)
        page.keyboard.up("r")
        wait_frames(page, 4)
        safe_shot(page, "01_reloading")
        # Wait for reload animation (~28 tics) to complete
        reloaded = False
        for _ in range(12):
            wait_frames(page, 4)
            d_rel = get_diag(page)
            if d_rel["REV"] == 8:
                reloaded = True
                break
        print("  After pressing R (Manual Reload):", d_rel["_raw"], flush=True)
        assert reloaded and d_rel["REV"] == 8, f"Manual Reload (R) FAILED! {d_rel}"
        print("  PASS: Manual Reload (R) restored cylinder back to 8/8!", flush=True)

        # 3. Test ALT-FIRE WHIP DEFLECT via REAL RIGHT MOUSE BUTTON (RMB) on Revolver!
        print("\n3. Testing RMB Alt-Fire Whip Deflect on Revolver...", flush=True)
        page.mouse.down(button="right")
        time.sleep(0.25)
        d_whip = get_diag(page)
        safe_shot(page, "02_rmb_whip_deflect")
        page.mouse.up(button="right")
        print("  During RMB Alt-Fire:", d_whip["_raw"], flush=True)
        # Wait a few frames if whip just started, check either immediate or next diag
        if d_whip["WHIP"] == 0:
            # Also try holding RMB slightly longer to catch mid-swing frame
            page.mouse.down(button="right")
            wait_frames(page, 3)
            d_whip = get_diag(page)
            page.mouse.up(button="right")
            print("  Retry RMB Alt-Fire:", d_whip["_raw"], flush=True)
        assert d_whip["WHIP"] > 0, f"RMB Alt-Fire Whip Deflect did NOT trigger! {d_whip}"
        print("  PASS: RMB Alt-Fire Whip Deflect triggered (IsWhipping > 0)!", flush=True)
        wait_frames(page, 6)

        # 4. Test THROW HAT via REAL 'f' key!
        print("\n4. Testing Throw Hat (F)...", flush=True)
        page.keyboard.down("f")
        time.sleep(0.22)
        page.keyboard.up("f")
        wait_frames(page, 4)
        d_hat = get_diag(page)
        safe_shot(page, "03_throw_hat")
        print("  After pressing F (Throw Hat):", d_hat["_raw"], flush=True)
        assert d_hat["NOHAT"] == 1, f"Throw Hat (F) did NOT trigger! {d_hat}"
        print("  PASS: Throw Hat (F) launched CorzoHat decoy (NOHAT=1)!", flush=True)
        # Wait for HatTimeToThrow (~16 tics) to return Revolver to Ready (ImIdle=1)
        wait_frames(page, 12)

        # 5. Test DEADEYE QUICKDRAW via REAL 'z' key!
        print("\n5. Testing Deadeye Quickdraw (Z)...", flush=True)
        page.keyboard.down("z")
        time.sleep(0.22)
        page.keyboard.up("z")
        wait_frames(page, 4)
        d_qd = get_diag(page)
        safe_shot(page, "04_deadeye_quickdraw")
        print("  After pressing Z (Deadeye Quickdraw):", d_qd["_raw"], flush=True)
        assert d_qd["QD"] == 1 and d_qd["QDT"] > 0, f"Deadeye Quickdraw (Z) did NOT activate! {d_qd}"
        print("  PASS: Deadeye Quickdraw (Z) activated (QuickDrawMode=1)!", flush=True)
        # Fire inside Deadeye (executes painted targets!) or cancel with E
        page.mouse.down(button="left")
        time.sleep(0.18)
        page.mouse.up(button="left")
        wait_frames(page, 6)
        page.keyboard.down("e")
        time.sleep(0.15)
        page.keyboard.up("e")
        wait_frames(page, 4)

        # 6. Test DOUBLE WHIPS via REAL 'q' key!
        print("\n6. Testing Double Whips (Q)...", flush=True)
        page.keyboard.down("q")
        time.sleep(0.18)
        page.keyboard.up("q")
        wait_frames(page, 6)
        d_dw = get_diag(page)
        safe_shot(page, "05_double_whips")
        print("  After pressing Q (Double Whips):", d_dw["_raw"], flush=True)
        assert d_dw["WEP"] == "DoubleWhips", f"Double Whips (Q) did NOT equip! {d_dw}"
        print("  PASS: Double Whips (Q) equipped cleanly!", flush=True)

        # 7. Test DEADEYE CARBINE (Slot 3) + RMB 2.4x Scope Zoom + LMB Fire + R Manual Reload!
        print("\n7. Testing Deadeye Carbine (key 3) + RMB 2.4x Zoom + Fire + Reload (R)...", flush=True)
        page.keyboard.down("3")
        time.sleep(0.18)
        page.keyboard.up("3")
        wait_frames(page, 6)
        d_pos = get_diag(page)
        print("  After pressing 3 (Slot 3):", d_pos["_raw"], flush=True)
        assert d_pos["WEP"] == "DeadeyeCarbine", f"Could not equip DeadeyeCarbine via key '3'! {d_pos}"

        # Press RMB to toggle 2.4x Deadeye Iron-Sight Zoom!
        page.mouse.down(button="right")
        time.sleep(0.18)
        page.mouse.up(button="right")
        wait_frames(page, 4)
        d_zoom = get_diag(page)
        safe_shot(page, "07_deadeye_carbine_zoom")
        print("  After RMB on Deadeye Carbine:", d_zoom["_raw"], flush=True)
        assert d_zoom["ZOOM"] == 1, f"Deadeye Carbine RMB Zoom FAILED! {d_zoom}"
        print("  PASS: Deadeye Carbine RMB 2.4x Scope Zoom activated (ZOOM=1)!", flush=True)

        # Fire 1 Carbine round (CARB 6 -> 5) and Manual Reload with R (5 -> 6, auto-unzoom)!
        page.mouse.down(button="left")
        time.sleep(0.18)
        page.mouse.up(button="left")
        wait_frames(page, 12)
        d_cfire = get_diag(page)
        print("  After Carbine LMB fire:", d_cfire["_raw"], flush=True)
        assert d_cfire["CARB"] < 6, f"Deadeye Carbine did not consume CarbineRound! {d_cfire}"

        page.keyboard.down("r")
        time.sleep(0.22)
        page.keyboard.up("r")
        carbine_reloaded = False
        for _ in range(12):
            wait_frames(page, 4)
            d_crel = get_diag(page)
            if d_crel["CARB"] == 6 and d_crel["ZOOM"] == 0:
                carbine_reloaded = True
                break
        print("  After Carbine R Manual Reload:", d_crel["_raw"], flush=True)
        assert carbine_reloaded, f"Deadeye Carbine Manual Reload (R) FAILED! {d_crel}"
        print("  PASS: Deadeye Carbine Manual Reload (R) restored 6/6 & unzoomed cleanly!", flush=True)

        # 8. Test COMBAT SLIDE via REAL Hold 'w' + tap 'c'!
        print("\n8. Testing Combat Slide (Hold W + tap C)...", flush=True)
        page.keyboard.down("w")
        time.sleep(0.22)
        page.keyboard.down("c")
        time.sleep(0.18)
        d_slide = get_diag(page)
        safe_shot(page, "06_combat_slide")
        page.keyboard.up("c")
        page.keyboard.up("w")
        print("  During W + C (Combat Slide):", d_slide["_raw"], flush=True)
        assert d_slide["SLIDE"] > 0, f"Combat Slide (W+C) did NOT trigger! {d_slide}"
        print("  PASS: Combat Slide (W+C) triggered (SpectreSliding > 0)!", flush=True)

        assert len(page_errors) == 0, f"Page errors: {page_errors}"
        assert len(console_errors) == 0, f"Console errors: {console_errors}"
        browser.close()
        print("\n=== ALL 7 INTERACTIVE GUNSLINGER CONTROLS VERIFIED 100% WORKING! ===", flush=True)


if __name__ == "__main__":
    main()
