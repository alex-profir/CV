// The restore action (012-settings FR-075, FR-076, contracts/keeping.md The
// session): the layout kept from the last visit, applied after hydration
// with no focus move or announcement.
import { describe, expect, test } from 'vitest';
import { initialState } from '../src/index.ts';
import type { KeptLayout, KeptWindow, ReducerContext } from '../src/index.ts';
import { AREA, METRICS, desktop, mobile, run } from './helpers.ts';
import { SIX_APPS, SIX_CONTEXT } from './__fixtures__/four-apps.ts';

// The Playground opens documents; Files has no phone version here.
const CONTEXT: ReducerContext = {
  ...SIX_CONTEXT,
  apps: SIX_APPS.map((app) => (app.id === 'playground' ? { ...app, documents: true } : app.id === 'files' ? { ...app, shells: ['desktop'] as const } : app)),
};

const kept = (id: string, geometry: KeptWindow['geometry'], more: Partial<KeptWindow> = {}): KeptWindow => ({ id: id as KeptWindow['id'], geometry, minimized: false, maximized: null, specs: false, ...more });
const layout = (windows: KeptWindow[], focused: string | null, more: Partial<KeptLayout> = {}): KeptLayout => ({ shell: 'desktop', windows, focused: focused as KeptLayout['focused'], open: null, ...more });

const TERMINAL = kept('terminal', { x: 120, y: 40, width: 760, height: 536 });
const DOCUMENT = kept('playground:~%2Fa.ts', { x: 300, y: 100, width: 1040, height: 648 }, { minimized: true });
const CV = kept('cv', { x: 0, y: 0, width: 1440, height: 764 }, { maximized: { x: 220, y: 24, width: 1000, height: 716 }, specs: true });

describe('012-settings-FR-075: the kept windows come back with their order, focus, states and specs', () => {
  test('front first, the focused one in front, minimized and maximized as kept, the specs shown, and no effect', () => {
    const state = run(desktop(AREA, CONTEXT), [{ type: 'restore', layout: layout([TERMINAL, DOCUMENT, CV], 'terminal') }], CONTEXT);
    expect(state.windows).toEqual([
      { view: 'terminal', geometry: { x: 120, y: 40, width: 760, height: 536 }, minimized: false, maximized: null, placement: 'set' },
      { id: 'playground:~%2Fa.ts', view: 'playground', geometry: { x: 300, y: 100, width: 1040, height: 648 }, minimized: true, maximized: null, placement: 'set' },
      { view: 'cv', geometry: { x: 0, y: 0, width: 1440, height: 764 }, minimized: false, maximized: { restore: { x: 220, y: 24, width: 1000, height: 716 } }, placement: 'set' },
    ]);
    expect(state.focused).toBe('terminal');
    expect(state.specs).toEqual({ cv: { appScroll: 0 } });
    expect(state.effects).toEqual([]);
  });

  test('a phone\'s open app comes back open, with its history entry', () => {
    const state = run(mobile(CONTEXT), [{ type: 'restore', layout: layout([], null, { shell: 'mobile', open: 'terminal' }) }], CONTEXT);
    expect(state.mobile).toEqual({ open: 'terminal', scroll: {}, historyEntry: true });
    expect(state.effects).toEqual([]);
  });

  test('before hydration nothing is restored', () => {
    const before = initialState(CONTEXT.apps, METRICS);
    expect(run(before, [{ type: 'restore', layout: layout([TERMINAL], 'terminal') }], CONTEXT)).toEqual(before);
  });
});

describe('012-settings-FR-076: an empty layout, unknown windows, a smaller screen and the other shell', () => {
  test('every window closed last time gives an empty desktop', () => {
    const state = run(desktop(AREA, CONTEXT), [{ type: 'restore', layout: layout([], null) }], CONTEXT);
    expect(state.windows).toEqual([]);
    expect(state.focused).toBeNull();
  });

  test('unknown views, documents of an app without them and repeated ids are dropped, and a dropped focus focuses nothing', () => {
    const box = { x: 100, y: 50, width: 800, height: 500 };
    const state = run(desktop(AREA, CONTEXT), [{ type: 'restore', layout: layout([kept('mail', box), kept('terminal:~%2Fx', box), kept('about:x', box), kept('cv', box), kept('cv', { ...box, x: 300 })], 'mail') }], CONTEXT);
    expect(state.windows).toEqual([{ view: 'cv', geometry: box, minimized: false, maximized: null, placement: 'set' }]);
    expect(state.focused).toBeNull();
  });

  test('on a smaller screen each window is fitted, and a maximized one fills it', () => {
    const small = { width: 1024, height: 504 };
    const state = run(desktop(small, CONTEXT), [{ type: 'restore', layout: layout([kept('terminal', { x: 1200, y: 600, width: 1300, height: 700 }), CV], 'terminal') }], CONTEXT);
    expect(state.windows.map((window) => [window.view, window.geometry])).toEqual([
      ['terminal', { x: 904, y: 464, width: 1024, height: 504 }],
      ['cv', { x: 0, y: 0, width: 1024, height: 504 }],
    ]);
  });

  test('a desktop layout on a phone opens the front window\'s app if it has a phone version', () => {
    const terminal = run(mobile(CONTEXT), [{ type: 'restore', layout: layout([TERMINAL, CV], 'terminal') }], CONTEXT);
    expect(terminal.mobile.open).toBe('terminal');
    expect(terminal.effects).toEqual([]);
    const files = run(mobile(CONTEXT), [{ type: 'restore', layout: layout([kept('files', TERMINAL.geometry), CV], 'files') }], CONTEXT);
    expect(files.mobile.open).toBeNull();
  });

  test('a phone layout on the desktop places the open app as a live switch to the desktop does', () => {
    const restored = run(desktop(AREA, CONTEXT), [{ type: 'restore', layout: layout([], null, { shell: 'mobile', open: 'terminal' }) }], CONTEXT);
    const switched = run(mobile(CONTEXT), [{ type: 'mobileOpen', view: 'terminal' }, { type: 'effectsDone' }, { type: 'shellChanged', shell: 'desktop', area: AREA }], CONTEXT);
    expect(restored.windows).toEqual(switched.windows);
    expect(restored.focused).toBe('terminal');
    expect(restored.mobile.open).toBeNull();
    expect(restored.effects).toEqual([]);
  });
});
