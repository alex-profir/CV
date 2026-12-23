// The session kept between visits (SETTINGS-045, SETTINGS-075 to SETTINGS-079,
// settings contracts/keeping.md The session): the balls' place, velocity and clock, and
// the layout of windows. One reading for the inline script, the shell and the
// wallpaper's starter; each part is read alone, and nothing here throws
// (SETTINGS-078). Kept small: the inline script carries `keptRecord` and `keptBalls`.
import type { Geometry, KeptLayout, KeptWindow } from '@cv/os-core';

export const SESSION_KEY = 'cv-session';

// Ball a's place as fractions of the screen, its velocity in shorter sides
// per second and the drift's clock in seconds; ball b is its mirror.
export type Balls = { x: number; y: number; vx: number; vy: number; t: number };
export type Session = { balls: Balls | null; layout: KeptLayout | null };

type Loose = Record<string, unknown>;
const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value);
// NaN, text and infinities all fail the comparison.
const within = (value: unknown, low: number, high: number): value is number => (value as number) >= low && (value as number) <= high && typeof value === 'number';

// The record, or null for nothing, damaged text, a non-object or another format.
export function keptRecord(raw: string | null): Loose | null {
  try {
    const record: unknown = JSON.parse(raw ?? '');
    return isObject(record) && record['format'] === 1 ? record : null;
  } catch {
    return null;
  }
}

// SETTINGS-033's ceiling bounds the velocity on each axis.
export function keptBalls(value: unknown): Balls | null {
  if (!isObject(value)) return null;
  const { x, y, vx, vy, t } = value;
  return within(x, 0, 1) && within(y, 0, 1) && within(vx, -0.25, 0.25) && within(vy, -0.25, 0.25) && within(t, 0, 1e9) ? { x, y, vx, vy, t } : null;
}

function box(value: unknown): Geometry | null {
  if (!isObject(value)) return null;
  const { x, y, width, height } = value;
  return within(x, -1e5, 1e5) && within(y, -1e5, 1e5) && within(width, 1, 1e5) && within(height, 1, 1e5) ? { x, y, width, height } : null;
}

const name = (value: unknown): value is string => typeof value === 'string' && value !== '';
const nameOrNull = (value: unknown) => value === null || name(value);

function keptWindow(value: unknown): KeptWindow | null {
  if (!isObject(value)) return null;
  const { id, minimized, specs } = value;
  const geometry = box(value['geometry']);
  const maximized = value['maximized'] === null ? null : box(value['maximized']);
  if (!name(id) || geometry === null || (maximized === null && value['maximized'] !== null) || typeof minimized !== 'boolean' || typeof specs !== 'boolean') return null;
  return { id: id as KeptWindow['id'], geometry, minimized, maximized, specs };
}

// A wrong shell, list, focus or open app drops the layout; a damaged window
// drops only itself. The shell drops unknown views and ids (os-core `restore`).
function keptLayout(value: unknown): KeptLayout | null {
  if (!isObject(value)) return null;
  const { shell, windows, focused, open } = value;
  if ((shell !== 'desktop' && shell !== 'mobile') || !Array.isArray(windows) || !nameOrNull(focused) || !nameOrNull(open)) return null;
  return { shell, windows: windows.map(keptWindow).filter((window) => window !== null), focused: focused as KeptLayout['focused'], open: open as KeptLayout['open'] };
}

export function readSession(raw: string | null): Session {
  const record = keptRecord(raw);
  return { balls: keptBalls(record?.['balls']), layout: keptLayout(record?.['layout']) };
}

// What the storage holds, or nothing when it can't be read.
export function loadSession(): Session {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SESSION_KEY);
  } catch {}
  return readSession(raw);
}
