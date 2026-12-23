// Everything Alex does with the ACT / SQUEAK buttons: hide (M12), snuff torches (M14), Milo's squeak (M17),
// optional chest (M18) and the secret stone (M19).
import { TILE, SOLID } from './grid.js';
import { computeTorchMasks, recomputeLit } from './light.js';
import { losClear } from './los.js';
import { investigate } from './warden.js';

export function createAct() {
  return { prev: false, sqPrev: false, hold: 0, target: -1, nearKind: '', nearIdx: -1, nearX: 0, nearY: 0 };
}

export function createMilo(start) {
  return { x: start.x - 0.6, y: start.y, tx: 0, ty: 0, mode: 'follow', timer: 0, cd: 0, face: 1, runT: 0 };
}

export function createFlags() {
  return { chestOpened: false, secretOpened: false, miloHinted: false };
}

const SIDES = [[0, -1], [-1, 0], [1, 0], [0, 1]];

/** M19: an open tile beside the unopened secret stone that Alex can see from nearby (or null). */
function hintSpot(sim, range) {
  const s = sim.level.secret;
  if (!s || sim.flags.secretOpened || sim.alex.hidden) return null;
  const a = sim.alex;
  if (Math.hypot(s.x + 0.5 - a.x, s.y + 0.5 - a.y) > range) return null;
  for (const [dx, dy] of SIDES) {
    const x = s.x + dx;
    const y = s.y + dy;
    if (!SOLID[sim.tiles[y * sim.w + x]] && losClear(sim.tiles, sim.w, sim.h, a.x, a.y, x + 0.5, y + 0.5)) return { x: x + 0.5, y: y + 0.5 };
  }
  return null;
}

/** Nearest thing Alex can interact with right now (writes into sim.act). */
function findNearest(sim) {
  const a = sim.alex;
  const A = sim.act;
  const L = sim.level;
  const reach = sim.cfg.alex.actReach;
  let bestD = Infinity;
  A.nearKind = '';
  A.nearIdx = -1;
  const consider = (kind, idx, tx, ty, r) => {
    const dx = tx + 0.5 - a.x;
    const dy = ty + 0.5 - a.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d <= r && d < bestD) {
      bestD = d;
      A.nearKind = kind;
      A.nearIdx = idx;
      A.nearX = tx;
      A.nearY = ty;
    }
  };
  for (let i = 0; i < L.hides.length; i++) consider('hide', i, L.hides[i].x, L.hides[i].y, reach);
  if (L.chest && !sim.flags.chestOpened) consider('chest', 0, L.chest.x, L.chest.y, reach);
  if (L.secret && !sim.flags.secretOpened) consider('secret', 0, L.secret.x, L.secret.y, reach);
  for (let i = 0; i < L.torches.length; i++) if (sim.torches[i].lit) consider('torch', i, L.torches[i].x, L.torches[i].y, sim.cfg.torch.reach);
}

export function updateInteract(sim, input, dt) {
  const a = sim.alex;
  const A = sim.act;
  const M = sim.milo;
  const pressed = input.act && !A.prev;
  const sqPressed = input.squeak && !A.sqPrev;
  A.prev = input.act;
  A.sqPrev = input.squeak;
  updateMilo(sim, dt);

  // ---- hiding: while hidden, ACT is the only thing that works -------------------------------------
  if (a.hidden) {
    A.hold = 0;
    A.nearKind = 'leave';
    if (pressed) {
      a.hidden = false;
      a.x = a.preX;
      a.y = a.preY;
      sim.emit('unhide', { x: a.x, y: a.y });
    }
    return;
  }

  findNearest(sim);
  const kind = A.nearKind;

  // ---- M14: hold ACT next to a lit torch --------------------------------------------------------
  if (kind === 'torch' && input.act) {
    if (A.target !== A.nearIdx) {
      A.target = A.nearIdx;
      A.hold = 0;
      sim.emit('snuffStart', { idx: A.nearIdx, x: A.nearX + 0.5, y: A.nearY + 0.5 });
    }
    A.hold += dt;
    if (A.hold >= sim.cfg.torch.snuffHold) {
      const idx = A.nearIdx;
      sim.torches[idx].lit = false;
      sim.torches[idx].snuff = 1;
      recomputeLit(sim);
      sim.emit('snuff', { idx, x: A.nearX + 0.5, y: A.nearY + 0.5 });
      A.hold = 0;
      A.target = -1;
    }
  } else {
    A.hold = 0;
    A.target = -1;
  }

  // ---- tap actions -------------------------------------------------------------------------------
  if (pressed) {
    if (kind === 'hide') tryHide(sim);
    else if (kind === 'chest') openChest(sim);
    else if (kind === 'secret') openSecret(sim);
  }

  // ---- M17: squeak -------------------------------------------------------------------------------
  if (sqPressed && sim.level.milo) trySqueak(sim);
}

function tryHide(sim) {
  const a = sim.alex;
  const A = sim.act;
  const W = sim.warden;
  if (W && W.state === 'CHASE') {
    const dx = W.x - a.x;
    const dy = W.y - a.y;
    if (Math.sqrt(dx * dx + dy * dy) < sim.cfg.warden.hideSafeDistance) {
      sim.emit('hideDenied', { why: 'the Warden is too close behind you' });
      return;
    }
  }
  a.preX = a.x;
  a.preY = a.y;
  a.hideX = A.nearX;
  a.hideY = A.nearY;
  a.hidden = true;
  a.x = A.nearX + 0.5;
  a.y = A.nearY + 0.5;
  a.moving = false;
  sim.emit('hide', { x: a.x, y: a.y, tile: sim.tiles[A.nearY * sim.w + A.nearX] });
}

function openChest(sim) {
  const L = sim.level;
  sim.flags.chestOpened = true;
  sim.stats.chest = true;
  sim.chest = { opened: true };
  sim.emit('chest', { x: L.chest.x + 0.5, y: L.chest.y + 0.5, note: L.def.chestNote ?? null });
}

function openSecret(sim) {
  const L = sim.level;
  sim.flags.secretOpened = true;
  sim.tiles[L.secret.y * sim.w + L.secret.x] = TILE.FLOOR;
  sim.torchMasks = computeTorchMasks(L, sim.tiles, sim.cfg.torch.lightRadius);
  recomputeLit(sim);
  if (sim.warden) sim.warden.nav.valid = false;
  sim.emit('secret', { x: L.secret.x + 0.5, y: L.secret.y + 0.5 });
}

function trySqueak(sim) {
  const a = sim.alex;
  const M = sim.milo;
  if (M.cd > 0 || a.hidden) return;
  const c = sim.cfg.milo;
  // the tile up to `aheadTiles` ahead in Alex's facing direction (shortened to the last open tile)
  let tx = Math.floor(a.x);
  let ty = Math.floor(a.y);
  const fx = a.fx === 0 && a.fy === 0 ? 0 : a.fx;
  const fy = a.fx === 0 && a.fy === 0 ? 1 : a.fy;
  for (let i = 1; i <= c.aheadTiles; i++) {
    const nx = Math.floor(a.x) + fx * i;
    const ny = Math.floor(a.y) + fy * i;
    if (nx < 0 || ny < 0 || nx >= sim.w || ny >= sim.h || SOLID[sim.tiles[ny * sim.w + nx]]) break;
    tx = nx;
    ty = ny;
  }
  M.cd = c.cooldown;
  M.mode = 'run';
  M.tx = tx;
  M.ty = ty;
  M.timer = 0;
  sim.emit('squeak', { tx, ty, x: a.x, y: a.y });
  const W = sim.warden;
  if (W && W.state !== 'CHASE') {
    const dx = tx + 0.5 - W.x;
    const dy = ty + 0.5 - W.y;
    if (Math.sqrt(dx * dx + dy * dy) <= sim.cfg.warden.investigateRange) investigate(sim, tx, ty);
  }
}

function updateMilo(sim, dt) {
  const M = sim.milo;
  const a = sim.alex;
  const c = sim.cfg.milo;
  M.cd = Math.max(0, M.cd - dt);
  const moveTo = (px, py, speed) => {
    const dx = px - M.x;
    const dy = py - M.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    const step = speed * dt;
    if (d <= step) {
      M.x = px;
      M.y = py;
      return true;
    }
    M.x += (dx / d) * step;
    M.y += (dy / d) * step;
    if (Math.abs(dx) > 0.01) M.face = dx > 0 ? 1 : -1;
    M.runT += dt;
    return false;
  };
  if (M.mode === 'run') {
    if (moveTo(M.tx + 0.5, M.ty + 0.5, c.runSpeed)) {
      M.mode = 'wait';
      M.timer = sim.cfg.warden.investigateLookTime;
    }
  } else if (M.mode === 'wait') {
    M.timer -= dt;
    if (M.timer <= 0) M.mode = 'return';
  } else if (M.mode === 'return') {
    if (moveTo(a.x, a.y, c.runSpeed)) M.mode = 'follow';
  } else if (M.mode === 'hint') {
    // stay at the stone until Alex wanders off or opens it
    const s = sim.level.secret;
    if (sim.flags.secretOpened || Math.hypot(s.x + 0.5 - a.x, s.y + 0.5 - a.y) > c.hintRange + 1) M.mode = 'return';
    else moveTo(M.tx, M.ty, c.runSpeed);
  } else {
    const spot = sim.t >= c.hintDelay ? hintSpot(sim, c.hintRange) : null;
    if (spot) {
      M.mode = 'hint';
      M.tx = spot.x;
      M.ty = spot.y;
      if (!sim.flags.miloHinted) {
        sim.flags.miloHinted = true;
        sim.emit('miloHint', { x: spot.x, y: spot.y });
      }
      return;
    }
    // follow a little behind Alex
    const bx = a.x - (a.fx || 0) * 0.75 + (a.fy ? 0.25 : 0);
    const by = a.y - (a.fy || 0) * 0.75 + (a.fx ? 0.25 : 0);
    const k = 1 - Math.exp(-6 * dt);
    const nx = M.x + (bx - M.x) * k;
    const ny = M.y + (by - M.y) * k;
    const tile = sim.tiles[Math.floor(ny) * sim.w + Math.floor(nx)];
    if (!SOLID[tile]) {
      if (Math.abs(nx - M.x) > 0.002) M.face = nx > M.x ? 1 : -1;
      M.x = nx;
      M.y = ny;
    }
  }
}
