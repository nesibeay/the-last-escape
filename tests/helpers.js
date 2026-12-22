import { Sim } from '../src/sim/sim.js';

let n = 100;
/** Build a Sim from ASCII rows (see src/sim/grid.js legend). Extra level fields (milo, wardenDelay) via `extra`. */
export function makeSim(rows, extra = {}, opts = {}) {
  return new Sim({ id: n++, name: 'test', ascii: rows, ...extra }, opts);
}

export const IDLE = Object.freeze({ mx: 0, my: 0, act: false, squeak: false });
export const input = (o = {}) => ({ ...IDLE, ...o });

/** Run `seconds` of simulation. `inp` is an input object or (sim, tick) => input. Returns every event emitted. */
export function run(sim, inp, seconds) {
  const steps = Math.round(seconds * 60);
  const events = [];
  for (let i = 0; i < steps; i++) {
    sim.step(typeof inp === 'function' ? inp(sim, i) : inp);
    for (const e of sim.events) events.push(e);
  }
  return events;
}

export const has = (events, type) => events.some((e) => e.type === type);
export const count = (events, type) => events.filter((e) => e.type === type).length;

/** Place Alex at tile centre (tx, ty) (optionally offset). */
export function place(sim, tx, ty, ox = 0.5, oy = 0.5) {
  sim.alex.x = tx + ox;
  sim.alex.y = ty + oy;
}
