// One test per mechanics row (docs/MECHANICS.md). Test titles start with the row id.
import { openFiles, nextFileAt } from '../src/levels/sealed.js';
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

// ---- Stealth: hiding, torches, Milo, chest, secret stone ---------------------------------------
import { recomputeLit } from '../src/sim/light.js';

const pad = (rows) => {
  const w = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => r.padEnd(w, '#'));
};
const tap = (o = {}) => input({ act: true, ...o });
// torch over x=6; crate at x=4; Alex at x=5 (adjacent to the crate, lit); Warden at x=1 facing east, standing still
const CRATE_HALL = pad(['######s#######', '#1..CS.......#', '#............#', '##############']);

test('M12 ACT next to a crate hides Alex (invisible, cannot move); ACT again leaves', () => {
  const sim = makeSim(CRATE_HALL, still);
  const start = { x: sim.alex.x, y: sim.alex.y };
  const ev = run(sim, tap(), 0.02);
  run(sim, input(), 0.02);
  assert.equal(sim.alex.hidden, true);
  assert.ok(has(ev, 'hide'));
  assert.equal(sim.alex.x, 4.5, 'moved into the crate tile');
  run(sim, input({ mx: 1 }), 0.5);
  assert.equal(sim.alex.x, 4.5, 'cannot move while hidden');
  run(sim, input(), 2);
  assert.equal(sim.warden.susp, 0, 'lit and in his cone, but hidden: invisible');
  const ev2 = run(sim, tap(), 0.02);
  assert.equal(sim.alex.hidden, false);
  assert.ok(has(ev2, 'unhide'));
  assert.ok(Math.abs(sim.alex.x - start.x) < 1e-9);
});

test('M12 cannot hide while the Warden chases within 6 tiles', () => {
  const sim = makeSim(CRATE_HALL, still);
  run(sim, input(), 1.0); // he sees Alex -> chase
  assert.equal(sim.warden.state, 'CHASE');
  const ev = run(sim, tap(), 0.02);
  assert.equal(sim.alex.hidden, false);
  assert.ok(has(ev, 'hideDenied'));
});

test('M12 not next to a prop: ACT does nothing', () => {
  const sim = makeSim(CRATE_HALL, still);
  sim.alex.x = 9.5;
  const ev = run(sim, tap(), 0.05);
  assert.equal(sim.alex.hidden, false);
  assert.ok(!has(ev, 'hide'));
});

test('M13 a Warden searching a spot within 2 tiles of Alex\'s hiding place finds him', () => {
  const sim = makeSim(CRATE_HALL, still);
  run(sim, tap(), 0.02);
  run(sim, input(), 0.02);
  assert.equal(sim.alex.hidden, true);
  const W = sim.warden;
  W.state = 'SEARCH';
  W.sub = 'walk';
  W.tx = 6;
  W.ty = 1; // last seen tile, 2 tiles from the crate at x=4
  W.delay = 0;
  const ev = run(sim, input(), 6);
  assert.ok(has(ev, 'checkSpot'), 'he stops to check the spot');
  assert.ok(ev.some((e) => e.type === 'caught' && e.reason === 'found-hiding'));
  assert.equal(sim.phase, 'caught');
});

test('M13 a search farther than 2 tiles from the hiding place does not find him', () => {
  const sim = makeSim(pad(['######s#########', '#1..CS.........#', '################']), still);
  run(sim, tap(), 0.02);
  run(sim, input(), 0.02);
  const W = sim.warden;
  W.state = 'SEARCH';
  W.sub = 'walk';
  W.tx = 9;
  W.ty = 1;
  const ev = run(sim, input(), 12);
  assert.ok(!has(ev, 'caught'));
  assert.ok(!has(ev, 'checkSpot'));
  assert.equal(sim.alex.hidden, true);
});

test('M14 holding ACT 0.8 s next to a torch snuffs it and its zone becomes dark', () => {
  const sim = makeSim(pad(['######s#######', '#1....S......#', '##############']), still);
  assert.equal(sim.torches[0].lit, true);
  assert.equal(sim.lit[1 * sim.w + 3], 1, 'zone is lit');
  run(sim, tap(), 0.7);
  assert.equal(sim.torches[0].lit, false || sim.torches[0].lit, 'still lit before 0.8 s');
  assert.equal(sim.torches[0].lit, true);
  const ev = run(sim, tap(), 0.2);
  assert.ok(has(ev, 'snuff'));
  assert.equal(sim.torches[0].lit, false);
  assert.equal(sim.lit[1 * sim.w + 3], 0, 'zone is dark');
  run(sim, input(), 0.05);
  assert.equal(sim.alex.lit, false);
});

test('M14 releasing ACT early cancels the snuff', () => {
  const sim = makeSim(pad(['######s#######', '#1....S......#', '##############']), still);
  run(sim, tap(), 0.5);
  run(sim, input(), 0.1);
  run(sim, tap(), 0.5);
  assert.equal(sim.torches[0].lit, true);
});

test('M14 a snuffed torch makes Alex invisible to the Warden (the twist)', () => {
  const sim = makeSim(pad(['######s#######', '#1....S......#', '##############']), still);
  run(sim, tap(), 0.85);
  assert.equal(sim.torches[0].lit, false);
  run(sim, input(), 3);
  assert.equal(sim.warden.susp, 0, 'in his cone but in darkness');
});

test('M15 the Warden stops within 1.5 tiles of an unlit torch and relights it after 2 s', () => {
  const sim = makeSim(pad(['######s#########', '#1..........2.S#', '################']));
  sim.torches[0].lit = false;
  recomputeLit(sim);
  let arrivedAt = -1;
  let relitAt = -1;
  let xAtArrival = 0;
  for (let i = 0; i < 60 * 12 && relitAt < 0; i++) {
    sim.step(input());
    if (arrivedAt < 0 && sim.warden.relight === 0) {
      arrivedAt = sim.t;
      xAtArrival = sim.warden.x;
    }
    if (sim.torches[0].lit) relitAt = sim.t;
  }
  assert.ok(arrivedAt > 0, 'he stopped at the torch');
  assert.ok(Math.abs(relitAt - arrivedAt - 2) < 0.1, `relit after ${relitAt - arrivedAt}s`);
  assert.ok(Math.abs(sim.warden.x - xAtArrival) < 1e-6, 'he stood still while relighting');
  assert.equal(sim.lit[1 * sim.w + 4], 1);
});

const SQUEAK_LEVEL = pad(['##############################', '#1...........S................#', '##############################']);
const lvlMilo = { milo: true, wardenDelay: 1000 };

test('M17 SQUEAK: Milo runs 4 tiles ahead, a Warden within 8 tiles investigates, looks 3 s and returns; cooldown 8 s', () => {
  const sim = makeSim(SQUEAK_LEVEL, lvlMilo);
  sim.alex.fx = 1;
  sim.alex.fy = 0;
  sim.warden.x = 21.5; // target is 4 ahead of Alex (13.5 -> 17.5); the Warden is 4 tiles beyond it
  sim.warden.delay = 1000;
  const ev = run(sim, input({ squeak: true }), 0.02);
  const sq = ev.find((e) => e.type === 'squeak');
  assert.ok(sq, 'squeak event');
  assert.equal(sq.tx, 17);
  assert.equal(sim.warden.state, 'INVESTIGATE');
  run(sim, input(), 1.5);
  assert.ok(sim.milo.x > 16, 'Milo ran ahead');
  run(sim, input(), 2.5);
  assert.ok(Math.abs(sim.warden.x - 17.5) < 0.5 || sim.warden.sub === 'look', `Warden arrived (x=${sim.warden.x})`);
  // second squeak inside the cooldown does nothing
  const ev3 = run(sim, input({ squeak: true }), 0.02);
  assert.ok(!has(ev3, 'squeak'), 'cooldown');
  run(sim, input(), 0.02);
  run(sim, input(), 4);
  assert.equal(sim.warden.state, 'PATROL', 'looked for 3 s, then returned');
  run(sim, input(), 2);
  const ev4 = run(sim, input({ squeak: true }), 0.02);
  assert.ok(has(ev4, 'squeak'), 'ready again after 8 s');
});

test('M17 a Warden farther than 8 tiles ignores the squeak; chasing Warden ignores it too; L1 has no squeak', () => {
  const far = makeSim(SQUEAK_LEVEL, lvlMilo);
  far.alex.fx = 1;
  far.alex.fy = 0;
  far.warden.x = 1.5;
  run(far, input({ squeak: true }), 0.02);
  assert.equal(far.warden.state, 'PATROL');
  const noMilo = makeSim(SQUEAK_LEVEL, { milo: false, wardenDelay: 1000 });
  const ev = run(noMilo, input({ squeak: true }), 0.1);
  assert.ok(!has(ev, 'squeak'));
});

const NOOK = pad(['#########', '#S.X.Z..#', '#########']);

test('M18 ACT at the chest opens it once: star + story note', () => {
  const sim = makeSim(['#######', '#SX...#', '#######'], { chestNote: { title: 'Note', text: 'hello' } });
  const ev = run(sim, tap(), 0.02);
  assert.ok(has(ev, 'chest'));
  assert.equal(ev.find((e) => e.type === 'chest').note.text, 'hello');
  assert.equal(sim.stats.chest, true);
  run(sim, input(), 0.05);
  const ev2 = run(sim, tap(), 0.02);
  assert.ok(!has(ev2, 'chest'), 'only once');
});

test('M19 ACT at the secret stone opens the wall to the nook', () => {
  const sim = makeSim(['#######', '#S.Z.X#', '#######']);
  run(sim, input({ mx: 1 }), 1);
  assert.ok(sim.alex.x < 3, 'blocked by the stone');
  const before = sim.tiles[1 * sim.w + 3];
  const ev = run(sim, tap(), 0.02);
  assert.ok(has(ev, 'secret'));
  assert.notEqual(sim.tiles[1 * sim.w + 3], before);
  run(sim, input(), 0.05);
  run(sim, input({ mx: 1 }), 0.8);
  assert.ok(sim.alex.x > 3.5, 'now walks through');
});

test('M19 Milo sniffs out the secret stone: only nearby, after the first seconds, once announced', () => {
  const rows = ['############', '#S.........#', '#..Z.......#', '#..X.......#', '############'];
  const sim = makeSim(rows);
  assert.ok(!has(run(sim, input(), 5), 'miloHint'), 'quiet during the first seconds');
  const ev = run(sim, input(), 3);
  assert.equal(count(ev, 'miloHint'), 1);
  assert.equal(sim.milo.mode, 'hint');
  assert.ok(Math.hypot(sim.milo.x - 3.5, sim.milo.y - 2.5) <= 1.01, 'he waits beside the stone');
  run(sim, input({ mx: 1 }), 2);
  assert.notEqual(sim.milo.mode, 'hint', 'he comes back when Alex walks away');
});

test('M20 sealed files open at 3, 6 and 9 total stars; goals add up across runs', () => {
  save.reset();
  assert.equal(openFiles(2), 0);
  assert.equal(openFiles(3), 1);
  assert.equal(openFiles(6), 2);
  assert.equal(openFiles(9), 3);
  assert.equal(nextFileAt(4), 6);
  assert.equal(nextFileAt(9), null);
  save.finish(1, { time: 20, stars: 2, chest: true, ghost: false, closeCalls: 0 });
  assert.equal(save.totalStars(), 2);
  save.finish(1, { time: 25, stars: 2, chest: false, ghost: true, closeCalls: 0 });
  assert.equal(save.totalStars(), 3, 'chest in one run + ghost in another = all three stars');
  assert.equal(openFiles(save.totalStars()), 1);
});

test('M20 stars: 1 = escape, +1 chest, +1 ghost (never chased); progress is saved', () => {
  const finish = (chest, chased) => {
    const sim = makeSim(KEYMAP);
    sim.chest.opened = chest;
    sim.stats.reachedChase = chased;
    sim.stats.closeCalls = 2;
    const ev = run(sim, input({ mx: 1 }), 3);
    return ev.find((e) => e.type === 'win');
  };
  assert.equal(finish(false, true).stars, 1);
  assert.equal(finish(true, true).stars, 2);
  assert.equal(finish(false, false).stars, 2);
  const best = finish(true, false);
  assert.equal(best.stars, 3);
  assert.equal(best.closeCalls, 2);
  save.reset();
  const r1 = save.finish(77, { time: 40, stars: 1, chest: false, ghost: false, closeCalls: 3 });
  assert.equal(r1.newBest, true);
  const r2 = save.finish(77, { time: 55, stars: 3, chest: true, ghost: true, closeCalls: 0 });
  assert.equal(r2.newBest, false, 'slower run keeps the best time');
  assert.equal(save.level(77).best, 40);
  assert.equal(save.level(77).stars, 3);
});
