// Art gallery: draws every sprite with the real renderer functions, at 1x..4x, animated.
import { PALETTE, installCssVars } from '../src/render/palette.js';
import { drawCrate, drawBarrel, drawBunk, drawChest, drawBars, drawSconce, drawKeySprite, drawDoor, makeCanvas } from '../src/render/art.js';
import { drawAlex, drawWarden, drawMilo, drawAlertIcon } from '../src/render/characters.js';
import { drawKey, drawStar, drawSpeaker, drawPause, drawLock } from '../src/render/icons.js';
import { drawPoster } from '../src/render/poster.js';
import { buildWorldLayer } from '../src/render/world.js';
import { getLevel } from '../src/levels/index.js';
import { Sim } from '../src/sim/sim.js';
import { parseLevel } from '../src/sim/grid.js';

installCssVars();
const BASE = 32; // tile size at 1x
const $ = (id) => document.getElementById(id);

// palette strip
for (const [name, hex] of Object.entries(PALETTE)) {
  const d = document.createElement('div');
  d.className = 'sw';
  d.innerHTML = `<i style="background:${hex}"></i><span>${name}<br>${hex}</span>`;
  $('palette').appendChild(d);
}

const items = []; // {ctx, w, h, scale, draw(ctx, s, t)}
const dpr = Math.min(window.devicePixelRatio || 1, 2);

function section(title, entries, opts = {}) {
  const h = document.createElement('h2');
  h.textContent = title;
  $('sections').appendChild(h);
  for (const [name, draw, cell = [1, 1]] of entries) {
    const row = document.createElement('div');
    row.className = 'row';
    row.style.marginBottom = '10px';
    const label = document.createElement('div');
    label.style.cssText = 'width:110px;font-size:13px;align-self:center';
    label.textContent = name;
    row.appendChild(label);
    for (const scale of opts.scales || [1, 2, 3, 4]) {
      const fig = document.createElement('figure');
      const c = document.createElement('canvas');
      const s = BASE * scale;
      const W = s * cell[0];
      const H = s * cell[1];
      c.width = W * dpr;
      c.height = H * dpr;
      c.style.width = W + 'px';
      c.style.height = H + 'px';
      const ctx = c.getContext('2d');
      fig.appendChild(c);
      const cap = document.createElement('figcaption');
      cap.textContent = scale + 'x';
      fig.appendChild(cap);
      row.appendChild(fig);
      items.push({ ctx, W, H, s, draw });
    }
    $('sections').appendChild(row);
  }
}

const at = (fn) => (ctx, s) => fn(ctx, s);
section('Props', [
  ['crate', at(drawCrate)],
  ['barrel', at(drawBarrel)],
  ['bunk', at(drawBunk)],
  ['chest (closed)', (c, s) => drawChest(c, s, false)],
  ['chest (open)', (c, s) => drawChest(c, s, true)],
  ['bars', at(drawBars)],
  ['sconce (lit)', (c, s) => drawSconce(c, s, true)],
  ['sconce (snuffed)', (c, s) => drawSconce(c, s, false)],
  ['key', at(drawKeySprite)],
  ['door (locked)', (c, s) => drawDoor(c, s, 0, true)],
  ['door (open)', (c, s) => drawDoor(c, s, 1, false)],
]);

const chars = (fn) => (c, s, t) => { c.save(); fn(c, s, t); c.restore(); };
section('Alex', [
  ['down', chars((c, s, t) => drawAlex(c, s / 2, s * 1.2, s, { fx: 0, fy: 1, walk: t, moving: true, t })), [1, 1.3]],
  ['up', chars((c, s, t) => drawAlex(c, s / 2, s * 1.2, s, { fx: 0, fy: -1, walk: t, moving: true, t })), [1, 1.3]],
  ['side (right)', chars((c, s, t) => drawAlex(c, s / 2, s * 1.2, s, { fx: 1, fy: 0, walk: t, moving: true, t })), [1, 1.3]],
  ['idle', chars((c, s, t) => drawAlex(c, s / 2, s * 1.2, s, { fx: 0, fy: 1, walk: 0, moving: false, t })), [1, 1.3]],
  ['hidden in dark (M16)', chars((c, s, t) => drawAlex(c, s / 2, s * 1.2, s, { fx: 0, fy: 1, walk: t, moving: true, t, dim: 0.55 })), [1, 1.3]],
]);
section('The Warden', [
  ['facing down', chars((c, s, t) => drawWarden(c, s / 2, s * 1.2, s, { ang: Math.PI / 2, walk: t, moving: true, t })), [1, 1.3]],
  ['facing up', chars((c, s, t) => drawWarden(c, s / 2, s * 1.2, s, { ang: -Math.PI / 2, walk: t, moving: true, t })), [1, 1.3]],
  ['facing right', chars((c, s, t) => drawWarden(c, s / 2, s * 1.2, s, { ang: 0, walk: t, moving: true, t })), [1, 1.3]],
  ['chasing', chars((c, s, t) => drawWarden(c, s / 2, s * 1.2, s, { ang: 0, walk: t, moving: true, chase: true, t })), [1, 1.3]],
  ['idle', chars((c, s, t) => drawWarden(c, s / 2, s * 1.2, s, { ang: Math.PI / 2, walk: 0, moving: false, t })), [1, 1.3]],
]);
section('Milo', [
  ['idle', chars((c, s, t) => drawMilo(c, s / 2, s * 1.05, s, { face: 1, run: false, t })), [1, 1.3]],
  ['running', chars((c, s, t) => drawMilo(c, s / 2, s * 1.05, s, { face: -1, run: true, t, runT: t })), [1, 1.3]],
], { scales: [1, 2, 4] });
section('Alert icons', [
  ['suspicion 40%', chars((c, s, t) => drawAlertIcon(c, s / 2, s * 1.2, s, 'SUSPICIOUS', 0.4, t)), [1, 1.3]],
  ['suspicion 90%', chars((c, s, t) => drawAlertIcon(c, s / 2, s * 1.2, s, 'SUSPICIOUS', 0.9, t)), [1, 1.3]],
  ['chase', chars((c, s, t) => drawAlertIcon(c, s / 2, s * 1.2, s, 'CHASE', 1, t)), [1, 1.3]],
], { scales: [1, 2, 4] });
section('UI icons', [
  ['key', (c, s) => drawKey(c, s / 2, s / 2, s * 0.8)],
  ['star', (c, s) => drawStar(c, s / 2, s / 2, s * 0.4)],
  ['speaker', (c, s) => drawSpeaker(c, s / 2, s / 2, s * 0.8, false)],
  ['speaker (muted)', (c, s) => drawSpeaker(c, s / 2, s / 2, s * 0.8, true)],
  ['pause', (c, s) => drawPause(c, s / 2, s / 2, s * 0.8, false)],
  ['lock', (c, s) => drawLock(c, s / 2, s / 2, s * 0.8)],
], { scales: [1, 2, 4] });

// whole-level tiles (floor, walls, torches): one level at 1x..2x
const levelSim = new Sim(parseLevel({ ...getLevel(1).def, id: 1 }));
const layerCache = new Map();
section('Tiles: floor, walls, torches (Level 1, static layer)', [
  ['Level 1', (c, s) => {
    const layer = layerCache.get(s) || layerCache.set(s, buildWorldLayer(levelSim, s)).get(s);
    c.drawImage(layer, 0, 0);
  }, [levelSim.w, levelSim.h]],
], { scales: [1, 2] });

section('Title poster', [
  ['poster', (c, s) => drawPoster(c, s * 8, s * 5), [8, 5]],
], { scales: [1, 2] });

// render loop
let t = 0;
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if ($('anim').checked) t += dt;
  const lightBehind = $('light').checked;
  for (const it of items) {
    const { ctx, W, H, s } = it;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (lightBehind) {
      const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
      g.addColorStop(0, PALETTE.warm + '88');
      g.addColorStop(1, PALETTE.navy + '00');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    it.draw(ctx, s, t);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
