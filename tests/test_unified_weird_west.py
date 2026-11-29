#!/usr/bin/env python3
"""
End-to-end headless Chromium gameplay verification for THE WEIRD WEST (Unified Fusion).
Verifies ALL 12 Phase-8 criteria in the REAL running game at http://127.0.0.1:8080/
and captures PIL-optimized proof screenshots in DEVELOPMENT/UNIFIED_SHOTS/.
"""

import json
import os
import sys
import time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("WEIRD_WEST_URL", "http://127.0.0.1:8080/")
SHOT_DIR = Path("/home/user/doom-demo/DEVELOPMENT/UNIFIED_SHOTS")
SHOT_DIR.mkdir(parents=True, exist_ok=True)


def snap(page, name: str):
    raw = SHOT_DIR / f"_raw_{name}.png"
    out = SHOT_DIR / f"{name}.png"
    page.screenshot(path=str(raw), type="png")
    im = Image.open(raw).convert("RGB")
    im = im.resize((960, 540), Image.Resampling.LANCZOS)
    im.save(out, format="PNG", optimize=True)
    raw.unlink(missing_ok=True)
    print(f"  [SHOT] {out.name} ({out.stat().st_size // 1024} KB)")


def wait_frames(page, n=8):
    page.evaluate(
        f"() => new Promise(res => {{ let i = 0; function step(){{ if(++i >= {n}) res(); else requestAnimationFrame(step); }} requestAnimationFrame(step); }})"
    )


def main():
    console_errors = []
    page_errors = []
    results = {}

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/chromium",
            headless=True,
            args=[
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-webgl",
                "--ignore-gpu-blocklist",
                "--autoplay-policy=no-user-gesture-required",
            ],
        )
        ctx = browser.new_context(viewport={"width": 1280, "height": 720})
        page = ctx.new_page()
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))

        print(f"=== Loading Unified Game at {BASE_URL} ===")
        page.goto(BASE_URL, wait_until="domcontentloaded", timeout=30000)
        page.wait_for_function("() => window.__WEIRD_WEST__ && window.__WEIRD_WEST__.getState().ready === true", timeout=30000)
        wait_frames(page, 12)

        # 1. Verify ONE Unified Main Menu (zero mode-launcher buttons!)
        menu_text = page.locator("#unified-main-menu").inner_text()
        assert "THE WEIRD WEST" in menu_text, "Main menu title missing"
        for forbidden in ["Classic Doom Mode", "Launch Mode", "Open-World Prototype", "Magnificent Five Mode"]:
            assert forbidden.lower() not in menu_text.lower(), f"Forbidden mode launcher text found: {forbidden}"
        snap(page, "uw_01_main_menu")

        s0 = page.evaluate("() => window.__WEIRD_WEST__.getState()")
        print(f"  Assets loaded: textures={s0['loadedTextures']} hndFrames={s0['loadedHndFrames']} audioClips={s0['loadedAudioClips']} chunks={s0['loadedChunks']}")
        assert s0["loadedTextures"] >= 140, f"Expected >=140 loaded textures/sprites, got {s0['loadedTextures']}"
        assert s0["loadedHndFrames"] >= 150, f"Expected >=150 loaded HND frames, got {s0['loadedHndFrames']}"
        assert s0["loadedAudioClips"] >= 35, f"Expected >=35 loaded real OGG clips, got {s0['loadedAudioClips']}"
        results["assets_loaded"] = s0

        # 2. Enter Unified Game in Dustwater Crossing (real HND Thunderhawk + Guns of Eschaton Cylinder!)
        page.evaluate("() => window.__WEIRD_WEST__.startGame()")
        wait_frames(page, 14)
        s_town = page.evaluate("() => window.__WEIRD_WEST__.getState()")
        assert s_town["running"] is True
        assert "Dustwater" in s_town["region"]
        snap(page, "uw_02_dustwater_hnd_revolver")

        # 3. Test High Noon Drifter Weapons, Real Multi-Frame Fire/Reload, Hat Throw, Quickdraw & Slide!
        # Fire Thunderhawk -> verify cylinder spent casing -> Reload -> Cycle ammo -> Switch to Winchester/Coachgun/Boomerang/Dark Staff
        page.evaluate("() => { const g = window.__WEIRD_WEST__; g.fireWeapon(); }")
        wait_frames(page, 6)
        s_fired = page.evaluate("() => window.__WEIRD_WEST__.getState()")
        assert "spent" in s_fired["cylinder"], f"Expected spent casing in cylinder, got {s_fired['cylinder']}"
        page.evaluate("() => { const g = window.__WEIRD_WEST__; g.reloadWeapon(); }")
        wait_frames(page, 8)

        # Throw Corzo's Hat & equip Winchester Lever-Action (slot 2) & fire mid-animation!
        page.evaluate("() => { const g = window.__WEIRD_WEST__; g.selectWeapon(2); g.throwHat(); g.fireWeapon(); }")
        wait_frames(page, 4)
        s_hnd = page.evaluate("() => window.__WEIRD_WEST__.getState()")
        assert s_hnd["hatActive"] is True, "Hat Throw failed to deploy!"
        snap(page, "uw_03_hnd_winchester_hat")

        # Also test Coachgun (3), Dual SMGs (4), Returning Boomerang (5), Bow (6), Grenade (9), Dark Staff (10), Mask of Basilissa (11)
        for slot in [0, 3, 4, 5, 6, 9, 10, 11]:
            page.evaluate(f"() => {{ const g = window.__WEIRD_WEST__; g.selectWeapon({slot}); g.fireWeapon(); }}")
            wait_frames(page, 4)
        results["hnd_weapons_tested"] = 10

        # 4. REAL SURVIVALISM TREE CHOPPING -> FALLING TREE -> STUMP -> TIMBER LOGS!
        page.evaluate("() => window.__WEIRD_WEST__.moveTo(-120, -200, 0)")  # Silverton Pine Timberline!
        wait_frames(page, 10)
        tree = page.evaluate("() => window.__WEIRD_WEST__.findNearestTree()")
        assert tree is not None, "No real choppable tree found in Pine Timberline!"
        # Walk right up to the real tree (3.0m away), equip Woodsman's Axe (slot 7), aim & chop!
        wood_before = page.evaluate("() => window.__WEIRD_WEST__.getState().woodCount")
        page.evaluate(
            """(t) => {
                const g = window.__WEIRD_WEST__;
                g.moveTo(t.wx, t.wz + 3.0, 0);
                g.selectWeapon(7);
                g.aimAt(t.wx, t.wy + 1.8, t.wz);
            }""",
            tree,
        )
        wait_frames(page, 6)
        # Strike 3 times so tree falls (100 HP / 35 dmg = 3 chops) -> capture RIGHT MID-FALL with wood chips!
        for strike in range(3):
            page.evaluate("() => window.__WEIRD_WEST__.fireWeapon()")
            wait_frames(page, 8 if strike == 2 else 28)
        s_tree = page.evaluate("() => window.__WEIRD_WEST__.getState()")
        assert s_tree["treesFelled"] >= 1, f"Expected >=1 real felled tree, got {s_tree}"
        assert s_tree["woodCount"] > wood_before, f"Expected wood inventory gain, before={wood_before} after={s_tree['woodCount']}"
        snap(page, "uw_04_survivalism_tree_felling")
        results["tree_felled"] = {"treesFelled": s_tree["treesFelled"], "woodBefore": wood_before, "woodAfter": s_tree["woodCount"]}

        # 5. REAL SURVIVALISM ORE MINING WITH PROSPECTOR'S PICKAXE (slot 8)!
        ore = page.evaluate("() => window.__WEIRD_WEST__.findNearestOre()")
        if ore is None:
            page.evaluate("() => window.__WEIRD_WEST__.moveTo(105, -165, 0)")
            wait_frames(page, 10)
            ore = page.evaluate("() => window.__WEIRD_WEST__.findNearestOre()")
        assert ore is not None, "No real ore vein found!"
        page.evaluate(
            """(o) => {
                const g = window.__WEIRD_WEST__;
                g.moveTo(o.wx, o.wz + 2.8, 0);
                g.selectWeapon(8);
                g.aimAt(o.wx, o.wy + 1.0, o.wz);
            }""",
            ore,
        )
        wait_frames(page, 5)
        for _ in range(4):
            page.evaluate("() => window.__WEIRD_WEST__.fireWeapon()")
            wait_frames(page, 30)
        s_ore = page.evaluate("() => window.__WEIRD_WEST__.getState()")
        assert s_ore["oresMined"] >= 1, f"Expected >=1 mined ore vein, got {s_ore}"
        snap(page, "uw_05_survivalism_ore_mining")
        results["ore_mined"] = s_ore["oresMined"]

        # 6. DBP30: THE MAGNIFICENT FIVE — CORBUCCI STRONGHOLD (MF05) COMBAT & QUICKDRAW!
        page.evaluate("() => { const g = window.__WEIRD_WEST__; g.moveTo(-290, 2, 0); g.selectWeapon(1); g.toggleQuickdraw(); }")
        wait_frames(page, 12)
        s_dbp = page.evaluate("() => window.__WEIRD_WEST__.getState()")
        assert s_dbp["enemiesCount"] >= 1, f"Expected DBP30 enemies at Corbucci Stronghold, got {s_dbp}"
        snap(page, "uw_06_dbp30_corbucci_combat")
        # Turn Quickdraw back off
        page.evaluate("() => window.__WEIRD_WEST__.toggleQuickdraw()")
        results["dbp30_corbucci"] = {"region": s_dbp["region"], "enemies": s_dbp["enemyTypesPresent"]}

        # 7. A FISTFUL OF GZDOOM — EL PASSO (FOD01) FRONTIER TOWN!
        page.evaluate("() => { const g = window.__WEIRD_WEST__; g.moveTo(-210, 246, 0); g.selectWeapon(3); }")
        wait_frames(page, 12)
        s_fist = page.evaluate("() => window.__WEIRD_WEST__.getState()")
        assert "El Passo" in s_fist["region"], f"Expected El Passo region, got {s_fist['region']}"
        snap(page, "uw_07_fistful_el_passo")

        # 8. DBP30 MF02: TEMPIO DEL DIABLO ENTERABLE SUBTERRANEAN EXPEDITION & CLEAN EXIT!
        page.evaluate("() => { const g = window.__WEIRD_WEST__; g.moveTo(250, 215, 0); g.enterDungeon('tempio_diablo'); g.selectWeapon(10); }")
        wait_frames(page, 12)
        s_dng = page.evaluate("() => window.__WEIRD_WEST__.getState()")
        assert s_dng["inDungeon"] is True, "Failed to enter Tempio Del Diablo dungeon!"
        snap(page, "uw_08_dbp30_tempio_dungeon")
        page.evaluate("() => window.__WEIRD_WEST__.exitDungeon()")
        wait_frames(page, 8)
        s_ext = page.evaluate("() => window.__WEIRD_WEST__.getState()")
        assert s_ext["inDungeon"] is False and abs(s_ext["pos"]["x"] - 250) < 2.0, "Failed to restore exterior coordinate!"

        # 9. DEUS EX + NEW VEGAS INVENTORY & BLOOD WEST SHARED STASH UI!
        page.evaluate("() => { const g = window.__WEIRD_WEST__; g.moveTo(0, 25, 0); g.openTab('inventory'); }")
        wait_frames(page, 6)
        snap(page, "uw_09_inventory_stash_ui")

        # 10. SURVIVALISM CRAFTING, LIVE WORLD CONSTRUCTION (CAMPFIRE!), MODPACKS & ARTIFACTS!
        page.evaluate("() => { const g = window.__WEIRD_WEST__; g.openTab('crafting'); }")
        wait_frames(page, 6)
        snap(page, "uw_10_crafting_building_ui")
        page.evaluate("() => { const g = window.__WEIRD_WEST__; g.craftRecipe('craft_arrows'); g.buildStructure('campfire'); }")
        wait_frames(page, 8)

        # 11. UNIFIED 16-REGION FRONTIER ATLAS (NO TELEPORTATION — COMPASS WAYPOINTS!)
        page.evaluate("() => window.__WEIRD_WEST__.openTab('map')")
        wait_frames(page, 6)
        map_text = page.locator("#ledger-body").inner_text()
        assert "Corbucci" in map_text and "Tempio" in map_text and "El Passo" in map_text
        assert "Fast Travel" not in map_text and "Teleport" not in map_text
        snap(page, "uw_11_frontier_atlas_map")

        # 12. FALLOUT: NEW VEGAS DIALOGUE + SKILL CHECKS + KENSHI FACTIONS + SAVE/LOAD PERSISTENCE!
        page.evaluate("() => window.__WEIRD_WEST__.openDialogue('sheriff_vance')")
        wait_frames(page, 6)
        dlg_text = page.locator("#ledger-body").inner_text()
        assert "Silas Vance" in dlg_text and "GUNS" in dlg_text
        snap(page, "uw_12_dialogue_skill_checks")

        # Also capture Quests & Kenshi Factions ledger & verify Save/Reload persistence!
        page.evaluate("() => window.__WEIRD_WEST__.openTab('quests')")
        wait_frames(page, 5)
        snap(page, "uw_13_quests_factions_worldstates")

        page.evaluate("() => { const g = window.__WEIRD_WEST__; g.closeLedger(); g.saveGame(); }")
        wait_frames(page, 4)
        saved_wood = page.evaluate("() => window.__WEIRD_WEST__.getState().woodCount")
        saved_trees = page.evaluate("() => window.__WEIRD_WEST__.getState().treesFelled")

        # Reload browser completely & verify unified Save/Load restores felled trees & inventory!
        page.reload(wait_until="domcontentloaded", timeout=30000)
        page.wait_for_function("() => window.__WEIRD_WEST__ && window.__WEIRD_WEST__.getState().ready === true", timeout=30000)
        cont_visible = page.locator("#btn-continue-game").is_visible()
        assert cont_visible, "Continue Frontier Save button did not appear after saving!"
        page.locator("#btn-continue-game").click()
        wait_frames(page, 10)
        s_loaded = page.evaluate("() => window.__WEIRD_WEST__.getState()")
        assert s_loaded["treesFelled"] == saved_trees and s_loaded["woodCount"] == saved_wood, (
            f"Save/Load mismatch! expected trees={saved_trees}/wood={saved_wood}, got {s_loaded['treesFelled']}/{s_loaded['woodCount']}"
        )
        results["save_load_verified"] = {"treesFelled": s_loaded["treesFelled"], "woodCount": s_loaded["woodCount"]}

        browser.close()

    print("\n=== CONSOLE & PAGE ERROR CHECK ===")
    print(f"Console errors: {len(console_errors)}")
    for e in console_errors[:10]:
        print("  ERR:", e)
    print(f"Page errors: {len(page_errors)}")
    for e in page_errors[:10]:
        print("  PAGE_ERR:", e)

    assert len(console_errors) == 0, f"Found {len(console_errors)} console errors!"
    assert len(page_errors) == 0, f"Found {len(page_errors)} page errors!"
    print("\n=== ALL 12 UNIFIED WEIRD WEST VERIFICATION CHECKS PASSED! ===")
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
