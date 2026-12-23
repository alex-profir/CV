// The page's one store of the visitor's files (files research R3,
// files contracts/files-store.md, files data-model.md Shared files and Change): every
// file and folder the visitor made under home, in memory, outside React, read
// with `useSyncExternalStore`. Files, the Playground and the Terminal's
// session use it directly; the shell worker and programs are its clients.
// Nothing is read before the first reader asks (FILES-006). The site's own files
// aren't in it: callers say which names the site holds (`configure`).
import { refuse } from './names.ts';
import type { NameRefusal } from './names.ts';
import { HOME, nameOf, parentOf } from './kinds.ts';

// The visitor's files, in every app, hold at most this many bytes (FILES-023,
// TERM-073).
export const SPACE = 1_048_576;

export type VisitorEntry = {
  readonly path: string;
  readonly kind: 'file' | 'folder';
  readonly text?: string;
  readonly binary?: true;
  readonly time: number;
};

export type Keeping = 'kept' | 'memory' | 'unreadable';

export type Moved = { readonly from: string; readonly to: string };

export type ChangeSource = 'files' | 'playground' | 'terminal' | 'program' | 'tab' | 'reset' | 'site';

export type Change = {
  readonly source: ChangeSource;
  readonly set: readonly VisitorEntry[];
  readonly removed: readonly string[];
  readonly moved: readonly Moved[];
};

export type SharedFiles = {
  readonly entries: ReadonlyMap<string, VisitorEntry>;
  readonly bytes: number;
  readonly version: number;
  readonly keeping: Keeping;
  readonly renamed: readonly Moved[];
  readonly last: Change | null;
};

export type Refusal = NameRefusal | 'protected' | 'missing' | 'full';
export type Outcome = { ok: true; change: Change } | { ok: false; refusal: Refusal };

// What the store knows of the site's own files: the names in a folder, and
// whether a path is one of them (home itself isn't).
export type SiteNames = {
  names(folder: string): readonly string[];
  isSite(path: string): boolean;
};

// Where the store keeps its files (files research R4), plugged in by keep.ts; with
// none, it keeps them in memory only.
export type Keeper = {
  load(site: SiteNames): { entries: VisitorEntry[]; keeping: Keeping; renamed: Moved[] };
  save(change: Change, before: ReadonlyMap<string, VisitorEntry>): Keeping;
  clear(): Keeping;
  seenRenamed(): void;
};

// Changes from another tab (files research R5), plugged in the same way.
export type Listener = (apply: (change: Omit<Change, 'source'>) => void, clear: () => void) => void;

export type FilesStore = {
  get(): SharedFiles;
  subscribe(listener: () => void): () => void;
  list(folder: string): readonly VisitorEntry[];
  entry(path: string): VisitorEntry | null;
  makeFolder(parent: string, name: string, source?: 'files' | 'playground'): Outcome;
  makeFile(parent: string, name: string, text?: string, source?: 'files' | 'playground'): Outcome;
  write(path: string, text: string, source?: 'files' | 'playground'): Outcome;
  rename(path: string, name: string, source?: 'files' | 'playground'): Outcome;
  remove(path: string, source?: 'files' | 'playground'): Outcome;
  reset(): Change;
  apply(change: Omit<Change, 'source'>, source: 'terminal' | 'program'): void;
  seenRenamed(): void;
  configure(options: { site?: SiteNames; tmpBytes?: () => number }): void;
};

// A string's length in UTF-8, without encoding it.
export function utf8Length(text: string): number {
  let bytes = 0;
  for (let at = 0; at < text.length; at += 1) {
    const code = text.charCodeAt(at);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff && at + 1 < text.length) {
      bytes += 4;
      at += 1;
    } else bytes += 3;
  }
  return bytes;
}

// An entry's bytes: a binary file holds one character per byte.
export const entryBytes = (entry: VisitorEntry): number => (entry.kind === 'folder' ? 0 : entry.binary === true ? (entry.text ?? '').length : utf8Length(entry.text ?? ''));

const under = (path: string, folder: string) => path.startsWith(`${folder}/`);
const NO_SITE: SiteNames = { names: () => [], isSite: () => false };

export function createFilesStore(options: { keeper?: Keeper; tabs?: Listener; now?: () => number } = {}): FilesStore {
  const now = options.now ?? Date.now;
  let site = NO_SITE;
  let tmpBytes = () => 0;
  let state: SharedFiles | null = null;
  const listeners = new Set<() => void>();

  const read = (): SharedFiles => {
    if (state !== null) return state;
    const loaded = options.keeper?.load(site) ?? { entries: [], keeping: 'kept' as const, renamed: [] };
    const entries = new Map(loaded.entries.map((entry) => [entry.path, entry]));
    state = { entries, bytes: total(entries), version: 0, keeping: loaded.keeping, renamed: loaded.renamed, last: null };
    options.tabs?.((change) => commit({ ...change, source: 'tab' }, false), () => clearFromTab());
    return state;
  };

  const total = (entries: ReadonlyMap<string, VisitorEntry>) => {
    let bytes = 0;
    for (const entry of entries.values()) bytes += entryBytes(entry);
    return bytes;
  };

  const tell = () => {
    for (const listener of [...listeners]) listener();
  };

  // Applies a change whole, keeps it unless it came from storage, and tells
  // every subscriber once.
  function commit(change: Change, keep = true): Change {
    const before = read();
    const entries = new Map(before.entries);
    for (const path of change.removed) entries.delete(path);
    for (const entry of change.set) entries.set(entry.path, entry);
    let keeping = before.keeping;
    if (keep && keeping === 'kept' && options.keeper !== undefined) keeping = options.keeper.save(change, before.entries);
    state = { ...before, entries, bytes: total(entries), version: before.version + 1, keeping, last: change };
    tell();
    return change;
  }

  function clearFromTab() {
    const before = read();
    if (before.entries.size === 0) return;
    commit({ source: 'tab', set: [], removed: [...before.entries.keys()], moved: [] }, false);
  }

  const visitorNames = (folder: string) => [...read().entries.values()].filter((entry) => parentOf(entry.path) === folder).map((entry) => nameOf(entry.path));

  // Whether new entries may go in `folder`: home or a visitor's folder.
  const openFolder = (folder: string): Refusal | null => {
    if (folder === HOME) return null;
    if (site.isSite(folder)) return 'protected';
    return read().entries.get(folder)?.kind === 'folder' ? null : 'missing';
  };

  // Two writers can each pass this at once and leave the total just over 1 MB
  // (FILES-023); then only a change that adds is refused.
  const fits = (added: number) => added <= 0 || read().bytes + tmpBytes() + added <= SPACE;

  function make(parent: string, name: string, entry: (path: string) => VisitorEntry, source: ChangeSource): Outcome {
    const closed = openFolder(parent);
    if (closed !== null) return { ok: false, refusal: closed };
    const refusal = refuse(name, visitorNames(parent), site.names(parent));
    if (refusal !== null) return { ok: false, refusal };
    const made = entry(`${parent}/${name}`);
    if (!fits(entryBytes(made))) return { ok: false, refusal: 'full' };
    return { ok: true, change: commit({ source, set: [made], removed: [], moved: [] }) };
  }

  const store: FilesStore = {
    get: read,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    list(folder) {
      return [...read().entries.values()].filter((entry) => parentOf(entry.path) === folder).sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    },
    entry(path) {
      return read().entries.get(path) ?? null;
    },
    makeFolder(parent, name, source = 'files') {
      return make(parent, name, (path) => ({ path, kind: 'folder', time: now() }), source);
    },
    makeFile(parent, name, text = '', source = 'files') {
      return make(parent, name, (path) => ({ path, kind: 'file', text, time: now() }), source);
    },
    write(path, text, source = 'files') {
      if (site.isSite(path)) return { ok: false, refusal: 'protected' };
      const old = read().entries.get(path);
      if (old === undefined) return store.makeFile(parentOf(path), nameOf(path), text, source);
      if (old.kind === 'folder') return { ok: false, refusal: 'taken' };
      const written: VisitorEntry = { path, kind: 'file', text, time: now() };
      if (!fits(entryBytes(written) - entryBytes(old))) return { ok: false, refusal: 'full' };
      return { ok: true, change: commit({ source, set: [written], removed: [], moved: [] }) };
    },
    rename(path, name, source = 'files') {
      if (site.isSite(path)) return { ok: false, refusal: 'protected' };
      const old = read().entries.get(path);
      if (old === undefined) return { ok: false, refusal: 'missing' };
      const folder = parentOf(path);
      const refusal = refuse(
        name,
        visitorNames(folder).filter((other) => other !== nameOf(path)),
        site.names(folder),
      );
      if (refusal !== null) return { ok: false, refusal };
      const to = `${folder}/${name}`;
      if (to === path) return { ok: true, change: { source, set: [], removed: [], moved: [] } };
      const moving = [...read().entries.values()].filter((entry) => entry.path === path || under(entry.path, path));
      const moved = moving.map((entry) => ({ from: entry.path, to: to + entry.path.slice(path.length) }));
      const set = moving.map((entry, index) => ({ ...entry, path: moved[index]!.to, ...(entry.path === path ? { time: now() } : {}) }));
      return { ok: true, change: commit({ source, set, removed: moving.map((entry) => entry.path), moved }) };
    },
    remove(path, source = 'files') {
      if (site.isSite(path)) return { ok: false, refusal: 'protected' };
      if (!read().entries.has(path)) return { ok: false, refusal: 'missing' };
      const removed = [...read().entries.keys()].filter((other) => other === path || under(other, path));
      return { ok: true, change: commit({ source, set: [], removed, moved: [] }) };
    },
    reset() {
      const before = read();
      const change: Change = { source: 'reset', set: [], removed: [...before.entries.keys()], moved: [] };
      const keeping = options.keeper?.clear() ?? before.keeping;
      const entries = new Map<string, VisitorEntry>();
      state = { ...before, entries, bytes: 0, version: before.version + 1, keeping: keeping === 'unreadable' ? 'kept' : keeping, last: change };
      tell();
      return change;
    },
    apply(change, source) {
      commit({ ...change, source });
    },
    seenRenamed() {
      const before = read();
      if (before.renamed.length === 0) return;
      options.keeper?.seenRenamed();
      state = { ...before, renamed: [] };
      tell();
    },
    configure(settings) {
      if (settings.site !== undefined) site = settings.site;
      if (settings.tmpBytes !== undefined) tmpBytes = settings.tmpBytes;
    },
  };
  return store;
}

// The page's one store, made on first use; nothing is read until `get()`.
let pageStore: FilesStore | null = null;
export function filesStore(make: () => FilesStore = () => createFilesStore()): FilesStore {
  pageStore ??= make();
  return pageStore;
}
