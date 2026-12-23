// Keeping the visitor's files in the browser (files research R4,
// files data-model.md Kept entry and the `keeping` transitions): one
// `localStorage` key per entry, `cv-files:<path>`, written as each change
// lands, whole or put back. Storage that throws leaves the files in memory
// for the visit (FILES-022); kept keys that can't be read leave an empty store
// until Reset my files (FILES-028); a kept entry whose name the site now holds
// moves to a free name, and the move is kept until Files has said so (FILES-027).
import { HOME, nameOf } from './kinds.ts';
import { isTaken, suffixed } from './names.ts';
import type { Change, Keeper, Keeping, Listener, Moved, SiteNames, VisitorEntry } from './store.ts';

const PREFIX = 'cv-files:';
const RENAMED = 'cv-files-renamed';
const FORMAT = 1;

type Kept = { format: number; kind: 'file' | 'folder'; time: number; text?: string; binary?: true };

const keyOf = (path: string) => `${PREFIX}${path}`;

function valueOf(entry: VisitorEntry): string {
  const kept: Kept = { format: FORMAT, kind: entry.kind, time: entry.time };
  if (entry.kind === 'file') kept.text = entry.text ?? '';
  if (entry.binary === true) kept.binary = true;
  return JSON.stringify(kept);
}

// An entry from a key and its value, or null when either can't be read.
function entryOf(key: string, value: string): VisitorEntry | null {
  const path = key.slice(PREFIX.length);
  if (!path.startsWith(`${HOME}/`) || path.endsWith('/')) return null;
  let kept: unknown;
  try {
    kept = JSON.parse(value);
  } catch {
    return null;
  }
  if (typeof kept !== 'object' || kept === null) return null;
  const { format, kind, time, text, binary } = kept as Partial<Kept>;
  if (format !== FORMAT || (kind !== 'file' && kind !== 'folder') || typeof time !== 'number') return null;
  if (kind === 'file' && typeof text !== 'string') return null;
  return { path, kind, time, ...(kind === 'file' ? { text } : {}), ...(binary === true ? { binary: true as const } : {}) };
}

function readRenamed(storage: Storage): Moved[] {
  try {
    const value = JSON.parse(storage.getItem(RENAMED) ?? '[]') as unknown;
    return Array.isArray(value) ? value.filter((move): move is Moved => typeof move?.from === 'string' && typeof move?.to === 'string') : [];
  } catch {
    return [];
  }
}

// FILES-027: each home entry whose name the site now holds, with everything in
// it, moved to the first free `-2`, `-3` before its extension.
function movesFor(entries: readonly VisitorEntry[], site: SiteNames): Moved[] {
  const siteNames = site.names(HOME);
  const home = entries.filter((entry) => entry.path.lastIndexOf('/') === HOME.length);
  const names = new Set(home.map((entry) => nameOf(entry.path)));
  const moves: Moved[] = [];
  for (const entry of home) {
    const name = nameOf(entry.path);
    if (!isTaken(name, [], siteNames)) continue;
    const free = suffixed(name, (candidate) => names.has(candidate) || isTaken(candidate, [], siteNames));
    names.add(free);
    moves.push({ from: entry.path, to: `${HOME}/${free}` });
  }
  return moves;
}

const movedPath = (path: string, moves: readonly Moved[]) => {
  const move = moves.find((candidate) => path === candidate.from || path.startsWith(`${candidate.from}/`));
  return move === undefined ? path : move.to + path.slice(move.from.length);
};

export function createKeeper(storageOf: () => Storage | null): Keeper {
  let storage: Storage | null = null;

  // Writes a change's keys, new values first and removals only once they
  // are all in, so a throw (storage full or off) can be undone by removing
  // or putting back what this change wrote; then says storage can't keep.
  function write(set: readonly VisitorEntry[], removed: readonly string[], before: ReadonlyMap<string, VisitorEntry>): Keeping {
    if (storage === null) return 'memory';
    const written: string[] = [];
    try {
      for (const entry of set) {
        storage.setItem(keyOf(entry.path), valueOf(entry));
        written.push(entry.path);
      }
      const setPaths = new Set(set.map((entry) => entry.path));
      for (const path of removed) if (!setPaths.has(path)) storage.removeItem(keyOf(path));
      return 'kept';
    } catch {
      for (const path of written) {
        try {
          const old = before.get(path);
          if (old === undefined) storage.removeItem(keyOf(path));
          else storage.setItem(keyOf(path), valueOf(old));
        } catch {
          // What can't be put back is read as it is next visit.
        }
      }
      return 'memory';
    }
  }

  return {
    load(site) {
      try {
        storage = storageOf();
        if (storage === null) return { entries: [], keeping: 'memory', renamed: [] };
        const keys: string[] = [];
        for (let index = 0; index < storage.length; index += 1) {
          const key = storage.key(index);
          if (key?.startsWith(PREFIX) === true) keys.push(key);
        }
        const entries: VisitorEntry[] = [];
        for (const key of keys) {
          const entry = entryOf(key, storage.getItem(key) ?? '');
          if (entry === null) return { entries: [], keeping: 'unreadable', renamed: [] };
          entries.push(entry);
        }
        const renamed = readRenamed(storage);
        const moves = movesFor(entries, site);
        if (moves.length === 0) return { entries, keeping: 'kept', renamed };
        const before = new Map(entries.map((entry) => [entry.path, entry]));
        const moved = entries.map((entry) => ({ ...entry, path: movedPath(entry.path, moves) }));
        const changed = moved.filter((entry, index) => entry.path !== entries[index]!.path);
        let keeping = write(
          changed,
          entries.filter((entry) => movedPath(entry.path, moves) !== entry.path).map((entry) => entry.path),
          before,
        );
        const all = [...renamed, ...moves];
        if (keeping === 'kept') {
          try {
            storage.setItem(RENAMED, JSON.stringify(all));
          } catch {
            keeping = 'memory';
          }
        }
        return { entries: moved, keeping, renamed: all };
      } catch {
        return { entries: [], keeping: 'memory', renamed: [] };
      }
    },
    save(change: Change, before) {
      return write(change.set, change.removed, before);
    },
    clear() {
      if (storage === null) return 'memory';
      try {
        const keys: string[] = [];
        for (let index = 0; index < storage.length; index += 1) {
          const key = storage.key(index);
          if (key !== null && (key.startsWith(PREFIX) || key === RENAMED)) keys.push(key);
        }
        for (const key of keys) storage.removeItem(key);
        return 'kept';
      } catch {
        return 'memory';
      }
    },
    seenRenamed() {
      try {
        storage?.removeItem(RENAMED);
      } catch {
        // Said again next visit.
      }
    },
  };
}

// Other tabs (files research R5): each `storage` event for a `cv-files:` key lands
// as its value says, a removed key removes its entry, and a cleared storage
// empties the store. Other keys, and values that can't be read, are left.
export function tabsListener(target: Pick<Window, 'addEventListener'>, storageOf: () => Storage | null): Listener {
  return (apply, clear) => {
    target.addEventListener('storage', (event: StorageEvent) => {
      const area = storageOf();
      if (area !== null && event.storageArea !== null && event.storageArea !== area) return;
      if (event.key === null) return clear();
      if (!event.key.startsWith(PREFIX)) return;
      if (event.newValue === null) return apply({ set: [], removed: [event.key.slice(PREFIX.length)], moved: [] });
      const entry = entryOf(event.key, event.newValue);
      if (entry !== null) apply({ set: [entry], removed: [], moved: [] });
    });
  };
}

// The page's storage, or null where reading it throws (a sandbox, storage off).
export function pageStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
