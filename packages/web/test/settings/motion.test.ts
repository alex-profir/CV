// Motion (012-settings US3, FR-050, 005 FR-046) on the real build: Always
// reduce gives the shells what the system's request gives them, a window
// that only fades, and when the system asks, Motion reads "Reduced by your
// system" and can't be set to allow more.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { openShell, settle } from '../helpers/shell.ts';
import { DESKTOP, openSettingsPage, record, rootSettings, seededSettings, SETTINGS, showSection } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

// The properties the Terminal window's opening animation moves, recorded
// as each animation starts: a fade with no fill can end, under load, before
// the page is read again.
async function openingMoves(page: Page): Promise<string[]> {
  await page.evaluate(() => {
    const moves = new Set<string>();
    (window as unknown as { moves: Set<string> }).moves = moves;
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (this: Element, ...args: Parameters<Element['animate']>) {
      const animation = animate.apply(this, args);
      if (this.matches('#os .window[data-view="terminal"]')) for (const frame of (animation.effect as KeyframeEffect).getKeyframes()) for (const key of Object.keys(frame)) if (!['offset', 'easing', 'composite', 'computedOffset'].includes(key)) moves.add(key);
      return animation;
    };
  });
  await page.locator('#os .dock-item[data-app="terminal"]').click();
  await page.waitForSelector('#os .window[data-view="terminal"]');
  await settle(page);
  return page.evaluate(() => [...(window as unknown as { moves: Set<string> }).moves].sort());
}

describe('012-settings-FR-050: Always reduce does what the system’s request does; the system’s request can’t be overruled', () => {
  test('a window opens with a fade and a scale normally, with only a fade under Always reduce and under the system’s request', async () => {
    expect(await openingMoves(await openShell(DESKTOP))).toEqual(['opacity', 'scale']);
    expect(await openingMoves(await openShell(seededSettings(DESKTOP, record({ motion: 'reduce' }))))).toEqual(['opacity']);
    expect(await openingMoves(await openShell({ ...DESKTOP, reducedMotion: 'reduce' }))).toEqual(['opacity']);
  });

  test('choosing Always reduce sets it at once for the whole page', async () => {
    const page = await openSettingsPage(DESKTOP);
    await showSection(page, 'accessibility');
    await page.locator(SETTINGS).getByRole('radio', { name: settingsText.motionValues.reduce, exact: true }).click();
    await settle(page);
    expect((await rootSettings(page)).motion).toBe('reduce');
    expect(await openingMoves(page)).toEqual(['opacity']);
  });

  test('with the system asking, Motion is one fixed choice, Reduced by your system, and Always reduce is not offered', async () => {
    const page = await openSettingsPage({ ...DESKTOP, reducedMotion: 'reduce' });
    await showSection(page, 'accessibility');
    const group = page.locator(`${SETTINGS} .settings-seg[role="radiogroup"]`).first();
    expect(await group.getAttribute('aria-disabled')).toBe('true');
    expect(await group.getByRole('radio').evaluateAll((radios) => radios.map((radio) => [radio.textContent?.trim(), radio.getAttribute('aria-checked'), radio.getAttribute('aria-disabled')]))).toEqual([[settingsText.motionBySystem, 'true', 'true']]);
    expect(await page.locator(SETTINGS).getByRole('radio', { name: settingsText.motionValues.reduce, exact: true }).count()).toBe(0);
  });
});
