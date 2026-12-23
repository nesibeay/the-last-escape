// The renderer: world layer, props, characters, light, particles, cone, post effects.
import { CONFIG, DEG } from '../config.js';
import { TILE } from '../sim/grid.js';
import { hash2 } from '../sim/rng.js';
import { rayLength } from '../sim/los.js';
import { P, mix, alpha, OUT, lineW, sprite, clearSprites, drawCrate, drawBarrel, drawBunk, drawChest, drawSconce, drawKeySprite, drawDoor, makeCanvas, ellipse } from './art.js';
import { buildWorldLayer } from './world.js';
import { drawAlex, drawWarden, drawMilo, drawAlertIcon } from './characters.js';
import { Lighting } from './lighting.js';
import { Particles, PT } from './particles.js';

const CONE_COLORS = { PATROL: P.gold, SUSPICIOUS: P.torch, CHASE: P.alert, SEARCH: P.torch, INVESTIGATE: P.warm };

export function coneColorFor(W) {
  if (W.state === 'PATROL' || W.state === 'SUSPICIOUS') return W.susp > 0.02 ? mix(P.gold, P.torch, Math.min(1, W.susp * 1.4)) : P.gold;
  return CONE_COLORS[W.state];
}

export class Renderer {
  constructor() {
    this.lighting = new Lighting();
    this.particles = new Particles();
    this.layer = null;
    this.layerKey = '';
    this.time = 0;
    this.doorT = 0;
    this.wiggle = new Map();
    this.hitT = 0; // red vignette when caught
    this.noise = null;
    this.vig = null;
    this.vigKey = '';
    this.sim = null;
    this.prevExit = false;
  }

  setLevel(sim) {
    this.sim = sim;
    this.layerKey = '';
    this.lighting.setLevel(sim);
    this.doorT = 0;
    this.wiggle.clear();
    this.hitT = 0;
    this.particles.life.fill(0);
    this.lastTorchLit = sim.torches.map((t) => t.lit);
  }

  /** React to sim events with particles and animation triggers. */
  onEvent(e) {
    const p = this.particles;
    switch (e.type) {
      case 'step':
        p.emit(PT.DUST, e.x, e.y + 0.26, 2, { speed: 0.5, life: 0.45, size: 0.06, up: 0.2 });
        break;
      case 'bump':
        p.emit(PT.DUST, e.x, e.y, 6, { speed: 0.9, life: 0.5, size: 0.07 });
        break;
      case 'key':
        p.emit(PT.SPARK, e.x, e.y, 16, { speed: 1.8, life: 0.8, size: 0.1, grav: 1.2, up: 0.6 });
        break;
      case 'exitUnlocked':
        p.emit(PT.SPARK, e.x, e.y, 22, { speed: 1.6, life: 1.0, size: 0.1, up: 0.3 });
        break;
      case 'hide':
      case 'unhide': {
        const tx = Math.floor(e.x);
        const ty = Math.floor(e.y);
        this.wiggle.set(`${tx},${ty}`, 1);
        p.emit(PT.DUST, e.x, e.y, 6, { speed: 0.8, life: 0.5, size: 0.07 });
        break;
      }
      case 'snuff':
        p.emit(PT.SMOKE, e.x, e.y + 0.3, 9, { speed: 0.35, life: 1.2, size: 0.12, up: 0.9, spread: 1.0, dir: -Math.PI / 2 });
        break;
      case 'relight':
        p.emit(PT.EMBER, e.x, e.y + 0.1, 10, { speed: 0.9, life: 0.7, size: 0.08, up: 0.5 });
        break;
      case 'chest':
        p.emit(PT.GOLD, e.x, e.y, 26, { speed: 2.2, life: 0.9, size: 0.07, grav: 3, up: 1.5 });
        p.emit(PT.SPARK, e.x, e.y, 10, { speed: 1.4, life: 0.9, size: 0.1 });
        break;
      case 'miloHint':
        this.particles.emit(PT.SPARK, e.x, e.y + 0.4, 8, { speed: 0.8, life: 0.9, size: 0.07, up: 1 });
        break;
      case 'secret':
        p.emit(PT.DUST, e.x, e.y, 22, { speed: 1.2, life: 0.9, size: 0.09 });
        break;
      case 'caught':
        this.hitT = 1;
        break;
      case 'squeak':
        p.emit(PT.SPARK, e.x, e.y, 5, { speed: 0.6, life: 0.5, size: 0.07 });
        break;
      default:
    }
  }

  ensureLayer(sim, s) {
    const key = `${sim.level.id}:${s}:${sim.flags.secretOpened ? 1 : 0}`;
    if (key !== this.layerKey) {
      if (!this.layerKey.startsWith(`${sim.level.id}:${s}:`)) clearSprites();
      this.layer = buildWorldLayer(sim, s);
      this.layerKey = key;
    }
  }

  ensurePost(cam) {
    const key = `${cam.vw}x${cam.vh}`;
    if (key === this.vigKey) return;
    this.vigKey = key;
    const v = makeCanvas(cam.vw, cam.vh);
    const c = v.getContext('2d');
    const r = Math.hypot(cam.vw, cam.vh) / 2;
    const g = c.createRadialGradient(cam.vw / 2, cam.vh / 2, r * 0.35, cam.vw / 2, cam.vh / 2, r * 1.02);
    g.addColorStop(0, alpha(P.void, 0));
    g.addColorStop(1, alpha(P.void, CONFIG.render.vignette));
    c.fillStyle = g;
    c.fillRect(0, 0, cam.vw, cam.vh);
    this.vig = v;
    // red vignette (caught / chase)
    const r2 = makeCanvas(cam.vw, cam.vh);
    const c2 = r2.getContext('2d');
    const g2 = c2.createRadialGradient(cam.vw / 2, cam.vh / 2, r * 0.3, cam.vw / 2, cam.vh / 2, r);
    g2.addColorStop(0, alpha(P.alert, 0));
    g2.addColorStop(1, alpha(P.alert, 0.85));
    c2.fillStyle = g2;
    c2.fillRect(0, 0, cam.vw, cam.vh);
    this.redVig = r2;
    if (!this.noise) {
      const n = makeCanvas(160, 160);
      const nc = n.getContext('2d');
      for (let y = 0; y < 160; y++) {
        for (let x = 0; x < 160; x++) {
          const h = hash2(x, y, 99);
          if (h < 0.5) continue;
          nc.fillStyle = h > 0.8 ? P.cream : P.void;
          nc.globalAlpha = 0.08 + (h - 0.5) * 0.4;
          nc.fillRect(x, y, 1, 1);
        }
      }
      this.noise = n;
    }
  }

  draw(ctx, sim, cam, game) {
    const dt = 1 / 60;
    this.time += dt;
    const t = this.time;
    const s = cam.scale;
    const L = cam.left;
    const T = cam.top;
    this.ensureLayer(sim, s);
    this.ensurePost(cam);
    this.particles.update(dt);
    this.lighting.update(sim, dt, t);
    ctx.fillStyle = P.void;
    ctx.fillRect(0, 0, cam.vw, cam.vh);
    ctx.drawImage(this.layer, L, T);

    this.drawProps(ctx, sim, cam, t);
    this.particles.draw(ctx, cam, false);
    this.lighting.render(ctx, cam);

    // ---- bright layer: things that glow or must always read --------------------------------------------
    this.drawTorches(ctx, sim, cam, t);
    this.drawDoor(ctx, sim, cam, dt);
    this.drawKeys(ctx, sim, cam, t);
    this.drawChestGlow(ctx, sim, cam, t);
    this.drawCone(ctx, sim, cam, t);
    this.drawCharacters(ctx, sim, cam, t);
    this.drawWorldHud(ctx, sim, cam, t);
    this.particles.draw(ctx, cam, true);
    this.drawMotes(ctx, cam, t);

    // ---- post --------------------------------------------------------------------------------------------
    ctx.drawImage(this.vig, 0, 0);
    const W = sim.warden;
    let danger = 0;
    if (W) danger = W.state === 'CHASE' ? 0.35 + 0.15 * Math.sin(t * 9) : W.susp * 0.28;
    if (sim.phase === 'caught') {
      this.hitT = 1;
      danger = Math.max(danger, 0.9);
    } else this.hitT = Math.max(0, this.hitT - dt * 2);
    if (danger > 0.02) {
      ctx.globalAlpha = Math.min(1, danger);
      ctx.drawImage(this.redVig, 0, 0);
      ctx.globalAlpha = 1;
    }
    // film grain: a fixed noise tile jumped around every few frames
    ctx.globalAlpha = CONFIG.render.grain * 3;
    const jx = Math.floor(hash2(Math.floor(t * 12), 1, 5) * 160);
    const jy = Math.floor(hash2(Math.floor(t * 12), 2, 5) * 160);
    const pat = ctx.createPattern(this.noise, 'repeat');
    ctx.save();
    ctx.translate(-jx, -jy);
    ctx.fillStyle = pat;
    ctx.fillRect(jx, jy, cam.vw, cam.vh);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // ---- props ----------------------------------------------------------------------------------------------
  drawProps(ctx, sim, cam, t) {
    const s = cam.scale;
    const L = cam.left;
    const T = cam.top;
    const a = sim.alex;
    for (let ty = 0; ty < sim.h; ty++) {
      for (let tx = 0; tx < sim.w; tx++) {
        const tt = sim.tiles[ty * sim.w + tx];
        let name = null;
        let fn = null;
        if (tt === TILE.CRATE) [name, fn] = ['crate', drawCrate];
        else if (tt === TILE.BARREL) [name, fn] = ['barrel', drawBarrel];
        else if (tt === TILE.BUNK) [name, fn] = ['bunk', drawBunk];
        else if (tt === TILE.CHEST) [name, fn] = [sim.flags.chestOpened ? 'chestOpen' : 'chest', (c, sz) => drawChest(c, sz, sim.flags.chestOpened)];
        if (!name) continue;
        const spr = sprite(name, s, fn);
        const key = `${tx},${ty}`;
        const wg = this.wiggle.get(key) || 0;
        const px = L + tx * s;
        const py = T + ty * s;
        if (wg > 0.01) {
          this.wiggle.set(key, wg * 0.93);
          ctx.save();
          ctx.translate(px + s / 2, py + s);
          ctx.rotate(Math.sin(t * 40) * 0.07 * wg);
          ctx.drawImage(spr, -s / 2, -s);
          ctx.restore();
        } else {
          ctx.drawImage(spr, px, py);
        }
        // Alex peeking out from the hiding spot
        if (a.hidden && a.hideX === tx && a.hideY === ty) {
          ctx.fillStyle = OUT;
          ctx.fillRect(px + s * 0.2, py + s * 0.5, s * 0.6, s * 0.1);
          ctx.fillStyle = P.cream;
          const blink = Math.sin(t * 2.3) > 0.94 ? 0.2 : 1;
          ctx.fillRect(px + s * 0.32, py + s * 0.52, s * 0.1, s * 0.06 * blink);
          ctx.fillRect(px + s * 0.58, py + s * 0.52, s * 0.1, s * 0.06 * blink);
        }
      }
    }
  }

  drawTorches(ctx, sim, cam, t) {
    const s = cam.scale;
    const L = cam.left;
    const T = cam.top;
    sim.level.torches.forEach((tc, i) => {
      const b = this.lighting.bright[i];
      const lit = sim.torches[i].lit;
      const spr = sprite('sconce' + (b > 0.5 ? 'On' : 'Off'), s, (c, sz) => drawSconce(c, sz, b > 0.5));
      // sit on the side facing the room
      const ox = (tc.ex - tc.x) * s * 0.2;
      const oy = (tc.ey - tc.y) * s * 0.12;
      const px = L + tc.x * s + ox;
      const py = T + tc.y * s + oy;
      ctx.drawImage(spr, px, py);
      const fx = px + s / 2;
      const fy = py + s * 0.2;
      if (b > 0.03) {
        const fl = 0.85 + 0.15 * Math.sin(t * 17 + i * 1.3) + 0.08 * Math.sin(t * 31 + i * 2.1);
        const h = s * 0.3 * fl * b;
        const w = s * 0.13 * (0.9 + 0.1 * Math.sin(t * 23 + i)) * (0.4 + b * 0.6);
        // glow
        const g = ctx.createRadialGradient(fx, fy - h * 0.3, 0, fx, fy - h * 0.3, s * 0.95);
        g.addColorStop(0, alpha(P.warm, 0.5 * b));
        g.addColorStop(1, alpha(P.warm, 0));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = g;
        ctx.fillRect(fx - s, fy - s, 2 * s, 2 * s);
        ctx.restore();
        // flat flame layers
        const flame = (col, k) => {
          ctx.beginPath();
          ctx.moveTo(fx - w * k, fy);
          ctx.quadraticCurveTo(fx - w * k * 1.2, fy - h * k * 0.5, fx + Math.sin(t * 9 + i) * w * 0.3, fy - h * k);
          ctx.quadraticCurveTo(fx + w * k * 1.2, fy - h * k * 0.5, fx + w * k, fy);
          ctx.closePath();
          ctx.fillStyle = col;
          ctx.fill();
        };
        ctx.lineWidth = lineW(s) * 0.7;
        ctx.strokeStyle = OUT;
        flame(P.torch, 1);
        ctx.stroke();
        flame(P.warm, 0.66);
        flame(P.gold, 0.36);
      } else if (!lit && (Math.floor(t * 2 + i) % 3 === 0)) {
        // a thin curl of smoke from a snuffed torch
        this.particles.emit(PT.SMOKE, tc.x + 0.5 + (tc.ex - tc.x) * 0.2, tc.y + 0.35, 1, { speed: 0.12, life: 1.4, size: 0.07, up: 0.5, spread: 0.6, dir: -Math.PI / 2 });
      }
    });
  }

  drawDoor(ctx, sim, cam, dt) {
    const ex = sim.level.exit;
    if (!ex) return;
    const s = cam.scale;
    if (sim.obj.exitOpen) this.doorT = Math.min(1, this.doorT + dt * 1.6);
    const px = cam.left + ex.x * s;
    const py = cam.top + ex.y * s;
    ctx.save();
    ctx.translate(px, py);
    drawDoor(ctx, s, this.doorT, !sim.obj.exitOpen);
    ctx.restore();
    if (sim.obj.exitOpen) {
      const g = ctx.createRadialGradient(px + s / 2, py + s * 0.6, 0, px + s / 2, py + s * 0.6, s * 2.2);
      g.addColorStop(0, alpha(P.gold, 0.4 * this.doorT));
      g.addColorStop(1, alpha(P.gold, 0));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = g;
      ctx.fillRect(px - 2 * s, py - 2 * s, 5 * s, 5 * s);
      ctx.restore();
    }
  }

  drawKeys(ctx, sim, cam, t) {
    const s = cam.scale;
    const spr = sprite('key', s, drawKeySprite);
    sim.level.keys.forEach((k, i) => {
      if (sim.obj.keysTaken[i]) return;
      const bob = Math.sin(t * 3 + i * 1.7) * s * 0.05;
      const px = cam.left + k.x * s;
      const py = cam.top + k.y * s + bob - s * 0.04;
      const g = ctx.createRadialGradient(px + s / 2, py + s / 2, 0, px + s / 2, py + s / 2, s * 0.7);
      g.addColorStop(0, alpha(P.gold, 0.45));
      g.addColorStop(1, alpha(P.gold, 0));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = g;
      ctx.fillRect(px - s / 2, py - s / 2, 2 * s, 2 * s);
      ctx.restore();
      ctx.drawImage(spr, px, py);
      // twinkle
      const tw = Math.max(0, Math.sin(t * 4 + i * 2.3));
      if (tw > 0.2) {
        const r = s * 0.12 * tw;
        const cx = px + s * 0.7;
        const cy = py + s * 0.28;
        ctx.fillStyle = P.cream;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r * 0.25, cy - r * 0.25);
        ctx.lineTo(cx + r, cy);
        ctx.lineTo(cx + r * 0.25, cy + r * 0.25);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r * 0.25, cy + r * 0.25);
        ctx.lineTo(cx - r, cy);
        ctx.lineTo(cx - r * 0.25, cy - r * 0.25);
        ctx.closePath();
        ctx.fill();
      }
    });
  }

  drawChestGlow(ctx, sim, cam, t) {
    const c = sim.level.chest;
    if (!c || sim.flags.chestOpened) return;
    const s = cam.scale;
    const px = cam.left + (c.x + 0.5) * s;
    const py = cam.top + (c.y + 0.5) * s;
    const g = ctx.createRadialGradient(px, py, 0, px, py, s * 0.7);
    g.addColorStop(0, alpha(P.gold, 0.18 + 0.08 * Math.sin(t * 2)));
    g.addColorStop(1, alpha(P.gold, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.fillRect(px - s, py - s, 2 * s, 2 * s);
    ctx.restore();
  }

  /** The Warden's vision cone and lantern glow: part of his silhouette language. */
  drawCone(ctx, sim, cam, t) {
    const W = sim.warden;
    if (!W) return;
    const s = cam.scale;
    const cfg = sim.cfg.warden;
    const half = cfg.visionHalfAngle * DEG;
    const col = coneColorFor(W);
    const ox = cam.left + W.x * s;
    const oy = cam.top + W.y * s;
    // cone
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    const n = 22;
    for (let i = 0; i <= n; i++) {
      const a = W.ang - half + (2 * half * i) / n;
      const len = rayLength(sim.tiles, sim.w, sim.h, W.x, W.y, a, cfg.visionRange);
      ctx.lineTo(ox + Math.cos(a) * len * s, oy + Math.sin(a) * len * s);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(ox, oy, s * 0.3, ox, oy, cfg.visionRange * s);
    g.addColorStop(0, alpha(col, 0.5));
    g.addColorStop(0.6, alpha(col, 0.24));
    g.addColorStop(1, alpha(col, 0.05));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, s * 0.025);
    ctx.strokeStyle = alpha(col, 0.55);
    ctx.stroke();
    ctx.restore();
    // lantern glow
    const lg = ctx.createRadialGradient(ox, oy, 0, ox, oy, cfg.lanternGlow * s);
    lg.addColorStop(0, alpha(P.warm, 0.5));
    lg.addColorStop(0.45, alpha(P.warm, 0.2));
    lg.addColorStop(1, alpha(P.warm, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = lg;
    ctx.fillRect(ox - cfg.lanternGlow * s, oy - cfg.lanternGlow * s, 2 * cfg.lanternGlow * s, 2 * cfg.lanternGlow * s);
    ctx.restore();
  }

  drawCharacters(ctx, sim, cam, t) {
    const s = cam.scale;
    const L = cam.left;
    const T = cam.top;
    const a = sim.alex;
    const W = sim.warden;
    const M = sim.milo;
    const items = [];
    items.push({ y: M.y, draw: () => drawMilo(ctx, L + M.x * s, T + (M.y + 0.2) * s, s, { face: M.face, run: M.mode === 'run' || M.mode === 'return', t, runT: M.runT }) });
    if (!a.hidden) {
      const dim = a.exposed ? 0 : 0.55;
      items.push({
        y: a.y,
        draw: () => drawAlex(ctx, L + a.x * s, T + (a.y + 0.24) * s, s, { fx: a.fx, fy: a.fy, walk: a.walkT, moving: a.moving, dim, t }),
      });
    }
    if (W) {
      items.push({
        y: W.y,
        draw: () => {
          drawWarden(ctx, L + W.x * s, T + (W.y + 0.26) * s, s, { ang: W.ang, walk: W.walkT, moving: W.moving, chase: W.state === 'CHASE', t });
          drawAlertIcon(ctx, L + W.x * s, T + (W.y + 0.26) * s, s, W.state, W.susp, t);
        },
      });
    }
    items.sort((p, q) => p.y - q.y);
    for (const it of items) it.draw();
  }

  /** Rings, prompts and the exit arrow that live in the world. */
  drawWorldHud(ctx, sim, cam, t) {
    const s = cam.scale;
    const L = cam.left;
    const T = cam.top;
    const A = sim.act;
    // torch snuff ring (M14)
    if (A.target >= 0 && A.hold > 0) {
      const tc = sim.level.torches[A.target];
      const f = A.hold / sim.cfg.torch.snuffHold;
      const cx = L + (tc.x + 0.5) * s;
      const cy = T + (tc.y + 0.5) * s;
      ctx.lineWidth = Math.max(3, s * 0.09);
      ctx.strokeStyle = alpha(P.void, 0.7);
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = P.warm;
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.5, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2);
      ctx.stroke();
    }
    // relight ring over the Warden's torch
    const W = sim.warden;
    if (W && W.relight >= 0) {
      const tc = sim.level.torches[W.relight];
      const f = W.relightT / sim.cfg.warden.relightTime;
      const cx = L + (tc.x + 0.5) * s;
      const cy = T + (tc.y + 0.5) * s;
      ctx.lineWidth = Math.max(3, s * 0.08);
      ctx.strokeStyle = P.torch;
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.5, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2);
      ctx.stroke();
    }
    // arrow to the exit once it is open (M5)
    const ex = sim.level.exit;
    if (ex && sim.obj.exitOpen && sim.phase === 'play') {
      const a = sim.alex;
      const dx = ex.x + 0.5 - a.x;
      const dy = ex.y + 0.5 - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 2.4) {
        const ang = Math.atan2(dy, dx);
        const r = s * (1.15 + 0.1 * Math.sin(t * 5));
        const cx = L + a.x * s + Math.cos(ang) * r;
        const cy = T + (a.y - 0.2) * s + Math.sin(ang) * r;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(s * 0.22, 0);
        ctx.lineTo(-s * 0.1, -s * 0.16);
        ctx.lineTo(-s * 0.02, 0);
        ctx.lineTo(-s * 0.1, s * 0.16);
        ctx.closePath();
        ctx.fillStyle = P.gold;
        ctx.fill();
        ctx.lineWidth = lineW(s);
        ctx.strokeStyle = OUT;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  /** Slowly drifting dust motes. Deterministic positions, no allocation. */
  drawMotes(ctx, cam, t) {
    ctx.fillStyle = P.cream;
    for (let i = 0; i < 34; i++) {
      const x = ((hash2(i, 1, 3) * cam.vw + t * (6 + hash2(i, 2, 3) * 10) * cam.scale * 0.02 + Math.sin(t * 0.4 + i) * 14) % cam.vw + cam.vw) % cam.vw;
      const y = ((hash2(i, 3, 3) * cam.vh - t * (3 + hash2(i, 4, 3) * 6) * cam.scale * 0.02) % cam.vh + cam.vh) % cam.vh;
      ctx.globalAlpha = 0.08 + 0.1 * Math.abs(Math.sin(t * 0.8 + i));
      ctx.fillRect(x, y, Math.max(1.5, cam.scale * 0.03), Math.max(1.5, cam.scale * 0.03));
    }
    ctx.globalAlpha = 1;
  }
}
