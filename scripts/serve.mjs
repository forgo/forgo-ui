#!/usr/bin/env node
/**
 * serve — zero-dependency static server for the repo (npm run dev).
 *
 *   node scripts/serve.mjs [port]      default 8000; / redirects to /docs/
 *
 * Every response is `Cache-Control: no-store`. Buildless means the browser
 * fetches src/*.js directly, and servers without cache headers (e.g.
 * `python3 -m http.server`) let browsers heuristically reuse stale modules —
 * new components then "don't render" until a hard refresh.
 *
 * Also exported as startServer() for test/cli.mjs.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8',
};

/** @returns {Promise<http.Server>} listening on `port` (0 = random) at 127.0.0.1 */
export function startServer(port = 0, host = '127.0.0.1') {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    let file = path.join(ROOT, decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (!url.pathname.endsWith('/')) { res.writeHead(301, { location: url.pathname + '/' + url.search }).end(); return; }
      file = path.join(file, 'index.html');
    }
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404, { 'content-type': 'text/plain' }).end('not found'); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(buf);
    });
  });
  return new Promise(r => server.listen(port, host, () => r(server)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const port = Number(process.argv[2] || process.env.PORT || 8000);
  const server = await startServer(port, 'localhost');
  const { port: p } = server.address();
  console.log(`forgo-ui dev server (no-store)\n  docs      http://localhost:${p}/docs/\n  pages     http://localhost:${p}/docs/component.html?name=theme\n  tests     http://localhost:${p}/test/`);
}
