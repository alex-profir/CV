// One set of files for the Terminal and Files (012-files-app US3, FR-020,
// FR-024, FR-031, FR-040) on the built site, at 1440 px with both open: what
// a line, vim or a running program changes shows in Files without a refresh;
// what Files makes, saves and renames, the Terminal reads; closing the
// Terminal keeps home's files and empties /tmp, as a reload does; Reset my
// files leaves the Terminal with the site's entries at ~.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { settle, waitForReady } from '../helpers/shell.ts';
import { act, DESKTOP, DIALOG, EDITOR, HOME, lsOf, makeNamed, nameIt, openFilesPage, PREVIEW, row } from '../helpers/files.ts';
import { filesText } from '../../src/apps/files/files-text.ts';
import { engine } from '../helpers/playground.ts';
import { running, startLine, writeFile } from '../helpers/program.ts';
import { COMMAND_LINE, openTerminal, runCount, runGroup, typeLine, vimEntry, vimView } from '../helpers/terminal.ts';

vi.setConfig({ testTimeout: 120_000 });

const TERMINAL_WINDOW = '#os .window[data-view="terminal"]';

// Files, then the Terminal in front of it.
async function bothOpen(): Promise<Page> {
  const page = await openFilesPage({ ...DESKTOP, engine: engine() });
  await openTerminal(page, 'desktop');
  return page;
}

const filesInFront = async (page: Page) => {
  await page.locator('#os .dock-item[data-app="files"]').click();
  await settle(page);
};

// What a line prints.
const output = async (page: Page, line: string) => {
  const run = await runGroup(page, line);
  const out = run.locator('.run-output');
  return (await out.count()) === 0 ? '' : (await out.innerText()).trim();
};
const lsNames = async (page: Page, path = '') => (await output(page, `ls ${path}`)).split(/\s+/).filter((name) => name !== '').map((name) => name.replace(/\/$/, ''));

const listed = (page: Page, path: string) => page.locator(row(path)).count();

describe('012-files-app-FR-020, 012-files-app-FR-024 and 012-files-app-FR-031: the Terminal and Files show one set of files, each change in the other at once', () => {
  test('`echo` is listed in Files without a refresh; a file saved in Files shows in `ls` and `cat`; renamed in Files, `cat` reads it by its new name', async () => {
    const page = await bothOpen();
    await typeLine(page, 'echo hi > hello.txt');
    await expect.poll(() => listed(page, `${HOME}/hello.txt`)).toBe(1);

    await filesInFront(page);
    await makeNamed(page, 'file', 'made.txt');
    await page.locator(EDITOR).focus();
    await page.keyboard.type('from Files');
    await page.locator(`${PREVIEW} .files-save`).click();
    await settle(page);
    expect(await lsNames(page)).toContain('made.txt');
    expect(await output(page, 'cat made.txt')).toBe('from Files');

    await filesInFront(page);
    await page.locator(row(`${HOME}/hello.txt`)).click();
    await act(page, 'rename');
    await nameIt(page, 'greeting.txt');
    expect(await output(page, 'cat greeting.txt')).toBe('hi');
    expect(await lsNames(page)).not.toContain('hello.txt');
  });

  test("`mkdir`, `mv`, `rm` and vim's `:w` each show in Files", async () => {
    const page = await bothOpen();
    await typeLine(page, 'mkdir drafts');
    await expect.poll(() => listed(page, `${HOME}/drafts`)).toBe(1);
    await typeLine(page, 'echo one > one.txt');
    await typeLine(page, 'mv one.txt drafts/two.txt');
    await expect.poll(() => listed(page, `${HOME}/one.txt`)).toBe(0);
    await filesInFront(page);
    await page.locator(row(`${HOME}/drafts`)).dblclick();
    await settle(page);
    expect(await listed(page, `${HOME}/drafts/two.txt`)).toBe(1);
    await typeLine(page, 'rm drafts/two.txt');
    await expect.poll(() => listed(page, `${HOME}/drafts/two.txt`)).toBe(0);
    await typeLine(page, 'vim drafts/notes.txt');
    await vimView(page).waitFor();
    await page.locator('.terminal section.vim .vim-text').focus();
    await page.keyboard.type('iship it');
    await page.keyboard.press('Escape');
    await vimEntry(page, ':', 'w');
    await expect.poll(() => listed(page, `${HOME}/drafts/notes.txt`)).toBe(1);
    await vimEntry(page, ':', 'q');
    await page.waitForSelector(COMMAND_LINE, { state: 'visible' });
    await filesInFront(page);
    await page.locator(row(`${HOME}/drafts/notes.txt`)).dblclick();
    await settle(page);
    expect(await page.locator(EDITOR).inputValue()).toBe('ship it\n');
  });

  test('a `node` program writing a file in a loop shows it in Files while it still runs', async () => {
    const page = await bothOpen();
    await writeFile(page, 'loop.js', "const fs = require('fs');\nlet n = 0;\nconst t = setInterval(() => { fs.writeFileSync('count.txt', String(++n)); if (n === 40) clearInterval(t); }, 250);\n");
    await startLine(page, 'node loop.js');
    await page.waitForSelector(row(`${HOME}/count.txt`), { state: 'attached', timeout: 8_000 });
    expect(await running(page)).toBe(true);
  });
});

describe('012-files-app-FR-040: the visitor\'s home outlives the Terminal; /tmp, the output and the history don\'t', () => {
  test('closing and reopening the Terminal keeps home\'s files and empties /tmp, the output and the history', async () => {
    const page = await bothOpen();
    await typeLine(page, 'echo kept > kept.txt');
    await typeLine(page, 'echo gone > /tmp/gone.txt');
    await page.locator(`${TERMINAL_WINDOW} .control-close`).click();
    await expect.poll(() => page.locator(TERMINAL_WINDOW).count()).toBe(0);
    await settle(page);
    await openTerminal(page, 'desktop');
    expect(await runCount(page)).toBe(0);
    await page.locator(COMMAND_LINE).focus();
    await page.keyboard.press('ArrowUp');
    expect(await page.locator(COMMAND_LINE).inputValue()).toBe('');
    expect(await output(page, 'cat kept.txt')).toBe('kept');
    expect(await lsNames(page, '/tmp')).toEqual([]);
  });

  test('a reload empties /tmp and keeps home', async () => {
    const page = await bothOpen();
    await typeLine(page, 'echo kept > kept.txt');
    await typeLine(page, 'echo gone > /tmp/gone.txt');
    await page.reload();
    await waitForReady(page);
    await openTerminal(page, 'desktop');
    expect(await output(page, 'cat kept.txt')).toBe('kept');
    expect(await lsNames(page, '/tmp')).toEqual([]);
  });
});

describe('012-files-app-FR-024: Reset my files with the Terminal in a visitor\'s folder', () => {
  test('leaves `ls ~` with the site\'s entries only and the prompt at ~', async () => {
    const page = await bothOpen();
    await typeLine(page, 'mkdir mine');
    await typeLine(page, 'cd mine');
    await typeLine(page, 'echo x > x.txt');
    expect((await page.locator(`${TERMINAL_WINDOW} .window-title`).textContent())?.trim()).toBe('Terminal — ~/mine');
    await filesInFront(page);
    await act(page, 'reset');
    await page.locator(DIALOG).getByRole('button', { name: filesText.reset, exact: true }).click();
    await settle(page);
    expect(await lsNames(page, '~')).toEqual(await lsOf(HOME));
    expect(await output(page, 'pwd')).toBe(HOME);
    expect((await page.locator(`${TERMINAL_WINDOW} .window-title`).textContent())?.trim()).toBe('Terminal — ~');
  });
});
