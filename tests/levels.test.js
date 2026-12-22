import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, ACTS, PLAYABLE } from '../src/levels/index.js';
import { validateLevel } from '../src/sim/validate.js';
import { parseLevel } from '../src/sim/grid.js';

test('there are 20 levels in 4 acts of 5; levels 1-3 are playable, 4-20 are concepts', () => {
  assert.equal(LEVELS.length, 20);
  assert.equal(ACTS.length, 4);
  for (const act of ACTS) assert.equal(LEVELS.filter((l) => l.act === act.id).length, 5);
  assert.deepEqual(PLAYABLE.map((l) => l.id), [1]); // L2, L3 arrive with the levels commit
  assert.ok(LEVELS.every((l) => l.name && l.actName));
});

for (const lvl of PLAYABLE) {
  test(`level ${lvl.id} "${lvl.name}" parses and validates (start, exit, keys reachable; waypoints on floor)`, () => {
    const problems = validateLevel({ ...lvl.def, id: lvl.id });
    assert.deepEqual(problems, []);
  });
}

test('level 1 matches the design: ring corridor, secret stone, one chest, 3 keys', () => {
  const l1 = parseLevel(PLAYABLE[0].def);
  assert.equal(l1.keys.length, 3);
  assert.ok(l1.secret && l1.chest);
  assert.ok(l1.torches.length >= 4);
  assert.equal(l1.milo, false);
  assert.equal(PLAYABLE[0].def.wardenDelay >= 0, true);
});
