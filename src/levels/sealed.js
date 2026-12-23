// Sealed files: the reward for collecting stars (M20). File i opens at CONFIG.stars.secretAt[i] total stars.
import { CONFIG } from '../config.js';

export const SEALED = [
  {
    title: 'Sealed File I: The Draught',
    text: 'The fortress does not keep prisoners to punish them. It keeps them to test a draught that erases memory, and it writes them down as numbers.',
  },
  {
    title: 'Sealed File II: Two Signatures',
    text: 'The first pages of the ledger carry two signatures: the Warden\u2019s, and yours. You recorded the trials before you understood them.',
  },
  {
    title: 'The Last Page: Twenty-Seven',
    text: 'You tore out page 27, the proof, and hid it. They gave you its number in place of your name. Find the page and the fortress cannot stay a secret.',
  },
];

const AT = CONFIG.stars.secretAt;

/** How many sealed files are open with this many stars. */
export const openFiles = (stars) => AT.filter((n) => stars >= n).length;
/** Stars needed for the next sealed file, or null when all are open. */
export const nextFileAt = (stars) => AT.find((n) => stars < n) ?? null;
