// The still wallpaper and the switch (012-settings US2, FR-030, FR-032,
// FR-038, FR-039) on the real build: the two glows sit opposite each other
// about the centre in both shells; the switch is on by default below the
// picker; with motion reduced, by the system or by Always reduce, it is off,
// can't be turned on and says why, and the visitor's choice is kept so the
// movement can come back. The moving balls (FR-032, FR-037, FR-045) are
// drawn by the real bundle on vgpu's mock adapter (T122), whose parameters
// writes hold the canvas's size, the balls' centres and the radius; the
// shader's falloff against the CSS, pixel for pixel, is the owner's (T100).
import { beforeAll, describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { buildWallpaper } from '../../scripts/build-site.ts';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { siteText } from '../../src/site-text.ts';
import { openShell, openShellHeld, resize, settle } from '../helpers/shell.ts';
import type { ShellOptions } from '../helpers/shell.ts';
import { DESKTOP, drawnOnMock, openSettings, openSettingsPage, PHONE, PICKER, record, rootSettings, seededSession, seededSettings, SETTINGS, switchState, WALLPAPER_MOCK, wallpaperWrites } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 180_000 });

let bundle = '';
beforeAll(async () => void ({ code: bundle } = await buildWallpaper(WALLPAPER_MOCK)), 180_000);
const mocked = <T extends Partial<ShellOptions>>(options: T) => drawnOnMock(options, () => bundle);

type Point = [number, number];

// The still glows' centres in the shell's root `selector`, in CSS px of the viewport.
const stillGlows = (page: Page, selector: string) =>
  page.locator(selector).evaluate((element): Point[] => {
    const box = element.getBoundingClientRect();
    return [...getComputedStyle(element).backgroundImage.matchAll(/at ([\d.]+)% ([\d.]+)%/g)].map(([, x, y]) => [box.left + (Number(x) / 100) * box.width, box.top + (Number(y) / 100) * box.height]);
  });

// The balls' centres of each frame written so far, in CSS px of the viewport,
// with the viewport's size then. The canvas is a quarter of the screen,
// scaled up from the host's corner. A write of radius 1 is the renderer's
// placeholder before the first frame.
const frames = async (page: Page) => {
  const [left, top, width, height] = await page.locator('#os .wallpaper').evaluate((host) => [host.getBoundingClientRect().left, host.getBoundingClientRect().top, innerWidth, innerHeight]);
  return (await wallpaperWrites(page))
    .map(({ floats }) => floats)
    .filter((floats) => floats[6] !== 1)
    .map((floats) => {
      const k = width! / floats[0]!;
      return { size: [floats[0]!, floats[1]!], a: [left! + floats[2]! * k, top! + floats[3]! * k] as Point, b: [left! + floats[4]! * k, top! + floats[5]! * k] as Point };
    });
};

const near = (got: Point, want: Point) => {
  expect(Math.abs(got[0] - want[0])).toBeLessThanOrEqual(1);
  expect(Math.abs(got[1] - want[1])).toBeLessThanOrEqual(1);
};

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

describe('012-settings-FR-032 012-settings-FR-045: the moving balls\' first frame is where the still glows were', () => {
  test.each([
    ['nothing kept, at 18% 12% and its mirror', DESKTOP],
    ['a kept session place', seededSession(DESKTOP, { balls: { x: 0.3, y: 0.6, vx: -0.05, vy: 0.02, t: 41 } })],
  ])('%s: the first write\'s centres are the still glows\' within 1 CSS px', async (_, options) => {
    const { page, release } = await openShellHeld(mocked(options));
    const [first, second] = await stillGlows(page, '#os .desktop');
    await release();
    await page.locator('#os .wallpaper[data-wallpaper-live]').waitFor({ state: 'attached' });
    const [frame] = await frames(page);
    near(frame!.a, first!);
    near(frame!.b, second!);
  });
});

describe('012-settings-FR-030: the switch starts and stops the moving wallpaper', () => {
  test('on: the host is live with one canvas; off: neither', async () => {
    const page = await openShell(mocked(seededSettings(DESKTOP, record({ wallpaper: 'still' }))));
    const host = page.locator('#os .desktop > .wallpaper');
    const shown = () => host.evaluate((element) => [element.hasAttribute('data-wallpaper-live'), element.querySelectorAll('canvas').length]);
    expect(await shown()).toEqual([false, 0]);
    await openSettings(page);
    const control = page.locator(`${SETTINGS} [role="switch"]`);
    await control.click();
    await expect.poll(shown).toEqual([true, 1]);
    await control.click();
    await expect.poll(shown, { timeout: 10_000 }).toEqual([false, 0]);
  });
});

describe('012-settings-FR-037: a resize keeps the balls mirrored about the new centre, on screen', () => {
  test('after the viewport shrinks, the next frame\'s centres sum to the new size within 1 CSS px and both are on screen', async () => {
    const page = await openShell(mocked(DESKTOP));
    await page.locator('#os .wallpaper[data-wallpaper-live]').waitFor({ state: 'attached' });
    await resize(page, 1200, 700);
    await expect.poll(async () => (await frames(page)).at(-1)!.size).toEqual([300, 175]);
    const { a, b } = (await frames(page)).at(-1)!;
    near([a[0] + b[0], a[1] + b[1]], [1200, 700]);
    for (const [x, y] of [a, b]) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(1200);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(700);
    }
  });

  test('a resize that switches to the phone shell moves the moving wallpaper to the home screen\'s host, live once home', async () => {
    const page = await openShell(mocked(DESKTOP));
    await page.locator('#os .desktop > .wallpaper[data-wallpaper-live]').waitFor({ state: 'attached' });
    await resize(page, 900, 700);
    // The phone opens with the CV full screen, which covers and pauses the wallpaper.
    await page.getByRole('button', { name: siteText.mobile.home }).click();
    await expect.poll(() => page.locator('#os .home > .wallpaper').evaluate((host) => [host.hasAttribute('data-wallpaper-live'), host.querySelectorAll('canvas').length])).toEqual([true, 1]);
  });
});
