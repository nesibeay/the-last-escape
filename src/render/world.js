// Static world layer: flagstone floors (seeded variation, cracks, damp patches) and 2.5D wall slabs.
// Drawn once per level and scale into an offscreen canvas.
import { TILE } from '../sim/grid.js';
import { hash2 } from '../sim/rng.js';
import { CONFIG } from '../config.js';
import { P, mix, alpha, OUT, lineW, wobAmp, wobblyRect, fillOutline, makeCanvas, FLOOR_TONES, STONE, drawBars } from './art.js';

const WALLISH = new Set([TILE.WALL, TILE.TORCH, TILE.SECRET, TILE.EXIT, TILE.EXIT_OPEN]);

export const isWallish = (t) => WALLISH.has(t);

function tileAt(tiles, w, h, x, y) {
  if (x < 0 || y < 0 || x >= w || y >= h) return TILE.WALL;
  return tiles[y * w + x];
}

function drawFloor(ctx, x, y, s, tx, ty) {
  const lw = lineW(s);
  const tone = FLOOR_TONES[Math.floor(hash2(tx, ty, 1) * 3)];
  ctx.fillStyle = OUT;
  ctx.fillRect(x, y, s, s);
  const inset = lw * 0.55;
  wobblyRect(ctx, x + inset, y + inset, s - 2 * inset, s - 2 * inset, tx * 131 + ty * 17, wobAmp(s) * 0.7);
  ctx.fillStyle = tone;
  ctx.fill();
  // slab highlight: one flat lighter strip along the top-left edge
  ctx.fillStyle = mix(tone, P.stoneDark, 0.25);
  ctx.fillRect(x + inset * 2, y + inset * 2, s - inset * 4, Math.max(1, s * 0.04));
  // seeded crack
  if (hash2(tx, ty, 2) < 0.2) {
    ctx.strokeStyle = alpha(P.void, 0.7);
    ctx.lineWidth = Math.max(1, s * 0.02);
    ctx.beginPath();
    let cx = x + s * (0.2 + hash2(tx, ty, 3) * 0.6);
    let cy = y + s * 0.12;
    ctx.moveTo(cx, cy);
    for (let i = 0; i < 4; i++) {
      cx += s * (hash2(tx, ty, 10 + i) - 0.5) * 0.28;
      cy += s * 0.18;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }
  // damp patch (the palette has no green, so "moss" is a darker purple stain)
  if (hash2(tx, ty, 4) < 0.14) {
    ctx.fillStyle = alpha(P.shadow, 0.5);
    const px = x + s * (0.25 + hash2(tx, ty, 5) * 0.5);
    const py = y + s * (0.3 + hash2(tx, ty, 6) * 0.5);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(px + (hash2(tx, ty, 20 + i) - 0.5) * s * 0.3, py + (hash2(tx, ty, 30 + i) - 0.5) * s * 0.2, s * (0.05 + hash2(tx, ty, 40 + i) * 0.07), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWall(ctx, x, y, s, tx, ty, tiles, w, h, secret) {
  const lw = lineW(s);
  const f = CONFIG.render.wallFront;
  const open = (dx, dy) => !isWallish(tileAt(tiles, w, h, tx + dx, ty + dy));
  const oN = open(0, -1);
  const oE = open(1, 0);
  const oS = open(0, 1);
  const oW = open(-1, 0);
  const fh = oS ? s * f : 0;
  const topH = s - fh;
  // top face
  ctx.fillStyle = STONE.mid;
  ctx.fillRect(x, y, s, topH + (oS ? 0 : 0));
  // slab seams on the top face (seeded, deterministic)
  ctx.strokeStyle = alpha(P.void, 0.28);
  ctx.lineWidth = Math.max(1, lw * 0.5);
  ctx.beginPath();
  const seam = 0.35 + hash2(tx, ty, 50) * 0.3;
  ctx.moveTo(x + s * seam, y + 2);
  ctx.lineTo(x + s * seam, y + topH - 2);
  ctx.stroke();
  // lit rim where the top face meets open floor
  ctx.fillStyle = STONE.light;
  if (oN) ctx.fillRect(x, y, s, Math.max(2, s * 0.1));
  if (oW) ctx.fillRect(x, y, Math.max(2, s * 0.08), topH);
  if (oE) {
    ctx.fillStyle = STONE.dark;
    ctx.fillRect(x + s - Math.max(2, s * 0.08), y, Math.max(2, s * 0.08), topH);
  }
  // front face
  if (oS) {
    ctx.fillStyle = STONE.dark;
    ctx.fillRect(x, y + topH, s, fh);
    ctx.strokeStyle = alpha(P.void, 0.55);
    ctx.lineWidth = Math.max(1, lw * 0.6);
    ctx.beginPath();
    ctx.moveTo(x, y + topH + fh * 0.5);
    ctx.lineTo(x + s, y + topH + fh * 0.5);
    const j = 0.25 + hash2(tx, ty, 51) * 0.5;
    ctx.moveTo(x + s * j, y + topH);
    ctx.lineTo(x + s * j, y + topH + fh * 0.5);
    ctx.moveTo(x + s * ((j + 0.5) % 1), y + topH + fh * 0.5);
    ctx.lineTo(x + s * ((j + 0.5) % 1), y + s);
    ctx.stroke();
    // contact shadow on the floor under the front face is added by the lightmap/ambient
  }
  // outlines on edges that border open floor
  ctx.strokeStyle = OUT;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (oN) {
    ctx.moveTo(x, y);
    ctx.lineTo(x + s, y);
  }
  if (oW) {
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + s - (oS ? 0 : 0));
  }
  if (oE) {
    ctx.moveTo(x + s, y);
    ctx.lineTo(x + s, y + s);
  }
  if (oS) {
    ctx.moveTo(x, y + s);
    ctx.lineTo(x + s, y + s);
    ctx.moveTo(x, y + topH);
    ctx.lineTo(x + s, y + topH);
  }
  ctx.stroke();
  // inner corners: a wall whose N and W neighbours are walls but the diagonal is open gets a notch
  if (!oN && !oW && open(-1, -1)) {
    ctx.fillStyle = STONE.light;
    ctx.fillRect(x, y, Math.max(2, s * 0.08), Math.max(2, s * 0.1));
  }
  if (secret) {
    // five scratched tally marks on the stone: a hint, not a spoiler
    ctx.strokeStyle = alpha(P.cream, 0.8);
    ctx.lineWidth = Math.max(1.2, lw * 0.5);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.moveTo(x + s * (0.24 + i * 0.1), y + topH * 0.3);
      ctx.lineTo(x + s * (0.24 + i * 0.1), y + topH * 0.72);
    }
    ctx.moveTo(x + s * 0.18, y + topH * 0.68);
    ctx.lineTo(x + s * 0.66, y + topH * 0.34);
    ctx.stroke();
  }
}

/** Build the static layer for a level at `s` pixels per tile. */
export function buildWorldLayer(sim, s) {
  const { w, h } = sim;
  const c = makeCanvas(w * s, h * s);
  const ctx = c.getContext('2d');
  ctx.fillStyle = OUT;
  ctx.fillRect(0, 0, w * s, h * s);
  const tiles = sim.tiles;
  // floors first, walls second so wall fronts are never overdrawn by floor
  for (let ty = 0; ty < h; ty++) {
    for (let tx = 0; tx < w; tx++) {
      const t = tiles[ty * w + tx];
      if (!isWallish(t)) drawFloor(ctx, tx * s, ty * s, s, tx, ty);
    }
  }
  for (let ty = 0; ty < h; ty++) {
    for (let tx = 0; tx < w; tx++) {
      const t = tiles[ty * w + tx];
      if (isWallish(t)) drawWall(ctx, tx * s, ty * s, s, tx, ty, tiles, w, h, t === TILE.SECRET);
    }
  }
  // bars are drawn at their tile position
  for (let ty = 0; ty < h; ty++) {
    for (let tx = 0; tx < w; tx++) {
      if (tiles[ty * w + tx] === TILE.BARS) {
        ctx.save();
        ctx.translate(tx * s, ty * s);
        drawBars(ctx, s);
        ctx.restore();
      }
    }
  }
  return c;
}
