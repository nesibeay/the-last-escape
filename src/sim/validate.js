// Level validator (pure): used by tests and `tools/`. Returns a list of human-readable problems.
import { parseLevel, SOLID, TILE } from './grid.js';

/** BFS over tiles Alex can walk (secret stone and exit treated as open). Returns Int16Array of distances or -1. */
export function alexReach(level, from) {
  const { w, h } = level;
  const tiles = level.tiles.slice();
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === TILE.SECRET) tiles[i] = TILE.FLOOR;
    if (tiles[i] === TILE.EXIT) tiles[i] = TILE.EXIT_OPEN;
  }
  const dist = new Int16Array(w * h).fill(-1);
  const q = [from.y * w + from.x];
  dist[q[0]] = 0;
  for (let head = 0; head < q.length; head++) {
    const i = q[head];
    const x = i % w;
    const y = (i / w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (dist[j] !== -1 || SOLID[tiles[j]]) continue;
      dist[j] = dist[i] + 1;
      q.push(j);
    }
  }
  return dist;
}

export function validateLevel(def) {
  const problems = [];
  const name = `Level ${def.id} "${def.name}"`;
  const widths = new Set(def.ascii.map((r) => r.length));
  if (widths.size > 1) problems.push(`${name}: rows have different widths (${[...widths].join(', ')})`);
  let level;
  try {
    level = parseLevel(def);
  } catch (e) {
    return [`${name}: does not parse: ${e.message}`];
  }
  const { w } = level;
  const reach = alexReach(level, { x: Math.floor(level.start.x), y: Math.floor(level.start.y) });
  const at = (x, y) => reach[y * w + x];
  if (!level.exit) problems.push(`${name}: no exit`);
  if (level.keys.length !== 3) problems.push(`${name}: needs exactly 3 keys (has ${level.keys.length})`);
  for (const k of level.keys) if (at(k.x, k.y) < 0) problems.push(`${name}: key at ${k.x},${k.y} is unreachable`);
  if (level.exit) {
    const e = level.exit;
    if (at(e.x, e.y) < 0) problems.push(`${name}: exit is unreachable`);
  }
  if (level.chest) {
    const c = level.chest;
    const ok = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(c.x + dx, c.y + dy) >= 0);
    if (!ok) problems.push(`${name}: chest is unreachable`);
  }
  if (!level.waypoints.length) problems.push(`${name}: no patrol waypoints (1-9)`);
  level.waypoints.forEach((p, i) => {
    const t = level.tiles[Math.floor(p.y) * w + Math.floor(p.x)];
    if (t !== TILE.FLOOR) problems.push(`${name}: waypoint ${i + 1} is not on a floor tile`);
  });
  // the Warden must be able to walk the whole patrol loop
  if (level.waypoints.length > 1) {
    const wr = alexReach(level, { x: Math.floor(level.waypoints[0].x), y: Math.floor(level.waypoints[0].y) });
    level.waypoints.forEach((p, i) => {
      if (wr[Math.floor(p.y) * w + Math.floor(p.x)] < 0) problems.push(`${name}: waypoint ${i + 1} cannot be reached from waypoint 1`);
    });
  }
  if (!level.hides.length) problems.push(`${name}: no hiding spot (crate/barrel/bunk)`);
  if (def.flashbacks?.length !== level.keys.length) problems.push(`${name}: needs one flashback line per key`);
  if (!def.teaser) problems.push(`${name}: missing teaser for the end card`);
  return problems;
}
