// docs/MECHANICS.md is the source of truth: M1..M20 all exist and every row has at least one automated test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('docs: MECHANICS.md has rows M1..M20 in order', () => {
  const ids = [...read('docs/MECHANICS.md').matchAll(/^\| (M\d+) \|/gm)].map((m) => m[1]);
  assert.deepEqual(ids, Array.from({ length: 20 }, (_, i) => `M${i + 1}`));
});

test('docs: every mechanics row has at least one test whose title starts with its id', () => {
  const titles = [...read('tests/mechanics.test.js').matchAll(/^test\('(M\d+) /gm)].map((m) => m[1]);
  for (let i = 1; i <= 20; i++) assert.ok(titles.includes(`M${i}`), `no test for M${i}`);
});

test('docs: the README mechanics proof table lists a test for every row', () => {
  const readme = read('README.md');
  for (let i = 1; i <= 20; i++) assert.match(readme, new RegExp(`\\| M${i} \\|`), `README missing M${i}`);
});
