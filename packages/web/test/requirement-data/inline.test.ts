// A requirement's text as a tree of inline nodes, never markup (inspector research
// R7). The fixture holds every form today's specs use, and the edge cases
// around them.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { parseInline } from '../../scripts/requirements/inline.ts';

const CASES = new Map(
  fs
    .readFileSync(path.join(import.meta.dirname, '__fixtures__/inline.md'), 'utf8')
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => [line.slice(0, line.indexOf(': ')), line.slice(line.indexOf(': ') + 2)] as const),
);

// Where each requirement is defined. PAGE-018 was removed, so it has no place.
const PLACES = new Map([
  ['PAGE-001', { area: 'cv-page', line: 401 }],
  ['SHELL-011', { area: 'os-shell', line: 511 }],
  ['SHELL-013', { area: 'os-shell', line: 513 }],
  ['SHELL-016', { area: 'os-shell', line: 516 }],
  ['SHELL-018', { area: 'os-shell', line: 518 }],
]);

const CONTEXT = { file: 'specs/os-shell.md', places: PLACES };

const parse = (name: string) => {
  const text = CASES.get(name);
  if (text === undefined) throw new Error(`no case ${name}`);
  return parseInline(text, CONTEXT);
};

const text = (value: string) => ({ kind: 'text', text: value });
const ref = (area: string, id: string, line: number) => ({ kind: 'ref', area, id, line });

// Every node of a tree, depth first.
function nodesOf(nodes: unknown[]): Record<string, unknown>[] {
  return nodes.flatMap((node) => {
    const record = node as Record<string, unknown>;
    return [record, ...(Array.isArray(record.children) ? nodesOf(record.children) : [])];
  });
}

describe('INSPECT-007: code, emphasis, links and references in a requirement text', () => {
  test('plain text is one text node', () => {
    expect(parse('plain')).toEqual([text('Plain text with no marks.')]);
  });

  test('code spans, with longer backtick runs holding backticks', () => {
    expect(parse('code')).toEqual([
      text('The command '),
      { kind: 'code', text: 'ls -la' },
      text(' and '),
      { kind: 'code', text: 'a `tick` inside' },
      text(' and '),
      { kind: 'code', text: '`edge`' },
      text('.'),
    ]);
  });

  test('strong, em with either mark, and struck text', () => {
    expect(parse('strong')).toEqual([text('Some '), { kind: 'strong', children: [text('strong')] }, text(' words.')]);
    expect(parse('em-star')).toEqual([text('An '), { kind: 'em', children: [text('emphasized')] }, text(' word.')]);
    expect(parse('em-underscore')).toEqual([text('An '), { kind: 'em', children: [text('emphasized')] }, text(' word, but snake_case_words stay.')]);
    expect(parse('struck')).toEqual([text('A '), { kind: 's', children: [text('struck')] }, text(' word.')]);
  });

  test('http and https links', () => {
    expect(parse('https')).toEqual([text('See '), { kind: 'link', href: 'https://example.com/guide?a=1', children: [text('the guide')] }, text('.')]);
    expect(parse('http')).toEqual([text('See '), { kind: 'link', href: 'http://example.com/old', children: [text('the old guide')] }, text('.')]);
  });

  test("relative links are files in the repository, resolved from the spec's folder", () => {
    expect(parse('file')).toEqual([text('As '), { kind: 'file', path: 'docs/notes/os-shell/contracts/shell.md', children: [text('the shell contract')] }, text(' sets.')]);
    expect(parse('file-anchor')).toEqual([text('As '), { kind: 'file', path: 'specs/cv-page.md', children: [text("the CV page's spec")] }, text(' proposes.')]);
  });

  test('other schemes, and a path out of the repository, stay text as written', () => {
    expect(parse('mailto')).toEqual([text('Write to [the owner](mailto:owner@example.com).')]);
    expect(parse('javascript')).toEqual([text('Not [a link](javascript:alert(1)).')]);
    expect(parse('escape')).toEqual([text('Not [out](../../etc/passwd) of the repository.')]);
  });

  test('an ID names the requirement of that ID, in any spec, except inside code', () => {
    expect(parse('references')).toEqual([text('It MUST meet '), ref('cv-page', 'PAGE-001', 401), text(' (as '), ref('os-shell', 'SHELL-013', 513), text(' does).')]);
    expect(parse('reference-list')).toEqual([
      text('As '),
      ref('os-shell', 'SHELL-011', 511),
      text(', '),
      ref('os-shell', 'SHELL-016', 516),
      text(' to '),
      ref('os-shell', 'SHELL-018', 518),
      text(' and '),
      { kind: 'code', text: 'SHELL-013' },
      text(' do.'),
    ]);
  });

  test('an ID no spec defines, or a removed one, stays text', () => {
    expect(parse('unknown')).toEqual([text('As NONE-001, PAGE-099 and PAGE-0011 set.')]);
    expect(parse('removed')).toEqual([text('As PAGE-018 set before.')]);
  });

  test('marks nest, and links hold marks', () => {
    expect(parse('nested')).toEqual([
      text('Some '),
      { kind: 'strong', children: [text('bold with '), { kind: 'em', children: [text('em')] }, text(' and '), { kind: 'code', text: 'code' }] },
      text(' words, and '),
      { kind: 'em', children: [text('em with '), { kind: 'strong', children: [text('bold')] }] },
      text('.'),
    ]);
    expect(parse('link-marks')).toEqual([
      text('See '),
      { kind: 'link', href: 'https://example.com/', children: [text('the '), { kind: 'strong', children: [text('bold')] }, text(' guide')] },
      text('.'),
    ]);
  });

  test('unclosed marks and brackets with no address stay text', () => {
    expect(parse('unclosed')).toEqual([text(CASES.get('unclosed')!)]);
    expect(parse('brackets')).toEqual([text(CASES.get('brackets')!)]);
  });

  test('the result is plain data: no HTML string, and every node is one of the six kinds', () => {
    for (const name of CASES.keys()) {
      const nodes = parse(name);
      expect(JSON.parse(JSON.stringify(nodes))).toEqual(nodes);
      for (const node of nodesOf(nodes)) {
        expect(['text', 'code', 'strong', 'em', 's', 'link', 'file', 'ref']).toContain(node.kind);
        expect(Object.keys(node).some((key) => /html/i.test(key))).toBe(false);
      }
    }
  });
});
