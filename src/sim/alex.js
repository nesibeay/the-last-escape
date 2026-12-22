// Alex: 4-direction movement with wall collision (M1, M2).
import { moveBody } from './collision.js';

export function createAlex(start) {
  return {
    x: start.x,
    y: start.y,
    fx: 0, // facing
    fy: 1,
    moving: false,
    bumpT: 0,
    stepAcc: 0,
    foot: 0,
    walkT: 0, // advances while walking (render bob)
    hidden: false,
    hideX: -1,
    hideY: -1,
    preX: 0,
    preY: 0,
    lit: false, // standing in torch light
    exposed: false, // visible to the Warden's eyes right now (lit or in the lantern core)
  };
}

/** Resolve the single movement direction (4-direction movement). Returns via the out object. */
export function pickDirection(mx, my, out) {
  if (mx !== 0 && my !== 0) {
    // Input layers already pick one axis; as a fallback prefer horizontal.
    my = 0;
  }
  out.dx = mx > 0 ? 1 : mx < 0 ? -1 : 0;
  out.dy = my > 0 ? 1 : my < 0 ? -1 : 0;
  return out;
}

const dir = { dx: 0, dy: 0 };

export function updateAlex(sim, input, dt) {
  const a = sim.alex;
  const c = sim.cfg.alex;
  a.bumpT = Math.max(0, a.bumpT - dt);
  a.moving = false;
  if (a.hidden || sim.phase !== 'play') return;
  pickDirection(input.mx, input.my, dir);
  if (dir.dx === 0 && dir.dy === 0) return;
  a.fx = dir.dx;
  a.fy = dir.dy;
  const px = a.x;
  const py = a.y;
  const dist = c.speed * dt;
  const blocked = moveBody(a, sim.tiles, sim.w, sim.h, c.radius, dir.dx * dist, dir.dy * dist, c.cornerAssist);
  const moved = Math.abs(a.x - px) + Math.abs(a.y - py);
  if (moved > dist * 0.2) {
    a.moving = true;
    a.walkT += dt;
    a.stepAcc += moved;
    if (a.stepAcc >= c.stepDistance) {
      a.stepAcc -= c.stepDistance;
      a.foot ^= 1;
      sim.emit('step', { foot: a.foot, x: a.x, y: a.y });
    }
  }
  if (blocked && moved < dist * 0.2 && a.bumpT <= 0) {
    a.bumpT = c.bumpCooldown;
    sim.emit('bump', { x: a.x, y: a.y });
  }
}
