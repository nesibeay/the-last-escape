// `npm run shots`: plays the real game in headless Chromium and writes screenshots + a contact sheet to docs/screens/.
// BASE_URL=https://... npm run shots   to shoot the deployed site instead of the local one.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { ROOT, startServer, launch } from './lib.mjs';
import { PALETTE as P } from '../src/render/palette.js';
import { open, startLevel, startRun, waitTick, waitKeys, waitPhase } from './driver.mjs';

const OUT = ROOT + 'docs/screens/';
mkdirSync(OUT, { recursive: true });
const srv = process.env.BASE_URL ? { url: process.env.BASE_URL, stop() {} } : await startServer(5197);
const browser = await launch();
const shot = async (page, name) => {
  await page.screenshot({ path: `${OUT}${name}.png` });
  console.log('shot', name);
};
const fresh = (opts) => browser.newContext({ deviceScaleFactor: 1, ...opts });

try {
  // ---------- desktop 1280x720 ----------
  let ctx = await fresh({ viewport: { width: 1280, height: 720 } });
  let page = await ctx.newPage();
  await open(page, srv.url, '?nosw');
  await shot(page, '01-title');
  await page.evaluate(() => window.__tle.showSelect());
  await page.waitForTimeout(300);
  await shot(page, '02-level-select');

  await startLevel(page, 1);
  await page.waitForTimeout(500);
  await shot(page, '03-l1-start');
  await startRun(page, 1);
  await waitKeys(page, 1);
  await page.waitForTimeout(700);
  await shot(page, '04-l1-key-and-flashback');
  await page.evaluate(() => { window.__tle.debug = true; });
  await page.waitForTimeout(900);
  await shot(page, '05-l1-mechanics-view');
  await page.evaluate(() => { window.__tle.debug = false; });
  await waitKeys(page, 3);
  await page.waitForTimeout(500);
  await shot(page, '06-l1-exit-open');
  await waitPhase(page, 'won');
  await page.waitForTimeout(1600);
  await shot(page, '07-l1-complete');
  await page.evaluate(() => window.__tle.showJournal('title'));
  await page.waitForTimeout(400);
  await shot(page, '08-journal');

  // caught: put the Warden on top of Alex
  await startLevel(page, 1);
  await page.evaluate(() => {
    const s = window.__tle.sim;
    s.warden.x = s.alex.x + 0.4;
    s.warden.y = s.alex.y;
    s.warden.state = 'CHASE';
    s.lit.fill(1);
  });
  await page.waitForFunction("window.__tle.sim.phase === 'caught'", null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(350);
  await shot(page, '09-caught');

  for (const [id, secs, name] of [[2, 9, '10-l2-whisper'], [3, 9, '11-l3-dark-wing']]) {
    await startRun(page, id);
    await waitTick(page, secs * 60);
    await shot(page, name);
  }
  await ctx.close();

  // ---------- phone portrait 390x844 and landscape 844x390 (touch) ----------
  for (const [w, h, tag] of [[390, 844, 'portrait'], [844, 390, 'landscape']]) {
    ctx = await fresh({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    page = await ctx.newPage();
    await open(page, srv.url, '?nosw&touch');
    await shot(page, `20-phone-${tag}-title`);
    await startLevel(page, 1);
    await page.waitForTimeout(600);
    await shot(page, `21-phone-${tag}-l1`);
    await startRun(page, 1);
    await waitKeys(page, 1);
    await page.waitForTimeout(500);
    await shot(page, `22-phone-${tag}-key`);
    await ctx.close();
  }

  // ---------- contact sheet ----------
  const files = readdirSync(OUT).filter((f) => /^\d\d-.*\.png$/.test(f)).sort();
  const cells = files.map((f) => `<figure><img src="data:image/png;base64,${readFileSync(OUT + f).toString('base64')}"><figcaption>${f.replace('.png', '')}</figcaption></figure>`).join('');
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:16px;background:${P.void};color:${P.cream};font:12px sans-serif}
    .g{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end}figure{margin:0}img{display:block;height:300px;width:auto;border:1px solid ${P.stoneDark}}figcaption{padding-top:3px}</style><div class="g">${cells}</div>`;
  ctx = await fresh({ viewport: { width: 1600, height: 900 } });
  page = await ctx.newPage();
  await page.setContent(html);
  await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + 'contact-sheet.png', fullPage: true });
  console.log('shot contact-sheet');
  await ctx.close();
} finally {
  await browser.close();
  srv.stop();
}
