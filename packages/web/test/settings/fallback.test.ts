// Where the moving wallpaper can't be drawn (012-settings US2, FR-040,
// SC-009) on the real build: headless Chromium has `navigator.gpu` but no
// adapter, so the still wallpaper shows, the switch is off, can't be turned
// on and says why, no error appears and the wallpaper's bundle is never
// requested; with the switch kept off it says so before any click.
import { describe, expect, test, vi } from 'vitest';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { openShell, settle } from '../helpers/shell.ts';
import { DESKTOP, openSettings, record, rootSettings, seededSettings, SETTINGS, switchState, wallpaperRequests } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

describe("012-settings-FR-040: a browser that can't draw the moving wallpaper shows the still one, says why, and loads nothing for it", () => {
  test('no adapter: the root is marked unavailable, the switch is off and disabled with the reason, no error, no wallpaper- request', async () => {
    const errors: string[] = [];
    const page = await openShell({
      ...DESKTOP,
      beforeGoto: async (target) => {
        target.on('pageerror', (error) => errors.push(error.message));
        target.on('console', (message) => void (message.type() === 'error' && errors.push(message.text())));
      },
    });
    await page.waitForFunction(() => document.documentElement.dataset['wallpaperAvailable'] === 'false');
    await openSettings(page);
    expect(await switchState(page)).toEqual({ checked: 'false', disabled: 'true', reason: settingsText.reasons.graphics });
    await page.locator(`${SETTINGS} [role="switch"]`).click({ force: true });
    await settle(page);
    expect((await rootSettings(page)).wallpaper).toBe('moving');
    expect(await page.locator('#os .wallpaper canvas').count()).toBe(0);
    expect(await wallpaperRequests(page)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('no adapter, the switch kept off: the root is marked unavailable and the switch says why before any click, with no wallpaper- request', async () => {
    const page = await openShell(seededSettings(DESKTOP, record({ wallpaper: 'still' })));
    await page.waitForFunction(() => document.documentElement.dataset['wallpaperAvailable'] === 'false');
    await openSettings(page);
    expect(await switchState(page)).toEqual({ checked: 'false', disabled: 'true', reason: settingsText.reasons.graphics });
    expect(await wallpaperRequests(page)).toEqual([]);
  });
});
