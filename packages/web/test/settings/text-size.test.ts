// Text size (012-settings US3, FR-052) on the real build: Larger and Largest
// scale the shells' and the apps' text to 115% and 130% of Default's, and at
// Largest a phone of 320 px still fits: no sideways scroll, no label cut;
// with the text zoomed to 200% on top, no app in either shell cuts a word.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { zoomText } from '../../../../tools/site-check/src/parts/layout.ts';
import { box, openShell, settle } from '../helpers/shell.ts';
import type { ShellOptions } from '../helpers/shell.ts';
import { brokenText, cutText, DESKTOP, DIALOG, openSettings, PHONE, record, seededSettings, showSection } from '../helpers/settings.ts';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { siteText } from '../../src/site-text.ts';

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

  test('at Largest with the text zoomed to 200%, no app on a 1440 px desktop or a 320 px phone cuts a word or scrolls sideways', async () => {
    const cut: string[] = [];
    for (const shell of [DESKTOP, { ...PHONE, width: 320, height: 640 }]) {
      for (const app of ['terminal', 'files', 'playground', 'settings']) {
        const page = await openShell(seededSettings(shell, record({ text: 'largest' })));
        if (shell.width === 320) await page.locator(`#os .home .app-icon[data-view="${app}"]`).tap();
        else await page.locator(`#os .dock-item[data-app="${app}"]`).click();
        await page.waitForSelector(`#os :is(.window, .full-screen)[data-view="${app}"]`);
        await settle(page);
        await zoomText(page, 2);
        await settle(page);
        const found = await cutText(page);
        cut.push(...found.map((text) => `${shell.width} ${app}: ${text}`));
      }
    }
    expect(cut).toEqual([]);
  });
});

// The screens of FR-073's amendment: a small phone, a phone on its side, a
// large phone on its side, the narrowest desktop and a laptop.
const SCREENS: [string, Partial<ShellOptions> & { width: number; height: number }][] = [
  ['320 × 640', { ...PHONE, width: 320, height: 640 }],
  ['667 × 375', { ...PHONE, width: 667, height: 375 }],
  ['812 × 375', { ...PHONE, width: 812, height: 375 }],
  ['1024 × 640', { width: 1024, height: 640 }],
  ['1280 × 800', { width: 1280, height: 800 }],
];
const APPS = ['terminal', 'files', 'playground', 'settings'] as const;

describe('012-settings-FR-073 012-settings-FR-052: at every text size, on every screen, no word breaks across lines and no text is clipped', () => {
  test.each(SCREENS)('%s: the dock or home screen, the menu bar, each app and each of Settings\' sections, at Default, Larger and Largest', async (_, screen) => {
    const found: string[] = [];
    const phone = screen.hasTouch === true;
    for (const text of ['default', 'larger', 'largest'] as const) {
      const page = await openShell(seededSettings(screen, record({ text })));
      const look = async (where: string) => found.push(...(await brokenText(page)).map((problem) => `${text} ${where}: ${problem}`));
      if (phone && (await page.locator('#os .full-screen').count()) > 0) await page.getByRole('button', { name: siteText.mobile.home }).click();
      await settle(page);
      await look('shell');
      for (const app of APPS) {
        if (phone) await page.locator(`#os .home .app-icon[data-view="${app}"]`).tap();
        else await page.locator(`#os .dock-item[data-app="${app}"]`).click();
        await page.waitForSelector(`#os :is(.window, .full-screen)[data-view="${app}"]`);
        await settle(page);
        await look(app);
        if (app === 'settings')
          // A phone opens on the list of sections, the desktop on Appearance.
          for (const section of phone ? (['appearance', 'accessibility', 'data', 'about'] as const) : (['accessibility', 'data', 'about'] as const)) {
            await showSection(page, section, phone);
            await look(`settings ${settingsText.sections[section]}`);
          }
        if (phone) {
          await page.getByRole('button', { name: siteText.mobile.home }).click();
          await settle(page);
        }
      }
      await page.close();
    }
    expect(found).toEqual([]);
  });

  test('on a phone at Largest, Data’s two dialogs open inside the visible panel, however far the section has scrolled', async () => {
    const outside: string[] = [];
    for (const [width, height] of [
      [320, 640],
      [667, 375],
    ]) {
      const page = await openShell(seededSettings({ ...PHONE, width, height }, record({ text: 'largest' })));
      if ((await page.locator('#os .full-screen').count()) > 0) await page.getByRole('button', { name: siteText.mobile.home }).click();
      await openSettings(page, true);
      await showSection(page, 'data', true);
      for (const which of ['resetFiles', 'resetSettings'] as const) {
        // Pressing the button scrolls it into view, so the section has scrolled.
        await page.getByRole('button', { name: settingsText[which].button, exact: true }).tap();
        await settle(page);
        const [dialog, panel] = await Promise.all([box(page, DIALOG), box(page, '#os .full-screen .view-content')]);
        if (dialog!.y < panel!.y || dialog!.y + dialog!.height > panel!.y + panel!.height) outside.push(`${width} × ${height} ${which}: ${dialog!.y} to ${dialog!.y + dialog!.height}, the panel ${panel!.y} to ${panel!.y + panel!.height}`);
        await page.keyboard.press('Escape');
        await settle(page);
      }
      await page.close();
    }
    expect(outside).toEqual([]);
  });
});
