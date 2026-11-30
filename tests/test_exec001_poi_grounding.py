#!/usr/bin/env python3
"""
EXECUTION ORDER 001 — Reproducible Regression Test for Systemic Defect #1:
  Procedural Regional POI Terrain Placement, Footprint Flattening & Structure Grounding
  (regionalPopulator.js + worldGen.js + settlementBuilder.js)

Tests:
  E01: Every RegionalPopulator POI across the 880x880 frontier sits inside world bounds,
       above WATER_LEVEL, clear of roads/railroads, and clear of LocationPrefabs.
  E02: Every RegionalPopulator POI has a graded terrain pad (<= 0.90m vertical span across
       its 6m footprint — ZERO cliffs cutting through cabins, mine portals, or chests).
  E03: addRealTimberCabin registers in ch.structures, extends slope-grounded stone foundation
       below lowest terrain corner, keeps floor above highest terrain corner (zero sand
       bleeding into cabin floors), and BoxBatchBuilder.addRotBox emits closed 6-face boxes
       including underside (zero transparent sky gap beneath rotated roofs).
  E04: Live visit to procedural Major & Secondary POI sites passes World QA validators with
       zero failures and zero console/page errors.
"""
import json
import sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8080/index.html"
CHROMIUM = "/usr/bin/chromium"


def main():
    console_errors = []
    page_errors = []
    results = []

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

        page.goto(URL, wait_until="networkidle", timeout=30000)
        page.wait_for_function("() => window.__WEIRD_WEST__ && window.__WEIRD_WEST__.getState && window.__WEIRD_WEST__.getState().ready", timeout=30000)
        page.evaluate("() => window.__WEIRD_WEST__.startGame()")

        # E01 & E02: Exhaustive scan of ALL RegionalPopulator POIs across the entire 880x880 frontier
        audit = page.evaluate("""async () => {
            const wc = await import('/openworld/world/worldConfig.js');
            const wg = await import('/openworld/world/worldGen.js');
            const rp = await import('/openworld/world/regionalPopulator.js');
            const lp = await import('/openworld/world/locationPrefabs.js');

            const prefabs = lp.getWorldPrefabInstances();
            const seen = new Set();
            const allPois = [];
            const boundsOrClearanceFails = [];
            const slopeSpanFails = [];
            let maxSpanSeen = 0;

            for (let cx = -7; cx <= 6; cx++) {
                for (let cz = -7; cz <= 6; cz++) {
                    for (const poi of rp.getProceduralPoisForChunk(cx, cz, 64)) {
                        if (seen.has(poi.id)) continue;
                        seen.add(poi.id);
                        allPois.push(poi);

                        const outOfBounds = Math.abs(poi.wx) > wc.WORLD_HALF - 28 || Math.abs(poi.wz) > wc.WORLD_HALF - 28;
                        const roadD = wg.sampleRoadDistance(poi.wx, poi.wz);
                        const railD = wg.sampleRailDistance(poi.wx, poi.wz);
                        const river = wg.sampleRiverInfo(poi.wx, poi.wz);

                        let prefabOverlap = null;
                        for (const pf of prefabs) {
                            const d = Math.hypot(poi.wx - pf.x, poi.wz - pf.z);
                            if (d < (poi.radius + pf.radius + 6)) {
                                prefabOverlap = { pfId: pf.id, dist: +d.toFixed(1) };
                                break;
                            }
                        }

                        // Sample 9 points across 6m build footprint (center + 4 cardinals + 4 corners)
                        const r = 6.0;
                        const pts = [
                            [0, 0], [-r, 0], [r, 0], [0, -r], [0, r],
                            [-r, -r], [r, -r], [-r, r], [r, r],
                        ];
                        const hs = pts.map(([ox, oz]) => wg.sampleWorldHeight(poi.wx + ox, poi.wz + oz));
                        const minH = Math.min(...hs);
                        const maxH = Math.max(...hs);
                        const span = +(maxH - minH).toFixed(2);
                        if (span > maxSpanSeen) maxSpanSeen = span;

                        if (outOfBounds || minH <= wc.WATER_LEVEL + 0.5 || roadD < 10.0 || railD < 10.0 || river.isWater || prefabOverlap) {
                            boundsOrClearanceFails.push({
                                id: poi.id, tier: poi.tier, wx: poi.wx, wz: poi.wz,
                                outOfBounds, minH: +minH.toFixed(2), roadD: +roadD.toFixed(1),
                                railD: +railD.toFixed(1), isWater: river.isWater, prefabOverlap,
                            });
                        }
                        if (span > 0.90) {
                            slopeSpanFails.push({
                                id: poi.id, tier: poi.tier, prefab: poi.prefab,
                                wx: poi.wx, wz: poi.wz, span, minH: +minH.toFixed(2), maxH: +maxH.toFixed(2),
                            });
                        }
                    }
                }
            }
            return {
                totalPois: allPois.length,
                maxSpanSeen,
                boundsOrClearanceFailsCount: boundsOrClearanceFails.length,
                boundsOrClearanceFails: boundsOrClearanceFails.slice(0, 8),
                slopeSpanFailsCount: slopeSpanFails.length,
                slopeSpanFails: slopeSpanFails.slice(0, 8),
                samplePois: allPois.filter(p => p.tier === 'major' || p.tier === 'secondary').slice(0, 6),
            };
        }""")

        record(
            "E01_regional_pois_bounds_water_road_rail_prefab_clearance",
            audit["totalPois"] >= 10 and audit["boundsOrClearanceFailsCount"] == 0,
            f"totalPois={audit['totalPois']} fails={audit['boundsOrClearanceFailsCount']} sample={audit['boundsOrClearanceFails'][:3]}",
        )
        record(
            "E02_regional_pois_graded_terrain_pads_span_le_0_90m",
            audit["totalPois"] >= 10 and audit["slopeSpanFailsCount"] == 0,
            f"maxSpan={audit['maxSpanSeen']}m fails={audit['slopeSpanFailsCount']} sample={audit['slopeSpanFails'][:3]}",
        )

        # E03: Verify addRealTimberCabin registers structures with slope grounding AND addRotBox emits 6 closed faces!
        cabin_check = page.evaluate("""async () => {
            const sb = await import('/openworld/world/settlementBuilder.js');
            const wg = await import('/openworld/world/worldGen.js');
            const a = window.__WEIRD_WEST__._app;

            // Load a chunk with a secondary POI containing a cabin (or inspect BoxBatchBuilder directly + live cabin)
            const targetPois = [];
            const rp = await import('/openworld/world/regionalPopulator.js');
            for (let cx = -5; cx <= 5; cx++) {
                for (let cz = -5; cz <= 5; cz++) {
                    for (const p of rp.getProceduralPoisForChunk(cx, cz, 64)) {
                        if (p.tier === 'secondary' && p.prefab !== 'occult_shrine') targetPois.push(p);
                    }
                }
            }

            let foundRegisteredCabins = 0;
            const cabinGroundIssues = [];
            for (const tp of targetPois.slice(0, 4)) {
                window.__WEIRD_WEST__.moveTo(tp.wx, tp.wz, 0);
                a.streamer.update(tp.wx, tp.wz);
                for (const ch of a.streamer.chunks.values()) {
                    for (const st of (ch.structures || [])) {
                        if (st.kind === 'cabin') {
                            foundRegisteredCabins++;
                            const corners = [
                                wg.sampleWorldHeight(st.x0, st.z0),
                                wg.sampleWorldHeight(st.x1, st.z0),
                                wg.sampleWorldHeight(st.x0, st.z1),
                                wg.sampleWorldHeight(st.x1, st.z1),
                            ];
                            const minH = Math.min(...corners);
                            const maxH = Math.max(...corners);
                            if ((st.foundationMinY ?? st.y0) > minH - 0.1 || (st.groundY ?? st.y0) < maxH - 0.18) {
                                cabinGroundIssues.push({ id: st.id, groundY: st.groundY, foundationMinY: st.foundationMinY, minH, maxH });
                            }
                        }
                    }
                }
            }

            // Direct structural check on addRealTimberCabin rotated on a synthetic steep slope & 6-face closed rotated box
            const fakeColliders = [];
            const fakeLights = [];
            const b = new sb.BoxBatchBuilder(0, 0);
            b.addRotBox('roof_shingle', 0, 3.0, 0, 2.0, 3.5, 2.0, 0.75, 0.35);
            const roofBucket = b.buckets.get('roof_shingle');
            const rotBoxQuadCount = roofBucket ? (roofBucket.vcount / 4) : 0; // Must be 6 (all 6 faces incl. underside!)

            sb.addRealTimberCabin(b, fakeColliders, fakeLights, 0, 0, 0.75);
            const cabinRegistered = b.structures.some(s => s.kind === 'cabin');
            const cabinCollidersCount = fakeColliders.length;

            return {
                targetPoisTested: Math.min(4, targetPois.length),
                foundRegisteredCabins,
                cabinGroundIssues,
                rotBoxQuadCount,
                cabinRegistered,
                cabinCollidersCount,
            };
        }""")
        record(
            "E03_timber_cabins_registered_grounded_and_closed_6face_rotbox",
            (
                cabin_check["rotBoxQuadCount"] == 6
                and cabin_check["cabinRegistered"]
                and cabin_check["foundRegisteredCabins"] >= 1
                and len(cabin_check["cabinGroundIssues"]) == 0
                and cabin_check["cabinCollidersCount"] >= 3
            ),
            json.dumps(cabin_check),
        )

        # E04: Live QA Validator pass at procedural Major & Secondary POI sites + zero console errors
        live_fails = []
        for sp in audit["samplePois"][:4]:
            res = page.evaluate("""([x, z]) => {
                window.__WEIRD_WEST__.moveTo(x, z + 12, 0);
                window.__WEIRD_WEST__.stepSimulation(0.25, 0.05);
                const v = window.__FRONTIER_QA__.runAllValidators();
                return { overall: v.overallStatus, fails: v.failCount, warns: v.warnCount, issues: Object.fromEntries(Object.entries(v.validators).filter(([k,val])=>val.issues.length>0).map(([k,val])=>[k,val.issues.slice(0,3)])) };
            }""", [sp["wx"], sp["wz"]])
            if res["fails"] > 0:
                live_fails.append({"poi": sp["id"], **res})

        record(
            "E04_live_procedural_poi_sites_pass_qa_validators_zero_errors",
            len(live_fails) == 0 and len(console_errors) == 0 and len(page_errors) == 0,
            f"sitesTested={min(4, len(audit['samplePois']))} liveFails={live_fails} consoleErr={len(console_errors)} pageErr={len(page_errors)}",
        )

        # E05: Biome weight normalization conservation across entire 880x880 map (sum === 1.000 everywhere!)
        biome_check = page.evaluate("""async () => {
            const wg = await import('/openworld/world/worldGen.js');
            let minSum = Infinity, maxSum = -Infinity, badCount = 0;
            for (let x = -440; x <= 440; x += 22) {
                for (let z = -440; z <= 440; z += 22) {
                    const bw = wg.sampleBiomeWeights(x, z);
                    const sum = bw.mountainW + bw.highlandW + bw.alkaliW + bw.ashW + bw.swampW + bw.badlandsW + bw.desertW + bw.prairieW;
                    if (sum < minSum) minSum = sum;
                    if (sum > maxSum) maxSum = sum;
                    if (!Number.isFinite(sum) || Math.abs(sum - 1.0) > 1e-4) badCount++;
                }
            }
            // Live QA validator at Eschaton Monolith (previously failed with sum=1.486!)
            window.__WEIRD_WEST__.moveTo(325, -265, 0);
            window.__WEIRD_WEST__.stepSimulation(0.3, 0.05);
            const v = window.__FRONTIER_QA__.runAllValidators();
            return { minSum: +minSum.toFixed(6), maxSum: +maxSum.toFixed(6), badCount, eschatonStatus: v.overallStatus, eschatonFails: v.failCount };
        }""")
        record(
            "E05_biome_weights_normalized_unity_everywhere_and_eschaton_clean",
            biome_check["badCount"] == 0 and biome_check["eschatonFails"] == 0,
            json.dumps(biome_check),
        )

        # E06: Zero graves/props embedded inside solid colliders at Weeping Cross + zero flying-enemy false positives at Chaco Canyon & Rail River West
        coll_check = page.evaluate("""() => {
            const ww = window.__WEIRD_WEST__;
            const a = ww._app;
            const sites = [
                [-30, 175, 'weeping_cross'],
                [-180, -240, 'chaco_canyon'],
                [-60, 92, 'rail_river_west'],
            ];
            const insideHits = [];
            const qaFails = [];
            for (const [x, z, tag] of sites) {
                ww.moveTo(x, z, 0);
                ww.stepSimulation(0.3, 0.05);
                const v = window.__FRONTIER_QA__.runAllValidators();
                if (v.failCount > 0) {
                    qaFails.push({ tag, issues: Object.fromEntries(Object.entries(v.validators).filter(([k,val])=>val.issues.length>0).map(([k,val])=>[k,val.issues.slice(0,3)])) });
                }
                for (const ch of a.streamer.chunks.values()) {
                    for (const sp of (ch.sprites || [])) {
                        if (sp.mounted) continue;
                        for (const c of (ch.colliders || [])) {
                            if (sp.wx > c.minX + 0.18 && sp.wx < c.maxX - 0.18 && sp.wz > c.minZ + 0.18 && sp.wz < c.maxZ - 0.18 && sp.wy >= c.minY - 0.1 && sp.wy < c.maxY - 0.3) {
                                insideHits.push({ tag, id: sp.id, tex: sp.tex, wx: +sp.wx.toFixed(1), wz: +sp.wz.toFixed(1) });
                                break;
                            }
                        }
                    }
                }
            }
            return { insideHits, qaFails };
        }""")
        record(
            "E06_zero_sprites_inside_colliders_and_zero_false_enemy_altitude_fails",
            len(coll_check["insideHits"]) == 0 and len(coll_check["qaFails"]) == 0,
            json.dumps(coll_check),
        )

        browser.close()

    passed = sum(1 for r in results if r["passed"])
    print(f"\nSUMMARY: {passed}/{len(results)} PASSED")
    sys.exit(0 if passed == len(results) else 1)


if __name__ == "__main__":
    main()
