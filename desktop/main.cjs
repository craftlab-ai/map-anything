const { app, BrowserWindow } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const appDir = path.join(rootDir, 'app');
const mapsDir = path.join(rootDir, 'maps');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

function loadMaps() {
  if (!fs.existsSync(mapsDir)) return [];
  return fs
    .readdirSync(mapsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => path.join(mapsDir, d.name, 'map.json'))
    .filter((file) => fs.existsSync(file))
    .map((file) => JSON.parse(fs.readFileSync(file, 'utf8')));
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

function startEmbeddedServer() {
  const server = http.createServer(async (req, res) => {
    const pathname = decodeURIComponent(new URL(req.url || '/', 'http://127.0.0.1').pathname);
    if (pathname === '/api/maps' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ maps: loadMaps() }));
      return;
    }

    if (pathname === '/api/maps' && req.method === 'POST') {
      try {
        const data = JSON.parse(await readBody(req));
        if (!data.id || !/^[a-z0-9-]+$/.test(data.id) || !Array.isArray(data.nodes)) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'Invalid map payload' }));
          return;
        }
        const targetDir = path.join(mapsDir, data.id);
        fs.mkdirSync(targetDir, { recursive: true });
        fs.writeFileSync(path.join(targetDir, 'map.json'), JSON.stringify(data, null, 2), 'utf8');
        res.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ saved: data.id }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }

    const rel = pathname === '/' ? 'index.html' : pathname.slice(1);
    const safePath = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
    const fullPath = path.join(appDir, safePath);
    if (!fullPath.startsWith(appDir) || !fs.existsSync(fullPath)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(fullPath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

let embedded;

app.whenReady().then(async () => {
  embedded = await startEmbeddedServer();
  const win = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 900,
    minHeight: 620,
    title: 'Map-Anything',
    autoHideMenuBar: true
  });
  win.loadURL(`http://127.0.0.1:${embedded.port}`);
});

app.on('window-all-closed', () => {
  if (embedded?.server) embedded.server.close();
  if (process.platform !== 'darwin') app.quit();
});
