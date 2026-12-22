// Mechanics view (key M or ?debug): cones, Warden state, suspicion, light zones and the event log.
import { PALETTE as P, alpha } from './palette.js';
import { rayLength } from '../sim/los.js';
import { DEG } from '../config.js';
import { describeEvent } from '../ui/eventlog.js';

const CONE = { PATROL: P.gold, SUSPICIOUS: P.torch, CHASE: P.alert, SEARCH: P.torch, INVESTIGATE: P.warm };

export function coneColor(W) {
  if (W.state === 'SUSPICIOUS' || W.state === 'PATROL') return W.susp > 0.02 ? P.torch : P.gold;
  return CONE[W.state] ?? P.gold;
}

export function drawMechanicsView(ctx, sim, cam, log) {
  const s = cam.scale;
  const L = cam.left;
  const T = cam.top;
  ctx.save();
  // light zones
  ctx.fillStyle = alpha(P.warm, 0.16);
  for (let y = 0; y < sim.h; y++) for (let x = 0; x < sim.w; x++) if (sim.lit[y * sim.w + x]) ctx.fillRect(L + x * s, T + y * s, s, s);
  const W = sim.warden;
  if (W) {
    const cfg = sim.cfg.warden;
    const half = cfg.visionHalfAngle * DEG;
    ctx.beginPath();
    ctx.moveTo(L + W.x * s, T + W.y * s);
    const n = 28;
    for (let i = 0; i <= n; i++) {
      const a = W.ang - half + (2 * half * i) / n;
      const len = rayLength(sim.tiles, sim.w, sim.h, W.x, W.y, a, cfg.visionRange);
      ctx.lineTo(L + (W.x + Math.cos(a) * len) * s, T + (W.y + Math.sin(a) * len) * s);
    }
    ctx.closePath();
    ctx.fillStyle = alpha(coneColor(W), 0.3);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = coneColor(W);
    ctx.stroke();
    // lantern glow and core
    ctx.strokeStyle = alpha(P.warm, 0.6);
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(L + W.x * s, T + W.y * s, cfg.lanternGlow * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(L + W.x * s, T + W.y * s, cfg.lanternCore * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // label
    const font = Math.max(11, Math.round(s * 0.22));
    ctx.font = `700 ${font}px Nunito, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = P.cream;
    const sub = W.sub ? `/${W.sub}` : '';
    ctx.fillText(`${W.state}${sub}`, L + W.x * s, T + (W.y - 0.95) * s);
    // suspicion bar
    const bw = s * 0.9;
    ctx.fillStyle = P.void;
    ctx.fillRect(L + W.x * s - bw / 2, T + (W.y - 0.82) * s, bw, s * 0.09);
    ctx.fillStyle = W.susp >= 1 ? P.alert : P.torch;
    ctx.fillRect(L + W.x * s - bw / 2, T + (W.y - 0.82) * s, bw * W.susp, s * 0.09);
    ctx.fillStyle = P.cream;
    ctx.fillText(`susp ${W.susp.toFixed(2)}`, L + W.x * s, T + (W.y - 0.62) * s);
    if (W.hasLast && (W.state === 'CHASE' || W.state === 'SEARCH')) {
      ctx.strokeStyle = P.alert;
      ctx.strokeRect(L + (W.lastX - 0.15) * s, T + (W.lastY - 0.15) * s, s * 0.3, s * 0.3);
    }
  }
  // Alex flags
  const a = sim.alex;
  ctx.font = `700 ${Math.max(11, Math.round(s * 0.2))}px Nunito, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = a.exposed ? P.gold : P.stoneLight;
  ctx.fillText(a.hidden ? 'HIDDEN' : a.lit ? 'LIT' : a.exposed ? 'EXPOSED' : 'DARK', L + a.x * s, T + (a.y + 0.85) * s);
  // event log
  const lines = [];
  for (let i = log.length - 1; i >= 0 && lines.length < 12; i--) {
    const text = describeEvent(log[i]);
    if (text) lines.push(`${log[i].t.toFixed(1).padStart(5)}s  ${text}`);
  }
  const lh = 16;
  const x0 = 12;
  const y0 = cam.vh - 14 - lh * Math.min(lines.length, 12);
  ctx.textAlign = 'left';
  ctx.font = '600 13px Nunito, system-ui, sans-serif';
  ctx.fillStyle = alpha(P.void, 0.75);
  ctx.fillRect(x0 - 6, y0 - 16, 420, lh * lines.length + 22);
  ctx.fillStyle = P.warm;
  lines.reverse().forEach((t, i) => ctx.fillText(t, x0, y0 + i * lh));
  ctx.fillStyle = P.stoneLight;
  ctx.fillText('MECHANICS VIEW (M to close)', x0, y0 - 20);
  ctx.restore();
}
