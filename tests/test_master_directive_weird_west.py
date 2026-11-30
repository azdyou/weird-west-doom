#!/usr/bin/env python3
"""
THE FRONTIER — Master Directive Weird West / Cosmic Horror Verification Suite (M01..M07)
Verifies all new production assets, enterable 3D Western interiors, braced mine headframe,
chunk-streaming teleport fix, 3 Cosmic Horror monsters/boss, interactive Frontier Bounty Board,
RDR-inspired brass/leather HUD across 3 resolutions, and revolver-only starter invariant.
Captures live in-game screenshots into /opt/cowboy-work/master_shots/ for visual QA inspection.
"""
import json
import os
import sys
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8080/"
SHOT_DIR = "/opt/cowboy-work/master_shots"
os.makedirs(SHOT_DIR, exist_ok=True)


def run_suite():
    results = {}
    errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/chromium",
            headless=True,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.on("pageerror", lambda e: errors.append(f"PAGEERROR: {e}"))
        page.on("console", lambda m: errors.append(f"CONSOLE_ERR: {m.text}") if m.type == "error" else None)

        page.goto(URL, wait_until="networkidle")
        page.wait_for_function("() => window.__WEIRD_WEST__ && window.__WEIRD_WEST__.getState().ready", timeout=30000)
        page.click("#btn-new-game")
        page.wait_for_timeout(900)

        # ---- M01: All 34 Authentic Community Mod Sprites + 3 DBP30 Textures Loaded & ZERO AI Assets ----
        m01 = page.evaluate("""() => {
            const app = window.__WEIRD_WEST__._app;
            const req = [
                'bloom_beast_w1','bloom_beast_w2','bloom_beast_atk','bloom_beast_dead',
                'bloom_phantasm_w1','bloom_phantasm_w2','bloom_phantasm_atk','bloom_phantasm_dead',
                'bloom_tchernobog_w1','bloom_tchernobog_w2','bloom_tchernobog_atk','bloom_tchernobog_dead',
                'bloom_gargoyle_w1','bloom_gargoyle_w2','bloom_gargoyle_atk','bloom_gargoyle_dead',
                'bloom_chandelier','bloom_candelabra','bloom_street_lamp','bloom_life_leech',
                'fist_swing_doors','fist_whiskey_bottle',
                'drla_hells_reign','drla_mod_power','drla_mod_bulk','drla_mod_agility','drla_mod_tech','drla_mod_exotic',
                'ccard_01','ccard_02','ccard_04','ccard_05','ccard_06','ccard_15',
                'dbp_saloon_pic','dbp_gun_rack','dbp_bank_safe','fist_wanted','fist_bottles'
            ];
            const forbiddenAi = [
                'eldritch_wendigo','hollow_preacher','star_leviathan',
                'bounty_board','saloon_chandelier','saloon_bottles','saloon_swing_doors','street_lamp','biomech_repeater'
            ];
            const missing = req.filter(k => !app.renderer.textures.has(k));
            const badMeta = req.filter(k => {
                const m = app.renderer.textureMeta.get(k);
                return !m || m.w < 12 || m.h < 12;
            });
            const leftoverAi = forbiddenAi.filter(k => app.renderer.textures.has(k));
            return {
                totalTextures: app.renderer.textures.size,
                failedLoads: app.renderer.failedAssetLoads,
                missing,
                badMeta,
                leftoverAi,
                pass: missing.length === 0 && badMeta.length === 0 && leftoverAi.length === 0 && app.renderer.failedAssetLoads.length === 0
            };
        }""")
        results["M01_assets_loaded"] = m01

        # ---- M07 (early check on clean new game): Starting Equipment Rule ----
        m07 = page.evaluate("""() => {
            const app = window.__WEIRD_WEST__._app;
            const firearms = app.inventory.getOwnedFirearms().map(f => f.id);
            return {
                firearms,
                activeWeapon: app.weapons.getWeaponDef().id,
                pass: firearms.length === 1 && firearms[0] === 'wep_revolver' && app.weapons.getWeaponDef().id === 'revolver'
            };
        }""")
        results["M07_starter_revolver_only"] = m07

        # ---- Capture Shot 1: Dustwater Main Street + BLOOM Streetlamps + 3D Fistful Bounty Board + RDR HUD ----
        page.evaluate("""() => {
            const ww = window.__WEIRD_WEST__;
            ww._app.minuteOfDay = 10 * 60 + 20;
            ww._app.hud.toastTimer = 0;
            ww.moveTo(-3.2, 2.2, 0);
            ww.aimAt(-8.4, 8.1, 6.8);
        }""")
        page.wait_for_timeout(450)
        page.screenshot(path=os.path.join(SHOT_DIR, "01_dustwater_mainstreet_hud.jpg"), type="jpeg", quality=85)

        # ---- M02: Enterable 3D Western Saloon Interior Walkthrough ----
        m02 = page.evaluate("""() => {
            const ww = window.__WEIRD_WEST__;
            const app = ww._app;
            const bldgs = ww.listEnterableBuildings();
            const saloon = bldgs.find(b => b.role === 'saloon' && Math.hypot(b.cx + 14.5, b.cz + 8) < 4);
            if (!saloon) return { pass: false, err: 'Dustwater Saloon not found in enterable list', count: bldgs.length };

            // Place player outside Saloon front porch facing North into doorway, then simulate walking straight in!
            ww.moveTo(saloon.cx, saloon.cz + 7.2, 0);
            app.player.yaw = 0; // faces -Z (straight through doorway into saloon!)
            app.player.pitch = -0.04;
            app.keys.add('KeyW');
            for (let i = 0; i < 65; i++) {
                app._updatePlayer(0.033);
            }
            app.keys.delete('KeyW');

            const insideX = app.player.pos.x;
            const insideZ = app.player.pos.z;
            const insideY = app.player.pos.y;
            const walkedInside = (insideZ < saloon.cz + 4.8 && insideZ > saloon.cz - 4.8 && Math.abs(insideX - saloon.cx) < 5.5);
            const floorSteppedUp = insideY >= (saloon.groundY + 0.22);

            // Frame interior view looking slightly toward bar counter, back-bar bottles, chandelier & piano!
            app.player.pos.x = saloon.cx - 1.2;
            app.player.pos.z = saloon.cz + 2.8;
            app.player.pos.y = saloon.groundY + 0.27;
            ww.aimAt(saloon.cx + 0.8, saloon.groundY + 2.15, saloon.cz - 4.5);
            return {
                enterableCount: bldgs.length,
                saloon,
                insidePos: { x: +insideX.toFixed(2), y: +insideY.toFixed(2), z: +insideZ.toFixed(2) },
                walkedInside,
                floorSteppedUp,
                pass: bldgs.length >= 4 && walkedInside && floorSteppedUp
            };
        }""")
        page.wait_for_timeout(450)
        page.screenshot(path=os.path.join(SHOT_DIR, "02_saloon_interior_walkin.jpg"), type="jpeg", quality=85)
        results["M02_enterable_interiors"] = m02

        # ---- M03: Interactive Frontier Bounty Board Flow ----
        # First walk right up to Dustwater's physical Bounty Board and press interact!
        page.evaluate("""() => {
            const ww = window.__WEIRD_WEST__;
            ww.moveTo(-7.8, 5.2, 0);
            ww.aimAt(-7.8, 1.4, 6.8);
            ww.triggerInteract();
        }""")
        page.wait_for_timeout(450)
        page.screenshot(path=os.path.join(SHOT_DIR, "03_bounty_board_ui.jpg"), type="jpeg", quality=85)

        m03 = page.evaluate("""() => {
            const ww = window.__WEIRD_WEST__;
            const app = ww._app;
            const tabOpen = app.hud.activeTab === 'bounties';
            const postersCount = document.querySelectorAll('.bounty-poster').length;
            const goldBefore = app.director.gold;
            const silverBefore = app.inventory.count('ammo_silver');

            // Accept Blood Beast (BLOOM) bounty via UI button!
            const acceptBtn = document.querySelector('[data-accept-bounty="bounty_beast"]');
            if (acceptBtn) acceptBtn.click();
            const activeAfterAccept = app.director.activeBountyId;
            const spawnedTarget = app.director.enemies.find(e => e.bountyId === 'bounty_beast');

            // Close modal briefly to check active HUD bounty ribbon!
            ww.closeLedger();
            app.hud.renderFrame(0.016, {
                director: app.director, weapons: app.weapons, inventory: app.inventory,
                playerPos: app.player.pos, yaw: app.player.yaw, timeStr: '10:25 AM',
                regionName: 'Dustwater Crossing', interactPrompt: null, inDungeon: false,
                moveBob: 0, weaponLight: [1,1,1]
            });
            const ribbonVisible = !document.getElementById('hud-bounty-ribbon').classList.contains('hidden');

            // Slay the spawned bounty target & verify contract completes!
            let completedAfterKill = false;
            if (spawnedTarget) {
                const idx = app.director.enemies.indexOf(spawnedTarget);
                app.director.killEnemy(idx, app.stateStore, app.rpg, null);
                completedAfterKill = app.director.bounties.bounty_beast.status === 'completed';
            }

            // Re-open Bounty Board & Claim reward!
            ww.openBountyBoard();
            const claimBtn = document.querySelector('[data-claim-bounty="bounty_beast"]');
            if (claimBtn) claimBtn.click();
            const claimedStatus = app.director.bounties.bounty_beast.status;
            const goldGain = app.director.gold - goldBefore;
            const silverGain = app.inventory.count('ammo_silver') - silverBefore;
            ww.closeLedger();

            return {
                tabOpen, postersCount, activeAfterAccept,
                targetSpawned: !!spawnedTarget,
                ribbonVisible, completedAfterKill, claimedStatus,
                goldGain, silverGain,
                pass: tabOpen && postersCount >= 6 && activeAfterAccept === 'bounty_beast'
                      && !!spawnedTarget && ribbonVisible && completedAfterKill
                      && claimedStatus === 'claimed' && goldGain >= 180 && silverGain >= 18
            };
        }""")
        results["M03_bounty_board_loop"] = m03

        # ---- M04: Authentic BLOOM Cosmic Horrors & Tchernobog Boss + DRLA Hell's Reign Relic ----
        m04 = page.evaluate("""() => {
            const ww = window.__WEIRD_WEST__;
            const app = ww._app;
            // Stage a crisp golden-afternoon close-up BLOOM Bestiary showcase!
            app.minuteOfDay = 15 * 60 + 20;
            app.hud.toastTimer = 0; // clear previous toast for crisp visual framing
            ww.moveTo(42, -55, 0);
            app.director.enemies = [];
            const beast = ww.spawnEnemyKind('bloom_beast', 37.8, -62.5, false);
            const phantasm = ww.spawnEnemyKind('bloom_phantasm', 46.2, -62.4, false);
            const gargoyle = ww.spawnEnemyKind('bloom_gargoyle', 45.0, -66.0, false);
            const tchernobog = ww.spawnEnemyKind('bloom_tchernobog', 41.6, -65.5, true);
            beast.atkPoseTimer = 1.8;
            tchernobog.atkPoseTimer = 1.8;
            ww.aimAt(42.0, tchernobog.wy + 2.0, -64.5);

            // Also verify claiming Tchernobog bounty grants DRLA Hell's Reign Relic + unlocks Winchester!
            app.director.bounties.bounty_tchernobog.status = 'completed';
            const claimRes = ww.claimBounty('bounty_tchernobog');
            const hasDrlaRelic = app.inventory.has('wep_drla_hells_reign');
            const unlockedWinch = app.inventory.has('wep_winchester');

            return {
                beastArch: beast.archetype?.id || beast.archetypeId || null,
                phantasmArch: phantasm.archetype?.id || phantasm.archetypeId || null,
                gargoyleArch: gargoyle.archetype?.id || gargoyle.archetypeId || null,
                tchernobogBoss: !!tchernobog.boss,
                tchernobogHp: tchernobog.maxHp,
                tchernobogH: tchernobog.h,
                claimOk: claimRes.ok,
                hasDrlaRelic,
                unlockedWinch,
                pass: beast.kind === 'bloom_beast' && phantasm.kind === 'bloom_phantasm'
                      && gargoyle.kind === 'bloom_gargoyle' && tchernobog.kind === 'bloom_tchernobog'
                      && !!tchernobog.boss && tchernobog.maxHp >= 400
                      && hasDrlaRelic && unlockedWinch
            };
        }""")
        page.wait_for_timeout(450)
        page.screenshot(path=os.path.join(SHOT_DIR, "04_cosmic_horror_encounter.jpg"), type="jpeg", quality=85)
        results["M04_cosmic_horrors_and_relic"] = m04

        # ---- M05: Braced Mine Adit Headframe + ChunkStreamer Synchronous Inner-Ring Teleport ----
        page.evaluate("""() => {
            const ww = window.__WEIRD_WEST__;
            const app = ww._app;
            app.minuteOfDay = 11 * 60 + 0;
            app.hud.toastTimer = 0;
            // Black Hollow Silver Mine is at (105, -165); West headframe is at (99.2, -161.4)!
            ww.moveTo(104.5, -151.5, 0);
            ww.aimAt(101.2, app.player.pos.y + 2.8, -163.0);
        }""")
        page.wait_for_timeout(500)
        page.screenshot(path=os.path.join(SHOT_DIR, "05_mine_headframe_braced.jpg"), type="jpeg", quality=85)

        m05 = page.evaluate("""() => {
            const app = window.__WEIRD_WEST__._app;
            // Clear existing chunks, teleport abruptly to far extreme corner lake_sw (-420, 420)
            // and invoke a SINGLE streamer.update() call (no flushQueue!) to prove instant >=9 ring!
            app.streamer.chunks.clear();
            app.streamer.loadQueue = [];
            const sc = app.streamer.streaming.worldToScene(-420, 420);
            app.streamer.update(sc.x, sc.z, 0, 0, 2);
            const loadedAfterSingleStep = app.streamer.chunks.size;
            return {
                loadedAfterSingleStep,
                pass: loadedAfterSingleStep >= 9
            };
        }""")
        results["M05_mine_and_teleport_ring"] = m05

        # ---- M06: Multi-Resolution RDR HUD Zero-Overlap Proof (1024x768, 1280x720, 1920x1080) ----
        hud_checks = []
        # Return to Dustwater and set an active bounty so ALL HUD components are visible!
        page.evaluate("""() => {
            const ww = window.__WEIRD_WEST__;
            ww._app.minuteOfDay = 10 * 60 + 30;
            ww.moveTo(-2.5, 4.5, 0);
            ww.aimAt(-13.5, 3.2, -6.5);
            ww.acceptBounty('bounty_phantasm');
        }""")
        for vw, vh in [(1024, 768), (1280, 720), (1920, 1080)]:
            page.set_viewport_size({"width": vw, "height": vh})
            page.wait_for_timeout(300)
            chk = page.evaluate("""([vw, vh]) => {
                const ids = ['hud-vitals', 'hud-hotbar', 'hud-weapon-plate', 'hud-region-banner', 'hud-bounty-ribbon'];
                const rects = {};
                let outOfBounds = [];
                for (const id of ids) {
                    const el = document.getElementById(id);
                    if (!el || el.classList.contains('hidden')) continue;
                    const r = el.getBoundingClientRect();
                    rects[id] = { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) };
                    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) outOfBounds.push(id);
                }
                const keys = Object.keys(rects);
                const overlaps = [];
                for (let i = 0; i < keys.length; i++) {
                    for (let j = i + 1; j < keys.length; j++) {
                        const a = rects[keys[i]], b = rects[keys[j]];
                        if (a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t) {
                            overlaps.push([keys[i], keys[j]]);
                        }
                    }
                }
                const hasCylSvg = !!document.querySelector('.wp-cyl-svg');
                return { vw, vh, outOfBounds, overlaps, hasCylSvg, pass: outOfBounds.length === 0 && overlaps.length === 0 && hasCylSvg };
            }""", [vw, vh])
            hud_checks.append(chk)
            if vw == 1024:
                page.screenshot(path=os.path.join(SHOT_DIR, "06_hud_1024x768_clean.jpg"), type="jpeg", quality=85)

        results["M06_hud_multires_zero_overlap"] = {
            "checks": hud_checks,
            "pass": all(c["pass"] for c in hud_checks),
        }

        # ---- M08: Multi-Mod Authentic Overhaul Integration (10+ Mods, TERRAIN_FS, HD Bleeding, DRLA Assemblies) ----
        m08 = page.evaluate("""async () => {
            const app = window.__WEIRD_WEST__._app;
            const eq = await import('/openworld/gameplay/equipmentAndMods.js');
            const di = await import('/openworld/gameplay/doomInfiniteDirector.js');
            const requiredTex = [
                'bloom_reaper_w1', 'bloom_cacoyle_w1', 'ashes_raider_w1',
                'bd_torch_red', 'bd_spark', 'bd_casing',
                'hd_tactical_vest', 'hd_ammo_355', 'hd_ammo_776',
                'drla_armor_green', 'drla_armor_blue', 'drla_boots_steel', 'drla_boots_tactical',
                'dfu_dungeon_stone', 'dfu_statue_bronze', 'dfu_village_banner',
                'dbp30_gun_rack', 'dbp30_ok_corral', 'dbp30_vault_safe', 'dbp30_wanted_wall',
                'saloon_carpet', 'saloon_floor', 'badlands_rock', 'bloom_occult_arch', 'ashes_warn_sign'
            ];
            const missingKeys = requiredTex.filter(k => !app.renderer.textures.has(k));

            // Verify Hideous Destructor bleeding infliction + bandage sealing + HUD badge
            app.director.hp = 85;
            app.director.bleedRate = 0;
            app.director.applyPlayerDamage(16, 'gunfire');
            const bledAfterHit = app.director.bleedRate > 0;
            app.hud.renderFrame(0.016, {
                director: app.director, weapons: app.weapons, inventory: app.inventory,
                playerPos: app.player.pos, yaw: app.player.yaw, timeStr: '10:35 AM',
                regionName: 'Dustwater Crossing', interactPrompt: null, inDungeon: false,
                moveBob: 0, weaponLight: [1,1,1]
            });
            const hudShowsBleed = document.getElementById('hud-vitals').textContent.includes('BLEEDING');
            const bandRes = app.director.applyBandage(app.inventory);
            const bleedCleared = app.director.bleedRate === 0 && bandRes.ok;

            // Verify new DRLA 1.1.5 assemblies, armors & new enemy roster
            const newAssemblies = ['drla_elephant_gun', 'drla_shredder_coachgun', 'drla_silenced_revolver']
                .every(id => eq.WEAPON_ASSEMBLIES.some(a => a.id === id));
            const newArmors = !!eq.ARMOR_CATALOG.ashes_scavenger_mail && !!eq.ARMOR_CATALOG.hd_tactical_cuirass;
            const newEnemies = ['bloom_reaper', 'bloom_cacoyle', 'ashes_raider'].every(k => !!di.ENEMY_TYPES[k]);

            return {
                totalTextures: app.renderer.textures.size,
                missingKeys,
                bledAfterHit,
                hudShowsBleed,
                bleedCleared,
                newAssemblies,
                newArmors,
                newEnemies,
                pass: app.renderer.textures.size >= 385 && missingKeys.length === 0
                      && bledAfterHit && hudShowsBleed && bleedCleared
                      && newAssemblies && newArmors && newEnemies
            };
        }""")
        results["M08_overhaul_cross_mod_integration"] = m08

        browser.close()

    # Build a 2x3 Visual Inspection Contact Sheet (outside git!)
    shot_files = [
        ("01_dustwater_mainstreet_hud.jpg", "1. Dustwater Main St · BLOOM Lamps · 3D Fistful Bounty Board"),
        ("02_saloon_interior_walkin.jpg",   "2. Saloon Interior · Fistful Doors/Bottles · BLOOM Chandelier"),
        ("03_bounty_board_ui.jpg",          "3. Interactive Bounty Board (Authentic BLOOM & DRLA Assets)"),
        ("04_cosmic_horror_encounter.jpg",  "4. BLOOM Horrors: Beast · Phantasm · Gargoyle · Tchernobog"),
        ("05_mine_headframe_braced.jpg",    "5. Braced Mine Headframe Winch Derrick (Zero Floating)"),
        ("06_hud_1024x768_clean.jpg",       "6. RDR Brass/Leather HUD at 1024x768 (Zero Overlap)"),
    ]
    cw, ch = 560, 315
    sheet = Image.new("RGB", (cw * 2 + 24, ch * 3 + 108), (18, 12, 8))
    dr = ImageDraw.Draw(sheet)
    for idx, (fname, title) in enumerate(shot_files):
        fpath = os.path.join(SHOT_DIR, fname)
        if not os.path.exists(fpath):
            continue
        im = Image.open(fpath).convert("RGB").resize((cw, ch), Image.Resampling.LANCZOS)
        col = idx % 2
        row = idx // 2
        ox = 8 + col * (cw + 8)
        oy = 8 + row * (ch + 32)
        sheet.paste(im, (ox, oy))
        dr.rectangle([ox, oy + ch, ox + cw, oy + ch + 24], fill=(28, 18, 10))
        dr.text((ox + 8, oy + ch + 6), title, fill=(244, 212, 134))
    sheet_path = "/opt/cowboy-work/master_directive_qa_sheet.jpg"
    sheet.save(sheet_path, "JPEG", quality=88)

    results["console_errors"] = errors
    passed = sum(1 for k, v in results.items() if isinstance(v, dict) and v.get("pass"))
    total = sum(1 for k, v in results.items() if isinstance(v, dict) and "pass" in v)
    all_ok = (passed == total) and len(errors) == 0

    print(json.dumps(results, indent=2))
    print(f"\nMASTER DIRECTIVE SUITE: {passed}/{total} PASS | console_errors={len(errors)} | sheet={sheet_path}")
    sys.exit(0 if all_ok else 1)


if __name__ == "__main__":
    run_suite()
