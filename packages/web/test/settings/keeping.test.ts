// Keeping the settings (012-settings US1, FR-016, FR-063, FR-066,
// contracts/keeping.md) on the real build: a choice outlasts a reload and
// shows in a new page of the same browser; storage that refuses the write
// keeps the choice for the visit and says so in Settings' Data only, and
// only then; an unreadable record gives the defaults with no notice.
import { describe, expect, test, vi } from 'vitest';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { settle, waitForReady } from '../helpers/shell.ts';
import { choosePreset, DEFAULTS, DESKTOP, NOTICE, openSettings, openSettingsPage, presetRadio, rootSettings, seededSettings, showSection, themeSettled } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

// Text nodes anywhere in the shell that say the not-kept words, by whether
// they are inside Settings.
const notKeptPlaces = (page: import('playwright').Page) =>
  page.evaluate((words) => [...document.querySelectorAll('#os *')].filter((element) => element.children.length === 0 && element.textContent === words).map((element) => element.closest('.settings') !== null), settingsText.notKept);

describe('012-settings-FR-016: the chosen preset is kept on the device', () => {
  test('Violet is still chosen after a reload and in a new page of the same browser', async () => {
    const page = await openSettingsPage(DESKTOP);
    await choosePreset(page, 'violet');
    await themeSettled(page);
    await page.reload();
    await waitForReady(page);
    expect((await rootSettings(page)).palette).toBe('violet');
    await openSettings(page);
    expect(await presetRadio(page, 'violet').getAttribute('aria-checked')).toBe('true');
    const other = await page.context().newPage();
    await other.goto(page.url());
    await waitForReady(other);
    expect((await rootSettings(other)).palette).toBe('violet');
  });
});

describe("012-settings-FR-063: a browser that can't keep the settings still applies them, and Settings says so in Data only, only then", () => {
  test('with the write refused, Ocean applies for the visit, the notice shows in Data and nowhere else, and a reload is back in Graphite', async () => {
    const page = await openSettingsPage({
      ...DESKTOP,
      beforeGoto: async (target) =>
        void (await target.addInitScript(() => {
          const set = Storage.prototype.setItem;
          Storage.prototype.setItem = function (key: string, value: string) {
            if (key === 'cv-settings') throw new DOMException('full', 'QuotaExceededError');
            return set.call(this, key, value);
          };
        })),
    });
    await choosePreset(page, 'ocean');
    await themeSettled(page);
    expect((await rootSettings(page)).palette).toBe('ocean');
    expect(await notKeptPlaces(page)).toEqual([]);
    await showSection(page, 'data');
    expect(await page.locator(`${NOTICE} .files-notice-text`).textContent()).toBe(settingsText.notKept);
    expect(await page.locator(NOTICE).getAttribute('data-req')).toBe('012-settings-FR-063');
    expect(await notKeptPlaces(page)).toEqual([true]);
    await page.reload();
    await waitForReady(page);
    expect((await rootSettings(page)).palette).toBe('graphite');
  });

  test('with storage working, Data shows no notice after a choice', async () => {
    const page = await openSettingsPage(DESKTOP);
    await choosePreset(page, 'forest');
    await showSection(page, 'data');
    await settle(page);
    expect(await page.locator(NOTICE).count()).toBe(0);
  });
});

describe('012-settings-FR-066: a kept record the site cannot read is ignored, its defaults used, with nothing said', () => {
  test('a damaged record opens Settings on Graphite with no notice in Data', async () => {
    const page = await openSettingsPage(seededSettings(DESKTOP, 'not json at all'));
    expect(await rootSettings(page)).toEqual(DEFAULTS);
    expect(await presetRadio(page, 'graphite').getAttribute('aria-checked')).toBe('true');
    await showSection(page, 'data');
    expect(await page.locator(NOTICE).count()).toBe(0);
  });
});
