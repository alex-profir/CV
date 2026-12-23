import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { runCheck } from '../src/check.ts';
import { listFiles } from '../src/files.ts';
import { parseSpec, requirementsOf } from '../src/specs.ts';
import { REPO_ROOT } from './helpers/project.ts';

describe('TRACE-028: the check applies to this repository and its own spec', () => {
  test('the repository passes its own check, with this spec among them', () => {
    const specs = listFiles(REPO_ROOT).specs.map(({ area, file }) => parseSpec(area, file, fs.readFileSync(path.join(REPO_ROOT, file), 'utf8')));
    expect(specs.map((spec) => spec.prefix)).toContain('TRACE');

    const report = runCheck(REPO_ROOT);
    expect(report.problems).toEqual([]);
    expect(report.result).toBe('pass');
    expect(report.specs).toBe(specs.length);
    expect(report.activeRequirements).toBe(
      specs.flatMap((spec) => requirementsOf(spec)).filter((requirement) => requirement.state === 'active').length,
    );
  });
});
