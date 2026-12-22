// Helpers to drive the real game in a real browser through window.__tle (used by shots, demo recording, deployed check).
import { recordRun } from './runs.mjs';

const cache = new Map();
export function runFor(level) {
  if (!cache.has(level)) cache.set(level, recordRun(level));
  return cache.get(level);
}

export const open = async (page, base, query = '') => {
  await page.goto(`${base}${query}`, { waitUntil: 'load' });
  await page.waitForFunction('window.__tle && window.__tle.sim');
  await page.waitForTimeout(400);
};

/** Start a level from the title/select screens (via the game controller, same code path as the Play button). */
export const startLevel = (page, id) => page.evaluate((n) => window.__tle.startLevel(n), id);

/** (Re)start a level and feed the bot's recorded winning run into it, in one task so the sim cannot tick in between. */
export async function startRun(page, level) {
  const { inputs } = runFor(level);
  await page.evaluate(([n, inp]) => { window.__tle.startLevel(n); window.__tle.startReplay(inp); }, [level, inputs]);
}

export const waitTick = (page, tick, timeout = 60000) => page.waitForFunction((t) => window.__tle.sim.tick >= t, tick, { timeout });
export const waitKeys = (page, n, timeout = 60000) => page.waitForFunction((k) => window.__tle.sim.obj.keys >= k, n, { timeout });
export const waitPhase = (page, phase, timeout = 90000) => page.waitForFunction((p) => window.__tle.sim.phase === p, phase, { timeout });
export const state = (page) => page.evaluate(() => {
  const g = window.__tle;
  const s = g.sim;
  return { mode: g.mode, phase: s.phase, tick: s.tick, keys: s.obj.keys, time: s.t, warden: s.warden?.state, alex: [s.alex.x, s.alex.y] };
});
