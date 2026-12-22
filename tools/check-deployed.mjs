// `npm run check:deployed`: opens the LIVE site in headless Chromium at three viewport sizes and checks
// load time, console errors, controls (touch on phones, keyboard on desktop), service worker, and a full Level 1 run.
// Screenshots + a JSON report go to docs/screens/ and docs/deployed-check.json. Exits non-zero on any failure.
import { mkdirSync, writeFileSync } from 'node:fs';
import { ROOT, launch } from './lib.mjs';
import { startRun, waitPhase, waitKeys, state } from './driver.mjs';

const BASE = process.env.BASE_URL || 'https://nesibeay.github.io/the-last-escape/';
const OUT = ROOT + 'docs/screens/';
mkdirSync(OUT, { recursive: true });
const SIZES = [
  { w: 390, h: 844, touch: true, tag: 'phone-portrait' },
  { w: 844, h: 390, touch: true, tag: 'phone-landscape' },
  { w: 1280, h: 720, touch: false, tag: 'desktop' },
];
const MAX_LOAD_MS = 3000;
const report = { url: BASE, date: new Date().toISOString(), results: [] };
let failed = 0;
const browser = await launch();

/** Cold-cache load time (ms until the game is ready), median of 3 fresh browser contexts to ignore network jitter. */
async function medianLoad(sz) {
  const times = [];
  for (let i = 0; i < 3; i++) {
    const c = await browser.newContext({ viewport: { width: sz.w, height: sz.h }, hasTouch: sz.touch, isMobile: sz.touch });
    const p = await c.newPage();
    const t = Date.now();
    await p.goto(BASE, { waitUntil: 'load' });
    await p.waitForFunction('window.__tle && window.__tle.sim');
    times.push(Date.now() - t);
    await c.close();
  }
  return times.sort((a, b) => a - b)[1];
}

for (const sz of SIZES) {
  const medianMs = await medianLoad(sz);
  const ctx = await browser.newContext({
    viewport: { width: sz.w, height: sz.h },
    hasTouch: sz.touch,
    isMobile: sz.touch,
    deviceScaleFactor: sz.touch ? 2 : 1,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`));
  const checks = {};
  const t0 = Date.now();
  const resp = await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForFunction('window.__tle && window.__tle.sim');
  checks.loadMs = medianMs;
  checks.status = resp.status();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}deployed-${sz.tag}-1-title.png` });

  // start the real game with the real Play button
  await page.click('button[data-a="play"]');
  await page.waitForFunction("window.__tle.mode === 'play'");
  await page.waitForTimeout(600);
  const before = await state(page);

  if (sz.touch) {
    // drag the dynamic joystick (left half of the screen) to the right with real touch events
    const cdp = await ctx.newCDPSession(page);
    const x0 = Math.round(sz.w * 0.2);
    const y0 = Math.round(sz.h * 0.6);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= 6; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + i * 12, y: y0 }] });
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}deployed-${sz.tag}-2-touch-move.png` });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const after = await state(page);
    checks.touchMoved = Math.hypot(after.alex[0] - before.alex[0], after.alex[1] - before.alex[1]) > 0.3;
    // the ACT button exists and is tappable
    checks.actButton = await page.locator('#touch button, #touch [data-act], #touch .btn-act').count() > 0;
  } else {
    await page.keyboard.down('ArrowDown');
    await page.waitForTimeout(500);
    await page.keyboard.up('ArrowDown');
    const after = await state(page);
    checks.keyboardMoved = Math.hypot(after.alex[0] - before.alex[0], after.alex[1] - before.alex[1]) > 0.3;
  }

  // full Level 1 run (the solver bot's recorded input list, replayed through the real game loop)
  await startRun(page, 1);
  await waitKeys(page, 1);
  checks.firstKeySeconds = Number((await state(page)).time.toFixed(1));
  await page.screenshot({ path: `${OUT}deployed-${sz.tag}-3-first-key.png` });
  await waitPhase(page, 'won');
  await page.waitForTimeout(1500);
  const end = await state(page);
  checks.l1Won = end.phase === 'won';
  checks.l1Seconds = Number(end.time.toFixed(1));
  await page.screenshot({ path: `${OUT}deployed-${sz.tag}-4-l1-complete.png` });

  // service worker + manifest + OG image
  checks.serviceWorker = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 5000))]);
    return !!reg;
  });
  if (sz.tag === 'desktop') {
    for (const p of ['manifest.webmanifest', 'assets/og.png', 'assets/icons/icon-512.png', 'qr/the-last-escape-qr.png']) {
      checks['http:' + p] = (await page.request.get(new URL(p, BASE).href)).status();
    }
  }

  checks.consoleErrors = errors.length;
  const ok = checks.status === 200 && checks.loadMs < MAX_LOAD_MS && errors.length === 0 && checks.l1Won && checks.firstKeySeconds < 15
    && (sz.touch ? checks.touchMoved && checks.actButton : checks.keyboardMoved) && checks.serviceWorker
    && Object.entries(checks).filter(([k]) => k.startsWith('http:')).every(([, v]) => v === 200);
  report.results.push({ viewport: `${sz.w}x${sz.h}`, tag: sz.tag, ok, checks, errors });
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${sz.w}x${sz.h}`, JSON.stringify(checks), errors.length ? errors : '');
  await ctx.close();
}
await browser.close();
writeFileSync(ROOT + 'docs/deployed-check.json', JSON.stringify(report, null, 2));
console.log(failed ? `${failed} viewport(s) FAILED` : 'All viewports passed.');
process.exit(failed ? 1 : 0);
