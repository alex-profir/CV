// Exploration board for the Settings icon (012-settings T010): nine cog variants in greys and white, at the
// dock's, the home screen's and a large size. Not the product; the chosen one becomes SettingsIcon.tsx.
// Run with `node specs/012-settings/design/icon-variants/build.mjs`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));

// A toothed outline: n teeth, root radius ri, tip radius ro, half-widths as fractions of the pitch.
function gear({ n = 8, ro = 22, ri = 16.5, root = 0.26, tip = 0.15, cx = 32, cy = 32, rot = 0 }) {
  const pitch = (2 * Math.PI) / n;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i * pitch - Math.PI / 2 + rot;
    for (const [ang, r] of [[-root, ri], [-tip, ro], [tip, ro], [root, ri]]) {
      const t = a + ang * pitch;
      pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
    }
  }
  return `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(' L')}Z`;
}
const circle = (cx, cy, r) => `M${cx + r} ${cy}a${r} ${r} 0 1 0-${2 * r} 0a${r} ${r} 0 1 0 ${2 * r} 0Z`;
const tile = (id, top, bottom) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#${id})"/>`;
const round = (fill) => `fill="${fill}" stroke="${fill}" stroke-width="2.2" stroke-linejoin="round"`;

const VARIANTS = [
  { name: '1 · Soft cog', svg: (id) => `${tile(id, '#f3f4f6', '#cdd0d6')}<path fill-rule="evenodd" ${round('#5b5f69')} d="${gear({ ro: 21, ri: 16, root: 0.27, tip: 0.17 })}${circle(32, 32, 8)}"/>` },
  { name: '2 · Graphite tile', svg: (id) => `${tile(id, '#3a3d46', '#1f2026')}<path fill-rule="evenodd" ${round('#f3f4f6')} d="${gear({ ro: 21, ri: 16, root: 0.27, tip: 0.17 })}${circle(32, 32, 8)}"/>` },
  { name: '3 · Fine twelve', svg: (id) => `${tile(id, '#f6f7f8', '#d3d6db')}<path fill-rule="evenodd" fill="#7a7e88" d="${gear({ n: 12, ro: 23, ri: 19, root: 0.22, tip: 0.13 })}${circle(32, 32, 15)}"/><circle cx="32" cy="32" r="11.5" fill="none" stroke="#7a7e88" stroke-width="3"/><circle cx="32" cy="32" r="4.5" fill="#7a7e88"/>` },
  { name: '4 · Chunky six', svg: (id) => `${tile(id, '#a4a8b1', '#6f737d')}<path fill-rule="evenodd" ${round('#ffffff')} d="${gear({ n: 6, ro: 22, ri: 15, root: 0.3, tip: 0.2 })}${circle(32, 32, 8.5)}"/>` },
  { name: '5 · Two gears', svg: (id) => `${tile(id, '#f3f4f6', '#cdd0d6')}<path fill-rule="evenodd" ${round('#5b5f69')} d="${gear({ n: 10, ro: 17, ri: 13, root: 0.25, tip: 0.15, cx: 26, cy: 27 })}${circle(26, 27, 6)}"/><path fill-rule="evenodd" ${round('#9a9ea8')} d="${gear({ n: 8, ro: 11, ri: 8, root: 0.27, tip: 0.17, cx: 46, cy: 45, rot: 0.2 })}${circle(46, 45, 3.5)}"/>` },
  { name: '6 · Outline', svg: (id) => `${tile(id, '#f6f7f8', '#d3d6db')}<path fill="none" stroke="#4a4d56" stroke-width="3" stroke-linejoin="round" d="${gear({ ro: 22, ri: 16.5, root: 0.27, tip: 0.17 })}"/><circle cx="32" cy="32" r="7" fill="none" stroke="#4a4d56" stroke-width="3"/>` },
  { name: '7 · Spoked wheel', svg: (id) => `${tile(id, '#f3f4f6', '#cdd0d6')}<path fill-rule="evenodd" ${round('#5b5f69')} d="${gear({ n: 12, ro: 23, ri: 19, root: 0.22, tip: 0.13 })}${circle(32, 32, 14)}"/><g fill="#5b5f69"><rect x="30" y="18" width="4" height="28" rx="2"/><rect x="30" y="18" width="4" height="28" rx="2" transform="rotate(60 32 32)"/><rect x="30" y="18" width="4" height="28" rx="2" transform="rotate(120 32 32)"/></g><circle cx="32" cy="32" r="6" fill="#5b5f69"/><circle cx="32" cy="32" r="2.5" fill="#e9eaee"/>` },
  { name: '8 · Seal on grey', svg: (id) => `${tile(id, '#6f737d', '#464950')}<path ${round('#f3f4f6')} d="${gear({ n: 12, ro: 22, ri: 19.5, root: 0.3, tip: 0.2 })}"/><circle cx="32" cy="32" r="12" fill="#464950"/><circle cx="32" cy="32" r="5" fill="#f3f4f6"/>` },
  { name: '9 · Tilted metal', svg: (id) => `${tile(id, '#f6f7f8', '#c9ccd2')}<defs><linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8e929c"/><stop offset="1" stop-color="#3f424a"/></linearGradient></defs><path fill-rule="evenodd" fill="url(#${id}m)" stroke="url(#${id}m)" stroke-width="2" stroke-linejoin="round" d="${gear({ ro: 22, ri: 16.5, root: 0.27, tip: 0.17, rot: Math.PI / 8 })}${circle(32, 32, 8)}"/><circle cx="32" cy="32" r="12" fill="none" stroke="#ffffff55" stroke-width="1.5"/>` },
];

const icon = (v, i, size) => `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">${v.svg(`g${i}s${size}`)}</svg>`;
const html = `<!doctype html><meta charset="utf-8"><title>Settings icon variants</title>
<style>
body{margin:0;padding:32px;background:#171821;color:#ececf2;font:14px system-ui,sans-serif}
h1{font-size:16px;margin:0 0 24px;font-weight:600}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:28px 24px;max-width:1160px}
.card{background:#1b1c24;border:1px solid #ffffff1f;border-radius:12px;padding:18px 20px;display:flex;flex-direction:column;gap:14px}
.card h2{margin:0;font-size:13px;font-weight:600;color:#a3a3b0}
.row{display:flex;align-items:flex-end;gap:20px}
.dock{display:flex;gap:10px;padding:8px;border-radius:18px;background:#121218b3;border:1px solid #ffffff33;align-self:flex-start}
.other{width:48px;height:48px;border-radius:11px}
</style>
<h1>Settings icon: nine cog variants in greys and white (the 4 coloured placeholders stand for the CV, Terminal, Playground and Files icons)</h1>
<div class="grid">${VARIANTS.map((v, i) => `<div class="card"><h2>${v.name}</h2><div class="row">${icon(v, i, 128)}${icon(v, i, 64)}${icon(v, i, 48)}</div><div class="dock"><div class="other" style="background:#4f46c8"></div><div class="other" style="background:#1b1c24;border:3px solid #6b6f79;box-sizing:border-box"></div><div class="other" style="background:#2f78c4"></div><div class="other" style="background:#46291a"></div>${icon(v, i, 48)}</div></div>`).join('')}</div>`;
fs.writeFileSync(path.join(here, 'variants.html'), html);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1240, height: 960 }, deviceScaleFactor: 2 });
await page.setContent(html);
await page.screenshot({ path: path.join(here, 'variants.png'), fullPage: true });
await browser.close();
