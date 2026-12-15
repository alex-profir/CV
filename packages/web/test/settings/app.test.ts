// Settings as an app of both shells (012-settings US1, FR-001): after Files
// in the dock and on the home screen; one window on desktop, brought to the
// front, minimized and closed as every app; full screen on a phone.
import { describe, expect, test, vi } from 'vitest';
import { siteText } from '../../src/site-text.ts';
import { frontWindow, openShell, settle } from '../helpers/shell.ts';
import { DESKTOP, DOCK_ITEM, openSettings, PHONE, SETTINGS_VIEW, SETTINGS_WINDOW } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

const NAME = siteText.os.views.settings;

describe('012-settings-FR-001: Settings is an app of both shells, opening, closing and coming to the front as every app does', () => {
  test('the dock and the home screen end with Settings, after Files', async () => {
    const desktop = await openShell(DESKTOP);
    expect(await desktop.locator('#os .dock .dock-item').evaluateAll((items) => items.map((item) => item.getAttribute('data-app')))).toEqual(['cv', 'terminal', 'playground', 'files', 'settings']);
    expect((await desktop.locator(`${DOCK_ITEM} .dock-name`).textContent())?.trim()).toBe(NAME);
    const phone = await openShell(PHONE);
    expect(await phone.locator('#os .app-grid .app-icon').evaluateAll((icons) => icons.map((icon) => icon.getAttribute('data-view')))).toEqual(['cv', 'terminal', 'playground', 'files', 'settings']);
  });

  test('on desktop: one window, brought to the front when opened again, minimized and restored, then closed', async () => {
    const page = await openShell(DESKTOP);
    await openSettings(page);
    expect(await page.locator(SETTINGS_WINDOW).count()).toBe(1);
    expect(await frontWindow(page)).toBe('settings');
    await page.locator('#os .dock-item[data-app="cv"]').click();
    await settle(page);
    expect(await frontWindow(page)).toBe('cv');
    await page.locator(DOCK_ITEM).click();
    await settle(page);
    expect([await frontWindow(page), await page.locator(SETTINGS_WINDOW).count()]).toEqual(['settings', 1]);

    await page.getByRole('button', { name: `Minimize ${NAME}` }).click();
    await settle(page);
    expect(await page.locator(SETTINGS_WINDOW).isHidden()).toBe(true);
    expect(await page.locator(DOCK_ITEM).getAttribute('aria-label')).toBe(`${NAME}, minimized`);
    await page.locator(DOCK_ITEM).click();
    await settle(page);
    expect(await page.locator(SETTINGS_WINDOW).isVisible()).toBe(true);

    await page.getByRole('button', { name: `Close ${NAME}` }).click();
    await expect.poll(() => page.locator(SETTINGS_WINDOW).count()).toBe(0);
    expect(await page.locator(DOCK_ITEM).getAttribute('aria-label')).toBe(NAME);
  });

  test('on a phone it opens full screen with its title, and Home returns to the home screen', async () => {
    const page = await openShell(PHONE);
    await openSettings(page, true);
    const view = page.locator(SETTINGS_VIEW);
    expect(await view.boundingBox()).toEqual({ x: 0, y: 0, width: 375, height: 812 });
    expect((await view.locator('.app-title').textContent())?.trim()).toBe(NAME);
    await view.getByRole('button', { name: 'Home' }).tap();
    await settle(page);
    expect(await page.locator(SETTINGS_VIEW).count()).toBe(0);
  });
});
