// Keys, exit and level completion (M3, M4, M5, M6, M20).
import { TILE } from './grid.js';

export function createObjectives(level) {
  return {
    keysTaken: new Uint8Array(level.keys.length),
    keys: 0,
    exitOpen: false,
    exitMsgT: 0,
  };
}

export function createStats() {
  return { time: 0, closeCalls: 0, reachedChase: false, chest: false, stars: 0, ghost: false, caught: 0 };
}

export function updateObjectives(sim, dt) {
  const o = sim.obj;
  const a = sim.alex;
  const L = sim.level;
  const c = sim.cfg.alex;
  o.exitMsgT = Math.max(0, o.exitMsgT - dt);

  // M3: touch a key
  for (let i = 0; i < L.keys.length; i++) {
    if (o.keysTaken[i]) continue;
    const kx = L.keys[i].x + 0.5;
    const ky = L.keys[i].y + 0.5;
    const dx = a.x - kx;
    const dy = a.y - ky;
    if (dx * dx + dy * dy <= c.keyPickupRadius * c.keyPickupRadius) {
      o.keysTaken[i] = 1;
      o.keys++;
      sim.emit('key', { n: o.keys, total: L.keys.length, index: i, x: kx, y: ky });
      // M5: third key unlocks the exit
      if (o.keys === L.keys.length && L.exit) {
        o.exitOpen = true;
        sim.tiles[L.exit.y * sim.w + L.exit.x] = TILE.EXIT_OPEN;
        sim.emit('exitUnlocked', { x: L.exit.x + 0.5, y: L.exit.y + 0.5 });
      }
    }
  }

  // M4 / M6: touch the exit
  if (L.exit) {
    const pad = c.exitTouchPad;
    const near =
      Math.abs(a.x - (L.exit.x + 0.5)) < 0.5 + c.radius + pad && Math.abs(a.y - (L.exit.y + 0.5)) < 0.5 + c.radius + pad;
    if (near) {
      if (!o.exitOpen) {
        if (o.exitMsgT <= 0) {
          o.exitMsgT = 1.1;
          sim.emit('exitLocked', { keys: o.keys, need: L.keys.length });
        }
      } else if (Math.abs(a.x - (L.exit.x + 0.5)) < 0.5 && Math.abs(a.y - (L.exit.y + 0.5)) < 0.5) {
        completeLevel(sim);
      }
    }
  }
}

/** M6 + M20: level complete, stars. */
export function completeLevel(sim) {
  if (sim.phase === 'won') return;
  const st = sim.stats;
  st.time = sim.t;
  st.chest = !!sim.chest?.opened;
  st.ghost = !st.reachedChase;
  const S = sim.cfg.stars;
  st.stars = S.escape + (st.chest ? S.chest : 0) + (st.ghost ? S.ghost : 0);
  sim.phase = 'won';
  sim.emit('win', { time: st.time, stars: st.stars, chest: st.chest, ghost: st.ghost, closeCalls: st.closeCalls });
}
