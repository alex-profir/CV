// A file's kind and where it opens (research R9, R11; data-model.md File
// kind and Open target), over the site tree the Terminal builds from a
// fixture CV.
import { describe, expect, test } from 'vitest';
import { kindOf, openTarget } from '../../../src/files/kinds.ts';
import { contextFor } from '../../terminal/engine/context.ts';

const tree = contextFor('every-field').fs;
const HOME = '/home/guest';
// A CV with nine jobs, for an entry's index.
const many = contextFor('partial-dates').fs;
const work = many.children.find((child) => child.name === 'work');
const secondJob = work?.kind === 'folder' ? work.children[1]!.name : '';

describe('010-files-app-FR-010: any folder opens in Files at that folder', () => {
  test("the site's folders and the visitor's", () => {
    for (const path of [`${HOME}/work`, `${HOME}/specs`, `${HOME}/notes`]) {
      const kind = path.endsWith('notes') ? 'folder' : undefined;
      expect(kindOf(path, tree, kind)).toBe('folder');
      expect(openTarget(path, tree, 'desktop', kind)).toEqual({ app: 'files', folder: path });
    }
  });
});

describe('010-files-app-FR-011: the CV\'s files open the CV app at their section or entry', () => {
  test('cv.json at the start, the section files at their section, the basics for about and contact', () => {
    expect(kindOf(`${HOME}/cv.json`, tree)).toBe('cv');
    expect(openTarget(`${HOME}/cv.json`, tree, 'desktop')).toEqual({ app: 'cv' });
    expect(openTarget(`${HOME}/about`, tree, 'desktop')).toEqual({ app: 'cv', section: 'basics' });
    expect(openTarget(`${HOME}/contact`, tree, 'mobile')).toEqual({ app: 'cv', section: 'basics' });
    for (const section of ['skills', 'languages', 'interests']) {
      expect(kindOf(`${HOME}/${section}`, tree)).toBe('cv');
      expect(openTarget(`${HOME}/${section}`, tree, 'desktop')).toEqual({ app: 'cv', section });
    }
  });

  test("an entry's file opens at its index among the section's entries", () => {
    expect(secondJob).not.toBe('');
    expect(kindOf(`${HOME}/work/${secondJob}`, many)).toBe('cv');
    expect(openTarget(`${HOME}/work/${secondJob}`, many, 'desktop')).toEqual({ app: 'cv', section: 'work', index: 1 });
  });
});

describe('010-files-app-FR-012: code files open the Playground on desktop and the preview on a phone', () => {
  test('every code extension, and only in lower case', () => {
    for (const name of ['x.ts', 'x.mts', 'x.cts', 'x.js', 'x.mjs', 'x.cjs']) {
      const path = `${HOME}/notes/${name}`;
      expect(kindOf(path, tree, 'file'), name).toBe('code');
      expect(openTarget(path, tree, 'desktop', 'file')).toEqual({ app: 'playground', path });
      expect(openTarget(path, tree, 'mobile', 'file')).toEqual({ app: 'files', folder: `${HOME}/notes`, file: path });
    }
    expect(kindOf(`${HOME}/x.TS`, tree, 'file')).toBe('text');
  });
});

describe('010-files-app-FR-013: specs and every other file open in the preview', () => {
  test("a spec, readme, a JSON file and a visitor's text file", () => {
    const spec = `${HOME}/specs/001-first-thing`;
    expect(kindOf(spec, tree)).toBe('spec');
    expect(openTarget(spec, tree, 'desktop')).toEqual({ app: 'files', folder: `${HOME}/specs`, file: spec });
    expect(kindOf(`${HOME}/readme`, tree)).toBe('text');
    expect(openTarget(`${HOME}/readme`, tree, 'desktop')).toEqual({ app: 'files', folder: HOME, file: `${HOME}/readme` });
    expect(kindOf(`${HOME}/x.json`, tree, 'file')).toBe('text');
    expect(kindOf(`${HOME}/notes.txt`, tree, 'file')).toBe('text');
    expect(openTarget(`${HOME}/notes.txt`, tree, 'mobile', 'file')).toEqual({ app: 'files', folder: HOME, file: `${HOME}/notes.txt` });
  });
});
