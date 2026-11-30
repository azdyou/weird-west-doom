// ============================================================================
// THE WEIRD WEST — Linked Multi-Node Branching NPC Conversations
// (GZDoom p_conversation.cpp + Fallout: New Vegas Skill/Rep/Quest Checks),
// Kenshi World States, Barter Economy & Full Survivalism 3D Construction!
// ============================================================================

import { ITEM_CATALOG } from './unifiedInventory.js';

export const FACTIONS = [
  { id: 'marshals',  name: 'Dustwater Marshals',       rep: 15,  desc: 'Frontier lawmen holding Dustwater Crossing and the central telegraph roads.' },
  { id: 'miners',    name: 'Silverton Miners Guild',   rep: 10,  desc: 'Northern silver prospectors battling subterranean horrors in Black Hollow & Chaco.' },
  { id: 'syndicate', name: 'Redrock Outlaw Syndicate', rep: -35, desc: 'Black Hand Burt & El Passo desperados controlling Corbucci and Rio Lobo.' },
  { id: 'cult',      name: 'Cult of the Hollow Sun',   rep: -55, desc: 'Occult preachers channeling rifts out of Tempio Del Diablo & Weeping Cross.' },
];

export const CRAFTING_RECIPES = [
  // --- SURVIVALISM FURNACE SMELTING (furnace.acs — requires fueled Furnace!) ---
  { id: 'smelt_iron',      station: 'furnace',   name: 'Smelt Iron Ingot (x2)',             in: { iron_ore: 2, coal: 1 },         out: { iron_ingot: 2 },      desc: 'Smelt raw Iron Ore in a fueled Furnace into forged Iron Ingots.' },
  { id: 'smelt_silver',    station: 'furnace',   name: 'Purify Silver Ingot (x2)',          in: { silver_ore: 2, coal: 1 },       out: { silver_ingot: 2 },    desc: 'Refine pure Silver Ore in a fueled Furnace for anti-occult forging.' },
  { id: 'craft_lead',      station: 'furnace',   name: 'Cast .45 Lead Rounds (x12)',        in: { iron_ore: 1 },                  out: { ammo_lead: 12 },      desc: 'Cast raw Iron Ore into 12 brass .45 cartridges.' },
  { id: 'craft_silver',    station: 'furnace',   name: 'Cast .45 Silver Rounds (x8)',       in: { silver_ore: 1 },                out: { ammo_silver: 8 },     desc: 'Pure silver cartridges (+75% vs Occult & Undead).' },
  { id: 'craft_shells',    station: 'furnace',   name: 'Press 12ga Buckshot Shells (x8)',   in: { iron_ore: 1, coal: 1 },         out: { ammo_shells: 8 },     desc: 'Heavy brass shells for Winchester & Coachgun.' },
  // --- SURVIVALISM WORKBENCH CRAFTING (crafting.acs — weapons, ammo & DRLA modpacks!) ---
  { id: 'craft_bow',       station: 'workbench', name: 'Craft Frontier Hunting Bow',        in: { timber: 4, pelt: 2 },           out: { wep_bow: 1, ammo_arrows: 12 }, desc: 'Hand-carved silent hardwood hunting bow + 12 fletched arrows.' },
  { id: 'craft_boomerang', station: 'workbench', name: 'Craft Returning Boomerang',         in: { timber: 3, iron_ingot: 1 },     out: { wep_boomerang: 1 },   desc: 'Weighted frontier boomerang that slices foes & sweeps loot.' },
  { id: 'craft_grenade_wep', station: 'workbench', name: 'Assemble Frontier Grenade Pouch', in: { iron_ingot: 2, coal: 3 },       out: { wep_grenade: 1, ammo_grenades: 4 }, desc: 'Unlocks Frontier Grenades + 4 blackpowder charges.' },
  { id: 'craft_smg_ammo',  station: 'workbench', name: 'Press Bandito SMG Clips (x24)',     in: { iron_ingot: 1, coal: 1 },       out: { ammo_smg: 24 },       desc: 'Rapid-fire brass cartridges for Dual Bandito SMGs.' },
  { id: 'craft_salt',      station: 'workbench', name: 'Consecrate Salt Loads (x10)',       in: { coal: 1, wild_berries: 1 },     out: { ammo_salt: 10 },      desc: 'Blessed alkali loads that stagger supernatural foes.' },
  { id: 'craft_grenades',  station: 'workbench', name: 'Pack Frontier Dynamite (x2)',       in: { coal: 2, iron_ore: 1 },         out: { ammo_grenades: 2 },   desc: 'High-explosive charges for grenades & TNT chains.' },
  { id: 'craft_mod_power', station: 'workbench', name: 'Forge Power Modpack [P]',           in: { iron_ingot: 2, coal: 2 },       out: { mod_power: 1 },       desc: 'Consumable DRLA-inspired Modpack: +18% firepower or heavy armor plating.' },
  { id: 'craft_mod_silver',station: 'workbench', name: 'Forge Occult Silver Modpack [S]',   in: { silver_ingot: 2, coal: 1 },     out: { mod_silver: 1 },      desc: 'Consecrated Weird West Modpack: +35% anti-occult damage & Assemblies.' },
  // --- SURVIVALISM CAMPFIRE & HAND CRAFTING (basiccrafting.acs + DECORATE.FIRE!) ---
  { id: 'craft_roast',     station: 'campfire',  name: 'Cook Campfire Roast Ration',        in: { raw_meat: 1 },                  out: { roast_turkey: 1 },    desc: 'Cook hunted frontier meat (+55 Hunger, +28 HP).' },
  { id: 'craft_tonic',     station: 'campfire',  name: 'Brew Frontier Salve Tonic',         in: { timber: 1, silver_ore: 1 },     out: { frontier_tonic: 1 },  desc: 'Restores +45 HP & +35 Stamina.' },
  { id: 'craft_arrows',    station: 'hand',      name: 'Fletch Hunting Arrows (x10)',       in: { timber: 1 },                    out: { ammo_arrows: 10 },    desc: 'Silent arrows for the Frontier Bow (hand-craftable anywhere).' },
  { id: 'craft_berries',   station: 'hand',      name: 'Mash Survivalism Berry Mash',       in: { wild_berries: 2 },              out: { berry_mash: 1 },      desc: 'Restores +32 Hunger & +18 HP (hand-craftable anywhere).' },
];

// Full Survivalism 3D Ghost Blueprint Construction Catalog
// Grounded in asantoni/survivalism DECORATE.{BOXPLACER,CBOX,CDOOR,FURNACE,CRAFTING,FIRE}!
// Every structure has real placement/slope validation, resource consumption, solid collision,
// functional world interaction, dismantle material refund (~65%), and full save persistence!
export const BUILD_STRUCTURES = [
  { id: 'campfire',   name: 'Frontier Campfire',    radius: 1.4, maxSlope: 0.45, cost: { timber: 2, stone: 2 },             role: 'cooking',   desc: 'Stone-ring fire pit for cooking roasts, warmth & safe resting.' },
  { id: 'bedroll',    name: 'Frontier Bedroll',     radius: 1.4, maxSlope: 0.40, cost: { timber: 2, pelt: 1 },              role: 'rest',      desc: 'Quilted canvas bedroll to sleep through night & restore vitals.' },
  { id: 'workbench',  name: 'Frontier Workbench',   radius: 1.6, maxSlope: 0.35, cost: { timber: 4, iron_ore: 1 },          role: 'crafting',  desc: 'Functional carpentry & gunsmithing bench for weapons, ammo & DRLA Modpacks.' },
  { id: 'furnace',    name: 'Smelter Furnace',      radius: 1.5, maxSlope: 0.35, cost: { stone: 4, iron_ore: 2, coal: 1 },  role: 'smelting',  desc: 'Fueled stone frontier forge (load Coal/Timber) smelting ingots & silver rounds.' },
  { id: 'stash',      name: 'Shared Stash Chest',   radius: 1.4, maxSlope: 0.40, cost: { timber: 3, iron_ore: 2 },          role: 'storage',   desc: 'Functional iron-banded storage chest linked to your Shared Stash.' },
  { id: 'barricade',  name: 'Timber Defense Wall',  radius: 1.8, maxSlope: 0.50, cost: { timber: 3 },                       role: 'defense',   desc: 'Solid rotatable wooden breastwork blocking outlaw advance & gunfire.' },
  { id: 'stone_wall', name: 'Stone Fort Wall',      radius: 1.8, maxSlope: 0.45, cost: { stone: 4 },                        role: 'defense',   desc: 'Heavy Survivalism masonry wall (DECORATE.CBOX Stone) with high durability.' },
  { id: 'door',       name: 'Frontier Hinged Door', radius: 1.6, maxSlope: 0.40, cost: { timber: 3, iron_ore: 1 },          role: 'door',      desc: 'Toggleable Survivalism hinged timber door [E] (DECORATE.CDOOR) that swings open/shut!' },
  { id: 'spikes',     name: 'Defense Spike Trap',   radius: 1.5, maxSlope: 0.45, cost: { timber: 2, iron_ore: 1 },          role: 'hazard',    desc: 'Sharpened perimeter stakes that damage & slow hostile raiders on contact!' },
  { id: 'farm_plot',  name: 'Frontier Farm Plot',   radius: 1.7, maxSlope: 0.30, cost: { timber: 2, herb_seeds: 1 },        role: 'farming',   desc: 'Tilled soil plot that grows renewable Frontier Carrots & Wild Berries over time!' },
  { id: 'lantern',    name: 'Brass Lantern Post',   radius: 1.0, maxSlope: 0.50, cost: { timber: 1, iron_ore: 1 },          role: 'light',     desc: 'Tall frontier timber post with warm night lantern.' },
  { id: 'cabin',      name: 'Timber Frontier Cabin',radius: 2.8, maxSlope: 0.28, cost: { timber: 6, stone: 2, iron_ore: 2 },role: 'shelter',   desc: 'Walk-in roofed timber shelter complete with bedroll & porch light!' },
  { id: 'watchtower', name: 'Frontier Watchtower',  radius: 2.6, maxSlope: 0.30, cost: { timber: 7, iron_ore: 2 },          role: 'lookout',   desc: 'Structurally braced 4-post timber lookout tower with ladder & beacon.' },
  { id: 'sapling',    name: 'Plant Pine Sapling',   radius: 1.0, maxSlope: 0.50, cost: { timber: 1 },                       role: 'ecology',   desc: 'Plants a living Survivalism sapling that regrows into harvestable timber!' },
];

// ============================================================================
// LINKED MULTI-NODE BRANCHING NPC DIALOGUES (GZDoom p_conversation.cpp pattern!)
// Each NPC defines a graph of `nodes` with `text(rpg, inv, director)` & `options`.
// Selecting any option transitions cleanly to `nextNode` (NEVER closes early!)
// until the player explicitly selects `[Goodbye]` or clicks Close/Esc!
// ============================================================================
export const NPC_DIALOGUES = {
  sheriff_vance: {
    name: 'Sheriff Silas Vance',
    role: 'Dustwater Crossing Marshal (Fistful)',
    faction: 'marshals',
    nodes: {
      root: {
        text: (rpg) => {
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
          { id: 'ask_bounty', label: 'Tell me about Black Hand Burt and the syndicate.', nextNode: 'burt_intel', effect: (rpg) => { rpg.acceptQuest('hunt_burt'); return null; } },
          { id: 'ask_frontier', label: 'What else is threatening the county right now?', nextNode: 'frontier_briefing' },
          {
            id: 'skill_guns',
            label: '[Guns 40] I can drill a silver dollar at fifty paces—spare any Silver rounds?',
            skillCheck: { skill: 'guns', req: 40 },
            nextNode: 'root',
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
            nextNode: 'root',
            effect: (rpg, inv, _, director) => {
              let paid = 0;
              if (rpg.worldStates.mineCleared && !rpg.flags.paidMine) { rpg.flags.paidMine = true; paid += 95; rpg.completeQuest('clear_mine'); }
              if (rpg.worldStates.corbucciCleared && !rpg.flags.paidBurt) { rpg.flags.paidBurt = true; paid += 150; rpg.completeQuest('hunt_burt'); }
              if (rpg.worldStates.tempioSealed && !rpg.flags.paidTempio) { rpg.flags.paidTempio = true; paid += 120; rpg.completeQuest('seal_tempio'); }
              if (paid > 0) {
                director.gold += paid;
                rpg.adjustRep('marshals', 15);
                return `Marshal's Office pays out $${paid} in hard frontier coin! Dustwater Crossing grows stronger under your watch.`;
              }
              return "No unclaimed warrants right now. Clear Black Hollow Mine, liberate Fort Rio Lobo, seal Tempio Del Diablo, or hunt Black Hand Burt at Corbucci.";
            },
          },
          { id: 'open_barter', label: 'Open Frontier Trade & Supplies [Barter]', openBarter: true },
          { id: 'bye', label: 'I should get back on the trail. [Goodbye]', close: true },
        ],
      },
      burt_intel: {
        text: () => "Black Hand Burt holds Corbucci Stronghold far to the west—built straight out of the Magnificent Five badlands. His fort sits over an old prison basement packed with TNT barrels and Gatling desperados. Bring me his spur for $150.",
        options: [
          { id: 'burt_tactics', label: 'Any tactical advice for storming Corbucci?', nextNode: 'burt_tactics' },
          { id: 'burt_night', label: 'Should I hit his fort at night or in daylight?', nextNode: 'night_warning' },
          { id: 'back_root', label: 'Let us talk about something else.', nextNode: 'root' },
          { id: 'bye', label: 'I will bring you Burt\'s head. [Goodbye]', close: true },
        ],
      },
      burt_tactics: {
        text: () => "Shoot his red TNT barrels before his boys spread out—the chain blast clears half the courtyard! And watch his return fire: time your Bullwhip lash right before a bolt hits and you can crack it straight back into his teeth.",
        options: [
          { id: 'back_root', label: 'Got it. Anything else on the board?', nextNode: 'root' },
          { id: 'bye', label: 'Obliged, Sheriff. [Goodbye]', close: true },
        ],
      },
      frontier_briefing: {
        text: () => "Three big flashpoints besides Burt: Black Hollow Silver Mine up northeast has been overrun by Shadows; Broker Archi's holding Fort Rio Lobo toll-bridge to the east; and dark smoke keeps rising from Tempio Del Diablo down southeast.",
        options: [
          { id: 'night_warn', label: 'What happens out in the badlands after sundown?', nextNode: 'night_warning' },
          { id: 'ask_colonies', label: 'I spotted outlaw camps popping up off the trails.', nextNode: 'colony_talk' },
          { id: 'back_root', label: 'Back to our main business.', nextNode: 'root' },
        ],
      },
      night_warning: {
        text: () => "Stay near town lanterns or build yourself a proper campfire and cabin once twilight hits. After 18:00 the wilderness wakes up—night raiders, coyote packs, and Hollow Sun wraiths stalk anyone making noise outside safe settlements.",
        options: [
          { id: 'back_root', label: 'Good to know. Back to other matters.', nextNode: 'root' },
          { id: 'bye', label: 'I will keep my iron oiled. [Goodbye]', close: true },
        ],
      },
      colony_talk: {
        text: () => "Vagrant Colonies—roving bands throwing up watchtowers and timber lean-tos in the badlands. Clear their camps before they spread, or they'll choke the supply roads between Silverton and El Passo.",
        options: [
          { id: 'back_root', label: 'Understood. Let us discuss something else.', nextNode: 'root' },
          { id: 'bye', label: 'I will clear them out. [Goodbye]', close: true },
        ],
      },
    },
  },

  saloon_doc: {
    name: 'Roy "Doc" Hollister',
    role: "Roy's Saloon Proprietor (Fistful / El Passo)",
    faction: 'marshals',
    nodes: {
      root: {
        text: (rpg) => rpg.worldStates.corbucciCleared
          ? "Piano's playing loud tonight! With Burt gone, stagecoaches from Sunrise and El Passo are rolling straight to my swinging doors."
          : "Pull up a chair by the poker table, stranger. Got cold El Passo Rye, DBP30 Snake Oil, and rumors from Sunrise to Tempio Del Diablo.",
        options: [
          { id: 'ask_tempio', label: 'What are the townsfolk whispering about Tempio Del Diablo?', nextNode: 'tempio_lore', effect: (rpg) => { rpg.acceptQuest('seal_tempio'); return null; } },
          { id: 'ask_weapons', label: 'Heard you know a trick or two about gunslinging.', nextNode: 'gunslinger_tips' },
          {
            id: 'skill_barter',
            label: '[Barter 35] Cut me a wholesale price on supplies—I bring in pelts and ore.',
            skillCheck: { skill: 'barter', req: 35 },
            nextNode: 'root',
            effect: (rpg, _, passed) => {
              if (passed) {
                rpg.flags.barterDiscount = true;
                return "[Barter Check PASSED] You drive a sharp bargain, drifter. 20% discount across all frontier traders from here to Silverton.";
              }
              return "[Barter Check FAILED (Need 35)] Raise your Barter skill first—gold talks loudest on this frontier.";
            },
          },
          { id: 'open_barter', label: 'Browse Saloon Stock & Sell Loot [Barter]', openBarter: true },
          { id: 'bye', label: 'Keep the rye cold, Doc. [Goodbye]', close: true },
        ],
      },
      tempio_lore: {
        text: () => "Southeast across the desert ridge stands Tempio Del Diablo—an old adobe mission turned Legendary occult altar. Cultists and Desert Demons crawl out of its crypts after dusk. Load Silver rounds [G] and Consecrated Salt before descending.",
        options: [
          { id: 'ask_artifacts', label: 'Are the rumors about cursed frontier artifacts true?', nextNode: 'artifact_talk' },
          { id: 'back_root', label: 'Let us talk about something else.', nextNode: 'root' },
          { id: 'bye', label: 'Thanks for the warning. [Goodbye]', close: true },
        ],
      },
      artifact_talk: {
        text: () => "Dead true. Rare and Legendary strongholds hold relics—Brimstone Spurs, Mythic cylinders, Hollow Sun Idols. The higher the region's Curse Rank climbs, the deadlier the elites get... and the rarer the loot they drop.",
        options: [
          { id: 'back_root', label: 'Back to the bar.', nextNode: 'root' },
          { id: 'bye', label: 'See you around, Doc. [Goodbye]', close: true },
        ],
      },
      gunslinger_tips: {
        text: () => "Press [Z] for Deadeye Quickdraw to mark targets in slow motion, [C] while sprinting to combat-slide down redrock hills, [T] to toss your hat as bait, and right-click with the Bullwhip to parry fireballs clean out of the air!",
        options: [
          { id: 'back_root', label: 'Sharp advice. Anything else?', nextNode: 'root' },
          { id: 'bye', label: 'I will put that to use. [Goodbye]', close: true },
        ],
      },
    },
  },

  bridge_archi: {
    name: 'Broker Archi',
    role: 'Fort Rio Lobo & Bloody River Crossing (Fistful FOD03 + DBP30 MF04)',
    faction: 'syndicate',
    nodes: {
      root: {
        text: (rpg) => rpg.worldStates.rioLoboFreed
          ? "The Rio Lobo charter's signed and stamped! Your Marshal patrols have free crossing day and night."
          : "Hold it right there, gunslinger. Nobody crosses Bloody River & Fort Rio Lobo without paying a $60 crossing charter, talking me down, or settling it with iron!",
        options: [
          {
            id: 'pay_toll',
            label: 'Pay $60 for the Rio Lobo Bridge Charter (Peaceful Approach)',
            nextNode: 'charter_done',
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
            id: 'barter_bridge',
            label: '[Barter 35] Let caravans cross free and you will triple your tavern profits.',
            skillCheck: { skill: 'barter', req: 35 },
            nextNode: 'charter_done',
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
          { id: 'ask_river', label: 'What lies across the Rio Rojo toward Sunrise Mesa?', nextNode: 'river_lore' },
          { id: 'open_barter', label: 'Trade River Goods [Barter]', openBarter: true },
          { id: 'bye', label: 'Moving along. [Goodbye]', close: true },
        ],
      },
      charter_done: {
        text: (rpg) => rpg.worldStates.rioLoboFreed
          ? "With the charter settled, the railroad trestle and main ford are open to Sunrise Mesa and Fort Cinder. Need river supplies before heading east?"
          : "Offer still stands whenever you've got the coin or the nerve.",
        options: [
          { id: 'open_barter', label: 'Let us trade supplies. [Barter]', openBarter: true },
          { id: 'back_root', label: 'Return to earlier questions.', nextNode: 'root' },
          { id: 'bye', label: 'Fair trails, Archi. [Goodbye]', close: true },
        ],
      },
      river_lore: {
        text: () => "East lies Sunrise Mesa (MF01) and the Eschaton Monolith ruins; south past the river bend stands Fort Cinder—watch your step there, the Iron Maulotaur guards enough TNT to flatten a canyon.",
        options: [
          { id: 'back_root', label: 'Back to business.', nextNode: 'root' },
          { id: 'bye', label: 'Obliged. [Goodbye]', close: true },
        ],
      },
    },
  },

  foreman_buck: {
    name: 'Foreman Buck Harlan',
    role: 'Silverton Miners Guild (Survivalism / Black Hollow)',
    faction: 'miners',
    nodes: {
      root: {
        text: (rpg) => rpg.worldStates.mineCleared
          ? "The timber braces are back up in Black Hollow! Silverton's smelting silver again thanks to your grit."
          : "Welcome to Silverton Basin. Grab your Woodsman Axe [8] for northern pine timber and your Pickaxe [9] for Chaco Canyon silver drifts. Clear the horrors in Black Hollow Mine and we'll arm you right.",
        options: [
          { id: 'quest_mine', label: 'Tell me about Black Hollow Silver Mine. [Quest]', nextNode: 'mine_details', effect: (rpg) => { rpg.acceptQuest('clear_mine'); return null; } },
          { id: 'ask_craft', label: 'How do your men build camps and regrow timber out here?', nextNode: 'survival_guide' },
          {
            id: 'skill_survival',
            label: '[Survival 35] Show me your guild timber & ore stockpile.',
            skillCheck: { skill: 'survival', req: 35 },
            nextNode: 'root',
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
          { id: 'bye', label: 'Back to the timberlands. [Goodbye]', close: true },
        ],
      },
      mine_details: {
        text: () => "Black Hollow's hillside adit lies south-east of Copperhead Lumber Mill. Follow the steel minecart tracks straight into the timbered bore—watch for Realm667 Shadows, Ghouls, and the mine boss deep in the silver vault!",
        options: [
          { id: 'ask_chaco', label: 'What about Chaco Canyon to the north?', nextNode: 'chaco_details' },
          { id: 'back_root', label: 'Let us talk about something else.', nextNode: 'root' },
          { id: 'bye', label: 'I will reclaim the shaft. [Goodbye]', close: true },
        ],
      },
      chaco_details: {
        text: () => "Chaco Canyon (MF03) is a natural redrock cavern system flooded with underground pools and pure silver seams—far wilder than our timbered shafts. Bring plenty of torches and buckshot.",
        options: [
          { id: 'back_root', label: 'Back to guild business.', nextNode: 'root' },
          { id: 'bye', label: 'See you later, Foreman. [Goodbye]', close: true },
        ],
      },
      survival_guide: {
        text: () => "Press [B] anywhere in open ground to open Blueprint Construction—rotate pieces with [R], confirm with Left-Click, and dismantle with [X]. And always plant Pine Saplings after clearing a grove so the basin stays green!",
        options: [
          { id: 'back_root', label: 'Smart frontier practice. Anything else?', nextNode: 'root' },
          { id: 'bye', label: 'Thanks, Buck. [Goodbye]', close: true },
        ],
      },
    },
  },

  settler_mae: {
    name: 'Clara "Red" Miller',
    role: 'Dustwater Homesteader & Crop Keeper',
    faction: 'marshals',
    nodes: {
      root: {
        text: (rpg) => rpg.worldStates.mineCleared
          ? "Morning, drifter! Carrots and wild berries on the east plot are finally thriving now that the mine smoke stopped drifting over town."
          : "Howdy, stranger. Mind the horse corral and help yourself to fresh crops along the east fence if you're heading into the badlands.",
        options: [
          { id: 'ask_town', label: 'How is life holding up in Dustwater Crossing?', nextNode: 'town_life' },
          { id: 'ask_crops', label: 'Where can I forage or cook rations in the wild?', nextNode: 'forage_tips' },
          { id: 'bye', label: 'Stay safe out here, Clara. [Goodbye]', close: true },
        ],
      },
      town_life: {
        text: () => "Sheriff Vance keeps the boardwalks orderly by day, and Roy's Saloon keeps the piano playing by night. Just don't get caught outside the lantern ring past sundown without a bedroll or campfire!",
        options: [
          { id: 'back_root', label: 'Good advice. Something else...', nextNode: 'root' },
          { id: 'bye', label: 'Take care. [Goodbye]', close: true },
        ],
      },
      forage_tips: {
        text: () => "Pick wild berry clusters in the pine basin and river valley, hunt frontier wildlife for raw meat, then cook Roasts or Berry Mash right at any campfire or furnace!",
        options: [
          { id: 'back_root', label: 'Thanks! Back to other questions.', nextNode: 'root' },
          { id: 'bye', label: 'Obliged, Clara. [Goodbye]', close: true },
        ],
      },
    },
  },
};

// Backwards-compatible accessors for any caller inspecting .greeting or .options directly
for (const npc of Object.values(NPC_DIALOGUES)) {
  if (!npc.greeting && npc.nodes?.root) npc.greeting = npc.nodes.root.text;
  if (!npc.options && npc.nodes?.root) npc.options = npc.nodes.root.options;
}

export const BARTER_STOCK = [
  // Acquirable Frontier Firearms & Weapons (Player starts ONLY with basic Revolver!)
  'wep_winchester', 'wep_coachgun', 'wep_bow', 'wep_boomerang', 'wep_grenade',
  // DRLA-Inspired Consumable Modpacks (NO classes!)
  'mod_power', 'mod_bulk', 'mod_agility', 'mod_tech',
  // Ammo, Supplies & Materials
  'ammo_lead', 'ammo_silver', 'ammo_salt', 'ammo_shells', 'ammo_smg',
  'ammo_arrows', 'ammo_grenades', 'ammo_fuel',
  'frontier_tonic', 'snake_oil', 'whiskey', 'roast_turkey', 'carrots',
  'timber', 'stone', 'iron_ore', 'silver_ore', 'coal', 'herb_seeds',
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
