// Keeping the session (012-settings FR-045, FR-075, FR-078, contracts/keeping.md
// The session): one writer for the whole record, asking the shell for its
// layout and the wallpaper for its balls, so neither part overwrites the
// other with an old value. Until a part is given, the kept one is written
// back. Written when the page is hidden or left, and when the balls stop;
// a refused write changes nothing for the visit.
import { idOf } from '@cv/os-core';
import type { KeptLayout, OsState } from '@cv/os-core';
import { loadSession, SESSION_KEY } from '../settings/session.ts';
import { osState } from './os-state.ts';
import type { Balls, Session } from '../settings/session.ts';

let first: Session | null = null;
// What was kept when the page loaded, read once.
export const keptSession = (): Session => (first ??= loadSession());

const parts = { layout: (): KeptLayout | null => keptSession().layout, balls: (): Balls | null => keptSession().balls };

// The layout as the session keeps it (FR-075): each window front first, its
// box, states and specs, the focus, and a phone's open app.
export const layoutOf = (state: OsState): KeptLayout => ({
  shell: state.shell === 'mobile' ? 'mobile' : 'desktop',
  windows: state.windows.map((window) => ({ id: idOf(window), geometry: window.geometry, minimized: window.minimized, maximized: window.maximized?.restore ?? null, specs: state.specs[idOf(window)] !== undefined })),
  focused: state.focused,
  open: state.mobile.open,
});

// The windows the layout keeps (FR-079): the desktop's, or a phone's open app.
export function keptWindows(): number {
  const state = osState();
  return state === null ? 0 : state.shell === 'mobile' ? Number(state.mobile.open !== null) : state.windows.length;
}

export function keepFrom(part: Partial<typeof parts>): void {
  Object.assign(parts, part);
}

export function keepSession(): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ format: 1, balls: parts.balls() ?? undefined, layout: parts.layout() ?? undefined }));
  } catch {}
}

// Kept on leaving the page and on hiding it, which a phone may do instead.
export function keepOnLeaving(): void {
  addEventListener('pagehide', keepSession);
  document.addEventListener('visibilitychange', () => document.hidden && keepSession());
}
