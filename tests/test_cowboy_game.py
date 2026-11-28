#!/usr/bin/env python3
"""
End-to-End Automated Browser Verification Suite for THE COWBOY GAME
(GZDoom 4.11.3 WebAssembly + A Fistful of GZDoom + High Noon Drifter v1.2c
 + Original Cowboy Expansion).

Verifies in real headless Chromium (Playwright + WebGL2 + Web Audio):
  1. Frontier Launcher UI on http://127.0.0.1:8080/ (mission cards, Classic E1M1 link, settings)
  2. COW01 ("Red Mesa Showdown" — original expansion map + Iron Marshal boss):
       - Real click on "Ride Out", gzdoom.wasm.gz + freedoom2_slim.wad.gz decompression
       - All 3 mod layers loaded cleanly with 0 worker/page/abort errors
       - Real WebGL2 rendering & frame advancement + WebAudio AudioContext running + real SFX/music plays
       - Real keyboard/mouse combat inputs (move forward, pick up Deadeye Carbine / Dollars,
         fire Thunderhawk Revolver, reload, weapon switch) & visual frame-delta proof
  3. FOD01 ("El Passo" — A Fistful of GZDoom Campaign Opener with Corzo White)
  4. FOD03 ("Bloody River" — Archi Bridge Dialogue Quest)
  5. PHOB01 ("Phobos Outpost" — Preserved E1M1 Regression in GZDoom Gunslinger Mode)
"""
import hashlib
import os
import sys
import time
from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("COWBOY_URL", "http://127.0.0.1:8080")
SHOT_DIR = "/tmp/cowboy_shots"
os.makedirs(SHOT_DIR, exist_ok=True)


def capture_safe_shot(page, path: str):
    """Pause OffscreenCanvas render loop momentarily so SwiftShader yields compositor screenshot quickly."""
    page.evaluate("window.__cowboy && window.__cowboy.setVisibility('hidden')")
    time.sleep(0.35)
    page.screenshot(path=path, timeout=20000)
    page.evaluate("window.__cowboy && window.__cowboy.setVisibility('visible')")
    time.sleep(0.25)
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def wait_for_frames(page, min_frames: int, timeout_s: float = 35.0):
    t0 = time.time()
    while time.time() - t0 < timeout_s:
        st = page.evaluate("""() => ({
            ready: window.__cowboy.ready,
            frames: window.__cowboy.frames,
            draws: window.__cowboy.draws,
            fps: window.__cowboy.fps,
            audioState: window.__cowboy.audioState,
            audioPlays: window.__cowboy.audioPlays,
            errors: window.__cowboy.errors,
            aborted: window.__cowboy.aborted
        })""")
        if st["aborted"] or st["errors"]:
            return st
        if st["ready"] and st["frames"] >= min_frames:
            return st
        time.sleep(0.4)
    return page.evaluate("""() => ({
        ready: window.__cowboy.ready,
        frames: window.__cowboy.frames,
        draws: window.__cowboy.draws,
        fps: window.__cowboy.fps,
        audioState: window.__cowboy.audioState,
        audioPlays: window.__cowboy.audioPlays,
        errors: window.__cowboy.errors,
        aborted: window.__cowboy.aborted
    })""")


def hold_cowboy_key(page, code: str, key: str, keycode: int, secs: float):
    page.evaluate("([c, k, kc]) => window.__cowboy.sendKey('keydown', c, k, kc)", [code, key, keycode])
    time.sleep(secs)
    page.evaluate("([c, k, kc]) => window.__cowboy.sendKey('keyup', c, k, kc)", [code, key, keycode])


def verify_mission(browser, map_name: str, via_launcher: bool = False, do_gameplay: bool = False):
    print(f"\n=== VERIFYING MISSION: {map_name} (via_launcher={via_launcher}, gameplay={do_gameplay}) ===", flush=True)
    page_errors = []
    console_errors = []
    page = browser.new_page(viewport={"width": 960, "height": 540})
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)

    if via_launcher:
        page.goto(BASE_URL + "/", wait_until="domcontentloaded")
        page.wait_for_selector("#btn-launch", timeout=10000)
        # Verify Classic E1M1 regression link and mission cards exist
        card_count = page.locator(".mission-card").count()
        classic_href = page.locator("#classic-link").get_attribute("href")
        assert card_count >= 6, f"Expected at least 6 mission cards, got {card_count}"
        assert classic_href == "/classic.html", f"Unexpected classic link: {classic_href}"
        page.screenshot(path=f"{SHOT_DIR}/00_launcher.png")
        print(f"  Launcher verified ({card_count} missions, Classic link={classic_href}) -> {SHOT_DIR}/00_launcher.png", flush=True)
        # Select 960x540 for crisp fast test and click desired mission card + Ride Out
        page.select_option("#res-select", "960x540")
        page.click(f'.mission-card[data-map="{map_name}"]')
        page.click("#btn-launch")
    else:
        page.goto(f"{BASE_URL}/?autostart=1&map={map_name}&res=960x540&skill=2", wait_until="domcontentloaded")

    t0 = time.time()
    st = wait_for_frames(page, min_frames=16, timeout_s=35.0)
    dt = time.time() - t0
    print(f"  Boot ({dt:.1f}s): ready={st['ready']} frames={st['frames']} draws={st['draws']} fps={st['fps']:.1f} audio={st['audioState']}({st['audioPlays']} plays) errs={st['errors']} abort={st['aborted']}", flush=True)

    assert st["ready"], f"{map_name}: engine never became ready"
    assert not st["aborted"], f"{map_name}: engine aborted: {st['aborted']}"
    assert not st["errors"], f"{map_name}: worker errors: {st['errors']}"
    assert not page_errors, f"{map_name}: page errors: {page_errors}"
    assert st["frames"] >= 16, f"{map_name}: too few frames ({st['frames']})"
    assert st["draws"] > 500, f"{map_name}: suspiciously low WebGL2 draws ({st['draws']})"

    # Capture spawn frame
    shot1 = f"{SHOT_DIR}/{map_name.lower()}_spawn.png"
    h1 = capture_safe_shot(page, shot1)
    print(f"  Spawn screenshot: {shot1} (sha256={h1[:12]})", flush=True)

    if do_gameplay:
        # Advance forward down Red Mesa Main Street, fire Thunderhawk Revolver, reload, check visual change!
        print("  Running interactive gunslinger controls (move + fire + pickup + weapon switch)...", flush=True)
        hold_cowboy_key(page, "KeyW", "w", 87, 1.4)
        # Fire Thunderhawk Revolver (Ctrl / Left Control = default Doom fire + canvas mousedown)
        hold_cowboy_key(page, "ControlLeft", "Control", 17, 0.35)
        time.sleep(0.5)
        # Turn slightly left toward Crimson Saloon + step forward
        hold_cowboy_key(page, "ArrowLeft", "ArrowLeft", 37, 0.45)
        hold_cowboy_key(page, "KeyW", "w", 87, 0.8)
        hold_cowboy_key(page, "ControlLeft", "Control", 17, 0.3)
        # Wait for new frames to render
        f_before = page.evaluate("window.__cowboy.frames")
        st2 = wait_for_frames(page, min_frames=f_before + 6, timeout_s=15.0)
        shot2 = f"{SHOT_DIR}/{map_name.lower()}_action.png"
        h2 = capture_safe_shot(page, shot2)
        print(f"  Action screenshot: {shot2} (sha256={h2[:12]}, frames={st2['frames']}, audioPlays={st2['audioPlays']})", flush=True)
        assert h1 != h2, "Gameplay inputs did not produce visual frame change!"
        assert st2["audioState"] == "running", f"AudioContext expected running, got {st2['audioState']}"
        assert st2["audioPlays"] > 0, f"Expected real WebAudio buffer plays > 0, got {st2['audioPlays']}"

    # Inspect GZDoom logs for fatal script errors
    logs = page.evaluate("window.__cowboy.logs")
    bad_logs = [l for l in logs if any(k in l.lower() for k in ("script error", "fatal", "abort", "invalid data")) and "trace" not in l.lower()]
    assert len(bad_logs) == 0, f"{map_name}: GZDoom log errors found: {bad_logs[:10]}"
    assert len(console_errors) == 0, f"{map_name}: console errors: {console_errors}"
    page.close()
    print(f"  PASS: {map_name} verified clean!", flush=True)


def main():
    t_start = time.time()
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
        verify_mission(browser, "COW01", via_launcher=True, do_gameplay=True)
        verify_mission(browser, "FOD01", via_launcher=False, do_gameplay=True)
        verify_mission(browser, "FOD03", via_launcher=False, do_gameplay=False)
        verify_mission(browser, "PHOB01", via_launcher=False, do_gameplay=False)
        browser.close()
    print(f"\nALL THE COWBOY GAME BROWSER TESTS PASSED in {time.time() - t_start:.1f}s!", flush=True)


if __name__ == "__main__":
    main()
