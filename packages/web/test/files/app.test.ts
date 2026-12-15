// Files as an app of both shells (010-files-app US1, FR-001): after the CV,
// the Terminal and the Playground in the dock and on the home screen; one
// window on desktop, opened at home with focus in the list, brought to the
// front, minimized and closed as every app; full screen on a phone.
import { describe, expect, test, vi } from 'vitest';
import { siteText } from '../../src/site-text.ts';
import { box, frontWindow, openShell, settle } from '../helpers/shell.ts';
import { DESKTOP, FILES_VIEW, FILES_WINDOW, LIST, openFiles, PHONE, place } from '../helpers/files.ts';

vi.setConfig({ testTimeout: 120_000 });

const DOCK_ITEM = '#os .dock-item[data-app="files"]';

describe('010-files-app-FR-001: Files is an app of both shells, opening, closing and coming to the front as every app does', () => {
  test('the dock and the home screen read CV, Terminal, Playground, Files', async () => {
    const desktop = await openShell(DESKTOP);
    expect(await desktop.locator('#os .dock .dock-item').evaluateAll((items) => items.map((item) => item.getAttribute('data-app')))).toEqual(['cv', 'terminal', 'playground', 'files', 'settings']);
    expect((await desktop.locator(`${DOCK_ITEM} .dock-name`).textContent())?.trim()).toBe(siteText.os.views.files);
    const phone = await openShell(PHONE);
    expect(await phone.locator('#os .app-grid .app-icon').evaluateAll((icons) => icons.map((icon) => icon.getAttribute('data-view')))).toEqual(['cv', 'terminal', 'playground', 'files', 'settings']);
  });

  test('on desktop it opens one window at ~ with focus in the list; opened again, the same window comes to the front', async () => {
    const page = await openShell(DESKTOP);
    await openFiles(page);
    expect(await page.locator(FILES_WINDOW).count()).toBe(1);
    expect(await place(page)).toBe('~');
    expect(await page.evaluate((list) => document.activeElement === document.querySelector(list), LIST)).toBe(true);
    expect(await frontWindow(page)).toBe('files');
    const opened = await box(page, FILES_WINDOW);

    await page.locator('#os .dock-item[data-app="cv"]').click();
    await settle(page);
    expect(await frontWindow(page)).toBe('cv');
    await page.locator(DOCK_ITEM).click();
    await settle(page);
    expect(await frontWindow(page)).toBe('files');
    expect(await page.locator(FILES_WINDOW).count()).toBe(1);
    expect(await box(page, FILES_WINDOW)).toEqual(opened);
  });

  test('minimize keeps the folder shown; close closes it, and the next open is at ~', async () => {
    const page = await openShell(DESKTOP);
    await openFiles(page);
    await page.locator(`${LIST} [data-path="/home/guest/work"]`).dblclick();
    expect(await place(page)).toBe('~/work');

    await page.getByRole('button', { name: `Minimize ${siteText.os.views.files}` }).click();
    await settle(page);
    expect(await page.locator(FILES_WINDOW).isHidden()).toBe(true);
    expect(await page.locator(DOCK_ITEM).getAttribute('aria-label')).toBe(`${siteText.os.views.files}, minimized`);
    await page.locator(DOCK_ITEM).click();
    await settle(page);
    expect(await place(page)).toBe('~/work');

    await page.getByRole('button', { name: `Close ${siteText.os.views.files}` }).click();
    await expect.poll(() => page.locator(FILES_WINDOW).count()).toBe(0);
    expect(await page.locator(DOCK_ITEM).getAttribute('aria-label')).toBe(siteText.os.views.files);
    await openFiles(page);
    expect(await place(page)).toBe('~');
  });

  test('on a phone it opens full screen, and Home returns to the home screen', async () => {
    const page = await openShell(PHONE);
    await openFiles(page, true);
    const view = page.locator(FILES_VIEW);
    expect(await view.boundingBox()).toEqual({ x: 0, y: 0, width: 375, height: 812 });
    expect((await view.locator('.app-title').textContent())?.trim()).toBe(siteText.os.views.files);
    expect(await place(page)).toBe('~');
    await view.getByRole('button', { name: 'Home' }).tap();
    await settle(page);
    expect(await page.locator(FILES_VIEW).count()).toBe(0);
    expect(await page.locator('#os .home .app-icon[data-view="files"]').isVisible()).toBe(true);
  });
});
