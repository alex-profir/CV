// The names rule for the visitor's files (files research R8,
// files data-model.md Names): what a name may be, the names new entries get, the
// order of a folder, and the name a new site version moves an entry to. One
// rule for every app that names files, with the Terminal's own folding
// (TERM-045). No React and no shell here: the store, Files, the picker and
// the Playground all import it.
import { folded } from '../apps/terminal/engine/files.ts';

export type NameRefusal = 'empty' | 'dots' | 'slash' | 'long' | 'taken';

// The longest name, in UTF-16 code units, as the Terminal's `ls` counts them.
export const MAX_NAME = 255;

// Whether `name` is taken in a folder holding these names: a visitor's name
// matched exactly, as on Linux, a site name folded (TERM-045).
export function isTaken(name: string, visitorNames: readonly string[], siteNames: readonly string[]): boolean {
  if (visitorNames.includes(name)) return true;
  const key = folded(name);
  return siteNames.some((site) => folded(site) === key);
}

// Why `name` can't be used in a folder holding these names, or null when it
// can, the refusals checked in their order (FILES-033).
export function refuse(name: string, visitorNames: readonly string[], siteNames: readonly string[]): NameRefusal | null {
  if (name === '') return 'empty';
  if (name === '.' || name === '..') return 'dots';
  if (name.includes('/') || name.includes('\0')) return 'slash';
  if (name.length > MAX_NAME) return 'long';
  if (isTaken(name, visitorNames, siteNames)) return 'taken';
  return null;
}

// `base` itself when free, else `base-2`, `base-3` and so on, the first free.
function firstFree(make: (n: number) => string, taken: (name: string) => boolean): string {
  for (let n = 1; ; n += 1) {
    const name = make(n);
    if (!taken(name)) return name;
  }
}

// The name New File or New Folder gives (FILES-030).
export function newName(kind: 'file' | 'folder', taken: (name: string) => boolean): string {
  const base = kind === 'file' ? 'untitled' : 'untitled folder';
  return firstFree((n) => (n === 1 ? base : `${base}-${n}`), taken);
}

// The name a kept entry moves to when the site takes its name (FILES-027): `-2`,
// `-3` before the extension, which starts at the last `.` that isn't the
// name's first character.
export function suffixed(name: string, taken: (name: string) => boolean): string {
  const dot = name.lastIndexOf('.');
  const [stem, extension] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
  return firstFree((n) => `${stem}-${n + 1}${extension}`, taken);
}

export const byCodeUnits = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

// A folder's entries as the Terminal's `ls` lists them (FILES-002): the site's in
// the tree's order, then the visitor's in code unit order.
export function order<S, V extends { name: string }>(siteEntries: readonly S[], visitorEntries: readonly V[]): (S | V)[] {
  return [...siteEntries, ...[...visitorEntries].sort((a, b) => byCodeUnits(a.name, b.name))];
}
