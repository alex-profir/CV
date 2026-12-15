// The still wallpaper and the switch (012-settings US2, FR-030, FR-032,
// FR-038, FR-039) on the real build: the two glows sit opposite each other
// about the centre in both shells; the switch is on by default below the
// picker; with motion reduced, by the system or by Always reduce, it is off,
// can't be turned on and says why, and the visitor's choice is kept so the
// movement can come back. The moving frame itself needs a GPU adapter, which
// headless Chromium has not (T043's pixel part is the owner's, with T100).
import { describe, expect, test, vi } from 'vitest';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { openShell, settle } from '../helpers/shell.ts';
import { DESKTOP, openSettingsPage, PHONE, PICKER, record, rootSettings, seededSettings, SETTINGS, switchState } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

describe('012-settings-FR-032: the still glows are a mirrored pair about the centre, where the balls start', () => {
  test.each([
    ['desktop', DESKTOP, '#os .desktop'],
    ['phone', PHONE, '#os .home'],
  ])('%s: the first glow at 18% 12%, the second at 82% 88%', async (_, shell, selector) => {
    const page = await openShell(shell);
    const image = await page.locator(selector).evaluate((element) => getComputedStyle(element).backgroundImage);
    expect(image.match(/at \d+% \d+%/g)).toEqual(['at 18% 12%', 'at 82% 88%']);
  });
});

describe('012-settings-FR-030: the Moving wallpaper switch is below the presets and on by default', () => {
  test('the switch follows the picker, is named Moving wallpaper and keeps moving as the default choice', async () => {
    const page = await openSettingsPage(DESKTOP);
    const [picker, control] = await Promise.all([page.locator(PICKER).boundingBox(), page.locator(`${SETTINGS} [role="switch"]`).boundingBox()]);
    expect(control!.y).toBeGreaterThan(picker!.y + picker!.height);
    expect(await page.getByRole('switch', { name: settingsText.wallpaper }).count()).toBe(1);
    expect((await rootSettings(page)).wallpaper).toBe('moving');
  });
});

describe('012-settings-FR-038: nothing but the wallpaper takes part in it', () => {
  test('the host is empty of anything but a canvas and is under every other part of the shell', async () => {
    const page = await openShell(DESKTOP);
    const host = page.locator('#os .desktop > .wallpaper');
    expect(await host.evaluate((element) => [element.getAttribute('aria-hidden'), getComputedStyle(element).zIndex, getComputedStyle(element).pointerEvents, element.previousElementSibling])).toEqual(['true', '-1', 'none', null]);
  });
});

describe('012-settings-FR-039: with motion reduced the wallpaper is still, the switch says why, and the choice is kept', () => {
  test.each([
    ['the system asks for reduced motion', { ...DESKTOP, reducedMotion: 'reduce' as const }],
    ['the visitor chose Always reduce', seededSettings(DESKTOP, record({ motion: 'reduce' }))],
  ])('when %s: off, disabled, with the motion reason; a click changes nothing', async (_, options) => {
    const page = await openSettingsPage(options);
    expect(await switchState(page)).toEqual({ checked: 'false', disabled: 'true', reason: settingsText.reasons.motion });
    await page.locator(`${SETTINGS} [role="switch"]`).click({ force: true });
    await settle(page);
    expect((await rootSettings(page)).wallpaper).toBe('moving');
    expect(await page.locator('#os .wallpaper canvas').count()).toBe(0);
  });

  test('when the system stops reducing motion, the reason it gave goes and the kept choice still holds', async () => {
    const page = await openSettingsPage({ ...DESKTOP, reducedMotion: 'reduce' });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await settle(page);
    // Headless Chromium has no adapter, so the reason left is the browser's.
    await expect.poll(async () => (await switchState(page)).reason).toBe(settingsText.reasons.graphics);
    expect((await rootSettings(page)).wallpaper).toBe('moving');
  });
});
