// The simulation: one deterministic world, advanced in fixed steps. No DOM, no Math.random, no clocks.
import { CONFIG } from '../config.js';
import { parseLevel } from './grid.js';
import { mulberry32 } from './rng.js';
import { createAlex, updateAlex } from './alex.js';
import { createObjectives, createStats, updateObjectives } from './objectives.js';

// Fields that change while playing (everything else is static level data / config).
const DYNAMIC = ['tiles', 'alex', 'rngState', 'obj', 'stats'];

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
    this.tiles = L.tiles.slice();
    this.tick = 0;
    this.t = 0;
    this.phase = 'play'; // 'play' | 'caught' | 'won'
    this.events = [];
    this.alex = createAlex(L.start);
    this.obj = createObjectives(L);
    this.stats = createStats();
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
    this.tick++;
    this.t += dt;
    updateAlex(this, input, dt);
    updateObjectives(this, dt);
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
