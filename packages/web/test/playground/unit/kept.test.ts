// Kept code (data-model.md Kept code, research R15).
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { KEEP_DELAY_MS, KEPT_KEY, createKeeper, readKept, removeKept, worthKeeping, writeKept } from '../../../src/apps/playground/kept.ts';
import { HOME, pickerAt } from '../../helpers/picker.ts';

function memoryStorage(start: Record<string, string> = {}) {
  const items = new Map(Object.entries(start));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

// No visitor's files.
const noFiles = () => undefined;

const throwing = () => ({
  getItem: () => {
    throw new Error('denied');
  },
  setItem: () => {
    throw new Error('denied');
  },
  removeItem: () => {
    throw new Error('denied');
  },
});

describe('008-typescript-playground-FR-019: the code and its options are kept in this browser', () => {
  // Format 2 since 010-files-app (FR-062): 008's record with the files' drafts.
  test("localStorage['cv-playground'] holds { format: 2, code, options, drafts }, with only the changed options", () => {
    const storage = memoryStorage();
    expect(writeKept('let a = 1;', { noUnusedLocals: true, target: 'ES2022' }, {}, storage)).toBe('kept');
    expect(JSON.parse(storage.items.get(KEPT_KEY)!)).toEqual({ format: 2, code: 'let a = 1;', options: { noUnusedLocals: true }, drafts: {} });
    expect(readKept(noFiles, storage)).toEqual({ kind: 'code', code: 'let a = 1;', options: { noUnusedLocals: true }, unknown: [], drafts: {} });
  });

  test('nothing kept reads as none', () => {
    expect(readKept(noFiles, memoryStorage())).toEqual({ kind: 'none' });
  });

  test('Never written while the Playground holds the starting example unchanged with the default options', () => {
    expect(worthKeeping('start', {}, 'start')).toBe(false);
    expect(worthKeeping('start', { target: 'ES2022' }, 'start')).toBe(false);
    expect(worthKeeping('start', { strict: false }, 'start')).toBe(true);
    expect(worthKeeping('edited', {}, 'start')).toBe(true);
  });

  test.each([
    // Format 2 is this version's own (010-files-app FR-062); 3 is a later one.
    ['a format this version does not know', JSON.stringify({ format: 3, code: 'x', options: {} })],
    ['no code', JSON.stringify({ format: 1, options: {} })],
    ["JSON that doesn't parse", '{format: 1'],
    ['a value that is not an object', '"text"'],
  ])('%s is ignored as if nothing were kept, and the key is left as it is until the next write', (_, text) => {
    const storage = memoryStorage({ [KEPT_KEY]: text });
    expect(readKept(noFiles, storage)).toEqual({ kind: 'none' });
    expect(storage.items.get(KEPT_KEY)).toBe(text);
    writeKept('y', {}, {}, storage);
    expect(JSON.parse(storage.items.get(KEPT_KEY)!).code).toBe('y');
  });

  test('reading, writing or a missing store throwing gives no-storage', () => {
    expect(readKept(noFiles, throwing())).toEqual({ kind: 'no-storage' });
    expect(writeKept('x', {}, {}, throwing())).toBe('no-storage');
    expect(readKept(noFiles, null)).toEqual({ kind: 'no-storage' });
    expect(writeKept('x', {}, {}, null)).toBe('no-storage');
  });

  test('Reset removes the key, and removing from a throwing store is quiet', () => {
    const storage = memoryStorage({ [KEPT_KEY]: JSON.stringify({ format: 1, code: 'x', options: {} }) });
    removeKept(storage);
    expect(storage.items.has(KEPT_KEY)).toBe(false);
    expect(() => removeKept(throwing())).not.toThrow();
  });

  describe('when it is written', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    test('300 ms after the last change, once', () => {
      const write = vi.fn();
      const keeper = createKeeper(write);
      keeper.changed();
      vi.advanceTimersByTime(KEEP_DELAY_MS - 1);
      keeper.changed();
      vi.advanceTimersByTime(KEEP_DELAY_MS - 1);
      expect(write).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(write).toHaveBeenCalledTimes(1);
    });

    test('at once on pagehide or the window closing (flush), and only when a change is waiting', () => {
      const write = vi.fn();
      const keeper = createKeeper(write);
      keeper.flush();
      expect(write).not.toHaveBeenCalled();
      keeper.changed();
      keeper.flush();
      expect(write).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(KEEP_DELAY_MS);
      expect(write).toHaveBeenCalledTimes(1);
    });
  });
});

describe('008-typescript-playground-FR-026: a kept option this version does not know is left out and named', () => {
  test('unknown names and values of the wrong kind are dropped and listed', () => {
    const storage = memoryStorage({ [KEPT_KEY]: JSON.stringify({ format: 1, code: 'x', options: { strict: false, madeUp: true } }) });
    const read = readKept(noFiles, storage);
    expect(read).toMatchObject({ kind: 'code', options: { strict: false } });
    expect(read.kind === 'code' && read.unknown).toContain('madeUp');
  });
});

describe('010-files-app-FR-053 and 010-files-app-FR-056: the plain code and each file\'s unsaved text are kept; opening a file shows its draft', () => {
  const FIZZ = `${HOME}/fizzbuzz.ts`;
  const SORT = `${HOME}/sort.ts`;
  const files = (texts: Record<string, string>) => (path: string) => texts[path];

  test('a reload keeps the plain code and each draft', () => {
    const storage = memoryStorage();
    writeKept('plain', { noUnusedLocals: true }, { [FIZZ]: 'fizz draft', [SORT]: 'sort draft' }, storage);
    expect(readKept(files({ [FIZZ]: 'fizz', [SORT]: 'sort' }), storage)).toEqual({ kind: 'code', code: 'plain', options: { noUnusedLocals: true }, unknown: [], drafts: { [FIZZ]: 'fizz draft', [SORT]: 'sort draft' } });
  });

  test("a draft of a deleted file is dropped, and so is one that now equals its file's text", () => {
    const storage = memoryStorage();
    writeKept('plain', {}, { [FIZZ]: 'fizz draft', [SORT]: 'sort draft' }, storage);
    expect(readKept(files({ [SORT]: 'sort' }), storage)).toMatchObject({ code: 'plain', drafts: { [SORT]: 'sort draft' } });
    expect(readKept(files({ [FIZZ]: 'fizz draft', [SORT]: 'sort' }), storage)).toMatchObject({ drafts: { [SORT]: 'sort draft' } });
  });

  test("format 1 with a file and changed code becomes that file's draft, and the plain Playground starts from the starting code", () => {
    const storage = memoryStorage({ [KEPT_KEY]: JSON.stringify({ format: 1, code: 'changed', options: {}, file: FIZZ }) });
    expect(readKept(files({ [FIZZ]: 'saved' }), storage)).toEqual({ kind: 'code', options: {}, unknown: [], drafts: { [FIZZ]: 'changed' } });
    // Unchanged, there is no draft.
    expect(readKept(files({ [FIZZ]: 'changed' }), storage)).toEqual({ kind: 'code', options: {}, unknown: [], drafts: {} });
  });

  test('format 1 whose file is gone keeps its code as the plain code, so nothing is lost; with no file it reads as 008 wrote it', () => {
    const gone = memoryStorage({ [KEPT_KEY]: JSON.stringify({ format: 1, code: 'kept code', options: {}, file: FIZZ }) });
    expect(readKept(noFiles, gone)).toEqual({ kind: 'code', code: 'kept code', options: {}, unknown: [], drafts: {} });
    const plain = memoryStorage({ [KEPT_KEY]: JSON.stringify({ format: 1, code: 'let a = 1;', options: {} }) });
    expect(readKept(noFiles, plain)).toEqual({ kind: 'code', code: 'let a = 1;', options: {}, unknown: [], drafts: {} });
  });

  test('a draft alone is worth keeping', () => {
    expect(worthKeeping('start', {}, 'start', { [FIZZ]: 'x' })).toBe(true);
  });

  test('opening a file with a draft shows the draft, marked unsaved, with the file\'s text as saved', () => {
    const at = pickerAt('plain', { [FIZZ]: 'console.log(2);\n' });
    at.store.makeFile(HOME, 'fizzbuzz.ts', 'console.log(1);\n');
    at.picker.openPath(FIZZ);
    expect(at.code()).toBe('console.log(2);\n');
    expect(at.session.get().file).toEqual({ path: FIZZ, saved: 'console.log(1);\n', readOnly: false });
    expect(at.session.get().title).toBe('~/fizzbuzz.ts · Unsaved changes');
  });

  test('Save As from the plain Playground says the plain code starts over; Save As from a file does not', () => {
    const plain = pickerAt('code');
    plain.picker.run('saveAs');
    plain.props<{ onSave: (folder: string, name: string) => unknown }>().onSave(HOME, 'a.ts');
    expect(plain.plainSaved()).toBe(1);
    plain.picker.run('saveAs');
    plain.props<{ onSave: (folder: string, name: string) => unknown }>().onSave(HOME, 'b.ts');
    expect(plain.plainSaved()).toBe(1);
  });

  test('a shared link and Reset close the file without writing it', () => {
    const open = pickerAt('a');
    open.store.makeFile(HOME, 'a.ts', 'a');
    open.picker.openPath(`${HOME}/a.ts`);
    open.type('changed');
    open.picker.close();
    expect(open.session.get().file).toBeNull();
    expect(open.session.get().title).toBeNull();
    expect(open.store.entry(`${HOME}/a.ts`)?.text).toBe('a');
  });
});
