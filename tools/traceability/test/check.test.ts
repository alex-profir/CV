import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { runCheck } from '../src/check.ts';
import { makeProject, runCli, specText } from './helpers/project.ts';

const THREE = specText('EX', ['EX-001 One', 'EX-002 Two', 'EX-003 Three']);

function lines(root: string) {
  return runCheck(root).problems.map(
    (problem) => `${problem.location.file}:${problem.location.line}:${problem.location.column} ${problem.type} ${problem.subject}: ${problem.detail}`,
  );
}

describe('TRACE-015: every uncovered active requirement is reported', () => {
  test('names exactly the requirement no test references, at its definition', () => {
    const root = makeProject({
      'specs/example.md': THREE,
      'src/example.test.ts': [
        "test('covers EX-001', () => {});",
        "describe('EX-002', () => {",
        "  test('works', () => {});",
        '});',
        '',
      ].join('\n'),
    });
    expect(lines(root)).toEqual(['specs/example.md:6:5 uncovered EX-003: no test references this requirement']);
  });
});

describe('TRACE-020: the check fails exactly when it reports a problem', () => {
  test('fails with exit code 1 when a requirement is uncovered', () => {
    const root = makeProject({
      'specs/example.md': THREE,
      'src/example.test.ts': "test('EX-001 EX-002', () => {});\n",
    });
    expect(runCheck(root).result).toBe('fail');
    expect(runCli(root).status).toBe(1);
  });

  test('passes with exit code 0 when every requirement is covered', () => {
    const root = makeProject({
      'specs/example.md': THREE,
      'src/example.test.ts': "test('EX-001 EX-002 EX-003', () => {});\n",
    });
    const report = runCheck(root);
    expect(report.result).toBe('pass');
    expect(report.problems).toEqual([]);
    expect(runCli(root).status).toBe(0);
  });
});

describe('TRACE-021: every problem is reported in a single run', () => {
  test('reports problems of every kind together', () => {
    const root = makeProject({
      'specs/a-example.md': specText('EX', ['EX-001 One', 'EX-1 Malformed', 'EX-001 Again', 'EX-002 Later · planned → GH-1']),
      'specs/b-typo.md': specText('Typo', ['TYPO-001 One']),
      'specs/c-empty.md': specText('EMPTY', []),
      'src/broken.test.ts': "test('broken', () => {\n",
      'work/GH-1/plan.md': '# GH-1 A thing\nstatus: done\n',
    });
    expect(runCheck(root).problems.map((problem) => problem.type)).toEqual([
      'uncovered',
      'duplicate-id',
      'malformed',
      'stale-plan',
      'bad-prefix',
      'no-requirements',
      'unreadable-file',
    ]);
  });
});

describe('TRACE-002: a planned requirement needs no test until its work is done', () => {
  const files = { 'specs/example.md': specText('EX', ['EX-001 One', 'EX-002 Two · planned → GH-1', 'EX-003 Three · planned']), 'src/a.test.ts': "test('EX-001', () => {});\n" };

  test('it is counted apart, and a test or data-req may name it already', () => {
    const report = runCheck(makeProject({ ...files, 'src/b.test.ts': "test('EX-002', () => {});\n", 'src/A.tsx': 'export const A = () => <div data-req="EX-003" />;\n' }));
    expect(report.problems).toEqual([]);
    expect([report.activeRequirements, report.plannedRequirements, report.coveredRequirements]).toEqual([1, 2, 1]);
  });

  test('one that a finished plan built, by the key of its mark, is reported', () => {
    const plan = (status: string) => `# GH-1 A thing\nstatus: ${status}\nspecs: EX-002\n\n## Tasks\n`;
    expect(lines(makeProject({ ...files, 'work/GH-1/plan.md': plan('building') }))).toEqual([]);
    expect(lines(makeProject({ ...files, 'work/GH-1/plan.md': plan('done') }))).toEqual(['specs/example.md:5:5 stale-plan EX-002: still marked planned, but work/GH-1/plan.md is done']);
  });

  // A finished plan stays in work/ for a while, and names the requirements it
  // built. Later work marks one of them planned again.
  test('one that later work changes is not, though a finished plan built it before', () => {
    const root = makeProject({
      'specs/example.md': specText('EX', ['EX-001 One · planned → GH-2', 'EX-002 Two · planned']),
      'work/GH-1/plan.md': '# GH-1 A thing\nstatus: done\nspecs: EX-001, EX-002\n',
      'work/GH-2/plan.md': '# GH-2 Another\nstatus: building\nspecs: EX-001\n',
    });
    expect(lines(root)).toEqual([]);
  });
});

describe('TRACE-029: files the check cannot read are reported', () => {
  test('a test file with a syntax error is reported and its references are not used', () => {
    const root = makeProject({
      'specs/example.md': THREE,
      'src/example.test.ts': "test('EX-001 EX-003', () => {});\n",
      'src/broken.test.ts': "test('EX-002', () => {\n  foo(;\n});\n",
    });
    const problems = runCheck(root).problems;
    expect(problems.map((problem) => [problem.type, problem.subject])).toEqual([
      ['uncovered', 'EX-002'],
      ['unreadable-file', '"src/broken.test.ts"'],
    ]);
    const unreadable = problems[1]!;
    expect(unreadable.location).toEqual({ file: 'src/broken.test.ts', line: 2, column: 7 });
    expect(unreadable.detail).toMatch(/^cannot be parsed: ./);
  });

  // The reference may be to a requirement of the spec that can't be read, so
  // it isn't reported as well.
  test('a spec that cannot be read is reported, and a reference with an unknown prefix is not', () => {
    const root = makeProject({
      'specs/example.md': THREE,
      'specs/x.md/': '',
      'src/example.test.ts': "test('EX-001 EX-002 EX-003 OTHER-001', () => {});\n",
    });
    expect(lines(root)).toEqual(['specs/x.md:1:1 unreadable-file "specs/x.md": cannot be read: EISDIR']);
    expect(runCheck(root).specs).toBe(1);
  });

  test('a plan that cannot be read is reported, and a work folder without one is not', () => {
    const root = makeProject({ 'specs/example.md': THREE, 'src/a.test.ts': "test('EX-001 EX-002 EX-003', () => {});\n", 'work/GH-1/plan.md/': '', 'work/GH-2/ticket.md': '# A ticket\n' });
    expect(lines(root)).toEqual(['work/GH-1/plan.md:1:1 unreadable-file "work/GH-1/plan.md": cannot be read: EISDIR']);
  });

  // Root ignores file modes, so this can't run as root. The EISDIR test above
  // still covers unreadable files then.
  test.skipIf(process.getuid?.() === 0)('a directory that cannot be read is reported, and the run carries on', () => {
    const root = makeProject({
      'specs/example.md': THREE,
      'src/example.test.ts': "test('EX-001 EX-002', () => {});\n",
      'src/locked/a.test.ts': "test('EX-003', () => {});\n",
    });
    const locked = path.join(root, 'src/locked');
    fs.chmodSync(locked, 0o000);
    try {
      expect(lines(root)).toEqual([
        'specs/example.md:6:5 uncovered EX-003: no test references this requirement',
        'src/locked:1:1 unreadable-file "src/locked": cannot be read: EACCES',
      ]);
      expect(runCli(root).status).toBe(1);
    } finally {
      // Restored so the project can be removed after the test.
      fs.chmodSync(locked, 0o755);
    }
  });
});
