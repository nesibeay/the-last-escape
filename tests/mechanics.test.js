// One test per mechanics row (docs/MECHANICS.md). Test titles start with the row id.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { makeSim, run, input, has, count } from './helpers.js';

const CORRIDOR = [
  '#########',
  '#S......#',
  '#########',
];

test('M1 Alex moves in 4 directions at 3.6 tiles/s', () => {
  const sim = makeSim(['#######', '#.....#', '#.....#', '#.....#', '#..S..#', '#######']);
  const x0 = sim.alex.x;
  run(sim, input({ mx: 1 }), 0.5);
  assert.ok(Math.abs(sim.alex.x - x0 - CONFIG.alex.speed * 0.5) < 0.03, 'moved speed * time to the right');
  const y0 = sim.alex.y;
  run(sim, input({ my: -1 }), 0.5);
  assert.ok(Math.abs(y0 - sim.alex.y - 1.8) < 0.03, 'moved up');
  run(sim, input({ mx: -1 }), 0.25);
  run(sim, input({ my: 1 }), 0.25);
  assert.equal(CONFIG.alex.speed, 3.6);
});

test('M1 only one direction at a time (no diagonals) and footstep events fire', () => {
  const sim = makeSim(['#######', '#.....#', '#.....#', '#..S..#', '#.....#', '#######']);
  const { x, y } = sim.alex;
  const ev = run(sim, input({ mx: 1, my: 1 }), 0.4);
  assert.ok(sim.alex.x > x, 'moved horizontally');
  assert.equal(sim.alex.y, y, 'did not move vertically');
  assert.ok(count(ev, 'step') >= 2, 'footstep events');
  assert.equal(sim.alex.moving, true);
});

test('M2 walking into a wall stops Alex, no passing through, with a bump event', () => {
  const sim = makeSim(CORRIDOR);
  const ev = run(sim, input({ mx: 1 }), 3);
  assert.ok(sim.alex.x < 8 - CONFIG.alex.radius + 1e-3, 'stopped before the wall tile');
  assert.ok(sim.alex.x > 7 - 0.01, 'reached the wall');
  assert.equal(sim.alex.moving, false);
  assert.ok(has(ev, 'bump'), 'bump event');
  const x = sim.alex.x;
  run(sim, input({ mx: 1 }), 1);
  assert.equal(sim.alex.x, x, 'still blocked');
});

test('determinism: same seed and same inputs give identical state', () => {
  const rows = ['#########', '#S......#', '#.......#', '#########'];
  const script = (s, i) => input({ mx: i % 90 < 45 ? 1 : 0, my: i % 90 >= 45 ? 1 : 0 });
  const a = makeSim(rows);
  const b = makeSim(rows);
  run(a, script, 5);
  run(b, script, 5);
  assert.deepEqual(a.alex, b.alex);
  assert.equal(a.tick, b.tick);
});
