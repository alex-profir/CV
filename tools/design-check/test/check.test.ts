// Each test builds a real repository: `main`, then a branch that changes
// something. The design check reads nothing but git and the files.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { makeRepo, type Repo } from '../../local-verify/test/helpers/repo.ts';
import { checkDesign } from '../src/check.ts';

const PLAN = 'work/GH-1/plan.md';
const SCREEN = 'packages/web/src/Screen.tsx';
const BACKLOG = '# Backlog\n\n| Date | What |\n|---|---|\n| 2026-01-01 | an old one |\n';

const plan = (design: string | null, approved: string | null = 'Alex, 2026-01-02') =>
  ['# GH-1 A thing', 'status: approved', ...(design === null ? [] : [`design: ${design}`]), ...(approved === null ? [] : [`approved: ${approved}`]), '', '## Tasks', '- [ ] 1. Build it', ''].join('\n');

const SIGNED = '# Review\n\n**Status**: Approved\n**Signed**: Alex, 2026-01-02\n**Mockup**: mockup/index.html\n\nSee `exports/screen.png`.\n';
const design = (review = SIGNED) => ({ 'design/GH-1/wireframes.md': 'boxes\n', 'design/GH-1/exports/screen.png': 'v1\n', 'design/GH-1/review.md': review });

function write(repo: Repo, files: Record<string, string>) {
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(repo.root, file)), { recursive: true });
    fs.writeFileSync(path.join(repo.root, file), text);
  }
}

function commit(repo: Repo, files: Record<string, string>, message = 'work') {
  write(repo, files);
  repo.git(['add', '-A']);
  repo.git(['commit', '-q', '-m', message]);
}

// A branch from `main` with the design committed first, then the plan, then
// each of `commits`.
function branch(options: { design?: Record<string, string>; plan?: string; commits?: { files: Record<string, string>; message?: string }[] }): Repo {
  const repo = makeRepo({ 'docs/backlog.md': BACKLOG, [SCREEN]: 'old\n' }, { branch: 'main' });
  repo.git(['switch', '-q', '-c', 'work']);
  if (options.design) commit(repo, options.design);
  if (options.plan) commit(repo, { [PLAN]: options.plan });
  for (const { files, message } of options.commits ?? []) commit(repo, files, message);
  return repo;
}

const visible = { files: { [SCREEN]: 'new\n' } };
const check = (repo: Repo) => checkDesign(repo.root, repo.env);

const NO_DESIGN = `no design is declared for 1 visible file, first ${SCREEN}`;
const IN_PLAN = `${NO_DESIGN}: add a design: line to ${PLAN} and have it approved`;
const DESIGN_CHANGED = `${PLAN}: design/GH-1/exports/screen.png differs from the design that was approved`;

describe('the design check', { timeout: 30_000 }, () => {
  test('with no plan, a visible change needs a Design: line in a commit message', () => {
    expect(check(branch({ commits: [visible] }))).toEqual({ problems: [`${NO_DESIGN}: add a "Design: " line to a commit message`] });
    expect(check(branch({ commits: [{ ...visible, message: 'refactor: a name\n\nDesign: none, renames a variable' }] }))).toEqual({ problems: [] });
  });

  test('with a plan, a Design: line in a commit message does not count', () => {
    const repo = branch({ plan: plan(null), commits: [{ ...visible, message: 'feat: a screen\n\nDesign: none, x' }] });
    expect(check(repo)).toEqual({ problems: [IN_PLAN] });
  });

  test("another plan's declaration does not cover a plan that has none", () => {
    const repo = branch({ plan: plan(null), commits: [{ files: { ...visible.files, 'work/GH-2/plan.md': plan('none, a refactor') } }] });
    expect(check(repo)).toEqual({ problems: [IN_PLAN] });
  });

  test('a visible change needs its plan approved', () => {
    const repo = branch({ plan: plan('none, a refactor', null), commits: [visible] });
    expect(check(repo)).toEqual({ problems: [`${PLAN}: a visible file changed before the plan was approved`] });
  });

  test('a design signed before the approval passes, and one unsigned or missing a named export does not', () => {
    const declared = plan('design/GH-1/review.md');
    expect(check(branch({ design: design(), plan: declared, commits: [visible] }))).toEqual({ problems: [] });
    expect(check(branch({ design: design(SIGNED.replace(/\*\*Signed.*\n/, '')), plan: declared, commits: [visible] }))).toEqual({
      problems: ['design/GH-1/review.md: no line "**Signed**: <name>, <YYYY-MM-DD>"'],
    });
    expect(check(branch({ design: design(`${SIGNED}And \`exports/phone.png\`.\n`), plan: declared, commits: [visible] }))).toEqual({
      problems: ['design/GH-1/review.md: names exports/phone.png, which does not exist'],
    });
  });

  test('a design changed after the approval is a problem, committed or not', () => {
    const repo = branch({ design: design(), plan: plan('design/GH-1/review.md') });
    write(repo, { 'design/GH-1/exports/screen.png': 'v2\n' });
    expect(check(repo)).toEqual({ problems: [DESIGN_CHANGED] });
    commit(repo, {});
    expect(check(repo)).toEqual({ problems: [DESIGN_CHANGED] });
  });

  test('quoting the approval in the plan again does not approve a changed design', () => {
    const declared = plan('design/GH-1/review.md');
    const repo = branch({ design: design(), plan: declared, commits: [{ files: { 'design/GH-1/exports/screen.png': 'v2\n', [PLAN]: `${declared}\n## Decisions\napproved: Alex, 2026-01-02\n` } }] });
    expect(check(repo)).toEqual({ problems: [DESIGN_CHANGED] });
  });

  test('taking the approval out and putting the same line back does not approve a changed design', () => {
    const declared = plan('design/GH-1/review.md');
    const repo = branch({
      design: design(),
      plan: declared,
      commits: [{ files: { 'design/GH-1/exports/screen.png': 'v2\n', [PLAN]: plan('design/GH-1/review.md', null) } }, { files: { [PLAN]: declared } }],
    });
    expect(check(repo)).toEqual({ problems: [DESIGN_CHANGED] });
  });

  test('moving the plan does not approve a changed design', () => {
    const repo = branch({ design: design(), plan: plan('design/GH-1/review.md'), commits: [{ files: { 'design/GH-1/exports/screen.png': 'v2\n' } }] });
    repo.git(['mv', 'work/GH-1', 'work/GH-3']);
    commit(repo, {});
    expect(check(repo)).toEqual({ problems: ['work/GH-3/plan.md: design/GH-1/exports/screen.png differs from the design that was approved'] });
  });

  test('an export moved out of the design after the approval is a problem', () => {
    const repo = branch({ design: { ...design(), 'design/GH-1/exports/extra.png': 'a second export\n' }, plan: plan('design/GH-1/review.md') });
    repo.git(['mv', 'design/GH-1/exports/extra.png', 'docs/extra.png']);
    expect(check(repo)).toEqual({ problems: [`${PLAN}: design/GH-1/exports/extra.png differs from the design that was approved`] });
  });

  test('a plan approved again after its design changed passes', () => {
    const repo = branch({
      design: design(),
      plan: plan('design/GH-1/review.md'),
      commits: [{ files: { 'design/GH-1/exports/screen.png': 'v2\n' } }, { files: { [PLAN]: plan('design/GH-1/review.md', 'Alex, 2026-01-05') } }, visible],
    });
    expect(check(repo)).toEqual({ problems: [] });
  });

  test('a design: line changed after the approval is a problem', () => {
    const repo = branch({ design: design(), plan: plan('design/GH-1/review.md'), commits: [{ files: { [PLAN]: plan('none, x') } }] });
    expect(check(repo)).toEqual({ problems: [`${PLAN}: the design: line changed after the approval`] });
  });

  test('an approval that is not committed is a problem', () => {
    const repo = branch({ plan: plan('none, x', null) });
    write(repo, { [PLAN]: plan('none, x') });
    expect(check(repo)).toEqual({ problems: [`${PLAN}: the approval is not committed`] });
  });

  test('a small adjustment needs a new backlog row', () => {
    const declared = plan('small adjustment, wider gap');
    expect(check(branch({ plan: declared, commits: [{ files: { ...visible.files, 'docs/backlog.md': `${BACKLOG}| 2026-01-03 | a wider gap |\n` } }] }))).toEqual({ problems: [] });
    expect(check(branch({ plan: declared, commits: [visible] }))).toEqual({ problems: ['docs/backlog.md: no new row for the small adjustment "wider gap"'] });
  });

  test('a branch that changes nothing visible needs no declaration', () => {
    expect(check(branch({ commits: [{ files: { 'docs/x.md': 'words\n' } }] }))).toEqual({ problems: [] });
  });

  test('with no main to compare with, it is an error and not a pass', () => {
    const repo = makeRepo({ [SCREEN]: 'old\n' }, { branch: 'work' });
    expect(check(repo)).toEqual({ error: 'no commit shared with main was found: fetch the full history of main first' });
  });
});
