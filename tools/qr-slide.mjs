// Renders qr/the-last-escape-qr-slide.png (1920x1080): the QR code on the code-drawn poster, ready to drop into a deck.
import { ROOT, startServer, launch } from './lib.mjs';

const srv = await startServer(5194);
const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`${srv.url}tools/qr-slide.html`);
  await page.waitForFunction('window.__done === true');
  await page.screenshot({ path: ROOT + 'qr/the-last-escape-qr-slide.png' });
  console.log('wrote qr/the-last-escape-qr-slide.png (1920x1080)');
} finally {
  await browser.close();
  srv.stop();
}
