// Text size (012-settings US3, FR-052) on the real build: Larger and Largest
// scale the shells' and the apps' text to 115% and 130% of Default's, and at
// Largest a phone of 320 px still fits: no sideways scroll, no label cut.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { openShell } from '../helpers/shell.ts';
import { DESKTOP, PHONE, record, seededSettings } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

const PARTS = ['#os .menu-bar', '#os .dock-name', '#os .window .window-title', '#os .cv-app h1, #os .cv-app h2'];

// The computed font size of the first match of each part.
const sizes = (page: Page) => page.evaluate((parts) => parts.map((part) => parseFloat(getComputedStyle(document.querySelector(part)!).fontSize)), PARTS);

describe('012-settings-FR-052: Larger and Largest scale the shells’ and apps’ text to 115% and 130%', () => {
  test('the menu bar, the dock, a window’s title and the CV app’s headings scale by 1.15 and 1.30', async () => {
    const plain = await sizes(await openShell(DESKTOP));
    for (const [text, factor] of [
      ['larger', 1.15],
      ['largest', 1.3],
    ] as const) {
      const scaled = await sizes(await openShell(seededSettings(DESKTOP, record({ text }))));
      expect(scaled.map((size, at) => Math.round((size / plain[at]!) * 100) / 100), text).toEqual(plain.map(() => factor));
    }
  });

  test('at Largest on a 320 px phone the home screen doesn’t scroll sideways and no app’s name is cut', async () => {
    const page = await openShell(seededSettings({ ...PHONE, width: 320, height: 640 }, record({ text: 'largest' })));
    expect(await page.evaluate(() => document.scrollingElement!.scrollWidth)).toBe(320);
    const cut = await page.locator('#os .app-grid .app-icon').evaluateAll((icons) => icons.flatMap((icon) => [...icon.querySelectorAll<HTMLElement>('*')].filter((part) => part.children.length === 0 && part.textContent !== '' && part.scrollWidth > part.clientWidth + 1).map((part) => part.textContent)));
    expect(cut).toEqual([]);
  });
});
