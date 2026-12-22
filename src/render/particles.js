// Particle pool (no allocation per frame): dust puffs, sparkles, smoke, gold bits, embers.
import { PALETTE as P } from './palette.js';
import { mulberry32 } from '../sim/rng.js';

export const PT = { DUST: 0, SPARK: 1, SMOKE: 2, GOLD: 3, EMBER: 4, MOTE: 5 };
const COLORS = [P.stoneLight, P.warm, P.stoneMid, P.gold, P.torch, P.cream];

export class Particles {
  constructor(n = 360) {
    this.n = n;
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.vx = new Float32Array(n);
    this.vy = new Float32Array(n);
    this.life = new Float32Array(n);
    this.max = new Float32Array(n);
    this.size = new Float32Array(n);
    this.grav = new Float32Array(n);
    this.type = new Uint8Array(n);
    this.next = 0;
    this.rng = mulberry32(99);
  }

  emit(type, x, y, count, o = {}) {
    const { speed = 1, life = 0.6, size = 0.06, grav = 0, spread = Math.PI * 2, dir = 0, up = 0 } = o;
    for (let k = 0; k < count; k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.n;
      const a = dir + (this.rng() - 0.5) * spread;
      const sp = speed * (0.4 + this.rng() * 0.8);
      this.x[i] = x + (this.rng() - 0.5) * 0.12;
      this.y[i] = y + (this.rng() - 0.5) * 0.08;
      this.vx[i] = Math.cos(a) * sp;
      this.vy[i] = Math.sin(a) * sp - up;
      this.life[i] = this.max[i] = life * (0.7 + this.rng() * 0.6);
      this.size[i] = size * (0.6 + this.rng() * 0.8);
      this.grav[i] = grav;
      this.type[i] = type;
    }
  }

  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      this.vy[i] += this.grav[i] * dt;
      const drag = this.type[i] === PT.SMOKE ? 0.96 : 0.985;
      this.vx[i] *= drag;
      this.vy[i] *= this.type[i] === PT.SMOKE ? 0.99 : drag;
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
    }
  }

  /** `bright` false draws dust/smoke (under the lighting), true draws sparks/gold/embers (above it). */
  draw(ctx, cam, bright) {
    const s = cam.scale;
    const L = cam.left;
    const T = cam.top;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      const t = this.type[i];
      const isBright = t === PT.SPARK || t === PT.GOLD || t === PT.EMBER;
      if (isBright !== bright) continue;
      const f = this.life[i] / this.max[i];
      const px = L + this.x[i] * s;
      const py = T + this.y[i] * s;
      ctx.fillStyle = COLORS[t];
      if (t === PT.SMOKE) {
        ctx.globalAlpha = f * 0.45;
        ctx.beginPath();
        ctx.arc(px, py, this.size[i] * s * (1.6 - f), 0, Math.PI * 2);
        ctx.fill();
      } else if (t === PT.DUST) {
        ctx.globalAlpha = f * 0.55;
        ctx.beginPath();
        ctx.arc(px, py, this.size[i] * s * (0.6 + (1 - f) * 0.8), 0, Math.PI * 2);
        ctx.fill();
      } else if (t === PT.GOLD) {
        ctx.globalAlpha = Math.min(1, f * 2);
        const r = this.size[i] * s;
        ctx.fillRect(px - r / 2, py - r / 2, r, r);
      } else {
        // sparkle / ember: a small four-point glint
        ctx.globalAlpha = Math.min(1, f * 1.6);
        const r = this.size[i] * s * (t === PT.SPARK ? 1.2 : 0.7);
        ctx.beginPath();
        ctx.moveTo(px, py - r);
        ctx.lineTo(px + r * 0.3, py - r * 0.3);
        ctx.lineTo(px + r, py);
        ctx.lineTo(px + r * 0.3, py + r * 0.3);
        ctx.lineTo(px, py + r);
        ctx.lineTo(px - r * 0.3, py + r * 0.3);
        ctx.lineTo(px - r, py);
        ctx.lineTo(px - r * 0.3, py - r * 0.3);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
