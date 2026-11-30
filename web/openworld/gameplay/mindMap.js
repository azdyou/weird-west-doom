// ============================================================================
// THE WEIRD WEST — Pathologic 2-Inspired Interactive "THOUGHTS" Mind Map
//
// Translates Pathologic 2's constellation deduction web into the Weird West:
//   - Nodes represent mysteries, witnesses, omens, dungeons, and conclusions
//   - Connecting gossamer threads link cause -> clue -> conclusion
//   - Node states: 'hinted' (dashed), 'known' (solid white), 'urgent' (crimson),
//     'resolved' (gold seal)
//   - Automatically evolves as the player talks to NPCs, discovers regions,
//     survives nightfall, defeats bosses, and completes bounties/duels!
// ============================================================================

export const MIND_ACTS = Object.freeze([
  { id: 'act1', roman: 'I',   title: 'The Pale Omen',       subtitle: 'Dry Gulch & The Strange Sickness' },
  { id: 'act2', roman: 'II',  title: 'The Corbucci Powder', subtitle: 'Outlaws, Iron & Stolen Silver' },
  { id: 'act3', roman: 'III', title: 'The Black Hollow',    subtitle: 'Brimstone Veins & Tchernobog' },
]);

export const THOUGHT_NODES = Object.freeze([
  // ---- ACT I: THE PALE OMEN ----
  {
    id: 'arrival_gulch', act: 'act1', x: 18, y: 48, icon: '★', defaultState: 'known',
    title: 'Stranger in Dry Gulch',
    summary: 'I rode into Dry Gulch chasing a bounty and found a town sleeping with one eye open.',
    detail: 'The timber fences hold the horses in, yet something outside the lantern ring watches from the canyon walls. Marshal Vance and Doc Callahan know more than they admit in daylight.',
    pin: { x: 0, z: 0, label: 'Dry Gulch' },
    links: ['talk_marshal', 'corral_rumor', 'night_omen'],
  },
  {
    id: 'talk_marshal', act: 'act1', x: 48, y: 18, icon: '⚖', defaultState: 'known',
    title: 'Marshal\'s Ledger',
    summary: 'Vance says three silver shipments vanished between Dry Gulch and Fort Corbucci.',
    detail: 'The Marshal trusts iron over prayers, yet he keeps silver rounds locked behind his desk. Ask him about the missing deputies and the sealed mines to the northeast.',
    pin: { x: -6, z: -16, label: 'Marshal Office' },
    links: ['corbucci_fort', 'bounty_trail'],
  },
  {
    id: 'corral_rumor', act: 'act1', x: 48, y: 48, icon: '☠', defaultState: 'hinted',
    title: 'High Noon Duelist',
    summary: 'A pale gunslinger waits on the dusty road, daring drifters to draw first.',
    detail: 'Step up to the duelist at the edge of town. Hold your iron steady until the bell rings "DRAW" — twitch early and the Marshals will remember your dishonor.',
    pin: { x: 24, z: 12, label: 'High Noon Duelist' },
    links: ['duel_verdict'],
  },
  {
    id: 'duel_verdict', act: 'act1', x: 80, y: 48, icon: '✦', defaultState: 'hinted',
    title: 'Faster Than Brimstone',
    summary: 'The fastest iron in the territory isn\'t always human.',
    detail: 'Besting a frontier duelist proves your draw speed and earns respect along the trail — and whispers of cursed brass circulating through the saloons.',
    pin: null,
    links: ['night_omen'],
  },
  {
    id: 'night_omen', act: 'act1', x: 46, y: 78, icon: '☽', defaultState: 'urgent',
    title: 'Stare Into the Dark',
    summary: 'When dusk falls, pale Reapers stalk the sagebrush. Looking directly at them invites their blink.',
    detail: 'Wait out the night beside town lanterns, or hunt them with silver and the Tekaiti Whip. If you catch a Reaper\'s gaze across the flats, prepare for an instant flank behind your shoulder.',
    pin: { x: 0, z: 0, label: 'Town Lanterns' },
    links: ['mine_descent', 'occult_barrels'],
  },
  {
    id: 'occult_barrels', act: 'act1', x: 80, y: 78, icon: '☣', defaultState: 'hinted',
    title: 'Elemental Casks',
    summary: 'Not every barrel holds common kerosene — green acid, blue storm-coils, and purple hex casks litter the camps.',
    detail: 'Shoot volatile canisters to ignite, melt shields, shock crowds, or hex bruisers — or salvage intact fuel drums [E] for field supplies.',
    pin: null,
    links: [],
  },

  // ---- ACT II: THE CORBUCCI POWDER ----
  {
    id: 'bounty_trail', act: 'act2', x: 20, y: 36, icon: '⌖', defaultState: 'known',
    title: 'Blood on the Bounty Board',
    summary: 'Wanted posters nail names to the gallows rail, each with a trail leading deeper into the mesas.',
    detail: 'Claim contracts at the Dry Gulch Bounty Board to earn silver, DRLA Modpacks, and frontier armor blueprints.',
    pin: { x: 4, z: -12, label: 'Bounty Board' },
    links: ['corbucci_fort', 'workbench_craft'],
  },
  {
    id: 'corbucci_fort', act: 'act2', x: 48, y: 28, icon: '⚔', defaultState: 'urgent',
    title: 'Fort Corbucci Stronghold',
    summary: 'Burt Corbucci\'s cannoniers and sappers fortify the red canyon ridge.',
    detail: 'Their sappers flush cover with arcing dynamite, while gatling crews lock down the courtyard. Approach from high ground, turn their elemental barrels against them, and break Corbucci\'s command.',
    pin: { x: -125, z: -118, label: 'Fort Corbucci' },
    links: ['corbucci_verdict', 'mine_descent'],
  },
  {
    id: 'corbucci_verdict', act: 'act2', x: 76, y: 28, icon: '★', defaultState: 'hinted',
    title: 'Fall of the Iron Baron',
    summary: 'Corbucci wasn\'t mining silver for banks — he was paying tribute to something underground.',
    detail: 'Ledger manifests seized from Burt Corbucci point straight into Black Hollow Mine and the sunken Obsidian Vaults.',
    pin: { x: 105, z: -165, label: 'Black Hollow Mine' },
    links: ['hollow_truth'],
  },
  {
    id: 'workbench_craft', act: 'act2', x: 48, y: 66, icon: '⚙', defaultState: 'known',
    title: 'Modpacks & Frontier Armors',
    summary: 'Power, Bulk, Agility, Tech, and Silver modpacks can transform plain iron into mythic assemblies.',
    detail: 'Open the Modbench [K] to forge assemblies like the Exorcist Peacemaker ([P]+[S]) and swap between Offensive (Retaliation Plate, Commando Power Armor) and Defensive (Survival Aegis, Marshal Cuirass) rigs.',
    pin: { x: -12, z: -14, label: 'Gunsmith Bench' },
    links: ['corbucci_fort'],
  },

  // ---- ACT III: THE BLACK HOLLOW ----
  {
    id: 'mine_descent', act: 'act3', x: 22, y: 48, icon: '⛏', defaultState: 'hinted',
    title: 'Six Shafts Beneath the Dust',
    summary: 'Each mine & crypt carries its own stone, lanterns, and shifting floor mechanisms.',
    detail: 'Black Hollow\'s timbered copper galleries, Silverton\'s flooded ore shafts, the Sulfur Caldera, the Bone Catacombs, the Obsidian Rift, and the Sunken Foundry each hide distinct relics and moving vertical trials.',
    pin: { x: 105, z: -165, label: 'Black Hollow Mine' },
    links: ['hollow_truth', 'moving_stones'],
  },
  {
    id: 'moving_stones', act: 'act3', x: 50, y: 74, icon: '⇕', defaultState: 'hinted',
    title: 'The Breathing Floor',
    summary: 'Deep sanctums don\'t sit still — hydraulic ore lifts and eldritch slabs rise and drop mid-gunfight.',
    detail: 'Time your jumps and slides across rising platforms inside the deep chambers to claim high ground and evade ground fissures.',
    pin: null,
    links: ['hollow_truth'],
  },
  {
    id: 'hollow_truth', act: 'act3', x: 64, y: 38, icon: '☀', defaultState: 'urgent',
    title: 'The Hollow Sun & Tchernobog',
    summary: 'Beneath the deepest vein waits the Dark God who bargains in ash and blood.',
    detail: 'Gather Eschaton Shards, consecrated silver rounds, and an Aegis or Retaliation rig before crossing the final threshold.',
    pin: { x: 105, z: -165, label: 'Black Hollow Sanctum' },
    links: ['dawn_deduction'],
  },
  {
    id: 'dawn_deduction', act: 'act3', x: 86, y: 38, icon: '✦', defaultState: 'hinted',
    title: 'Dawn Over the Weird West',
    summary: 'A single deduction joins every thread: the frontier survives only if the Hollow Sun is extinguished.',
    detail: 'When the Dark God falls and the Eschaton Shards are claimed, the Pale Omen retreats from Dry Gulch.',
    pin: null,
    links: [],
  },
]);

export class MindMapManager {
  constructor() {
    this.activeAct = 'act1';
    this.selectedId = 'arrival_gulch';
    this.pinnedId = null;
    this.nodeStates = {};
    this.discoveredNotes = [];
    for (const n of THOUGHT_NODES) {
      this.nodeStates[n.id] = n.defaultState || 'hinted';
    }
  }

  unlock(nodeId, state = 'known', noteText = null) {
    const order = { hinted: 0, known: 1, urgent: 2, resolved: 3 };
    const cur = this.nodeStates[nodeId] || 'hinted';
    if ((order[state] ?? 1) >= (order[cur] ?? 0)) {
      this.nodeStates[nodeId] = state;
    }
    if (noteText && !this.discoveredNotes.includes(noteText)) {
      this.discoveredNotes.push(noteText);
    }
  }

  syncFromWorld({ rpg, director, duel, equipment, inv, dungeonActive }) {
    // Organic deduction progression from live world state
    if (rpg) {
      if (rpg.worldStates?.talkedMarshal || Object.keys(rpg.quests || {}).length > 0) {
        this.unlock('talk_marshal', 'resolved');
        this.unlock('corbucci_fort', 'urgent');
        this.unlock('corral_rumor', 'known');
      }
      if (rpg.worldStates?.corbucciCleared) {
        this.unlock('corbucci_fort', 'resolved');
        this.unlock('corbucci_verdict', 'resolved');
        this.unlock('hollow_truth', 'urgent');
      }
    }
    if (duel) {
      if (duel.completed?.size > 0) {
        this.unlock('corral_rumor', 'resolved');
        this.unlock('duel_verdict', 'resolved');
      } else if (duel.isActive?.()) {
        this.unlock('corral_rumor', 'urgent');
      }
    }
    if (director) {
      if ((director.metrics?.nightSpawns || 0) > 0 || (director.metrics?.gazeTriggers || 0) > 0) {
        this.unlock('night_omen', 'urgent');
      }
      if ((director.kills || 0) >= 3) {
        this.unlock('bounty_trail', 'known');
        this.unlock('occult_barrels', 'known');
      }
      if (director.unlockedArtifacts?.has('eschaton_shard')) {
        this.unlock('mine_descent', 'resolved');
        this.unlock('hollow_truth', 'resolved');
        this.unlock('dawn_deduction', 'known');
      }
    }
    if (dungeonActive) {
      this.unlock('mine_descent', 'known');
      this.unlock('moving_stones', 'known');
    }
    if (equipment && (equipment.ownedArmors?.length || 0) > 1) {
      this.unlock('workbench_craft', 'resolved');
    }
  }

  getNodesForAct(actId = this.activeAct) {
    return THOUGHT_NODES.filter((n) => n.act === actId).map((n) => ({
      ...n,
      state: this.nodeStates[n.id] || n.defaultState || 'hinted',
    }));
  }

  getAllNodes() {
    return THOUGHT_NODES.map((n) => ({
      ...n,
      state: this.nodeStates[n.id] || n.defaultState || 'hinted',
    }));
  }

  getSummaryCounts() {
    let known = 0, resolved = 0, urgent = 0;
    for (const n of THOUGHT_NODES) {
      const st = this.nodeStates[n.id] || n.defaultState;
      if (st === 'resolved') resolved++;
      else if (st === 'urgent') urgent++;
      else if (st === 'known') known++;
    }
    return { total: THOUGHT_NODES.length, known, resolved, urgent };
  }

  serialize() {
    return {
      activeAct: this.activeAct,
      selectedId: this.selectedId,
      pinnedId: this.pinnedId,
      nodeStates: { ...this.nodeStates },
      discoveredNotes: [...this.discoveredNotes],
    };
  }

  deserialize(d) {
    if (!d) return;
    if (d.activeAct) this.activeAct = d.activeAct;
    if (d.selectedId) this.selectedId = d.selectedId;
    if (d.pinnedId !== undefined) this.pinnedId = d.pinnedId;
    if (d.nodeStates) this.nodeStates = { ...this.nodeStates, ...d.nodeStates };
    if (Array.isArray(d.discoveredNotes)) this.discoveredNotes = [...d.discoveredNotes];
  }
}
