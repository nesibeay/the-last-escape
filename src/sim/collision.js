// Axis-separated AABB movement against the tile grid, with a small corner-assist.
import { SOLID } from './grid.js';

const EPS = 1e-4;

function boxHitsSolid(tiles, w, h, cx, cy, r) {
  const x0 = Math.floor(cx - r);
  const x1 = Math.floor(cx + r - EPS);
  const y0 = Math.floor(cy - r);
  const y1 = Math.floor(cy + r - EPS);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (tx < 0 || ty < 0 || tx >= w || ty >= h) return true;
      if (SOLID[tiles[ty * w + tx]]) return true;
    }
  }
  return false;
}

export const collide = boxHitsSolid;

/**
 * Move `body` ({x, y}) by (dx, dy) in one axis (the other must be 0).
 * Returns true if the move was blocked (fully or partly) by a wall.
 * `assist` > 0 nudges the body sideways around a corner when the miss is small.
 */
export function moveBody(body, tiles, w, h, r, dx, dy, assist) {
  let blocked = false;
  if (dx !== 0) {
    const nx = body.x + dx;
    if (!boxHitsSolid(tiles, w, h, nx, body.y, r)) {
      body.x = nx;
    } else {
      blocked = true;
      const edge = dx > 0 ? Math.floor(nx + r - EPS) - r - EPS : Math.floor(nx - r) + 1 + r + EPS;
      // slide side-ways around a corner if the miss is small
      const nudge = findNudge(body, tiles, w, h, r, nx, body.y, assist, true);
      if (nudge !== 0) {
        const step = Math.min(Math.abs(nudge), Math.abs(dx)) * Math.sign(nudge);
        if (!boxHitsSolid(tiles, w, h, body.x, body.y + step, r)) body.y += step;
        blocked = false;
      } else body.x = edge;
    }
  }
  if (dy !== 0) {
    const ny = body.y + dy;
    if (!boxHitsSolid(tiles, w, h, body.x, ny, r)) {
      body.y = ny;
    } else {
      blocked = true;
      const edge = dy > 0 ? Math.floor(ny + r - EPS) - r - EPS : Math.floor(ny - r) + 1 + r + EPS;
      const nudge = findNudge(body, tiles, w, h, r, body.x, ny, assist, false);
      if (nudge !== 0) {
        const step = Math.min(Math.abs(nudge), Math.abs(dy)) * Math.sign(nudge);
        if (!boxHitsSolid(tiles, w, h, body.x + step, body.y, r)) body.x += step;
        blocked = false;
      } else body.y = edge;
    }
  }
  return blocked;
}

// Smallest perpendicular shift (<= assist) that makes the blocked box fit; 0 if none.
function findNudge(body, tiles, w, h, r, tx, ty, assist, horizontal) {
  if (assist <= 0) return 0;
  for (let s = 0.04; s <= assist + 1e-9; s += 0.04) {
    for (let k = 0; k < 2; k++) {
      const sign = k === 0 ? 1 : -1;
      const px = horizontal ? tx : tx + sign * s;
      const py = horizontal ? ty + sign * s : ty;
      if (!boxHitsSolid(tiles, w, h, px, py, r)) return sign * s;
    }
  }
  return 0;
}
