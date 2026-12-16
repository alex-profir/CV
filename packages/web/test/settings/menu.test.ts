// The menu bar's "Settings…" (012-settings US1, FR-002): in the site menu
// right after "About this site", opening Settings, or bringing its window
// forward without a second one.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { siteText } from '../../src/site-text.ts';
import { frontWindow, openShell, settle } from '../helpers/shell.ts';
import { DESKTOP, SETTINGS, SETTINGS_WINDOW } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

async function chooseSettings(page: Page): Promise<void> {
  await page.click('#menu-title-site');
  await page.locator('#menu-site').getByRole('menuitem', { name: siteText.desktop.siteMenuItems.settings, exact: true }).click();
  await settle(page);
}

describe('012-settings-FR-002: the site menu offers Settings… beside About this site', () => {
  test('Settings… follows About this site, opens Settings, and chosen again brings the one window forward', async () => {
    const page = await openShell(DESKTOP);
    await page.click('#menu-title-site');
    const labels = await page.locator('#menu-site [role^="menuitem"]').evaluateAll((items) => items.map((item) => (item.querySelector('.label')?.textContent ?? item.textContent ?? '').trim()));
    const about = labels.indexOf(siteText.desktop.siteMenuItems.about);
    expect(labels.slice(about, about + 2)).toEqual([siteText.desktop.siteMenuItems.about, siteText.desktop.siteMenuItems.settings]);
    expect(await page.locator('#menu-site [data-req="012-settings-FR-002"]').count()).toBe(1);
    await page.keyboard.press('Escape');

    await chooseSettings(page);
    await page.waitForSelector(`${SETTINGS} nav`);
    expect(await frontWindow(page)).toBe('settings');
    await page.locator('#os .dock-item[data-app="cv"]').click();
    await settle(page);
    expect(await frontWindow(page)).toBe('cv');
    await chooseSettings(page);
    expect([await frontWindow(page), await page.locator(SETTINGS_WINDOW).count()]).toEqual(['settings', 1]);
  });
});
