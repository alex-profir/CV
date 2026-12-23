import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { runCheck } from '../src/check.ts';
import { listFiles } from '../src/files.ts';
import { parseSpec, requirementsOf, requirementText, specProblems } from '../src/specs.ts';
import { makeProject, specText } from './helpers/project.ts';

const FILE = 'specs/example.md';

const parse = (text: string) => parseSpec('example', FILE, text);

const entriesOf = (text: string) => parse(text).entries.map((entry) => `${entry.rawId} ${entry.wellFormed ? entry.state : 'malformed'} ${entry.location.line}:${entry.location.column}`);

function problemsOf(text: string) {
  const spec = parse(text);
  return specProblems(spec, requirementsOf(spec)).map((problem) => ({
    type: problem.type,
    subject: problem.subject,
    at: `${problem.location.file}:${problem.location.line}:${problem.location.column}`,
    detail: problem.detail,
  }));
}

describe('TRACE-001: every spec is found and its title and prefix read', () => {
  test('finds every spec directly under specs/ and ignores everything else there', () => {
    const root = makeProject({
      'specs/example.md': specText('EX', ['EX-001 One']),
      'specs/other.md': specText('OTHER', ['OTHER-001 One · planned']),
      'specs/notes.txt': 'prefix: NOTES\n',
      'specs/README.md': '# Specs\n',
      'specs/a/b.md': specText('B', ['B-1 Never read']),
      'src/example.test.ts': "test('covers EX-001', () => {});\n",
    });
    expect(listFiles(root).specs).toEqual([
      { area: 'example', file: 'specs/example.md' },
      { area: 'other', file: 'specs/other.md' },
    ]);
    const report = runCheck(root);
    expect(report.problems).toEqual([]);
    expect(report.specs).toBe(2);
  });

  test('the prefix is read from the header alone, among its other lines', () => {
    const spec = parse('# The Example\ncode: src/example\nprefix: EX\n\nprefix: NOT\n');
    expect([spec.title, spec.prefix]).toEqual(['The Example', 'EX']);
    expect(parse('No heading here.\n').title).toBeNull();
  });
});

describe('TRACE-001: a spec whose file name the check cannot use is reported', () => {
  test('capitals or an underscore in the name, but not README.md or a name that starts with an underscore', () => {
    const root = makeProject({ 'specs/Billing.md': specText('BILL', ['BILL-001 One']), 'specs/user_accounts.md': '# Accounts\n', 'specs/README.md': '# Specs\n', 'specs/_draft.md': '# Draft\n' });
    const detail = "a spec's file name is lower-case letters, digits and hyphens";
    expect(runCheck(root).problems).toEqual(['Billing', 'user_accounts'].map((name) => ({ type: 'malformed', subject: `"specs/${name}.md"`, location: { file: `specs/${name}.md`, line: 1, column: 1 }, detail })));
  });
});

describe('TRACE-003: a missing, invalid or shared prefix is reported', () => {
  const detail = 'a prefix is 2 to 10 capitals or digits, a capital first';

  test('a missing prefix line, one after a blank line and one inside a comment', () => {
    const missing = [{ type: 'bad-prefix', subject: '""', at: `${FILE}:1:1`, detail: 'spec has no prefix: line under its title' }];
    expect(problemsOf('# Example\n\n### EX-001 One\n')).toEqual(missing);
    expect(problemsOf('# Example\n\nprefix: EX\n\n### EX-001 One\n')).toEqual(missing);
    expect(problemsOf('# Example\n<!-- prefix: EX -->\n\n### EX-001 One\n')).toEqual(missing);
  });

  test('an invalid one points at its value, and is the spec’s only problem', () => {
    for (const prefix of ['Ex', 'E', 'EXAMPLENAME', '1EX', '']) {
      expect(problemsOf(specText(prefix, ['EX-001 One', 'EX-1 Malformed', 'EX-001 Again']))).toEqual([{ type: 'bad-prefix', subject: `"${prefix}"`, at: `${FILE}:2:9`, detail }]);
    }
  });

  test('a prefix two specs share is reported at the second', () => {
    const root = makeProject({ 'specs/a.md': specText('EX', ['EX-001 One']), 'specs/b.md': specText('EX', ['EX-002 Two']), 'src/a.test.ts': "test('EX-001 EX-002', () => {});\n" });
    expect(runCheck(root).problems).toEqual([{ type: 'bad-prefix', subject: '"EX"', location: { file: 'specs/b.md', line: 2, column: 9 }, detail: 'specs/a.md has this prefix too' }]);
  });
});

describe('TRACE-004: definitions come only from level-3 headings', () => {
  test('ignores IDs in text and lists, and takes none from a heading of another level', () => {
    const text = [
      '# Example',
      'prefix: EX',
      '',
      'EX-001 is mentioned here.',
      '',
      '## EX-002 A group',
      '',
      '### EX-003 The first',
      'It goes on, as EX-004 does.',
      '- EX-005: a list item.',
      '',
      '#### EX-006 Too deep',
      '',
      '### Notes on version 2',
      '',
      '### EX-007 The second ###',
      '',
    ].join('\n');
    expect(entriesOf(text)).toEqual(['EX-003 active 8:5', 'EX-007 active 16:5']);
  });

  test('a heading of another level that starts with one of the spec’s IDs is reported', () => {
    const detail = 'a requirement is a heading of level 3, such as ### EX-001 Title';
    expect(problemsOf(`${specText('EX', ['EX-001 One'])}#### EX-002 Two\n## EX-003 Three\n`)).toEqual([
      { type: 'malformed', subject: '"EX-002"', at: `${FILE}:5:6`, detail },
      { type: 'malformed', subject: '"EX-003"', at: `${FILE}:6:4`, detail },
    ]);
  });

  test('ignores headings inside HTML comments and fenced code of both kinds', () => {
    const text = specText('EX', [
      'EX-001 Real',
      'EX-002 Real <!-- a comment that starts mid-line',
      'EX-003 Inside the comment',
    ]).concat('-->\n```text\n### EX-004 In a fence\n```\n~~~\n### EX-005 In a tilde fence\n```\n### EX-006 Still in it\n~~~\n### EX-007 Real\n');
    expect(entriesOf(text)).toEqual(['EX-001 active 4:5', 'EX-002 active 5:5', 'EX-007 active 16:5']);
  });

  test('a comment marker inside a code span, or one never closed, hides nothing', () => {
    const text = specText('EX', ['EX-001 The `<!--` marker', 'EX-002 Also ``a ` <!-- inside`` it', 'EX-003 A stray ` and <!-- a real comment --> here', 'EX-004 An unclosed <!-- is text', 'EX-005 Real']);
    expect(entriesOf(text).map((entry) => entry.slice(0, 6))).toEqual(['EX-001', 'EX-002', 'EX-003', 'EX-004', 'EX-005']);
  });

  test('ignores a trailing carriage return', () => {
    const spec = parse(specText('EX', ['EX-001 One', 'EX-002 (removed)']).replaceAll('\n', '\r\n'));
    expect([spec.prefix, ...spec.entries.map((entry) => entry.state)]).toEqual(['EX', 'active', 'removed']);
  });
});

describe('TRACE-005: a heading says whether its requirement is removed or planned', () => {
  test('the marks asf writes, and no other words', () => {
    const spec = parse(specText('EX', ['EX-001 Active', 'EX-002 (removed)', 'EX-003 Later · planned', 'EX-004 Later · planned → GH-12', 'EX-005 A planned route', 'EX-006 What (removed) means']));
    expect(spec.entries.map((entry) => [entry.rawId, entry.state, entry.key])).toEqual([
      ['EX-001', 'active', null],
      ['EX-002', 'removed', null],
      ['EX-003', 'planned', null],
      ['EX-004', 'planned', 'GH-12'],
      ['EX-005', 'active', null],
      ['EX-006', 'active', null],
    ]);
  });

  test('removed requirements need no coverage', () => {
    const report = runCheck(makeProject({ [FILE]: specText('EX', ['EX-001 One', 'EX-002 (removed)']), 'src/a.test.ts': "test('EX-001', () => {});\n" }));
    expect(report.problems).toEqual([]);
    expect(report.activeRequirements).toBe(1);
  });
});

describe('TRACE-006: malformed IDs in headings are reported', () => {
  test('each form is reported at its ID, another spec’s prefix included', () => {
    const detail = 'a requirement ID in this spec must be EX- followed by exactly three digits';
    expect(problemsOf(specText('EX', ['EX-001 Well formed', 'EX-1 Too few', 'EX-0001 Too many', 'ex-001 Lower case', 'EX 001 A space', 'EX001 No hyphen', 'OTHER-001 Another prefix', 'EX-1 (removed)']))).toEqual(
      ['EX-1', 'EX-0001', 'ex-001', 'EX 001', 'EX001', 'OTHER-001', 'EX-1'].map((id, index) => ({ type: 'malformed', subject: `"${id}"`, at: `${FILE}:${index + 5}:5`, detail })),
    );
  });
});

describe('TRACE-007: an ID defined more than once is reported with every line', () => {
  test('two, three, and one of them removed', () => {
    expect(problemsOf(specText('EX', ['EX-001 One', 'EX-002 Two', 'EX-001 Again', 'EX-002 (removed)', 'EX-002 Again']))).toEqual([
      { type: 'duplicate-id', subject: 'EX-001', at: `${FILE}:4:5`, detail: 'defined 2 times, on lines 4 and 6' },
      { type: 'duplicate-id', subject: 'EX-002', at: `${FILE}:5:5`, detail: 'defined 3 times, on lines 5, 7 and 8' },
    ]);
  });
});

describe('TRACE-008: a spec with no requirements is reported', () => {
  test('no entries, or only malformed ones', () => {
    const none = { type: 'no-requirements', subject: 'example', at: `${FILE}:1:1`, detail: 'spec defines no requirements' };
    expect(problemsOf(specText('EX', []))).toEqual([none]);
    expect(problemsOf(specText('EX', ['EX-1 Malformed'])).at(-1)).toEqual(none);
  });
});

describe('INSPECT-013: each requirement text, read as the check reads it', () => {
  const fixture = fs.readFileSync(path.join(import.meta.dirname, '__fixtures__/requirement-text/example.md'), 'utf8');
  const parsed = parse(fixture);
  const textOf = (id: string) => requirementText(fixture, parsed.entries.find((entry) => entry.rawId === id)!);

  test('the lines under the heading are joined with single spaces', () => {
    expect(textOf('EX-001')).toBe('One line.');
    expect(textOf('EX-002')).toBe('Continued on more lines, and a tab.');
    expect(textOf('EX-003')).toBe('After a blank line.');
  });

  test('a blank line, a list, a table, a heading and a fence each end it', () => {
    expect(['EX-004', 'EX-005', 'EX-006', 'EX-007', 'EX-008'].map(textOf)).toEqual(['Before a blank line.', 'Before a list.', 'Before a table.', 'Before a heading.', 'Before a fence.']);
  });

  test('comments are blanked as parseSpec blanks them, and a removed one has no text', () => {
    expect(textOf('EX-009')).toBe('Has a comment and goes on.');
    expect(textOf('EX-010')).toBe('');
    expect(parsed.entries).toHaveLength(10);
  });
});
