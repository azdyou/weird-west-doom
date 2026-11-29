// ============================================================================
// THE WEIRD WEST — Unified Modular Settlement, Architecture & Ecosystem Builder
// Populates the continuous open world with ACTUAL assets fused from:
//   - A Fistful of GZDoom (Saloon, Bank, General Store, Gunsmith, Hotel, Jail,
//     Wanted Posters, Planks, Corral, Sheriff, Townsfolk, Whiskey, Barrels, Chickens, Rattlers)
//   - DBP30: The Magnificent Five (Covered Wagons, Bay/Pinto Horses, Poker Tables,
//     Cows, Vultures, Dogs, Explosive TNT Barrels, Oak Barrels, Siesta NPCs,
//     Telegraph Poles, Grave/Shrine Crosses, DBP30 Buildings & All 5 Map Themes!)
//   - Survivalism (Choppable Daggerfall Trees, Mineable Iron/Silver/Coal Ore Veins,
//     Wild Berry Bushes, Timber Logs, Constructed Campfires/Stashes/Barricades/Bedrolls)
// ============================================================================

import { hash2i, hash3i } from '../engine/math.js';
import { CHUNK_SIZE, FRONTIER_LOCATIONS, RAILROAD_PATH, WATER_LEVEL } from './worldConfig.js';
import { sampleBiome, sampleRailDistance, sampleRoadDistance, sampleWorldHeight } from './worldGen.js';

export class BoxBatchBuilder {
  constructor(ox = 0, oz = 0) {
    this.ox = ox;
    this.oz = oz;
    this.buckets = new Map();
  }

  _bucket(texKey) {
    let b = this.buckets.get(texKey);
    if (!b) {
      b = { verts: [], indices: [], vcount: 0 };
      this.buckets.set(texKey, b);
    }
    return b;
  }

  addBox(texKey, x0, y0, z0, x1, y1, z1, uvScale = 0.25, emissive = 0.0) {
    x0 -= this.ox; x1 -= this.ox;
    z0 -= this.oz; z1 -= this.oz;
    const b = this._bucket(texKey);
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    const faces = [
      { n: [0, 0, 1],  p: [[x0,y0,z1,0,0],[x1,y0,z1,w*uvScale,0],[x1,y1,z1,w*uvScale,h*uvScale],[x0,y1,z1,0,h*uvScale]] },
      { n: [0, 0, -1], p: [[x1,y0,z0,0,0],[x0,y0,z0,w*uvScale,0],[x0,y1,z0,w*uvScale,h*uvScale],[x1,y1,z0,0,h*uvScale]] },
      { n: [1, 0, 0],  p: [[x1,y0,z1,0,0],[x1,y0,z0,d*uvScale,0],[x1,y1,z0,d*uvScale,h*uvScale],[x1,y1,z1,0,h*uvScale]] },
      { n: [-1, 0, 0], p: [[x0,y0,z0,0,0],[x0,y0,z1,d*uvScale,0],[x0,y1,z1,d*uvScale,h*uvScale],[x0,y1,z0,0,h*uvScale]] },
      { n: [0, 1, 0],  p: [[x0,y1,z1,0,0],[x1,y1,z1,w*uvScale,0],[x1,y1,z0,w*uvScale,d*uvScale],[x0,y1,z0,0,d*uvScale]] },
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

  // Single textured billboard/sign facade face on a storefront (e.g. ROY'S SALOON or WANTED poster!)
  addSign(texKey, x0, y0, z0, x1, y1, z1, normal, emissive = 0.08) {
    x0 -= this.ox; x1 -= this.ox;
    z0 -= this.oz; z1 -= this.oz;
    const b = this._bucket(texKey);
    const base = b.vcount;
    let pts;
    if (Math.abs(normal[2]) > 0.5) {
      const z = z0;
      pts = normal[2] > 0
        ? [[x0,y0,z,0,0],[x1,y0,z,1,0],[x1,y1,z,1,1],[x0,y1,z,0,1]]
        : [[x1,y0,z,0,0],[x0,y0,z,1,0],[x0,y1,z,1,1],[x1,y1,z,0,1]];
    } else {
      const x = x0;
      pts = normal[0] > 0
        ? [[x,y0,z1,0,0],[x,y0,z0,1,0],[x,y1,z0,1,1],[x,y1,z1,0,1]]
        : [[x,y0,z0,0,0],[x,y0,z1,1,0],[x,y1,z1,1,1],[x,y1,z0,0,1]];
    }
    for (const v of pts) {
      b.verts.push(v[0], v[1], v[2], normal[0], normal[1], normal[2], v[3], v[4], emissive);
    }
    b.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    b.vcount += 4;
  }

  addPitchedRoof(texKey, x0, y0, z0, x1, y1, z1, peakH = 2.4) {
    x0 -= this.ox; x1 -= this.ox;
    z0 -= this.oz; z1 -= this.oz;
    const b = this._bucket(texKey);
    const xm = (x0 + x1) * 0.5;
    const yp = y1 + peakH;
    const d = z1 - z0;
    const slope = Math.hypot((x1 - x0) * 0.5, peakH);
    const addQuad = (pts, n) => {
      const base = b.vcount;
      for (const v of pts) b.verts.push(v[0], v[1], v[2], n[0], n[1], n[2], v[3], v[4], 0.0);
      b.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      b.vcount += 4;
    };
    addQuad([[x0,y1,z0,0,0],[x0,y1,z1,d*0.25,0],[xm,yp,z1,d*0.25,slope*0.25],[xm,yp,z0,0,slope*0.25]], [-0.6, 0.8, 0]);
    addQuad([[x1,y1,z1,0,0],[x1,y1,z0,d*0.25,0],[xm,yp,z0,d*0.25,slope*0.25],[xm,yp,z1,0,slope*0.25]], [0.6, 0.8, 0]);
  }
}

function addWesternBuilding(builder, colliders, lights, cx, cz, w, d, h, opts = {}) {
  const groundY = sampleWorldHeight(cx, cz);
  const y0 = groundY - 2.6;
  const y1 = groundY + h;
  const wallTex = opts.wallTex || 'fist_planks';
  const roofTex = opts.roofTex || 'roof_shingle';
  const doorTex = opts.doorTex || 'fist_door';
  const faceZ = opts.faceZ ?? 1;

  builder.addBox(wallTex, cx - w * 0.5, y0, cz - d * 0.5, cx + w * 0.5, y1, cz + d * 0.5, 0.25);

  // Classic Frontier False-Front Parapet + Authentic Fistful / DBP30 Storefront Sign!
  if (opts.falseFront !== false) {
    const fz0 = faceZ > 0 ? cz + d * 0.5 - 0.55 : cz - d * 0.5;
    const fz1 = faceZ > 0 ? cz + d * 0.5 + 0.05 : cz - d * 0.5 + 0.55;
    builder.addBox(opts.parapetTex || 'dark_timber', cx - w * 0.52, y1, fz0, cx + w * 0.52, y1 + 2.4, fz1, 0.3);

    if (opts.signTex) {
      const sz = faceZ > 0 ? fz1 + 0.04 : fz0 - 0.04;
      const sw = Math.min(w * 0.72, 6.2);
      builder.addSign(opts.signTex, cx - sw * 0.5, y1 + 0.25, sz, cx + sw * 0.5, y1 + 2.15, sz, [0, 0, faceZ], 0.14);
    }
  }
  if (opts.pitched) {
    builder.addPitchedRoof(roofTex, cx - w * 0.54, y1, cz - d * 0.54, cx + w * 0.54, y1, cz + d * 0.54, 2.2);
  } else {
    builder.addBox(roofTex, cx - w * 0.54, y1, cz - d * 0.54, cx + w * 0.54, y1 + 0.35, cz + d * 0.54, 0.25);
  }

  // Front Porch Canopy, Boardwalk Floor & Support Posts (Fistful El Passo / DBP30 Sunrise style!)
  const pz = faceZ > 0 ? cz + d * 0.5 : cz - d * 0.5;
  const porchOut = faceZ * 2.8;
  const px0 = cx - w * 0.5, px1 = cx + w * 0.5;
  const pa = Math.min(pz, pz + porchOut), pb = Math.max(pz, pz + porchOut);
  builder.addBox('planks', px0, groundY - 0.35, pa, px1, groundY + 0.18, pb, 0.35);
  builder.addBox('roof_shingle', px0 - 0.2, groundY + 3.25, pa, px1 + 0.2, groundY + 3.5, pb, 0.25);
  for (const sx of [px0 + 0.35, cx - 1.6, cx + 1.6, px1 - 0.35]) {
    const postZ = pz + porchOut * 0.92;
    builder.addBox('dark_timber', sx - 0.13, groundY - 0.5, postZ - 0.13, sx + 0.13, groundY + 3.3, postZ + 0.13, 0.5);
  }

  // Front Door + Glowing Night-Emissive Windows + Fistful Wanted Poster!
  const dz0 = faceZ > 0 ? pz - 0.05 : pz - 0.14;
  const dz1 = faceZ > 0 ? pz + 0.14 : pz + 0.05;
  builder.addBox(doorTex, cx - 1.05, groundY + 0.12, dz0, cx + 1.05, groundY + 2.85, dz1, 0.5);

  const winEmissive = opts.lit ? 0.92 : 0.25;
  for (const wx of [cx - w * 0.31, cx + w * 0.31]) {
    builder.addBox(opts.winTex || 'fist_woodwin', wx - 0.95, groundY + 1.3, dz0, wx + 0.95, groundY + 2.75, dz1, 0.55, winEmissive);
  }
  if (opts.wantedPoster) {
    const posterZ = faceZ > 0 ? pz + 0.16 : pz - 0.16;
    builder.addSign('fist_wanted', cx + 1.45, groundY + 1.25, posterZ, cx + 2.45, groundY + 2.45, posterZ, [0, 0, faceZ], 0.08);
  }
  if (opts.lit) {
    lights.push({ wx: cx, wy: groundY + 3.1, wz: pz + porchOut * 0.65, range: 18, color: [1.0, 0.72, 0.34] });
  }

  colliders.push({
    minX: cx - w * 0.52, maxX: cx + w * 0.52,
    minY: y0, maxY: y1 + 2.5,
    minZ: cz - d * 0.52, maxZ: cz + d * 0.52,
  });
}

function addWaterTower(builder, colliders, cx, cz) {
  const gy = sampleWorldHeight(cx, cz);
  const legH = 7.4;
  for (const [ox, oz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) {
    builder.addBox('dark_timber', cx + ox - 0.22, gy - 1.5, cz + oz - 0.22, cx + ox + 0.22, gy + legH, cz + oz + 0.22, 0.4);
  }
  builder.addBox('wood_wall', cx - 2.35, gy + legH, cz - 2.35, cx + 2.35, gy + legH + 3.8, cz + 2.35, 0.25);
  builder.addPitchedRoof('roof_shingle', cx - 2.55, gy + legH + 3.8, cz - 2.55, cx + 2.55, gy + legH + 3.8, cz + 2.55, 1.6);
  colliders.push({ minX: cx - 2.2, maxX: cx + 2.2, minY: gy, maxY: gy + 11, minZ: cz - 2.2, maxZ: cz + 2.2 });
}

function addMineAdit(builder, colliders, lights, cx, cz, loc) {
  const gy = sampleWorldHeight(cx, cz);
  builder.addBox('cave_rock', cx - 5.2, gy - 2.0, cz - 6.0, cx + 5.2, gy + 5.8, cz + 0.5, 0.25);
  builder.addBox('dark_timber', cx - 2.6, gy - 1.0, cz + 0.2, cx - 2.0, gy + 3.8, cz + 1.2, 0.4);
  builder.addBox('dark_timber', cx + 2.0, gy - 1.0, cz + 0.2, cx + 2.6, gy + 3.8, cz + 1.2, 0.4);
  builder.addBox('dark_timber', cx - 2.8, gy + 3.5, cz + 0.1, cx + 2.8, gy + 4.2, cz + 1.3, 0.35);
  builder.addBox('door_wood', cx - 1.9, gy - 0.2, cz + 0.4, cx + 1.9, gy + 3.4, cz + 0.7, 0.35, loc.theme === 'occult_ruins' ? 0.55 : 0.18);
  lights.push({ wx: cx, wy: gy + 3.0, wz: cz + 2.2, range: 17, color: loc.theme === 'occult_ruins' ? [0.75, 0.36, 1.0] : [1.0, 0.68, 0.28] });
  colliders.push({ minX: cx - 5.0, maxX: cx + 5.0, minY: gy - 1, maxY: gy + 6, minZ: cz - 5.8, maxZ: cz + 0.2 });
}

function addCorralFence(builder, cx, cz, w, d) {
  const gy = sampleWorldHeight(cx, cz);
  builder.addBox('fist_corral', cx - w * 0.5, gy - 0.3, cz - d * 0.5, cx + w * 0.5, gy + 1.5, cz - d * 0.5 + 0.22, 0.35);
  builder.addBox('fist_corral', cx - w * 0.5, gy - 0.3, cz - d * 0.5, cx - w * 0.5 + 0.22, gy + 1.5, cz + d * 0.5, 0.35);
  builder.addBox('fist_corral', cx + w * 0.5 - 0.22, gy - 0.3, cz - d * 0.5, cx + w * 0.5, gy + 1.5, cz + d * 0.5, 0.35);
}

export function populateChunkContent(cx, cz, stateStore) {
  const x0 = cx * CHUNK_SIZE;
  const z0 = cz * CHUNK_SIZE;
  const x1 = x0 + CHUNK_SIZE;
  const z1 = z0 + CHUNK_SIZE;
  const builder = new BoxBatchBuilder(x0, z0);
  const colliders = [];
  const sprites = [];
  const interactables = [];
  const lights = [];
  const spawnPoints = [];
  const harvestNodes = []; // Real Survivalism choppable trees & mineable ore veins!
  const tntBarrels = [];   // Real DBP30 explosive TNT barrels!

  const delta = stateStore ? stateStore.getChunkDelta(cx, cz) : null;

  // --------------------------------------------------------------------------
  // 1. CONTINUOUS RAILROAD TIES, TRESTLES & DBP30 TELEGRAPH POLES
  // --------------------------------------------------------------------------
  for (let i = 0; i < RAILROAD_PATH.length - 1; i++) {
    const [ax, az] = RAILROAD_PATH[i];
    const [bx, bz] = RAILROAD_PATH[i + 1];
    const segLen = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(2, Math.floor(segLen / 5.5));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const wx = ax + (bx - ax) * t;
      const wz = az + (bz - az) * t;
      if (wx < x0 || wx >= x1 || wz < z0 || wz >= z1) continue;
      const gy = sampleWorldHeight(wx, wz);
      const deckY = Math.max(gy + 0.14, WATER_LEVEL + 2.4);
      builder.addBox('rail_ties', wx - 1.6, deckY - 0.18, wz - 1.6, wx + 1.6, deckY + 0.08, wz + 1.6, 0.5);
      if (gy < WATER_LEVEL + 1.0) {
        builder.addBox('dark_timber', wx - 1.35, gy - 2.0, wz - 0.22, wx - 0.95, deckY, wz + 0.22, 0.4);
        builder.addBox('dark_timber', wx + 0.95, gy - 2.0, wz - 0.22, wx + 1.35, deckY, wz + 0.22, 0.4);
      }
      if (s % 4 === 0 && gy > WATER_LEVEL + 0.6) {
        const px = wx + 4.4, pz = wz - 2.6;
        const py = sampleWorldHeight(px, pz);
        sprites.push({ id: `tpole_${i}_${s}`, tex: 'telegraph_sp', wx: px, wy: py, wz: pz, w: 2.2, h: 6.2 });
      }
    }
  }

  // --------------------------------------------------------------------------
  // 2. UNIFIED FRONTIER LOCATIONS (Dustwater + Fistful + ALL 5 DBP30 Maps!)
  // --------------------------------------------------------------------------
  for (const loc of FRONTIER_LOCATIONS) {
    if (loc.x < x0 || loc.x >= x1 || loc.z < z0 || loc.z >= z1) continue;
    const gy = sampleWorldHeight(loc.x, loc.z);

    if (loc.kind === 'town') {
      const isElPasso = loc.style === 'el_passo';
      const isSunrise = loc.style === 'sunrise';
      const isRioLobo = loc.style === 'rio_lobo';
      const isMining  = loc.style === 'mining';

      // Building 1: ROY'S SALOON (West side of Main Street — Fistful Saloon Sign + DBP30 Paneling + Poker Table!)
      addWesternBuilding(builder, colliders, lights, loc.x - 14.5, loc.z - 8, 12.5, 10.5, 5.4, {
        wallTex: isElPasso ? 'fist_planks' : 'saloon_wall',
        signTex: 'fist_saloon',
        winTex: 'fist_woodwin',
        wantedPoster: true,
        lit: true,
        pitched: isMining,
        faceZ: 1,
      });

      // Building 2: GENERAL STORE / GUNSMITH (East side — Real Fistful GENERAL / GUNSMITH textures!)
      addWesternBuilding(builder, colliders, lights, loc.x + 14.5, loc.z - 8, 11.5, 9.5, 4.9, {
        wallTex: isSunrise ? 'adobe_wall' : 'fist_planks',
        signTex: isMining ? 'fist_gunsmith' : 'fist_general',
        winTex: 'fist_bankwin',
        wantedPoster: true,
        lit: true,
        faceZ: 1,
      });

      // Building 3: BANK & SHERIFF JAIL (South-West — Real Fistful BANK1 + JAIL textures!)
      addWesternBuilding(builder, colliders, lights, loc.x - 14.5, loc.z + 12.5, 11, 9.5, 5.2, {
        wallTex: isRioLobo ? 'bank_stone' : 'fist_bank',
        signTex: isRioLobo ? 'fist_jail' : 'dbp_jail',
        winTex: 'fist_jailbars',
        lit: true,
        faceZ: -1,
      });

      // Building 4: FRONTIER HOTEL (South-East — Real DBP30 HOTEL / Fistful Timber & Adobe!)
      addWesternBuilding(builder, colliders, lights, loc.x + 14.5, loc.z + 12.5, 11.5, 9.5, 5.4, {
        wallTex: isElPasso ? 'fist_adobe' : 'wood_wall',
        signTex: isElPasso ? 'fist_hotel' : 'dbp_hotel',
        winTex: 'fist_woodwin',
        lit: true,
        pitched: true,
        faceZ: -1,
      });

      // Timber Water Tower + Horse Corral with REAL DBP30 Bay & Pinto Horses!
      addWaterTower(builder, colliders, loc.x + 25.5, loc.z + 2.5);
      addCorralFence(builder, loc.x - 25.5, loc.z + 2.0, 9.0, 8.5);
      const cyCorral = sampleWorldHeight(loc.x - 25.5, loc.z + 2.0);
      sprites.push({ id: `${loc.id}_horse1`, tex: 'horse_bay',   wx: loc.x - 27.0, wy: cyCorral, wz: loc.z + 1.5, w: 3.1, h: 2.5 });
      sprites.push({ id: `${loc.id}_horse2`, tex: 'horse_pinto', wx: loc.x - 23.8, wy: cyCorral, wz: loc.z + 3.0, w: 3.1, h: 2.5 });

      // REAL DBP30 Covered Wagon, Saloon Poker Table, Oak Barrels, Whiskey & Frontier Dog!
      sprites.push({ id: `${loc.id}_wagon`,  tex: 'wagon',       wx: loc.x + 11.5, wy: sampleWorldHeight(loc.x + 11.5, loc.z + 2.8), wz: loc.z + 2.8, w: 4.8, h: 3.6 });
      sprites.push({ id: `${loc.id}_poker`,  tex: 'poker_table', wx: loc.x - 8.5,  wy: sampleWorldHeight(loc.x - 8.5, loc.z - 1.2),  wz: loc.z - 1.2, w: 1.9, h: 1.5 });
      sprites.push({ id: `${loc.id}_barrel`, tex: 'oak_barrel',  wx: loc.x + 7.2,  wy: sampleWorldHeight(loc.x + 7.2, loc.z - 1.5),  wz: loc.z - 1.5, w: 1.2, h: 1.4 });
      sprites.push({ id: `${loc.id}_whis`,   tex: 'whiskey_btl', wx: loc.x - 7.8,  wy: sampleWorldHeight(loc.x - 7.8, loc.z - 1.1) + 0.9, wz: loc.z - 1.1, w: 0.45, h: 0.65 });
      sprites.push({ id: `${loc.id}_dog`,    tex: 'frontier_dog',wx: loc.x + 3.4,  wy: sampleWorldHeight(loc.x + 3.4, loc.z + 5.8),  wz: loc.z + 5.8, w: 1.4, h: 1.1 });
      sprites.push({ id: `${loc.id}_siesta`, tex: 'siesta_npc',  wx: loc.x + 9.0,  wy: sampleWorldHeight(loc.x + 9.0, loc.z + 7.2),  wz: loc.z + 7.2, w: 1.6, h: 1.5 });

      // Town Campfire (Rest & Cook) + Workbench (Craft) + Blood West Shared Stash Chest!
      sprites.push({ id: `${loc.id}_fire`, tex: 'campfire', wx: loc.x - 4.2, wy: gy, wz: loc.z + 2.2, w: 2.0, h: 2.2, emissive: true });
      lights.push({ wx: loc.x - 4.2, wy: gy + 1.5, wz: loc.z + 2.2, range: 16, color: [1.0, 0.56, 0.2] });
      interactables.push({ id: `${loc.id}_fire`, kind: 'campfire', label: `Rest & Cook at ${loc.name} Campfire`, wx: loc.x - 4.2, wy: gy + 0.9, wz: loc.z + 2.2, radius: 3.4 });

      sprites.push({ id: `${loc.id}_bench`, tex: 'workbench', wx: loc.x + 5.2, wy: gy, wz: loc.z - 1.6, w: 2.1, h: 1.85 });
      interactables.push({ id: `${loc.id}_bench`, kind: 'workbench', label: 'Frontier Workbench (Craft Ammo, Tonics & Gear)', wx: loc.x + 5.2, wy: gy + 1.0, wz: loc.z - 1.6, radius: 3.4 });

      sprites.push({ id: `${loc.id}_stash`, tex: 'crate', wx: loc.x - 5.2, wy: gy, wz: loc.z + 6.4, w: 1.75, h: 1.5 });
      interactables.push({ id: `${loc.id}_stash`, kind: 'stash', label: 'Safe-Zone Shared Stash Chest (Blood West)', wx: loc.x - 5.2, wy: gy + 0.9, wz: loc.z + 6.4, radius: 3.4 });

      // REAL Fistful Sheriff / Townsfolk NPC with New Vegas Branching Dialogue & Barter!
      const npcTex = loc.id === 'dustwater' ? 'fist_sheriff_w1' : 'fist_townsfolk_w1';
      const npcLabel = loc.id === 'dustwater' ? 'Talk to Sheriff Silas Vance [Dialogue / Bounties / Barter]'
        : loc.id === 'fort_rio_lobo' ? 'Talk to Broker Archi [Rio Lobo Bridge Quest / Barter]'
        : loc.id === 'silverton' ? 'Talk to Foreman Buck Harlan [Mine Quest / Barter]'
        : `Talk to Roy "Doc" Hollister at ${loc.name} [Dialogue / Barter]`;
      sprites.push({ id: `${loc.id}_npc`, tex: npcTex, wx: loc.x - 5.8, wy: gy, wz: loc.z - 1.8, w: 1.7, h: 2.35 });
      interactables.push({ id: `${loc.id}_npc`, kind: 'npc', npcId: loc.npcId || 'sheriff_vance', locName: loc.name, label: npcLabel, wx: loc.x - 5.8, wy: gy + 1.2, wz: loc.z - 1.8, radius: 3.8 });

      // Extra Saloonkeeper NPC in Dustwater Crossing right beside Roy's Saloon!
      if (loc.id === 'dustwater') {
        sprites.push({ id: 'dustwater_doc', tex: 'fist_townsfolk_w1', wx: loc.x - 10.5, wy: sampleWorldHeight(loc.x - 10.5, loc.z - 1.5), wz: loc.z - 1.5, w: 1.65, h: 2.25 });
        interactables.push({ id: 'dustwater_doc', kind: 'npc', npcId: 'saloon_doc', locName: "Roy's Saloon", label: 'Talk to Roy "Doc" Hollister [Saloon Rumors & Barter]', wx: loc.x - 10.5, wy: gy + 1.2, wz: loc.z - 1.5, radius: 3.6 });
      }

    } else if (loc.dungeon) {
      addMineAdit(builder, colliders, lights, loc.x, loc.z, loc);
      if (loc.id === 'tempio_diablo') {
        // DBP30 MF02 Adobe Devil Chapel facade above the subterranean sanctum!
        addWesternBuilding(builder, colliders, lights, loc.x + 12, loc.z - 2, 10, 9, 5.6, {
          wallTex: 'chapel_wall', signTex: 'fist_wanted', pitched: true, lit: true, faceZ: 1,
        });
        sprites.push({ id: 'tempio_cross', tex: 'shrine_cross', wx: loc.x - 7, wy: sampleWorldHeight(loc.x - 7, loc.z + 4), wz: loc.z + 4, w: 2.0, h: 3.4 });
      }
      interactables.push({
        id: `enter_${loc.id}`, kind: 'dungeon_enter', dungeonId: loc.id,
        label: `Enter ${loc.name} (Subterranean Expedition)`,
        wx: loc.x, wy: gy + 1.6, wz: loc.z + 2.2, radius: 4.5,
      });

      if (loc.kind === 'cemetery') {
        for (let g = 0; g < 10; g++) {
          const ang = (g / 10) * Math.PI * 2;
          const r = 7 + (g % 3) * 3.8;
          const gx = loc.x + Math.cos(ang) * r;
          const gz = loc.z + Math.sin(ang) * r + 5;
          sprites.push({ id: `grave_${g}`, tex: g % 2 === 0 ? 'grave_cross' : 'shrine_cross', wx: gx, wy: sampleWorldHeight(gx, gz), wz: gz, w: 1.35, h: 1.9 });
        }
      } else {
        // Rich ore veins outside mines (Real Survivalism Silver & Iron rocks!)
        const oid = `mine_silver_${loc.id}`;
        if (!delta?.harvested?.[oid]) {
          const ox = loc.x + 5.8, oz = loc.z + 4.8;
          const oy = sampleWorldHeight(ox, oz);
          sprites.push({ id: oid, tex: 'ore_silver', wx: ox, wy: oy, wz: oz, w: 2.2, h: 2.6 });
          harvestNodes.push({ id: oid, kind: 'ore_silver', hp: 3, maxHp: 3, wx: ox, wy: oy, wz: oz, w: 2.2, h: 2.6, cx, cz });
          interactables.push({ id: oid, kind: 'ore_silver', label: 'Mine Silver Vein (Use [9] Pickaxe or [E])', wx: ox, wy: oy + 1.0, wz: oz, radius: 3.4 });
        }
      }
      // Guarding enemies at dungeon threshold
      spawnPoints.push({ id: `dguard_${loc.id}_1`, wx: loc.x - 6, wy: gy, wz: loc.z + 8, region: loc.id });
      spawnPoints.push({ id: `dguard_${loc.id}_2`, wx: loc.x + 6, wy: gy, wz: loc.z + 9, region: loc.id });

    } else if (loc.kind === 'fort' || loc.kind === 'camp') {
      // Hostile Outlaw Fort / Stronghold (Corbucci MF05, Tacos Canyon FOD02, Fort Cinder FOD11, Copperhead Mill!)
      const isCorbucci = loc.id === 'corbucci_fort';
      const isCinder = loc.id === 'fort_cinder';
      const wall = isCorbucci || isCinder ? 'bank_stone' : 'fist_planks';
      builder.addBox(wall, loc.x - 14, gy - 2, loc.z - 12, loc.x + 14, gy + 4.2, loc.z - 10.6, 0.25);
      builder.addBox(wall, loc.x - 14, gy - 2, loc.z - 12, loc.x - 12.6, gy + 4.2, loc.z + 12, 0.25);
      builder.addBox(wall, loc.x + 12.6, gy - 2, loc.z - 12, loc.x + 14, gy + 4.2, loc.z + 12, 0.25);
      addWesternBuilding(builder, colliders, lights, loc.x, loc.z - 5, 11, 8.5, 4.8, {
        wallTex: isCorbucci ? 'dbp_jail' : 'fist_adobe',
        signTex: 'fist_wanted',
        lit: true,
        faceZ: 1,
      });

      // Explosive DBP30 TNT Barrels (shoot or grenade to detonate!)
      for (const [bx, bz] of [[-5.5, 3.5], [6.2, 4.0], [0.5, 8.2]]) {
        const tx = loc.x + bx, tz = loc.z + bz, ty = sampleWorldHeight(tx, tz);
        const tid = `tnt_${loc.id}_${bx}`;
        if (!delta?.harvested?.[tid]) {
          tntBarrels.push({ id: tid, wx: tx, wy: ty, wz: tz, cx, cz, alive: true });
          sprites.push({ id: tid, tex: 'tnt_barrel', wx: tx, wy: ty, wz: tz, w: 1.35, h: 1.7 });
        }
      }

      // Stronghold Loot Chest
      const cid = `chest_${loc.id}`;
      if (!delta?.looted?.[cid]) {
        sprites.push({ id: cid, tex: 'saddlebag', wx: loc.x + 5.2, wy: gy, wz: loc.z + 1.5, w: 1.5, h: 1.3 });
        interactables.push({ id: cid, kind: 'chest', label: `Loot ${loc.name} Supply Cache`, wx: loc.x + 5.2, wy: gy + 0.8, wz: loc.z + 1.5, radius: 3.4 });
      }

      // Boss & Outlaw Garrison Spawn Points
      if (loc.boss) {
        spawnPoints.push({ id: `boss_${loc.id}`, wx: loc.x, wy: gy, wz: loc.z + 4.5, region: loc.id, forceKind: loc.boss, boss: true });
      }
      spawnPoints.push({ id: `foe_${loc.id}_1`, wx: loc.x - 8, wy: gy, wz: loc.z + 6, region: loc.id });
      spawnPoints.push({ id: `foe_${loc.id}_2`, wx: loc.x + 8, wy: gy, wz: loc.z + 7, region: loc.id });

    } else if (loc.style === 'monolith') {
      for (let m = 0; m < 5; m++) {
        const ang = (m / 5) * Math.PI * 2;
        const mx = loc.x + Math.cos(ang) * 9;
        const mz = loc.z + Math.sin(ang) * 9;
        const my = sampleWorldHeight(mx, mz);
        builder.addBox('rift_stone', mx - 1.2, my - 2, mz - 1.2, mx + 1.2, my + 8.5, mz + 1.2, 0.3, 0.35);
      }
      sprites.push({ id: 'shrine_eschaton', tex: 'shrine_altar', wx: loc.x, wy: gy, wz: loc.z, w: 2.2, h: 3.4, emissive: true });
      lights.push({ wx: loc.x, wy: gy + 3.2, wz: loc.z, range: 22, color: [0.75, 0.32, 1.0] });
      interactables.push({ id: 'shrine_eschaton', kind: 'shrine', label: 'Commune with Eschaton Monolith (+Occult Boon)', wx: loc.x, wy: gy + 1.4, wz: loc.z, radius: 3.8 });
      spawnPoints.push({ id: 'foe_monolith_1', wx: loc.x - 5, wy: gy, wz: loc.z + 6, region: 'eschaton_monolith' });
    }
  }

  // --------------------------------------------------------------------------
  // 3. PERSISTENT PLAYER-BUILT SURVIVALISM STRUCTURES (Campfire, Bedroll, Stash, Barricade, Lantern)
  // --------------------------------------------------------------------------
  if (delta?.campfires) {
    delta.campfires.forEach((c, idx) => {
      const cy = sampleWorldHeight(c.wx, c.wz);
      const kind = c.kind || 'campfire';
      if (kind === 'barricade') {
        builder.addBox('dark_timber', c.wx - 1.8, cy - 0.5, c.wz - 0.45, c.wx + 1.8, cy + 1.7, c.wz + 0.45, 0.35);
        colliders.push({ minX: c.wx - 1.8, maxX: c.wx + 1.8, minY: cy - 0.5, maxY: cy + 1.8, minZ: c.wz - 0.5, maxZ: c.wz + 0.5 });
      } else if (kind === 'stash') {
        sprites.push({ id: `pstruct_${cx}_${cz}_${idx}`, tex: 'crate', wx: c.wx, wy: cy, wz: c.wz, w: 1.75, h: 1.5 });
        interactables.push({ id: `pstruct_${cx}_${cz}_${idx}`, kind: 'stash', label: 'Built Shared Stash Chest', wx: c.wx, wy: cy + 0.9, wz: c.wz, radius: 3.4 });
      } else if (kind === 'bedroll') {
        sprites.push({ id: `pstruct_${cx}_${cz}_${idx}`, tex: 'bedroll', wx: c.wx, wy: cy, wz: c.wz, w: 1.8, h: 1.1 });
        interactables.push({ id: `pstruct_${cx}_${cz}_${idx}`, kind: 'bedroll', label: 'Sleep on Frontier Bedroll (Restore Full Vitals)', wx: c.wx, wy: cy + 0.7, wz: c.wz, radius: 3.4 });
      } else if (kind === 'lantern') {
        builder.addBox('dark_timber', c.wx - 0.14, cy - 0.4, c.wz - 0.14, c.wx + 0.14, cy + 3.2, c.wz + 0.14, 0.5);
        sprites.push({ id: `pstruct_${cx}_${cz}_${idx}`, tex: 'lantern', wx: c.wx, wy: cy + 2.6, wz: c.wz, w: 0.9, h: 1.1, emissive: true });
        lights.push({ wx: c.wx, wy: cy + 3.1, wz: c.wz, range: 18, color: [1.0, 0.78, 0.38] });
      } else {
        sprites.push({ id: `pcamp_${cx}_${cz}_${idx}`, tex: 'campfire', wx: c.wx, wy: cy, wz: c.wz, w: 1.9, h: 2.1, emissive: true });
        lights.push({ wx: c.wx, wy: cy + 1.4, wz: c.wz, range: 16, color: [1.0, 0.58, 0.22] });
        interactables.push({ id: `pcamp_${cx}_${cz}_${idx}`, kind: 'campfire', label: 'Rest & Cook at Player Campfire', wx: c.wx, wy: cy + 0.9, wz: c.wz, radius: 3.2 });
      }
    });
  }

  // --------------------------------------------------------------------------
  // 4. SURVIVALISM VEGETATION, CHOPPABLE TREES, ORE VEINS, BERRIES & WILDLIFE
  // --------------------------------------------------------------------------
  const propsTarget = 14;
  for (let i = 0; i < propsTarget; i++) {
    const rx = hash3i(cx, cz, i * 17 + 3);
    const rz = hash3i(cx, cz, i * 17 + 11);
    const wx = x0 + 3 + rx * (CHUNK_SIZE - 6);
    const wz = z0 + 3 + rz * (CHUNK_SIZE - 6);
    const wy = sampleWorldHeight(wx, wz);
    if (wy <= WATER_LEVEL + 0.45) continue;
    if (sampleRoadDistance(wx, wz) < 5.6 || sampleRailDistance(wx, wz) < 6.0) continue;

    let nearTown = false;
    for (const loc of FRONTIER_LOCATIONS) {
      if (Math.hypot(wx - loc.x, wz - loc.z) < loc.radius + 3) { nearTown = true; break; }
    }
    if (nearTown) continue;

    const biome = sampleBiome(wx, wz);
    const pick = hash3i(cx, cz, i * 31 + 7);
    const pid = `prop_${cx}_${cz}_${i}`;
    const alreadyFelled = !!delta?.harvested?.[pid];

    if (biome.id === 'pine_timber' || biome.id === 'river_valley') {
      if (pick < 0.58) {
        if (alreadyFelled) {
          // Persistent chopped tree stump!
          sprites.push({ id: pid + '_stump', tex: 'tree_stump', wx, wy, wz, w: 1.6, h: 1.2 });
        } else {
          const tTex = pick < 0.30 ? 'df_tree_pine' : pick < 0.48 ? 'df_tree_oak' : 'tree_pine';
          const tw = 3.2 + (pick * 1.4), th = 5.4 + (pick * 2.2);
          sprites.push({ id: pid, tex: tTex, wx, wy, wz, w: tw, h: th });
          harvestNodes.push({ id: pid, kind: 'tree', label: 'Frontier Pine Tree', yieldItem: 'timber', hp: 100, maxHp: 100, wx, wy, wz, w: tw, h: th, tex: tTex, cx, cz });
          interactables.push({ id: pid, kind: 'timber', label: 'Chop Standing Tree (Use [8] Axe or [E])', wx, wy: wy + 1.4, wz, radius: 3.4 });
        }
      } else if (pick < 0.72 && !alreadyFelled) {
        sprites.push({ id: pid, tex: 'berry_bush', wx, wy, wz, w: 1.5, h: 1.25 });
        interactables.push({ id: pid, kind: 'berries', label: 'Forage Wild Survivalism Berries', wx, wy: wy + 0.6, wz, radius: 2.8 });
      } else if (pick < 0.84 && !alreadyFelled) {
        sprites.push({ id: pid, tex: 'ore_iron', wx, wy, wz, w: 1.9, h: 2.2 });
        harvestNodes.push({ id: pid, kind: 'ore_iron', label: 'Frontier Iron Ore Vein', yieldItem: 'iron_ore', hp: 100, maxHp: 100, wx, wy, wz, w: 1.9, h: 2.2, cx, cz });
        interactables.push({ id: pid, kind: 'ore_iron', label: 'Mine Iron Vein (Use [9] Pickaxe or [E])', wx, wy: wy + 0.9, wz, radius: 3.2 });
      } else if (!alreadyFelled) {
        sprites.push({ id: pid, tex: pick < 0.92 ? 'cow' : 'bush', wx, wy, wz, w: pick < 0.92 ? 2.5 : 1.7, h: pick < 0.92 ? 1.7 : 1.4 });
      }
    } else if (biome.id === 'desert_mesa' || biome.id === 'red_canyon' || biome.id === 'sage_badlands') {
      if (pick < 0.34) {
        sprites.push({ id: pid, tex: pick < 0.18 ? 'cactus_tall' : 'cactus_flwr', wx, wy, wz, w: 1.9, h: 3.2 });
      } else if (pick < 0.56) {
        if (alreadyFelled) {
          sprites.push({ id: pid + '_stump', tex: 'tree_stump', wx, wy, wz, w: 1.4, h: 1.1 });
        } else {
          const tTex = pick < 0.45 ? 'tree_dead' : 'tree_gnarled';
          sprites.push({ id: pid, tex: tTex, wx, wy, wz, w: 3.0, h: 4.5 });
          harvestNodes.push({ id: pid, kind: 'tree', label: 'Frontier Timber Tree', yieldItem: 'timber', hp: 100, maxHp: 100, wx, wy, wz, w: 3.0, h: 4.5, tex: tTex, cx, cz });
          interactables.push({ id: pid, kind: 'timber', label: 'Chop Frontier Timber (Use [8] Axe or [E])', wx, wy: wy + 1.2, wz, radius: 3.4 });
        }
      } else if (pick < 0.72 && !alreadyFelled) {
        const oreKind = biome.id === 'red_canyon' ? 'ore_silver' : 'ore_iron';
        sprites.push({ id: pid, tex: oreKind, wx, wy, wz, w: 2.0, h: 2.3 });
        harvestNodes.push({ id: pid, kind: oreKind, label: oreKind === 'ore_silver' ? 'Silver Ore Vein' : 'Iron Ore Vein', yieldItem: oreKind === 'ore_silver' ? 'silver_ore' : 'iron_ore', hp: 100, maxHp: 100, wx, wy, wz, w: 2.0, h: 2.3, cx, cz });
        interactables.push({ id: pid, kind: oreKind, label: `Mine ${oreKind === 'ore_silver' ? 'Silver' : 'Iron'} Vein ([9] Pickaxe or [E])`, wx, wy: wy + 0.9, wz, radius: 3.2 });
      } else if (pick < 0.85) {
        sprites.push({ id: pid, tex: 'rock_prop', wx, wy, wz, w: 2.5, h: 2.0 });
      } else {
        sprites.push({ id: pid, tex: pick < 0.93 ? 'vulture' : 'crow_bird', wx, wy: wy + 0.1, wz, w: 1.4, h: 1.3 });
      }
    } else if (biome.id === 'occult_rift') {
      if (pick < 0.45) {
        sprites.push({ id: pid, tex: 'tree_swamp', wx, wy, wz, w: 3.4, h: 5.0 });
      } else if (pick < 0.72 && !alreadyFelled) {
        sprites.push({ id: pid, tex: 'ore_coal', wx, wy, wz, w: 1.9, h: 2.2 });
        harvestNodes.push({ id: pid, kind: 'ore_coal', label: 'Brimstone Coal Vein', yieldItem: 'coal', hp: 100, maxHp: 100, wx, wy, wz, w: 1.9, h: 2.2, cx, cz });
        interactables.push({ id: pid, kind: 'ore_coal', label: 'Mine Brimstone Coal Vein ([9] Pickaxe)', wx, wy: wy + 0.9, wz, radius: 3.2 });
      } else {
        sprites.push({ id: pid, tex: pick < 0.86 ? 'grave_cross' : 'occult_skull', wx, wy, wz, w: 1.4, h: 1.8 });
      }
    } else {
      if (pick < 0.5) sprites.push({ id: pid, tex: 'rock_prop', wx, wy, wz, w: 2.4, h: 1.8 });
      else if (pick < 0.78) sprites.push({ id: pid, tex: 'tree_dead', wx, wy, wz, w: 2.6, h: 3.8 });
      else sprites.push({ id: pid, tex: 'berry_bush', wx, wy, wz, w: 1.5, h: 1.2 });
    }
  }

  // Wilderness Hostile + Huntable Wildlife Spawn Anchor (respects safe-town exclusion!)
  const scx = x0 + 14 + hash2i(cx + 3, cz - 5) * (CHUNK_SIZE - 28);
  const scz = z0 + 14 + hash2i(cx - 7, cz + 9) * (CHUNK_SIZE - 28);
  const swy = sampleWorldHeight(scx, scz);
  let inSafe = false;
  for (const loc of FRONTIER_LOCATIONS) {
    if (loc.safe && Math.hypot(scx - loc.x, scz - loc.z) < loc.radius + 16) { inSafe = true; break; }
  }
  if (!inSafe && swy > WATER_LEVEL + 0.5 && hash2i(cx * 3, cz * 5) > 0.25) {
    spawnPoints.push({ id: `wild_${cx}_${cz}`, wx: scx, wy: swy, wz: scz, biome: sampleBiome(scx, scz).id });
  }
  // Ambient huntable Frontier Wildlife (Fistful Chicken or Rattlesnake) in wilderness chunks
  if (!inSafe && swy > WATER_LEVEL + 0.6 && hash2i(cx * 7 + 1, cz * 11 + 2) > 0.58) {
    const wlx = x0 + 18 + hash2i(cx + 11, cz + 3) * 28;
    const wlz = z0 + 18 + hash2i(cx + 5, cz + 17) * 28;
    const wly = sampleWorldHeight(wlx, wlz);
    if (wly > WATER_LEVEL + 0.5) {
      spawnPoints.push({
        id: `wildlife_${cx}_${cz}`, wx: wlx, wy: wly, wz: wlz,
        wildlife: true, forceKind: hash2i(cx, cz) > 0.5 ? 'fist_chicken' : 'fist_rattler',
      });
    }
  }

  return { builder, colliders, sprites, interactables, lights, spawnPoints, harvestNodes, tntBarrels };
}
