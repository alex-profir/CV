import { describe, expect, test } from 'vitest';
import { runCheck } from '../src/check.ts';
import { prefixOf } from '../src/ids.ts';
import { makeProject, specText } from './helpers/project.ts';

const EXAMPLE = specText('EX', ['EX-001 One', 'EX-002 (removed)', 'EX-003 Three · planned']);
const COVERAGE = "test('EX-001', () => {});\n";

function report(files: Record<string, string>) {
  return runCheck(makeProject({ 'specs/example.md': EXAMPLE, 'src/covered.test.ts': COVERAGE, ...files })).problems.map(
    ({ type, subject, location, detail }) => `${location.file}:${location.line}:${location.column} ${type} ${subject}: ${detail}`,
  );
}

const col = (line: string, text: string) => line.indexOf(text) + 1;

describe('TRACE-009: an ID is its spec’s prefix, a hyphen and three digits', () => {
  test('reads the prefix of an ID, and nothing else as one', () => {
    expect(prefixOf('EX-003')).toBe('EX');
    expect(prefixOf('PREFIX1234-029')).toBe('PREFIX1234');
    for (const text of ['EX-03', 'EX-0003', 'ex-003', 'E-003', '1EX-003', 'EX-003x', 'EX_003', 'PREFIX12345-001', 'EX-003 ', '']) expect(prefixOf(text), text).toBeNull();
  });

  test('the same number in two specs gives two requirements', () => {
    const lines = report({ 'specs/other.md': specText('OTHER', ['OTHER-001 One']) });
    expect(lines).toEqual(['specs/other.md:4:5 uncovered OTHER-001: no test references this requirement']);
  });
});

describe('TRACE-016: references to requirements that do not exist are reported', () => {
  test('from a test title, a group title and a data-req value', () => {
    const inTest = "test('covers EX-009', () => {});";
    const inGroup = "describe('MISSING-001', () => { test('x', () => {}); });";
    const inUi = 'export const A = () => <div data-req="EX-009 MISSING-001" />;';
    expect(report({ 'src/a.test.ts': inTest, 'src/b.test.ts': inGroup, 'src/A.tsx': inUi })).toEqual([
      `src/A.tsx:1:${col(inUi, 'EX-009')} unknown-reference EX-009: its spec defines no such requirement`,
      `src/A.tsx:1:${col(inUi, 'MISSING')} unknown-reference MISSING-001: no spec has the prefix MISSING`,
      `src/a.test.ts:1:${col(inTest, 'EX-009')} unknown-reference EX-009: its spec defines no such requirement`,
      `src/b.test.ts:1:${col(inGroup, 'MISSING')} unknown-reference MISSING-001: no spec has the prefix MISSING`,
    ]);
  });
});

describe('TRACE-017: references to removed requirements are reported', () => {
  test('from a test title, a group title and a data-req value', () => {
    const inTest = "test('EX-002', () => {});";
    const inGroup = "describe('group EX-002', () => {});";
    const inUi = "export const props = { 'data-req': 'EX-002' };";
    expect(report({ 'src/a.test.ts': inTest, 'src/b.test.ts': inGroup, 'src/props.ts': inUi })).toEqual([
      `src/a.test.ts:1:${col(inTest, 'EX')} removed-reference EX-002: this requirement was removed`,
      `src/b.test.ts:1:${col(inGroup, 'EX')} removed-reference EX-002: this requirement was removed`,
      `src/props.ts:1:${col(inUi, 'EX')} removed-reference EX-002: this requirement was removed`,
    ]);
  });
});

describe('TRACE-018: malformed references are reported', () => {
  const detail = 'not a requirement ID of the form PREFIX-###';

  test('in titles and tags, when they start with a spec’s prefix and a number', () => {
    const tokens = ['EX-1', 'EX-0001', 'EX-001x', 'EX-001-b', 'ex-001'];
    const titles = tokens.map((token) => `test('title ${token}', () => {});`);
    const tags = tokens.map((token) => `test('tagged', { tags: ['${token}'] }, () => {});`);
    expect(report({ 'src/tags.test.ts': tags.join('\n'), 'src/titles.test.ts': titles.join('\n') })).toEqual([
      ...tokens.map((token, i) => `src/tags.test.ts:${i + 1}:${col(tags[i]!, `'${token}'`) + 1} malformed "${token}": ${detail}`),
      ...tokens.map((token, i) => `src/titles.test.ts:${i + 1}:${col(titles[i]!, token)} malformed "${token}": ${detail}`),
    ]);
  });

  test('other words in a title are no reference, a checksum’s name and a ticket’s key included', () => {
    expect(report({ 'src/a.test.ts': "test('SHA-256 of UTF-8 text at EX001 and OTHER-1, 10-100 and GH-123', () => {});" })).toEqual([]);
  });

  test('in data-req values, where every value is one, an empty one and a bare attribute included', () => {
    const malformed = 'export const A = () => <div data-req="EX-001 ex-003" />;';
    const empty = 'export const B = () => <div data-req="" />;';
    const bare = 'export const C = () => <div data-req />;';
    expect(report({ 'src/A.tsx': malformed, 'src/B.tsx': empty, 'src/C.tsx': bare })).toEqual([
      `src/A.tsx:1:${col(malformed, 'ex-003')} malformed "ex-003": ${detail}`,
      `src/B.tsx:1:${col(empty, '""') + 1} malformed "": ${detail}`,
      `src/C.tsx:1:${col(bare, 'data-req')} malformed "": ${detail}`,
    ]);
  });

  test('a malformed reference does not stop a valid one on the same test from counting', () => {
    const line = "test('EX-01 and EX-001', () => {});";
    expect(report({ 'src/covered.test.ts': line })).toEqual([`src/covered.test.ts:1:${col(line, 'EX')} malformed "EX-01": ${detail}`]);
  });
});

describe('TRACE-019: references to planned requirements are valid', () => {
  test('in a test and in data-req', () => {
    expect(report({ 'src/a.test.ts': "test('EX-003', () => {});", 'src/A.tsx': 'export const A = () => <div data-req="EX-003" />;' })).toEqual([]);
  });
});
