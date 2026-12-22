// Tile grid: tile types, ASCII level parsing and tile queries. Pure logic, no DOM.

export const TILE = Object.freeze({
  FLOOR: 0,
  WALL: 1,
  BARS: 2, // blocks movement, not sight
  TORCH: 3, // wall tile with a torch
  CRATE: 4, // hiding spot
  BARREL: 5, // hiding spot
  BUNK: 6, // hiding spot
  CHEST: 7,
  EXIT: 8, // locked door
  SECRET: 9, // secret stone (a wall until opened)
  EXIT_OPEN: 10,
});

const N = 11;
// 1 = blocks Alex's movement
export const SOLID = new Uint8Array(N);
// 1 = blocks sight and light
export const OPAQUE = new Uint8Array(N);
// 1 = blocks the Warden's pathing
export const WARDEN_SOLID = new Uint8Array(N);
for (const t of [TILE.WALL, TILE.BARS, TILE.TORCH, TILE.CRATE, TILE.BARREL, TILE.BUNK, TILE.CHEST, TILE.EXIT, TILE.SECRET]) SOLID[t] = 1;
for (const t of [TILE.WALL, TILE.TORCH, TILE.SECRET, TILE.EXIT, TILE.EXIT_OPEN]) OPAQUE[t] = 1;
for (const t of [TILE.WALL, TILE.BARS, TILE.TORCH, TILE.CRATE, TILE.BARREL, TILE.BUNK, TILE.CHEST, TILE.EXIT, TILE.EXIT_OPEN, TILE.SECRET]) WARDEN_SOLID[t] = 1;

export function isHideTile(t) {
  return t === TILE.CRATE || t === TILE.BARREL || t === TILE.BUNK;
}

const CHAR = {
  '#': TILE.WALL,
  '.': TILE.FLOOR,
  ' ': TILE.WALL,
  '=': TILE.BARS,
  C: TILE.CRATE,
  B: TILE.BARREL,
  b: TILE.BUNK,
  X: TILE.CHEST,
  E: TILE.EXIT,
  Z: TILE.SECRET,
};

// Torches are wall tiles. n/s/e/w say which side they shine on; T picks the first open side.
const TORCH_DIR = { T: null, n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

/** Legend for documentation and the level validator. */
export const LEGEND = {
  '#': 'wall',
  '.': 'floor',
  '=': 'prison bars (block movement, not sight)',
  'n s e w': 'wall torch (lit) shining north / south / east / west (T = first open side)',
  C: 'crate (hide)',
  B: 'barrel (hide)',
  b: 'bunk (hide)',
  X: 'chest (optional)',
  E: 'exit door',
  Z: 'secret stone',
  S: 'Alex start',
  K: 'key',
  '1-9': 'Warden patrol waypoints in order',
};

/**
 * Parse a level definition { id, name, ascii: string[], ... } into static level data.
 * Dynamic state (tiles that change, keys taken, ...) is copied into the Sim at construction.
 */
export function parseLevel(def) {
  const rows = def.ascii;
  const h = rows.length;
  let w = 0;
  for (const r of rows) w = Math.max(w, r.length);
  const tiles = new Uint8Array(w * h);
  const keys = [];
  const torches = [];
  const hides = [];
  const wp = [];
  let start = null;
  let exit = null;
  let chest = null;
  let secret = null;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = x < rows[y].length ? rows[y][x] : '#';
      let t = CHAR[ch];
      if (ch in TORCH_DIR) {
        t = TILE.TORCH;
        torches.push({ x, y, ex: -1, ey: -1, dir: TORCH_DIR[ch] });
      }
      if (t === undefined) {
        t = TILE.FLOOR;
        if (ch === 'S') start = { x: x + 0.5, y: y + 0.5 };
        else if (ch === 'K') keys.push({ x, y });
        else if (ch >= '1' && ch <= '9') wp[ch.charCodeAt(0) - 49] = { x: x + 0.5, y: y + 0.5 };
        else throw new Error(`Level ${def.id}: unknown map character "${ch}" at ${x},${y}`);
      }
      tiles[y * w + x] = t;
      if (t === TILE.EXIT) exit = { x, y };
      else if (t === TILE.CHEST) chest = { x, y };
      else if (t === TILE.SECRET) secret = { x, y };
      if (isHideTile(t)) hides.push({ x, y });
    }
  }
  const waypoints = wp.filter(Boolean);
  if (!start) throw new Error(`Level ${def.id}: no start (S)`);
  // Each torch emits from the walkable tile in front of it (S, N, E, W preference).
  const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  for (const tc of torches) {
    const tryDirs = tc.dir ? [tc.dir] : dirs;
    for (const [dx, dy] of tryDirs) {
      const nx = tc.x + dx;
      const ny = tc.y + dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && !SOLID[tiles[ny * w + nx]]) {
        tc.ex = nx;
        tc.ey = ny;
        break;
      }
    }
    if (tc.ex < 0) throw new Error(`Level ${def.id}: torch at ${tc.x},${tc.y} faces no floor`);
  }
  return {
    id: def.id,
    def,
    w,
    h,
    tiles,
    start,
    keys,
    torches,
    waypoints,
    exit,
    chest,
    secret,
    hides,
    milo: !!def.milo,
    wardenDelay: def.wardenDelay ?? 0,
  };
}

export function tileAt(tiles, w, h, x, y) {
  if (x < 0 || y < 0 || x >= w || y >= h) return TILE.WALL;
  return tiles[y * w + x];
}
