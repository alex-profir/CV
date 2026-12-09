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
