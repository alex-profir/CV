// Making, renaming and deleting the visitor's own files, and Reset my files
// (012-files-app US2, FR-004, FR-026, FR-030 to FR-034), in both shells on
// the real build: new entries' names, the name field and its refusals, the
// delete and reset questions with their counts, and the site's entries that
// can't be changed.
import { describe, expect, test, vi } from 'vitest';
import { filesText } from '../../src/apps/files/files-text.ts';
import { settle } from '../helpers/shell.ts';
import { act, DIALOG, FILES, HOME, isPhone, kept, LIST, makeNamed, NAME_FIELD, names, NOTICE, openEntry, openFilesPage, row, ROW, seeded, SHELLS } from '../helpers/files.ts';

vi.setConfig({ testTimeout: 120_000 });

const SITE_HOME = ['cv.json', 'about', 'contact', 'work', 'projects', 'skills', 'education', 'languages', 'interests', 'readme', 'specs'];
const BACK = `${FILES} .files-back`;

describe.each(SHELLS)('in the %s shell', (_, shell) => {
  const phone = isPhone(shell);
  // Back to the list from the preview, where one view shows at a time.
  const toList = async (page: Awaited<ReturnType<typeof openFilesPage>>) => {
    if (phone && (await page.locator(BACK).isVisible())) {
      await page.locator(BACK).tap();
      await settle(page);
    }
  };

  describe('012-files-app-FR-030: New Folder and New File make untitled entries, selected, named in place', () => {
    test('New Folder makes `untitled folder` with its whole name selected; `notes` and Enter lists notes/ after the site', async () => {
      const page = await openFilesPage(shell);
      await act(page, 'newFolder', phone);
      await expect.poll(() => page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.className)).toBe('files-name-field');
      const field = await page.locator(NAME_FIELD).evaluate((input: HTMLInputElement) => ({ value: input.value, start: input.selectionStart, end: input.selectionEnd, label: input.getAttribute('aria-label') }));
      expect(field).toEqual({ value: 'untitled folder', start: 0, end: 'untitled folder'.length, label: filesText.nameField });
      expect(await page.locator(`${ROW}[aria-selected="true"]`).getAttribute('data-path')).toBe(`${HOME}/untitled folder`);
      await page.locator(NAME_FIELD).fill('notes');
      await page.locator(NAME_FIELD).press('Enter');
      await settle(page);
      expect(await names(page)).toEqual([...SITE_HOME, 'notes']);
      expect(await page.locator(`${row(`${HOME}/notes`)} .files-name`).textContent()).toBe('notes/');
      expect(await page.locator(row(`${HOME}/notes`)).getAttribute('data-first-visitor')).toBe('');
      expect(Object.keys(await kept(page))).toEqual([`${HOME}/notes`]);
    });

    test('New File makes `untitled`, then `untitled-2`; a file shows its size and time', async () => {
      const page = await openFilesPage(shell);
      await act(page, 'newFile', phone);
      expect(await page.locator(NAME_FIELD).inputValue()).toBe('untitled');
      await page.locator(NAME_FIELD).press('Escape');
      await settle(page);
      await toList(page);
      await act(page, 'newFile', phone);
      expect(await page.locator(NAME_FIELD).inputValue()).toBe('untitled-2');
      await page.locator(NAME_FIELD).press('Escape');
      await settle(page);
      await toList(page);
      expect(await names(page)).toEqual([...SITE_HOME, 'untitled', 'untitled-2']);
      const today = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(Date.now());
      expect(await page.locator(`${row(`${HOME}/untitled`)} .files-size`).textContent()).toBe('0 B');
      expect(await page.locator(`${row(`${HOME}/untitled`)} .files-time`).textContent()).toBe(today);
    });
  });

  describe('012-files-app-FR-031: a rename applies at once', () => {
    test('a file renamed is listed and kept under its new name only', async () => {
      const page = await openFilesPage(seeded(shell, [{ path: `${HOME}/a.txt`, kind: 'file', text: 'hi' }]));
      await page.locator(row(`${HOME}/a.txt`)).click();
      await settle(page);
      await toList(page);
      await act(page, 'rename', phone);
      expect(await page.locator(NAME_FIELD).inputValue()).toBe('a.txt');
      await page.locator(NAME_FIELD).fill('b.txt');
      await page.locator(NAME_FIELD).press('Enter');
      await settle(page);
      expect(await names(page)).toEqual([...SITE_HOME, 'b.txt']);
      expect(await kept(page)).toEqual({ [`${HOME}/b.txt`]: expect.objectContaining({ kind: 'file', text: 'hi' }) });
    });
  });

  describe('012-files-app-FR-033: a refused name says why under the field and keeps what was typed', () => {
    test('empty, dots, a slash, 256 characters and a taken name are each refused in words', async () => {
      const page = await openFilesPage(shell);
      await act(page, 'newFile', phone);
      const cases: [string, string][] = [
        ['', filesText.refusals.empty],
        ['..', filesText.refusals.dots],
        ['a/b', filesText.refusals.slash],
        ['x'.repeat(256), filesText.refusals.long],
        ['Readme', filesText.refusals.taken.replace('{name}', 'Readme')],
      ];
      for (const [typed, words] of cases) {
        await page.locator(NAME_FIELD).fill(typed);
        await page.locator(NAME_FIELD).press('Enter');
        await settle(page);
        const shown = await page.locator(NAME_FIELD).evaluate((input: HTMLInputElement) => ({ value: input.value, invalid: input.getAttribute('aria-invalid'), described: document.getElementById(input.getAttribute('aria-describedby') ?? '')?.textContent }));
        expect(shown, typed).toEqual({ value: typed, invalid: 'true', described: words });
      }
      expect(Object.keys(await kept(page))).toEqual([`${HOME}/untitled`]);
    });
  });

  describe('012-files-app-FR-032: delete asks first, counting all a folder holds, and removes all of it', () => {
    test('deleting notes, which holds a file and a folder with a file, asks with 3 items and removes them all', async () => {
      const seeds = [
        { path: `${HOME}/notes`, kind: 'folder' as const },
        { path: `${HOME}/notes/a.txt`, kind: 'file' as const, text: 'a' },
        { path: `${HOME}/notes/sub`, kind: 'folder' as const },
        { path: `${HOME}/notes/sub/b.txt`, kind: 'file' as const, text: 'b' },
        { path: `${HOME}/keep.txt`, kind: 'file' as const, text: 'k' },
      ];
      const page = await openFilesPage(seeded(shell, seeds));
      if (phone) {
        // A tap opens a folder; Up comes back with it selected.
        await openEntry(page, `${HOME}/notes`, true);
        await page.locator(`${FILES} .files-up`).tap();
      } else await page.locator(row(`${HOME}/notes`)).click();
      await settle(page);
      await act(page, 'delete', phone);
      const dialog = page.locator(DIALOG);
      expect(await dialog.locator('h2').textContent()).toBe('Delete notes?');
      expect(await dialog.locator('p').textContent()).toBe('notes holds 3 items. They are deleted for good, and Files has no trash.');
      expect(await page.evaluate(() => document.activeElement?.textContent)).toBe(filesText.keepIt);
      await dialog.getByRole('button', { name: filesText.delete, exact: true }).click();
      await settle(page);
      expect(await page.locator(DIALOG).count()).toBe(0);
      expect(await names(page)).toEqual([...SITE_HOME, 'keep.txt']);
      expect(Object.keys(await kept(page))).toEqual([`${HOME}/keep.txt`]);
    });
  });

  describe('012-files-app-FR-026: Reset my files asks with what it removes, and leaves the site and the Playground', () => {
    test('2 folders and 3 files are counted, then only the site is listed and cv-playground is untouched', async () => {
      const playground = JSON.stringify({ format: 1, code: 'console.log(1)', options: {} });
      const seeds = [
        { path: `${HOME}/a`, kind: 'folder' as const },
        { path: `${HOME}/a/one.txt`, kind: 'file' as const },
        { path: `${HOME}/b`, kind: 'folder' as const },
        { path: `${HOME}/two.txt`, kind: 'file' as const },
        { path: `${HOME}/three.ts`, kind: 'file' as const },
      ];
      const page = await openFilesPage(seeded(shell, seeds, { 'cv-playground': playground }));
      await act(page, 'reset', phone);
      expect(await page.locator(`${DIALOG} p`).textContent()).toBe("This removes the 2 folders and 3 files you made, in every app. The site's own files stay. The Playground's code is not touched.");
      await page.locator(DIALOG).getByRole('button', { name: filesText.reset, exact: true }).click();
      await settle(page);
      expect(await names(page)).toEqual(SITE_HOME);
      expect(await kept(page)).toEqual({});
      expect(await page.evaluate(() => localStorage.getItem('cv-playground'))).toBe(playground);
    });
  });

  describe("012-files-app-FR-034 and 012-files-app-FR-004: the site's entries can't be changed, and say so", () => {
    test('in work New Folder and New File are disabled and say why; a site entry has no Rename, Delete or editor', async () => {
      const page = await openFilesPage(shell);
      await openEntry(page, `${HOME}/work`, phone);
      const why = "work is part of the site and can't be changed.";
      if (phone) {
        await page.locator(`${FILES} .files-actions-button`).tap();
        const items = page.locator(`${FILES} .files-actions-item`);
        expect(await items.evaluateAll((list) => list.map((item) => [item.getAttribute('data-action'), item.getAttribute('aria-disabled')]))).toEqual([
          ['newFolder', 'true'],
          ['newFile', 'true'],
          ['rename', 'true'],
          ['delete', 'true'],
          ['reset', 'false'],
        ]);
        await page.locator(`${FILES} .files-actions-item[data-action="newFolder"]`).dispatchEvent('click');
      } else {
        for (const tool of ['.files-new-folder', '.files-new-file']) expect(await page.locator(`${FILES} ${tool}`).getAttribute('aria-disabled')).toBe('true');
        await page.locator(row(`${HOME}/work/moredevs`)).click();
        await page.click('#menu-title-app');
        const items = await page.locator('#os .menu[role="menu"]:visible .menu-item').evaluateAll((list) => list.map((item) => [item.querySelector('.label')?.textContent?.trim(), item.querySelector('.keys')?.textContent ?? '', item.getAttribute('aria-disabled') === 'true'] as const));
        expect(items.filter(([, , off]) => off).map(([label]) => label)).toEqual(expect.arrayContaining(['New Folder', 'New File', 'Rename', 'Delete']));
        // D16's keys (research R13), shown beside their items.
        const keys = new Map(items.map(([label, shown]) => [label, shown]));
        expect([keys.get('New Folder'), keys.get('Rename'), keys.get('Delete')]).toEqual(['', 'F2', 'Delete']);
        expect(keys.get('Up')).toMatch(/^(Cmd|Alt)\+↑$/);
        await page.keyboard.press('Escape');
        await page.locator(`${FILES} .files-new-folder`).dispatchEvent('click');
      }
      await settle(page);
      expect(await page.locator(`${NOTICE} .files-notice-text`).textContent()).toBe(why);
      expect(await page.locator(NOTICE).getAttribute('data-req')).toBe('012-files-app-FR-034');
      expect(await page.locator(LIST).locator('[role="option"]').count()).toBe(2);
      await page.locator(`${FILES} .files-place-level[data-path="${HOME}"]`).click();
      await settle(page);
      await openEntry(page, `${HOME}/readme`, phone);
      expect(await page.locator(`${FILES} .files-preview textarea`).count()).toBe(0);
      expect(await page.locator(`${FILES} .files-save`).count()).toBe(0);
    });
  });
});
