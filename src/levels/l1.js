// Level 1 — "Cell Block". Move, keys, patrol, hide, snuff one torch, exit, one optional chest.
//
// Map legend (see src/sim/grid.js):  # wall  . floor  = bars  b bunk  C crate  B barrel  X chest
//   E exit  Z secret stone  n/s/e/w wall torch (lit)  S start  K key  1-9 Warden waypoints (in order)
//
// Shape: a 2-wide ring corridor around two dark rooms. The Warden walks the ring counter-clockwise.
// The cell (top-left) looks onto the ring through bars; a secret stone in the cell wall opens a chest nook.
export default {
  id: 1,
  name: 'Cell Block',
  act: 1,
  milo: false,
  wardenDelay: 6, // seconds the Warden waits before his first patrol, so the player can look around
  ascii: [
    '########################s##',
    '#b..=....C......C......#..#',
    '#.S.=.2..............1...K#',
    '#......######n#######..#.C#',
    '##Z##..#.....#......#..####',
    '##.##..w.....#......#..####',
    '##X##..#.....#.........####',
    '#####.K#............#..####',
    '#####........#......e..####',
    '#####..#.....#....K.#.B####',
    '#####C.#.....#......#..####',
    '#####..#######s##.###..####',
    '#####.3..............4.####',
    '#####B......C......C...####',
    '#####################E#####',
  ],
};
