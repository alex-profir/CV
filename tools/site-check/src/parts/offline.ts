// The offline part (cv-page research R4, R16, PAGE-053). At 375 px: visit the CV page
// once online and wait for the service worker to take control; then stop the
// server, clear the browser's HTTP cache (so only the worker's stored copy
// can answer) and set the browser offline; then open the CV page, the site
// root and an unknown path. Each must show its full content, styled, with
// text drawn in the site's fonts.
//
// When the site root is a page, the shell (SHELL-052, SHELL-059), it is opened
// offline at 375 and 1440 px, in its two shells, twice: after the visit to
// the CV page alone, and in a fresh browser context after one visit to the
// root alone. Each time the shell must start and show its icons and
// wallpaper, styled, and the CV app must open with every field, in the
// site's fonts. Its variants are `<shell>/cv-app/<width>px` after the visit
// to the root and `<shell>/cv-app-after-cv/<width>px` after the visit to the
// CV page.
//
// The Terminal (TERM-041) is opened in the same offline pages, after both
// visits, in both shells: its shell's worker must load from the stored
// copy, then every command `help` lists is run, and each output's rows
// compared with the same run online. Its variants are
// `<shell>/terminal/<command>/<width>px` after the visit to the root and
// `<shell>/terminal-after-cv/<command>/<width>px` after the visit to the CV
// page.
//
// The inspector (INSPECT-033) is opened in the same offline pages too: each
// app's and About this site's spec view, compared with the same view online
// and checked for the note that its links need a connection. Its variants
// are `<shell>/<view>-specs/<width>px` after the visit to the root and
// `<shell>/<view>-specs-after-cv/<width>px` after the visit to the CV page.
//
// Files (FILES-070) is opened in the root's offline pages after the visit
// to the root, in both shells: Files itself, a folder, a spec's file with its
// full text (the build's spec text, compared with the file the site serves),
// and a CV file in the CV app; then a visitor's file made, its text typed and
// saved, renamed and deleted, each checked in the page's storage too. Its
// variants are `<shell>/files/<width>px`.
//
// Settings (SETTINGS-074) is opened in the same pages, after Files, in both
// shells: its bundle and the moving wallpaper's must be in the worker's
// cache; then each preset is chosen, every choice set, Reset settings run
// and Reset my files run, each checked on the root and in the page's
// storage. Its variants are `<shell>/settings/<width>px`.
//
// Offline, on the CV page, the download link must save the built PDF under
// its suggested name (PDF-041), with the server stopped: setting the
// browser offline alone doesn't stop a download (cv-pdf research R6).
//
// The part serves the site on a server of its own, so stopping it leaves the
// check's other parts alone.
import fs from 'node:fs';
import path from 'node:path';
import type { Browser, BrowserContext, Page } from 'playwright';
import { COMMANDS } from '../../../../packages/web/src/apps/terminal/engine/commands.ts';
import { CV_PDF } from '../../../../packages/web/src/routes.ts';
import type { SiteManifest } from '../../../../packages/web/src/routes.ts';
import type { ExpectedField } from '../expected.ts';
import type { Problem } from '../report.ts';
import { startServer } from '../server.ts';
import { siteText } from '../../../../packages/web/src/site-text.ts';
import { CV_APP_ROOT, FILES, FILES_HOME, INSPECTOR, SETTINGS, SHELL, SHELL_SIZES, TERMINAL, filesAction, openSettings, showSettingsSection, filesKey, filesToList, makeFilesFile, openCvApp, openFiles, openFilesEntry, openTerminal, openView, settle, shellContext, showSpecs, stateVariant, typeInFiles, typeLine, vimEntry, waitForShell } from '../shell-states.ts';
import { filesText } from '../../../../packages/web/src/apps/files/files-text.ts';
import type { InspectorView, Shell } from '../shell-states.ts';
import { cvAppFieldProblems } from './cv-app.ts';
import { unservedFonts } from './fonts.ts';
import { fieldProblems, mainSequence, unstyledDetail } from './no-script.ts';

export const OFFLINE_VARIANT = '375px';

// Every command `help` lists, in its order; `exit` last, since it closes
// the Terminal.
export const TERMINAL_COMMANDS: readonly string[] = COMMANDS.map((command) => command.name);

const SHELLS = ['mobile', 'desktop'] as const;

// The Terminal's variants after a visit, in the order they're given.
export const terminalOfflineVariants = (state: 'terminal' | 'terminal-after-cv'): string[] =>
  SHELLS.flatMap((shell) => TERMINAL_COMMANDS.map((name) => stateVariant(shell, `${state}/${name}`, SHELL_SIZES[shell].width)));

const INSPECTOR_VIEWS: readonly InspectorView[] = ['cv', 'terminal', 'about'];

// The inspector's variants after a visit, in the order they're given.
export const inspectorOfflineVariants = (after: '' | '-after-cv'): string[] =>
  SHELLS.flatMap((shell) => INSPECTOR_VIEWS.map((view) => stateVariant(shell, `${view}-specs${after}`, SHELL_SIZES[shell].width)));

// Files' variants after the visit to the root, in the order they're given.
export const filesOfflineVariants = (): string[] => SHELLS.map((shell) => stateVariant(shell, 'files', SHELL_SIZES[shell].width));

// Settings' variants after the visit to the root, in the order they're given.
export const settingsOfflineVariants = (): string[] => SHELLS.map((shell) => stateVariant(shell, 'settings', SHELL_SIZES[shell].width));

// The shell root's variants, in the order `offlineProblems` gives them:
// after the visit to the root, then after the visit to the CV page, then
// the Terminal's after each, then the inspector's after each, then Files',
// then Settings'.
export const rootOfflineVariants = (): string[] => [
  ...['cv-app', 'cv-app-after-cv'].flatMap((state) => SHELLS.map((shell) => stateVariant(shell, state, SHELL_SIZES[shell].width))),
  ...terminalOfflineVariants('terminal'),
  ...terminalOfflineVariants('terminal-after-cv'),
  ...inspectorOfflineVariants(''),
  ...inspectorOfflineVariants('-after-cv'),
  ...filesOfflineVariants(),
  ...settingsOfflineVariants(),
];

export type OfflineTargets = {
  // The CV page, the root and the fixed unknown path. The root redirects to
  // the CV page unless `shellRoot` says it's the shell's page.
  cvPath: string;
  rootPath: string;
  notFoundPath: string;
  shellRoot?: boolean;
};

export type OfflineInput = OfflineTargets & {
  siteDir: string;
  manifest: SiteManifest;
  fields: readonly ExpectedField[];
  families: readonly string[];
  // The CV PDF's suggested file name, from the CV document's name (the PDF).
  pdfName: string;
};

const WHEN = 'with the network off';

// How long to wait for a registration to appear after the page loads, and
// then for the worker to install and take control.
const REGISTRATION_WAIT_MS = 3_000;

const CONTROL_WAIT_MS = 20_000;

// Whether a service worker controls the page, waiting for one to register,
// install and claim it.
export async function waitForWorker(page: Page): Promise<boolean> {
  return page.evaluate(
    async ({ registrationWait, controlWait }) => {
      if (!('serviceWorker' in navigator)) return false;
      const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
      const until = async (test: () => Promise<boolean> | boolean, ms: number) => {
        const end = Date.now() + ms;
        while (Date.now() < end) {
          if (await test()) return true;
          await sleep(50);
        }
        return test();
      };
      if (!(await until(async () => (await navigator.serviceWorker.getRegistrations()).length > 0, registrationWait))) return false;
      return until(() => navigator.serviceWorker.controller !== null && navigator.serviceWorker.controller.state === 'activated', controlWait);
    },
    { registrationWait: REGISTRATION_WAIT_MS, controlWait: CONTROL_WAIT_MS },
  );
}

// How long the shell may take to start from the worker's stored copy.
const SHELL_START_MS = 10_000;

export type OfflineResult = { page: string; variant: string; problems: Problem[] };

type Add = (type: string, subject: string, detail: string) => void;

// Each family that drew none of an element's text, named once.
async function fontProblems(page: Page, families: readonly string[], add: Add): Promise<void> {
  const named = new Set<string>();
  for (const { selector, family, drawnIn } of await unservedFonts(page, families)) {
    if (named.has(family)) continue;
    named.add(family);
    add('missing-font', JSON.stringify(family), `text in ${selector} was drawn in ${JSON.stringify(drawnIn)} ${WHEN}`);
  }
}

// A tab of the shared context that opens the root as a first visit does:
// the tabs before it kept their windows when they closed, and the root would
// restore them (SETTINGS-075), so each tab drops that record before
// any page script runs. Settings, files and the Playground's code stay.
export async function firstVisitTab(context: BrowserContext): Promise<Page> {
  const tab = await context.newPage();
  await tab.addInitScript(() => {
    try {
      localStorage.removeItem('cv-session');
    } catch {}
  });
  return tab;
}

// The shell's page at one size, offline, in a context the worker controls.
async function shellOffline(context: BrowserContext, url: string, shell: Shell, fields: readonly ExpectedField[], families: readonly string[], add: Add): Promise<void> {
  const page = await firstVisitTab(context);
  try {
    await page.setViewportSize(SHELL_SIZES[shell]);
    try {
      await page.goto(`${url}/`, { waitUntil: 'load' });
    } catch {
      add('not-available', '/', `did not open ${WHEN} (got a browser error page)`);
      return;
    }
    try {
      await waitForShell(page, SHELL_START_MS);
    } catch {
      add('not-ready', '#os', `the shell did not start ${WHEN}`);
      return;
    }
    const missing = await page.evaluate((name) => {
      const found: string[] = [];
      const shown = document.documentElement.getAttribute('data-shell');
      if (shown !== name) found.push(`the ${shown ?? 'no-script'} shell is shown, expected the ${name} shell`);
      const icons = [...document.querySelectorAll(name === 'mobile' ? '#os .app-icon svg' : '#os .dock-icon svg')];
      if (icons.length === 0 || icons.some((icon) => icon.getBoundingClientRect().width === 0)) found.push('the shell shows no icons');
      const wallpaper = document.querySelector(name === 'mobile' ? '#os .home' : '#os .desktop');
      if (wallpaper === null || getComputedStyle(wallpaper).backgroundImage === 'none') found.push('the shell shows no wallpaper');
      for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')) if (link.sheet === null) found.push(`the style sheet ${link.getAttribute('href')} did not load`);
      return found;
    }, shell);
    for (const detail of missing) add('missing-content', '#os', `${detail} ${WHEN}`);
    try {
      await openCvApp(page, shell);
    } catch {
      add('not-available', 'cv-app', `the CV app did not open ${WHEN}`);
      return;
    }
    for (const { type, subject, detail } of await cvAppFieldProblems(page, shell, fields, WHEN)) add(type, subject, detail);
    await fontProblems(page, families, add);
  } finally {
    await page.close();
  }
}


// ---- The Terminal (TERM-041) ---------------------------------------------

// What a command shows, as rows of text: its output's lines, the vim view's
// lines for `cv` (left with `:q`), or one row when it closed the Terminal.
async function commandRows(page: Page, line: string): Promise<string[]> {
  const before = await page.locator(TERMINAL.run).count();
  await typeLine(page, line);
  await page.waitForFunction(
    ([run, vim, window, count]) =>
      document.querySelector(vim as string) !== null || document.querySelector(window as string) === null || document.querySelectorAll(run as string).length !== count,
    [TERMINAL.run, TERMINAL.vimText, `${SHELL.terminalWindow}, ${SHELL.terminalFullScreen}`, before] as const,
    { timeout: SHELL_START_MS },
  );
  if (await page.locator(TERMINAL.vimText).count()) {
    const rows = await page.locator(`${TERMINAL.vimLine} .vim-code`).allTextContents();
    await vimEntry(page, ':', 'q');
    await page.locator(TERMINAL.commandLine).waitFor({ state: 'visible', timeout: SHELL_START_MS });
    return rows.map((row) => row.trimEnd());
  }
  if ((await page.locator(`${SHELL.terminalWindow}, ${SHELL.terminalFullScreen}`).count()) === 0) return ['(the Terminal closed)'];
  const run = page.locator(TERMINAL.run).last().locator('.run-output');
  if ((await page.locator(TERMINAL.run).count()) === 0 || (await run.count()) === 0) return [];
  return (await run.innerText()).split('\n').map((row) => row.trim()).filter((row) => row !== '');
}

export type TerminalRows = Map<string, string[]>;

// Opens the Terminal on a page showing `shell` and runs every command.
export async function terminalRows(page: Page, shell: Shell): Promise<TerminalRows> {
  await openTerminal(page, shell);
  const rows: TerminalRows = new Map();
  for (const name of TERMINAL_COMMANDS) rows.set(name, await commandRows(page, name));
  return rows;
}

// The rows of every command online, in each shell, as the baseline.
export async function onlineTerminalRows(browser: Browser, input: OfflineInput): Promise<Record<Shell, TerminalRows>> {
  const server = await startServer({ siteDir: input.siteDir, manifest: input.manifest });
  try {
    const found = {} as Record<Shell, TerminalRows>;
    for (const shell of SHELLS) {
      const context = await browser.newContext({ serviceWorkers: 'block', ...shellContext({ shell, ...SHELL_SIZES[shell] }) });
      try {
        const page = await context.newPage();
        await page.goto(`${server.url}/`, { waitUntil: 'load' });
        await waitForShell(page);
        found[shell] = await terminalRows(page, shell);
      } finally {
        await context.close();
      }
    }
    return found;
  } finally {
    await server.close();
  }
}

// The root offline in `shell`, its Terminal's commands compared with the
// online run, each under its own variant.
async function terminalOffline(context: BrowserContext, url: string, shell: Shell, state: 'terminal' | 'terminal-after-cv', online: TerminalRows, page: string): Promise<OfflineResult[]> {
  const results = TERMINAL_COMMANDS.map((name) => ({ page, variant: stateVariant(shell, `${state}/${name}`, SHELL_SIZES[shell].width), problems: [] as Problem[] }));
  const add = (index: number, type: string, detail: string) => results[index]!.problems.push({ part: 'offline', page, variant: results[index]!.variant, type, subject: TERMINAL_COMMANDS[index]!, detail });
  const tab = await firstVisitTab(context);
  try {
    await tab.setViewportSize(SHELL_SIZES[shell]);
    let opened = true;
    let loaded = true;
    try {
      await tab.goto(`${url}/`, { waitUntil: 'load' });
      await waitForShell(tab, SHELL_START_MS);
      await openTerminal(tab, shell);
      // The shell's worker loads from the stored copy too (TERM-041).
      loaded = (await tab.getAttribute('#os .terminal', 'data-shell-state')) !== 'failed';
    } catch {
      opened = false;
    }
    for (const [index, name] of TERMINAL_COMMANDS.entries()) {
      if (!opened) {
        add(index, 'not-available', `the Terminal did not open ${WHEN}`);
        continue;
      }
      if (!loaded) {
        add(index, 'not-available', `the shell did not load ${WHEN}, so ${name} could not run`);
        continue;
      }
      let rows: string[];
      try {
        rows = await commandRows(tab, name);
      } catch {
        add(index, 'not-available', `${name} showed nothing ${WHEN}`);
        continue;
      }
      const expected = online.get(name) ?? [];
      const row = [...Array(Math.max(rows.length, expected.length)).keys()].find((at) => rows[at] !== expected[at]);
      if (row !== undefined) add(index, 'offline-mismatch', `output differs from the online run at row ${row + 1}`);
    }
  } finally {
    await tab.close();
  }
  return results;
}

// ---- The inspector (INSPECT-033) ---------------------------------------------

// A spec view as rows: its bar, heading, lede and build line, each group's
// heading and count, and each requirement's text, tests and links, keyed;
// the offline note apart.
type SpecRows = { rows: [string, string][]; note: string | null };

async function specRows(page: Page, view: InspectorView): Promise<SpecRows> {
  return page.evaluate((selector) => {
    const root = document.querySelector(selector)!;
    const words = (element: Element | null) => (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
    const rows: [string, string][] = [
      ['the bar', words(root.querySelector('.spec-bar'))],
      ['the heading', words(root.querySelector('.spec-heading'))],
      ['the lede', words(root.querySelector('.spec-lede'))],
      ['the build line', words(root.querySelector('.spec-build'))],
    ];
    for (const group of root.querySelectorAll('section.spec-group')) {
      rows.push([group.getAttribute('data-area') ?? 'a group', `${words(group.querySelector('h2'))} ${words(group.querySelector('.not-shown'))}`]);
      for (const item of group.querySelectorAll('li.requirement')) {
        const links = [...item.querySelectorAll('a')].map((link) => link.getAttribute('href')).join(' ');
        rows.push([item.getAttribute('data-id') ?? 'a requirement', `${words(item)} ${links}`]);
      }
    }
    const note = root.querySelector('.note-offline');
    return { rows, note: note === null ? null : words(note) };
  }, INSPECTOR.specView(view));
}

export type InspectorRows = Map<InspectorView, SpecRows>;

// Each spec view's rows, in a page showing `shell`, each view's specs shown
// in turn.
async function inspectorRows(page: Page, shell: Shell): Promise<InspectorRows> {
  const found: InspectorRows = new Map();
  for (const view of INSPECTOR_VIEWS) {
    await openView(page, view, shell);
    await showSpecs(page, view, shell);
    found.set(view, await specRows(page, view));
  }
  return found;
}

// Every spec view's rows online, in each shell, as the baseline.
export async function onlineInspectorRows(browser: Browser, input: OfflineInput): Promise<Record<Shell, InspectorRows>> {
  const server = await startServer({ siteDir: input.siteDir, manifest: input.manifest });
  try {
    const found = {} as Record<Shell, InspectorRows>;
    for (const shell of SHELLS) {
      const context = await browser.newContext({ serviceWorkers: 'block', ...shellContext({ shell, ...SHELL_SIZES[shell] }) });
      try {
        const page = await context.newPage();
        await page.goto(`${server.url}/`, { waitUntil: 'load' });
        await waitForShell(page);
        found[shell] = await inspectorRows(page, shell);
      } finally {
        await context.close();
      }
    }
    return found;
  } finally {
    await server.close();
  }
}

// The root offline in `shell`, each spec view compared with the online run
// and checked for the offline note, each under its own variant.
async function inspectorOffline(context: BrowserContext, url: string, shell: Shell, after: '' | '-after-cv', online: InspectorRows, page: string): Promise<OfflineResult[]> {
  const results: OfflineResult[] = [];
  for (const view of INSPECTOR_VIEWS) {
    const variant = stateVariant(shell, `${view}-specs${after}`, SHELL_SIZES[shell].width);
    const problems: Problem[] = [];
    const add = (type: string, detail: string) => problems.push({ part: 'offline', page, variant, type, subject: view, detail });
    results.push({ page, variant, problems });
    const tab = await firstVisitTab(context);
    try {
      await tab.setViewportSize(SHELL_SIZES[shell]);
      try {
        await tab.goto(`${url}/`, { waitUntil: 'load' });
        await waitForShell(tab, SHELL_START_MS);
        await openView(tab, view, shell);
      } catch {
        add('not-available', `the ${view} view did not open ${WHEN}`);
        continue;
      }
      try {
        await showSpecs(tab, view, shell);
      } catch {
        add('not-available', `the spec view showed no requirements ${WHEN}`);
        continue;
      }
      const shown = await specRows(tab, view);
      const expected = online.get(view)!;
      const at = [...Array(Math.max(shown.rows.length, expected.rows.length)).keys()].find((index) => shown.rows[index]?.[0] !== expected.rows[index]?.[0] || shown.rows[index]?.[1] !== expected.rows[index]?.[1]);
      if (at !== undefined) add('offline-mismatch', `the offline view differs from the online one at ${(shown.rows[at] ?? expected.rows[at])![0]}`);
      if (shown.note !== siteText.inspector.offline) add('offline-mismatch', shown.note === null ? `shows no note that its links need a connection ${WHEN}` : `its offline note reads "${shown.note}"`);
    } finally {
      await tab.close();
    }
  }
  return results;
}

// The inspector's results when no worker took control: one line per shell.
function noWorkerInspector(shell: Shell, after: '' | '-after-cv', page: string, first: string): OfflineResult[] {
  return INSPECTOR_VIEWS.map((view, index) => {
    const variant = stateVariant(shell, `${view}-specs${after}`, SHELL_SIZES[shell].width);
    return { page, variant, problems: index === 0 ? [{ part: 'offline', page, variant, type: 'no-service-worker', subject: first, detail: 'no service worker took control after the first visit' }] : [] };
  });
}

// ---- Files (FILES-070) -------------------------------------------------------

// How long a step in Files may take to show from the stored copy.
const FILES_WAIT_MS = 10_000;

// The spec text the build published, by the spec's file name: the file `#os` names,
// read from the built site.
function builtSpecText(siteDir: string, address: string): Record<string, string> {
  return JSON.parse(fs.readFileSync(path.join(siteDir, address.replace(/^\//, '')), 'utf8')) as Record<string, string>;
}

// Whether `selector` shows within the wait.
const appears = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .waitFor({ state: 'visible', timeout: FILES_WAIT_MS })
    .then(() => true)
    .catch(() => false);

// A visitor's file as the page keeps it, or null.
const keptText = (page: Page, filePath: string) =>
  page.evaluate((key) => {
    const value = localStorage.getItem(key);
    return value === null ? null : ((JSON.parse(value) as { text?: string }).text ?? '');
  }, filesKey(filePath));

// The root offline in `shell`, Files' steps under one variant. A step that
// fails ends the run when what follows needs it.
export async function filesOffline(context: BrowserContext, url: string, shell: Shell, siteDir: string, page: string): Promise<OfflineResult> {
  const variant = stateVariant(shell, 'files', SHELL_SIZES[shell].width);
  const problems: Problem[] = [];
  const add = (type: string, subject: string, detail: string): void => void problems.push({ part: 'offline', page, variant, type, subject, detail });
  const tab = await firstVisitTab(context);
  // Each shell its own name: both run in one browser's storage.
  const name = `offline-${shell}.txt`;
  const renamed = `kept-${shell}.txt`;
  const made = `${FILES_HOME}/${name}`;
  const moved = `${FILES_HOME}/${renamed}`;
  const typed = `written offline in the ${shell} shell`;
  const run = async (): Promise<void> => {
    await tab.setViewportSize(SHELL_SIZES[shell]);
    try {
      await tab.goto(`${url}/`, { waitUntil: 'load' });
      await waitForShell(tab, SHELL_START_MS);
      await openFiles(tab, shell);
    } catch {
      return add('not-available', 'files', `Files did not open ${WHEN}`);
    }
    // A folder.
    const folder = `${FILES_HOME}/specs`;
    await openFilesEntry(tab, shell, folder);
    if (!(await appears(tab, `${FILES.rows}[data-path^="${folder}/"]`))) return add('not-available', '~/specs', `the folder showed no entries ${WHEN}`);
    // A spec's file, with its full text.
    const spec = (await tab.locator(FILES.rows).first().getAttribute('data-path'))!;
    const subject = `~${spec.slice(FILES_HOME.length)}`;
    await openFilesEntry(tab, shell, spec);
    const done = await tab
      .waitForSelector(`${FILES.specText}[aria-busy="false"]`, { timeout: FILES_WAIT_MS })
      .then(() => true)
      .catch(() => false);
    if (!done) add('not-available', subject, `the spec's full text did not show ${WHEN}`);
    else {
      const address = (await tab.getAttribute('#os', 'data-spec-text')) ?? '';
      const expected = builtSpecText(siteDir, address)[spec.slice(folder.length + 1)];
      const shownText = await tab.locator(FILES.specText).evaluate((element) => element.textContent ?? '');
      if (expected === undefined) add('offline-mismatch', subject, `the build's spec text ${address} holds no text for it`);
      else if (shownText !== expected) add('offline-mismatch', subject, `the preview shows ${shownText.length} characters of the spec's ${expected.length} ${WHEN}`);
    }
    // Back to the home folder.
    await filesToList(tab, shell);
    await tab.click(`${FILES.root} .files-up`);
    await settle(tab);
    if (!(await appears(tab, FILES.row(`${FILES_HOME}/work`)))) return add('not-available', '~', `Files did not go back to the home folder ${WHEN}`);
    // A visitor's file: made, its text typed and saved.
    try {
      await makeFilesFile(tab, shell, name);
    } catch {
      return add('not-available', name, `New File did not open the editor ${WHEN}`);
    }
    await typeInFiles(tab, typed);
    await tab.click(FILES.save);
    await settle(tab);
    const state = await tab.locator(FILES.saveState).textContent();
    if (state !== filesText.saved) add('not-saved', name, `after Save the editor says ${JSON.stringify(state)} ${WHEN}`);
    const saved = await keptText(tab, made);
    if (saved !== typed) add('not-saved', name, `the page keeps ${JSON.stringify(saved)}, expected ${JSON.stringify(typed)} ${WHEN}`);
    // Renamed.
    await filesToList(tab, shell);
    await tab.locator(FILES.list).focus();
    await filesAction(tab, shell, 'rename');
    if (!(await appears(tab, FILES.nameField))) return add('not-available', name, `Rename showed no name field ${WHEN}`);
    await tab.locator(FILES.nameField).fill(renamed);
    await tab.locator(FILES.nameField).press('Enter');
    await settle(tab);
    if (!(await appears(tab, FILES.row(moved))) || (await keptText(tab, moved)) !== typed || (await keptText(tab, made)) !== null) return add('not-renamed', name, `it is not listed and kept as ${renamed} only ${WHEN}`);
    // Deleted.
    await filesAction(tab, shell, 'delete');
    if (!(await appears(tab, FILES.dialog))) return add('not-available', renamed, `Delete did not ask ${WHEN}`);
    await tab.locator(FILES.dialog).getByRole('button', { name: filesText.delete, exact: true }).click();
    await settle(tab);
    if ((await tab.locator(FILES.row(moved)).count()) !== 0 || (await keptText(tab, moved)) !== null) add('not-deleted', renamed, `it is still listed or kept ${WHEN}`);
    // A CV file, last, as it leaves Files: the CV app at its section.
    await openFilesEntry(tab, shell, `${FILES_HOME}/skills`);
    const atSection = await tab
      .waitForFunction((root) => document.activeElement?.id === 'section-skills' && document.activeElement.closest(root) !== null, CV_APP_ROOT[shell], { timeout: FILES_WAIT_MS })
      .then(() => true)
      .catch(() => false);
    if (!atSection) add('not-available', '~/skills', `the CV file did not open the CV app at its section ${WHEN}`);
  };
  try {
    await run();
  } catch (error) {
    add('not-available', 'files', `${error instanceof Error ? error.message.split('\n')[0] : String(error)} ${WHEN}`);
  } finally {
    await tab.close();
  }
  return { page, variant, problems };
}

// ---- Settings (SETTINGS-074) ----------------------------------------------------

// The presets in the order the run chooses them, ending on the default.
const PRESET_ORDER = ['ocean', 'ember', 'forest', 'violet', 'graphite'] as const;

// The root's five settings, as its attributes give them.
const rootSettings = (page: Page) =>
  page.evaluate(() => {
    const { palette, wallpaper, motion, transparency, text } = document.documentElement.dataset;
    return JSON.stringify({ palette, wallpaper, motion, transparency, text });
  });

// The root offline in `shell`, Settings' steps under one variant. A step
// that fails ends the run when what follows needs it.
export async function settingsOffline(context: BrowserContext, url: string, shell: Shell, page: string): Promise<OfflineResult> {
  const variant = stateVariant(shell, 'settings', SHELL_SIZES[shell].width);
  const problems: Problem[] = [];
  const add = (type: string, subject: string, detail: string): void => void problems.push({ part: 'offline', page, variant, type, subject, detail });
  const tab = await firstVisitTab(context);
  const press = (selector: string) => (shell === 'desktop' ? tab.click(selector) : tab.tap(selector));
  const run = async (): Promise<void> => {
    await tab.setViewportSize(SHELL_SIZES[shell]);
    try {
      await tab.goto(`${url}/`, { waitUntil: 'load' });
      await waitForShell(tab, SHELL_START_MS);
      await openSettings(tab, shell);
    } catch {
      return add('not-available', 'settings', `Settings did not open ${WHEN}`);
    }
    // Its bundle and the moving wallpaper's, in the worker's cache.
    const stored = await tab.evaluate(async () => {
      const paths = (await Promise.all((await caches.keys()).map(async (name) => (await (await caches.open(name)).keys()).map((request) => new URL(request.url).pathname)))).flat();
      return ['settings', 'wallpaper'].filter((bundle) => !paths.some((path) => path.startsWith(`/assets/${bundle}-`) && path.endsWith('.js')));
    });
    for (const bundle of stored) add('not-stored', `${bundle}-`, `the ${bundle} bundle is not in the worker's cache ${WHEN}`);
    // Each preset.
    await showSettingsSection(tab, shell, 'appearance');
    for (const palette of PRESET_ORDER) {
      await press(SETTINGS.preset(palette));
      await settle(tab);
      const shown = await tab.evaluate(() => document.documentElement.dataset['palette']);
      if (shown !== palette) add('not-applied', palette, `choosing it left the preset ${JSON.stringify(shown)} ${WHEN}`);
    }
    // Every choice: Always reduce, Solid and Largest, the last of each.
    await showSettingsSection(tab, shell, 'accessibility');
    const groups = await tab.locator(SETTINGS.choices).count();
    for (let group = 0; group < groups; group += 1) await (shell === 'desktop' ? tab.locator(SETTINGS.choices).nth(group).locator('[role="radio"]').last().click() : tab.locator(SETTINGS.choices).nth(group).locator('[role="radio"]').last().tap());
    await settle(tab);
    const chosen = JSON.stringify({ palette: 'graphite', wallpaper: 'moving', motion: 'reduce', transparency: 'solid', text: 'largest' });
    if ((await rootSettings(tab)) !== chosen) add('not-applied', 'accessibility', `the root has ${await rootSettings(tab)} after every choice, expected ${chosen} ${WHEN}`);
    const kept = await tab.evaluate(() => localStorage.getItem('cv-settings'));
    if (kept === null || !['"motion":"reduce"', '"transparency":"solid"', '"text":"largest"'].every((part) => kept.includes(part))) add('not-saved', 'cv-settings', `the page keeps ${JSON.stringify(kept)} after every choice ${WHEN}`);
    // Reset settings.
    await showSettingsSection(tab, shell, 'data');
    await press(SETTINGS.resetSettings);
    if (!(await appears(tab, SETTINGS.dialog))) return add('not-available', 'Reset settings', `it did not ask ${WHEN}`);
    await press(`${SETTINGS.dialog} button[data-tone="danger"]`);
    await settle(tab);
    const defaults = JSON.stringify({ palette: 'graphite', wallpaper: 'moving', motion: 'system', transparency: 'system', text: 'default' });
    if ((await rootSettings(tab)) !== defaults || (await tab.evaluate(() => localStorage.getItem('cv-settings'))) !== null) add('not-reset', 'Reset settings', `the root has ${await rootSettings(tab)} and the settings are ${(await tab.evaluate(() => localStorage.getItem('cv-settings'))) === null ? 'not ' : ''}kept after it ${WHEN}`);
    // Reset my files, with one of the visitor's files kept.
    const made = `${FILES_HOME}/settings-${shell}.txt`;
    await tab.evaluate((key) => localStorage.setItem(key, JSON.stringify({ format: 1, kind: 'file', time: Date.UTC(2026, 11, 15), text: 'kept' })), filesKey(made));
    await press(SETTINGS.resetFiles);
    if (!(await appears(tab, SETTINGS.dialog))) return add('not-available', 'Reset my files', `it did not ask ${WHEN}`);
    await press(`${SETTINGS.dialog} button[data-tone="danger"]`);
    await settle(tab);
    const left = await tab.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('cv-files:')));
    if (left.length > 0) add('not-reset', 'Reset my files', `${left.length} of the visitor's files are still kept after it ${WHEN}`);
  };
  try {
    await run();
  } catch (error) {
    add('not-available', 'settings', `${error instanceof Error ? error.message.split('\n')[0] : String(error)} ${WHEN}`);
  } finally {
    await tab.close();
  }
  return { page, variant, problems };
}

// One visit to `first` online, in a fresh context, then the root offline in
// both shells, its CV app, its Terminal, its spec views, Files and Settings.
async function rootAfterVisit(browser: Browser, input: OfflineInput, first: string, state: string, online: Record<Shell, TerminalRows>, onlineSpecs: Record<Shell, InspectorRows>): Promise<{ shells: OfflineResult[]; terminal: OfflineResult[]; inspector: OfflineResult[]; files: OfflineResult[]; settings: OfflineResult[] }> {
  const terminal: OfflineResult[] = [];
  const inspector: OfflineResult[] = [];
  const files: OfflineResult[] = [];
  const settings: OfflineResult[] = [];
  const results = (['mobile', 'desktop'] as const).map((shell) => ({ shell, result: { page: input.rootPath, variant: stateVariant(shell, state, SHELL_SIZES[shell].width), problems: [] as Problem[] } }));
  const server = await startServer({ siteDir: input.siteDir, manifest: input.manifest });
  let serverOpen = true;
  const context = await browser.newContext({ viewport: SHELL_SIZES.mobile, hasTouch: true });
  try {
    const page = await context.newPage();
    await page.goto(`${server.url}${first}`, { waitUntil: 'load' });
    const controlled = await waitForWorker(page);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.clearBrowserCache');
    await cdp.detach();
    await server.close();
    serverOpen = false;
    await context.setOffline(true);
    for (const { shell, result } of results) {
      const add: Add = (type, subject, detail) => result.problems.push({ part: 'offline', page: result.page, variant: result.variant, type, subject, detail });
      if (!controlled) {
        add('no-service-worker', first, 'no service worker took control after the first visit');
        continue;
      }
      await shellOffline(context, server.url, shell, input.fields, input.families, add);
    }
    for (const shell of SHELLS) terminal.push(...(controlled ? await terminalOffline(context, server.url, shell, 'terminal', online[shell], input.rootPath) : noWorker(shell, 'terminal', input.rootPath, first)));
    for (const shell of SHELLS) inspector.push(...(controlled ? await inspectorOffline(context, server.url, shell, '', onlineSpecs[shell], input.rootPath) : noWorkerInspector(shell, '', input.rootPath, first)));
    for (const shell of SHELLS) {
      const variant = stateVariant(shell, 'files', SHELL_SIZES[shell].width);
      files.push(controlled ? await filesOffline(context, server.url, shell, input.siteDir, input.rootPath) : { page: input.rootPath, variant, problems: [{ part: 'offline', page: input.rootPath, variant, type: 'no-service-worker', subject: first, detail: 'no service worker took control after the first visit' }] });
    }
    for (const shell of SHELLS) {
      const variant = stateVariant(shell, 'settings', SHELL_SIZES[shell].width);
      settings.push(controlled ? await settingsOffline(context, server.url, shell, input.rootPath) : { page: input.rootPath, variant, problems: [{ part: 'offline', page: input.rootPath, variant, type: 'no-service-worker', subject: first, detail: 'no service worker took control after the first visit' }] });
    }
  } finally {
    await context.close();
    if (serverOpen) await server.close();
  }
  return { shells: results.map(({ result }) => result), terminal, inspector, files, settings };
}

// The Terminal's results when no worker took control: one line per shell.
function noWorker(shell: Shell, state: 'terminal' | 'terminal-after-cv', page: string, first: string): OfflineResult[] {
  return TERMINAL_COMMANDS.map((name, index) => {
    const variant = stateVariant(shell, `${state}/${name}`, SHELL_SIZES[shell].width);
    return { page, variant, problems: index === 0 ? [{ part: 'offline', page, variant, type: 'no-service-worker', subject: first, detail: 'no service worker took control after the first visit' }] : [] };
  });
}

const mainText = (page: Page) => page.evaluate(() => (document.querySelector('main')?.textContent ?? '').replace(/\s+/g, ' ').trim());

// How long the download may take to start from the stored copy.
const DOWNLOAD_WAIT_MS = 10_000;

// The download link on the CV page offline (PDF-041): with the server
// stopped, activating it must save the built PDF under its suggested name.
// A page without the link (the CV page's fixture sites) has nothing to download.
async function pdfDownloadProblems(page: Page, input: OfflineInput, add: Add): Promise<void> {
  const link = page.locator(`a[href="${CV_PDF.path}"]`);
  if ((await link.count()) === 0) return;
  const subject = `a[href="${CV_PDF.path}"]`;
  const started = page.waitForEvent('download', { timeout: DOWNLOAD_WAIT_MS }).catch(() => null);
  await link.first().click();
  const download = await started;
  const file = download === null || (await download.failure()) !== null ? null : await download.path();
  if (download === null || file === null) {
    add('offline-pdf', subject, `no download ${WHEN}`);
    return;
  }
  const saved = fs.readFileSync(file);
  if (!saved.equals(fs.readFileSync(path.join(input.siteDir, CV_PDF.file)))) add('offline-pdf', subject, `downloaded ${saved.length} bytes that differ from the built ${CV_PDF.file}`);
  if (download.suggestedFilename() !== input.pdfName) add('offline-pdf', subject, `suggested name ${JSON.stringify(download.suggestedFilename())}, expected ${JSON.stringify(input.pdfName)}`);
}

export async function offlineProblems(browser: Browser, input: OfflineInput): Promise<OfflineResult[]> {
  const { cvPath, rootPath, notFoundPath, fields, families, shellRoot = false } = input;
  const online = shellRoot ? await onlineTerminalRows(browser, input) : null;
  const onlineSpecs = shellRoot ? await onlineInspectorRows(browser, input) : null;
  const terminalAfterCv: OfflineResult[] = [];
  const inspectorAfterCv: OfflineResult[] = [];
  // The root is a target of the visit to the CV page only when it
  // redirects; the shell's page is opened in both shells instead.
  const targets = shellRoot ? [cvPath, notFoundPath] : [cvPath, rootPath, notFoundPath];
  const results = new Map<string, Problem[]>(targets.map((path) => [path, []]));
  const afterCv = (['mobile', 'desktop'] as const).map((shell) => ({ shell, result: { page: rootPath, variant: stateVariant(shell, 'cv-app-after-cv', SHELL_SIZES[shell].width), problems: [] as Problem[] } }));
  const problem = (page: string, type: string, subject: string, detail: string) =>
    results.get(page)!.push({ part: 'offline', page, variant: OFFLINE_VARIANT, type, subject, detail });

  const server = await startServer({ siteDir: input.siteDir, manifest: input.manifest });
  let serverOpen = true;
  const context = await browser.newContext({ viewport: { width: 375, height: 900 }, hasTouch: shellRoot });
  try {
    // Online: the first visit, then the not-found page's text to compare
    // against.
    const first = await context.newPage();
    await first.goto(`${server.url}${cvPath}`, { waitUntil: 'load' });
    const controlled = await waitForWorker(first);
    if (!controlled) problem(cvPath, 'no-service-worker', cvPath, 'no service worker took control after the first visit');
    const notFoundOnline = await context.newPage();
    await notFoundOnline.goto(`${server.url}${notFoundPath}`, { waitUntil: 'load' });
    const expectedNotFound = await mainText(notFoundOnline);

    // Offline: only the worker's stored copy can answer.
    const cdp = await context.newCDPSession(first);
    await cdp.send('Network.clearBrowserCache');
    await cdp.detach();
    await server.close();
    serverOpen = false;
    await context.setOffline(true);

    for (const target of targets) {
      const page = await context.newPage();
      try {
        await page.goto(`${server.url}${target}`, { waitUntil: 'load' });
      } catch {
        if (target === rootPath) problem(target, 'no-redirect', target, `did not lead to ${cvPath} ${WHEN} (got a browser error page)`);
        else problem(target, 'not-available', target, `did not open ${WHEN} (got a browser error page)`);
        continue;
      }
      const reached = new URL(page.url()).pathname;
      if (target === rootPath && reached !== cvPath) {
        problem(target, 'no-redirect', target, `did not lead to ${cvPath} ${WHEN} (ended at ${reached})`);
        continue;
      }
      // Content.
      if (target === notFoundPath) {
        if ((await mainText(page)) !== expectedNotFound) problem(target, 'missing-content', 'main', `the not-found page's text is not shown ${WHEN}`);
      } else {
        for (const { type, subject, detail } of fieldProblems(await mainSequence(page), fields, WHEN)) problem(target, type, subject, detail);
      }
      // Styles.
      const unstyled = await unstyledDetail(page);
      if (unstyled !== null) problem(target, 'unstyled', 'body', `${unstyled} ${WHEN}`);
      // Fonts: each family that didn't load, named once per page.
      await fontProblems(page, families, (type, subject, detail) => problem(target, type, subject, detail));
      // The PDF, last: the download may leave the page.
      if (target === cvPath) await pdfDownloadProblems(page, input, (type, subject, detail) => problem(target, type, subject, detail));
    }
    if (shellRoot) {
      for (const { shell, result } of afterCv) {
        const add: Add = (type, subject, detail) => result.problems.push({ part: 'offline', page: result.page, variant: result.variant, type, subject, detail });
        if (controlled) await shellOffline(context, server.url, shell, fields, families, add);
        else add('no-service-worker', cvPath, 'no service worker took control after the first visit');
      }
      for (const shell of SHELLS) terminalAfterCv.push(...(controlled ? await terminalOffline(context, server.url, shell, 'terminal-after-cv', online![shell], rootPath) : noWorker(shell, 'terminal-after-cv', rootPath, cvPath)));
      for (const shell of SHELLS) inspectorAfterCv.push(...(controlled ? await inspectorOffline(context, server.url, shell, '-after-cv', onlineSpecs![shell], rootPath) : noWorkerInspector(shell, '-after-cv', rootPath, cvPath)));
    }
  } finally {
    await context.close();
    if (serverOpen) await server.close();
  }
  const pages = [...results].map(([page, problems]) => ({ page, variant: OFFLINE_VARIANT, problems }));
  if (!shellRoot) return pages;
  // In the CV page's order: the CV page, the root, the unknown path.
  const { shells, terminal, inspector, files, settings } = await rootAfterVisit(browser, input, rootPath, 'cv-app', online!, onlineSpecs!);
  const root = [...shells, ...afterCv.map(({ result }) => result), ...terminal, ...terminalAfterCv, ...inspector, ...inspectorAfterCv, ...files, ...settings];
  return [pages[0]!, ...root, ...pages.slice(1)];
}
