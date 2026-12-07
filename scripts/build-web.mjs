import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const appDir = path.join(rootDir, 'app');
const mapsDir = path.join(rootDir, 'maps');
const outDir = path.join(rootDir, 'dist-web');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, 'maps'), { recursive: true });

for (const entry of fs.readdirSync(appDir, { withFileTypes: true })) {
  if (entry.isFile()) {
    fs.copyFileSync(path.join(appDir, entry.name), path.join(outDir, entry.name));
  }
}

const maps = [];
for (const dir of fs.readdirSync(mapsDir, { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const src = path.join(mapsDir, dir.name, 'map.json');
  if (!fs.existsSync(src)) continue;
  maps.push(JSON.parse(fs.readFileSync(src, 'utf8')));
}

fs.writeFileSync(
  path.join(outDir, 'maps', 'index.json'),
  JSON.stringify({ maps }, null, 2),
  'utf8'
);

console.log(`Static web build generated in dist-web/ (${maps.length} maps).`);
