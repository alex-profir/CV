// Settings for assistive technology (012-settings US5, FR-071, FR-073,
// SC-011) on the real build: axe finds nothing in any section, in both
// shells, in every preset at every text size, with the switch on, off and
// unable to change, and in both reset dialogs; the controls' roles, names
// and states are what a screen reader is told; and every section reads
// without sideways scrolling on a 320 px phone and with the text zoomed to
// 200%. The presets and sizes are seeded, so no theme change is under way
// when axe reads the colours.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { axeProblems } from '../../../../tools/site-check/src/parts/accessibility.ts';
import { zoomText } from '../../../../tools/site-check/src/parts/layout.ts';
import { CHOICES } from '../../src/settings/core.ts';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { axNodes } from '../helpers/ax.ts';
import { settle } from '../helpers/shell.ts';
import type { ShellOptions } from '../helpers/shell.ts';
import { ableToDraw, cutText, DESKTOP, DIALOG, isPhone, openSettingsPage, PHONE, record, seededSettings, SETTINGS, showSection } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 600_000 });

const SECTIONS = Object.keys(settingsText.sections) as (keyof typeof settingsText.sections)[];
const SHELLS = [
  ['desktop', DESKTOP],
  ['phone', PHONE],
] as const;
const SWITCH = `${SETTINGS} [role="switch"]`;

// Opens a reset's dialog from Data and waits for it.
async function openReset(page: Page, which: 'resetFiles' | 'resetSettings', phone: boolean): Promise<void> {
  const button = page.locator(SETTINGS).getByRole('button', { name: settingsText[which].button, exact: true });
  if (phone) await button.tap();
  else await button.click();
  await page.waitForSelector(DIALOG);
  await settle(page);
}

// What axe finds in each section, in order, labelled for the report.
async function sectionProblems(page: Page, options: Partial<ShellOptions>, label: string): Promise<string[]> {
  const found: string[] = [];
  for (const section of SECTIONS) {
    await showSection(page, section, isPhone(options));
    found.push(...(await axeProblems(page, '/', `${label}/${section}`)).map((problem) => `${problem.variant} ${problem.type} ${problem.subject}: ${problem.detail}`));
  }
  return found;
}

describe('012-settings-FR-073: axe finds no violation in Settings in any state (SC-011)', () => {
  for (const [shell, options] of SHELLS) {
    test(`${shell}: every section, in every preset at every text size, the switch on and off`, async () => {
      const found: string[] = [];
      for (const palette of CHOICES.palette) {
        for (const text of CHOICES.text) {
          const page = await openSettingsPage(seededSettings(ableToDraw(options), record({ palette, text })));
          found.push(...(await sectionProblems(page, options, `${shell}/${palette}/${text}`)));
          // Appearance again with the switch turned off.
          await showSection(page, 'appearance', isPhone(options));
          await page.locator(SWITCH).click();
          await settle(page);
          found.push(...(await axeProblems(page, '/', `${shell}/${palette}/${text}/appearance, wallpaper off`)).map((problem) => `${problem.variant} ${problem.type} ${problem.subject}: ${problem.detail}`));
          await page.close();
        }
      }
      expect(found).toEqual([]);
    });

    test(`${shell}: the switch unable to change with its reason, and both reset dialogs`, async () => {
      const found: string[] = [];
      for (const reducedMotion of ['no-preference', 'reduce'] as const) {
        const page = await openSettingsPage({ ...options, reducedMotion });
        found.push(...(await axeProblems(page, '/', `${shell}/switch unable, motion ${reducedMotion}`)).map((problem) => `${problem.variant} ${problem.type} ${problem.subject}: ${problem.detail}`));
        await page.close();
      }
      const page = await openSettingsPage(options);
      for (const which of ['resetFiles', 'resetSettings'] as const) {
        await showSection(page, 'data', isPhone(options));
        await openReset(page, which, isPhone(options));
        found.push(...(await axeProblems(page, '/', `${shell}/${which} dialog`)).map((problem) => `${problem.variant} ${problem.type} ${problem.subject}: ${problem.detail}`));
        await page.keyboard.press('Escape');
        await page.waitForSelector(DIALOG, { state: 'detached' });
      }
      expect(found).toEqual([]);
    });
  }
});

describe('012-settings-FR-071: a screen reader is told each control’s name, role and state, and why one can’t change', () => {
  test('Appearance: the Theme radio group and its presets, the chosen one checked, and the switch with its state', async () => {
    const page = await openSettingsPage(ableToDraw(seededSettings(DESKTOP, record({ palette: 'forest' }))));
    expect(await page.locator(`${SETTINGS} .settings-panel`).ariaSnapshot()).toBe(
      [
        `- region "${settingsText.sections.appearance}":`,
        `  - heading "${settingsText.sections.appearance}" [level=2]`,
        `  - text: ${settingsText.theme}`,
        `  - paragraph: ${settingsText.themeHint}`,
        `  - radiogroup "${settingsText.theme}":`,
        `    - radio "${settingsText.presets.graphite}"`,
        `    - radio "${settingsText.presets.ocean}"`,
        `    - radio "${settingsText.presets.ember}"`,
        `    - radio "${settingsText.presets.forest}" [checked]`,
        `    - radio "${settingsText.presets.violet}"`,
        '  - separator',
        `  - text: ${settingsText.wallpaper}`,
        `  - paragraph: ${settingsText.wallpaperHint}`,
        `  - switch "${settingsText.wallpaper}" [checked]`,
      ].join('\n'),
    );
  });

  test('the switch unable to change is disabled and described by its reason', async () => {
    const page = await openSettingsPage({ ...DESKTOP, reducedMotion: 'reduce' });
    expect(await page.locator(SWITCH).ariaSnapshot()).toBe(`- switch "${settingsText.wallpaper}" [disabled]`);
    expect(await axNodes(page, SWITCH)).toEqual([{ role: 'switch', name: settingsText.wallpaper, description: settingsText.reasons.motion, ignored: false }]);
  });

  test('Accessibility: three radio groups named by their labels, the chosen choice checked', async () => {
    const page = await openSettingsPage(seededSettings(DESKTOP, record({ transparency: 'solid', text: 'larger' })));
    await showSection(page, 'accessibility');
    expect(await page.locator(`${SETTINGS} [role="radiogroup"]`).count()).toBe(3);
    expect(await page.locator(`${SETTINGS} [role="radiogroup"]`).nth(0).ariaSnapshot()).toBe(`- radiogroup "${settingsText.motion}":\n  - radio "${settingsText.motionValues.system}" [checked]\n  - radio "${settingsText.motionValues.reduce}"`);
    expect(await page.locator(`${SETTINGS} [role="radiogroup"]`).nth(1).ariaSnapshot()).toBe(`- radiogroup "${settingsText.transparency}":\n  - radio "${settingsText.transparencyValues.system}"\n  - radio "${settingsText.transparencyValues.solid}" [checked]`);
    expect(await page.locator(`${SETTINGS} [role="radiogroup"]`).nth(2).ariaSnapshot()).toBe(`- radiogroup "${settingsText.text}":\n  - radio "${settingsText.textValues.default}"\n  - radio "${settingsText.textValues.larger}" [checked]\n  - radio "${settingsText.textValues.largest}"`);
  });
});

describe('012-settings-FR-073: every section reads without sideways scrolling from 320 px and at 200% text zoom', () => {
  for (const [label, options] of [
    ['a 320 px phone', { ...PHONE, width: 320, height: 640 }],
    ['a 320 px phone at 200% text zoom', { ...PHONE, width: 320, height: 640 }],
    ['a 1440 px desktop at 200% text zoom', DESKTOP],
  ] as const) {
    test(label, async () => {
      const cut: string[] = [];
      // A fresh page for each section, as the zoom sets each element's size once.
      for (const section of SECTIONS) {
        const page = await openSettingsPage(ableToDraw(options));
        await showSection(page, section, isPhone(options));
        if (label.endsWith('zoom')) await zoomText(page, 2);
        await settle(page);
        cut.push(...(await cutText(page)).map((text) => `${section}: ${text}`));
        const sideways = await page.locator(`${SETTINGS} *`).evaluateAll((all) => all.filter((part) => getComputedStyle(part).overflowX !== 'visible' && part.scrollWidth > part.clientWidth + 1).map((part) => part.className));
        cut.push(...sideways.map((name) => `${section}: .${name} scrolls sideways`));
        await page.close();
      }
      expect(cut).toEqual([]);
    });
  }
});
