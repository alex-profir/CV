// Writes the interim local mockup of Settings (012-settings, T007 and T008) from the real built site:
// it serves `npm run build`'s output, opens Files' window and turns it into the Settings window as the
// feature would render it, fills in each state of ../wireframes.md and saves it as a script-free page
// beside its PNG. The pages read the site's own style sheets and fonts, copied into assets/, and
// mockup.css, which holds what Settings adds. Run with `node specs/012-settings/design/mockup/build.mjs`.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { themeValues } from '../../../../packages/tokens/src/tokens.generated.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '../../../../packages/web/dist/site');
const assets = path.join(here, 'assets');
const exports = path.resolve(here, '../exports');
fs.mkdirSync(assets, { recursive: true });
fs.mkdirSync(exports, { recursive: true });

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  if (p === '/mockup.css') return res.writeHead(200, { 'content-type': 'text/css' }).end(fs.readFileSync(path.join(here, 'mockup.css')));
  const file = path.join(site, p);
  if (!file.startsWith(site) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

// ---- The presets (T005's list: wallpaper glows, accent, focus, selections, the Playground's primary) --------
// Read from the tokens, so a retuned preset shows in the boards as it shows on the site (T132).
const NAMES = { graphite: 'Graphite', ocean: 'Ocean', ember: 'Ember', forest: 'Forest', violet: 'Violet' };
const PRESETS = Object.fromEntries(
  Object.entries(NAMES).map(([key, name]) => {
    const values = themeValues[`mode/light + motion/standard + palette/${key}`];
    return [key, { name, glow: values['color.wallpaper-glow'], glow2: values['color.wallpaper-glow-second'], accent: values['color.shell-accent'], sel: values['color.terminal-selection'] }];
  }),
);

// ---- Glyphs --------------------------------------------------------------------------------------------------
const svg = (body, cls = '') => `<svg class="${cls}" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${body}</svg>`;
const G = {
  check: svg('<path d="M3.5 8.5l3 3 6-7"/>'),
  info: svg('<circle cx="8" cy="8" r="6.5"/><path d="M8 7.2v4M8 4.8v.1"/>'),
  warn: svg('<path d="M8 2.2l6.2 11H1.8z"/><path d="M8 6.6v3.2M8 11.7v.1"/>', 'files-glyph-icon files-notice-glyph'),
  close: svg('<path d="M4 4l8 8M12 4l-8 8"/>', 'files-glyph-icon'),
  chev: svg('<path d="M6 3.5L10.5 8 6 12.5"/>', 'chev'),
  back: svg('<path d="M10 3.5L5.5 8l4.5 4.5"/>'),
  Appearance: svg('<circle cx="8" cy="8" r="6.3"/><circle cx="5.6" cy="6.2" r="1" /><circle cx="9.6" cy="5.4" r="1"/><circle cx="10.6" cy="9.4" r="1"/>', 'lead'),
  Accessibility: svg('<circle cx="8" cy="3.6" r="1.4"/><path d="M3 6.2l5 1.2 5-1.2M8 7.4v3M5.8 14l2.2-3.6 2.2 3.6"/>', 'lead'),
  Data: svg('<ellipse cx="8" cy="4" rx="5" ry="2"/><path d="M3 4v8c0 1.1 2.2 2 5 2s5-.9 5-2V4M3 8c0 1.1 2.2 2 5 2s5-.9 5-2"/>', 'lead'),
  About: svg('<circle cx="8" cy="8" r="6.3"/><path d="M8 7.2v4M8 4.8v.1"/>', 'lead'),
  lock: svg('<rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5.2a2.5 2.5 0 015 0V7"/>'),
};
const SECTIONS = ['Appearance', 'Accessibility', 'Data', 'About'];

// ---- The words (the design's Site text table in wireframes.md) --------------------------------------------------
const W = {
  themeHint: 'Colours the wallpaper and the accents of the shell and its apps. The CV keeps its own look.',
  wallHint: 'Two soft lights drift behind the windows and move away from the pointer.',
  reduced: 'Turned off because motion is reduced.',
  noGraphics: "This browser can't draw the moving wallpaper.",
  motionHint: 'Reduces animation and movement across the site, including the moving wallpaper.',
  motionSystem: 'Your device asks for less motion, so this stays on.',
  transHint: 'Solid makes the dock, menus and windows opaque.',
  textHint: "Scales the text of the shell and its apps. The CV keeps your browser's text size.",
  dataIntro: 'The site keeps these on this device. None of it leaves your device.',
  filesHint: 'Removes the files and folders you made. Settings and the Playground stay.',
  settingsHint: 'Puts every setting back: Graphite, moving wallpaper on, motion and transparency following your system, text size Default.',
  notKept: "This browser can't keep your settings. They work until you close this page.",
  failed: "Settings couldn't load.",
};

// ---- Section panels -------------------------------------------------------------------------------------------
const preset = (key, selected, focus) => {
  const p = PRESETS[key];
  return `<button type="button" class="settings-preset" role="radio" aria-checked="${selected}" tabindex="${selected ? 0 : -1}" data-preset="${key}"${focus ? ' data-focus=""' : ''}>
    <span class="settings-thumb" style="--glow:${p.glow};--glow2:${p.glow2};--acc:${p.accent}"><i class="thumb-window"><b class="thumb-bar"></b><b class="thumb-line a"></b><b class="thumb-line"></b></i><i class="thumb-dock"></i><span class="settings-check">${G.check}</span></span>
    <span class="settings-preset-name">${p.name}</span></button>`;
};
const heading = (name) => `<h2 id="settings-heading" tabindex="-1" data-focus-first="">${name}</h2>`;
const sw = (state) => {
  const on = state === 'on';
  const disabled = state === 'reduced' || state === 'nogpu';
  return `<button type="button" class="settings-switch" role="switch" aria-checked="${on}" aria-labelledby="mw-label"${disabled ? ' aria-disabled="true" aria-describedby="mw-reason"' : ''} data-req="012-settings-FR-030 012-settings-FR-039 012-settings-FR-040"></button>`;
};

const appearance = ({ selected = 'graphite', wall = 'on', focus = null } = {}) => `<div class="settings-panel">
  ${heading('Appearance')}
  <div class="settings-field" data-req="012-settings-FR-010 012-settings-FR-014 012-settings-FR-015">
    <span class="settings-label" id="theme-label">Theme</span>
    <p class="settings-hint">${W.themeHint}</p>
    <div class="settings-presets" role="radiogroup" aria-labelledby="theme-label">${Object.keys(PRESETS).map((k) => preset(k, k === selected, k === focus)).join('')}</div>
  </div>
  <hr class="settings-rule">
  <div class="settings-field">
    <div class="settings-row"><div><span class="settings-label" id="mw-label">Moving wallpaper</span><p class="settings-hint">${W.wallHint}</p></div>${sw(wall)}</div>
    ${wall === 'reduced' || wall === 'nogpu' ? `<p class="settings-reason" id="mw-reason">${G.info}<span>${wall === 'reduced' ? W.reduced : W.noGraphics}</span></p>` : ''}
  </div>
</div>`;

const seg = (label, values, chosen, hint, disabled = false) => `<div class="settings-field">
  <span class="settings-label" id="${label}-l">${label}</span><p class="settings-hint">${hint}</p>
  <div class="settings-seg" role="radiogroup" aria-labelledby="${label}-l"${disabled ? ' aria-disabled="true"' : ''}>${values.map((v) => `<button type="button" role="radio" aria-checked="${v === chosen}">${v === chosen ? G.check : ''}${v}</button>`).join('')}</div></div>`;

const accessibility = ({ motion = 'Follow system', system = false, transparency = 'Follow system', text = 'Default' } = {}) => `<div class="settings-panel">
  ${heading('Accessibility')}
  ${system
    ? `<div class="settings-field" data-req="012-settings-FR-050"><span class="settings-label">Motion</span><p class="settings-hint">${W.motionSystem}</p><div class="settings-seg" role="group" aria-label="Motion"><button type="button" aria-disabled="true" aria-checked="true" role="radio">${G.lock}Reduced by your system</button></div></div>`
    : seg('Motion', ['Follow system', 'Always reduce'], motion, W.motionHint)}
  ${seg('Transparency', ['Follow system', 'Solid'], transparency, W.transHint)}
  ${seg('Text size', ['Default', 'Larger', 'Largest'], text, W.textHint)}
</div>`;

const data = ({ empty = false } = {}) => `<div class="settings-panel">
  ${heading('Data')}
  <ul class="settings-data" data-req="012-settings-FR-060">
    <li><span class="what">Your files</span><span class="size"${empty ? ' data-empty=""' : ''}>${empty ? 'nothing saved' : '2 folders, 4 files · 38 KB'}</span></li>
    <li><span class="what">Playground code and options</span><span class="size"${empty ? ' data-empty=""' : ''}>${empty ? 'nothing saved' : '1 program · 12 KB'}</span></li>
  </ul>
  <p class="settings-note">${G.info}<span>${W.dataIntro}</span></p>
  <hr class="settings-rule">
  <div class="settings-row" data-req="012-settings-FR-061"><div><span class="settings-label">Reset my files</span><p class="settings-hint">${W.filesHint}</p></div><button type="button" class="files-button" id="reset-files">Reset my files…</button></div>
  <div class="settings-row" data-req="012-settings-FR-062"><div><span class="settings-label">Reset settings</span><p class="settings-hint">${W.settingsHint}</p></div><button type="button" class="files-button" id="reset-settings">Reset settings…</button></div>
</div>`;

const about = () => `<div class="settings-panel settings-about">
  ${heading('About')}
  <dl data-req="012-settings-FR-004">
    <dt>Site</dt><dd class="site">Alex Profir</dd>
    <dt>CV</dt><dd><a href="/cv">Open the CV</a></dd>
    <dt>Repository</dt><dd><a href="https://github.com/alex-profir/cv">Source on GitHub ↗</a></dd>
    <dt>Build</dt><dd><code>6c7ba65</code> · 15 December 2026</dd>
  </dl>
</div>`;

const PANELS = { Appearance: appearance, Accessibility: accessibility, Data: data, About: about };

const notice = (text) => `<div class="files-notice" data-tone="warn" data-kind="notKept" data-req="012-settings-FR-063">${G.warn}<p class="files-notice-text">${text}</p><button type="button" class="files-icon-button files-dismiss" aria-label="Dismiss">${G.close}</button></div>`;
const failed = () => `<div class="files-failed" data-req="012-settings-FR-001"><span>${G.warn}</span><p>${W.failed}</p><button type="button" class="files-button">Try again</button></div>`;

const dialog = (heading, text, buttons, req) => `<div class="files-scrim"><div class="files-dialog" role="dialog" aria-labelledby="dlg-h" aria-describedby="dlg-t" data-req="${req}"><h2 id="dlg-h">${heading}</h2><p id="dlg-t">${text}</p><div class="files-dialog-buttons">${buttons.map((b) => `<button type="button" class="files-button"${b.tone ? ` data-tone="${b.tone}"` : ''}${b.safe ? ' data-safe=""' : ''}>${b.label}</button>`).join('')}</div></div></div>`;
const resetFiles = () => dialog('Reset my files?', "This removes the 2 folders and 4 files you made, in every app. The site's own files stay. The Playground's code is not touched.", [{ label: 'Keep them', safe: true }, { label: 'Reset', tone: 'danger' }], '012-settings-FR-061');
const resetSettings = () => dialog('Reset settings?', "Theme goes back to Graphite, the moving wallpaper turns on, motion and transparency follow your system and text size is Default. Your files and the Playground's code are not touched.", [{ label: 'Keep my settings', safe: true }, { label: 'Reset settings', tone: 'danger' }], '012-settings-FR-062');

// ---- The two shells' markup around a section -------------------------------------------------------------------
const nav = (current) => `<nav class="settings-nav" aria-label="Sections" data-req="012-settings-FR-003">${SECTIONS.map((s) => `<button type="button" ${s === current ? 'aria-current="page"' : ''}>${G[s]}<span>${s}</span></button>`).join('')}</nav>`;
const desktopContent = (section, opts = {}, { noticeHtml = '', over = '' } = {}) =>
  `<div class="files settings" data-shell="desktop" data-req="012-settings-FR-001 012-settings-FR-073">${noticeHtml}<div class="settings-body">${nav(section)}${PANELS[section](opts)}</div>${over}</div>`;
const groups = () => `<div class="settings-groups" data-req="012-settings-FR-003">${SECTIONS.map((s) => `<button type="button" class="settings-group-row">${G[s]}<span class="label">${s}</span>${G.chev}</button>`).join('')}</div>`;
const phoneList = () => `<div class="files settings" data-shell="mobile" data-req="012-settings-FR-001 012-settings-FR-073">${groups()}</div>`;
const phoneSection = (section, opts = {}, { noticeHtml = '', over = '' } = {}) =>
  `<div class="files settings" data-shell="mobile" data-req="012-settings-FR-001 012-settings-FR-073"><button type="button" class="settings-back">${G.back}<span>Settings</span></button>${noticeHtml}${PANELS[section](opts)}${over}</div>`;

// ---- The icon -----------------------------------------------------------------------------------------------
const ICON = `<svg class="app-glyph settings-glyph" viewBox="0 0 64 64" aria-hidden="true" focusable="false" data-req="005-os-shell-FR-044 012-settings-FR-001"><defs><linearGradient id="settings-tile-gradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="settings-grad-top"></stop><stop offset="1" class="settings-grad-bottom"></stop></linearGradient></defs><rect class="settings-tile" width="64" height="64" fill="url(#settings-tile-gradient)"></rect><path class="settings-cog" fill-rule="evenodd" d="M27.36 17.73 L27.43 10.48 L36.57 10.48 L36.64 17.73 L42.04 20.85 L48.35 17.28 L52.92 25.20 L46.67 28.88 L46.67 35.12 L52.92 38.80 L48.35 46.72 L42.04 43.15 L36.64 46.27 L36.57 53.52 L27.43 53.52 L27.36 46.27 L21.96 43.15 L15.65 46.72 L11.08 38.80 L17.33 35.12 L17.33 28.88 L11.08 25.20 L15.65 17.28 L21.96 20.85ZM40.5 32a8.5 8.5 0 1 0-17 0a8.5 8.5 0 1 0 17 0Z"></path></svg>`;

// ---- The states -------------------------------------------------------------------------------------------------
const D = (n, name, o) => ({ name: `desktop-${String(n).padStart(2, '0')}-${name}`, width: 1440, height: 900, shell: 'desktop', ...o });
const P = (n, name, o) => ({ name: `phone-${String(n).padStart(2, '0')}-${name}`, width: 375, height: 812, shell: 'mobile', ...o });

const STATES = [
  D(1, 'appearance', { html: desktopContent('Appearance'), preset: 'graphite', focus: '.settings-preset[aria-checked=true]' }),
  D(2, 'ocean', { html: desktopContent('Appearance', { selected: 'ocean' }), preset: 'ocean' }),
  D(3, 'ember', { html: desktopContent('Appearance', { selected: 'ember' }), preset: 'ember' }),
  D(4, 'forest', { html: desktopContent('Appearance', { selected: 'forest' }), preset: 'forest' }),
  D(5, 'violet', { html: desktopContent('Appearance', { selected: 'violet' }), preset: 'violet' }),
  D(6, 'wallpaper-off', { html: desktopContent('Appearance', { wall: 'off' }), preset: 'graphite' }),
  D(7, 'wallpaper-reduced-motion', { html: desktopContent('Appearance', { wall: 'reduced' }), preset: 'graphite' }),
  D(8, 'wallpaper-no-graphics', { html: desktopContent('Appearance', { wall: 'nogpu' }), preset: 'graphite' }),
  D(9, 'accessibility', { html: desktopContent('Accessibility'), preset: 'graphite' }),
  D(10, 'motion-by-system', { html: desktopContent('Accessibility', { system: true }), preset: 'graphite' }),
  D(11, 'accessibility-chosen', { html: desktopContent('Accessibility', { motion: 'Always reduce', transparency: 'Solid', text: 'Larger' }), preset: 'graphite' }),
  D(12, 'data', { html: desktopContent('Data'), preset: 'graphite' }),
  D(13, 'data-empty', { html: desktopContent('Data', { empty: true }), preset: 'graphite' }),
  D(14, 'reset-files', { html: desktopContent('Data', {}, { over: resetFiles() }), preset: 'graphite', focus: '[data-safe]' }),
  D(15, 'reset-settings', { html: desktopContent('Data', {}, { over: resetSettings() }), preset: 'graphite', focus: '[data-safe]' }),
  D(16, 'not-kept', { html: desktopContent('Data', {}, { noticeHtml: notice(W.notKept) }), preset: 'graphite' }),
  D(17, 'about', { html: desktopContent('About'), preset: 'graphite' }),
  D(18, 'load-failed', { html: `<div class="files settings" data-shell="desktop">${failed()}</div>`, preset: 'graphite' }),
  D(19, 'site-menu', { html: desktopContent('Appearance'), preset: 'graphite', menu: true }),
  D(20, 'app-icons', { board: true, preset: 'graphite' }),

  P(1, 'home-screen', { home: true, preset: 'graphite' }),
  P(2, 'list', { html: phoneList(), preset: 'graphite' }),
  P(2, 'list', { html: phoneList(), preset: 'graphite', width: 320, height: 568, suffix: '320' }),
  P(3, 'appearance', { html: phoneSection('Appearance'), preset: 'graphite' }),
  P(3, 'appearance', { html: phoneSection('Appearance'), preset: 'graphite', width: 320, height: 568, suffix: '320' }),
  P(3, 'appearance', { html: phoneSection('Appearance'), preset: 'graphite', width: 812, height: 375, suffix: 'landscape-812' }),
  P(4, 'violet', { html: phoneSection('Appearance', { selected: 'violet' }), preset: 'violet', scroll: 'bottom' }),
  P(5, 'wallpaper-reduced-motion', { html: phoneSection('Appearance', { wall: 'reduced' }), preset: 'graphite', scroll: 'bottom' }),
  P(6, 'accessibility', { html: phoneSection('Accessibility'), preset: 'graphite' }),
  P(7, 'motion-by-system', { html: phoneSection('Accessibility', { system: true }), preset: 'graphite' }),
  P(8, 'data', { html: phoneSection('Data'), preset: 'graphite' }),
  P(9, 'reset-settings', { html: phoneSection('Data', {}, { over: resetSettings() }), preset: 'graphite', focus: '[data-safe]' }),
  P(10, 'reset-files', { html: phoneSection('Data', {}, { over: resetFiles() }), preset: 'graphite', focus: '[data-safe]' }),
  P(11, 'not-kept', { html: phoneSection('Data', {}, { noticeHtml: notice(W.notKept) }), preset: 'graphite' }),
  P(12, 'about', { html: phoneSection('About'), preset: 'graphite' }),
  P(13, 'load-failed', { html: `<div class="files settings" data-shell="mobile">${failed()}</div>`, preset: 'graphite' }),
  P(14, 'title-bar-zoom', { html: phoneSection('Appearance'), preset: 'graphite', width: 320, height: 640, suffix: '320', zoom: 2 }),
];

// ---- Rendering --------------------------------------------------------------------------------------------------
// `ONLY=phone-14 node build.mjs` renders only the boards whose name starts so.
const browser = await chromium.launch();
for (const state of STATES.filter((s) => !process.env.ONLY || s.name.startsWith(process.env.ONLY))) {
  const page = await browser.newPage({ viewport: { width: state.width, height: state.height } });
  await page.route('**/sw.js', (route) => route.abort());
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const desktop = state.shell === 'desktop';
  if (state.home) {
    // The home screen shows Settings after Files.
  } else if (desktop) {
    await page.locator('.dock-item', { hasText: 'Files' }).click();
  } else {
    await page.locator('.app-icon[data-view=files]').click();
  }
  await page.waitForTimeout(500);
  await page.evaluate(
    ({ state, icon, presets }) => {
      const p = presets[state.preset];
      const root = document.documentElement.style;
      root.setProperty('--token-color-wallpaper-glow', p.glow);
      root.setProperty('--token-color-wallpaper-glow-second', p.glow2);
      root.setProperty('--token-color-shell-accent', p.accent);
      root.setProperty('--token-color-focus-shell', p.accent);
      root.setProperty('--token-color-terminal-selection', p.sel);
      root.setProperty('--token-color-code-selection', `${p.sel}40`);
      root.setProperty('--token-color-playground-primary', p.accent);
      for (const s of document.querySelectorAll('script')) s.remove();
      if (state.shell === 'desktop') {
        const dockFiles = document.querySelector('.dock-item[data-app=files]');
        // The site's dock has its own Settings item now; before it did, the mockup made one from Files'.
        let dockSettings = document.querySelector('.dock-item[data-app=settings]');
        if (dockSettings === null) {
          dockSettings = dockFiles.cloneNode(true);
          dockSettings.dataset.app = 'settings';
          dockSettings.querySelector('.dock-name').textContent = 'Settings';
          dockSettings.querySelector('.dock-icon').innerHTML = icon;
          dockFiles.after(dockSettings);
        }
        dockSettings.className = 'dock-item is-open';
        dockSettings.setAttribute('aria-label', 'Settings, open');
        dockFiles.className = 'dock-item is-closed';
        dockFiles.setAttribute('aria-label', 'Files');
        if (state.board) {
          for (const w of document.querySelectorAll('.window')) w.remove();
          const icons = [...document.querySelectorAll('.dock-item')].map((d) => ({ name: d.querySelector('.dock-name').textContent, svg: d.querySelector('svg').outerHTML }));
          const row = (cls) => `<div class="row ${cls}">${icons.map((i) => `<figure>${i.svg}<figcaption>${i.name}</figcaption></figure>`).join('')}</div>`;
          document.querySelector('.desktop-area').insertAdjacentHTML('beforeend', `<div class="icon-board"><h3>Dock size, 48 px</h3>${row('small')}<h3>Home screen size, 64 px</h3>${row('mid')}<h3>Large, 128 px</h3>${row('big')}</div>`);
          return;
        }
        const win = document.querySelector('.window[data-view=files]');
        win.dataset.view = 'settings';
        win.setAttribute('aria-labelledby', 'window-title-settings');
        const title = win.querySelector('.window-title');
        title.id = 'window-title-settings';
        title.textContent = 'Settings';
        win.querySelector('.control-close').setAttribute('aria-label', 'Close Settings');
        win.querySelector('.control-minimize').setAttribute('aria-label', 'Minimize Settings');
        win.querySelector('.control-maximize').setAttribute('aria-label', 'Maximize Settings');
        win.querySelector('.show-specs').setAttribute('aria-label', 'Show specs for Settings');
        Object.assign(win.style, { left: '640px', top: '88px', width: '760px', height: '620px' });
        win.querySelector('.window-content').innerHTML = state.html;
        document.querySelector('#menu-title-app').textContent = 'Settings';
      } else if (state.home) {
        const grid = document.querySelector('.app-grid');
        if (grid.querySelector('.app-icon[data-view=settings]') !== null) return;
        const files = grid.querySelector('li:last-child').cloneNode(true);
        const button = files.querySelector('button');
        button.dataset.view = 'settings';
        files.querySelector('.app-icon-name').textContent = 'Settings';
        files.querySelector('.app-icon-image').innerHTML = icon;
        grid.append(files);
      } else {
        const screen = document.querySelector('.full-screen');
        screen.dataset.view = 'settings';
        screen.setAttribute('aria-labelledby', 'app-title-settings');
        const title = screen.querySelector('.app-title');
        title.id = 'app-title-settings';
        title.textContent = 'Settings';
        screen.querySelector('.show-specs').setAttribute('aria-label', 'Show specs for Settings');
        screen.querySelector('.view-content').innerHTML = state.html;
      }
    },
    { state: { shell: state.shell, preset: state.preset, html: state.html, board: state.board, home: state.home }, icon: ICON, presets: PRESETS },
  );
  await page.evaluate(() => {
    const css = document.querySelector('#os')?.dataset.filesStyle;
    for (const href of [css, '/mockup.css']) {
      if (href && !document.querySelector(`link[href="${href}"]`)) document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="${href}">`);
    }
  });
  await page.waitForTimeout(400);
  if (state.menu) {
    await page.locator('#menu-title-site').click();
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      const about = [...document.querySelectorAll('.menu-item')].find((e) => /about this site/i.test(e.textContent));
      const model = [...document.querySelectorAll('.menu-item')].find((e) => /open the cv/i.test(e.textContent));
      if (!about || !model || [...document.querySelectorAll('.menu-item')].some((e) => /settings…/i.test(e.textContent))) return;
      const item = model.cloneNode(true);
      item.removeAttribute('href');
      item.innerHTML = model.innerHTML.replace(/Open the CV as a page/, 'Settings…');
      item.setAttribute('data-req', '012-settings-FR-002');
      about.after(item);
    });
  }
  if (state.zoom) {
    // The browser's text zoom, as the site check's `zoomText` makes it: every element's text scaled.
    await page.evaluate((scale) => {
      const elements = [...document.querySelectorAll('body, body *')];
      const sizes = elements.map((element) => Number.parseFloat(getComputedStyle(element).fontSize));
      elements.forEach((element, index) => element.style.setProperty('font-size', `${sizes[index] * scale}px`, 'important'));
    }, state.zoom);
    await page.waitForTimeout(300);
  }
  if (state.focus) await page.locator(state.focus).first().focus();
  if (state.scroll === 'bottom') await page.evaluate(() => { for (const e of document.querySelectorAll('.view-content, .settings, .settings-panel')) e.scrollTop = e.scrollHeight; });
  const html = (await page.content())
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<link[^>]+rel="(?:modulepreload|preload|manifest|icon)"[^>]*>/g, '')
    .replace(/(href|src)="\/assets\//g, '$1="assets/')
    .replace('href="/mockup.css"', 'href="mockup.css"');
  const base = `${state.name}${state.suffix ? '' : ''}`;
  const png = state.suffix ? `${base}-${state.suffix}.png` : `${base}-${state.width}.png`;
  fs.writeFileSync(path.join(here, `${base}${state.suffix ? `-${state.suffix}` : ''}.html`), html);
  await page.screenshot({ path: path.join(exports, png) });
  await page.close();
}
for (const file of fs.readdirSync(path.join(site, 'assets'))) {
  if (/\.(css|woff2)$/.test(file)) fs.copyFileSync(path.join(site, 'assets', file), path.join(assets, file));
}
// Style sheets name their fonts from the site root; the copies read them from beside themselves.
for (const file of fs.readdirSync(assets).filter((f) => f.endsWith('.css'))) {
  const p = path.join(assets, file);
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replaceAll('/assets/', ''));
}
await browser.close();
server.close();
