// The build with the Terminal's shell (006 research R34, R40,
// contracts/site.md, contracts/shell-worker.md Build): the `os` script and
// one worker script, each one file, the worker's license file, and the `os`
// script's gzip budget. The `os` script's one `import()` is 008's loader,
// which opens the engine from an address it computes (008 contracts/engine.md).
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, test, vi } from 'vitest';
import { parseSync } from 'oxc-parser';
import { BOOT_BUDGET, OS_BUDGET, WALLPAPER_BUDGET, buildWallpaper, osScriptSize } from '../scripts/build-site.ts';
import { buildCopy, repoCopy } from './helpers/copy.ts';
import { builtSite } from './helpers/site.ts';

vi.setConfig({ testTimeout: 120_000 });

const OS_SOURCE = 'packages/web/src/client/os.tsx';
const WORKER_SOURCE = 'packages/web/src/apps/terminal/shell/worker.ts';

function failure(build: { status: number | null; stderr: string }): string {
  expect(build.status).toBe(2);
  expect(build.stderr.endsWith('\n')).toBe(true);
  const lines = build.stderr.slice(0, -1).split('\n');
  expect(lines).toHaveLength(1);
  return lines[0]!;
}

// The build's last line: an os entry holding the shell also gets Vite's own
// warning about just-bash's `node:zlib` before it.
function lastLine(build: { status: number | null; stderr: string }): string {
  expect(build.status).toBe(2);
  return build.stderr.trimEnd().split('\n').at(-1)!;
}

const append = (root: string, file: string, code: string) => fs.appendFileSync(path.join(root, file), `\n${code}\n`);

describe('006-terminal-SC-013: the os script is measured without the CV', () => {
  // A script with the CV's literal in it, as the bundler writes it: bare keys, template strings.
  const script = (cv: string) => `var a=1;${'f(a,"x");'.repeat(300)}var _={basics:{name:\`${cv}\`}};g(_);`;
  const long = 'Zq'.repeat(40_000).replace(/(.{7})/g, '$1}{ ');

  test('a longer, odder CV measures the same as a short one', () => {
    expect(osScriptSize(script(long))).toBe(osScriptSize(script('A')));
  });

  test('a script holding no CV, or two, cannot be measured', () => {
    expect(() => osScriptSize('var a=1;')).toThrow('holds 0 CV literals');
    expect(() => osScriptSize(`${script('A')}${script('B')}`)).toThrow('holds 2 CV literals');
  });
});

describe('006-terminal-FR-070 and SC-013: the shell is a second script, loaded only by the Terminal', () => {
  test("assets holds one os script and one shell worker, each one file, with no import but the engine's and the program's computed ones", () => {
    const { dir } = builtSite();
    const scripts = fs.readdirSync(path.join(dir, 'assets')).filter((name) => name.endsWith('.js'));
    const os = scripts.filter((name) => /^os-[\w-]+\.js$/.test(name));
    expect(os).toHaveLength(1);
    const workers = scripts.filter((name) => /^shell-[\w-]+\.js$/.test(name));
    expect(workers).toHaveLength(1);
    const read = (name: string) => {
      const code = fs.readFileSync(path.join(dir, 'assets', name), 'utf8');
      const { module: record } = parseSync(name, code, { sourceType: 'module' });
      expect(record.staticImports, name).toEqual([]);
      expect(code, name).not.toMatch(/\bimportScripts\s*\(/);
      return { code, dynamicImports: record.dynamicImports };
    };
    expect(read(workers[0]!).dynamicImports).toEqual([]);
    const { code, dynamicImports } = read(os[0]!);
    // The Playground's engine, the program bundle, Files', the picker's and
    // Settings' bundles (010, 012) through the loader's one import, and the
    // moving wallpaper's (012), each by a computed address.
    expect(dynamicImports).toHaveLength(4);
    for (const { moduleRequest: { start, end } } of dynamicImports) {
      expect(code.slice(start - 7, start)).toBe('import(');
      expect(code.slice(start, end)).not.toMatch(/^[`'"]|shell-|program-|files-|settings-|wallpaper-/);
    }
  });

  test('the worker starts with a comment naming its license file, which names every bundled package with its version and license', () => {
    const { dir } = builtSite();
    const assets = path.join(dir, 'assets');
    const worker = fs.readFileSync(path.join(assets, fs.readdirSync(assets).find((name) => /^shell-[\w-]+\.js$/.test(name))!), 'utf8');
    const named = /^\/\*![^\n]*\/assets\/(shell-licenses-[\w-]+\.txt) \*\/\n/.exec(worker)?.[1];
    expect(named).toBeDefined();
    const licenses = fs.readFileSync(path.join(assets, named!), 'utf8');
    for (const name of ['just-bash', 'diff', 'sprintf-js', 'turndown', 're2js', 'ieee754']) {
      const { version, license } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../../../node_modules', name, 'package.json'), 'utf8')) as { version: string; license: string };
      expect(licenses, name).toContain(`${name} ${version}\nLicense: ${license}\n`);
    }
    expect(licenses).toContain('Apache License');
    expect(licenses).toContain('Permission is hereby granted');
  });

  test('index.html and cv.html name no shell file; the service worker precaches both', () => {
    const { dir, manifest } = builtSite();
    for (const page of manifest.routes.pages) expect(fs.readFileSync(path.join(dir, page.file), 'utf8'), page.file).not.toMatch(/shell-[\w-]+\.(?:js|txt)/);
    const sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
    expect(sw).toMatch(/"\/assets\/shell-[\w-]+\.js"/);
    expect(sw).toMatch(/"\/assets\/shell-licenses-[\w-]+\.txt"/);
  });

  test('009-terminal-node-FR-036: one program bundle, on none of the first-load files, named on #os, and precached', () => {
    const { dir } = builtSite();
    const assets = fs.readdirSync(path.join(dir, 'assets'));
    const bundles = assets.filter((name) => /^program-[\da-f]+\.js$/.test(name));
    expect(bundles).toHaveLength(1);
    const bundle = fs.readFileSync(path.join(dir, 'assets', bundles[0]!), 'utf8');
    expect(parseSync(bundles[0]!, bundle, { sourceType: 'module' }).module.staticImports).toEqual([]);
    expect(assets.filter((name) => /^os-[\w-]+\.js$/.test(name))).toHaveLength(1);
    expect(assets.filter((name) => /^shell-[\w-]+\.js$/.test(name))).toHaveLength(1);
    const index = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    expect(index).toContain(`data-program="/assets/${bundles[0]}"`);
    // Marks of what the runtime bundles, each only in the bundle: acorn's
    // parser, buffer's own error, and the inspect package's option name.
    const marks = ['Unexpected token', 'ERR_BUFFER_OUT_OF_BOUNDS', 'breakLength'];
    for (const mark of marks) expect(bundle, mark).toContain(mark);
    for (const name of assets.filter((file) => /^(?:os|register-sw|shell)-[\w-]+\.js$/.test(file))) {
      const code = fs.readFileSync(path.join(dir, 'assets', name), 'utf8');
      for (const mark of ['acorn', 'ERR_BUFFER_OUT_OF_BOUNDS', 'breakLength']) if (!(name.startsWith('shell-') && mark === 'acorn')) expect(code.includes(mark), `${name} holds ${mark}`).toBe(false);
    }
    const os = assets.find((name) => /^os-[\w-]+\.js$/.test(name))!;
    expect(fs.readFileSync(path.join(dir, 'assets', os), 'utf8')).not.toContain(bundles[0]!);
    const sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
    expect(sw).toContain(`"/assets/${bundles[0]}"`);
  });

  test("009-terminal-node-FR-036: the bundle's first line names its license file, which names what it bundles", () => {
    const { dir } = builtSite();
    const assets = fs.readdirSync(path.join(dir, 'assets'));
    const bundle = assets.find((name) => /^program-[\da-f]+\.js$/.test(name))!;
    const named = /^\/\*![^\n]*\/assets\/(program-licenses-[\da-f]+\.txt) \*\/\n/.exec(fs.readFileSync(path.join(dir, 'assets', bundle), 'utf8'))?.[1];
    expect(named).toBeDefined();
    const licenses = fs.readFileSync(path.join(dir, 'assets', named!), 'utf8');
    for (const name of ['acorn 8.19.0', 'buffer 6.0.3', 'node-inspect-extracted 3.3.4']) expect(licenses).toContain(name);
    expect(licenses).toContain('License: MIT');
    expect(fs.readFileSync(path.join(dir, 'sw.js'), 'utf8')).toContain(`"/assets/${named}"`);
  });

  test("010-files-app-FR-006: Files' bundle is one script and one style sheet, with no import and no React of its own, named on #os and precached", () => {
    const { dir } = builtSite();
    const assets = fs.readdirSync(path.join(dir, 'assets'));
    const scripts = assets.filter((name) => /^files-[\da-f]+\.js$/.test(name));
    const styles = assets.filter((name) => /^files-[\da-f]+\.css$/.test(name));
    expect(scripts).toHaveLength(1);
    expect(styles).toHaveLength(1);
    const code = fs.readFileSync(path.join(dir, 'assets', scripts[0]!), 'utf8');
    const { module: record } = parseSync(scripts[0]!, code, { sourceType: 'module' });
    expect(record.staticImports).toEqual([]);
    expect(record.dynamicImports).toEqual([]);
    expect(code).not.toContain('react.transitional.element');
    const index = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    expect(index).toContain(`data-files="/assets/${scripts[0]}"`);
    expect(index).toContain(`data-files-style="/assets/${styles[0]}"`);
    const sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
    expect(sw).toContain(`"/assets/${scripts[0]}"`);
    expect(sw).toContain(`"/assets/${styles[0]}"`);
    // Still one os script, which names neither file and stays in its budget.
    const os = assets.filter((name) => /^os-[\w-]+\.js$/.test(name));
    expect(os).toHaveLength(1);
    const osCode = fs.readFileSync(path.join(dir, 'assets', os[0]!), 'utf8');
    expect(osCode).not.toContain(scripts[0]!);
    expect(osCode).not.toContain(styles[0]!);
    expect(parseSync(os[0]!, osCode, { sourceType: 'module' }).module.staticImports).toEqual([]);
  });

  test("010-files-app-FR-006 and 010-files-app-FR-051: the picker is one script and one style sheet, with no import and no React of its own, named on #os, precached, and not taken for the shell's worker", () => {
    const { dir } = builtSite();
    const assets = fs.readdirSync(path.join(dir, 'assets'));
    const scripts = assets.filter((name) => /^picker-[\da-f]+\.js$/.test(name));
    const styles = assets.filter((name) => /^picker-[\da-f]+\.css$/.test(name));
    expect(scripts).toHaveLength(1);
    expect(styles).toHaveLength(1);
    const code = fs.readFileSync(path.join(dir, 'assets', scripts[0]!), 'utf8');
    const { module: record } = parseSync(scripts[0]!, code, { sourceType: 'module' });
    expect(record.staticImports).toEqual([]);
    expect(record.dynamicImports).toEqual([]);
    expect(code).not.toContain('react.transitional.element');
    // Its own words: the unsaved question and the Open dialog's.
    expect(code).toContain("Your changes will be lost if you don't save them.");
    const index = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    expect(index).toContain(`data-picker="/assets/${scripts[0]}"`);
    expect(index).toContain(`data-picker-style="/assets/${styles[0]}"`);
    const sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
    expect(sw).toContain(`"/assets/${scripts[0]}"`);
    expect(sw).toContain(`"/assets/${styles[0]}"`);
    // The os script names neither file and imports it through the loader's one
    // computed address, counted with the others above.
    const os = assets.find((name) => /^os-[\w-]+\.js$/.test(name))!;
    const osCode = fs.readFileSync(path.join(dir, 'assets', os), 'utf8');
    expect(osCode).not.toContain(scripts[0]!);
    expect(osCode).not.toContain("Your changes will be lost if you don't save them.");
  });

  test("010-files-app-FR-006: a Files bundle that carries React's own code fails the build", () => {
    const root = repoCopy();
    const file = path.join(root, 'packages/web/src/apps/files/bundle.tsx');
    fs.writeFileSync(file, `import 'react-dom/client';\n${fs.readFileSync(file, 'utf8')}`);
    expect(failure(buildCopy(root))).toBe("site build failed: the files bundle holds React's own code");
  });

  test("010-files-app-FR-014: every listed spec's text is one precached file, named on #os, equal to its spec.md", () => {
    const { dir } = builtSite();
    const assets = fs.readdirSync(path.join(dir, 'assets'));
    const files = assets.filter((name) => /^specs-[\da-f]+\.json$/.test(name));
    expect(files).toHaveLength(1);
    const texts = JSON.parse(fs.readFileSync(path.join(dir, 'assets', files[0]!), 'utf8')) as Record<string, string>;
    const root = path.resolve(import.meta.dirname, '../../..');
    const folders = fs.readdirSync(path.join(root, 'specs')).filter((name) => /^\d+-/.test(name) && fs.existsSync(path.join(root, 'specs', name, 'spec.md')));
    expect(Object.keys(texts).sort()).toEqual(folders.sort());
    for (const folder of folders) expect(texts[folder], folder).toBe(fs.readFileSync(path.join(root, 'specs', folder, 'spec.md'), 'utf8'));
    expect(fs.readFileSync(path.join(dir, 'index.html'), 'utf8')).toContain(`data-spec-text="/assets/${files[0]}"`);
    expect(fs.readFileSync(path.join(dir, 'sw.js'), 'utf8')).toContain(`"/assets/${files[0]}"`);
  });

  test('010-files-app-FR-014: a listed spec with empty text fails the build, naming the spec', () => {
    const root = repoCopy();
    fs.writeFileSync(path.join(root, 'specs/011-cv-pdf/spec.md'), '');
    expect(failure(buildCopy(root))).toBe('site build failed: the spec 011-cv-pdf has no text');
  });

  test('a worker that imports another file fails the build', () => {
    const root = repoCopy();
    append(root, WORKER_SOURCE, "void import(/* @vite-ignore */ String('/assets/more.js'));");
    expect(failure(buildCopy(root))).toBe('site build failed: the shell worker is not one file');
  });

  test('an os entry that imports the worker other than through new Worker fails the build', () => {
    const root = repoCopy();
    const file = path.join(root, OS_SOURCE);
    fs.writeFileSync(file, `import '../apps/terminal/shell/worker.ts';\n${fs.readFileSync(file, 'utf8')}`);
    expect(lastLine(buildCopy(root))).toBe('site build failed: the os script loads the shell');
  });

  test('an os script past its gzip budget fails the build, naming the budget', () => {
    const root = repoCopy();
    append(root, OS_SOURCE, `(globalThis as Record<string, unknown>).padding = '${crypto.randomBytes(12_000).toString('base64')}';`);
    expect(failure(buildCopy(root))).toMatch(new RegExp(`^site build failed: the os script is \\d+ bytes gzipped without the CV's text, over its budget of ${OS_BUDGET} bytes`));
  });
});

describe("012-settings: Settings' and the wallpaper's bundles, and the settings' inline script", () => {
  test("012-settings-FR-001: Settings' bundle is one script and one style sheet, with no import and no React of its own, named on #os and precached", () => {
    const { dir } = builtSite();
    const assets = fs.readdirSync(path.join(dir, 'assets'));
    const scripts = assets.filter((name) => /^settings-[\da-f]+\.js$/.test(name));
    const styles = assets.filter((name) => /^settings-[\da-f]+\.css$/.test(name));
    expect([scripts.length, styles.length]).toEqual([1, 1]);
    const code = fs.readFileSync(path.join(dir, 'assets', scripts[0]!), 'utf8');
    const { module: record } = parseSync(scripts[0]!, code, { sourceType: 'module' });
    expect([record.staticImports, record.dynamicImports]).toEqual([[], []]);
    expect(code).not.toContain('react.transitional.element');
    const index = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    expect(index).toContain(`data-settings="/assets/${scripts[0]}"`);
    expect(index).toContain(`data-settings-style="/assets/${styles[0]}"`);
    const sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
    expect(sw).toContain(`"/assets/${scripts[0]}"`);
    expect(sw).toContain(`"/assets/${styles[0]}"`);
  });

  test('012-settings-FR-042: the wallpaper is one script with no import, named on #os, precached, within its ceiling, its first line naming its license file', () => {
    const { dir } = builtSite();
    const assets = fs.readdirSync(path.join(dir, 'assets'));
    const scripts = assets.filter((name) => /^wallpaper-[\da-f]+\.js$/.test(name));
    expect(scripts).toHaveLength(1);
    const code = fs.readFileSync(path.join(dir, 'assets', scripts[0]!), 'utf8');
    const { module: record } = parseSync(scripts[0]!, code, { sourceType: 'module' });
    expect(record.staticImports).toEqual([]);
    expect(zlib.gzipSync(code, { level: 9 }).length).toBeLessThanOrEqual(WALLPAPER_BUDGET);
    const licenses = /^\/\*![^\n]*\/assets\/(wallpaper-licenses-[\da-f]+\.txt) \*\/\n/.exec(code)?.[1];
    expect(assets).toContain(licenses);
    expect(fs.readFileSync(path.join(dir, 'index.html'), 'utf8')).toContain(`data-wallpaper-bundle="/assets/${scripts[0]}"`);
    expect(fs.readFileSync(path.join(dir, 'sw.js'), 'utf8')).toContain(`"/assets/${scripts[0]}"`);
  });

  test('012-settings-FR-042: a wallpaper bundle over its ceiling fails', async () => {
    const entry = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cv-wallpaper-')), 'big.ts');
    fs.writeFileSync(entry, `export const noise = ${JSON.stringify(crypto.randomBytes(WALLPAPER_BUDGET).toString('hex'))};\n`);
    await expect(buildWallpaper(entry)).rejects.toThrow(`over its ceiling of ${WALLPAPER_BUDGET} bytes`);
  });

  test("012-settings-FR-016: the root's head holds the settings' inline script after the shell's, within its budget; /cv and the not-found page don't", () => {
    const { dir } = builtSite();
    const index = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    // The script may hold `<` (the session's range checks); only `</` ends it.
    const script = /^<!doctype html><html[^>]*><head><script>([\s\S]*?)<\/script>/.exec(index)?.[1] ?? '';
    const boot = script.slice(script.indexOf('(function(){'));
    expect(script.indexOf('data-shell')).toBeLessThan(script.indexOf('(function(){'));
    expect(boot).toContain('cv-settings');
    expect(Buffer.byteLength(boot)).toBeLessThanOrEqual(BOOT_BUDGET);
    for (const page of ['cv.html', '404.html']) expect(fs.readFileSync(path.join(dir, page), 'utf8'), page).not.toContain('cv-settings');
  });
});

