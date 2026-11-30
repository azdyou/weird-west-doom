// ============================================================================
// THE WEIRD WEST — Unified Inventory System
// Fuses Deus Ex Grid/Slot Footprints & Stacking + Fallout: New Vegas Category
// Tabs, Quick-Loot & Take-Similar + Blood West Safe-Zone Shared Stash.
// Every item is a REAL gameplay object linked to combat, tools, survival,
// crafting, bartering, world drops, and persistent saves.
// ============================================================================

export const ITEM_CATALOG = {
  // --- WEAPONS & TOOLS (High Noon Drifter + Survivalism Tools) ---
  wep_whip:       { id: 'wep_whip',       name: "Corzo's Bullwhip",          cat: 'weapons',     maxStack: 1,  slots: 1, value: 30,  weaponId: 'whip',       desc: 'High Noon Drifter leather whip. Lashes foes & deflects incoming enemy projectiles right back!' },
  wep_revolver:   { id: 'wep_revolver',   name: 'Thunderhawk .45 Revolver',  cat: 'weapons',     maxStack: 1,  slots: 1, value: 85,  weaponId: 'revolver',   desc: '8-chamber Guns of Eschaton cylinder (Lead, Silver, Salt), manual cocking, Gun Spin [X], Quickdraw [Z].' },
  wep_winchester: { id: 'wep_winchester', name: 'Winchester Lever-Shotgun',  cat: 'weapons',     maxStack: 1,  slots: 2, value: 120, weaponId: 'winchester', desc: 'High Noon Drifter lever-action scattergun with shell-by-shell manual reload.' },
  wep_coachgun:   { id: 'wep_coachgun',   name: 'Coachgun Double-Barrel',    cat: 'weapons',     maxStack: 1,  slots: 2, value: 110, weaponId: 'coachgun',   desc: 'Twin-barrel stagecoach shotgun. Alt-Fire unleashes both barrels in a devastating wall of lead.' },
  wep_smgs:       { id: 'wep_smgs',       name: 'Dual Bandito SMGs',         cat: 'weapons',     maxStack: 1,  slots: 2, value: 145, weaponId: 'smgs',       desc: 'High Noon Drifter twin rapid-fire submachine guns salvaged from outlaw armories.' },
  wep_boomerang:  { id: 'wep_boomerang',  name: 'Returning Boomerang',       cat: 'weapons',     maxStack: 1,  slots: 1, value: 60,  weaponId: 'boomerang',  desc: 'Arcs forward to slice enemies AND physically sweeps distant loot back into your hand!' },
  wep_bow:        { id: 'wep_bow',        name: 'Frontier Hunting Bow',      cat: 'weapons',     maxStack: 1,  slots: 2, value: 75,  weaponId: 'bow',        desc: 'Silent ranged bow. Deals 2.2x Blood West sneak-attack damage when crouched [Ctrl].' },
  wep_axe:        { id: 'wep_axe',        name: 'Woodsman Felling Axe',      cat: 'tools',       maxStack: 1,  slots: 1, value: 25,  weaponId: 'axe',        desc: 'Survivalism felling tool. Chops standing frontier trees into timber logs with falling physics.' },
  wep_pickaxe:    { id: 'wep_pickaxe',    name: 'Prospector Pickaxe',        cat: 'tools',       maxStack: 1,  slots: 1, value: 28,  weaponId: 'pickaxe',    desc: 'Survivalism mining tool. Breaks Iron, Silver, and Coal ore veins in canyons and mines.' },
  wep_grenade:    { id: 'wep_grenade',    name: 'Frontier Grenades',         cat: 'weapons',     maxStack: 1,  slots: 1, value: 55,  weaponId: 'grenade',    desc: 'High Noon Drifter bouncing explosives. Detonates outlaw packs and DBP30 TNT barrels.' },
  wep_staff:      { id: 'wep_staff',      name: 'Dark Occult Staff',         cat: 'weapons',     maxStack: 1,  slots: 2, value: 180, weaponId: 'staff',      desc: 'Channels blazing Hellfire streams against supernatural horrors and bosses.' },
  wep_basilissa:  { id: 'wep_basilissa',  name: 'Mask of Basilissa',         cat: 'relics',      maxStack: 1,  slots: 1, value: 250, weaponId: 'basilissa',  desc: 'Ancient High Noon Drifter relic. Unleashes demonic Basilissa transformation & claw frenzy!' },

  // --- AMMUNITION ---
  ammo_lead:      { id: 'ammo_lead',      name: '.45 Lead Rounds',           cat: 'ammo',        maxStack: 120, slots: 1, value: 1,  desc: 'Standard brass .45 cartridges for the Thunderhawk cylinder.' },
  ammo_silver:    { id: 'ammo_silver',    name: '.45 Silver Rounds',         cat: 'ammo',        maxStack: 60,  slots: 1, value: 4,  desc: 'Hand-cast pure silver rounds. +75% damage vs Undead, Cultists, Wraiths & Horrors.' },
  ammo_salt:      { id: 'ammo_salt',      name: '.45 Consecrated Salt',      cat: 'ammo',        maxStack: 60,  slots: 1, value: 3,  desc: 'Blessed alkali salt loads that stagger supernatural foes & purge Supernatural Pressure.' },
  ammo_shells:    { id: 'ammo_shells',    name: '12ga Buckshot Shells',      cat: 'ammo',        maxStack: 64,  slots: 1, value: 2,  desc: 'Heavy brass shotgun shells for the Winchester & Coachgun.' },
  ammo_smg:       { id: 'ammo_smg',       name: 'Bandito SMG Cartridges',    cat: 'ammo',        maxStack: 200, slots: 1, value: 1,  desc: 'Rapid-fire clips for Dual Bandito SMGs.' },
  ammo_arrows:    { id: 'ammo_arrows',    name: 'Fletched Hunting Arrows',   cat: 'ammo',        maxStack: 48,  slots: 1, value: 2,  desc: 'Silent hardwood arrows for the Frontier Bow.' },
  ammo_grenades:  { id: 'ammo_grenades',  name: 'Dynamite / Grenade Charges',cat: 'ammo',        maxStack: 16,  slots: 1, value: 14, desc: 'Explosive charges thrown by the Frontier Grenades slot.' },
  ammo_fuel:      { id: 'ammo_fuel',      name: 'Brimstone Essence',         cat: 'ammo',        maxStack: 80,  slots: 1, value: 3,  desc: 'Occult ember fuel powering the Dark Staff & Mask of Basilissa.' },

  // --- CONSUMABLES (Survivalism + DBP30 + Fistful) ---
  frontier_tonic: { id: 'frontier_tonic', name: 'Frontier Salve Tonic',      cat: 'consumables', maxStack: 12, slots: 1, value: 18, healHp: 45, healStam: 35, healHunger: 10, desc: 'Restores +45 HP, +35 Stamina & steadies nerves.' },
  snake_oil:      { id: 'snake_oil',      name: 'DBP30 Snake Oil Elixir',    cat: 'consumables', maxStack: 10, slots: 1, value: 24, healHp: 30, healStam: 60, healHunger: 8,  desc: 'Potent frontier tonic from the Magnificent Five territories (+30 HP, +60 Stamina).' },
  whiskey:        { id: 'whiskey',        name: 'El Passo Rye Whiskey',      cat: 'consumables', maxStack: 10, slots: 1, value: 14, healHp: 18, healStam: 25, healHunger: 5,  desc: 'Stiff saloon pour from A Fistful of GZDoom. Warms the blood & steadies Deadeye.' },
  roast_turkey:   { id: 'roast_turkey',   name: 'Campfire Roast Ration',     cat: 'consumables', maxStack: 10, slots: 1, value: 16, healHp: 28, healStam: 30, healHunger: 55, desc: 'Hearty cooked frontier meal. Restores +55 Hunger & +28 HP.' },
  carrots:        { id: 'carrots',        name: 'Prairie Root Carrots',      cat: 'consumables', maxStack: 16, slots: 1, value: 6,  healHp: 10, healStam: 15, healHunger: 22, desc: 'Crisp desert-farmed roots. Restores +22 Hunger.' },
  berry_mash:     { id: 'berry_mash',     name: 'Survivalism Berry Mash',    cat: 'consumables', maxStack: 16, slots: 1, value: 10, healHp: 18, healStam: 24, healHunger: 32, desc: 'Crafted from wild Survivalism berries. Restores +32 Hunger & +18 HP.' },
  raw_meat:       { id: 'raw_meat',       name: 'Hunted Frontier Meat',      cat: 'consumables', maxStack: 12, slots: 1, value: 7,  healHp: 6,  healStam: 10, healHunger: 16, desc: 'Skinned from hunted frontier wildlife. Cook at any Campfire for +55 Hunger Roast Rations!' },
  ashes_medkit:   { id: 'ashes_medkit',   name: 'Wasteland Field Medkit (Ashes)', cat: 'consumables', maxStack: 8, slots: 1, value: 32, healHp: 45, healStam: 20, healHunger: 0, iconSpr: 'ashes_medkit', desc: 'Authentic Ashes 2063 field medical pouch. Seals bleeding trauma & restores +45 HP!' },
  bloom_doctor_bag:{ id: 'bloom_doctor_bag', name: "Doctor's Bag (BLOOM)",     cat: 'consumables', maxStack: 6, slots: 1, value: 48, healHp: 60, healStam: 35, healHunger: 0, iconSpr: 'bloom_doctor_bag', desc: 'Monolith Blood leather doctor satchel. Stanches wounds and restores +60 HP!' },
  hd_ammo_355:    { id: 'hd_ammo_355',    name: '.355 Tactical Box (HD)',      cat: 'ammo',        maxStack: 40, slots: 1, value: 12, iconSpr: 'hd_ammo_355', desc: 'Hideous Destructor brass revolver cartridge box.' },
  hd_ammo_776:    { id: 'hd_ammo_776',    name: '7.76 Rifle Ammo Box (HD)',    cat: 'ammo',        maxStack: 40, slots: 1, value: 16, iconSpr: 'hd_ammo_776', desc: 'Hideous Destructor heavy rifle cartridge box.' },

  // --- GATHERED, SMELTED & CRAFTING MATERIALS (Survivalism Grounded!) ---
  timber:         { id: 'timber',         name: 'Seasoned Timber Logs',      cat: 'materials',   maxStack: 40, slots: 1, value: 5,  desc: 'Chopped from real standing trees with the Woodsman Axe. Used for Workbenches, Cabins, Watchtowers & Arrows.' },
  stone:          { id: 'stone',          name: 'Quarried Frontier Stone',   cat: 'materials',   maxStack: 40, slots: 1, value: 4,  desc: 'Quarried from frontier rock & ore outcrops. Used for Survivalism Stone Walls, Furnaces & Foundations.' },
  iron_ore:       { id: 'iron_ore',       name: 'Raw Iron Ore',              cat: 'materials',   maxStack: 40, slots: 1, value: 7,  desc: 'Mined from canyon rock veins. Smelt at a fueled Furnace into Iron Ingots or cast .45 Lead.' },
  iron_ingot:     { id: 'iron_ingot',     name: 'Smelted Iron Ingot',        cat: 'materials',   maxStack: 30, slots: 1, value: 16, desc: 'Refined in a Survivalism Furnace. Forges frontier weapons, steel armor plates, and reinforced doors.' },
  silver_ore:     { id: 'silver_ore',     name: 'Pure Silver Ore',           cat: 'materials',   maxStack: 30, slots: 1, value: 14, desc: 'Mined in Black Hollow & Chaco drifts. Smelt into Silver Ingots or .45 Silver Rounds vs occult horrors.' },
  silver_ingot:   { id: 'silver_ingot',   name: 'Purified Silver Ingot',     cat: 'materials',   maxStack: 24, slots: 1, value: 28, desc: 'Consecrated silver forged in a Furnace. Crafts anti-occult Assemblies and Silver Modpacks.' },
  coal:           { id: 'coal',           name: 'Blackpowder Coal',          cat: 'materials',   maxStack: 40, slots: 1, value: 6,  desc: 'Mined in deep drifts. Fuels Survivalism Furnaces and crafts Dynamite Charges & Gunpowder.' },
  wild_berries:   { id: 'wild_berries',   name: 'Wild Frontier Berries',     cat: 'materials',   maxStack: 24, slots: 1, value: 3,  desc: 'Foraged from wild bushes. Mash into Berry Mash or plant in Farm Plots.' },
  herb_seeds:     { id: 'herb_seeds',     name: 'Desert Root & Herb Seeds',  cat: 'materials',   maxStack: 24, slots: 1, value: 5,  desc: 'Planted into Survivalism Farm Plots to grow renewable healing roots and provisions.' },
  pelt:           { id: 'pelt',           name: 'Frontier Hide & Rattler Skin', cat: 'materials', maxStack: 20, slots: 1, value: 15, desc: 'Skinned from desert wildlife. Crafts leather dusters, bowstrings, and high-value trade goods.' },

  // --- DOOMRL ARSENAL-INSPIRED CONSUMABLE MODPACKS (Authentic DRLA 1.1.5 Sprites; NO Player Classes!) ---
  mod_power:      { id: 'mod_power',      name: 'Power Modpack [P]',         cat: 'materials',   maxStack: 8,  slots: 1, value: 45, iconSpr: 'drla_mod_power',   desc: 'Consumable weapon/armor modpack: +18% base firepower (heavier recoil) or +12% melee/ballistic plating.' },
  mod_bulk:       { id: 'mod_bulk',       name: 'Bulk Modpack [B]',          cat: 'materials',   maxStack: 8,  slots: 1, value: 45, iconSpr: 'drla_mod_bulk',    desc: 'Consumable modpack: +25% magazine capacity / extra pellets or +25% max armor durability.' },
  mod_agility:    { id: 'mod_agility',    name: 'Agility Modpack [A]',       cat: 'materials',   maxStack: 8,  slots: 1, value: 48, iconSpr: 'drla_mod_agility', desc: 'Consumable modpack: tighter spread & faster handling or +10% movement speed on armor/boots.' },
  mod_tech:       { id: 'mod_tech',       name: 'Technical Modpack [T]',     cat: 'materials',   maxStack: 8,  slots: 1, value: 50, iconSpr: 'drla_mod_tech',    desc: 'Consumable modpack: faster reload & crit focus or faster armor active cooldowns.' },
  mod_silver:     { id: 'mod_silver',     name: 'Occult Silver Modpack [S]', cat: 'materials',   maxStack: 6,  slots: 1, value: 65, iconSpr: 'drla_mod_exotic',  desc: 'Weird West specialized modpack: +35% anti-occult damage & enables Silver Weapon Assemblies!' },

  // --- AUTHENTIC MOD BOSS TROPHIES & RELICS (DOOMRL Arsenal 1.1.5 + BLOOM) ---
  wep_drla_hells_reign: { id: 'wep_drla_hells_reign', name: "Hell's Reign Demonic Relic (DRLA)", cat: 'relics',    maxStack: 1,  slots: 2, value: 380, weaponId: 'winchester', iconSpr: 'drla_hells_reign', desc: "Chained demonic relic from DOOMRL Arsenal 1.1.5 claimed from Tchernobog at the Eschaton Monolith. Unlocks Winchester Lever-Rifle + grants +35% Occult Firepower!" },
  relic_life_leech:     { id: 'relic_life_leech',     name: 'Cabal Life Leech Staff (BLOOM)',    cat: 'relics',    maxStack: 1,  slots: 2, value: 320, weaponId: 'staff',      iconSpr: 'bloom_life_leech', desc: 'Skull-crowned Blood occult staff from BLOOM. Grants +25% Occult Firepower.' },
  bloom_beast_fang:     { id: 'bloom_beast_fang',     name: 'Blood Beast Fang (BLOOM)',          cat: 'materials', maxStack: 12, slots: 1, value: 48,  iconSpr: 'bloom_beast_w1',   desc: 'Severed fang from a Monolith Blood Beast stalker. High-value frontier bounty trophy.' },
  tchernobog_sigil:     { id: 'tchernobog_sigil',     name: "Tchernobog's Dark Sigil (BLOOM)",   cat: 'materials', maxStack: 8,  slots: 1, value: 95,  iconSpr: 'bloom_tchernobog_w1', desc: 'Scorched demonic sigil claimed from Tchernobog, The Dark God. Fuels occult modpacks and alchemy.' },
  burt_badge:     { id: 'burt_badge',     name: "Black Hand Burt's Spur",    cat: 'relics',      maxStack: 1,  slots: 1, value: 200, desc: 'Proof of defeating Black Hand Burt at Corbucci Stronghold (DBP30 MF05).' },
  rio_deed:       { id: 'rio_deed',       name: 'Rio Lobo Bridge Charter',   cat: 'relics',      maxStack: 1,  slots: 1, value: 100, desc: 'Signed river-crossing charter securing free passage across Fort Rio Lobo.' },
};

export const INVENTORY_CATEGORIES = [
  { id: 'all',         label: 'All' },
  { id: 'weapons',     label: 'Weapons' },
  { id: 'tools',       label: 'Tools' },
  { id: 'ammo',        label: 'Ammo' },
  { id: 'consumables', label: 'Supplies' },
  { id: 'materials',   label: 'Materials' },
  { id: 'relics',      label: 'Relics' },
];

export class UnifiedInventory {
  constructor() {
    this.maxSlots = 48;      // Deus Ex grid-slot footprint capacity (Satchel + Bandolier)
    this.stashMaxSlots = 64; // Blood West safe-town shared stash
    this.slots = [];         // Array<{ id, qty }>
    this.stash = [];         // Array<{ id, qty }>
    this.activeCategory = 'all';
    this.seedStarterLoadout();
  }

  seedStarterLoadout() {
    this.slots = [];
    this.stash = [];
    // REVOLVER-ONLY STARTER LOADOUT!
    // Player begins with ONLY ONE basic revolver (Thunderhawk .45) as their sole starting firearm,
    // plus Survivalism gathering tools (Axe & Pickaxe — NOT firearms) and basic frontier supplies.
    // Corzo's Bullwhip is a dedicated quick-melee/parry action ([F]/[RMB]), NEVER a firearm slot.
    // All remaining weapons (Winchester, Coachgun, Dual SMGs, Boomerang, Bow, Grenades, Staff, Basilissa)
    // are acquired naturally via exploration, gunsmith shops, quests, crafting, enemies, and boss shrines!
    const starter = [
      ['wep_revolver', 1],
      ['wep_axe', 1], ['wep_pickaxe', 1],
      ['ammo_lead', 32], ['ammo_silver', 6], ['ammo_salt', 4],
      ['frontier_tonic', 2], ['whiskey', 1], ['roast_turkey', 1],
      ['timber', 8], ['stone', 6], ['iron_ore', 4], ['coal', 3], ['herb_seeds', 2],
    ];
    for (const [id, qty] of starter) this.addItem(id, qty, false);

    // Blood West Safe-Town Shared Stash starter supplies (no free extra firearms!)
    const stashInit = [
      ['snake_oil', 1], ['ammo_lead', 16], ['timber', 6], ['stone', 4], ['iron_ore', 4], ['carrots', 3],
    ];
    for (const [id, qty] of stashInit) this.addItem(id, qty, true);
  }

  getOwnedFirearms() {
    return this.slots
      .map((s) => ITEM_CATALOG[s.id])
      .filter((d) => d && d.cat === 'weapons' && d.weaponId && d.weaponId !== 'whip' && d.weaponId !== 'axe' && d.weaponId !== 'pickaxe');
  }

  getUsedSlots(isStash = false) {
    const arr = isStash ? this.stash : this.slots;
    let used = 0;
    for (const s of arr) {
      const def = ITEM_CATALOG[s.id];
      used += def ? def.slots : 1;
    }
    return used;
  }

  count(itemId, isStash = false) {
    const arr = isStash ? this.stash : this.slots;
    let total = 0;
    for (const s of arr) if (s.id === itemId) total += s.qty;
    return total;
  }

  has(itemId, qty = 1, isStash = false) {
    return this.count(itemId, isStash) >= qty;
  }

  addItem(itemId, qty = 1, isStash = false) {
    const def = ITEM_CATALOG[itemId];
    if (!def || qty <= 0) return 0;
    const arr = isStash ? this.stash : this.slots;
    const cap = isStash ? this.stashMaxSlots : this.maxSlots;
    let remaining = qty;

    // 1. Stack into existing slots first
    for (const s of arr) {
      if (s.id === itemId && s.qty < def.maxStack) {
        const room = def.maxStack - s.qty;
        const add = Math.min(room, remaining);
        s.qty += add;
        remaining -= add;
        if (remaining <= 0) return qty;
      }
    }
    // 2. Allocate new grid slots respecting Deus Ex footprint capacity
    while (remaining > 0) {
      if (this.getUsedSlots(isStash) + def.slots > cap) break;
      const add = Math.min(def.maxStack, remaining);
      arr.push({ id: itemId, qty: add });
      remaining -= add;
    }
    return qty - remaining;
  }

  removeItem(itemId, qty = 1, isStash = false) {
    if (qty <= 0) return false;
    if (!this.has(itemId, qty, isStash)) return false;
    const arr = isStash ? this.stash : this.slots;
    let rem = qty;
    for (let i = arr.length - 1; i >= 0 && rem > 0; i--) {
      if (arr[i].id !== itemId) continue;
      const take = Math.min(arr[i].qty, rem);
      arr[i].qty -= take;
      rem -= take;
      if (arr[i].qty <= 0) arr.splice(i, 1);
    }
    return true;
  }

  splitSlot(index, isStash = false) {
    const arr = isStash ? this.stash : this.slots;
    const cap = isStash ? this.stashMaxSlots : this.maxSlots;
    const s = arr[index];
    if (!s || s.qty < 2) return false;
    const def = ITEM_CATALOG[s.id];
    if (!def || this.getUsedSlots(isStash) + def.slots > cap) return false;
    const half = Math.floor(s.qty / 2);
    s.qty -= half;
    arr.splice(index + 1, 0, { id: s.id, qty: half });
    return true;
  }

  transferSlot(index, fromStash = false) {
    const src = fromStash ? this.stash : this.slots;
    const s = src[index];
    if (!s) return false;
    const moved = this.addItem(s.id, s.qty, !fromStash);
    if (moved <= 0) return false;
    s.qty -= moved;
    if (s.qty <= 0) src.splice(index, 1);
    return true;
  }

  sort(isStash = false) {
    const arr = isStash ? this.stash : this.slots;
    // Merge stacks first, then sort by category + name
    const merged = new Map();
    for (const s of arr) merged.set(s.id, (merged.get(s.id) || 0) + s.qty);
    arr.length = 0;
    const order = { weapons: 0, tools: 1, ammo: 2, consumables: 3, materials: 4, relics: 5 };
    const sortedIds = [...merged.keys()].sort((a, b) => {
      const da = ITEM_CATALOG[a] || { cat: 'z', name: a };
      const db = ITEM_CATALOG[b] || { cat: 'z', name: b };
      if ((order[da.cat] ?? 9) !== (order[db.cat] ?? 9)) return (order[da.cat] ?? 9) - (order[db.cat] ?? 9);
      return da.name.localeCompare(db.name);
    });
    for (const id of sortedIds) this.addItem(id, merged.get(id), isStash);
  }

  // New Vegas iAssist "Take Similar" helper: stores matching crafting/ammo items into stash or pulls them
  stashAllMaterials() {
    let moved = 0;
    for (let i = this.slots.length - 1; i >= 0; i--) {
      const def = ITEM_CATALOG[this.slots[i].id];
      if (def && def.cat === 'materials') {
        if (this.transferSlot(i, false)) moved++;
      }
    }
    return moved;
  }

  // Unified Inventory facade helpers for HUD, Crafting, Construction & World Drops
  _normId(id) {
    if (id === 'wood') return 'timber';
    if (id === 'herb') return 'wild_berries';
    if (id === 'bandage') return 'frontier_tonic';
    return id;
  }

  get items() { return this.slots; }
  get maxWeight() { return 120; }
  usedSlots() { return this.getUsedSlots(false); }
  totalWeight() {
    let w = 0;
    for (const s of this.slots) {
      const d = ITEM_CATALOG[s.id];
      w += (d ? (d.slots || 1) * 0.45 : 0.3) * Math.min(10, s.qty);
    }
    return w;
  }
  countAll(id) {
    const k = this._normId(id);
    return this.count(k, false) + this.count(k, true);
  }
  add(id, qty = 1) { return this.addItem(this._normId(id), qty, false); }
  remove(id, qty = 1) { return this.removeItem(this._normId(id), qty, false); }
  consumeFromAll(id, qty = 1) {
    const k = this._normId(id);
    const inBag = Math.min(qty, this.count(k, false));
    if (inBag > 0) this.removeItem(k, inBag, false);
    const rem = qty - inBag;
    if (rem > 0) this.removeItem(k, rem, true);
    return true;
  }
  getFilteredItems(cat = 'all') {
    if (cat === 'all') return this.slots;
    const map = { weapon: 'weapons', tool: 'tools', consumable: 'consumables', material: 'materials', quest: 'relics' };
    const want = map[cat] || cat;
    return this.slots.filter((s) => (ITEM_CATALOG[s.id]?.cat || '') === want);
  }
  splitStack(itemId) {
    const idx = this.slots.findIndex((s) => s.id === this._normId(itemId) && s.qty > 1);
    return idx >= 0 ? this.splitSlot(idx, false) : false;
  }
  moveToStash(itemId, qty = 1) {
    const k = this._normId(itemId);
    if (!this.has(k, qty, false)) return false;
    this.removeItem(k, qty, false);
    this.addItem(k, qty, true);
    return true;
  }
  takeFromStash(itemId, qty = 1) {
    const k = this._normId(itemId);
    if (!this.has(k, qty, true)) return false;
    this.removeItem(k, qty, true);
    this.addItem(k, qty, false);
    return true;
  }
  takeSimilarFromStash() {
    let taken = 0;
    const bagIds = new Set(this.slots.map((s) => s.id));
    for (let i = this.stash.length - 1; i >= 0; i--) {
      if (bagIds.has(this.stash[i].id)) {
        if (this.transferSlot(i, true)) taken++;
      }
    }
    return taken;
  }

  serialize() {
    return {
      slots: this.slots.map((s) => ({ id: s.id, qty: s.qty })),
      stash: this.stash.map((s) => ({ id: s.id, qty: s.qty })),
    };
  }

  deserialize(data) {
    if (!data) return;
    if (Array.isArray(data.slots)) this.slots = data.slots.filter((s) => ITEM_CATALOG[s.id] && s.qty > 0);
    if (Array.isArray(data.stash)) this.stash = data.stash.filter((s) => ITEM_CATALOG[s.id] && s.qty > 0);
  }
}

export const ITEM_DEFS = ITEM_CATALOG;
