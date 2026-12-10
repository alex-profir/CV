// Files test helpers (012-files-app): opening Files in either shell on the
// real build, reading its list and place as a visitor sees them, and what
// `ls` prints on the real CV, from the same shell the Terminal's worker runs.
import type { Page } from 'playwright';
import { openShell, PHONE_USER_AGENT, settle } from './shell.ts';
import type { ShellOptions } from './shell.ts';
import { runLine, shellFor } from '../terminal/shell/context.ts';

export const HOME = '/home/guest';
export const DESKTOP = { width: 1440, height: 900 } as const;
export const PHONE = { width: 375, height: 812, hasTouch: true, userAgent: PHONE_USER_AGENT } as const;
export const SHELLS = [
  ['desktop', DESKTOP],
  ['phone', PHONE],
] as const;

export const FILES_WINDOW = '#os .window[data-view="files"]';
export const FILES_VIEW = '#os .full-screen[data-view="files"]';
export const FILES = '#os .files';
export const LIST = `${FILES} .files-list[role="listbox"]`;
export const ROW = `${LIST} [role="option"]`;
export const PREVIEW = `${FILES} .files-preview`;

export const isPhone = (options: Partial<ShellOptions>) => options.hasTouch === true;
export const row = (path: string) => `${ROW}[data-path="${path}"]`;

// An option's accessible name, as the browser computes it from its text.
export async function optionName(page: Page, selector: string): Promise<string> {
  const snapshot = await page.locator(selector).ariaSnapshot();
  const name = /^- option "(.*)"/.exec(snapshot)?.[1];
  if (name === undefined) throw new Error(`${selector} is not an option with a name: ${snapshot}`);
  return name;
}

// Opens Files from the dock or the home screen and waits for its list.
export async function openFiles(page: Page, phone = false): Promise<void> {
  if (phone) await page.locator('#os .home .app-icon[data-view="files"]').tap();
  else await page.locator('#os .dock-item[data-app="files"]').click();
  await page.waitForSelector(LIST);
  await settle(page);
}

// The root opened in a shell, with Files open.
export async function openFilesPage(options: Partial<ShellOptions> = DESKTOP): Promise<Page> {
  const page = await openShell({ ...DESKTOP, ...options });
  await openFiles(page, isPhone(options));
  return page;
}

// The names the list shows, as their rows write them: a folder with a slash.
export const shownNames = (page: Page) => page.locator(`${ROW} .files-name`).allTextContents();
// The names without a folder's slash, as `ls` prints them.
export const names = async (page: Page) => (await shownNames(page)).map((name) => name.replace(/\/$/, ''));

// The place, its levels' buttons read in order: `~`, `~/work`.
export const place = async (page: Page) => (await page.locator(`${FILES} .files-place .files-place-level`).allTextContents()).join('/');

// Opens an entry as the visitor does: a double click on desktop, a tap on a phone.
export async function openEntry(page: Page, path: string, phone = false): Promise<void> {
  if (phone) await page.locator(row(path)).tap();
  else await page.locator(row(path)).dblclick();
  await settle(page);
}

// The names `ls <path>` shows on the Terminal's screen on the real CV, in
// its order: its columns' controls, a folder's label without its slash.
export async function lsOf(path: string): Promise<string[]> {
  const result = await runLine(shellFor(), `ls ${path}`);
  const block = result.recorded.at(-1)?.block ?? [];
  const columns = block.find((node) => node.kind === 'columns');
  if (columns?.kind !== 'columns') throw new Error(`ls ${path} showed no columns`);
  return columns.cells.map((cell) => (cell.kind === 'command' ? (cell.label ?? cell.line) : '').replace(/\/$/, ''));
}

// What `cat <path>` prints on the real CV.
export async function catOf(path: string): Promise<string> {
  return (await runLine(shellFor(), `cat ${path}`)).stdout;
}

// Records every text the shell's status region shows, in order, from the
// page's first script on (as 008's announce test does).
export const RECORD = () => {
  const heard: string[] = [];
  (window as unknown as { heard: string[] }).heard = heard;
  new MutationObserver(() => {
    const region = document.querySelector('#os [role="status"].visually-hidden');
    const text = region?.textContent ?? '';
    if (text !== '' && heard.at(-1) !== text) heard.push(text);
  }).observe(document, { subtree: true, childList: true, characterData: true });
};

export const recording = (options: Partial<ShellOptions>): Partial<ShellOptions> => ({ ...options, beforeGoto: async (page) => void (await page.addInitScript(RECORD)) });

export const heard = async (page: Page) => (await page.evaluate(() => (window as unknown as { heard: string[] }).heard.slice())).join(' ');

export const NAME_FIELD = `${FILES} .files-name-field`;
export const DIALOG = `${FILES} .files-dialog[role="dialog"]`;
export const NOTICE = `${FILES} .files-notice`;
export const EDITOR = `${FILES} .files-editor`;

// A visitor's entry as the page keeps it (012-files-app research R4).
export type Seed = { path: string; kind: 'file' | 'folder'; text?: string; time?: number };

// Options that put `seeds` in the page's storage before its first script,
// once per tab, so a reload finds what the page kept rather than the seeds.
// `extra` keys are stored as given.
export function seeded(options: Partial<ShellOptions>, seeds: readonly Seed[], extra: Readonly<Record<string, string>> = {}): Partial<ShellOptions> {
  const values: Record<string, string> = { ...extra };
  for (const seed of seeds) values[`cv-files:${seed.path}`] = JSON.stringify({ format: 1, kind: seed.kind, time: seed.time ?? Date.UTC(2026, 11, 9), ...(seed.kind === 'file' ? { text: seed.text ?? '' } : {}) });
  return {
    ...options,
    beforeGoto: async (page) => {
      await options.beforeGoto?.(page);
      await page.addInitScript((kept) => {
        if (sessionStorage.getItem('seeded') !== null) return;
        sessionStorage.setItem('seeded', '1');
        for (const [key, value] of Object.entries(kept)) localStorage.setItem(key, value);
      }, values);
    },
  };
}

// Every `cv-files:` key the page keeps, by path, with its parsed value.
export const kept = (page: Page) =>
  page.evaluate(() => {
    const found: Record<string, { kind: string; text?: string }> = {};
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index)!;
      if (key.startsWith('cv-files:')) found[key.slice('cv-files:'.length)] = JSON.parse(localStorage.getItem(key)!);
    }
    return found;
  });

// One of Files' actions, as the visitor reaches it: the toolbar's tools on a
// desktop for New Folder and New File, the window's menu for the rest, and
// Actions on a phone.
const ACTIONS = { newFolder: 'New Folder', newFile: 'New File', rename: 'Rename', delete: 'Delete', reset: 'Reset my files…' } as const;
export async function act(page: Page, action: keyof typeof ACTIONS, phone = false): Promise<void> {
  if (phone) {
    await page.locator(`${FILES} .files-actions-button`).tap();
    await page.locator(`${FILES} .files-actions-item[data-action="${action}"]`).tap();
  } else if (action === 'newFolder' || action === 'newFile') {
    await page.locator(`${FILES} .files-new-${action === 'newFolder' ? 'folder' : 'file'}`).click();
  } else {
    await page.click('#menu-title-app');
    await page.locator('#os .menu[role="menu"]:visible .menu-item', { hasText: ACTIONS[action] }).click();
  }
  await settle(page);
}

// Types a name in the open name field and confirms it with Enter.
export async function nameIt(page: Page, name: string): Promise<void> {
  await page.locator(NAME_FIELD).fill(name);
  await page.locator(NAME_FIELD).press('Enter');
  await settle(page);
}

// A new entry in the folder shown, named.
export async function makeNamed(page: Page, kind: 'file' | 'folder', name: string, phone = false): Promise<void> {
  await act(page, kind === 'file' ? 'newFile' : 'newFolder', phone);
  await page.waitForSelector(NAME_FIELD);
  await nameIt(page, name);
}
