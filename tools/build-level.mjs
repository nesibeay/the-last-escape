// Helper used while authoring levels: compose an ASCII map from rectangles and point edits, print it, check widths.
export function grid(w, h, fill = '#') {
  const g = Array.from({ length: h }, () => Array(w).fill(fill));
  return {
    g,
    rect(x0, y0, x1, y1, ch = '.') { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = ch; return this; },
    set(x, y, ch) { g[y][x] = ch; return this; },
    rows() { return g.map((r) => r.join('')); },
  };
}
