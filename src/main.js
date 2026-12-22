import { CONFIG } from './config.js';
import { installCssVars } from './render/palette.js';
import { Sim } from './sim/sim.js';
import { Input } from './input/input.js';
import { Camera } from './render/camera.js';
import { drawDebugWorld } from './render/debug.js';
import l1 from './levels/l1.js';

installCssVars();
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(document.getElementById('touch'));
const cam = new Camera(CONFIG.camera);
let sim = new Sim(l1);

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.camera.maxDpr);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  cam.resize(canvas.width, canvas.height, sim.w, sim.h);
}
window.addEventListener('resize', resize);
resize();
cam.snap(sim.alex.x, sim.alex.y, sim.w, sim.h);

let last = performance.now();
let acc = 0;
function frame(now) {
  acc += Math.min((now - last) / 1000, CONFIG.maxFrameTime);
  last = now;
  while (acc >= CONFIG.dt) {
    sim.step(input.read());
    acc -= CONFIG.dt;
  }
  cam.update(1 / 60, sim.alex.x, sim.alex.y, sim.w, sim.h, sim.tick);
  drawDebugWorld(ctx, sim, cam);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__tle = { get sim() { return sim; } };
