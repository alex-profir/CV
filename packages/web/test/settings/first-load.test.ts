// Nothing of Settings at first load (012-settings US1, FR-001, research R1):
// in both shells the root requests no `settings-` file until Settings is
// opened, then its bundle and style sheet once; a bundle that fails to load
// says so with Try again, and the applied settings stay.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { siteText } from '../../src/site-text.ts';
import { openShell, settle } from '../helpers/shell.ts';
import { DOCK_ITEM, HOME_ICON, isPhone, openSettings, record, rootSettings, seededSettings, SETTINGS, SHELLS } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

const requested = (page: Page) => page.evaluate(() => performance.getEntriesByType('resource').map((entry) => new URL(entry.name).pathname));
const settingsFiles = async (page: Page) => (await requested(page)).filter((name) => /\/assets\/settings-/.test(name)).map((name) => name.replace(/-[\w-]{8}\./, '.'));

describe.each(SHELLS)('in the %s shell', (_, shell) => {
  const phone = isPhone(shell);

  describe('012-settings-FR-001: nothing of Settings loads before it is opened', () => {
    test('no settings- request at first load; opening loads its script and style sheet once', async () => {
      const page = await openShell(shell);
      await settle(page);
      await page.waitForTimeout(1_000);
      expect(await settingsFiles(page)).toEqual([]);
      await openSettings(page, phone);
      expect((await settingsFiles(page)).sort()).toEqual(['/assets/settings.css', '/assets/settings.js']);
    });

    test("a bundle that doesn't load says Settings couldn't load, with Try again, and the kept Ocean stays applied", async () => {
      const page = await openShell(seededSettings(shell, record({ palette: 'ocean' })));
      await settle(page);
      await page.route(/\/assets\/settings-[\w-]+\.js$/, (route) => route.abort());
      if (phone) await page.locator(HOME_ICON).tap();
      else await page.locator(DOCK_ITEM).click();
      const failed = page.locator(`${SETTINGS} .files-failed`);
      await failed.waitFor();
      expect((await failed.locator('p').textContent())?.trim()).toBe(siteText.settings.failed);
      expect((await rootSettings(page)).palette).toBe('ocean');
      await page.unroute(/\/assets\/settings-[\w-]+\.js$/);
      await failed.getByRole('button', { name: siteText.files.tryAgain }).click();
      await page.waitForSelector(`${SETTINGS} nav`);
      expect(await failed.count()).toBe(0);
    });
  });
});
