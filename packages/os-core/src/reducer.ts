// The OS reducer (os-shell data-model.md Actions and transitions). Pure: it returns
// the next state, with the focus moves and announcements it causes appended
// to `effects` for the Os root to run, and never mutates its arguments. An
// action that doesn't apply returns `state` itself.
import { clampMove, clampResize, fitToArea, placeWindow, revealMove } from './geometry.ts';
import type { Effect, FocusTarget, Geometry, OsAction, OsState, ReducerContext, ShellName, ViewId, WindowId, WindowState } from './types.ts';

// A pattern with each `{key}` replaced, as the site's `fill` does.
const fill = (pattern: string, values: Record<string, string | number>) =>
  pattern.replace(/\{(\w+)\}/g, (match, key: string) => (Object.hasOwn(values, key) ? String(values[key]) : match));

// A window's id (types.ts WindowId), and the view a window id shows.
export const idOf = (window: WindowState): WindowId => window.id ?? window.view;
export const viewOf = (id: WindowId): ViewId => id.split(':')[0] as ViewId;

// A window's name: About's from the site text, an app's from its
// declaration, a document's window its document's, a place from `~` which
// the id holds URI-encoded, so it is safe in the DOM's ids and selectors.
// Another window of an app holding no document, `playground:2`, is the app's.
export function viewName(id: WindowId, context: ReducerContext): string {
  const view = viewOf(id);
  if (id[view.length + 1] === '~') return decodeURIComponent(id.slice(view.length + 1));
  return view === 'about' ? context.text.aboutName : (context.apps.find((app) => app.id === view)?.name ?? view);
}

// Whether a view can show in a shell: About always, an app when it declares
// the shell (SHELL-003).
function supports(view: ViewId, shell: ShellName, context: ReducerContext): boolean {
  return view === 'about' || context.apps.some((app) => app.id === view && app.shells.includes(shell));
}

const focusOn = (target: FocusTarget): Effect => ({ kind: 'focus', target });

// The window moved to the front.
function raise(windows: readonly WindowState[], id: WindowId): WindowState[] {
  const window = windows.find((candidate) => idOf(candidate) === id);
  return window === undefined ? [...windows] : [window, ...windows.filter((candidate) => candidate !== window)];
}

// The first shown window brought to the front and focused, or nothing
// focused when every window is closed or minimized.
function frontShown(windows: readonly WindowState[]): { windows: WindowState[]; focused: WindowId | null } {
  const shown = windows.find((window) => !window.minimized);
  return shown === undefined ? { windows: [...windows], focused: null } : { windows: raise(windows, idOf(shown)), focused: idOf(shown) };
}

// Where focus goes once `view` is closed or minimized (SHELL-023, SHELL-063): the
// new front window's title, or the app's dock item, or the site menu's
// title for About this site.
function focusAfterLeaving(id: WindowId, focused: WindowId | null): Effect {
  if (focused !== null) return focusOn({ kind: 'window-title', view: focused });
  return focusOn(id === 'about' ? { kind: 'site-menu' } : { kind: 'dock-item', app: viewOf(id) });
}

// A new window's `key` when its id is another window's key (a window that
// had that id before a `rekey`), so the shell never draws two windows by one
// key; none otherwise.
function freeKey(windows: readonly WindowState[], id: WindowId): { key?: WindowId } {
  let key = id;
  while (windows.some((window) => window.key === key)) key = `${key}+` as WindowId;
  return key === id ? {} : { key };
}

function update(windows: readonly WindowState[], id: WindowId, change: (window: WindowState) => WindowState): WindowState[] {
  return windows.map((window) => (idOf(window) === id ? change(window) : window));
}

// A session ends when its window stops being the focused, restored one
// (os-shell data-model.md Invariants), keeping the geometry it reached.
function settle(state: OsState): OsState {
  const session = state.session;
  if (session === null) return state;
  const window = state.windows.find((candidate) => idOf(candidate) === session.view);
  const holds = window !== undefined && state.focused === session.view && window.maximized === null && !window.minimized;
  return holds ? state : { ...state, session: null };
}

export function osReducer(state: OsState, action: OsAction, context: ReducerContext): OsState {
  const next = reduce(state, action, context);
  return next === state ? state : settle(next);
}

function reduce(state: OsState, action: OsAction, context: ReducerContext): OsState {
  const { metrics } = context;
  const area = state.area;
  const onDesktop = state.shell === 'desktop' && area !== null;
  const windowOf = (id: WindowId) => state.windows.find((window) => idOf(window) === id);
  const withEffects = (...effects: Effect[]) => [...state.effects, ...effects];

  switch (action.type) {
    case 'hydrated': {
      if (state.shell !== 'both') return state;
      if (action.shell === 'mobile' || action.area === null) {
        // The phone starts on its home screen (SHELL-005).
        return { ...state, shell: 'mobile', area: null, windows: [], focused: null };
      }
      const measured = action.area;
      const windows = state.windows.map((window): WindowState =>
        window.placement === 'initial' ? { ...window, geometry: placeWindow(window.view, [], measured, metrics), placement: 'set' } : window,
      );
      return { ...state, shell: 'desktop', area: measured, windows };
    }

    case 'shellChanged': {
      if (state.shell === 'both' || state.shell === action.shell) return state;
      if (action.shell === 'mobile') {
        // The focused window's view opens full screen, or the home screen
        // shows; windows keep their flags for the way back (os-shell research R12). A
        // keyboard move or resize ends where it is.
        const view = state.focused === null ? null : viewOf(state.focused);
        const open = view !== null && supports(view, 'mobile', context) ? view : null;
        return {
          ...state,
          shell: 'mobile',
          session: null,
          mobile: { ...state.mobile, open, historyEntry: open !== null },
          effects: open === null ? state.effects : withEffects(focusOn({ kind: 'mobile-title', view: open })),
        };
      }
      const newArea = action.area ?? area;
      if (newArea === null || newArea === undefined) return state;
      const fitted = state.windows.map((window) => fitToArea(window, newArea, metrics));
      const open = state.mobile.open;
      const mobile = { ...state.mobile, open: null, historyEntry: false };
      if (open === null || !supports(open, 'desktop', context)) {
        // With no app open, the desktop is empty: shown windows close, and
        // minimized ones stay in the dock.
        return { ...state, shell: 'desktop', area: newArea, windows: fitted.filter((window) => window.minimized), focused: null, mobile };
      }
      const existing = fitted.find((window) => idOf(window) === open);
      const windows = existing === undefined
        ? [{ view: open, ...freeKey(fitted, open), geometry: placeWindow(open, fitted, newArea, metrics), minimized: false, maximized: null, placement: 'set' as const }, ...fitted]
        : raise(update(fitted, open, (window) => ({ ...window, minimized: false })), open);
      return { ...state, shell: 'desktop', area: newArea, windows, focused: open, mobile, effects: withEffects(focusOn({ kind: 'window-title', view: open })) };
    }

    case 'restore': {
      // The kept layout, after hydration (SETTINGS-075, SETTINGS-076): known
      // windows only, once each, a document's only for an app that opens
      // documents; the focused one in front; fitted to this area; a layout
      // of the other shell then follows the shell switch. Nothing animates,
      // takes focus or is announced, as on a first load.
      if (state.shell === 'both') return state;
      const { layout } = action;
      const windows: WindowState[] = [];
      const specs: OsState['specs'] = {};
      for (const kept of layout.windows) {
        const view = viewOf(kept.id);
        const document = view !== kept.id;
        if (!supports(view, 'desktop', context) || (document && context.apps.find((app) => app.id === view)?.documents !== true) || windows.some((window) => idOf(window) === kept.id)) continue;
        const window: WindowState = { ...(document ? { id: kept.id } : {}), view, geometry: kept.geometry, minimized: kept.minimized, maximized: kept.maximized && { restore: kept.maximized }, placement: 'set' };
        windows.push(area !== null && layout.shell === 'desktop' ? fitToArea(window, area, metrics) : window);
        if (kept.specs) specs[kept.id] = { appScroll: 0 };
      }
      const focused = windows.some((window) => idOf(window) === layout.focused && !window.minimized) ? layout.focused : null;
      const open = layout.shell === 'mobile' && layout.open !== null && supports(layout.open, 'mobile', context) ? layout.open : null;
      const restored: OsState = {
        ...state,
        shell: layout.shell,
        windows: focused === null ? windows : raise(windows, focused),
        focused,
        session: null,
        specs,
        mobile: { ...state.mobile, open, historyEntry: open !== null },
      };
      const shown = layout.shell === state.shell ? restored : reduce(restored, { type: 'shellChanged', shell: state.shell, area }, context);
      return { ...shown, effects: state.effects };
    }

    case 'areaResized': {
      if (state.shell !== 'desktop' || (area !== null && area.width === action.area.width && area.height === action.area.height)) return state;
      return { ...state, area: action.area, windows: state.windows.map((window) => fitToArea(window, action.area, metrics)) };
    }

    case 'open': {
      const view = viewOf(action.view);
      const document = view !== action.view;
      if (!onDesktop || !supports(view, 'desktop', context)) return state;
      // Only an app that declares documents opens them in windows of their own.
      if (document && context.apps.find((app) => app.id === view)?.documents !== true) return state;
      const existing = windowOf(action.view);
      const windows =
        existing === undefined
          ? [{ ...(document ? { id: action.view } : {}), ...freeKey(state.windows, action.view), view, geometry: placeOpen(view, document, state.windows, area, metrics), minimized: false, maximized: null, placement: 'set' as const }, ...state.windows]
          : raise(update(state.windows, action.view, (window) => (window.minimized ? { ...window, minimized: false } : window)), action.view);
      // A new window shows its app (INSPECT-004), even if the view was left
      // showing its specs on mobile before a shell change.
      const specs = existing === undefined ? withoutSpecs(state.specs, action.view) : state.specs;
      return { ...state, windows, focused: action.view, specs, effects: withEffects(focusOn({ kind: 'window-title', view: action.view })) };
    }

    case 'focus': {
      const window = windowOf(action.view);
      if (!onDesktop || window === undefined || window.minimized) return state;
      if (state.focused === action.view && state.windows[0] === window) return state;
      return { ...state, windows: raise(state.windows, action.view), focused: action.view };
    }

    case 'next': {
      if (!onDesktop) return state;
      const shown = state.windows.filter((window) => !window.minimized);
      if (shown.length === 0) return state;
      // The front window goes behind the others, so repeated presses visit
      // every shown window in turn (SHELL-026).
      const order = state.focused === null || shown.length === 1 ? shown : [...shown.slice(1), shown[0]!];
      const windows = [...order, ...state.windows.filter((window) => window.minimized)];
      const focused = idOf(windows[0]!);
      return { ...state, windows, focused, effects: withEffects(focusOn({ kind: 'window-title', view: focused })) };
    }

    case 'close': {
      if (!onDesktop || windowOf(action.view) === undefined) return state;
      const after = frontShown(state.windows.filter((window) => idOf(window) !== action.view));
      return { ...state, ...after, specs: withoutSpecs(state.specs, action.view), effects: withEffects(focusAfterLeaving(action.view, after.focused)) };
    }

    case 'rekey': {
      const window = windowOf(action.view);
      if (window === undefined || action.view === action.to) return state;
      const { [action.view]: kept, ...specs } = withoutSpecs(state.specs, action.to);
      const windows = update(
        state.windows.filter((each) => idOf(each) !== action.to),
        action.view,
        (current) => ({ ...current, id: action.to, key: current.key ?? action.view }),
      );
      const moved = (id: WindowId | null) => (id === action.view ? action.to : id);
      return {
        ...state,
        windows,
        focused: moved(state.focused),
        session: state.session === null ? null : { ...state.session, view: moved(state.session.view)! },
        specs: kept === undefined ? specs : { ...specs, [action.to]: kept },
      };
    }

    case 'minimize': {
      const window = windowOf(action.view);
      if (!onDesktop || window === undefined || window.minimized) return state;
      const after = frontShown(update(state.windows, action.view, (current) => ({ ...current, minimized: true })));
      return { ...state, ...after, effects: withEffects(focusAfterLeaving(action.view, after.focused)) };
    }

    case 'toggleMaximize': {
      const window = windowOf(action.view);
      if (!onDesktop || window === undefined || window.minimized) return state;
      const name = viewName(action.view, context);
      if (window.maximized === null) {
        const windows = update(state.windows, action.view, (current) => ({
          ...current,
          geometry: { x: 0, y: 0, width: area.width, height: area.height },
          maximized: { restore: current.geometry },
        }));
        const announce: Effect = { kind: 'announce', message: fill(context.text.maximized, { window: name }) };
        // A keyboard move or resize of this window ends, and focus leaves its
        // pad for the window's title.
        return state.session?.view === action.view
          ? { ...state, windows, effects: withEffects(announce, focusOn({ kind: 'window-title', view: action.view })) }
          : { ...state, windows, effects: withEffects(announce) };
      }
      const restore = window.maximized.restore;
      const windows = update(state.windows, action.view, (current) => fitToArea({ ...current, geometry: restore, maximized: null }, area, metrics));
      return { ...state, windows, effects: withEffects({ kind: 'announce', message: fill(context.text.restored, { window: name }) }) };
    }

    case 'dragMove': {
      const window = windowOf(action.view);
      if (!onDesktop || window === undefined || window.maximized !== null || window.minimized) return state;
      const geometry = clampMove({ ...window.geometry, x: action.x, y: action.y }, area, metrics);
      if (geometry.x === window.geometry.x && geometry.y === window.geometry.y) return state;
      return { ...state, windows: update(state.windows, action.view, (current) => ({ ...current, geometry })) };
    }

    case 'reveal': {
      const window = windowOf(action.view);
      if (!onDesktop || window === undefined || window.maximized !== null || window.minimized) return state;
      const geometry = revealMove(window.geometry, action.box, area, metrics);
      if (sameBox(geometry, window.geometry)) return state;
      return { ...state, windows: update(state.windows, action.view, (current) => ({ ...current, geometry })) };
    }

    case 'dragResize': {
      const window = windowOf(action.view);
      if (!onDesktop || window === undefined || window.maximized !== null || window.minimized) return state;
      const geometry = clampResize(action.geometry, action.edge, area, metrics, action.from);
      if (sameBox(geometry, window.geometry)) return state;
      return { ...state, windows: update(state.windows, action.view, (current) => ({ ...current, geometry })) };
    }

    case 'sessionStart': {
      const view = state.focused;
      const window = view === null ? undefined : windowOf(view);
      if (!onDesktop || view === null || window === undefined || window.maximized !== null) return state;
      if (state.session !== null && state.session.view === view && state.session.kind === action.kind) return state;
      // Switching from a move to a resize keeps where the window started, so
      // a cancel still goes back there.
      const start = state.session !== null && state.session.view === view ? state.session.start : window.geometry;
      return { ...state, session: { kind: action.kind, view, start, from: window.geometry }, effects: withEffects(focusOn({ kind: 'pad', view })) };
    }

    case 'sessionStep': {
      const session = state.session;
      const window = session === null ? undefined : windowOf(session.view);
      if (!onDesktop || session === null || window === undefined) return state;
      const { x, y, width, height } = window.geometry;
      const geometry =
        session.kind === 'move'
          ? clampMove({ x: x + action.dx, y: y + action.dy, width, height }, area, metrics)
          : clampResize({ x, y, width: width + action.dx, height: height + action.dy }, 'se', area, metrics, session.from);
      if (sameBox(geometry, window.geometry)) return state;
      return { ...state, windows: update(state.windows, session.view, (current) => ({ ...current, geometry })) };
    }

    case 'sessionEnd': {
      const session = state.session;
      const window = session === null ? undefined : windowOf(session.view);
      if (session === null || window === undefined) return state;
      const name = viewName(session.view, context);
      const { text } = context;
      // Cancelled, the window goes back where it started, fitted to the
      // area as it is now.
      const geometry = action.confirm || area === null ? (action.confirm ? window.geometry : session.start) : fitToArea({ ...window, geometry: session.start }, area, metrics).geometry;
      const message = action.confirm
        ? session.kind === 'move'
          ? fill(text.moved, { window: name })
          : fill(text.resized, { window: name, width: geometry.width, height: geometry.height })
        : session.kind === 'move'
          ? text.moveCancelled
          : text.resizeCancelled;
      return {
        ...state,
        session: null,
        windows: update(state.windows, session.view, (current) => ({ ...current, geometry })),
        effects: withEffects({ kind: 'announce', message }, focusOn({ kind: 'window-title', view: session.view })),
      };
    }

    case 'mobileOpen': {
      if (state.shell !== 'mobile' || !supports(action.view, 'mobile', context)) return state;
      if (state.mobile.open === action.view) return state;
      return {
        ...state,
        mobile: { ...state.mobile, open: action.view, historyEntry: true },
        effects: withEffects(focusOn({ kind: 'mobile-title', view: action.view })),
      };
    }

    case 'mobileHome': {
      const open = state.mobile.open;
      if (open === null) return state;
      return {
        ...state,
        mobile: { open: null, scroll: { ...state.mobile.scroll, [open]: action.scrollTop }, historyEntry: false },
        effects: withEffects(focusOn({ kind: 'home-icon', view: open })),
      };
    }

    case 'showSpecs':
    case 'showApp': {
      const showing = state.specs[action.view] !== undefined;
      if (action.type === 'showSpecs' ? showing : !showing) return state;
      // The view must be shown: a window on the desktop, or the full-screen
      // view on a phone.
      if (onDesktop) {
        if (windowOf(action.view) === undefined) return state;
      } else if (state.shell !== 'mobile' || state.mobile.open !== action.view) {
        return state;
      }
      const specs = action.type === 'showSpecs' ? { ...state.specs, [action.view]: { appScroll: action.appScroll } } : withoutSpecs(state.specs, action.view);
      const target: FocusTarget = action.type === 'showSpecs' ? { kind: 'spec-heading', view: action.view } : { kind: 'show-specs', view: action.view };
      // On the desktop the window comes to the front, focused, as acting on a
      // window does.
      const windows = onDesktop ? raise(update(state.windows, action.view, (window) => (window.minimized ? { ...window, minimized: false } : window)), action.view) : state.windows;
      const focused = onDesktop ? action.view : state.focused;
      return { ...state, windows, focused, specs, effects: withEffects(focusOn(target)) };
    }

    case 'effectsDone': {
      // The effects that were run, leaving any appended since.
      const count = action.count ?? state.effects.length;
      return count === 0 || state.effects.length === 0 ? state : { ...state, effects: state.effects.slice(count) };
    }

    default:
      return state;
  }
}

// A new window's box: a document's window 'playgroundOffset' right of and
// below the front window of its app, inside the area, shortened as the
// Playground's own is so its title bar stays clear of the bottom
// (FILES-050); any other is placed as geometry.ts sets.
function placeOpen(view: ViewId, document: boolean, windows: readonly WindowState[], area: NonNullable<OsState['area']>, metrics: ReducerContext['metrics']): Geometry {
  const front = document ? windows.find((window) => !window.minimized && window.view === view) : undefined;
  if (front === undefined) return placeWindow(view, windows, area, metrics);
  const { width, height: full } = placeWindow(view, [], area, metrics);
  const offset = metrics.playgroundOffset;
  const room = area.height - metrics.firstTop;
  let y = front.geometry.y + offset;
  let height = full;
  if (y + height > room) {
    height = Math.max(Math.min(metrics.minHeight, full), room - y);
    y = Math.max(0, Math.min(y, room - height));
  }
  return clampMove({ x: Math.max(0, Math.min(front.geometry.x + offset, area.width - width)), y, width, height }, area, metrics);
}

// The entries without the view's.
function withoutSpecs(specs: OsState['specs'], view: WindowId): OsState['specs'] {
  if (specs[view] === undefined) return specs;
  const { [view]: _removed, ...rest } = specs;
  return rest;
}

function sameBox(a: Geometry, b: Geometry): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}
