import { headerValues } from '../../traceability/src/plans.ts';

// What a branch says about its design: the value of a plan's `design:` line,
// or of a `Design:` line in a commit message (docs/rules.md, Design gate).
export type Declaration =
  | { kind: 'design'; key: string } // design/<key>/review.md
  | { kind: 'small'; reason: string } // small adjustment, <reason>
  | { kind: 'none'; reason: string } // none, <reason>
  | { kind: 'invalid'; text: string }; // anything else, a missing reason included

export function parseDeclaration(text: string): Declaration {
  const value = text.trim();
  const key = /^design\/([\w-][\w.-]*)\/review\.md$/.exec(value)?.[1];
  if (key !== undefined) return { kind: 'design', key };
  const small = /^small adjustment,\s*(\S.*)$/.exec(value)?.[1];
  if (small !== undefined) return { kind: 'small', reason: small };
  const none = /^none,\s*(\S.*)$/.exec(value)?.[1];
  if (none !== undefined) return { kind: 'none', reason: none };
  return { kind: 'invalid', text: value };
}

// The header lines the check reads from an asf plan. `design` keeps every
// `design:` line; `approved` is '' when there is none.
export function planHeader(text: string): { design: string[]; approved: string } {
  return { design: headerValues(text, 'design'), approved: headerValues(text, 'approved').at(-1) ?? '' };
}

// The values of the `Design: ` lines in commit messages.
export function messageDeclarations(messages: string): string[] {
  return messages.split(/\r?\n/).flatMap((line) => /^Design: (.*)$/.exec(line)?.[1] ?? []);
}
