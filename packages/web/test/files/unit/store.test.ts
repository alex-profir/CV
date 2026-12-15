// The shared files in memory (contracts/files-store.md, data-model.md Shared
// files and Change), with no storage: each operation whole or not at all.
import { describe, expect, test } from 'vitest';
import { SPACE, createFilesStore } from '../../../src/files/store.ts';
import type { FilesStore, SiteNames } from '../../../src/files/store.ts';
import { tabsListener } from '../../../src/files/keep.ts';

const HOME = '/home/guest';

// The site's home names and its folders, as Files tells the store of them.
const SITE: SiteNames = {
  names: (folder) => (folder === HOME ? ['cv.json', 'about', 'work', 'specs'] : folder === `${HOME}/work` ? ['acme'] : []),
  isSite: (path) => ['cv.json', 'about', 'work', 'specs', 'work/acme'].some((name) => path === `${HOME}/${name}`),
};

function storeAt(time = 1000, tmp = 0): { store: FilesStore; told: () => number } {
  let clock = time;
  const store = createFilesStore({ now: () => clock++ });
  store.configure({ site: SITE, tmpBytes: () => tmp });
  let count = 0;
  store.subscribe(() => (count += 1));
  return { store, told: () => count };
}

describe('010-files-app-FR-031 and 010-files-app-FR-032: making, writing, renaming and removing change everything or nothing', () => {
  test('each change bumps the version, records itself and tells every subscriber once', () => {
    const { store, told } = storeAt();
    const first = store.get();
    const made = store.makeFolder(HOME, 'notes');
    expect(made).toEqual({ ok: true, change: { source: 'files', set: [{ path: `${HOME}/notes`, kind: 'folder', time: 1000 }], removed: [], moved: [] } });
    expect(told()).toBe(1);
    const second = store.get();
    expect(second).not.toBe(first);
    expect(second.version).toBe(first.version + 1);
    expect(second.last).toEqual(made.ok ? made.change : null);

    expect(store.makeFile(`${HOME}/notes`, 'todo.txt', 'Buy bread\n')).toMatchObject({ ok: true });
    expect(store.write(`${HOME}/notes/todo.txt`, 'Buy milk\n', 'playground')).toEqual({
      ok: true,
      change: { source: 'playground', set: [{ path: `${HOME}/notes/todo.txt`, kind: 'file', text: 'Buy milk\n', time: 1002 }], removed: [], moved: [] },
    });
    expect(store.entry(`${HOME}/notes/todo.txt`)?.text).toBe('Buy milk\n');
    expect(told()).toBe(3);
    expect(store.get().version).toBe(3);
  });

  test("renaming a folder moves everything under it and records each move", () => {
    const { store } = storeAt();
    store.makeFolder(HOME, 'notes');
    store.makeFolder(`${HOME}/notes`, 'deep');
    store.makeFile(`${HOME}/notes/deep`, 'a.txt', 'a');
    const renamed = store.rename(`${HOME}/notes`, 'jots');
    expect(renamed.ok && renamed.change.moved).toEqual([
      { from: `${HOME}/notes`, to: `${HOME}/jots` },
      { from: `${HOME}/notes/deep`, to: `${HOME}/jots/deep` },
      { from: `${HOME}/notes/deep/a.txt`, to: `${HOME}/jots/deep/a.txt` },
    ]);
    expect([...store.get().entries.keys()].sort()).toEqual([`${HOME}/jots`, `${HOME}/jots/deep`, `${HOME}/jots/deep/a.txt`]);
    expect(store.entry(`${HOME}/jots/deep/a.txt`)?.text).toBe('a');
  });

  test('removing a folder removes all it holds', () => {
    const { store } = storeAt();
    store.makeFolder(HOME, 'notes');
    store.makeFile(`${HOME}/notes`, 'a.txt', 'a');
    store.makeFile(HOME, 'b.txt', 'b');
    const removed = store.remove(`${HOME}/notes`);
    expect(removed.ok && [...removed.change.removed].sort()).toEqual([`${HOME}/notes`, `${HOME}/notes/a.txt`]);
    expect([...store.get().entries.keys()]).toEqual([`${HOME}/b.txt`]);
  });

  test('a list is the folder\'s own entries in the Terminal\'s order', () => {
    const { store } = storeAt();
    for (const name of ['b', 'B', '.env', 'a']) store.makeFile(HOME, name);
    store.makeFolder(HOME, 'z');
    store.makeFile(`${HOME}/z`, 'inner');
    expect(store.list(HOME).map((entry) => entry.path.slice(HOME.length + 1))).toEqual(['.env', 'B', 'a', 'b', 'z']);
  });
});

describe("010-files-app-FR-034: the site's files and folders are refused as protected", () => {
  test('inside a site folder, on a site name, and a missing parent', () => {
    const { store, told } = storeAt();
    expect(store.makeFile(`${HOME}/work`, 'x.txt')).toEqual({ ok: false, refusal: 'protected' });
    expect(store.write(`${HOME}/about`, 'x')).toEqual({ ok: false, refusal: 'protected' });
    expect(store.rename(`${HOME}/work/acme`, 'x')).toEqual({ ok: false, refusal: 'protected' });
    expect(store.remove(`${HOME}/specs`)).toEqual({ ok: false, refusal: 'protected' });
    expect(store.makeFolder(`${HOME}/nowhere`, 'x')).toEqual({ ok: false, refusal: 'missing' });
    expect(store.makeFile(HOME, 'Work')).toEqual({ ok: false, refusal: 'taken' });
    expect(told()).toBe(0);
    expect(store.get().version).toBe(0);
  });
});

describe('010-files-app-FR-023: the 1 MB counts the visitor\'s bytes and /tmp\'s, in UTF-8', () => {
  test('exactly 1 MB is allowed, a byte more is refused and changes nothing', () => {
    const { store } = storeAt(1000, 1000);
    expect(store.makeFile(HOME, 'big', 'a'.repeat(SPACE - 1000 + 1))).toEqual({ ok: false, refusal: 'full' });
    expect(store.makeFile(HOME, 'big', 'a'.repeat(SPACE - 1000))).toMatchObject({ ok: true });
    expect(store.get().bytes).toBe(SPACE - 1000);
    expect(store.makeFile(HOME, 'more', 'a')).toEqual({ ok: false, refusal: 'full' });
    expect(store.entry(`${HOME}/more`)).toBeNull();
  });

  test('é counts 2 bytes, and a rewrite counts only what it adds', () => {
    const { store } = storeAt();
    store.makeFile(HOME, 'e', 'é');
    expect(store.get().bytes).toBe(2);
    store.makeFile(HOME, 'fill', 'a'.repeat(SPACE - 2));
    expect(store.write(`${HOME}/e`, 'éé')).toEqual({ ok: false, refusal: 'full' });
    expect(store.write(`${HOME}/e`, 'a')).toMatchObject({ ok: true });
    expect(store.get().bytes).toBe(SPACE - 1);
  });

  test('past 1 MB after two writers, a write that adds is refused and one that shrinks is allowed', () => {
    const { store } = storeAt();
    store.makeFile(HOME, 'a', 'a'.repeat(SPACE - 10));
    // A second writer's change that passed its own check at the same moment.
    store.apply({ set: [{ path: `${HOME}/b`, kind: 'file', text: 'b'.repeat(20), time: 5 }], removed: [], moved: [] }, 'program');
    expect(store.get().bytes).toBe(SPACE + 10);
    expect(store.write(`${HOME}/b`, 'b'.repeat(21))).toEqual({ ok: false, refusal: 'full' });
    expect(store.entry(`${HOME}/b`)?.text).toBe('b'.repeat(20));
    expect(store.write(`${HOME}/b`, 'b'.repeat(15))).toMatchObject({ ok: true });
    expect(store.get().bytes).toBe(SPACE + 5);
  });
});

describe('010-files-app-FR-026: Reset my files removes every entry as one change', () => {
  test('one reset change, and nothing left', () => {
    const { store, told } = storeAt();
    store.makeFolder(HOME, 'notes');
    store.makeFile(`${HOME}/notes`, 'a');
    const change = store.reset();
    expect(change.source).toBe('reset');
    expect([...change.removed].sort()).toEqual([`${HOME}/notes`, `${HOME}/notes/a`]);
    expect(store.get().entries.size).toBe(0);
    expect(store.get().last).toBe(change);
    expect(told()).toBe(3);
  });
});

describe('010-files-app-FR-024: changes from the Terminal land as given, and every subscriber is told at once', () => {
  test('apply with the terminal source', () => {
    const { store, told } = storeAt();
    store.apply({ set: [{ path: `${HOME}/hello.txt`, kind: 'file', text: 'hi\n', time: 5 }], removed: [], moved: [] }, 'terminal');
    expect(told()).toBe(1);
    expect(store.get().last?.source).toBe('terminal');
    expect(store.entry(`${HOME}/hello.txt`)).toEqual({ path: `${HOME}/hello.txt`, kind: 'file', text: 'hi\n', time: 5 });
  });
});

describe('010-files-app-FR-025: changes in another tab reach the store as storage reports them', () => {
  // A page whose `storage` events the test sends, as another tab's writes would.
  function tabbed() {
    const area = {} as Storage;
    const target = new EventTarget();
    let clock = 5000;
    const store = createFilesStore({ tabs: tabsListener(target as unknown as Window, () => area), now: () => clock++ });
    store.configure({ site: SITE });
    store.makeFolder(HOME, 'notes');
    store.makeFile(HOME, 'todo.txt', 'old');
    let told = 0;
    store.subscribe(() => (told += 1));
    const send = (key: string | null, newValue: string | null, storageArea: Storage | null = area) => target.dispatchEvent(Object.assign(new Event('storage'), { key, newValue, storageArea }));
    const kept = (kind: 'file' | 'folder', time: number, text?: string) => JSON.stringify({ format: 1, kind, time, ...(text === undefined ? {} : { text }) });
    return { store, send, kept, told: () => told };
  }

  test('a new value replaces the entry as a tab change, a removed key removes it, each told once', () => {
    const { store, send, kept, told } = tabbed();
    send(`cv-files:${HOME}/todo.txt`, kept('file', 9, 'new'));
    expect(store.entry(`${HOME}/todo.txt`)).toEqual({ path: `${HOME}/todo.txt`, kind: 'file', text: 'new', time: 9 });
    expect(store.get().last).toEqual({ source: 'tab', set: [{ path: `${HOME}/todo.txt`, kind: 'file', text: 'new', time: 9 }], removed: [], moved: [] });
    expect(told()).toBe(1);
    send(`cv-files:${HOME}/notes`, null);
    expect(store.entry(`${HOME}/notes`)).toBe(null);
    expect(store.get().last).toEqual({ source: 'tab', set: [], removed: [`${HOME}/notes`], moved: [] });
    expect(told()).toBe(2);
  });

  test('a cleared storage empties the store; other keys and other storage areas are ignored', () => {
    const { store, send, kept, told } = tabbed();
    send('cv-playground', '{}');
    send(`cv-files:${HOME}/todo.txt`, kept('file', 9, 'elsewhere'), {} as Storage);
    expect(told()).toBe(0);
    expect(store.entry(`${HOME}/todo.txt`)?.text).toBe('old');
    send(null, null);
    expect([...store.get().entries.keys()]).toEqual([]);
    expect(told()).toBe(1);
  });

  test('two events for the same path leave the later one', () => {
    const { store, send, kept } = tabbed();
    send(`cv-files:${HOME}/todo.txt`, kept('file', 10, 'first'));
    send(`cv-files:${HOME}/todo.txt`, kept('file', 11, 'second'));
    expect(store.entry(`${HOME}/todo.txt`)?.text).toBe('second');
  });
});
