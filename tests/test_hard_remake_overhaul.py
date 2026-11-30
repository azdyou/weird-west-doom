#!/usr/bin/env python3
"""
THE WEIRD WEST — Hard Remake & Systems Overhaul Verification Suite (HR01–HR10)
Tests every major system & captures visual verification screenshots to /tmp/remake_shots/.
"""
import os, sys, time, math
from playwright.sync_api import sync_playwright

URL = os.environ.get('GAME_URL', 'http://127.0.0.1:8080/')
SHOT_DIR = '/tmp/remake_shots'
os.makedirs(SHOT_DIR, exist_ok=True)

results = []

def record(code, name, ok, detail=''):
    results.append((code, name, ok, detail))
    tag = 'PASS' if ok else 'FAIL'
    print(f'[{tag}] {code}: {name} — {detail}', flush=True)

def main():
    console_errors = []
    page_errors = []
    failed_reqs = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            executable_path='/usr/bin/chromium',
            args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
        )
        page = browser.new_page(viewport={'width': 1280, 'height': 720})
        page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: page_errors.append(str(e)))
        page.on('response', lambda r: failed_reqs.append(f'{r.status} {r.url}') if r.status >= 400 else None)

        page.goto(URL, wait_until='domcontentloaded', timeout=30000)
        page.wait_for_selector('#btn-new-game', timeout=20000)
        page.click('#btn-new-game')
        page.wait_for_function('() => window.__WEIRD_WEST__ && window.__WEIRD_WEST__._app && window.__WEIRD_WEST__._app.running', timeout=25000)
        page.wait_for_function('() => window.__WEIRD_WEST__._app.weapons.images.size >= 150 && document.querySelectorAll("#hud-vitals .mapmo-need").length >= 3', timeout=25000)

        # ---- HR01: HND Saddle-Leather HUD + MAPMO Liquid Needs + Declutter + No Slide/Crouch Toast Spam ----
        page.screenshot(path=f'{SHOT_DIR}/01_hud_hnd_mapmo.png')
        hr01 = page.evaluate("""() => {
          const v = document.getElementById('hud-vitals');
          const w = document.getElementById('hud-weapon-plate');
          const h = document.getElementById('hud-hotbar');
          const vr = v.getBoundingClientRect();
          const wr = w.getBoundingClientRect();
          const hr = h.getBoundingClientRect();
          const noOverlap = (vr.right <= hr.left + 2) && (hr.right <= wr.left + 2);
          return {
            hasLeather: v.classList.contains('hnd-leather-plate') && w.classList.contains('hnd-leather-plate'),
            medallions: v.querySelectorAll('.hnd-medallion').length,
            mapmoCount: v.querySelectorAll('.mapmo-need').length,
            oldBars: v.querySelectorAll('.v-bar').length,
            buttonEssay: !!w.querySelector('.wp-hints'),
            cylSvg: !!w.querySelector('.wp-cyl-svg'),
            noOverlap,
          };
        }""")
        # Press KeyC to verify crouch/slide emits NO spam toast
        page.evaluate('() => { window.__WEIRD_WEST__._app.hud.toastText = ""; window.__WEIRD_WEST__._app.hud.toastTimer = 0; }')
        page.keyboard.press('KeyC')
        page.wait_for_timeout(120)
        toast_after_c = page.evaluate('() => window.__WEIRD_WEST__._app.hud.toastText || ""')
        page.keyboard.press('KeyC')  # restore standing
        ok1 = (hr01['hasLeather'] and hr01['medallions'] == 2 and hr01['mapmoCount'] == 3
               and hr01['oldBars'] == 0 and not hr01['buttonEssay'] and hr01['cylSvg']
               and hr01['noOverlap'] and toast_after_c == '')
        record('HR01', 'HND Leather HUD + MAPMO Silhouette Needs + Declutter', ok1, f'{hr01}, toastC="{toast_after_c}"')

        # ---- HR02: HND Illustrated Icon-Grid [I] Satchel + DOOM Infinite & DRLA Offensive/Defensive Armors ----
        hr02_stats = page.evaluate("""() => {
          const app = window.__WEIRD_WEST__._app;
          app.equipment.unlockArmor('di_retaliation_plate');
          app.equipment.unlockArmor('drla_power_cuirass');
          app.equipment.unlockArmor('di_flesh_carapace');
          app.equipment.unlockArmor('di_survival_aegis');
          app.equipment.equipArmor('drla_power_cuirass');
          const powDmg = app.equipment.getWeaponModifiers('revolver').dmgMult;
          app.equipment.equipArmor('di_retaliation_plate');
          const retDmg = app.equipment.getRetaliationDamage();
          app.equipment.equipArmor('di_survival_aegis');
          const saved = app.equipment.trySurvivalSave();
          app.hud.openTab('inventory');
          const grid = document.getElementById('hnd-satchel-grid');
          return {
            powDmg: Number(powDmg.toFixed(2)),
            retDmg,
            saved,
            tiles: grid ? grid.querySelectorAll('.hnd-slot-tile').length : 0,
            hasInspector: !!document.querySelector('.hnd-inspector-card'),
            offBadges: document.querySelectorAll('.hnd-role-badge.offensive').length,
            defBadges: document.querySelectorAll('.hnd-role-badge.defensive').length,
            resChips: document.querySelectorAll('.hnd-res-chip').length,
          };
        }""")
        page.wait_for_timeout(120)
        page.screenshot(path=f'{SHOT_DIR}/02_satchel_hnd_grid.png')
        page.evaluate('() => window.__WEIRD_WEST__.closeLedger()')
        ok2 = (hr02_stats['tiles'] >= 3 and hr02_stats['hasInspector']
               and hr02_stats['offBadges'] >= 3 and hr02_stats['defBadges'] >= 1
               and hr02_stats['powDmg'] >= 1.20 and hr02_stats['retDmg'] >= 25 and hr02_stats['saved'])
        record('HR02', 'HND Icon-Grid Satchel + DI/DRLA Offensive/Defensive Armors', ok2, str(hr02_stats))

        # ---- HR03: Pathologic 1 Classic HD Cinematic Letterbox Dialogue ----
        page.evaluate("""() => {
          window.__WEIRD_WEST__.moveTo(-6, -12, 0);
          window.__WEIRD_WEST__.openDialogue('sheriff_vance');
        }""")
        page.wait_for_timeout(180)
        page.screenshot(path=f'{SHOT_DIR}/03_pathologic1_dialogue.png')
        hr03 = page.evaluate("""() => {
          const led = document.getElementById('frontier-ledger');
          const choices = [...document.querySelectorAll('.p1-choice')];
          const firstChoice = choices[0];
          const hasP1 = led.classList.contains('p1-dialogue-mode');
          const topBar = !!document.querySelector('.p1-top-bar');
          const openStage = !!document.querySelector('.p1-open-stage');
          const botBar = !!document.querySelector('.p1-bottom-bar');
          const portrait = !!document.querySelector('.p1-portrait-frame img');
          if (firstChoice) firstChoice.click();
          const logLinesAfter = document.querySelectorAll('.p1-log-line').length;
          return { hasP1, topBar, openStage, botBar, portrait, choices: choices.length, logLinesAfter };
        }""")
        page.evaluate('() => window.__WEIRD_WEST__.closeLedger()')
        ok3 = (hr03['hasP1'] and hr03['topBar'] and hr03['openStage'] and hr03['botBar']
               and hr03['portrait'] and hr03['choices'] >= 2 and hr03['logLinesAfter'] >= 1)
        record('HR03', 'Pathologic 1 Cinematic Letterbox Dialogue', ok3, str(hr03))

        # ---- HR04: Pathologic 2 Interactive "Thoughts" Mind Map ([L]) ----
        page.keyboard.press('KeyL')
        page.wait_for_timeout(160)
        page.screenshot(path=f'{SHOT_DIR}/04_pathologic2_mindmap.png')
        hr04 = page.evaluate("""() => {
          const root = document.getElementById('p2-mindmap-root');
          const acts = document.querySelectorAll('.p2-act-btn').length;
          const nodes = document.querySelectorAll('.p2-node').length;
          const lines = document.querySelectorAll('.p2-svg line').length;
          const pinBtn = document.getElementById('btn-mm-pin');
          if (pinBtn) pinBtn.click();
          const pinned = !!window.__WEIRD_WEST__._app.hud.customPin;
          // Switch to Act II
          const act2 = document.querySelector('[data-mm-act="act2"]');
          if (act2) act2.click();
          const act2Nodes = document.querySelectorAll('.p2-node').length;
          return { hasRoot: !!root, acts, nodes, lines, pinned, act2Nodes };
        }""")
        page.evaluate('() => window.__WEIRD_WEST__.closeLedger()')
        ok4 = hr04['hasRoot'] and hr04['acts'] == 3 and hr04['nodes'] >= 4 and hr04['lines'] >= 3 and hr04['pinned'] and hr04['act2Nodes'] >= 3
        record('HR04', 'Pathologic 2 Interactive Thoughts Mind Map', ok4, str(hr04))

        # ---- HR05: Whip Clean Cut & Alignment + [V] Key Triggers Whip Parry ----
        page.evaluate('() => { window.__WEIRD_WEST__.moveTo(0, 6, 0); }')
        swings_before = page.evaluate('() => window.__WEIRD_WEST__._app.weapons.whip.totalSwings')
        page.evaluate('() => window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyV", bubbles: true }))')
        hr05 = page.evaluate("""(before) => {
          const app = window.__WEIRD_WEST__._app;
          const w = app.weapons;
          const info = w.getWhipOverlayDrawInfo();
          // Render one crisp mid-lash frame directly onto HUD canvas for visual inspection!
          w.whip.active = true; w.whip.frame = 3; w.whip.timer = 0.02;
          app.hud.renderFrame(0.016, {
            director: app.director, weapons: w, inventory: app.inventory, equipment: app.equipment,
            playerPos: app.player.pos, yaw: app.player.yaw, timeStr: app._formatClock(),
            regionName: 'Dry Gulch', interactPrompt: null, harvestTarget: null, inDungeon: false,
            moveBob: 0, weaponLight: [1,1,1], dungeonInfo: null, buildMode: null, showNavDebug: false, hndOptions: app.hndOptions,
          });
          return {
            whipTriggeredByV: w.whip.totalSwings > before,
            fn: info ? info.fn : null,
            noFloatingCut: info ? (!info.fn.includes('whpla0') && !info.fn.includes('whplb0')) : false,
          };
        }""", swings_before)
        page.screenshot(path=f'{SHOT_DIR}/05_whip_clean_vkey.png')
        page.evaluate('() => { window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyV", bubbles: true })); const w = window.__WEIRD_WEST__._app.weapons; w.whip.active = false; w.whipOverlayTimer = 0; w.whip.cooldown = 0; }')
        ok5 = hr05['whipTriggeredByV'] and hr05['noFloatingCut']
        record('HR05', '[V] Key Whip Parry + Edge-Anchored Clean Whip (Zero Floating Cut)', ok5, str(hr05))

        # ---- HR06: 8-Angle Directional Horses (Rear/Back When Fleeing) + Sealed Corral Gate ----
        hr06 = page.evaluate("""() => {
          const app = window.__WEIRD_WEST__._app;
          // Ensure Dry Gulch chunk loaded and inspect horses + corral gate colliders!
          window.__WEIRD_WEST__.moveTo(14, -4, 0);
          app.wildlife.syncFromChunks(app.streamer);
          const horses = [...app.wildlife.animals.values()].filter(a => a.category === 'horse');
          let backTex = null, frontTex = null, sideTex = null;
          if (horses.length > 0) {
            const h = horses[0];
            const px = h.wx, pz = h.wz + 7.0; // player south of horse
            // 1. Horse facing NORTH (away from player!) -> must show BACK sprite!
            h.yaw = -Math.PI * 0.5; h.speed = 6.0; h.state = 'flee';
            app.wildlife._updateHorse(h, 0.05, { x: px, z: pz }, 7.0, [], null);
            backTex = h.tex;
            // 2. Horse facing SOUTH (toward player!) -> must show FRONT sprite!
            h.yaw = Math.PI * 0.5; h.speed = 0.0; h.state = 'idle'; h.stateTimer = 5;
            app.wildlife._updateHorse(h, 0.05, { x: px, z: pz }, 7.0, [], null);
            frontTex = h.tex;
            // 3. Horse facing EAST (broadside!) -> side sprite!
            h.yaw = 0; h.speed = 6.0; h.state = 'gallop'; h.stateTimer = 5;
            app.wildlife._updateHorse(h, 0.05, { x: px, z: pz }, 7.0, [], null);
            sideTex = h.tex;
            // Leave horse fleeing away cleanly for screenshot!
            h.yaw = -Math.PI * 0.5; h.speed = 6.0; h.state = 'flee';
            app.wildlife._updateHorse(h, 0.05, { x: px, z: pz }, 7.0, [], null);
            window.__WEIRD_WEST__.moveTo(px, pz, 0);
          }
          // Check corral fence colliders: front rail should have a gate collider sealing the 3m opening!
          let corralCols = 0;
          for (const ch of app.streamer.chunks.values()) {
            for (const c of (ch.colliders || [])) {
              const dx = c.maxX - c.minX, dz = c.maxZ - c.minZ;
              if (Math.abs(dx - 3.24) < 0.35 && dz < 0.5) corralCols++;
            }
          }
          return { horses: horses.length, backTex, frontTex, sideTex, gateColliders: corralCols };
        }""")
        page.wait_for_timeout(200)
        page.screenshot(path=f'{SHOT_DIR}/06_corral_gate_horses.png')
        ok6 = (hr06['horses'] >= 1 and hr06['backTex'] and 'back' in hr06['backTex']
               and hr06['frontTex'] and 'front' in hr06['frontTex'] and hr06['gateColliders'] >= 1)
        record('HR06', '8-Angle Directional Horses (Rear on Flee) + Sealed Corral Gate', ok6, str(hr06))

        # ---- HR07: Duelist Zero Duplicate Twin Clone + Natural Nighttime Lighting ----
        hr07 = page.evaluate("""() => {
          const app = window.__WEIRD_WEST__._app;
          // Set midnight (23:30) and position facing Duelist Reyes
          app.minuteOfDay = 23.5 * 60;
          const ch = app.duel.getChallengers()[0];
          window.__WEIRD_WEST__.moveTo(ch.wx, ch.wz + 7.0, 0);
          return { chId: ch.id, chX: ch.wx, chZ: ch.wz };
        }""")
        page.wait_for_timeout(300)
        page.screenshot(path=f'{SHOT_DIR}/07_duelist_night_lighting.png')
        hr07_duel = page.evaluate("""() => {
          const app = window.__WEIRD_WEST__._app;
          const nightLight = app.renderer.lastWeaponLight ? [...app.renderer.lastWeaponLight] : [1,1,1];
          const ch = app.duel.getChallengers()[0];
          window.__WEIRD_WEST__.startDuel(ch.id);
          const hiddenDuringDuel = app.duel.isChallengerHidden(ch.id, app.director.enemies);
          const duelEnemiesCount = app.director.enemies.filter(e => e.duelChallengerId === ch.id).length;
          const standoffDist = Math.hypot(app.player.pos.x - ch.wx, app.player.pos.z - ch.wz);
          // Resolve duel into live fight (opponent drew first) — static NPC MUST STILL STAY HIDDEN!
          app.duel.active.phase = 'resolved';
          const hiddenAfterResolve = app.duel.isChallengerHidden(ch.id, app.director.enemies);
          // Clean up duel enemy & banner, restore daytime
          app.director.enemies = app.director.enemies.filter(e => e.duelChallengerId !== ch.id);
          app.duel.active = null;
          app._updateDuelBanner();
          app.minuteOfDay = 10.5 * 60;
          return {
            nightLum: Number(((nightLight[0]+nightLight[1]+nightLight[2])/3).toFixed(3)),
            hiddenDuringDuel,
            hiddenAfterResolve,
            duelEnemiesCount,
            standoffDist: Number(standoffDist.toFixed(1)),
          };
        }""")
        ok7 = (hr07_duel['nightLum'] < 0.55 and hr07_duel['hiddenDuringDuel']
               and hr07_duel['hiddenAfterResolve'] and hr07_duel['duelEnemiesCount'] == 1
               and hr07_duel['standoffDist'] >= 9.0)
        record('HR07', 'Duelist Zero Twin Clone + Natural Night Lighting Audit', ok7, str(hr07_duel))

        # ---- HR08: Borderlands Elemental Explosive Barrels + Functional Gas Can Salvage ----
        hr08 = page.evaluate("""() => {
          const app = window.__WEIRD_WEST__._app;
          const allBarrels = [];
          let salvageInteractables = 0;
          for (const ch of app.streamer.chunks.values()) {
            for (const b of (ch.tntBarrels || [])) allBarrels.push({ b, ch });
            for (const it of (ch.interactables || [])) if (it.kind === 'salvage_barrel') salvageInteractables++;
          }
          const elements = [...new Set(allBarrels.map(x => x.b.element))];
          let statusApplied = false;
          if (allBarrels.length > 0) {
            const pick = allBarrels.find(x => !x.b.exploded) || allBarrels[0];
            const foe = window.__WEIRD_WEST__.spawnEnemyKind('dbp_deputy', pick.b.wx + 1.5, pick.b.wz, false);
            if (foe) {
              foe.hp = 500; foe.maxHp = 500;
              app._detonateBarrel({ barrel: pick.b, chunk: pick.ch });
              statusApplied = (foe.statusBurn > 0 || foe.statusCorrosive > 0 || foe.statusShock > 0 || foe.statusHex > 0);
            }
          }
          return { totalBarrels: allBarrels.length, elements, salvageInteractables, statusApplied };
        }""")
        ok8 = hr08['totalBarrels'] >= 3 and len(hr08['elements']) >= 2 and hr08['statusApplied']
        record('HR08', 'Borderlands Elemental Barrels + Gas Can Salvage', ok8, str(hr08))

        # ---- HR09: Tuned-Down Resourceful Grenades + Enderman Gaze-Triggered Stalker ----
        hr09 = page.evaluate("""async () => {
          const mod = await import('/openworld/gameplay/enemyBehaviors.js');
          const dyn = mod.ATTACK_DEFS.dynamite_lob;
          const noSpamKinds = !mod.ENEMY_ARCHETYPE_MAP.dbp_gatling.attacks.includes('dynamite_lob')
            && !mod.ENEMY_ARCHETYPE_MAP.fist_rowdy.attacks.includes('dynamite_lob')
            && !mod.ENEMY_ARCHETYPE_MAP.ashes_raider.attacks.includes('dynamite_lob');
          const app = window.__WEIRD_WEST__._app;
          window.__WEIRD_WEST__.moveTo(150, 150, 0); // open wilderness outside all safe towns
          app.director.enemies = [];
          const reaper = window.__WEIRD_WEST__.spawnEnemyKind('bloom_reaper', 150, 134, false);
          reaper.alerted = false; reaper.gazeEnraged = false;
          // 1. Look AWAY (south = yaw PI) -> must stay calm & un-enraged!
          app.player.yaw = Math.PI;
          app.director.update(0.1, app.player.pos, false, false, app.audio, { camFwdX: 0, camFwdZ: 1, getCollidersAt: () => [] });
          const calmWhenAway = !reaper.gazeEnraged;
          // 2. Stare DIRECTLY at reaper (north = yaw 0, camFwdZ = -1) -> MUST enrage & void-blink!
          const origX = reaper.wx, origZ = reaper.wz;
          app.player.yaw = 0;
          app.director.update(0.1, app.player.pos, false, false, app.audio, { camFwdX: 0, camFwdZ: -1, getCollidersAt: () => [] });
          const enragedOnGaze = !!reaper.gazeEnraged;
          const blinkDist = Number(Math.hypot(reaper.wx - origX, reaper.wz - origZ).toFixed(2));
          const blinked = blinkDist > 1.5;
          return { dynCd: dyn.cooldown, dynMinRange: dyn.minRange, noSpamKinds, calmWhenAway, enragedOnGaze, blinkDist, blinked };
        }""")
        ok9 = (hr09['dynCd'] >= 9.0 and hr09['dynMinRange'] >= 9.0 and hr09['noSpamKinds']
               and hr09['calmWhenAway'] and hr09['enragedOnGaze'] and hr09['blinked'])
        record('HR09', 'Tuned-Down Resourceful Grenades + Enderman Gaze-Triggered Stalker', ok9, str(hr09))

        # ---- HR10: Distinct Dungeons + Wayfinding Lanterns + DOOM Infinite Moving Platforms ----
        hr10 = page.evaluate("""() => {
          const app = window.__WEIRD_WEST__._app;
          window.__WEIRD_WEST__.enterDungeon('black_hollow_mine', 1);
          const d1 = app.dungeon;
          const d1Arch = { id: d1.archetype.id, wallTex: d1.archetype.wallTex, fog: d1.archetype.fogTint };
          const d1Wayfinders = d1.sprites.filter(s => s.id.startsWith('wf_ret_')).length;
          const d1Barrels = (d1.tntBarrels || []).length;
          const d1Plats = (d1.dynamicPlatforms || []).length;
          let platDelta = 0, platFloorY = 0;
          if (d1Plats > 0) {
            const p0 = d1.dynamicPlatforms[0];
            d1.updateDynamicPlatforms(0.0);
            const yA = p0.curY;
            d1.updateDynamicPlatforms(1.4);
            const yB = p0.curY;
            platDelta = Math.abs(yB - yA);
            platFloorY = d1.getFloorHeightAt(p0.cx, p0.cz, yB + 0.1);
            // Position player overlooking the moving platform room for screenshot!
            window.__WEIRD_WEST__.moveInDungeon(p0.cx, p0.cz + 4.8, 0);
          }
          return { d1Arch, d1Wayfinders, d1Barrels, d1Plats, platDelta: Number(platDelta.toFixed(3)), platFloorY: Number(platFloorY.toFixed(3)) };
        }""")
        page.wait_for_timeout(300)
        page.screenshot(path=f'{SHOT_DIR}/08_dungeon_moving_platforms.png')
        hr10_d2 = page.evaluate("""() => {
          window.__WEIRD_WEST__.exitDungeon();
          window.__WEIRD_WEST__.enterDungeon('eschaton_monolith', 1);
          const d2 = window.__WEIRD_WEST__._app.dungeon;
          const res = { id: d2.archetype.id, wallTex: d2.archetype.wallTex, fog: d2.archetype.fogTint };
          window.__WEIRD_WEST__.exitDungeon();
          return res;
        }""")
        distinct = (hr10['d1Arch']['wallTex'] != hr10_d2['wallTex'] and hr10['d1Arch']['fog'] != hr10_d2['fog'])
        ok10 = (distinct and hr10['d1Wayfinders'] >= 4 and hr10['d1Barrels'] >= 2
                and hr10['d1Plats'] >= 1 and hr10['platDelta'] > 0.2 and hr10['platFloorY'] > 0.1)
        record('HR10', 'Distinct Dungeons + Wayfinding Lanterns + DOOM Infinite Moving Platforms', ok10, f'{hr10} vs {hr10_d2}')

        browser.close()

    # Check console / page / HTTP errors
    clean_runtime = (len(console_errors) == 0 and len(page_errors) == 0 and len(failed_reqs) == 0)
    record('HR11', 'Zero Console/Page/404 Runtime Errors', clean_runtime,
           f'console={len(console_errors)}, page={len(page_errors)}, http4xx={len(failed_reqs)} {failed_reqs[:3]} {console_errors[:3]}')

    passed = sum(1 for r in results if r[2])
    print(f'\n=== HARD REMAKE SUITE RESULT: {passed}/{len(results)} PASS ===')
    sys.exit(0 if passed == len(results) else 1)

if __name__ == '__main__':
    main()
