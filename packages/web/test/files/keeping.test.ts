// Keeping the visitor's files (010-files-app US2, FR-020, FR-022, FR-027,
// FR-028) at 1440 px on the real build: what Files makes outlasts a reload
// and shows in a new page of the same browser; storage that can't keep says
// so in Files only; a kept name the site now holds moves aside and says so
// once; kept files that can't be read leave the site's files listed, every
// app working and Reset my files offered.
import { describe, expect, test, vi } from 'vitest';
import { filesText } from '../../src/apps/files/files-text.ts';
import { settle, waitForReady } from '../helpers/shell.ts';
import { DESKTOP, DIALOG, EDITOR, FILES, FILES_WINDOW, HOME, makeNamed, names, NOTICE, openFiles, openFilesPage, PREVIEW, row, seeded } from '../helpers/files.ts';

vi.setConfig({ testTimeout: 120_000 });

const SITE_HOME = ['cv.json', 'about', 'contact', 'work', 'projects', 'skills', 'education', 'languages', 'interests', 'readme', 'specs'];

describe('010-files-app-FR-020: files made in Files are kept in this browser', () => {
  test('a folder and a saved file are there after a reload and in a new page of the same browser', async () => {
    const page = await openFilesPage(DESKTOP);
    await makeNamed(page, 'folder', 'notes');
    await makeNamed(page, 'file', 'todo.txt');
    await page.locator(EDITOR).fill('Buy bread');
    await page.locator(`${PREVIEW} .files-save`).click();
    await settle(page);
    const url = page.url();
    await page.reload();
    await waitForReady(page);
    await openFiles(page);
    expect(await names(page)).toEqual([...SITE_HOME, 'notes', 'todo.txt']);
    const other = await page.context().newPage();
    await other.goto(url);
    await waitForReady(other);
    await openFiles(other);
    expect(await names(other)).toEqual([...SITE_HOME, 'notes', 'todo.txt']);
    await other.locator(row(`${HOME}/todo.txt`)).dblclick();
    await settle(other);
    expect(await other.locator(EDITOR).inputValue()).toBe('Buy bread');
  });
});

describe("010-files-app-FR-022: a browser that can't keep them still lets the visitor work, and says so in Files only", () => {
  test('with setItem throwing, a file is made, and D13 shows inside Files and nowhere else', async () => {
    const page = await openFilesPage({
      ...DESKTOP,
      beforeGoto: async (target) =>
        void (await target.addInitScript(() => {
          const set = Storage.prototype.setItem;
          Storage.prototype.setItem = function (key: string, value: string) {
            if (key.startsWith('cv-files')) throw new DOMException('full', 'QuotaExceededError');
            return set.call(this, key, value);
          };
        })),
    });
    await makeNamed(page, 'file', 'todo.txt');
    expect(await names(page)).toEqual([...SITE_HOME, 'todo.txt']);
    expect(await page.locator(`${NOTICE} .files-notice-text`).textContent()).toBe(filesText.notKept);
    expect(await page.locator(NOTICE).getAttribute('data-req')).toBe('010-files-app-FR-022');
    expect(await page.evaluate((words) => [...document.querySelectorAll('#os *')].filter((element) => element.children.length === 0 && element.textContent === words).map((element) => element.closest('.files') !== null), filesText.notKept)).toEqual([true]);
  });
});

describe('010-files-app-FR-027: a kept name the site now holds moves aside, and Files says so once', () => {
  test('a kept ~/Work folder with a file is listed as Work-2, D14 shows once and not at the next open', async () => {
    const page = await openFilesPage(seeded(DESKTOP, [{ path: `${HOME}/Work`, kind: 'folder' }, { path: `${HOME}/Work/a.txt`, kind: 'file', text: 'a' }]));
    expect(await names(page)).toEqual([...SITE_HOME, 'Work-2']);
    expect(await page.locator(`${NOTICE} .files-notice-text`).textContent()).toBe('The site now has a work folder. Yours is now called Work-2.');
    expect(await page.locator(NOTICE).getAttribute('data-req')).toBe('010-files-app-FR-027');
    expect(await page.evaluate(() => localStorage.getItem('cv-files-renamed'))).toBe(null);
    await page.locator(`${FILES_WINDOW} .control-close`).click();
    await expect.poll(() => page.locator(FILES_WINDOW).count()).toBe(0);
    await openFiles(page);
    expect(await page.locator(NOTICE).count()).toBe(0);
    await page.reload();
    await waitForReady(page);
    await openFiles(page);
    expect(await page.locator(NOTICE).count()).toBe(0);
    expect(await names(page)).toEqual([...SITE_HOME, 'Work-2']);
  });
});

describe("010-files-app-FR-028: kept files that can't be read leave the site's files and every app working", () => {
  test('an unparseable key gives D15 with Reset my files over the site entries, and the other apps open', async () => {
    const page = await openFilesPage(seeded(DESKTOP, [], { [`cv-files:${HOME}/broken`]: '{not json' }));
    expect(await names(page)).toEqual(SITE_HOME);
    expect(await page.locator(`${NOTICE} .files-notice-text`).textContent()).toBe(filesText.unreadable);
    expect(await page.locator(NOTICE).getAttribute('data-req')).toBe('010-files-app-FR-028');
    for (const app of ['cv', 'terminal', 'playground']) {
      await page.locator(`#os .dock-item[data-app="${app}"]`).click();
      await expect.poll(() => page.locator(`#os .window[data-view="${app}"]`).count()).toBe(1);
    }
    await page.locator(`#os .dock-item[data-app="files"]`).click();
    await settle(page);
    await page.locator(NOTICE).getByRole('button', { name: filesText.resetAction, exact: true }).click();
    await page.locator(DIALOG).getByRole('button', { name: filesText.reset, exact: true }).click();
    await settle(page);
    expect(await page.locator(NOTICE).count()).toBe(0);
    expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('cv-files:')))).toEqual([]);
  });
});
