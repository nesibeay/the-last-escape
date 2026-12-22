// Fails if any colour outside the palette appears in the project sources.
//  - JS: no hex / rgb() / hsl() literals at all outside src/render/palette.js
//  - HTML / CSS / manifest: hex literals must be palette colours; rgb()/hsl() literals are banned
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTE_HEXES } from '../src/render/palette.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const SKIP_DIRS = new Set(['node_modules', '.git', '.claude', 'docs', 'qr', 'assets', 'test-results', 'tmp']);
const EXT = new Set(['.js', '.mjs', '.html', '.css', '.webmanifest', '.json']);
const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g;
const FUNC = /\b(?:rgba?|hsla?)\(\s*\d/g;
const NAMED = /(?:fillStyle|strokeStyle|shadowColor|color|background(?:-color)?|border(?:-color)?)\s*[=:]\s*['"]?\s*(?:white|black|red|green|blue|yellow|orange|gray|grey|purple|pink|brown|cyan|magenta|silver|gold|transparent)\b/gi;

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name) || name === 'package-lock.json') continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) yield* walk(p);
    else if (EXT.has(extname(p))) yield p;
  }
}

export function lintPalette() {
  const problems = [];
  const allowed = new Set(PALETTE_HEXES);
  for (const file of walk(root)) {
    const rel = relative(root, file).split(sep).join('/');
    const isPalette = rel === 'src/render/palette.js';
    const isJs = rel.endsWith('.js') || rel.endsWith('.mjs');
    const lines = readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      if (line.includes('lint-ok')) return;
      if (!isPalette) {
        for (const m of line.matchAll(HEX)) {
          if (isJs || !allowed.has(m[0].toUpperCase())) problems.push(`${rel}:${i + 1} colour literal ${m[0]}`);
        }
        for (const m of line.matchAll(FUNC)) problems.push(`${rel}:${i + 1} colour function ${m[0]}…`);
        for (const m of line.matchAll(NAMED)) problems.push(`${rel}:${i + 1} named colour "${m[0]}"`);
      }
    });
  }
  return problems;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const problems = lintPalette();
  if (problems.length) {
    console.error('Palette lint failed:\n  ' + problems.join('\n  '));
    process.exit(1);
  }
  console.log('Palette lint OK: only palette colours are used.');
}
