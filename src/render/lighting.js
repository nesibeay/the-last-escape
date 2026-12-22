// Light: the hero of the art direction (and the core mechanic). A low-resolution lightmap is built from
// per-tile light levels (torches with smooth on/off, the Warden's lantern), banded into 3-4 visible steps,
// then scaled up with smoothing. Darkness is a void-coloured overlay; warmth is added on top.
import { CONFIG } from '../config.js';
import { PALETTE as P, rgb } from './palette.js';
import { makeCanvas } from './art.js';
import { losClear } from '../sim/los.js';
import { isWallish } from './world.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export class Lighting {
  constructor() {
    this.LS = CONFIG.render.lightmapScale;
    this.dark = null;
  }

  setLevel(sim) {
    this.w = sim.w;
    this.h = sim.h;
    const { LS } = this;
    this.F = new Float32Array(sim.w * sim.h);
    this.bright = sim.torches.map((t) => (t.lit ? 1 : 0));
    this.dark = makeCanvas(sim.w * LS, sim.h * LS);
    this.warm = makeCanvas(sim.w * LS, sim.h * LS);
    this.darkCtx = this.dark.getContext('2d');
    this.warmCtx = this.warm.getContext('2d');
    this.darkImg = this.darkCtx.createImageData(sim.w * LS, sim.h * LS);
    this.warmImg = this.warmCtx.createImageData(sim.w * LS, sim.h * LS);
    this.dark32 = new Uint32Array(this.darkImg.data.buffer);
    this.warm32 = new Uint32Array(this.warmImg.data.buffer);
    this.flicker = new Float32Array(sim.torches.length);
  }

  /** Smoothly track torch states and rebuild the per-tile light field. */
  update(sim, dt, time) {
    const { w, h, F } = this;
    F.fill(0);
    for (let i = 0; i < sim.torches.length; i++) {
      const target = sim.torches[i].lit ? 1 : 0;
      this.bright[i] += (target - this.bright[i]) * Math.min(1, dt * 3.2);
      const b = this.bright[i];
      if (b < 0.01) continue;
      const fl = 0.93 + 0.07 * Math.sin(time * 13 + i * 1.7) * Math.sin(time * 5.3 + i * 2.9);
      this.flicker[i] = fl;
      const m = sim.torchMasks[i];
      const k = b * fl;
      for (let j = 0; j < m.length; j++) {
        const v = m[j] * k * 1.15;
        if (v > F[j]) F[j] = v > 1 ? 1 : v;
      }
    }
    // the Warden's lantern
    const W = sim.warden;
    if (W) {
      const g = sim.cfg.warden.lanternGlow;
      const core = sim.cfg.warden.lanternCore;
      const x0 = Math.max(0, Math.floor(W.x - g));
      const x1 = Math.min(w - 1, Math.floor(W.x + g));
      const y0 = Math.max(0, Math.floor(W.y - g));
      const y1 = Math.min(h - 1, Math.floor(W.y + g));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const t = sim.tiles[y * w + x];
          if (isWallish(t)) continue;
          const dx = x + 0.5 - W.x;
          const dy = y + 0.5 - W.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d > g) continue;
          if (d > 0.7 && !losClear(sim.tiles, w, h, W.x, W.y, x + 0.5, y + 0.5)) continue;
          let v = (1 - d / g) * 0.85;
          if (d <= core) v = Math.max(v, 0.9);
          if (v > F[y * w + x]) F[y * w + x] = v;
        }
      }
    }
    // wall faces glow from the floor in front of them
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const t = sim.tiles[y * w + x];
        if (!isWallish(t)) continue;
        let m = F[y * w + x];
        if (x > 0 && !isWallish(sim.tiles[y * w + x - 1])) m = Math.max(m, F[y * w + x - 1] * 0.8);
        if (x < w - 1 && !isWallish(sim.tiles[y * w + x + 1])) m = Math.max(m, F[y * w + x + 1] * 0.8);
        if (y > 0 && !isWallish(sim.tiles[(y - 1) * w + x])) m = Math.max(m, F[(y - 1) * w + x] * 0.7);
        if (y < h - 1 && !isWallish(sim.tiles[(y + 1) * w + x])) m = Math.max(m, F[(y + 1) * w + x] * 0.85);
        F[y * w + x] = m;
      }
    }
    this._paint(sim);
  }

  _paint(sim) {
    const { LS, w, h, F } = this;
    const R = CONFIG.render;
    const bands = R.lightBands;
    const bs = R.bandStrength;
    const amb = R.ambientDark;
    const [dr, dg, db] = rgb(P.void);
    const [wr, wg, wb] = rgb(P.warm);
    const darkBase = ((db << 16) | (dg << 8) | dr) >>> 0;
    const warmBase = ((wb << 16) | (wg << 8) | wr) >>> 0;
    const W = w * LS;
    const H = h * LS;
    const d32 = this.dark32;
    const w32 = this.warm32;
    for (let py = 0; py < H; py++) {
      const fy = (py + 0.5) / LS - 0.5;
      let y0 = Math.floor(fy);
      const ty = fy - y0;
      let y1 = y0 + 1;
      if (y0 < 0) y0 = 0;
      if (y1 > h - 1) y1 = h - 1;
      if (y0 > h - 1) y0 = h - 1;
      for (let px = 0; px < W; px++) {
        const fx = (px + 0.5) / LS - 0.5;
        let x0 = Math.floor(fx);
        const tx = fx - x0;
        let x1 = x0 + 1;
        if (x0 < 0) x0 = 0;
        if (x1 > w - 1) x1 = w - 1;
        if (x0 > w - 1) x0 = w - 1;
        const a = F[y0 * w + x0] * (1 - tx) + F[y0 * w + x1] * tx;
        const b = F[y1 * w + x0] * (1 - tx) + F[y1 * w + x1] * tx;
        let v = clamp01(a * (1 - ty) + b * ty);
        const q = Math.floor(v * bands + 0.5) / bands;
        v = q * bs + v * (1 - bs);
        const da = Math.round((1 - v) * amb * 255);
        const wa = Math.round(v * 0.3 * 255);
        d32[py * W + px] = ((da << 24) | darkBase) >>> 0;
        w32[py * W + px] = ((wa << 24) | warmBase) >>> 0;
      }
    }
    this.darkCtx.putImageData(this.darkImg, 0, 0);
    this.warmCtx.putImageData(this.warmImg, 0, 0);
  }

  render(ctx, cam) {
    if (!this.dark) return;
    const s = cam.scale;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.dark, cam.left, cam.top, this.w * s, this.h * s);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.warm, cam.left, cam.top, this.w * s, this.h * s);
    ctx.restore();
  }
}
