import { describe, expect, test } from 'vitest';
import { runCheck } from '../src/check.ts';
import { PROBLEM_TYPES, buildReport, renderReport, sortProblems } from '../src/report.ts';
import type { Problem, ProblemType } from '../src/report.ts';
import { makeProject, specText } from './helpers/project.ts';

function problem(type: ProblemType, subject: string, at: string, detail: string): Problem {
  const [file, line, column] = at.split(':');
  return { type, subject, location: { file: file!, line: Number(line), column: Number(column) }, detail };
}

// The problem-line examples from traceability contracts/cli.md.
const EXAMPLES: Problem[] = [
  problem('uncovered', 'EX-003', 'specs/example.md:41:5', 'no test references this requirement'),
  problem('uncovered', 'EX-004', 'specs/example.md:43:5', 'only skipped, disabled or placeholder tests reference this requirement'),
  problem('unknown-reference', 'EX-009', 'src/clock.test.ts:12:20', 'its spec defines no such requirement'),
  problem('unknown-reference', 'MISSING-001', 'src/clock.test.ts:20:9', 'no spec has the prefix MISSING'),
  problem('removed-reference', 'EX-002', 'src/Clock.tsx:8:21', 'this requirement was removed'),
  problem('malformed', '"EX-01"', 'src/clock.test.ts:30:14', 'not a requirement ID of the form PREFIX-###'),
  problem('malformed', '"EX-1"', 'specs/example.md:47:5', 'a requirement ID in this spec must be EX- followed by exactly three digits'),
  problem('duplicate-id', 'EX-002', 'specs/example.md:39:5', 'defined 2 times, on lines 39 and 52'),
  problem('bad-prefix', '"Oth"', 'specs/other.md:2:9', 'a prefix is 2 to 10 capitals or digits, a capital first'),
  problem('bad-prefix', '""', 'specs/third.md:1:1', 'spec has no prefix: line under its title'),
  problem('no-requirements', 'void', 'specs/void.md:1:1', 'spec defines no requirements'),
  problem('stale-plan', 'EX-005', 'specs/example.md:60:5', 'still marked planned, but work/GH-1/plan.md is done'),
  problem('unreadable-file', '"src/broken.test.ts"', 'src/broken.test.ts:3:7', "cannot be parsed: ')' expected"),
];

const FAILING_REPORT = [
  'specs/example.md:39:5 duplicate-id EX-002: defined 2 times, on lines 39 and 52',
  'specs/example.md:41:5 uncovered EX-003: no test references this requirement',
  'specs/example.md:43:5 uncovered EX-004: only skipped, disabled or placeholder tests reference this requirement',
  'specs/example.md:47:5 malformed "EX-1": a requirement ID in this spec must be EX- followed by exactly three digits',
  'specs/example.md:60:5 stale-plan EX-005: still marked planned, but work/GH-1/plan.md is done',
  'specs/other.md:2:9 bad-prefix "Oth": a prefix is 2 to 10 capitals or digits, a capital first',
  'specs/third.md:1:1 bad-prefix "": spec has no prefix: line under its title',
  'specs/void.md:1:1 no-requirements void: spec defines no requirements',
  'src/Clock.tsx:8:21 removed-reference EX-002: this requirement was removed',
  'src/broken.test.ts:3:7 unreadable-file "src/broken.test.ts": cannot be parsed: \')\' expected',
  'src/clock.test.ts:12:20 unknown-reference EX-009: its spec defines no such requirement',
  'src/clock.test.ts:20:9 unknown-reference MISSING-001: no spec has the prefix MISSING',
  'src/clock.test.ts:30:14 malformed "EX-01": not a requirement ID of the form PREFIX-###',
  '',
  'Summary',
  '  Specs checked:                2',
  '  Active requirements checked:  31',
  '  Planned requirements:         1',
  '  Requirements covered:         29',
  '  Problems:                     13',
  '    uncovered                   2',
  '    unknown-reference           2',
  '    removed-reference           1',
  '    malformed                   2',
  '    duplicate-id                1',
  '    bad-prefix                  2',
  '    no-requirements             1',
  '    stale-plan                  1',
  '    unreadable-file             1',
  '',
  'FAIL: 13 problems found.',
  '',
].join('\n');

const PASSING_REPORT = [
  'Summary',
  '  Specs checked:                1',
  '  Active requirements checked:  29',
  '  Planned requirements:         1',
  '  Requirements covered:         29',
  '  Problems:                     0',
  '    uncovered                   0',
  '    unknown-reference           0',
  '    removed-reference           0',
  '    malformed                   0',
  '    duplicate-id                0',
  '    bad-prefix                  0',
  '    no-requirements             0',
  '    stale-plan                  0',
  '    unreadable-file             0',
  '',
  'PASS: all 29 active requirements in 1 spec are covered.',
  '',
].join('\n');

function resultLine(input: { problems?: Problem[]; specs: number; activeRequirements: number }): string {
  const text = renderReport(
    buildReport({
      problems: input.problems ?? [],
      specs: input.specs,
      activeRequirements: input.activeRequirements, plannedRequirements: 1,
      coveredRequirements: input.problems?.length ? 0 : input.activeRequirements,
    }),
  );
  return text.trimEnd().split('\n').at(-1)!;
}

describe('TRACE-022: each problem states its type, subject and location', () => {
  test('renders every example problem line from the contract', () => {
    const rendered = renderReport(buildReport({ problems: EXAMPLES, specs: 2, activeRequirements: 31, plannedRequirements: 1, coveredRequirements: 29 }));
    expect(rendered).toBe(FAILING_REPORT);
  });

  test('an uncovered requirement points at its definition', () => {
    const root = makeProject({
      'specs/example.md': specText('EX', ['EX-001 One', 'EX-002 Two']),
      'src/example.test.ts': "test('EX-001', () => {});\n",
    });
    expect(runCheck(root).problems).toEqual([
      problem('uncovered', 'EX-002', 'specs/example.md:5:5', 'no test references this requirement'),
    ]);
  });
});

describe('TRACE-023: every run ends with a summary', () => {
  test('a passing run lists every type, zeros included, and says all requirements are covered', () => {
    expect(renderReport(buildReport({ problems: [], specs: 1, activeRequirements: 29, plannedRequirements: 1, coveredRequirements: 29 }))).toBe(
      PASSING_REPORT,
    );
  });

  test('counts every type in the data model order', () => {
    const report = buildReport({ problems: EXAMPLES, specs: 2, activeRequirements: 31, plannedRequirements: 1, coveredRequirements: 29 });
    expect(Object.keys(report.countsByType)).toEqual([...PROBLEM_TYPES]);
    expect(report.result).toBe('fail');
    const empty = buildReport({ problems: [], specs: 0, activeRequirements: 0, plannedRequirements: 1, coveredRequirements: 0 });
    expect(Object.values(empty.countsByType)).toEqual(PROBLEM_TYPES.map(() => 0));
    expect(empty.result).toBe('pass');
  });

  test('failing result lines, singular and plural', () => {
    expect(resultLine({ problems: EXAMPLES, specs: 2, activeRequirements: 31 })).toBe('FAIL: 13 problems found.');
    expect(resultLine({ problems: EXAMPLES.slice(0, 1), specs: 1, activeRequirements: 3 })).toBe('FAIL: 1 problem found.');
    expect(resultLine({ problems: EXAMPLES.slice(2, 3), specs: 0, activeRequirements: 0 })).toBe(
      'FAIL: 1 problem found. No specs found.',
    );
    expect(resultLine({ problems: EXAMPLES.slice(2, 4), specs: 0, activeRequirements: 0 })).toBe(
      'FAIL: 2 problems found. No specs found.',
    );
  });

  test('passing result lines for every count, singular and plural', () => {
    expect(resultLine({ specs: 1, activeRequirements: 29 })).toBe('PASS: all 29 active requirements in 1 spec are covered.');
    expect(resultLine({ specs: 2, activeRequirements: 3 })).toBe('PASS: all 3 active requirements in 2 specs are covered.');
    expect(resultLine({ specs: 2, activeRequirements: 1 })).toBe('PASS: the 1 active requirement in 2 specs is covered.');
    expect(resultLine({ specs: 1, activeRequirements: 1 })).toBe('PASS: the 1 active requirement in 1 spec is covered.');
    expect(resultLine({ specs: 1, activeRequirements: 0 })).toBe(
      'PASS: 1 spec defines no active requirements, so there are none to cover.',
    );
    expect(resultLine({ specs: 3, activeRequirements: 0 })).toBe(
      'PASS: 3 specs define no active requirements, so there are none to cover.',
    );
    expect(resultLine({ specs: 0, activeRequirements: 0 })).toBe(
      'PASS: no specs found, so there are no requirements to cover.',
    );
  });

  test('a project with no specs folder, or none in it, says no specs were found', () => {
    const projects: Record<string, string>[] = [
      { 'src/example.test.ts': "test('plain', () => {});\n" },
      { 'specs/README.md': '# Specs\n' },
    ];
    for (const files of projects) {
      const text = renderReport(runCheck(makeProject(files)));
      expect(text).toContain('\n  Specs checked:                0\n');
      expect(text.startsWith('Summary\n')).toBe(true);
      expect(text.endsWith('\n\nPASS: no specs found, so there are no requirements to cover.\n')).toBe(true);
    }
  });

  test('a failing run with no specs says both', () => {
    const root = makeProject({ 'src/broken.test.ts': "test('broken', () => {\n" });
    const text = renderReport(runCheck(root));
    expect(text.endsWith('\nFAIL: 1 problem found. No specs found.\n')).toBe(true);
  });

  test('one empty line separates problems from the summary, and the report ends with one newline', () => {
    const failing = renderReport(buildReport({ problems: EXAMPLES.slice(0, 1), specs: 1, activeRequirements: 1, plannedRequirements: 1, coveredRequirements: 0 }));
    expect(failing.split('\n').slice(0, 3)).toEqual([
      'specs/example.md:41:5 uncovered EX-003: no test references this requirement',
      '',
      'Summary',
    ]);
    expect(failing.endsWith('found.\n')).toBe(true);
    expect(failing.endsWith('\n\n')).toBe(false);
    expect(PASSING_REPORT.endsWith('covered.\n')).toBe(true);
  });
});

describe('TRACE-024: the same files always give the same report', () => {
  test('the order of problems does not depend on the order they were found', () => {
    const shuffled = [...EXAMPLES.slice(6), ...EXAMPLES.slice(0, 6).reverse()];
    const render = (problems: Problem[]) =>
      renderReport(buildReport({ problems, specs: 2, activeRequirements: 31, plannedRequirements: 1, coveredRequirements: 29 }));
    expect(render(shuffled)).toBe(render(EXAMPLES));
  });

  test('sorts by file in code-unit order, then line, column, type and subject', () => {
    const sorted = sortProblems([
      problem('malformed', '"b"', 'src/a.ts:2:1', 'x'),
      problem('malformed', '"a"', 'src/a.ts:2:1', 'x'),
      problem('unknown-reference', 'z', 'src/a.ts:2:1', 'x'),
      problem('malformed', '"a"', 'src/a.ts:1:9', 'x'),
      problem('malformed', '"a"', 'src/a.ts:10:1', 'x'),
      problem('malformed', '"a"', 'src/a.ts:2:10', 'x'),
      problem('malformed', '"a"', 'src/B.ts:5:5', 'x'),
      problem('malformed', '"a"', 'src/a/b.ts:1:1', 'x'),
    ]);
    expect(sorted.map((p) => `${p.location.file}:${p.location.line}:${p.location.column} ${p.type} ${p.subject}`)).toEqual([
      'src/B.ts:5:5 malformed "a"',
      'src/a.ts:1:9 malformed "a"',
      'src/a.ts:2:1 unknown-reference z',
      'src/a.ts:2:1 malformed "a"',
      'src/a.ts:2:1 malformed "b"',
      'src/a.ts:2:10 malformed "a"',
      'src/a.ts:10:1 malformed "a"',
      'src/a/b.ts:1:1 malformed "a"',
    ]);
  });

  test('two runs over the same project are byte-identical, with forward-slash paths', () => {
    const root = makeProject({
      'specs/example.md': specText('EX', ['EX-001 One', 'EX-1 Two']),
      'specs/typo.md': specText('Typo', []),
      'src/deep/nested/broken.test.ts': "test('broken', () => {\n",
    });
    const first = renderReport(runCheck(root));
    expect(renderReport(runCheck(root))).toBe(first);
    expect(first).toMatch(/\nsrc\/deep\/nested\/broken\.test\.ts:\d+:\d+ unreadable-file "src\/deep\/nested\/broken\.test\.ts": /);
  });
});
