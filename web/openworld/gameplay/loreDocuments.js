// ============================================================================
// THE FRONTIER — Readable World Lore Documents & Frontier Journal
// Physical readable notices, letters, diaries & occult pages placed across the
// unified open world. Persisted cleanly across save/load.
// ============================================================================

export const LORE_DOCUMENTS = Object.freeze([
  {
    id: 'doc_dustwater_charter',
    title: "Marshal's Notice: The Hollow West",
    author: 'Marshal Harlan Cole',
    locationName: 'Dustwater Crossing',
    wx: 4.5, wz: 22.0,
    category: 'Frontier Notice',
    body: [
      'BY ORDER OF THE TERRITORIAL MARSHALS — YEAR OF OUR LORD 1883:',
      'All rail shipments north of Dustwater Crossing are suspended until the Black Hollow Silver Mine is cleared of Syndicate raiders and whatever crawled up from Shaft Four.',
      'Citizens are reminded: carry silver cartridges if riding after dusk, keep your whip ready to turn flying hex-fire, and do not answer the bell at Tempio Del Diablo.',
    ],
  },
  {
    id: 'doc_eschaton_primer',
    title: 'Treatise on Lead, Silver & Salt',
    author: 'Doc Hollister, Gunsmith',
    locationName: 'Dustwater Crossing Saloon Porch',
    wx: -11.5, wz: 15.0,
    category: 'Field Manual',
    body: [
      'Three metals rule the frontier cylinder, drifter:',
      '1. LEAD — plentiful, heavy, stops ordinary outlaws and syndicate gunmen dead in their tracks.',
      '2. SILVER — costly and scarce; tears through wraiths, undead preachers, and Hollow Sun fiends that shrug off ordinary lead.',
      '3. ROCK SALT — staggers cursed flesh and scatters spectral wards at close quarters. Press [T] to cycle chamber loads before a fight.',
    ],
  },
  {
    id: 'doc_black_hollow_ledger',
    title: "Assay Clerk's Final Entry",
    author: 'E. Pendergast, Silverton Guild',
    locationName: 'Black Hollow Silver Mine',
    wx: 108.0, wz: -156.0,
    category: 'Miner Diary',
    body: [
      'October 14 — We broke through the basalt seam at seventy fathoms expecting pure silver. Instead we found carved obsidian arches older than the Sierra.',
      'The lamps burned violet. Three men dropped their picks and began speaking in a voice like grinding millstones. We braced the timber portal and fled toward Dustwater.',
      'If anyone reads this: bring a scattergun and silver shot before stepping inside.',
    ],
  },
  {
    id: 'doc_corbucci_orders',
    title: "Black-Burt's Syndicate Dispatch",
    author: 'Black-Burt Corbucci',
    locationName: 'Corbucci Stronghold',
    wx: -294.0, wz: -26.0,
    category: 'Outlaw Dispatch',
    body: [
      'Reyes — keep the watchtower manned day and night. That Marshal dog in Dustwater is hiring drifters to raid our canyon stash.',
      'Anyone wearing Marshal brass or carrying a whip gets shot on sight — unless they step up for a proper High Noon draw. Let Deacon Vance handle anyone fool enough to ring the duel bell.',
    ],
  },
  {
    id: 'doc_sunrise_rail',
    title: 'Red Mesa Rail Survey Note',
    author: 'Chief Engineer H. Calder',
    locationName: 'Sunrise Mesa',
    wx: 256.0, wz: -88.0,
    category: 'Railroad Log',
    body: [
      'The spur line bends cleanly around the flat-topped redrock mesas without blasting through the dry arroyos. Water tower footings are set six feet into bedrock.',
      'Camp watchers report coyotes and red-tailed hawks circling the eastern alkali flats whenever an eclipse duststorm rolls down from the north.',
    ],
  },
  {
    id: 'doc_tempio_warning',
    title: "Brother Mateo's Blood-Stained Page",
    author: 'Brother Mateo',
    locationName: 'Tempio Del Diablo',
    wx: 274.0, wz: 222.0,
    category: 'Occult Warning',
    body: [
      'The Crimson Sun altars do not grant blessings for free. Every Omen drawn from the stone plinth twists the frontier — sharpening enemy steel even as it rewards the fearless.',
      'Only a drifter who can parry a curse mid-flight with a blessed whip should dare draw from the deck.',
    ],
  },
]);

export class LoreDocumentManager {
  constructor() {
    this.discoveredIds = new Set();
    this.activeDoc = null;
  }

  getAllDocuments() {
    return LORE_DOCUMENTS;
  }

  getDocument(id) {
    return LORE_DOCUMENTS.find((d) => d.id === id) || null;
  }

  readDocument(id) {
    const doc = this.getDocument(id);
    if (!doc) return null;
    const isNew = !this.discoveredIds.has(doc.id);
    this.discoveredIds.add(doc.id);
    this.activeDoc = doc;
    return { doc, isNew, discoveredCount: this.discoveredIds.size, totalCount: LORE_DOCUMENTS.length };
  }

  closeDocument() {
    this.activeDoc = null;
  }

  getDiscoveredList() {
    return LORE_DOCUMENTS.filter((d) => this.discoveredIds.has(d.id));
  }

  serialize() {
    return { discoveredIds: Array.from(this.discoveredIds) };
  }

  deserialize(data) {
    if (!data) return;
    this.discoveredIds = new Set(data.discoveredIds || []);
  }
}
