// The still wallpaper and the switch (012-settings US2, FR-030, FR-032,
// FR-038, FR-039) on the real build: the two glows sit opposite each other
// about the centre in both shells; the switch is on by default below the
// picker; with motion reduced, by the system or by Always reduce, it is off,
// can't be turned on and says why, and the visitor's choice is kept so the
// movement can come back. The balls (FR-032, FR-037, FR-041, FR-045), moving
// and held still, are drawn by the real bundle on vgpu's mock adapter (T122),
// whose parameters writes hold the canvas's size, the balls' centres, the
// radius and the colours; the shader's falloff against the CSS, pixel for
// pixel, is the owner's (T100).
import { beforeAll, describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { buildWallpaper } from '../../scripts/build-site.ts';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { siteText } from '../../src/site-text.ts';
import { drag, openShell, openShellHeld, resize, settle } from '../helpers/shell.ts';
import type { ShellOptions } from '../helpers/shell.ts';
import { DESKTOP, drawnOnMock, openSettings, openSettingsPage, PHONE, PICKER, presetRadio, presetRgba, record, rootSettings, seededSession, seededSettings, SETTINGS, switchState, themeSettled, WALLPAPER_MOCK, wallpaperWrites } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 180_000 });

let bundle = '';
beforeAll(async () => void ({ code: bundle } = await buildWallpaper(WALLPAPER_MOCK)), 180_000);
const mocked = <T extends Partial<ShellOptions>>(options: T) => drawnOnMock(options, () => bundle);

type Point = [number, number];

// The still glows' centres in the shell's root `selector`, in CSS px of the viewport.
// With the canvas live the glows are hidden, so they are read with its mark
// taken off and put back in the same task, which nothing paints between.
const stillGlows = (page: Page, selector: string) =>
  page.locator(selector).evaluate((element): Point[] => {
    const box = element.getBoundingClientRect();
    const host = element.querySelector<HTMLElement>(':scope > .wallpaper[data-wallpaper-live]');
    delete host?.dataset['wallpaperLive'];
    const image = getComputedStyle(element).backgroundImage;
    if (host) host.dataset['wallpaperLive'] = '';
    return [...image.matchAll(/at ([\d.]+)% ([\d.]+)%/g)].map(([, x, y]) => [box.left + (Number(x) / 100) * box.width, box.top + (Number(y) / 100) * box.height]);
  });

// The balls' centres of each frame written so far, in CSS px of the viewport,
// with the canvas's size then. The canvas is a quarter of the screen, scaled
// up 4 times from the host's corner (contracts/wallpaper.md Geometry). A
// write of radius 1 is the renderer's placeholder before the first frame.
const frames = async (page: Page, host = '#os .wallpaper') => {
  const [left, top] = await page.locator(host).evaluate((element) => [element.getBoundingClientRect().left, element.getBoundingClientRect().top]);
  return (await wallpaperWrites(page))
    .map(({ floats }) => floats)
    .filter((floats) => floats[6] !== 1)
    .map((floats) => ({ size: [floats[0]!, floats[1]!], a: [left! + floats[2]! * 4, top! + floats[3]! * 4] as Point, b: [left! + floats[4]! * 4, top! + floats[5]! * 4] as Point, radius: floats[6]! * 4 }));
};

const near = (got: Point, want: Point, within = 1) => {
  expect(Math.abs(got[0] - want[0])).toBeLessThanOrEqual(within);
  expect(Math.abs(got[1] - want[1])).toBeLessThanOrEqual(within);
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

// Waits `count` of the page's animation frames.
const animationFrames = (page: Page, count = 30) =>
  page.evaluate((count) => new Promise((done) => {
    let left = count;
    const next = () => (--left <= 0 ? done(0) : requestAnimationFrame(next));
    requestAnimationFrame(next);
  }), count);

// Whether the host shows the drawing, and how many canvases it holds.
const shown = (page: Page) => page.locator('#os .desktop > .wallpaper').evaluate((host) => [host.hasAttribute('data-wallpaper-live'), host.querySelectorAll('canvas').length]);

// The parameters' two colours, `ca` and `cb`, as a preset's tokens read them.
const colours = (floats: number[]) => [floats.slice(8, 12), floats.slice(12, 16)].map(([r, g, b, a]) => [Math.round(r! * 255), Math.round(g! * 255), Math.round(b! * 255), Math.round(a! * 100) / 100]);

// The drawing is held: frames go by and nothing more is written.
async function held(page: Page): Promise<void> {
  await animationFrames(page);
  const before = (await wallpaperWrites(page)).length;
  await animationFrames(page);
  expect((await wallpaperWrites(page)).length).toBe(before);
}

const STILL = record({ wallpaper: 'still' });

describe('012-settings-FR-030 012-settings-FR-041 012-settings-FR-042 012-settings-FR-046: the switch moves and holds one drawing, and held it draws nothing more', () => {
  test('off: the balls halt, the one canvas stays live, then no frame is written, the last at the glow variables; on again: the first write is the held one', async () => {
    const page = await openShell(mocked(DESKTOP));
    await page.locator('#os .wallpaper[data-wallpaper-live]').waitFor({ state: 'attached' });
    await openSettings(page);
    const control = page.locator(`${SETTINGS} [role="switch"]`);
    await control.click();
    // The halt's place is written to the glow variables when the balls stop.
    await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--wallpaper-glow-x') !== '', undefined, { timeout: 10_000 });
    await held(page);
    expect(await shown(page)).toEqual([true, 1]);
    const last = (await frames(page)).at(-1)!;
    const [first, second] = await stillGlows(page, '#os .desktop');
    near(last.a, first!, 0.5);
    near(last.b, second!, 0.5);

    const count = (await frames(page)).length;
    await control.click();
    await expect.poll(async () => (await frames(page)).length).toBeGreaterThan(count);
    const moving = (await frames(page))[count]!;
    expect([moving.a, moving.b]).toEqual([last.a, last.b]);
    expect(await shown(page)).toEqual([true, 1]);
  });

  test('a visit starting still draws the kept place, live with one canvas, and writes no more', async () => {
    const page = await openShell(mocked(seededSettings(seededSession(DESKTOP, { balls: { x: 0.3, y: 0.6, vx: -0.05, vy: 0.02, t: 41 } }), STILL)));
    await page.locator('#os .wallpaper[data-wallpaper-live]').waitFor({ state: 'attached' });
    await held(page);
    expect(await shown(page)).toEqual([true, 1]);
    const [first, second] = await stillGlows(page, '#os .desktop');
    near(first!, [0.3 * 1440, 0.6 * 900], 0.5);
    const last = (await frames(page)).at(-1)!;
    near(last.a, first!, 0.5);
    near(last.b, second!, 0.5);
  });

  test('a theme change while held is drawn, ends on the new colours, and then writes no more', async () => {
    const page = await openShell(mocked(seededSettings(DESKTOP, STILL)));
    await page.locator('#os .wallpaper[data-wallpaper-live]').waitFor({ state: 'attached' });
    await openSettings(page);
    await held(page);
    const before = (await wallpaperWrites(page)).length;
    await presetRadio(page, 'ocean').click();
    await themeSettled(page);
    await held(page);
    const writes = await wallpaperWrites(page);
    expect(writes.length).toBeGreaterThan(before + 5);
    expect(colours(writes.at(-1)!.floats)).toEqual([presetRgba('ocean', 'color.wallpaper-glow'), presetRgba('ocean', 'color.wallpaper-glow-second')]);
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

  test('at 390 × 844 the canvas is 98 × 211 pixels and the written centres × 4 are the still glows\' within 0.5 CSS px in both axes', async () => {
    const page = await openShell(mocked({ ...PHONE, width: 390, height: 844 }));
    await page.locator('#os .home > .wallpaper[data-wallpaper-live]').waitFor({ state: 'attached' });
    expect(await page.locator('#os .home').evaluate((home) => [home.getBoundingClientRect().width, home.getBoundingClientRect().height])).toEqual([390, 844]);
    const [first, second] = await stillGlows(page, '#os .home');
    const frame = (await frames(page, '#os .home > .wallpaper')).at(-1)!;
    expect(frame.size).toEqual([98, 211]);
    near(frame.a, first!, 0.5);
    near(frame.b, second!, 0.5);
    expect(frame.radius).toBe(900);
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

// A browser that can't bend content with an SVG backdrop filter, as Firefox
// and Safari can't: no Chromium brand (src/os/lens.ts).
const NO_BEND = {
  beforeGoto: async (page: Page) => {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'userAgentData', { get: () => undefined }));
  },
};

// The last frame's dock box, in CSS px of the viewport, and its lens's
// corner radius, bevel and push in CSS px, and its fringe.
const lastLens = async (page: Page) => {
  const floats = (await wallpaperWrites(page)).at(-1)!.floats;
  return { box: floats.slice(16, 20).map((value) => value * 4), lens: [...floats.slice(20, 23).map((value) => value * 4), floats[23]!] };
};
const dockBox = (page: Page) => page.locator('#os .dock').evaluate((dock) => {
  const { x, y, width, height } = dock.getBoundingClientRect();
  return [x, y, width, height];
});
const closeTo = (got: number[], want: number[], within: number) => got.forEach((value, at) => expect(Math.abs(value - want[at]!), `${at}: ${value} vs ${want[at]}`).toBeLessThanOrEqual(within));

describe('012-settings-FR-083: where the browser can’t bend content, the wallpaper’s own drawing bends the wallpaper under the dock', () => {
  test('held still, at the dock’s box with the glass’s corners, bevel, push and fringe, and drawn again when the dock’s size changes', async () => {
    const page = await openShell(mocked(seededSettings({ ...DESKTOP, ...NO_BEND }, STILL)));
    await page.locator('#os .wallpaper[data-wallpaper-live]').waitFor({ state: 'attached' });
    await held(page);
    const first = await lastLens(page);
    closeTo(first.box, await dockBox(page), 0.25);
    closeTo(first.lens, [26, 26, 56, 0.12], 0.001);
    await page.evaluate(() => (document.documentElement.dataset['text'] = 'largest'));
    await settle(page);
    await held(page);
    const wider = await lastLens(page);
    const box = await dockBox(page);
    expect(box[2]).toBeGreaterThan(first.box[2]! + 1);
    closeTo(wider.box, box, 0.25);
  });

  test('nothing is bent while a window is behind the dock, and the bend comes back once it has gone', async () => {
    const page = await openShell(mocked(seededSettings({ ...DESKTOP, ...NO_BEND }, STILL)));
    await page.locator('#os .wallpaper[data-wallpaper-live]').waitFor({ state: 'attached' });
    await held(page);
    expect((await lastLens(page)).lens[2]).toBeCloseTo(56, 3);
    const title = await page.locator('#os .window[data-view="cv"] .title-bar').boundingBox();
    const [, dockTop] = await dockBox(page);
    const cv = (await page.locator('#os .window[data-view="cv"]').boundingBox())!;
    const down = dockTop! - (cv.y + cv.height) + 40;
    await drag(page, { x: title!.x + 200, y: title!.y + 10 }, { x: title!.x + 200, y: title!.y + 10 + down });
    await settle(page);
    await held(page);
    expect((await lastLens(page)).lens[2]).toBe(0);
    await drag(page, { x: title!.x + 200, y: title!.y + 10 + down }, { x: title!.x + 200, y: title!.y + 10 });
    await settle(page);
    await held(page);
    expect((await lastLens(page)).lens[2]).toBeCloseTo(56, 3);
  });

  test('nothing is bent by the drawing where the browser bends content itself, or with transparency reduced', async () => {
    for (const options of [DESKTOP, seededSettings({ ...DESKTOP, ...NO_BEND }, record({ transparency: 'solid', wallpaper: 'still' }))]) {
      const page = await openShell(mocked(options));
      await page.locator('#os .wallpaper[data-wallpaper-live]').waitFor({ state: 'attached' });
      await animationFrames(page);
      expect((await lastLens(page)).lens[2]).toBe(0);
      await page.close();
    }
  });
});
