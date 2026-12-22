import { installCssVars } from './render/palette.js';
import { Game } from './game.js';

installCssVars();
const $ = (id) => document.getElementById(id);
const game = new Game({ canvas: $('game'), hud: $('hud'), touch: $('touch'), screens: $('screens') });
game.start();
window.__tle = game; // debugging / screenshot tooling hook

// Offline support: precaching service worker, only on the deployed (https) site so local edits are never cached.
if ('serviceWorker' in navigator && location.protocol === 'https:' && !location.search.includes('nosw')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
