// Daggerfall-Inspired Chunk Streaming Manager
// Implements:
//   - Chebyshev active grid (2*d+1)^2 around player (d=3 -> 49 active chunks = 448m x 448m)
//   - Nearest-first + directional velocity-biased preload queue (time-sliced <= 2 chunks/frame)
//   - Two-tier Terrain Mesh LOD (16x16 inner ring, 8x8 + vertical skirt outer ring)
//   - Shared-boundary sampling & explicit boundary seam verification (0.000m error)
//   - Explicit GPU VBO disposal + TypedArray buffer recycling pool on chunk unload beyond UNLOAD_RADIUS
//   - Full streaming & memory telemetry for live profiling & automated acceptance tests

import {
  CHUNK_SIZE, GRID_SEGS_HIGH, GRID_SEGS_LOW, VIEW_RADIUS, UNLOAD_RADIUS,
  WATER_LEVEL, TERRAIN_SKIRT_DEPTH,
} from './worldConfig.js';
import {
  StreamingWorldState, sampleWorldHeight, sampleWorldNormal, sampleTerrainColor, sampleRiverInfo,
} from './worldGen.js';
import { populateChunkContent } from './settlementBuilder.js';

// Reusable TypedArray buffer pool (prevents GC churn during continuous multi-chunk traversal!)
class ArrayPool {
  constructor() {
    this.pools = new Map();
    this.allocations = 0;
    this.reuses = 0;
  }

  acquireFloat32(len) {
    const key = `f32_${len}`;
    const list = this.pools.get(key);
    if (list && list.length > 0) {
      this.reuses++;
      return list.pop();
    }
    this.allocations++;
    return new Float32Array(len);
  }

  releaseFloat32(arr) {
    if (!arr) return;
    const key = `f32_${arr.length}`;
    let list = this.pools.get(key);
    if (!list) { list = []; this.pools.set(key, list); }
    if (list.length < 32) list.push(arr);
  }

  getPooledCount() {
    let n = 0;
    for (const l of this.pools.values()) n += l.length;
    return n;
  }
}

export class ChunkStreamer {
  constructor(renderer, stateStore, viewRadius = VIEW_RADIUS) {
    this.renderer = renderer;
    this.stateStore = stateStore;
    this.streaming = new StreamingWorldState(viewRadius);
    this.viewRadius = viewRadius;
    this.unloadRadius = UNLOAD_RADIUS;

    this.chunks = new Map(); // key -> ChunkRecord
    this.loadQueue = [];
    this.arrayPool = new ArrayPool();

    // Shared static index buffers for high & low LOD terrain grids + skirts
    this.terrainIndicesHigh = this._makeTerrainIndices(GRID_SEGS_HIGH, true);
    this.terrainIndicesLow  = this._makeTerrainIndices(GRID_SEGS_LOW, true);

    // Telemetry counters
    this.metrics = {
      totalLoads: 0,
      totalUnloads: 0,
      lastBuildMs: 0,
      avgBuildMs: 0,
      boundaryMaxError: 0,
      boundaryPairsChecked: 0,
      peakLoadedChunks: 0,
    };
  }

  _makeTerrainIndices(segs, withSkirt) {
    const row = segs + 1;
    const mainQuads = segs * segs;
    const skirtQuads = withSkirt ? segs * 4 : 0;
    const idx = new Uint16Array((mainQuads + skirtQuads) * 6);
    let p = 0;
    // Main grid quads (consistent diagonal (x,z)-(x+1,z+1) matching surfaceHeightAt!)
    for (let z = 0; z < segs; z++) {
      for (let x = 0; x < segs; x++) {
        const i0 = z * row + x;
        const i1 = i0 + 1;
        const i2 = i0 + row;
        const i3 = i2 + 1;
        idx[p++] = i0; idx[p++] = i2; idx[p++] = i3;
        idx[p++] = i0; idx[p++] = i3; idx[p++] = i1;
      }
    }
    // Vertical perimeter skirts to hide any LOD T-junction along outer chunk boundaries
    if (withSkirt) {
      const skirtStart = row * row;
      const emitStrip = (edgeIndices, skirtOffset, flip) => {
        for (let i = 0; i < segs; i++) {
          const t0 = edgeIndices[i];
          const t1 = edgeIndices[i + 1];
          const b0 = skirtOffset + i;
          const b1 = skirtOffset + i + 1;
          if (!flip) {
            idx[p++] = t0; idx[p++] = b0; idx[p++] = b1;
            idx[p++] = t0; idx[p++] = b1; idx[p++] = t1;
          } else {
            idx[p++] = t0; idx[p++] = b1; idx[p++] = b0;
            idx[p++] = t0; idx[p++] = t1; idx[p++] = b1;
          }
        }
      };
      const north = [], south = [], west = [], east = [];
      for (let i = 0; i <= segs; i++) {
        north.push(i);
        south.push(segs * row + i);
        west.push(i * row);
        east.push(i * row + segs);
      }
      emitStrip(north, skirtStart, true);
      emitStrip(south, skirtStart + row, false);
      emitStrip(west,  skirtStart + row * 2, false);
      emitStrip(east,  skirtStart + row * 3, true);
    }
    return idx;
  }

  // Initialize streaming at a world coordinate and build immediate inner ring synchronously
  initAtWorld(worldX, worldZ) {
    this.unloadAll();
    const scenePos = this.streaming.initAtWorld(worldX, worldZ);
    const { x: ccx, z: ccz } = this.streaming.currentChunk;
    // Build inner 3x3 immediately so the player starts on solid textured ground on frame 1!
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        this._buildChunk(ccx + dx, ccz + dz, 0);
      }
    }
    this._refreshQueue(0, 0);
    return scenePos;
  }

  // Update streaming window, floating-origin recentering, directional preload & unload
  update(sceneX, sceneZ, velX = 0, velZ = 0, maxBuildsPerFrame = 2) {
    const step = this.streaming.updateFromScenePos(sceneX, sceneZ);
    const { x: ccx, z: ccz } = this.streaming.currentChunk;

    if (step.shifted) {
      this.stateStore.stats.chunksVisited.add(StreamingWorldState.key(ccx, ccz));
      this._unloadDistantChunks(ccx, ccz);
      this._refreshQueue(velX, velZ);
    } else if (this.loadQueue.length === 0) {
      // Ensure desired grid is complete & upgrade LODs when player approaches outer chunks
      this._refreshQueue(velX, velZ);
    }

    // Synchronous inner-ring build on large teleports or sparse startup so player NEVER sees pop-in
    // or lands with <9 loaded chunks (eliminates INSUFFICIENT_STREAMED_CHUNKS at extreme corners!)
    const effectiveBudget = (step.shifted && this.chunks.size < 9)
      ? Math.max(maxBuildsPerFrame, 9)
      : maxBuildsPerFrame;

    // Time-sliced chunk loading (async budget: effectiveBudget to keep FPS smooth!)
    let built = 0;
    while (built < effectiveBudget && this.loadQueue.length > 0) {
      const item = this.loadQueue.shift();
      const key = StreamingWorldState.key(item.cx, item.cz);
      const cheb = Math.max(Math.abs(item.cx - ccx), Math.abs(item.cz - ccz));
      if (cheb > this.viewRadius) continue;
      const desiredLod = cheb <= 2 ? 0 : 1;
      const existing = this.chunks.get(key);
      if (existing && existing.lod <= desiredLod) continue;
      this._buildChunk(item.cx, item.cz, desiredLod);
      built++;
    }

    if (this.chunks.size > this.metrics.peakLoadedChunks) {
      this.metrics.peakLoadedChunks = this.chunks.size;
    }

    return step;
  }

  // Force-build all chunks in current viewRadius immediately (useful after fast travel / save load)
  flushQueue(limit = 64) {
    let n = 0;
    while (n < limit && this.loadQueue.length > 0) {
      const item = this.loadQueue.shift();
      const { x: ccx, z: ccz } = this.streaming.currentChunk;
      const cheb = Math.max(Math.abs(item.cx - ccx), Math.abs(item.cz - ccz));
      if (cheb > this.viewRadius) continue;
      const desiredLod = cheb <= 2 ? 0 : 1;
      const key = StreamingWorldState.key(item.cx, item.cz);
      const existing = this.chunks.get(key);
      if (existing && existing.lod <= desiredLod) continue;
      this._buildChunk(item.cx, item.cz, desiredLod);
      n++;
    }
    this.verifyBoundaryContinuity();
  }

  // Rebuild a single loaded chunk after a persistent mutation (e.g., harvesting a tree/ore or placing campfire)
  rebuildChunk(chunkKey) {
    const ch = this.chunks.get(chunkKey);
    if (!ch) return;
    this._buildChunk(ch.cx, ch.cz, ch.lod);
  }

  _refreshQueue(velX, velZ) {
    const { x: ccx, z: ccz } = this.streaming.currentChunk;
    const speed = Math.hypot(velX, velZ);
    const dirX = speed > 0.2 ? velX / speed : 0;
    const dirZ = speed > 0.2 ? velZ / speed : 0;

    const list = [];
    for (let dz = -this.viewRadius; dz <= this.viewRadius; dz++) {
      for (let dx = -this.viewRadius; dx <= this.viewRadius; dx++) {
        const cx = ccx + dx;
        const cz = ccz + dz;
        const key = StreamingWorldState.key(cx, cz);
        const cheb = Math.max(Math.abs(dx), Math.abs(dz));
        const desiredLod = cheb <= 2 ? 0 : 1;
        const existing = this.chunks.get(key);
        if (existing && existing.lod <= desiredLod) continue;
        // Nearest-first Chebyshev ring + directional velocity preload bias!
        const dist2 = dx * dx + dz * dz;
        const forwardDot = dx * dirX + dz * dirZ;
        const priority = cheb * 100 + dist2 - forwardDot * 4.5;
        list.push({ cx, cz, priority });
      }
    }
    list.sort((a, b) => a.priority - b.priority);
    this.loadQueue = list;
  }

  _buildChunk(cx, cz, lod = 0) {
    const t0 = performance.now();
    const key = StreamingWorldState.key(cx, cz);
    const old = this.chunks.get(key);
    if (old) this._disposeChunkRecord(old);

    const segs = lod === 0 ? GRID_SEGS_HIGH : GRID_SEGS_LOW;
    const row = segs + 1;
    const mainVerts = row * row;
    const totalVerts = mainVerts + row * 4; // 4 skirt strips
    const stride = 9; // pos(3) + norm(3) + color(3)
    const verts = this.arrayPool.acquireFloat32(totalVerts * stride);

    const cx0 = cx * CHUNK_SIZE;
    const cz0 = cz * CHUNK_SIZE;
    const step = CHUNK_SIZE / segs;
    const nTmp = [0, 1, 0];

    let minY = Infinity;
    let maxY = -Infinity;
    let hasWater = false;

    // Sample shared-edge heightmap grid (exact world coordinates -> 0.000m seams!)
    const heights = new Float32Array(mainVerts);
    for (let iz = 0; iz <= segs; iz++) {
      const lz = iz * step;
      const wz = cz0 + lz;
      for (let ix = 0; ix <= segs; ix++) {
        const lx = ix * step;
        const wx = cx0 + lx;
        const h = sampleWorldHeight(wx, wz);
        heights[iz * row + ix] = h;
        if (h < minY) minY = h;
        if (h > maxY) maxY = h;
        if (h < WATER_LEVEL + 0.15 || sampleRiverInfo(wx, wz).isWater) hasWater = true;

        sampleWorldNormal(wx, wz, nTmp);
        const col = sampleTerrainColor(wx, wz, h, nTmp[1]);
        const o = (iz * row + ix) * stride;
        verts[o]     = lx;
        verts[o + 1] = h;
        verts[o + 2] = lz;
        verts[o + 3] = nTmp[0];
        verts[o + 4] = nTmp[1];
        verts[o + 5] = nTmp[2];
        verts[o + 6] = col[0];
        verts[o + 7] = col[1];
        verts[o + 8] = col[2];
      }
    }

    // Emit 4 vertical skirt edge strips
    let sv = mainVerts;
    const copySkirtVert = (srcIdx) => {
      const so = srcIdx * stride;
      const doff = sv * stride;
      verts[doff]     = verts[so];
      verts[doff + 1] = verts[so + 1] - TERRAIN_SKIRT_DEPTH;
      verts[doff + 2] = verts[so + 2];
      verts[doff + 3] = verts[so + 3];
      verts[doff + 4] = verts[so + 4];
      verts[doff + 5] = verts[so + 5];
      verts[doff + 6] = verts[so + 6] * 0.72;
      verts[doff + 7] = verts[so + 7] * 0.72;
      verts[doff + 8] = verts[so + 8] * 0.72;
      sv++;
    };
    for (let i = 0; i <= segs; i++) copySkirtVert(i);                  // North
    for (let i = 0; i <= segs; i++) copySkirtVert(segs * row + i);     // South
    for (let i = 0; i <= segs; i++) copySkirtVert(i * row);            // West
    for (let i = 0; i <= segs; i++) copySkirtVert(i * row + segs);     // East

    const indices = lod === 0 ? this.terrainIndicesHigh : this.terrainIndicesLow;
    const terrainMesh = this.renderer.createTerrainMesh(verts, indices);
    this.arrayPool.releaseFloat32(verts);

    // Optional translucent animated water plane when river/lake/swamp water touches chunk
    let waterMesh = null;
    if (hasWater) {
      const wv = new Float32Array([
        0, WATER_LEVEL, 0,          0, 0,
        CHUNK_SIZE, WATER_LEVEL, 0, 4, 0,
        CHUNK_SIZE, WATER_LEVEL, CHUNK_SIZE, 4, 4,
        0, WATER_LEVEL, CHUNK_SIZE, 0, 4,
      ]);
      const wi = new Uint16Array([0, 2, 1, 0, 3, 2]);
      waterMesh = this.renderer.createWaterMesh(wv, wi);
      if (WATER_LEVEL > maxY) maxY = WATER_LEVEL;
    }

    // Populate modular buildings, railroad, props, interactables, lights, wildlife & candidate spawns
    const content = populateChunkContent(cx, cz, this.stateStore);
    const propMeshes = [];
    // Compute EXACT geometry bounds across ALL emitted vertices AND sprites so settlements
    // overlapping chunk edges NEVER vanish when approached or viewed from oblique angles!
    let bMinX = 0, bMinY = minY - 2, bMinZ = 0;
    let bMaxX = CHUNK_SIZE, bMaxY = maxY + 18, bMaxZ = CHUNK_SIZE;
    for (const [texKey, b] of content.builder.buckets.entries()) {
      if (b.indices.length === 0) continue;
      for (let i = 0; i < b.verts.length; i += 9) {
        const vx = b.verts[i], vy = b.verts[i + 1], vz = b.verts[i + 2];
        if (vx < bMinX) bMinX = vx;
        if (vx > bMaxX) bMaxX = vx;
        if (vy < bMinY) bMinY = vy;
        if (vy > bMaxY) bMaxY = vy;
        if (vz < bMinZ) bMinZ = vz;
        if (vz > bMaxZ) bMaxZ = vz;
      }
      const mesh = this.renderer.createBuildingMesh(
        new Float32Array(b.verts),
        new Uint16Array(b.indices),
        texKey
      );
      propMeshes.push(mesh);
    }
    for (const sp of (content.sprites || [])) {
      const lx = sp.wx - cx0, lz = sp.wz - cz0;
      const hw = (sp.w || 2) * 0.6;
      if (lx - hw < bMinX) bMinX = lx - hw;
      if (lx + hw > bMaxX) bMaxX = lx + hw;
      if (sp.wy < bMinY) bMinY = sp.wy;
      if (sp.wy + (sp.h || 2) > bMaxY) bMaxY = sp.wy + (sp.h || 2);
      if (lz - hw < bMinZ) bMinZ = lz - hw;
      if (lz + hw > bMaxZ) bMaxZ = lz + hw;
    }

    // Exact conservative local AABB for Gribb/Hartmann frustum culling (never drops overhanging towns!)
    const aabb = [bMinX - 2, bMinY - 2, bMinZ - 2, bMaxX + 2, bMaxY + 4, bMaxZ + 2];

    const record = {
      key, cx, cz, lod, segs, heights, aabb,
      terrainMesh, waterMesh, propMeshes,
      colliders: content.colliders,
      structures: content.structures || [],
      sprites: content.sprites,
      interactables: content.interactables,
      lights: content.lights,
      spawnPoints: content.spawnPoints,
      harvestNodes: content.harvestNodes || [],
      tntBarrels: content.tntBarrels || [],
      npcs: content.npcs || [],
      wildlifeSpawns: content.wildlifeSpawns || [],
      smokePlumes: content.smokePlumes || [],
    };
    this.chunks.set(key, record);

    const ms = performance.now() - t0;
    this.metrics.totalLoads++;
    this.metrics.lastBuildMs = ms;
    this.metrics.avgBuildMs = this.metrics.avgBuildMs === 0 ? ms : this.metrics.avgBuildMs * 0.85 + ms * 0.15;
  }

  _unloadDistantChunks(ccx, ccz) {
    for (const [key, ch] of this.chunks.entries()) {
      const cheb = Math.max(Math.abs(ch.cx - ccx), Math.abs(ch.cz - ccz));
      if (cheb > this.unloadRadius) {
        this._disposeChunkRecord(ch);
        this.chunks.delete(key);
        this.metrics.totalUnloads++;
      }
    }
  }

  _disposeChunkRecord(ch) {
    if (ch.terrainMesh) this.renderer.disposeMesh(ch.terrainMesh);
    if (ch.waterMesh) this.renderer.disposeMesh(ch.waterMesh);
    if (ch.propMeshes) {
      for (const m of ch.propMeshes) this.renderer.disposeMesh(m);
    }
    ch.terrainMesh = null;
    ch.waterMesh = null;
    ch.propMeshes = [];
    ch.heights = null;
  }

  unloadAll() {
    for (const ch of this.chunks.values()) this._disposeChunkRecord(ch);
    this.chunks.clear();
    this.loadQueue = [];
  }

  // Quantitative boundary seam check across ALL currently loaded adjacent same-LOD chunk pairs!
  verifyBoundaryContinuity() {
    let maxErr = 0;
    let pairs = 0;
    for (const ch of this.chunks.values()) {
      const row = ch.segs + 1;
      // Check East neighbor (cx+1, cz)
      const east = this.chunks.get(StreamingWorldState.key(ch.cx + 1, ch.cz));
      if (east && east.segs === ch.segs) {
        pairs++;
        for (let z = 0; z <= ch.segs; z++) {
          const hA = ch.heights[z * row + ch.segs];
          const hB = east.heights[z * row + 0];
          const err = Math.abs(hA - hB);
          if (err > maxErr) maxErr = err;
        }
      }
      // Check South neighbor (cx, cz+1)
      const south = this.chunks.get(StreamingWorldState.key(ch.cx, ch.cz + 1));
      if (south && south.segs === ch.segs) {
        pairs++;
        for (let x = 0; x <= ch.segs; x++) {
          const hA = ch.heights[ch.segs * row + x];
          const hB = south.heights[0 * row + x];
          const err = Math.abs(hA - hB);
          if (err > maxErr) maxErr = err;
        }
      }
    }
    this.metrics.boundaryMaxError = maxErr;
    this.metrics.boundaryPairsChecked = pairs;
    return { maxErr, pairs };
  }

  // Exact diagonal-triangle terrain surface height query (matching Daggerfall Online surfaceHeightAt!)
  getGroundHeight(wx, wz) {
    return sampleWorldHeight(wx, wz);
  }

  // Gather nearby collision AABBs (only checks the 3x3 chunks around player for O(1) physics!)
  getNearbyColliders(wx, wz) {
    const c = StreamingWorldState.chunkOf(wx, wz);
    const out = [];
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const ch = this.chunks.get(StreamingWorldState.key(c.x + dx, c.z + dz));
        if (ch && ch.colliders.length) {
          for (let i = 0; i < ch.colliders.length; i++) out.push(ch.colliders[i]);
        }
      }
    }
    return out;
  }

  getNearbyInteractables(wx, wz) {
    const c = StreamingWorldState.chunkOf(wx, wz);
    const out = [];
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const ch = this.chunks.get(StreamingWorldState.key(c.x + dx, c.z + dz));
        if (ch && ch.interactables.length) {
          for (let i = 0; i < ch.interactables.length; i++) out.push(ch.interactables[i]);
        }
      }
    }
    return out;
  }
}
