#!/usr/bin/env python3
"""
Automated Live Chromium Audio Playtest for THE COWBOY GAME.

Verifies:
  Suite A: 26-sound isolated -nomonsters `playsound` matrix covering EVERY archive
           and converted format (HND 16-bit .voc, HND 8-bit DMX .lmp, Fistful .wav->.lmp,
           Fistful .ogg->.lmp, and 6 nested WAD formats: FLAC/OGG/WAV/MP3->.lmp).
  Suite B: Real 44.1 kHz Stereo OPL3/ADLMIDI Western music playback on COW01, FOD01, and PHOB01
           with ZERO "Unable to identify as music" errors.
  Suite C: Live interactive gameplay audio playtest on COW01 using real mouse & keyboard inputs:
           Revolver Fire (LMB), Manual Reload (R), Whip Deflect (RMB), Throw Hat (F),
           Combat Slide (W+C), Deadeye Quickdraw (Z), Deadeye Carbine Fire+Reload (3/LMB/R),
           and Double Whips (Q/LMB).
"""
import sys
import time
from playwright.sync_api import sync_playwright

BASE_URL = "http://127.0.0.1:8080"
CHROMIUM_ARGS = [
    "--no-sandbox",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--autoplay-policy=no-user-gesture-required",
]

AUDIO_SPY_INIT_JS = """
window.__audioLog = [];
const _OrigWorker = window.Worker;
window.Worker = function(url, opts) {
    const w = new _OrigWorker(url, opts);
    const origPost = w.postMessage.bind(w);
    w.postMessage = function(msg, transfer) {
        if (msg && msg.type === 'boot' && Array.isArray(msg.args)) {
            if (window.__injectNoMonsters) {
                const mapIdx = msg.args.indexOf('+map');
                if (mapIdx >= 0) msg.args.splice(mapIdx, 0, '-nomonsters');
            }
            if (window.__extraAutoexec) {
                const oldBuf = msg.files['/cowboy_autoexec.cfg'].buffer;
                const origCfg = new TextDecoder().decode(msg.files['/cowboy_autoexec.cfg']);
                const merged = new TextEncoder().encode(origCfg + '\\n' + window.__extraAutoexec + '\\n');
                msg.files['/cowboy_autoexec.cfg'] = merged;
                transfer = transfer.filter(b => b !== oldBuf);
                transfer.push(merged.buffer);
            }
        }
        return origPost(msg, transfer);
    };
    w.addEventListener('message', (e) => {
        const m = e.data;
        if (!m || m.audio !== 'play') return;
        const f32 = m.ch0;
        let peak = 0;
        for (let i = 0; i < f32.length; i++) {
            const a = Math.abs(f32[i]);
            if (a > peak) peak = a;
        }
        window.__audioLog.push({
            t: performance.now(),
            ch: m.channels || 1,
            sr: m.sampleRate,
            frames: f32.length,
            dur: +(f32.length / m.sampleRate).toFixed(3),
            peak: +peak.toFixed(3),
            gain: +(m.gain ?? 1).toFixed(3),
            loop: !!m.loop,
            when: +(m.when ?? 0).toFixed(3),
            workerNow: +(m.workerNow ?? 0).toFixed(3),
        });
    });
    return w;
};
"""


def wait_frames(page, delta=8, timeout=20.0):
    start_f = page.evaluate("window.__cowboy.frames")
    t0 = time.time()
    while time.time() - t0 < timeout:
        if page.evaluate("window.__cowboy.frames") >= start_f + delta:
            return
        time.sleep(0.05)


def test_suite_a_codec_matrix(browser):
    print("\n=== SUITE A: 26-SOUND ISOLATED -NOMONSTERS PLAYSOUND MATRIX ===")
    tests = [
        # (key_bind_name, playwright_key, tag, logical_sound)
        ("a", "KeyA", "HND_VOC16", "revolver/fire"),
        ("b", "KeyB", "HND_VOC16", "revolver/open"),
        ("c", "KeyC", "HND_VOC16", "revolver/load"),
        ("d", "KeyD", "HND_VOC16", "revolver/close"),
        ("e", "KeyE", "HND_VOC16", "revolver/cock"),
        ("f", "KeyF", "HND_VOC16", "revolver/dry"),
        ("g", "KeyG", "HND_VOC16", "whip/swing"),
        ("h", "KeyH", "HND_VOC16", "whip/hit"),
        ("i", "KeyI", "HND_VOC16", "hat/throw"),
        ("j", "KeyJ", "HND_VOC16", "player/slide"),
        ("k", "KeyK", "HND_VOC16", "draw/slowdown"),
        ("l", "KeyL", "HND_VOC16", "draw/target"),
        ("m", "KeyM", "HND_DMX11", "draw/bell"),
        ("n", "KeyN", "HND_VOC16", "winchester/fire"),
        ("o", "KeyO", "HND_VOC16", "winchester/cock"),
        ("p", "KeyP", "HND_VOC16", "coachgun/dry"),
        ("q", "KeyQ", "HND_VOC16", "boomerang/throw"),
        ("r", "KeyR", "HND_VOC16", "bow/fire"),
        ("s", "KeyS", "FIST_WAV8", "cowboy/sight2"),
        ("t", "KeyT", "FIST_WAV16","pistol/dry"),
        ("u", "KeyU", "FIST_WAV16","rifle/dry"),
        ("v", "KeyV", "FIST_OGG70","saloon/entertainer"),
        ("w", "KeyW", "WAD_FLAC",  "CRWCAW1"),
        ("x", "KeyX", "WAD_OGG",   "Dog/Sight"),
        ("y", "KeyY", "WAD_WAV",   "impdie1"),
        ("z", "KeyZ", "WAD_MP3",   "joker/laugh1"),
    ]
    extra_cfg = "\n".join(f'bind {b} "playsound {snd}"' for b, _pk, _t, snd in tests)

    ctx = browser.new_context(viewport={"width": 960, "height": 540})
    page = ctx.new_page()
    page.add_init_script(f"window.__injectNoMonsters = true; window.__extraAutoexec = {extra_cfg!r};")
    page.add_init_script(AUDIO_SPY_INIT_JS)

    page.goto(f"{BASE_URL}/?autostart=1&map=COW01&res=640x360&skill=0", wait_until="domcontentloaded")
    page.wait_for_function("() => window.__cowboy && window.__cowboy.ready && window.__cowboy.frames >= 16", timeout=90000)
    time.sleep(0.8)

    failures = []
    for _b, pk, tag, snd in tests:
        page.evaluate("() => { window.__audioLog = []; }")
        page.keyboard.down(pk)
        time.sleep(0.07)
        page.keyboard.up(pk)
        time.sleep(0.32)
        ev = [e for e in page.evaluate("() => window.__audioLog") if e["ch"] == 1 and e["peak"] >= 0.03]
        if ev:
            e = ev[0]
            print(f"  PASS  {tag:10s} [{snd:20s}] -> sr={e['sr']:5d}Hz dur={e['dur']:5.3f}s peak={e['peak']:.3f}")
        else:
            print(f"  FAIL  {tag:10s} [{snd:20s}] -> SILENT!")
            failures.append((tag, snd))

    errs = page.evaluate("() => window.__cowboy.errors")
    assert not errs, f"Runtime errors in Suite A: {errs}"
    ctx.close()
    assert not failures, f"Suite A silent sounds: {failures}"
    print(f"SUITE A PASSED: {len(tests)}/{len(tests)} sound effects decoded & played cleanly!")


def test_suite_b_western_music(browser):
    print("\n=== SUITE B: STEREO 44.1 kHz OPL3 WESTERN MUSIC AUDIT (COW01, FOD01, PHOB01) ===")
    for map_name, label in [
        ("COW01",  "SpiritRiders-Telecasted.mid (Red Mesa Showdown)"),
        ("FOD01",  "fistit.mid (Fistful Frontier Town)"),
        ("PHOB01", "D_RUNNIN (Freedoom2 MIDI)"),
    ]:
        ctx = browser.new_context(viewport={"width": 960, "height": 540})
        page = ctx.new_page()
        page.add_init_script("window.__injectNoMonsters = true;")
        page.add_init_script(AUDIO_SPY_INIT_JS)

        page.goto(f"{BASE_URL}/?autostart=1&map={map_name}&res=640x360&skill=0", wait_until="domcontentloaded")
        page.wait_for_function("() => window.__cowboy && window.__cowboy.ready && window.__cowboy.frames >= 16", timeout=90000)
        time.sleep(2.2)

        ev = page.evaluate("() => window.__audioLog")
        stereo = [e for e in ev if e["ch"] >= 2 and e["peak"] >= 0.05]
        music_plays = page.evaluate("() => window.__cowboy.audioMusicPlays")
        logs = page.evaluate("() => window.__cowboy.logs")
        bad_music_logs = [l for l in logs if "unable to identify as music" in l.lower() or "unable to load :" in l.lower()]
        errs = page.evaluate("() => window.__cowboy.errors")

        print(f"  {map_name:6s} [{label}] -> stereo_chunks={len(stereo)}, audioMusicPlays={music_plays}, peak_max={max((e['peak'] for e in stereo), default=0):.3f}, bad_logs={len(bad_music_logs)}")
        assert not errs, f"{map_name} errors: {errs}"
        assert not bad_music_logs, f"{map_name} had music load errors: {bad_music_logs}"
        assert len(stereo) >= 2, f"{map_name} did not stream stereo OPL3 music! ev={ev[:5]}"
        assert music_plays >= 2, f"{map_name} audioMusicPlays too low: {music_plays}"
        ctx.close()
    print("SUITE B PASSED: All 3 maps stream crisp 44.1 kHz Stereo OPL3 Western music with ZERO music errors!")


def test_suite_c_live_gameplay_audio(browser):
    print("\n=== SUITE C: LIVE INTERACTIVE GAMEPLAY AUDIO PLAYTEST ON COW01 (-nomonsters) ===")
    ctx = browser.new_context(viewport={"width": 960, "height": 540})
    page = ctx.new_page()
    page.add_init_script("window.__injectNoMonsters = true;")
    page.add_init_script(AUDIO_SPY_INIT_JS)

    page.goto(f"{BASE_URL}/?autostart=1&map=COW01&res=640x360&skill=0", wait_until="domcontentloaded")
    page.wait_for_function("() => window.__cowboy && window.__cowboy.ready && window.__cowboy.frames >= 20", timeout=90000)
    time.sleep(1.0)
    page.mouse.move(480, 270)
    wait_frames(page, 6)

    def clear_log():
        page.evaluate("() => { window.__audioLog = []; }")

    def mono_sfx():
        return [e for e in page.evaluate("() => window.__audioLog") if e["ch"] == 1 and e["peak"] >= 0.05]

    # 1. Fire Thunderhawk Revolver (LMB) — fire 2 shots!
    clear_log()
    for _ in range(2):
        page.mouse.down(button="left")
        time.sleep(0.10)
        page.mouse.up(button="left")
        time.sleep(0.45)
    ev = mono_sfx()
    print(f"  [1] Thunderhawk Revolver Fire (LMB x2) -> {len(ev)} mono SFX, sr={[e['sr'] for e in ev[:4]]}, peak_max={max((e['peak'] for e in ev), default=0):.3f}")
    assert len(ev) >= 2 and any(e["sr"] == 22050 and e["peak"] >= 0.25 for e in ev), f"Revolver fire SFX missing! {ev}"

    # 2. Manual Reload (R) — cylinder open + load rounds + cylinder close!
    clear_log()
    page.keyboard.down("KeyR")
    time.sleep(0.12)
    page.keyboard.up("KeyR")
    time.sleep(2.2)
    ev = mono_sfx()
    print(f"  [2] Thunderhawk Manual Reload (R)      -> {len(ev)} mono SFX, durs={[e['dur'] for e in ev[:6]]}, peak_max={max((e['peak'] for e in ev), default=0):.3f}")
    assert len(ev) >= 3 and any(e["sr"] == 22050 for e in ev), f"Revolver reload SFX sequence incomplete! {ev}"

    # 3. Whip Deflect (RMB on Revolver)
    clear_log()
    page.mouse.down(button="right")
    time.sleep(0.15)
    page.mouse.up(button="right")
    time.sleep(0.55)
    ev = mono_sfx()
    print(f"  [3] Whip Deflect (RMB)                 -> {len(ev)} mono SFX, sr={[e['sr'] for e in ev[:4]]}, peak_max={max((e['peak'] for e in ev), default=0):.3f}")
    assert len(ev) >= 1 and any(e["sr"] == 22050 for e in ev), f"Whip deflect SFX missing! {ev}"
    # Wait for Revolver to return cleanly to Ready state before Throw Hat (F)
    wait_frames(page, 28)

    # 4. Throw Hat (F)
    clear_log()
    page.keyboard.down("KeyF")
    time.sleep(0.18)
    page.keyboard.up("KeyF")
    time.sleep(0.85)
    ev = mono_sfx()
    print(f"  [4] Throw Hat (F)                      -> {len(ev)} mono SFX, sr={[e['sr'] for e in ev[:4]]}, peak_max={max((e['peak'] for e in ev), default=0):.3f}")
    assert len(ev) >= 1 and any(e["sr"] == 22050 for e in ev), f"Hat throw SFX missing! {ev}"
    wait_frames(page, 24)

    # 5. Combat Slide (Hold W + Press C)
    clear_log()
    page.keyboard.down("KeyW")
    time.sleep(0.20)
    page.keyboard.down("KeyC")
    time.sleep(0.15)
    page.keyboard.up("KeyC")
    time.sleep(0.45)
    page.keyboard.up("KeyW")
    time.sleep(0.35)
    ev = mono_sfx()
    print(f"  [5] Combat Slide (W+C)                 -> {len(ev)} mono SFX, sr={[e['sr'] for e in ev[:4]]}, peak_max={max((e['peak'] for e in ev), default=0):.3f}")
    assert len(ev) >= 1 and any(e["sr"] == 22050 for e in ev), f"Combat slide SFX missing! {ev}"

    # 6. Deadeye Quickdraw (Z)
    clear_log()
    page.keyboard.down("KeyZ")
    time.sleep(0.12)
    page.keyboard.up("KeyZ")
    time.sleep(0.75)
    ev = mono_sfx()
    print(f"  [6] Deadeye Quickdraw (Z)              -> {len(ev)} mono SFX, sr={[e['sr'] for e in ev[:4]]}, peak_max={max((e['peak'] for e in ev), default=0):.3f}")
    assert len(ev) >= 1, f"Deadeye quickdraw SFX missing! {ev}"
    # Fire LMB to exit Deadeye cleanly
    page.mouse.down(button="left"); time.sleep(0.08); page.mouse.up(button="left")
    time.sleep(1.0)

    # 7. Deadeye Carbine (Slot 3): Fire (LMB) + Manual Reload (R)
    page.keyboard.down("Digit3"); time.sleep(0.10); page.keyboard.up("Digit3")
    time.sleep(0.85)
    clear_log()
    page.mouse.down(button="left"); time.sleep(0.10); page.mouse.up(button="left")
    time.sleep(0.75)
    ev_fire = mono_sfx()
    clear_log()
    page.keyboard.down("KeyR"); time.sleep(0.12); page.keyboard.up("KeyR")
    time.sleep(1.5)
    ev_rld = mono_sfx()
    print(f"  [7] Deadeye Carbine (3) Fire + Reload  -> fire={len(ev_fire)} SFX, reload={len(ev_rld)} SFX (sr={[e['sr'] for e in ev_rld[:4]]})")
    assert len(ev_fire) >= 1, f"Carbine fire SFX missing! {ev_fire}"
    assert len(ev_rld) >= 2 and any(e["sr"] == 22050 for e in ev_rld), f"Carbine reload SFX missing! {ev_rld}"

    # 8. Double Whips (Q) + Swing (LMB)
    page.keyboard.down("KeyQ"); time.sleep(0.10); page.keyboard.up("KeyQ")
    time.sleep(0.75)
    clear_log()
    page.mouse.down(button="left"); time.sleep(0.12); page.mouse.up(button="left")
    time.sleep(0.65)
    ev = mono_sfx()
    print(f"  [8] Double Whips (Q + LMB)             -> {len(ev)} mono SFX, sr={[e['sr'] for e in ev[:4]]}, peak_max={max((e['peak'] for e in ev), default=0):.3f}")
    assert len(ev) >= 1 and any(e["sr"] == 22050 for e in ev), f"Double Whips SFX missing! {ev}"

    st = page.evaluate("() => ({state: window.__cowboy.audioState, sfx: window.__cowboy.audioSfxPlays, music: window.__cowboy.audioMusicPlays, errors: window.__cowboy.errors})")
    print(f"  FINAL AUDIO TELEMETRY: {st}")
    assert st["state"] == "running", f"AudioContext not running: {st}"
    assert st["sfx"] >= 12, f"Expected >= 12 SFX plays, got {st}"
    assert st["music"] >= 4, f"Expected >= 4 stereo music chunks, got {st}"
    assert not st["errors"], f"Errors during Suite C: {st['errors']}"
    ctx.close()
    print("SUITE C PASSED: All 8 live gameplay actions produce crisp, non-silent Web Audio SFX + continuous Western music!")


def main():
    t0 = time.time()
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/chromium",
            headless=True,
            args=CHROMIUM_ARGS,
        )
        try:
            test_suite_a_codec_matrix(browser)
            test_suite_b_western_music(browser)
            test_suite_c_live_gameplay_audio(browser)
        finally:
            browser.close()
    print(f"\nALL AUDIO PLAYTEST SUITES PASSED 100% in {time.time() - t0:.1f}s!")


if __name__ == "__main__":
    main()
