// Records the solver bot's winning run of a level as a per-tick input list (deterministic sim => exact replay).
import { solve } from '../tests/bot.js';
import { getLevel } from '../src/levels/index.js';

export function recordRun(id) {
  const r = solve({ ...getLevel(id).def, id }, { record: true });
  if (!r.won) throw new Error(`bot could not finish level ${id}`);
  return { inputs: r.inputs, seconds: r.time };
}
