// The one and only place where colours are defined. `npm run lint:palette` fails if a hex
// literal (or rgb()/hsl() literal) appears anywhere else in src/ or tools/.

export const PALETTE = Object.freeze({
  void: '#0D0A1A',
  navy: '#14182E',
  shadow: '#2A1F4D',
  stoneDark: '#4A4F6A',
  stoneMid: '#6B7089',
  stoneLight: '#9AA0B8',
  woodDark: '#3B2A1F',
  woodMid: '#7A4B2A',
  torch: '#FF9A3C',
  warm: '#FFD9A0',
  gold: '#FFCF4A',
  alert: '#E5484D',
  alex: '#3B82F6',
  skin: '#F2C6A0',
  cream: '#F4EEDC',
});

export const PALETTE_HEXES = Object.freeze(Object.values(PALETTE).map((h) => h.toUpperCase()));

const cache = new Map();

export function rgb(hex) {
  let c = cache.get(hex);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    cache.set(hex, c);
  }
  return c;
}

/** Colour with alpha, derived from a palette colour (never a new colour). */
export function alpha(hex, a) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

/** Linear mix of two palette colours, returned as a CSS string. Tints are computed, not new palette entries. */
export function mix(hexA, hexB, t) {
  const a = rgb(hexA);
  const b = rgb(hexB);
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`;
}

/** Push the palette into CSS custom properties so stylesheets never carry hex literals of their own. */
export function installCssVars(root = document.documentElement) {
  for (const [k, v] of Object.entries(PALETTE)) root.style.setProperty('--' + k, v);
}
