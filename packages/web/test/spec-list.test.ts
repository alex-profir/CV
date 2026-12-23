// The spec list `specs` shows (terminal research R10, terminal contracts/site.md The spec
// list): read when the site is built, with traceability's own spec reader, so it
// can't drift from the repository or from the traceability check.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { readSpecList } from '../scripts/spec-list.ts';
import { runCheck } from '../../../tools/traceability/src/check.ts';
import { REPO_ROOT, buildCopy, repoCopy } from './helpers/copy.ts';

const roots: string[] = [];
afterAll(() => {
  for (const root of roots) fs.rmSync(root, { recursive: true, force: true });
});

// A repository of three specs, one with a removed requirement and one with a
// planned one, and a file in `specs/` that is no spec.
function fixtureRepository(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'spec-list-'));
  roots.push(root);
  fs.mkdirSync(path.join(root, 'specs'));
  const write = (file: string, lines: string[]) => fs.writeFileSync(path.join(root, 'specs', file), `${lines.join('\n')}\n`);
  write('gamma.md', ['# Gamma Thing', 'prefix: GAMMA', '', '### GAMMA-001 One', 'It MUST be.', '', '### GAMMA-002 (removed)', '', '### GAMMA-003 Three', 'It MUST stay.']);
  write('beta.md', ['# Beta Thing', 'prefix: BETA', '', '### BETA-001 One', 'It MUST be.', '', '### BETA-002 Two · planned → DEMO-7', 'It MUST come.']);
  write('alpha.md', ['# Alpha Thing', 'prefix: ALPHA', '', '### ALPHA-001 One', 'It MUST be.', '', '### ALPHA-002 Two', 'It MUST be too.']);
  write('README.md', ['# Notes']);
  return root;
}

const sum = (list: ReturnType<typeof readSpecList>, count: 'requirements' | 'planned') => list.reduce((total, entry) => total + entry[count], 0);

describe('TERM-013: the spec list is read from the repository when the site is built', () => {
  test('on a fixture repository: file-name order, names, and active and planned counts, as traceability reads them', () => {
    const root = fixtureRepository();
    const list = readSpecList(root);
    expect(list).toEqual([
      { file: 'alpha.md', name: 'Alpha Thing', requirements: 2, planned: 0 },
      { file: 'beta.md', name: 'Beta Thing', requirements: 1, planned: 1 },
      { file: 'gamma.md', name: 'Gamma Thing', requirements: 2, planned: 0 },
    ]);
    const report = runCheck(root);
    expect(list).toHaveLength(report.specs);
    expect(sum(list, 'requirements')).toBe(report.activeRequirements);
    expect(sum(list, 'planned')).toBe(report.plannedRequirements);
  });

  test('on the real repository: every spec, and the counts npm run traceability gives', () => {
    const list = readSpecList(REPO_ROOT);
    expect(list.map((entry) => entry.file)).toEqual(
      fs
        .readdirSync(path.join(REPO_ROOT, 'specs'))
        .filter((file) => file.endsWith('.md'))
        .sort(),
    );
    const report = runCheck(REPO_ROOT);
    expect(list).toHaveLength(report.specs);
    expect(sum(list, 'requirements')).toBe(report.activeRequirements);
    expect(sum(list, 'planned')).toBe(report.plannedRequirements);
    expect(list.find((entry) => entry.file === 'terminal.md')).toMatchObject({ name: 'The Terminal' });
  });

  test('an empty specs folder fails the build with site build failed: the spec list is empty', () => {
    const root = repoCopy();
    roots.push(root);
    for (const file of fs.readdirSync(path.join(root, 'specs'))) fs.rmSync(path.join(root, 'specs', file));
    const build = buildCopy(root);
    expect(build.status).toBe(2);
    expect(build.stderr).toBe('site build failed: the spec list is empty\n');
  }, 300_000);
});
