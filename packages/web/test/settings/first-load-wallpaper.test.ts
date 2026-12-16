// The wallpaper never slows the first load (012-settings US2, FR-042,
// SC-008) on the real build: its bundle is asked for only after the shell is
// ready, and only when forced colors are off and the browser offers a WebGPU
// adapter, with the switch on or off and motion reduced or not, as it also
// draws the still wallpaper (contracts/wallpaper.md Held still). A stand-in
// adapter makes the browser look able, so the request is seen when allowed.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { openShell, settle } from '../helpers/shell.ts';
import type { ShellOptions } from '../helpers/shell.ts';
import { DESKTOP, record, seededSettings } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

// Records, from the first script, when the wallpaper's bundle is asked for
// and when the shell is ready; and, with `able`, an adapter that is there.
const RECORD = (able: boolean) => {
  const times: Record<string, number> = {};
  Object.assign(window, { times });
  if (able && 'gpu' in navigator) Object.defineProperty(GPU.prototype, 'requestAdapter', { value: async () => ({ requestDevice: () => Promise.reject(new Error('stand-in')) }) });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (/\/assets\/wallpaper-/.test(entry.name)) times['wallpaper'] ??= entry.startTime;
  }).observe({ type: 'resource', buffered: true });
  new MutationObserver(() => {
    if (document.querySelector('#os[data-ready]') !== null) times['ready'] ??= performance.now();
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-ready'] });
};

const times = (page: Page) => page.evaluate(() => (window as unknown as { times: Record<string, number> }).times);

async function open(options: Partial<ShellOptions>, able = true): Promise<Page> {
  const page = await openShell({ ...DESKTOP, ...options, beforeGoto: async (target) => {
    await target.addInitScript(RECORD, able);
    await options.beforeGoto?.(target);
  } });
  await settle(page);
  await page.waitForTimeout(1_000);
  return page;
}

describe('012-settings-FR-042: the wallpaper loads only after the shell is ready, and only where it can be drawn', () => {
  test.each([
    ['the switch is on', {}],
    ['the switch is off', seededSettings(DESKTOP, record({ wallpaper: 'still' }))],
    ['the system reduces motion', { reducedMotion: 'reduce' as const }],
    ['the visitor chose Always reduce', seededSettings(DESKTOP, record({ motion: 'reduce' }))],
  ])('%s: its bundle is asked for after the shell is ready', async (_, options) => {
    const page = await open(options);
    const { ready, wallpaper } = await times(page);
    expect(wallpaper).toBeDefined();
    // The starter asks for the bundle in the same task that marks the shell
    // ready, after it, so the two can fall on one tick of the page's coarsened
    // clock; a request made while the page loads or hydrates comes earlier.
    expect(wallpaper!).toBeGreaterThanOrEqual(ready!);
  });

  test.each([
    ['forced colors are on', { forcedColors: 'active' as const }, true],
    ['the browser offers no adapter', {}, false],
  ])('nothing is asked for when %s', async (_, options, able) => {
    const page = await open(options, able);
    expect((await times(page))['wallpaper']).toBeUndefined();
  });
});
