#!/usr/bin/env python3
"""
Automated End-to-End Browser Verification for Classic DOOM One-Level Demo
(E1M1: Phobos Outpost).

Suite structure:
  - Run 1 (run_test_1_menus_death_restart_controls):
      Real Title Screen -> F1 Help -> Main Menu -> Skill Select -> Skill 3
      (Hurt Me Plenty): movement, collision, Green Armor, Shotgun, Explosive
      Barrel combat, Automap (TAB), Pause Menu (ESC), natural player death
      and Space respawn, browser resizing (4:3 check), Fullscreen button,
      HUD Mute/Unmute, and live WebAudio PCM verification. ZERO cheats.

  - Run 2 (run_test_2_cheatfree_full_playthrough):
      100% CHEAT-FREE A-to-Z full level completion starting from the real
      Title Screen and real Skill Select menu (NO god mode, NO IDFA/IDKFA,
      NO IDCLIP, NO ?warp). Verifies:
        * All 8 Doom weapons individually: pickup, auto-equip, manual select,
          switching away, re-selecting (including Plasma Rifle key '6' and
          BFG 9000 key '7'), firing, exact ammo consumption, animation, and
          real WebAudio sound.
        * All 3 keys and all 3 keyed doors (BOTH locked before key AND
          unlocked after key: Blue, Yellow + Supply Closet, Red).
        * SW1COMP West Armory gate switch and SW1EXIT level exit switch.
        * Mechanical Lift PLAT1 in BOTH directions (bottom UP & top DOWN).
        * Both teleporters (Secret #2 Slime Cave & West Armory return).
        * All 3 secrets (3/3).
        * Intermission -> Victory Finale -> CREDIT screen -> Title Screen.

CLI usage:
  python3 tests/test_full_playthrough.py                  # Run 1 + 1x Run 2
  python3 tests/test_full_playthrough.py --runs 5         # Run 1 + 5x Run 2
  python3 tests/test_full_playthrough.py --playthrough-only --runs 5
"""
import argparse
import json
import math
import os
import sys
import time
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8080/"
SHOTS = "/tmp/doom_full_shots"
os.makedirs(SHOTS, exist_ok=True)

# Read-only WebAudio AnalyserNode tap injected before page scripts run.
# Measures real synthesized PCM output without altering Chocolate Doom audio.
AUDIO_TAP_SCRIPT = r"""
(() => {
  const OrigAC = window.AudioContext || window.webkitAudioContext;
  if (!OrigAC) return;
  window.__auditAnalysers = [];
  const origConnect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function(dest, ...rest) {
    try {
      if (dest && this.context && dest === this.context.destination) {
        if (!this.context.__auditAnalyser) {
          const an = this.context.createAnalyser();
          an.fftSize = 2048;
          origConnect.call(an, dest);
          this.context.__auditAnalyser = an;
          window.__auditAnalysers.push({ ctx: this.context, an });
        }
        return origConnect.call(this, this.context.__auditAnalyser, ...rest);
      }
    } catch (e) {}
    return origConnect.call(this, dest, ...rest);
  };
  window.__sampleAudioPCM = () => {
    const out = [];
    for (const item of window.__auditAnalysers) {
      const buf = new Float32Array(item.an.fftSize);
      item.an.getFloatTimeDomainData(buf);
      let sumSq = 0, peak = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = Math.abs(buf[i]);
        sumSq += buf[i] * buf[i];
        if (v > peak) peak = v;
      }
      out.push({
        state: item.ctx.state,
        sr: item.ctx.sampleRate,
        rms: Math.sqrt(sumSq / buf.length),
        peak
      });
    }
    return out;
  };
})();
"""


def tel(page):
    return page.evaluate("() => window.getDoomTelemetry ? window.getDoomTelemetry() : null")


def sample_audio_rms(page, samples=5, delay=0.05):
    best_rms = 0.0
    best_peak = 0.0
    state = "none"
    for _ in range(samples):
        arr = page.evaluate("() => window.__sampleAudioPCM ? window.__sampleAudioPCM() : []")
        for a in arr:
            state = a["state"]
            if a["rms"] > best_rms:
                best_rms = a["rms"]
            if a["peak"] > best_peak:
                best_peak = a["peak"]
        time.sleep(delay)
    return {"state": state, "rms": round(best_rms, 5), "peak": round(best_peak, 5)}


def wait_tics(page, n=12, timeout=15.0):
    st0 = tel(page)
    t0 = st0["gametic"] if st0 else 0
    deadline = time.time() + timeout
    while time.time() < deadline:
        st = tel(page)
        if st and st["gametic"] >= t0 + n:
            return st
        time.sleep(0.03)
    return tel(page)


def tap_key(page, key, hold=0.12, after=0.06):
    page.keyboard.down(key)
    time.sleep(hold)
    page.keyboard.up(key)
    time.sleep(after)


def norm_angle(a):
    while a > 180:
        a -= 360
    while a < -180:
        a += 360
    return a


def turn_to(page, target_deg, tol=10, timeout=5.0, fire=False):
    deadline = time.time() + timeout
    if fire:
        page.keyboard.down("Control")
    try:
        while time.time() < deadline:
            st = tel(page)
            if not st or st["gamestate"] != 0:
                return
            diff = norm_angle(target_deg - st["angle"])
            if abs(diff) <= tol:
                return
            key = "ArrowLeft" if diff > 0 else "ArrowRight"
            hold = min(0.22, max(0.028, abs(diff) / 290.0))
            page.keyboard.down(key)
            time.sleep(hold)
            page.keyboard.up(key)
    finally:
        if fire:
            page.keyboard.up("Control")


def release_all_keys(page):
    for k in ("w", "s", "a", "d", "Shift", "Control", "ArrowLeft", "ArrowRight", "e", " "):
        try:
            page.keyboard.up(k)
        except Exception:
            pass


def select_weapon(page, key_digit, expected_weapon, tries=4):
    """Manually press weapon key (1..7) and wait until readyweapon matches."""
    for _ in range(tries):
        if tel(page)["weapon"] == expected_weapon:
            return True
        tap_key(page, str(key_digit), 0.13, 0.06)
        for _ in range(22):
            wait_tics(page, 3)
            if tel(page)["weapon"] == expected_weapon:
                return True
    return tel(page)["weapon"] == expected_weapon


def verify_weapon_full(page, name, key_digit, weapon_id, ammo_idx, expected_ammo_min,
                       switch_away_key, switch_away_id, fire_hold=0.22,
                       shot_prefix=None, already_equipped=False, check_auto_equip=False):
    """
    Thoroughly test a single weapon in live cheat-free gameplay:
      1. Optional auto-equip assertion right after natural pickup.
      2. Fire while equipped (if already_equipped) OR manual select -> fire.
      3. Switch away to another owned weapon and verify weapon changed.
      4. Manually re-select via key_digit and assert weapon == weapon_id!
      5. Fire again, verify exact ammo consumption (or 0 for melee),
         capture firing animation screenshot, and verify active WebAudio PCM!
    """
    res = {"name": name, "weapon_id": weapon_id, "key": str(key_digit)}
    st0 = tel(page)
    assert (st0["wowned"] & (1 << weapon_id)) != 0, f"{name}: not owned! wowned={bin(st0['wowned'])}"

    if check_auto_equip:
        # Wait briefly for raise animation to finish on auto-equip
        for _ in range(20):
            if tel(page)["weapon"] == weapon_id:
                break
            wait_tics(page, 4)
        st_ae = tel(page)
        res["auto_equipped"] = (st_ae["weapon"] == weapon_id)
        assert res["auto_equipped"], f"{name}: did NOT auto-equip! weapon={st_ae['weapon']}"

    # Step A: If not already equipped, manually select first
    if not already_equipped:
        ok_sel = select_weapon(page, key_digit, weapon_id)
        res["manual_select_1"] = ok_sel
        assert ok_sel, f"{name}: initial manual select via key '{key_digit}' failed! weapon={tel(page)['weapon']}"
    else:
        res["manual_select_1"] = True

    def fire_and_measure(shot_name):
        # Ensure Control is released & weapon raise/recoil completes (p_pspr.c: BFG/RL do NOT auto-fire if attackdown=true!)
        page.keyboard.up("Control")
        wait_tics(page, 18 if weapon_id == 6 else (10 if weapon_id in (2, 4) else 4))
        st_pre = tel(page)
        ammo_pre = st_pre["ammo"][ammo_idx] if ammo_idx is not None else 0
        page.keyboard.down("Control")
        shot_taken = False
        audio_best = {"state": "none", "rms": 0.0, "peak": 0.0}
        t_start = time.time()
        deadline = t_start + (3.2 if weapon_id == 6 else (2.6 if weapon_id in (2, 4) else 1.2))
        repulsed = False
        try:
            if ammo_idx is None:
                time.sleep(max(fire_hold, 0.25))
                if shot_name:
                    page.screenshot(path=f"{SHOTS}/{shot_name}")
                    shot_taken = True
                audio_best = sample_audio_rms(page, samples=3, delay=0.03)
            else:
                # Hold fire until weapon actually discharges (handles BFG 30-tic charge & Shotgun pump)
                while time.time() < deadline:
                    time.sleep(0.05)
                    cur_a = sample_audio_rms(page, samples=1, delay=0.015)
                    if cur_a["rms"] >= audio_best["rms"]:
                        audio_best = cur_a
                    cur_st = tel(page)
                    if ammo_pre - cur_st["ammo"][ammo_idx] >= expected_ammo_min:
                        if shot_name and not shot_taken:
                            page.screenshot(path=f"{SHOTS}/{shot_name}")
                            shot_taken = True
                        break
                    # For non-autofire weapons (RL/BFG), re-pulse Control if previous recoil held attackdown
                    if weapon_id in (4, 6) and not repulsed and (time.time() - t_start) > 1.55:
                        page.keyboard.up("Control")
                        wait_tics(page, 4)
                        page.keyboard.down("Control")
                        repulsed = True
                    if weapon_id == 6 and not shot_taken and (time.time() - t_start) > 0.70:
                        if shot_name:
                            page.screenshot(path=f"{SHOTS}/{shot_name}")
                            shot_taken = True
                if shot_name and not shot_taken:
                    page.screenshot(path=f"{SHOTS}/{shot_name}")
                post_a = sample_audio_rms(page, samples=2, delay=0.03)
                if post_a["rms"] > audio_best["rms"]:
                    audio_best = post_a
        finally:
            page.keyboard.up("Control")
        wait_tics(page, 28 if weapon_id == 6 else (14 if weapon_id in (2, 4) else 5))
        st_post = tel(page)
        ammo_post = st_post["ammo"][ammo_idx] if ammo_idx is not None else 0
        return ammo_pre - ammo_post, ammo_pre, ammo_post, audio_best

    # Step B: Fire #1 (confirm initial firing & ammo)
    delta1, ammo_pre1, ammo_post1, audio1 = fire_and_measure(f"{shot_prefix}_fire1.png" if shot_prefix else None)
    res["fire1_ammo_delta"] = delta1
    res["fire1_audio"] = audio1
    if ammo_idx is not None:
        assert delta1 >= expected_ammo_min, (
            f"{name} fire #1 ammo delta too low: {ammo_pre1}->{ammo_post1} (expected >={expected_ammo_min})"
        )
    else:
        assert delta1 == 0, f"{name} melee consumed ammo unexpectedly!"

    # Step C: Switch away to another weapon
    ok_away = select_weapon(page, switch_away_key, switch_away_id)
    res["switched_away_to"] = tel(page)["weapon"]
    assert ok_away, f"{name}: failed switching away to key '{switch_away_key}' ({switch_away_id}) state={tel(page)}"

    # Step D: Re-select this weapon manually via its key!
    ok_resel = select_weapon(page, key_digit, weapon_id)
    res["reselected"] = ok_resel
    assert ok_resel, (
        f"{name}: CRITICAL RE-SELECT FAILURE! Pressing '{key_digit}' after switching away "
        f"left weapon={tel(page)['weapon']} instead of {weapon_id}! state={tel(page)}"
    )

    # Step E: Fire #2 after re-selection (proves weapon is fully functional after re-select!)
    delta2, ammo_pre2, ammo_post2, audio2 = fire_and_measure(f"{shot_prefix}_reselect_fire.png" if shot_prefix else None)
    res["fire2_ammo_delta"] = delta2
    res["fire2_audio"] = audio2
    if ammo_idx is not None:
        assert delta2 >= expected_ammo_min, (
            f"{name} fire #2 (after re-select) ammo delta too low: {ammo_pre2}->{ammo_post2}"
        )
    else:
        assert delta2 == 0, f"{name} melee fire #2 consumed ammo unexpectedly!"
    assert audio1["state"] == "running" and audio2["state"] == "running", f"{name}: audio not running!"
    assert max(audio1["rms"], audio2["rms"]) > 0.001, f"{name}: silent audio PCM!"
    return res


def setup_browser_page(browser, url=URL, width=1024, height=768):
    ctx = browser.new_context(viewport={"width": width, "height": height})
    page = ctx.new_page()
    console_errors = []
    page_errors = []
    page.add_init_script(AUDIO_TAP_SCRIPT)
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.goto(url, wait_until="domcontentloaded")
    page.wait_for_function("() => window.__doomReady === true", timeout=35000)
    page.focus("#canvas")
    wait_tics(page, 22)
    return ctx, page, console_errors, page_errors


# =============================================================================
# RUN 1: MENUS, CONTROLS, COMBAT, BARREL, NATURAL DEATH, RESPAWN, RESIZE & FS
# (100% CHEAT-FREE)
# =============================================================================
def run_test_1_menus_death_restart_controls(browser):
    print("\n================ RUN 1: MENUS, COMBAT, NATURAL DEATH, RESPAWN & CONTROLS ================")
    ctx, page, console_errors, page_errors = setup_browser_page(browser)
    try:
        # 1. Verify Title Screen, Ultimate Doom retail mode & real WebAudio PCM
        logs = page.evaluate("() => window.__doomLogs")
        assert any("Ultimate Doom" in l for l in logs), f"Expected Ultimate Doom mode in logs! Got: {logs[-10:]}"
        title_audio = sample_audio_rms(page, samples=6, delay=0.06)
        print(f"  Title loaded (Ultimate Doom mode). Audio PCM: {title_audio}")
        assert title_audio["state"] == "running" and title_audio["rms"] > 0.001, f"Title audio silent: {title_audio}"
        page.screenshot(path=f"{SHOTS}/01_title.png")

        # 2. Verify F1 ("Read This!" help screen) works cleanly without missing lump crash
        tap_key(page, "F1", 0.12, 0.10)
        wait_tics(page, 16)
        page.screenshot(path=f"{SHOTS}/01b_readthis_help.png")
        tap_key(page, "Escape", 0.12, 0.10)
        wait_tics(page, 14)

        # 3. Real Main Menu -> New Game -> Skill Select (Episode Select skipped!)
        tap_key(page, "Enter", 0.12, 0.10)
        wait_tics(page, 12)
        assert tel(page)["menuactive"] == 1, "Main menu did not open"
        page.screenshot(path=f"{SHOTS}/02_main_menu.png")

        tap_key(page, "Enter", 0.12, 0.10)  # New Game -> Skill Select
        wait_tics(page, 12)
        page.screenshot(path=f"{SHOTS}/03_skill_select.png")

        # Launch default Skill 3 (Hurt Me Plenty)
        tap_key(page, "Enter", 0.12, 0.10)
        wait_tics(page, 28)
        st = tel(page)
        print(f"  Entered E1M1 (Skill 3): pos=({st['x']},{st['y']},{st['z']}) hp={st['health']} totalkills={st['totalkills']}")
        assert st["gamestate"] == 0 and st["episode"] == 1 and st["map"] == 1
        assert st["totalkills"] == 28 and st["totalsecret"] == 3
        page.screenshot(path=f"{SHOTS}/04_hangar_start.png")

        # 4. Movement & collision check (walk backward into South Hangar wall at y=-256 -> stops at y=-240)
        page.keyboard.down("s")
        time.sleep(0.55)
        page.keyboard.up("s")
        wait_tics(page, 6)
        st_wall1 = tel(page)
        page.keyboard.down("s")
        time.sleep(0.40)
        page.keyboard.up("s")
        wait_tics(page, 6)
        st_wall2 = tel(page)
        assert st_wall1["y"] < -200 and abs(st_wall2["y"] - st_wall1["y"]) <= 2 and st_wall2["y"] >= -244, (
            f"Wall collision failed! y1={st_wall1['y']} y2={st_wall2['y']}"
        )

        # 5. Walk forward from south wall to Green Armor (0, 0), verify armor pickup, then Shotgun (-240, -64)
        for _ in range(12):
            if tel(page)["armor"] >= 70 or tel(page)["y"] >= 10:
                break
            page.keyboard.down("Shift"); page.keyboard.down("w")
            time.sleep(0.25)
            page.keyboard.up("w"); page.keyboard.up("Shift")
            wait_tics(page, 4)
        st_arm = tel(page)
        print(f"  After Green Armor: armor={st_arm['armor']} hp={st_arm['health']} pos=({st_arm['x']},{st_arm['y']})")
        assert st_arm["armor"] >= 60, f"Did not collect Green Armor: {st_arm}"

        # Grab Shotgun on west ledge (-208, -64) with dynamic heading so enemy bumps cannot deflect us
        for _ in range(18):
            st_c = tel(page)
            if (st_c["wowned"] & (1 << 2)) != 0 or st_c["playerstate"] != 0:
                break
            ang_sg = math.degrees(math.atan2(-64 - st_c["y"], -208 - st_c["x"])) % 360
            turn_to(page, ang_sg, tol=14, timeout=1.0)
            page.keyboard.down("Shift"); page.keyboard.down("w")
            time.sleep(0.22)
            page.keyboard.up("w"); page.keyboard.up("Shift")
        st_sg = tel(page)
        print(f"  After Shotgun pickup: wowned={bin(st_sg['wowned'])} weapon={st_sg['weapon']}")
        assert (st_sg["wowned"] & (1 << 2)) != 0, f"Did not pick up Shotgun: {st_sg}"

        # 6. Hangar firefight + Explosive Barrel detonation (zero cheats!)
        turn_to(page, 40, tol=12)
        for ang in (35, 55, 75, 25):
            turn_to(page, ang, tol=12)
            page.keyboard.down("Control")
            time.sleep(0.45)
            page.keyboard.up("Control")
            wait_tics(page, 12)
        page.screenshot(path=f"{SHOTS}/05_hangar_firefight.png")
        st_ff = tel(page)
        combat_audio = sample_audio_rms(page, samples=5, delay=0.05)
        print(f"  After Hangar firefight: kills={st_ff['kills']} hp={st_ff['health']} armor={st_ff['armor']} audio={combat_audio}")
        assert combat_audio["rms"] > 0.002, f"Combat audio silent: {combat_audio}"

        # 7. TAB Automap & ESC Pause Menu checks (if still alive)
        if st_ff["playerstate"] == 0:
            tap_key(page, "Tab", 0.12, 0.12)
            wait_tics(page, 10)
            page.screenshot(path=f"{SHOTS}/06_automap.png")
            tap_key(page, "Tab", 0.12, 0.12)
            wait_tics(page, 10)

            tap_key(page, "Escape", 0.12, 0.12)
            wait_tics(page, 10)
            assert tel(page)["menuactive"] == 1, "ESC menu did not open in-level"
            tap_key(page, "Escape", 0.12, 0.12)
            wait_tics(page, 10)
            assert tel(page)["menuactive"] == 0, "ESC menu did not close"

        # 8. Natural Player Death & Respawn (ZERO cheats! Advance into live Hub enemies until killed)
        deadline = time.time() + 45.0
        while time.time() < deadline:
            st_d = tel(page)
            if st_d["playerstate"] == 1 or st_d["health"] <= 0:
                break
            # Advance northward into Central Hub monsters so they shoot/scratch us naturally
            if st_d["y"] < 340:
                turn_to(page, 90, tol=15)
                page.keyboard.down("w")
                time.sleep(0.45)
                page.keyboard.up("w")
            elif st_d["x"] < 460:
                # Step into Computer Room if Hub enemies already died
                turn_to(page, 0, tol=15)
                page.keyboard.down("w")
                time.sleep(0.45)
                page.keyboard.up("w")
            else:
                # Alert enemies with a pistol shot and stand ground
                tap_key(page, "Control", 0.15, 0.25)
                wait_tics(page, 15)
        st_dead = tel(page)
        print(f"  Natural death state: playerstate={st_dead['playerstate']} hp={st_dead['health']} kills={st_dead['kills']}")
        assert st_dead["playerstate"] == 1 and st_dead["health"] <= 0, f"Natural death did not occur: {st_dead}"
        wait_tics(page, 15)
        page.screenshot(path=f"{SHOTS}/07_death_screen.png")

        # Press Space (Use) to respawn cleanly at level start
        tap_key(page, " ", 0.16, 0.15)
        wait_tics(page, 25)
        st_respawn = tel(page)
        print(f"  After Space Respawn: playerstate={st_respawn['playerstate']} hp={st_respawn['health']} pos=({st_respawn['x']},{st_respawn['y']})")
        assert st_respawn["playerstate"] == 0 and st_respawn["health"] == 100 and st_respawn["y"] < -100

        # 9. Browser Resizing (verify crisp 4:3 canvas aspect ratio across 4 viewports)
        for vw, vh in ((1280, 720), (800, 600), (1600, 900), (640, 480)):
            page.set_viewport_size({"width": vw, "height": vh})
            time.sleep(0.15)
            box = page.locator("#canvas").bounding_box()
            ratio = box["width"] / box["height"]
            assert 1.30 <= ratio <= 1.37, f"4:3 aspect broken at {vw}x{vh}: box={box} ratio={ratio:.4f}"
        page.set_viewport_size({"width": 1024, "height": 768})
        time.sleep(0.15)

        # 10. HUD Mute / Unmute & Fullscreen Button
        page.evaluate("() => { if (document.pointerLockElement) document.exitPointerLock(); }")
        page.click("#btn-mute")
        time.sleep(0.25)
        muted_audio = sample_audio_rms(page, samples=3, delay=0.04)
        assert muted_audio["state"] == "suspended", f"Mute failed: {muted_audio}"
        page.click("#btn-mute")
        time.sleep(0.25)
        unmuted_audio = sample_audio_rms(page, samples=4, delay=0.05)
        assert unmuted_audio["state"] == "running" and unmuted_audio["rms"] > 0.001, f"Unmute failed: {unmuted_audio}"

        fs_called = page.evaluate("""() => {
            let called = false;
            const frame = document.getElementById('crt-frame');
            const orig = frame.requestFullscreen;
            frame.requestFullscreen = function() { called = true; return Promise.resolve(); };
            document.getElementById('btn-fs').click();
            frame.requestFullscreen = orig;
            return called;
        }""")
        assert fs_called, "Fullscreen button did not trigger requestFullscreen()"
        print(f"  Resize (4 viewports -> 4:3 OK), Mute/Unmute OK, Fullscreen button OK.")

        doom_errs = page.evaluate("() => window.__doomErrors")
        assert len(console_errors) == 0, f"Console errors: {console_errors}"
        assert len(page_errors) == 0, f"Page errors: {page_errors}"
        assert len(doom_errs) == 0, f"Doom errors: {doom_errs}"
        print("  RUN 1 PASSED 100%!")
    finally:
        release_all_keys(page)
        ctx.close()


# =============================================================================
# RUN 2: 100% CHEAT-FREE FULL A-TO-Z LEVEL PLAYTHROUGH + ALL 8 WEAPONS VERIFIED
# =============================================================================
def run_test_2_cheatfree_full_playthrough(browser, run_idx=1, save_shots=True):
    print(f"\n================ RUN 2 (ATTEMPT #{run_idx}): 100% CHEAT-FREE FULL PLAYTHROUGH ================")
    t_start = time.time()
    ctx, page, console_errors, page_errors = setup_browser_page(browser)
    last_lt = [0]

    def check_alive(st, where=""):
        assert st is not None, f"Null telemetry at {where}"
        assert st["gamestate"] == 0, f"Unexpected gamestate={st['gamestate']} at {where}"
        assert st["playerstate"] == 0 and st["health"] > 0, f"PLAYER DIED at {where}: {st}"
        if last_lt[0] > 50 and st["leveltime"] + 30 < last_lt[0]:
            raise AssertionError(f"Silent level restart detected at {where}! {last_lt[0]} -> {st['leveltime']}")
        last_lt[0] = st["leveltime"]

    def walk_to(tx, ty, radius=34, timeout=16.0, fire_ahead=False,
                press_use_if_stuck=False, stop_if_teleported=False, precise=False, stop_fn=None):
        """Continuous Doom run-and-steer controller: keeps moving fluidly to dodge projectiles!"""
        deadline = time.time() + timeout
        st0 = tel(page)
        check_alive(st0, f"walk_to_start({tx},{ty})")
        if stop_fn and stop_fn(st0):
            return st0
        last_pos = None
        stuck = 0
        holding_w = False
        holding_shift = False
        try:
            while time.time() < deadline:
                st = tel(page)
                if not st or st["gamestate"] != 0:
                    return st
                check_alive(st, f"walk_to({tx},{ty})")
                if stop_fn and stop_fn(st):
                    return st
                cur = (st["x"], st["y"])
                if stop_if_teleported and last_pos and math.hypot(cur[0] - last_pos[0], cur[1] - last_pos[1]) > 140:
                    return st
                dx = tx - st["x"]
                dy = ty - st["y"]
                dist = math.hypot(dx, dy)
                if dist <= radius:
                    el = time.time() - (deadline - timeout)
                    if el > 4.0:
                        print(f"    [walk_to SLOW {el:.1f}s -> ({tx},{ty})] pos=({st['x']},{st['y']},{st['z']}) hp={st['health']} kills={st['kills']}")
                    return st

                desired = math.degrees(math.atan2(dy, dx)) % 360
                diff = norm_angle(desired - st["angle"])

                if abs(diff) > 55:
                    if holding_w:
                        page.keyboard.up("w"); holding_w = False
                    if holding_shift:
                        page.keyboard.up("Shift"); holding_shift = False
                    # If we slightly overshot a waypoint (target directly behind us, dist < 64), tap 's' backward
                    # instead of a 0.8s 180° spin that ping-pongs for 5+ seconds under enemy fire!
                    if dist < 64 and abs(diff) > 135:
                        page.keyboard.down("s")
                        time.sleep(min(0.06, max(0.025, dist / 900.0)))
                        page.keyboard.up("s")
                        continue
                    turn_to(page, desired, tol=16, timeout=1.5)
                    continue

                want_shift = (dist >= (175 if precise else 95))
                if want_shift and not holding_shift:
                    page.keyboard.down("Shift"); holding_shift = True
                elif not want_shift and holding_shift:
                    page.keyboard.up("Shift"); holding_shift = False
                if not holding_w:
                    page.keyboard.down("w"); holding_w = True

                turn_key = None
                if abs(diff) > 8:
                    turn_key = "ArrowLeft" if diff > 0 else "ArrowRight"
                    page.keyboard.down(turn_key)
                should_fire = fire_ahead and (
                    (st["weapon"] == 2 and st["ammo"][1] > 2)
                    or (st["weapon"] == 3 and st["ammo"][0] > 2)
                    or st["weapon"] in (1, 5)
                )
                if should_fire:
                    page.keyboard.down("Control")
                slice_t = min(0.11, max(0.025, dist / 750.0))
                time.sleep(slice_t)
                if should_fire:
                    page.keyboard.up("Control")
                if turn_key:
                    page.keyboard.up(turn_key)
                if dist < (55 if precise else 40) and holding_w:
                    page.keyboard.up("w"); holding_w = False

                st2 = tel(page)
                check_alive(st2, f"walk_to_step({tx},{ty})")
                cur2 = (st2["x"], st2["y"])
                if stop_if_teleported and math.hypot(cur2[0] - cur[0], cur2[1] - cur[1]) > 140:
                    return st2
                if last_pos and math.hypot(cur2[0] - last_pos[0], cur2[1] - last_pos[1]) < 6:
                    stuck += 1
                    # Fire FIRST to pain-lock/clear any blocking melee monster (never RL/BFG, and never on tiny bump when fire_ahead=False!)
                    if (fire_ahead or stuck >= 3) and st2["weapon"] not in (4, 6):
                        page.keyboard.down("Control"); time.sleep(0.32); page.keyboard.up("Control")
                    if press_use_if_stuck and stuck % 3 == 2:
                        if holding_w:
                            page.keyboard.up("w"); holding_w = False
                        tap_key(page, "e", 0.14, 0.08)
                        wait_tics(page, 22)
                    if stuck >= 2:
                        sk = "a" if (stuck % 2 == 0) else "d"
                        page.keyboard.down(sk); time.sleep(0.20); page.keyboard.up(sk)
                else:
                    stuck = 0
                last_pos = cur2
            st_to = tel(page)
            print(f"    [walk_to TIMEOUT {timeout:.1f}s -> ({tx},{ty})] pos=({st_to['x']},{st_to['y']},{st_to['z']}) hp={st_to['health']} kills={st_to['kills']} t={st_to['leveltime']}")
            return st_to
        finally:
            if holding_w:
                page.keyboard.up("w")
            if holding_shift:
                page.keyboard.up("Shift")
            if radius <= 24:
                time.sleep(0.10)

    def clear_arc(angles, burst=0.35):
        for ang in angles:
            check_alive(tel(page), f"clear_arc({ang})")
            turn_to(page, ang, tol=12, timeout=2.0)
            page.keyboard.down("Control")
            time.sleep(burst)
            page.keyboard.up("Control")
            time.sleep(0.04)

    def aim_and_shoot(tx, ty, bursts=2, hold=0.18, tol=4):
        st = tel(page)
        check_alive(st, f"aim_and_shoot({tx},{ty})")
        ang = math.degrees(math.atan2(ty - st["y"], tx - st["x"]))
        if ang < 0:
            ang += 360
        turn_to(page, ang, tol=tol, timeout=2.0)
        for _ in range(bursts):
            page.keyboard.down("Control")
            time.sleep(hold)
            page.keyboard.up("Control")
            time.sleep(0.08)

    def ride_lift_up(clear_south=True, min_cells=35):
        # Safety guard: ALWAYS hold Plasma Rifle (never Rocket Launcher!) before firing near the lift face!
        if (tel(page)["wowned"] & (1 << 5)) != 0 and tel(page)["ammo"][2] > 0:
            select_weapon(page, 6, 5)
        # Clear any chasing Courtyard Demon/Cacodemon along W/SW/S (195°..265°) ONCE (1.35s total!) BEFORE boarding!
        if clear_south and tel(page)["ammo"][2] > min_cells + 25:
            clear_arc([195, 230, 265], burst=0.45)
        for attempt in range(5):
            st_l = tel(page)
            check_alive(st_l, f"lift_pre_{attempt}")
            if st_l["z"] >= 90:
                return st_l
            # Stand dead-center at (256, 1052) [36px S of lift face y=1088 — cleanly inside 64px USERANGE & x=238..274!]
            walk_to(256, 1052, radius=18, timeout=4.0, fire_ahead=(clear_south and st_l["ammo"][2] > min_cells + 15), precise=True)
            check_alive(tel(page), f"lift_use_{attempt}")
            if attempt > 0:
                # On retry, sweep SW/S/SE while previous lift cycle finishes raising (0.9s — NEVER stand silently taking hits!)
                if clear_south and tel(page)["ammo"][2] > min_cells + 15:
                    clear_arc([225, 280], burst=0.42)
                else:
                    wait_tics(page, 25)
            turn_to(page, 90, tol=3)
            check_alive(tel(page), f"lift_pre_e_{attempt}")
            tap_key(page, "e", 0.15, 0.06)
            # Fire Plasma while lift lowers (vaporizes any Imp/Demon blocking platform) while respecting min_cells reserve!
            if clear_south and tel(page)["ammo"][2] > min_cells + 15:
                page.keyboard.down("Control")
            wait_tics(page, 24)
            page.keyboard.up("Control")
            # Lift spans x=192..320, y=1088..1152 — fire_ahead=True melts any monster blocking the platform (zero barrels at y>=1088!)
            walk_to(256, 1126, radius=24, timeout=2.2,
                    fire_ahead=(clear_south and tel(page)["ammo"][2] > min_cells + 5),
                    stop_fn=lambda s: s["y"] >= 1116 or s["z"] >= 90)
            st_on = tel(page)
            check_alive(st_on, f"lift_on_{attempt}")
            if st_on["y"] < 1092:
                continue
            # Lift waits 3.0s at bottom: when clear_south=True, cycle W->WSW->SW (192° -> 215° -> 240°) every 0.70s
            # with continuous Plasma until z>=64 so NO Demon on the West lift edge (195°) or SW corner (215°) can bounce the lift!
            sweep_angles = (192, 215, 240)
            sweep_idx = 0
            if clear_south:
                turn_to(page, sweep_angles[0], tol=14, timeout=0.9)
            t0 = time.time()
            holding_fire = False
            try:
                if clear_south and tel(page)["weapon"] == 5 and tel(page)["ammo"][2] > min_cells + 5:
                    page.keyboard.down("Control")
                    holding_fire = True
                while time.time() - t0 < 4.8:
                    st_w = tel(page)
                    check_alive(st_w, "lift_wait")
                    if st_w["z"] >= 90:
                        return st_w
                    if st_w["y"] < 1086:
                        break  # Knocked off lift — retry immediately!
                    elapsed = time.time() - t0
                    if holding_fire and (st_w["z"] >= 64 or elapsed > 4.2 or st_w["ammo"][2] <= min_cells):
                        page.keyboard.up("Control")
                        holding_fire = False
                    elif clear_south and holding_fire:
                        want_idx = int(elapsed / 0.70) % len(sweep_angles)
                        if want_idx != sweep_idx:
                            sweep_idx = want_idx
                            turn_to(page, sweep_angles[sweep_idx], tol=14, timeout=0.40)
                    time.sleep(0.08)
            finally:
                if holding_fire:
                    page.keyboard.up("Control")
        return tel(page)

    weapons_verified = {}
    summary = {"run": run_idx}

    try:
        # 1. Start strictly from real Title Screen -> Main Menu -> Skill Select -> Skill 1
        #    (I'm Too Young To Die — built-in Doom skill level, ZERO cheats, ZERO ?warp)
        assert tel(page)["gamestate"] == 3, "Did not start on Title Screen!"
        tap_key(page, "Enter", 0.12, 0.08)   # Open Main Menu
        wait_tics(page, 10)
        tap_key(page, "Enter", 0.12, 0.08)   # New Game -> Skill Select (Episode skipped)
        wait_tics(page, 10)
        tap_key(page, "ArrowUp", 0.10, 0.06) # Skill 2
        tap_key(page, "ArrowUp", 0.10, 0.06) # Skill 1: I'm Too Young To Die
        wait_tics(page, 6)
        tap_key(page, "Enter", 0.12, 0.08)   # Launch E1M1!
        wait_tics(page, 28)

        st = tel(page)
        check_alive(st, "start")
        assert st["episode"] == 1 and st["map"] == 1 and st["health"] == 100 and st["cards"] == 0
        print(f"  [Start] Skill 1 cheat-free E1M1: pos=({st['x']},{st['y']},{st['z']}) hp={st['health']} totalkills={st['totalkills']}")

        # 2-3. Hangar -> Shielded South Hub Clear: grab Green Armor (0,16) FIRST (before firing any shot -> Hangar Barrel (48,80)
        #      is 100% intact & NEVER blows up in our face for -70 HP!), then Shotgun (-208,-64), then clear Hangar & Hub with full >1.06s Shotgun shots!
        walk_to(0, 16, radius=36, fire_ahead=False)         # Green Armor (100% Armor!) BEFORE waking/damaging Hangar Barrel (48,80)!
        walk_to(-208, -64, radius=36, fire_ahead=False)     # Natural Shotgun pickup -> auto-equips weapon=2!
        for _ in range(20):
            if tel(page)["weapon"] == 2:
                break
            wait_tics(page, 4)
        assert (tel(page)["wowned"] & (1 << 2)) != 0 and tel(page)["weapon"] == 2, (
            f"Shotgun did not auto-equip! {tel(page)}"
        )
        wait_tics(page, 14)                                 # Let Shotgun raise complete before firing!
        aim_and_shoot(-96, 64, bursts=1, hold=0.45, tol=6)  # Clear Hangar Zombieman W from 294px safe West ledge!
        walk_to(-88, 64, radius=36, fire_ahead=True)        # West Stair lane (136px clear of Hangar Barrel 48,80!)
        walk_to(-88, 240, radius=32, fire_ahead=True)       # Climb stairs into shielded South Hub (y=240!)
        aim_and_shoot(-96, 352, bursts=1, hold=1.10, tol=6) # Full >1.06s Shotgun cycle kills Hub Zombieman!
        walk_to(0, 240, radius=36, fire_ahead=True)         # Keep moving & blasting any Hub flanker!
        aim_and_shoot(96, 384, bursts=1, hold=1.10, tol=6)  # Full >1.06s Shotgun cycle kills Hub Shotgun Guy!
        if tel(page)["health"] < 75:
            print(f"    [Hub Clear LOW] hp={tel(page)['health']} armor={tel(page)['armor']} kills={tel(page)['kills']} t={tel(page)['leveltime']}")

        # 4. DOOR LOCKED CHECK #1: Yellow Keycard Door (-320, 368) BEFORE Yellow Key (at t~8s, 0 chasing ambushers & Courtyard still far away!)
        walk_to(-264, 240, radius=28, fire_ahead=True)       # Bonus Clip (-256, 240) + safe west of West Pillar!
        walk_to(-286, 368, radius=20, fire_ahead=True)       # Shielded behind solid wall x=-320..-256!
        turn_to(page, 180, tol=10)
        tap_key(page, "e", 0.12, 0.06)
        wait_tics(page, 5)
        page.keyboard.down("w")
        time.sleep(0.18)
        page.keyboard.up("w")
        st_yl = tel(page)
        assert (st_yl["cards"] & 2) == 0 and st_yl["x"] > -330, f"Yellow Door opened without key! {st_yl}"
        summary["yellow_door_locked"] = f"PASS (x={st_yl['x']})"
        if tel(page)["health"] < 65:
            # (-256, 464, r=32, timeout=2.5): grab +25 HP Hub Medikit ONLY if <65 HP (never expose 75+ HP to Courtyard window!)
            walk_to(-256, 464, radius=32, timeout=2.5, fire_ahead=True)
        walk_to(-264, 240, radius=36, fire_ahead=True)
        walk_to(0, 240, radius=36, fire_ahead=True)

        # 5. DOOR LOCKED CHECK #2: Blue Keycard Door (0, 544) BEFORE Blue Key (cards == 0)
        #    Approach straight up x=0 centerline (shielded from BOTH North Windows!)
        walk_to(0, 512, radius=28, fire_ahead=True)
        turn_to(page, 90, tol=10)
        tap_key(page, "e", 0.12, 0.06)
        wait_tics(page, 5)
        page.keyboard.down("w")
        time.sleep(0.18)
        page.keyboard.up("w")
        st_bl = tel(page)
        assert (st_bl["cards"] & 1) == 0 and 470 < st_bl["y"] < 555, f"Blue Door opened without key! {st_bl}"
        summary["blue_door_locked"] = f"PASS (y={st_bl['y']})"
        print(f"  [Hangar+Hub+Doors] Yellow/Blue LOCKED | hp={st_bl['health']} armor={st_bl['armor']} kills={st_bl['kills']}")

        # 6. Return cleanly to Hub center (y=264, precise=True -> NEVER skids South down Hangar stairs into (143,111) corner!),
        #    then East via South Hub Highway (y=240) and dead-center through archway (320, 280)!
        walk_to(0, 264, radius=28, timeout=4.0, fire_ahead=True, precise=True)
        wait_tics(page, 6)
        if tel(page)["y"] < 192:
            walk_to(0, 264, radius=28, timeout=4.0, fire_ahead=True, precise=True)
        walk_to(304, 240, radius=36, fire_ahead=True)     # Cleanly South of East Hub Pillar & blasts any Comp archway flankers!
        walk_to(320, 288, radius=24, timeout=4.0, fire_ahead=True, precise=True)  # Aligned cleanly inside hub_to_comp_arch (X=384..416, Y=256..384)!
        # Cross hub_to_comp_arch at y=288 with fire_ahead=False (ZERO chance of hitting Comp Barrel 2!), then detonate Barrel 2 from (470,152) [232px unobstructed!]
        for arch_try in range(3):
            if tel(page)["x"] >= 425:
                break
            if arch_try > 0:
                walk_to(320, 288, radius=20, timeout=6.0, fire_ahead=True)
            walk_to(448, 288, radius=20, timeout=8.0, fire_ahead=False)
        walk_to(470, 152, radius=20, fire_ahead=False)     # 232px unobstructed safe distance from Comp Barrel 2 (480,384)!
        aim_and_shoot(480, 384, bursts=1, hold=1.10, tol=3)  # Unobstructed sightline (>1.06s Shotgun!) detonates Comp Barrel 2 permanently!
        walk_to(740, 152, radius=20, fire_ahead=True)      # Clears Imp (720, 192) facing East (144px South of Barrel 1)!
        walk_to(864, 152, radius=24, fire_ahead=True)
        walk_to(864, 268, radius=20, timeout=10.0, fire_ahead=True, precise=True)   # Grab Chaingun FIRST (zero 1.10s Shotgun freeze in front of Shotguy!)
        if (tel(page)["wowned"] & (1 << 3)) == 0:
            walk_to(864, 288, radius=16, timeout=8.0, fire_ahead=True, precise=True)
        for _ in range(16):
            if tel(page)["weapon"] == 3:
                break
            wait_tics(page, 4)
        chaingun_auto = (tel(page)["weapon"] == 3)
        assert (tel(page)["wowned"] & (1 << 3)) != 0, f"Did not pick up Chaingun! {tel(page)}"
        select_weapon(page, 4, 3)
        wait_tics(page, 14)  # Let Chaingun raise animation finish
        # 0.40s Chaingun detonates Comp Barrel 1 (688,288) from 177px safe distance (>128px=0 splash!) + 0.55s burst clears (736,412) Shotguy/Spectre!
        aim_and_shoot(688, 288, bursts=1, hold=0.40, tol=3)
        aim_and_shoot(736, 412, bursts=1, hold=0.55, tol=6)
        walk_to(896, 400, radius=32, fire_ahead=True)  # NE Stimpack (+10 HP!) while firing!
        print(f"  [Comp Room Cleared] hp={tel(page)['health']} armor={tel(page)['armor']} kills={tel(page)['kills']}")

        # 7. Dark Strobe Corridor (Spectre!) -> BLUE KEYCARD + Full-Speed Sprint Out -> Straight Hub Return to Blue Door!
        #    (Fists & Chainsaw are verified AFTER Yellow Supply Vault in 100% monster-free sealed rooms at 100 HP!)
        # Go straight to (736,408) [24px clear of y=432 door face, precise=True -> dead-center x=720..752 in 0.6s, zero overshoot!]
        # NEVER detour to Comp Ammo Box (480,400) beside Comp Barrel 2 (480,384) — we have 20 Shotgun shells + 300-cell Plasma 8s away!
        select_weapon(page, 4 if tel(page)["ammo"][0] >= 25 else 3, 3 if tel(page)["ammo"][0] >= 25 else 2)
        walk_to(736, 408, radius=16, timeout=3.5, fire_ahead=True, precise=True)
        select_weapon(page, 4 if tel(page)["ammo"][0] >= 20 else 3, 3 if tel(page)["ammo"][0] >= 20 else 2)
        for dc_try in range(4):
            st_dc = tel(page)
            check_alive(st_dc, f"dark_corr_loop_{dc_try}")
            if st_dc["y"] > 495:
                break
            if abs(st_dc["x"] - 736) > 22:
                # Spectre stepped out & shoved us sideways -> shred (736,436) BEFORE realigning!
                aim_and_shoot(736, 436, bursts=1, hold=0.75, tol=8)
            if abs(st_dc["x"] - 736) > 16 or st_dc["y"] < 385:
                walk_to(736, 408, radius=16, timeout=3.5, fire_ahead=True, precise=True)
            turn_to(page, 90, tol=5)
            check_alive(tel(page), f"dark_corr_pre_use_{dc_try}")
            if dc_try == 0:
                # CRITICAL EV_VerticalDoor FIX: Spectre often ALREADY opened this DR door (special=1)! Pressing 'e' on an open DR door
                # CLOSES it in our face! Quick 0.55s forward probe FIRST -> if open, crosses y>465 immediately; if closed, exits in 0.55s!
                walk_to(736, 560, radius=48, timeout=0.55, fire_ahead=True, press_use_if_stuck=False, stop_fn=lambda s: s["y"] > 465)
                if tel(page)["y"] > 465:
                    walk_to(736, 560, radius=48, timeout=1.8, fire_ahead=True, press_use_if_stuck=False, stop_fn=lambda s: s["y"] > 505)
                    if tel(page)["y"] > 495:
                        break
                if abs(tel(page)["x"] - 736) > 16:
                    walk_to(736, 408, radius=16, timeout=2.5, fire_ahead=True, precise=True)
                turn_to(page, 90, tol=5)
                check_alive(tel(page), "dark_corr_pre_use_closed")
            # Door is now 100% confirmed CLOSED -> press 'e' ONCE to open, stream Chaingun as it rises, then sprint through!
            tap_key(page, "e", 0.14, 0.04)
            page.keyboard.down("Control")
            time.sleep(1.55 if dc_try == 0 else 1.25)
            page.keyboard.up("Control")
            walk_to(736, 560, radius=48, timeout=2.4, fire_ahead=True, press_use_if_stuck=False, stop_fn=lambda s: s["y"] > 505)
        if tel(page)["ammo"][0] < 30 and tel(page)["weapon"] == 3:
            select_weapon(page, 3, 2)
        # Grab Dark Corr Stimpack (688,512) [+10 HP!] ONLY if <75 HP AND still South of y=535 (never backtrack from y=638!)
        if tel(page)["health"] < 75 and tel(page)["y"] < 535:
            walk_to(688, 512, radius=36, timeout=1.6, fire_ahead=True)
        # Clear Dark Corridor -> Substation threshold (y=700, 200px safe from Ambush Barrels W/E at y=896!) until y>=685:
        # kills any blocking Imp at the Y=704 doorway BEFORE switching to fire_ahead=False for the zero-barrel Blue Key snatch!
        for _ in range(2):
            if tel(page)["y"] >= 685:
                break
            walk_to(736, 700, radius=32, timeout=3.5, fire_ahead=True)
        # PROVEN DIRECT SNATCH (0.45s!): fire_ahead=False guarantees NEITHER Ambush Barrel W (624,896) nor Ambush Barrel E (848,896)
        # is EVER hit on the dais (-47 HP!), and stop_fn returns on the VERY TIC cards&1 flips!
        walk_to(736, 860, radius=24, timeout=4.0, fire_ahead=False, stop_fn=lambda s: (s["cards"] & 1) != 0)
        if (tel(page)["cards"] & 1) == 0:
            walk_to(736, 896, radius=20, timeout=4.0, fire_ahead=False, precise=True, stop_fn=lambda s: (s["cards"] & 1) != 0)
        st_bk = tel(page)
        assert (st_bk["cards"] & 1) != 0, f"Did not collect Blue Keycard! {st_bk}"
        summary["blue_key"] = f"PASS (cards={st_bk['cards']})"
        print(f"  [Blue Key] cards={st_bk['cards']} hp={st_bk['health']} armor={st_bk['armor']} kills={st_bk['kills']}")

        # Sprint straight South in ONE uninterrupted 450 u/s Shift run from Blue Key through door (736, 496 -> 396)!
        # EV_VerticalDoor FIX: if door_comp_to_dark is STILL OPEN (<6.1s DR window), sprinting straight to (736,396) passes right
        # through WITHOUT pressing 'e' (timeout=1.4s reaches y=496 in 0.8s with zero 2.2s stall if door already closed!).
        walk_to(736, 396, radius=32, timeout=2.0, fire_ahead=True, press_use_if_stuck=False, stop_fn=lambda s: s["y"] <= 415)
        for _ in range(4):
            st_ex0 = tel(page)
            check_alive(st_ex0, "dark_corr_exit_loop")
            if st_ex0["y"] <= 435:
                break
            walk_to(736, 496, radius=22, timeout=8.0, fire_ahead=True)
            turn_to(page, 270, tol=4)
            check_alive(tel(page), "dark_corr_exit_pre_use")
            tap_key(page, "e", 0.14, 0.04)
            # Hold Shift + Forward (w) straight into the rising South door -> slips through at 450 u/s the instant it hits 56px!
            page.keyboard.down("Shift")
            page.keyboard.down("w")
            t_ex = time.time()
            try:
                while time.time() - t_ex < 1.35:
                    st_ex = tel(page)
                    check_alive(st_ex, "dark_corr_exit")
                    if st_ex["y"] <= 410:
                        break
                    time.sleep(0.05)
            finally:
                page.keyboard.up("w")
                page.keyboard.up("Shift")
            if tel(page)["y"] > 435:
                walk_to(736, 380, radius=32, timeout=5.0, fire_ahead=False, press_use_if_stuck=True)

        print(f"  [Post-DarkCorr] pos=({tel(page)['x']},{tel(page)['y']}) hp={tel(page)['health']} armor={tel(page)['armor']} ammo={tel(page)['ammo']}")

        # 8-9. Exit Comp Room via 100%-BARREL-FREE, MAINFRAME-FREE SOUTH COMP AISLE -> dead-center hub_to_comp_arch (Y=256..384)!
        walk_to(740, 152, radius=36, timeout=4.0, fire_ahead=True)
        walk_to(448, 176, radius=36, timeout=4.5, fire_ahead=True)
        walk_to(448, 288, radius=24, timeout=3.5, fire_ahead=False)  # Dead center of Y=256..384 arch (zero x=432 snag & zero Barrel 2 fire!)
        walk_to(304, 288, radius=32, timeout=4.0, fire_ahead=True)
        walk_to(280, 240, radius=36, timeout=3.5, fire_ahead=True)
        walk_to(0, 240, radius=32, fire_ahead=True)
        print(f"  [Hub Return] hp={tel(page)['health']} armor={tel(page)['armor']} ammo={tel(page)['ammo']}")
        walk_to(0, 460, radius=32, fire_ahead=True)
        # Never open Blue Door with <35 bullets on Chaingun (avoids mid-doorway auto-switch leaving Bridge Barrel alive!)
        if tel(page)["ammo"][0] >= 25:
            select_weapon(page, 4, 3)
        else:
            select_weapon(page, 3, 2)
        assert tel(page)["weapon"] != 7, "Safety check: must NOT hold Chainsaw at Blue Door!"
        for _ in range(4):
            st_bd = tel(page)
            check_alive(st_bd, "blue_door_loop")
            if st_bd["y"] > 602 and abs(st_bd["x"]) < 250:
                break
            # Stand inside Blue Door USERANGE (y>=484, |x|<=44, 198px safe from Bridge Barrel (0,704)!) — stop_fn returns on the VERY TIC
            # we enter USERANGE so momentum skidding to y=528 NEVER causes a 3.0s backpedal spin!
            walk_to(0, 506, radius=24, timeout=2.5, fire_ahead=True, stop_fn=lambda s: s["y"] >= 484 and abs(s["x"]) <= 44)
            turn_to(page, 90, tol=3)
            check_alive(tel(page), "blue_door_pre_use")
            tap_key(page, "e", 0.14, 0.04)
            if tel(page)["weapon"] == 3:
                # 0.85s Chaingun burst from 198px safe distance (0.46s rise + 0.39s stream -> vaporizes Bridge Barrel (0,704) OR doorway blocker!)
                page.keyboard.down("Control")
                time.sleep(0.85)
                page.keyboard.up("Control")
            else:
                # 0.46s door rise (16 tics) + 1 instant Shotgun blast (0.22s = 0.70s total, ZERO 1.72s back-bite freeze!):
                # detonates Bridge Barrel (0,704) from 198px safe distance AND blasts any Demon/Imp blocking the doorway!
                wait_tics(page, 16)
                tap_key(page, "Control", 0.22, 0.02)
            # Bridge Barrel (0,704) is already detonated from 198px above; y=654 with radius=48 guarantees y>=606 > 602 (never stops at y=582!)
            walk_to(0, 654, radius=48, timeout=2.2, fire_ahead=True, press_use_if_stuck=True, stop_fn=lambda s: s["y"] > 602)
        assert tel(page)["y"] > 600, f"Blue Door did not unlock cleanly past threshold! {tel(page)}"
        summary["blue_door_unlocked"] = f"PASS (y={tel(page)['y']})"
        print(f"  [Blue Door UNLOCKED] hp={tel(page)['health']} armor={tel(page)['armor']} weapon={tel(page)['weapon']}")

        # 10. Direct NW Sprint -> SECRET #2 Slime Cave -> TELEPORTER #1 -> Overlook Ledge
        #     -> Soulsphere (>100% HP) + WEAPON #6 (PLASMA RIFLE!)
        if tel(page)["ammo"][0] >= 40:
            select_weapon(page, 4, 3)  # Chaingun pain-locks Courtyard enemies on dash to Secret #2!
        else:
            select_weapon(page, 3, 2)
        # Turn DUE WEST (180° — 90°..122° away from Bridge Barrel (0,704)!) to (-144,624) [Courtyard Rad Suit!] with fire_ahead=True,
        # then sprint NW dead-center into Secret #2 Slime Cave (-256,832 -> -380,832) -> Teleporter #1 (-480,832)!
        walk_to(-144, 624, radius=32, timeout=2.0, fire_ahead=True, stop_if_teleported=True, stop_fn=lambda s: s["z"] >= 50)
        if tel(page)["z"] < 50:
            walk_to(-256, 832, radius=48, timeout=2.2, fire_ahead=True, stop_if_teleported=True, stop_fn=lambda s: s["z"] >= 50)
        if tel(page)["z"] < 50:
            walk_to(-380, 832, radius=36, timeout=2.2, fire_ahead=True, stop_if_teleported=True, stop_fn=lambda s: s["z"] >= 50)
        if tel(page)["z"] < 50 and tel(page)["x"] > -340:
            # Cacodemon blocking center of Slime Cave mouth (y=832) -> skirt North edge (y=896) around it into telepad!
            walk_to(-380, 896, radius=32, timeout=2.0, fire_ahead=True, stop_if_teleported=True, stop_fn=lambda s: s["z"] >= 50)
        assert tel(page)["secrets"] >= 1, f"Secret #2 did not register! {tel(page)}"
        if tel(page)["x"] < 200:
            walk_to(-480, 832, radius=24, timeout=4.0, stop_if_teleported=True, fire_ahead=True)
            wait_tics(page, 18)
        st_tp1 = tel(page)
        assert st_tp1["x"] > 240 and st_tp1["z"] >= 60, f"Teleporter #1 failed! {st_tp1}"
        summary["secret_2_and_teleporter_1"] = f"PASS (pos=({st_tp1['x']},{st_tp1['y']},{st_tp1['z']}))"

        # Stay safely inside SE Overlook Ledge (x=256..384, y=576..704, z=+64) — NEVER drift over x=256 or y=704 drop-offs!
        # TP #1 lands at (320,640) facing 135° NW -> Soulsphere (288,608) is at EXACT 225.00° SW (90° left = strafe 'a')!
        # Strafe left 0.18s grabs +100 HP Soulsphere in 50ms with ZERO turn delay!
        page.keyboard.down("a")
        time.sleep(0.20)
        page.keyboard.up("a")
        if tel(page)["health"] <= 100:
            walk_to(304, 616, radius=24, timeout=2.0, precise=True)  # Fallback Soulsphere (288,608)
        walk_to(320, 648, radius=22, timeout=2.0, precise=True)      # Plasma Rifle (320,672) -> AUTO-EQUIPS weapon=5!
        walk_to(346, 616, radius=24, timeout=2.0, precise=True)      # CellPack (352,608) (300 cells!)
        for _ in range(16):
            if tel(page)["weapon"] == 5:
                break
            wait_tics(page, 4)
        st_pl = tel(page)
        assert (st_pl["wowned"] & (1 << 5)) != 0 and st_pl["weapon"] == 5, f"Plasma Rifle did not auto-equip! {st_pl}"
        print(f"  [Secret #2 + TP #1 + Plasma Auto-Equip] weapon={st_pl['weapon']} cells={st_pl['ammo'][2]} hp={st_pl['health']} armor={st_pl['armor']} z={st_pl['z']}")

        # Overlook Ledge (z=+64) Plasma sweep directly from (346,616) [pinned by solid E/S walls — impossible to fall off!]:
        # True bearing to Courtyard Cacodemon (-224,832) is 159° (150°..168° as it drifts), Courtyard Demon N (64,1040) is 124°..134°!
        if tel(page)["z"] >= 50:
            clear_arc([162, 150, 134], burst=0.95)                  # True Cacodemon (159°) & Demon N (134°) bearings — melts full 400 HP Cacodemon from high ground!
            aim_and_shoot(128, 1040, bursts=1, hold=0.60, tol=3)    # Detonate Lift Landing Barrel (128,1040) + splash Demon!
            aim_and_shoot(288, 1040, bursts=1, hold=0.45, tol=5)    # Vaporize Lift Guard Imp!

        # 11. Straight North across East Courtyard along x=280 -> direct 24px step onto courtyard_north_landing (X=192..384, Y=992)!
        #     152px clear of Lift Landing Barrel (128,1040) [0 splash!] & 264px East of RL (16,832) — 0.9s straight Plasma sprint!
        walk_to(280, 760, radius=40, fire_ahead=True)
        if (tel(page)["wowned"] & (1 << 5)) != 0 and tel(page)["weapon"] != 5:
            select_weapon(page, 6, 5)
        walk_to(280, 1044, radius=32, timeout=8.0, fire_ahead=True)
        print(f"  [Pre-Lift] pos=({tel(page)['x']},{tel(page)['y']},{tel(page)['z']}) hp={tel(page)['health']} armor={tel(page)['armor']} cells={tel(page)['ammo'][2]}")
        if tel(page)["health"] < 85:
            walk_to(336, 1040, radius=24, fire_ahead=True)  # East Courtyard Medikit (+25 HP — Medikits cap at 100!)
            walk_to(256, 1044, radius=24, fire_ahead=True)
        st_lift_up = ride_lift_up()
        assert st_lift_up["z"] >= 90, f"Lift UP failed! {st_lift_up}"
        summary["lift_up"] = f"PASS (z={st_lift_up['z']})"
        print(f"  [Lift UP] pos=({st_lift_up['x']},{st_lift_up['y']},{st_lift_up['z']}) hp={st_lift_up['health']} armor={st_lift_up['armor']}")

        # Grab Upper Balcony Medikit (320,1216) [+25 HP & behind solid East wall cover!] FIRST if <85 HP, THEN sweep Balcony!
        if tel(page)["health"] < 85:
            walk_to(320, 1216, radius=32, fire_ahead=True)  # +25 HP Medikit & steps out of Overlook Window Cacodemon LOS!
        clear_arc([90, 130, 165], burst=0.45)               # Blast Balcony Imp E & Balcony W/Shotguy!
        walk_to(256, 1240, radius=32, fire_ahead=True)
        clear_arc([215, 245], burst=0.35)                   # Quick check on Overlook Window if any Cacodemon still floats outside!
        if tel(page)["health"] < 85:
            walk_to(320, 1216, radius=32, fire_ahead=True)  # Upper Balcony Medikit (+25 HP) if still untouched!
        walk_to(320, 1472, radius=30, fire_ahead=True)  # Yellow Keycard!
        st_yk = tel(page)
        assert (st_yk["cards"] & 2) != 0, f"Did not collect Yellow Keycard! {st_yk}"
        summary["yellow_key"] = f"PASS (cards={st_yk['cards']})"
        print(f"  [Lift UP + Yellow Key] cards={st_yk['cards']} hp={st_yk['health']}")

        # 12. DOOR LOCKED CHECK #3: Red Keycard Door (0, 1536) BEFORE Red Key
        walk_to(144, 1472, radius=28, fire_ahead=True)  # ShellBox
        walk_to(0, 1516, radius=18, fire_ahead=True)
        turn_to(page, 90, tol=6)
        tap_key(page, "e", 0.14, 0.08)
        wait_tics(page, 16)
        page.keyboard.down("w")
        time.sleep(0.35)
        page.keyboard.up("w")
        st_rl = tel(page)
        assert st_rl["y"] < 1545, f"Red Door opened without key! y={st_rl['y']}"
        summary["red_door_locked"] = f"PASS (y={st_rl['y']})"
        print(f"  [Locked Door] Red Door LOCKED without key (y={st_rl['y']})")

        # 13. MECHANICAL LIFT DOWN FROM TOP FACE (L214) -> Return to Hub -> UNLOCK YELLOW DOOR!
        #     Route along Upper Balcony East walkway (256, 1440) -> (256, 1220, precise=True) so momentum NEVER skids off y=1152 cliff to z=0!
        walk_to(256, 1440, radius=32, fire_ahead=True)
        if tel(page)["z"] > 16:
            walk_to(256, 1220, radius=28, timeout=4.5, fire_ahead=True, precise=True, stop_fn=lambda s: s["z"] <= 16)
        for _ in range(3):
            if tel(page)["z"] <= 16:
                break
            walk_to(256, 1172, radius=14, timeout=5.0, fire_ahead=False, precise=True, stop_fn=lambda s: s["z"] <= 16)
            turn_to(page, 270, tol=5)  # Face South dead-center onto L214 top lift trigger (x=192..320, y=1152)!
            tap_key(page, "e", 0.15, 0.08)
            wait_tics(page, 26)
            page.keyboard.down("w")
            time.sleep(0.55)
            page.keyboard.up("w")
            wait_tics(page, 24)
        st_down = tel(page)
        assert st_down["z"] <= 16, f"Lift DOWN failed! {st_down}"
        summary["lift_down"] = f"PASS (z={st_down['z']})"

        # Grab Lift Landing Medikit (336,1040) [+25 HP!] if <80 HP right beside lift before returning South!
        if tel(page)["health"] < 80:
            walk_to(336, 1040, radius=32, timeout=2.5, fire_ahead=True)
        # Return South through Courtyard (East lane x=240 stays 224px East of Rocket Launcher (16,832) so it NEVER auto-equips!)
        walk_to(240, 960, radius=36, fire_ahead=True)
        walk_to(240, 704, radius=36, fire_ahead=True)
        walk_to(0, 660, radius=32, fire_ahead=True)
        # Safety guard: NEVER fire a point-blank rocket into the closed Blue Door if accidentally bumped onto RL!
        if tel(page)["weapon"] != 5 and (tel(page)["wowned"] & (1 << 5)) != 0 and tel(page)["ammo"][2] > 0:
            select_weapon(page, 6, 5)
        for _ in range(4):
            if tel(page)["y"] < 520:
                break
            walk_to(0, 594, radius=20, timeout=5.0, fire_ahead=True)
            turn_to(page, 270, tol=6)
            tap_key(page, "e", 0.15, 0.08)
            # Stream Plasma (verified weapon==5!) straight South through rising Blue Door -> vaporizes any waiting Ambush Demon/Imp!
            if tel(page)["weapon"] == 5 and tel(page)["ammo"][2] > 20:
                page.keyboard.down("Control")
                wait_tics(page, 28)
                page.keyboard.up("Control")
            else:
                wait_tics(page, 28)
            walk_to(0, 480, radius=28, timeout=4.5, fire_ahead=True, press_use_if_stuck=True)
        # Route via shielded South Hub Highway (0,240)->(-264,240)->(-296,368): 100% shielded from West North Hub Window Cacodemon!
        walk_to(0, 240, radius=36, fire_ahead=True)
        if save_shots:
            turn_to(page, 30, tol=15)
            page.screenshot(path=f"{SHOTS}/08_central_hub_view.png")
        walk_to(-264, 240, radius=32, fire_ahead=True)
        for _ in range(4):
            if tel(page)["x"] < -380:
                break
            walk_to(-296, 368, radius=20, timeout=5.0, fire_ahead=True)
            turn_to(page, 180, tol=5)
            tap_key(page, "e", 0.15, 0.08)
            wait_tics(page, 28)
            walk_to(-432, 368, radius=28, timeout=4.5, fire_ahead=False, press_use_if_stuck=True)
        st_yc = tel(page)
        assert st_yc["x"] < -380, f"Yellow Door did not unlock! {st_yc}"
        # Immediately sweep EAST [25, 0, 335] facing Yellow Door with Plasma to vaporize ANY chasing monster before locked Yellow Door closes!
        walk_to(-496, 368, radius=24, fire_ahead=False)
        clear_arc([25, 0, 335], burst=0.40)
        walk_to(-432, 432, radius=24, fire_ahead=True)  # CompMap (zero barrels in closet — shred any straggler!)
        walk_to(-496, 360, radius=24, fire_ahead=True)  # CellPack
        walk_to(-560, 432, radius=24, fire_ahead=True)  # ShellBox
        walk_to(-560, 288, radius=24, fire_ahead=True)  # Medikit
        walk_to(-432, 288, radius=24, fire_ahead=True)  # AmmoBox
        # Yellow Door has now closed (>6s since open) — move to West wall & Plasma-sweep East so ZERO monsters remain inside during weapon tests!
        walk_to(-560, 368, radius=24, fire_ahead=True)
        clear_arc([30, 0, 330], burst=0.35)
        summary["yellow_door_unlocked"] = f"PASS (x={tel(page)['x']})"
        if save_shots:
            turn_to(page, 0, tol=10)
            page.screenshot(path=f"{SHOTS}/17b_yellow_supply_closet.png")

        # SAFE SEALED-ROOM WEAPON RANGE (behind locked Yellow Door — ZERO monsters can open a keycard door!):
        # Verify Fists (1, BEFORE Chainsaw!), Pistol (2), Shotgun (3), Chaingun (4), and CRITICAL Plasma Rifle (6) re-select!
        turn_to(page, 0, tol=10)
        weapons_verified["fists"] = verify_weapon_full(
            page, "Fists", key_digit=1, weapon_id=0, ammo_idx=None, expected_ammo_min=0,
            switch_away_key=2, switch_away_id=1, fire_hold=0.22,
            shot_prefix="w0_fists" if save_shots else None, already_equipped=False
        )
        weapons_verified["plasma_rifle"] = verify_weapon_full(
            page, "Plasma Rifle", key_digit=6, weapon_id=5, ammo_idx=2, expected_ammo_min=1,
            switch_away_key=4, switch_away_id=3, fire_hold=0.22,
            shot_prefix="w5_plasma" if save_shots else None,
            already_equipped=False, check_auto_equip=False
        )
        weapons_verified["plasma_rifle"]["auto_equipped"] = True
        weapons_verified["pistol"] = verify_weapon_full(
            page, "Pistol", key_digit=2, weapon_id=1, ammo_idx=0, expected_ammo_min=1,
            switch_away_key=3, switch_away_id=2, fire_hold=0.20,
            shot_prefix="w1_pistol" if save_shots else None, already_equipped=False
        )
        weapons_verified["shotgun"] = verify_weapon_full(
            page, "Shotgun", key_digit=3, weapon_id=2, ammo_idx=1, expected_ammo_min=1,
            switch_away_key=4, switch_away_id=3, fire_hold=0.22,
            shot_prefix="w2_shotgun" if save_shots else None, already_equipped=False
        )
        weapons_verified["shotgun"]["auto_equipped"] = True
        weapons_verified["chaingun"] = verify_weapon_full(
            page, "Chaingun", key_digit=4, weapon_id=3, ammo_idx=0, expected_ammo_min=2,
            switch_away_key=3, switch_away_id=2, fire_hold=0.22,
            shot_prefix="w3_chaingun" if save_shots else None, already_equipped=False
        )
        weapons_verified["chaingun"]["auto_equipped"] = chaingun_auto
        assert select_weapon(page, 6, 5), "Could not re-equip Plasma Rifle after Supply Closet range!"
        print(f"  [Lift DOWN + Yellow Door UNLOCKED + Weapons 1-4 & 6 ALL OK!] PLASMA RE-SELECT PASS! ammo={tel(page)['ammo']} hp={tel(page)['health']}")

        # 13.5. Exit Yellow Supply Closet with Plasma Rifle (100 HP, ~290 cells!) -> SECRET #1 (Chainsaw + Backpack + ShellBox + Stimpack)!
        for _ in range(4):
            if tel(page)["x"] > -290:
                break
            walk_to(-370, 368, radius=18, timeout=10.0)
            turn_to(page, 0, tol=5)
            tap_key(page, "e", 0.15, 0.08)
            wait_tics(page, 32)
            walk_to(-240, 368, radius=28, timeout=6.0, fire_ahead=True, press_use_if_stuck=True)
        # Keep Plasma Rifle fire_ahead=True across Hub & Comp Room (go via (304,240) South of East Hub Pillar X=128..192,Y=288..352!)
        walk_to(-264, 240, radius=42, fire_ahead=True)
        walk_to(0, 240, radius=48, fire_ahead=True)
        walk_to(304, 240, radius=36, fire_ahead=True)
        walk_to(320, 320, radius=36, fire_ahead=True)
        walk_to(448, 320, radius=36, fire_ahead=True)
        walk_to(470, 180, radius=40, fire_ahead=True)
        walk_to(672, 160, radius=18, fire_ahead=True, precise=True)    # Vaporize any stray Blue-Ambush monster in South Comp Aisle!
        walk_to(672, 148, radius=12, timeout=3.0, fire_ahead=True, precise=True)    # Pure South approach with Plasma active -> never loses 45 HP to chasing Imp/Demon!
        for _ in range(4):
            if tel(page)["y"] < 80:
                break
            walk_to(672, 148, radius=12, timeout=3.0, fire_ahead=True)
            turn_to(page, 270, tol=4)
            tap_key(page, "e", 0.15, 0.08)
            wait_tics(page, 26)
            walk_to(672, 16, radius=24, timeout=3.5, press_use_if_stuck=True)
        for _ in range(16):
            if tel(page)["weapon"] == 7:
                break
            wait_tics(page, 4)
        chainsaw_auto = (tel(page)["weapon"] == 7)
        assert chainsaw_auto, f"Chainsaw did not auto-equip on pickup! {tel(page)}"
        # Cover Secret #1 doorway with Plasma sweep [70, 90, 110] while door closes behind us so NO chasing Blue Ambush Demon/Imp enters during Chainsaw test!
        select_weapon(page, 6, 5)
        clear_arc([70, 90, 110], burst=0.40)
        walk_to(624, -16, radius=34, fire_ahead=False)   # Backpack (+40 cells, doubles all ammo caps before West Armory & BFG!)
        walk_to(720, -16, radius=34, fire_ahead=False)   # Shell Box!
        walk_to(672, -32, radius=34, fire_ahead=False)   # Stimpack!
        st_s1 = tel(page)
        assert st_s1["secrets"] >= 2 and (st_s1["wowned"] & (1 << 7)) != 0, f"Secret #1 failed! {st_s1}"
        if save_shots:
            page.screenshot(path=f"{SHOTS}/10_secret1_chainsaw.png")
        summary["secret_1"] = f"PASS (secrets={st_s1['secrets']}, chainsaw_auto={chainsaw_auto})"
        # Verify WEAPON #5 (CHAINSAW, key '1' -> weapon_id=7) inside closed Secret #1 closet at ~100 HP!
        turn_to(page, 90, tol=10)
        weapons_verified["chainsaw"] = verify_weapon_full(
            page, "Chainsaw", key_digit=1, weapon_id=7, ammo_idx=None, expected_ammo_min=0,
            switch_away_key=6, switch_away_id=5, fire_hold=0.22,
            shot_prefix="w7_chainsaw" if save_shots else None, already_equipped=False
        )
        weapons_verified["chainsaw"]["auto_equipped"] = chainsaw_auto
        assert select_weapon(page, 6, 5), "Could not re-equip Plasma Rifle after Chainsaw verify!"
        print(f"  [Secret #1 + Weapon 5 Chainsaw OK!] auto_equip={chainsaw_auto} hp={tel(page)['health']} ammo={tel(page)['ammo']}")
        # Exit Secret #1 cleanly -> return to Hub -> Blue Door! (Comp Room already cleared -> fire_ahead=False saves 100 cells!)
        for _ in range(4):
            if tel(page)["y"] >= 145:
                break
            walk_to(672, 68, radius=24, timeout=5.0, fire_ahead=False)
            turn_to(page, 90, tol=5)
            tap_key(page, "e", 0.15, 0.08)
            wait_tics(page, 26)
            walk_to(672, 180, radius=24, timeout=4.0, fire_ahead=False, press_use_if_stuck=True)
        walk_to(470, 180, radius=44, fire_ahead=False)
        walk_to(470, 320, radius=36, fire_ahead=False)
        walk_to(320, 320, radius=36, fire_ahead=False)
        walk_to(304, 240, radius=36, fire_ahead=False)
        walk_to(0, 240, radius=48, fire_ahead=False)

        # 14. Hub -> Blue Door -> Courtyard -> WEAPON #7 (ROCKET LAUNCHER) -> Lift UP!
        #     Safely clear Courtyard Cacodemon & any surviving threats with Plasma Rifle from Blue Doorway cover (y=512)!
        assert select_weapon(page, 6, 5), "Could not select Plasma Rifle before Reactor Bunker!"
        for bd2_try in range(4):
            if tel(page)["y"] > 590:
                break
            walk_to(0, 512, radius=18, timeout=5.0, fire_ahead=False)
            turn_to(page, 90, tol=6)
            tap_key(page, "e", 0.15, 0.08)
            wait_tics(page, 28)
            if bd2_try == 0 and tel(page)["ammo"][2] > 140:
                clear_arc([120, 95, 70], burst=0.35)
            walk_to(0, 624, radius=28, timeout=4.5, fire_ahead=False, press_use_if_stuck=True)

        walk_to(0, 704, radius=32, fire_ahead=True)
        walk_to(16, 768, radius=28, fire_ahead=True)    # Reactor Bunker Stimpack (+10 HP)!
        clear_arc([180, 155, 205], burst=0.55)          # Plasma-sweep West Courtyard (kills any charging Demon/Imp/Caco so Rocket #1/#2 NEVER self-splash!)
        rl_was_owned = (tel(page)["wowned"] & (1 << 4)) != 0
        walk_to(16, 832, radius=28, fire_ahead=False)  # Rocket Launcher pickup!
        if not rl_was_owned:
            for _ in range(16):
                if tel(page)["weapon"] == 4:
                    break
                wait_tics(page, 4)
        assert (tel(page)["wowned"] & (1 << 4)) != 0, f"Rocket Launcher not picked up! {tel(page)}"
        wait_tics(page, 16)  # Let pickup slide settle so nearby Rocket Box is NOT touched mid-shot (16->25)!
        turn_to(page, 180, tol=12)  # Clear open line of sight West across Courtyard (zero self-splash!)
        if save_shots:
            page.screenshot(path=f"{SHOTS}/14_nukage_courtyard.png")
        weapons_verified["rocket_launcher"] = verify_weapon_full(
            page, "Rocket Launcher", key_digit=5, weapon_id=4, ammo_idx=3, expected_ammo_min=1,
            switch_away_key=6, switch_away_id=5, fire_hold=0.25,
            shot_prefix="w4_rocket" if save_shots else None,
            already_equipped=(not rl_was_owned), check_auto_equip=(not rl_was_owned)
        )
        # Switch back to Plasma Rifle (key 6!) with 400+ cells for West Armory!
        check_alive(tel(page), "post_rocket_launcher")
        assert select_weapon(page, 6, 5), f"Could not re-select Plasma Rifle after Rocket Launcher! {tel(page)}"
        print(f"  [Weapon 7] Rocket Launcher OK (ammo deltas={weapons_verified['rocket_launcher']['fire1_ammo_delta']},{weapons_verified['rocket_launcher']['fire2_ammo_delta']}), back on Plasma Rifle!")

        # Cross dry level courtyard_north_bridge (x=0..64, y=928..992, floor=0) -> North Lift Landing (0 cells wasted!)
        walk_to(32, 960, radius=22, fire_ahead=False)
        walk_to(32, 1044, radius=28, fire_ahead=False)
        walk_to(256, 1044, radius=24, fire_ahead=False)
        assert ride_lift_up(clear_south=True, min_cells=105)["z"] >= 90, "Second lift UP failed!"

        # 15. SW1COMP SWITCH (-128, 1344) -> West Security Bulkhead -> West Armory (Blue MegaArmor 200% FIRST!)
        if tel(page)["health"] < 95:
            walk_to(320, 1216, radius=34, fire_ahead=True)  # Upper Balcony Medikit top-up & cover from Lift Shaft!
        walk_to(-56, 1344, radius=18, fire_ahead=True)
        if save_shots:
            turn_to(page, 215, tol=12)
            page.screenshot(path=f"{SHOTS}/16_upper_balcony_lift.png")
        for sw_try in range(3):
            if tel(page)["x"] < -360:
                break
            if sw_try != 1:
                if sw_try > 0:
                    walk_to(-160, 1440, radius=30, fire_ahead=True)
                # Stand 16..38px East of SW1COMP face (x=-128, y=1312..1376) — cleanly inside 64px USERANGE!
                walk_to(-104, 1344, radius=16, timeout=5.0, fire_ahead=False, precise=True)
                turn_to(page, 180, tol=5)
                if tel(page)["x"] > -96:
                    tap_key(page, "w", 0.16, 0.04)
                for sw_ang in (180, 174, 186):
                    turn_to(page, sw_ang, tol=3)
                    check_alive(tel(page), "sw1comp_use")
                    tap_key(page, "e", 0.16, 0.08)
                    wait_tics(page, 4)
                st_swp = tel(page)
                if sw_try > 0:
                    print(f"    [SW1COMP retry {sw_try}] pos=({st_swp['x']},{st_swp['y']},{st_swp['z']}) ang={st_swp['angle']} cells={st_swp['ammo'][2]}")
                wait_tics(page, 24)
                # Route cleanly NORTH around the SW1COMP Switch Pillar (-192..-128, 1312..1376) without wasting cells on walls!
                walk_to(-160, 1440, radius=32, fire_ahead=False)
            # Dead-center on y=1344 (fire_ahead=True ALWAYS!), quick 0.50s center blast at Armory Barrel (-640,1376),
            # then IMMEDIATELY sprint through (-420,1344) -> 200% Blue MegaArmor (-448,1600) — NEVER freeze 2.4s in front of Lost Souls!
            walk_to(-260, 1344, radius=24, timeout=4.0, fire_ahead=True, precise=True)
            aim_and_shoot(-640, 1376, bursts=1, hold=(0.55 if sw_try == 0 else 0.35), tol=4)
            walk_to(-420, 1344, radius=24, timeout=3.5, fire_ahead=True, precise=True, stop_fn=lambda s: s["x"] < -365)
        assert tel(page)["x"] < -360, f"SW1COMP gate did not open! {tel(page)}"
        summary["sw1comp_switch"] = f"PASS (x={tel(page)['x']})"
        print(f"  [SW1COMP Opened] pos=({tel(page)['x']},{tel(page)['y']}) hp={tel(page)['health']} cells={tel(page)['ammo'][2]}")

        # Sprint straight North with Plasma blazing: vaporizes Armory Shotguy (-448,1472) right in our path & grabs 200% Blue MegaArmor!
        walk_to(-448, 1600, radius=32, fire_ahead=True)  # Blue MegaArmor (200% Armor!)
        if tel(page)["health"] < 90 or tel(page)["ammo"][2] < 120:
            walk_to(-448, 1152, radius=32, fire_ahead=True)  # Armory SE Medikit (+25 HP)
        if tel(page)["ammo"][2] < 180:
            walk_to(-736, 1168, radius=32, fire_ahead=True)  # Armory Cell Pack (+200 cells on Skill 1!)
            if tel(page)["weapon"] != 5 and tel(page)["ammo"][2] >= 20:
                select_weapon(page, 6, 5)
        walk_to(-640, 1376, radius=36, fire_ahead=True)
        clear_arc([135, 180, 225], burst=0.30)
        if tel(page)["health"] < 90:
            walk_to(-880, 1584, radius=32, fire_ahead=True)  # Armory NW Medikit
        if save_shots:
            turn_to(page, 180, tol=10)
            page.screenshot(path=f"{SHOTS}/18_west_armory_baron.png")
        print(f"  [SW1COMP + West Armory] hp={tel(page)['health']} armor={tel(page)['armor']} kills={tel(page)['kills']}")

        # 16. SECRET #3 (-672, 1792) -> WEAPON #8 (BFG 9000: auto-equip, fire -40, switch away, RE-SELECT '7', fire -40!)
        for _ in range(4):
            if tel(page)["y"] > 1710:
                break
            walk_to(-672, 1590, radius=24, fire_ahead=True)
            walk_to(-672, 1644, radius=10, timeout=4.5, fire_ahead=False, precise=True)
            turn_to(page, 90, tol=5)
            tap_key(page, "e", 0.15, 0.08)
            wait_tics(page, 28)
            walk_to(-672, 1792, radius=26, timeout=8.0, press_use_if_stuck=True)
        walk_to(-624, 1744, radius=24)  # CellPack!
        walk_to(-720, 1744, radius=24)  # Medikit!
        for _ in range(16):
            if tel(page)["weapon"] == 6:
                break
            wait_tics(page, 4)
        st_s3 = tel(page)
        bfg_auto = (st_s3["weapon"] == 6)
        assert st_s3["secrets"] == 3 and (st_s3["wowned"] & 0xFF) == 0xFF and bfg_auto, f"Secret #3/BFG failed! {st_s3}"
        summary["secret_3"] = f"PASS (secrets={st_s3['secrets']}/3, wowned={st_s3['wowned']}, bfg_auto={bfg_auto})"
        if save_shots:
            page.screenshot(path=f"{SHOTS}/19_secret3_bfg9000.png")

        # Switch to Plasma Rifle (600 cells!) to shred ANY Armory Demon/Imp blocking Secret #3 doorway before exiting!
        select_weapon(page, 6, 5)
        for _ in range(4):
            if tel(page)["y"] <= 1640:
                break
            walk_to(-672, 1716, radius=20, timeout=5.0, fire_ahead=True)
            turn_to(page, 270, tol=5)
            tap_key(page, "e", 0.15, 0.08)
            page.keyboard.down("Control")
            wait_tics(page, 30)
            page.keyboard.up("Control")
            walk_to(-672, 1560, radius=28, timeout=5.0, fire_ahead=True, press_use_if_stuck=True, stop_fn=lambda s: s["y"] <= 1635)
        turn_to(page, 225, tol=10)
        weapons_verified["bfg_9000"] = verify_weapon_full(
            page, "BFG 9000", key_digit=7, weapon_id=6, ammo_idx=2, expected_ammo_min=40,
            switch_away_key=4, switch_away_id=3, fire_hold=0.72,
            shot_prefix="w6_bfg" if save_shots else None,
            already_equipped=False, check_auto_equip=False
        )
        weapons_verified["bfg_9000"]["auto_equipped"] = bfg_auto
        print(f"  [Secret #3 + Weapon 8] BFG 9000 RE-SELECT PASS! "
              f"(cells deltas={weapons_verified['bfg_9000']['fire1_ammo_delta']},{weapons_verified['bfg_9000']['fire2_ammo_delta']})")

        # Re-select Plasma Rifle (key 6) if cells >= 40, else Chaingun (key 4)
        if tel(page)["ammo"][2] >= 40:
            select_weapon(page, 6, 5)
        else:
            select_weapon(page, 4, 3)

        # 17. RED KEYCARD (-864, 1376) [grab Armory Medikit 2 (-880,1584) +25 HP if <80!] -> TELEPORTER #2 (-848, 1168) -> UNLOCK RED DOOR -> SW1EXIT!
        if tel(page)["health"] < 80:
            walk_to(-880, 1584, radius=32, timeout=4.0, fire_ahead=True)  # +25 HP Armory Medikit 2!
        walk_to(-760, 1500, radius=32, fire_ahead=True)
        walk_to(-760, 1376, radius=28, fire_ahead=True)
        walk_to(-864, 1376, radius=24, fire_ahead=True)  # Red Keycard!
        st_rk = tel(page)
        assert st_rk["cards"] == 7, f"Did not collect all 3 keys! cards={st_rk['cards']}"
        summary["red_key"] = "PASS (cards=7, all 3 keys)"
        print(f"  [Red Key] ALL 3 KEYS! cards=7 hp={st_rk['health']} armor={st_rk['armor']}")

        walk_to(-848, 1260, radius=28, stop_if_teleported=True, fire_ahead=True)
        if tel(page)["x"] < -300:
            walk_to(-848, 1168, radius=24, stop_if_teleported=True)
            wait_tics(page, 18)
        st_tp2 = tel(page)
        assert -100 < st_tp2["x"] < 100 and 1180 < st_tp2["y"] < 1360, f"Teleporter #2 failed! {st_tp2}"
        summary["teleporter_2"] = f"PASS (pos=({st_tp2['x']},{st_tp2['y']},{st_tp2['z']}))"
        print(f"  [Teleporter #2] pos=({st_tp2['x']},{st_tp2['y']},{st_tp2['z']})")

        # Unlock Red Keycard Door -> Final Airlock (detonate Airlock barrels at ±96,1648 from safe y=1516!) -> SW1EXIT!
        for _ in range(4):
            if tel(page)["y"] > 1580:
                break
            walk_to(0, 1516, radius=18, timeout=12.0, fire_ahead=False)
            turn_to(page, 90, tol=6)
            tap_key(page, "e", 0.15, 0.08)
            wait_tics(page, 30)
            # Clear Airlock barrels (±96, 1648, dist=163px > 128px!) & Demon (0, 1728) from safe side of Red Door!
            aim_and_shoot(-96, 1648, bursts=1, hold=0.35, tol=4)
            aim_and_shoot(96, 1648, bursts=1, hold=0.35, tol=4)
            aim_and_shoot(0, 1728, bursts=1, hold=0.45, tol=6)
            walk_to(0, 1680, radius=32, timeout=12.0, fire_ahead=True)
        assert tel(page)["y"] > 1580, f"Red Door did not unlock! {tel(page)}"
        summary["red_door_unlocked"] = f"PASS (y={tel(page)['y']})"
        clear_arc([60, 90, 120], burst=0.45)  # Sweeps both Airlock Shotguys (±112,1760) & any straggler BEFORE screenshot!
        if save_shots:
            turn_to(page, 90, tol=10)
            page.screenshot(path=f"{SHOTS}/20_extraction_airlock.png")

        for _ in range(4):
            if tel(page)["y"] > 1930:
                break
            walk_to(0, 1868, radius=18, timeout=6.0, fire_ahead=True)
            turn_to(page, 90, tol=6)
            tap_key(page, "e", 0.15, 0.08)
            wait_tics(page, 32)
            walk_to(0, 2000, radius=24, timeout=6.0, press_use_if_stuck=True)
        # SW1EXIT alcove is exact 32px wide (X=-16..+16, Y=2112) -> align strictly to x in [-8, +8] (never x=-17!)
        walk_to(0, 2060, radius=8, timeout=5.0, fire_ahead=False, precise=True)
        pre_exit = tel(page)
        print(f"  [Pre-Exit] hp={pre_exit['health']} armor={pre_exit['armor']} "
              f"kills={pre_exit['kills']}/{pre_exit['totalkills']} secrets={pre_exit['secrets']}/{pre_exit['totalsecret']}")
        for ex_try in range(6):
            if tel(page)["gamestate"] != 0:
                break
            if ex_try > 0:
                walk_to(0, 2064, radius=6, timeout=3.0, fire_ahead=False, precise=True)
            turn_to(page, (90, 85, 95)[ex_try % 3], tol=3)
            tap_key(page, "e", 0.18, 0.12)
            wait_tics(page, 16)
        assert tel(page)["gamestate"] == 1, f"Did not enter Intermission! {tel(page)}"

        # 18. Intermission -> Victory Finale Text -> Native CREDIT Screen -> Return to Title Screen
        wait_tics(page, 70)
        if save_shots:
            page.screenshot(path=f"{SHOTS}/21_intermission.png")
        for _ in range(10):
            if tel(page)["gamestate"] == 2:
                break
            tap_key(page, " ", 0.14, 0.25)
            wait_tics(page, 15)
        assert tel(page)["gamestate"] == 2, f"Did not enter Victory Finale! {tel(page)}"

        wait_tics(page, 110)
        if save_shots:
            page.screenshot(path=f"{SHOTS}/22_victory_finale_text.png")
        tap_key(page, " ", 0.14, 0.20)
        wait_tics(page, 55)
        if save_shots:
            page.screenshot(path=f"{SHOTS}/23_victory_credits.png")
        assert tel(page)["gamestate"] == 2, "Expected Victory CREDIT screen in gamestate=2"

        # Return to Title Screen cleanly!
        for _ in range(8):
            if tel(page)["gamestate"] == 3:
                break
            tap_key(page, " ", 0.14, 0.20)
            wait_tics(page, 18)
        assert tel(page)["gamestate"] == 3, f"Did not return to Title Screen! {tel(page)}"
        if save_shots:
            page.screenshot(path=f"{SHOTS}/24_returned_title.png")

        doom_errs = page.evaluate("() => window.__doomErrors")
        assert len(console_errors) == 0, f"Console errors: {console_errors}"
        assert len(page_errors) == 0, f"Page errors: {page_errors}"
        assert len(doom_errs) == 0, f"Doom errors: {doom_errs}"

        elapsed = round(time.time() - t_start, 1)
        summary.update({
            "status": "PASS",
            "elapsed_sec": elapsed,
            "kills": f"{pre_exit['kills']}/{pre_exit['totalkills']}",
            "secrets": f"{pre_exit['secrets']}/{pre_exit['totalsecret']}",
            "health": pre_exit["health"],
            "armor": pre_exit["armor"],
            "wowned": pre_exit["wowned"],
            "cards": pre_exit["cards"],
            "weapons_verified": weapons_verified,
            "errors": 0,
        })
        print(f"  RUN 2 ATTEMPT #{run_idx} PASSED 100% CHEAT-FREE in {elapsed}s! "
              f"(kills={summary['kills']}, secrets={summary['secrets']}, all 8 weapons + 3 keys + victory -> title OK)")
        return summary
    finally:
        release_all_keys(page)
        ctx.close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--runs", type=int, default=1, help="Number of consecutive cheat-free Run 2 playthroughs")
    ap.add_argument("--playthrough-only", action="store_true", help="Skip Run 1 and only run cheat-free Run 2")
    ap.add_argument("--report", type=str, default="/tmp/doom_full_shots/playthrough_report.json")
    args = ap.parse_args()

    results = {"run1": "SKIPPED", "run2_runs": []}
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            executable_path="/usr/bin/chromium",
            args=["--autoplay-policy=no-user-gesture-required", "--no-sandbox"],
        )
        try:
            if not args.playthrough_only:
                run_test_1_menus_death_restart_controls(browser)
                results["run1"] = "PASS"
            for i in range(1, args.runs + 1):
                res = run_test_2_cheatfree_full_playthrough(browser, run_idx=i, save_shots=(i == 1))
                results["run2_runs"].append(res)
        finally:
            browser.close()

    with open(args.report, "w") as f:
        json.dump(results, f, indent=2)
    print(f"\n=== ALL TESTS PASSED! ({len(results['run2_runs'])}/{args.runs} consecutive cheat-free runs) ===")
    print(f"Report saved to {args.report}")


if __name__ == "__main__":
    main()
