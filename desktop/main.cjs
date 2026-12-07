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

function startEmbeddedServer() {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url || '/', 'http://127.0.0.1').pathname);
    if (pathname === '/api/maps') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ maps: loadMaps() }));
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
