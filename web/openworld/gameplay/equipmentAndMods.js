// ============================================================================
// THE WEIRD WEST — DoomRL Arsenal-Inspired Equipment, Boots, Set Bonuses &
// Consumable Modpack / Weapon Assembly System (STRICTLY ZERO PLAYER CLASSES!)
//
// Grounded in our forensic audit of DoomRL Arsenal v1.1.5 (`credits.txt` =
// NOT FOR FREE USE -> clean-room mechanics adaptation ONLY, zero DRLA binary
// assets copied; ALL player classes, class passives & class starts EXCLUDED!).
// ============================================================================

export const RARITY_IDENTITY = Object.freeze({
  standard: { id: 'standard', label: 'Standard', color: '#dcdcdc', maxMods: 4, desc: 'Reliable frontier iron with full 4-slot modpack flexibility.' },
  exotic:   { id: 'exotic',   label: 'Exotic',   color: '#6ce8ff', maxMods: 3, desc: 'Specialized mechanism trading raw slot count for distinct behavior.' },
  superior: { id: 'superior', label: 'Superior', color: '#7dff7a', maxMods: 2, desc: 'Masterwork gunsmith piece with tuned ergonomics and handling.' },
  unique:   { id: 'unique',   label: 'Unique',   color: '#ffb938', maxMods: 1, desc: 'Named frontier legend carrying a signature gameplay rule.' },
  demonic:  { id: 'demonic',  label: 'Demonic',  color: '#ff4f5a', maxMods: 2, desc: 'Occult-forged power carrying a blood/pressure tradeoff.' },
  relic:    { id: 'relic',    label: 'Relic',    color: '#d678ff', maxMods: 1, desc: 'Ancient Weird West artifact altering core combat capabilities.' },
});

export const ARMOR_CATALOG = Object.freeze({
  none: {
    id: 'none', name: 'Drifter Canvas Coat', rarity: 'standard', role: 'balanced', setId: 'drifter',
    maxDurability: 60, moveMult: 1.04,
    resist: { ballistic: 0.08, melee: 0.08, fire: 0.05, occult: 0.05, explosion: 0.0 },
    tradeoff: 'Light & fast (+4% speed), minimal heavy-fire protection.',
    activeAbility: null,
  },
  marshal_cuirass: {
    id: 'marshal_cuirass', name: 'Marshal Ironclad Cuirass', rarity: 'exotic', role: 'defensive', setId: 'marshal', iconSpr: 'drla_armor_blue',
    maxDurability: 140, moveMult: 0.92,
    resist: { ballistic: 0.38, melee: 0.25, fire: 0.15, occult: 0.10, explosion: 0.28 },
    tradeoff: 'Heavy forged steel plate (-8% sprint speed, absorbs 38% gunfire!).',
    activeAbility: { id: 'brace', name: 'Iron Brace', cooldown: 18, duration: 4.5, dmgReduction: 0.45, desc: 'Halves incoming gunfire & prevents knockback for 4.5s.' },
  },
  brimstone_duster: {
    id: 'brimstone_duster', name: 'Brimstone Ward Duster', rarity: 'unique', role: 'defensive', setId: 'inquisitor',
    maxDurability: 110, moveMult: 1.00,
    resist: { ballistic: 0.16, melee: 0.14, fire: 0.52, occult: 0.45, explosion: 0.22 },
    tradeoff: 'Charred wards dampen occult & hellfire (-45%), thin vs steel shot.',
    activeAbility: { id: 'ward_purge', name: 'Ward Purge', cooldown: 20, duration: 5.0, purgePressure: 25, desc: 'Purges 25 Supernatural Pressure & reflects 30% occult damage.' },
  },
  prospector_rig: {
    id: 'prospector_rig', name: 'Silverton Prospector Rig', rarity: 'superior', role: 'defensive', setId: 'prospector', iconSpr: 'drla_armor_green',
    maxDurability: 125, moveMult: 0.96,
    resist: { ballistic: 0.22, melee: 0.34, fire: 0.28, occult: 0.18, explosion: 0.38 },
    tradeoff: 'Reinforced blast apron (-38% TNT & trap damage, +25% ore yield).',
    harvestBonus: 1.25,
    activeAbility: { id: 'flare_shield', name: 'Lantern Surge', cooldown: 16, duration: 6.0, desc: 'Illuminates dark shafts & grants +25% melee stagger resistance.' },
  },
  blood_shroud: {
    id: 'blood_shroud', name: 'Hollow Sun Blood Shroud', rarity: 'demonic', role: 'offensive', setId: 'inquisitor',
    maxDurability: 95, moveMult: 1.06, dmgMult: 1.12,
    resist: { ballistic: 0.14, melee: 0.18, fire: 0.35, occult: 0.55, explosion: 0.10 },
    tradeoff: 'Fast (+6% speed), +12% weapon damage & heals +6 HP on kill.',
    healOnKill: 6,
    activeAbility: { id: 'crimson_step', name: 'Crimson Dash', cooldown: 14, duration: 3.5, desc: 'Momentary phase momentum (+25% move speed & rapid stamina regen).' },
  },
  ashes_scavenger_mail: {
    id: 'ashes_scavenger_mail', name: 'Ashes Wasteland Leather Mail', rarity: 'superior', role: 'balanced', setId: 'drifter', iconSpr: 'ashes_armor',
    maxDurability: 118, moveMult: 1.02,
    resist: { ballistic: 0.24, melee: 0.28, fire: 0.22, occult: 0.15, explosion: 0.20 },
    tradeoff: 'Scavenged road armor from Ashes 2063 — balanced protection with zero speed penalty.',
    activeAbility: { id: 'scav_patch', name: 'Field Patch', cooldown: 20, duration: 4.0, desc: 'Reinforces plates & resists bleeding trauma for 4s.' },
  },
  hd_tactical_cuirass: {
    id: 'hd_tactical_cuirass', name: 'HD Tactical Iron Vest', rarity: 'exotic', role: 'defensive', setId: 'marshal', iconSpr: 'hd_tactical_vest',
    maxDurability: 155, moveMult: 0.94,
    resist: { ballistic: 0.44, melee: 0.22, fire: 0.14, occult: 0.12, explosion: 0.32 },
    tradeoff: 'Hideous Destructor ballistic plate vest — stops heavy gunfire & reduces bleeding chance.',
    activeAbility: { id: 'brace', name: 'Ballistic Stance', cooldown: 18, duration: 4.5, dmgReduction: 0.45, desc: 'Absorbs heavy gunfire impacts for 4.5s.' },
  },
  // ---- DOOM INFINITE & DOOMRL ARSENAL OFFENSIVE / DEFENSIVE CROSSOVER ARMORS ----
  di_retaliation_plate: {
    id: 'di_retaliation_plate', name: 'DOOM Infinite Retaliation Plate', rarity: 'unique', role: 'offensive', setId: 'marshal', iconSpr: 'drla_armor_blue',
    maxDurability: 150, moveMult: 0.96, dmgMult: 1.15, retaliateDmg: 28,
    resist: { ballistic: 0.32, melee: 0.36, fire: 0.25, occult: 0.20, explosion: 0.24 },
    tradeoff: 'OFFENSIVE: Taking a hit unleashes a retaliatory shockwave (28 dmg + stagger) & +15% weapon power!',
    activeAbility: { id: 'retaliation_nova', name: 'Thorns Nova', cooldown: 16, duration: 5.0, desc: 'Doubles retaliatory shockwave blast & boosts firepower for 5s.' },
  },
  drla_power_cuirass: {
    id: 'drla_power_cuirass', name: 'DRLA Commando Power Armor', rarity: 'exotic', role: 'offensive', setId: 'drifter', iconSpr: 'drla_armor_green',
    maxDurability: 135, moveMult: 1.00, dmgMult: 1.22, rateMult: 0.92,
    resist: { ballistic: 0.26, melee: 0.28, fire: 0.38, occult: 0.16, explosion: 0.30 },
    tradeoff: 'OFFENSIVE: Servo-assisted DRLA rig — +22% firearm & whip damage, +8% fire cadence, -38% fire.',
    activeAbility: { id: 'overdrive', name: 'Overdrive Surge', cooldown: 18, duration: 6.5, desc: '+30% weapon fire rate & +20% damage for 6.5s.' },
  },
  di_flesh_carapace: {
    id: 'di_flesh_carapace', name: 'DOOM Infinite Flesh Carapace', rarity: 'demonic', role: 'offensive', setId: 'inquisitor', iconSpr: 'ashes_armor',
    maxDurability: 120, moveMult: 1.05, meleeBonus: 1.28, healOnKill: 4, armorOnKill: 8,
    resist: { ballistic: 0.18, melee: 0.34, fire: 0.28, occult: 0.42, explosion: 0.14 },
    tradeoff: 'OFFENSIVE: Living gore-weave regrows +8 Armor & +4 HP every kill; +28% Tekaiti Whip damage!',
    activeAbility: { id: 'blood_frenzy', name: 'Blood Carapace', cooldown: 16, duration: 5.0, desc: 'Doubles kill-regen and grants fierce melee lifesteal for 5s.' },
  },
  di_survival_aegis: {
    id: 'di_survival_aegis', name: 'DOOM Infinite Survival Aegis', rarity: 'relic', role: 'defensive', setId: 'prospector', iconSpr: 'hd_tactical_vest',
    maxDurability: 175, moveMult: 0.95, cheatDeath: true,
    resist: { ballistic: 0.36, melee: 0.36, fire: 0.36, occult: 0.36, explosion: 0.42 },
    tradeoff: 'DEFENSIVE: Fatal-Hit Save (survive a lethal blow once per 45s at 28 HP + shockwave clear!).',
    activeAbility: { id: 'aegis_dome', name: 'Aegis Ward', cooldown: 22, duration: 5.0, dmgReduction: 0.55, desc: 'Heavy damage dampening across all elements for 5s.' },
  },
});

export const BOOTS_CATALOG = Object.freeze({
  worn_boots: {
    id: 'worn_boots', name: 'Worn Frontier Boots', rarity: 'standard', setId: 'drifter',
    moveMult: 1.00, slideBonus: 1.0, hazardResist: 0.0, meleeBonus: 1.0,
    tradeoff: 'Balanced trail boots with no special hazards immunity.',
  },
  dustwalker_spurs: {
    id: 'dustwalker_spurs', name: 'Dustwalker Silver Spurs', rarity: 'exotic', setId: 'drifter',
    moveMult: 1.12, slideBonus: 1.28, hazardResist: 0.15, meleeBonus: 1.05,
    tradeoff: '+12% move speed & +28% ULTRAKILL slide momentum; light floor protection.',
  },
  ironshod_greaves: {
    id: 'ironshod_greaves', name: 'Ironshod Miner Greaves', rarity: 'superior', setId: 'prospector', iconSpr: 'drla_boots_steel',
    moveMult: 0.95, slideBonus: 0.90, hazardResist: 0.85, meleeBonus: 1.25,
    tradeoff: 'Blocks 85% floor trap/spike/hazard damage & +25% melee knockback (-5% speed).',
  },
  marshal_spurs: {
    id: 'marshal_spurs', name: 'Marshal Steel-Toe Boots', rarity: 'exotic', setId: 'marshal', iconSpr: 'drla_boots_tactical',
    moveMult: 1.02, slideBonus: 1.10, hazardResist: 0.45, meleeBonus: 1.20,
    tradeoff: 'Steadies firearm recoil (-15% spread) & resists hex traps.',
    spreadMult: 0.85,
  },
  brimstone_treads: {
    id: 'brimstone_treads', name: 'Brimstone Ward Treads', rarity: 'unique', setId: 'inquisitor',
    moveMult: 1.06, slideBonus: 1.15, hazardResist: 0.95, meleeBonus: 1.10,
    tradeoff: 'Immune to fire/hellfloor hazards & leaves scorching slide wake.',
  },
});

export const SET_BONUSES = Object.freeze({
  drifter:    { id: 'drifter',    name: 'Drifter Trail Set',      desc: '+15% Revolver reload speed & +10% whip parry heal.' },
  marshal:    { id: 'marshal',    name: 'Marshal Ironclad Set',   desc: '+12% ballistic resistance & -25% armor active cooldown.' },
  prospector: { id: 'prospector', name: 'Silverton Miner Set',    desc: 'Double ore/stone crafting efficiency & 100% trap immunity.' },
  inquisitor: { id: 'inquisitor', name: 'Hollow Sun Ward Set',    desc: '+30% damage vs Occult/Undead & -30% Supernatural Pressure gain.' },
});

// DRLA-Inspired Consumable Modpack Effects (Applied at Frontier Workbench!)
export const MODPACK_DEFS = Object.freeze({
  mod_power:   { code: 'P', name: 'Power Modpack',         dmgMult: 1.18, spreadMult: 1.08, armorResistAdd: 0.08, desc: '+18% firepower (slightly wider kick) or +8% armor plating.' },
  mod_bulk:    { code: 'B', name: 'Bulk Modpack',          magAdd: 2,     pelletsAdd: 1,    armorDurAdd: 30,      desc: '+2 mag / +1 pellet or +30 max armor durability.' },
  mod_agility: { code: 'A', name: 'Agility Modpack',       spreadMult: 0.80, rateMult: 0.90, armorMoveAdd: 0.06,  desc: '-20% spread & +10% fire cadence or +6% move speed.' },
  mod_tech:    { code: 'T', name: 'Technical Modpack',     critMult: 1.25, rateMult: 0.94,  abilityCdMult: 0.82,  desc: '+25% crit/counter multiplier or -18% armor ability cooldown.' },
  mod_silver:  { code: 'S', name: 'Occult Silver Modpack', occultMult: 1.38,                armorOccultAdd: 0.15, desc: '+38% anti-occult damage & unlocks Weird West Silver Assemblies!' },
});

// Authentic DRLA-Style Weapon Assemblies (Exact Modpack Combination -> Distinct Weapon Transformation!)
export const WEAPON_ASSEMBLIES = Object.freeze([
  {
    id: 'exorcist_peacemaker', weaponId: 'revolver', recipe: ['P', 'S'],
    name: 'Exorcist Peacemaker', rarity: 'unique',
    mods: { dmgMult: 1.28, occultMult: 1.65, spreadMult: 0.85 },
    desc: 'Consecrated Thunderhawk assembly: silver-etched barrel obliterates Undead, Wraiths & Cultists.',
  },
  {
    id: 'high_noon_fan', weaponId: 'revolver', recipe: ['A', 'T'],
    name: 'Fan-Hammer Deadeye', rarity: 'exotic',
    mods: { rateMult: 0.72, spreadMult: 0.82, critMult: 1.35 },
    desc: 'Hair-trigger revolver assembly built for blistering follow-up shots after a Whip Parry!',
  },
  {
    id: 'deadeye_repeater', weaponId: 'winchester', recipe: ['A', 'T'],
    name: 'Long-Trail Repeater', rarity: 'superior',
    mods: { dmgMult: 1.25, spreadMult: 0.62, rateMult: 0.88 },
    desc: 'Tightened choke & smooth lever assembly turning buckshot into surgical mid-range slugs.',
  },
  {
    id: 'elephant_cannon', weaponId: 'coachgun', recipe: ['P', 'B'],
    name: 'Brimstone Elephant Gun', rarity: 'unique',
    mods: { dmgMult: 1.38, pelletsAdd: 3, spreadMult: 1.10 },
    desc: 'Overbored double-barrel assembly delivering devastating boss-staggering walls of lead.',
  },
  {
    id: 'cyclone_banditos', weaponId: 'smgs', recipe: ['A', 'B'],
    name: 'Cyclone Twin Banditos', rarity: 'exotic',
    mods: { rateMult: 0.80, magAdd: 12, spreadMult: 0.88 },
    desc: 'Extended drum & balanced-bolt dual SMGs maintaining tight suppression fire.',
  },
  {
    id: 'moonlight_longbow', weaponId: 'bow', recipe: ['T', 'S'],
    name: 'Silver-String Longbow', rarity: 'unique',
    mods: { dmgMult: 1.30, occultMult: 1.60, critMult: 1.40 },
    desc: 'Silent consecrated bow piercing occult armor & doubling sneak/counter strikes.',
  },
  // Authentic DOOMRL Arsenal 1.1.5 (`assemblyinfo.txt`) Basic Assemblies!
  {
    id: 'drla_elephant_gun', weaponId: 'winchester', recipe: ['P', 'P'],
    name: 'Elephant Gun (DRLA [PP])', rarity: 'unique',
    mods: { dmgMult: 1.48, pelletsAdd: 2, spreadMult: 0.78 },
    desc: 'DOOMRL Arsenal [PP] assembly: massive stopping-power big-game frontier shotgun.',
  },
  {
    id: 'drla_shredder_coachgun', weaponId: 'coachgun', recipe: ['P', 'T'],
    name: 'Shredder Shotgun (DRLA [PT])', rarity: 'exotic',
    mods: { dmgMult: 1.32, rateMult: 0.84, critMult: 1.30 },
    desc: 'DOOMRL Arsenal [PT] assembly: flechette-loaded twin barrels shred armored foes.',
  },
  {
    id: 'drla_silenced_revolver', weaponId: 'revolver', recipe: ['T', 'T'],
    name: 'Silenced Revolver (DRLA [TT])', rarity: 'superior',
    mods: { spreadMult: 0.65, critMult: 1.45, dmgMult: 1.15 },
    desc: 'DOOMRL Arsenal [TT] assembly: whisper-quiet muffled cylinder preserving Blood West stealth!',
  },
]);

export class EquipmentAndModManager {
  constructor() {
    // Player begins with basic Canvas Coat & Worn Boots — ZERO player classes!
    this.ownedArmors = ['none'];
    this.ownedBoots = ['worn_boots'];
    this.equippedArmorId = 'none';
    this.equippedBootsId = 'worn_boots';
    this.armorDurability = ARMOR_CATALOG.none.maxDurability;
    this.armorMods = []; // array of mod codes ['P','B',...]

    // Active Armor Cooldown Ability state
    this.abilityCd = 0;
    this.abilityActiveTimer = 0;
    this.abilityActiveId = null;

    // Per-weapon applied Modpack history & Assemblies
    // weaponMods[weaponId] = { codes: ['P', ...], assemblyId: null }
    this.weaponMods = {};
  }

  unlockArmor(armorId) {
    if (!ARMOR_CATALOG[armorId]) return false;
    if (!this.ownedArmors.includes(armorId)) {
      this.ownedArmors.push(armorId);
      return true;
    }
    return false;
  }

  unlockBoots(bootsId) {
    if (!BOOTS_CATALOG[bootsId]) return false;
    if (!this.ownedBoots.includes(bootsId)) {
      this.ownedBoots.push(bootsId);
      return true;
    }
    return false;
  }

  equipArmor(armorId) {
    if (!ARMOR_CATALOG[armorId] || !this.ownedArmors.includes(armorId)) return false;
    this.equippedArmorId = armorId;
    this.armorDurability = ARMOR_CATALOG[armorId].maxDurability;
    this.abilityActiveTimer = 0;
    this.abilityActiveId = null;
    return true;
  }

  equipBoots(bootsId) {
    if (!BOOTS_CATALOG[bootsId] || !this.ownedBoots.includes(bootsId)) return false;
    this.equippedBootsId = bootsId;
    return true;
  }

  getArmor() { return ARMOR_CATALOG[this.equippedArmorId] || ARMOR_CATALOG.none; }
  getBoots() { return BOOTS_CATALOG[this.equippedBootsId] || BOOTS_CATALOG.worn_boots; }

  getActiveSetBonus() {
    const a = this.getArmor(), b = this.getBoots();
    if (a.setId && b.setId && a.setId === b.setId) return SET_BONUSES[a.setId] || null;
    return null;
  }

  getMoveSpeedMultiplier() {
    const a = this.getArmor(), b = this.getBoots();
    let mult = (a.moveMult || 1.0) * (b.moveMult || 1.0);
    for (const c of this.armorMods) if (c === 'A') mult += 0.06;
    if (this.abilityActiveId === 'crimson_step' && this.abilityActiveTimer > 0) mult *= 1.25;
    return mult;
  }

  getDamageReduction(damageKind = 'gunfire') {
    const a = this.getArmor(), b = this.getBoots();
    const key = damageKind === 'gunfire' ? 'ballistic'
      : damageKind === 'explosion' ? 'explosion'
      : damageKind === 'occult' ? 'occult'
      : damageKind === 'fire' ? 'fire' : 'melee';
    let resist = (this.armorDurability > 0 ? (a.resist?.[key] || 0) : 0);
    for (const c of this.armorMods) {
      if (c === 'P') resist += 0.08;
      if (c === 'S' && (key === 'occult' || key === 'fire')) resist += 0.15;
    }
    const set = this.getActiveSetBonus();
    if (set?.id === 'marshal' && key === 'ballistic') resist += 0.12;
    if ((this.abilityActiveId === 'brace' || this.abilityActiveId === 'aegis_dome') && this.abilityActiveTimer > 0) {
      resist += this.abilityActiveId === 'aegis_dome' ? 0.45 : 0.35;
    }
    if (damageKind === 'hazard') resist = Math.max(resist, b.hazardResist || 0);
    return Math.min(0.82, Math.max(0, resist));
  }

  absorbArmorDamage(rawDmg, damageKind = 'gunfire') {
    const red = this.getDamageReduction(damageKind);
    const absorbed = Math.round(rawDmg * red);
    if (absorbed > 0 && this.armorDurability > 0) {
      this.armorDurability = Math.max(0, this.armorDurability - Math.max(1, Math.round(absorbed * 0.65)));
    }
    return Math.max(1, Math.round(rawDmg - absorbed));
  }

  // DOOM Infinite Survival Aegis fatal-hit cheat-death save + Flesh Carapace kill-regen!
  trySurvivalSave() {
    const a = this.getArmor();
    if (!a.cheatDeath || (this.survivalSaveCd || 0) > 0) return false;
    this.survivalSaveCd = 45.0;
    this.armorDurability = Math.max(25, Math.round(a.maxDurability * 0.45));
    return true;
  }

  onEnemyKilled() {
    const a = this.getArmor();
    if (a.armorOnKill && this.armorDurability < a.maxDurability) {
      const mult = (this.abilityActiveId === 'blood_frenzy' && this.abilityActiveTimer > 0) ? 2 : 1;
      this.armorDurability = Math.min(a.maxDurability, this.armorDurability + a.armorOnKill * mult);
    }
  }

  getRetaliationDamage() {
    const a = this.getArmor();
    if (!a.retaliateDmg || this.armorDurability <= 0) return 0;
    const mult = (this.abilityActiveId === 'retaliation_nova' && this.abilityActiveTimer > 0) ? 2.0 : 1.0;
    return Math.round(a.retaliateDmg * mult);
  }

  triggerArmorAbility(director, audio) {
    const a = this.getArmor();
    const ab = a.activeAbility;
    if (!ab) return { ok: false, msg: `${a.name} has no active ability.` };
    if (this.abilityCd > 0) return { ok: false, msg: `${ab.name} recharging (${Math.ceil(this.abilityCd)}s)` };
    const set = this.getActiveSetBonus();
    let cd = ab.cooldown;
    if (set?.id === 'marshal') cd *= 0.75;
    for (const c of this.armorMods) if (c === 'T') cd *= 0.82;
    this.abilityCd = cd;
    this.abilityActiveTimer = ab.duration || 4.0;
    this.abilityActiveId = ab.id;
    if (ab.purgePressure && director) {
      director.pressure = Math.max(0, director.pressure - ab.purgePressure);
    }
    audio?.playEvent('ui.powerup');
    return { ok: true, msg: `Activated ${ab.name}! (${ab.desc})` };
  }

  update(dt) {
    this.abilityCd = Math.max(0, this.abilityCd - dt);
    this.survivalSaveCd = Math.max(0, (this.survivalSaveCd || 0) - dt);
    if (this.abilityActiveTimer > 0) {
      this.abilityActiveTimer = Math.max(0, this.abilityActiveTimer - dt);
      if (this.abilityActiveTimer <= 0) this.abilityActiveId = null;
    }
  }

  // Apply Consumable Modpack to a Firearm at the Frontier Workbench (checks Assembly recipes!)
  applyModpackToWeapon(weaponId, modItemId, inv) {
    const modDef = MODPACK_DEFS[modItemId];
    if (!modDef) return { ok: false, msg: 'Unknown modpack.' };
    if (!inv || !inv.has(modItemId, 1)) return { ok: false, msg: `You need a ${modDef.name} in your pack.` };

    if (!this.weaponMods[weaponId]) this.weaponMods[weaponId] = { codes: [], assemblyId: null };
    const entry = this.weaponMods[weaponId];
    const maxMods = entry.assemblyId ? 3 : 4;
    if (entry.codes.length >= maxMods) return { ok: false, msg: `${weaponId} has reached its maximum ${maxMods} modpacks.` };

    inv.removeItem(modItemId, 1);
    entry.codes.push(modDef.code);

    // Check if installed modpack sequence completes a DRLA-Style Weapon Assembly!
    let assembled = null;
    if (!entry.assemblyId) {
      for (const asm of WEAPON_ASSEMBLIES) {
        if (asm.weaponId !== weaponId) continue;
        const pool = [...entry.codes];
        let matched = true;
        for (const reqCode of asm.recipe) {
          const i = pool.indexOf(reqCode);
          if (i < 0) { matched = false; break; }
          pool.splice(i, 1);
        }
        if (matched) {
          entry.assemblyId = asm.id;
          assembled = asm;
          break;
        }
      }
    }
    if (assembled) {
      return { ok: true, assembled, msg: `WEAPON ASSEMBLY FORGED: ${assembled.name} (${assembled.rarity.toUpperCase()})!` };
    }
    return { ok: true, assembled: null, msg: `Installed ${modDef.name} [${modDef.code}] on ${weaponId} (${entry.codes.join('')})` };
  }

  getWeaponModifiers(weaponId) {
    const entry = this.weaponMods[weaponId];
    const out = { dmgMult: 1.0, occultMult: 1.0, spreadMult: 1.0, rateMult: 1.0, critMult: 1.0, magAdd: 0, pelletsAdd: 0, assemblyName: null, codes: [] };
    if (entry) {
      out.codes = [...entry.codes];
      for (const code of entry.codes) {
        const m = Object.values(MODPACK_DEFS).find((d) => d.code === code);
        if (!m) continue;
        if (m.dmgMult) out.dmgMult *= m.dmgMult;
        if (m.occultMult) out.occultMult *= m.occultMult;
        if (m.spreadMult) out.spreadMult *= m.spreadMult;
        if (m.rateMult) out.rateMult *= m.rateMult;
        if (m.critMult) out.critMult *= m.critMult;
        if (m.magAdd) out.magAdd += m.magAdd;
        if (m.pelletsAdd) out.pelletsAdd += m.pelletsAdd;
      }
      if (entry.assemblyId) {
        const asm = WEAPON_ASSEMBLIES.find((a) => a.id === entry.assemblyId);
        if (asm) {
          out.assemblyName = asm.name;
          if (asm.mods.dmgMult) out.dmgMult *= asm.mods.dmgMult;
          if (asm.mods.occultMult) out.occultMult *= asm.mods.occultMult;
          if (asm.mods.spreadMult) out.spreadMult *= asm.mods.spreadMult;
          if (asm.mods.rateMult) out.rateMult *= asm.mods.rateMult;
          if (asm.mods.critMult) out.critMult *= asm.mods.critMult;
          if (asm.mods.magAdd) out.magAdd += asm.mods.magAdd;
          if (asm.mods.pelletsAdd) out.pelletsAdd += asm.mods.pelletsAdd;
        }
      }
    }
    const set = this.getActiveSetBonus();
    if (set?.id === 'inquisitor') out.occultMult *= 1.30;
    const armor = this.getArmor();
    if (this.armorDurability > 0) {
      if (armor.dmgMult) out.dmgMult *= armor.dmgMult;
      if (armor.rateMult) out.rateMult *= armor.rateMult;
    }
    if (this.abilityActiveId === 'overdrive' && this.abilityActiveTimer > 0) {
      out.dmgMult *= 1.20;
      out.rateMult *= 0.72;
    } else if (this.abilityActiveId === 'retaliation_nova' && this.abilityActiveTimer > 0) {
      out.dmgMult *= 1.18;
    }
    const boots = this.getBoots();
    if (boots.spreadMult) out.spreadMult *= boots.spreadMult;
    return out;
  }

  serialize() {
    return {
      ownedArmors: [...this.ownedArmors],
      ownedBoots: [...this.ownedBoots],
      equippedArmorId: this.equippedArmorId,
      equippedBootsId: this.equippedBootsId,
      armorDurability: this.armorDurability,
      armorMods: [...this.armorMods],
      weaponMods: JSON.parse(JSON.stringify(this.weaponMods)),
    };
  }

  deserialize(d) {
    if (!d) return;
    if (Array.isArray(d.ownedArmors)) this.ownedArmors = d.ownedArmors.filter((k) => ARMOR_CATALOG[k]);
    if (Array.isArray(d.ownedBoots)) this.ownedBoots = d.ownedBoots.filter((k) => BOOTS_CATALOG[k]);
    if (d.equippedArmorId && ARMOR_CATALOG[d.equippedArmorId]) this.equippedArmorId = d.equippedArmorId;
    if (d.equippedBootsId && BOOTS_CATALOG[d.equippedBootsId]) this.equippedBootsId = d.equippedBootsId;
    if (typeof d.armorDurability === 'number') this.armorDurability = d.armorDurability;
    if (Array.isArray(d.armorMods)) this.armorMods = [...d.armorMods];
    if (d.weaponMods && typeof d.weaponMods === 'object') this.weaponMods = d.weaponMods;
  }
}
