// Reset settings when the browser can't keep them (012-settings US4, FR-063
// from Data's side) on the real build: the defaults still return for the
// visit, and Data says the settings aren't kept.
import { describe, expect, test, vi } from 'vitest';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { choosePreset, DEFAULTS, DESKTOP, DIALOG, NOTICE, openSettingsPage, rootSettings, showSection, themeSettled } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

// Site storage that refuses every write and removal of the settings, as a
// full or turned-off store does.
const REFUSE = () => {
  for (const name of ['setItem', 'removeItem'] as const) {
    const real = Storage.prototype[name] as (this: Storage, ...args: string[]) => void;
    Storage.prototype[name] = function (this: Storage, ...args: string[]) {
      if (args[0] === 'cv-settings') throw new DOMException('refused', 'QuotaExceededError');
      return real.apply(this, args);
    } as never;
  }
};

describe("012-settings-FR-063: with storage refusing, Reset settings still returns the defaults for the visit and the notice shows", () => {
  test('Ember and Largest chosen, then Reset settings: Graphite and Default text for the visit, and the not-kept notice in Data', async () => {
    const page = await openSettingsPage({ ...DESKTOP, beforeGoto: async (target) => void (await target.addInitScript(REFUSE)) });
    await choosePreset(page, 'ember');
    await showSection(page, 'accessibility');
    await page.getByRole('radio', { name: settingsText.textValues.largest, exact: true }).click();
    await themeSettled(page);
    expect(await rootSettings(page)).toEqual({ ...DEFAULTS, palette: 'ember', text: 'largest' });

    await showSection(page, 'data');
    await page.getByRole('button', { name: settingsText.resetSettings.button, exact: true }).click();
    await page.locator(DIALOG).getByRole('button', { name: settingsText.resetSettings.confirm, exact: true }).click();
    await themeSettled(page);
    expect(await rootSettings(page)).toEqual(DEFAULTS);
    expect(await page.locator(`${NOTICE} .files-notice-text`).textContent()).toBe(settingsText.notKept);
  });
});
