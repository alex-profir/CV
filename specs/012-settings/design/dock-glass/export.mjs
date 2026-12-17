// Exports the built dock's liquid glass at 1440 × 900 (012-settings T138): over the wallpaper, and
// over a white window, the CV's, dragged down behind the dock. Run `npm run build`, then
// `node specs/012-settings/design/dock-glass/export.mjs`. Playwright's Chromium bends content, so
// these show the lens; the glass elsewhere is the same without the bend (FR-083).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '../../../../packages/web/dist/site');
const exports = path.resolve(here, '../exports');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const file = path.join(site, p);
  if (!file.startsWith(site) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.route('**/sw.js', (route) => route.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'networkidle' });
await page.waitForSelector('#os .dock-lens');
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(exports, 'desktop-21-dock-glass-1440.png') });
// The CV's window, its white page behind the dock.
const title = await page.locator('#os .window[data-view="cv"] .title-bar').boundingBox();
const dock = await page.locator('#os .dock').boundingBox();
const from = { x: title.x + 300, y: title.y + 12 };
const to = { x: from.x - (title.x + title.width / 2 - (dock.x + dock.width / 2)), y: dock.y - 260 };
await page.mouse.move(from.x, from.y);
await page.mouse.down();
for (let step = 1; step <= 10; step += 1) await page.mouse.move(from.x + ((to.x - from.x) * step) / 10, from.y + ((to.y - from.y) * step) / 10);
await page.mouse.up();
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(exports, 'desktop-22-dock-glass-white-1440.png') });
await browser.close();
server.close();
