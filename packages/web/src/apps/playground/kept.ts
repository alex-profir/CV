// Kept code (playground data-model.md Kept code, playground research R15): the visitor's code and
// changed options in `localStorage['cv-playground']`, so they come back on
// the next visit (PLAY-019, PLAY-026).
import { changedOptions, readOptions, settle } from './compiler-options.ts';
import type { ChangedOptions } from './compiler-options.ts';

export const KEPT_KEY = 'cv-playground';

export const KEEP_DELAY_MS = 300;

// Each file's unsaved text by its path (FILES-053).
export type Drafts = Record<string, string>;

// `code`, the plain Playground's code, is absent where a format 1 record held
// a file's text: the plain Playground then starts from the starting code.
export type KeptRead = { kind: 'none' } | { kind: 'code'; code?: string; options: ChangedOptions; unknown: string[]; drafts: Drafts } | { kind: 'no-storage' };

// A visitor's file's text, or undefined where there is no such file.
export type FileText = (path: string) => string | undefined;

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

// The page's store, or null where reading it throws (storage off, a sandbox).
export function pageStorage(): StorageLike | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

// The drafts still worth keeping: each of a file that exists, with text
// other than the file's (FILES-053).
export function liveDrafts(drafts: Drafts, fileText: FileText): Drafts {
  return Object.fromEntries(
    Object.entries(drafts).filter(([path, text]) => {
      const saved = fileText(path);
      return typeof text === 'string' && saved !== undefined && saved !== text;
    }),
  );
}

// What is kept (files contracts/playground.md Kept code). Format 2 holds the plain
// code and the drafts; format 1 is read once, its open file's changed code
// becoming that file's draft. A file gone since then leaves its code to the
// plain Playground, so nothing is lost. Any other format, or JSON that doesn't
// parse, is ignored as if nothing were kept, and the key is left as it is.
export function readKept(fileText: FileText, storage: StorageLike | null = pageStorage()): KeptRead {
  if (storage === null) return { kind: 'no-storage' };
  let text: string | null;
  try {
    text = storage.getItem(KEPT_KEY);
  } catch {
    return { kind: 'no-storage' };
  }
  if (text === null) return { kind: 'none' };
  try {
    const value = JSON.parse(text) as unknown;
    if (value === null || typeof value !== 'object') return { kind: 'none' };
    const kept = value as { format?: unknown; code?: unknown; options?: unknown; file?: unknown; drafts?: unknown };
    if ((kept.format !== 1 && kept.format !== 2) || typeof kept.code !== 'string') return { kind: 'none' };
    const { options, unknown } = readOptions(kept.options ?? {});
    const read = { kind: 'code', options, unknown } as const;
    if (kept.format === 2) return { ...read, code: kept.code, drafts: liveDrafts(kept.drafts !== null && typeof kept.drafts === 'object' ? (kept.drafts as Drafts) : {}, fileText) };
    if (typeof kept.file !== 'string' || fileText(kept.file) === undefined) return { ...read, code: kept.code, drafts: {} };
    return { ...read, drafts: liveDrafts({ [kept.file]: kept.code }, fileText) };
  } catch {
    return { kind: 'none' };
  }
}

// Whether there is anything to keep: never the starting example unchanged
// with the default options and no draft, so a visitor who never edits stores
// nothing.
export function worthKeeping(code: string, options: ChangedOptions, starting: string, drafts: Drafts = {}): boolean {
  return code !== starting || Object.keys(changedOptions(settle(options))).length > 0 || Object.keys(drafts).length > 0;
}

export function writeKept(code: string, options: ChangedOptions, drafts: Drafts = {}, storage: StorageLike | null = pageStorage()): 'kept' | 'no-storage' {
  if (storage === null) return 'no-storage';
  try {
    storage.setItem(KEPT_KEY, JSON.stringify({ format: 2, code, options: changedOptions(settle(options)), drafts }));
    return 'kept';
  } catch {
    return 'no-storage';
  }
}

// Reset (PLAY-080): the code is no longer kept.
export function removeKept(storage: StorageLike | null = pageStorage()): void {
  try {
    storage?.removeItem(KEPT_KEY);
  } catch {
    // Nothing kept to remove.
  }
}

// Writes 300 ms after the last change, and at once when asked (the window's
// close, `pagehide`).
// The default timers call the page's own functions as functions: called as
// methods of another object, browsers throw.
export function createKeeper(write: () => void, timers: { set: (run: () => void, ms: number) => unknown; clear: (timer: unknown) => void } = { set: (run, ms) => setTimeout(run, ms), clear: (timer) => clearTimeout(timer as number) }) {
  let timer: unknown = null;
  return {
    changed() {
      if (timer !== null) timers.clear(timer);
      timer = timers.set(() => {
        timer = null;
        write();
      }, KEEP_DELAY_MS);
    },
    flush() {
      if (timer === null) return;
      timers.clear(timer);
      timer = null;
      write();
    },
    cancel() {
      if (timer !== null) timers.clear(timer);
      timer = null;
    },
  };
}
