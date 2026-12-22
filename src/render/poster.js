// Code-drawn title poster: a silhouette fortress under a moon, one lit window, Alex tiny at the gate.
// (Replaced by the full version in the art commit.)
import { PALETTE as P } from './palette.js';

export function drawPoster(ctx, w, h) {
  ctx.fillStyle = P.void;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = P.navy;
  ctx.fillRect(0, h * 0.7, w, h * 0.3);
}
