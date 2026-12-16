// Forced colors (012-settings US2, FR-043, 005 FR-047) on the real build: no
// wallpaper is drawn or loaded, still or moving, and its host is hidden from
// the keyboard and from screen readers in both shells.
import { describe, expect, test, vi } from 'vitest';
import { openShell, settle } from '../helpers/shell.ts';
import { DESKTOP, SHELLS } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

describe('012-settings-FR-043: with forced colors nothing of the wallpaper is drawn, and it is never reachable or announced', () => {
  test('forced colors: no glow is drawn, no canvas, and no wallpaper- request', async () => {
    const page = await openShell({ ...DESKTOP, forcedColors: 'active' });
    await settle(page);
    await page.waitForTimeout(1_000);
    expect(await page.locator('#os .desktop').evaluate((element) => getComputedStyle(element).backgroundImage)).toBe('none');
    expect(await page.locator('#os .wallpaper canvas').count()).toBe(0);
    expect(await page.evaluate(() => performance.getEntriesByType('resource').filter((entry) => /\/assets\/wallpaper-/.test(entry.name)).length)).toBe(0);
  });

  test.each(SHELLS)('%s: the host is aria-hidden, takes no focus and is not in the accessibility tree', async (_, shell) => {
    const page = await openShell(shell);
    const host = page.locator('#os .wallpaper');
    expect(await host.count()).toBe(1);
    expect(await host.evaluate((element) => [element.getAttribute('aria-hidden'), (element as HTMLElement).tabIndex, element.querySelectorAll('[tabindex], a, button').length])).toEqual(['true', -1, 0]);
    expect(await page.locator('#os').ariaSnapshot()).not.toContain('wallpaper');
  });
});
