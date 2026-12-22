import { test } from 'node:test';
import assert from 'node:assert/strict';

// Every browser module must at least load (catches bad imports/exports without needing a browser).
const modules = [
  '../src/render/art.js', '../src/render/world.js', '../src/render/characters.js', '../src/render/lighting.js',
  '../src/render/particles.js', '../src/render/renderer.js', '../src/render/camera.js', '../src/render/mechview.js',
  '../src/render/icons.js', '../src/render/poster.js', '../src/ui/eventlog.js', '../src/levels/index.js',
];

for (const m of modules) {
  test(`module loads: ${m.replace('../src/', '')}`, async () => {
    const mod = await import(m);
    assert.ok(Object.keys(mod).length > 0);
  });
}
