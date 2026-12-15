// Settings with the keyboard alone (012-settings US5, FR-070, research R15)
// on the real build at 1440 px: the sections, the picker by its arrow keys,
// the switch and the choices, both resets and their dialogs, with focus
// visible at every stop and back on the opener when a dialog closes. A
// stand-in GPU adapter that never gives a device leaves the switch able to
// change, as a browser drawing the wallpaper would.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { filesText } from '../../src/apps/files/files-text.ts';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { focusIndicator, openShell, settle } from '../helpers/shell.ts';
import { ableToDraw, DEFAULTS, DESKTOP, DIALOG, openSettingsPage, record, rootSettings, seededSettings, SETTINGS } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

// The focused element as its role and name, after a key.
async function key(page: Page, name: string): Promise<string> {
  await page.keyboard.press(name);
  await settle(page);
  return page.evaluate(() => {
    const active = document.activeElement as HTMLElement;
    return `${active.getAttribute('role') ?? active.tagName.toLowerCase()} ${(active.getAttribute('aria-label') ?? active.textContent ?? '').trim()}`;
  });
}

async function visible(page: Page, where: string): Promise<void> {
  const indicator = await focusIndicator(page);
  expect(indicator.ok, `${where}: ${JSON.stringify(indicator)}`).toBe(true);
}

// Settings open, with focus on the sidebar's first button.
async function open(raw?: string): Promise<Page> {
  const options = ableToDraw(DESKTOP);
  const page = await openSettingsPage(raw === undefined ? options : seededSettings(options, raw));
  await page.locator(`${SETTINGS} .settings-nav button`).first().evaluate((button) => (button as HTMLElement).focus({ focusVisible: true } as FocusOptions));
  return page;
}

describe('012-settings-FR-070: every action in Settings by keyboard alone, focus visible throughout', () => {
  test('opened from the dock by keys, on its first load, Settings puts focus on its section’s heading', async () => {
    const page = await openShell(ableToDraw(DESKTOP));
    await page.keyboard.press('Alt+Shift+D');
    for (let presses = 0; presses < 8 && !(await page.evaluate(() => document.activeElement?.matches('.dock-item[data-app="settings"]'))); presses += 1) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.waitForSelector(`${SETTINGS} nav`);
    await settle(page);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('settings-heading');
    await visible(page, 'the heading');
  });

  test('the picker by its arrow keys, Home and End, then the switch by Space', async () => {
    const page = await open();
    await visible(page, 'the sidebar');
    const stops = [];
    for (let step = 0; step < 4; step += 1) stops.push(await key(page, 'Tab'));
    expect(stops).toEqual([...['accessibility', 'data', 'about'].map((section) => `button ${settingsText.sections[section as 'data']}`), `radio ${settingsText.presets.graphite}`]);
    expect(await key(page, 'ArrowRight')).toBe(`radio ${settingsText.presets.ocean}`);
    await visible(page, 'the picker');
    expect((await rootSettings(page)).palette).toBe('ocean');
    expect(await key(page, 'End')).toBe(`radio ${settingsText.presets.violet}`);
    expect(await key(page, 'Home')).toBe(`radio ${settingsText.presets.graphite}`);
    expect((await rootSettings(page)).palette).toBe('graphite');

    expect((await key(page, 'Tab')).startsWith('switch')).toBe(true);
    await visible(page, 'the switch');
    await key(page, 'Space');
    expect((await rootSettings(page)).wallpaper).toBe('still');
    expect(await page.locator(`${SETTINGS} [role="switch"]`).getAttribute('aria-checked')).toBe('false');
  });

  test('a section from the sidebar by Enter, then each choice by its arrow keys', async () => {
    const page = await open();
    expect(await key(page, 'Tab')).toBe(`button ${settingsText.sections.accessibility}`);
    await key(page, 'Enter');
    expect(await page.locator(`${SETTINGS} #settings-heading`).textContent()).toBe(settingsText.sections.accessibility);
    expect(await key(page, 'Tab')).toBe(`radio ${settingsText.motionValues.system}`);
    await visible(page, 'Motion');
    await key(page, 'ArrowRight');
    expect(await key(page, 'Tab')).toBe(`radio ${settingsText.transparencyValues.system}`);
    await key(page, 'ArrowRight');
    expect(await key(page, 'Tab')).toBe(`radio ${settingsText.textValues.default}`);
    await key(page, 'End');
    expect(await rootSettings(page)).toEqual({ ...DEFAULTS, motion: 'reduce', transparency: 'solid', text: 'largest' });
  });

  test('both resets: Escape keeps, focus returns to the opener; Enter on the confirmation resets', async () => {
    const page = await open(record({ palette: 'ember' }));
    await page.locator(`${SETTINGS} .settings-nav`).getByRole('button', { name: settingsText.sections.data, exact: true }).press('Enter');
    await settle(page);
    expect(await key(page, 'Tab')).toBe(`button ${settingsText.resetFiles.button}`);
    expect(await key(page, 'Enter')).toBe(`button ${filesText.keepThem}`);
    await visible(page, 'Reset my files’ dialog');
    expect(await key(page, 'Escape')).toBe(`button ${settingsText.resetFiles.button}`);
    expect(await page.locator(DIALOG).count()).toBe(0);

    expect(await key(page, 'Tab')).toBe(`button ${settingsText.resetSettings.button}`);
    expect(await key(page, 'Enter')).toBe(`button ${settingsText.resetSettings.keep}`);
    expect(await key(page, 'Tab')).toBe(`button ${settingsText.resetSettings.confirm}`);
    await visible(page, 'Reset settings’ confirmation');
    expect(await key(page, 'Enter')).toBe(`button ${settingsText.resetSettings.button}`);
    expect(await rootSettings(page)).toEqual(DEFAULTS);
  });
});
