#!/usr/bin/env python3
"""
THE WEIRD WEST — Major Visual QA, World Geometry Repair & Mod-Fidelity Audit Suite
Verifies all 10 Priorities end-to-end in real WebGL2 Chromium AND captures
DEVELOPMENT/AUDIT_AFTER/ from the exact same camera coordinates as AUDIT_BEFORE/.
"""
import json, os, re, subprocess, sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8080/"
OUT = "/home/user/doom-demo/DEVELOPMENT/AUDIT_AFTER"
os.makedirs(OUT, exist_ok=True)
CHROME = "/usr/bin/chromium"
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"]

results = []
def check(name, cond, detail=""):
    tag = "PASS" if cond else "FAIL"
    print(f"[{tag}] {name}: {detail}", flush=True)
    results.append((name, bool(cond), detail))

def wait_frames(page, n=10):
    page.evaluate(f"() => new Promise(r => {{ let c={min(n, 10)}; const f=()=>(--c<=0?r():requestAnimationFrame(f)); requestAnimationFrame(f); }})")

def check_layout(page):
    return page.evaluate("""() => {
      const vw = window.innerWidth, vh = window.innerHeight;
      const scrollX = document.documentElement.scrollWidth > vw;
      const scrollY = document.documentElement.scrollHeight > vh;
      const ids = ['hud-top','hud-vitals','hud-weapon','hud-hotbar','hud-dungeon-status','interact-prompt'];
      const rects = [];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el || el.classList.contains('hidden')) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        rects.push({ id, l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) });
      }
      const overlaps = [];
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i], b = rects[j];
          if (a.l < b.r - 2 && a.r > b.l + 2 && a.t < b.b - 2 && a.b > b.t + 2) {
            overlaps.push([a.id, b.id]);
          }
        }
      }
      const outOfBounds = rects.filter(r => r.l < -2 || r.t < -2 || r.r > vw + 2 || r.b > vh + 2);
      return { vw, vh, scrollX, scrollY, overlaps, outOfBounds };
    }""")

# 1. Verify normalized audio levels directly on disk (Priority 7)
def measure_mean_db(path):
    r = subprocess.run(["ffmpeg", "-i", path, "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True)
    m = re.search(r"mean_volume:\s*([-\d\.]+)\s*dB", r.stderr)
    return float(m.group(1)) if m else 0.0

water_db = measure_mean_db("/home/user/doom-demo/web/openworld/assets/sfx/amb_water.ogg")
dog_bark_removed = not os.path.exists("/home/user/doom-demo/web/openworld/assets/sfx/dog_bark.ogg")
check("A01_audio_water_and_dog_normalized", water_db <= -20.0 and dog_bark_removed,
      f"amb_water={water_db:.1f}dB dog_bark_removed={dog_bark_removed}")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, headless=True, args=ARGS)
    ctx = browser.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page()
    errs = []
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append(str(e)))

    page.goto(URL, wait_until="domcontentloaded")
    page.wait_for_function("() => window.__WEIRD_WEST__ && window.__WEIRD_WEST__.getState().ready", timeout=30000)
    page.evaluate("() => window.__WEIRD_WEST__.startGame()")
    wait_frames(page, 40)

    # Exact same 11 camera shots as DEVELOPMENT/AUDIT_BEFORE/!
    page.evaluate("() => { const w=window.__WEIRD_WEST__; w.setClock(11*60); w.moveTo(-4, 14, 0.12); }")
    wait_frames(page, 30)
    page.screenshot(path=f"{OUT}/01_town_buildings_revolver_1280.jpg", type="jpeg", quality=72)
    lay_1280 = check_layout(page)

    page.evaluate("() => { const w=window.__WEIRD_WEST__; w.setClock(11*60); w.moveTo(-25.5, 11.0, 0.0); }")
    wait_frames(page, 30)
    page.screenshot(path=f"{OUT}/02_corral_horses_1280.jpg", type="jpeg", quality=72)

    page.evaluate("() => { const w=window.__WEIRD_WEST__; w.setClock(11*60); w.moveTo(42, 48, 0.85); }")
    wait_frames(page, 35)
    page.screenshot(path=f"{OUT}/03_terrain_seam_1280.jpg", type="jpeg", quality=72)

    page.evaluate("() => { const w=window.__WEIRD_WEST__; w.setClock(11*60); w.moveTo(94, 58, 0.95); }")
    wait_frames(page, 12)
    page.screenshot(path=f"{OUT}/04_rio_lobo_track_1280.jpg", type="jpeg", quality=72)

    page.evaluate("() => { const w=window.__WEIRD_WEST__; w.setClock(11*60); w.moveTo(95, 108, -0.95); }")
    wait_frames(page, 12)
    page.screenshot(path=f"{OUT}/04b_hillside_track_1280.jpg", type="jpeg", quality=72)

    page.evaluate("() => { const w=window.__WEIRD_WEST__; w.setClock(11*60); w.moveTo(-210, 238, 0.0); }")
    wait_frames(page, 12)
    page.screenshot(path=f"{OUT}/05_el_passo_1280.jpg", type="jpeg", quality=72)

    # Corbucci Stronghold (MF05 at x=-290, z=-30) gatehouse & rebuilt X-braced Watchtower!
    page.evaluate("() => { const w=window.__WEIRD_WEST__; w.setClock(11*60); w.moveTo(-290, -4, 0.0); }")
    wait_frames(page, 12)
    page.screenshot(path=f"{OUT}/05b_corbucci_fort_1280.jpg", type="jpeg", quality=72)

    page.evaluate("() => { const w=window.__WEIRD_WEST__; w.setClock(11*60); w.moveTo(-296, -24, -0.25); }")
    wait_frames(page, 12)
    page.screenshot(path=f"{OUT}/05c_corbucci_watchtower_1280.jpg", type="jpeg", quality=72)

    # Check A02: Zero [E] harvesting prompts on trees/ores (Priority 6!)
    harvest_interact = page.evaluate("""() => {
      const app = window.__WEIRD_WEST__._app;
      let bad = [], goodNodes = 0;
      for (const ch of app.streamer.chunks.values()) {
        goodNodes += (ch.harvestNodes || []).length;
        for (const it of (ch.interactables || [])) {
          if (['timber','ore_iron','ore_silver','ore_coal'].includes(it.kind)) bad.push(it.kind);
        }
      }
      return { bad, goodNodes };
    }""")
    check("A02_tool_only_harvesting_no_E_on_trees_ores",
          len(harvest_interact["bad"]) == 0 and harvest_interact["goodNodes"] > 0,
          str(harvest_interact))

    # Check A03: Friendly town dog stays calm at home & IS KILLABLE when shot! (Priority 8!)
    page.evaluate("() => { const w=window.__WEIRD_WEST__; w.moveTo(0, 8, 0.0); }")
    wait_frames(page, 30)
    dog_test = page.evaluate("""() => {
      const app = window.__WEIRD_WEST__._app;
      const dog = app.wildlife.animals.get('dustwater_dog');
      if (!dog) return { found: false };
      const startState = dog.state;
      const distHome = Math.hypot(dog.wx - dog.homeX, dog.wz - dog.homeZ);
      const followed = dog.historyStates.has('follow');
      const barked = dog.historyStates.has('bark');
      // Position player facing dog and fire Thunderhawk Revolver!
      app.player.pos.x = dog.wx;
      app.player.pos.z = dog.wz + 4.0;
      app.weapons.selectSlot(0, app.audio);
      app.aimAt ? null : null;
      window.__WEIRD_WEST__.aimAt(dog.wx, dog.wy + dog.h * 0.5, dog.wz);
      const hpBefore = dog.hp;
      for (let i = 0; i < 4; i++) {
        app.weapons.cooldown = 0;
        app._fireCurrentWeapon(false);
      }
      return { found: true, startState, distHome: +distHome.toFixed(2), followed, barked, hpBefore, hpAfter: dog.hp, dead: dog.state === 'dead', tex: dog.tex };
    }""")
    check("A03_friendly_dog_calm_at_home_and_killable",
          dog_test.get("found") and not dog_test.get("followed") and not dog_test.get("barked") and dog_test.get("dead") and dog_test.get("tex") == "dog_dead",
          str(dog_test))

    # Check A04: Authentic High Noon Drifter Quickdraw Deadeye + Bullwhip Parry! (Priority 9!)
    qd_parry = page.evaluate("""() => {
      const app = window.__WEIRD_WEST__._app;
      // Place 2 enemies in front of player outside town
      app.player.pos.x = 120; app.player.pos.z = 20; app.player.yaw = 0; app.player.pitch = 0;
      app.director.enemies.length = 0;
      const base = app.director.spawnDynamicEnemy ? null : null;
      const gy = app.player.pos.y;
      app.director.enemies.push(
        { id: 'qd_e1', kind: 'dbp_outlaw', name: 'Outlaw 1', wx: 119.5, wy: gy, wz: 4, w: 1.8, h: 2.3, hp: 60, maxHp: 60, speed: 4, dmg: 8, gold: 15, ranged: true, alerted: true, attackCds: {} },
        { id: 'qd_e2', kind: 'dbp_outlaw', name: 'Outlaw 2', wx: 120.8, wy: gy, wz: 2, w: 1.8, h: 2.3, hp: 60, maxHp: 60, speed: 4, dmg: 8, gold: 15, ranged: true, alerted: true, attackCds: {} }
      );
      app.weapons.toggleQuickdraw(app.audio);
      const ts = app.weapons.getTimeScale();
      app._stepWorldSimulation(0.05);
      const locked = app.director.enemies.filter(e => e.lockedTarget).length;
      const hasQdSprite = app._gatherDynamicSprites().some(s => s.tex === 'hnd_qd_target');
      return { ts, locked, hasQdSprite };
    }""")
    wait_frames(page, 6)
    page.screenshot(path=f"{OUT}/09_quickdraw_deadeye_1280.jpg", type="jpeg", quality=92)
    qd_parry2 = page.evaluate("""() => {
      const app = window.__WEIRD_WEST__._app;
      // Fire to launch sequential HND fan-fire burst!
      app._fireCurrentWeapon(false);
      for (let i = 0; i < 12; i++) app._stepWorldSimulation(0.05);
      const remaining = app.director.enemies.filter(e => e.id && e.id.startsWith('qd_')).length;

      // Now test Dedicated Quick-Melee Bullwhip Parry wide arc reflection (while STILL holding Revolver!)
      app.director.hp = 60;
      app.director.enemyProjectiles.push({
        wx: 121.8, wy: app.player.pos.y + 1.4, wz: 13.0, vx: 0, vy: 0, vz: 18,
        srcX: 122, srcZ: -5, dmg: 14, life: 3, tex: 'proj_fireball', reflected: false, reflectable: true
      });
      app.weapons.whip.cooldown = 0;
      app._triggerWhipQuickMelee();
      const reflected = app.director.enemyProjectiles.filter(p => p.reflected).length;
      return { remaining, reflected, parryHealHp: app.director.hp, goldValid: Number.isFinite(app.director.gold) };
    }""")
    qd_parry.update(qd_parry2)
    check("A04_hnd_quickdraw_deadeye_and_whip_parry",
          qd_parry["ts"] <= 0.20 and qd_parry["locked"] >= 1 and qd_parry["hasQdSprite"] and qd_parry["remaining"] < 2 and qd_parry["reflected"] >= 1 and qd_parry["parryHealHp"] > 60 and qd_parry["goldValid"],
          str(qd_parry))

    # Dungeon shots (EXACT same coordinates as BEFORE + dedicated Trap Hall 3D Plate shot!)
    page.evaluate("() => window.__WEIRD_WEST__.enterDungeon('tempio_diablo', 1)")
    wait_frames(page, 14)
    page.evaluate("() => { const app=window.__WEIRD_WEST__._app; const tr=app.dungeon.floorTraps[0]; if(tr){ window.__WEIRD_WEST__.moveInDungeon(tr.wx, tr.wz + 3.8, 0); app.player.pitch = -0.32; } else { window.__WEIRD_WEST__.moveInDungeon(0, -14, 0); } }")
    wait_frames(page, 10)
    page.screenshot(path=f"{OUT}/06_catacomb_tempio_1280.jpg", type="jpeg", quality=92)

    dng_audit = page.evaluate("""() => {
      const app = window.__WEIRD_WEST__._app;
      const liveSpr = app.dungeon.getLiveSprites();
      const floatingTrapBillboards = liveSpr.filter(s => s.tex && s.tex.startsWith('di_trap_')).length;
      const hasPlateMesh = app.dungeon.builder.buckets.has('di_trap_plate_expl')
        || app.dungeon.builder.buckets.has('di_trap_plate_poison')
        || app.dungeon.builder.buckets.has('di_trap_plate_slow')
        || app.dungeon.builder.buckets.has('di_trap_plate_spikes');
      // Test DOOM Infinite Limbo Soul Altar!
      app.director.soulShards = 20;
      const maxHpBefore = app.director.maxHp;
      const altar = app.dungeon.interactables.find(i => i.kind === 'di_limbo_altar');
      if (altar) {
        app.nearestInteract = altar;
        app._handleInteract();
      }
      return {
        floatingTrapBillboards,
        hasPlateMesh,
        hasAltar: !!altar,
        maxHpBefore,
        maxHpAfter: app.director.maxHp,
        shardsAfter: app.director.soulShards,
        challenge: app.dungeon.challenge?.name,
      };
    }""")
    check("A05_catacomb_3d_trap_plates_and_limbo_altar",
          dng_audit["floatingTrapBillboards"] == 0 and dng_audit["hasPlateMesh"] and dng_audit["hasAltar"] and dng_audit["maxHpAfter"] == dng_audit["maxHpBefore"] + 15,
          str(dng_audit))

    page.evaluate("() => window.__WEIRD_WEST__.enterDungeon('weeping_cross', 1)")
    wait_frames(page, 40)
    page.evaluate("() => window.__WEIRD_WEST__.moveInDungeon(0, -14, 0)")
    wait_frames(page, 25)
    page.screenshot(path=f"{OUT}/06b_catacomb_sanctum_1280.jpg", type="jpeg", quality=92)

    page.evaluate("() => window.__WEIRD_WEST__.exitDungeon()")
    wait_frames(page, 30)

    # Multi-resolution Viewport & HUD checks: 1024x768 AND 1920x1080!
    page.set_viewport_size({"width": 1024, "height": 768})
    page.evaluate("() => { const w=window.__WEIRD_WEST__; w.setClock(11*60); w.moveTo(-4, 14, 0.12); }")
    wait_frames(page, 28)
    page.screenshot(path=f"{OUT}/07_viewport_1024x768.jpg", type="jpeg", quality=92)
    lay_1024 = check_layout(page)

    page.set_viewport_size({"width": 1920, "height": 1080})
    wait_frames(page, 24)
    page.screenshot(path=f"{OUT}/08_viewport_1920x1080.jpg", type="jpeg", quality=92)
    lay_1920 = check_layout(page)

    check("A06_multi_res_viewport_zero_scroll_zero_overlap",
          all(not l["scrollX"] and not l["scrollY"] and len(l["overlaps"]) == 0 and len(l["outOfBounds"]) == 0 for l in [lay_1280, lay_1024, lay_1920]),
          f"1280={lay_1280['overlaps']} 1024={lay_1024['overlaps']} 1920={lay_1920['overlaps']}")

    check("A07_zero_console_and_page_errors", len(errs) == 0, f"errs={errs}")

    with open(f"{OUT}/metrics.json", "w") as f:
        json.dump({"lay_1280": lay_1280, "lay_1024": lay_1024, "lay_1920": lay_1920, "errs": errs, "dog_test": dog_test, "qd_parry": qd_parry, "dng_audit": dng_audit}, f, indent=2)

    browser.close()

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n=== VISUAL QA & MOD-FIDELITY AUDIT SUITE: {passed}/{len(results)} PASSED ===")
sys.exit(0 if passed == len(results) else 1)
