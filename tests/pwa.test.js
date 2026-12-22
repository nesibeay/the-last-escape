// PWA: manifest is valid, every icon exists, and the service worker precaches every game file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { listFiles, moduleLinks } from '../tools/build-sw.mjs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

test('pwa: manifest has name, relative start_url and icons that exist', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.ok(m.name && m.short_name);
  assert.ok(!m.start_url.startsWith('/'), 'start_url must be relative (GitHub Pages sub-path)');
  assert.ok(m.icons.some((i) => i.sizes === '512x512'));
  assert.ok(m.icons.some((i) => i.purpose === 'maskable'));
  for (const i of m.icons) assert.ok(existsSync(new URL(i.src, root)), i.src);
});

test('pwa: service worker precaches exactly the game files (run `npm run sw` if this fails)', () => {
  const sw = read('sw.js');
  const listed = JSON.parse(sw.match(/const FILES = (\[[\s\S]*?\]);/)[1]);
  assert.deepEqual(listed.filter((f) => f !== './').sort(), listFiles());
  for (const f of listed) assert.ok(f === './' || existsSync(new URL(f, root)), f);
});

test('pwa: index.html links manifest, theme-color and an Open Graph image; all paths are relative', () => {
  const h = read('index.html');
  assert.match(h, /rel="manifest" href="manifest\.webmanifest"/);
  assert.match(h, /name="theme-color"/);
  assert.match(h, /property="og:image" content="https:\/\/[^"]+\/assets\/og\.png"/);
  assert.match(h, /property="og:title"/);
  assert.ok(existsSync(new URL('assets/og.png', root)));
  for (const m of h.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    if (m[1].startsWith('http')) continue;
    assert.ok(!m[1].startsWith('/'), `absolute path in index.html: ${m[1]}`);
  }
});

test('pwa: no absolute asset paths in css or src', () => {
  for (const f of listFiles().filter((f) => /\.(css|js)$/.test(f))) {
    const src = read(f);
    assert.doesNotMatch(src, /url\(\s*['"]?\/(?!\/)/, `${f} has an absolute css url()`);
    assert.doesNotMatch(src, /(?:fetch|import)\(\s*['"]\/[^/]/, `${f} has an absolute fetch/import`);
  }
});

test('pwa: index.html preloads every module (run `npm run sw` if this fails)', () => {
  const m = read('index.html').match(/<!-- modulepreload:start[^>]*-->\n([\s\S]*?)\n<!-- modulepreload:end -->/);
  assert.ok(m, 'modulepreload block missing');
  assert.equal(m[1], moduleLinks());
});
