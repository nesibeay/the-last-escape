// The simulation: one deterministic world, advanced in fixed steps. No DOM, no Math.random, no clocks.
import { CONFIG, DEG } from '../config.js';
import { parseLevel } from './grid.js';
import { mulberry32 } from './rng.js';
import { createAlex, updateAlex } from './alex.js';
import { createObjectives, createStats, updateObjectives } from './objectives.js';
import { createWarden, updateWarden } from './warden.js';
import { computeTorchMasks, recomputeLit } from './light.js';
import { createAct, createMilo, createFlags, updateInteract } from './interact.js';

// Fields that change while playing (everything else is static level data / config).
const DYNAMIC = ['tiles', 'alex', 'rngState', 'obj', 'stats', 'warden', 'torches', 'lit', 'act', 'milo', 'flags', 'chest'];

export class Sim {
  constructor(levelDef, opts = {}) {
    this.cfg = opts.config ?? CONFIG;
    this.level = levelDef.tiles ? levelDef : parseLevel(levelDef);
    const L = this.level;
    this.w = L.w;
    this.h = L.h;
    this.seed = opts.seed ?? this.cfg.seed;
    this.rng = mulberry32(this.seed);
    this.rngState = 0;
    this.cosHalf = Math.cos(this.cfg.warden.visionHalfAngle * DEG);
    this.tiles = L.tiles.slice();
    this.tick = 0;
    this.t = 0;
    this.phase = 'play'; // 'play' | 'caught' | 'won'
    this.caughtT = 0;
    this.restartReady = false;
    this.events = [];
    this.alex = createAlex(L.start);
    this.obj = createObjectives(L);
    this.stats = createStats();
    this.warden = createWarden(L);
    this.torches = L.torches.map(() => ({ lit: true, snuff: 0, relight: 0 }));
    this.torchMasks = computeTorchMasks(L, this.tiles, this.cfg.torch.lightRadius);
    this.lit = new Uint8Array(L.w * L.h);
    recomputeLit(this);
    this.act = createAct();
    this.milo = createMilo(L.start);
    this.flags = createFlags();
    this.chest = { opened: false };
  }

  emit(type, data) {
    const e = { type, t: this.t };
    if (data) Object.assign(e, data);
    this.events.push(e);
    return e;
  }

  /** Advance one fixed step. `input` = { mx, my, act, squeak } (held states). */
  step(input) {
    const dt = this.cfg.dt;
    this.events.length = 0;
    if (this.phase === 'won') return;
    if (this.phase === 'caught') {
      this.caughtT += dt;
      if (!this.restartReady && this.caughtT >= this.cfg.caught.restartAfter) {
        this.restartReady = true;
        this.emit('restartReady');
      }
      return;
    }
    this.tick++;
    this.t += dt;
    updateAlex(this, input, dt);
    updateObjectives(this, dt);
    updateInteract(this, input, dt);
    updateWarden(this, dt);
  }

  /** Deep copy of the dynamic state (used by the solver bot and tests; allocates). */
  clone() {
    const c = Object.create(Sim.prototype);
    for (const k of Object.keys(this)) c[k] = this[k];
    for (const k of DYNAMIC) c[k] = structuredClone(this[k]);
    c.events = [];
    return c;
  }
}
