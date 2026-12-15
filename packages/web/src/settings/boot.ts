// The inline script's source (012-settings research R3, contracts/keeping.md):
// before the first paint, the kept settings as the root's five attributes. A
// storage that throws gives the defaults. Built into one script string with
// core.ts and placed in the root page's <head> after the `data-shell` script.
import { KEY, applySettings, parseSettings } from './core.ts';

let raw: string | null = null;
try {
  raw = localStorage.getItem(KEY);
} catch {}
applySettings(parseSettings(raw));
