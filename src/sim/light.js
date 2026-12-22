// Torch light: static per-torch light masks, and the combined "lit" tile mask used for visibility.
import { SOLID } from './grid.js';
import { losClear } from './los.js';

/** Light intensity (0..1) of one torch per tile; 0 where the torch cannot reach (distance or walls). */
export function computeTorchMask(level, tiles, torch, radius) {
  const { w, h } = level;
  const mask = new Float32Array(w * h);
  const cx = torch.x + 0.5;
  const cy = torch.y + 0.5;
  const ex = torch.ex + 0.5;
  const ey = torch.ey + 0.5;
  const r = Math.ceil(radius);
  for (let y = Math.max(0, torch.y - r); y <= Math.min(h - 1, torch.y + r); y++) {
    for (let x = Math.max(0, torch.x - r); x <= Math.min(w - 1, torch.x + r); x++) {
      if (SOLID[tiles[y * w + x]] && !(x === torch.x && y === torch.y)) {
        // solid props/walls are lit only through their open neighbours (handled by the renderer)
        continue;
      }
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > radius) continue;
      if (!(x === torch.x && y === torch.y) && !(x === torch.ex && y === torch.ey) && !losClear(tiles, w, h, ex, ey, x + 0.5, y + 0.5)) continue;
      mask[y * w + x] = Math.max(0.05, 1 - d / radius);
    }
  }
  return mask;
}

export function computeTorchMasks(level, tiles, radius) {
  return level.torches.map((t) => computeTorchMask(level, tiles, t, radius));
}

/** Rebuild the combined boolean light mask from the torches that are currently lit. */
export function recomputeLit(sim) {
  const lit = sim.lit;
  lit.fill(0);
  for (let i = 0; i < sim.torches.length; i++) {
    if (!sim.torches[i].lit) continue;
    const m = sim.torchMasks[i];
    for (let j = 0; j < m.length; j++) if (m[j] > 0) lit[j] = 1;
  }
}

export function isLitAt(sim, x, y) {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= sim.w || ty >= sim.h) return false;
  return sim.lit[ty * sim.w + tx] === 1;
}
