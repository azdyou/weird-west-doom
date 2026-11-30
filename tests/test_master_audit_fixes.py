#!/usr/bin/env python3
"""
Master Audit & Fix Pass Verification Suite (AF01-AF10):
  AF01: Audio integrity (105 loaded buffers, 0 duplicate ambients, rapid-fire 6/6 clips, 0 404s)
  AF02: Zero flat tan terrain polygon at (-120, -60, yaw=0, pitch=0)
  AF03: Crisp spring recoil recovery (zero upward pitch drift), 3D tracer burst & reload feedback
  AF04: Quickdraw Deadeye (charge gating, real-time countdown, FOV zoom, qdrwe0 hold, clean cancel, real-ammo burst)
  AF05: Tekaiti Bullwhip ([F] priority over loot, wide melee arc hit + stagger, parry deflect)
  AF06: Boomerang auto-catch on expiry & projectile ground/wall collision cleanup
  AF07: True infinite procedural frontier past +-440m ((-680, 0) & (-1100, 850) populated with POIs, colliders, spawns & region names)
  AF08: Enemy tactical attack diversity (>= 10 distinct patterns executed across archetypes & bosses)
  AF09: DoomRL Arsenal world drops, armor mitigation & interactive [I] Gear / [K] Modpack Assembly UI
  AF10: Zero console/page errors & clean multi-res HUD
"""
import io
import json
import sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8080/index.html"
CHROMIUM = "/usr/bin/chromium"


def main():
    results = []
    console_errors = []
    page_errors = []
    failed_404s = []

    def record(name, passed, detail=""):
        results.append({"name": name, "passed": bool(passed), "detail": detail})
        print(f"[{'PASS' if passed else 'FAIL'}] {name}: {detail}", flush=True)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROMIUM,
            headless=True,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on("response", lambda r: failed_404s.append(r.url) if r.status == 404 else None)

        page.goto(URL, wait_until="domcontentloaded", timeout=30000)
        page.wait_for_function(
            "() => window.__WEIRD_WEST__ && window.__WEIRD_WEST__._app && window.__WEIRD_WEST__._app.ready",
            timeout=30000,
        )
        page.click("#btn-new-game")
        page.wait_for_timeout(1000)

        # AF01: Audio integrity + rapid-fire variation
        page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            window.__AF_AUD = [];
            const orig = g.audio.playEvent.bind(g.audio);
            g.audio.playEvent = (id, opts) => {
                const res = orig(id, opts);
                window.__AF_AUD.push({ id, res });
                return res;
            };
        }""")
        for _ in range(6):
            page.evaluate("""() => {
                const g = window.__WEIRD_WEST__._app;
                g.weapons.cooldown = 0;
                g._fireCurrentWeapon(false);
            }""")
            page.wait_for_timeout(90)
        af01 = page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            const st = window.__WEIRD_WEST__.getState();
            const fires = window.__AF_AUD.filter(e => e.id === 'weapon.revolver.fire' || e.id === 'weapon.revolver.fan');
            return {
                buffers: g.audio.buffers.size,
                stateClips: st.loadedAudioClips,
                dupAmb: g.audio.ambientNodes.size,
                fireCount: fires.length,
                firePlayed: fires.filter(e => Boolean(e.res)).length,
                uniqueFireClips: [...new Set(fires.map(e => e.res).filter(Boolean))],
            };
        }""")
        record(
            "AF01_audio_integrity_and_rapid_fire_variation",
            af01["buffers"] >= 100 and af01["stateClips"] >= 100 and af01["dupAmb"] == 0 and af01["firePlayed"] == 6 and len(af01["uniqueFireClips"]) >= 2,
            str(af01),
        )

        # AF02: Zero flat tan terrain polygon at (-120, -60, yaw=0, pitch=0)
        page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            window.__WEIRD_WEST__.moveTo(-120, -60, 0);
            g.player.pitch = 0.0;
        }""")
        page.wait_for_timeout(700)
        shot_bytes = page.screenshot()
        arr = np.array(Image.open(io.BytesIO(shot_bytes)).convert("RGB"))
        patch_var = round(float(arr[560:620, 740:820].var()), 2)
        record("AF02_zero_tan_polygon_at_zero_pitch", patch_var > 200.0, f"patchVar={patch_var}")

        # AF03: Spring recoil recovery (zero pitch drift), 3D tracers & reload toast
        page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            g.player.pitch = 0.0;
            g.recoilPitchOffset = 0.0;
            g.fxTracers = [];
            g.weapons.cooldown = 0;
            g._fireCurrentWeapon(false);
        }""")
        af03_imm = page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            return { pitch: g.player.pitch, recoilKick: g.recoilPitchOffset, tracers: g.fxTracers.length };
        }""")
        page.wait_for_timeout(450)
        page.keyboard.press("KeyR")
        page.wait_for_timeout(120)
        af03_after = page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            return { pitch: g.player.pitch, recoilAfter: g.recoilPitchOffset, toast: g.hud.toastText, loaded: g.weapons.getLoadedChamberCount() };
        }""")
        record(
            "AF03_spring_recoil_tracers_and_reload_feedback",
            abs(af03_imm["pitch"]) < 1e-4 and af03_imm["recoilKick"] > 0.005 and af03_imm["tracers"] >= 1
            and abs(af03_after["pitch"]) < 1e-4 and af03_after["recoilAfter"] < af03_imm["recoilKick"]
            and "loaded" in (af03_after["toast"] or "").lower() and af03_after["loaded"] == 8,
            f"imm={af03_imm} after={af03_after}",
        )

        # AF04: Quickdraw Deadeye overhaul
        zero_ok = page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            g.director.enemies = [];
            g.weapons.qdCharges = 0;
            return g.weapons.toggleQuickdraw(g.audio, (m)=>g.hud.toast(m), g.director.enemies);
        }""")
        page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            g.weapons.qdCharges = 3;
            g.weapons.chambers = [1,1,1,1,1,1,1,1];
            window.__WEIRD_WEST__.moveTo(-120, -60, 0);
            g.player.pitch = 0.0;
            const e1 = window.__WEIRD_WEST__.spawnEnemyKind('dbp_outlaw', -121, -74, false);
            const e2 = window.__WEIRD_WEST__.spawnEnemyKind('dbp_outlaw', -119, -74, false);
            e1.hp = 200; e1.maxHp = 200; e2.hp = 200; e2.maxHp = 200;
        }""")
        page.keyboard.press("KeyQ")
        page.wait_for_timeout(350)
        qd1 = page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            return { active: g.weapons.quickdrawActive, t0: g.weapons.quickdrawTimer, fov: g.fovDeg, seq: g.weapons.getDrawInfo()?.seq, locked: g.director.enemies.filter(e=>e.lockedTarget).length };
        }""")
        page.wait_for_timeout(650)
        t1 = page.evaluate("() => window.__WEIRD_WEST__._app.weapons.quickdrawTimer")
        page.keyboard.press("KeyQ")
        page.wait_for_timeout(100)
        cancel_st = page.evaluate("() => ({ active: window.__WEIRD_WEST__._app.weapons.quickdrawActive, lockedLeft: window.__WEIRD_WEST__._app.director.enemies.filter(e=>e.lockedTarget).length })")
        page.keyboard.press("KeyQ")
        page.wait_for_function("() => window.__WEIRD_WEST__._app.director.enemies.filter(e=>e.lockedTarget).length >= 2", timeout=5000)
        ch_before = page.evaluate("() => window.__WEIRD_WEST__._app.weapons.getLoadedChamberCount()")
        page.evaluate("() => window.__WEIRD_WEST__._app._fireCurrentWeapon(false)")
        page.wait_for_function(f"() => window.__WEIRD_WEST__._app.weapons.getLoadedChamberCount() < {ch_before}", timeout=5000)
        after_burst = page.evaluate("() => ({ chAfter: window.__WEIRD_WEST__._app.weapons.getLoadedChamberCount(), minHp: Math.min(...window.__WEIRD_WEST__._app.director.enemies.map(e=>e.hp)) })")
        record(
            "AF04_quickdraw_deadeye_full_overhaul",
            (not zero_ok) and qd1["active"] and qd1["seq"] == "revolver_quickdraw" and qd1["locked"] >= 2
            and qd1["fov"] < 64.0 and t1 < qd1["t0"] and (not cancel_st["active"]) and cancel_st["lockedLeft"] == 0
            and after_burst["chAfter"] < ch_before and after_burst["minHp"] < 200,
            f"zeroOk={zero_ok} qd1={qd1} t1={t1:.2f} cancel={cancel_st} burst={after_burst}",
        )

        # AF05: Tekaiti Bullwhip overhaul
        page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            g.director.enemies = [];
            g.director.enemyProjectiles = [];
            g.worldDrops = [{ id: 'af_drop', wx: -120, wy: g.player.pos.y, wz: -61.5, itemId: 'ammo_lead', qty: 4, tex: 'gold_bag', bob: 0 }];
            window.__WEIRD_WEST__.moveTo(-120, -60, 0);
            g.player.pitch = 0.0;
            const foe = window.__WEIRD_WEST__.spawnEnemyKind('dbp_outlaw', -119.4, -64.3, false);
            foe.hp = 120; foe.maxHp = 120;
            g.director.enemyProjectiles.push({
                wx: -120, wy: g.player.pos.y + 1.3, wz: -65.0,
                vx: 0, vy: 0, vz: 18, dmg: 12, occult: false, reflected: false,
                srcX: -119.4, srcZ: -64.3, tex: 'bd_spark', life: 2.0,
            });
        }""")
        page.keyboard.press("KeyF")
        page.wait_for_timeout(150)
        af05 = page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            const foe = g.director.enemies[0];
            return {
                swings: g.weapons.whip.totalSwings,
                hits: g.weapons.whip.totalMeleeHits,
                parries: g.weapons.whip.totalParries,
                foeHp: foe ? foe.hp : 0,
                dropsLeft: g.worldDrops.length,
            };
        }""")
        record(
            "AF05_tekaiti_whip_priority_melee_and_parry",
            af05["swings"] >= 1 and af05["hits"] >= 1 and af05["parries"] >= 1 and af05["foeHp"] < 100 and af05["dropsLeft"] == 0,
            str(af05),
        )

        # AF06: Boomerang auto-catch & projectile ground collision (tested in live rAF loop!)
        page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            g.hitStop = 0;
            g.inventory.add('wep_boomerang', 1);
            g.weapons.boomerangOut = true;
            g.playerProjectiles.push({
                kind: 'boomerang', wx: g.player.pos.x, wy: g.player.pos.y + 1, wz: g.player.pos.z - 2,
                vx: 0, vy: 0, vz: 0, dmg: 40, life: 0.01, returning: true, tex: 'proj_boomerang', w: 0.9, h: 0.55
            });
            g.playerProjectiles.push({
                kind: 'arrow', wx: g.player.pos.x, wy: -999, wz: g.player.pos.z - 2,
                vx: 0, vy: -5, vz: -10, dmg: 50, life: 2.0, tex: 'bd_spark', w: 0.25, h: 0.25
            });
        }""")
        page.wait_for_function("() => window.__WEIRD_WEST__._app.playerProjectiles.length === 0", timeout=5000)
        af06 = page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            return {
                boomerangOut: g.weapons.boomerangOut,
                projLeft: g.playerProjectiles.length,
            };
        }""")
        record(
            "AF06_boomerang_auto_catch_and_projectile_ground_cleanup",
            (not af06["boomerangOut"]) and af06["projLeft"] == 0,
            str(af06),
        )

        # AF07: True Infinite Procedural Frontier beyond +-440m
        stream_out = {}
        for name, tx, tz in [("far_west", -680, 0), ("deep_sw", -1100, 850)]:
            page.evaluate(f"() => window.__WEIRD_WEST__.moveTo({tx}, {tz}, 0)")
            page.wait_for_timeout(1000)
            stream_out[name] = page.evaluate("""() => {
                const g = window.__WEIRD_WEST__._app;
                let cols = 0, inter = 0, spawns = 0;
                for (const ch of g.streamer.chunks.values()) {
                    cols += ch.colliders.length;
                    inter += ch.interactables.length;
                    spawns += ch.spawnPoints.length;
                }
                return { region: window.__WEIRD_WEST__.getState().region, cols, inter, spawns };
            }""")
        record(
            "AF07_infinite_procedural_frontier_beyond_440m",
            all(v["cols"] >= 10 and v["inter"] >= 10 and v["spawns"] >= 20 and "Frontier" in v["region"] for v in stream_out.values()),
            str(stream_out),
        )

        # AF08: Enemy tactical attack diversity
        af08 = page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            g.director.enemies = [];
            g.director.enemyProjectiles = [];
            g.director.metrics.attacksExecuted = {};
            window.__WEIRD_WEST__.moveTo(-120, -60, 0);
            ['dbp_outlaw', 'fist_bandito', 'dbp_desperado', 'bloom_beast', 'bloom_phantasm', 'bloom_tchernobog'].forEach((k, i) => {
                const ang = (i / 6) * Math.PI * 2;
                const d = k === 'bloom_beast' ? 4.2 : 12.5;
                const e = window.__WEIRD_WEST__.spawnEnemyKind(k, -120 + Math.cos(ang)*d, -60 + Math.sin(ang)*d, false);
                e.alerted = true;
            });
            for (let s = 0; s < 260; s++) {
                g.director.hp = 100;
                g.director.update(0.05, g.player.pos, false, false, g.audio, {
                    timeScale: 1.0, getCollidersAt: () => [], spawnFx: () => {}, spawnTracer: () => {},
                });
            }
            return Object.keys(g.director.metrics.attacksExecuted);
        }""")
        record(
            "AF08_enemy_tactical_attack_diversity",
            len(af08) >= 10,
            f"distinctCount={len(af08)} attacks={sorted(af08)}",
        )

        # AF09: DRLA drops, armor mitigation & interactive Gear/Modbench UI
        af09_drops = page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            g.director.enemies = [];
            g.worldDrops = [];
            g.director.metrics.drlaDropsSpawned = 0;
            for (let i = 0; i < 20; i++) {
                const foe = window.__WEIRD_WEST__.spawnEnemyKind('dbp_outlaw', -120 + i, -70, i % 5 === 0);
                foe.elite = (i % 5 === 0);
                g._damageEnemy(g.director.enemies.indexOf(foe), 9999, false);
            }
            while (g.worldDrops.length > 0) g._collectWorldDrop(g.worldDrops.pop(), 'Looted');
            g.equipment.unlockArmor('marshal_cuirass');
            g.equipment.equipArmor('marshal_cuirass');
            const durBefore = g.equipment.armorDurability;
            g.director.hp = 100;
            g.director.applyPlayerDamage(25, 'gunfire', { wx: -120, wz: -70 }, g.audio);
            const durAfter = g.equipment.armorDurability;
            const hpAfter = g.director.hp;
            g.inventory.add('mod_power', 2);
            g.inventory.add('mod_silver', 2);
            return { drlaDrops: g.director.metrics.drlaDropsSpawned, durBefore, durAfter, hpAfter };
        }""")
        page.keyboard.press("KeyI")
        page.wait_for_timeout(200)
        has_gear_ui = page.evaluate("() => (document.getElementById('ledger-body')?.innerText || '').includes('DoomRL Arsenal Armor')")
        page.keyboard.press("Escape")
        page.wait_for_timeout(120)
        page.keyboard.press("KeyK")
        page.wait_for_timeout(200)
        page.click('[data-apply-modpack="mod_power"]')
        page.wait_for_timeout(120)
        page.click('[data-apply-modpack="mod_silver"]')
        page.wait_for_timeout(150)
        page.keyboard.press("Escape")
        page.wait_for_function(
            "() => (document.getElementById('hud-weapon-plate')?.innerText || '').includes('Exorcist Peacemaker')",
            timeout=4000,
        )
        af09_asm = page.evaluate("""() => {
            const g = window.__WEIRD_WEST__._app;
            return {
                asm: g.equipment.getWeaponModifiers('revolver').assemblyName,
                hudPlate: document.getElementById('hud-weapon-plate')?.innerText || '',
            };
        }""")
        record(
            "AF09_drla_drops_armor_mitigation_and_gear_modbench_ui",
            af09_drops["drlaDrops"] > 0 and af09_drops["durAfter"] < af09_drops["durBefore"] and af09_drops["hpAfter"] > 75
            and has_gear_ui and af09_asm["asm"] == "Exorcist Peacemaker" and "Exorcist Peacemaker" in af09_asm["hudPlate"],
            f"drops={af09_drops} hasGearUI={has_gear_ui} asm={af09_asm['asm']}",
        )

        # AF10: Zero console/page/404 errors
        record(
            "AF10_zero_console_page_and_404_errors",
            len(console_errors) == 0 and len(page_errors) == 0 and len(failed_404s) == 0,
            f"console={console_errors} page={page_errors} 404s={failed_404s}",
        )

        browser.close()

    passed = sum(1 for r in results if r["passed"])
    print(f"\n=== MASTER AUDIT FIXES SUITE: {passed}/{len(results)} PASSED ===", flush=True)
    sys.exit(0 if passed == len(results) else 1)


if __name__ == "__main__":
    main()
