// The state driver (os-shell research R17, os-shell data-model.md Site check results): the
// shell states the check measures the site root in, and how a fresh page
// reaches each one. It acts as a visitor does, by clicks, taps and keys once
// the shell has hydrated, never through a hook in the site. Elements are
// found by their structure, not their names, so a check of the names (such
// as axe's `button-name`) still gets to measure every state.
import { createHash } from 'node:crypto';
import { deflateRawSync } from 'node:zlib';
import type { BrowserContextOptions, Locator, Page } from 'playwright';
import { siteText } from '../../../packages/web/src/site-text.ts';

export type Shell = 'desktop' | 'mobile';

// The Terminal's states (terminal contracts/cli.md States) follow the shell's.
export const TERMINAL_DESKTOP_STATES = [
  'terminal-open',
  'terminal-help',
  'terminal-vim',
  'terminal-vim-search',
  'terminal-vim-help',
  'terminal-unknown',
  'terminal-ls',
  'terminal-cat',
  'terminal-clear',
  'terminal-long-command',
  'terminal-minimized',
  'terminal-maximized',
  'terminal-two-windows',
  'terminal-specs',
  'terminal-menu',
  // The cursor's and the shell's (terminal contracts/cli.md States).
  'terminal-unfocused',
  'terminal-help-standard',
  'terminal-loading',
  'terminal-load-failed',
  'terminal-stopped',
  'terminal-selected-all',
  // Tab's and vim's (terminal contracts/cli.md States).
  'terminal-tab-list',
  'terminal-vim-insert',
  'terminal-vim-readonly',
  // terminal-node's: a program running, past its still-running line.
  'terminal-program-running',
] as const;

export const TERMINAL_MOBILE_STATES = [
  'pocket',
  'pocket-landscape',
  'pocket-keyboard',
  'pocket-vim',
  'pocket-help',
  'pocket-unknown',
  'pocket-ls',
  'pocket-cat',
  'pocket-clear',
  'pocket-long-command',
  'pocket-vim-search',
  'pocket-vim-help',
  'pocket-stopped',
  'pocket-tab-key',
  'pocket-vim-insert',
  // terminal-node's: a program running, with the Stop key.
  'pocket-program-running',
] as const;

// The inspector's states (inspector contracts/cli.md States) follow the
// Terminal's. the Terminal's desktop `terminal-specs` is the `specs` command's
// output, so the Terminal's spec view is `terminal-app-specs`.
export const INSPECTOR_DESKTOP_STATES = ['cv-specs', 'cv-specs-whats-this', 'terminal-app-specs', 'terminal-app-specs-beside-cv', 'about-specs', 'cv-specs-narrow'] as const;

export const INSPECTOR_MOBILE_STATES = ['cv-specs', 'cv-specs-whats-this', 'terminal-app-specs', 'about-specs', 'cv-specs-320', 'cv-specs-landscape'] as const;

const INSPECTOR_STATES = new Set<string>([...INSPECTOR_DESKTOP_STATES, ...INSPECTOR_MOBILE_STATES]);

// The Playground's states (playground contracts/cli.md States) follow the
// inspector's. The list of keys joins them with its popup.
export const PLAYGROUND_DESKTOP_STATES = [
  'playground-downloading',
  'playground-offline',
  'playground-ready',
  'playground-errors',
  'playground-hover',
  'playground-suggestions',
  'playground-peek',
  'playground-rename',
  'playground-quick-fixes',
  'playground-palette',
  'playground-menu',
  'playground-options',
  'playground-examples',
  'playground-running',
  'playground-stuck',
  'playground-shared',
  'playground-too-long',
  'playground-broken-link',
  'playground-shared-opened',
  'playground-reset',
  'playground-keys',
  'playground-specs',
  'playground-narrow',
] as const;

export const PLAYGROUND_MOBILE_STATES = ['playground-best-on-desktop', 'playground-shared-link', 'playground-best-on-desktop-320', 'playground-best-on-desktop-landscape'] as const;

const PLAYGROUND_STATES = new Set<string>([...PLAYGROUND_DESKTOP_STATES, ...PLAYGROUND_MOBILE_STATES]);

// Files' states (FILES-071, files research R17): its home folder, a
// folder, a spec in the preview, a new file in the editor with unsaved text,
// the name field, and each dialog; on a phone, the Actions menu too.
export const FILES_DESKTOP_STATES = ['files-home', 'files-folder', 'files-preview', 'files-editor', 'files-naming', 'files-delete', 'files-reset', 'files-unsaved', 'files-save-as'] as const;

export const FILES_MOBILE_STATES = ['files-home', 'files-folder', 'files-preview', 'files-editor', 'files-naming', 'files-actions', 'files-delete', 'files-reset', 'files-unsaved', 'files-save-as'] as const;

const FILES_STATES = new Set<string>([...FILES_DESKTOP_STATES, ...FILES_MOBILE_STATES]);

// Settings' states (SETTINGS-073): each section, the
// picker with a preset other than the default chosen, and each reset's
// dialog; on a phone, the list of sections too.
export const SETTINGS_DESKTOP_STATES = ['settings-appearance', 'settings-preset', 'settings-accessibility', 'settings-data', 'settings-about', 'settings-reset-files', 'settings-reset-settings'] as const;

export const SETTINGS_MOBILE_STATES = ['settings-list', ...SETTINGS_DESKTOP_STATES] as const;

const SETTINGS_STATES = new Set<string>([...SETTINGS_DESKTOP_STATES, ...SETTINGS_MOBILE_STATES]);

export const DESKTOP_STATES = ['first-load', 'no-window', 'about', 'two-windows', 'site-menu', 'window-menu', 'minimized', 'maximized', 'keyboard-move', 'keyboard-resize', ...TERMINAL_DESKTOP_STATES, ...INSPECTOR_DESKTOP_STATES, ...PLAYGROUND_DESKTOP_STATES, ...FILES_DESKTOP_STATES, ...SETTINGS_DESKTOP_STATES] as const;

export const MOBILE_STATES = ['home', 'home-landscape', 'cv-app', 'about', ...TERMINAL_MOBILE_STATES, ...INSPECTOR_MOBILE_STATES, ...PLAYGROUND_MOBILE_STATES, ...FILES_MOBILE_STATES, ...SETTINGS_MOBILE_STATES] as const;

export type DesktopState = (typeof DESKTOP_STATES)[number];

export type MobileState = (typeof MOBILE_STATES)[number];

export type ShellState = { shell: 'desktop'; state: DesktopState; width: number; height: number } | { shell: 'mobile'; state: MobileState; width: number; height: number };

// The sizes each shell is measured at: the desktop at 1440 × 900, the phone
// at 375 × 812, and on its side at 812 × 375 for `home-landscape`,
// `pocket-landscape` and `cv-specs-landscape`; `cv-specs-320` at 320 × 568.
export const SHELL_SIZES = Object.freeze({ desktop: { width: 1440, height: 900 }, mobile: { width: 375, height: 812 } });

const MOBILE_SIZES: Record<string, { width: number; height: number }> = {
  'home-landscape': { width: 812, height: 375 },
  'pocket-landscape': { width: 812, height: 375 },
  'cv-specs-landscape': { width: 812, height: 375 },
  'cv-specs-320': { width: 320, height: 568 },
  'playground-best-on-desktop-320': { width: 320, height: 568 },
  'playground-best-on-desktop-landscape': { width: 812, height: 375 },
};

export const SHELL_STATES: readonly ShellState[] = Object.freeze([
  ...DESKTOP_STATES.map((state): ShellState => ({ shell: 'desktop', state, ...SHELL_SIZES.desktop })),
  ...MOBILE_STATES.map((state): ShellState => ({ shell: 'mobile', state, ...(MOBILE_SIZES[state] ?? SHELL_SIZES.mobile) })),
]);

// The Terminal's states alone, in the same order.
export const TERMINAL_STATES: readonly ShellState[] = Object.freeze(SHELL_STATES.filter(({ state }) => !INSPECTOR_STATES.has(state) && (state.startsWith('terminal-') || state.startsWith('pocket'))));

// The Playground's states alone, in the same order.
export const PLAYGROUND_SHELL_STATES: readonly ShellState[] = Object.freeze(SHELL_STATES.filter(({ state }) => PLAYGROUND_STATES.has(state)));

// Files' states alone, in the same order.
export const FILES_SHELL_STATES: readonly ShellState[] = Object.freeze(SHELL_STATES.filter(({ state }) => FILES_STATES.has(state)));

// Settings' states alone, in the same order.
export const SETTINGS_SHELL_STATES: readonly ShellState[] = Object.freeze(SHELL_STATES.filter(({ state }) => SETTINGS_STATES.has(state)));

// The inspector's states alone, in the same order.
export const INSPECTOR_SHELL_STATES: readonly ShellState[] = Object.freeze(SHELL_STATES.filter(({ state }) => INSPECTOR_STATES.has(state)));

// A variant on the root (os-shell contracts/cli.md Variants on the root): the shell,
// the state or the sequence's name, and the width.
export function stateVariant(shell: Shell, state: string, width: number): string {
  return `${shell}/${state}/${width}px`;
}

// The shell's elements the driver and the parts use (os-shell contracts/shell.md).
export const SHELL = Object.freeze({
  ready: '#os[data-ready]',
  cvWindow: '#os .window[data-view="cv"]',
  aboutWindow: '#os .window[data-view="about"]',
  cvTitle: '#os .window[data-view="cv"] .window-title',
  aboutTitle: '#os .window[data-view="about"] .window-title',
  cvDockItem: '#os .dock-item[data-app="cv"]',
  siteMenuTitle: '#menu-title-site',
  windowMenuTitle: '#menu-title-window',
  siteMenu: '#menu-site',
  windowMenu: '#menu-window',
  // The site menu's first command, About this site; its others are links.
  aboutItem: '#menu-site button.menu-item',
  pad: '#os .pad',
  padFirst: '#os .pad button.pad-up',
  cvIcon: '#os .app-icon[data-view="cv"]',
  aboutButton: '#os .home button.about',
  homeButton: '#os .home-button',
  cvFullScreen: '#os .full-screen[data-view="cv"]',
  aboutFullScreen: '#os .full-screen[data-view="about"]',
  // The Terminal (terminal contracts/terminal.md, terminal contracts/shell.md).
  terminalWindow: '#os .window[data-view="terminal"]',
  terminalTitle: '#os .window[data-view="terminal"] .window-title',
  terminalDockItem: '#os .dock-item[data-app="terminal"]',
  terminalIcon: '#os .home .app-icon[data-view="terminal"]',
  terminalFullScreen: '#os .full-screen[data-view="terminal"]',
  appMenuTitle: '#menu-title-app',
  appMenu: '#menu-app',
});

// The Terminal's elements, inside its window or full-screen view.
export const TERMINAL = Object.freeze({
  commandLine: '#os .terminal input.command-line',
  run: '#os .terminal section.run',
  busyRun: '#os .terminal section.run[aria-busy="true"]',
  shellSettled: '#os .terminal:is([data-shell-state="ready"], [data-shell-state="running"], [data-shell-state="failed"])',
  output: '.run-output',
  vim: '#os .terminal section.vim',
  vimText: '#os .terminal section.vim .vim-text',
  vimLine: '#os .terminal section.vim .vim-line',
  vimEntry: '#os .terminal section.vim input.vim-entry',
  vimFold: '#os .terminal section.vim button.vim-fold',
  vimHelp: '#os .terminal section.vim .vim-help',
  vimChip: '#os .terminal section.vim .vim-chips button.command-chip',
  pocket: '#os .pocket',
  pocketKey: '#os .pocket-keys button.pocket-key',
  pocketStrip: '#os .pocket-strip',
  completionList: '#os .terminal div.completion-list',
  vimInsert: '#os .terminal textarea.vim-insert',
  vimMessage: '#os .terminal .vim-message-text',
  // The shell's: the screen, the cursor, the shell worker's states, a
  // stopped line and help's standard group (TERM-008, TERM-069, TERM-070).
  screen: '#os .terminal .terminal-screen',
  cursorMirror: '#os .terminal span.cursor-mirror',
  cursorBlock: '#os .terminal span.cursor-mirror .cursor-block',
  shellLoading: '#os .terminal p.shell-loading',
  shellFailed: '#os .terminal p.shell-failed',
  stopped: 'p.run-stopped',
  standard: 'ul.out-standard',
  // terminal-node's: the still-running line, and the frames that hold programs.
  stillRunning: '#os .terminal [data-req="NODE-027"]',
  programFrame: '#terminal-runners iframe',
});

// The shell worker's script, as the check's server serves it (TERM-070).
export const SHELL_WORKER = '**/assets/shell-*.js';

// A line that never ends, which the shell stops (TERM-069).
export const ENDLESS_LINE = 'while true; do :; done';

// A program that never ends, which only a stop ends (NODE-024).
export const ENDLESS_PROGRAM = 'node -e "while (true) {}"';

// How long a program's still-running line may take: its 5 s, and the program's start.
const STILL_RUNNING_MS = 15_000;

// Types a line and doesn't wait for it to end: for a program that keeps running.
export async function startLine(page: Page, line: string): Promise<void> {
  const input = page.locator(TERMINAL.commandLine);
  await input.focus();
  await input.fill('');
  await page.keyboard.type(line);
  await page.keyboard.press('Enter');
}

// The inspector's elements (inspector contracts/inspector.md): a view's "Show
// specs", in its window or full-screen view, and its spec view.
export type InspectorView = 'cv' | 'terminal' | 'about';

export const INSPECTOR = Object.freeze({
  frame: (view: InspectorView, shell: Shell) => (shell === 'desktop' ? `#os .window[data-view="${view}"]` : `#os .full-screen[data-view="${view}"]`),
  scroller: (view: InspectorView, shell: Shell) => (shell === 'desktop' ? `#os .window[data-view="${view}"] .window-content` : `#os .full-screen[data-view="${view}"] .view-content`),
  showSpecs: (view: InspectorView, shell: Shell) => `${INSPECTOR.frame(view, shell)} button.show-specs`,
  specView: (view: InspectorView) => `#os section.spec-view[data-view="${view}"]`,
  groups: (view: InspectorView) => `#os section.spec-view[data-view="${view}"] section.spec-group`,
  back: (view: InspectorView) => `#os section.spec-view[data-view="${view}"] button.spec-back`,
  whatsThis: (view: InspectorView) => `#os section.spec-view[data-view="${view}"] button.whats-this`,
});

// Where the CV app's document is in each shell, for the field sequence.
export const CV_APP_ROOT = Object.freeze({ desktop: `${SHELL.cvWindow} .cv`, mobile: `${SHELL.cvFullScreen} .cv` });

export const control = (view: 'cv' | 'about' | 'terminal', name: 'close' | 'minimize' | 'maximize') => `#os .window[data-view="${view}"] .control-${name}`;

// How long an element the driver waits for may take to appear.
const WAIT_MS = 5_000;
// How long the shell may take to load or run a line.
const SHELL_LOAD_MS = 10_000;

// A context's options for a shell at a size: a phone has touch.
export function shellContext({ shell, width, height }: { shell: Shell; width: number; height: number }): BrowserContextOptions {
  return { viewport: { width, height }, ...(shell === 'mobile' ? { hasTouch: true } : {}) };
}

// Waits until hydration has finished and the fonts have loaded.
export async function waitForShell(page: Page, timeout = 15_000): Promise<void> {
  await page.waitForSelector(SHELL.ready, { state: 'attached', timeout });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

// Waits for the shell's animations to end (os-shell research R13): every finite
// animation running, then two frames for what a finished closing animation
// changes.
export async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    for (let round = 0; round < 5; round += 1) {
      const running = document.getAnimations().filter((animation) => animation.playState === 'running' && animation.effect?.getComputedTiming().endTime !== Infinity);
      if (running.length === 0 && round > 0) return;
      await Promise.all(running.map((animation) => animation.finished.catch(() => undefined)));
      await frame();
      await frame();
    }
  });
}

export const shown = (page: Page, selector: string) => page.locator(selector).first().waitFor({ state: 'visible', timeout: WAIT_MS });

const gone = (page: Page, selector: string) => page.locator(selector).first().waitFor({ state: 'hidden', timeout: WAIT_MS });

export async function openAbout(page: Page): Promise<void> {
  await page.click(SHELL.siteMenuTitle);
  await shown(page, SHELL.aboutItem);
  await page.click(SHELL.aboutItem);
  await shown(page, SHELL.aboutWindow);
  await settle(page);
}

// The CV window's title bar clicked, so the window has focus and the
// shortcuts act on it.
async function focusCv(page: Page): Promise<void> {
  await page.click(`${SHELL.cvWindow} .title-bar`);
}

// Opens the CV app: on the desktop it's the window open on first load; on
// the phone, one tap on its icon.
export async function openCvApp(page: Page, shell: Shell): Promise<void> {
  if (shell === 'mobile') {
    await page.tap(SHELL.cvIcon);
    await shown(page, SHELL.cvFullScreen);
  }
  await shown(page, CV_APP_ROOT[shell]);
  await settle(page);
}

// ---- The Terminal (terminal contracts/cli.md States) ---------------------------

// Opens the Terminal as a visitor does: from the dock, or by a tap on its
// home screen icon, until its command line shows.
export async function openTerminal(page: Page, shell: Shell): Promise<void> {
  if (shell === 'desktop') await page.click(SHELL.terminalDockItem);
  else await page.tap(SHELL.terminalIcon);
  await shown(page, TERMINAL.commandLine);
  // The shell loads in a worker on first open (TERM-070): until it is
  // ready, or has failed, lines wait.
  await page.waitForSelector(TERMINAL.shellSettled, { timeout: SHELL_LOAD_MS });
  await settle(page);
}

// Opens the Terminal without waiting for its shell: for the states where
// the worker's file is held back or refused.
async function openTerminalOnly(page: Page, shell: Shell): Promise<void> {
  if (shell === 'desktop') await page.click(SHELL.terminalDockItem);
  else await page.tap(SHELL.terminalIcon);
  await shown(page, TERMINAL.commandLine);
}

// Select all with the key the page's platform uses: Cmd+A on macOS, Ctrl+A
// elsewhere (TERM-075, terminal research R37).
export async function selectAll(page: Page): Promise<void> {
  const mac = await page.evaluate(() => /^mac/i.test((navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform));
  await page.keyboard.press(mac ? 'Meta+A' : 'Control+A');
}

// Until no line waits for the shell or runs (TERM-070), or the Terminal
// has closed.
const linesRun = (page: Page) => page.waitForFunction((busy) => document.querySelector(busy) === null, TERMINAL.busyRun, { timeout: SHELL_LOAD_MS });

const runs = (page: Page) => page.locator(TERMINAL.run).count();

// Types a line into the command line and presses Enter.
export async function typeLine(page: Page, line: string): Promise<void> {
  const input = page.locator(TERMINAL.commandLine);
  if (!(await input.evaluate((element) => element === document.activeElement))) await input.focus();
  await input.fill('');
  await page.keyboard.type(line);
  await page.keyboard.press('Enter');
  await linesRun(page);
}

// Waits for the run a line, a key or a control adds, and gives it back.
export async function newRun(page: Page, act: () => Promise<void>): Promise<Locator> {
  const before = await runs(page);
  await act();
  await page.waitForFunction(([selector, count]) => document.querySelectorAll(selector as string).length > (count as number), [TERMINAL.run, before] as const, { timeout: WAIT_MS });
  await linesRun(page);
  return page.locator(TERMINAL.run).last();
}

// Types a line and gives back the run it adds.
export const runCommand = (page: Page, line: string) => newRun(page, () => typeLine(page, line));

// Runs `cv` and waits for the vim view.
export async function openVim(page: Page): Promise<void> {
  await typeLine(page, 'cv');
  await shown(page, TERMINAL.vimText);
  await settle(page);
}

// Presses keys in the vim view.
export async function vimKeys(page: Page, keys: readonly string[]): Promise<void> {
  await page.locator(TERMINAL.vimText).focus();
  for (const key of keys) await page.keyboard.press(key);
}

// `/` or `:` in the vim view, then the text and Enter: the key opens the
// entry, which takes the text.
export async function vimEntry(page: Page, kind: '/' | ':', text: string): Promise<void> {
  await vimKeys(page, [kind]);
  await shown(page, TERMINAL.vimEntry);
  await page.keyboard.type(text);
  await page.keyboard.press('Enter');
}

// The vim line the cursor is on, and the line of the work section's fold.
const vimLines = (page: Page) =>
  page.evaluate((selector) => {
    const lines = [...document.querySelectorAll(selector)];
    const number = (line: Element | undefined) => (line === undefined ? null : Number(line.getAttribute('data-line')));
    return {
      cursor: number(lines.find((line) => line.querySelector('.vim-cursor') !== null)),
      work: number(lines.find((line) => /^\s*(?:\+-- \d+ \S+: )?"work": [[{]/.test(line.querySelector('.vim-code')?.textContent ?? ''))),
    };
  }, TERMINAL.vimLine);

// Moves the cursor with `j` to the work section's fold, then `za`.
async function openWorkFold(page: Page): Promise<void> {
  for (let presses = 0; presses < 100; presses += 1) {
    const { cursor, work } = await vimLines(page);
    if (work === null) throw new Error('the vim view shows no work section');
    if (cursor === work) break;
    await vimKeys(page, ['j']);
  }
  await vimKeys(page, ['z', 'a']);
}

// The first word of four letters or more in the CV's first work summary,
// as the vim view shows it once the work fold is open.
async function searchWord(page: Page): Promise<string> {
  const word = await page.evaluate((selector) => {
    for (const line of document.querySelectorAll(selector)) {
      const value = /^\s*"summary": "(.*)",?$/.exec(line.querySelector('.vim-code')?.textContent ?? '');
      if (value !== null) return /\p{L}{4,}/u.exec(value[1]!)?.[0] ?? null;
    }
    return null;
  }, TERMINAL.vimLine);
  if (word === null) throw new Error("the vim view shows no word in the first work summary");
  return word;
}

export const escaped = (text: string) => text.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');

// A pocket key, by the text it shows.
const pocketKey = (page: Page, key: string) => page.locator(TERMINAL.pocketKey).filter({ hasText: new RegExp(`^${escaped(key)}$`) });

export async function tapPocketKey(page: Page, key: string): Promise<void> {
  await pocketKey(page, key).first().tap();
}

// The first `ls` control in the newest run whose label ends with `/` (a
// folder) or doesn't (a file).
const lsControl = (page: Page, folder: boolean) =>
  page
    .locator(TERMINAL.run)
    .last()
    .locator('ul.out-columns button')
    .filter({ hasText: folder ? /\/$/ : /[^/]$/ });

// The newest run ends with its stopped line (TERM-069).
const stoppedRun = (page: Page) => page.locator(TERMINAL.run).last().locator(TERMINAL.stopped).waitFor({ state: 'visible', timeout: WAIT_MS });

async function driveTerminal(page: Page, shell: Shell, state: string): Promise<void> {
  if (state === 'pocket-landscape' || state === 'pocket' || state === 'terminal-open' || state === 'terminal-two-windows') return;
  switch (state) {
    case 'terminal-help':
      return void (await runCommand(page, 'help'));
    case 'terminal-vim':
      return openVim(page);
    case 'terminal-vim-search': {
      await openVim(page);
      await openWorkFold(page);
      return vimEntry(page, '/', await searchWord(page));
    }
    case 'terminal-vim-help':
      await openVim(page);
      await vimEntry(page, ':', 'help');
      return shown(page, TERMINAL.vimHelp);
    case 'terminal-unknown':
      return void (await runCommand(page, 'wrok'));
    case 'terminal-ls':
      return void (await runCommand(page, 'ls'));
    case 'terminal-cat': {
      await runCommand(page, 'cd work');
      await runCommand(page, 'ls');
      const file = await lsControl(page, false).first().getAttribute('aria-label');
      if (file === null) throw new Error('ls in ~/work lists no file');
      return void (await runCommand(page, file));
    }
    case 'terminal-clear':
      await runCommand(page, 'help');
      await typeLine(page, 'clear');
      return void (await page.waitForFunction((selector) => document.querySelectorAll(selector).length === 0, TERMINAL.run, { timeout: WAIT_MS }));
    case 'terminal-long-command':
      await page.locator(TERMINAL.commandLine).focus();
      return page.keyboard.insertText('help '.repeat(100));
    case 'terminal-minimized':
      await page.click(control('terminal', 'minimize'));
      return gone(page, SHELL.terminalWindow);
    case 'terminal-maximized':
      await runCommand(page, 'help');
      await page.click(control('terminal', 'maximize'));
      return void (await page.waitForSelector(`${SHELL.terminalWindow}[data-maximized]`, { timeout: WAIT_MS }));
    case 'terminal-specs':
      return void (await runCommand(page, 'specs'));
    case 'terminal-menu':
      await page.click(SHELL.appMenuTitle);
      return shown(page, SHELL.appMenu);
    case 'pocket-keyboard':
      await page.locator(TERMINAL.commandLine).tap();
      await page.setViewportSize({ width: SHELL_SIZES.mobile.width, height: SHELL_SIZES.mobile.height - 300 });
      return void (await page.waitForSelector(`${TERMINAL.pocket}[data-keyboard]`, { timeout: WAIT_MS }));
    case 'pocket-vim':
      await tapPocketKey(page, 'cv');
      return shown(page, TERMINAL.vimText);
    case 'pocket-help':
      return void (await newRun(page, () => tapPocketKey(page, 'help')));
    case 'pocket-unknown':
      await page.locator(TERMINAL.commandLine).tap();
      return void (await runCommand(page, 'wrok'));
    case 'pocket-ls':
      return void (await newRun(page, () => tapPocketKey(page, 'ls')));
    case 'pocket-cat':
      await newRun(page, () => tapPocketKey(page, 'ls'));
      await newRun(page, () => lsControl(page, true).filter({ hasText: /^work\/$/ }).first().tap());
      return void (await newRun(page, () => lsControl(page, false).first().tap()));
    case 'pocket-clear':
      await newRun(page, () => tapPocketKey(page, 'help'));
      await tapPocketKey(page, 'clear');
      return void (await page.waitForFunction((selector) => document.querySelectorAll(selector).length === 0, TERMINAL.run, { timeout: WAIT_MS }));
    case 'pocket-long-command':
      await page.locator(TERMINAL.commandLine).tap();
      return page.keyboard.insertText('help '.repeat(100));
    case 'pocket-vim-search': {
      await tapPocketKey(page, 'cv');
      await shown(page, TERMINAL.vimText);
      await page.locator(TERMINAL.vimFold).filter({ hasText: '"work":' }).first().tap();
      const word = await searchWord(page);
      await tapPocketKey(page, '/');
      await shown(page, TERMINAL.vimEntry);
      await page.keyboard.type(word);
      return page.keyboard.press('Enter');
    }
    case 'pocket-vim-help':
      await tapPocketKey(page, 'cv');
      await shown(page, TERMINAL.vimText);
      await page.locator(TERMINAL.vimChip).filter({ hasText: /^:help$/ }).first().tap();
      return shown(page, TERMINAL.vimHelp);
    case 'terminal-unfocused':
      await runCommand(page, 'help');
      await page.locator(TERMINAL.commandLine).focus();
      await page.keyboard.press('Tab');
      return void (await page.waitForFunction((line) => document.activeElement !== document.querySelector(line), TERMINAL.commandLine, { timeout: WAIT_MS }));
    case 'terminal-help-standard':
      return (await runCommand(page, 'help')).locator(TERMINAL.standard).scrollIntoViewIfNeeded({ timeout: WAIT_MS });
    case 'terminal-stopped':
      await runCommand(page, ENDLESS_LINE);
      return stoppedRun(page);
    case 'terminal-program-running':
    case 'pocket-program-running':
      await startLine(page, ENDLESS_PROGRAM);
      return void (await page.waitForSelector(TERMINAL.stillRunning, { timeout: STILL_RUNNING_MS }));
    case 'terminal-selected-all':
      await runCommand(page, 'help');
      await page.locator(TERMINAL.commandLine).focus();
      await selectAll(page);
      return void (await page.waitForFunction((screen) => {
        const selection = document.getSelection();
        return selection !== null && !selection.isCollapsed && document.querySelector(screen)?.contains(selection.anchorNode) === true;
      }, TERMINAL.screen, { timeout: WAIT_MS }));
    case 'pocket-stopped':
      await page.locator(TERMINAL.commandLine).tap();
      await runCommand(page, ENDLESS_LINE);
      return stoppedRun(page);
    case 'terminal-tab-list':
      await runCommand(page, 'mkdir notes && touch todo');
      await page.locator(TERMINAL.commandLine).focus();
      await page.keyboard.type('cat ~/');
      await page.keyboard.press('Tab');
      await settle(page);
      await page.keyboard.press('Tab');
      return shown(page, TERMINAL.completionList);
    case 'terminal-vim-insert':
      await typeLine(page, 'vim notes.txt');
      await shown(page, TERMINAL.vimText);
      await vimKeys(page, ['i']);
      await shown(page, TERMINAL.vimInsert);
      return void (await page.keyboard.type('a line'));
    case 'terminal-vim-readonly':
      await typeLine(page, 'vim about');
      await shown(page, TERMINAL.vimText);
      await vimKeys(page, ['o']);
      await shown(page, TERMINAL.vimInsert);
      await page.keyboard.type('word');
      await page.keyboard.press('Escape');
      await vimEntry(page, ':', 'w');
      return void (await page.locator(TERMINAL.vimMessage).filter({ hasText: /^E45/ }).waitFor({ timeout: WAIT_MS }));
    case 'pocket-tab-key':
      await page.locator(TERMINAL.commandLine).tap();
      await page.keyboard.type('cat ~/');
      await tapPocketKey(page, 'Tab');
      await settle(page);
      await tapPocketKey(page, 'Tab');
      await shown(page, TERMINAL.completionList);
      await page.setViewportSize({ width: SHELL_SIZES.mobile.width, height: SHELL_SIZES.mobile.height - 300 });
      return void (await page.waitForSelector(TERMINAL.pocketStrip, { timeout: WAIT_MS }));
    case 'pocket-vim-insert':
      await typeLine(page, 'vim notes.txt');
      await shown(page, TERMINAL.vimText);
      await tapPocketKey(page, 'i');
      await shown(page, TERMINAL.vimInsert);
      await page.setViewportSize({ width: SHELL_SIZES.mobile.width, height: SHELL_SIZES.mobile.height - 300 });
      return void (await page.waitForSelector(TERMINAL.pocketStrip, { timeout: WAIT_MS }));
  }
  throw new Error(`no way to reach ${shell}/${state}`);
}

// The Terminal opened with the worker's file held back, and `help` typed:
// the waiting line; or with the file answered 503: the failure (TERM-070).
// The held request is never answered, and goes with the page.
async function driveShellLoad(page: Page, shell: Shell, state: 'terminal-loading' | 'terminal-load-failed'): Promise<void> {
  if (state === 'terminal-loading') await page.route(SHELL_WORKER, () => undefined);
  else await page.route(SHELL_WORKER, (route) => route.fulfill({ status: 503, body: '' }));
  await openTerminalOnly(page, shell);
  if (state === 'terminal-load-failed') return shown(page, TERMINAL.shellFailed);
  await shown(page, TERMINAL.shellLoading);
  const input = page.locator(TERMINAL.commandLine);
  if (!(await input.evaluate((element) => element === document.activeElement))) await input.focus();
  await page.keyboard.type('help');
  await page.keyboard.press('Enter');
  await shown(page, TERMINAL.busyRun);
}

// ---- The inspector (inspector contracts/cli.md States) -------------------------

const press = async (page: Page, shell: Shell, selector: string) => {
  if (shell === 'desktop') await page.click(selector);
  else await page.tap(selector);
};

// Shows an open view's specs by its "Show specs", and waits for the groups.
export async function showSpecs(page: Page, view: InspectorView, shell: Shell): Promise<void> {
  await press(page, shell, INSPECTOR.showSpecs(view, shell));
  await page.locator(INSPECTOR.groups(view)).first().waitFor({ state: 'attached', timeout: WAIT_MS });
  await settle(page);
}

// Goes back to the app by its "Back to [view]".
export async function leaveSpecs(page: Page, view: InspectorView, shell: Shell): Promise<void> {
  await press(page, shell, INSPECTOR.back(view));
  await page.locator(INSPECTOR.specView(view)).waitFor({ state: 'detached', timeout: WAIT_MS });
  await settle(page);
}

// Opens a view as a visitor does, if it isn't shown.
export async function openView(page: Page, view: InspectorView, shell: Shell): Promise<void> {
  if (await page.locator(INSPECTOR.frame(view, shell)).first().isVisible()) return;
  if (shell === 'mobile' && (await page.locator('#os .full-screen').count()) > 0) {
    await page.tap(SHELL.homeButton);
    await shown(page, '#os .home');
  }
  if (view === 'cv') {
    if (shell === 'desktop') await page.click(SHELL.cvDockItem);
    else await page.tap(SHELL.cvIcon);
  } else if (view === 'terminal') {
    if (shell === 'desktop') await page.click(SHELL.terminalDockItem);
    else await page.tap(SHELL.terminalIcon);
  } else if (shell === 'desktop') await openAbout(page);
  else await page.tap(SHELL.aboutButton);
  await shown(page, INSPECTOR.frame(view, shell));
  await settle(page);
}

// Narrows the focused CV window as far as a keyboard resize goes: wide
// steps to the left until its width stops changing, then Enter.
async function narrowCv(page: Page): Promise<void> {
  const width = () => page.evaluate((target) => document.querySelector(target)?.getBoundingClientRect().width ?? 0, SHELL.cvWindow);
  await focusCv(page);
  await page.keyboard.press('Alt+Shift+S');
  await shown(page, SHELL.pad);
  for (let presses = 0, last = -1; presses < 40; presses += 1) {
    await page.keyboard.press('Shift+ArrowLeft');
    const now = await width();
    if (now === last) break;
    last = now;
  }
  await page.keyboard.press('Enter');
  await gone(page, SHELL.pad);
}

async function driveInspector(page: Page, shell: Shell, state: string): Promise<void> {
  switch (state) {
    case 'cv-specs':
    case 'cv-specs-320':
    case 'cv-specs-landscape':
      await openView(page, 'cv', shell);
      return showSpecs(page, 'cv', shell);
    case 'cv-specs-whats-this':
      await openView(page, 'cv', shell);
      await showSpecs(page, 'cv', shell);
      await press(page, shell, INSPECTOR.whatsThis('cv'));
      return void (await page.waitForSelector(`${INSPECTOR.whatsThis('cv')}[aria-expanded="true"]`, { timeout: WAIT_MS }));
    case 'cv-specs-narrow':
      await showSpecs(page, 'cv', shell);
      return narrowCv(page);
    case 'terminal-app-specs':
    case 'terminal-app-specs-beside-cv':
      if (shell === 'desktop') {
        await shown(page, SHELL.cvWindow);
        await openTerminal(page, shell);
        await runCommand(page, 'help');
      } else {
        await openTerminal(page, shell);
        await newRun(page, () => tapPocketKey(page, 'help'));
      }
      await showSpecs(page, 'terminal', shell);
      // The CV window brought in front, showing the CV, the Terminal's
      // spec view beside it.
      if (state === 'terminal-app-specs-beside-cv') await page.click(`${SHELL.cvWindow} .title-bar`);
      return;
    case 'about-specs':
      await openView(page, 'about', shell);
      return showSpecs(page, 'about', shell);
  }
  throw new Error(`no way to reach ${shell}/${state}`);
}

async function drive(page: Page, { shell, state }: ShellState): Promise<void> {
  if (SETTINGS_STATES.has(state)) {
    if (shell === 'desktop') await shown(page, SHELL.cvWindow);
    return driveSettings(page, shell, state);
  }
  if (FILES_STATES.has(state)) {
    if (shell === 'desktop') await shown(page, SHELL.cvWindow);
    return driveFiles(page, shell, state);
  }
  if (PLAYGROUND_STATES.has(state)) {
    if (shell === 'desktop') await shown(page, SHELL.cvWindow);
    return drivePlayground(page, shell, state);
  }
  if (INSPECTOR_STATES.has(state)) {
    if (shell === 'desktop') await shown(page, SHELL.cvWindow);
    return driveInspector(page, shell, state);
  }
  if (state.startsWith('terminal-') || state.startsWith('pocket')) {
    if (shell === 'desktop') await shown(page, SHELL.cvWindow);
    if (state === 'terminal-loading' || state === 'terminal-load-failed') return driveShellLoad(page, shell, state);
    await openTerminal(page, shell);
    return driveTerminal(page, shell, state);
  }
  if (shell === 'mobile') {
    if (state === 'cv-app') await openCvApp(page, 'mobile');
    if (state === 'about') {
      await page.tap(SHELL.aboutButton);
      await shown(page, SHELL.aboutFullScreen);
    }
    return;
  }
  await shown(page, SHELL.cvWindow);
  switch (state) {
    case 'first-load':
      return;
    case 'no-window':
      await page.click(control('cv', 'close'));
      await gone(page, SHELL.cvWindow);
      return;
    case 'about':
      await openAbout(page);
      await page.click(control('cv', 'close'));
      await gone(page, SHELL.cvWindow);
      return;
    case 'two-windows':
      return openAbout(page);
    case 'site-menu':
      await page.click(SHELL.siteMenuTitle);
      await shown(page, SHELL.siteMenu);
      return;
    case 'window-menu':
      await page.click(SHELL.windowMenuTitle);
      await shown(page, SHELL.windowMenu);
      return;
    case 'minimized':
      await page.click(control('cv', 'minimize'));
      await gone(page, SHELL.cvWindow);
      return;
    case 'maximized':
      await page.click(control('cv', 'maximize'));
      await page.waitForSelector(`${SHELL.cvWindow}[data-maximized]`, { timeout: WAIT_MS });
      return;
    case 'keyboard-move':
    case 'keyboard-resize':
      await focusCv(page);
      await page.keyboard.press(state === 'keyboard-move' ? 'Alt+Shift+P' : 'Alt+Shift+S');
      await shown(page, SHELL.pad);
      await page.keyboard.press(state === 'keyboard-move' ? 'ArrowRight' : 'ArrowLeft');
      return;
  }
}

// ---- The Playground (playground contracts/cli.md States) ---------------------------

// The Playground's elements, inside its window or full-screen view.
export const PLAYGROUND = Object.freeze({
  window: '#os .window[data-view="playground"]',
  root: '#os section.playground',
  dockItem: '#os .dock-item[data-app="playground"]',
  icon: '#os .home .app-icon[data-view="playground"]',
  phoneScreen: '#os .full-screen[data-view="playground"] section.playground-mobile',
  loading: '#os section.playground .playground-loading',
  retry: '#os section.playground .playground-loading button.playground-retry',
  editor: '#os section.playground .playground-editor',
  toolbar: '#os section.playground .playground-toolbar',
  status: '#os section.playground .playground-status',
  version: '#os section.playground .playground-status span.ts-version',
  check: '#os section.playground .playground-status .check',
  message: '#os section.playground .playground-message',
  popup: '#os section.playground section.playground-popup',
  paneTabs: '#os section.playground .pane-tabs [role="tab"]',
  runner: 'iframe.playground-runner',
});

// How long the engine's download, a check or a run may take.
export const PLAYGROUND_WAIT_MS = 60_000;

export async function openPlayground(page: Page): Promise<void> {
  await page.click(PLAYGROUND.dockItem);
  await shown(page, PLAYGROUND.root);
}

// Waits until TypeScript is downloaded and the editor shows.
export async function playgroundReady(page: Page): Promise<void> {
  await page.waitForSelector(`${PLAYGROUND.editor} .monaco-editor`, { state: 'visible', timeout: PLAYGROUND_WAIT_MS });
  await page.waitForSelector(PLAYGROUND.version, { state: 'visible', timeout: PLAYGROUND_WAIT_MS });
  await page.waitForSelector(PLAYGROUND.loading, { state: 'detached', timeout: PLAYGROUND_WAIT_MS });
}

// The editor's primary modifier, as Monaco chooses it from the platform.
export const primaryKey = async (page: Page) => ((await page.evaluate(() => /Macintosh|Mac OS X/.test(navigator.userAgent))) ? 'Meta' : 'Control');

// Waits until the current code's check has come back: the status bar no
// longer says it is checking, settled for 400 ms. The 400 ms are on the page's
// own timers, which fire in order: the status bar's starts at the change, 300
// ms long, and on a busy machine this script's clock can run past it first,
// reading the status from before the change.
export async function playgroundChecked(page: Page): Promise<void> {
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 400)));
  await page.waitForFunction((selector) => !(document.querySelector(selector)?.textContent ?? '').includes('…'), PLAYGROUND.check, { timeout: PLAYGROUND_WAIT_MS });
}

// Replaces the code by a paste: select all, then the clipboard. Typed text
// would get the editor's auto-closing and indentation. Then waits for its
// check.
export async function putCode(page: Page, code: string): Promise<void> {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const key = await primaryKey(page);
  await page.click(`${PLAYGROUND.editor} .view-lines`);
  await page.keyboard.press(`${key}+KeyA`);
  await page.evaluate((text) => navigator.clipboard.writeText(text), code);
  await page.keyboard.press(`${key}+KeyV`);
  await page.waitForFunction(({ selector, line }) => [...document.querySelectorAll(`${selector} .view-line`)].some((element) => (element.textContent ?? '').replace(/\u00a0/g, ' ').startsWith(line)), { selector: PLAYGROUND.editor, line: code.split('\n')[0]!.slice(0, 40) }, { timeout: WAIT_MS });
  await playgroundChecked(page);
}

// Puts the cursor at `line`:`column` by Go to line.
export async function cursorAt(page: Page, line: number, column: number): Promise<void> {
  await page.keyboard.press('Control+KeyG');
  await page.keyboard.type(`${line}:${column}`);
  await page.keyboard.press('Enter');
  // The box gives focus back after the key: one pressed before that is lost.
  await page.waitForFunction((selector) => document.activeElement === document.querySelector(selector), `${PLAYGROUND.editor} textarea`, { timeout: WAIT_MS });
}

const stopDisabled = (page: Page) => page.evaluate((selector) => document.querySelector(selector)?.getAttribute('aria-disabled') === 'true', `${PLAYGROUND.toolbar} button.stop`);

// Presses Run and waits for the run to start, or to end.
export async function runPlayground(page: Page, until: 'start' | 'end'): Promise<void> {
  await page.click(`${PLAYGROUND.toolbar} button.run`);
  const ended = until === 'end';
  await page.waitForFunction(({ selector, ended: waitEnd }) => (document.querySelector(selector)?.getAttribute('aria-disabled') === 'true') === waitEnd, { selector: `${PLAYGROUND.toolbar} button.stop`, ended }, { timeout: PLAYGROUND_WAIT_MS });
}

export const playgroundRunning = async (page: Page) => !(await stopDisabled(page));

// A link as playground contracts/share-link.md writes it: version 1, the content's
// JSON deflated in base64url, and its check.
export function shareLink(origin: string, content: { c: string; o?: Record<string, unknown> }): string {
  const payload = deflateRawSync(Buffer.from(JSON.stringify(content), 'utf8')).toString('base64url');
  const check = createHash('sha256').update(payload, 'ascii').digest('base64url').slice(0, 11);
  return `${origin}/#playground=1.${payload}.${check}`;
}

// Follows `href` as a new load, as opening a link does.
export async function followLink(page: Page, href: string): Promise<void> {
  await page.goto('about:blank');
  await page.goto(href, { waitUntil: 'load' });
  await waitForShell(page);
}

// Code that names a function, an object with properties and a use of both.
const NAMES = 'function area(side: number) {\n  return side * side;\n}\nconst job = { level: 1, title: "x" };\nconsole.log(area(2), job);';

// Code whose link is over the limit: 14,000 letters no compression shrinks.
export function tooLongCode(): string {
  let seed = 11;
  let noise = '';
  while (noise.length < 14_000) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    noise += String.fromCharCode(97 + (seed % 26));
  }
  return `const noise = "${noise}";`;
}

async function readyPlayground(page: Page): Promise<void> {
  await openPlayground(page);
  await playgroundReady(page);
}

async function drivePlayground(page: Page, shell: Shell, state: string): Promise<void> {
  const origin = new URL(page.url()).origin;
  if (shell === 'mobile') {
    if (state === 'playground-shared-link') await followLink(page, shareLink(origin, { c: 'console.log("shared");' }));
    else await page.tap(PLAYGROUND.icon);
    await shown(page, PLAYGROUND.phoneScreen);
    return;
  }
  switch (state) {
    case 'playground-downloading':
      // The engine's files held back, so the download stays on screen.
      await page.route(/\/playground\//, () => undefined);
      await openPlayground(page);
      await shown(page, PLAYGROUND.loading);
      return;
    case 'playground-offline':
      await page.context().setOffline(true);
      await openPlayground(page);
      await page.waitForSelector(PLAYGROUND.retry, { timeout: PLAYGROUND_WAIT_MS });
      return;
    case 'playground-broken-link':
    case 'playground-shared-opened':
      await followLink(page, state === 'playground-broken-link' ? `${origin}/#playground=1.ZZZZ.ZZZZ` : shareLink(origin, { c: 'console.log("shared");' }));
      await playgroundReady(page);
      await shown(page, PLAYGROUND.message);
      return;
  }
  await readyPlayground(page);
  const key = await primaryKey(page);
  switch (state) {
    case 'playground-ready':
      return;
    case 'playground-errors':
      await putCode(page, 'const n: number = "one";');
      await page.locator(PLAYGROUND.paneTabs).filter({ hasText: new RegExp(`^\\s*${siteText.playground.panes.errors}`) }).click();
      return;
    case 'playground-hover':
      await putCode(page, NAMES);
      await cursorAt(page, 5, 14);
      await page.keyboard.press(`${key}+KeyK`);
      await page.keyboard.press(`${key}+KeyI`);
      return shown(page, `${PLAYGROUND.editor} .monaco-hover:not(.hidden)`);
    case 'playground-suggestions':
      await putCode(page, `${NAMES}\njob.le`);
      await page.keyboard.press(`${key}+ArrowDown`);
      await page.keyboard.press('End');
      await page.keyboard.press('Control+Space');
      return shown(page, `${PLAYGROUND.editor} .suggest-widget.visible`);
    case 'playground-peek':
      await putCode(page, NAMES);
      await cursorAt(page, 5, 14);
      await page.keyboard.press('Alt+F12');
      return shown(page, `${PLAYGROUND.editor} .peekview-widget`);
    case 'playground-rename':
      await putCode(page, NAMES);
      await cursorAt(page, 5, 14);
      await page.keyboard.press('F2');
      return shown(page, `${PLAYGROUND.editor} .rename-box input`);
    case 'playground-quick-fixes':
      await putCode(page, 'interface Job { title: string; years: number }\nconst job: Job = {};');
      await cursorAt(page, 2, 7);
      await page.keyboard.press(`${key}+Period`);
      return shown(page, '.action-widget');
    case 'playground-palette':
      await page.click(`${PLAYGROUND.editor} .view-lines`);
      await page.keyboard.press('F1');
      return shown(page, `${PLAYGROUND.editor} .quick-input-widget`);
    case 'playground-menu':
      await page.click(SHELL.appMenuTitle);
      return shown(page, SHELL.appMenu);
    case 'playground-options':
      await page.click(`${PLAYGROUND.toolbar} button.options`);
      return shown(page, `${PLAYGROUND.root} section.options-panel`);
    case 'playground-examples':
      await page.click(`${PLAYGROUND.toolbar} button.examples`);
      return shown(page, `${PLAYGROUND.root} section.examples-panel`);
    case 'playground-running':
      await putCode(page, 'let n = 0;\nconst id = setInterval(() => { console.log(++n); if (n === 50) clearInterval(id); }, 100);');
      await runPlayground(page, 'start');
      await page.waitForTimeout(1_000);
      return;
    case 'playground-stuck':
      await putCode(page, 'while (true) {}');
      await runPlayground(page, 'start');
      await page.waitForSelector(PLAYGROUND.popup, { timeout: 20_000 });
      return;
    case 'playground-shared':
    case 'playground-too-long':
      if (state === 'playground-too-long') await putCode(page, tooLongCode());
      await page.click(`${PLAYGROUND.toolbar} button.share`);
      return shown(page, PLAYGROUND.message);
    case 'playground-reset':
      await page.click(SHELL.appMenuTitle);
      await page.getByRole('menuitem', { name: siteText.playground.menu.reset, exact: true }).click();
      return shown(page, PLAYGROUND.popup);
    case 'playground-keys':
      await page.click(SHELL.appMenuTitle);
      await page.getByRole('menuitem', { name: siteText.playground.menu.keys, exact: true }).click();
      return shown(page, PLAYGROUND.popup);
    case 'playground-specs':
      await page.click(`${PLAYGROUND.window} button.show-specs`);
      return shown(page, '#os section.spec-view[data-view="playground"]');
    case 'playground-narrow': {
      const frame = (await page.locator(PLAYGROUND.window).boundingBox())!;
      const corner = (await page.locator(`${PLAYGROUND.window} .resize-se`).boundingBox())!;
      const from = { x: corner.x + corner.width / 2, y: corner.y + corner.height / 2 };
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x + 600 - frame.width, from.y, { steps: 10 });
      await page.mouse.up();
      return;
    }
  }
  throw new Error(`no way to reach ${shell}/${state}`);
}

// ---- Files (files contracts/files-app.md) ---------------------------

// The home folder, `~`.
export const FILES_HOME = '/home/guest';

// Files' elements, inside its window or full-screen view.
const FILES_ROOT = '#os .files';
const FILES_LIST = `${FILES_ROOT} .files-list[role="listbox"]`;

export const FILES = Object.freeze({
  root: FILES_ROOT,
  window: '#os .window[data-view="files"]',
  fullScreen: '#os .full-screen[data-view="files"]',
  dockItem: '#os .dock-item[data-app="files"]',
  icon: '#os .home .app-icon[data-view="files"]',
  list: FILES_LIST,
  rows: `${FILES_LIST} [role="option"]`,
  row: (path: string) => `${FILES_LIST} [role="option"][data-path="${path}"]`,
  preview: `${FILES_ROOT} .files-preview`,
  specText: `${FILES_ROOT} .files-preview pre.files-code`,
  editor: `${FILES_ROOT} .files-editor`,
  save: `${FILES_ROOT} .files-preview .files-save`,
  saveState: `${FILES_ROOT} .files-preview .files-save-state`,
  back: `${FILES_ROOT} .files-preview .files-back`,
  closePreview: `${FILES_ROOT} .files-preview .files-close-preview`,
  nameField: `${FILES_ROOT} .files-name-field`,
  dialog: `${FILES_ROOT} .files-dialog[role="dialog"]`,
  saveAs: `${FILES_ROOT} .files-save-as[role="dialog"]`,
  notice: (kind: string) => `${FILES_ROOT} .files-notice[data-kind="${kind}"]`,
  newFolder: `${FILES_ROOT} .files-new-folder`,
  newFile: `${FILES_ROOT} .files-new-file`,
  actionsButton: `${FILES_ROOT} .files-actions-button`,
  actionsMenu: `${FILES_ROOT} .files-actions-menu[role="menu"]`,
  actionsItem: (action: FilesAction) => `${FILES_ROOT} .files-actions-item[data-action="${action}"]`,
});

export type FilesAction = 'newFolder' | 'newFile' | 'rename' | 'delete' | 'reset';

// The key a visitor's file is kept under (files research R4).
export const filesKey = (path: string) => `cv-files:${path}`;

// Opens Files as a visitor does, from the dock or its home screen icon,
// until its list shows. Its bundle loads on first open (FILES-006).
export async function openFiles(page: Page, shell: Shell): Promise<void> {
  if (shell === 'desktop') await page.click(FILES.dockItem);
  else await page.tap(FILES.icon);
  await page.waitForSelector(FILES.list, { timeout: SHELL_LOAD_MS });
  await settle(page);
}

// Opens an entry: a double click on the desktop, a tap on a phone.
export async function openFilesEntry(page: Page, shell: Shell, path: string): Promise<void> {
  if (shell === 'desktop') await page.dblclick(FILES.row(path));
  else await page.tap(FILES.row(path));
  await settle(page);
}

// One of Files' actions: the toolbar's tools on the desktop for New Folder
// and New File, the window's menu for the rest, and Actions on a phone.
export async function filesAction(page: Page, shell: Shell, action: FilesAction): Promise<void> {
  if (shell === 'mobile') {
    await page.tap(FILES.actionsButton);
    await shown(page, FILES.actionsMenu);
    await page.tap(FILES.actionsItem(action));
  } else if (action === 'newFolder' || action === 'newFile') {
    await page.click(action === 'newFolder' ? FILES.newFolder : FILES.newFile);
  } else {
    await page.click(SHELL.appMenuTitle);
    await page.locator('#os .menu[role="menu"]:visible .menu-item', { hasText: siteText.files.menu[action] }).first().click();
  }
  await settle(page);
}

// On a phone the preview replaces the list: Back shows the list again.
export async function filesToList(page: Page, shell: Shell): Promise<void> {
  if (shell === 'mobile' && (await page.locator(FILES.back).isVisible())) {
    await page.tap(FILES.back);
    await settle(page);
  }
}

// A new file in the folder shown, named, then open in the editor.
export async function makeFilesFile(page: Page, shell: Shell, name: string): Promise<void> {
  await filesAction(page, shell, 'newFile');
  await shown(page, FILES.nameField);
  await page.locator(FILES.nameField).fill(name);
  await page.locator(FILES.nameField).press('Enter');
  await shown(page, FILES.editor);
  await settle(page);
}

// Types at the end of the editor's text.
export async function typeInFiles(page: Page, text: string): Promise<void> {
  await page.locator(FILES.editor).focus();
  await page.locator(FILES.editor).evaluate((editor: HTMLTextAreaElement) => editor.setSelectionRange(editor.value.length, editor.value.length));
  await page.keyboard.type(text);
}

// The first spec in `~/specs`, opened in the preview, its full text shown.
export async function openFilesSpec(page: Page, shell: Shell): Promise<string> {
  await openFilesEntry(page, shell, `${FILES_HOME}/specs`);
  await shown(page, FILES.rows);
  const path = (await page.locator(FILES.rows).first().getAttribute('data-path'))!;
  await openFilesEntry(page, shell, path);
  await page.waitForSelector(`${FILES.specText}[aria-busy="false"]`, { timeout: WAIT_MS });
  return path;
}

// A visitor's file in another tab of the same browser, as when the visitor
// deletes it there (FILES-025).
async function removeInOtherTab(page: Page, path: string): Promise<void> {
  const other = await page.context().newPage();
  try {
    await other.goto(new URL('/missing-page', page.url()).href, { waitUntil: 'load' });
    await other.evaluate((key) => localStorage.removeItem(key), filesKey(path));
  } finally {
    await other.close();
  }
}

const FILES_NOTE = `${FILES_HOME}/notes.txt`;

async function driveFiles(page: Page, shell: Shell, state: string): Promise<void> {
  await openFiles(page, shell);
  switch (state) {
    case 'files-home':
      return;
    case 'files-folder':
      await openFilesEntry(page, shell, `${FILES_HOME}/work`);
      return shown(page, FILES.rows);
    case 'files-preview':
      return void (await openFilesSpec(page, shell));
    case 'files-naming':
      await filesAction(page, shell, 'newFolder');
      return shown(page, FILES.nameField);
    case 'files-actions':
      await page.tap(FILES.actionsButton);
      return shown(page, FILES.actionsMenu);
    case 'files-editor':
    case 'files-unsaved':
    case 'files-save-as':
      await makeFilesFile(page, shell, 'notes.txt');
      await typeInFiles(page, 'A note');
      if (state === 'files-unsaved') {
        await page.locator(shell === 'mobile' ? FILES.back : FILES.closePreview).click();
        return shown(page, FILES.dialog);
      }
      if (state === 'files-save-as') {
        await removeInOtherTab(page, FILES_NOTE);
        await shown(page, FILES.notice('gone'));
        await page.locator(FILES.save).click();
        return shown(page, FILES.saveAs);
      }
      return;
    case 'files-delete':
    case 'files-reset':
      await makeFilesFile(page, shell, 'notes.txt');
      await filesToList(page, shell);
      await filesAction(page, shell, state === 'files-delete' ? 'delete' : 'reset');
      return shown(page, FILES.dialog);
  }
  throw new Error(`no way to reach ${shell}/${state}`);
}

// ---- Settings (settings contracts/settings-app.md) ------------------------

// Settings' elements, inside its window or full-screen view, by structure:
// the sections are the sidebar's buttons on the desktop and the list's rows
// on a phone, in the spec's order (SETTINGS-003).
const SETTINGS_ROOT = '#os .settings';

export const SETTINGS_SECTIONS = ['appearance', 'accessibility', 'data', 'about'] as const;

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

export const SETTINGS = Object.freeze({
  root: SETTINGS_ROOT,
  window: '#os .window[data-view="settings"]',
  fullScreen: '#os .full-screen[data-view="settings"]',
  dockItem: '#os .dock-item[data-app="settings"]',
  icon: '#os .home .app-icon[data-view="settings"]',
  nav: `${SETTINGS_ROOT} .settings-nav`,
  list: `${SETTINGS_ROOT} .settings-groups`,
  section: (section: SettingsSection, shell: Shell) => `${SETTINGS_ROOT} ${shell === 'desktop' ? '.settings-nav' : '.settings-groups'} > button:nth-of-type(${SETTINGS_SECTIONS.indexOf(section) + 1})`,
  back: `${SETTINGS_ROOT} .settings-back`,
  heading: `${SETTINGS_ROOT} #settings-heading`,
  picker: `${SETTINGS_ROOT} .settings-presets[role="radiogroup"]`,
  preset: (palette: string) => `${SETTINGS_ROOT} .settings-presets [role="radio"]:has(> .settings-thumb[data-palette="${palette}"])`,
  switch: `${SETTINGS_ROOT} [role="switch"]`,
  choices: `${SETTINGS_ROOT} .settings-seg[role="radiogroup"]`,
  resetFiles: `${SETTINGS_ROOT} .settings-row:nth-child(1 of .settings-row) .files-button`,
  resetSettings: `${SETTINGS_ROOT} .settings-row:nth-child(2 of .settings-row) .files-button`,
  dialog: `${SETTINGS_ROOT} .files-dialog[role="dialog"]`,
});

// Opens Settings as a visitor does, from the dock or its home screen icon,
// until its sections show. Its bundle loads on first open (SETTINGS-001).
export async function openSettings(page: Page, shell: Shell): Promise<void> {
  await press(page, shell, shell === 'desktop' ? SETTINGS.dockItem : SETTINGS.icon);
  await page.waitForSelector(shell === 'desktop' ? SETTINGS.nav : SETTINGS.list, { timeout: SHELL_LOAD_MS });
  await settle(page);
}

// Shows a section: the sidebar's button on the desktop; on a phone the
// list's row, from the list (Back first when a section is open).
export async function showSettingsSection(page: Page, shell: Shell, section: SettingsSection): Promise<void> {
  if (shell === 'mobile' && (await page.locator(SETTINGS.back).count()) > 0) {
    await page.tap(SETTINGS.back);
    await shown(page, SETTINGS.list);
  }
  await press(page, shell, SETTINGS.section(section, shell));
  await shown(page, SETTINGS.heading);
  await settle(page);
}

async function driveSettings(page: Page, shell: Shell, state: string): Promise<void> {
  await openSettings(page, shell);
  if (state === 'settings-list') return;
  const section = { preset: 'appearance', 'reset-files': 'data', 'reset-settings': 'data' }[state.slice('settings-'.length)] ?? state.slice('settings-'.length);
  await showSettingsSection(page, shell, section as SettingsSection);
  switch (state) {
    case 'settings-preset':
      // The theme change runs to its end before the state is measured.
      await press(page, shell, SETTINGS.preset('violet'));
      await page.waitForFunction(() => document.documentElement.dataset['palette'] === 'violet', undefined, { timeout: WAIT_MS });
      return settle(page);
    case 'settings-reset-files':
    case 'settings-reset-settings':
      await press(page, shell, state === 'settings-reset-files' ? SETTINGS.resetFiles : SETTINGS.resetSettings);
      return shown(page, SETTINGS.dialog);
  }
}

// Brings a fresh, hydrated page to `target`. Throws, naming the state, when
// the page shows the other shell or an element the state needs never
// appears.
export async function reachState(page: Page, target: ShellState): Promise<void> {
  const variant = stateVariant(target.shell, target.state, target.width);
  const shell = await page.evaluate(() => document.documentElement.getAttribute('data-shell'));
  if (shell !== target.shell) throw new Error(`could not reach ${variant}: the page shows the ${shell ?? 'no-script'} shell`);
  try {
    await drive(page, target);
    await settle(page);
  } catch (error) {
    throw new Error(`could not reach ${variant}: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`);
  }
}

export function findState(shell: Shell, state: string): ShellState {
  const found = SHELL_STATES.find((candidate) => candidate.shell === shell && candidate.state === state);
  if (found === undefined) throw new Error(`no shell state ${shell}/${state}`);
  return found;
}
