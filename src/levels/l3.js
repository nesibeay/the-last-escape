// Level 3 — "The Dark Wing". Two lit zones, torch relighting, a tight 1-wide ring patrol.
//
// A one-tile-wide ring corridor with alcoves, and a dark cross corridor through the middle that the Warden
// never patrols. Zone A (north-west) and zone B (south-east, plus the exit) are lit by torches he relights
// every lap, so snuffing one only buys a short window. Hide in the crate alcoves or snuff and slip through.
export default {
  id: 3,
  name: 'The Dark Wing',
  act: 1,
  milo: true,
  wardenDelay: 4,
  flashbacks: [
    'The Dark Wing was sealed after I found something I was never meant to read.',
    'Every torch in this wing was lit on my orders. Now I hide from the light.',
    'Twenty-Seven is not a prisoner number. It is a page number.',
  ],
  chestNote: {
    title: 'Experiment File 3: The Torn Ledger',
    text: 'Page 27 is missing. The archivist asked to read it twice, and was scheduled for the draught the next morning.',
  },
  teaser: {
    title: 'Level 4 \u00b7 Roll Call',
    text: 'Coming soon: the Warden counts his prisoners every night. Tonight he counts one voice too many.',
  },
  ascii: [
    '#####s################',
    '#1..................2#',
    '#.###.########.#####.#',
    '#.###K########C#####.#',
    '#.##################.#',
    '#.##################.#',
    '#.S.......K..........E',
    '#.############.#####.#',
    '#.############X#####.w',
    '#.####C#########K###.#',
    '#.####.#########.###.#',
    '#4..................3#',
    '################n#####',
  ],
};
