// The theme picker (012-settings US1, FR-014, design D01 to D05) on the real
// build: five thumbnails in order, each its own preset's wallpaper with the
// glows at their start places, the chosen one told apart by a ring, a check
// and a bolder name, and none of them moving, even while the page changes.
import { describe, expect, test, vi } from 'vitest';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { CHOICES } from '../../src/settings/core.ts';
import { choosePreset, DESKTOP, openSettingsPage, PICKER, presetRgba, rgba } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

const THUMBS = `${PICKER} .settings-thumb`;

describe('012-settings-FR-014: the presets are one group of named thumbnails, the chosen one shown by more than colour, none moving', () => {
  test('five radios in order, each thumbnail its preset’s two glows at 18% 12% and 82% 88%; Graphite chosen with a check and a semibold name', async () => {
    const page = await openSettingsPage(DESKTOP);
    const radios = page.locator(PICKER).getByRole('radio');
    expect(await radios.evaluateAll((list) => list.map((radio) => radio.textContent?.trim()))).toEqual(CHOICES.palette.map((preset) => settingsText.presets[preset]));
    expect(await page.locator(PICKER).getAttribute('aria-labelledby').then((id) => page.locator(`#${id}`).textContent())).toBe(settingsText.theme);
    const thumbs = await page.locator(THUMBS).evaluateAll((list) => list.map((thumb) => ({ palette: thumb.getAttribute('data-palette'), image: getComputedStyle(thumb).backgroundImage })));
    expect(thumbs.map((thumb) => thumb.palette)).toEqual([...CHOICES.palette]);
    for (const [at, preset] of CHOICES.palette.entries()) {
      const image = thumbs[at]!.image;
      expect((image.match(/rgba?\([^)]*\)/g) ?? []).map(rgba).filter((colour) => colour[3] !== 0).slice(0, 2), preset).toEqual([presetRgba(preset, 'color.wallpaper-glow'), presetRgba(preset, 'color.wallpaper-glow-second')]);
      expect(image.match(/at \d+% \d+%/g), preset).toEqual(['at 18% 12%', 'at 82% 88%']);
    }
    const marks = await radios.evaluateAll((list) =>
      list.map((radio) => ({
        checked: radio.getAttribute('aria-checked'),
        check: getComputedStyle(radio.querySelector('.settings-check')!).display !== 'none',
        ring: getComputedStyle(radio.querySelector('.settings-thumb')!).outlineStyle,
        weight: getComputedStyle(radio.querySelector('.settings-preset-name')!).fontWeight,
      })),
    );
    expect(marks).toEqual(CHOICES.palette.map((preset) => (preset === 'graphite' ? { checked: 'true', check: true, ring: 'solid', weight: '600' } : { checked: 'false', check: false, ring: 'none', weight: '500' })));
  });

  test('while the page changes to Ocean, no thumbnail animates and each keeps its own colours', async () => {
    const page = await openSettingsPage(DESKTOP);
    await choosePreset(page, 'ocean');
    await page.waitForTimeout(250);
    const during = await page.locator(THUMBS).evaluateAll((list) => list.map((thumb) => ({ animations: thumb.getAnimations({ subtree: true }).length, glow: getComputedStyle(thumb).getPropertyValue('--token-color-wallpaper-glow') })));
    expect(during.map((thumb) => thumb.animations)).toEqual([0, 0, 0, 0, 0]);
    expect(during.map((thumb) => rgba(thumb.glow))).toEqual(CHOICES.palette.map((preset) => presetRgba(preset, 'color.wallpaper-glow')));
  });
});
