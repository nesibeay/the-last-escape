// Line of sight on the tile grid (walls block, bars and low props do not).
import { OPAQUE } from './grid.js';

const STEP = 0.2; // sample spacing in tiles

/** True if the segment (x0,y0)-(x1,y1) crosses no opaque tile. Allocation-free. */
export function losClear(tiles, w, h, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const n = Math.ceil(Math.sqrt(dx * dx + dy * dy) / STEP);
  for (let i = 1; i < n; i++) {
    const f = i / n;
    const tx = Math.floor(x0 + dx * f);
    const ty = Math.floor(y0 + dy * f);
    if (tx < 0 || ty < 0 || tx >= w || ty >= h) return false;
    if (OPAQUE[tiles[ty * w + tx]]) return false;
  }
  return true;
}

/** How far a ray from (x, y) at angle `ang` travels before hitting an opaque tile (capped at `max`). */
export function rayLength(tiles, w, h, x, y, ang, max) {
  const cx = Math.cos(ang);
  const cy = Math.sin(ang);
  for (let d = STEP / 2; d < max; d += STEP / 2) {
    const tx = Math.floor(x + cx * d);
    const ty = Math.floor(y + cy * d);
    if (tx < 0 || ty < 0 || tx >= w || ty >= h || OPAQUE[tiles[ty * w + tx]]) return d;
  }
  return max;
}
