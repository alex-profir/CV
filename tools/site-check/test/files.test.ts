// The part `files` (012-files-app FR-072, tasks.md T055): on the real build it
// does the round trip between Files and the Terminal and passes; a copy with one
// fault fails the step it breaks, saying what failed. Broken cases are copies of
// the repository with one change, built, as `program`'s are.
import { describe, expect, test, vi } from 'vitest';
import { runCheck } from '../src/check.ts';
import { renderProblem } from '../src/report.ts';
import { realSiteProject, replaceIn, seededCopy } from './helpers/root.ts';

vi.setConfig({ testTimeout: 600_000 });

const VARIANT = 'desktop/files-round-trip/1440px';

// One fault per step of FR-072's round trip, and the line it must give.
const FAULTS: readonly { what: string; file: string; from: string; to: string; line: RegExp }[] = [
  {
    what: "the store's files never reaching the Terminal",
    file: 'packages/web/src/apps/terminal/files-sync.ts',
    from: 'export function homeFiles(shared: SharedFiles): VisitorFiles {',
    to: 'export function homeFiles(shared: SharedFiles): VisitorFiles {\n  if (shared.version >= 0) return NO_HOME;',
    line: /^files \/ desktop\/files-round-trip\/1440px Files to the Terminal ls: round-trip\.txt is not listed/,
  },
  {
    what: "the Terminal's files never reaching the store",
    file: 'packages/web/src/apps/terminal/session.ts',
    from: "store.apply(change, 'terminal');",
    to: '',
    line: /^files \/ desktop\/files-round-trip\/1440px the Terminal to Files from-shell\.txt: Files does not list it/,
  },
  {
    what: 'files that are never kept',
    file: 'packages/web/src/files/keep.ts',
    from: 'storage.setItem(keyOf(entry.path), valueOf(entry));',
    to: '',
    line: /^files \/ desktop\/files-round-trip\/1440px after a reload round-trip\.txt: Files does not list it/,
  },
  {
    what: "a reset that leaves the kept files",
    file: 'packages/web/src/files/keep.ts',
    from: 'for (const key of keys) storage.removeItem(key);',
    to: '',
    line: /^files \/ desktop\/files-round-trip\/1440px after a reset round-trip\.txt: Files lists it after a reload/,
  },
];

describe('012-files-app-FR-072: the part `files` makes, shares, keeps and resets a file each way', () => {
  test('on the real build the part passes, with its one round trip', async () => {
    const report = await runCheck(realSiteProject(), { parts: ['files'] });
    expect(report.problems.map(renderProblem)).toEqual([]);
    expect(report.results.map(({ variant, status }) => `${variant} ${status}`)).toEqual([`${VARIANT} pass`]);
  });

  test.each(FAULTS)('a copy with $what fails, saying which step failed', async ({ file, from, to, line }) => {
    const root = seededCopy((copy) => replaceIn(copy, file, from, to));
    const lines = (await runCheck(root, { parts: ['files'] })).problems.map(renderProblem);
    expect(lines).toContainEqual(expect.stringMatching(line));
  });
});
