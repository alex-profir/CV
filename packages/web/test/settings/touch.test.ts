// Settings by touch (012-settings US5, FR-072) on the real build's phone
// shell: every target in every section and in both reset dialogs is at
// least 44 by 44 CSS px, and every action is a single tap. A stand-in GPU
// adapter leaves the switch able to change, as a phone drawing the
// wallpaper would.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { filesText } from '../../src/apps/files/files-text.ts';
import { HOME, kept, seeded } from '../helpers/files.ts';
import { settle } from '../helpers/shell.ts';
import { ableToDraw, DEFAULTS, DIALOG, openSettingsPage, PHONE, presetRadio, rootSettings, SETTINGS, showSection } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

const SECTIONS = Object.keys(settingsText.sections) as (keyof typeof settingsText.sections)[];
const TARGETS = `${SETTINGS} :is(button, a[href], [role="radio"], [role="switch"]), ${DIALOG} button`;

// Every shown target smaller than 44 × 44, as its text and size.
const small = (page: Page, where: string) =>
  page.locator(TARGETS).evaluateAll(
    (targets, label) =>
      targets
        .filter((target) => target.getClientRects().length > 0)
        .map((target) => ({ name: (target.getAttribute('aria-label') ?? target.textContent ?? '').trim(), box: target.getBoundingClientRect() }))
        .filter(({ box }) => box.width < 44 || box.height < 44)
        .map(({ name, box }) => `${label}: "${name}" ${Math.round(box.width)} × ${Math.round(box.height)}`),
    where,
  );

// Taps the button named `name` in Settings, or in its dialog.
async function tapButton(page: Page, name: string): Promise<void> {
  await page.locator(SETTINGS).getByRole('button', { name, exact: true }).tap();
  await settle(page);
}

describe('012-settings-FR-072: on a phone every action in Settings is a single tap on a target of at least 44 × 44 CSS px', () => {
  test('every target in the list, each section and both reset dialogs is at least 44 × 44', async () => {
    const page = await openSettingsPage(ableToDraw(PHONE));
    const found = await small(page, 'the list');
    for (const section of SECTIONS) {
      await showSection(page, section, true);
      found.push(...(await small(page, section)));
    }
    await showSection(page, 'data', true);
    for (const which of ['resetFiles', 'resetSettings'] as const) {
      await tapButton(page, settingsText[which].button);
      await page.waitForSelector(DIALOG);
      found.push(...(await small(page, `${which} dialog`)));
      await tapButton(page, which === 'resetFiles' ? filesText.keepThem : settingsText.resetSettings.keep);
    }
    expect(found).toEqual([]);
  });

  test('a section, a preset, the switch, each choice, Back, and Reset settings confirmed, each by one tap', async () => {
    const page = await openSettingsPage(ableToDraw(PHONE));
    await tapButton(page, settingsText.sections.appearance);
    await presetRadio(page, 'violet').tap();
    await page.locator(`${SETTINGS} [role="switch"]`).tap();
    expect(await rootSettings(page)).toEqual({ ...DEFAULTS, palette: 'violet', wallpaper: 'still' });

    await tapButton(page, settingsText.back);
    await tapButton(page, settingsText.sections.accessibility);
    for (const name of [settingsText.motionValues.reduce, settingsText.transparencyValues.solid, settingsText.textValues.largest]) await page.locator(SETTINGS).getByRole('radio', { name, exact: true }).tap();
    expect(await rootSettings(page)).toEqual({ ...DEFAULTS, palette: 'violet', wallpaper: 'still', motion: 'reduce', transparency: 'solid', text: 'largest' });

    await tapButton(page, settingsText.back);
    await tapButton(page, settingsText.sections.data);
    await tapButton(page, settingsText.resetSettings.button);
    await tapButton(page, settingsText.resetSettings.confirm);
    expect(await rootSettings(page)).toEqual(DEFAULTS);
  });

  test('Reset my files confirmed by one tap removes the visitor’s files', async () => {
    const page = await openSettingsPage(seeded(PHONE, [{ path: `${HOME}/a.txt`, kind: 'file', text: 'a' }], {}));
    await tapButton(page, settingsText.sections.data);
    await tapButton(page, settingsText.resetFiles.button);
    await tapButton(page, filesText.reset);
    expect(await page.locator(DIALOG).count()).toBe(0);
    expect(await kept(page)).toEqual({});
  });
});
