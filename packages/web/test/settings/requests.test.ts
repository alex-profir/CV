// The settings never leave the browser (012-settings US1, FR-065, SC-010):
// a visit in which every setting is changed from its default, then reloaded
// and used, makes no request whose address, headers or body holds a value
// chosen or the key they are kept under, and sets no cookie.
import { describe, expect, test, vi } from 'vitest';
import type { Request } from 'playwright';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { openShell, settle, waitForReady } from '../helpers/shell.ts';
import { choosePreset, DESKTOP, openSettings, record, seededSettings, showSection, SETTINGS } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

// Values unlike any word a request would carry by chance, and the key.
const CHOSEN = ['violet', 'still', 'reduce', 'solid', 'largest', 'cv-settings'];

describe('012-settings-FR-065: no request carries a setting', () => {
  test('with every setting changed, no request of the visit, nor of a reload, holds a chosen value', async () => {
    const seen: Request[] = [];
    // The switch can't be turned off where the wallpaper can't move, as in
    // headless Chromium, so the visitor's earlier choice of still is kept.
    const page = await openShell(seededSettings({ ...DESKTOP, beforeGoto: async (target) => void target.context().on('request', (request) => seen.push(request)) }, record({ wallpaper: 'still' })));
    await openSettings(page);
    await choosePreset(page, 'violet');
    await showSection(page, 'accessibility');
    for (const name of [settingsText.motionValues.reduce, settingsText.transparencyValues.solid, settingsText.textValues.largest]) await page.locator(SETTINGS).getByRole('radio', { name, exact: true }).click();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cv-settings')!))).toEqual({ format: 1, palette: 'violet', wallpaper: 'still', motion: 'reduce', transparency: 'solid', text: 'largest' });
    await page.reload();
    await waitForReady(page);
    for (const app of ['cv', 'terminal', 'files']) await page.locator(`#os .dock-item[data-app="${app}"]`).click();
    await settle(page);
    await page.waitForTimeout(1_000);

    expect(seen.length).toBeGreaterThan(5);
    const carrying = [];
    for (const request of seen) {
      const headers = JSON.stringify(request.headers());
      const text = `${request.url()}\n${headers}\n${request.postData() ?? ''}`.toLowerCase();
      const found = CHOSEN.filter((value) => text.includes(value));
      if (found.length > 0) carrying.push(`${request.method()} ${request.url()}: ${found.join(', ')}`);
    }
    expect(carrying).toEqual([]);
    // No cookie carries them either.
    expect(await page.context().cookies()).toEqual([]);
  });
});
