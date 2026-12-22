// Small code-drawn icons (HUD, level select, end card). Flat fills, dark outline, palette only.
import { PALETTE as P } from './palette.js';

function outline(ctx, size, fill) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.5, size * 0.09);
  ctx.strokeStyle = P.void;
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.stroke();
}

/** A key, pointing right. (cx, cy) is the centre; `size` the overall width. */
export function drawKey(ctx, cx, cy, size, fill = P.gold, ring = P.void) {
  const s = size;
  ctx.save();
  ctx.translate(cx, cy);
  // shaft + teeth
  ctx.beginPath();
  ctx.rect(-s * 0.12, -s * 0.07, s * 0.58, s * 0.14);
  outline(ctx, s, fill);
  ctx.beginPath();
  ctx.rect(s * 0.3, s * 0.05, s * 0.1, s * 0.2);
  outline(ctx, s, fill);
  ctx.beginPath();
  ctx.rect(s * 0.15, s * 0.05, s * 0.08, s * 0.14);
  outline(ctx, s, fill);
  // bow
  ctx.beginPath();
  ctx.arc(-s * 0.26, 0, s * 0.22, 0, Math.PI * 2);
  outline(ctx, s, fill);
  ctx.beginPath();
  ctx.arc(-s * 0.26, 0, s * 0.09, 0, Math.PI * 2);
  ctx.fillStyle = ring;
  ctx.fill();
  ctx.restore();
}

export function drawStar(ctx, cx, cy, r, fill = P.gold) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  outline(ctx, r * 2, fill);
  ctx.restore();
}

export function drawSpeaker(ctx, cx, cy, size, muted) {
  const s = size;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(-s * 0.32, -s * 0.14);
  ctx.lineTo(-s * 0.14, -s * 0.14);
  ctx.lineTo(s * 0.08, -s * 0.32);
  ctx.lineTo(s * 0.08, s * 0.32);
  ctx.lineTo(-s * 0.14, s * 0.14);
  ctx.lineTo(-s * 0.32, s * 0.14);
  ctx.closePath();
  outline(ctx, s, P.cream);
  ctx.strokeStyle = muted ? P.alert : P.cream;
  ctx.lineWidth = Math.max(1.5, s * 0.08);
  ctx.beginPath();
  if (muted) {
    ctx.moveTo(s * 0.2, -s * 0.16);
    ctx.lineTo(s * 0.42, s * 0.16);
    ctx.moveTo(s * 0.42, -s * 0.16);
    ctx.lineTo(s * 0.2, s * 0.16);
  } else {
    ctx.arc(s * 0.08, 0, s * 0.24, -0.9, 0.9);
    ctx.moveTo(s * 0.08 + Math.cos(0.9) * s * 0.4, Math.sin(0.9) * s * 0.4);
    ctx.arc(s * 0.08, 0, s * 0.4, 0.9, -0.9, true);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawPause(ctx, cx, cy, size, playing = false) {
  const s = size;
  ctx.save();
  ctx.translate(cx, cy);
  if (playing) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.18, -s * 0.28);
    ctx.lineTo(s * 0.3, 0);
    ctx.lineTo(-s * 0.18, s * 0.28);
    ctx.closePath();
    outline(ctx, s, P.cream);
  } else {
    for (const x of [-0.2, 0.06]) {
      ctx.beginPath();
      ctx.rect(s * x, -s * 0.26, s * 0.14, s * 0.52);
      outline(ctx, s, P.cream);
    }
  }
  ctx.restore();
}

export function drawLock(ctx, cx, cy, size, fill = P.stoneMid) {
  const s = size;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, -s * 0.12, s * 0.2, Math.PI, 0);
  ctx.lineWidth = Math.max(2, s * 0.09);
  ctx.strokeStyle = P.void;
  ctx.stroke();
  ctx.beginPath();
  ctx.rect(-s * 0.28, -s * 0.12, s * 0.56, s * 0.42);
  outline(ctx, s, fill);
  ctx.beginPath();
  ctx.arc(0, s * 0.06, s * 0.06, 0, Math.PI * 2);
  ctx.fillStyle = P.void;
  ctx.fill();
  ctx.restore();
}

/** Paint an icon into a small <canvas> element (HUD buttons). */
export function paintIcon(canvas, fn, ...args) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const css = canvas.clientWidth || canvas.width / dpr || 32;
  canvas.width = Math.round(css * dpr);
  canvas.height = Math.round(css * dpr);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  fn(ctx, canvas.width / 2, canvas.height / 2, canvas.width * 0.8, ...args);
}
