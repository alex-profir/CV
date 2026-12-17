// `npm run build` (004 research R2, contracts/site.md Output layout):
//
//   1. a Vite client build of the assets into `<out>/site/assets/`, the
//      shell worker and its license file included;
//   2. a Vite SSR build of `src/render.tsx` into a temporary directory;
//   3. the requirement data, `<out>/site/assets/requirements-<hash>.json`
//      (007 contracts/requirement-data.md), then each route rendered to
//      `<out>/site/<file>`, with asset links from Vite's manifest;
//   4. the CV's PDF, `<out>/site/cv.pdf`: /cv, served from `<out>/site/`,
//      printed by Playwright's Chromium (011 contracts/pdf.md), then
//      `robots.txt` and `sitemap.xml` when the site has an origin (004 FR-060);
//   5. the service worker, `<out>/site/sw.js`, with its precache list,
//      version and route table;
//   6. `<out>/site-manifest.json`: the routes and every served file.
//
// Before step 1, the fonts are checked against the font tokens
// (contracts/fonts.md), and the Playground's engine is built into a
// temporary directory (008 contracts/site.md step 2), then moved to
// `<out>/site/playground/<engine-hash>/` after the client build.
//
// `--out <dir>` (default `packages/web/dist`) lets tests build into a
// temporary directory. Any failure prints `site build failed: <message>` to
// stderr and exits 2. A successful build prints nothing.
import crypto from 'node:crypto';
import fs from 'node:fs';
import module from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import zlib from 'node:zlib';
import { parseSync } from 'oxc-parser';
import { build, mergeConfig } from 'vite';
import type { Manifest, Plugin, UserConfig } from 'vite';
import { typescriptVersion } from 'monaco-editor/languages/features/typescript/lib/typescriptServicesMetadata';
import { resume, siteData } from '@cv/content';
import type { Resume, SiteData } from '@cv/content';
import { compare } from '../../../tools/traceability/src/report.ts';
import { ROBOTS, SITEMAP, robotsText, sitemapXml } from '../src/crawl.ts';
import { ROUTES } from '../src/routes.ts';
import { writeCvPdf } from './cv-pdf.ts';
import { activeTokens } from './active-tokens.ts';
import { BREAKPOINT_PREFIX } from './container-breakpoints.ts';
import { PALETTE_CSS_FILE, paletteCssCurrent } from './palette-css.ts';
import { checkFonts, preloadSources, readFonts } from './fonts-plugin.ts';
import { bundleProgram, bundleRunner, programPlugin, runnerPlugin } from './runner-scripts.ts';
import type { RunnerScripts } from './runner-scripts.ts';
import { buildRequirementData } from './requirements/index.ts';
import { readCommitDay, readVersion } from './requirements/version.ts';
import { licensesText, packageDirs } from './shell-licenses.ts';
import { checkSpecList, checkSpecTexts, specListPlugin } from './spec-list.ts';
import type { SiteManifest } from '../src/routes.ts';
import viteConfig from '../vite.config.ts';

const WEB_ROOT = path.resolve(import.meta.dirname, '..');

// The repository the requirement data is read from.
const REPOSITORY_ROOT = path.resolve(WEB_ROOT, '../..');

export const DEFAULT_OUT = path.join(WEB_ROOT, 'dist');

// The client build's entry for the page style sheet, as Vite's manifest
// keys it.
const STYLE_ENTRY = 'src/styles/global.css';

// The client build's entry for the service worker's registration script.
const REGISTER_ENTRY = 'src/client/register-sw.ts';

// The client build's entry for the shell: its one script and style sheet
// (005 research R14).
const SHELL_ENTRY = 'src/client/os.tsx';

const SSR_ENTRY = 'src/render.tsx';

// The os script's gzipped size, not counting the CV's text, may grow by at
// most 5% with the shell (006 SC-013, amended 2026-11-03): 147,027 bytes at
// `gzip -9` without the CV's text, measured on `main` at 004e55e with 009's
// programs, plus 5%. Earlier bases counted the CV: 142,646 with 008's
// Playground interface (afe2bc2), 113,581 on `main` at a3f9532 with 007's
// inspector, and T127's 108,962 on the `main` it branched from. Raised once by
// 010-files-app (spec Session 2026-12-10: up to 1,024 bytes more for the
// shell's windows by id): 154,573 measured after T109, at 1,024 over the old
// 154,378, which is less than the 5% margin the last raise used and leaves
// room for the Playground's file windows still to come (T115). Raised again
// by spec Session 2026-12-14 for the file windows: 156,091 measured after
// T117, plus the last raise's 5% margin, is past the session's cap, so the
// budget is the cap, 156,426. Re-based by spec Session 2026-12-15 with the
// measure itself: osScriptSize now cuts the CV's literal out instead of
// subtracting its gzip, which put fixture CVs up to 56 bytes over the cap while
// the real CV was 172 under. 156,477 measured on the real CV at da2783a, plus
// the same 172 bytes of headroom, is 156,649. T118's Reset in a file's window
// took 75 of it: 156,552 measured, 97 bytes left. The shell's twelve-apps grid
// test (005 FR-045) builds eight more apps and measures 156,666, so the budget
// is 156,700, 51 over the 156,649 the owner's headroom gave. Raised by
// 012-settings (spec Session 2026-12-15: up to 2,048 bytes more, to at most
// 158,748, for Settings' declaration, icon, loader and menu item, the
// wallpaper's host and starter, `reducedMotion()` and their words): 157,848
// measured after US1 (Settings' declaration, icon, loader, menu item, the tab
// listener and `data-ready`), and 158,291 with US2's wallpaper hosts and
// starter, plus the same 172 bytes of headroom, is 158,463, under the cap.
// The balls' halt (T106: the starter waits for it, writes where they stopped
// and starts from there) measures 158,457, plus the same 172 is 158,629,
// under the cap. Raised by 012-settings' seamless reload (spec Session
// 2026-12-15: at most 160,796, for the `cv-session` record, the kept balls,
// the restore and its hold-back, and Data's kept-layout row): 159,590 measured
// after T115, plus the same 172 bytes of headroom, is 159,762, under the cap;
// the twelve-apps grid test builds 159,630. T121's adapter asked for once,
// whatever the switch, measures 159,616, under it. The owner's review (Phase
// 13: Data's two rows gone, the wallpaper held still rather than swapped)
// measures 159,612, under it. T137's phone title bar, which puts the app's
// name on a second row when Home, the name and Specs can't share a line,
// measures 159,746 (the twelve-apps grid build 159,783), plus the same 172
// bytes of headroom, is 159,918, under the cap. The dock's liquid glass
// (012-settings FR-083, T139: the lens's map drawn at the dock's size and its
// colour fringe, under the same cap) measures 160,178, plus the same 172 is
// 160,350.
export const OS_BUDGET = 160_350;

// The os script's gzipped size without the CV's text (SC-013, amended 2026-12-15
// by 010-files-app): the script at `gzip -9` with the CV's object literal cut
// out and replaced by `{}`, so a longer, shorter or odder CV never moves the
// measure. (Subtracting the CV's own gzipped JSON, as 006's amendment of
// 2026-11-03 did, moved it by up to 100 bytes between CVs: gzip sizes don't
// add.) The CV is the one object literal in the script whose `basics` is an
// object (the one section every CV holds; `$schema` is optional); any other
// count fails, so a bundler change can't make the measure silently count the CV.
export function osScriptSize(script: string | Buffer): number {
  const code = script.toString('utf8');
  const spans: Array<[number, number]> = [];
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (typeof node !== 'object' || node === null) return;
    const item = node as { type?: string; start: number; end: number; properties?: Array<{ key?: { name?: string; value?: string }; value?: { type?: string } }> };
    // The CV's `basics` is an object; the shell's other `basics` (field lists,
    // a props object) are arrays, calls or expressions.
    if (item.type === 'ObjectExpression' && (item.properties ?? []).some((property) => (property.key?.name ?? property.key?.value) === 'basics' && property.value?.type === 'ObjectExpression')) {
      return void spans.push([item.start, item.end]);
    }
    Object.values(node).forEach(visit);
  };
  visit(parseSync('os.js', code, { sourceType: 'module' }).program);
  if (spans.length !== 1) throw new Error(`the os script holds ${spans.length} CV literals, not 1: the size without the CV's text can't be measured`);
  const [start, end] = spans[0]!;
  return zlib.gzipSync(`${code.slice(0, start)}{}${code.slice(end)}`, { level: 9 }).length;
}

// The shell worker's file, and the words only the worker's code holds
// (no-network.ts, no-zlib.ts): the os script holding them has the shell
// in it (006 research R34).
const WORKER_SCRIPT = /^shell-[\w-]+\.js$/;
const SHELL_MARK = "is not available in the Terminal's shell";

// The program bundle (009 research R13): the page's host, the bootstrap, the
// policy and the runtime's text, opened by the `os` script at a first program.
const PROGRAM_ENTRY = path.join(WEB_ROOT, 'src/apps/terminal/program/entry.ts');
const PROGRAM_SCRIPT = /^program-[\w-]+\.js$/;

// Files' bundle (010-files-app research R1, contracts/site.md): one ES module
// file and its style sheet, its React imports resolved to the shim the loader
// fills from the os script's React, so it carries no React of its own.
const FILES_ENTRY = path.join(WEB_ROOT, 'src/apps/files/bundle.tsx');
// The Playground's Open and Save As (research R2), built the same way.
const PICKER_ENTRY = path.join(WEB_ROOT, 'src/apps/files/picker.tsx');
const HOST_REACT = path.join(WEB_ROOT, 'src/apps/files/host-react.ts');
// Settings' window (012-settings research R1), built as Files' is.
const SETTINGS_ENTRY = path.join(WEB_ROOT, 'src/apps/settings/bundle.tsx');
// The moving wallpaper (012-settings research R1, R10): one ES module file,
// no style sheet, its shader through vgpu's WGSL loader, at most
// WALLPAPER_BUDGET bytes gzipped (raised from 40 KB by the owner on
// 2026-12-15 after T001 measured vgpu at 53.4 KB), and none of the packages
// vgpu depends on for Node only.
const WALLPAPER_ENTRY = path.join(WEB_ROOT, 'src/wallpaper/bundle.ts');
export const WALLPAPER_BUDGET = 60_000;
export const WALLPAPER_FORBIDDEN = ['@vgpu/adapter-node', '@modelcontextprotocol', 'zod', 'pngjs', 'pixelmatch', 'webgpu'];
const BUNDLE_SCRIPT = /^(?:files|picker|settings|wallpaper)-[\da-f]+\.js$/;
// The symbol text React's own element code holds.
const REACT_MARK = 'react.transitional.element';

// The service worker's source, and where its built copy is served.
const WORKER_SOURCE = path.join(WEB_ROOT, 'src/sw/service-worker.ts');

const WORKER_FILE = 'sw.js';

// Served content types, by extension. A file of any other kind fails the
// build, so nothing is served with a guessed type.
const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.txt': 'text/plain',
  // The sitemap (004 FR-060).
  '.xml': 'application/xml',
  // The CV as a file (011 research R8).
  '.pdf': 'application/pdf',
  // The Playground editor's icon font, loaded only with the engine (008 R22).
  '.ttf': 'font/ttf',
};

// The Playground's engine (008 research R3, contracts/engine.md): its entry,
// the contract version it implements, and the bundled TypeScript's version.
const ENGINE_ENTRY = path.join(WEB_ROOT, 'src/apps/playground/engine/engine.ts');
export const ENGINE_API = 3;

// Where the engine's files are served, under the site root.
export const ENGINE_DIR = 'playground';

export type EngineAssets = { manifest: string; bytes: number };

type BundleAssets = { script: string; style: string };

type PageAssets = { css: string[]; scripts: string[]; preloadFonts: string[]; requirements?: string; playground?: EngineAssets; program?: string; files?: BundleAssets; picker?: BundleAssets; settings?: BundleAssets; wallpaper?: string; build?: string; specText?: string };

type RenderModule = {
  renderShell(input: { resume: Resume; siteData: SiteData; assets: PageAssets; boot: string }): string;
  renderCv(input: { resume: Resume; siteData: SiteData; assets: PageAssets }): string;
  renderNotFound(input: { siteData: SiteData; assets: PageAssets }): string;
};

// The SSR bundle is written outside the repository, where bare imports
// can't be resolved. React is kept external and imported by its absolute
// path from here instead.
function absoluteReact(): Plugin {
  return {
    name: 'cv:absolute-react',
    enforce: 'pre',
    resolveId(source) {
      if (!/^react(?:-dom)?(?:\/|$)/.test(source)) return null;
      return { id: fileURLToPath(import.meta.resolve(source)), external: true };
    },
  };
}

function clientConfig(siteDir: string): UserConfig {
  return mergeConfig(viteConfig, {
    configFile: false,
    build: { outDir: siteDir, emptyOutDir: true },
  });
}

// Every file the engine build writes is named by its hash, at the top of its
// folder, so the folder can be served from anywhere (`base: './'`).
const HASHED_NAMES = { entryFileNames: '[name]-[hash].js', chunkFileNames: '[name]-[hash].js', assetFileNames: '[name]-[hash][extname]' };

// Monaco's TypeScript language features make their worker themselves when
// no `MonacoEnvironment.getWorker` is set. The engine sets one, which returns
// our worker (research R6), so that fallback never runs; it is removed so
// the build doesn't bundle a second TypeScript worker the engine never uses.
const MONACO_WORKER_MANAGER = /monaco-editor\/esm\/vs\/languages\/features\/typescript\/workerManager\.js$/;
const MONACO_OWN_WORKER = /createWorker: \(\) => new Worker\(new URL\('ts\.worker\.js', import\.meta\.url\), \{ type: "module" \}\),/;

function withoutMonacoOwnWorker(): Plugin {
  return {
    name: 'cv:without-monaco-own-worker',
    enforce: 'pre',
    transform(code, id) {
      if (!MONACO_WORKER_MANAGER.test(id)) return null;
      if (!MONACO_OWN_WORKER.test(code)) throw new Error("Monaco's TypeScript worker manager no longer makes its worker as the build expects");
      return { code: code.replace(MONACO_OWN_WORKER, 'createWorker: undefined,'), map: null };
    },
  };
}

// The engine's own build (research R3): an ES module entry whose exports are
// kept, in one script with one style sheet, its workers through `?worker` as
// classic scripts, its styles through Lightning CSS as the site's are.
function engineConfig(outDir: string, runner: RunnerScripts): UserConfig & { configFile: false } {
  return {
    root: WEB_ROOT,
    configFile: false,
    base: './',
    publicDir: false,
    logLevel: 'warn',
    plugins: [withoutMonacoOwnWorker(), runnerPlugin(runner), activeTokens()],
    oxc: viteConfig.oxc,
    css: viteConfig.css,
    worker: { format: 'iife', rolldownOptions: { output: HASHED_NAMES, checks: { pluginTimings: false } } },
    build: {
      outDir,
      emptyOutDir: true,
      assetsDir: '',
      manifest: true,
      assetsInlineLimit: 0,
      cssMinify: 'lightningcss',
      // The engine is megabytes by nature: nothing to warn about.
      chunkSizeWarningLimit: Number.POSITIVE_INFINITY,
      reportCompressedSize: false,
      rolldownOptions: { input: { engine: ENGINE_ENTRY }, preserveEntrySignatures: 'strict', output: { ...HASHED_NAMES, codeSplitting: false }, checks: { pluginTimings: false } },
    },
  };
}

type BuiltEngine = { dir: string; files: string[]; entry: string; style: string };

// Step 2: the engine, built into a temporary directory, with the runner's
// scripts bundled first (008 contracts/runner.md The frame).
async function buildEngine(): Promise<BuiltEngine> {
  const runner = await bundleRunner();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-engine-'));
  await build(engineConfig(dir, runner));
  const viteDir = path.join(dir, '.vite');
  const manifest: Manifest = JSON.parse(fs.readFileSync(path.join(viteDir, 'manifest.json'), 'utf8'));
  fs.rmSync(viteDir, { recursive: true, force: true });
  const entry = Object.values(manifest).find((chunk) => chunk.isEntry === true);
  if (entry === undefined) throw new Error("the engine build has no entry in Vite's manifest");
  const style = entry.css?.[0];
  if (style === undefined || entry.css!.length !== 1) throw new Error('the engine build gives no single style sheet');
  const stylePath = path.join(dir, style);
  fs.writeFileSync(stylePath, withSiteStyleRules(fs.readFileSync(stylePath, 'utf8')));
  return { dir, files: listFiles(dir), entry: entry.file, style };
}

// Monaco's style sheet under the rules every built style sheet keeps (004
// FR-012, 005's layout rules): no `order` and no reversed flex direction,
// which would show boxes out of their reading order (they place the fixes
// menu's details and toggles and a hover's actions, which then follow the
// DOM), and the icon font shown with `swap`.
export function withSiteStyleRules(css: string): string {
  return css
    .replace(/(?<=[;{])order:[^;}]*;?/g, '')
    .replace(/(?<=[;{])flex-(?:direction|wrap|flow):[^;}]*-reverse[^;}]*;?/g, '')
    .replace(/font-display:\s*block/g, 'font-display:swap');
}

// The style sheet's `url(./file)` as a path on the site, as every built
// address is (004 FR-010).
function withSitePaths(css: string, folder: string): string {
  return css.replace(/url\(\s*(["']?)\.\/([^)"']+)\1\s*\)/g, (_, quote: string, file: string) => `url(${quote}${folder}/${file}${quote})`);
}

// Moves the built engine to `<siteDir>/playground/<engine-hash>/` with its
// `files.json` (data-model.md EngineManifest). The hash is over every
// file's name and content, so a new engine is a new folder.
function placeEngine(engine: BuiltEngine, siteDir: string): EngineAssets {
  for (const file of engine.files) if (CONTENT_TYPES[path.extname(file)] === undefined) throw new Error(`no content type for the engine's ${file}`);
  const hash = sha256(engine.files.map((file) => `${file} ${sha256(fs.readFileSync(path.join(engine.dir, file)))}\n`).join('')).slice(0, 16);
  const folder = `/${ENGINE_DIR}/${hash}`;
  const target = path.join(siteDir, ENGINE_DIR, hash);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(engine.dir, target, { recursive: true });
  const stylePath = path.join(target, engine.style);
  fs.writeFileSync(stylePath, withSitePaths(fs.readFileSync(stylePath, 'utf8'), folder));
  const files = engine.files.map((file) => ({ path: `${folder}/${file}`, bytes: fs.statSync(path.join(target, file)).size }));
  const total = files.reduce((sum, file) => sum + file.bytes, 0);
  const compiler = engine.files.find((file) => /^ts\.worker-[\w-]+\.js$/.test(file));
  if (compiler === undefined) throw new Error("the engine build has no ts.worker file");
  const manifest = { api: ENGINE_API, version: hash, typescript: typescriptVersion, entry: `${folder}/${engine.entry}`, style: `${folder}/${engine.style}`, compiler: `${folder}/${compiler}`, files, total };
  fs.writeFileSync(path.join(target, 'files.json'), JSON.stringify(manifest));
  return { manifest: `${folder}/files.json`, bytes: total };
}

type BuiltProgram = { code: string; licenses: string };

// The program bundle, before the client build empties the site: one ES module
// file, its runtime and bootstrap as text, with the licenses of what the runtime
// bundles (009 research R13). Written by `placeProgram` after the client build.
async function buildProgram(): Promise<BuiltProgram> {
  const { scripts, modules } = await bundleProgram();
  const result = await build({
    root: WEB_ROOT,
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    plugins: [programPlugin(scripts)],
    oxc: viteConfig.oxc,
    build: {
      write: false,
      emptyOutDir: false,
      reportCompressedSize: false,
      chunkSizeWarningLimit: Number.POSITIVE_INFINITY,
      rolldownOptions: { input: { program: PROGRAM_ENTRY }, preserveEntrySignatures: 'strict', output: { format: 'es', codeSplitting: false }, checks: { pluginTimings: false } },
    },
  });
  const outputs = (Array.isArray(result) ? result : [result]) as { output: { type: string; code?: string }[] }[];
  const chunks = outputs.flatMap((output) => output.output).filter((item) => item.type === 'chunk');
  if (chunks.length !== 1) throw new Error('the program bundle is not one file');
  return { code: chunks[0]!.code!, licenses: licensesText(packageDirs(modules)) };
}

// `assets/program-<hash>.js` and its license file, named in its first line (T011).
function placeProgram(program: BuiltProgram, siteDir: string): string {
  const licenses = `assets/program-licenses-${sha256(program.licenses).slice(0, 8)}.txt`;
  const code = `/*! A program's host and runtime. The licenses of what it bundles: /${licenses} */\n${program.code}`;
  const file = `assets/program-${sha256(code).slice(0, 8)}.js`;
  fs.writeFileSync(path.join(siteDir, licenses), program.licenses);
  fs.writeFileSync(path.join(siteDir, file), code);
  return `/${file}`;
}

// The settings' inline script (012-settings research R3, contracts/keeping.md):
// core.ts and boot.ts as one classic script, placed in the root page's <head>
// after the `data-shell` script, at most BOOT_BUDGET bytes. 1,200 is the
// seamless reload's cap (spec Session 2026-12-15), raised from 600 for the
// kept balls' glow places and the `data-restoring` mark: 1,176 measured after
// T115, 24 under it, so the budget stays the cap.
const BOOT_ENTRY = path.join(WEB_ROOT, 'src/settings/boot.ts');
export const BOOT_BUDGET = 1_200;

export async function bundleBoot(): Promise<string> {
  const result = await build({
    root: WEB_ROOT,
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    oxc: viteConfig.oxc,
    build: {
      write: false,
      emptyOutDir: false,
      minify: true,
      reportCompressedSize: false,
      rolldownOptions: { input: { boot: BOOT_ENTRY }, output: { format: 'iife', codeSplitting: false }, checks: { pluginTimings: false } },
    },
  });
  const outputs = (Array.isArray(result) ? result : [result]) as { output: { type: string; code?: string }[] }[];
  const chunks = outputs.flatMap((output) => output.output).filter((item) => item.type === 'chunk');
  if (chunks.length !== 1) throw new Error("the settings' inline script is not one file");
  const code = chunks[0]!.code!.trim();
  if (code.includes('</')) throw new Error("the settings' inline script holds </");
  if (Buffer.byteLength(code) > BOOT_BUDGET) throw new Error(`the settings' inline script is ${Buffer.byteLength(code)} bytes, over ${BOOT_BUDGET}`);
  return code;
}

// `react` and `react/jsx-runtime` as the shim, in a bundle's build only.
function hostReact(): Plugin {
  return {
    name: 'cv:host-react',
    enforce: 'pre',
    resolveId: (source) => (source === 'react' || source === 'react/jsx-runtime' ? HOST_REACT : null),
  };
}

type BuiltBundle = { code: string; css: string };

// A bundle loaded on first use (010-files-app research R1, R2), before the
// client build empties the site: one ES module file with no import and no
// React code of its own, and one style sheet.
async function buildBundle(name: 'files' | 'picker' | 'settings', entry: string): Promise<BuiltBundle> {
  const result = await build({
    root: WEB_ROOT,
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    plugins: [hostReact(), specListPlugin(), activeTokens()],
    oxc: viteConfig.oxc,
    css: viteConfig.css,
    build: {
      write: false,
      emptyOutDir: false,
      reportCompressedSize: false,
      cssMinify: 'lightningcss',
      chunkSizeWarningLimit: Number.POSITIVE_INFINITY,
      rolldownOptions: { input: { [name]: entry }, preserveEntrySignatures: 'strict', output: { format: 'es', codeSplitting: false }, checks: { pluginTimings: false } },
    },
  });
  const outputs = (Array.isArray(result) ? result : [result]) as { output: { type: string; fileName: string; code?: string; source?: string | Uint8Array }[] }[];
  const items = outputs.flatMap((output) => output.output);
  const chunks = items.filter((item) => item.type === 'chunk');
  const styles = items.filter((item) => item.type === 'asset' && item.fileName.endsWith('.css'));
  if (chunks.length !== 1 || styles.length !== 1 || importsOf(`${name}.js`, chunks[0]!.code!) > 0) throw new Error(`the ${name} bundle is not one file`);
  if (chunks[0]!.code!.includes(REACT_MARK)) throw new Error(`the ${name} bundle holds React's own code`);
  const source = styles[0]!.source!;
  return { code: chunks[0]!.code!, css: typeof source === 'string' ? source : Buffer.from(source).toString('utf8') };
}

type BuiltWallpaper = { code: string; licenses: string };

// The moving wallpaper's bundle, before the client build empties the site.
export async function buildWallpaper(entry = WALLPAPER_ENTRY): Promise<BuiltWallpaper> {
  const { wgslVitePlugin } = await import('@vgpu/wgsl/loader-vite');
  const result = await build({
    root: WEB_ROOT,
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    plugins: [wgslVitePlugin() as Plugin],
    oxc: viteConfig.oxc,
    build: {
      write: false,
      emptyOutDir: false,
      reportCompressedSize: false,
      chunkSizeWarningLimit: Number.POSITIVE_INFINITY,
      rolldownOptions: { input: { wallpaper: entry }, preserveEntrySignatures: 'strict', output: { format: 'es', codeSplitting: false }, checks: { pluginTimings: false } },
    },
  });
  const outputs = (Array.isArray(result) ? result : [result]) as { output: { type: string; code?: string; moduleIds?: string[] }[] }[];
  const items = outputs.flatMap((output) => output.output);
  const chunks = items.filter((item) => item.type === 'chunk');
  if (chunks.length !== 1 || items.length !== 1 || importsOf('wallpaper.js', chunks[0]!.code!) > 0) throw new Error('the wallpaper bundle is not one file');
  const modules = (chunks[0]!.moduleIds ?? []).map((id) => id.replace(/^\0/, ''));
  const forbidden = WALLPAPER_FORBIDDEN.filter((name) => modules.some((id) => id.includes(`${path.sep}node_modules${path.sep}${name}${path.sep}`)));
  if (forbidden.length > 0) throw new Error(`the wallpaper bundle holds ${forbidden.join(', ')}`);
  const code = chunks[0]!.code!;
  const size = zlib.gzipSync(code, { level: 9 }).length;
  if (size > WALLPAPER_BUDGET) throw new Error(`the wallpaper bundle is ${size} bytes gzipped, over its ceiling of ${WALLPAPER_BUDGET} bytes`);
  return { code, licenses: licensesText(packageDirs(modules)) };
}

// `assets/wallpaper-<hash>.js` and its license file, named in its first line.
function placeWallpaper(wallpaper: BuiltWallpaper, siteDir: string): string {
  const licenses = `assets/wallpaper-licenses-${sha256(wallpaper.licenses).slice(0, 8)}.txt`;
  const code = `/*! The moving wallpaper. The licenses of what it bundles: /${licenses} */\n${wallpaper.code}`;
  const file = `assets/wallpaper-${sha256(code).slice(0, 8)}.js`;
  fs.writeFileSync(path.join(siteDir, licenses), wallpaper.licenses);
  fs.writeFileSync(path.join(siteDir, file), code);
  return `/${file}`;
}

// `assets/<name>-<hash>.js` and `assets/<name>-<hash>.css`.
function placeBundle(name: 'files' | 'picker' | 'settings', bundle: BuiltBundle, siteDir: string): BundleAssets {
  const script = `assets/${name}-${sha256(bundle.code).slice(0, 8)}.js`;
  const style = `assets/${name}-${sha256(bundle.css).slice(0, 8)}.css`;
  fs.writeFileSync(path.join(siteDir, script), bundle.code);
  fs.writeFileSync(path.join(siteDir, style), bundle.css);
  return { script: `/${script}`, style: `/${style}` };
}

function ssrConfig(ssrDir: string): UserConfig {
  return mergeConfig(viteConfig, {
    configFile: false,
    plugins: [absoluteReact()],
    build: {
      ssr: SSR_ENTRY,
      outDir: ssrDir,
      emptyOutDir: true,
      manifest: false,
      rolldownOptions: { output: { entryFileNames: 'render.mjs' } },
    },
  });
}

// The page's asset links, from Vite's manifest: the style sheet, and the
// `latin` file of each family to preload (research R5). The manifest lists
// every font file the style sheet refers to, by its source path. The
// registration script is the page's only script.
function pageAssets(manifest: Manifest): PageAssets {
  const entry = manifest[STYLE_ENTRY];
  if (entry === undefined) throw new Error(`Vite's manifest has no entry for ${STYLE_ENTRY}`);
  const css = [entry.file, ...(entry.css ?? [])].filter((file) => file.endsWith('.css')).map((file) => `/${file}`);
  if (css.length === 0) throw new Error(`Vite's manifest gives no style sheet for ${STYLE_ENTRY}`);
  const preloadFonts = preloadSources(readFonts()).map((source) => {
    const font = manifest[source];
    if (font === undefined) throw new Error(`Vite's manifest has no entry for the font ${source}`);
    return `/${font.file}`;
  });
  const register = manifest[REGISTER_ENTRY];
  if (register === undefined) throw new Error(`Vite's manifest has no entry for ${REGISTER_ENTRY}`);
  return { css, scripts: [`/${register.file}`], preloadFonts };
}

// The root page's asset links (005 contracts/site.md): the shell's style
// sheet and its one script, then the registration script, and the same
// font preloads as /cv. The shell's script must be one file: a chunk loaded
// later could be gone from the cache after an update (FR-053).
function shellAssets(manifest: Manifest, page: PageAssets): PageAssets {
  const entry = manifest[SHELL_ENTRY];
  if (entry === undefined) throw new Error(`Vite's manifest has no entry for ${SHELL_ENTRY}`);
  if ((entry.imports ?? []).length > 0 || (entry.dynamicImports ?? []).length > 0) throw new Error(`the os entry has more than one script file`);
  const css = (entry.css ?? []).map((file) => `/${file}`);
  if (css.length === 0) throw new Error(`Vite's manifest gives no style sheet for ${SHELL_ENTRY}`);
  return { css, scripts: [`/${entry.file}`, ...page.scripts], preloadFonts: page.preloadFonts };
}

// The import declarations and `import()` calls of a script.
function importsOf(file: string, code: string): number {
  const { module: record } = parseSync(file, code, { sourceType: 'module' });
  return record.staticImports.length + record.dynamicImports.length;
}

// The import declarations of a script in `assets`.
const staticImports = (file: string, assets: string): number => parseSync(file, fs.readFileSync(path.join(assets, file), 'utf8'), { sourceType: 'module' }).module.staticImports.length;

// The scripts the client build wrote (006 research R34, contracts/site.md):
// the `os` script, one file with no import, that holds no part of the shell
// and is within its gzip budget; and exactly one worker script, one file
// with no import.
function checkScripts(siteDir: string, manifest: Manifest): void {
  const assets = path.join(siteDir, 'assets');
  const scripts = fs.readdirSync(assets).filter((name) => name.endsWith('.js'));
  const known = new Set(Object.values(manifest).map((entry) => path.basename(entry.file)));
  const programs = scripts.filter((name) => PROGRAM_SCRIPT.test(name));
  if (programs.length !== 1 || staticImports(programs[0]!, assets) > 0) throw new Error('the program bundle is not one file');
  const bundles = scripts.filter((name) => BUNDLE_SCRIPT.test(name));
  if (bundles.some((name) => staticImports(name, assets) > 0)) throw new Error('a bundle is not one file');
  const workers = scripts.filter((name) => !known.has(name) && !PROGRAM_SCRIPT.test(name) && !BUNDLE_SCRIPT.test(name));
  if (workers.length !== 1 || !WORKER_SCRIPT.test(workers[0]!)) throw new Error('the shell worker is not one file');
  const worker = fs.readFileSync(path.join(assets, workers[0]!), 'utf8');
  if (importsOf(workers[0]!, worker) > 0 || /\bimportScripts\s*\(/.test(worker)) throw new Error('the shell worker is not one file');
  const entry = manifest[SHELL_ENTRY];
  if (entry === undefined) throw new Error(`Vite's manifest has no entry for ${SHELL_ENTRY}`);
  const os = fs.readFileSync(path.join(siteDir, entry.file), 'utf8');
  if (os.includes(SHELL_MARK) || (entry.dynamicImports ?? []).length > 0) throw new Error('the os script loads the shell');
  const size = osScriptSize(os);
  if (size > OS_BUDGET) throw new Error(`the os script is ${size} bytes gzipped without the CV's text, over its budget of ${OS_BUDGET} bytes (SC-013)`);
}

// The root page holds what the shell needs before and without its script
// (contracts/site.md step 4).
function checkShellPage(html: string, boot: string): void {
  if (!/<head><script>[^<]*data-shell/.test(html)) throw new Error('index.html lacks the inline shell script');
  if (!html.includes(`${boot}</script>`)) throw new Error("index.html lacks the settings' inline script");
  if (!html.includes('<div id="os"')) throw new Error('index.html lacks #os');
  if (!html.includes('class="no-script"')) throw new Error('index.html lacks the no-script page');
}

function listFiles(dir: string, base = dir): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full).split(path.sep).join('/')];
  });
}

const sha256 = (data: string | Buffer) => crypto.createHash('sha256').update(data).digest('hex');

// Writes the requirement data as a hashed asset (007 research R9) and gives
// its served path. It is a built file like any other, so the site manifest
// and the service worker's precache list it.
// Every listed spec's text as one hashed asset (010-files-app research R10),
// fetched by Files the first time a spec opens, and precached like the rest.
function writeSpecText(siteDir: string, texts: Readonly<Record<string, string>>): string {
  const text = JSON.stringify(texts);
  const file = `assets/specs-${sha256(text).slice(0, 8)}.json`;
  fs.writeFileSync(path.join(siteDir, file), text);
  return `/${file}`;
}

// The build the site is running, for Settings' About (012-settings FR-004):
// the release in the root package.json, the commit and its day.
function buildStamp(): string {
  const { version } = JSON.parse(fs.readFileSync(path.join(REPOSITORY_ROOT, 'package.json'), 'utf8')) as { version: string };
  return `${version} ${readVersion(REPOSITORY_ROOT).commit} ${readCommitDay(REPOSITORY_ROOT)}`;
}

function writeRequirementData(siteDir: string): string {
  const text = JSON.stringify(buildRequirementData(REPOSITORY_ROOT));
  const file = `assets/requirements-${sha256(text).slice(0, 8)}.json`;
  fs.mkdirSync(path.join(siteDir, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(siteDir, file), text);
  return `/${file}`;
}

// Every file under `siteDir`, with its hash and content type, sorted by
// path.
function servedFiles(siteDir: string): SiteManifest['files'] {
  return listFiles(siteDir)
    .map((file) => {
      const type = CONTENT_TYPES[path.extname(file)];
      if (type === undefined) throw new Error(`no content type for ${file}`);
      return { path: `/${file}`, hash: sha256(fs.readFileSync(path.join(siteDir, file))), type };
    })
    .sort((a, b) => compare(a.path, b.path));
}

const filesDigest = (files: SiteManifest['files']) => sha256(files.map((file) => `${file.path} ${file.hash}\n`).join(''));

export function siteManifest(siteDir: string): SiteManifest {
  const files = servedFiles(siteDir);
  return { version: filesDigest(files).slice(0, 16), routes: ROUTES, files };
}

// Node's type stripping, without the warning it prints because it is still
// experimental: a successful build prints nothing.
function stripTypes(source: string): string {
  const emitWarning = process.emitWarning;
  process.emitWarning = () => undefined;
  try {
    return module.stripTypeScriptTypes(source);
  } finally {
    process.emitWarning = emitWarning;
  }
}

// Writes `<siteDir>/sw.js` (research R4): the worker's code with its types
// stripped, after the constants it reads. The precache list is every other
// served file but the Playground's engine. The version is a hash over those files and the worker's
// code, so a change to either gives the worker a new cache. Call it after
// every other file is written, and before `siteManifest`, which lists
// `sw.js` too.
export function writeServiceWorker(siteDir: string): void {
  const workerPath = `/${WORKER_FILE}`;
  // The Playground's engine is never precached (008 FR-009, research R4).
  const files = servedFiles(siteDir).filter((file) => file.path !== workerPath && !file.path.startsWith(`/${ENGINE_DIR}/`));
  const code = stripTypes(fs.readFileSync(WORKER_SOURCE, 'utf8'));
  const version = sha256(`${filesDigest(files)}${code}`).slice(0, 16);
  const header = [
    `const PRECACHE = ${JSON.stringify(files.map((file) => file.path))};`,
    `const VERSION = ${JSON.stringify(version)};`,
    `const ROUTES = ${JSON.stringify(ROUTES)};`,
  ].join('\n');
  fs.writeFileSync(path.join(siteDir, WORKER_FILE), `${header}\n${code}`);
}

// Every breakpoint in a query was replaced by its condition (005 research
// R5): a browser would ignore a container or media query that still names
// one. The token output's custom properties of the same name are values,
// not queries, and stay.
function checkContainerBreakpoints(siteDir: string): void {
  for (const file of listFiles(siteDir).filter((name) => name.endsWith('.css'))) {
    const css = fs.readFileSync(path.join(siteDir, file), 'utf8');
    const queries = css.match(/@(?:container|media)[^{]*/g) ?? [];
    if (queries.some((query) => query.includes(BREAKPOINT_PREFIX))) throw new Error(`${file} still holds ${BREAKPOINT_PREFIX}`);
  }
}

export async function buildSite(out: string): Promise<SiteManifest> {
  const siteDir = path.join(out, 'site');
  const manifestFile = path.join(out, 'site-manifest.json');
  fs.rmSync(manifestFile, { force: true });

  // 0. The fonts match the font tokens, and every listed file exists.
  checkFonts();
  // The presets' CSS is the token output's (012-settings research R4).
  if (!paletteCssCurrent()) throw new Error(`${path.relative(REPOSITORY_ROOT, PALETTE_CSS_FILE)} is not the token output's: run node packages/web/scripts/palette-css.ts`);
  // The Terminal's spec list, read before both builds so an empty one fails
  // with its own message (006 contracts/site.md), and every listed spec's
  // text (010-files-app FR-014).
  checkSpecList();
  const specTexts = checkSpecTexts();

  // The Playground's engine, before the client build empties the site.
  const engine = await buildEngine();
  // The settings' inline script (012-settings research R3).
  const boot = await bundleBoot();

  // 1. Client build.
  let playground: EngineAssets;
  let program: string;
  let files: BundleAssets;
  let picker: BundleAssets;
  let settings: BundleAssets;
  let wallpaper: string;
  try {
    const builtProgram = await buildProgram();
    const builtFiles = await buildBundle('files', FILES_ENTRY);
    const builtPicker = await buildBundle('picker', PICKER_ENTRY);
    const builtSettings = await buildBundle('settings', SETTINGS_ENTRY);
    const builtWallpaper = await buildWallpaper();
    await build(clientConfig(siteDir));
    playground = placeEngine(engine, siteDir);
    program = placeProgram(builtProgram, siteDir);
    files = placeBundle('files', builtFiles, siteDir);
    picker = placeBundle('picker', builtPicker, siteDir);
    settings = placeBundle('settings', builtSettings, siteDir);
    wallpaper = placeWallpaper(builtWallpaper, siteDir);
  } finally {
    fs.rmSync(engine.dir, { recursive: true, force: true });
  }
  const viteDir = path.join(siteDir, '.vite');
  const viteManifest: Manifest = JSON.parse(fs.readFileSync(path.join(viteDir, 'manifest.json'), 'utf8'));
  fs.rmSync(viteDir, { recursive: true, force: true });
  checkContainerBreakpoints(siteDir);
  checkScripts(siteDir, viteManifest);
  const assets = pageAssets(viteManifest);
  const requirements = writeRequirementData(siteDir);
  const specText = writeSpecText(siteDir, specTexts);

  // 2. SSR build, into a temporary directory.
  const ssrDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-ssr-'));
  try {
    await build(ssrConfig(ssrDir));
    const render: RenderModule = await import(pathToFileURL(path.join(ssrDir, 'render.mjs')).href);

    // 3. Every route's page, each by its own render function. A route with
    // none fails the build, rather than getting a copy of another page.
    const renderers: Record<string, () => string> = {
      '/': () => render.renderShell({ resume, siteData, assets: { ...shellAssets(viteManifest, assets), requirements, playground, program, files, picker, settings, wallpaper, build: buildStamp(), specText }, boot }),
      '/cv': () => render.renderCv({ resume, siteData, assets }),
    };
    const pages: Record<string, string> = {};
    for (const page of ROUTES.pages) {
      const renderPage = renderers[page.path];
      if (renderPage === undefined) throw new Error(`no render function for the route ${page.path}`);
      pages[page.file] = renderPage();
    }
    const shellPage = ROUTES.pages.find((page) => page.path === '/');
    if (shellPage !== undefined) checkShellPage(pages[shellPage.file]!, boot);
    pages[ROUTES.notFound.file] = render.renderNotFound({ siteData, assets });
    for (const [file, html] of Object.entries(pages)) fs.writeFileSync(path.join(siteDir, file), html);
  } finally {
    fs.rmSync(ssrDir, { recursive: true, force: true });
  }

  // 4. The CV's PDF, from the /cv just written, before the worker so its
  // precache and version cover it (011 research R2).
  // The author is the CV document's name, when it has one (FR-014).
  const name = resume.basics?.name;
  await writeCvPdf(siteDir, name !== undefined && name !== '' ? name : undefined);

  // 4b. robots.txt and the sitemap, when the site has a public address
  // (004 FR-060). Before the worker, like every other served file.
  if (siteData.origin !== undefined) {
    fs.writeFileSync(path.join(siteDir, ROBOTS.file), robotsText(siteData.origin));
    fs.writeFileSync(path.join(siteDir, SITEMAP.file), sitemapXml(siteData.origin, ROUTES));
  }

  // 5. The service worker.
  writeServiceWorker(siteDir);

  // 6. The site manifest, outside what's served.
  const manifest = siteManifest(siteDir);
  fs.writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

async function main(): Promise<void> {
  try {
    const { values } = parseArgs({ options: { out: { type: 'string' } }, strict: true, allowPositionals: false });
    // Always a production build, React's and the JSX transform's included,
    // even when the caller's environment says otherwise (a test runner sets
    // NODE_ENV=test), so every build ships the same script (005 research
    // R18).
    process.env.NODE_ENV = 'production';
    await buildSite(path.resolve(values.out ?? DEFAULT_OUT));
  } catch (error) {
    process.stderr.write(`site build failed: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(2);
  }
}

if (import.meta.main) await main();
