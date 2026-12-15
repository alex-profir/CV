// Data (012-settings US4, FR-060, research R14) on the real build: what the
// site keeps on this device, each with its count and size or "nothing
// saved", and the line that none of it leaves the device.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { HOME, seeded } from '../helpers/files.ts';
import { DESKTOP, openSettingsPage, PHONE, record, SETTINGS, showSection } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

const words = settingsText.data;

// Data's rows as shown: what, then its value.
const rows = (page: Page) => page.locator(`${SETTINGS} .settings-data li`).evaluateAll((items) => items.map((item) => [...item.children].map((part) => part.textContent)));

describe('012-settings-FR-060: Data lists what the site keeps, with sizes, and says none of it leaves the device', () => {
  test('a folder and two files of 5,048 bytes, 2,100 characters of Playground code and a chosen preset read as kept', async () => {
    const playground = JSON.stringify({ format: 2, code: 'x'.repeat(2100 - 22) });
    expect(playground.length).toBe(2100);
    const page = await openSettingsPage(
      seeded(
        DESKTOP,
        [
          { path: `${HOME}/notes`, kind: 'folder' },
          { path: `${HOME}/notes/a.txt`, kind: 'file', text: 'a'.repeat(3000) },
          { path: `${HOME}/b.txt`, kind: 'file', text: 'b'.repeat(2048) },
        ],
        { 'cv-playground': playground, 'cv-settings': record({ palette: 'ocean' }) },
      ),
    );
    await showSection(page, 'data');
    expect(await rows(page)).toEqual([
      ['Your files', '1 folder, 2 files · 5 KB'],
      ['Playground code and options', '1 program · 2 KB'],
      ['Settings', '5 settings'],
      ['Open windows', '2 windows'],
    ]);
    expect(await page.locator(`${SETTINGS} .settings-note`).textContent()).toBe('The site keeps these on this device. None of it leaves your device.');
  });

  test('a first visit has nothing saved in any of the three, and the CV\'s and Settings\' windows open', async () => {
    const page = await openSettingsPage(DESKTOP);
    await showSection(page, 'data');
    expect(await rows(page)).toEqual([
      [words.files, 'nothing saved'],
      [words.playground, 'nothing saved'],
      [words.settings, 'nothing saved'],
      [words.layout, '2 windows'],
    ]);
  });
});

describe('012-settings-FR-079: Data lists the kept layout, follows it, and offers no reset of its own', () => {
  test('closing the CV\'s window leaves 1 window, the row has no control, and Reset settings leaves the session alone', async () => {
    const page = await openSettingsPage(DESKTOP);
    await showSection(page, 'data');
    await page.getByRole('button', { name: 'Close CV' }).click();
    await expect.poll(() => rows(page)).toContainEqual([words.layout, '1 window']);
    expect(await page.locator(`${SETTINGS} .settings-data li[data-req="012-settings-FR-079"] :is(button, a, input)`).count()).toBe(0);
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide')));
    const session = await page.evaluate(() => localStorage.getItem('cv-session'));
    await page.getByRole('button', { name: settingsText.resetSettings.button }).click();
    await page.getByRole('button', { name: settingsText.resetSettings.confirm, exact: true }).click();
    expect(await page.evaluate(() => localStorage.getItem('cv-session'))).toBe(session);
    expect(JSON.parse(session!).layout.windows.map((window: { id: string }) => window.id)).toEqual(['settings']);
  });

  test('on a phone, Settings open full screen is the 1 window kept', async () => {
    const page = await openSettingsPage(PHONE);
    await showSection(page, 'data', true);
    await expect.poll(() => rows(page)).toContainEqual([words.layout, '1 window']);
  });
});
