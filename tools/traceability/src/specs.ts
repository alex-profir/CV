import { PREFIX } from './ids.ts';
import type { State } from './ids.ts';
import type { Location, Problem } from './report.ts';

export type RequirementEntry = {
  // The ID as written, such as `TERM-056`.
  rawId: string;
  wellFormed: boolean;
  state: State;
  // The work a planned requirement waits for, when it names one.
  key: string | null;
  location: Location;
};

// A spec, `specs/<area>.md`, in asf's format: a title, `prefix:` and other
// header lines, and one level-3 heading per requirement.
export type Spec = {
  area: string;
  file: string;
  title: string | null;
  // Null when it's missing or not a prefix.
  prefix: string | null;
  prefixText: string | null;
  prefixLocation: Location;
  entries: RequirementEntry[];
  // Headings of another level that start with one of the spec's own IDs.
  misplaced: { rawId: string; location: Location }[];
};

export type Requirement = {
  area: string;
  id: string;
  state: State;
  definitions: RequirementEntry[];
};

const HEADING = /^(#{1,6})[ \t]+(.*?)[ \t]*#*[ \t]*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const REMOVED = /^\(removed\)$/;
const PLANNED = /·[ \t]*planned(?:[ \t]*→[ \t]*(\S+))?$/;

// The index just after the code span whose opening backtick run starts at
// `start`: after the next run of the same length on the line. A run with no
// match is plain backticks, and ends where it does.
function codeSpanEnd(line: string, start: number): number {
  let open = start;
  while (line[open] === '`') open += 1;
  for (let at = open; at < line.length; ) {
    const next = line.indexOf('`', at);
    if (next === -1) break;
    let end = next;
    while (line[end] === '`') end += 1;
    if (end - next === open - start) return end;
    at = end;
  }
  return open;
}

// Replaces HTML comments and fenced code blocks with spaces, keeping every
// line and column where it was. Comments may start mid-line and span lines.
// A `<!--` inside a code span, or one that's never closed, is plain text, so
// it can't hide the rest of the spec.
function blankCommentsAndFences(lines: string[]): string[] {
  let fence: string | null = null;
  // Where the open comment ends: the line, and the column after its `-->`.
  let commentEnd: { line: number; column: number } | null = null;
  const findCommentEnd = (line: number, column: number) => {
    for (let index = line; index < lines.length; index++) {
      const end = lines[index]!.indexOf('-->', index === line ? column : 0);
      if (end !== -1) return { line: index, column: end + 3 };
    }
    return null;
  };

  return lines.map((line, index) => {
    if (fence !== null) {
      const closing = FENCE.exec(line)?.[1];
      if (closing !== undefined && closing[0] === fence[0] && closing.length >= fence.length && line.trim() === closing) {
        fence = null;
      }
      return ' '.repeat(line.length);
    }
    let at = 0;
    if (commentEnd !== null) {
      if (commentEnd.line > index) return ' '.repeat(line.length);
      at = commentEnd.column;
      commentEnd = null;
    } else {
      const opening = FENCE.exec(line)?.[1];
      if (opening !== undefined) {
        fence = opening;
        return ' '.repeat(line.length);
      }
    }
    let result = ' '.repeat(at);
    while (at < line.length) {
      const tick = line.indexOf('`', at);
      const start = line.indexOf('<!--', at);
      if (start === -1 || (tick !== -1 && tick < start)) {
        const stop = tick === -1 ? line.length : codeSpanEnd(line, tick);
        result += line.slice(at, stop);
        at = stop;
        continue;
      }
      const end = findCommentEnd(index, start + 2);
      if (end === null) {
        result += line.slice(at, start + 4);
        at = start + 4;
      } else if (end.line === index) {
        result += line.slice(at, start) + ' '.repeat(end.column - start);
        at = end.column;
      } else {
        result += line.slice(at, start) + ' '.repeat(line.length - start);
        commentEnd = end;
        at = line.length;
      }
    }
    return result;
  });
}

// A spec's lines without their line endings.
function linesOf(text: string): string[] {
  return text.split('\n').map((line) => (line.endsWith('\r') ? line.slice(0, -1) : line));
}

// A heading's ID as written: an ID of any prefix, or the spec's own prefix in
// any case and then a number. Null for any other heading.
function rawIdOf(heading: string, prefix: string | null): string | null {
  const own = prefix === null ? null : new RegExp(`^${prefix}[^A-Za-z0-9]?\\d[A-Za-z0-9_-]*`, 'i').exec(heading);
  return (own ?? /^[A-Z][A-Z0-9]{1,9}-\d[A-Za-z0-9_-]*/.exec(heading))?.[0] ?? null;
}

export function parseSpec(area: string, file: string, text: string): Spec {
  const lines = blankCommentsAndFences(linesOf(text));

  // The header: the lines after the title, up to the first blank one.
  const titleIndex = lines.findIndex((line) => HEADING.test(line));
  const heading = titleIndex === -1 ? null : HEADING.exec(lines[titleIndex]!)!;
  const title = heading !== null && heading[1] === '#' && heading[2] !== '' ? heading[2]! : null;
  let prefixText: string | null = null;
  let prefixLocation: Location = { file, line: 1, column: 1 };
  for (let index = titleIndex + 1; index < lines.length && lines[index]!.trim() !== ''; index++) {
    const match = /^prefix:[ \t]*/.exec(lines[index]!);
    if (match === null) continue;
    prefixText = lines[index]!.slice(match[0].length).trim();
    prefixLocation = { file, line: index + 1, column: match[0].length + 1 };
  }
  const prefix = prefixText !== null && PREFIX.test(prefixText) ? prefixText : null;

  const entries: RequirementEntry[] = [];
  const misplaced: Spec['misplaced'] = [];
  lines.forEach((line, index) => {
    const heading = HEADING.exec(line);
    if (heading === null) return;
    const rest = heading[2]!;
    const rawId = rawIdOf(rest, prefix);
    if (rawId === null) return;
    const location = { file, line: index + 1, column: line.indexOf(rest) + 1 };
    if (heading[1] !== '###') {
      if (prefix !== null && rawId.startsWith(`${prefix}-`)) misplaced.push({ rawId, location });
      return;
    }
    const name = rest.slice(rawId.length).trim();
    const planned = PLANNED.exec(name);
    entries.push({
      rawId,
      wellFormed: prefix !== null && new RegExp(`^${prefix}-\\d{3}$`).test(rawId),
      state: REMOVED.test(name) ? 'removed' : planned !== null ? 'planned' : 'active',
      key: planned?.[1] ?? null,
      location,
    });
  });

  return { area, file, title, prefix, prefixText, prefixLocation, entries, misplaced };
}

// Which state wins when an ID is defined more than once, which is a problem of
// its own: the one that asks most of the tests.
const WEIGHT: Record<State, number> = { removed: 0, planned: 1, active: 2 };

// Well-formed entries grouped by ID, in file order.
export function requirementsOf(spec: Spec): Requirement[] {
  const byId = new Map<string, Requirement>();
  for (const entry of spec.entries) {
    if (!entry.wellFormed) continue;
    const requirement = byId.get(entry.rawId) ?? { area: spec.area, id: entry.rawId, state: 'removed', definitions: [] };
    byId.set(entry.rawId, requirement);
    requirement.definitions.push(entry);
    if (WEIGHT[entry.state] > WEIGHT[requirement.state]) requirement.state = entry.state;
  }
  return [...byId.values()];
}

// The definition that gives a requirement its state: its heading, for a
// problem or a link.
export function definitionOf(requirement: Requirement): RequirementEntry {
  return requirement.definitions.find((entry) => entry.state === requirement.state)!;
}

function listLines(lines: number[]): string {
  return lines.length === 2 ? `${lines[0]} and ${lines[1]}` : `${lines.slice(0, -1).join(', ')} and ${lines.at(-1)}`;
}

// A spec with no valid prefix gets that one problem: its IDs can't be told
// apart from other headings. `requirements` is requirementsOf(spec).
export function specProblems(spec: Spec, requirements: Requirement[]): Problem[] {
  if (spec.prefix === null) {
    return [
      {
        type: 'bad-prefix',
        subject: `"${spec.prefixText ?? ''}"`,
        location: spec.prefixLocation,
        detail: spec.prefixText === null ? 'spec has no prefix: line under its title' : 'a prefix is 2 to 10 capitals or digits, a capital first',
      },
    ];
  }

  const problems: Problem[] = spec.entries
    .filter((entry) => !entry.wellFormed)
    .map((entry) => ({
      type: 'malformed',
      subject: `"${entry.rawId}"`,
      location: entry.location,
      detail: `a requirement ID in this spec must be ${spec.prefix}- followed by exactly three digits`,
    }));
  for (const { rawId, location } of spec.misplaced) problems.push({ type: 'malformed', subject: `"${rawId}"`, location, detail: `a requirement is a heading of level 3, such as ### ${spec.prefix}-001 Title` });
  for (const { id, definitions } of requirements) {
    if (definitions.length < 2) continue;
    problems.push({
      type: 'duplicate-id',
      subject: id,
      location: definitions[0]!.location,
      detail: `defined ${definitions.length} times, on lines ${listLines(definitions.map((entry) => entry.location.line))}`,
    });
  }
  if (requirements.length === 0) {
    problems.push({ type: 'no-requirements', subject: spec.area, location: { file: spec.file, line: 1, column: 1 }, detail: 'spec defines no requirements' });
  }
  return problems;
}

const LIST_ITEM = /^(?:[-*+]|\d+[.)])(?:[ \t]|$)/;

// A requirement's text (docs/notes/inspector/research.md R6): the first
// paragraph under its heading, joined with single spaces. A blank line, a list
// item, a table, a heading or a fence ends it. Comments and fences are blanked
// as parseSpec blanks them: a line a comment blanks whole is passed over.
export function requirementText(text: string, entry: RequirementEntry): string {
  const original = linesOf(text);
  const lines = blankCommentsAndFences(original);
  const parts: string[] = [];
  for (let index = entry.location.line; index < lines.length; index++) {
    const trimmed = lines[index]!.trim();
    if (trimmed === '') {
      if (FENCE.test(original[index]!) || (original[index]!.trim() === '' && parts.length > 0)) break;
      continue;
    }
    if (LIST_ITEM.test(trimmed) || trimmed.startsWith('|') || HEADING.test(trimmed)) break;
    parts.push(trimmed);
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}
