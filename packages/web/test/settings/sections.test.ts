// Settings' sections (012-settings US1, FR-003, design D00): Appearance,
// Accessibility, Data and About, a sidebar beside the content on desktop and
// a grouped list with Back on a phone; the controls are exactly the ones the
// spec lists, none of those it leaves out.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { DESKTOP, openSettingsPage, PHONE, SETTINGS, showSection } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

const SECTIONS = ['appearance', 'accessibility', 'data', 'about'] as const;
const NAMES = SECTIONS.map((section) => settingsText.sections[section]);

// The section's controls, by role and accessible name, as a screen reader lists them.
async function controls(page: Page): Promise<string[]> {
  const snapshot = await page.locator(`${SETTINGS} .settings-panel`).ariaSnapshot();
  return [...snapshot.matchAll(/^\s*- (button|radio|switch|link) "([^"]*)"/gm)].map(([, role, name]) => `${role} ${name}`);
}

const PRESETS = Object.values(settingsText.presets).map((name) => `radio ${name}`);
const CONTROLS = {
  appearance: [...PRESETS, `switch ${settingsText.wallpaper}`],
  accessibility: [...Object.values(settingsText.motionValues), ...Object.values(settingsText.transparencyValues), ...Object.values(settingsText.textValues)].map((name) => `radio ${name}`),
  data: [`button ${settingsText.resetFiles.button}`, `button ${settingsText.resetSettings.button}`],
  about: [`link ${settingsText.about.openCv}`, `link ${settingsText.about.source}`, expect.stringMatching(/^link v\d+\.\d+\.\d+ · [\da-f]{7} · /)],
};

describe('012-settings-FR-003: four sections, a sidebar on desktop and a grouped list with Back on a phone, with only the listed controls', () => {
  test('desktop: the sidebar lists the four in order beside the content, the current one marked, each holding exactly its controls', async () => {
    const page = await openSettingsPage(DESKTOP);
    const nav = page.locator(`${SETTINGS} .settings-nav`);
    expect(await nav.getByRole('button').allTextContents()).toEqual(NAMES);
    for (const section of SECTIONS) {
      await showSection(page, section);
      expect(await nav.locator('[aria-current="page"]').allTextContents()).toEqual([settingsText.sections[section]]);
      const [side, content] = await Promise.all([nav.boundingBox(), page.locator(`${SETTINGS} .settings-panel`).boundingBox()]);
      expect(side!.x + side!.width).toBeLessThanOrEqual(content!.x);
      expect(await controls(page), section).toEqual(CONTROLS[section]);
    }
  });

  test('phone: the grouped list shows the four in order; a row opens its section full screen with Back, which returns to the list', async () => {
    const page = await openSettingsPage(PHONE);
    const list = page.locator(`${SETTINGS} .settings-groups`);
    expect(await list.locator('.settings-group-label').allTextContents()).toEqual(NAMES);
    for (const section of SECTIONS) {
      await showSection(page, section, true);
      expect(await list.count()).toBe(0);
      expect((await page.locator(`${SETTINGS} .settings-back`).textContent())?.trim()).toBe(settingsText.back);
      expect(await controls(page), section).toEqual(CONTROLS[section]);
      await page.locator(`${SETTINGS} .settings-back`).tap();
      await list.waitFor();
    }
  });
});
