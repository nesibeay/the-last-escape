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

// ---- Objectives: keys and exit ---------------------------------------------------------------
const KEYMAP = [
  '###########',
  '#S.K.K.K.E#',
  '###########',
];

test('M3 touching a key collects it (n/3) and removes it', () => {
  const sim = makeSim(KEYMAP);
  const ev = run(sim, input({ mx: 1 }), 0.8);
  const keyEv = ev.filter((e) => e.type === 'key');
  assert.equal(keyEv.length, 1);
  assert.equal(keyEv[0].n, 1);
  assert.equal(sim.obj.keys, 1);
  assert.equal(sim.obj.keysTaken[0], 1);
  // walking back over the same tile does not collect again
  run(sim, input({ mx: -1 }), 0.8);
  assert.equal(sim.obj.keys, 1);
  assert.equal(sim.obj.exitOpen, false);
});

test('M4 touching the locked exit with fewer than 3 keys does nothing but report n/3', () => {
  const sim = makeSim(['#####', '#S.E#', '#####']);
  const ev = run(sim, input({ mx: 1 }), 1.2);
  const locked = ev.filter((e) => e.type === 'exitLocked');
  assert.ok(locked.length >= 1, 'exitLocked event');
  assert.equal(locked[0].keys, 0);
  assert.equal(sim.phase, 'play');
  assert.equal(sim.obj.exitOpen, false);
});

test('M5 collecting the 3rd key unlocks the exit', () => {
  const sim = makeSim(KEYMAP);
  const ev = run(sim, input({ mx: 1 }), 1.2); // keys 1 and 2 on the way
  assert.equal(sim.obj.keys, 2);
  assert.equal(sim.obj.exitOpen, false);
  const ev2 = run(sim, input({ mx: 1 }), 0.5);
  assert.equal(sim.obj.keys, 3);
  assert.equal(sim.obj.exitOpen, true);
  assert.ok(has(ev2, 'exitUnlocked'));
  assert.ok(!has(ev, 'exitUnlocked'));
});

test('M6 touching the unlocked exit completes the level', () => {
  const sim = makeSim(KEYMAP);
  const ev = run(sim, input({ mx: 1 }), 3);
  assert.equal(sim.phase, 'won');
  assert.ok(has(ev, 'win'));
  assert.ok(sim.stats.time > 0);
  assert.equal(sim.stats.stars >= 1, true);
});

// ---- Warden: vision, suspicion, chase, search ------------------------------------------------
import { save } from '../src/save.js';

const HALL = [
  '######s######',
  '#1...S.......#',
  '#############',
].map((r) => r.padEnd(13, '#'));
// A hall with a torch above x=6. Warden stands (wardenDelay) at x=1 facing east; Alex at x=5 is lit.
const still = { wardenDelay: 1000 };
const smallLight = { ...CONFIG, torch: { ...CONFIG.torch, lightRadius: 2 } };
const near = (a, b, eps) => Math.abs(a - b) <= eps;

test('M7 inside the cone AND lit: suspicion rises 0 -> 1 in 0.9 s', () => {
  const sim = makeSim(HALL, still);
  assert.equal(sim.alex.x, 5.5);
  run(sim, input(), 0.45);
  assert.ok(near(sim.warden.susp, 0.5, 0.03), `suspicion ${sim.warden.susp}`);
  assert.equal(sim.warden.state, 'SUSPICIOUS');
  const ev = run(sim, input(), 0.5);
  assert.equal(sim.warden.state, 'CHASE');
  assert.ok(has(ev, 'chase'));
});

test('M7 light is required: in the cone but in darkness he sees nothing; lit but out of the cone too', () => {
  const dark = makeSim(HALL, still, { config: smallLight });
  dark.alex.x = 3.5; // inside cone, range and line of sight, but beyond the torch
  run(dark, input(), 2);
  assert.equal(dark.warden.susp, 0);
  const behind = makeSim(['######s######', '#..S.1.......#', '#############'].map((r) => r.padEnd(13, '#')), still);
  behind.warden.ang = 0; // facing east, Alex is to the west
  run(behind, input(), 2);
  assert.equal(behind.warden.susp, 0, 'lit but behind him');
  const walled = makeSim(['######s#####', '#1..#.S.....#', '############'].map((r) => r.padEnd(13, '#')), still);
  run(walled, input(), 2);
  assert.equal(walled.warden.susp, 0, 'a wall blocks sight');
});

test('M8 leaving the light (or the cone) makes suspicion fall to 0 in 1.5 s; close call is counted', () => {
  const sim = makeSim(HALL, still, { config: smallLight });
  run(sim, input(), 0.5);
  assert.ok(sim.warden.susp > 0.5);
  sim.alex.x = 3.5; // step into the dark
  run(sim, input(), 0.3);
  assert.ok(sim.warden.susp > 0.1 && sim.warden.susp < 0.5, 'falling');
  const ev = run(sim, input(), 1.4);
  assert.equal(sim.warden.susp, 0);
  assert.equal(sim.warden.state, 'PATROL');
  assert.ok(has(ev, 'closeCall'));
  assert.equal(sim.stats.closeCalls, 1);
});

test('M9 suspicion 1 -> CHASE at speed 3.3 (Alex is faster at 3.6) and the ghost star is lost', () => {
  const sim = makeSim(HALL, still);
  run(sim, input(), 0.95);
  assert.equal(sim.warden.state, 'CHASE');
  assert.equal(sim.stats.reachedChase, true);
  const x0 = sim.warden.x;
  run(sim, input(), 0.3);
  assert.ok(near(sim.warden.x - x0, CONFIG.warden.chaseSpeed * 0.3, 0.12), `moved ${sim.warden.x - x0}`);
  assert.ok(CONFIG.warden.chaseSpeed < CONFIG.alex.speed);
});

test('M10 contact (< 0.6 tile) catches Alex: freeze, restart after 1.2 s, attempt counter +1', () => {
  const sim = makeSim(HALL, still);
  sim.alex.x = sim.warden.x + 0.5;
  const ev = run(sim, input(), 0.05);
  assert.equal(sim.phase, 'caught');
  assert.ok(has(ev, 'caught'));
  const px = sim.alex.x;
  run(sim, input({ mx: 1 }), 0.5);
  assert.equal(sim.alex.x, px, 'frozen while caught');
  assert.equal(sim.restartReady, false);
  const ev2 = run(sim, input(), 0.8);
  assert.equal(sim.restartReady, true);
  assert.ok(has(ev2, 'restartReady'));
  save.reset();
  const a1 = save.addAttempt(901);
  const a2 = save.addAttempt(901);
  assert.equal(a2, a1 + 1);
  const safe = makeSim(HALL, still);
  safe.alex.x = safe.warden.x + 0.7; // just outside 0.6
  run(safe, input(), 0.05);
  assert.equal(safe.phase, 'play');
});

test('M11 losing sight for 3 s during a chase -> SEARCH, then he looks around 3 s and returns to PATROL', () => {
  const sim = makeSim(HALL, still, { config: smallLight });
  run(sim, input(), 0.95);
  assert.equal(sim.warden.state, 'CHASE');
  sim.alex.x = 11.5; // far, dark, out of range
  run(sim, input(), 2.8);
  assert.equal(sim.warden.state, 'CHASE', 'still chasing the last seen position');
  const ev = run(sim, input(), 0.4);
  assert.equal(sim.warden.state, 'SEARCH');
  assert.ok(has(ev, 'lostSight'));
  assert.ok(has(ev, 'search'));
  const ev2 = run(sim, input(), 3.6);
  assert.equal(sim.warden.state, 'PATROL');
  assert.ok(has(ev2, 'patrolResume'));
});

test('M16 in a dark tile Alex is exposed only within 1.2 tiles of the Warden', () => {
  const sim = makeSim(HALL, still, { config: smallLight });
  sim.alex.x = 3.5; // 2.0 tiles away, dark
  run(sim, input(), 0.05);
  assert.equal(sim.alex.lit, false);
  assert.equal(sim.alex.exposed, false, 'dark and far: silhouette');
  sim.alex.x = 2.6; // 1.1 tiles away, still dark
  run(sim, input(), 0.05);
  assert.equal(sim.alex.lit, false);
  assert.equal(sim.alex.exposed, true, 'inside the lantern core');
  run(sim, input(), 0.6);
  assert.ok(sim.warden.susp > 0, 'he notices Alex at point blank');
});

test('Warden patrols his waypoints in order and pauses 1 s at each corner', () => {
  const rows = ['#######', '#1...2#', '#.#####', '#3..S.#', '#######'];
  const sim = makeSim(rows);
  const visited = [];
  let paused = 0;
  let before = 0;
  for (let i = 0; i < 60 * 40; i++) {
    sim.step(IDLE_INPUT);
    const W = sim.warden;
    if (W.pause > 0) paused += 1;
    if (before <= 0 && W.pause > 0) visited.push(`${Math.floor(W.x)},${Math.floor(W.y)}`);
    before = W.pause;
  }
  assert.deepEqual(visited.slice(0, 3), ['5,1', '1,3', '1,1']);
  assert.ok(paused >= 60 * 2.5, 'pauses at corners');
});
const IDLE_INPUT = input();
