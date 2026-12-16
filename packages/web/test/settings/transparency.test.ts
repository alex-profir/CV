// Transparency (012-settings US3, FR-051, 005 FR-068) on the real build:
// Solid makes the dock and the Terminal's glass solid, as the system's
// reduced transparency does, and Follow system follows the system.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { settle } from '../helpers/shell.ts';
import { openTerminal } from '../helpers/terminal.ts';
import { DESKTOP, openSettingsPage, SETTINGS, showSection } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

// The dock's and the Terminal window's glass, as computed.
const glass = (page: Page) =>
  page.evaluate(() =>
    ['#os .dock', '#os .window[data-view="terminal"]'].map((selector) => {
      const style = getComputedStyle(document.querySelector(selector)!);
      return { filter: style.backdropFilter, background: style.backgroundColor };
    }),
  );

// The Transparency choice: Motion has a Follow system too.
const transparency = (page: Page) => page.locator(SETTINGS).getByRole('radiogroup', { name: settingsText.transparency, exact: true });

async function systemReduces(page: Page, reduce: boolean): Promise<void> {
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: reduce ? 'reduce' : 'no-preference' }] });
  await settle(page);
}

describe('012-settings-FR-051: Solid makes the glass solid, as the system’s reduced transparency does; Follow system follows it', () => {
  test('Solid and the system’s reduction give the same solid dock and Terminal; Follow system without it gives the glass back', async () => {
    const page = await openSettingsPage(DESKTOP);
    await openTerminal(page, 'desktop');
    const clear = await glass(page);
    expect(clear.map((part) => part.filter)).not.toContain('none');

    await page.locator('#os .dock-item[data-app="settings"]').click();
    await showSection(page, 'accessibility');
    await transparency(page).getByRole('radio', { name: settingsText.transparencyValues.solid, exact: true }).click();
    await settle(page);
    const solid = await glass(page);
    expect(solid.map((part) => part.filter)).toEqual(['none', 'none']);

    await transparency(page).getByRole('radio', { name: settingsText.transparencyValues.system, exact: true }).click();
    await settle(page);
    expect(await glass(page)).toEqual(clear);
    await systemReduces(page, true);
    expect(await glass(page)).toEqual(solid);
  });
});
