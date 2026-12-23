// The shell's root (os-shell research R1, R2, R4, R10 to R12): it holds the OS
// state, picks the shell once hydrated and whenever the space crosses the
// desktop minimum, runs the reducer's focus moves and announcements, keeps
// the page title in step, and keeps the phone's history entry. Its first
// render is exactly what the build pre-rendered: both shells, with the CV
// window open on the desktop.
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Resume, SiteData } from '@cv/content';
import { idOf, initialState, osReducer, shellQuery, viewName as nameOf, viewOf } from '@cv/os-core';
import type { Area, OsAction, OsState, OsText, ReducerContext, ShellName, ViewId, WindowId } from '@cv/os-core';
import type { App } from '../apps/index.ts';
import { shellTitle } from '../format/meta.ts';
import { startLoading } from '../inspector/data.ts';
import { followTabs } from '../settings/tabs.ts';
import { startWallpaper } from '../wallpaper/start.ts';
import { keepFrom, keepOnLeaving, keptSession, layoutOf } from './session.ts';
import { crossFade, viewScroller } from '../inspector/transition.ts';
import { fill, siteText } from '../site-text.ts';
import { Desktop } from '../shells/desktop/Desktop.tsx';
import { Mobile } from '../shells/mobile/Mobile.tsx';
import { Announcer } from './Announcer.tsx';
import { onAnnounce } from './announce.ts';
import { publishOsState, setOsAct } from './os-state.ts';
import type { Announcement } from './Announcer.tsx';
import { focusTarget, watchInput } from './focus.ts';
import { METRICS } from './metrics.ts';
import { animateOut } from './motion.ts';
import type { ShellProps } from './shell-props.ts';

declare global {
  interface Window {
    // The view of a home screen icon tapped before hydration (os-shell contracts/shell.md Document).
    osEarlyView?: string;
  }
}

export type OsProps = { resume: Resume; siteData: SiteData; apps: readonly App[] };

const TEXT: OsText = { aboutName: siteText.os.views.about, ...siteText.os.announce };

const isView = (value: unknown): value is ViewId => value === 'cv' || value === 'terminal' || value === 'playground' || value === 'files' || value === 'settings' || value === 'about';

// The first app in the shell that says this address is its own.
export function appFromAddress(apps: readonly App[], href: string, shell: 'desktop' | 'mobile'): App | undefined {
  return apps.find((app) => app.shells.includes(shell) && app.opensFromAddress?.(href) === true);
}

// The desktop area: the viewport between the menu bar and the dock's space,
// measured when the desktop is in the page.
export function measureArea(): Area {
  const area = document.querySelector('#os .desktop-area');
  if (area !== null) {
    const box = area.getBoundingClientRect();
    if (box.width > 0) return { width: Math.round(box.width), height: Math.round(box.height) };
  }
  return { width: document.documentElement.clientWidth, height: window.innerHeight - METRICS.menuBar - METRICS.dockReserve };
}

export const currentShell = (): ShellName => (matchMedia(shellQuery(METRICS)).matches ? 'desktop' : 'mobile');

// Whether shortcut labels read Option rather than Alt (os-shell research R9).
function onMac(): boolean {
  const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform;
  return /mac/i.test(platform);
}

// The open full-screen view's scroll position, saved on going home (SHELL-034).
const openScroll = () => document.querySelector('#os .full-screen .view-content')?.scrollTop ?? 0;

export function Os({ resume, siteData, apps }: OsProps) {
  const context: ReducerContext = useMemo(() => ({ apps, metrics: METRICS, text: TEXT }), [apps]);
  const [state, dispatch] = useReducer((current: OsState, action: OsAction) => osReducer(current, action, context), null, () => initialState(apps, METRICS));
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [mac, setMac] = useState(false);
  const ready = useRef(false);
  // Whether the history entry this visit pushed is the current one, and how
  // many `popstate` events the shell caused itself (SHELL-050).
  const pushed = useRef(false);
  const ownPops = useRef(0);
  // Whether Home's `history.back()` is on its way, so a second Home before
  // its `popstate` doesn't go back again and leave the site (SHELL-033, SHELL-050).
  const homing = useRef(false);
  // Windows closing, until their animation ends (os-shell research R13). Minimizing
  // doesn't wait: the window animates on its own (SHELL-071).
  const leaving = useRef(new Map<WindowId, { stop: () => void; action: OsAction }>());
  // Windows whose app has answered its close, so it closes without asking again.
  const allowed = useRef(new Set<WindowId>());
  // The moving wallpaper's check, once the shell is ready.
  const wallpaper = useRef<(() => void) | null>(null);

  const viewName = useCallback((view: WindowId) => nameOf(view, context), [context]);
  // The view's title: its name, or `[view] · Specs` while it shows its specs
  // (inspector research R4).
  const viewTitle = useCallback(
    (view: WindowId) => (state.specs[view] === undefined ? viewName(view) : fill(siteText.inspector.windowTitle, { view: viewName(view) })),
    [state.specs, viewName],
  );

  // The state as last rendered, for `finish`.
  const current = useRef(state);
  current.current = state;

  // Applies an action. Once a close has been applied to an open window, its
  // app's `onClose` runs, whatever started it (terminal contracts/shell.md).
  const finish = useCallback(
    (action: OsAction) => {
      const closing = action.type === 'close' && current.current.windows.some((window) => idOf(window) === action.view);
      dispatch(action);
      if (closing) apps.find((app) => app.id === viewOf(action.view))?.onClose?.(action.view);
    },
    [apps],
  );

  // Hydrated: pick the shell and restore the kept layout, before the browser
  // paints again (SETTINGS-075, SETTINGS-076). `data-restoring` holds the
  // windows' opening animations back while they come back. A phone reload
  // with an app open keeps the history entry its earlier load pushed, so
  // Back still goes home.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const shell = currentShell();
    root.setAttribute('data-shell', shell);
    const actions: OsAction[] = [{ type: 'hydrated', shell, area: shell === 'desktop' ? measureArea() : null }];
    const layout = keptSession().layout;
    if (layout !== null) {
      root.setAttribute('data-restoring', '');
      actions.push({ type: 'restore', layout });
    }
    const after = actions.reduce((state, action) => osReducer(state, action, context), current.current);
    if (after.mobile.open !== null && (history.state as { os?: unknown } | null)?.os === 'full-screen') pushed.current = true;
    actions.forEach(dispatch);
    keepFrom({ layout: () => layoutOf(current.current) });
    setMac(onMac());
  }, []);

  // Restored and drawn: the windows show (SETTINGS-077).
  const shown = state.shell !== 'both';
  useLayoutEffect(() => {
    if (shown) document.documentElement.removeAttribute('data-restoring');
  }, [shown]);

  // Once only the active shell is rendered: mark the shell ready, and open
  // a view tapped before hydration, as the tap would have.
  useEffect(() => {
    if (state.shell === 'both' || ready.current) return;
    ready.current = true;
    document.getElementById('os')?.setAttribute('data-ready', '');
    // From now on a change of settings animates (SETTINGS-022): the
    // root's transition waits for this, so the kept choice, applied before
    // the first paint, never does. Other tabs' changes are followed.
    document.documentElement.dataset['ready'] = '';
    followTabs();
    // The moving wallpaper, only now, after the shell is ready (SETTINGS-042), and
    // the session kept when the page is hidden or left (SETTINGS-045, SETTINGS-078).
    wallpaper.current = startWallpaper();
    keepOnLeaving();
    // The requirement data, once the shell is ready (inspector research R9).
    startLoading();
    const early = window.osEarlyView;
    delete window.osEarlyView;
    // An app's own address opens it: in front of the CV window on the desktop
    // and full screen on a phone (playground contracts/shell.md Opening from a link).
    const fromAddress = appFromAddress(apps, location.href, state.shell);
    if (fromAddress !== undefined) {
      fromAddress.onOpenFromAddress?.(state.shell);
      const view = fromAddress.id as ViewId;
      dispatch(state.shell === 'desktop' ? { type: 'open', view } : { type: 'mobileOpen', view });
    } else if (state.shell === 'mobile' && state.mobile.open === null && isView(early)) dispatch({ type: 'mobileOpen', view: early });
  }, [state.shell, state.mobile.open, apps]);

  // A switch of shell mounts the other shell's wallpaper host: the moving
  // wallpaper follows it there once it's in the page (SETTINGS-037).
  useEffect(() => {
    wallpaper.current?.();
  }, [state.shell]);

  // A link pasted into a tab already on the site changes only the fragment:
  // no load, so it is read here, as on hydration (PLAY-053, PLAY-060).
  useEffect(() => {
    if (state.shell === 'both') return undefined;
    const shell = state.shell;
    const onHashChange = () => {
      const fromAddress = appFromAddress(apps, location.href, shell);
      if (fromAddress === undefined) return;
      fromAddress.onOpenFromAddress?.(shell);
      const view = fromAddress.id as ViewId;
      // Out of its specs, if they show, or the link's result stays out of sight.
      dispatch({ type: 'showApp', view });
      dispatch(shell === 'desktop' ? { type: 'open', view } : { type: 'mobileOpen', view });
    };
    addEventListener('hashchange', onHashChange);
    return () => removeEventListener('hashchange', onHashChange);
  }, [state.shell, apps]);

  // Focus moved after a key shows its indicator (SHELL-024).
  useEffect(() => watchInput(), []);

  // The shell follows the space available (SHELL-002, os-shell research R12).
  const hydrated = state.shell !== 'both';
  useEffect(() => {
    if (!hydrated) return undefined;
    const query = matchMedia(shellQuery(METRICS));
    const onChange = () => {
      // A window still closing does so at once, before the switch.
      for (const { stop, action } of leaving.current.values()) {
        stop();
        finish(action);
      }
      leaving.current.clear();
      const shell: ShellName = query.matches ? 'desktop' : 'mobile';
      document.documentElement.setAttribute('data-shell', shell);
      dispatch({ type: 'shellChanged', shell, area: shell === 'desktop' ? measureArea() : null });
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [hydrated, finish]);

  // Opening an app full screen pushes one entry with the same address, so
  // Back goes home; the desktop never keeps one (SHELL-050, os-shell research R11).
  useEffect(() => {
    if (state.shell === 'mobile' && state.mobile.historyEntry && !pushed.current) {
      history.pushState({ os: 'full-screen' }, '', location.href);
      pushed.current = true;
    } else if (state.shell === 'desktop' && pushed.current) {
      pushed.current = false;
      ownPops.current += 1;
      // Home's Back, if on its way, uses up the entry already.
      if (!homing.current) history.back();
      homing.current = false;
    }
  }, [state.shell, state.mobile.historyEntry]);

  useEffect(() => {
    // A full-screen entry left by an earlier load of the page, as after a
    // reload with an app open, is gone back over, so the next Back leaves,
    // unless the restored app uses it.
    if (!pushed.current && (history.state as { os?: unknown } | null)?.os === 'full-screen') {
      ownPops.current += 1;
      history.back();
    }
    const onPopState = () => {
      if (ownPops.current > 0) {
        ownPops.current -= 1;
        return;
      }
      if (!pushed.current) return;
      pushed.current = false;
      homing.current = false;
      dispatch({ type: 'mobileHome', scrollTop: openScroll() });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Home uses the entry up, so the next Back leaves the site.
  const onHome = useCallback(() => {
    if (!pushed.current) dispatch({ type: 'mobileHome', scrollTop: openScroll() });
    else if (!homing.current) {
      homing.current = true;
      history.back();
    }
  }, []);

  // Apps' own announcements, through the same region (playground research R23). Each
  // commits at once, from `announce`'s microtask: two waiting for one render
  // would leave only the later for the Announcer to hear of (PLAY-064).
  useEffect(() => onAnnounce((message) => flushSync(() => setAnnouncement((previous) => ({ message, id: (previous?.id ?? 0) + 1 })))), []);

  // The state as rendered, for apps that read where their window is (PLAY-050).
  useEffect(() => publishOsState(state), [state]);

  // The reducer's focus moves and announcements, once their elements exist.
  useEffect(() => {
    if (state.effects.length === 0) return;
    for (const effect of state.effects) {
      if (effect.kind === 'focus') focusTarget(effect.target, apps);
      else setAnnouncement((previous) => ({ message: effect.message, id: (previous?.id ?? 0) + 1 }));
    }
    dispatch({ type: 'effectsDone', count: state.effects.length });
  }, [state.effects]);

  // The title: the focused window's or open app's title, then the site name.
  useEffect(() => {
    if (state.shell === 'both') return;
    const view = state.shell === 'desktop' ? state.focused : state.mobile.open;
    document.title = shellTitle(resume, view === null ? undefined : viewTitle(view));
  }, [state.shell, state.focused, state.mobile.open, resume, viewTitle]);

  // What the shells dispatch: closing a window waits for its closing
  // animation (os-shell research R13), and a spec view's swap cross-fades. A second request meanwhile is dropped;
  // opening the window again stops the animation and keeps it.
  const act = useCallback((action: OsAction) => {
    if (action.type === 'close') {
      const { view } = action;
      if (leaving.current.has(view)) return;
      // An app may hold its close while it asks (files
      // contracts/files-app.md): it closes once the app answers.
      const answered = allowed.current.delete(view);
      const app = apps.find((candidate) => candidate.id === viewOf(view));
      if (!answered && app?.beforeClose?.(() => {
        allowed.current.add(view);
        actRef.current(action);
      }, view) === 'wait') return;
      let done = false;
      const stop = animateOut(document.querySelector(`#os .desktop .window[data-view="${view}"]`), () => {
        done = true;
        leaving.current.delete(view);
        finish(action);
      });
      if (!done) leaving.current.set(view, { stop, action });
      return;
    }
    if (action.type === 'open') {
      leaving.current.get(action.view)?.stop();
      leaving.current.delete(action.view);
    }
    // Showing and leaving a spec view cross-fade the view's content (inspector
    // research R11), when the action changes anything.
    if ((action.type === 'showSpecs' || action.type === 'showApp') && osReducer(current.current, action, context) !== current.current) {
      crossFade(viewScroller(action.view), () => dispatch(action));
      return;
    }
    dispatch(action);
  }, [finish, context, apps]);
  const actRef = useRef(act);
  actRef.current = act;
  setOsAct(act);

  const shellProps: ShellProps = { state, dispatch: act, apps, resume, siteData, mac, viewName, viewTitle };
  return (
    <>
      {state.shell !== 'mobile' && <Desktop {...shellProps} active={state.shell === 'desktop'} />}
      {state.shell !== 'desktop' && <Mobile {...shellProps} onHome={onHome} />}
      <Announcer announcement={announcement} />
    </>
  );
}
