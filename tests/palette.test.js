import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PALETTE, PALETTE_HEXES } from '../src/render/palette.js';
import { lintPalette } from '../tools/lint-palette.mjs';

test('palette has exactly the 15 art-direction colours', () => {
  assert.equal(Object.keys(PALETTE).length, 15);
  assert.equal(new Set(PALETTE_HEXES).size, 15);
  for (const v of Object.values(PALETTE)) assert.match(v, /^#[0-9A-F]{6}$/);
});

test('no colour outside the palette appears in sources', () => {
  assert.deepEqual(lintPalette(), []);
});
