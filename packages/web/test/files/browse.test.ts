// Browsing the site's files (010-files-app US1, FR-002 to FR-004, FR-010):
// in both shells, the list holds what `ls` prints, in its order; folders are
// told apart by a glyph and a slash; every site entry says its kind and
// "Read only" in words; folders open, Up selects the folder left, Home goes
// home, and nothing above home is reachable.
import { describe, expect, test, vi } from 'vitest';
import { filesText } from '../../src/apps/files/files-text.ts';
import { settle } from '../helpers/shell.ts';
import { FILES, HOME, isPhone, LIST, lsOf, names, openEntry, openFilesPage, optionName, place, row, ROW, SHELLS } from '../helpers/files.ts';

vi.setConfig({ testTimeout: 120_000 });

const UP = `${FILES} .files-up`;

describe.each(SHELLS)('in the %s shell', (_, shell) => {
  const phone = isPhone(shell);

  describe('010-files-app-FR-002: Files lists what `ls` lists, in its order, folders told apart by more than color', () => {
    test('~ and ~/work list the names `ls ~` and `ls ~/work` print, in order', async () => {
      const page = await openFilesPage(shell);
      expect(await names(page)).toEqual(await lsOf('~'));
      await openEntry(page, `${HOME}/work`, phone);
      expect(await names(page)).toEqual(await lsOf('~/work'));
    });

    test('a folder shows the folder glyph and a trailing slash; a file shows neither', async () => {
      const page = await openFilesPage(shell);
      const work = page.locator(row(`${HOME}/work`));
      expect(await work.locator('.files-name').textContent()).toBe('work/');
      expect(await work.locator('svg.files-glyph-folder').count()).toBe(1);
      const readme = page.locator(row(`${HOME}/readme`));
      expect(await readme.locator('.files-name').textContent()).toBe('readme');
      expect(await readme.locator('svg.files-glyph-folder').count()).toBe(0);
    });
  });

  describe('010-files-app-FR-004: each entry says its kind in words, and every site entry "Read only"', () => {
    test('kinds and read only in words, in every row at ~', async () => {
      const page = await openFilesPage(shell);
      const rows = await page.locator(ROW).evaluateAll((list) => list.map((item) => ({ name: item.querySelector('.files-name')?.textContent, kind: item.querySelector('.files-kind')?.textContent, mark: item.querySelector('.files-mark')?.textContent, path: item.getAttribute('data-path')! })));
      const expected: Record<string, string> = { 'cv.json': 'CV', about: 'CV', contact: 'CV', 'work/': 'Folder', 'projects/': 'Folder', skills: 'CV', 'education/': 'Folder', languages: 'CV', interests: 'CV', readme: 'Text', 'specs/': 'Folder' };
      expect(rows.map((item) => item.name)).toEqual(Object.keys(expected));
      for (const item of rows) {
        expect(item.kind, item.name!).toBe(expected[item.name!]);
        expect(item.mark, item.name!).toBe(filesText.readOnly);
        // The option's name is its text in the order shown (WCAG 2.5.3, FR-036, 004 FR-027).
        expect(await optionName(page, row(item.path)), item.name!).toBe(`${item.name!.replace(/\/$/, '')} ${expected[item.name!]} Read only`);
      }
    });
  });

  describe('010-files-app-FR-010: opening a folder shows it in Files', () => {
    test('Enter on work, or a tap on a phone, opens it', async () => {
      const page = await openFilesPage(shell);
      if (phone) await page.locator(row(`${HOME}/work`)).tap();
      else {
        for (let step = 0; step < 3; step += 1) await page.keyboard.press('ArrowDown');
        expect(await page.locator(`${ROW}[aria-selected="true"]`).getAttribute('data-path')).toBe(`${HOME}/work`);
        await page.keyboard.press('Enter');
      }
      await settle(page);
      expect(await place(page)).toBe('~/work');
    });
  });

  describe('010-files-app-FR-003: the place reads as the prompt, Up selects the folder left, Home goes home, nothing above home', () => {
    test('~/work has a path button per level; Up returns to ~ with work selected', async () => {
      const page = await openFilesPage(shell);
      await openEntry(page, `${HOME}/work`, phone);
      expect(await page.locator(`${FILES} .files-place .files-place-level`).allTextContents()).toEqual(['~', 'work']);
      expect(await page.locator(`${FILES} .files-place [aria-current="location"]`).textContent()).toBe('work');
      await page.locator(UP).click();
      await settle(page);
      expect(await place(page)).toBe('~');
      expect(await page.locator(`${ROW}[aria-selected="true"]`).getAttribute('data-path')).toBe(`${HOME}/work`);
    });

    test('Home goes to ~ from ~/specs, from the menu on desktop and the place on both', async () => {
      const page = await openFilesPage(shell);
      await openEntry(page, `${HOME}/specs`, phone);
      expect(await place(page)).toBe('~/specs');
      await page.locator(`${FILES} .files-place-level[data-path="${HOME}"]`).click();
      await settle(page);
      expect(await place(page)).toBe('~');
      if (!phone) {
        await openEntry(page, `${HOME}/specs`);
        await page.click('#menu-title-app');
        await page.locator('#os .menu[role="menu"]:visible .menu-item', { hasText: 'Home' }).click();
        await settle(page);
        expect(await place(page)).toBe('~');
      }
    });

    test('at ~ Up is disabled, and nothing above home is listed or reachable', async () => {
      const page = await openFilesPage(shell);
      expect(await page.locator(UP).getAttribute('aria-disabled')).toBe('true');
      // Playwright won't click a control that says it is disabled; a visitor's click still lands.
      await page.locator(UP).dispatchEvent('click');
      await settle(page);
      expect(await place(page)).toBe('~');
      expect(await page.locator(`${FILES} .files-place .files-place-level`).allTextContents()).toEqual(['~']);
      expect(await page.locator(LIST).evaluate((list) => [...list.querySelectorAll('[data-path]')].every((item) => item.getAttribute('data-path')!.startsWith('/home/guest/')))).toBe(true);
    });
  });
});
