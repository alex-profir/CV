// The Terminal on the page's files (010-files-app research R6): the store's
// home as the shell worker takes it, and what a worker's answer changed under
// home, compared with what it had before the request (its base), as one change
// for the store. Pure, so the session and its tests share it.
import { folded } from './engine/files.ts';
import { HOME, nameOf, parentOf } from '../../files/kinds.ts';
import type { Change, Moved, SharedFiles, SiteNames, VisitorEntry } from '../../files/store.ts';
import type { VisitorFiles } from './shell/protocol.ts';

const TMP = '/tmp';
const underHome = (path: string) => path.startsWith(`${HOME}/`);
const underTmp = (path: string) => path.startsWith(`${TMP}/`);

export const NO_HOME: VisitorFiles = { folders: [], files: {}, bytes: 0, times: {} };

// The store's entries as the worker takes them, parents first.
export function homeFiles(shared: SharedFiles): VisitorFiles {
  const folders: string[] = [];
  const files: Record<string, string> = {};
  const binary: string[] = [];
  const times: Record<string, number> = {};
  for (const entry of [...shared.entries.values()].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))) {
    times[entry.path] = entry.time;
    if (entry.kind === 'folder') folders.push(entry.path);
    else {
      files[entry.path] = entry.text ?? '';
      if (entry.binary === true) binary.push(entry.path);
    }
  }
  return { folders, files, bytes: shared.bytes, times, ...(binary.length === 0 ? {} : { binary }) };
}

// The part of a worker's files under one folder.
function part(files: VisitorFiles, inside: (path: string) => boolean): VisitorFiles {
  const folders = files.folders.filter(inside);
  const kept = Object.entries(files.files).filter(([path]) => inside(path));
  const binary = (files.binary ?? []).filter(inside);
  const times = Object.fromEntries(Object.entries(files.times ?? {}).filter(([path]) => inside(path)));
  let bytes = 0;
  for (const [path, text] of kept) bytes += binary.includes(path) ? text.length : new TextEncoder().encode(text).length;
  return { folders, files: Object.fromEntries(kept), bytes, times, ...(binary.length === 0 ? {} : { binary }) };
}

export const homeOf = (files: VisitorFiles) => part(files, underHome);
export const tmpOf = (files: VisitorFiles) => part(files, underTmp);

// `home`'s entries beside `tmp`'s, as a restarted worker takes them.
export function joined(home: VisitorFiles, tmp: VisitorFiles): VisitorFiles {
  const binary = [...(home.binary ?? []), ...(tmp.binary ?? [])];
  return {
    folders: [...home.folders, ...tmp.folders],
    files: { ...home.files, ...tmp.files },
    bytes: home.bytes + tmp.bytes,
    times: { ...home.times, ...tmp.times },
    ...(binary.length === 0 ? {} : { binary }),
  };
}

type Item = { kind: 'file' | 'folder'; text?: string; binary?: true };

function items(files: VisitorFiles): Map<string, Item> {
  const all = new Map<string, Item>();
  for (const folder of files.folders) all.set(folder, { kind: 'folder' });
  for (const [path, text] of Object.entries(files.files)) all.set(path, files.binary?.includes(path) === true ? { kind: 'file', text, binary: true } : { kind: 'file', text });
  return all;
}

const same = (a: Item | undefined, b: Item | undefined) => a !== undefined && b !== undefined && a.kind === b.kind && a.text === b.text && a.binary === b.binary;

// What a folder holds, by path inside it, as one comparable string.
function contents(all: ReadonlyMap<string, Item>, folder: string): string {
  const inside = [...all].filter(([path]) => path.startsWith(`${folder}/`)).map(([path, item]) => [path.slice(folder.length), item.kind, item.text ?? '', item.binary === true] as const);
  return JSON.stringify(inside.sort((a, b) => (a[0] < b[0] ? -1 : 1)));
}

// What changed under home between the worker's base and its answer: entries
// whose kind or text differ, with the answer's times; a removed entry paired
// with a new one of the same kind and text (a folder by all it holds) is a move.
export function changeBetween(base: VisitorFiles, answer: VisitorFiles, now: () => number = Date.now): Omit<Change, 'source'> {
  const before = items(homeOf(base));
  const after = items(homeOf(answer));
  const times = answer.times ?? {};
  const set: VisitorEntry[] = [];
  const removed: string[] = [];
  for (const [path, item] of after) {
    if (same(before.get(path), item)) continue;
    set.push({ path, ...item, time: times[path] ?? now() });
  }
  for (const path of before.keys()) if (!after.has(path)) removed.push(path);
  const moved: Moved[] = [];
  const added = new Set(set.filter((entry) => !before.has(entry.path)).map((entry) => entry.path));
  const taken = new Set<string>();
  const inMoved = (path: string) => moved.some((move) => path.startsWith(`${move.from}/`) || path.startsWith(`${move.to}/`));
  // Folders first, shallowest first, so what a moved folder holds moves with it.
  const order = (paths: Iterable<string>) => [...paths].sort((a, b) => (before.get(a)?.kind === 'folder' ? 0 : 1) - (before.get(b)?.kind === 'folder' ? 0 : 1) || a.split('/').length - b.split('/').length || (a < b ? -1 : 1));
  for (const from of order(removed)) {
    if (inMoved(from)) continue;
    const item = before.get(from)!;
    const to = [...added].sort().find((path) => !taken.has(path) && !inMoved(path) && same(item, after.get(path)) && (item.kind === 'file' || contents(before, from) === contents(after, path)));
    if (to === undefined) continue;
    taken.add(to);
    moved.push({ from, to });
    if (item.kind === 'folder') for (const path of before.keys()) if (path.startsWith(`${from}/`)) moved.push({ from: path, to: to + path.slice(from.length) });
  }
  return { set, removed, moved };
}

export const isEmptyChange = (change: Omit<Change, 'source'>) => change.set.length === 0 && change.removed.length === 0;

// The site's names under home from the worker's protected paths, as Files'
// own: a part matches without regard to capitals (FR-045).
export function siteNamesFrom(paths: readonly string[]): SiteNames {
  const byFolder = new Map<string, string[]>();
  const all = new Set<string>();
  const key = (path: string) => path.split('/').map(folded).join('/');
  for (const path of paths) {
    all.add(key(path));
    const folder = key(parentOf(path));
    byFolder.set(folder, [...(byFolder.get(folder) ?? []), nameOf(path)]);
  }
  return { names: (folder) => byFolder.get(key(folder)) ?? [], isSite: (path) => path !== HOME && all.has(key(path)) };
}
