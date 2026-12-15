// Files' listing against the Terminal's (010-files-app FR-002, FR-005,
// research R9): every folder lists the names `ls` lists there, in its order,
// the site's own entries first and then the visitor's.
import { describe, expect, test } from 'vitest';
import type { Resume } from '@cv/content';
import { TerminalFs } from '../../../src/apps/terminal/shell/fs.ts';
import type { Folder, FsNode } from '../../../src/apps/terminal/engine/files.ts';
import { createFilesStore } from '../../../src/files/store.ts';
import type { FilesStore } from '../../../src/files/store.ts';
import { listFolder } from '../../../src/apps/files/listing.ts';
import { contextOf } from '../../terminal/engine/context.ts';
import { fixture } from '../../helpers/fixtures.ts';

const HOME = '/home/guest';

// The visitor's files, made through the store as Files makes them, with
// names whose code unit order differs from a folded one.
function visitorStore(): FilesStore {
  const store = createFilesStore({ now: () => 1_765_281_600_000 });
  store.makeFolder(HOME, 'notes');
  for (const name of ['todo.txt', 'B.txt', 'a.txt', '.env']) store.makeFile(`${HOME}/notes`, name, 'x');
  store.makeFolder(`${HOME}/notes`, 'Old');
  for (const name of ['zeta', 'Alpha', '.hidden', 'fizzbuzz.ts']) store.makeFile(HOME, name, 'y');
  return store;
}

// A TerminalFs holding the same visitor's files.
async function terminalFor(tree: Folder, store: FilesStore): Promise<TerminalFs> {
  const fs = new TerminalFs(tree);
  const entries = [...store.get().entries.values()];
  await fs.restore({
    folders: entries.filter((entry) => entry.kind === 'folder').map((entry) => entry.path),
    files: Object.fromEntries(entries.filter((entry) => entry.kind === 'file').map((entry) => [entry.path, entry.text ?? ''])),
    bytes: store.get().bytes,
  });
  return fs;
}

// Every folder of the site's tree, as paths, and the visitor's.
function siteFolders(node: FsNode, path: string): string[] {
  if (node.kind !== 'folder') return [];
  return [path, ...node.children.flatMap((child) => siteFolders(child, `${path}/${child.name}`))];
}

const renamedEmployer = (resume: Resume): Resume => ({ ...resume, work: (resume.work ?? []).map((job, index) => (index === 0 ? { ...job, name: 'Renamed Company Ltd' } : job)) });

describe('010-files-app-FR-002: Files lists every folder as the Terminal lists it', () => {
  test.each(['partial-dates', 'every-field'] as const)('every folder of the %s CV, with the visitor’s entries, in the names and order of TerminalFs', async (name) => {
    const { fs: tree } = contextOf(fixture(name));
    const store = visitorStore();
    const terminal = await terminalFor(tree, store);
    const folders = [...siteFolders(tree, HOME), `${HOME}/notes`, `${HOME}/notes/Old`];
    expect(folders.length).toBeGreaterThan(4);
    for (const folder of folders) {
      expect(
        listFolder(folder, tree, store).map((row) => row.name),
        folder,
      ).toEqual(await terminal.readdir(folder));
    }
  });

  test('the site’s entries come first and read only, the visitor’s after with their size and time', () => {
    const { fs: tree } = contextOf(fixture('every-field'));
    const rows = listFolder(HOME, tree, visitorStore());
    const visitor = rows.filter((row) => !row.readOnly);
    expect(rows.slice(0, rows.length - visitor.length).every((row) => row.readOnly && row.size === undefined && row.time === undefined)).toBe(true);
    expect(visitor.map((row) => [row.name, row.kind, row.size, row.time])).toEqual([
      ['.hidden', 'text', 1, 1_765_281_600_000],
      ['Alpha', 'text', 1, 1_765_281_600_000],
      ['fizzbuzz.ts', 'code', 1, 1_765_281_600_000],
      ['notes', 'folder', undefined, 1_765_281_600_000],
      ['zeta', 'text', 1, 1_765_281_600_000],
    ]);
    expect(rows.find((row) => row.name === 'notes')?.items).toBe(5);
  });
});

describe('010-files-app-FR-005: Files’ names come from the file system, so one CV edit changes them', () => {
  test('renaming the first employer in the CV document renames its file in `work`, with no other edit', () => {
    const resume = fixture('partial-dates');
    const before = listFolder(`${HOME}/work`, contextOf(resume).fs, createFilesStore()).map((row) => row.name);
    const after = listFolder(`${HOME}/work`, contextOf(renamedEmployer(resume)).fs, createFilesStore()).map((row) => row.name);
    expect(before).toContain('range-company');
    expect(after).toContain('renamed-company-ltd');
    expect(after.filter((name) => name !== 'renamed-company-ltd')).toEqual(before.filter((name) => name !== 'range-company'));
  });
});
