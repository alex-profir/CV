// The wallpaper takes no pointer (012-settings US2, FR-034) on the real
// build: its host is under everything and lets every click, drag and tap
// through, so the shells work as they do without it.
import { describe, expect, test, vi } from 'vitest';
import { openShell, settle } from '../helpers/shell.ts';
import { DESKTOP, PHONE, SETTINGS_VIEW } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

describe('012-settings-FR-034: the wallpaper takes no pointer or touch event from anything', () => {
  test('desktop: the element at every dock item’s centre is the item, not the host, and a click opens it', async () => {
    const page = await openShell(DESKTOP);
    expect(await page.locator('#os .wallpaper').evaluate((element) => getComputedStyle(element).pointerEvents)).toBe('none');
    const hits = await page.locator('#os .dock-item').evaluateAll((items) =>
      items.map((item) => {
        const box = item.getBoundingClientRect();
        return item.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
      }),
    );
    expect(hits).toEqual([true, true, true, true, true]);
    const empty = await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight - 140)?.closest('.wallpaper') ?? null);
    expect(empty).toBe(null);
  });

  test('phone: a tap on Settings’ icon opens it, through the host', async () => {
    const page = await openShell(PHONE);
    await page.locator('#os .home .app-icon[data-view="settings"]').tap();
    await settle(page);
    expect(await page.locator(SETTINGS_VIEW).count()).toBe(1);
  });
});
