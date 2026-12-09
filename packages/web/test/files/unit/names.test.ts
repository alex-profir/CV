// The names rule shared by the store, Files, the picker and the Playground
// (research R8, data-model.md Names).
import { describe, expect, test } from 'vitest';
import { isTaken, newName, order, refuse, suffixed } from '../../../src/files/names.ts';

const SITE = ['cv.json', 'about', 'work', 'specs'];

describe('012-files-app-FR-033: a refused name, and why, in the order checked', () => {
  test('empty, dots, slash and NUL, long, taken', () => {
    expect(refuse('', [], SITE)).toBe('empty');
    expect(refuse('.', [], SITE)).toBe('dots');
    expect(refuse('..', [], SITE)).toBe('dots');
    expect(refuse('a/b', [], SITE)).toBe('slash');
    expect(refuse('a\0b', [], SITE)).toBe('slash');
    expect(refuse('notes', ['notes'], SITE)).toBe('taken');
    expect(refuse('notes', [], SITE)).toBeNull();
    // The first refusal checked wins: a long name holding a slash is `slash`.
    expect(refuse(`/${'a'.repeat(300)}`, [], SITE)).toBe('slash');
  });

  test('more than 255 UTF-16 code units is long, an astral character counting 2', () => {
    expect(refuse('a'.repeat(255), [], SITE)).toBeNull();
    expect(refuse('a'.repeat(256), [], SITE)).toBe('long');
    expect(refuse(`${'a'.repeat(253)}😀`, [], SITE)).toBeNull();
    expect(refuse(`${'a'.repeat(254)}😀`, [], SITE)).toBe('long');
  });

  test("a visitor's name is matched exactly, a site name folded as the Terminal folds it", () => {
    expect(refuse('Notes', ['notes'], SITE)).toBeNull();
    expect(refuse('Work', [], SITE)).toBe('taken');
    expect(refuse('wórk', [], SITE)).toBe('taken');
    expect(refuse('ABOUT', [], SITE)).toBe('taken');
    expect(isTaken('Work', [], SITE)).toBe(true);
    expect(isTaken('works', [], SITE)).toBe(false);
  });
});

describe('012-files-app-FR-030: the names New Folder and New File give, the first free', () => {
  test('untitled and untitled folder, then -2, -3', () => {
    const takenBy = (names: string[]) => (name: string) => isTaken(name, names, SITE);
    expect(newName('file', takenBy([]))).toBe('untitled');
    expect(newName('folder', takenBy([]))).toBe('untitled folder');
    expect(newName('file', takenBy(['untitled']))).toBe('untitled-2');
    expect(newName('folder', takenBy(['untitled folder']))).toBe('untitled folder-2');
    expect(newName('file', takenBy(['untitled', 'untitled-2']))).toBe('untitled-3');
    expect(newName('file', takenBy(['untitled-2']))).toBe('untitled');
  });
});

describe("012-files-app-FR-002: the site's entries in the tree's order, then the visitor's in code unit order", () => {
  test('B before a, and dot names first among the visitor\'s', () => {
    const site = [{ name: 'cv.json' }, { name: 'about' }, { name: 'work' }];
    const visitor = [{ name: 'a' }, { name: 'B' }, { name: '.env' }, { name: 'é' }, { name: 'Z' }];
    expect(order(site, visitor).map((entry) => entry.name)).toEqual(['cv.json', 'about', 'work', '.env', 'B', 'Z', 'a', 'é']);
  });
});

describe('012-files-app-FR-027: a name the site takes moves to the first free name, -2 before the extension', () => {
  test('folders, extensions, dot names and several dots', () => {
    const none = () => false;
    expect(suffixed('talks', none)).toBe('talks-2');
    expect(suffixed('talks.md', none)).toBe('talks-2.md');
    expect(suffixed('.env', none)).toBe('.env-2');
    expect(suffixed('a.b.c', none)).toBe('a.b-2.c');
  });

  test('a taken -2 gives -3', () => {
    expect(suffixed('talks', (name) => name === 'talks-2')).toBe('talks-3');
    expect(suffixed('talks.md', (name) => name === 'talks-2.md' || name === 'talks-3.md')).toBe('talks-4.md');
  });
});
