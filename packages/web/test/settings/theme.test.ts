// A preset applied everywhere at once (012-settings US1, FR-015, FR-017,
// FR-025, FR-026) on the real build: the shell, the open CV, Terminal and
// Playground windows, the editor's own colours and the still wallpaper take
// Ocean without a reload and keep their state; focus stays on the choice and
// "Theme: Ocean" is said once; on a phone the home screen's wallpaper too.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { openShell, settle } from '../helpers/shell.ts';
import { EDITOR, openPlayground, playgroundOptions, setCode, waitReady } from '../helpers/playground.ts';
import { openTerminal } from '../helpers/terminal.ts';
import { openSettings, PHONE, presetRadio, presetRgba, rgba, rootColours, presetColours, showSection, themeSettled } from '../helpers/settings.ts';
import type { Rgba } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 180_000 });

// Records every text the shell's own status region shows, in order, from the
// page's first script on: the Terminal and the Playground have regions of
// their own, earlier in the page.
const RECORD = () => {
  const heard: string[] = [];
  Object.assign(window, { heard });
  new MutationObserver(() => {
    const text = document.querySelector('#os [role="status"][data-req="005-os-shell-FR-041"]')?.textContent ?? '';
    if (text !== '' && heard.at(-1) !== text) heard.push(text);
  }).observe(document, { subtree: true, childList: true, characterData: true });
};
const heard = async (page: Page) => (await page.evaluate(() => (window as unknown as { heard: string[] }).heard.slice())).join(' ');

// The colours a background image's gradients hold, in order, without
// their `transparent` stops.
async function gradientColours(page: Page, selector: string): Promise<Rgba[]> {
  const image = await page.locator(selector).evaluate((element) => getComputedStyle(element).backgroundImage);
  return (image.match(/rgba?\([^)]*\)/g) ?? []).map(rgba).filter((colour) => colour[3] !== 0);
}

const glows = (palette: 'graphite' | 'ocean') => [presetRgba(palette, 'color.wallpaper-glow'), presetRgba(palette, 'color.wallpaper-glow-second')];

describe('012-settings-FR-015 012-settings-FR-017 012-settings-FR-025 012-settings-FR-026: a preset applies at once to the shell, every open window and the still wallpaper', () => {
  test('desktop: with the CV, the Terminal and the Playground open, Ocean by the keyboard re-colours them all, keeps their state, keeps focus and is said once', async () => {
    const page = await openShell(playgroundOptions({ beforeGoto: async (target) => void (await target.addInitScript(RECORD)) }));
    await page.locator('#os .dock-item[data-app="cv"]').click();
    await openTerminal(page, 'desktop');
    await openPlayground(page);
    await waitReady(page);
    await setCode(page, 'const kept = 1;');
    await openSettings(page);
    expect((await gradientColours(page, '#os .desktop')).slice(0, 2)).toEqual(glows('graphite'));

    await presetRadio(page, 'graphite').focus();
    await page.keyboard.press('ArrowRight');
    await themeSettled(page);

    expect(await page.evaluate(() => [...document.querySelectorAll('#os .desktop-area > .window')].map((window) => window.getAttribute('data-view')).sort())).toEqual(['cv', 'playground', 'settings', 'terminal']);
    expect(await rootColours(page)).toEqual(presetColours('ocean'));
    expect((await gradientColours(page, '#os .desktop')).slice(0, 2)).toEqual(glows('ocean'));
    // The Terminal's selection, as its style sheet draws it.
    const selection = await page.locator('#os .terminal').evaluate((element) => getComputedStyle(element.querySelector('*') ?? element, '::selection').backgroundColor);
    expect(rgba(selection)).toEqual(presetRgba('ocean', 'color.terminal-selection'));
    // The editor's own colours, which Monaco keeps as its variables.
    const editor = await page.locator(`${EDITOR} .monaco-editor`).evaluate((element) => ['--vscode-editor-selectionBackground', '--vscode-focusBorder'].map((name) => getComputedStyle(element).getPropertyValue(name).trim()));
    expect(editor.map(rgba)).toEqual([presetRgba('ocean', 'color.code.selection'), presetRgba('ocean', 'color.focus-shell')]);
    expect((await page.locator(`${EDITOR} .view-lines`).innerText()).replace(/\s+/g, ' ').trim()).toBe('const kept = 1;');

    expect(await presetRadio(page, 'ocean').getAttribute('aria-checked')).toBe('true');
    expect(await presetRadio(page, 'ocean').evaluate((radio) => radio === document.activeElement)).toBe(true);
    await expect.poll(async () => (await heard(page)).match(/Theme: Ocean/g)).toEqual(['Theme: Ocean']);
  });

  test('phone: Ocean tapped in Appearance re-colours the shell and the home screen’s wallpaper', async () => {
    const page = await openShell(PHONE);
    await openSettings(page, true);
    await showSection(page, 'appearance', true);
    await presetRadio(page, 'ocean').tap();
    await themeSettled(page);
    expect(await rootColours(page)).toEqual(presetColours('ocean'));
    expect((await gradientColours(page, '#os .home')).slice(0, 2)).toEqual(glows('ocean'));
    await settle(page);
  });
});
