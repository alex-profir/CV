// The Playground's windows (010-files-app FR-050, FR-051): the plain
// Playground's, `playground`, and one per open file, `playground:` and its
// place, `~/fizzbuzz.ts`, encoded so the id is safe in the DOM's ids and
// selectors. Nothing here loads the Playground: the Terminal reads it.
import { idOf } from '@cv/os-core';
import type { WindowId } from '@cv/os-core';
import { HOME, nameOf } from '../../files/kinds.ts';
import { osState } from '../../os/os-state.ts';
import { fill, siteText } from '../../site-text.ts';

export const fileWindow = (path: string): WindowId => `playground:${encodeURIComponent(`~${path.slice(HOME.length)}`)}`;

// The file a file's window holds.
export const pathOf = (window: WindowId): string => HOME + decodeURIComponent(window.slice(12));

// D27's text when 5 Playground windows are open and none is `path`'s.
export function tooMany(path: string): string | undefined {
  const windows = osState()?.windows ?? [];
  const id = fileWindow(path);
  if (!windows.some((window) => idOf(window) === id) && windows.filter((window) => window.view === 'playground').length > 4) return fill(siteText.playground.tooMany, { name: nameOf(path) });
}
