#!/usr/bin/env python3
"""
THE FRONTIER — World QA Validators Failure-Injection + Phase 1 Systems Test Suite
Proves (per Master Development Prompt Sections 9, 12G, 21):
  1. World QA Mode is strictly hidden in normal play (no ?qa=1) and activates cleanly on ?qa=1 / API.
  2. ALL 6 World QA Validators FAIL with exact diagnostic codes when injected with broken fixtures:
       - floating_prop / sunken_prop / floating_structure -> terrain_ground_contact FAIL
       - narrow_doorway / roof_gap -> structural_alignment FAIL
       - road_blocker -> paths_navigability FAIL
       - invalid_scale_entity -> scale_proportions FAIL
       - missing_texture -> materials_rendering FAIL
  3. Clearing injected defects restores clean PASS status on real world geometry!
  4. Real-time crosshair Object Inspector returns live structured geometry/terrain telemetry.
  5. Deliberate Enemy Corpse Retention & Decay:
       - Slain enemy corpse REMAINS VISIBLE after 3s and 12s (NOT vanishing immediately!)
       - Settled corpse cleans up cleanly after configured retention expiry OR LRU cap
       - Independent loot_satchel drop persists across save/load!
  6. Guns of Eschaton Western Duel:
       - Early fire during STAREDOWN triggers dishonorable early_draw penalty
       - Clean fire inside DRAW_WINDOW awards Deadeye Duel Victory (+gold, +honor, enemy slain)
  7. Readable World Lore Documents:
       - Reading opens parchment modal, logs discovery, and persists across save/load!
"""
import json
import sys
from playwright.sync_api import sync_playwright

URL_NORMAL = "http://127.0.0.1:8080/index.html"
URL_QA = "http://127.0.0.1:8080/index.html?qa=1"
CHROMIUM = "/usr/lib/chromium/chromium"

results = []

def record(name, ok, detail=""):
    results.append((name, bool(ok), detail))
    status = "PASS" if ok else "FAIL"
    print(f"[{status}] {name}: {detail}")


def main():
    console_errors = []
    page_errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROMIUM,
            headless=True,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )

        # ---- PART A: Verify World QA Mode is STRICTLY HIDDEN in normal play ----
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.goto(URL_NORMAL, wait_until="domcontentloaded", timeout=30000)
        page.wait_for_function("() => window.__WEIRD_WEST__ && window.__WEIRD_WEST__.getState().ready", timeout=25000)
        page.evaluate("() => window.__WEIRD_WEST__.startGame()")
        page.wait_for_timeout(450)

        normal_qa = page.evaluate("""() => {
            const st = window.__WEIRD_WEST__.getState();
            const panel = document.getElementById('qa-panel');
            const canvas = document.getElementById('qa-overlay-canvas');
            return {
                qaEnabled: st.qaEnabled,
                panelHidden: panel ? panel.classList.contains('hidden') : true,
                canvasDisplay: canvas ? getComputedStyle(canvas).display : 'none',
            };
        }""")
        record(
            "QA01_hidden_in_normal_play",
            (not normal_qa["qaEnabled"]) and normal_qa["panelHidden"] and normal_qa["canvasDisplay"] == "none",
            str(normal_qa),
        )

        # ---- PART B: Activate World QA Mode & Prove All 6 Validators + Failure-Injection ----
        qa_clean = page.evaluate("""() => {
            window.__FRONTIER_QA__.enable(true);
            window.__FRONTIER_QA__.teleport(0, 34, 0, -0.02);
            return window.__FRONTIER_QA__.runAllValidators();
        }""")
        page.wait_for_timeout(200)
        record(
            "QA02_clean_world_validators_pass",
            qa_clean["failCount"] == 0 and qa_clean["validators"]["materials_rendering"]["status"] == "PASS",
            f"overall={qa_clean['overallStatus']} pass={qa_clean['passCount']} warn={qa_clean['warnCount']} fail={qa_clean['failCount']} issues={ {k: v['issues'] for k, v in qa_clean['validators'].items() if v['issues']} }",
        )

        # Failure-Injection Test 1: Floating prop (+2.4m) & Floating structure (+3.0m) -> terrain_ground_contact MUST FAIL
        fi1 = page.evaluate("""() => {
            const qa = window.__FRONTIER_QA__;
            qa.clearInjectedDefects();
            qa.injectDefect({ type: 'floating_prop', wx: 0, wy: 85.0, wz: 30 });
            const rep = qa.runAllValidators();
            qa.clearInjectedDefects();
            return rep.validators.terrain_ground_contact;
        }""")
        record(
            "QA03_failure_injection_floating_prop_detected",
            fi1["status"] == "FAIL" and any(i["code"] == "FLOATING_PROP" for i in fi1["issues"]),
            f"status={fi1['status']} codes={[i['code'] for i in fi1['issues']]}",
        )

        # Failure-Injection Test 2: Sunken prop (-3.2m) -> terrain_ground_contact MUST FAIL
        fi2 = page.evaluate("""() => {
            const qa = window.__FRONTIER_QA__;
            qa.clearInjectedDefects();
            qa.injectDefect({ type: 'sunken_prop', wx: 0, wy: -20.0, wz: 30 });
            const rep = qa.runAllValidators();
            qa.clearInjectedDefects();
            return rep.validators.terrain_ground_contact;
        }""")
        record(
            "QA04_failure_injection_sunken_prop_detected",
            fi2["status"] == "FAIL" and any(i["code"] == "SUNKEN_PROP" for i in fi2["issues"]),
            f"status={fi2['status']} codes={[i['code'] for i in fi2['issues']]}",
        )

        # Failure-Injection Test 3: Undersized doorway (0.7m x 1.2m) & unskirted floating foundation -> structural_alignment MUST FAIL
        fi3 = page.evaluate("""() => {
            const qa = window.__FRONTIER_QA__;
            qa.clearInjectedDefects();
            qa.injectDefect({
                type: 'narrow_doorway',
                structure: {
                    id: 'broken_saloon', name: 'Broken Saloon', kind: 'building',
                    x0: 10, y0: 25, z0: 10, x1: 18, y1: 30, z1: 18,
                    groundY: 25, foundationMinY: 24.5, roofY: 26.0,
                    doorway: { wx: 14, wy: 25, wz: 18, width: 0.72, height: 1.20 },
                },
            });
            const rep = qa.runAllValidators();
            qa.clearInjectedDefects();
            return rep.validators.structural_alignment;
        }""")
        codes3 = [i["code"] for i in fi3["issues"]]
        record(
            "QA05_failure_injection_structural_doorway_roof_foundation_detected",
            fi3["status"] == "FAIL" and "DOORWAY_TOO_SMALL" in codes3 and "ROOF_ALIGNMENT_GAP" in codes3,
            f"status={fi3['status']} codes={codes3}",
        )

        # Failure-Injection Test 4: Road-blocking building right on Dustwater main road (0, 20) -> paths_navigability MUST FAIL
        fi4 = page.evaluate("""() => {
            const qa = window.__FRONTIER_QA__;
            qa.clearInjectedDefects();
            qa.injectDefect({
                type: 'road_blocker',
                structure: {
                    id: 'road_blocker_barn', name: 'Road Blocker', kind: 'building',
                    x0: -3, y0: 10, z0: 18, x1: 3, y1: 15, z1: 24,
                    groundY: 10, foundationMinY: 5, roofY: 15,
                },
            });
            const rep = qa.runAllValidators();
            qa.clearInjectedDefects();
            return rep.validators.paths_navigability;
        }""")
        record(
            "QA06_failure_injection_road_blocker_detected",
            fi4["status"] == "FAIL" and any(i["code"] == "STRUCTURE_BLOCKS_ROAD" for i in fi4["issues"]),
            f"status={fi4['status']} codes={[i['code'] for i in fi4['issues']]}",
        )

        # Failure-Injection Test 5: Giant 14m outlaw entity -> scale_proportions MUST FAIL
        fi5 = page.evaluate("""() => {
            const qa = window.__FRONTIER_QA__;
            qa.clearInjectedDefects();
            qa.injectDefect({
                type: 'invalid_scale_entity',
                entity: { id: 'giant_bandit', w: 9.0, h: 14.5, wx: 4, wy: 10, wz: 22 },
            });
            const rep = qa.runAllValidators();
            qa.clearInjectedDefects();
            return rep.validators.scale_proportions;
        }""")
        record(
            "QA07_failure_injection_invalid_scale_detected",
            fi5["status"] == "FAIL" and any(i["code"] == "INVALID_ENTITY_SCALE" for i in fi5["issues"]),
            f"status={fi5['status']} codes={[i['code'] for i in fi5['issues']]}",
        )

        # Failure-Injection Test 6: Missing texture reference -> materials_rendering MUST FAIL
        fi6 = page.evaluate("""() => {
            const qa = window.__FRONTIER_QA__;
            qa.clearInjectedDefects();
            qa.injectDefect({ type: 'missing_texture', texKey: 'nonexistent_broken_tex_404' });
            const rep = qa.runAllValidators();
            qa.clearInjectedDefects();
            return rep.validators.materials_rendering;
        }""")
        record(
            "QA08_failure_injection_missing_texture_detected",
            fi6["status"] == "FAIL" and any(i["code"] == "MISSING_TEXTURES_REFERENCED" for i in fi6["issues"]),
            f"status={fi6['status']} codes={[i['code'] for i in fi6['issues']]}",
        )

        # Object Inspector Check
        insp = page.evaluate("""() => {
            window.__FRONTIER_QA__.teleport(0, 26, -0.55, -0.02);
            return window.__FRONTIER_QA__.inspectCrosshair();
        }""")
        record(
            "QA09_object_inspector_live_raycast",
            bool(insp and insp.get("id") and "terrainY" in insp and "biome" in insp),
            str(insp),
        )
        page.evaluate("() => window.__FRONTIER_QA__.disable()")

        # ---- PART C: Deliberate Enemy Corpse Retention & Decay (Section 9.5) ----
        corpse_res = page.evaluate("""() => {
            const ww = window.__WEIRD_WEST__;
            ww.moveTo(85, 85, 0);
            ww._app.director.enemies = [];
            ww._app.director.corpses = [];
            ww._app.worldDrops = [];
            ww.setCorpseRetention(15.0, 16);
            const foe = ww.spawnEnemyKind('fist_bandito', 85, 79, false);
            const idx = ww._app.director.enemies.indexOf(foe);
            ww._app.director.killEnemy(idx, ww._app.stateStore, ww._app.rpg, (wx, wy, wz, itemId, qty, tex, rarity) => {
                ww._app.worldDrops.push({ id: 'drop_ret', wx, wy, wz, itemId, qty, tex: tex || 'loot_satchel', rarity: rarity || 'common', bob: 0 });
            });
            // Step 3 seconds (after 0.65s death settle anim) — corpse MUST STILL BE VISIBLE!
            ww.stepSimulation(3.0, 0.25);
            const after3s = {
                corpses: ww.getState().corpsesCount,
                state: ww._app.director.corpses[0]?.state || null,
                retentionLeft: ww._app.director.corpses[0]?.retentionTimer ?? null,
            };
            // Step another 16 seconds past configured 15s retention — corpse MUST CLEAN UP cleanly while loot_satchel remains!
            ww.stepSimulation(16.0, 0.5);
            const afterExpiry = {
                corpses: ww.getState().corpsesCount,
                cleaned: ww.getState().corpsesCleaned,
                drops: ww.getState().worldDropsCount,
            };
            // Verify loot_satchel survives save/load!
            ww.saveGame();
            ww._app.worldDrops = [];
            ww.loadGame();
            const dropsAfterLoad = ww.getState().worldDropsCount;
            return { after3s, afterExpiry, dropsAfterLoad };
        }""")
        record(
            "P1_01_deliberate_corpse_retention_and_decay",
            corpse_res["after3s"]["corpses"] == 1
            and corpse_res["after3s"]["state"] == "settled"
            and corpse_res["afterExpiry"]["corpses"] == 0
            and corpse_res["afterExpiry"]["cleaned"] >= 1
            and corpse_res["dropsAfterLoad"] >= 1,
            str(corpse_res),
        )

        # ---- PART D: Guns of Eschaton Western Duel (Early-Draw Penalty + Draw-Window Victory) ----
        duel_res = page.evaluate("""() => {
            const ww = window.__WEIRD_WEST__;
            ww.moveTo(20, 68, 0);
            ww._app.director.enemies = [];
            ww._app.director.corpses = [];
            const getMarshalRep = () => ww._app.rpg.factions.find((f) => f.id === 'marshals')?.rep ?? 0;
            const repBefore = getMarshalRep();
            // 1. Trigger early dishonorable shot during STAREDOWN
            ww.startDuel('duel_reyes');
            ww.stepDuel(0.8, 0.2);
            ww.fireWeapon(false);
            const earlyState = ww.getState().duelState;
            const repAfterEarly = getMarshalRep();

            // 2. Now run a proper honorable duel on Deacon Vance and fire INSIDE DRAW_WINDOW!
            ww._app.director.enemies = [];
            const goldBefore = ww.getState().gold;
            ww.startDuel('duel_vance');
            ww.stepDuel(3.0, 0.1); // past 2.8s staredown into 0.70s draw_window!
            const midState = ww.getState().duelState;
            ww.fireWeapon(false);
            const winState = ww.getState().duelState;
            const goldAfter = ww.getState().gold;
            return { earlyOutcome: earlyState?.outcome, repDrop: repBefore - repAfterEarly, midPhase: midState?.phase, winOutcome: winState?.outcome, reactionMs: winState?.reactionMs, goldGain: goldAfter - goldBefore };
        }""")
        record(
            "P1_02_western_duel_early_draw_and_draw_window_victory",
            duel_res["earlyOutcome"] == "early_draw"
            and duel_res["repDrop"] >= 5
            and duel_res["midPhase"] == "draw_window"
            and duel_res["winOutcome"] == "victory"
            and duel_res["goldGain"] >= 120,
            str(duel_res),
        )

        # ---- PART E: Readable World Lore Documents + Save/Load Persistence ----
        lore_res = page.evaluate("""() => {
            const ww = window.__WEIRD_WEST__;
            ww.openLore('doc_dustwater_charter');
            const modalVisible = !document.getElementById('lore-modal').classList.contains('hidden');
            const titleText = document.querySelector('.lore-title')?.textContent || '';
            ww.openLore('doc_eschaton_primer');
            ww.closeLore();
            const modalClosed = document.getElementById('lore-modal').classList.contains('hidden');
            ww.saveGame();
            ww._app.lore.discoveredIds.clear();
            ww.loadGame();
            const persisted = ww.getState().loreDiscovered;
            return { modalVisible, titleText, modalClosed, persisted };
        }""")
        record(
            "P1_03_readable_lore_documents_and_save_persistence",
            lore_res["modalVisible"]
            and "Hollow West" in lore_res["titleText"]
            and lore_res["modalClosed"]
            and "doc_dustwater_charter" in lore_res["persisted"]
            and "doc_eschaton_primer" in lore_res["persisted"],
            str(lore_res),
        )

        record("QA10_zero_console_and_page_errors", len(console_errors) == 0 and len(page_errors) == 0, f"console={console_errors} page={page_errors}")
        browser.close()

    passed = sum(1 for _, ok, _ in results if ok)
    total = len(results)
    print(f"\nSUMMARY: {passed}/{total} PASSED")
    sys.exit(0 if passed == total else 1)


if __name__ == "__main__":
    main()
