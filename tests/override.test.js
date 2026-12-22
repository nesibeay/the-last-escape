// Art overrides: nothing is requested unless listed; a listed PNG replaces the code-drawn sprite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadOverrides, getOverride, drawCharacterOverride } from '../src/render/override.js';
import { CONFIG } from '../src/config.js';

test('overrides: default build requests nothing (no 404s)', () => {
  assert.deepEqual([...CONFIG.render.overrides], []);
});

test('overrides: a listed PNG loads from assets/override/<name>.png and is drawn at the feet position', () => {
  const requested = [];
  globalThis.Image = class {
    set src(v) { requested.push(v); this.width = 40; this.height = 80; queueMicrotask(() => this.onload()); }
  };
  let changed = 0;
  loadOverrides(['alex'], () => changed++);
  return Promise.resolve().then(() => {
    assert.deepEqual(requested, ['assets/override/alex.png']);
    assert.equal(changed, 1);
    assert.ok(getOverride('alex'));
    const calls = [];
    const ctx = { save() {}, restore() {}, translate() {}, scale(x) { calls.push(['scale', x]); }, drawImage(...a) { calls.push(['draw', a.length]); }, set globalAlpha(v) {} };
    assert.equal(drawCharacterOverride(ctx, 'alex', 100, 100, 32, -1), true);
    assert.deepEqual(calls[0], ['scale', -1]);
    assert.equal(drawCharacterOverride(ctx, 'warden', 0, 0, 32), false, 'unlisted name falls back to the code-drawn art');
  });
});
