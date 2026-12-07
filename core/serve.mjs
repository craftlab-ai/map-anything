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

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) reject(new Error('Payload too large'));
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);

  if (pathname === '/api/maps' && req.method === 'GET') {
    return sendJson(res, 200, { maps: loadAllMaps() });
  }

  if (pathname === '/api/maps' && req.method === 'POST') {
    try {
      const data = JSON.parse(await readBody(req));
      if (!data.id || !/^[a-z0-9-]+$/.test(data.id) || !Array.isArray(data.nodes)) {
        return sendJson(res, 400, { error: 'Invalid map payload' });
      }
      const targetDir = path.join(mapsDir, data.id);
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'map.json'), JSON.stringify(data, null, 2), 'utf8');
      return sendJson(res, 201, { saved: data.id });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname.startsWith('/maps/')) {
    return serveStatic(res, mapsDir, pathname.slice('/maps/'.length));
  }

  const target = pathname === '/' ? 'index.html' : pathname.slice(1);
  return serveStatic(res, appDir, target);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Map-Anything running at http://127.0.0.1:${PORT}`);
});
