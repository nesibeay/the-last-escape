// A look-ahead solver bot. It proves a level is winnable by playing it through the real simulation.
// Each decision it clones the sim, plays a few seconds ahead under three policies and picks the first safe one:
//   go      follow the shortest path to the next key (then the exit)
//   wait    stand still
//   retreat walk to the nearest unlit tile
// It never hides and never uses Milo; the levels must be solvable with timing and darkness alone.
import { Sim } from '../src/sim/sim.js';
import { parseLevel, SOLID, TILE } from '../src/sim/grid.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function bfsField(sim, gx, gy) {
  const { w, h } = sim;
  const dist = new Int16Array(w * h).fill(-1);
  const q = [gy * w + gx];
  dist[q[0]] = 0;
  for (let head = 0; head < q.length; head++) {
    const i = q[head];
    const x = i % w;
    const y = (i / w) | 0;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      const t = sim.tiles[j];
      if (dist[j] !== -1 || (SOLID[t] && t !== TILE.EXIT)) continue; // exit counts as walkable for planning
      dist[j] = dist[i] + 1;
      q.push(j);
    }
  }
  return dist;
}

/** Input that walks Alex down `field` (distance field to the goal tile). */
function walk(sim, field, goalX, goalY, out) {
  const a = sim.alex;
  const cx = Math.floor(a.x);
  const cy = Math.floor(a.y);
  out.mx = 0;
  out.my = 0;
  out.act = false;
  out.squeak = false;
  if (cx === goalX && cy === goalY) {
    const dx = goalX + 0.5 - a.x;
    const dy = goalY + 0.5 - a.y;
    if (Math.abs(dx) > 0.05 && Math.abs(dx) >= Math.abs(dy)) out.mx = Math.sign(dx);
    else if (Math.abs(dy) > 0.05) out.my = Math.sign(dy);
    return out;
  }
  const here = field[cy * sim.w + cx];
  let best = here;
  let nx = cx;
  let ny = cy;
  for (const [dx, dy] of DIRS) {
    const x = cx + dx;
    const y = cy + dy;
    if (x < 0 || y < 0 || x >= sim.w || y >= sim.h) continue;
    const d = field[y * sim.w + x];
    if (d >= 0 && d < best) {
      best = d;
      nx = x;
      ny = y;
    }
  }
  const stepX = nx - cx;
  const stepY = ny - cy;
  if (stepX !== 0) {
    const off = cy + 0.5 - a.y;
    if (Math.abs(off) > 0.12) out.my = Math.sign(off);
    else out.mx = stepX;
  } else if (stepY !== 0) {
    const off = cx + 0.5 - a.x;
    if (Math.abs(off) > 0.12) out.mx = Math.sign(off);
    else out.my = stepY;
  }
  return out;
}

export function solve(levelDef, opts = {}) {
  const { maxSeconds = 300, horizon = 150, decideEvery = 6, maxSusp = 0.4, log = false } = opts;
  const level = parseLevel(levelDef);
  const sim = new Sim(level, opts.simOpts);
  const cache = new Map();
  const fieldFor = (s, gx, gy) => {
    const key = `${gx},${gy},${s.obj.exitOpen ? 1 : 0}`;
    let f = cache.get(key);
    if (!f) cache.set(key, (f = bfsField(s, gx, gy)));
    return f;
  };
  const goalOf = (s) => {
    const a = s.alex;
    const cx = Math.floor(a.x);
    const cy = Math.floor(a.y);
    if (s.obj.keys >= s.level.keys.length) return s.level.exit;
    let best = null;
    let bd = Infinity;
    s.level.keys.forEach((k, i) => {
      if (s.obj.keysTaken[i]) return;
      const d = fieldFor(s, k.x, k.y)[cy * s.w + cx];
      if (d >= 0 && d < bd) {
        bd = d;
        best = k;
      }
    });
    return best;
  };
  const unlitTarget = (s) => {
    // nearest dark tile: BFS outwards from Alex
    const { w, h } = s;
    const a = s.alex;
    const start = Math.floor(a.y) * w + Math.floor(a.x);
    const seen = new Uint8Array(w * h);
    const q = [start];
    seen[start] = 1;
    for (let head = 0; head < q.length; head++) {
      const i = q[head];
      if (i !== start && !s.lit[i]) return { x: i % w, y: (i / w) | 0 };
      const x = i % w;
      const y = (i / w) | 0;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (seen[j] || SOLID[s.tiles[j]]) continue;
        seen[j] = 1;
        q.push(j);
      }
    }
    return null;
  };

  const inp = { mx: 0, my: 0, act: false, squeak: false };
  const record = opts.record ? [] : null; // per tick [mx, my, act, squeak] so a run can be replayed in the browser
  const policyInput = (s, policy) => {
    inp.mx = inp.my = 0;
    inp.act = inp.squeak = false;
    if (policy === 'wait') return inp;
    const g = policy === 'go' ? goalOf(s) : unlitTarget(s);
    if (!g) return inp;
    return walk(s, fieldFor(s, g.x, g.y), g.x, g.y, inp);
  };

  const evaluate = (policy) => {
    const c = sim.clone();
    let worst = 0;
    for (let i = 0; i < horizon; i++) {
      c.step(policyInput(c, policy));
      if (c.phase === 'caught') return { ok: false, worst: 2 };
      if (c.phase === 'won') return { ok: true, worst: 0 };
      if (c.warden) worst = Math.max(worst, c.warden.state === 'CHASE' ? 2 : c.warden.susp);
      if (worst > maxSusp) return { ok: false, worst };
    }
    return { ok: true, worst };
  };

  let policy = 'wait';
  const steps = Math.round(maxSeconds * 60);
  for (let i = 0; i < steps; i++) {
    if (i % decideEvery === 0) {
      let chosen = null;
      let fallback = { policy: 'retreat', worst: Infinity };
      for (const p of ['go', 'wait', 'retreat']) {
        const r = evaluate(p);
        if (r.ok) {
          chosen = p;
          break;
        }
        if (r.worst < fallback.worst) fallback = { policy: p, worst: r.worst };
      }
      policy = chosen ?? fallback.policy;
      if (log && i % 60 === 0) console.log(`${(i / 60).toFixed(1)}s ${policy} keys=${sim.obj.keys} W=${sim.warden?.state} susp=${sim.warden?.susp.toFixed(2)} pos=${sim.alex.x.toFixed(1)},${sim.alex.y.toFixed(1)}`);
    }
    const pi = policyInput(sim, policy);
    if (record) record.push([pi.mx, pi.my, pi.act ? 1 : 0, pi.squeak ? 1 : 0]);
    sim.step(pi);
    if (sim.phase === 'won') return { won: true, time: sim.t, stats: sim.stats, sim, inputs: record };
    if (sim.phase === 'caught') return { won: false, caught: true, time: sim.t, stats: sim.stats, sim };
  }
  return { won: false, caught: false, time: sim.t, stats: sim.stats, sim };
}
