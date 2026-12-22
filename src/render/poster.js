// Code-drawn poster: a silhouette fortress under a moon, one lit window, Alex tiny at the gate.
// Used for the title screen, the Open Graph card, the app icons and the deck. Palette only, seeded, deterministic.
import { PALETTE as P, alpha, mix } from './palette.js';
import { hash2 } from '../sim/rng.js';

function towerPath(ctx, x, base, w, h, crenel) {
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x, base - h);
  const n = Math.max(2, Math.round(w / crenel));
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const cx = x + i * step;
    if (i % 2 === 0) {
      ctx.lineTo(cx, base - h - crenel * 0.8);
      ctx.lineTo(cx + step, base - h - crenel * 0.8);
      ctx.lineTo(cx + step, base - h);
    } else {
      ctx.lineTo(cx + step, base - h);
    }
  }
  ctx.lineTo(x + w, base);
  ctx.closePath();
}

export function drawPoster(ctx, w, h, opts = {}) {
  const u = Math.min(w, h * 1.25) / 100; // layout unit
  const horizon = h * 0.72;
  // ---- sky ---------------------------------------------------------------------------------------------
  ctx.fillStyle = P.navy;
  ctx.fillRect(0, 0, w, h);
  const mx = w * (w > h ? 0.72 : 0.7);
  const my = h * (w > h ? 0.24 : 0.17);
  const mr = u * (w > h ? 6.5 : 9);
  const halo = ctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 7);
  halo.addColorStop(0, alpha(P.warm, 0.38));
  halo.addColorStop(0.4, alpha(P.shadow, 0.5));
  halo.addColorStop(1, alpha(P.shadow, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);
  // darken toward the edges (light only, never on objects)
  const vg = ctx.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.2, w / 2, h * 0.55, Math.hypot(w, h) * 0.6);
  vg.addColorStop(0, alpha(P.void, 0));
  vg.addColorStop(1, alpha(P.void, 0.7));
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
  // stars
  for (let i = 0; i < 90; i++) {
    const x = hash2(i, 1, 11) * w;
    const y = hash2(i, 2, 11) * horizon * 0.8;
    if (Math.hypot(x - mx, y - my) < mr * 2) continue;
    ctx.fillStyle = alpha(P.cream, 0.25 + hash2(i, 3, 11) * 0.55);
    const r = u * (0.08 + hash2(i, 4, 11) * 0.16);
    ctx.fillRect(x, y, r, r);
  }
  // moon (flat, with a few craters)
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, Math.PI * 2);
  ctx.fillStyle = P.cream;
  ctx.fill();
  ctx.fillStyle = alpha(P.stoneLight, 0.55);
  for (const [dx, dy, r] of [[-0.35, -0.2, 0.22], [0.25, 0.3, 0.17], [0.3, -0.35, 0.1], [-0.1, 0.45, 0.09]]) {
    ctx.beginPath();
    ctx.arc(mx + dx * mr, my + dy * mr, r * mr, 0, Math.PI * 2);
    ctx.fill();
  }
  // ---- hills ---------------------------------------------------------------------------------------------
  const hill = (base, amp, seed, col) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 10; x += 10) {
      const y = base - amp * (0.5 + 0.5 * Math.sin(x / w * 5.2 + seed) * Math.cos(x / w * 2.3 + seed * 2)) - amp * hash2(Math.floor(x / 10), seed, 3) * 0.15;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  hill(horizon - u * 2, u * 9, 1, mix(P.navy, P.shadow, 0.7));
  // ---- fortress (silhouette) ---------------------------------------------------------------------------
  const fx = w * 0.5;
  const base = horizon + u * 0.5;
  const sil = P.void;
  ctx.fillStyle = sil;
  const keepW = u * 30;
  // main curtain wall
  ctx.fillRect(fx - keepW * 0.95, base - u * 13, keepW * 1.9, u * 13.5);
  // crenellations on the wall
  for (let i = 0; i < 24; i++) ctx.fillRect(fx - keepW * 0.95 + i * (keepW * 1.9) / 24, base - u * 14.6, (keepW * 1.9) / 48, u * 1.7);
  // towers
  const tower = (cx, wid, hei) => {
    towerPath(ctx, cx - wid / 2, base, wid, hei, u * 1.6);
    ctx.fill();
  };
  tower(fx - keepW * 0.95, u * 7, u * 24);
  tower(fx + keepW * 0.95, u * 7, u * 22);
  tower(fx - keepW * 0.38, u * 6, u * 19);
  tower(fx + keepW * 0.42, u * 8, u * 30);
  // the keep with a pointed roof
  ctx.fillRect(fx - u * 6, base - u * 34, u * 12, u * 34);
  ctx.beginPath();
  ctx.moveTo(fx - u * 7.5, base - u * 34);
  ctx.lineTo(fx, base - u * 46);
  ctx.lineTo(fx + u * 7.5, base - u * 34);
  ctx.closePath();
  ctx.fill();
  // dark windows
  ctx.fillStyle = alpha(P.shadow, 0.9);
  for (const [dx, dy] of [[-0.9, 20], [0.9, 20], [-0.35, 26], [0.45, 27]]) ctx.fillRect(fx + dx * u * 3 - u * 0.4, base - u * dy, u * 0.8, u * 1.7);
  // the ONE lit window (warm, with a glow: light is the hero)
  const wx = fx + u * 1.2;
  const wy = base - u * 31;
  const wg = ctx.createRadialGradient(wx, wy, 0, wx, wy, u * 9);
  wg.addColorStop(0, alpha(P.torch, 0.55));
  wg.addColorStop(1, alpha(P.torch, 0));
  ctx.fillStyle = wg;
  ctx.fillRect(wx - u * 10, wy - u * 10, u * 20, u * 20);
  ctx.fillStyle = P.warm;
  ctx.fillRect(wx - u * 0.9, wy - u * 1.6, u * 1.8, u * 3.2);
  ctx.fillStyle = P.void;
  ctx.fillRect(wx - u * 0.1, wy - u * 1.6, u * 0.2, u * 3.2);
  ctx.fillRect(wx - u * 0.9, wy - u * 0.2, u * 1.8, u * 0.2);
  // gate arch with warm light behind it
  const gx = fx - keepW * 0.1;
  const gw = u * 5.2;
  const gh = u * 7.5;
  const gg = ctx.createRadialGradient(gx, base, 0, gx, base, u * 16);
  gg.addColorStop(0, alpha(P.gold, 0.5));
  gg.addColorStop(1, alpha(P.gold, 0));
  ctx.fillStyle = gg;
  ctx.fillRect(gx - u * 16, base - u * 12, u * 32, u * 18);
  ctx.beginPath();
  ctx.moveTo(gx - gw / 2, base);
  ctx.lineTo(gx - gw / 2, base - gh + gw / 2);
  ctx.arc(gx, base - gh + gw / 2, gw / 2, Math.PI, 0);
  ctx.lineTo(gx + gw / 2, base);
  ctx.closePath();
  ctx.fillStyle = P.warm;
  ctx.fill();
  ctx.fillStyle = P.void;
  for (let i = 1; i < 4; i++) ctx.fillRect(gx - gw / 2 + (gw * i) / 4 - u * 0.12, base - gh, u * 0.24, gh); // portcullis bars
  // ---- ground and path -----------------------------------------------------------------------------------
  ctx.fillStyle = P.void;
  ctx.fillRect(0, base, w, h - base);
  ctx.beginPath();
  ctx.moveTo(gx - gw * 0.5, base);
  ctx.lineTo(gx + gw * 0.5, base);
  ctx.lineTo(gx + gw * 3.5, h);
  ctx.lineTo(gx - gw * 3.5, h);
  ctx.closePath();
  const pg = ctx.createLinearGradient(0, base, 0, h);
  pg.addColorStop(0, alpha(P.gold, 0.5)); // light spilling out of the gate
  pg.addColorStop(1, alpha(P.gold, 0));
  ctx.fillStyle = pg;
  ctx.fill();
  // Alex, tiny, at the gate (long shadow, blue hood)
  const ax = gx + u * 0.4;
  const ay = base + u * 4.2;
  const au = u * 0.9;
  ctx.fillStyle = alpha(P.void, 0.7);
  ctx.beginPath();
  ctx.ellipse(ax, ay + au * 0.1, au * 0.9, au * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.alex;
  ctx.beginPath();
  ctx.roundRect(ax - au * 0.5, ay - au * 1.6, au, au * 1.3, au * 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ax, ay - au * 1.95, au * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.skin;
  ctx.fillRect(ax - au * 0.24, ay - au * 2.05, au * 0.48, au * 0.4);
  ctx.fillStyle = P.void;
  ctx.fillRect(ax - au * 0.16, ay - au * 1.95, au * 0.1, au * 0.16);
  ctx.fillRect(ax + au * 0.06, ay - au * 1.95, au * 0.1, au * 0.16);
  // foreground vignette
  const fg = ctx.createLinearGradient(0, h * 0.85, 0, h);
  fg.addColorStop(0, alpha(P.void, 0));
  fg.addColorStop(1, alpha(P.void, 0.85));
  ctx.fillStyle = fg;
  ctx.fillRect(0, h * 0.85, w, h * 0.15);
  if (opts.title) {
    // title block for the Open Graph card / deck: Cinzel, cream, with a soft shadow for legibility
    ctx.save();
    ctx.textAlign = opts.align || 'center';
    const tx = opts.align === 'left' ? w * 0.06 : w / 2;
    ctx.shadowColor = alpha(P.void, 0.85);
    ctx.shadowBlur = h * 0.03;
    ctx.fillStyle = P.cream;
    ctx.font = `900 ${Math.round(h * 0.13)}px Cinzel, Georgia, serif`;
    ctx.fillText('THE LAST ESCAPE', tx, h * 0.2);
    if (opts.tagline) {
      ctx.fillStyle = P.warm;
      ctx.font = `italic 700 ${Math.round(h * 0.047)}px Nunito, Georgia, serif`;
      ctx.fillText(opts.tagline, tx, h * 0.29);
    }
    ctx.restore();
  }
}
