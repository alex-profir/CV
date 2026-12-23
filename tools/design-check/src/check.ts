// Whether a branch that changes what a visitor can see has a design the owner
// signed, or says why it needs none (docs/rules.md, Design gate). It starts
// from the difference with `main`, uncommitted and untracked files included,
// so a branch can't pass by saying nothing.
import fs from 'node:fs';
import path from 'node:path';
import { type Git, gitIn } from '../../local-verify/src/git.ts';
import { messageDeclarations, parseDeclaration, planHeader } from './declare.ts';

// What a visitor can see: components, styles, shaders, icons, the site's
// words, the design tokens, and the plain `.ts` files that decide how the
// editor, the Terminal's output and the PDF look.
export const VISIBLE = [
  'packages/web/src/**/*.{tsx,css,svg,wgsl}',
  'packages/web/src/**/{text,words}.ts',
  'packages/web/src/**/*-text.ts',
  'packages/web/src/apps/playground/engine/theme.ts',
  'packages/web/src/apps/terminal/shell/site-commands.ts',
  'packages/web/scripts/cv-pdf.ts',
  'packages/tokens/{penpot,motion}/tokens.json',
];

const PLAN = 'work/*/plan.md';
const BACKLOG = 'docs/backlog.md';

const REVIEW_LINES = [
  { pattern: /^\*\*Status\*\*: Approved\s*$/m, line: '**Status**: Approved' },
  { pattern: /^\*\*Signed\*\*: \S.*, \d{4}-\d{2}-\d{2}\s*$/m, line: '**Signed**: <name>, <YYYY-MM-DD>' },
  { pattern: /^\*\*Mockup\*\*: \S.*$/m, line: '**Mockup**: <link or path>' },
];

const matches = (file: string, glob: string) => path.posix.matchesGlob(file, glob);

function read(root: string, file: string): string | null {
  try {
    return fs.readFileSync(path.join(root, file), 'utf8');
  } catch {
    return null;
  }
}

// What is missing from `design/<key>/`.
function reviewProblems(root: string, key: string): string[] {
  const dir = `design/${key}`;
  const review = read(root, `${dir}/review.md`);
  if (review === null) return [`${dir}/review.md does not exist`];
  const problems = REVIEW_LINES.filter(({ pattern }) => !pattern.test(review)).map(({ line }) => `${dir}/review.md: no line "${line}"`);
  if (read(root, `${dir}/wireframes.md`) === null) problems.push(`${dir}/wireframes.md does not exist`);
  const exports = fs.existsSync(path.join(root, dir, 'exports')) ? fs.readdirSync(path.join(root, dir, 'exports'), { recursive: true, encoding: 'utf8' }).map((file) => `exports/${file}`) : [];
  if (!exports.some((file) => matches(file, 'exports/*.png'))) problems.push(`${dir}/exports has no .png`);
  // A review may name a set, such as `exports/phone-*.png`.
  for (const named of new Set(review.match(/exports\/[^\s`'"()[\]|]+?\.png/g))) {
    if (!exports.some((file) => file === named || matches(file, named))) problems.push(`${dir}/review.md: names ${named}, which does not exist`);
  }
  return problems;
}

// The rows of a Markdown table, its separator left out.
const rows = (text: string) => text.split(/\r?\n/).filter((line) => line.startsWith('|') && !/^[|\s:-]+$/.test(line));

// The commit that gave a plan the approval it has now and the plan's path then,
// or null when that isn't committed: the oldest one whose header holds the same
// line. So taking the line out and putting it back is no new approval, and
// neither is quoting it elsewhere in the plan. Moving the plan is none either:
// when that commit deleted a plan with the same line, the approval is that
// plan's. Two plans can be approved on one day, so one with the same design
// comes first.
function approvalCommit(git: Git, plan: string, approved: string): { commit: string; plan: string } | null {
  const commit = git.commitsOf(plan).findLast((entry) => planHeader(git.fileAt(entry, plan) ?? '').approved === approved);
  if (commit === undefined) return null;
  const design = planHeader(git.fileAt(commit, plan) ?? '').design.join('\n');
  const moved = git
    .deletedIn(commit)
    .filter((file) => matches(file, PLAN))
    .map((file) => ({ file, header: planHeader(git.fileAt(`${commit}^`, file) ?? '') }))
    .filter(({ header }) => header.approved === approved);
  const from = moved.find(({ header }) => header.design.join('\n') === design) ?? moved[0];
  return from === undefined ? { commit, plan } : approvalCommit(git, from.file, approved);
}

// Whether an approved plan and its design are still what was approved.
function approvalProblems(git: Git, plan: string, header: ReturnType<typeof planHeader>): string[] {
  const approval = approvalCommit(git, plan, header.approved);
  if (approval === null) return [`${plan}: the approval is not committed`];
  const then = planHeader(git.fileAt(approval.commit, approval.plan) ?? '').design;
  if (then.join('\n') !== header.design.join('\n')) return [`${plan}: the design: line changed after the approval`];
  const dirs = header.design.map(parseDeclaration).flatMap((entry) => (entry.kind === 'design' ? [`design/${entry.key}/`] : []));
  if (dirs.length === 0) return [];
  const changed = git.changedSince(approval.commit);
  if ('error' in changed) return [`${plan}: git diff failed: ${changed.error}`];
  return changed.files.filter((file) => dirs.some((dir) => file.startsWith(dir))).map((file) => `${plan}: ${file} differs from the design that was approved`);
}

export function checkDesign(root: string, env: NodeJS.ProcessEnv): { problems: string[] } | { error: string } {
  const git = gitIn(root, env);
  const base = git.mergeBase();
  if (base === null) return { error: 'no commit shared with main was found: fetch the full history of main first' };
  const changed = git.changedSince(base);
  if ('error' in changed) return { error: `git diff failed: ${changed.error}` };

  const visible = changed.files.filter((file) => VISIBLE.some((glob) => matches(file, glob)));
  const plans = changed.files.filter((file) => matches(file, PLAN)).flatMap((file) => {
    const text = read(root, file);
    return text === null ? [] : [{ file, header: planHeader(text) }];
  });

  const problems: string[] = [];
  const undeclared = (where: string) => `no design is declared for ${visible.length} visible file${visible.length === 1 ? '' : 's'}, first ${visible[0]}: ${where}`;
  // Every design and small adjustment declared, checked once each.
  const designs = new Set<string>();
  const small = new Set<string>();
  const declare = (values: string[], check: boolean) => {
    const declared = values.map(parseDeclaration);
    for (const entry of check ? declared : []) {
      if (entry.kind === 'design') designs.add(entry.key);
      if (entry.kind === 'small' && visible.length > 0) small.add(entry.reason);
    }
    return declared;
  };

  if (plans.length > 0) {
    for (const { file, header } of plans) {
      const check = visible.length > 0 || header.approved !== '';
      const declared = declare(header.design, check);
      for (const entry of declared) if (entry.kind === 'invalid' && check) problems.push(`${file}: cannot read "design: ${entry.text}"`);
      // Each plan answers for itself: another one's line doesn't cover it.
      if (visible.length > 0 && !declared.some((entry) => entry.kind !== 'invalid')) problems.push(undeclared(`add a design: line to ${file} and have it approved`));
      if (header.approved !== '') problems.push(...approvalProblems(git, file, header));
      else if (visible.length > 0) problems.push(`${file}: a visible file changed before the plan was approved`);
    }
  } else if (visible.length > 0) {
    const messages = git.messagesSince(base);
    if ('error' in messages) return { error: `git log failed: ${messages.error}` };
    const declared = declare(messageDeclarations(messages.text), true);
    if (!declared.some((entry) => entry.kind !== 'invalid')) problems.push(undeclared('add a "Design: " line to a commit message'));
  }

  for (const key of designs) problems.push(...reviewProblems(root, key));
  if (small.size > 0) {
    const old = new Set(rows(git.fileAt(base, BACKLOG) ?? ''));
    if (!rows(read(root, BACKLOG) ?? '').some((row) => !old.has(row))) problems.push(...[...small].map((reason) => `${BACKLOG}: no new row for the small adjustment "${reason}"`));
  }
  return { problems };
}
