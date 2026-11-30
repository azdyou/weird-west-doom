#!/usr/bin/env python3
"""
THE FRONTIER — Deterministic 11-Location Visual & Geometry World QA Suite
Outputs:
  - artifacts/qa/shots/01..11_*.jpg (full 1280x720 screenshots across all key biomes, towns, forts, dungeons, combat, dusk & World QA Mode!)
  - artifacts/qa/world_qa_report.json (structured per-location validator results, pixel variance, renderer telemetry, console error counts)
"""
import json
import os
import sys
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8080/index.html"
CHROMIUM = "/usr/lib/chromium/chromium"
OUT_DIR = "/home/user/doom-demo/artifacts/qa"
SHOT_DIR = os.path.join(OUT_DIR, "shots")

LOCATIONS = [
    {"id": "01_spawn_dustwater_mainstreet", "label": "Dustwater Crossing Spawn / Main Street", "x": 0, "z": 34, "yaw": 0.0, "pitch": -0.02, "hour": 10.25, "weather": "sunny", "qa": False},
    {"id": "02_saloon_and_town_buildings", "label": "Dustwater Saloon, Bank & Boardwalk", "x": 4, "z": 12, "yaw": -0.68, "pitch": -0.02, "hour": 11.0, "weather": "sunny", "qa": False},
    {"id": "03_road_and_rail_junction", "label": "Frontier Road & Railroad Junction", "x": 38, "z": -18, "yaw": 0.95, "pitch": -0.06, "hour": 13.5, "weather": "sunny", "qa": False},
    {"id": "04_redrock_mesa_and_wilderness", "label": "Redrock Mesas & Desert Wilderness", "x": 165, "z": 78, "yaw": 0.45, "pitch": -0.03, "hour": 15.0, "weather": "sunny", "qa": False},
    {"id": "05_river_and_biome_transition", "label": "Rio Rojo River Crossing & Biome Blend", "x": -96, "z": 48, "yaw": -0.85, "pitch": -0.08, "hour": 14.0, "weather": "sunny", "qa": False},
    {"id": "06_corbucci_fort_and_watchtower", "label": "Corbucci Stronghold Fort & Watchtower", "x": -298.5, "z": -24.5, "yaw": 0.0, "pitch": 0.06, "hour": 12.0, "weather": "sunny", "qa": False},
    {"id": "07_black_hollow_mine_portal", "label": "Black Hollow Silver Mine Fortified Portal", "x": 105, "z": -149, "yaw": 0.0, "pitch": -0.01, "hour": 11.5, "weather": "sunny", "qa": False},
    {"id": "08_obsidian_dungeon_interior", "label": "Subterranean Dungeon Interior", "dungeon": "black_hollow_mine", "hour": 12.0, "weather": "sunny", "qa": False},
    {"id": "09_combat_whip_parry_and_corpse", "label": "Combat + Retained Grounded Corpse", "combat_demo": True, "x": 0, "z": -56, "yaw": 0.0, "pitch": -0.05, "hour": 14.5, "weather": "sunny", "qa": False},
    {"id": "10_sunset_duel_staredown", "label": "Golden-Hour High Noon Western Duel", "duel_demo": True, "x": 12, "z": 97, "yaw": 0.0, "pitch": -0.01, "hour": 16.9, "weather": "sunny", "qa": False},
    {"id": "11_world_qa_mode_overlay", "label": "Developer-Only World QA Mode Inspector", "x": 0, "z": 32, "yaw": -0.32, "pitch": -0.04, "hour": 10.5, "weather": "sunny", "qa": True},
]


def measure_frame_pixels(jpg_bytes):
    img = Image.open(BytesIO(jpg_bytes)).convert("RGB")
    small = img.resize((160, 90))
    px = list(small.get_flattened_data() if hasattr(small, "get_flattened_data") else small.getdata())
    n = len(px)
    r_avg = sum(c[0] for c in px) / n
    g_avg = sum(c[1] for c in px) / n
    b_avg = sum(c[2] for c in px) / n
    lum = [(0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) for c in px]
    mean_l = sum(lum) / n
    std_l = (sum((v - mean_l) ** 2 for v in lum) / n) ** 0.5
    return {
        "meanRgb": [round(r_avg, 1), round(g_avg, 1), round(b_avg, 1)],
        "meanLuma": round(mean_l, 1),
        "stdLuma": round(std_l, 1),
        "nonBlank": std_l > 8.0 and mean_l > 8.0,
    }


def main():
    os.makedirs(SHOT_DIR, exist_ok=True)
    console_errors = []
    page_errors = []
    entries = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROMIUM,
            headless=True,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.goto(URL, wait_until="domcontentloaded", timeout=30000)
        page.wait_for_function("() => window.__WEIRD_WEST__ && window.__WEIRD_WEST__.getState().ready", timeout=25000)
        page.evaluate("() => window.__WEIRD_WEST__.startGame()")
        page.wait_for_timeout(500)

        for loc in LOCATIONS:
            # Reset dungeon/duel/qa cleanly between shots
            page.evaluate("""() => {
                const ww = window.__WEIRD_WEST__;
                if (ww.getState().inDungeon) ww.exitDungeon();
                ww.closeLore();
                document.getElementById('duel-banner')?.classList.add('hidden');
                ww._app.duel.active = null;
                window.__FRONTIER_QA__.disable();
            }""")

            if loc.get("dungeon"):
                page.evaluate("(id) => window.__WEIRD_WEST__.enterDungeon(id, 1)", loc["dungeon"])
                page.wait_for_timeout(450)
            else:
                page.evaluate(
                    "([x, z, yaw, pitch, hr, w]) => { window.__FRONTIER_QA__.teleport(x, z, yaw, pitch); window.__FRONTIER_QA__.setTime(hr); window.__FRONTIER_QA__.setWeather(w); }",
                    [loc["x"], loc["z"], loc["yaw"], loc["pitch"], loc["hour"], loc["weather"]],
                )
                page.wait_for_timeout(400)

            if loc.get("combat_demo"):
                page.evaluate("""() => {
                    const ww = window.__WEIRD_WEST__;
                    ww._app.director.enemies = [];
                    ww._app.director.corpses = [];
                    const f1 = ww.spawnEnemyKind('fist_bandito', -1.8, -63.5, false);
                    const f2 = ww.spawnEnemyKind('dbp_outlaw', 2.4, -65.5, false);
                    const idx = ww._app.director.enemies.indexOf(f1);
                    ww._app.director.killEnemy(idx, ww._app.stateStore, ww._app.rpg, (wx, wy, wz, itemId, qty, tex) => {
                        ww._app.worldDrops.push({ id: 'qa_drop', wx, wy, wz, itemId, qty, tex: tex || 'loot_satchel', bob: 0 });
                    });
                    ww.stepSimulation(1.5, 0.25);
                }""")
                page.wait_for_timeout(200)

            if loc.get("duel_demo"):
                page.evaluate("""() => {
                    const ww = window.__WEIRD_WEST__;
                    ww._app.director.enemies = [];
                    ww.startDuel('duel_reyes');
                    ww.stepDuel(1.3, 0.1);
                }""")
                page.wait_for_timeout(200)

            if loc.get("qa"):
                page.evaluate("""() => {
                    window.__FRONTIER_QA__.enable(true);
                    window.__FRONTIER_QA__.runAllValidators();
                }""")
                page.wait_for_timeout(250)

            # Run validators headlessly for EVERY location (without showing QA HUD unless loc.qa is True)
            val_report = page.evaluate("() => window.__FRONTIER_QA__.runAllValidators()")
            if not loc.get("qa"):
                page.evaluate("() => window.__FRONTIER_QA__.disable()")
                page.wait_for_timeout(80)

            shot_path = os.path.join(SHOT_DIR, f"{loc['id']}.jpg")
            jpg_bytes = page.screenshot(type="jpeg", quality=72)
            with open(shot_path, "wb") as f:
                f.write(jpg_bytes)
            pix = measure_frame_pixels(jpg_bytes)

            entry = {
                "id": loc["id"],
                "label": loc["label"],
                "screenshot": f"artifacts/qa/shots/{loc['id']}.jpg",
                "pixels": pix,
                "overallStatus": val_report["overallStatus"],
                "failCount": val_report["failCount"],
                "warnCount": val_report["warnCount"],
                "renderer": val_report["renderer"],
                "issues": {k: v["issues"] for k, v in val_report["validators"].items() if v["issues"]},
            }
            entries.append(entry)
            print(f"[{entry['overallStatus']}] {loc['id']} | nonBlank={pix['nonBlank']} stdLuma={pix['stdLuma']} DC={entry['renderer']['drawCalls']} TRIS={entry['renderer']['triangles']} fails={entry['failCount']} warns={entry['warnCount']}")
            if entry["issues"]:
                print(f"    issues: {json.dumps(entry['issues'])}")

        browser.close()

    total_fails = sum(e["failCount"] for e in entries)
    blank_frames = sum(1 for e in entries if not e["pixels"]["nonBlank"])
    summary = {
        "locationsCaptured": len(entries),
        "totalValidatorFailures": total_fails,
        "blankFrames": blank_frames,
        "consoleErrors": console_errors,
        "pageErrors": page_errors,
        "entries": entries,
    }
    report_path = os.path.join(OUT_DIR, "world_qa_report.json")
    with open(report_path, "w") as f:
        json.dump(summary, f, indent=2)
    print(f"\nWrote {report_path} | shots={len(entries)} totalFails={total_fails} blank={blank_frames} consoleErr={len(console_errors)} pageErr={len(page_errors)}")
    sys.exit(0 if total_fails == 0 and blank_frames == 0 and len(console_errors) == 0 and len(page_errors) == 0 else 1)


if __name__ == "__main__":
    main()
