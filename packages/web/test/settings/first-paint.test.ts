// The kept preset on the first paint (012-settings US1, FR-016, FR-053, FR-066,
// research R3) on the real build: the inline script sets the root's
// attributes before anything is painted, so a later visit never shows
// Graphite first; storage that throws, or a damaged record, gives the
// defaults with no error.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { openShell } from '../helpers/shell.ts';
import type { ShellOptions } from '../helpers/shell.ts';
import { DEFAULTS, DESKTOP, presetRgba, property, record, rgba, rootSettings, seededSettings } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

type Frame = { palette: string | null; glow: string };

// Records, from the page's first script, every value `data-palette` takes
// and, at every frame until hydration, the root's palette and computed glow.
const RECORD_FRAMES = (glow: string) => {
  const frames: Frame[] = [];
  const set: (string | null)[] = [];
  Object.assign(window, { frames, set });
  new MutationObserver((changes) => {
    for (const change of changes) if (change.target === document.documentElement && change.attributeName === 'data-palette') set.push(document.documentElement.getAttribute('data-palette'));
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-palette'] });
  const frame = () => {
    frames.push({ palette: document.documentElement.getAttribute('data-palette'), glow: getComputedStyle(document.documentElement).getPropertyValue(glow) });
    if (document.querySelector('#os[data-ready]') === null || frames.length < 3) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};

const recorded = (page: Page) => page.evaluate(() => ({ frames: (window as unknown as { frames: Frame[] }).frames.slice(), set: (window as unknown as { set: (string | null)[] }).set.slice() }));

// Collects the page's uncaught errors and console errors.
function collecting<T extends Partial<ShellOptions>>(options: T, errors: string[]): T {
  return {
    ...options,
    beforeGoto: async (page) => {
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => void (message.type() === 'error' && errors.push(message.text())));
      await options.beforeGoto?.(page);
    },
  };
}

describe('012-settings-FR-016 012-settings-FR-053: the kept preset is on the first paint, with no frame in another', () => {
  test('with Ocean kept, every frame from the first shows the root in Ocean, its glow already Ocean’s, and Graphite is never set', async () => {
    const seeded = seededSettings(DESKTOP, record({ palette: 'ocean' }));
    const page = await openShell({ ...DESKTOP, beforeGoto: async (target) => {
      await target.addInitScript(RECORD_FRAMES, property('color.wallpaper-glow'));
      await seeded.beforeGoto!(target);
    } });
    const { frames, set } = await recorded(page);
    expect(frames.length).toBeGreaterThan(2);
    expect(set).toEqual(['ocean']);
    expect([...new Set(frames.map((frame) => frame.palette))]).toEqual(['ocean']);
    const ocean = presetRgba('ocean', 'color.wallpaper-glow');
    expect(frames.filter((frame) => frame.glow === '' || JSON.stringify(rgba(frame.glow)) !== JSON.stringify(ocean))).toEqual([]);
  });
});

describe('012-settings-FR-016 012-settings-FR-066: storage that throws or a damaged record gives the defaults, with no error', () => {
  test('a localStorage that throws on access gives Graphite and the other defaults, and the page reports no error', async () => {
    const errors: string[] = [];
    const page = await openShell(
      collecting(
        {
          ...DESKTOP,
          beforeGoto: async (target) =>
            void (await target.addInitScript(() => {
              Object.defineProperty(window, 'localStorage', {
                get() {
                  throw new DOMException('The document is sandboxed and lacks the allow-same-origin flag.', 'SecurityError');
                },
              });
            })),
        },
        errors,
      ),
    );
    expect(await rootSettings(page)).toEqual(DEFAULTS);
    expect(errors).toEqual([]);
  });

  test('a damaged record gives the defaults, and one with an unknown value keeps the others it holds, with no error', async () => {
    const errors: string[] = [];
    const damaged = await openShell(collecting(seededSettings(DESKTOP, '{"format":1,"palette":"oce'), errors));
    expect(await rootSettings(damaged)).toEqual(DEFAULTS);
    const unknown = await openShell(collecting(seededSettings(DESKTOP, '{"format":1,"palette":"teal","text":"larger","motion":"reduce"}'), errors));
    expect(await rootSettings(unknown)).toEqual({ ...DEFAULTS, text: 'larger', motion: 'reduce' });
    const later = await openShell(collecting(seededSettings(DESKTOP, '{"format":2,"palette":"ocean"}'), errors));
    expect(await rootSettings(later)).toEqual(DEFAULTS);
    expect(errors).toEqual([]);
  });
});
