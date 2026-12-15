// Where the balls stop (012-settings US2, FR-032, FR-039, FR-042,
// contracts/wallpaper.md Where the balls stop) on the real build. Headless
// Chromium has no WebGPU adapter, so the page has a stand-in one and the
// wallpaper's bundle is replaced by a stub that draws nothing: its halt ends
// at 25% 37.5% after 300 ms, and its balls are at 40% 20% meanwhile. Turned
// off, the still glows take the halt's place; with motion reduced, the
// balls' place at once; turned on again, the bundle starts from there; a
// reload starts from the kept place too (FR-045), which the session holds.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { openShell, openShellHeld, settle } from '../helpers/shell.ts';
import type { ShellOptions } from '../helpers/shell.ts';
import { ableToDraw, DESKTOP, openSettings, PHONE, SETTINGS, seededSession, showSection } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

const STUB = `
const seen = (window.wallpaperStub ??= { starts: [] });
export async function start(host, options) {
  seen.starts.push(options.kept ?? null);
  const canvas = document.createElement('canvas');
  host.append(canvas);
  options.signal.addEventListener('abort', () => canvas.remove(), { once: true });
  return {
    drawn: Promise.resolve(),
    stop: () => canvas.remove(),
    settle: () => new Promise((done) => setTimeout(() => done({ x: 0.25, y: 0.375 }), 300)),
    position: () => ({ x: 0.4, y: 0.2 }),
    balls: () => ({ x: 0.4, y: 0.2, vx: 0.01, vy: -0.02, t: 7 }),
  };
}`;

// A page that can draw, with the stub for the bundle and no service worker
// to answer for it.
function stubbed<T extends Partial<ShellOptions>>(options: T): T & { serviceWorkers: 'block'; beforeGoto: NonNullable<ShellOptions['beforeGoto']> } {
  const able = ableToDraw({ ...options, serviceWorkers: 'block' as const });
  return {
    ...able,
    beforeGoto: async (page) => {
      await able.beforeGoto(page);
      await page.route(/\/assets\/wallpaper-[\w-]+\.js$/, (route) => route.fulfill({ contentType: 'text/javascript', body: STUB }));
    },
  };
}

const glows = (page: Page, selector: string) => page.locator(selector).evaluate((element) => getComputedStyle(element).backgroundImage.match(/at [\d.]+% [\d.]+%/g));
const live = (page: Page) => page.locator('#os .wallpaper[data-wallpaper-live]').waitFor({ state: 'attached' });
const starts = (page: Page) => page.evaluate(() => (window as unknown as { wallpaperStub?: { starts: unknown[] } }).wallpaperStub?.starts ?? []);

async function turnOff(page: Page, phone: boolean): Promise<void> {
  await openSettings(page, phone);
  if (phone) await showSection(page, 'appearance', true);
  const control = page.locator(`${SETTINGS} [role="switch"]`);
  if (phone) await control.tap();
  else await control.click();
}

describe('012-settings-FR-042 012-settings-FR-032: turned off, the balls halt and the still glows sit where they stopped', () => {
  test.each([
    ['desktop', DESKTOP, '#os .desktop', false],
    ['phone', PHONE, '#os .home', true],
  ])('%s: the halt\'s place is written and the glows show there and at its mirror', async (_, shell, selector, phone) => {
    const page = await openShell(stubbed(shell));
    await live(page);
    // The canvas shows, so the glows are hidden, with no place of their own yet.
    expect(await glows(page, selector)).toBeNull();
    expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--wallpaper-glow-x'))).toBe('');
    await turnOff(page, phone);
    await expect.poll(() => glows(page, selector)).toEqual(['at 25% 37.5%', 'at 75% 62.5%']);
    expect(await page.evaluate(() => [document.documentElement.style.getPropertyValue('--wallpaper-glow-x'), document.documentElement.style.getPropertyValue('--wallpaper-glow-y')])).toEqual(['25%', '37.5%']);
  });
});

describe('012-settings-FR-039: with motion reduced, the balls stop at once where they are', () => {
  test('the system asking for reduced motion writes the balls\' place, not a halt\'s', async () => {
    const page = await openShell(stubbed(DESKTOP));
    await live(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => glows(page, '#os .desktop'), { timeout: 250 }).toEqual(['at 40% 20%', 'at 60% 80%']);
    await expect.poll(() => page.locator('#os .wallpaper canvas').count()).toBe(0);
  });
});

describe('012-settings-FR-032 012-settings-FR-045: turned on again the balls start where they stopped; a reload starts there too', () => {
  test('the first start has no place, the next one the halt\'s; after a reload the glows are at the halt\'s place', async () => {
    const page = await openShell(stubbed(DESKTOP));
    await live(page);
    await turnOff(page, false);
    await expect.poll(() => glows(page, '#os .desktop')).toEqual(['at 25% 37.5%', 'at 75% 62.5%']);
    await page.locator(`${SETTINGS} [role="switch"]`).click();
    await expect.poll(() => starts(page)).toEqual([null, { x: 0.25, y: 0.375, vx: 0, vy: 0, t: 7 }]);
    await live(page);
    await page.locator(`${SETTINGS} [role="switch"]`).click();
    await expect.poll(() => page.locator('#os .wallpaper canvas').count()).toBe(0);
    await page.reload();
    await settle(page);
    expect(await glows(page, '#os .desktop')).toEqual(['at 25% 37.5%', 'at 75% 62.5%']);
  });
});

describe('012-settings-FR-045: the balls carry on from the session', () => {
  test('leaving the page keeps the moving balls\' place, velocity and clock', async () => {
    const page = await openShell(stubbed(DESKTOP));
    await live(page);
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide')));
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cv-session') ?? 'null')?.balls)).toEqual({ x: 0.4, y: 0.2, vx: 0.01, vy: -0.02, t: 7 });
  });

  test.each([
    ['desktop', DESKTOP, '#os .desktop'],
    ['phone', PHONE, '#os .home'],
  ])('%s: the first paint shows the glows at the kept place, and the balls start there with the kept velocity and clock', async (_, shell, selector) => {
    const kept = { x: 0.3, y: 0.6, vx: -0.05, vy: 0.02, t: 41 };
    const { page, release } = await openShellHeld(stubbed(seededSession(shell, { balls: kept })));
    expect(await glows(page, selector)).toEqual(['at 30% 60%', 'at 70% 40%']);
    await release();
    await expect.poll(() => starts(page)).toEqual([kept]);
  });

  test('a session with the balls off the screen gives the defaults', async () => {
    const { page } = await openShellHeld(stubbed(seededSession(DESKTOP, { balls: { x: 1.5, y: 0.6, vx: 0, vy: 0, t: 1 } })));
    expect(await glows(page, '#os .desktop')).toEqual(['at 18% 12%', 'at 82% 88%']);
  });
});

// Every frame from the page's first: whether the canvas's host shows at all
// and how many still glows are drawn, in the shell's root `selector`.
const RECORD_SWAP = (selector: string) => {
  const frames: { shown: boolean; glows: number }[] = [];
  Object.assign(window, { swapFrames: frames });
  const frame = () => {
    const host = document.querySelector(`${selector} > .wallpaper`);
    const root = document.querySelector(selector);
    if (host !== null && root !== null && document.querySelector('#os[data-ready]') !== null)
      frames.push({ shown: Number(getComputedStyle(host).opacity) > 0, glows: getComputedStyle(root).backgroundImage.match(/at [\d.]+% [\d.]+%/g)?.length ?? 0 });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};

describe('012-settings-FR-046 012-settings-FR-042: the canvas and the still glows swap in one frame both ways, with no fade', () => {
  test.each([
    ['desktop', DESKTOP, '#os .desktop', false],
    ['phone', PHONE, '#os .home', true],
  ])('%s: no frame shows both or neither, on starting and on turning off', async (_, shell, selector, phone) => {
    const able = stubbed(shell);
    const page = await openShell({ ...able, beforeGoto: async (target) => {
      await target.addInitScript(RECORD_SWAP, selector);
      await able.beforeGoto(target);
    } });
    await live(page);
    await turnOff(page, phone);
    await expect.poll(() => page.locator('#os .wallpaper canvas').count()).toBe(0);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const frames = await page.evaluate(() => (window as unknown as { swapFrames: { shown: boolean; glows: number }[] }).swapFrames.slice());
    // Both states were seen, in order: the glows, the canvas, the glows again.
    const states = frames.map((frame) => (frame.shown ? 'canvas' : 'glows')).filter((state, index, all) => state !== all[index - 1]);
    expect(states).toEqual(['glows', 'canvas', 'glows']);
    expect(frames.filter((frame) => frame.shown === (frame.glows === 2) || (frame.glows !== 0 && frame.glows !== 2))).toEqual([]);
  });
});
