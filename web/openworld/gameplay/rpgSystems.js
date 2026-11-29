// ============================================================================
// THE WEIRD WEST — Kenshi World States, Fallout: New Vegas Dialogue/Barter/
// Skill Checks/Quests, and Survivalism Workbench Crafting & Construction.
// ============================================================================

import { ITEM_CATALOG } from './unifiedInventory.js';

export const FACTIONS = [
  { id: 'marshals',  name: 'Dustwater Marshals',       rep: 15,  desc: 'Frontier lawmen holding Dustwater Crossing and the central telegraph roads.' },
  { id: 'miners',    name: 'Silverton Miners Guild',   rep: 10,  desc: 'Northern silver prospectors battling subterranean horrors in Black Hollow & Chaco.' },
  { id: 'syndicate', name: 'Redrock Outlaw Syndicate', rep: -35, desc: 'Black Hand Burt & El Passo desperados controlling Corbucci and Rio Lobo.' },
  { id: 'cult',      name: 'Cult of the Hollow Sun',   rep: -55, desc: 'Occult preachers channeling rifts out of Tempio Del Diablo & Weeping Cross.' },
];

export const CRAFTING_RECIPES = [
  { id: 'craft_lead',      name: 'Cast .45 Lead Rounds (x12)',        in: { iron_ore: 1 },                  out: { ammo_lead: 12 },      desc: 'Smelt raw Iron Ore into 12 brass .45 cartridges.' },
  { id: 'craft_silver',    name: 'Cast .45 Silver Rounds (x8)',       in: { silver_ore: 1 },                out: { ammo_silver: 8 },     desc: 'Pure silver cartridges (+75% vs Occult & Undead).' },
  { id: 'craft_salt',      name: 'Consecrate Salt Loads (x10)',       in: { coal: 1, wild_berries: 1 },     out: { ammo_salt: 10 },      desc: 'Blessed alkali loads that stagger supernatural foes.' },
  { id: 'craft_shells',    name: 'Press 12ga Buckshot Shells (x8)',   in: { iron_ore: 1, coal: 1 },         out: { ammo_shells: 8 },     desc: 'Heavy shells for Winchester & Coachgun.' },
  { id: 'craft_arrows',    name: 'Fletch Hunting Arrows (x10)',       in: { timber: 1 },                    out: { ammo_arrows: 10 },    desc: 'Silent arrows for the Frontier Bow.' },
  { id: 'craft_grenades',  name: 'Pack Frontier Dynamite (x2)',       in: { coal: 2, iron_ore: 1 },         out: { ammo_grenades: 2 },   desc: 'High-explosive charges for grenades & TNT chains.' },
  { id: 'craft_tonic',     name: 'Brew Frontier Salve Tonic',         in: { timber: 1, silver_ore: 1 },     out: { frontier_tonic: 1 },  desc: 'Restores +45 HP & +35 Stamina.' },
  { id: 'craft_roast',     name: 'Cook Campfire Roast Ration',        in: { raw_meat: 1 },                  out: { roast_turkey: 1 },    desc: 'Cook hunted frontier meat (+55 Hunger, +28 HP).' },
  { id: 'craft_berries',   name: 'Mash Survivalism Berry Mash',       in: { wild_berries: 2 },              out: { berry_mash: 1 },      desc: 'Restores +32 Hunger & +18 HP.' },
];

export const BUILD_STRUCTURES = [
  { id: 'campfire',   name: 'Frontier Campfire',    cost: { timber: 2 },              desc: 'Warm light, rest point, cooking fire & safe camp marker.' },
  { id: 'bedroll',    name: 'Frontier Bedroll',     cost: { timber: 2, pelt: 1 },     desc: 'Sleep through night to restore full HP, Stamina & calm Pressure.' },
  { id: 'stash',      name: 'Shared Stash Chest',   cost: { timber: 3, iron_ore: 2 }, desc: 'Build an accessible Blood West shared storage chest anywhere.' },
  { id: 'barricade',  name: 'Timber Barricade',     cost: { timber: 3 },              desc: 'Solid wooden frontier cover blocking outlaw movement & fire.' },
  { id: 'lantern',    name: 'Brass Lantern Post',   cost: { timber: 1, iron_ore: 1 }, desc: 'Permanent glowing frontier post lighting camp at night.' },
];

export const NPC_DIALOGUES = {
  sheriff_vance: {
    name: 'Sheriff Silas Vance',
    role: 'Dustwater Crossing Marshal (Fistful)',
    faction: 'marshals',
    greeting: (rpg) => {
      const ws = rpg.worldStates;
      if (ws.corbucciCleared) {
        return "You actually brought down Black Hand Burt out at Corbucci! Dustwater's streets are safe again—every trader in the county owes you a drink.";
      }
      if (ws.mineCleared) {
        return "Word came down from Black Hollow—you drove those horrors back into the deep rock. Now Black Hand Burt's outlaws at Corbucci and Rio Lobo are our last big headache.";
      }
      return "Easy on that Thunderhawk iron, drifter. Dustwater Crossing is the last peaceful stretch between El Passo and the Redrock Badlands. Black Hollow Silver Mine went dark, and Burt's syndicate is squeezing Fort Rio Lobo.";
    },
    options: [
      {
        id: 'ask_bounty',
        label: 'Tell me about Black Hand Burt and the outlaws. [Quest]',
        effect: (rpg) => {
          rpg.acceptQuest('hunt_burt');
          return "Burt holds Corbucci Stronghold far to the west—built straight out of the Magnificent Five badlands. Take Silver rounds, Dynamite, and your Whip. Bring back his spur for $150 and Marshal protection across the county.";
        },
      },
      {
        id: 'skill_guns',
        label: '[Guns 40] I can drill a silver dollar at fifty paces—spare any Silver rounds?',
        skillCheck: { skill: 'guns', req: 40 },
        effect: (rpg, inv, passed) => {
          if (rpg.flags.vanceSilverGiven) return "Already handed you my last reserve box, deadeye. Check the workbench if you need more.";
          if (passed) {
            rpg.flags.vanceSilverGiven = true;
            inv.addItem('ammo_silver', 12);
            inv.addItem('ammo_salt', 8);
            rpg.adjustRep('marshals', 8);
            return "[Guns Check PASSED] Steady eyes and faster hands—take 12 .45 Silver Rounds and 8 Consecrated Salt loads from the Sheriff's lockbox.";
          }
          return "[Guns Check FAILED (Need 40)] Talk's cheap in Redrock country. Drop a few outlaws or clear a mine drift first, then we'll talk.";
        },
      },
      {
        id: 'claim_rewards',
        label: 'Collect Bounties & Report Frontier Progress',
        effect: (rpg, inv, _, director) => {
          let paid = 0;
          if (rpg.worldStates.mineCleared && !rpg.flags.paidMine) {
            rpg.flags.paidMine = true; paid += 95; rpg.completeQuest('clear_mine');
          }
          if (rpg.worldStates.corbucciCleared && !rpg.flags.paidBurt) {
            rpg.flags.paidBurt = true; paid += 150; rpg.completeQuest('hunt_burt');
          }
          if (rpg.worldStates.tempioSealed && !rpg.flags.paidTempio) {
            rpg.flags.paidTempio = true; paid += 120; rpg.completeQuest('seal_tempio');
          }
          if (paid > 0) {
            director.gold += paid;
            rpg.adjustRep('marshals', 15);
            return `Marshal's Office pays out $${paid} in hard frontier coin! Dustwater Crossing grows stronger under your watch.`;
          }
          return "No unclaimed warrants right now. Clear Black Hollow Mine, liberate Fort Rio Lobo, seal Tempio Del Diablo, or hunt Black Hand Burt at Corbucci.";
        },
      },
      { id: 'open_barter', label: 'Open Frontier Trade & Supplies [Barter]', openBarter: true },
    ],
  },

  saloon_doc: {
    name: 'Roy "Doc" Hollister',
    role: "Roy's Saloon Proprietor (Fistful / El Passo)",
    faction: 'marshals',
    greeting: (rpg) => rpg.worldStates.corbucciCleared
      ? "Piano's playing loud tonight! With Burt gone, stagecoaches from Sunrise and El Passo are rolling straight to my swinging doors."
      : "Pull up a chair by the poker table, stranger. Got cold El Passo Rye, DBP30 Snake Oil, and rumors from Sunrise to Tempio Del Diablo.",
    options: [
      {
        id: 'ask_tempio',
        label: 'What are the townsfolk whispering about Tempio Del Diablo?',
        effect: (rpg) => {
          rpg.acceptQuest('seal_tempio');
          return "Southeast across the desert ridge stands Tempio Del Diablo—an old adobe mission turned occult altar. Cultists and Desert Demons crawl out of its crypts after dusk. Silver rounds and Consecrated Salt put 'em down.";
        },
      },
      {
        id: 'skill_barter',
        label: '[Barter 35] Cut me a wholesale price on supplies—I bring in pelts and ore.',
        skillCheck: { skill: 'barter', req: 35 },
        effect: (rpg, _, passed) => {
          if (passed) {
            rpg.flags.barterDiscount = true;
            return "[Barter Check PASSED] You drive a sharp bargain, drifter. 20% discount across all frontier traders from here to Silverton.";
          }
          return "[Barter Check FAILED (Need 35)] Raise your Barter skill first—gold talks loudest on this frontier.";
        },
      },
      { id: 'open_barter', label: 'Browse Saloon Stock & Sell Loot [Barter]', openBarter: true },
    ],
  },

  bridge_archi: {
    name: 'Broker Archi',
    role: 'Fort Rio Lobo & Bloody River Crossing (Fistful FOD03 + DBP30 MF04)',
    faction: 'syndicate',
    greeting: (rpg) => rpg.worldStates.rioLoboFreed
      ? "The Rio Lobo charter's signed and stamped! Your Marshal patrols have free crossing day and night."
      : "Hold it right there, gunslinger. Nobody crosses Bloody River & Fort Rio Lobo without either paying a $60 crossing charter, talking me down, or clearing out the Syndicate Cannoniers!",
    options: [
      {
        id: 'pay_toll',
        label: 'Pay $60 for the Rio Lobo Bridge Charter (Peaceful Approach)',
        effect: (rpg, inv, _, director) => {
          if (rpg.worldStates.rioLoboFreed) return "Bridge is already open to you, friend.";
          if (director.gold < 60) return "You're short of $60 Frontier Dollars. Come back with coin or test your silver tongue.";
          director.gold -= 60;
          inv.addItem('rio_deed', 1);
          rpg.worldStates.rioLoboFreed = true;
          rpg.completeQuest('rio_bridge');
          rpg.adjustRep('marshals', 10);
          rpg.adjustRep('syndicate', 15);
          return "Deal struck! Archi hands over the Rio Lobo Bridge Charter—trade caravans now flow cleanly between Sunrise Mesa and Dustwater!";
        },
      },
      {
        id: 'skill_occult_barter',
        label: '[Barter 35] Let the Marshals guard this bridge—you get twice the traffic for free.',
        skillCheck: { skill: 'barter', req: 35 },
        effect: (rpg, inv, passed) => {
          if (rpg.worldStates.rioLoboFreed) return "Already signed and sealed!";
          if (passed) {
            inv.addItem('rio_deed', 1);
            rpg.worldStates.rioLoboFreed = true;
            rpg.completeQuest('rio_bridge');
            rpg.adjustRep('marshals', 14);
            return "[Barter Check PASSED] Ha! Can't argue with silver math. Take the Rio Lobo Charter free of charge—bridge is open!";
          }
          return "[Barter Check FAILED (Need 35)] Nice try, slick. Bring $60 or raise your Barter skill.";
        },
      },
      { id: 'open_barter', label: 'Trade River Goods [Barter]', openBarter: true },
    ],
  },

  foreman_buck: {
    name: 'Foreman Buck Harlan',
    role: 'Silverton Miners Guild (Survivalism / Black Hollow)',
    faction: 'miners',
    greeting: (rpg) => rpg.worldStates.mineCleared
      ? "The timber braces are back up in Black Hollow! Silverton's smelting silver again thanks to your grit."
      : "Welcome to Silverton Basin. Grab your Woodsman Axe [8] for the northern pine timber and your Pickaxe [9] for Chaco Canyon silver drifts. Clear the horrors in Black Hollow Mine and we'll arm you right.",
    options: [
      {
        id: 'quest_mine',
        label: 'I will clear Black Hollow Silver Mine. [Quest]',
        effect: (rpg) => {
          rpg.acceptQuest('clear_mine');
          return "Black Hollow's shaft sits south-east of the lumber mill. Watch out for Realm667 Shadows, Ghouls, and the mine boss deep in the vault!";
        },
      },
      {
        id: 'skill_survival',
        label: '[Survival 35] Show me your guild timber & ore stockpile.',
        skillCheck: { skill: 'survival', req: 35 },
        effect: (rpg, inv, passed) => {
          if (rpg.flags.buckGift) return "Already shared our guild cache, prospector.";
          if (passed) {
            rpg.flags.buckGift = true;
            inv.addItem('timber', 4);
            inv.addItem('silver_ore', 3);
            inv.addItem('coal', 3);
            rpg.adjustRep('miners', 12);
            return "[Survival Check PASSED] A real woodsman! Take 4 Timber, 3 Silver Ore, and 3 Coal from the guild crate.";
          }
          return "[Survival Check FAILED (Need 35)] Chop more standing trees and mine ore veins to prove your frontier craft.";
        },
      },
      { id: 'open_barter', label: 'Trade Ore, Timber & Tools [Barter]', openBarter: true },
    ],
  },
};

export const BARTER_STOCK = [
  'ammo_lead', 'ammo_silver', 'ammo_salt', 'ammo_shells', 'ammo_smg',
  'ammo_arrows', 'ammo_grenades', 'ammo_fuel',
  'frontier_tonic', 'snake_oil', 'whiskey', 'roast_turkey', 'carrots',
  'timber', 'iron_ore', 'silver_ore', 'coal',
];

export class RpgWorldSimulation {
  constructor() {
    this.skills = { guns: 42, barter: 38, occult: 32, survival: 36 };
    this.skillPoints = 2;
    this.factions = FACTIONS.map((f) => ({ ...f }));
    this.worldStates = {
      mineCleared: false,
      rioLoboFreed: false,
      corbucciCleared: false,
      tempioSealed: false,
      treesFelled: 0,
      oresMined: 0,
      structuresBuilt: 0,
      wildlifeHunted: 0,
    };
    this.flags = {};
    this.quests = [
      { id: 'clear_mine',   title: 'Reclaim Black Hollow Silver Mine',     status: 'active',    reward: '$95 + Silverton Prosperity',   desc: 'Enter Black Hollow Silver Mine, survive its DynaMap mutations, and defeat the subterranean horror boss.' },
      { id: 'rio_bridge',   title: 'The Rio Lobo Bridge Charter (FOD03/MF04)', status: 'active', reward: 'Free Crossing + Marshal Patrols', desc: 'Visit Fort Rio Lobo on the Rio Rojo River and settle Broker Archi\'s crossing charter via coin, Barter, or force.' },
      { id: 'hunt_burt',    title: 'Hunt Black Hand Burt at Corbucci (MF05)', status: 'available', reward: '$150 + Lawful Frontier State', desc: 'Ride to Corbucci Stronghold in the Western Badlands and bring down DBP30 outlaw leader Black Hand Burt.' },
      { id: 'seal_tempio',  title: 'Seal Tempio Del Diablo (MF02)',        status: 'available', reward: '$120 + Reduced Occult Pressure', desc: 'Cleanse the cursed chapel & subterranean sanctum at Tempio Del Diablo in the South-East.' },
    ];
  }

  getTownStateLabel() {
    let score = 0;
    if (this.worldStates.mineCleared) score++;
    if (this.worldStates.rioLoboFreed) score++;
    if (this.worldStates.corbucciCleared) score++;
    if (this.worldStates.tempioSealed) score++;
    if (score >= 3) return 'Lawful Frontier Boom';
    if (score >= 1) return 'Reclaiming the West';
    return 'Besieged Frontier';
  }

  adjustRep(factionId, delta) {
    const f = this.factions.find((x) => x.id === factionId);
    if (f) f.rep = Math.max(-100, Math.min(100, f.rep + delta));
  }

  acceptQuest(qid) {
    const q = this.quests.find((x) => x.id === qid);
    if (q && q.status === 'available') q.status = 'active';
  }

  completeQuest(qid) {
    const q = this.quests.find((x) => x.id === qid);
    if (q && q.status !== 'completed') {
      q.status = 'completed';
      this.skillPoints += 1;
    }
  }

  upgradeSkill(skillKey) {
    if (this.skillPoints <= 0 || this.skills[skillKey] === undefined) return false;
    this.skills[skillKey] = Math.min(100, this.skills[skillKey] + 5);
    this.skillPoints--;
    return true;
  }

  getPriceMultiplier() {
    let mult = this.flags.barterDiscount ? 0.8 : 1.0;
    const mRep = this.factions.find((f) => f.id === 'marshals')?.rep || 0;
    if (mRep >= 30) mult *= 0.9;
    return mult;
  }

  craftRecipe(recipeId, inv) {
    const rec = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!rec) return { ok: false, msg: 'Unknown recipe' };
    for (const [k, qty] of Object.entries(rec.in)) {
      if (!inv.has(k, qty)) {
        const nm = ITEM_CATALOG[k]?.name || k;
        return { ok: false, msg: `Need ${qty}× ${nm}` };
      }
    }
    for (const [k, qty] of Object.entries(rec.in)) inv.removeItem(k, qty);
    for (const [k, qty] of Object.entries(rec.out)) inv.addItem(k, qty);
    this.skills.survival = Math.min(100, this.skills.survival + 1);
    return { ok: true, msg: `Crafted: ${rec.name}!` };
  }

  serialize() {
    return {
      skills: { ...this.skills },
      skillPoints: this.skillPoints,
      factions: this.factions.map((f) => ({ id: f.id, rep: f.rep })),
      worldStates: { ...this.worldStates },
      flags: { ...this.flags },
      quests: this.quests.map((q) => ({ id: q.id, status: q.status })),
    };
  }

  deserialize(data) {
    if (!data) return;
    if (data.skills) Object.assign(this.skills, data.skills);
    if (typeof data.skillPoints === 'number') this.skillPoints = data.skillPoints;
    if (Array.isArray(data.factions)) {
      for (const df of data.factions) {
        const f = this.factions.find((x) => x.id === df.id);
        if (f) f.rep = df.rep;
      }
    }
    if (data.worldStates) Object.assign(this.worldStates, data.worldStates);
    if (data.flags) this.flags = { ...data.flags };
    if (Array.isArray(data.quests)) {
      for (const dq of data.quests) {
        const q = this.quests.find((x) => x.id === dq.id);
        if (q) q.status = dq.status;
      }
    }
  }
}
