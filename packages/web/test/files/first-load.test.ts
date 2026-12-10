// Nothing of Files at first load (010-files-app FR-006, SC-008): at 1440 and
// 375 px the root requests no `files-`, `picker-` or `specs-` file and reads
// no `cv-files:` key; opening Files requests its bundle and style sheet once;
// opening a spec's file requests the spec text once in the visit.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { openShell, settle } from '../helpers/shell.ts';
import { FILES, HOME, isPhone, LIST, openEntry, openFiles, SHELLS } from '../helpers/files.ts';

vi.setConfig({ testTimeout: 120_000 });

// Records every storage key the page reads, from its first script on.
const RECORD_READS = () => {
  const reads: string[] = [];
  (window as unknown as { storageReads: string[] }).storageReads = reads;
  const getItem = Storage.prototype.getItem;
  Storage.prototype.getItem = function (key: string) {
    reads.push(key);
    return getItem.call(this, key);
  };
  const keyAt = Storage.prototype.key;
  Storage.prototype.key = function (index: number) {
    const key = keyAt.call(this, index);
    if (key !== null) reads.push(key);
    return key;
  };
};

// Every resource the page has requested, by its path.
const requested = (page: Page) => page.evaluate(() => performance.getEntriesByType('resource').map((entry) => new URL(entry.name).pathname));
const matching = async (page: Page, pattern: RegExp) => (await requested(page)).filter((name) => pattern.test(name));
const storageReads = (page: Page) => page.evaluate(() => (window as unknown as { storageReads: string[] }).storageReads.slice());

describe.each(SHELLS)('in the %s shell', (_, shell) => {
  const phone = isPhone(shell);

  describe('010-files-app-FR-006: a bundle that doesn’t load (design D22, P14)', () => {
    test("Files says it couldn't load, with Try again, which loads it; the rest of the shell still works", async () => {
      const page = await openShell(shell);
      await settle(page);
      await page.route(/\/assets\/files-[\da-f]+\.js$/, (route) => route.abort());
      if (phone) await page.locator('#os .home .app-icon[data-view="files"]').tap();
      else await page.locator('#os .dock-item[data-app="files"]').click();
      const failed = page.locator(`${FILES} .files-failed`);
      await failed.waitFor();
      expect((await failed.locator('p').textContent())?.trim()).toBe("Files couldn't load.");
      expect(await page.locator(`${FILES} .files-list`).count()).toBe(0);
      await page.unroute(/\/assets\/files-[\da-f]+\.js$/);
      await failed.getByRole('button', { name: 'Try again' }).click();
      await page.waitForSelector(LIST);
      expect(await failed.count()).toBe(0);
    });
  });

  describe('010-files-app-FR-006: nothing of Files loads before it is opened', () => {
    test("the root requests nothing of Files' and reads no kept file; Files' bundle loads once on opening; the spec text once in the visit", async () => {
      const page = await openShell({ ...shell, beforeGoto: async (target) => void (await target.addInitScript(RECORD_READS)) });
      await settle(page);
      await page.waitForTimeout(1_000);
      expect(await matching(page, /\/assets\/(?:files|picker|specs)-/)).toEqual([]);
      expect((await storageReads(page)).filter((key) => key.startsWith('cv-files'))).toEqual([]);

      await openFiles(page, phone);
      expect(await matching(page, /\/assets\/files-[\da-f]+\.js$/)).toHaveLength(1);
      expect(await matching(page, /\/assets\/files-[\da-f]+\.css$/)).toHaveLength(1);
      expect(await matching(page, /\/assets\/specs-/)).toEqual([]);

      await openEntry(page, `${HOME}/specs`, phone);
      await openEntry(page, `${HOME}/specs/005-os-shell`, phone);
      await expect.poll(() => matching(page, /\/assets\/specs-[\da-f]+\.json$/)).toHaveLength(1);
      if (phone) await page.locator('.files-back').tap();
      else await page.locator('.files-close-preview').click();
      await openEntry(page, `${HOME}/specs/006-terminal`, phone);
      await page.waitForTimeout(500);
      expect(await matching(page, /\/assets\/specs-[\da-f]+\.json$/)).toHaveLength(1);
      expect(await matching(page, /\/assets\/files-[\da-f]+\.js$/)).toHaveLength(1);
    });
  });
});
