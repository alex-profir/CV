// The inline script's source (settings research R3, settings contracts/keeping.md):
// before the first paint, the kept settings as the root's five attributes,
// the still glows at the session's place (SETTINGS-045), and the default layout
// held back when one is kept (SETTINGS-077). A storage that throws
// gives the defaults. Built into one script string with core.ts and
// session.ts and placed in the root page's <head> after the `data-shell` script.
import { KEY, applySettings, parseSettings } from './core.ts';
import { SESSION_KEY, keptBalls, keptRecord } from './session.ts';

let raw: string | null = null;
let session: string | null = null;
try {
  raw = localStorage.getItem(KEY);
  session = localStorage.getItem(SESSION_KEY);
} catch {}
const root = document.documentElement;
applySettings(parseSettings(raw), root);
const record = keptRecord(session);
const balls = keptBalls(record?.['balls']);
if (balls !== null) for (const axis of ['x', 'y'] as const) root.style.setProperty(`--wallpaper-glow-${axis}`, `${balls[axis] * 100}%`);
// A kept layout holds the default one back until the shell restores it (SETTINGS-077).
if (record?.['layout']) root.dataset['restoring'] = '';
