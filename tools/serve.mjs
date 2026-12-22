// Tiny static dev server with live reload (SSE). `npm run dev` -> http://localhost:5173
// Pages that include "</body>" get a reload snippet injected; any file change reloads open pages.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.PORT || process.argv[2] || 5173);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webm': 'video/webm', '.mp4': 'video/mp4',
};
const SNIPPET = `<script>new EventSource('/__reload').onmessage=()=>location.reload()</script>`;
const clients = new Set();

let timer = null;
for (const dir of ['src', 'tools', 'assets', '.']) {
  try {
    watch(join(root, dir), { recursive: dir !== '.' }, (_e, name) => {
      if (name && /node_modules|\.git/.test(name)) return;
      clearTimeout(timer);
      timer = setTimeout(() => clients.forEach((res) => res.write('data: reload\n\n')), 80);
    });
  } catch { /* directory may not exist yet */ }
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write('\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
  if (path === '' || path.endsWith(sep) || path.endsWith('/')) path += 'index.html';
  const file = join(root, path);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    const st = await stat(file);
    if (!st.isFile()) throw new Error('not a file');
    let body = await readFile(file);
    const type = TYPES[extname(file)] || 'application/octet-stream';
    if (type.startsWith('text/html') && !process.env.NO_RELOAD) body = Buffer.from(body.toString().replace('</body>', SNIPPET + '</body>'));
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
}).listen(port, () => console.log(`The Last Escape dev server: http://localhost:${port}/  (gallery: /tools/gallery.html)`));
