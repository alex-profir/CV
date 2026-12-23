// The site check's time on the real repository, with the site root's runs
// (PAGE-049, SHELL-060), and its stdout there (PAGE-058). Both read one
// run of `npm run --silent site-check`: two runs at once would build into the
// same `packages/web/dist/` and could remove each other's files. Off CI
// only, as the first three checks' performance tests are, since the CI `site` job already runs the check on every pull request.
import { spawnSync } from 'node:child_process';
import { describe, expect, test } from 'vitest';
import { REPO_ROOT } from './helpers/sites.ts';

type Run = { status: number | null; stdout: string; elapsed: number };

let run: Run | undefined;

function realRun(): Run {
  if (run === undefined) {
    const start = performance.now();
    const result = spawnSync('npm', ['run', '--silent', 'site-check'], { cwd: REPO_ROOT, encoding: 'utf8' });
    run = { status: result.status, stdout: result.stdout, elapsed: performance.now() - start };
  }
  return run;
}

// the Terminal added the Terminal's checks within the shell's 480 s plus 4 minutes, and the inspector
// the inspector's within that plus 3 minutes. the Playground gives the whole check
// 1,020 s (PLAY-088), and the shell's, the Terminal's and the inspector's cases follow it (SHELL-060; TERM-042 and INSPECT-034).
const PLAYGROUND_BUDGET_MS = 1_020_000;

// Whichever test comes first waits for the one run.
const RUN_TIMEOUT = 1_200_000;

describe('performance (PAGE-049, PAGE-003)', () => {
  test.skipIf(process.env.CI)('npm run site-check on the real repository exits 0 within the latest budget, 1,020,000 ms', { timeout: RUN_TIMEOUT }, () => {
    const { status, stdout, elapsed } = realRun();
    expect(status, stdout).toBe(0);
    expect(elapsed).toBeLessThan(PLAYGROUND_BUDGET_MS);
  });
});

describe("TERM-042: the Terminal's checks keep the site check within its time", () => {
  test.skipIf(process.env.CI)('npm run site-check, with the terminal part and the Terminal in every other part, exits 0 within the latest budget, 1,020,000 ms', { timeout: RUN_TIMEOUT }, () => {
    const { status, stdout, elapsed } = realRun();
    expect(status, stdout).toBe(0);
    expect(stdout).toMatch(/^ {2}terminal +pass /m);
    expect(elapsed).toBeLessThan(PLAYGROUND_BUDGET_MS);
  });
});

describe("INSPECT-034: the inspector's checks keep the site check within its time", () => {
  test.skipIf(process.env.CI)('npm run site-check, with the inspector part and the inspector in every other part, exits 0 within the latest budget, 1,020,000 ms', { timeout: RUN_TIMEOUT }, () => {
    const { status, stdout, elapsed } = realRun();
    expect(status, stdout).toBe(0);
    expect(stdout).toMatch(/^ {2}inspector +pass /m);
    expect(elapsed).toBeLessThan(PLAYGROUND_BUDGET_MS);
  });
});

describe("PLAY-088: the Playground's checks keep the site check within its time", () => {
  test.skipIf(process.env.CI)('npm run site-check, with the playground part and the Playground in every other part, exits 0 within 1,020,000 ms', { timeout: RUN_TIMEOUT }, () => {
    const { status, stdout, elapsed } = realRun();
    expect(status, stdout).toBe(0);
    expect(stdout).toMatch(/^ {2}playground +pass /m);
    expect(elapsed).toBeLessThan(PLAYGROUND_BUDGET_MS);
  });
});

describe('PAGE-058: stdout holds only the report', () => {
  test.skipIf(process.env.CI)('npm run --silent site-check on the real repository prints nothing before the report', { timeout: RUN_TIMEOUT }, () => {
    const { status, stdout } = realRun();
    expect(status === 0 || status === 1).toBe(true);
    expect(stdout).toMatch(/^(?:Site check: |[a-z-]+ (?:\/\S*|-) \S+ \S+ )/);
    expect(stdout).toMatch(/\n {2}(?:No problems|\d+ problems? in \d+ parts?)\. \d+ of 18 parts passed\.\n$/);
  });
});
