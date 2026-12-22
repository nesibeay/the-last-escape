// Plain flat-colour tile view. Used until the full art pass and as the base of the mechanics overlay.
import { PALETTE as P } from './palette.js';
import { TILE } from '../sim/grid.js';

const FILL = {
  [TILE.FLOOR]: P.navy, [TILE.WALL]: P.stoneDark, [TILE.BARS]: P.stoneMid, [TILE.TORCH]: P.torch,
  [TILE.CRATE]: P.woodMid, [TILE.BARREL]: P.woodDark, [TILE.BUNK]: P.woodMid, [TILE.CHEST]: P.gold,
  [TILE.EXIT]: P.shadow, [TILE.SECRET]: P.stoneMid, [TILE.EXIT_OPEN]: P.warm,
};

export function drawDebugWorld(ctx, sim, cam) {
  const s = cam.scale;
  const L = cam.left;
  const T = cam.top;
  ctx.fillStyle = P.void;
  ctx.fillRect(0, 0, cam.vw, cam.vh);
  for (let y = 0; y < sim.h; y++) {
    for (let x = 0; x < sim.w; x++) {
      const t = sim.tiles[y * sim.w + x];
      ctx.fillStyle = t === TILE.TORCH && !sim.torches[sim.level.torches.findIndex((q) => q.x === x && q.y === y)].lit ? P.stoneDark : FILL[t] ?? P.void;
      ctx.fillRect(L + x * s, T + y * s, s - 1, s - 1);
    }
  }
  const a = sim.alex;
  if (!a.hidden) {
    ctx.fillStyle = P.alex;
    ctx.beginPath();
    ctx.arc(L + a.x * s, T + a.y * s, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  const M = sim.milo;
  ctx.fillStyle = P.stoneLight;
  ctx.beginPath();
  ctx.arc(L + M.x * s, T + M.y * s, s * 0.14, 0, Math.PI * 2);
  ctx.fill();
  const W = sim.warden;
  if (W) {
    ctx.fillStyle = W.state === 'CHASE' ? P.alert : P.cream;
    ctx.beginPath();
    ctx.arc(L + W.x * s, T + W.y * s, s * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }
}
