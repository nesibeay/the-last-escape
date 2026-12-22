// `npm run demo`: records docs/demo.webm - title, Play, a full Level 1 run (mechanics view on for a few seconds), end card.
// The run is the solver bot's winning input list replayed through the real game loop, so the video is exactly reproducible.
import { mkdirSync, renameSync, rmSync } from 'node:fs';
import { ROOT, startServer, launch } from './lib.mjs';
import { open, startRun, waitKeys, waitPhase, waitTick } from './driver.mjs';

const dir = ROOT + 'docs/.video-tmp/';
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const srv = process.env.BASE_URL ? { url: process.env.BASE_URL, stop() {} } : await startServer(5195);
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir, size: { width: 1280, height: 720 } } });
const page = await ctx.newPage();
try {
  await open(page, srv.url, '?nosw');
  await page.waitForTimeout(2500); // title
  await page.click('button[data-a="play"]');
  await page.waitForTimeout(1200);
  await startRun(page, 1);
  await waitKeys(page, 1);
  await page.waitForTimeout(1500); // first key + flashback
  await page.evaluate(() => { window.__tle.debug = true; }); // mechanics view on (the M key)
  await waitTick(page, 8 * 60);
  await page.evaluate(() => { window.__tle.debug = false; });
  await waitPhase(page, 'won');
  await page.waitForTimeout(3500); // end card
} finally {
  const video = page.video();
  await ctx.close();
  const tmp = await video.path();
  renameSync(tmp, ROOT + 'docs/demo.webm');
  await browser.close();
  srv.stop();
  rmSync(dir, { recursive: true, force: true });
}
console.log('wrote docs/demo.webm');
