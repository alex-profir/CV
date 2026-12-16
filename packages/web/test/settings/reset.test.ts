// The two resets in Data (012-settings US4, FR-061, FR-062, SC-013) on the
// real build: Reset my files is Files' own, with Files' dialog, and keeps the
// settings; Reset settings returns every default and keeps the files and the
// Playground's code, and says the theme it returns to; Keep in either dialog
// changes nothing. That Reset settings animates the theme back is
// transition.test.ts's.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { filesText } from '../../src/apps/files/files-text.ts';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { HOME, kept, seeded } from '../helpers/files.ts';
import { settle } from '../helpers/shell.ts';
import { DEFAULTS, DESKTOP, DIALOG, openSettingsPage, record, rootSettings, SETTINGS, showSection, themeSettled } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

const PLAYGROUND = JSON.stringify({ format: 2, code: 'console.log(1);' });
const CHOSEN = { palette: 'ocean', wallpaper: 'still', motion: 'reduce', transparency: 'solid', text: 'largest' } as const;

// Settings open on Data, with two of the visitor's files, Playground code
// and every setting changed from its default, kept.
async function openData(): Promise<Page> {
  const page = await openSettingsPage(
    seeded(
      DESKTOP,
      [
        { path: `${HOME}/notes`, kind: 'folder' },
        { path: `${HOME}/notes/a.txt`, kind: 'file', text: 'a' },
      ],
      { 'cv-playground': PLAYGROUND, 'cv-settings': record(CHOSEN) },
    ),
  );
  await showSection(page, 'data');
  return page;
}

// Starts recording every text the shell's own status region shows, in order
// (the Terminal and the Playground have regions of their own).
const listen = (page: Page) =>
  page.evaluate(() => {
    const heard: string[] = [];
    Object.assign(window, { heard });
    new MutationObserver(() => {
      const text = document.querySelector('#os [role="status"][data-req="005-os-shell-FR-041"]')?.textContent ?? '';
      if (text !== '' && heard.at(-1) !== text) heard.push(text);
    }).observe(document, { subtree: true, childList: true, characterData: true });
  });
const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: string[] }).heard.slice());

const storedItem = (page: Page, key: string) => page.evaluate((name) => localStorage.getItem(name), key);

async function press(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name, exact: true }).click();
  await settle(page);
}

describe('012-settings-FR-061: Reset my files in Data is Files’ reset, with its dialog, and leaves the settings alone', () => {
  test('Keep them changes nothing; Reset removes the visitor’s files and keeps every setting', async () => {
    const page = await openData();
    await press(page, settingsText.resetFiles.button);
    expect(await page.locator(`${DIALOG} h2`).textContent()).toBe(filesText.resetHeading);
    expect(await page.locator(`${DIALOG} p`).first().textContent()).toBe("This removes the 1 folder and 1 file you made, in every app. The site's own files stay. The Playground's code is not touched.");
    await press(page, filesText.keepThem);
    expect(await page.locator(DIALOG).count()).toBe(0);
    expect(Object.keys(await kept(page)).sort()).toEqual([`${HOME}/notes`, `${HOME}/notes/a.txt`]);

    await press(page, settingsText.resetFiles.button);
    await press(page, filesText.reset);
    expect(await kept(page)).toEqual({});
    expect(await rootSettings(page)).toEqual(CHOSEN);
    expect(await storedItem(page, 'cv-settings')).toBe(record(CHOSEN));
    expect(await storedItem(page, 'cv-playground')).toBe(PLAYGROUND);
  });
});

describe('012-settings-FR-025 012-settings-FR-062: Reset settings returns every default, says the theme once and touches nothing else', () => {
  test('Keep my settings changes nothing; Reset settings from Ocean returns the defaults, says “Theme: Graphite” once and keeps the files and the Playground’s code', async () => {
    const page = await openData();
    await press(page, settingsText.resetSettings.button);
    expect(await page.locator(`${DIALOG} h2`).textContent()).toBe('Reset settings?');
    await press(page, settingsText.resetSettings.keep);
    expect(await rootSettings(page)).toEqual(CHOSEN);
    expect(await storedItem(page, 'cv-settings')).toBe(record(CHOSEN));

    await press(page, settingsText.resetSettings.button);
    await listen(page);
    await page.locator(DIALOG).getByRole('button', { name: settingsText.resetSettings.confirm, exact: true }).click();
    await themeSettled(page);
    expect(await rootSettings(page)).toEqual(DEFAULTS);
    await expect.poll(async () => (await heard(page)).filter((text) => text.startsWith('Theme: '))).toEqual(['Theme: Graphite']);
    expect(await storedItem(page, 'cv-settings')).toBe(null);
    expect(Object.keys(await kept(page)).sort()).toEqual([`${HOME}/notes`, `${HOME}/notes/a.txt`]);
    expect(await storedItem(page, 'cv-playground')).toBe(PLAYGROUND);
    expect(await page.locator(`${SETTINGS} .settings-data li`).nth(2).textContent()).toBe(`${settingsText.data.settings}nothing saved`);
  });
});
