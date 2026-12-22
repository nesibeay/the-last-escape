// The Warden: patrol, suspicion, chase, search, investigate (M7-M11, M13, M15, M17).
// He sees Alex only if Alex is inside his vision cone AND exposed (in torch light, or inside his lantern core).
import { DEG } from '../config.js';
import { losClear } from './los.js';
import { createNav, ensureField } from './nav.js';
import { isLitAt, recomputeLit } from './light.js';

const TAU = Math.PI * 2;

export function angDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export function createWarden(level) {
  const wp = level.waypoints;
  if (!wp.length) return null;
  const p0 = wp[0];
  const p1 = wp[wp.length > 1 ? 1 : 0];
  return {
    x: p0.x,
    y: p0.y,
    ang: wp.length > 1 ? Math.atan2(p1.y - p0.y, p1.x - p0.x) : 0, // facing, radians (0 = east, y down)
    want: 0,
    dx: 0, // last movement direction (unit)
    dy: 1,
    moving: false,
    walkT: 0,
    state: 'PATROL', // PATROL | SUSPICIOUS | CHASE | SEARCH | INVESTIGATE
    sub: '', // sub-phase of SEARCH / INVESTIGATE: walk | look | check
    idx: wp.length > 1 ? 1 : 0, // waypoint he is heading to
    delay: level.wardenDelay,
    pause: 0,
    pauseMax: 0,
    base: 0, // facing the swing is centred on
    susp: 0, // suspicion 0..1
    peak: 0,
    seen: false,
    lost: 0, // seconds since he last saw Alex while chasing
    lastX: 0, // last position where he saw Alex
    lastY: 0,
    hasLast: false,
    tx: 0, // target tile for SEARCH / INVESTIGATE
    ty: 0,
    timer: 0,
    relight: -1, // torch he is currently relighting
    relightT: 0,
    nav: createNav(level.w, level.h),
  };
}

function setState(sim, W, state, sub = '') {
  if (W.state === state && W.sub === sub) return;
  const from = W.state;
  W.state = state;
  W.sub = sub;
  sim.emit('state', { from, to: state, sub });
}

export function caught(sim, reason) {
  if (sim.phase !== 'play') return;
  sim.phase = 'caught';
  sim.caughtT = 0;
  sim.restartReady = false;
  sim.stats.caught++;
  sim.emit('caught', { reason, x: sim.alex.x, y: sim.alex.y });
}

/** Walk toward the point (px, py) along the nav field. Returns true on arrival. Sets W.moving / W.dx / W.dy. */
function walkTo(sim, W, px, py, speed, dt) {
  const w = sim.w;
  const tx = Math.floor(px);
  const ty = Math.floor(py);
  const cx = Math.floor(W.x);
  const cy = Math.floor(W.y);
  let gx;
  let gy;
  if (cx === tx && cy === ty) {
    gx = px;
    gy = py;
  } else {
    ensureField(W.nav, sim.tiles, w, sim.h, tx, ty);
    const dist = W.nav.dist;
    const here = dist[cy * w + cx];
    if (here < 0) {
      W.moving = false;
      return false;
    }
    let best = here;
    let bx = cx;
    let by = cy;
    for (let k = 0; k < 4; k++) {
      const nx = cx + (k === 0 ? 1 : k === 1 ? -1 : 0);
      const ny = cy + (k === 2 ? 1 : k === 3 ? -1 : 0);
      if (nx < 0 || ny < 0 || nx >= w || ny >= sim.h) continue;
      const d = dist[ny * w + nx];
      if (d >= 0 && d < best) {
        best = d;
        bx = nx;
        by = ny;
      }
    }
    if (best === here) {
      W.moving = false;
      return false;
    }
    gx = bx + 0.5;
    gy = by + 0.5;
  }
  const vx = gx - W.x;
  const vy = gy - W.y;
  const len = Math.sqrt(vx * vx + vy * vy);
  const step = speed * dt;
  const final = cx === tx && cy === ty;
  if (len <= step) {
    if (len > 1e-6) {
      W.dx = vx / len;
      W.dy = vy / len;
    }
    W.x = gx;
    W.y = gy;
    W.moving = len > 1e-6;
    return final;
  }
  W.dx = vx / len;
  W.dy = vy / len;
  W.x += W.dx * step;
  W.y += W.dy * step;
  W.moving = true;
  return false;
}

function enterChase(sim, W) {
  W.susp = 1;
  W.peak = 0;
  W.lost = 0;
  sim.stats.reachedChase = true;
  setState(sim, W, 'CHASE');
  sim.emit('chase', { x: W.x, y: W.y });
}

function enterSearch(sim, W) {
  W.susp = 0;
  W.peak = 0;
  W.tx = Math.floor(W.lastX);
  W.ty = Math.floor(W.lastY);
  W.timer = 0;
  setState(sim, W, 'SEARCH', 'walk');
  sim.emit('search', { tx: W.tx, ty: W.ty });
}

function returnToPatrol(sim, W) {
  W.pause = 0;
  W.susp = Math.min(W.susp, 0.0001);
  setState(sim, W, 'PATROL');
  sim.emit('patrolResume');
}

/** Send the Warden to look at tile (tx, ty) (Milo's squeak, M17). */
export function investigate(sim, tx, ty) {
  const W = sim.warden;
  if (!W) return false;
  if (W.state === 'CHASE') return false;
  W.tx = tx;
  W.ty = ty;
  W.relight = -1;
  W.relightT = 0;
  setState(sim, W, 'INVESTIGATE', 'walk');
  sim.emit('investigate', { tx, ty });
  return true;
}

export function updateWarden(sim, dt) {
  const W = sim.warden;
  if (!W || sim.phase !== 'play') return;
  const cfg = sim.cfg.warden;
  const a = sim.alex;
  const cosA = Math.cos(W.ang);
  const sinA = Math.sin(W.ang);

  // ---- perception: cone AND line of sight AND exposed (light) -------------------------------
  const ex = a.x - W.x;
  const ey = a.y - W.y;
  const d = Math.sqrt(ex * ex + ey * ey);
  a.lit = isLitAt(sim, a.x, a.y);
  a.exposed = a.lit || d <= cfg.lanternCore; // M16
  let inCone = false;
  if (!a.hidden && d <= cfg.visionRange) {
    if (d < 0.05) inCone = true;
    else if ((ex * cosA + ey * sinA) / d >= sim.cosHalf) inCone = losClear(sim.tiles, sim.w, sim.h, W.x, W.y, a.x, a.y);
  }
  const seen = inCone && a.exposed;
  W.inCone = inCone;

  // ---- suspicion (M7, M8) -----------------------------------------------------------------
  if (seen) {
    if (!W.seen) sim.emit('seen', { susp: W.susp });
    W.susp = Math.min(1, W.susp + dt / cfg.suspicionRiseTime);
    if (W.susp > W.peak) W.peak = W.susp;
    W.lastX = a.x;
    W.lastY = a.y;
    W.hasLast = true;
  } else {
    if (W.seen) sim.emit('unseen', { susp: W.susp });
    if (W.state !== 'CHASE' && W.susp > 0) {
      W.susp = Math.max(0, W.susp - dt / cfg.suspicionFallTime);
      if (W.susp === 0) {
        if (W.peak >= cfg.closeCallPeak) {
          sim.stats.closeCalls++;
          sim.emit('closeCall', { count: sim.stats.closeCalls });
        }
        W.peak = 0;
      }
    }
  }
  W.seen = seen;
  W.want = W.ang;
  W.moving = false;

  // M9: suspicion full -> chase
  if (W.state !== 'CHASE' && W.susp >= 1) enterChase(sim, W);
  else if (W.state === 'PATROL' && W.susp > 0) {
    W.relight = -1;
    W.relightT = 0;
    setState(sim, W, 'SUSPICIOUS');
  }

  // ---- state behaviour ------------------------------------------------------------------------
  switch (W.state) {
    case 'PATROL':
      patrol(sim, W, cfg, dt);
      break;
    case 'SUSPICIOUS':
      if (W.hasLast) W.want = Math.atan2(W.lastY - W.y, W.lastX - W.x);
      if (W.susp <= 0) setState(sim, W, 'PATROL');
      break;
    case 'CHASE':
      if (seen) W.lost = 0;
      else W.lost += dt;
      if (W.lost >= cfg.loseSightTime) {
        sim.emit('lostSight', {});
        enterSearch(sim, W);
        break;
      }
      walkTo(sim, W, W.lastX, W.lastY, cfg.chaseSpeed, dt);
      if (W.moving) W.want = Math.atan2(W.dy, W.dx);
      break;
    case 'SEARCH':
      search(sim, W, cfg, dt);
      break;
    case 'INVESTIGATE':
      investigating(sim, W, cfg, dt);
      break;
    default:
  }

  // ---- facing ---------------------------------------------------------------------------------
  const rate = (W.state === 'CHASE' ? cfg.chaseTurnRate : cfg.turnRate) * dt;
  const diff = angDiff(W.ang, W.want);
  W.ang += Math.abs(diff) <= rate ? diff : Math.sign(diff) * rate;
  if (W.moving) W.walkT += dt;

  // ---- M10: contact -> caught ------------------------------------------------------------------
  if (!a.hidden) {
    const cx = a.x - W.x;
    const cy = a.y - W.y;
    if (cx * cx + cy * cy < cfg.catchDistance * cfg.catchDistance) caught(sim, 'contact');
  }
}

function patrol(sim, W, cfg, dt) {
  if (W.delay > 0) {
    W.delay -= dt;
    return;
  }
  if (relightCheck(sim, W, dt)) return; // M15: busy relighting a torch
  if (W.pause > 0) {
    W.pause -= dt;
    const prog = 1 - W.pause / W.pauseMax;
    W.want = W.base + Math.sin(TAU * prog) * cfg.lookSwing * DEG;
    return;
  }
  const wps = sim.level.waypoints;
  const wp = wps[W.idx];
  if (walkTo(sim, W, wp.x, wp.y, cfg.patrolSpeed, dt)) {
    W.idx = (W.idx + 1) % wps.length;
    const nx = wps[W.idx];
    W.base = nx.x === W.x && nx.y === W.y ? W.ang : Math.atan2(nx.y - W.y, nx.x - W.x);
    W.pause = W.pauseMax = cfg.waypointPause;
    W.want = W.ang;
  } else if (W.moving) W.want = Math.atan2(W.dy, W.dx);
}

function search(sim, W, cfg, dt) {
  const a = sim.alex;
  if (W.sub === 'walk') {
    const arrived = walkTo(sim, W, W.tx + 0.5, W.ty + 0.5, cfg.searchSpeed, dt);
    if (W.moving) W.want = Math.atan2(W.dy, W.dx);
    if (arrived) {
      const hx = a.hideX + 0.5 - (W.tx + 0.5);
      const hy = a.hideY + 0.5 - (W.ty + 0.5);
      if (a.hidden && Math.sqrt(hx * hx + hy * hy) <= cfg.checkSpotDistance) {
        // M13: he checks the spot where Alex is hiding
        W.sub = 'check';
        W.timer = cfg.checkSpotTime;
        sim.emit('checkSpot', { x: a.hideX + 0.5, y: a.hideY + 0.5 });
      } else {
        W.sub = 'look';
        W.timer = cfg.searchLookTime;
        W.base = W.ang;
      }
    }
  } else if (W.sub === 'check') {
    W.want = Math.atan2(a.hideY + 0.5 - W.y, a.hideX + 0.5 - W.x);
    W.timer -= dt;
    if (W.timer <= 0) {
      if (a.hidden) caught(sim, 'found-hiding');
      else {
        W.sub = 'look';
        W.timer = cfg.searchLookTime;
        W.base = W.ang;
      }
    }
  } else {
    W.timer -= dt;
    const prog = 1 - Math.max(0, W.timer) / cfg.searchLookTime;
    W.want = W.base + Math.sin(TAU * prog) * cfg.searchSwing * DEG;
    if (W.timer <= 0) returnToPatrol(sim, W);
  }
}

function investigating(sim, W, cfg, dt) {
  if (W.sub === 'walk') {
    const arrived = walkTo(sim, W, W.tx + 0.5, W.ty + 0.5, cfg.investigateSpeed, dt);
    if (W.moving) W.want = Math.atan2(W.dy, W.dx);
    if (arrived) {
      W.sub = 'look';
      W.timer = cfg.investigateLookTime;
      W.base = W.ang;
    }
  } else {
    W.timer -= dt;
    const prog = 1 - Math.max(0, W.timer) / cfg.investigateLookTime;
    W.want = W.base + Math.sin(TAU * prog) * cfg.searchSwing * DEG;
    if (W.timer <= 0) returnToPatrol(sim, W);
  }
}

/**
 * M15: while patrolling, a Warden within 1.5 tiles of an unlit torch stops and relights it after 2 s.
 * Returns true while he is busy with it.
 */
function relightCheck(sim, W, dt) {
  const cfg = sim.cfg.warden;
  let best = -1;
  let bd = Infinity;
  for (let i = 0; i < sim.torches.length; i++) {
    if (sim.torches[i].lit) continue;
    const t = sim.level.torches[i];
    const dx = t.x + 0.5 - W.x;
    const dy = t.y + 0.5 - W.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d <= cfg.relightRadius && d < bd) {
      bd = d;
      best = i;
    }
  }
  if (best < 0) {
    W.relight = -1;
    W.relightT = 0;
    return false;
  }
  const t = sim.level.torches[best];
  if (W.relight !== best) {
    W.relight = best;
    W.relightT = 0;
    sim.emit('relightStart', { idx: best, x: t.x + 0.5, y: t.y + 0.5 });
  }
  W.relightT += dt;
  W.want = Math.atan2(t.y + 0.5 - W.y, t.x + 0.5 - W.x);
  if (W.relightT >= cfg.relightTime) {
    sim.torches[best].lit = true;
    sim.torches[best].relight = 1;
    recomputeLit(sim);
    sim.emit('relight', { idx: best, x: t.x + 0.5, y: t.y + 0.5 });
    W.relight = -1;
    W.relightT = 0;
  }
  return true;
}
