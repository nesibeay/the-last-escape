// Drawing toolkit for the "Lantern Noir" look: flat fills, one dark outline weight, seeded hand-wobble.
// Everything here is deterministic (seeded) so the art is identical on every run and every device.
import { PALETTE as P, mix, alpha } from './palette.js';
import { getOverride } from './override.js';
import { hash2 } from '../sim/rng.js';
import { CONFIG } from '../config.js';

export { P, mix, alpha };
export const OUT = P.void;

/** Deterministic jitter in [-amp, amp]. */
export const wob = (seed, i, amp) => (hash2(seed, i, 7) - 0.5) * 2 * amp;

export const lineW = (s) => Math.max(1.5, s * CONFIG.render.outline);
export const wobAmp = (s) => s * CONFIG.render.wobble;

/** Path of a hand-wobbled rectangle: every edge is subdivided and each vertex nudged by seeded noise. */
export function wobblyRect(ctx, x, y, w, h, seed, amp, step = 0) {
  const st = step || Math.max(8, amp * 7);
  const nx = Math.max(1, Math.round(w / st));
  const ny = Math.max(1, Math.round(h / st));
  let i = 0;
  const pt = (px, py, first) => {
    const jx = wob(seed, i++, amp);
    const jy = wob(seed, i++, amp);
    if (first) ctx.moveTo(px + jx, py + jy);
    else ctx.lineTo(px + jx, py + jy);
  };
  ctx.beginPath();
  for (let k = 0; k < nx; k++) pt(x + (w * k) / nx, y, k === 0);
  for (let k = 0; k < ny; k++) pt(x + w, y + (h * k) / ny, false);
  for (let k = 0; k < nx; k++) pt(x + w - (w * k) / nx, y + h, false);
  for (let k = 0; k < ny; k++) pt(x, y + h - (h * k) / ny, false);
  ctx.closePath();
}

/** A wobbly closed polygon from [x, y, x, y, ...]. */
export function wobblyPoly(ctx, pts, seed, amp) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i] + wob(seed, i, amp);
    const y = pts[i + 1] + wob(seed, i + 1, amp);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function fillOutline(ctx, fill, lw, outline = OUT) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = outline;
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.stroke();
}

export function ellipse(ctx, cx, cy, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
}

/** Offscreen canvas with a draw callback (used for the sprite cache). */
export function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

const sprites = new Map();
/** Cached sprite: drawn once per (name, size) and re-used every frame. */
export function sprite(name, size, draw, wMul = 1, hMul = 1) {
  const ov = getOverride(name);
  const key = `${name}@${size}`;
  let c = sprites.get(key);
  if (!c) {
    c = makeCanvas(size * wMul, size * hMul);
    if (ov) c.getContext('2d').drawImage(ov, 0, 0, c.width, c.height);
    else draw(c.getContext('2d'), size);
    sprites.set(key, c);
  }
  return c;
}
export const clearSprites = () => sprites.clear();

// ---- materials: max 3 tones each ---------------------------------------------------------------------
export const WOOD = { light: mix(P.woodMid, P.warm, 0.28), mid: P.woodMid, dark: P.woodDark };
export const STONE = { light: P.stoneLight, mid: P.stoneMid, dark: P.stoneDark };
export const FLOOR_TONES = [P.navy, mix(P.navy, P.shadow, 0.55), mix(P.navy, P.stoneDark, 0.22)];

// ---- props (drawn into a sprite of size s x s, origin top-left) ----------------------------------------
export function drawCrate(ctx, s) {
  const lw = lineW(s);
  const a = wobAmp(s);
  const m = s * 0.1;
  wobblyRect(ctx, m, m + s * 0.06, s - 2 * m, s - 2 * m - s * 0.04, 11, a);
  fillOutline(ctx, WOOD.mid, lw);
  // lid (lighter top face)
  wobblyRect(ctx, m, m + s * 0.06, s - 2 * m, s * 0.3, 12, a * 0.8);
  fillOutline(ctx, WOOD.light, lw);
  // planks + brackets
  ctx.strokeStyle = WOOD.dark;
  ctx.lineWidth = lw * 0.9;
  ctx.beginPath();
  ctx.moveTo(m + s * 0.04, s * 0.5);
  ctx.lineTo(s - m - s * 0.04, s * 0.5);
  ctx.moveTo(s * 0.5, s * 0.5);
  ctx.lineTo(s * 0.5, s - m - s * 0.04);
  ctx.moveTo(m + s * 0.06, s * 0.52);
  ctx.lineTo(s - m - s * 0.06, s - m - s * 0.05);
  ctx.stroke();
  ctx.fillStyle = WOOD.dark;
  for (const [x, y] of [[m + 2, m + s * 0.1], [s - m - s * 0.12, m + s * 0.1], [m + 2, s - m - s * 0.12], [s - m - s * 0.12, s - m - s * 0.12]]) ctx.fillRect(x, y, s * 0.09, s * 0.09);
}

export function drawBarrel(ctx, s) {
  const lw = lineW(s);
  ctx.beginPath();
  ctx.moveTo(s * 0.22, s * 0.2);
  ctx.quadraticCurveTo(s * 0.1, s * 0.55, s * 0.22, s * 0.9);
  ctx.lineTo(s * 0.78, s * 0.9);
  ctx.quadraticCurveTo(s * 0.9, s * 0.55, s * 0.78, s * 0.2);
  ctx.closePath();
  fillOutline(ctx, WOOD.mid, lw);
  // hoops
  ctx.strokeStyle = WOOD.dark;
  ctx.lineWidth = lw * 1.1;
  for (const y of [0.4, 0.72]) {
    ctx.beginPath();
    ctx.moveTo(s * (0.14 + (y > 0.5 ? 0.02 : 0.0)), s * y);
    ctx.lineTo(s * (0.86 - (y > 0.5 ? 0.02 : 0.0)), s * y);
    ctx.stroke();
  }
  // lid
  ellipse(ctx, s * 0.5, s * 0.22, s * 0.28, s * 0.13);
  fillOutline(ctx, WOOD.light, lw);
  ellipse(ctx, s * 0.5, s * 0.22, s * 0.14, s * 0.06);
  ctx.fillStyle = WOOD.dark;
  ctx.fill();
}

export function drawBunk(ctx, s) {
  const lw = lineW(s);
  const a = wobAmp(s);
  wobblyRect(ctx, s * 0.08, s * 0.14, s * 0.84, s * 0.74, 21, a);
  fillOutline(ctx, WOOD.dark, lw);
  wobblyRect(ctx, s * 0.14, s * 0.2, s * 0.72, s * 0.6, 22, a);
  fillOutline(ctx, P.shadow, lw); // blanket
  wobblyRect(ctx, s * 0.16, s * 0.22, s * 0.22, s * 0.56, 23, a * 0.6);
  fillOutline(ctx, P.cream, lw * 0.8); // pillow
  ctx.strokeStyle = mix(P.shadow, P.void, 0.5);
  ctx.lineWidth = lw * 0.7;
  ctx.beginPath();
  ctx.moveTo(s * 0.5, s * 0.3);
  ctx.lineTo(s * 0.5, s * 0.72);
  ctx.moveTo(s * 0.66, s * 0.3);
  ctx.lineTo(s * 0.66, s * 0.72);
  ctx.stroke();
}

export function drawChest(ctx, s, open = false) {
  const lw = lineW(s);
  const a = wobAmp(s);
  // body
  wobblyRect(ctx, s * 0.12, s * 0.42, s * 0.76, s * 0.44, 31, a);
  fillOutline(ctx, WOOD.mid, lw);
  ctx.fillStyle = WOOD.dark;
  ctx.fillRect(s * 0.12 + lw, s * 0.74, s * 0.76 - 2 * lw, s * 0.1);
  if (open) {
    // glow inside + tilted lid
    wobblyRect(ctx, s * 0.18, s * 0.42, s * 0.64, s * 0.14, 32, a * 0.5);
    fillOutline(ctx, P.gold, lw * 0.8);
    ctx.save();
    ctx.translate(s * 0.5, s * 0.42);
    wobblyRect(ctx, -s * 0.38, -s * 0.3, s * 0.76, s * 0.26, 33, a);
    fillOutline(ctx, WOOD.light, lw);
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.moveTo(s * 0.1, s * 0.46);
    ctx.quadraticCurveTo(s * 0.5, s * 0.08, s * 0.9, s * 0.46);
    ctx.closePath();
    fillOutline(ctx, WOOD.light, lw);
    // gold bands + lock
    ctx.strokeStyle = P.gold;
    ctx.lineWidth = lw * 1.3;
    for (const x of [0.3, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(s * x, s * 0.26);
      ctx.lineTo(s * x, s * 0.86);
      ctx.stroke();
    }
    wobblyRect(ctx, s * 0.43, s * 0.4, s * 0.14, s * 0.16, 34, a * 0.4);
    fillOutline(ctx, P.gold, lw * 0.8);
  }
}

/** Prison bars over a dark opening. */
export function drawBars(ctx, s) {
  const lw = lineW(s);
  ctx.fillStyle = mix(P.void, P.navy, 0.4);
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = STONE.dark;
  ctx.fillRect(0, 0, s, s * 0.12);
  ctx.fillRect(0, s * 0.88, s, s * 0.12);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = lw;
  ctx.strokeRect(lw / 2, lw / 2, s - lw, s - lw);
  for (let i = 0; i < 3; i++) {
    const x = s * (0.22 + i * 0.28);
    ctx.fillStyle = STONE.mid;
    ctx.fillRect(x - s * 0.045, 0, s * 0.09, s);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = lw * 0.7;
    ctx.strokeRect(x - s * 0.045, 0, s * 0.09, s);
    ctx.fillStyle = STONE.light;
    ctx.fillRect(x - s * 0.02, s * 0.05, s * 0.02, s * 0.9);
  }
}

/** Torch sconce (no flame): bracket + stick, offset toward the side it shines on. */
export function drawSconce(ctx, s, lit = true) {
  const lw = lineW(s);
  ctx.fillStyle = STONE.dark;
  wobblyRect(ctx, s * 0.38, s * 0.5, s * 0.24, s * 0.3, 41, wobAmp(s) * 0.5);
  fillOutline(ctx, STONE.dark, lw);
  ctx.beginPath();
  ctx.moveTo(s * 0.42, s * 0.52);
  ctx.lineTo(s * 0.46, s * 0.2);
  ctx.lineTo(s * 0.54, s * 0.2);
  ctx.lineTo(s * 0.58, s * 0.52);
  ctx.closePath();
  fillOutline(ctx, WOOD.dark, lw);
  if (!lit) {
    ctx.fillStyle = P.void;
    ctx.fillRect(s * 0.44, s * 0.16, s * 0.12, s * 0.07);
  }
}

export function drawKeySprite(ctx, s) {
  // key lying on the floor, slightly rotated
  ctx.save();
  ctx.translate(s / 2, s / 2);
  ctx.rotate(-0.5);
  const lw = lineW(s);
  ctx.beginPath();
  ctx.rect(-s * 0.1, -s * 0.045, s * 0.44, s * 0.09);
  fillOutline(ctx, P.gold, lw);
  ctx.beginPath();
  ctx.rect(s * 0.22, s * 0.04, s * 0.07, s * 0.14);
  fillOutline(ctx, P.gold, lw * 0.8);
  ctx.beginPath();
  ctx.rect(s * 0.1, s * 0.04, s * 0.06, s * 0.1);
  fillOutline(ctx, P.gold, lw * 0.8);
  ctx.beginPath();
  ctx.arc(-s * 0.2, 0, s * 0.15, 0, Math.PI * 2);
  fillOutline(ctx, P.gold, lw);
  ctx.beginPath();
  ctx.arc(-s * 0.2, 0, s * 0.055, 0, Math.PI * 2);
  ctx.fillStyle = OUT;
  ctx.fill();
  ctx.restore();
}

/** Exit door sprite; `open` 0..1 swings the leaves apart to show warm light beyond. */
export function drawDoor(ctx, s, open, locked) {
  const lw = lineW(s);
  const w = s * 0.86;
  const x0 = (s - w) / 2;
  const top = s * 0.08;
  const h = s * 0.92;
  // archway
  ctx.beginPath();
  ctx.moveTo(x0, top + h);
  ctx.lineTo(x0, top + s * 0.3);
  ctx.quadraticCurveTo(x0, top, s / 2, top);
  ctx.quadraticCurveTo(x0 + w, top, x0 + w, top + s * 0.3);
  ctx.lineTo(x0 + w, top + h);
  ctx.closePath();
  fillOutline(ctx, open > 0.02 ? P.warm : P.void, lw);
  if (open > 0.02) {
    ctx.fillStyle = P.gold;
    ctx.fillRect(s * 0.42, top + s * 0.2, s * 0.16, h - s * 0.2);
  }
  // leaves
  const leaf = (flip) => {
    const lw2 = (w / 2) * (1 - open * 0.92);
    const lx = flip ? x0 + w - lw2 : x0;
    ctx.beginPath();
    ctx.rect(lx, top + s * 0.14, lw2, h - s * 0.14);
    fillOutline(ctx, WOOD.mid, lw);
    ctx.fillStyle = WOOD.dark;
    ctx.fillRect(lx + lw2 * 0.15, top + s * 0.14, lw2 * 0.1, h - s * 0.14);
    ctx.fillRect(lx + lw2 * 0.6, top + s * 0.14, lw2 * 0.1, h - s * 0.14);
    ctx.fillStyle = STONE.mid;
    ctx.fillRect(lx, top + s * 0.4, lw2, s * 0.07);
    ctx.fillRect(lx, top + s * 0.74, lw2, s * 0.07);
  };
  if (open < 0.99) {
    leaf(false);
    leaf(true);
  }
  if (locked) {
    // padlock
    ctx.strokeStyle = OUT;
    ctx.lineWidth = lw * 2.3;
    ctx.beginPath();
    ctx.arc(s / 2, s * 0.5, s * 0.075, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = P.gold;
    ctx.lineWidth = lw * 1.1;
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(s * 0.42, s * 0.5, s * 0.16, s * 0.14);
    fillOutline(ctx, P.gold, lw);
    ctx.fillStyle = OUT;
    ctx.fillRect(s * 0.49, s * 0.54, s * 0.02, s * 0.06);
  }
}
