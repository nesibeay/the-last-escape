import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLAYABLE } from '../src/levels/index.js';
import { solve } from './bot.js';

for (const lvl of PLAYABLE) {
  test(`solver bot completes level ${lvl.id} "${lvl.name}" (it is winnable) without being caught`, () => {
    const r = solve({ ...lvl.def, id: lvl.id });
    assert.equal(r.won, true, `bot did not finish: caught=${r.caught} t=${r.time.toFixed(1)}s keys=${r.sim.obj.keys}`);
    assert.ok(r.time < 240, `took ${r.time}s`);
  });
}
