// A local stand-in for GitHub Pages, for the end-to-end tests and manual checks (ADR-042):
// serves dist/ under /History-Globe/ (like https://<user>.github.io/History-Globe/), answers
// byte-range requests (PMTiles needs them), and answers unknown paths with 404.html and status
// 404, as Pages does. No directory listings; nothing outside dist/ is reachable.
//   node scripts/serve-pages.mjs [port]   (default 4173; build with HG_BASE=/History-Globe/)
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../dist', import.meta.url));
const BASE = '/History-Globe/';
const PORT = Number(process.argv[2] ?? 4173);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.pbf': 'application/x-protobuf',
  '.pmtiles': 'application/octet-stream',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function fileFor(pathname) {
  if (!pathname.startsWith(BASE)) return null;
  const rel = normalize(decodeURIComponent(pathname.slice(BASE.length)) || 'index.html');
  const full = join(ROOT, rel);
  if (!full.startsWith(ROOT + sep) && full !== ROOT) return null;
  try {
    const stat = statSync(full);
    if (stat.isFile()) return { full, size: stat.size };
    const index = join(full, 'index.html');
    return { full: index, size: statSync(index).size };
  } catch {
    return null;
  }
}

createServer((req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://localhost');
  if (pathname === '/History-Globe') {
    res.writeHead(301, { Location: BASE }).end();
    return;
  }
  let file = fileFor(pathname);
  let status = 200;
  if (!file) {
    file = { full: join(ROOT, '404.html'), size: statSync(join(ROOT, '404.html')).size };
    status = 404;
  }
  const headers = {
    'Content-Type': TYPES[extname(file.full)] ?? 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'max-age=600', // what GitHub Pages sends
  };
  const range = status === 200 ? /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '') : null;
  if (range) {
    const start = range[1] === '' ? file.size - Number(range[2]) : Number(range[1]);
    const end = range[1] === '' || range[2] === '' ? file.size - 1 : Number(range[2]);
    if (start > end || end >= file.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${file.size}` }).end();
      return;
    }
    res.writeHead(206, {
      ...headers,
      'Content-Range': `bytes ${start}-${end}/${file.size}`,
      'Content-Length': end - start + 1,
    });
    if (req.method === 'HEAD') res.end();
    else createReadStream(file.full, { start, end }).pipe(res);
    return;
  }
  res.writeHead(status, { ...headers, 'Content-Length': file.size });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file.full).pipe(res);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`GitHub Pages stand-in: http://127.0.0.1:${PORT}${BASE}`);
});
