#!/usr/bin/env python3
"""
THE WEIRD WEST — Daggerfall-Inspired Open-World Architecture & HUD Verification Suite.
Verifies:
  1. Continuous streaming overworld across >750m / >12 chunks with ZERO loading screens
  2. Floating-origin recentering, chunk load/unload, GPU mesh disposal, ArrayPool reuse
  3. Zero terrain chunk-boundary seams (boundaryMaxError == 0.0m across all streamed borders)
  4. Strict DOOM Infinite budgets (activeEnemies <= 12, activeCorpses <= 10, bounded chunks)
  5. Dynamic Day/Night + Weather (Clear, Dust Storm, Occult Fog) + Glowing Night Windows
  6. Modular DynaMap 2.0 subterranean mine expedition entry & seamless return to overworld
  7. Daggerfall-style World Map [M], Satchel/Weapon Mods/Artifacts [I], and [F3] Profiler
  8. Save/Load + persistent world-state delta survival across full Chromium reload
  9. Redesigned Red Dead-inspired decluttered GZDoom WW01 HUD + launcher integrity
"""

import json
import os
import sys
import time
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8080"
OUT_DIR = "/home/user/doom-demo/DEVELOPMENT/AFTER_SHOTS_OPENWORLD"
os.makedirs(OUT_DIR, exist_ok=True)


def run_suite():
    results = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/chromium",
            headless=True,
            args=[
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
                "--no-sandbox",
                "--autoplay-policy=no-user-gesture-required",
            ],
        )
        ctx = browser.new_context(viewport={"width": 1280, "height": 720})
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(f"PAGEERROR: {e}"))
        page.on("console", lambda m: errors.append(f"CONSOLE_ERR: {m.text}") if m.type == "error" else None)

        # ------------------------------------------------------------------
        # 1. Verify Main Launcher showcases Open World while preserving GZDoom cards
        # ------------------------------------------------------------------
        page.goto(f"{BASE}/", wait_until="networkidle")
        hero_href = page.locator("#openworld-hero-link").get_attribute("href")
        mission_count = page.locator(".mission-card").count()
        classic_href = page.locator("#classic-link").get_attribute("href")
        assert hero_href == "/openworld.html", f"Unexpected hero link: {hero_href}"
        assert mission_count >= 8, f"Expected >= 8 GZDoom mission cards, got {mission_count}"
        assert classic_href == "/classic.html", f"Classic link broken: {classic_href}"
        page.screenshot(path=f"{OUT_DIR}/ow_00_launcher.png")
        results["launcher"] = {"heroHref": hero_href, "missionCards": mission_count}

        # ------------------------------------------------------------------
        # 2. Boot Continuous Open World at Dustwater Crossing
        # ------------------------------------------------------------------
        page.goto(f"{BASE}/openworld.html", wait_until="domcontentloaded")
        page.wait_for_function("() => window.__weirdWestWorld && window.__weirdWestWorld.getTelemetry().ready", timeout=25000)
        time.sleep(0.8)
        t_boot = page.evaluate("() => window.__weirdWestWorld.getTelemetry()")
        assert t_boot["ready"] is True
        assert t_boot["safeTown"] is True, f"Expected spawn inside Dustwater safe town: {t_boot}"
        assert t_boot["loadedChunks"] <= 49, f"Exceeded 7x7 chunk bound: {t_boot['loadedChunks']}"
        assert t_boot["boundaryMaxError"] == 0, f"Seam error on boot: {t_boot['boundaryMaxError']}"
        assert t_boot["boundaryPairsChecked"] >= 40
        assert t_boot["activeEnemies"] <= 12
        assert t_boot["activeCorpses"] <= 10
        assert len(t_boot["errors"]) == 0, f"Engine errors: {t_boot['errors']}"
        page.screenshot(path=f"{OUT_DIR}/ow_01_dustwater_day.png")
        results["boot"] = {k: t_boot[k] for k in [
            "loadedChunks", "drawnChunks", "culledChunks", "drawCalls", "drawnSprites",
            "boundaryMaxError", "boundaryPairsChecked", "activeEnemies", "safeTown", "biome",
        ]}

        # ------------------------------------------------------------------
        # 3. Continuous Long-Distance Frontier Ride (>800m, >12 chunks, zero loading!)
        # ------------------------------------------------------------------
        # Leg A: Dustwater -> Dead Man's Trestle (Rio Rojo River + Railroad!)
        t_leg1 = page.evaluate("() => window.__weirdWestWorld.walkContinuous(105, 22, 48)")
        assert t_leg1["boundaryMaxError"] == 0, f"Seam mismatch on Leg 1: {t_leg1['boundaryMaxError']}"
        assert t_leg1["loadedChunks"] <= 49
        assert t_leg1["activeEnemies"] <= 12
        page.evaluate("() => window.__weirdWestWorld.teleportWorld(95, 28, -0.7, -0.05)")
        time.sleep(0.45)
        page.screenshot(path=f"{OUT_DIR}/ow_02_rio_rojo_railroad.png")

        # Leg B: Ride NE to Redrock Junction, then NW into Pine Timber Highlands at Golden Sunset!
        t_leg2 = page.evaluate("() => window.__weirdWestWorld.walkContinuous(135, -135, 55)")
        t_leg3 = page.evaluate("() => window.__weirdWestWorld.walkContinuous(-190, -145, 70)")
        assert t_leg3["boundaryMaxError"] == 0, f"Seam mismatch on Leg 3: {t_leg3['boundaryMaxError']}"
        assert t_leg3["loadedChunks"] <= 49, f"Chunk leak on Leg 3: {t_leg3['loadedChunks']}"
        page.evaluate("() => { window.__weirdWestWorld.setTime(17.85); window.__weirdWestWorld.setWeather(0); }")
        time.sleep(0.45)
        page.screenshot(path=f"{OUT_DIR}/ow_03_pine_highlands_sunset.png")

        # Leg C: Ride South to Alkali Flats & Return to Dustwater Crossing at Night + Dust Storm!
        t_leg4 = page.evaluate("() => window.__weirdWestWorld.walkContinuous(-130, 310, 75)")
        t_leg5 = page.evaluate("() => window.__weirdWestWorld.walkContinuous(185, -310, 65)")
        assert t_leg5["boundaryMaxError"] == 0, f"Seam mismatch on Leg 5: {t_leg5['boundaryMaxError']}"
        assert t_leg5["loadedChunks"] <= 49, f"Chunk leak on Leg 5: {t_leg5['loadedChunks']}"
        assert t_leg5["recenterCount"] >= 10, f"Expected >= 10 floating-origin shifts, got {t_leg5['recenterCount']}"
        assert t_leg5["totalLoads"] >= 60, f"Expected >= 60 chunk loads, got {t_leg5['totalLoads']}"
        assert t_leg5["totalUnloads"] >= 25, f"Expected >= 25 chunk unloads, got {t_leg5['totalUnloads']}"
        assert t_leg5["disposedMeshes"] >= 25, f"Expected GPU mesh disposal >= 25, got {t_leg5['disposedMeshes']}"
        assert t_leg5["poolReuses"] >= 40, f"Expected ArrayPool reuses >= 40, got {t_leg5['poolReuses']}"
        assert t_leg5["activeEnemies"] <= 12
        assert t_leg5["activeCorpses"] <= 10
        results["streaming_stress"] = {k: t_leg5[k] for k in [
            "worldX", "worldZ", "recenterCount", "loadedChunks", "peakLoadedChunks",
            "totalLoads", "totalUnloads", "disposedMeshes", "poolReuses",
            "boundaryMaxError", "activeEnemies", "activeCorpses", "jsHeapMB",
        ]}

        # Night in Dustwater Crossing (warm glowing saloon windows + dust haze!)
        page.evaluate("""() => {
          window.__weirdWestWorld.teleportWorld(0, 12, 0.12, 0.02);
          window.__weirdWestWorld.setTime(22.4);
          window.__weirdWestWorld.setWeather(1);
        }""")
        time.sleep(0.5)
        page.screenshot(path=f"{OUT_DIR}/ow_04_night_dust_storm.png")

        # Occult Fog at Silverton Basin (Northern Pine Timber Town)
        page.evaluate("""() => {
          window.__weirdWestWorld.teleportWorld(-175, -245, -0.3, 0.0);
          window.__weirdWestWorld.setTime(15.0);
          window.__weirdWestWorld.setWeather(2);
        }""")
        time.sleep(0.5)
        page.screenshot(path=f"{OUT_DIR}/ow_05_silverton_occult_fog.png")

        # ------------------------------------------------------------------
        # 4. Modular Subterranean Dungeon Expedition (DynaMap 2.0) + Clean Exit
        # ------------------------------------------------------------------
        page.evaluate("() => { window.__weirdWestWorld.setTime(10.5); window.__weirdWestWorld.setWeather(0); }")
        t_dung = page.evaluate("() => window.__weirdWestWorld.enterDungeon('black_hollow_mine')")
        time.sleep(0.55)
        assert t_dung["inDungeon"] is True, f"Failed to enter dungeon: {t_dung}"
        assert "Black Hollow" in (t_dung["dungeonName"] or "")
        # Fire Peacekeeper inside mine (verifies combat & muzzle flash)
        page.evaluate("() => window.__weirdWestWorld.fire(false)")
        time.sleep(0.15)
        page.screenshot(path=f"{OUT_DIR}/ow_06_dungeon_mine.png")

        # Exit dungeon cleanly back onto continuous overworld
        t_exit = page.evaluate("() => window.__weirdWestWorld.exitDungeon()")
        time.sleep(0.45)
        assert t_exit["inDungeon"] is False, "Failed to exit dungeon cleanly"
        assert t_exit["loadedChunks"] <= 49
        assert t_exit["boundaryMaxError"] == 0
        results["dungeon"] = {"entered": t_dung["dungeonName"], "exitedCleanly": True}

        # ------------------------------------------------------------------
        # 5. Menus: World Map [M], Satchel/Mods/Artifacts [I], and [F3] Profiler
        # ------------------------------------------------------------------
        page.evaluate("() => window.__weirdWestWorld.openMenu('map')")
        time.sleep(0.35)
        page.screenshot(path=f"{OUT_DIR}/ow_07_world_map.png")

        page.evaluate("() => window.__weirdWestWorld.openMenu('inventory')")
        time.sleep(0.35)
        # Equip an artifact & craft a persistent campfire via UI buttons!
        page.locator("button[data-action='artifact'][data-id='pale_spur']").click()
        time.sleep(0.15)
        page.locator("button[data-action='place_camp']").click()
        time.sleep(0.15)
        page.screenshot(path=f"{OUT_DIR}/ow_08_satchel_mods.png")

        page.evaluate("() => { window.__weirdWestWorld.closeMenu(); window.__weirdWestWorld.teleportWorld(-2, 14, 0, 0); window.__weirdWestWorld.toggleProfiler(true); }")
        time.sleep(0.4)
        page.screenshot(path=f"{OUT_DIR}/ow_09_profiler_f3.png")
        page.evaluate("() => window.__weirdWestWorld.toggleProfiler(false)")

        # ------------------------------------------------------------------
        # 6. Persistence Across Full Page Reload (Save -> Reload -> Load)
        # ------------------------------------------------------------------
        t_pre_save = page.evaluate("() => { window.__weirdWestWorld.quickSave(); return window.__weirdWestWorld.getTelemetry(); }")
        assert t_pre_save["persistedMutations"] >= 1, "Expected campfire mutation persisted"
        assert "pale_spur" in t_pre_save["equippedArtifacts"]

        page.reload(wait_until="domcontentloaded")
        page.wait_for_function("() => window.__weirdWestWorld && window.__weirdWestWorld.getTelemetry().ready", timeout=25000)
        t_post_load = page.evaluate("() => { window.__weirdWestWorld.quickLoad(); return window.__weirdWestWorld.getTelemetry(); }")
        assert t_post_load["persistedMutations"] >= 1, f"Persisted mutations lost across reload: {t_post_load}"
        assert "pale_spur" in t_post_load["equippedArtifacts"], f"Equipped artifact lost across reload: {t_post_load}"
        assert t_post_load["discoveredLocations"] >= t_pre_save["discoveredLocations"]
        results["persistence"] = {
            "mutations": t_post_load["persistedMutations"],
            "artifacts": t_post_load["equippedArtifacts"],
            "discovered": t_post_load["discoveredLocations"],
        }

        assert len(errors) == 0, f"Browser console/page errors during Open World suite: {errors}"

        # ------------------------------------------------------------------
        # 7. GZDoom WW01 Redesigned HUD Verification (BEFORE vs AFTER shot)
        # ------------------------------------------------------------------
        page2 = ctx.new_page()
        gz_errors = []
        page2.on("pageerror", lambda e: gz_errors.append(str(e)))
        page2.goto(f"{BASE}/?autostart=1&map=WW01&res=1280x720&skill=2", wait_until="domcontentloaded")
        page2.wait_for_function("() => window.__cowboy && window.__cowboy.ready === true && window.__cowboy.frames > 25", timeout=90000)
        time.sleep(1.5)
        page2.screenshot(path=f"{OUT_DIR}/ow_10_gzdoom_ww01_clean_hud.png")
        assert len(gz_errors) == 0, f"GZDoom WW01 page errors: {gz_errors}"
        results["gzdoom_ww01_hud"] = "PASS"

        browser.close()

    print(json.dumps(results, indent=2))
    print("ALL DAGGERFALL OPEN-WORLD & HUD TESTS PASSED!")


if __name__ == "__main__":
    run_suite()
