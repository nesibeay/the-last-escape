import { CONFIG } from './config.js';

// Persistent progress in localStorage (always in try/catch: private mode and quotas can throw).
const KEY = 'the-last-escape.v1';

const blank = () => ({ levels: {}, journal: {}, learned: {}, muted: false, seenIntro: false });
let mem = null;

function load() {
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(KEY);
    mem = raw ? { ...blank(), ...JSON.parse(raw) } : blank();
  } catch {
    mem = blank();
  }
  return mem;
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(mem));
  } catch {
    /* ignore: progress just will not survive a reload */
  }
}

export const save = {
  get data() {
    return load();
  },
  level(id) {
    const d = load();
    return d.levels[id] || { stars: 0, best: null, attempts: 0, closeCalls: 0, chest: false, ghost: false, done: false };
  },
  addAttempt(id) {
    const d = load();
    const l = this.level(id);
    l.attempts++;
    d.levels[id] = l;
    persist();
    return l.attempts;
  },
  /** Record a finished level; keeps the best time and the best stars. Returns { newBest, newStars }. */
  finish(id, { time, stars, chest, ghost, closeCalls }) {
    const d = load();
    const l = this.level(id);
    const newBest = l.best === null || time < l.best;
    const before = l.stars;
    l.done = true;
    l.best = newBest ? time : l.best;
    l.chest = l.chest || chest;
    l.ghost = l.ghost || ghost;
    // the three goals are independent, so they add up across runs
    const S = CONFIG.stars;
    l.stars = Math.max(l.stars, stars, S.escape + (l.chest ? S.chest : 0) + (l.ghost ? S.ghost : 0));
    const newStars = l.stars > before;
    l.closeCalls = closeCalls;
    d.levels[id] = l;
    persist();
    return { newBest, newStars, prev: l };
  },
  totalStars() {
    return Object.values(load().levels).reduce((n, l) => n + (l.done ? l.stars : 0), 0);
  },
  addJournal(key, entry) {
    const d = load();
    if (d.journal[key]) return false;
    d.journal[key] = entry;
    persist();
    return true;
  },
  learn(id) {
    const d = load();
    if (!d.learned[id]) {
      d.learned[id] = 1;
      persist();
    }
  },
  learned(id) {
    return !!load().learned[id];
  },
  set(key, value) {
    load()[key] = value;
    persist();
  },
  reset() {
    mem = blank();
    persist();
  },
};
