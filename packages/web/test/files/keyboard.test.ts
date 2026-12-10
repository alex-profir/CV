// Files with a keyboard (010-files-app US5, FR-007, FR-035; research R13) at
// 1440 px: the shell's shortcuts still work with focus in the list, the name
// field, the editor and a dialog; research R13's keys each do what its table
// says; the tools and the menu reach what has no key; focus always shows;
// Tab leaves the editor.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { siteText } from '../../src/site-text.ts';
import { focusIndicator, settle } from '../helpers/shell.ts';
import { DESKTOP, DIALOG, EDITOR, FILES, HOME, LIST, NAME_FIELD, openFilesPage, place, row, seeded } from '../helpers/files.ts';

vi.setConfig({ testTimeout: 120_000 });

const SEEDS = [
  { path: `${HOME}/notes`, kind: 'folder' as const },
  { path: `${HOME}/notes/todo.txt`, kind: 'file' as const, text: 'Buy bread' },
  { path: `${HOME}/a.txt`, kind: 'file' as const, text: 'one' },
  { path: `${HOME}/b.txt`, kind: 'file' as const, text: 'two' },
];

const open = () => openFilesPage(seeded(DESKTOP, SEEDS));
const mac = (page: Page) => page.evaluate(() => /Mac|iPhone|iPad/.test(navigator.platform));
const selected = (page: Page) => page.locator(`${LIST} [role="option"][aria-selected="true"]`).getAttribute('data-path');
const focusIn = (page: Page, selector: string) => page.evaluate((within) => document.activeElement?.closest(within) !== null, selector);

// Selects a row with the keyboard: focus in the list, then Down until it is.
async function select(page: Page, path: string): Promise<void> {
  await page.locator(LIST).focus();
  await page.keyboard.press('Home');
  for (let step = 0; step < 40 && (await selected(page)) !== path; step += 1) await page.keyboard.press('ArrowDown');
  expect(await selected(page)).toBe(path);
}

// Alt+Shift+M takes focus to the menu bar and Alt+Shift+D to the dock, from
// where focus is now (005 FR-025, FR-026).
async function shellKeysWork(page: Page, from: string, back: () => Promise<void>): Promise<void> {
  await settle(page);
  await back();
  await page.keyboard.press('Alt+Shift+M');
  await expect.poll(() => focusIn(page, '#os .menu-bar'), { message: `${from}: Alt+Shift+M` }).toBe(true);
  await page.keyboard.press('Escape');
  await back();
  await page.keyboard.press('Alt+Shift+D');
  await expect.poll(() => focusIn(page, '#os .dock'), { message: `${from}: Alt+Shift+D` }).toBe(true);
  await back();
}

describe('010-files-app-FR-007: the shell\'s shortcuts work wherever focus is in Files', () => {
  test('from the list, the name field, the editor and a dialog', async () => {
    const page = await open();
    const list = async () => page.locator(LIST).focus();
    await list();
    await shellKeysWork(page, 'the list', list);

    await select(page, `${HOME}/a.txt`);
    await page.keyboard.press('F2');
    await page.waitForSelector(NAME_FIELD);
    const field = async () => page.locator(NAME_FIELD).focus();
    await shellKeysWork(page, 'the name field', field);
    await page.locator(NAME_FIELD).press('Escape');

    await select(page, `${HOME}/a.txt`);
    await page.keyboard.press('Enter');
    await page.waitForSelector(EDITOR);
    const editor = async () => page.locator(EDITOR).focus();
    await editor();
    await shellKeysWork(page, 'the editor', editor);

    await select(page, `${HOME}/b.txt`);
    await page.keyboard.press('Delete');
    await page.waitForSelector(DIALOG);
    const dialog = async () => page.locator(`${DIALOG} button`).first().focus();
    await dialog();
    await shellKeysWork(page, 'a dialog', dialog);
  });
});

describe('010-files-app-FR-035: research R13\'s keys', () => {
  test('Up, Down, Home and End move; Enter opens a folder; Backspace and the Up chord go up', async () => {
    const page = await open();
    await page.locator(LIST).focus();
    // The visitor's entries after the site's, in code unit order.
    await page.keyboard.press('End');
    expect(await selected(page)).toBe(`${HOME}/notes`);
    await page.keyboard.press('ArrowUp');
    expect(await selected(page)).toBe(`${HOME}/b.txt`);
    await page.keyboard.press('Home');
    const first = await selected(page);
    await page.keyboard.press('ArrowDown');
    expect(await selected(page)).not.toBe(first);
    await select(page, `${HOME}/notes`);
    await page.keyboard.press('Enter');
    await expect.poll(() => place(page)).toBe('~/notes');
    await page.keyboard.press('Backspace');
    await expect.poll(() => place(page)).toBe('~');
    await select(page, `${HOME}/notes`);
    await page.keyboard.press('Enter');
    await expect.poll(() => place(page)).toBe('~/notes');
    await page.keyboard.press((await mac(page)) ? 'Meta+ArrowUp' : 'Alt+ArrowUp');
    await expect.poll(() => place(page)).toBe('~');
  });

  test('F2 renames, Enter confirms and Escape keeps the name; Delete and Cmd+Backspace ask, Escape answers safely', async () => {
    const page = await open();
    await select(page, `${HOME}/a.txt`);
    await page.keyboard.press('F2');
    await page.locator(NAME_FIELD).fill('kept.txt');
    await page.locator(NAME_FIELD).press('Escape');
    await expect.poll(() => page.locator(row(`${HOME}/a.txt`)).count()).toBe(1);
    await select(page, `${HOME}/a.txt`);
    await page.keyboard.press('F2');
    await page.locator(NAME_FIELD).fill('c.txt');
    await page.locator(NAME_FIELD).press('Enter');
    await expect.poll(() => page.locator(row(`${HOME}/c.txt`)).count()).toBe(1);

    await select(page, `${HOME}/b.txt`);
    await page.keyboard.press('Delete');
    await page.waitForSelector(DIALOG);
    await page.keyboard.press('Escape');
    await page.waitForSelector(DIALOG, { state: 'detached' });
    expect(await focusIn(page, LIST)).toBe(true);
    if (await mac(page)) {
      await page.keyboard.press('Meta+Backspace');
      await page.waitForSelector(DIALOG);
      await page.keyboard.press('Escape');
      await page.waitForSelector(DIALOG, { state: 'detached' });
    }
    expect(await page.locator(row(`${HOME}/b.txt`)).count()).toBe(1);
  });

  test('Cmd+S, or Ctrl+S, saves in the editor, and Tab leaves it', async () => {
    const page = await open();
    await select(page, `${HOME}/a.txt`);
    await page.keyboard.press('Enter');
    await page.locator(EDITOR).focus();
    await page.locator(EDITOR).evaluate((editor: HTMLTextAreaElement) => editor.setSelectionRange(editor.value.length, editor.value.length));
    await page.keyboard.type(' more');
    await page.keyboard.press((await mac(page)) ? 'Meta+S' : 'Control+S');
    await expect.poll(() => page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? '{}') as { text?: string }).text, `cv-files:${HOME}/a.txt`)).toBe('one more');
    await page.locator(EDITOR).focus();
    await page.keyboard.press('Tab');
    expect(await focusIn(page, EDITOR)).toBe(false);
  });
});

describe('010-files-app-FR-035: what has no key is reached by Tab and the menu, and focus always shows', () => {
  test('New Folder and New File by Tab, Home and Reset my files in the menu; the list, a tool, the editor and a dialog button show their focus', async () => {
    const page = await open();
    const reached: string[] = [];
    await page.locator(LIST).focus();
    for (let step = 0; step < 12; step += 1) {
      await page.keyboard.press('Shift+Tab');
      const name = await page.evaluate(() => document.activeElement?.className ?? '');
      if (name.includes('files-new-folder')) reached.push('newFolder');
      if (name.includes('files-new-file')) reached.push('newFile');
    }
    expect(reached).toEqual(expect.arrayContaining(['newFolder', 'newFile']));

    await page.click('#menu-title-app');
    const items = await page.locator('#os .menu[role="menu"]:visible .menu-item .label').allTextContents();
    expect(items).toEqual(expect.arrayContaining([siteText.files.menu.home, siteText.files.menu.reset]));
    await page.keyboard.press('Escape');

    // Each reached by the keyboard, as a focus ring shows only then.
    const shows = async (what: string) => {
      const indicator = await focusIndicator(page);
      expect(indicator.ok, `${what}: ${JSON.stringify(indicator)}`).toBe(true);
    };
    await page.locator(LIST).focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    expect(await page.evaluate((list) => document.activeElement?.matches(list), LIST)).toBe(true);
    await shows('the list');
    await page.keyboard.press('Shift+Tab');
    expect(await focusIn(page, `${FILES} .files-toolbar`)).toBe(true);
    await shows('a tool');
    await select(page, `${HOME}/a.txt`);
    await page.keyboard.press('Enter');
    await page.waitForSelector(EDITOR);
    for (let step = 0; step < 12 && !(await focusIn(page, EDITOR)); step += 1) await page.keyboard.press('Tab');
    expect(await focusIn(page, EDITOR)).toBe(true);
    await shows('the editor');
    await select(page, `${HOME}/b.txt`);
    await page.keyboard.press('Delete');
    await page.waitForSelector(DIALOG);
    await settle(page);
    await shows("the dialog's safe button");
  });
});
