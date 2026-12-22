// Registry of all 20 levels. Levels 1-3 are playable; the rest are concept silhouettes on the select screen.
import l1 from './l1.js';
import l2 from './l2.js';
import l3 from './l3.js';

export const ACTS = [
  { id: 1, name: 'Cells', blurb: 'Patrol and hiding' },
  { id: 2, name: 'Archive', blurb: 'Light and Milo' },
  { id: 3, name: 'Laboratory', blurb: 'Switches and gates' },
  { id: 4, name: 'Fortress', blurb: 'Two guards, smarter AI' },
];

const TITLES = [
  ['Cell Block', 1], ['Whisper', 1], ['The Dark Wing', 1], ['Roll Call', 1], ['The Long Corridor', 1],
  ['Dust & Ledgers', 2], ['The Reading Room', 2], ['Candle Stacks', 2], ['Index of Names', 2], ['The Missing Page', 2],
  ['Cold Iron', 3], ['The Gate Switch', 3], ['Glass & Brass', 3], ['Pressure', 3], ['Subject Twenty-Seven', 3],
  ['Two Lanterns', 4], ['The Watchtower', 4], ["The Warden's Study", 4], ['The Gate House', 4], ['Daybreak', 4],
];

const DEFS = { 1: l1, 2: l2, 3: l3 };

export const LEVELS = TITLES.map(([name, act], i) => ({
  id: i + 1,
  name,
  act,
  actName: ACTS[act - 1].name,
  def: DEFS[i + 1] ?? null,
  playable: !!DEFS[i + 1],
}));

export const PLAYABLE = LEVELS.filter((l) => l.playable);
export const getLevel = (id) => LEVELS[id - 1] ?? null;
