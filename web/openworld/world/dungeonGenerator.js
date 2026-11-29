// Enterable Modular Subterranean Mine / Crypt / Cult Sanctum Generator
// Inspired by Daggerfall Unity RDBLayout (modular 3D block cells stitched on doorway ports)
// combined with DOOM Infinite DynaMap 2.0 runtime expedition mutations!
// Entering a Mine/Crypt saves the exact exterior world coordinate and returns seamlessly on exit.

import { mulberry32 } from '../engine/math.js';
import { BoxBatchBuilder } from './settlementBuilder.js';

export const DYNAMAP_MUTATIONS = Object.freeze([
  { id: 'brimstone_seep', name: 'Brimstone Seepage', desc: 'Rift vents glow crimson; +25% occult reward, +15% pressure rate.', fogTint: [0.22, 0.08, 0.12] },
  { id: 'rich_silver',    name: 'Rich Silver Vein',  desc: 'Extra gleaming silver ore deposits along gallery walls.',         fogTint: [0.07, 0.11, 0.16] },
  { id: 'blood_vigil',    name: 'Blood Moon Vigil',  desc: 'Cult preachers guard an ancient shrine inside the vault.',         fogTint: [0.20, 0.06, 0.08] },
  { id: 'cursed_cache',   name: 'Cursed Smuggler Cache', desc: 'Bonus gold & artifact chest hidden in the deep chamber.',      fogTint: [0.12, 0.09, 0.16] },
]);

export class DungeonExpedition {
  constructor(location, visitCount = 0) {
    this.location = location;
    this.theme = location.dungeonTheme || 'silver_mine';
    this.seed = ((location.x * 73856093) ^ (location.z * 19349663) ^ (visitCount * 4999 + 1879)) >>> 0;
    this.rng = mulberry32(this.seed);

    // Roll 1-2 DOOM Infinite DynaMap mutations for this expedition
    const m1 = DYNAMAP_MUTATIONS[Math.floor(this.rng() * DYNAMAP_MUTATIONS.length)];
    let m2 = DYNAMAP_MUTATIONS[Math.floor(this.rng() * DYNAMAP_MUTATIONS.length)];
    if (m2.id === m1.id) m2 = DYNAMAP_MUTATIONS[(DYNAMAP_MUTATIONS.indexOf(m1) + 1) % DYNAMAP_MUTATIONS.length];
    this.mutations = [m1, m2];

    this.cellSize = 12; // 12m modular RDB chamber cells
    this.wallH = 5.2;
    this.builder = new BoxBatchBuilder();
    this.colliders = [];
    this.sprites = [];
    this.interactables = [];
    this.lights = [];
    this.spawnPoints = [];
    this.spawnPos = { x: 0, y: 0, z: 0 };

    this._buildLayout();
  }

  _buildLayout() {
    // 7 interconnected modular RDB rooms arranged as a readable frontier mine/crypt complex:
    // (0,0) Entry Shaft -> (0,-1) Main Drift -> (-1,-1) West Ore Gallery & (1,-1) East Side Chamber
    // -> (0,-2) Junction Hall -> (0,-3) Deep Boss Vault & (1,-2) Secret Shrine Alcove
    const rooms = [
      { gx: 0,  gz: 0,  kind: 'entry' },
      { gx: 0,  gz: -1, kind: 'drift' },
      { gx: -1, gz: -1, kind: 'gallery' },
      { gx: 1,  gz: -1, kind: 'gallery' },
      { gx: 0,  gz: -2, kind: 'junction' },
      { gx: 1,  gz: -2, kind: 'shrine' },
      { gx: 0,  gz: -3, kind: 'vault' },
    ];
    const hasRoom = (gx, gz) => rooms.some((r) => r.gx === gx && r.gz === gz);

    const wallTex = this.theme === 'tempio_diablo' ? 'chapel_wall'
      : this.theme === 'chaco_crypt' ? 'fist_adobe'
      : this.theme === 'crypt' ? 'bank_stone'
      : this.theme === 'occult_ruins' ? 'rift_stone' : 'cave_rock';
    const floorTex = this.theme === 'tempio_diablo' || this.theme === 'crypt' ? 'cobble' : 'cave_rock';
    const foeRegion = this.theme === 'tempio_diablo' ? 'tempio_diablo'
      : this.theme === 'chaco_crypt' ? 'chaco_canyon'
      : this.theme === 'occult_ruins' ? 'eschaton_monolith' : 'black_hollow_mine';
    const bossKind = this.theme === 'tempio_diablo' ? 'dbp_demon'
      : this.theme === 'chaco_crypt' ? 'dbp_cursed'
      : this.theme === 'occult_ruins' ? 'fist_maulotaur' : 'r667_incarnate';
    const cs = this.cellSize;
    const hw = cs * 0.5;
    const h = this.wallH;

    for (const r of rooms) {
      const cx = r.gx * cs;
      const cz = r.gz * cs;

      // Floor & Ceiling slabs
      this.builder.addBox(floorTex, cx - hw, -0.5, cz - hw, cx + hw, 0.0, cz + hw, 0.25);
      this.builder.addBox(wallTex, cx - hw, h, cz - hw, cx + hw, h + 0.6, cz + hw, 0.25);

      // Timber mine support beams in every room
      this.builder.addBox('dark_timber', cx - hw + 0.5, 0, cz - hw + 0.5, cx - hw + 1.0, h, cz - hw + 1.0, 0.4);
      this.builder.addBox('dark_timber', cx + hw - 1.0, 0, cz + hw - 1.0, cx + hw - 0.5, h, cz + hw - 0.5, 0.4);
      this.builder.addBox('dark_timber', cx - hw + 0.5, h - 0.5, cz - 0.3, cx + hw - 0.5, h, cz + 0.3, 0.35);

      // Perimeter walls on any cardinal side without an adjacent room (with doorways on open edges!)
      const edges = [
        { dx: 0, dz: -1, wall: [cx - hw, cz - hw, cx + hw, cz - hw + 0.8] },
        { dx: 0, dz:  1, wall: [cx - hw, cz + hw - 0.8, cx + hw, cz + hw] },
        { dx: -1, dz: 0, wall: [cx - hw, cz - hw, cx - hw + 0.8, cz + hw] },
        { dx:  1, dz: 0, wall: [cx + hw - 0.8, cz - hw, cx + hw, cz + hw] },
      ];
      for (const e of edges) {
        if (!hasRoom(r.gx + e.dx, r.gz + e.dz)) {
          const [x0, z0, x1, z1] = e.wall;
          this.builder.addBox(wallTex, x0, 0, z0, x1, h, z1, 0.22);
          this.colliders.push({ minX: x0, maxX: x1, minY: 0, maxY: h, minZ: z0, maxZ: z1 });
        }
      }

      // Room-specific features, lanterns, harvestables, chests, shrine, & enemies (strict budget <= 6 foes!)
      const lCol = r.kind === 'shrine' || r.kind === 'vault' ? [0.75, 0.38, 1.0] : [1.0, 0.68, 0.30];
      this.lights.push({ wx: cx, wy: h - 1.2, wz: cz, range: 16, color: lCol });

      if (r.kind === 'entry') {
        this.spawnPos = { x: cx, y: 0, z: cz + 1.5 };
        // Glowing timbered exit doorway back to the persistent open world!
        this.builder.addBox('door_wood', cx - 1.8, 0, cz + hw - 1.1, cx + 1.8, 3.6, cz + hw - 0.7, 0.4, 0.65);
        this.interactables.push({
          id: 'dungeon_exit', kind: 'dungeon_exit',
          label: `Exit ${this.location.name} to Frontier Surface`,
          wx: cx, wy: 1.6, wz: cz + hw - 1.5, radius: 4.0,
        });
      } else if (r.kind === 'gallery') {
        const oid = `dng_ore_${r.gx}_${r.gz}`;
        this.sprites.push({ id: oid, tex: 'ore_silver', wx: cx, wy: 0, wz: cz, w: 2.0, h: 2.3 });
        this.interactables.push({
          id: oid, kind: 'ore_silver', label: 'Mine Pure Expedition Silver Vein',
          wx: cx, wy: 1.0, wz: cz, radius: 3.2,
        });
        this.spawnPoints.push({ id: `dfoe_${r.gx}_${r.gz}`, wx: cx + (r.gx * 2.5), wy: 0, wz: cz - 1.8, biome: 'occult_rift', region: foeRegion });
      } else if (r.kind === 'shrine') {
        this.sprites.push({ id: 'dng_shrine', tex: 'shrine_altar', wx: cx, wy: 0, wz: cz, w: 2.0, h: 3.1, emissive: true });
        this.interactables.push({
          id: 'dng_shrine', kind: 'occult_shrine',
          label: 'Activate Cursed Expedition Altar (+Gold / +Pressure)',
          wx: cx, wy: 1.4, wz: cz, radius: 3.4,
        });
      } else if (r.kind === 'drift' || r.kind === 'junction') {
        this.sprites.push({ id: `lan_${r.gx}_${r.gz}`, tex: 'lantern', wx: cx - 3.6, wy: 0, wz: cz, w: 0.8, h: 1.3, emissive: true });
        this.sprites.push({ id: `tnt_${r.gx}_${r.gz}`, tex: 'tnt_barrel', wx: cx + 3.2, wy: 0, wz: cz - 2.2, w: 1.15, h: 1.35 });
        this.spawnPoints.push({ id: `dfoe_${r.gx}_${r.gz}`, wx: cx + 1.5, wy: 0, wz: cz, biome: 'occult_rift', region: foeRegion });
      } else if (r.kind === 'vault') {
        // Deep Vault Chest + Boss / Champion Anchor
        this.sprites.push({ id: 'dng_vault_chest', tex: 'crate', wx: cx, wy: 0, wz: cz - 3.2, w: 1.8, h: 1.5 });
        this.interactables.push({
          id: 'dng_vault_chest', kind: 'dungeon_chest',
          label: 'Claim Expedition Relic Vault (+Gold, +XP, +Silver)',
          wx: cx, wy: 0.9, wz: cz - 3.2, radius: 3.6,
        });
        this.spawnPoints.push({ id: 'dfoe_boss', wx: cx, wy: 0, wz: cz + 1.2, biome: 'occult_rift', region: foeRegion, forceKind: bossKind, boss: true });
      }
    }
  }
}
