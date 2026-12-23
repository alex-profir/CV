import type { Location, Problem } from './report.ts';

// An ID-like piece of text found in a test file or UI source.
export type Token = { text: string; location: Location };

export type State = 'active' | 'planned' | 'removed';

// What a reference can name: each well-formed ID of every spec with its state,
// and the specs' prefixes. `complete` is false when a spec can't be read or
// has no valid prefix, so an unknown prefix may be that spec's.
export type SpecTargets = { ids: Map<string, State>; prefixes: Set<string>; complete: boolean };

export const PREFIX = /^[A-Z][A-Z0-9]{1,9}$/;
const ID = /^([A-Z][A-Z0-9]{1,9})-\d{3}$/;

// Prefixes of names with the same form that are no requirement's: a checksum
// such as SHA-256, and a ticket's key such as GH-123.
const NOT_PREFIXES = new Set(['SHA', 'GH']);

// A run of letters, digits, `-` and `_`. Anything else ends a token.
const RUN = /[\p{L}\p{N}_-]+/gu;

// The prefix of a requirement ID such as `TERM-056`, or null when the text
// isn't one.
export function prefixOf(text: string): string | null {
  return ID.exec(text)?.[1] ?? null;
}

// Every run of `text` that is an ID, or that starts as one of `prefixes`' does
// in any letter case (`TERM-56`, `term-056`),
// in order of position.
export function findTokens(text: string, prefixes: ReadonlySet<string> = new Set()): { text: string; index: number }[] {
  const tokens = [];
  for (const match of text.matchAll(RUN)) {
    const prefix = prefixOf(match[0]);
    const started = /^([a-z][a-z0-9]*)-\d/i.exec(match[0])?.[1]?.toUpperCase();
    if ((prefix !== null && !NOT_PREFIXES.has(prefix)) || (started !== undefined && prefixes.has(started))) tokens.push({ text: match[0], index: match.index });
  }
  return tokens;
}

// The problem with a reference, or null when it's valid (docs/notes/traceability/data-model.md,
// Reference). A planned requirement is a valid target.
export function referenceProblem(text: string, location: Location, targets: SpecTargets): Problem | null {
  const prefix = prefixOf(text);
  if (prefix === null) {
    return { type: 'malformed', subject: `"${text}"`, location, detail: 'not a requirement ID of the form PREFIX-###' };
  }
  const state = targets.ids.get(text);
  if (state === 'removed') return { type: 'removed-reference', subject: text, location, detail: 'this requirement was removed' };
  if (state !== undefined) return null;
  if (targets.prefixes.has(prefix)) return { type: 'unknown-reference', subject: text, location, detail: 'its spec defines no such requirement' };
  // The spec's own problem already fails the check.
  if (!targets.complete) return null;
  return { type: 'unknown-reference', subject: text, location, detail: `no spec has the prefix ${prefix}` };
}

// One piece per whitespace-separated value. An empty or blank value is one
// empty piece, so it's reported as malformed.
export function splitDataReq(value: string): { text: string; index: number }[] {
  const pieces = [...value.matchAll(/\S+/g)].map((match) => ({ text: match[0], index: match.index }));
  return pieces.length > 0 ? pieces : [{ text: '', index: 0 }];
}
