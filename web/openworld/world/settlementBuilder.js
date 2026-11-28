// Modular Frontier Settlement, Building & Landmark Assembler
// Modeled on Daggerfall Unity RMBLayout + daggerfall-js-source urban/townFabric.js:
// Builds authentic Western Saloons, Churches, Sheriff Offices, General Stores, Water Towers,
// Railroad Depots, Mine Timber Headframes & Enterable Adits, Cemeteries, Ruins, and
// Cultist Monolith Circles into batched chunk geometry + collision AABBs + interactive entities.

import { hash2f, mulberry32 } from '../engine/math.js';
import { CHUNK_SIZE, WATER_LEVEL, BIOMES, FRONTIER_LOCATIONS, RAILROAD_PATH } from './worldConfig.js';
import {
  sampleWorldHeight, sampleBiome, sampleRoadDistance, sampleRailDistance, sampleRiverInfo,
} from './worldGen.js';

// Geometry batch builder helper (emits position[3], normal[3], uv[2], emissive[1] per vertex)
export class BoxBatchBuilder {
  constructor() {
    this.buckets = new Map(); // texKey -> { verts: [], indices: [], vcount: 0 }
  }

  _bucket(texKey) {
    let b = this.buckets.get(texKey);
    if (!b) {
      b = { verts: [], indices: [], vcount: 0 };
      this.buckets.set(texKey, b);
    }
    return b;
  }

  // Emit an axis-aligned textured box in chunk-local coords [x0..x1, y0..y1, z0..z1]
  addBox(texKey, x0, y0, z0, x1, y1, z1, uvScale = 0.25, emissive = 0.0) {
    const b = this._bucket(texKey);
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    const faces = [
      // +Z front
      { n: [0, 0, 1], p: [[x0,y0,z1,0,0],[x1,y0,z1,w*uvScale,0],[x1,y1,z1,w*uvScale,h*uvScale],[x0,y1,z1,0,h*uvScale]] },
      // -Z back
      { n: [0, 0, -1], p: [[x1,y0,z0,0,0],[x0,y0,z0,w*uvScale,0],[x0,y1,z0,w*uvScale,h*uvScale],[x1,y1,z0,0,h*uvScale]] },
      // +X right
      { n: [1, 0, 0], p: [[x1,y0,z1,0,0],[x1,y0,z0,d*uvScale,0],[x1,y1,z0,d*uvScale,h*uvScale],[x1,y1,z1,0,h*uvScale]] },
      // -X left
      { n: [-1, 0, 0], p: [[x0,y0,z0,0,0],[x0,y0,z1,d*uvScale,0],[x0,y1,z1,d*uvScale,h*uvScale],[x0,y1,z0,0,h*uvScale]] },
      // +Y top
      { n: [0, 1, 0], p: [[x0,y1,z1,0,0],[x1,y1,z1,w*uvScale,0],[x1,y1,z0,w*uvScale,d*uvScale],[x0,y1,z0,0,d*uvScale]] },
      // -Y bottom (seals mine ceilings, porch canopies & elevated water towers!)
      { n: [0, -1, 0], p: [[x0,y0,z0,0,0],[x1,y0,z0,w*uvScale,0],[x1,y0,z1,w*uvScale,d*uvScale],[x0,y0,z1,0,d*uvScale]] },
    ];
    for (const f of faces) {
      const base = b.vcount;
      for (const v of f.p) {
        b.verts.push(v[0], v[1], v[2], f.n[0], f.n[1], f.n[2], v[3], v[4], emissive);
      }
      b.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      b.vcount += 4;
    }
  }

  // Emit a pitched Western roof prism
  addPitchedRoof(texKey, x0, y0, z0, x1, y1, z1, peakH = 2.4) {
    const b = this._bucket(texKey);
    const xm = (x0 + x1) * 0.5;
    const yp = y1 + peakH;
    const addTri = (a, c, d, nx, ny, nz) => {
      const base = b.vcount;
      b.verts.push(a[0],a[1],a[2], nx,ny,nz, 0,0, 0);
      b.verts.push(c[0],c[1],c[2], nx,ny,nz, 1,0, 0);
      b.verts.push(d[0],d[1],d[2], nx,ny,nz, 0.5,1, 0);
      b.indices.push(base, base + 1, base + 2);
      b.vcount += 3;
    };
    const addQuad = (p0, p1, p2, p3, nx, ny, nz) => {
      const base = b.vcount;
      b.verts.push(p0[0],p0[1],p0[2], nx,ny,nz, 0,0, 0);
      b.verts.push(p1[0],p1[1],p1[2], nx,ny,nz, 2,0, 0);
      b.verts.push(p2[0],p2[1],p2[2], nx,ny,nz, 2,2, 0);
      b.verts.push(p3[0],p3[1],p3[2], nx,ny,nz, 0,2, 0);
      b.indices.push(base, base+1, base+2, base, base+2, base+3);
      b.vcount += 4;
    };
    // Left roof slope
    addQuad([x0-0.4, y1, z0-0.4], [x0-0.4, y1, z1+0.4], [xm, yp, z1+0.4], [xm, yp, z0-0.4], -0.6, 0.8, 0);
    // Right roof slope
    addQuad([xm, yp, z0-0.4], [xm, yp, z1+0.4], [x1+0.4, y1, z1+0.4], [x1+0.4, y1, z0-0.4], 0.6, 0.8, 0);
    // Gable ends
    addTri([x0, y1, z1], [x1, y1, z1], [xm, yp, z1], 0, 0, 1);
    addTri([x1, y1, z0], [x0, y1, z0], [xm, yp, z0], 0, 0, -1);
  }
}

// Helper: emit one modular frontier building in chunk-local space + collision AABB + glowing windows
function emitBuilding(builder, colliders, lights, cx0, cz0, wx, wz, bw, bh, bd, style) {
  const lx = wx - cx0;
  const lz = wz - cz0;
  const y = sampleWorldHeight(wx, wz) - 0.35; // Seat foundation slightly into terrain so zero floating!
  const hw = bw * 0.5;
  const hd = bd * 0.5;

  const wallTex = style === 'saloon' ? 'saloon_wall'
    : style === 'church' ? 'chapel_wall'
    : style === 'stone' ? 'bank_stone'
    : style === 'adobe' ? 'adobe_wall'
    : 'wood_wall';

  // Main building body
  builder.addBox(wallTex, lx - hw, y, lz - hd, lx + hw, y + bh, lz + hd, 0.22, 0.0);

  // Wooden front porch boardwalk + posts
  builder.addBox('planks', lx - hw - 0.6, y, lz + hd, lx + hw + 0.6, y + 0.38, lz + hd + 2.4, 0.4, 0.0);
  builder.addBox('dark_timber', lx - hw, y + 0.38, lz + hd + 2.0, lx - hw + 0.32, y + 3.4, lz + hd + 2.32, 0.4, 0.0);
  builder.addBox('dark_timber', lx + hw - 0.32, y + 0.38, lz + hd + 2.0, lx + hw, y + 3.4, lz + hd + 2.32, 0.4, 0.0);
  builder.addBox('roof_shingle', lx - hw - 0.5, y + 3.35, lz + hd, lx + hw + 0.5, y + 3.65, lz + hd + 2.6, 0.35, 0.0);

  // Front doorway
  builder.addBox('door_wood', lx - 1.0, y + 0.38, lz + hd - 0.05, lx + 1.0, y + 3.0, lz + hd + 0.12, 0.45, 0.0);

  // Warm emissive frontier windows (glow brightly at dusk/night via shader!)
  builder.addBox('saloon_wall', lx - hw + 1.4, y + 1.6, lz + hd + 0.02, lx - 1.6, y + 3.0, lz + hd + 0.14, 0.4, 0.95);
  builder.addBox('saloon_wall', lx + 1.6, y + 1.6, lz + hd + 0.02, lx + hw - 1.4, y + 3.0, lz + hd + 0.14, 0.4, 0.95);

  if (style === 'saloon' || style === 'store' || style === 'sheriff') {
    // Classic Western False-Front Parapet Facade!
    builder.addBox('dark_timber', lx - hw - 0.15, y + bh, lz + hd - 0.65, lx + hw + 0.15, y + bh + 2.1, lz + hd + 0.15, 0.25, 0.0);
    builder.addPitchedRoof('roof_shingle', lx - hw, y, lz - hd, lx + hw, y + bh, lz + hd - 0.5, 1.8);
  } else if (style === 'church') {
    // Frontier Church Steeple + Bell Tower + Cross!
    builder.addPitchedRoof('roof_shingle', lx - hw, y, lz - hd, lx + hw, y + bh, lz + hd, 2.8);
    builder.addBox('bank_stone', lx - 1.5, y + bh, lz + hd - 3.4, lx + 1.5, y + bh + 6.2, lz + hd - 0.4, 0.25, 0.0);
    builder.addPitchedRoof('roof_shingle', lx - 1.6, y + bh, lz + hd - 3.5, lx + 1.6, y + bh + 6.2, lz + hd - 0.3, 2.5);
    // Timber cross atop spire
    builder.addBox('dark_timber', lx - 0.16, y + bh + 8.5, lz + hd - 2.05, lx + 0.16, y + bh + 11.2, lz + hd - 1.75, 0.5, 0.0);
    builder.addBox('dark_timber', lx - 0.95, y + bh + 10.1, lz + hd - 2.05, lx + 0.95, y + bh + 10.42, lz + hd - 1.75, 0.5, 0.0);
  } else {
    builder.addPitchedRoof('roof_shingle', lx - hw, y, lz - hd, lx + hw, y + bh, lz + hd, 1.9);
  }

  // Porch lantern light
  lights.push({ wx, wy: y + 3.1, wz: wz + hd + 1.6, range: 18, color: [1.0, 0.72, 0.36] });

  // World-space collision AABB
  colliders.push({
    minX: wx - hw - 0.2, maxX: wx + hw + 0.2,
    minY: y, maxY: y + bh + 2.5,
    minZ: wz - hd - 0.2, maxZ: wz + hd + 0.2,
  });
}

// Helper: Water Tower landmark
function emitWaterTower(builder, colliders, cx0, cz0, wx, wz) {
  const lx = wx - cx0, lz = wz - cz0;
  const y = sampleWorldHeight(wx, wz) - 0.3;
  // 4 timber trestle legs
  for (const dx of [-1.8, 1.8]) {
    for (const dz of [-1.8, 1.8]) {
      builder.addBox('dark_timber', lx + dx - 0.25, y, lz + dz - 0.25, lx + dx + 0.25, y + 7.2, lz + dz + 0.25, 0.4);
    }
  }
  // Wooden tank & conical cap
  builder.addBox('planks', lx - 2.4, y + 7.0, lz - 2.4, lx + 2.4, y + 11.4, lz + 2.4, 0.25);
  builder.addPitchedRoof('roof_shingle', lx - 2.6, y + 7.0, lz - 2.6, lx + 2.6, y + 11.4, lz + 2.6, 2.0);
  colliders.push({ minX: wx - 2.2, maxX: wx + 2.2, minY: y, maxY: y + 11, minZ: wz - 2.2, maxZ: wz + 2.2 });
}

// Helper: Enterable Mine Timber Headframe & Portal Adit
function emitMineEntrance(builder, colliders, interactables, lights, cx0, cz0, loc) {
  const wx = loc.x, wz = loc.z;
  const lx = wx - cx0, lz = wz - cz0;
  const y = sampleWorldHeight(wx, wz) - 0.4;
  // Rock cliff backing behind mine adit
  builder.addBox('cave_rock', lx - 7.5, y, lz - 8.5, lx + 7.5, y + 8.5, lz - 1.5, 0.22);
  builder.addBox('mesa_rock', lx - 8.5, y, lz - 9.5, lx - 4.0, y + 7.0, lz + 1.0, 0.22);
  builder.addBox('mesa_rock', lx + 4.0, y, lz - 9.5, lx + 8.5, y + 7.0, lz + 1.0, 0.22);
  // Timber portal frame
  builder.addBox('dark_timber', lx - 2.4, y, lz - 1.6, lx - 1.7, y + 4.4, lz + 0.6, 0.4);
  builder.addBox('dark_timber', lx + 1.7, y, lz - 1.6, lx + 2.4, y + 4.4, lz + 0.6, 0.4);
  builder.addBox('dark_timber', lx - 2.8, y + 4.1, lz - 1.8, lx + 2.8, y + 4.9, lz + 0.8, 0.4);
  // Glowing rift-dark portal interior slab
  builder.addBox('rift_stone', lx - 1.7, y + 0.2, lz - 1.5, lx + 1.7, y + 4.1, lz - 1.0, 0.35, 0.9);
  // Timber ore-hoist headframe tower above adit
  builder.addBox('dark_timber', lx - 1.5, y + 4.8, lz - 1.0, lx - 1.1, y + 10.5, lz - 0.6, 0.4);
  builder.addBox('dark_timber', lx + 1.1, y + 4.8, lz - 1.0, lx + 1.5, y + 10.5, lz - 0.6, 0.4);
  builder.addBox('dark_timber', lx - 1.8, y + 9.8, lz - 1.2, lx + 1.8, y + 10.5, lz - 0.4, 0.4);

  lights.push({ wx, wy: y + 3.6, wz: wz + 1.5, range: 20, color: [0.35, 0.82, 1.0] });
  colliders.push({ minX: wx - 7.5, maxX: wx + 7.5, minY: y, maxY: y + 8.5, minZ: wz - 8.5, maxZ: wz - 1.4 });
  interactables.push({
    id: `enter_${loc.id}`,
    kind: 'dungeon_entrance',
    locationId: loc.id,
    label: `Enter ${loc.name}`,
    wx, wy: y + 1.8, wz: wz + 1.4,
    radius: 4.5,
  });
}

// Helper: Occult Monolith Stone Circle / Ruin Archway
function emitOccultRuins(builder, colliders, interactables, lights, cx0, cz0, loc) {
  const wx = loc.x, wz = loc.z;
  const lx = wx - cx0, lz = wz - cz0;
  const y = sampleWorldHeight(wx, wz) - 0.3;
  // Ring of 6 obsidian stone monolith pillars
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const px = lx + Math.cos(ang) * 9.5;
    const pz = lz + Math.sin(ang) * 9.5;
    const ph = 5.5 + (i % 2) * 2.2;
    builder.addBox('cave_rock', px - 1.0, y, pz - 1.0, px + 1.0, y + ph, pz + 1.0, 0.25);
    builder.addBox('rift_stone', px - 0.45, y + ph - 1.2, pz - 1.08, px + 0.45, y + ph - 0.2, pz + 1.08, 0.5, 1.0);
    colliders.push({
      minX: wx + Math.cos(ang) * 9.5 - 1.0, maxX: wx + Math.cos(ang) * 9.5 + 1.0,
      minY: y, maxY: y + ph,
      minZ: wz + Math.sin(ang) * 9.5 - 1.0, maxZ: wz + Math.sin(ang) * 9.5 + 1.0,
    });
  }
  // Central cursed portal dais
  builder.addBox('cobble', lx - 3.0, y, lz - 3.0, lx + 3.0, y + 0.9, lz + 3.0, 0.35);
  builder.addBox('rift_stone', lx - 1.1, y + 0.9, lz - 1.1, lx + 1.1, y + 3.6, lz + 1.1, 0.4, 1.0);
  lights.push({ wx, wy: y + 3.8, wz, range: 22, color: [0.78, 0.32, 1.0] });
  if (loc.dungeon) {
    interactables.push({
      id: `enter_${loc.id}`,
      kind: 'dungeon_entrance',
      locationId: loc.id,
      label: `Descend into ${loc.name}`,
      wx, wy: y + 2.0, wz: wz + 2.6,
      radius: 4.8,
    });
  } else {
    interactables.push({
      id: `shrine_${loc.id}`,
      kind: 'occult_shrine',
      locationId: loc.id,
      label: `Commune at ${loc.name}`,
      wx, wy: y + 2.0, wz: wz + 2.6,
      radius: 4.2,
    });
  }
}

// Helper: Wooden Gallows Landmark
function emitGallows(builder, cx0, cz0, wx, wz) {
  const lx = wx - cx0, lz = wz - cz0;
  const y = sampleWorldHeight(wx, wz) - 0.25;
  builder.addBox('planks', lx - 2.6, y, lz - 2.2, lx + 2.6, y + 1.1, lz + 2.2, 0.35);
  builder.addBox('dark_timber', lx - 2.0, y + 1.1, lz - 0.2, lx - 1.6, y + 5.2, lz + 0.2, 0.4);
  builder.addBox('dark_timber', lx + 1.6, y + 1.1, lz - 0.2, lx + 2.0, y + 5.2, lz + 0.2, 0.4);
  builder.addBox('dark_timber', lx - 2.2, y + 4.9, lz - 0.25, lx + 2.2, y + 5.35, lz + 0.25, 0.4);
}

// Helper: Continuous Iron Railroad Tracks & Wooden Ties placed smoothly along chunk!
function emitRailroadInChunk(builder, cx0, cz0) {
  for (let i = 0; i < RAILROAD_PATH.length - 1; i++) {
    const [ax, az] = RAILROAD_PATH[i];
    const [bx, bz] = RAILROAD_PATH[i + 1];
    const segLen = Math.hypot(bx - ax, bz - az);
    const steps = Math.ceil(segLen / 3.0);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const wx = ax + (bx - ax) * t;
      const wz = az + (bz - az) * t;
      if (wx < cx0 || wx >= cx0 + CHUNK_SIZE || wz < cz0 || wz >= cz0 + CHUNK_SIZE) continue;
      const y = sampleWorldHeight(wx, wz);
      const lx = wx - cx0, lz = wz - cz0;
      builder.addBox('rail_ties', lx - 1.6, y + 0.03, lz - 1.6, lx + 1.6, y + 0.22, lz + 1.6, 0.32);
      // Trestle bridge piers whenever crossing river/low ground
      if (y <= WATER_LEVEL + 1.9 && (s % 3 === 0)) {
        builder.addBox('dark_timber', lx - 1.5, y - 3.6, lz - 0.35, lx - 1.0, y + 0.1, lz + 0.35, 0.4);
        builder.addBox('dark_timber', lx + 1.0, y - 3.6, lz - 0.35, lx + 1.5, y + 0.1, lz + 0.35, 0.4);
      }
      // Wooden telegraph poles every 10th tie
      if (s % 10 === 0) {
        builder.addBox('dark_timber', lx + 3.6, y - 0.2, lz - 0.2, lx + 4.0, y + 6.4, lz + 0.2, 0.4);
        builder.addBox('dark_timber', lx + 2.7, y + 5.7, lz - 0.15, lx + 4.9, y + 6.0, lz + 0.15, 0.4);
      }
    }
  }
}

// ---- MAIN PER-CHUNK POPULATOR (Structures, Props, Harvestables, Interactables, Spawns) ----
export function populateChunkContent(cx, cz, chunkKey, stateStore) {
  const cx0 = cx * CHUNK_SIZE;
  const cz0 = cz * CHUNK_SIZE;
  const builder = new BoxBatchBuilder();
  const colliders = [];
  const sprites = [];       // Static & harvestable billboard sprites
  const interactables = []; // [E] interactables (NPCs, workbenches, chests, mines, shrines, trees, ore)
  const lights = [];        // Point lights (lanterns, campfires, shrines)
  const spawnPoints = [];   // Candidate wilderness enemy spawn anchors (budget-controlled!)

  // 1. Continuous Railroad Track & Telegraph Poles
  emitRailroadInChunk(builder, cx0, cz0);

  // 2. Named Settlements, Towns, Mines, Cemeteries, Ruins & Camps whose center lies in this chunk
  for (const loc of FRONTIER_LOCATIONS) {
    if (loc.x < cx0 || loc.x >= cx0 + CHUNK_SIZE || loc.z < cz0 || loc.z >= cz0 + CHUNK_SIZE) continue;

    if (loc.type === 'town' || loc.type === 'rail_town' || loc.type === 'mining_town' || loc.type === 'church_town' || loc.type === 'abandoned_town') {
      // Frontier Town Main Street Layout (Saloon, General Store, Sheriff Office, Church/Depot, Water Tower, Workbench, Sheriff NPC, Campfire)
      const lx0 = loc.x, lz0 = loc.z;
      emitBuilding(builder, colliders, lights, cx0, cz0, lx0 - 15, lz0 - 12, 11, 5.4, 9, 'saloon');
      emitBuilding(builder, colliders, lights, cx0, cz0, lx0 + 15, lz0 - 12, 10, 4.6, 8, 'store');
      emitBuilding(builder, colliders, lights, cx0, cz0, lx0 - 15, lz0 + 14, 9.5, 4.4, 8, loc.type === 'church_town' ? 'church' : 'sheriff');
      emitBuilding(builder, colliders, lights, cx0, cz0, lx0 + 15, lz0 + 14, 10, 4.8, 8.5, loc.type === 'mining_town' ? 'stone' : 'adobe');
      emitWaterTower(builder, colliders, cx0, cz0, lx0 + 23, lz0 - 2);
      if (loc.type === 'abandoned_town') {
        emitGallows(builder, cx0, cz0, lx0, lz0 + 2);
      }

      // Town Center Interactive Hub (Workbench + Rest Bedroll + Sheriff NPC + Supply Crate + Campfire)
      const hy = sampleWorldHeight(lx0, lz0);
      const wbX = lx0 + 4.5, wbZ = lz0 - 4.0;
      const wbY = sampleWorldHeight(wbX, wbZ);
      sprites.push({ id: `${loc.id}_wb`, tex: 'workbench', wx: wbX, wy: wbY, wz: wbZ, w: 2.2, h: 1.8 });
      interactables.push({
        id: `${loc.id}_wb`, kind: 'workbench', locationId: loc.id,
        label: `Use Frontier Workbench (Mods & Craft)`, wx: wbX, wy: wbY + 1.0, wz: wbZ, radius: 3.4,
      });

      const cfX = lx0 - 4.2, cfZ = lz0 + 2.5;
      const cfY = sampleWorldHeight(cfX, cfZ);
      sprites.push({ id: `${loc.id}_fire`, tex: 'campfire', wx: cfX, wy: cfY, wz: cfZ, w: 1.6, h: 1.6, emissive: true });
      lights.push({ wx: cfX, wy: cfY + 1.4, wz: cfZ, range: 16, color: [1.0, 0.62, 0.24] });
      interactables.push({
        id: `${loc.id}_rest`, kind: 'rest_fire', locationId: loc.id,
        label: `Rest at Frontier Campfire (Heal & Pass Time)`, wx: cfX, wy: cfY + 0.9, wz: cfZ, radius: 3.4,
      });

      if (loc.safe) {
        const npcX = lx0 - 7.5, npcZ = lz0 + 6.5;
        const npcY = sampleWorldHeight(npcX, npcZ);
        sprites.push({ id: `${loc.id}_sheriff`, tex: 'npc_sheriff', wx: npcX, wy: npcY, wz: npcZ, w: 1.4, h: 2.3 });
        interactables.push({
          id: `${loc.id}_sheriff`, kind: 'npc', locationId: loc.id,
          npcName: loc.id === 'dustwater' ? 'Marshal Harlan Cole' : `${loc.name} Sheriff`,
          label: `Speak with ${loc.id === 'dustwater' ? 'Marshal Harlan Cole' : 'Town Sheriff'}`,
          wx: npcX, wy: npcY + 1.2, wz: npcZ, radius: 3.6,
        });
      }

      // One town supply chest (persists looted state!)
      const crId = `crate_${loc.id}`;
      if (!stateStore.isLooted(chunkKey, crId)) {
        const crX = lx0 + 9.5, crZ = lz0 + 6.0;
        const crY = sampleWorldHeight(crX, crZ);
        sprites.push({ id: crId, tex: 'crate', wx: crX, wy: crY, wz: crZ, w: 1.5, h: 1.3 });
        interactables.push({
          id: crId, kind: 'crate', chunkKey, label: `Open Frontier Supply Chest`,
          wx: crX, wy: crY + 0.8, wz: crZ, radius: 3.2,
        });
      }

      // Starter harvestables right outside Dustwater Crossing so players can immediately test chopping/mining/persistence!
      if (loc.id === 'dustwater') {
        const starterNodes = [
          { id: 'dw_tree_1', kind: 'tree', tex: 'tree_pine', wx: 18, wz: -22, w: 4.0, h: 6.4 },
          { id: 'dw_tree_2', kind: 'tree', tex: 'tree_pine', wx: -20, wz: -23, w: 3.8, h: 6.0 },
          { id: 'dw_ore_1',  kind: 'ore_silver', tex: 'ore_silver', wx: 22, wz: 18, w: 2.0, h: 2.4 },
        ];
        for (const nd of starterNodes) {
          if (stateStore.isHarvested(chunkKey, nd.id)) continue;
          const ny = sampleWorldHeight(nd.wx, nd.wz);
          sprites.push({ id: nd.id, tex: nd.tex, wx: nd.wx, wy: ny, wz: nd.wz, w: nd.w, h: nd.h });
          interactables.push({
            id: nd.id, kind: nd.kind, chunkKey,
            label: nd.kind === 'tree' ? 'Chop Highland Pine (+Timber)' : 'Mine Silver Ore Vein (+Silver)',
            wx: nd.wx, wy: ny + 1.2, wz: nd.wz, radius: 3.8,
          });
        }
      }
    } else if (loc.type === 'mine') {
      emitMineEntrance(builder, colliders, interactables, lights, cx0, cz0, loc);
      // Rich silver & iron veins outside the mine adit
      for (let i = 0; i < 3; i++) {
        const oid = `ore_${loc.id}_${i}`;
        if (stateStore.isHarvested(chunkKey, oid)) continue;
        const ox = loc.x + (i - 1) * 6.5;
        const oz = loc.z + 6.5 + (i % 2) * 3.0;
        const oy = sampleWorldHeight(ox, oz);
        const silver = i === 1;
        sprites.push({ id: oid, tex: silver ? 'ore_silver' : 'ore_iron', wx: ox, wy: oy, wz: oz, w: 2.1, h: 2.5 });
        interactables.push({
          id: oid, kind: silver ? 'ore_silver' : 'ore_iron', chunkKey,
          label: silver ? 'Mine Rich Silver Vein' : 'Mine Iron Ore Vein',
          wx: ox, wy: oy + 1.2, wz: oz, radius: 3.5,
        });
      }
    } else if (loc.type === 'cemetery') {
      // Gothic Stone Chapel + Rows of Frontier Gravestones + Enterable Crypt Portal
      emitBuilding(builder, colliders, lights, cx0, cz0, loc.x, loc.z - 11, 10, 5.2, 11, 'church');
      for (let r = 0; r < 3; r++) {
        for (let c = -2; c <= 2; c++) {
          if (c === 0 && r === 0) continue;
          const gx = loc.x + c * 4.2;
          const gz = loc.z + 2.5 + r * 4.2;
          const gy = sampleWorldHeight(gx, gz);
          sprites.push({ id: `grave_${r}_${c}`, tex: 'gravestone', wx: gx, wy: gy, wz: gz, w: 1.2, h: 1.6 });
        }
      }
      interactables.push({
        id: `enter_${loc.id}`, kind: 'dungeon_entrance', locationId: loc.id,
        label: `Enter Weeping Cross Crypt`, wx: loc.x, wy: sampleWorldHeight(loc.x, loc.z - 4.5) + 1.5, wz: loc.z - 4.5, radius: 4.5,
      });
    } else if (loc.type === 'cult_camp' || loc.type === 'ruins' || loc.type === 'hidden_shrine') {
      emitOccultRuins(builder, colliders, interactables, lights, cx0, cz0, loc);
    } else {
      // Outlaw Camp / Lumber Mill / Abandoned Depot
      emitBuilding(builder, colliders, lights, cx0, cz0, loc.x - 7, loc.z - 6, 8.5, 4.0, 7, 'wood');
      if (loc.type === 'outlaw_camp') emitGallows(builder, cx0, cz0, loc.x + 6, loc.z + 4);
      const crId = `crate_${loc.id}`;
      if (!stateStore.isLooted(chunkKey, crId)) {
        const crX = loc.x + 3.0, crZ = loc.z + 5.0;
        const crY = sampleWorldHeight(crX, crZ);
        sprites.push({ id: crId, tex: 'crate', wx: crX, wy: crY, wz: crZ, w: 1.6, h: 1.4 });
        interactables.push({
          id: crId, kind: 'crate', chunkKey, label: `Loot Outlaw Stash Chest`,
          wx: crX, wy: crY + 0.8, wz: crZ, radius: 3.4,
        });
      }
    }
  }

  // 3. Player-Placed Persistent Campfires in this chunk
  for (const cf of stateStore.getCampfires(chunkKey)) {
    const y = sampleWorldHeight(cf.x, cf.z);
    sprites.push({ id: cf.id, tex: 'campfire', wx: cf.x, wy: y, wz: cf.z, w: 1.6, h: 1.6, emissive: true });
    lights.push({ wx: cf.x, wy: y + 1.4, wz: cf.z, range: 15, color: [1.0, 0.62, 0.24] });
    interactables.push({
      id: cf.id, kind: 'rest_fire', label: 'Rest at Campfire (Heal)',
      wx: cf.x, wy: y + 0.9, wz: cf.z, radius: 3.2,
    });
  }

  // 4. Deterministic Biome Flora, Harvestable Trees, Ore Veins & Wilderness Loot (Strictly Off Roads/Rivers/Towns!)
  const rng = mulberry32(((cx * 73856093) ^ (cz * 19349663) ^ 1879) >>> 0);
  const propCount = 16;
  for (let i = 0; i < propCount; i++) {
    const wx = cx0 + 3 + rng() * (CHUNK_SIZE - 6);
    const wz = cz0 + 3 + rng() * (CHUNK_SIZE - 6);
    const wy = sampleWorldHeight(wx, wz);

    // Exclude underwater, roads, railroads, and town plazas (Daggerfall GRASS-PATH1 rule!)
    if (wy < WATER_LEVEL + 0.65) continue;
    if (sampleRoadDistance(wx, wz) < 5.8) continue;
    if (sampleRailDistance(wx, wz) < 5.6) continue;
    let inTown = false;
    for (const loc of FRONTIER_LOCATIONS) {
      if (Math.hypot(wx - loc.x, wz - loc.z) < loc.flatRadius + 3) { inTown = true; break; }
    }
    if (inTown) continue;

    const biome = sampleBiome(wx, wz);
    const id = `node_${cx}_${cz}_${i}`;
    if (stateStore.isHarvested(chunkKey, id) || stateStore.isLooted(chunkKey, id)) continue;

    const roll = rng();
    if (biome.id === BIOMES.HIGHLANDS.id) {
      if (roll < 0.68) {
        const sc = 0.85 + rng() * 0.55;
        sprites.push({ id, tex: 'tree_pine', wx, wy, wz, w: 3.8 * sc, h: 6.2 * sc });
        interactables.push({ id, kind: 'tree', chunkKey, label: 'Chop Pine Tree (+Timber)', wx, wy: wy + 1.2, wz, radius: 3.4 });
      } else if (roll < 0.86) {
        sprites.push({ id, tex: 'bush', wx, wy, wz, w: 2.0, h: 1.5 });
      } else {
        sprites.push({ id, tex: 'ore_iron', wx, wy, wz, w: 1.9, h: 2.2 });
        interactables.push({ id, kind: 'ore_iron', chunkKey, label: 'Mine Iron Ore Vein', wx, wy: wy + 1.0, wz, radius: 3.2 });
      }
    } else if (biome.id === BIOMES.DESERT.id || biome.id === BIOMES.BADLANDS.id) {
      if (roll < 0.45) {
        const sc = 0.8 + rng() * 0.5;
        sprites.push({ id, tex: 'cactus', wx, wy, wz, w: 2.2 * sc, h: 3.6 * sc });
      } else if (roll < 0.72) {
        sprites.push({ id, tex: 'rock_prop', wx, wy, wz, w: 2.6, h: 1.8 });
      } else if (roll < 0.88) {
        sprites.push({ id, tex: 'tree_dead', wx, wy, wz, w: 3.4, h: 4.8 });
        interactables.push({ id, kind: 'tree', chunkKey, label: 'Chop Dry Mesquite (+Timber)', wx, wy: wy + 1.1, wz, radius: 3.4 });
      } else {
        sprites.push({ id, tex: 'ore_iron', wx, wy, wz, w: 1.9, h: 2.2 });
        interactables.push({ id, kind: 'ore_iron', chunkKey, label: 'Mine Desert Copper/Iron Vein', wx, wy: wy + 1.0, wz, radius: 3.2 });
      }
    } else if (biome.id === BIOMES.MOUNTAINS.id) {
      if (roll < 0.42) {
        sprites.push({ id, tex: 'ore_silver', wx, wy, wz, w: 2.0, h: 2.4 });
        interactables.push({ id, kind: 'ore_silver', chunkKey, label: 'Mine Silver Spine Ore', wx, wy: wy + 1.1, wz, radius: 3.2 });
      } else if (roll < 0.75) {
        sprites.push({ id, tex: 'tree_pine', wx, wy, wz, w: 3.6, h: 5.8 });
        interactables.push({ id, kind: 'tree', chunkKey, label: 'Chop Alpine Pine (+Timber)', wx, wy: wy + 1.2, wz, radius: 3.4 });
      } else {
        sprites.push({ id, tex: 'rock_prop', wx, wy, wz, w: 3.0, h: 2.2 });
      }
    } else if (biome.id === BIOMES.SWAMP.id || biome.id === BIOMES.ASHEN.id) {
      if (roll < 0.55) {
        sprites.push({ id, tex: 'tree_swamp', wx, wy, wz, w: 3.6, h: 5.2 });
      } else if (roll < 0.78) {
        sprites.push({ id, tex: 'tree_gnarled', wx, wy, wz, w: 3.2, h: 4.6 });
      } else {
        sprites.push({ id, tex: 'shrine_altar', wx, wy, wz, w: 1.8, h: 2.8, emissive: true });
      }
    } else {
      // Prairie / River Valley
      if (roll < 0.35) {
        sprites.push({ id, tex: 'tree_pine', wx, wy, wz, w: 3.4, h: 5.2 });
        interactables.push({ id, kind: 'tree', chunkKey, label: 'Chop Cottonwood (+Timber)', wx, wy: wy + 1.1, wz, radius: 3.4 });
      } else if (roll < 0.72) {
        sprites.push({ id, tex: 'bush', wx, wy, wz, w: 2.0, h: 1.4 });
      } else if (roll < 0.90) {
        sprites.push({ id, tex: 'rock_prop', wx, wy, wz, w: 2.2, h: 1.5 });
      } else {
        sprites.push({ id, tex: 'crate', wx, wy, wz, w: 1.5, h: 1.3 });
        interactables.push({ id, kind: 'crate', chunkKey, label: 'Loot Abandoned Wagon Crate', wx, wy: wy + 0.8, wz, radius: 3.2 });
      }
    }
  }

  // 5. Candidate Wilderness Enemy Spawn Anchors (max 2 per non-safe chunk; filtered strictly by global budget!)
  if (Math.hypot(cx0 + CHUNK_SIZE * 0.5, cz0 + CHUNK_SIZE * 0.5) > 72) {
    for (let s = 0; s < 2; s++) {
      const sx = cx0 + 12 + hash2f(cx * 3 + s, cz * 5 + 1, 911) * (CHUNK_SIZE - 24);
      const sz = cz0 + 12 + hash2f(cx * 7 + 2, cz * 3 + s, 919) * (CHUNK_SIZE - 24);
      const sy = sampleWorldHeight(sx, sz);
      if (sy < WATER_LEVEL + 0.8) continue;
      const river = sampleRiverInfo(sx, sz);
      if (river.isWater) continue;
      const spawnId = `foe_${cx}_${cz}_${s}`;
      if (stateStore.isFoeCleared(chunkKey, spawnId)) continue;
      spawnPoints.push({ id: spawnId, chunkKey, wx: sx, wy: sy, wz: sz, biome: sampleBiome(sx, sz).key });
    }
  }

  return { builder, colliders, sprites, interactables, lights, spawnPoints };
}
