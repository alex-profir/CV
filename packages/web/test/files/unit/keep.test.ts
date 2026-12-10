// Keeping the visitor's files (010-files-app research R4, data-model.md Kept
// entry and the `keeping` transitions), with a fake Storage: nothing read
// before the first `get()`, one key per entry, writes whole or put back,
// storage that can't keep, kept keys that can't be read, and FR-027's moves.
import { describe, expect, test } from 'vitest';
import { createKeeper } from '../../../src/files/keep.ts';
import { createFilesStore } from '../../../src/files/store.ts';
import type { FilesStore, SiteNames } from '../../../src/files/store.ts';

const HOME = '/home/guest';
const T = 1_765_281_600_000;

// A Storage in memory that records every call, and can be made to throw.
class FakeStorage implements Storage {
  readonly items = new Map<string, string>();
  readonly calls: string[] = [];
  failSetAfter = Number.POSITIVE_INFINITY;
  failGet = false;
  private sets = 0;

  // The next `count` sets succeed, and every one after throws.
  failAfter(count: number) {
    this.failSetAfter = this.sets + count;
  }

  get length() {
    this.calls.push('length');
    if (this.failGet) throw new DOMException('denied', 'SecurityError');
    return this.items.size;
  }
  key(index: number) {
    this.calls.push(`key ${index}`);
    return [...this.items.keys()][index] ?? null;
  }
  getItem(key: string) {
    this.calls.push(`get ${key}`);
    if (this.failGet) throw new DOMException('denied', 'SecurityError');
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.sets += 1;
    if (this.sets > this.failSetAfter) throw new DOMException('full', 'QuotaExceededError');
    this.calls.push(`set ${key}`);
    this.items.set(key, value);
  }
  removeItem(key: string) {
    this.calls.push(`remove ${key}`);
    this.items.delete(key);
  }
  clear() {
    this.items.clear();
  }
  [name: string]: unknown;
}

const SITE: SiteNames = { names: (folder) => (folder === HOME ? ['cv.json', 'work', 'specs'] : []), isSite: (path) => ['/home/guest/cv.json', '/home/guest/work', '/home/guest/specs'].includes(path) };

function storeOver(storage: FakeStorage, now = () => T): FilesStore {
  const store = createFilesStore({ keeper: createKeeper(() => storage), now });
  store.configure({ site: SITE });
  return store;
}

const kept = (storage: FakeStorage) => Object.fromEntries([...storage.items].filter(([key]) => key.startsWith('cv-files:')).map(([key, value]) => [key, JSON.parse(value) as unknown]));
const writes = (storage: FakeStorage) => storage.calls.filter((call) => call.startsWith('set ') || call.startsWith('remove '));

describe('010-files-app-FR-020: the visitor’s files are kept one key per entry, and read back', () => {
  test('nothing is read before the first get()', () => {
    const storage = new FakeStorage();
    storage.items.set(`cv-files:${HOME}/a`, JSON.stringify({ format: 1, kind: 'file', time: T, text: 'a' }));
    const store = storeOver(storage);
    expect(storage.calls).toEqual([]);
    expect(store.get().entries.size).toBe(1);
    expect(storage.calls.length).toBeGreaterThan(0);
  });

  test('each change writes only its entries’ keys; a folder’s rename and delete rewrite or remove each key under it', () => {
    const storage = new FakeStorage();
    const store = storeOver(storage);
    store.makeFolder(HOME, 'notes');
    store.makeFile(`${HOME}/notes`, 'todo.txt', 'Buy bread\n');
    store.makeFile(HOME, 'b.bin', 'x');
    expect(kept(storage)).toEqual({
      [`cv-files:${HOME}/notes`]: { format: 1, kind: 'folder', time: T },
      [`cv-files:${HOME}/notes/todo.txt`]: { format: 1, kind: 'file', time: T, text: 'Buy bread\n' },
      [`cv-files:${HOME}/b.bin`]: { format: 1, kind: 'file', time: T, text: 'x' },
    });

    storage.calls.length = 0;
    store.write(`${HOME}/b.bin`, 'y');
    expect(writes(storage)).toEqual([`set cv-files:${HOME}/b.bin`]);

    storage.calls.length = 0;
    store.rename(`${HOME}/notes`, 'old');
    expect(writes(storage).sort()).toEqual([`remove cv-files:${HOME}/notes`, `remove cv-files:${HOME}/notes/todo.txt`, `set cv-files:${HOME}/old`, `set cv-files:${HOME}/old/todo.txt`].sort());

    storage.calls.length = 0;
    store.remove(`${HOME}/old`);
    expect(writes(storage).sort()).toEqual([`remove cv-files:${HOME}/old`, `remove cv-files:${HOME}/old/todo.txt`]);
    expect(Object.keys(kept(storage))).toEqual([`cv-files:${HOME}/b.bin`]);
  });

  test('a new store over the same storage reads every entry back equal, binary files included', () => {
    const storage = new FakeStorage();
    const first = storeOver(storage);
    first.makeFolder(HOME, 'notes');
    first.makeFile(`${HOME}/notes`, 'todo.txt', 'é\n');
    first.apply({ set: [{ path: `${HOME}/raw`, kind: 'file', text: 'ÿ\u0000', binary: true, time: T }], removed: [], moved: [] }, 'terminal');
    const second = storeOver(storage);
    expect([...second.get().entries.values()]).toEqual([...first.get().entries.values()]);
    expect(second.get().keeping).toBe('kept');
    expect(second.get().bytes).toBe(first.get().bytes);
  });
});

describe('010-files-app-FR-022: storage that can’t keep leaves the files in memory for the visit', () => {
  test('a setItem that throws mid-change puts back what it wrote, goes to memory, keeps the change and writes nothing more', () => {
    const storage = new FakeStorage();
    const store = storeOver(storage);
    store.makeFolder(HOME, 'notes');
    store.makeFile(`${HOME}/notes`, 'todo.txt', 'one');
    const before = kept(storage);
    storage.failAfter(1);
    const outcome = store.rename(`${HOME}/notes`, 'old');
    expect(outcome.ok).toBe(true);
    expect(kept(storage)).toEqual(before);
    expect(store.get().keeping).toBe('memory');
    expect([...store.get().entries.keys()].sort()).toEqual([`${HOME}/old`, `${HOME}/old/todo.txt`]);

    storage.failSetAfter = Number.POSITIVE_INFINITY;
    storage.calls.length = 0;
    store.makeFile(HOME, 'later', 'x');
    expect(writes(storage)).toEqual([]);
    expect(store.entry(`${HOME}/later`)?.text).toBe('x');
  });

  test('a getItem that throws gives memory and an empty store', () => {
    const storage = new FakeStorage();
    storage.items.set(`cv-files:${HOME}/a`, JSON.stringify({ format: 1, kind: 'file', time: T, text: 'a' }));
    storage.failGet = true;
    const store = storeOver(storage);
    expect(store.get().keeping).toBe('memory');
    expect(store.get().entries.size).toBe(0);
  });
});

describe('010-files-app-FR-028: kept files that can’t be read leave only the site’s files, until Reset my files', () => {
  test.each([
    ['a value that doesn’t parse', `cv-files:${HOME}/a`, '{not json'],
    ['format 2', `cv-files:${HOME}/a`, JSON.stringify({ format: 2, kind: 'file', time: T, text: 'a' })],
    ['a key outside home', 'cv-files:/etc/passwd', JSON.stringify({ format: 1, kind: 'file', time: T, text: 'a' })],
    ['home itself', `cv-files:${HOME}`, JSON.stringify({ format: 1, kind: 'folder', time: T })],
  ])('%s gives unreadable, an empty store and no writes; reset removes every key and keeps again', (_, key, value) => {
    const storage = new FakeStorage();
    storage.items.set(`cv-files:${HOME}/good`, JSON.stringify({ format: 1, kind: 'file', time: T, text: 'g' }));
    storage.items.set(key, value);
    storage.items.set('cv-playground', '{"format":1}');
    const store = storeOver(storage);
    expect(store.get().keeping).toBe('unreadable');
    expect(store.get().entries.size).toBe(0);

    storage.calls.length = 0;
    store.makeFile(HOME, 'new', 'n');
    expect(writes(storage)).toEqual([]);

    store.reset();
    expect([...storage.items.keys()]).toEqual(['cv-playground']);
    expect(store.get().keeping).toBe('kept');
    store.makeFile(HOME, 'after', 'a');
    expect(Object.keys(kept(storage))).toEqual([`cv-files:${HOME}/after`]);
  });
});

describe('010-files-app-FR-026: Reset my files removes every kept entry', () => {
  test('every cv-files: key goes, and nothing else', () => {
    const storage = new FakeStorage();
    const store = storeOver(storage);
    store.makeFolder(HOME, 'notes');
    store.makeFile(`${HOME}/notes`, 'a', 'a');
    storage.items.set('cv-playground', '{"format":1}');
    store.reset();
    expect([...storage.items.keys()]).toEqual(['cv-playground']);
    expect(storeOver(storage).get().entries.size).toBe(0);
  });
});

describe('010-files-app-FR-027: a kept entry whose name the site now holds moves, and says so once', () => {
  test('a kept ~/Work folder and its file move to ~/Work-2; the move is kept until seenRenamed()', () => {
    const storage = new FakeStorage();
    storage.items.set(`cv-files:${HOME}/Work`, JSON.stringify({ format: 1, kind: 'folder', time: T }));
    storage.items.set(`cv-files:${HOME}/Work/a.txt`, JSON.stringify({ format: 1, kind: 'file', time: T, text: 'a' }));
    const store = storeOver(storage);
    expect([...store.get().entries.keys()].sort()).toEqual([`${HOME}/Work-2`, `${HOME}/Work-2/a.txt`]);
    expect(store.entry(`${HOME}/Work-2/a.txt`)?.text).toBe('a');
    expect(Object.keys(kept(storage)).sort()).toEqual([`cv-files:${HOME}/Work-2`, `cv-files:${HOME}/Work-2/a.txt`]);
    const move = [{ from: `${HOME}/Work`, to: `${HOME}/Work-2` }];
    expect(store.get().renamed).toEqual(move);
    expect(JSON.parse(storage.items.get('cv-files-renamed')!)).toEqual(move);

    // Read again before Files showed it: still to be said, and not moved twice.
    const again = storeOver(storage);
    expect(again.get().renamed).toEqual(move);
    again.seenRenamed();
    expect(again.get().renamed).toEqual([]);
    expect(storage.items.has('cv-files-renamed')).toBe(false);
    expect(storeOver(storage).get().renamed).toEqual([]);
  });
});
