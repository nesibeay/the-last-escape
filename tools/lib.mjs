// Shared helpers for the Node tools: a throw-away static server and a Playwright browser.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** Start tools/serve.mjs (no live reload) on a port; resolves once it answers. Returns { url, stop }. */
export async function startServer(port = 5199) {
  const child = spawn(process.execPath, ['tools/serve.mjs', String(port)], { cwd: ROOT, env: { ...process.env, NO_RELOAD: '1' }, stdio: 'ignore' });
  const url = `http://localhost:${port}/`;
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(url)).ok) return { url, stop: () => child.kill() }; } catch { /* not up yet */ }
    await sleep(100);
  }
  child.kill();
  throw new Error('dev server did not start');
}

export async function launch(opts = {}) {
  const { chromium } = await import('playwright');
  return chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader'], ...opts });
}
