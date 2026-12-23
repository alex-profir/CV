// The requirement data, read from specs, tests and source as traceability reads them
// (inspector research R6), on a fixture repository and on the real one.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, onTestFinished, test } from 'vitest';
import { runCheck } from '../../../../tools/traceability/src/check.ts';
import { readCarried } from '../../scripts/requirements/carried.ts';
import { readRequirementData } from '../../scripts/requirements/read.ts';
import type { RequirementData } from '../../scripts/requirements/read.ts';
import { readSpecList } from '../../scripts/spec-list.ts';
import { REPO_ROOT } from '../helpers/copy.ts';

const FIXTURE = path.join(import.meta.dirname, '__fixtures__/repo');
const VERSION = { commit: 'a'.repeat(40), dirty: false };

const read = (root: string): RequirementData => readRequirementData(root, VERSION, readCarried(root));

// A copy of the fixture repository, changed by `edit`.
function fixtureCopy(edit: (root: string) => void): string {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'requirement-data-')));
  onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(FIXTURE, root, { recursive: true });
  edit(root);
  return root;
}

function replaceIn(root: string, file: string, from: string, to: string): void {
  const target = path.join(root, file);
  const text = fs.readFileSync(target, 'utf8');
  if (!text.includes(from)) throw new Error(`${file} doesn't hold ${from}`);
  fs.writeFileSync(target, text.replace(from, to));
}

describe('INSPECT-008 INSPECT-013: the data is read from the repository as the check reads it', () => {
  const data = read(FIXTURE);

  test('specs in file-name order, with their titles, files and counts, as the spec list reads them', () => {
    expect(data.specs).toEqual([
      { area: 'alpha', title: 'Alpha Things', file: 'specs/alpha.md', active: 4, planned: 0 },
      { area: 'beta', title: 'Beta Things', file: 'specs/beta.md', active: 1, planned: 1 },
    ]);
    const list = readSpecList(FIXTURE);
    expect(data.specs.map((spec) => [spec.title, spec.active, spec.planned])).toEqual(list.map((entry) => [entry.name, entry.requirements, entry.planned]));
  });

  test('views list each carried ID once, sorted, the shell first', () => {
    expect(data.views).toEqual({
      shell: ['ALPHA-004'],
      main: ['ALPHA-001', 'ALPHA-002', 'ALPHA-005', 'BETA-001'],
    });
    expect(Object.keys(data.requirements)).toEqual(['ALPHA-001', 'ALPHA-002', 'ALPHA-004', 'ALPHA-005', 'BETA-001']);
  });

  test("each requirement's line and text, with its references parsed", () => {
    expect(data.requirements['ALPHA-001']).toMatchObject({
      id: 'ALPHA-001',
      area: 'alpha',
      planned: false,
      line: 7,
      text: [{ kind: 'text', text: 'The first requirement, which runs on to a second line.' }],
    });
    expect(data.requirements['ALPHA-005']!.text).toEqual([
      { kind: 'text', text: 'Uses ' },
      { kind: 'code', text: 'code' },
      { kind: 'text', text: ' and follows ' },
      { kind: 'ref', area: 'beta', id: 'BETA-001', line: 7 },
      { kind: 'text', text: ' and ' },
      { kind: 'ref', area: 'alpha', id: 'ALPHA-001', line: 7 },
      { kind: 'text', text: '.' },
    ]);
  });

  test('a planned requirement a view carries has a record that says so', () => {
    expect(data.requirements['BETA-001']).toEqual({
      id: 'BETA-001',
      area: 'beta',
      planned: true,
      line: 7,
      text: [{ kind: 'text', text: 'A planned requirement no test covers yet.' }],
      tests: [],
    });
  });

  test("a requirement's tests are exactly its counting tests, by name, file and line, in file then line order", () => {
    expect(data.requirements['ALPHA-001']!.tests).toEqual([
      { name: 'second in this file ALPHA-001', file: 'packages/web/test/alpha.test.ts', line: 3 },
      { name: 'first in this file covers ALPHA-001 for the ${shell}', file: 'packages/web/test/alpha.test.ts', line: 12 },
      { name: "another file covers ALPHA-001 in the ${'desktop'} shell", file: 'tools/extra/test/extra.test.ts', line: 3 },
    ]);
    expect(data.requirements['ALPHA-004']!.tests).toEqual([{ name: 'inherits the group', file: 'packages/web/test/alpha.test.ts', line: 6 }]);
    // Skipped and placeholder tests don't count, and a planned requirement with no test has none.
    expect(data.requirements['ALPHA-002']!.tests).toEqual([]);
    expect(data.requirements['BETA-001']!.tests).toEqual([]);
  });

  test('a removed requirement and an uncarried one have no record', () => {
    expect(data.requirements['ALPHA-003']).toBeUndefined();
    expect(data.requirements['BETA-002']).toBeUndefined();
  });

  test('one edit to a spec, a test or the source changes the data, with nothing else to do', () => {
    const text = read(fixtureCopy((root) => replaceIn(root, 'specs/alpha.md', 'Covered by a group', 'Covered by a whole group')));
    expect(text.requirements['ALPHA-004']!.text).toEqual([{ kind: 'text', text: "Covered by a whole group's title." }]);

    const added = read(fixtureCopy((root) => fs.writeFileSync(path.join(root, 'packages/web/test/beta.test.ts'), "test('covers BETA-001', () => {});\n")));
    expect(added.requirements['BETA-001']!.tests).toEqual([{ name: 'covers BETA-001', file: 'packages/web/test/beta.test.ts', line: 1 }]);

    const removed = read(fixtureCopy((root) => replaceIn(root, 'specs/beta.md', '### BETA-002 Elsewhere', '### BETA-002 (removed)')));
    expect(removed.specs.find((spec) => spec.area === 'beta')!.active).toBe(0);

    const carried = read(fixtureCopy((root) => replaceIn(root, 'packages/web/src/os/Shell.tsx', 'data-req="ALPHA-004"', 'data-req="ALPHA-004 BETA-002"')));
    expect(carried.views.shell).toEqual(['ALPHA-004', 'BETA-002']);
    expect(carried.requirements['BETA-002']!.text).toEqual([{ kind: 'text', text: 'Not carried by any view.' }]);
  });

  test('a view listing an ID no spec defines, or a removed one, fails the build', () => {
    const unknown = fixtureCopy((root) => replaceIn(root, 'packages/web/src/os/Shell.tsx', 'data-req="ALPHA-004"', 'data-req="ALPHA-099"'));
    expect(() => read(unknown)).toThrow('the shell view lists ALPHA-099, which no spec defines');
    const gone = fixtureCopy((root) => replaceIn(root, 'packages/web/src/os/Shell.tsx', 'data-req="ALPHA-004"', 'data-req="ALPHA-003"'));
    expect(() => read(gone)).toThrow('the shell view lists ALPHA-003, which no spec defines');
  });
});

describe('INSPECT-008 INSPECT-013: on the real repository the data agrees with the traceability check', () => {
  test('a listed requirement has a test exactly when the check finds it covered', () => {
    const data = readRequirementData(REPO_ROOT, VERSION, readCarried(REPO_ROOT));
    const report = runCheck(REPO_ROOT);
    const uncovered = new Set(report.problems.filter((problem) => problem.type === 'uncovered').map((problem) => problem.subject));
    const listed = Object.values(data.requirements).filter((record) => !record.planned);
    expect(listed.length).toBeGreaterThan(100);
    for (const record of listed) expect(record.tests.length > 0, record.id).toBe(!uncovered.has(record.id));
    expect(listed.filter((record) => record.tests.length > 0).length).toBeLessThanOrEqual(report.coveredRequirements);
  });
});
