// Renders the code-drawn poster to PNG icons + the Open Graph card (assets/icons/*, assets/og.png). Run: npm run icons
import { mkdirSync } from 'node:fs';
import { ROOT, startServer, launch } from './lib.mjs';

const OUT = ROOT + 'assets/icons/';
mkdirSync(OUT, { recursive: true });
const JOBS = [
  ['icon-192.png', 192, 192, ''],
  ['icon-512.png', 512, 512, ''],
  ['maskable-512.png', 512, 512, ''],
  ['apple-touch-icon.png', 180, 180, ''],
  ['favicon-32.png', 32, 32, ''],
  ['../og.png', 1200, 630, 'title=1&tagline=' + encodeURIComponent('Light is the guard’s eyes.')],
  ['poster-portrait.png', 1080, 1920, 'title=1&tagline=' + encodeURIComponent('Light is the guard’s eyes.')],
];
const srv = await startServer(5198);
const browser = await launch();
try {
  for (const [file, w, h, extra] of JOBS) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.goto(`${srv.url}tools/poster.html?w=${w}&h=${h}&${extra}`);
    await page.waitForFunction('window.__done === true');
    await page.screenshot({ path: OUT + file, clip: { x: 0, y: 0, width: w, height: h } });
    await page.close();
    console.log('wrote', file);
  }
} finally {
  await browser.close();
  srv.stop();
}
