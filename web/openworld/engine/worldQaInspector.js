// ============================================================================
// THE FRONTIER — Developer-Only WORLD QA MODE & Automated Visual/Geometry
// Validation Inspector (Master Development Prompt Section 12)
//
// Strictly developer-only:
//   - Disabled and invisible by default in normal play!
//   - Activated ONLY via URL query `?qa=1` OR `window.__FRONTIER_QA__.enable()`
//   - Zero gameplay/UI clutter when disabled.
// ============================================================================

import {
  CHUNK_SIZE, WATER_LEVEL, FRONTIER_LOCATIONS, ROAD_PATHS, RAILROAD_PATH,
} from '../world/worldConfig.js';
import {
  sampleWorldHeight, sampleBiome, sampleBiomeWeights, sampleTerrainSlope,
  sampleRoadDistance, sampleRiverInfo,
} from '../world/worldGen.js';

export const QA_TOGGLE_KEYS = Object.freeze([
  'boundingBoxes',
  'colliders',
  'chunkGrid',
  'biomeGrid',
  'heightSlopeGrid',
  'roadsAndRails',
  'groundContactRays',
  'doorways',
  'structureLabels',
  'poiMarkers',
  'enemyRanges',
  'lightRadii',
  'waterSeams',
  'corpseMarkers',
  'navPaths',
  'objectInspector',
  'perfHud',
  'validatorMarkers',
]);

const DEFAULT_TOGGLES = Object.freeze({
  boundingBoxes: true,
  colliders: false,
  chunkGrid: true,
  biomeGrid: false,
  heightSlopeGrid: false,
  roadsAndRails: true,
  groundContactRays: true,
  doorways: true,
  structureLabels: true,
  poiMarkers: true,
  enemyRanges: true,
  lightRadii: false,
  waterSeams: false,
  corpseMarkers: true,
  navPaths: true,
  objectInspector: true,
  perfHud: true,
  validatorMarkers: true,
});

// Helper: push a 3D colored line segment into a dynamic JS float array
function pushSeg(out, x0, y0, z0, x1, y1, z1, r, g, b) {
  out.push(x0, y0, z0, r, g, b, x1, y1, z1, r, g, b);
}

function pushBox(out, x0, y0, z0, x1, y1, z1, r, g, b) {
  // Bottom rectangle
  pushSeg(out, x0, y0, z0, x1, y0, z0, r, g, b);
  pushSeg(out, x1, y0, z0, x1, y0, z1, r, g, b);
  pushSeg(out, x1, y0, z1, x0, y0, z1, r, g, b);
  pushSeg(out, x0, y0, z1, x0, y0, z0, r, g, b);
  // Top rectangle
  pushSeg(out, x0, y1, z0, x1, y1, z0, r, g, b);
  pushSeg(out, x1, y1, z0, x1, y1, z1, r, g, b);
  pushSeg(out, x1, y1, z1, x0, y1, z1, r, g, b);
  pushSeg(out, x0, y1, z1, x0, y1, z0, r, g, b);
  // Vertical edges
  pushSeg(out, x0, y0, z0, x0, y1, z0, r, g, b);
  pushSeg(out, x1, y0, z0, x1, y1, z0, r, g, b);
  pushSeg(out, x1, y0, z1, x1, y1, z1, r, g, b);
  pushSeg(out, x0, y0, z1, x0, y1, z1, r, g, b);
}

function pushCircle(out, cx, cy, cz, radius, segs, r, g, b) {
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    pushSeg(
      out,
      cx + Math.cos(a0) * radius, cy, cz + Math.sin(a0) * radius,
      cx + Math.cos(a1) * radius, cy, cz + Math.sin(a1) * radius,
      r, g, b,
    );
  }
}

function projectToScreen(projView, sx, sy, sz, width, height) {
  const m = projView;
  const x = m[0] * sx + m[4] * sy + m[8] * sz + m[12];
  const y = m[1] * sx + m[5] * sy + m[9] * sz + m[13];
  const z = m[2] * sx + m[6] * sy + m[10] * sz + m[14];
  const w = m[3] * sx + m[7] * sy + m[11] * sz + m[15];
  if (w <= 0.15) return null;
  const ndcX = x / w;
  const ndcY = y / w;
  const ndcZ = z / w;
  if (ndcZ < -1 || ndcZ > 1 || ndcX < -1.15 || ndcX > 1.15 || ndcY < -1.15 || ndcY > 1.15) return null;
  return {
    px: (ndcX * 0.5 + 0.5) * width,
    py: (1 - (ndcY * 0.5 + 0.5)) * height,
    dist: w,
  };
}

function rayHitsAabb(ox, oy, oz, dx, dy, dz, minX, minY, minZ, maxX, maxY, maxZ) {
  let tmin = 0.05;
  let tmax = 95.0;
  const axes = [
    [ox, dx, minX, maxX],
    [oy, dy, minY, maxY],
    [oz, dz, minZ, maxZ],
  ];
  for (const [o, d, b0, b1] of axes) {
    if (Math.abs(d) < 1e-6) {
      if (o < b0 || o > b1) return -1;
    } else {
      let t1 = (b0 - o) / d;
      let t2 = (b1 - o) / d;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return -1;
    }
  }
  return tmin;
}

export class WorldQaInspector {
  constructor(game) {
    this.game = game;
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    this.unlocked = !!(params && (params.get('qa') === '1' || params.get('qa') === 'true'));
    this.enabled = this.unlocked;
    this.toggles = { ...DEFAULT_TOGGLES };
    this.injectedDefects = [];
    this.lastReport = null;
    this.lastInspected = null;
    this.consoleErrorCount = 0;

    this.overlayCanvas = typeof document !== 'undefined' ? document.getElementById('qa-overlay-canvas') : null;
    this.overlayCtx = this.overlayCanvas ? this.overlayCanvas.getContext('2d') : null;
    this.panelEl = typeof document !== 'undefined' ? document.getElementById('qa-panel') : null;

    if (typeof window !== 'undefined') {
      window.addEventListener('error', () => { this.consoleErrorCount++; });
      window.addEventListener('unhandledrejection', () => { this.consoleErrorCount++; });
    }
    this._syncDomVisibility();
  }

  enable(active = true) {
    this.unlocked = true;
    this.enabled = !!active;
    this._syncDomVisibility();
    if (this.enabled) this.runAllValidators();
    return this.enabled;
  }

  disable() {
    this.enabled = false;
    this._syncDomVisibility();
    if (this.overlayCtx && this.overlayCanvas) {
      this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
    }
    return false;
  }

  toggleEnabled() {
    if (!this.unlocked) return false;
    return this.enabled ? this.disable() : this.enable(true);
  }

  setToggle(name, value) {
    if (!QA_TOGGLE_KEYS.includes(name)) return false;
    this.toggles[name] = value !== undefined ? !!value : !this.toggles[name];
    this._renderPanel();
    return this.toggles[name];
  }

  setAllToggles(value) {
    for (const k of QA_TOGGLE_KEYS) this.toggles[k] = !!value;
    this._renderPanel();
  }

  // ---- Failure-Injection Harness (Section 12G) ----
  injectDefect(spec) {
    if (!spec || !spec.type) throw new Error('injectDefect requires { type, ... }');
    this.injectedDefects.push({ id: `inj_${this.injectedDefects.length + 1}`, ...spec });
    return this.injectedDefects.length;
  }

  clearInjectedDefects() {
    this.injectedDefects = [];
  }

  // ---- 6 Automated World QA Validators ----
  runAllValidators() {
    const g = this.game;
    const validators = {
      terrain_ground_contact: this._validateTerrainAndGroundContact(),
      structural_alignment: this._validateStructuralAlignment(),
      paths_navigability: this._validatePathsAndNavigability(),
      scale_proportions: this._validateScaleAndProportions(),
      materials_rendering: this._validateMaterialsAndRendering(),
      biome_chunk_integrity: this._validateBiomeAndChunkIntegrity(),
    };

    let failCount = 0;
    let warnCount = 0;
    for (const v of Object.values(validators)) {
      if (v.status === 'FAIL') failCount++;
      else if (v.status === 'WARN') warnCount++;
    }

    const report = {
      timestamp: new Date().toISOString(),
      overallStatus: failCount > 0 ? 'FAIL' : (warnCount > 0 ? 'WARN' : 'PASS'),
      failCount,
      warnCount,
      passCount: Object.keys(validators).length - failCount - warnCount,
      player: {
        x: Math.round(g.player.pos.x * 100) / 100,
        y: Math.round(g.player.pos.y * 100) / 100,
        z: Math.round(g.player.pos.z * 100) / 100,
        yaw: Math.round(g.player.yaw * 1000) / 1000,
        inDungeon: !!g.inDungeon,
        biome: sampleBiome(g.player.pos.x, g.player.pos.z).id,
      },
      renderer: {
        fps: Math.round(g.fpsEma || 0),
        drawCalls: g.renderer.stats.drawCalls,
        triangles: g.renderer.stats.triangles,
        vertices: g.renderer.stats.vertices,
        drawnChunks: g.renderer.stats.drawnChunks,
        culledChunks: g.renderer.stats.culledChunks,
        drawnSprites: g.renderer.stats.drawnSprites,
        loadedChunks: g.streamer.chunks.size,
        activeGpuMeshes: g.renderer.stats.activeGpuMeshes,
        activeCorpses: g.director.corpses.length,
        consoleErrors: this.consoleErrorCount,
      },
      injectedDefectsActive: this.injectedDefects.length,
      validators,
    };
    this.lastReport = report;
    this._renderPanel();
    return report;
  }

  _collectActiveStructures() {
    const out = [];
    for (const ch of this.game.streamer.chunks.values()) {
      for (const s of (ch.structures || [])) out.push(s);
    }
    for (const d of this.injectedDefects) {
      if (d.type === 'floating_structure' || d.type === 'narrow_doorway' || d.type === 'roof_gap' || d.type === 'road_blocker') {
        out.push(d.structure);
      }
    }
    return out;
  }

  _validateTerrainAndGroundContact() {
    const g = this.game;
    const issues = [];
    let checked = 0;

    // 1. Chunk boundary seam continuity check
    const seamErr = g.streamer.verifyLoadedBoundaries ? g.streamer.verifyLoadedBoundaries().maxError : (g.streamer.metrics?.boundaryMaxError || 0);
    if (seamErr > 0.01) {
      issues.push({ severity: 'FAIL', code: 'TERRAIN_CHUNK_SEAM', msg: `Chunk boundary height mismatch ${seamErr.toFixed(4)}m`, wx: g.player.pos.x, wy: g.player.pos.y, wz: g.player.pos.z });
    }

    if (!g.inDungeon) {
      // 2. Ground-contact audit for chunk ground sprites (ignoring mounted wall sconces & elevated signs)
      for (const ch of g.streamer.chunks.values()) {
        for (const sp of (ch.sprites || [])) {
          if (sp.mounted) continue;
          checked++;
          const ty = sampleWorldHeight(sp.wx, sp.wz);
          const delta = sp.wy - ty;
          if (delta > 0.42) {
            issues.push({ severity: 'FAIL', code: 'FLOATING_PROP', id: sp.id, tex: sp.tex, delta: +delta.toFixed(3), wx: sp.wx, wy: sp.wy, wz: sp.wz });
          } else if (delta < -0.90) {
            issues.push({ severity: 'FAIL', code: 'SUNKEN_PROP', id: sp.id, tex: sp.tex, delta: +delta.toFixed(3), wx: sp.wx, wy: sp.wy, wz: sp.wz });
          }
        }
      }

      // 3. Ground-contact audit for active enemies (accounting for deliberate aerial flyAltitude!), NPCs & retained corpses
      for (const e of g.director.enemies) {
        checked++;
        const ty = sampleWorldHeight(e.wx, e.wz);
        const expectedY = ty + (e.flyAltitude || 0);
        const delta = e.wy - expectedY;
        if (Math.abs(delta) > 0.55) {
          issues.push({ severity: 'FAIL', code: 'FLOATING_OR_SUNKEN_ENEMY', id: e.id, delta: +delta.toFixed(3), wx: e.wx, wy: e.wy, wz: e.wz });
        }
      }
      for (const c of g.director.corpses) {
        checked++;
        const ty = sampleWorldHeight(c.wx, c.wz);
        const delta = c.wy - ty;
        if (Math.abs(delta) > 0.40) {
          issues.push({ severity: 'FAIL', code: 'FLOATING_OR_SUNKEN_CORPSE', id: c.id, delta: +delta.toFixed(3), wx: c.wx, wy: c.wy, wz: c.wz });
        }
      }
    }

    // 4. Injected ground-contact defects (for failure-injection tests)
    for (const d of this.injectedDefects) {
      if (d.type === 'floating_prop' || d.type === 'sunken_prop') {
        checked++;
        const ty = sampleWorldHeight(d.wx, d.wz);
        const delta = d.wy - ty;
        if (delta > 0.35 || delta < -0.85) {
          issues.push({ severity: 'FAIL', code: delta > 0 ? 'FLOATING_PROP' : 'SUNKEN_PROP', id: d.id, delta: +delta.toFixed(3), wx: d.wx, wy: d.wy, wz: d.wz });
        }
      }
      if (d.type === 'floating_structure' && d.structure) {
        checked++;
        const s = d.structure;
        const cx = (s.x0 + s.x1) * 0.5;
        const cz = (s.z0 + s.z1) * 0.5;
        const ty = sampleWorldHeight(cx, cz);
        const gap = s.foundationMinY - ty;
        if (gap > 0.25) {
          issues.push({ severity: 'FAIL', code: 'FLOATING_STRUCTURE_FOUNDATION', id: s.id, delta: +gap.toFixed(3), wx: cx, wy: s.y0, wz: cz });
        }
      }
    }

    const fails = issues.filter((i) => i.severity === 'FAIL');
    return {
      status: fails.length > 0 ? 'FAIL' : (issues.length > 0 ? 'WARN' : 'PASS'),
      checked,
      seamErrorMeters: +seamErr.toFixed(4),
      issueCount: issues.length,
      issues: issues.slice(0, 25),
    };
  }

  _validateStructuralAlignment() {
    const structures = this._collectActiveStructures();
    const issues = [];
    for (const s of structures) {
      if (!s) continue;
      const w = s.x1 - s.x0;
      const h = s.y1 - s.y0;
      const d = s.z1 - s.z0;
      const cx = (s.x0 + s.x1) * 0.5;
      const cz = (s.z0 + s.z1) * 0.5;
      if (w < 0.35 || h < 0.45 || d < 0.35) {
        issues.push({ severity: 'FAIL', code: 'DEGENERATE_STRUCTURE', id: s.id, msg: `Invalid bounds ${w.toFixed(2)}x${h.toFixed(2)}x${d.toFixed(2)}`, wx: cx, wy: s.y0, wz: cz });
      }
      if (s.roofY !== undefined && s.roofY < s.y1 - 2.3) {
        issues.push({ severity: 'FAIL', code: 'ROOF_ALIGNMENT_GAP', id: s.id, msg: `roofY ${s.roofY.toFixed(2)} detached from walls y1 ${s.y1.toFixed(2)}`, wx: cx, wy: s.roofY, wz: cz });
      }
      // 4-corner foundation contact check against live terrain
      const corners = [[s.x0, s.z0], [s.x1, s.z0], [s.x0, s.z1], [s.x1, s.z1]];
      let minCornerT = Infinity;
      for (const [kx, kz] of corners) minCornerT = Math.min(minCornerT, sampleWorldHeight(kx, kz));
      if (s.foundationMinY > minCornerT + 0.25) {
        issues.push({ severity: 'FAIL', code: 'UNSKIRTED_FOUNDATION_GAP', id: s.id, msg: `Foundation ${s.foundationMinY.toFixed(2)} above corner terrain ${minCornerT.toFixed(2)}`, wx: cx, wy: s.y0, wz: cz });
      }
      if (s.doorway) {
        if (s.doorway.width < 1.55 || s.doorway.height < 2.15) {
          issues.push({ severity: 'FAIL', code: 'DOORWAY_TOO_SMALL', id: s.id, msg: `Doorway ${s.doorway.width}x${s.doorway.height}m < 1.55x2.15m`, wx: s.doorway.wx, wy: s.doorway.wy, wz: s.doorway.wz });
        }
      }
    }
    const fails = issues.filter((i) => i.severity === 'FAIL');
    return {
      status: fails.length > 0 ? 'FAIL' : (issues.length > 0 ? 'WARN' : 'PASS'),
      structuresChecked: structures.length,
      issueCount: issues.length,
      issues: issues.slice(0, 25),
    };
  }

  _validatePathsAndNavigability() {
    const issues = [];
    let samplesChecked = 0;
    const structures = this._collectActiveStructures();

    // 1. Sample road centerline continuity & obstacle clearance
    for (let ri = 0; ri < ROAD_PATHS.length; ri++) {
      const pts = ROAD_PATHS[ri];
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i];
        const [bx, bz] = pts[i + 1];
        const segLen = Math.hypot(bx - ax, bz - az);
        const steps = Math.max(2, Math.floor(segLen / 10));
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const wx = ax + (bx - ax) * t;
          const wz = az + (bz - az) * t;
          const wy = sampleWorldHeight(wx, wz);
          const slope = sampleTerrainSlope(wx, wz);
          samplesChecked++;
          if (slope > 0.56) {
            issues.push({ severity: 'WARN', code: 'STEEP_ROAD_GRADE', roadIdx: ri, slope: +slope.toFixed(3), wx, wy, wz });
          }
          // Check if any structure footprint overlaps road centerline!
          for (const s of structures) {
            if (!s || s.kind === 'station') continue;
            if (wx >= s.x0 - 0.5 && wx <= s.x1 + 0.5 && wz >= s.z0 - 0.5 && wz <= s.z1 + 0.5) {
              issues.push({ severity: 'FAIL', code: 'STRUCTURE_BLOCKS_ROAD', id: s.id, roadIdx: ri, wx, wy, wz });
            }
          }
        }
      }
    }

    // 2. Check explicitly injected road blockers
    for (const d of this.injectedDefects) {
      if (d.type === 'road_blocker' && d.structure) {
        const s = d.structure;
        const cx = (s.x0 + s.x1) * 0.5;
        const cz = (s.z0 + s.z1) * 0.5;
        const rDist = sampleRoadDistance(cx, cz);
        if (rDist < 2.6) {
          issues.push({ severity: 'FAIL', code: 'STRUCTURE_BLOCKS_ROAD', id: s.id, roadDist: +rDist.toFixed(2), wx: cx, wy: s.y0, wz: cz });
        }
      }
    }

    const fails = issues.filter((i) => i.severity === 'FAIL');
    return {
      status: fails.length > 0 ? 'FAIL' : (issues.length > 0 ? 'WARN' : 'PASS'),
      roadSamplesChecked: samplesChecked,
      issueCount: issues.length,
      issues: issues.slice(0, 25),
    };
  }

  _validateScaleAndProportions() {
    const g = this.game;
    const issues = [];
    let entitiesChecked = 0;

    // Player eye height check (human scale ~1.55m - 1.90m)
    entitiesChecked++;
    if (g.player.eyeHeight < 1.45 || g.player.eyeHeight > 1.95) {
      issues.push({ severity: 'FAIL', code: 'INVALID_PLAYER_EYE_HEIGHT', eyeHeight: g.player.eyeHeight });
    }

    // Active enemies scale check
    const enemiesToCheck = [...g.director.enemies];
    for (const d of this.injectedDefects) {
      if (d.type === 'invalid_scale_entity') enemiesToCheck.push(d.entity);
    }
    for (const e of enemiesToCheck) {
      entitiesChecked++;
      if (!e.h || e.h < 0.30 || e.h > 5.2 || !e.w || e.w < 0.25 || e.w > 4.8) {
        issues.push({ severity: 'FAIL', code: 'INVALID_ENTITY_SCALE', id: e.id, w: e.w, h: e.h, wx: e.wx, wy: e.wy, wz: e.wz });
      }
    }

    // Structures human-scale proportion check
    for (const s of this._collectActiveStructures()) {
      if (!s) continue;
      entitiesChecked++;
      const h = s.y1 - s.y0;
      if (s.kind === 'building' && (h < 2.6 || h > 16.0)) {
        issues.push({ severity: 'FAIL', code: 'INVALID_BUILDING_HEIGHT', id: s.id, h: +h.toFixed(2), wx: (s.x0 + s.x1) * 0.5, wy: s.y0, wz: (s.z0 + s.z1) * 0.5 });
      }
    }

    const fails = issues.filter((i) => i.severity === 'FAIL');
    return {
      status: fails.length > 0 ? 'FAIL' : (issues.length > 0 ? 'WARN' : 'PASS'),
      entitiesChecked,
      issueCount: issues.length,
      issues: issues.slice(0, 25),
    };
  }

  _validateMaterialsAndRendering() {
    const g = this.game;
    const r = g.renderer;
    const issues = [];

    if (!r.shaderCompiled) {
      issues.push({ severity: 'FAIL', code: 'SHADER_NOT_COMPILED', msg: 'WebGL2 shader suite failed compilation' });
    }
    if (r.failedAssetLoads.length > 0) {
      issues.push({ severity: 'FAIL', code: 'FAILED_ASSET_LOADS', count: r.failedAssetLoads.length, sample: r.failedAssetLoads.slice(0, 5) });
    }
    if (r.missingAssets.size > 0) {
      issues.push({ severity: 'FAIL', code: 'MISSING_TEXTURES_REFERENCED', keys: Array.from(r.missingAssets) });
    }
    for (const [k, meta] of r.textureMeta.entries()) {
      if (!meta || meta.w <= 0 || meta.h <= 0) {
        issues.push({ severity: 'FAIL', code: 'INVALID_TEXTURE_DIMENSIONS', key: k });
      }
    }
    for (const d of this.injectedDefects) {
      if (d.type === 'missing_texture') {
        if (!r.textures.has(d.texKey)) {
          issues.push({ severity: 'FAIL', code: 'MISSING_TEXTURES_REFERENCED', keys: [d.texKey] });
        }
      }
    }
    if (this.consoleErrorCount > 0) {
      issues.push({ severity: 'FAIL', code: 'RUNTIME_CONSOLE_ERRORS', count: this.consoleErrorCount });
    }
    if (r.stats.drawCalls > 450) {
      issues.push({ severity: 'WARN', code: 'HIGH_DRAW_CALLS', drawCalls: r.stats.drawCalls });
    }

    const fails = issues.filter((i) => i.severity === 'FAIL');
    return {
      status: fails.length > 0 ? 'FAIL' : (issues.length > 0 ? 'WARN' : 'PASS'),
      loadedTextures: r.textures.size,
      failedLoads: r.failedAssetLoads.length,
      missingReferenced: r.missingAssets.size,
      drawCalls: r.stats.drawCalls,
      triangles: r.stats.triangles,
      issueCount: issues.length,
      issues: issues.slice(0, 25),
    };
  }

  _validateBiomeAndChunkIntegrity() {
    const g = this.game;
    const issues = [];
    let samples = 0;

    // 1. Sample 360-deg radial biome & height transect around player for NaN / invalid biome weights
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      for (const dist of [20, 65, 130]) {
        const wx = g.player.pos.x + Math.cos(rad) * dist;
        const wz = g.player.pos.z + Math.sin(rad) * dist;
        const wy = sampleWorldHeight(wx, wz);
        const bw = sampleBiomeWeights(wx, wz);
        samples++;
        if (!Number.isFinite(wy)) {
          issues.push({ severity: 'FAIL', code: 'NAN_TERRAIN_HEIGHT', wx, wz });
        }
        const sum = bw.mountainW + bw.highlandW + bw.alkaliW + bw.ashW + bw.swampW + bw.badlandsW + bw.desertW + bw.prairieW;
        if (!Number.isFinite(sum) || sum < 0.85 || sum > 1.35) {
          issues.push({ severity: 'FAIL', code: 'INVALID_BIOME_WEIGHT_SUM', sum: +sum.toFixed(3), wx, wy, wz });
        }
      }
    }

    if (!g.inDungeon && g.streamer.chunks.size < 9) {
      issues.push({ severity: 'FAIL', code: 'INSUFFICIENT_STREAMED_CHUNKS', loadedChunks: g.streamer.chunks.size });
    }

    // Check canonical locations don't overlap each other accidentally
    for (let i = 0; i < FRONTIER_LOCATIONS.length; i++) {
      for (let j = i + 1; j < FRONTIER_LOCATIONS.length; j++) {
        const a = FRONTIER_LOCATIONS[i], b = FRONTIER_LOCATIONS[j];
        const d = Math.hypot(a.x - b.x, a.z - b.z);
        if (d < 20) {
          issues.push({ severity: 'FAIL', code: 'OVERLAPPING_LOCATIONS', a: a.id, b: b.id, dist: +d.toFixed(1) });
        }
      }
    }

    const fails = issues.filter((i) => i.severity === 'FAIL');
    return {
      status: fails.length > 0 ? 'FAIL' : (issues.length > 0 ? 'WARN' : 'PASS'),
      radialSamplesChecked: samples,
      loadedChunks: g.streamer.chunks.size,
      issueCount: issues.length,
      issues: issues.slice(0, 25),
    };
  }

  // ---- Crosshair Real-Time Object Inspector ----
  inspectCrosshair() {
    const g = this.game;
    const ox = g.player.pos.x;
    const oy = g.player.pos.y + g.player.eyeHeight;
    const oz = g.player.pos.z;
    const dir = g._getAimDir ? g._getAimDir() : {
      x: Math.sin(g.player.yaw) * Math.cos(g.player.pitch),
      y: Math.sin(g.player.pitch),
      z: -Math.cos(g.player.yaw) * Math.cos(g.player.pitch),
    };
    let best = null;
    let bestT = 95.0;

    // 1. Structures
    for (const s of this._collectActiveStructures()) {
      if (!s) continue;
      const t = rayHitsAabb(ox, oy, oz, dir.x, dir.y, dir.z, s.x0, s.y0, s.z0, s.x1, s.y1, s.z1);
      if (t > 0 && t < bestT) {
        bestT = t;
        const cx = (s.x0 + s.x1) * 0.5, cz = (s.z0 + s.z1) * 0.5;
        const ty = sampleWorldHeight(cx, cz);
        best = {
          category: 'structure',
          id: s.id,
          name: s.name,
          kind: s.kind,
          dist: +t.toFixed(2),
          wx: +cx.toFixed(2), wy: +s.y0.toFixed(2), wz: +cz.toFixed(2),
          terrainY: +ty.toFixed(2),
          groundDeltaY: +(s.y0 - ty).toFixed(3),
          size: `${(s.x1 - s.x0).toFixed(1)}x${(s.y1 - s.y0).toFixed(1)}x${(s.z1 - s.z0).toFixed(1)}m`,
          texKey: s.texKey || 'n/a',
          biome: sampleBiome(cx, cz).id,
        };
      }
    }

    // 2. Active Enemies & Corpses
    for (const e of g.director.enemies) {
      const hw = (e.w || 1.4) * 0.5;
      const t = rayHitsAabb(ox, oy, oz, dir.x, dir.y, dir.z, e.wx - hw, e.wy, e.wz - hw, e.wx + hw, e.wy + (e.h || 2.1), e.wz + hw);
      if (t > 0 && t < bestT) {
        bestT = t;
        const ty = sampleWorldHeight(e.wx, e.wz);
        best = {
          category: 'enemy', id: e.id, name: e.name, kind: e.kind, dist: +t.toFixed(2),
          wx: +e.wx.toFixed(2), wy: +e.wy.toFixed(2), wz: +e.wz.toFixed(2),
          terrainY: +ty.toFixed(2), groundDeltaY: +(e.wy - ty).toFixed(3),
          size: `${e.w.toFixed(2)}x${e.h.toFixed(2)}m`, texKey: e.tex, biome: sampleBiome(e.wx, e.wz).id,
        };
      }
    }
    for (const c of g.director.corpses) {
      const hw = (c.w || 1.4) * 0.5;
      const t = rayHitsAabb(ox, oy, oz, dir.x, dir.y, dir.z, c.wx - hw, c.wy, c.wz - hw, c.wx + hw, c.wy + (c.h || 0.9), c.wz + hw);
      if (t > 0 && t < bestT) {
        bestT = t;
        const ty = sampleWorldHeight(c.wx, c.wz);
        best = {
          category: 'corpse', id: c.id, name: c.name || 'Corpse', kind: 'corpse', dist: +t.toFixed(2),
          wx: +c.wx.toFixed(2), wy: +c.wy.toFixed(2), wz: +c.wz.toFixed(2),
          terrainY: +ty.toFixed(2), groundDeltaY: +(c.wy - ty).toFixed(3),
          size: `${(c.w || 1.6).toFixed(2)}x${(c.h || 0.9).toFixed(2)}m`, texKey: c.tex,
          retentionLeft: c.retentionTimer !== undefined ? `${c.retentionTimer.toFixed(1)}s` : 'n/a',
          biome: sampleBiome(c.wx, c.wz).id,
        };
      }
    }

    // 3. Fallback: terrain point 12m forward along ray
    if (!best) {
      const fx = ox + dir.x * 12;
      const fz = oz + dir.z * 12;
      const ty = sampleWorldHeight(fx, fz);
      best = {
        category: 'terrain',
        id: 'terrain_sample',
        name: sampleBiome(fx, fz).name,
        kind: sampleBiome(fx, fz).id,
        dist: 12.0,
        wx: +fx.toFixed(2), wy: +ty.toFixed(2), wz: +fz.toFixed(2),
        terrainY: +ty.toFixed(2),
        groundDeltaY: 0,
        slope: +sampleTerrainSlope(fx, fz).toFixed(3),
        roadDist: +sampleRoadDistance(fx, fz).toFixed(1),
        biome: sampleBiome(fx, fz).id,
      };
    }
    this.lastInspected = best;
    return best;
  }

  // ---- Build 3D WebGL2 Debug Wireframe Geometry (Scene Space) ----
  buildDebugGeometry() {
    if (!this.enabled) return { debugLines: null, debugLinesXray: null };
    const g = this.game;
    const toScene = (wx, wz) => (g.inDungeon ? { x: wx, z: wz } : g.streamer.streaming.worldToScene(wx, wz));
    const lines = [];
    const xray = [];
    const px = g.player.pos.x;
    const pz = g.player.pos.z;
    const T = this.toggles;

    if (!g.inDungeon) {
      // 1. Structure Bounding Boxes & Doorway Clearance Arches
      for (const ch of g.streamer.chunks.values()) {
        for (const s of (ch.structures || [])) {
          const cx = (s.x0 + s.x1) * 0.5, cz = (s.z0 + s.z1) * 0.5;
          if ((cx - px) ** 2 + (cz - pz) ** 2 > 140 * 140) continue;
          const p0 = toScene(s.x0, s.z0);
          const p1 = toScene(s.x1, s.z1);
          if (T.boundingBoxes) {
            pushBox(lines, p0.x, s.y0, p0.z, p1.x, s.y1, p1.z, 0.15, 0.92, 1.0);
          }
          if (T.doorways && s.doorway) {
            const dp = toScene(s.doorway.wx, s.doorway.wz);
            const hw = s.doorway.width * 0.5;
            pushBox(xray, dp.x - hw, s.doorway.wy, dp.z - 0.18, dp.x + hw, s.doorway.wy + s.doorway.height, dp.z + 0.18, 0.20, 1.0, 0.45);
          }
          if (T.groundContactRays) {
            const cp = toScene(cx, cz);
            const ty = sampleWorldHeight(cx, cz);
            const ok = Math.abs(s.y0 - ty) < 0.35;
            pushSeg(xray, cp.x, ty, cp.z, cp.x, s.y0 + 0.6, cp.z, ok ? 0.2 : 1.0, ok ? 1.0 : 0.15, 0.2);
          }
        }

        // 2. Physics Colliders
        if (T.colliders) {
          for (const c of (ch.colliders || [])) {
            const cx = (c.minX + c.maxX) * 0.5, cz = (c.minZ + c.maxZ) * 0.5;
            if ((cx - px) ** 2 + (cz - pz) ** 2 > 90 * 90) continue;
            const p0 = toScene(c.minX, c.minZ);
            const p1 = toScene(c.maxX, c.maxZ);
            pushBox(lines, p0.x, c.minY, p0.z, p1.x, c.maxY, p1.z, 1.0, 0.68, 0.18);
          }
        }

        // 3. Chunk Grid Borders
        if (T.chunkGrid) {
          const x0 = ch.cx * CHUNK_SIZE, z0 = ch.cz * CHUNK_SIZE;
          const x1 = x0 + CHUNK_SIZE, z1 = z0 + CHUNK_SIZE;
          if (Math.hypot(x0 + 32 - px, z0 + 32 - pz) < 165) {
            const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
            for (let i = 0; i < 4; i++) {
              const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
              const pa = toScene(ax, az), pb = toScene(bx, bz);
              const ya = sampleWorldHeight(ax, az) + 0.35;
              const yb = sampleWorldHeight(bx, bz) + 0.35;
              pushSeg(lines, pa.x, ya, pa.z, pb.x, yb, pb.z, 0.92, 0.28, 0.96);
            }
          }
        }

        // 4. Point Light Radii
        if (T.lightRadii) {
          for (const l of (ch.lights || [])) {
            if ((l.wx - px) ** 2 + (l.wz - pz) ** 2 > 95 * 95) continue;
            const lp = toScene(l.wx, l.wz);
            pushCircle(lines, lp.x, l.wy, lp.z, Math.min(4.5, l.range * 0.25), 14, 1.0, 0.85, 0.25);
          }
        }
      }

      // 5. Road & Railroad Splines
      if (T.roadsAndRails) {
        for (const path of ROAD_PATHS) {
          for (let i = 0; i < path.length - 1; i++) {
            const [ax, az] = path[i], [bx, bz] = path[i + 1];
            const midD = Math.hypot((ax + bx) * 0.5 - px, (az + bz) * 0.5 - pz);
            if (midD > 200) continue;
            const pa = toScene(ax, az), pb = toScene(bx, bz);
            pushSeg(xray, pa.x, sampleWorldHeight(ax, az) + 0.45, pa.z, pb.x, sampleWorldHeight(bx, bz) + 0.45, pb.z, 1.0, 0.88, 0.25);
          }
        }
        for (let i = 0; i < RAILROAD_PATH.length - 1; i++) {
          const [ax, az] = RAILROAD_PATH[i], [bx, bz] = RAILROAD_PATH[i + 1];
          const midD = Math.hypot((ax + bx) * 0.5 - px, (az + bz) * 0.5 - pz);
          if (midD > 200) continue;
          const pa = toScene(ax, az), pb = toScene(bx, bz);
          pushSeg(xray, pa.x, sampleWorldHeight(ax, az) + 0.55, pa.z, pb.x, sampleWorldHeight(bx, bz) + 0.55, pb.z, 0.55, 0.85, 1.0);
        }
      }

      // 6. Local Height / Slope & Biome Sample Grid around player
      if (T.heightSlopeGrid || T.biomeGrid) {
        const step = 6;
        const bx0 = Math.floor((px - 36) / step) * step;
        const bz0 = Math.floor((pz - 36) / step) * step;
        for (let wx = bx0; wx <= bx0 + 72; wx += step) {
          for (let wz = bz0; wz <= bz0 + 72; wz += step) {
            const wy = sampleWorldHeight(wx, wz);
            const p = toScene(wx, wz);
            if (T.heightSlopeGrid) {
              const sl = sampleTerrainSlope(wx, wz);
              const col = sl > 0.45 ? [1.0, 0.15, 0.15] : (sl > 0.24 ? [1.0, 0.85, 0.18] : [0.22, 0.95, 0.35]);
              pushSeg(lines, p.x, wy + 0.08, p.z, p.x, wy + 0.55 + sl * 2.0, p.z, col[0], col[1], col[2]);
            }
            if (T.biomeGrid) {
              const bId = sampleBiome(wx, wz).id;
              const bc = bId === 'desert_mesa' ? [0.95, 0.62, 0.22]
                : bId === 'prairie' ? [0.45, 0.85, 0.32]
                : bId === 'badlands' ? [0.95, 0.30, 0.18]
                : bId === 'river_valley' ? [0.25, 0.72, 1.0]
                : [0.78, 0.72, 0.88];
              pushCircle(lines, p.x, wy + 0.15, p.z, 0.65, 6, bc[0], bc[1], bc[2]);
            }
          }
        }
      }

      // 7. POI Beacon Poles
      if (T.poiMarkers) {
        for (const loc of FRONTIER_LOCATIONS) {
          if (Math.hypot(loc.x - px, loc.z - pz) > 220) continue;
          const lp = toScene(loc.x, loc.z);
          const ly = sampleWorldHeight(loc.x, loc.z);
          pushSeg(xray, lp.x, ly, lp.z, lp.x, ly + 18, lp.z, 1.0, 0.78, 0.18);
          pushCircle(lines, lp.x, ly + 0.3, lp.z, loc.flatRadius, 24, 1.0, 0.78, 0.18);
        }
      }

      // 8. Water Seams
      if (T.waterSeams) {
        const rv = sampleRiverInfo(px, pz);
        if (rv.rDist < 95) {
          const p = toScene(px, pz);
          pushCircle(lines, p.x, WATER_LEVEL + 0.06, p.z, 16, 20, 0.1, 0.85, 1.0);
        }
      }
    }

    // 9. Active Enemies & Ranges
    if (T.enemyRanges) {
      for (const e of g.director.enemies) {
        const ep = toScene(e.wx, e.wz);
        const hw = (e.w || 1.4) * 0.5;
        pushBox(xray, ep.x - hw, e.wy, ep.z - hw, ep.x + hw, e.wy + (e.h || 2.1), ep.z + hw, 1.0, 0.25, 0.22);
        pushCircle(lines, ep.x, e.wy + 0.15, ep.z, Math.min(18, e.range || 6), 16, 1.0, 0.42, 0.20);
      }
    }

    // 10. Retained Corpses
    if (T.corpseMarkers) {
      for (const c of g.director.corpses) {
        const cp = toScene(c.wx, c.wz);
        const hw = (c.w || 1.4) * 0.5;
        pushBox(xray, cp.x - hw, c.wy, cp.z - hw, cp.x + hw, c.wy + (c.h || 0.9), cp.z + hw, 0.82, 0.35, 1.0);
      }
    }

    // 11. Active A* Nav Paths
    if (T.navPaths && g.director.navDebug?.paths) {
      for (const path of g.director.navDebug.paths) {
        if (!Array.isArray(path) || path.length < 2) continue;
        for (let i = 0; i < path.length - 1; i++) {
          const a = toScene(path[i].x, path[i].z);
          const b = toScene(path[i + 1].x, path[i + 1].z);
          const ya = (g.inDungeon ? 0.3 : sampleWorldHeight(path[i].x, path[i].z) + 0.35);
          const yb = (g.inDungeon ? 0.3 : sampleWorldHeight(path[i + 1].x, path[i + 1].z) + 0.35);
          pushSeg(xray, a.x, ya, a.z, b.x, yb, b.z, 1.0, 0.72, 0.15);
        }
      }
    }

    // 12. Validator Issue 3D Warning Beacons
    if (T.validatorMarkers && this.lastReport) {
      for (const v of Object.values(this.lastReport.validators)) {
        for (const iss of (v.issues || [])) {
          if (!Number.isFinite(iss.wx) || !Number.isFinite(iss.wz)) continue;
          const ip = toScene(iss.wx, iss.wz);
          const iy = Number.isFinite(iss.wy) ? iss.wy : sampleWorldHeight(iss.wx, iss.wz);
          const isFail = iss.severity === 'FAIL';
          pushSeg(xray, ip.x, iy, ip.z, ip.x, iy + 8.0, ip.z, 1.0, isFail ? 0.1 : 0.75, 0.1);
          pushBox(xray, ip.x - 0.6, iy, ip.z - 0.6, ip.x + 0.6, iy + 1.2, ip.z + 0.6, 1.0, isFail ? 0.1 : 0.75, 0.1);
        }
      }
    }

    return {
      debugLines: lines.length >= 12 ? new Float32Array(lines) : null,
      debugLinesXray: xray.length >= 12 ? new Float32Array(xray) : null,
    };
  }

  // ---- Render 2D Projected Labels, Object Inspector & Telemetry Overlay ----
  renderOverlay() {
    if (!this.overlayCanvas || !this.overlayCtx) return;
    const ctx = this.overlayCtx;
    const W = window.innerWidth;
    const H = window.innerHeight;
    if (this.overlayCanvas.width !== W || this.overlayCanvas.height !== H) {
      this.overlayCanvas.width = W;
      this.overlayCanvas.height = H;
    }
    ctx.clearRect(0, 0, W, H);
    if (!this.enabled) return;

    const g = this.game;
    const projView = g.renderer.projView;
    const toScene = (wx, wz) => (g.inDungeon ? { x: wx, z: wz } : g.streamer.streaming.worldToScene(wx, wz));
    const px = g.player.pos.x, pz = g.player.pos.z;

    ctx.font = 'bold 11px monospace';
    ctx.textBaseline = 'middle';

    // 1. Structure & POI projected labels
    if (this.toggles.structureLabels && !g.inDungeon) {
      let drawn = 0;
      for (const ch of g.streamer.chunks.values()) {
        for (const s of (ch.structures || [])) {
          if (drawn >= 16) break;
          const cx = (s.x0 + s.x1) * 0.5, cz = (s.z0 + s.z1) * 0.5;
          if ((cx - px) ** 2 + (cz - pz) ** 2 > 75 * 75) continue;
          const sp = toScene(cx, cz);
          const pr = projectToScreen(projView, sp.x, s.y1 + 0.55, sp.z, W, H);
          if (!pr) continue;
          const ty = sampleWorldHeight(cx, cz);
          const delta = s.y0 - ty;
          const label = `${s.name} [Δy=${delta >= 0 ? '+' : ''}${delta.toFixed(2)}m]`;
          const tw = ctx.measureText(label).width + 10;
          ctx.fillStyle = 'rgba(10, 18, 26, 0.80)';
          ctx.fillRect(pr.px - tw * 0.5, pr.py - 9, tw, 18);
          ctx.strokeStyle = Math.abs(delta) > 0.35 ? '#ff4444' : '#33e6ff';
          ctx.strokeRect(pr.px - tw * 0.5, pr.py - 9, tw, 18);
          ctx.fillStyle = '#d9f8ff';
          ctx.fillText(label, pr.px - tw * 0.5 + 5, pr.py);
          drawn++;
        }
      }
    }

    // 2. Retained Corpse Labels
    if (this.toggles.corpseMarkers) {
      for (const c of g.director.corpses) {
        const cp = toScene(c.wx, c.wz);
        const pr = projectToScreen(projView, cp.x, c.wy + (c.h || 0.9) + 0.35, cp.z, W, H);
        if (!pr) continue;
        const lbl = `CORPSE: ${c.name || 'Foe'} (${(c.retentionTimer ?? 0).toFixed(0)}s)`;
        const tw = ctx.measureText(lbl).width + 8;
        ctx.fillStyle = 'rgba(34, 12, 48, 0.82)';
        ctx.fillRect(pr.px - tw * 0.5, pr.py - 8, tw, 16);
        ctx.fillStyle = '#e4b4ff';
        ctx.fillText(lbl, pr.px - tw * 0.5 + 4, pr.py);
      }
    }

    // 3. Object Inspector Reticle Box (Top-Right below QA Header)
    if (this.toggles.objectInspector) {
      const info = this.inspectCrosshair();
      const lines = [
        `QA INSPECTOR [${info.category.toUpperCase()}]`,
        `ID: ${info.id} (${info.name})`,
        `POS: (${info.wx}, ${info.wy}, ${info.wz}) dist=${info.dist}m`,
        `TERRAIN: y=${info.terrainY} Δy=${info.groundDeltaY}m | BIOME: ${info.biome}`,
        info.size ? `SIZE: ${info.size} | TEX: ${info.texKey}` : `SLOPE: ${info.slope} | ROAD: ${info.roadDist}m`,
      ];
      const boxW = 336;
      const boxH = lines.length * 15 + 12;
      const bx = W - boxW - 14;
      const by = 14;
      ctx.fillStyle = 'rgba(8, 14, 20, 0.86)';
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = '#33e6ff';
      ctx.strokeRect(bx, by, boxW, boxH);
      lines.forEach((ln, idx) => {
        ctx.fillStyle = idx === 0 ? '#5cf0ff' : '#dce8f2';
        ctx.fillText(ln, bx + 8, by + 13 + idx * 15);
      });
    }

    // 4. Compact Perf & Validator Summary Badge (Top-Left)
    if (this.toggles.perfHud) {
      const s = g.renderer.stats;
      const rep = this.lastReport;
      const vSum = rep ? `QA:${rep.overallStatus} (${rep.passCount}P/${rep.warnCount}W/${rep.failCount}F)` : 'QA:NOT_RUN';
      const lines = [
        `WORLD QA MODE [DEV ONLY]  ${vSum}`,
        `FPS:${Math.round(g.fpsEma || 0)}  DC:${s.drawCalls}  TRIS:${s.triangles}  SPR:${s.drawnSprites}`,
        `CHUNKS:${g.streamer.chunks.size} (draw:${s.drawnChunks} cull:${s.culledChunks})  CORPSES:${g.director.corpses.length}`,
        `POS:(${g.player.pos.x.toFixed(1)}, ${g.player.pos.y.toFixed(1)}, ${g.player.pos.z.toFixed(1)})  BIOME:${sampleBiome(px, pz).id}`,
      ];
      const boxW = 392;
      const boxH = lines.length * 15 + 12;
      ctx.fillStyle = 'rgba(8, 14, 20, 0.86)';
      ctx.fillRect(14, 14, boxW, boxH);
      ctx.strokeStyle = rep && rep.overallStatus === 'FAIL' ? '#ff4444' : '#42f59b';
      ctx.strokeRect(14, 14, boxW, boxH);
      lines.forEach((ln, idx) => {
        ctx.fillStyle = idx === 0 ? (rep && rep.overallStatus === 'FAIL' ? '#ff6b6b' : '#42f59b') : '#dce8f2';
        ctx.fillText(ln, 22, 27 + idx * 15);
      });
    }
  }

  _syncDomVisibility() {
    if (this.overlayCanvas) {
      this.overlayCanvas.style.display = this.enabled ? 'block' : 'none';
    }
    if (this.panelEl) {
      this.panelEl.classList.toggle('hidden', !this.enabled);
      if (this.enabled) this._renderPanel();
    }
  }

  _renderPanel() {
    if (!this.panelEl || !this.enabled) return;
    const rep = this.lastReport;
    const statusBadge = rep
      ? `<span class="qa-badge qa-${rep.overallStatus.toLowerCase()}">${rep.overallStatus} (${rep.passCount}P/${rep.warnCount}W/${rep.failCount}F)</span>`
      : '<span class="qa-badge">PENDING</span>';
    const toggleChips = QA_TOGGLE_KEYS.map((k) => (
      `<button class="qa-chip ${this.toggles[k] ? 'on' : ''}" data-qa-toggle="${k}">${k}</button>`
    )).join('');
    this.panelEl.innerHTML = `
      <div class="qa-hdr">WORLD QA INSPECTOR ${statusBadge}</div>
      <div class="qa-chips">${toggleChips}</div>
      <div class="qa-actions">
        <button class="qa-btn" id="qa-run-btn">Run Validators</button>
        <button class="qa-btn" id="qa-close-btn">Hide [F10]</button>
      </div>
    `;
    this.panelEl.querySelectorAll('[data-qa-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => this.setToggle(btn.dataset.qaToggle));
    });
    this.panelEl.querySelector('#qa-run-btn')?.addEventListener('click', () => this.runAllValidators());
    this.panelEl.querySelector('#qa-close-btn')?.addEventListener('click', () => this.disable());
  }
}
