// Other tabs (012-settings US1, FR-064, contracts/keeping.md The store): two
// pages of one browser; a change in one is applied in the other within 2
// seconds, whether the other has Settings open (the bundle's store) or never
// opened it (the os script's listener); the later of two writes wins in both.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { waitForReady } from '../helpers/shell.ts';
import { choosePreset, DESKTOP, openSettings, openSettingsPage, presetRadio, rootSettings, showSection } from '../helpers/settings.ts';
import { settingsText } from '../../src/apps/settings/settings-text.ts';

vi.setConfig({ testTimeout: 120_000 });

const WITHIN = { timeout: 2_000 };

async function secondTab(first: Page, settings: boolean): Promise<Page> {
  const second = await first.context().newPage();
  await second.goto(first.url());
  await waitForReady(second);
  if (settings) await openSettings(second);
  return second;
}

describe('012-settings-FR-064: a change in one tab is seen in every other within 2 seconds, the last write winning', () => {
  test('a tab that never opened Settings follows Ember and Always reduce', async () => {
    const one = await openSettingsPage(DESKTOP);
    const other = await secondTab(one, false);
    await choosePreset(one, 'ember');
    await expect.poll(async () => (await rootSettings(other)).palette, WITHIN).toBe('ember');
    await showSection(one, 'accessibility');
    await one.getByRole('radio', { name: settingsText.motionValues.reduce, exact: true }).click();
    await expect.poll(async () => (await rootSettings(other)).motion, WITHIN).toBe('reduce');
  });

  test('a tab with Settings open shows the other’s choice in its picker, and after both choose, both show the later', async () => {
    const one = await openSettingsPage(DESKTOP);
    const other = await secondTab(one, true);
    await choosePreset(one, 'forest');
    await expect.poll(() => presetRadio(other, 'forest').getAttribute('aria-checked'), WITHIN).toBe('true');
    expect((await rootSettings(other)).palette).toBe('forest');
    await choosePreset(other, 'violet');
    await choosePreset(one, 'ocean');
    await expect.poll(async () => [(await rootSettings(one)).palette, (await rootSettings(other)).palette], WITHIN).toEqual(['ocean', 'ocean']);
    expect(await presetRadio(other, 'ocean').getAttribute('aria-checked')).toBe('true');
  });
});
