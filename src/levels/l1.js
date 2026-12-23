// Level 1 — "Cell Block". Move, keys, patrol, hide, snuff one torch, exit, one optional chest.
//
// Map legend (see src/sim/grid.js):  # wall  . floor  = bars  b bunk  C crate  B barrel  X chest
//   E exit  Z secret stone  n/s/e/w wall torch (lit)  S start  K key  1-9 Warden waypoints (in order)
//
// Shape: a 2-wide ring corridor around two dark rooms. The Warden walks the ring counter-clockwise,
// starting at the south-east corner, so he reaches the barred window of the cell about 15 s after the start.
// The cell (top-left) looks onto the ring through bars; a secret stone in the cell wall opens a chest nook.
export default {
  id: 1,
  name: 'Cell Block',
  act: 1,
  milo: false,
  wardenDelay: 0, // he starts at the south-east corner: ~15 s later he crosses the cell's barred window
  // One line of flashback per key (shown for 2.5 s, saved in the Journal).
  flashbacks: [
    'A ring of keys, cold in my palm. Why do my hands know their weight?',
    'I know this corridor. I once walked it with a lantern of my own.',
    'A brass badge: ARCHIVIST. The name scratched out. Mine?',
  ],
  chestNote: {
    title: 'Experiment File 1: Trial 4',
    text: 'The draught takes the memory and leaves the habit. Subject 27\u2019s hands still reach for the keys.',
  },
  teaser: {
    title: 'Level 2 \u00b7 Whisper',
    text: 'A mouse called Milo knows a way to make the Warden listen.',
  },
  ascii: [
    '########################s##',
    '#b..=....C......C......#..#',
    '#.S.=.3..............2...K#',
    '#......######n#######..#.C#',
    '##Z##..#.....#......#..####',
    '##.##..w.....#......#..####',
    '##X##..#.....#.........####',
    '#####.K#.....#......#..####',
    '#####........#......e..####',
    '#####..#.....#....K.#.B####',
    '#####C.#.....#......#..####',
    '#####..#######s##.###..####',
    '#####.4..............1.####',
    '#####B......C......C...####',
    '#####################E#####',
  ],
};
