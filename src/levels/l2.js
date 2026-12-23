// Level 2 — "Whisper". Adds Milo: press SQUEAK and the Warden walks over to look.
//
// A long lit hall with four rooms above and below. The Warden patrols the hall and pops into the two north
// rooms where keys 1 and 2 lie. Key 3 is in the south-west room; the exit is at the far east end of the hall.
export default {
  id: 2,
  name: 'Whisper',
  act: 1,
  milo: true,
  wardenDelay: 3,
  flashbacks: [
    'Someone taught me to whistle in these halls. Someone who trusted me.',
    'The Warden laughed once, here, by the fire. We were friends. I am almost sure.',
    'I wrote the rules of this prison. Now they are written on me.',
  ],
  chestNote: {
    title: 'Experiment File 2: Night Transfers',
    text: 'Subjects are moved once the torches burn low. The Warden is told they were released. He writes numbers, never names.',
  },
  teaser: {
    title: 'Level 3 \u00b7 The Dark Wing',
    text: 'The torches burn higher here. Somebody wants this wing seen.',
  },
  ascii: [
    '############s########s####',
    '#b......#........#.......#',
    '#.......#......K.#.....K.#',
    '#...S...#........#.......#',
    '#.......#...3....#...6...#',
    '#......C#.......C#C......#',
    '####.###s###.####s###.####',
    '#.1........2.4......5.7..E',
    '#........................#',
    '#####.######n####.####n###',
    '#.........#..............#',
    '#.........#..............#',
    '#.K.......#............X.#',
    '#........B#C.............#',
    '#####n###########n########',
  ],
};
