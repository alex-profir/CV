// The OS reducer (data-model.md Actions and transitions). Every case runs on
// frozen states and checks every invariant after each action (helpers.ts).
import { describe, expect, test } from 'vitest';
import { initialState, viewName } from '../src/index.ts';
import { APPS, AREA, METRICS, THREE_APPS, THREE_CONTEXT, desktop, mobile, run } from './helpers.ts';
import { FIVE_CONTEXT, FOUR_APPS, FOUR_CONTEXT, SIX_CONTEXT } from './__fixtures__/four-apps.ts';

describe('005-os-shell-FR-005: the CV window is open and focused on first load, and the phone starts on its home screen', () => {
  test('initialState has the CV window open, placed by CSS until measured, focused, with no effect', () => {
    const state = initialState(APPS, METRICS);
    expect(state.shell).toBe('both');
    expect(state.windows).toEqual([{ view: 'cv', geometry: { x: 0, y: 0, width: 0, height: 0 }, minimized: false, maximized: null, placement: 'initial' }]);
    expect(state.focused).toBe('cv');
    expect(state.effects).toEqual([]);
    expect(state.mobile).toEqual({ open: null, scroll: {}, historyEntry: false });
  });

  test('hydrated on the desktop sets the measured box and moves no focus', () => {
    const state = desktop();
    expect(state.shell).toBe('desktop');
    expect(state.area).toEqual(AREA);
    expect(state.windows).toEqual([{ view: 'cv', geometry: { x: 220, y: 24, width: 1000, height: 716 }, minimized: false, maximized: null, placement: 'set' }]);
    expect(state.focused).toBe('cv');
    expect(state.effects).toEqual([]);
  });

  test('hydrated on a phone closes the CV window and opens nothing', () => {
    const state = mobile();
    expect(state.shell).toBe('mobile');
    expect(state.windows).toEqual([]);
    expect(state.focused).toBeNull();
    expect(state.mobile.open).toBeNull();
    expect(state.effects).toEqual([]);
  });
});

describe('005-os-shell-FR-012: an app has at most one window', () => {
  test('open on a closed view adds it in front, focused, and focuses its title', () => {
    const state = run(desktop(), [{ type: 'close', view: 'cv' }, { type: 'effectsDone' }, { type: 'open', view: 'cv' }]);
    expect(state.windows.map((window) => window.view)).toEqual(['cv']);
    expect(state.windows[0]!.geometry).toEqual({ x: 220, y: 24, width: 1000, height: 716 });
    expect(state.focused).toBe('cv');
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'window-title', view: 'cv' } }]);
  });

  test('open on an open view brings it to the front, never a second window', () => {
    const state = run(desktop(), [{ type: 'open', view: 'about' }, { type: 'open', view: 'cv' }, { type: 'open', view: 'cv' }, { type: 'open', view: 'cv' }]);
    expect(state.windows.map((window) => window.view)).toEqual(['cv', 'about']);
    expect(state.focused).toBe('cv');
  });

  test('open before the desktop is measured, or on a phone, changes nothing', () => {
    const before = initialState(APPS, METRICS);
    expect(run(before, [{ type: 'open', view: 'about' }])).toBe(before);
    const phone = mobile();
    expect(run(phone, [{ type: 'open', view: 'cv' }])).toBe(phone);
  });
});

describe('005-os-shell-FR-023: closing a window removes it and moves focus', () => {
  test('closing the last window, the CV, focuses its dock item', () => {
    const state = run(desktop(), [{ type: 'close', view: 'cv' }]);
    expect(state.windows).toEqual([]);
    expect(state.focused).toBeNull();
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'dock-item', app: 'cv' } }]);
  });

  test('closing a window that is not open changes nothing', () => {
    const state = run(desktop(), [{ type: 'close', view: 'cv' }, { type: 'effectsDone' }]);
    expect(run(state, [{ type: 'close', view: 'cv' }])).toBe(state);
  });
});

describe('005-os-shell-FR-032 005-os-shell-FR-040: a tap opens an app full screen and focuses its title', () => {
  test('mobileOpen opens the view, records the history entry and focuses the title', () => {
    const state = run(mobile(), [{ type: 'mobileOpen', view: 'cv' }]);
    expect(state.mobile).toEqual({ open: 'cv', scroll: {}, historyEntry: true });
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'mobile-title', view: 'cv' } }]);
  });

  test('mobileOpen on the desktop changes nothing', () => {
    const state = desktop();
    expect(run(state, [{ type: 'mobileOpen', view: 'cv' }])).toBe(state);
  });
});

// Two windows at 1440 × 900: About in front of the CV.
const twoWindows = () => run(desktop(), [{ type: 'open', view: 'about' }, { type: 'effectsDone' }]);

describe('005-os-shell-FR-017: one window is focused, in front', () => {
  test('focus brings a window to the front and focuses it, with no focus move of its own', () => {
    const state = run(twoWindows(), [{ type: 'focus', view: 'cv' }]);
    expect(state.windows.map((window) => window.view)).toEqual(['cv', 'about']);
    expect(state.focused).toBe('cv');
    expect(state.effects).toEqual([]);
  });

  test('focus on the window already in front changes nothing', () => {
    const state = twoWindows();
    expect(run(state, [{ type: 'focus', view: 'about' }])).toBe(state);
  });
});

describe('005-os-shell-FR-023: closing a window moves focus to what is left', () => {
  test("closing the front of two windows focuses the other's title", () => {
    const state = run(twoWindows(), [{ type: 'close', view: 'about' }]);
    expect(state.windows.map((window) => window.view)).toEqual(['cv']);
    expect(state.focused).toBe('cv');
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'window-title', view: 'cv' } }]);
  });

  test('closing About as the last window focuses the site menu', () => {
    const state = run(twoWindows(), [{ type: 'close', view: 'cv' }, { type: 'effectsDone' }, { type: 'close', view: 'about' }]);
    expect(state.windows).toEqual([]);
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'site-menu' } }]);
  });
});

describe('005-os-shell-FR-026: Next window cycles through the shown windows', () => {
  test('next alternates two windows, bringing each to the front', () => {
    let state = twoWindows();
    state = run(state, [{ type: 'next' }]);
    expect(state.focused).toBe('cv');
    expect(state.effects.at(-1)).toEqual({ kind: 'focus', target: { kind: 'window-title', view: 'cv' } });
    state = run(state, [{ type: 'effectsDone' }, { type: 'next' }]);
    expect(state.focused).toBe('about');
    expect(state.windows[0]!.view).toBe('about');
  });

  test('next skips minimized windows', () => {
    const state = run(twoWindows(), [{ type: 'minimize', view: 'cv' }, { type: 'effectsDone' }, { type: 'next' }, { type: 'next' }]);
    expect(state.focused).toBe('about');
    expect(state.windows.find((window) => window.view === 'cv')!.minimized).toBe(true);
  });
});

describe('005-os-shell-FR-063: minimizing keeps the app open and moves focus on', () => {
  test('minimizing the front window focuses the new front window', () => {
    const state = run(twoWindows(), [{ type: 'minimize', view: 'about' }]);
    expect(state.windows.map((window) => [window.view, window.minimized])).toEqual([
      ['cv', false],
      ['about', true],
    ]);
    expect(state.focused).toBe('cv');
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'window-title', view: 'cv' } }]);
  });

  test("minimizing the CV with none left shown focuses its dock item; About, the site menu's title", () => {
    const cv = run(desktop(), [{ type: 'minimize', view: 'cv' }]);
    expect(cv.focused).toBeNull();
    expect(cv.windows).toHaveLength(1);
    expect(cv.effects).toEqual([{ kind: 'focus', target: { kind: 'dock-item', app: 'cv' } }]);
    const about = run(twoWindows(), [{ type: 'close', view: 'cv' }, { type: 'effectsDone' }, { type: 'minimize', view: 'about' }]);
    expect(about.effects).toEqual([{ kind: 'focus', target: { kind: 'site-menu' } }]);
  });
});

describe('005-os-shell-FR-064: a minimized window comes back as it was', () => {
  test('open restores it at its geometry, in front and focused', () => {
    const before = twoWindows();
    const geometry = before.windows.find((window) => window.view === 'cv')!.geometry;
    const state = run(before, [{ type: 'minimize', view: 'cv' }, { type: 'effectsDone' }, { type: 'open', view: 'cv' }]);
    expect(state.windows[0]).toMatchObject({ view: 'cv', minimized: false, geometry });
    expect(state.focused).toBe('cv');
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'window-title', view: 'cv' } }]);
  });

  test('a maximized window minimized comes back maximized', () => {
    const state = run(desktop(), [{ type: 'toggleMaximize', view: 'cv' }, { type: 'minimize', view: 'cv' }, { type: 'open', view: 'cv' }]);
    expect(state.windows[0]!.maximized).not.toBeNull();
    expect(state.windows[0]!.geometry).toEqual({ x: 0, y: 0, ...AREA });
  });
});

describe('005-os-shell-FR-065: maximize fills the area and restore brings the box back', () => {
  test('toggleMaximize saves the box, fills the area and announces it, then restores and announces that', () => {
    const start = desktop();
    const box = start.windows[0]!.geometry;
    const maximized = run(start, [{ type: 'toggleMaximize', view: 'cv' }]);
    expect(maximized.windows[0]).toMatchObject({ geometry: { x: 0, y: 0, ...AREA }, maximized: { restore: box } });
    expect(maximized.effects).toEqual([{ kind: 'announce', message: 'CV maximized.' }]);
    const restored = run(maximized, [{ type: 'effectsDone' }, { type: 'toggleMaximize', view: 'cv' }]);
    expect(restored.windows[0]).toMatchObject({ geometry: box, maximized: null });
    expect(restored.effects).toEqual([{ kind: 'announce', message: 'CV restored.' }]);
  });

  test('moves, resizes and sessions are ignored while maximized', () => {
    const maximized = run(desktop(), [{ type: 'toggleMaximize', view: 'cv' }, { type: 'effectsDone' }]);
    expect(run(maximized, [{ type: 'dragMove', view: 'cv', x: 10, y: 10 }])).toBe(maximized);
    expect(run(maximized, [{ type: 'dragResize', view: 'cv', edge: 'se', geometry: { x: 0, y: 0, width: 500, height: 400 }, from: { x: 0, y: 0, width: 500, height: 400 } }])).toBe(maximized);
    expect(run(maximized, [{ type: 'sessionStart', kind: 'move' }])).toBe(maximized);
    expect(run(maximized, [{ type: 'sessionStart', kind: 'resize' }])).toBe(maximized);
  });
});

describe('005-os-shell-FR-020 005-os-shell-FR-027 005-os-shell-FR-062: keyboard and pad moves and resizes', () => {
  test('a move session steps by step and big step, clamps, and confirms with an announcement', () => {
    let state = run(desktop(), [{ type: 'sessionStart', kind: 'move' }]);
    expect(state.session).toEqual({ kind: 'move', view: 'cv', start: { x: 220, y: 24, width: 1000, height: 716 }, from: { x: 220, y: 24, width: 1000, height: 716 } });
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'pad', view: 'cv' } }]);
    state = run(state, [{ type: 'effectsDone' }, { type: 'sessionStep', dx: 16, dy: 0 }, { type: 'sessionStep', dx: 0, dy: 64 }]);
    expect(state.windows[0]!.geometry).toMatchObject({ x: 236, y: 88 });
    // Past the right edge, it stops with 120 px of the title bar on screen (FR-021).
    state = run(state, Array.from({ length: 20 }, () => ({ type: 'sessionStep' as const, dx: 64, dy: 0 })));
    expect(state.windows[0]!.geometry.x).toBe(AREA.width - METRICS.grab);
    state = run(state, [{ type: 'sessionEnd', confirm: true }]);
    expect(state.session).toBeNull();
    expect(state.windows[0]!.geometry).toMatchObject({ x: 1320, y: 88 });
    expect(state.effects).toEqual([
      { kind: 'announce', message: 'CV moved.' },
      { kind: 'focus', target: { kind: 'window-title', view: 'cv' } },
    ]);
  });

  test('a cancelled move goes back to where it started', () => {
    const state = run(desktop(), [{ type: 'sessionStart', kind: 'move' }, { type: 'sessionStep', dx: 64, dy: 64 }, { type: 'effectsDone' }, { type: 'sessionEnd', confirm: false }]);
    expect(state.windows[0]!.geometry).toEqual({ x: 220, y: 24, width: 1000, height: 716 });
    expect(state.effects).toEqual([
      { kind: 'announce', message: 'Move cancelled.' },
      { kind: 'focus', target: { kind: 'window-title', view: 'cv' } },
    ]);
  });

  test('a resize session resizes from the top-left corner, stops at the minimum, and announces the size', () => {
    let state = run(desktop(), [{ type: 'sessionStart', kind: 'resize' }, { type: 'sessionStep', dx: -64, dy: -16 }]);
    expect(state.windows[0]!.geometry).toEqual({ x: 220, y: 24, width: 936, height: 700 });
    state = run(state, Array.from({ length: 20 }, () => ({ type: 'sessionStep' as const, dx: -64, dy: -64 })));
    expect(state.windows[0]!.geometry).toEqual({ x: 220, y: 24, width: 400, height: 300 });
    state = run(state, [{ type: 'effectsDone' }, { type: 'sessionEnd', confirm: true }]);
    expect(state.effects).toEqual([
      { kind: 'announce', message: 'CV resized to 400 by 300.' },
      { kind: 'focus', target: { kind: 'window-title', view: 'cv' } },
    ]);
  });

  test('a cancelled resize goes back to the starting size', () => {
    const state = run(desktop(), [{ type: 'sessionStart', kind: 'resize' }, { type: 'sessionStep', dx: -64, dy: -64 }, { type: 'effectsDone' }, { type: 'sessionEnd', confirm: false }]);
    expect(state.windows[0]!.geometry).toEqual({ x: 220, y: 24, width: 1000, height: 716 });
    expect(state.effects[0]).toEqual({ kind: 'announce', message: 'Resize cancelled.' });
  });

  test('switching from a move to a resize keeps the start, so a cancel goes back before the move', () => {
    const state = run(desktop(), [{ type: 'sessionStart', kind: 'move' }, { type: 'sessionStep', dx: 64, dy: 64 }, { type: 'sessionStart', kind: 'resize' }, { type: 'effectsDone' }, { type: 'sessionEnd', confirm: false }]);
    expect(state.windows[0]!.geometry).toEqual({ x: 220, y: 24, width: 1000, height: 716 });
  });

  test('an edge past the bottom of the screen can come back within one drag', () => {
    const before = run(desktop(), [{ type: 'dragMove', view: 'cv', x: 220, y: 384 }]).windows[0]!.geometry;
    expect(before.y + before.height).toBe(1100);
    const state = run(desktop(), [
      { type: 'dragMove', view: 'cv', x: 220, y: 384 },
      { type: 'dragResize', view: 'cv', edge: 's', geometry: { ...before, height: 316 }, from: before },
      { type: 'dragResize', view: 'cv', edge: 's', geometry: before, from: before },
    ]);
    expect(state.windows[0]!.geometry).toEqual(before);
  });

  test('a resize after a move past the bottom can come back to where the move left it', () => {
    let state = run(desktop(), [{ type: 'sessionStart', kind: 'move' }, ...Array.from({ length: 6 }, () => ({ type: 'sessionStep' as const, dx: 0, dy: 64 })), { type: 'sessionStart', kind: 'resize' }]);
    const moved = state.windows[0]!.geometry;
    expect(moved).toEqual({ x: 220, y: 408, width: 1000, height: 716 });
    state = run(state, [{ type: 'sessionStep', dx: 0, dy: -64 }, { type: 'sessionStep', dx: 0, dy: 64 }]);
    expect(state.windows[0]!.geometry).toEqual(moved);
  });

  test('a resize past the left edge keeps the left edge, and 120 px of the title bar on screen', () => {
    const state = run(desktop(), [{ type: 'dragMove', view: 'cv', x: -500, y: 24 }, { type: 'sessionStart', kind: 'resize' }, ...Array.from({ length: 10 }, () => ({ type: 'sessionStep' as const, dx: -64, dy: 0 }))]);
    expect(state.windows[0]!.geometry).toEqual({ x: -500, y: 24, width: 620, height: 716 });
  });

  test('maximizing during a session ends it and moves focus from the pad to the title', () => {
    const state = run(desktop(), [{ type: 'sessionStart', kind: 'move' }, { type: 'effectsDone' }, { type: 'toggleMaximize', view: 'cv' }]);
    expect(state.session).toBeNull();
    expect(state.effects).toEqual([
      { kind: 'announce', message: 'CV maximized.' },
      { kind: 'focus', target: { kind: 'window-title', view: 'cv' } },
    ]);
  });

  test('changing to the phone ends a session', () => {
    const state = run(desktop(), [{ type: 'sessionStart', kind: 'move' }, { type: 'shellChanged', shell: 'mobile' }, { type: 'effectsDone' }, { type: 'shellChanged', shell: 'desktop', area: AREA }]);
    expect(state.session).toBeNull();
  });
});

describe('effects', () => {
  test('effectsDone with a count leaves the effects appended after them', () => {
    const state = run(desktop(), [{ type: 'sessionStart', kind: 'move' }, { type: 'sessionEnd', confirm: true }, { type: 'effectsDone', count: 1 }]);
    expect(state.effects).toEqual([
      { kind: 'announce', message: 'CV moved.' },
      { kind: 'focus', target: { kind: 'window-title', view: 'cv' } },
    ]);
  });
});

describe('005-os-shell-FR-034: going home keeps the place in the app', () => {
  test('mobileHome saves the scroll position, closes the view, uses up the entry and focuses its icon', () => {
    const state = run(mobile(), [{ type: 'mobileOpen', view: 'cv' }, { type: 'effectsDone' }, { type: 'mobileHome', scrollTop: 1234 }]);
    expect(state.mobile).toEqual({ open: null, scroll: { cv: 1234 }, historyEntry: false });
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'home-icon', view: 'cv' } }]);
  });

  test('mobileHome with no app open changes nothing', () => {
    const state = mobile();
    expect(run(state, [{ type: 'mobileHome', scrollTop: 10 }])).toBe(state);
  });
});

describe('005-os-shell-FR-002: the shell changes while the site is open, keeping what is open', () => {
  test("to the phone, the focused window's view opens full screen and its title takes focus, and windows keep their flags", () => {
    const state = run(desktop(), [{ type: 'open', view: 'about' }, { type: 'toggleMaximize', view: 'about' }, { type: 'effectsDone' }, { type: 'shellChanged', shell: 'mobile' }]);
    expect(state.shell).toBe('mobile');
    expect(state.mobile.open).toBe('about');
    expect(state.mobile.historyEntry).toBe(true);
    expect(state.windows.find((window) => window.view === 'about')!.maximized).not.toBeNull();
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'mobile-title', view: 'about' } }]);
  });

  test('to the phone with no window shown, the home screen shows', () => {
    const state = run(desktop(), [{ type: 'minimize', view: 'cv' }, { type: 'effectsDone' }, { type: 'shellChanged', shell: 'mobile' }]);
    expect(state.mobile.open).toBeNull();
    expect(state.windows[0]!.minimized).toBe(true);
    expect(state.effects).toEqual([]);
  });

  test("to the desktop, the full-screen view's window comes forward, opened by placeWindow if needed, and its title takes focus", () => {
    const state = run(mobile(), [{ type: 'mobileOpen', view: 'cv' }, { type: 'effectsDone' }, { type: 'shellChanged', shell: 'desktop', area: AREA }]);
    expect(state.shell).toBe('desktop');
    expect(state.windows).toEqual([{ view: 'cv', geometry: { x: 220, y: 24, width: 1000, height: 716 }, minimized: false, maximized: null, placement: 'set' }]);
    expect(state.focused).toBe('cv');
    expect(state.mobile).toMatchObject({ open: null, historyEntry: false });
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'window-title', view: 'cv' } }]);
  });

  test('to the desktop, a minimized window of the open view comes back where it was', () => {
    const before = desktop();
    const state = run(before, [{ type: 'shellChanged', shell: 'mobile' }, { type: 'effectsDone' }, { type: 'shellChanged', shell: 'desktop', area: AREA }]);
    expect(state.windows[0]).toEqual(before.windows[0]);
    expect(state.focused).toBe('cv');
  });

  test('to the desktop with nothing open, the desktop is empty', () => {
    const state = run(mobile(), [{ type: 'shellChanged', shell: 'desktop', area: AREA }]);
    expect(state.windows).toEqual([]);
    expect(state.focused).toBeNull();
    expect(state.effects).toEqual([]);
  });
});

describe('006-terminal-FR-003: the Terminal window works as every other window, with three views', () => {
  const three = (actions: Parameters<typeof run>[1]) => run(desktop(AREA, THREE_CONTEXT), actions, THREE_CONTEXT);

  test('open adds it in front, focused, with its title focused; a second open brings it forward', () => {
    const state = three([{ type: 'open', view: 'terminal' }]);
    expect(state.windows.map((window) => window.view)).toEqual(['terminal', 'cv']);
    expect(state.focused).toBe('terminal');
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'window-title', view: 'terminal' } }]);
    const again = run(state, [{ type: 'effectsDone' }, { type: 'open', view: 'about' }, { type: 'open', view: 'terminal' }], THREE_CONTEXT);
    expect(again.windows.map((window) => window.view)).toEqual(['terminal', 'about', 'cv']);
  });

  test("close moves focus to the next window's title, or to the Terminal's dock item when it was the only one", () => {
    const state = three([{ type: 'open', view: 'terminal' }, { type: 'effectsDone' }, { type: 'close', view: 'terminal' }]);
    expect(state.windows.map((window) => window.view)).toEqual(['cv']);
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'window-title', view: 'cv' } }]);
    const alone = three([{ type: 'close', view: 'cv' }, { type: 'open', view: 'terminal' }, { type: 'effectsDone' }, { type: 'close', view: 'terminal' }]);
    expect(alone.windows).toEqual([]);
    expect(alone.effects).toEqual([{ kind: 'focus', target: { kind: 'dock-item', app: 'terminal' } }]);
  });

  test('minimize keeps it open and moves focus on; open restores it where it was', () => {
    const open = three([{ type: 'open', view: 'terminal' }, { type: 'effectsDone' }]);
    const geometry = open.windows[0]!.geometry;
    const minimized = run(open, [{ type: 'minimize', view: 'terminal' }], THREE_CONTEXT);
    expect(minimized.windows.map((window) => [window.view, window.minimized])).toEqual([
      ['cv', false],
      ['terminal', true],
    ]);
    expect(minimized.focused).toBe('cv');
    const restored = run(minimized, [{ type: 'effectsDone' }, { type: 'open', view: 'terminal' }], THREE_CONTEXT);
    expect(restored.windows[0]).toMatchObject({ view: 'terminal', minimized: false, geometry });
    expect(restored.focused).toBe('terminal');
  });

  test('maximize fills the area and restore brings its box back', () => {
    const open = three([{ type: 'open', view: 'terminal' }, { type: 'effectsDone' }]);
    const box = open.windows[0]!.geometry;
    const maximized = run(open, [{ type: 'toggleMaximize', view: 'terminal' }], THREE_CONTEXT);
    expect(maximized.windows[0]).toMatchObject({ geometry: { x: 0, y: 0, ...AREA }, maximized: { restore: box } });
    expect(maximized.effects).toEqual([{ kind: 'announce', message: 'Terminal maximized.' }]);
    const restored = run(maximized, [{ type: 'toggleMaximize', view: 'terminal' }], THREE_CONTEXT);
    expect(restored.windows[0]).toMatchObject({ geometry: box, maximized: null });
  });

  test('next cycles through all three shown windows', () => {
    let state = three([{ type: 'open', view: 'about' }, { type: 'open', view: 'terminal' }, { type: 'effectsDone' }]);
    const seen: string[] = [];
    for (let step = 0; step < 3; step += 1) {
      state = run(state, [{ type: 'next' }, { type: 'effectsDone' }], THREE_CONTEXT);
      seen.push(state.focused!);
    }
    expect(new Set(seen)).toEqual(new Set(['cv', 'terminal', 'about']));
  });

  test('a tap on the home screen opens it full screen, and the reducer is the same with two apps or three', () => {
    const phone = run(mobile(THREE_CONTEXT), [{ type: 'mobileOpen', view: 'terminal' }], THREE_CONTEXT);
    expect(phone.mobile.open).toBe('terminal');
    expect(phone.effects).toEqual([{ kind: 'focus', target: { kind: 'mobile-title', view: 'terminal' } }]);
    expect(THREE_APPS.slice(0, APPS.length)).toEqual(APPS);
    expect(run(desktop(), [{ type: 'open', view: 'about' }]).windows).toEqual(three([{ type: 'open', view: 'about' }]).windows);
  });
});

describe('005-os-shell-FR-067: reveal moves a window to show a hidden focused element', () => {
  test('it moves a shown window, and ignores a maximized or minimized one', () => {
    const low = run(desktop(), [{ type: 'dragMove', view: 'cv', x: 220, y: 600 }]);
    const box = { x: 300, y: 744, width: 100, height: 40 };
    expect(run(low, [{ type: 'reveal', view: 'cv', box }]).windows[0]!.geometry).toMatchObject({ x: 220, y: 580 });
    const maximized = run(low, [{ type: 'toggleMaximize', view: 'cv' }, { type: 'effectsDone' }]);
    expect(run(maximized, [{ type: 'reveal', view: 'cv', box }])).toBe(maximized);
    const minimized = run(low, [{ type: 'minimize', view: 'cv' }, { type: 'effectsDone' }]);
    expect(run(minimized, [{ type: 'reveal', view: 'cv', box }])).toBe(minimized);
  });
});

describe('007-requirement-inspector-FR-002 007-requirement-inspector-FR-017: showSpecs swaps the view in place and moves focus to its heading', () => {
  const three = (actions: Parameters<typeof run>[1]) => run(desktop(AREA, THREE_CONTEXT), actions, THREE_CONTEXT);

  test('initialState shows no specs', () => {
    expect(initialState(APPS, METRICS).specs).toEqual({});
    expect(desktop().specs).toEqual({});
    expect(mobile().specs).toEqual({});
  });

  test('on an open window it adds the entry, keeps every geometry, brings it to the front focused and focuses the heading', () => {
    const before = three([{ type: 'open', view: 'terminal' }, { type: 'effectsDone' }]);
    const state = run(before, [{ type: 'showSpecs', view: 'cv', appScroll: 1200 }], THREE_CONTEXT);
    expect(state.specs).toEqual({ cv: { appScroll: 1200 } });
    expect(state.windows.map((window) => window.view)).toEqual(['cv', 'terminal']);
    expect(state.focused).toBe('cv');
    for (const window of before.windows) expect(state.windows.find((other) => other.view === window.view)).toEqual(window);
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'spec-heading', view: 'cv' } }]);
  });

  test('a minimized window is restored', () => {
    const state = three([{ type: 'open', view: 'terminal' }, { type: 'minimize', view: 'cv' }, { type: 'effectsDone' }, { type: 'showSpecs', view: 'cv', appScroll: 0 }]);
    expect(state.windows[0]).toMatchObject({ view: 'cv', minimized: false });
    expect(state.focused).toBe('cv');
    expect(state.specs.cv).toEqual({ appScroll: 0 });
  });

  test('on a closed view, or one already showing specs, it changes nothing', () => {
    const before = three([]);
    expect(run(before, [{ type: 'showSpecs', view: 'terminal', appScroll: 0 }], THREE_CONTEXT)).toBe(before);
    const showing = run(before, [{ type: 'showSpecs', view: 'cv', appScroll: 5 }, { type: 'effectsDone' }], THREE_CONTEXT);
    expect(run(showing, [{ type: 'showSpecs', view: 'cv', appScroll: 99 }], THREE_CONTEXT)).toBe(showing);
    const unhydrated = initialState(APPS, METRICS);
    expect(run(unhydrated, [{ type: 'showSpecs', view: 'cv', appScroll: 0 }])).toBe(unhydrated);
  });
});

describe('007-requirement-inspector-FR-003 007-requirement-inspector-FR-017: showApp brings the app back and moves focus to Show specs', () => {
  const three = (actions: Parameters<typeof run>[1]) => run(desktop(AREA, THREE_CONTEXT), actions, THREE_CONTEXT);

  test('it removes the entry, brings the window to the front and focuses its Show specs', () => {
    const state = three([
      { type: 'showSpecs', view: 'cv', appScroll: 1200 },
      { type: 'open', view: 'terminal' },
      { type: 'effectsDone' },
      { type: 'showApp', view: 'cv' },
    ]);
    expect(state.specs).toEqual({});
    expect(state.windows.map((window) => window.view)).toEqual(['cv', 'terminal']);
    expect(state.focused).toBe('cv');
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'show-specs', view: 'cv' } }]);
  });

  test('on a view without an entry it does nothing', () => {
    const before = three([]);
    expect(run(before, [{ type: 'showApp', view: 'cv' }], THREE_CONTEXT)).toBe(before);
  });
});

describe('007-requirement-inspector-FR-004: which views show their specs lasts the visit, apart from closing', () => {
  const three = (actions: Parameters<typeof run>[1]) => run(desktop(AREA, THREE_CONTEXT), actions, THREE_CONTEXT);

  test("one view's showSpecs leaves another's entry, geometry and order equal", () => {
    const before = three([{ type: 'open', view: 'terminal' }, { type: 'showSpecs', view: 'terminal', appScroll: 7 }, { type: 'open', view: 'cv' }, { type: 'effectsDone' }]);
    const terminal = before.windows.find((window) => window.view === 'terminal');
    const state = run(before, [{ type: 'showSpecs', view: 'cv', appScroll: 3 }], THREE_CONTEXT);
    expect(state.specs).toEqual({ terminal: { appScroll: 7 }, cv: { appScroll: 3 } });
    expect(state.windows.find((window) => window.view === 'terminal')).toEqual(terminal);
    expect(state.windows.map((window) => window.view)).toEqual(before.windows.map((window) => window.view));
  });

  test('close removes the entry, so open shows the app', () => {
    const state = three([{ type: 'showSpecs', view: 'cv', appScroll: 3 }, { type: 'close', view: 'cv' }]);
    expect(state.specs).toEqual({});
    expect(run(state, [{ type: 'open', view: 'cv' }], THREE_CONTEXT).specs).toEqual({});
  });

  test('desktop open of a new window removes a stale entry; open of an open or minimized window keeps it', () => {
    const phone = run(mobile(THREE_CONTEXT), [{ type: 'mobileOpen', view: 'cv' }, { type: 'showSpecs', view: 'cv', appScroll: 4 }, { type: 'mobileHome', scrollTop: 0 }], THREE_CONTEXT);
    expect(phone.specs).toEqual({ cv: { appScroll: 4 } });
    const empty = run(phone, [{ type: 'shellChanged', shell: 'desktop', area: AREA }, { type: 'open', view: 'cv' }], THREE_CONTEXT);
    expect(empty.specs).toEqual({});

    const open = three([{ type: 'showSpecs', view: 'cv', appScroll: 2 }, { type: 'open', view: 'terminal' }, { type: 'open', view: 'cv' }]);
    expect(open.specs).toEqual({ cv: { appScroll: 2 } });
    const minimized = three([{ type: 'showSpecs', view: 'cv', appScroll: 2 }, { type: 'open', view: 'terminal' }, { type: 'minimize', view: 'cv' }, { type: 'open', view: 'cv' }]);
    expect(minimized.specs).toEqual({ cv: { appScroll: 2 } });
  });

  test('minimize, maximize, drags, focus, next and both shell changes keep it', () => {
    const state = three([
      { type: 'showSpecs', view: 'cv', appScroll: 9 },
      { type: 'open', view: 'terminal' },
      { type: 'focus', view: 'cv' },
      { type: 'toggleMaximize', view: 'cv' },
      { type: 'toggleMaximize', view: 'cv' },
      { type: 'dragMove', view: 'cv', x: 100, y: 100 },
      { type: 'dragResize', view: 'cv', edge: 'se', geometry: { x: 100, y: 100, width: 700, height: 500 }, from: { x: 100, y: 100, width: 1000, height: 716 } },
      { type: 'next' },
      { type: 'minimize', view: 'cv' },
      { type: 'open', view: 'cv' },
      { type: 'shellChanged', shell: 'mobile' },
      { type: 'mobileHome', scrollTop: 0 },
      { type: 'mobileOpen', view: 'cv' },
      { type: 'shellChanged', shell: 'desktop', area: AREA },
    ]);
    expect(state.specs).toEqual({ cv: { appScroll: 9 } });
  });

  test('on mobile, showSpecs on the open view works and the entry survives Home and reopening', () => {
    const phone = run(mobile(THREE_CONTEXT), [{ type: 'mobileOpen', view: 'terminal' }, { type: 'effectsDone' }, { type: 'showSpecs', view: 'terminal', appScroll: 30 }], THREE_CONTEXT);
    expect(phone.specs).toEqual({ terminal: { appScroll: 30 } });
    expect(phone.effects).toEqual([{ kind: 'focus', target: { kind: 'spec-heading', view: 'terminal' } }]);
    expect(run(phone, [{ type: 'showSpecs', view: 'cv', appScroll: 0 }], THREE_CONTEXT).specs).toEqual({ terminal: { appScroll: 30 } });
    const back = run(phone, [{ type: 'mobileHome', scrollTop: 50 }, { type: 'mobileOpen', view: 'terminal' }], THREE_CONTEXT);
    expect(back.specs).toEqual({ terminal: { appScroll: 30 } });
    const app = run(back, [{ type: 'effectsDone' }, { type: 'showApp', view: 'terminal' }], THREE_CONTEXT);
    expect(app.specs).toEqual({});
    expect(app.effects).toEqual([{ kind: 'focus', target: { kind: 'show-specs', view: 'terminal' } }]);
  });
});

describe('008-typescript-playground-FR-003: the Playground window works as every other window, with four views', () => {
  const four = (actions: Parameters<typeof run>[1]) => run(desktop(AREA, FOUR_CONTEXT), actions, FOUR_CONTEXT);

  test('open adds it in front, focused, with its title focused; a second open brings it forward', () => {
    const state = four([{ type: 'open', view: 'playground' }]);
    expect(state.windows.map((window) => window.view)).toEqual(['playground', 'cv']);
    expect(state.focused).toBe('playground');
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'window-title', view: 'playground' } }]);
    const again = run(state, [{ type: 'effectsDone' }, { type: 'open', view: 'terminal' }, { type: 'open', view: 'playground' }], FOUR_CONTEXT);
    expect(again.windows.map((window) => window.view)).toEqual(['playground', 'terminal', 'cv']);
  });

  test("close moves focus to the next window's title, or to the Playground's dock item when it was the only one", () => {
    const state = four([{ type: 'open', view: 'playground' }, { type: 'effectsDone' }, { type: 'close', view: 'playground' }]);
    expect(state.windows.map((window) => window.view)).toEqual(['cv']);
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'window-title', view: 'cv' } }]);
    const alone = four([{ type: 'close', view: 'cv' }, { type: 'open', view: 'playground' }, { type: 'effectsDone' }, { type: 'close', view: 'playground' }]);
    expect(alone.windows).toEqual([]);
    expect(alone.effects).toEqual([{ kind: 'focus', target: { kind: 'dock-item', app: 'playground' } }]);
  });

  test('minimize keeps it open and moves focus on; open restores it where it was', () => {
    const open = four([{ type: 'open', view: 'playground' }, { type: 'effectsDone' }]);
    const geometry = open.windows[0]!.geometry;
    const minimized = run(open, [{ type: 'minimize', view: 'playground' }], FOUR_CONTEXT);
    expect(minimized.windows.map((window) => [window.view, window.minimized])).toEqual([
      ['cv', false],
      ['playground', true],
    ]);
    expect(minimized.focused).toBe('cv');
    const restored = run(minimized, [{ type: 'effectsDone' }, { type: 'open', view: 'playground' }], FOUR_CONTEXT);
    expect(restored.windows[0]).toMatchObject({ view: 'playground', minimized: false, geometry });
  });

  test('maximize fills the area and restore brings its box back', () => {
    const open = four([{ type: 'open', view: 'playground' }, { type: 'effectsDone' }]);
    const box = open.windows[0]!.geometry;
    const maximized = run(open, [{ type: 'toggleMaximize', view: 'playground' }], FOUR_CONTEXT);
    expect(maximized.windows[0]).toMatchObject({ geometry: { x: 0, y: 0, ...AREA }, maximized: { restore: box } });
    expect(maximized.effects).toEqual([{ kind: 'announce', message: 'Playground maximized.' }]);
    const restored = run(maximized, [{ type: 'toggleMaximize', view: 'playground' }], FOUR_CONTEXT);
    expect(restored.windows[0]).toMatchObject({ geometry: box, maximized: null });
  });

  test('next cycles through all four shown windows', () => {
    let state = four([{ type: 'open', view: 'about' }, { type: 'open', view: 'terminal' }, { type: 'open', view: 'playground' }, { type: 'effectsDone' }]);
    const seen: string[] = [];
    for (let step = 0; step < 4; step += 1) {
      state = run(state, [{ type: 'next' }, { type: 'effectsDone' }], FOUR_CONTEXT);
      seen.push(state.focused!);
    }
    expect(new Set(seen)).toEqual(new Set(['cv', 'terminal', 'playground', 'about']));
  });

  test('showSpecs and showApp keep its place; mobileOpen opens it full screen; shellChanged keeps it', () => {
    const open = four([{ type: 'open', view: 'playground' }, { type: 'effectsDone' }]);
    const specs = run(open, [{ type: 'showSpecs', view: 'playground', appScroll: 12 }], FOUR_CONTEXT);
    expect(specs.specs).toEqual({ playground: { appScroll: 12 } });
    expect(run(specs, [{ type: 'effectsDone' }, { type: 'showApp', view: 'playground' }], FOUR_CONTEXT).specs).toEqual({});
    const phone = run(mobile(FOUR_CONTEXT), [{ type: 'mobileOpen', view: 'playground' }], FOUR_CONTEXT);
    expect(phone.mobile.open).toBe('playground');
    expect(phone.effects).toEqual([{ kind: 'focus', target: { kind: 'mobile-title', view: 'playground' } }]);
    const narrowed = run(open, [{ type: 'shellChanged', shell: 'mobile' }], FOUR_CONTEXT);
    const widened = run(narrowed, [{ type: 'shellChanged', shell: 'desktop', area: AREA }], FOUR_CONTEXT);
    expect(widened.windows.map((window) => window.view)).toContain('playground');
    expect(FOUR_APPS.slice(0, THREE_APPS.length)).toEqual(THREE_APPS);
  });
});

describe("010-files-app-FR-001: Files' window opens beside the window in front, once, and full screen on a phone", () => {
  const five = (actions: Parameters<typeof run>[1], area = AREA) => run(desktop(area, FIVE_CONTEXT), actions, FIVE_CONTEXT);

  test('880 × 580, its right edge 40 px inside the area and its top 64 px below the window in front', () => {
    const state = five([{ type: 'open', view: 'files' }]);
    expect(state.windows.map((window) => window.view)).toEqual(['files', 'cv']);
    expect(state.windows[0]!.geometry).toEqual({ x: 520, y: 88, width: 880, height: 580 });
    expect(state.focused).toBe('files');
  });

  test('centered with no window open', () => {
    const state = five([{ type: 'close', view: 'cv' }, { type: 'open', view: 'files' }]);
    expect(state.windows[0]!.geometry).toEqual({ x: 280, y: 92, width: 880, height: 580 });
  });

  test("fitted to a small area as the Playground's window is", () => {
    const area = { width: 1024, height: 504 };
    const state = five([{ type: 'open', view: 'files' }], area);
    const box = state.windows[0]!.geometry;
    expect(box).toEqual({ x: 104, y: 88, width: 880, height: 392 });
  });

  test('opening it again brings the same window to the front', () => {
    const state = five([{ type: 'open', view: 'files' }, { type: 'effectsDone' }, { type: 'open', view: 'terminal' }, { type: 'effectsDone' }, { type: 'open', view: 'files' }]);
    expect(state.windows.map((window) => window.view)).toEqual(['files', 'terminal', 'cv']);
    expect(state.focused).toBe('files');
  });

  test('on a phone it opens full screen', () => {
    const phone = run(mobile(FIVE_CONTEXT), [{ type: 'mobileOpen', view: 'files' }], FIVE_CONTEXT);
    expect(phone.mobile.open).toBe('files');
    expect(phone.effects).toEqual([{ kind: 'focus', target: { kind: 'mobile-title', view: 'files' } }]);
  });
});

describe("012-settings-FR-001: Settings' window opens beside the window in front, once, and closes as another app's", () => {
  const six = (actions: Parameters<typeof run>[1]) => run(desktop(AREA, SIX_CONTEXT), actions, SIX_CONTEXT);

  test('760 × 620, its right edge 40 px inside the area and its top 64 px below the window in front', () => {
    const state = six([{ type: 'open', view: 'settings' }]);
    expect(state.windows.map((window) => window.view)).toEqual(['settings', 'cv']);
    expect(state.windows[0]!.geometry).toEqual({ x: 640, y: 88, width: 760, height: 620 });
    expect(state.focused).toBe('settings');
  });

  test('opening it again brings the one window to the front, and close removes it', () => {
    const state = six([{ type: 'open', view: 'settings' }, { type: 'effectsDone' }, { type: 'open', view: 'files' }, { type: 'effectsDone' }, { type: 'open', view: 'settings' }]);
    expect(state.windows.map((window) => window.view)).toEqual(['settings', 'files', 'cv']);
    expect(state.focused).toBe('settings');
    const closed = run(state, [{ type: 'effectsDone' }, { type: 'close', view: 'settings' }], SIX_CONTEXT);
    expect(closed.windows.map((window) => window.view)).toEqual(['files', 'cv']);
  });
});

describe('010-files-app-FR-060 005-os-shell-FR-012: an app that opens documents has a window per document beside its own', () => {
  // The Playground opens documents; the Terminal doesn't.
  const DOCS = { ...FIVE_CONTEXT, apps: FIVE_CONTEXT.apps.map((app) => (app.id === 'playground' ? { ...app, documents: true } : app)) };
  const A = 'playground:/home/guest/a.ts';
  const B = 'playground:/home/guest/b.ts';
  const three = () =>
    run(desktop(AREA, DOCS), [{ type: 'open', view: 'playground' }, { type: 'open', view: A }, { type: 'open', view: B }, { type: 'effectsDone' }], DOCS);

  test("the app's own window and two file windows, each cascading from the Playground window in front", () => {
    const state = three();
    expect(state.windows.map((window) => [window.id, window.view, window.geometry])).toEqual([
      [B, 'playground', { x: 400, y: 216, width: 1040, height: 524 }],
      [A, 'playground', { x: 400, y: 152, width: 1040, height: 588 }],
      [undefined, 'playground', { x: 360, y: 88, width: 1040, height: 648 }],
      [undefined, 'cv', { x: 220, y: 24, width: 1000, height: 716 }],
    ]);
    expect(state.focused).toBe(B);
    expect(run(desktop(AREA, DOCS), [{ type: 'open', view: 'terminal:/home/guest/a.ts' }], DOCS).windows.map((window) => window.view)).toEqual(['cv']);
  });

  test("the dock's open of the app focuses its own window and leaves the file windows open", () => {
    const state = run(three(), [{ type: 'open', view: 'playground' }], DOCS);
    expect(state.windows.map((window) => window.id ?? window.view)).toEqual(['playground', B, A, 'cv']);
    expect(state.focused).toBe('playground');
  });

  test('closing one file window leaves the others, and focus goes to the window in front', () => {
    const state = run(three(), [{ type: 'close', view: B }], DOCS);
    expect(state.windows.map((window) => window.id ?? window.view)).toEqual([A, 'playground', 'cv']);
    expect(state.focused).toBe(A);
    expect(state.effects).toEqual([{ kind: 'focus', target: { kind: 'window-title', view: A } }]);
  });

  test('a second open of an open file brings its window to the front, focused, and opens no other', () => {
    const state = run(three(), [{ type: 'open', view: A }], DOCS);
    expect(state.windows.map((window) => window.id ?? window.view)).toEqual([A, B, 'playground', 'cv']);
    expect(state.focused).toBe(A);
  });

  test('a rekey gives the window its new id, focus and spec view following, and keeps its first id as its key across rekeys', () => {
    const C = 'playground:/home/guest/c.ts';
    const shown = run(three(), [{ type: 'showSpecs', view: B, appScroll: 7 }], DOCS);
    const state = run(shown, [{ type: 'rekey', view: B, to: C }], DOCS);
    expect(state.windows.map((window) => [window.id ?? window.view, window.key])).toEqual([[C, B], [A, undefined], ['playground', undefined], ['cv', undefined]]);
    expect([state.focused, state.specs]).toEqual([C, { [C]: { appScroll: 7 } }]);
    const again = run(state, [{ type: 'rekey', view: C, to: 'playground:/home/guest/d.ts' }], DOCS);
    expect(again.windows[0]!.key).toBe(B);
    // The plain Playground's window becomes a file's.
    const plain = run(three(), [{ type: 'rekey', view: 'playground', to: C }], DOCS);
    expect(plain.windows.map((window) => window.id ?? window.view)).toEqual([B, A, C, 'cv']);
    // A new plain window then has a key of its own: the moved one holds `playground`.
    const reopened = run(plain, [{ type: 'open', view: 'playground' }], DOCS);
    expect(reopened.windows.slice(0, 1).map((window) => [window.id ?? window.view, window.key])).toEqual([['playground', 'playground+']]);
    expect(reopened.windows.find((window) => window.id === C)!.key).toBe('playground');
  });

  test("a rekey onto another window's id closes that window", () => {
    const state = run(three(), [{ type: 'rekey', view: B, to: A }], DOCS);
    expect(state.windows.map((window) => [window.id ?? window.view, window.key])).toEqual([[A, B], ['playground', undefined], ['cv', undefined]]);
    expect(state.focused).toBe(A);
  });

  test("a document window's name is its document's, decoded from the id, which the DOM's ids and selectors can hold", () => {
    expect(viewName('playground:~%2Fmy%20code%2F%22a%22.ts', DOCS)).toBe('~/my code/"a".ts');
    expect(viewName('playground', DOCS)).toBe('Playground');
    // A window that lost its file holds no place: it is named as its app.
    expect(viewName('playground:2', DOCS)).toBe('Playground');
  });
});

