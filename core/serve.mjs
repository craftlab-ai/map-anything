import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const appDir = path.join(rootDir, 'app');
const mapsDir = path.join(rootDir, 'maps');

const portArgIndex = process.argv.indexOf('--port');
const PORT = portArgIndex !== -1 ? Number(process.argv[portArgIndex + 1]) : Number(process.env.PORT || 4173);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp'
};

function loadAllMaps() {
  if (!fs.existsSync(mapsDir)) return [];
  const entries = fs.readdirSync(mapsDir, { withFileTypes: true }).filter((d) => d.isDirectory());
  const list = [];
  for (const dir of entries) {
    const file = path.join(mapsDir, dir.name, 'map.json');
    if (!fs.existsSync(file)) continue;
    try {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      list.push(data);
    } catch {
      // Ignore malformed JSON during listing; verify.mjs catches it
    }
  }
  return list;
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function serveStatic(res, baseDir, reqPath) {
  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(baseDir, safePath);
  if (!fullPath.startsWith(baseDir) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);

  if (pathname === '/api/maps') {
    return sendJson(res, 200, { maps: loadAllMaps() });
  }

  if (pathname.startsWith('/maps/')) {
    return serveStatic(res, mapsDir, pathname.slice('/maps/'.length));
  }

  const target = pathname === '/' ? 'index.html' : pathname.slice(1);
  return serveStatic(res, appDir, target);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Map-Anything rodando em http://127.0.0.1:${PORT}`);
});
