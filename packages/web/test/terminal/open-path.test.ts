// `open` with files and paths on the built site (012-files-app FR-041,
// contracts/terminal.md): `open files`, `open .` from ~/work, `open ./about`
// and `open about` open what the table says, in both shells and the pocket
// terminal, with Files or the CV app coming to the front.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { resume } from '@cv/content';
import { frontWindow, settle } from '../helpers/shell.ts';
import { openTerminalPage, runGroup, SHELL_PAGE, typeLine } from '../helpers/terminal.ts';
import type { TerminalShell } from '../helpers/terminal.ts';

vi.setConfig({ testTimeout: 120_000 });

type Case = { name: string; shell: TerminalShell; size?: { width: number; height: number } };
const CASES: readonly Case[] = [
  { name: 'desktop', shell: 'desktop' },
  { name: 'mobile', shell: 'mobile' },
  { name: 'pocket landscape', shell: 'mobile', size: { width: 812, height: 375 } },
];

// Where an app shows: a window on desktop, full screen on a phone.
const view = (shell: TerminalShell, id: string) => (shell === 'desktop' ? `#os .window[data-view="${id}"]` : `#os .full-screen[data-view="${id}"]`);

// What is in front: the front window, or the full-screen view shown.
const inFront = (page: Page, shell: TerminalShell) => (shell === 'desktop' ? frontWindow(page) : page.evaluate(() => [...document.querySelectorAll<HTMLElement>('#os .full-screen[data-view]')].find((element) => element.checkVisibility())?.dataset['view'] ?? null));

const run = async (page: Page, shell: TerminalShell, line: string) => {
  if (shell === 'desktop') await runGroup(page, line);
  else await typeLine(page, line);
  await settle(page);
};

// Back to the Terminal, as the visitor would.
const terminalAgain = async (page: Page, shell: TerminalShell) => {
  if (shell === 'desktop') await page.locator('#os .dock-item[data-app="terminal"]').click();
  else {
    await page.locator('#os .full-screen[data-view]:visible').getByRole('button', { name: 'Home' }).tap();
    await page.locator('#os .home .app-icon[data-view="terminal"]').tap();
  }
  await page.waitForSelector('.terminal input.command-line', { state: 'visible' });
  await settle(page);
};

describe.each(CASES)('012-files-app-FR-041 in the $name shell', ({ shell, size }) => {
  const open = () => openTerminalPage(shell, size === undefined ? {} : { ...SHELL_PAGE[shell], ...size });

  test('`open files` opens Files at ~ in front; `open .` from ~/work shows ~/work', async () => {
    const page = await open();
    await run(page, shell, 'open files');
    await page.locator(`${view(shell, 'files')} .files-list[role="listbox"]`).waitFor();
    expect(await inFront(page, shell)).toBe('files');
    expect(await page.locator(`${view(shell, 'files')} .files-place .files-place-level`).allTextContents()).toEqual(['~']);
    await terminalAgain(page, shell);
    await run(page, shell, 'cd work');
    await run(page, shell, 'open .');
    await expect.poll(() => page.locator(`${view(shell, 'files')} .files-place .files-place-level`).allTextContents()).toEqual(['~', 'work']);
    expect(await inFront(page, shell)).toBe('files');
  });

  test('`open ./about` opens the CV app at the basics; `open about` About this site', async () => {
    const page = await open();
    await run(page, shell, 'open ./about');
    await page.locator(`${view(shell, 'cv')} .cv-app`).waitFor();
    expect(await inFront(page, shell)).toBe('cv');
    await expect.poll(() => page.evaluate(() => document.activeElement?.textContent?.trim())).toBe(resume.basics!.name);
    await terminalAgain(page, shell);
    await run(page, shell, 'open about');
    await page.locator(view(shell, 'about')).waitFor();
    expect(await inFront(page, shell)).toBe('about');
  });
});
