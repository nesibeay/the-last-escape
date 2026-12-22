// Breadth-first distance fields for the Warden's pathing (4-connected, tile grid).
import { WARDEN_SOLID } from './grid.js';

let QUEUE = new Int16Array(1024);

export function createNav(w, h) {
  return { dist: new Int16Array(w * h).fill(-1), tx: -1, ty: -1, valid: false };
}

/** Fill nav.dist with the walking distance (in tiles) to (tx, ty); -1 = unreachable. */
export function buildField(nav, tiles, w, h, tx, ty) {
  const dist = nav.dist;
  dist.fill(-1);
  if (QUEUE.length < w * h) QUEUE = new Int16Array(w * h);
  let head = 0;
  let tail = 0;
  const seed = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x;
    if (dist[i] !== -1 || WARDEN_SOLID[tiles[i]]) return;
    dist[i] = 0;
    QUEUE[tail++] = i;
  };
  if (tx >= 0 && ty >= 0 && tx < w && ty < h && !WARDEN_SOLID[tiles[ty * w + tx]]) seed(tx, ty);
  else {
    // target inside a prop/wall: aim for the tiles around it
    seed(tx + 1, ty);
    seed(tx - 1, ty);
    seed(tx, ty + 1);
    seed(tx, ty - 1);
  }
  while (head < tail) {
    const i = QUEUE[head++];
    const x = i % w;
    const y = (i / w) | 0;
    const d = dist[i] + 1;
    if (x > 0) visit(i - 1, d);
    if (x < w - 1) visit(i + 1, d);
    if (y > 0) visit(i - w, d);
    if (y < h - 1) visit(i + w, d);
  }
  function visit(j, d) {
    if (dist[j] !== -1 || WARDEN_SOLID[tiles[j]]) return;
    dist[j] = d;
    QUEUE[tail++] = j;
  }
  nav.tx = tx;
  nav.ty = ty;
  nav.valid = true;
}

/** Make sure the field points at (tx, ty). */
export function ensureField(nav, tiles, w, h, tx, ty) {
  if (!nav.valid || nav.tx !== tx || nav.ty !== ty) buildField(nav, tiles, w, h, tx, ty);
}

/** Shortest-path length between two tiles (used by validators); -1 if unreachable. */
export function pathLength(tiles, w, h, ax, ay, bx, by) {
  const nav = createNav(w, h);
  buildField(nav, tiles, w, h, bx, by);
  return nav.dist[ay * w + ax];
}
