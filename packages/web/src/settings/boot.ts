// The inline script's source (012-settings research R3, contracts/keeping.md):
// before the first paint, the kept settings as the root's five attributes,
// and the still glows at the session's place (FR-045). A storage that throws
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
applySettings(parseSettings(raw));
const balls = keptBalls(keptRecord(session)?.['balls']);
if (balls !== null) for (const axis of ['x', 'y'] as const) document.documentElement.style.setProperty(`--wallpaper-glow-${axis}`, `${balls[axis] * 100}%`);
