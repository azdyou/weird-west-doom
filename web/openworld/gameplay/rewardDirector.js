// ============================================================================
// THE WEIRD WEST — Souls-Like Exploration, Shortcut & Boss Reward Director
//
// Core Philosophy:
//   - NEVER generic "+3% damage" or "$25 cash" filler chests!
//   - Rewards expand CAPABILITIES & BUILD IDENTITY:
//       * Natural acquisition of locked HND firearms (Winchester, Coachgun,
//         Dual SMGs, Boomerang, Bow, Grenades, Dark Staff, Mask of Basilissa)
//       * Tradeoff Armor & Boots pieces unlocking Set Bonuses & Actives
//       * Consumable DRLA-inspired Modpacks enabling Weapon Assemblies
//       * Boss-identity drops tied directly to each boss's weapon/theme
//       * Frontier lore clues, world state shifts & permanent shortcuts!
//   - Variable Reward Pacing: avoids loot-fountain fatigue; small POIs yield
//     materials/clues while dangerous strongholds & bosses grant breakthroughs!
// ============================================================================

export const BOSS_IDENTITY_REWARDS = Object.freeze({
  dbp_burt: {
    bossName: 'Black Hand Burt',
    weaponItem: 'wep_coachgun',
    armorId: 'marshal_cuirass',
    bootsId: 'marshal_spurs',
    modpack: 'mod_power',
    relic: 'burt_badge',
    lore: "Burt's engraved stagecoach scattergun & stolen Marshal ironclad cuirass — Corbucci Stronghold falls silent.",
  },
  fist_maulotaur: {
    bossName: 'Iron Maulotaur',
    weaponItem: 'wep_basilissa',
    armorId: 'brimstone_duster',
    bootsId: 'brimstone_treads',
    modpack: 'mod_silver',
    relic: null,
    lore: "The Maulotaur's charred Mask of Basilissa & Brimstone Ward gear — forged to walk straight through hellfire.",
  },
  r667_incarnate: {
    bossName: 'Hollow Mine Sovereign',
    weaponItem: 'wep_staff',
    armorId: 'blood_shroud',
    bootsId: 'ironshod_greaves',
    modpack: 'mod_silver',
    relic: null,
    lore: 'An ancient Hollow Sun Dark Staff & Ironshod Miner Greaves recovered from the sealed silver vein.',
  },
  bloom_tchernobog: {
    bossName: 'Tchernobog, The Dark God',
    weaponItem: 'wep_basilissa',
    armorId: 'hd_tactical_cuirass',
    bootsId: 'brimstone_treads',
    modpack: 'mod_silver',
    relic: null,
    lore: "Tchernobog's abyssal dominion shatters — yielding consecrated silver modpacks and Ward Treads.",
  },
});

export const POI_REWARD_POOLS = Object.freeze({
  major: [
    { kind: 'weapon', itemId: 'wep_winchester', ammoId: 'ammo_shells', ammoQty: 14, label: 'Winchester Lever-Rifle' },
    { kind: 'weapon', itemId: 'wep_smgs',       ammoId: 'ammo_smg',    ammoQty: 48, label: 'Dual Bandito SMGs' },
    { kind: 'weapon', itemId: 'wep_coachgun',   ammoId: 'ammo_shells', ammoQty: 12, label: 'Coachgun Double-Barrel' },
    { kind: 'weapon', itemId: 'wep_staff',      ammoId: 'ammo_fuel',   ammoQty: 24, label: 'Dark Occult Staff' },
    { kind: 'armor',  armorId: 'prospector_rig', label: 'Silverton Prospector Rig' },
    { kind: 'armor',  armorId: 'brimstone_duster', label: 'Brimstone Ward Duster' },
    { kind: 'boots',  bootsId: 'dustwalker_spurs', label: 'Dustwalker Silver Spurs' },
    { kind: 'boots',  bootsId: 'ironshod_greaves', label: 'Ironshod Miner Greaves' },
    { kind: 'modpack', itemId: 'mod_silver', qty: 1, label: 'Occult Silver Modpack [S]' },
  ],
  secondary: [
    { kind: 'weapon', itemId: 'wep_bow',       ammoId: 'ammo_arrows',   ammoQty: 16, label: 'Frontier Hunting Bow' },
    { kind: 'weapon', itemId: 'wep_boomerang', ammoId: null,            ammoQty: 0,  label: 'Returning Boomerang' },
    { kind: 'weapon', itemId: 'wep_grenade',   ammoId: 'ammo_grenades', ammoQty: 5,  label: 'Frontier Grenade Bandolier' },
    { kind: 'boots',  bootsId: 'dustwalker_spurs', label: 'Dustwalker Silver Spurs' },
    { kind: 'modpack', itemId: 'mod_power',    qty: 1, label: 'Power Modpack [P]' },
    { kind: 'modpack', itemId: 'mod_agility',  qty: 1, label: 'Agility Modpack [A]' },
    { kind: 'modpack', itemId: 'mod_tech',     qty: 1, label: 'Technical Modpack [T]' },
    { kind: 'modpack', itemId: 'mod_bulk',     qty: 1, label: 'Bulk Modpack [B]' },
  ],
  incidental: [
    { kind: 'supplies', items: [['ammo_silver', 6], ['iron_ore', 3]], lore: 'A prospector’s hidden satchel of silver cartridges and raw ore.' },
    { kind: 'supplies', items: [['coal', 4], ['timber', 4], ['herb_seeds', 2]], lore: 'Camp salvage from a long-abandoned homesteader wagon.' },
    { kind: 'supplies', items: [['snake_oil', 1], ['ammo_lead', 14]], lore: 'A dusty saddlebag tucked beside weathered mileage markers.' },
    { kind: 'supplies', items: [['silver_ore', 3], ['frontier_tonic', 1]], lore: 'Silverton Guild assay samples with a scribbled map clue toward Black Hollow.' },
  ],
});

export class SoulsLikeRewardDirector {
  constructor() {
    this.claimedMajorIds = new Set();
    this.tensionStreak = 0; // Variable reward pacing: tracks modest finds before next breakthrough!
    this.history = [];
  }

  _hashInt(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  // Deterministic capability-expanding reward for a Boss kill (or varied DRLA spoils for non-boss Elites!)
  grantBossReward(bossKind, inv, equipment, director, toastFn = null) {
    const spec = BOSS_IDENTITY_REWARDS[bossKind];
    if (!spec) {
      // Non-boss Champion / Elite: grant varied non-duplicate DRLA spoils (Modpacks + unowned Armors/Boots!)
      const granted = [];
      const mods = ['mod_power', 'mod_bulk', 'mod_agility', 'mod_tech', 'mod_silver'];
      const modPick = mods[(this.history.length + Math.floor(Math.random() * mods.length)) % mods.length];
      inv.addItem(modPick, 1);
      granted.push(modPick);
      const allArmors = ['prospector_rig', 'ashes_scavenger_mail', 'marshal_cuirass', 'hd_tactical_cuirass', 'blood_shroud', 'brimstone_duster'];
      const allBoots = ['dustwalker_spurs', 'ironshod_greaves', 'marshal_spurs', 'brimstone_treads'];
      const unownedArmors = equipment ? allArmors.filter((id) => !equipment.ownedArmors.includes(id)) : [];
      const unownedBoots = equipment ? allBoots.filter((id) => !equipment.ownedBoots.includes(id)) : [];
      if (unownedArmors.length > 0 && Math.random() < 0.55) {
        const aId = unownedArmors[Math.floor(Math.random() * unownedArmors.length)];
        if (equipment.unlockArmor(aId)) granted.push(aId);
      } else if (unownedBoots.length > 0) {
        const bId = unownedBoots[Math.floor(Math.random() * unownedBoots.length)];
        if (equipment.unlockBoots(bId)) granted.push(bId);
      }
      if (director) director.gold += 35;
      const summary = `ELITE DRLA SPOILS: ${granted.join(', ')} (Press [I] / [K] to equip & mod!)`;
      this.history.push({ kind: 'elite', bossKind, granted, t: Date.now() });
      toastFn?.(summary);
      return { granted, lore: 'Claimed from a fallen frontier champion.', summary };
    }
    const granted = [];
    if (spec.weaponItem && !inv.has(spec.weaponItem)) {
      inv.addItem(spec.weaponItem, 1);
      granted.push(spec.weaponItem);
    }
    if (spec.armorId && equipment?.unlockArmor(spec.armorId)) {
      granted.push(spec.armorId);
    }
    if (spec.bootsId && equipment?.unlockBoots(spec.bootsId)) {
      granted.push(spec.bootsId);
    }
    if (spec.modpack) {
      inv.addItem(spec.modpack, 1);
      granted.push(spec.modpack);
    }
    if (spec.relic && !inv.has(spec.relic)) {
      inv.addItem(spec.relic, 1);
      granted.push(spec.relic);
    }
    if (director) director.gold += 65;
    this.tensionStreak = 0;
    const summary = `BOSS TROPHY (${spec.bossName}): ${granted.join(', ')} — ${spec.lore}`;
    this.history.push({ kind: 'boss', bossKind, granted, t: Date.now() });
    toastFn?.(summary);
    return { granted, lore: spec.lore, summary };
  }

  // Meaningful exploration chest / cache reward respecting variable pacing & missing capabilities!
  grantExplorationReward(cacheId, tier = 'secondary', inv, equipment, omenMods = null, toastFn = null) {
    const normTier = (tier === 'legendary' || tier === 'major') ? 'major'
      : (tier === 'rare' || tier === 'secondary') ? 'secondary' : 'incidental';

    // Incidental caches deliver atmospheric frontier salvage & build tension toward the next major breakthrough
    if (normTier === 'incidental' && this.tensionStreak < 3) {
      this.tensionStreak++;
      const pool = POI_REWARD_POOLS.incidental;
      const pick = pool[this._hashInt(cacheId) % pool.length];
      for (const [id, qty] of pick.items) inv.addItem(id, qty);
      this.history.push({ kind: 'incidental', cacheId, lore: pick.lore, t: Date.now() });
      toastFn?.(`FOUND CACHE: ${pick.lore}`);
      return { kind: 'supplies', items: pick.items, lore: pick.lore };
    }

    const pool = normTier === 'major' ? POI_REWARD_POOLS.major : POI_REWARD_POOLS.secondary;
    // Prioritize unowned weapons, armor, or boots so exploration ALWAYS unlocks new capabilities!
    const unowned = pool.filter((r) => {
      if (r.kind === 'weapon') return !inv.has(r.itemId);
      if (r.kind === 'armor') return equipment && !equipment.ownedArmors.includes(r.armorId);
      if (r.kind === 'boots') return equipment && !equipment.ownedBoots.includes(r.bootsId);
      return true;
    });
    const activePool = unowned.length ? unowned : pool;
    const pick = activePool[this._hashInt(`${cacheId}_${this.history.length}`) % activePool.length];
    this.tensionStreak = 0;

    let msg = '';
    if (pick.kind === 'weapon') {
      inv.addItem(pick.itemId, 1);
      if (pick.ammoId && pick.ammoQty) inv.addItem(pick.ammoId, pick.ammoQty);
      msg = `DISCOVERED WEAPON: ${pick.label}! Equipped to your Frontier Arsenal!`;
    } else if (pick.kind === 'armor') {
      equipment?.unlockArmor(pick.armorId);
      msg = `DISCOVERED ARMOR: ${pick.label}! Equip from Inventory/Gear [I]!`;
    } else if (pick.kind === 'boots') {
      equipment?.unlockBoots(pick.bootsId);
      msg = `DISCOVERED BOOTS: ${pick.label}! Equip for new movement & set bonuses!`;
    } else if (pick.kind === 'modpack') {
      inv.addItem(pick.itemId, pick.qty || 1);
      msg = `DISCOVERED MODPACK: ${pick.label}! Install at any Frontier Workbench!`;
    }
    if (omenMods?.guaranteedModpack) {
      inv.addItem('mod_tech', 1);
      msg += ' (+ Omen Bonus: Technical Modpack [T]!)';
    }
    this.claimedMajorIds.add(cacheId);
    this.history.push({ kind: normTier, cacheId, pick: pick.label, t: Date.now() });
    toastFn?.(msg);
    return { ...pick, msg };
  }

  serialize() {
    return {
      claimedMajorIds: Array.from(this.claimedMajorIds || []),
      tensionStreak: this.tensionStreak || 0,
      history: (this.history || []).slice(-24),
    };
  }

  deserialize(d) {
    if (!d) return;
    this.claimedMajorIds = new Set(d.claimedMajorIds || []);
    this.tensionStreak = d.tensionStreak || 0;
    this.history = Array.isArray(d.history) ? d.history : [];
  }
}
