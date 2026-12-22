// Procedural characters (no frame art): Alex, the Warden and Milo. Silhouette first, readable at 24 px.
// Animation = squash and stretch, walk bob, lantern swing, hood sway; the facing flips features.
import { P, mix, alpha, OUT, lineW, ellipse, fillOutline } from './art.js';
import { drawCharacterOverride } from './override.js';

// A tone helper: `dim` (0..1) darkens everything toward the void so Alex becomes a silhouette in the dark (M16).
const tone = (hex, dim) => (dim > 0.01 ? mix(hex, P.void, dim) : hex);

/**
 * Alex. (x, y) is the point between his feet in pixels, `s` the tile size.
 * face: 'down' | 'up' | 'side' with `flip` (-1 left, 1 right). walk: seconds of walking (drives the cycle).
 */
export function drawAlex(ctx, x, y, s, o) {
  const { fx, fy, walk, moving, dim = 0, t = 0 } = o;
  if (drawCharacterOverride(ctx, 'alex', x, y, s, fx < 0 ? -1 : 1, 1 - dim * 0.6)) return;
  const lw = lineW(s);
  const u = s;
  const face = fy < 0 && fx === 0 ? 'up' : fx !== 0 ? 'side' : 'down';
  const flip = fx < 0 ? -1 : 1;
  const ph = walk * 9;
  const bob = moving ? Math.abs(Math.sin(ph)) * u * 0.06 : Math.sin(t * 2.2) * u * 0.012;
  const sq = moving ? 1 + Math.sin(ph * 2) * 0.05 : 1 + Math.sin(t * 2.2) * 0.015;
  const blue = tone(P.alex, dim);
  const blueDark = tone(mix(P.alex, P.void, 0.42), dim);
  const skin = tone(P.skin, dim);
  const pack = tone(P.woodMid, dim);
  const boot = tone(P.shadow, dim);
  ctx.save();
  ctx.translate(x, y);
  // ground shadow
  ctx.fillStyle = alpha(P.void, 0.38 * (1 - dim * 0.5));
  ellipse(ctx, 0, u * 0.02, u * 0.3, u * 0.1);
  ctx.fill();
  ctx.scale(flip, 1);
  // legs (short)
  const step = moving ? Math.sin(ph) : 0;
  for (const side of [-1, 1]) {
    const lift = moving ? Math.max(0, Math.sin(ph + (side > 0 ? Math.PI : 0))) * u * 0.07 : 0;
    ctx.beginPath();
    ctx.roundRect(side * u * 0.1 - u * 0.065 + (face === 'side' ? step * side * u * 0.05 : 0), -u * 0.17 - lift, u * 0.13, u * 0.17, u * 0.04);
    fillOutline(ctx, boot, lw * 0.9);
  }
  ctx.translate(0, -bob);
  ctx.scale(1, sq);
  // backpack (on the back: visible from the side and from the front edge, covers the body from behind)
  if (face !== 'down') {
    ctx.beginPath();
    ctx.roundRect(face === 'side' ? -u * 0.4 : -u * 0.19, -u * 0.5, face === 'side' ? u * 0.2 : u * 0.38, u * 0.3, u * 0.06);
    fillOutline(ctx, pack, lw);
  } else {
    // straps peeking at the shoulders
    ctx.fillStyle = pack;
    ctx.fillRect(-u * 0.3, -u * 0.38, u * 0.08, u * 0.16);
    ctx.fillRect(u * 0.22, -u * 0.38, u * 0.08, u * 0.16);
  }
  // body (rounded hoodie)
  ctx.beginPath();
  ctx.roundRect(-u * 0.24, -u * 0.5, u * 0.48, u * 0.36, u * 0.14);
  fillOutline(ctx, blue, lw);
  // pocket
  if (face === 'down') {
    ctx.fillStyle = blueDark;
    ctx.beginPath();
    ctx.roundRect(-u * 0.12, -u * 0.3, u * 0.24, u * 0.1, u * 0.04);
    ctx.fill();
  }
  // hood: big, with a tip that sways opposite to the walk
  const sway = moving ? Math.sin(ph) * u * 0.05 : Math.sin(t * 1.6) * u * 0.015;
  ctx.beginPath();
  ctx.arc(0, -u * 0.64, u * 0.3, 0, Math.PI * 2);
  fillOutline(ctx, blue, lw);
  if (face !== 'up') {
    // hood tip behind the head
    ctx.beginPath();
    ctx.moveTo(-u * 0.22, -u * 0.8);
    ctx.quadraticCurveTo(-u * 0.38 - sway, -u * 0.86, -u * 0.34 - sway, -u * 0.66);
    ctx.quadraticCurveTo(-u * 0.3, -u * 0.74, -u * 0.22, -u * 0.62);
    ctx.closePath();
    fillOutline(ctx, blue, lw * 0.9);
    // face opening
    ctx.beginPath();
    if (face === 'side') ellipse(ctx, u * 0.1, -u * 0.62, u * 0.17, u * 0.17);
    else ellipse(ctx, 0, -u * 0.6, u * 0.2, u * 0.18);
    fillOutline(ctx, skin, lw * 0.9);
    // eyes
    ctx.fillStyle = OUT;
    if (face === 'side') {
      ctx.fillRect(u * 0.15, -u * 0.66, u * 0.045, u * 0.08);
    } else {
      ctx.fillRect(-u * 0.09, -u * 0.64, u * 0.045, u * 0.08);
      ctx.fillRect(u * 0.045, -u * 0.64, u * 0.045, u * 0.08);
    }
  } else {
    // back of the hood: a seam
    ctx.strokeStyle = blueDark;
    ctx.lineWidth = lw * 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -u * 0.92);
    ctx.lineTo(0, -u * 0.64);
    ctx.stroke();
  }
  ctx.restore();
}

/** The Warden: bulky, helmet, ring of keys on the belt, lantern with its own swing. */
export function drawWarden(ctx, x, y, s, o) {
  const { ang, walk, moving, chase = false, t = 0, lanternOn = true } = o;
  if (drawCharacterOverride(ctx, 'warden', x, y, s, Math.cos(ang) < 0 ? -1 : 1)) return;
  const lw = lineW(s);
  const u = s;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const face = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'up' : 'down') : 'side';
  const flip = dx < 0 ? -1 : 1;
  const ph = walk * (chase ? 12 : 7);
  const bob = moving ? Math.abs(Math.sin(ph)) * u * 0.05 : Math.sin(t * 1.5) * u * 0.01;
  const lean = chase && moving ? u * 0.05 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = alpha(P.void, 0.42);
  ellipse(ctx, 0, u * 0.02, u * 0.38, u * 0.12);
  ctx.fill();
  ctx.scale(flip, 1);
  const uniform = P.shadow;
  const trim = P.stoneDark;
  // legs
  for (const side of [-1, 1]) {
    const lift = moving ? Math.max(0, Math.sin(ph + (side > 0 ? Math.PI : 0))) * u * 0.08 : 0;
    ctx.beginPath();
    ctx.roundRect(side * u * 0.13 - u * 0.08, -u * 0.22 - lift, u * 0.16, u * 0.22, u * 0.04);
    fillOutline(ctx, P.navy, lw);
  }
  ctx.translate(lean, -bob);
  // lantern swing (pendulum, lags the walk) on the facing side
  const swing = (moving ? Math.sin(ph + 0.6) * 0.5 : Math.sin(t * 1.9) * 0.1) + (face === 'side' ? 0.1 : 0);
  const lx = face === 'side' ? u * 0.38 : u * 0.34;
  const ly = -u * 0.46;
  // body
  ctx.beginPath();
  ctx.roundRect(-u * 0.34, -u * 0.64, u * 0.68, u * 0.46, u * 0.14);
  fillOutline(ctx, uniform, lw);
  // trim + belt + keys
  ctx.fillStyle = trim;
  ctx.fillRect(-u * 0.34 + lw, -u * 0.58, u * 0.68 - 2 * lw, u * 0.07);
  ctx.fillStyle = P.woodDark;
  ctx.fillRect(-u * 0.33, -u * 0.34, u * 0.66, u * 0.08);
  if (face !== 'up') {
    ctx.fillStyle = P.gold;
    ctx.fillRect(-u * 0.26 + Math.sin(ph * 2) * u * 0.01, -u * 0.27, u * 0.05, u * 0.11);
    ctx.fillRect(-u * 0.2 + Math.sin(ph * 2 + 1) * u * 0.01, -u * 0.27, u * 0.05, u * 0.09);
    ctx.beginPath();
    ctx.arc(-u * 0.22, -u * 0.31, u * 0.06, 0, Math.PI * 2);
    ctx.strokeStyle = P.gold;
    ctx.lineWidth = lw * 0.7;
    ctx.stroke();
  }
  // head + helmet
  if (face !== 'up') {
    ctx.beginPath();
    ctx.arc(face === 'side' ? u * 0.04 : 0, -u * 0.74, u * 0.17, 0, Math.PI * 2);
    fillOutline(ctx, mix(P.skin, P.shadow, 0.55), lw * 0.9);
  }
  ctx.beginPath();
  ctx.arc(face === 'side' ? -u * 0.02 : 0, -u * 0.8, u * 0.26, Math.PI, 0);
  ctx.lineTo(u * 0.26 - (face === 'side' ? u * 0.02 : 0), -u * 0.74);
  ctx.lineTo(-u * 0.26 - (face === 'side' ? u * 0.02 : 0), -u * 0.74);
  ctx.closePath();
  fillOutline(ctx, P.stoneMid, lw);
  ctx.fillStyle = trim;
  ctx.fillRect(-u * 0.3, -u * 0.76, u * 0.6, u * 0.06);
  if (face !== 'up') {
    ctx.fillStyle = OUT;
    if (face === 'side') ctx.fillRect(u * 0.1, -u * 0.72, u * 0.04, u * 0.06);
    else {
      ctx.fillRect(-u * 0.08, -u * 0.71, u * 0.04, u * 0.06);
      ctx.fillRect(u * 0.04, -u * 0.71, u * 0.04, u * 0.06);
    }
  }
  // lantern
  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(swing * 0.5);
  ctx.strokeStyle = P.woodDark;
  ctx.lineWidth = lw * 0.8;
  ctx.beginPath();
  ctx.moveTo(0, -u * 0.12);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-u * 0.08, 0, u * 0.16, u * 0.2, u * 0.03);
  fillOutline(ctx, lanternOn ? P.gold : P.stoneDark, lw * 0.9);
  if (lanternOn) {
    ctx.fillStyle = P.cream;
    ctx.fillRect(-u * 0.04, u * 0.04, u * 0.08, u * 0.1);
  }
  ctx.restore();
  ctx.restore();
}

/** Milo, a small grey mouse. */
export function drawMilo(ctx, x, y, s, o) {
  const { face = 1, run = false, t = 0, runT = 0 } = o;
  if (drawCharacterOverride(ctx, 'milo', x, y, s * 0.5, face)) return;
  const lw = lineW(s) * 0.8;
  const u = s;
  const hop = run ? Math.abs(Math.sin(runT * 26)) * u * 0.06 : Math.abs(Math.sin(t * 5)) * u * 0.008;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = alpha(P.void, 0.35);
  ellipse(ctx, 0, u * 0.01, u * 0.17, u * 0.05);
  ctx.fill();
  ctx.scale(face, 1);
  ctx.translate(0, -hop);
  // tail (curved)
  ctx.strokeStyle = OUT;
  ctx.lineWidth = lw * 2.2;
  ctx.lineCap = 'round';
  const wag = Math.sin((run ? runT * 30 : t * 3)) * u * 0.05;
  ctx.beginPath();
  ctx.moveTo(-u * 0.14, -u * 0.1);
  ctx.quadraticCurveTo(-u * 0.3, -u * 0.04 + wag, -u * 0.32, -u * 0.2 + wag);
  ctx.stroke();
  ctx.strokeStyle = P.stoneMid;
  ctx.lineWidth = lw * 1.1;
  ctx.stroke();
  // body
  ellipse(ctx, 0, -u * 0.11, u * 0.17, u * 0.11);
  fillOutline(ctx, P.stoneLight, lw);
  // head
  ellipse(ctx, u * 0.14, -u * 0.13, u * 0.09, u * 0.075);
  fillOutline(ctx, P.stoneLight, lw);
  // ears
  for (const [ex, ey] of [[u * 0.08, -u * 0.22], [u * 0.16, -u * 0.22]]) {
    ctx.beginPath();
    ctx.arc(ex, ey, u * 0.05, 0, Math.PI * 2);
    fillOutline(ctx, P.stoneLight, lw * 0.9);
    ctx.beginPath();
    ctx.arc(ex, ey, u * 0.022, 0, Math.PI * 2);
    ctx.fillStyle = P.skin;
    ctx.fill();
  }
  // eye + nose
  ctx.fillStyle = OUT;
  ctx.fillRect(u * 0.15, -u * 0.155, u * 0.02, u * 0.03);
  ctx.beginPath();
  ctx.arc(u * 0.225, -u * 0.125, u * 0.016, 0, Math.PI * 2);
  ctx.fillStyle = P.skin;
  ctx.fill();
  ctx.restore();
}

/** Suspicion icon above the Warden: "?" that fills while he is unsure, "!" when chasing. */
export function drawAlertIcon(ctx, x, y, s, state, susp, t) {
  const u = s;
  const r = u * 0.2;
  const chase = state === 'CHASE';
  const show = chase || susp > 0.02 || state === 'SEARCH' || state === 'INVESTIGATE' || state === 'SUSPICIOUS';
  if (!show) return;
  const pop = chase ? 1 + Math.sin(t * 18) * 0.06 : 1;
  ctx.save();
  ctx.translate(x, y - u * 1.18);
  ctx.scale(pop, pop);
  const lw = lineW(s);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  fillOutline(ctx, chase ? P.alert : P.void, lw);
  if (!chase) {
    // fill level = suspicion
    const level = state === 'SEARCH' || state === 'INVESTIGATE' ? 0.5 : susp;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - lw * 0.4, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = level > 0.7 ? P.alert : P.torch;
    ctx.fillRect(-r, r - 2 * r * level, 2 * r, 2 * r * level);
    ctx.restore();
  }
  ctx.fillStyle = P.cream;
  ctx.font = `900 ${Math.round(r * 1.6)}px Nunito, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(chase ? '!' : '?', 0, r * 0.08);
  ctx.restore();
}
