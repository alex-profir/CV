import fs from 'node:fs';
import path from 'node:path';
import { compare } from './report.ts';

// Directories skipped at any depth below the root, by both the check and the
// test runner (traceability research R6). Every dot-directory is skipped too.
export const EXCLUDED_DIR_NAMES = ['node_modules', 'dist', 'build', 'out', 'coverage', '__fixtures__'];

export function isExcludedDir(name: string): boolean {
  return name.startsWith('.') || EXCLUDED_DIR_NAMES.includes(name);
}

// vitest.config.ts builds its include and exclude from these, and the check
// selects test files with the same globs, so the runner and the check agree
// on what a test file is.
export const TEST_INCLUDE_GLOBS = ['**/*.{test,spec}.?(c|m)[jt]s?(x)'];

export const TEST_EXCLUDE_GLOBS = [...EXCLUDED_DIR_NAMES.map((name) => `**/${name}/**`), '**/.*/**'];

// The fast set: the test files of these directories, which pull requests run
// (TRACE-030, traceability research R14). A directory joins only when none of its tests needs
// a browser or the site build, and test-sets.test.ts checks that choice. The
// check itself never reads this list: it reads every test, in either set.
// What only holds on the owner's Mac, so a run on Linux leaves it out and a
// feature's local run keeps it. The parity test compares
// with that machine's GNU tools and jq, whose versions and error text differ on
// Linux; Linux has its own browser keys; on Linux the temporary directory is
// `/tmp`, which the specs' text rightly contains; the performance test's time
// limits are for a real machine, not a shared CI one; and the memory probe
// grows a worker to the browser's limit, where a shared machine beside other
// browsers can leave the page frozen, neither answering nor crashed.
export const OWNER_MAC_TESTS = ['packages/web/test/terminal/shell/bash-parity.test.ts', 'packages/web/test/terminal/line-keys.test.ts', 'packages/web/test/requirement-data/public.test.ts', 'packages/web/test/terminal/performance.test.ts', 'packages/web/test/playground/probe.test.ts'];

// What this machine's test runner leaves out.
export const LEFT_OUT_HERE = process.platform === 'linux' ? OWNER_MAC_TESTS : [];

export const FAST_TEST_GLOBS = [
  'tools/traceability/test',
  'tools/content-check/test',
  'tools/token-check/test',
  'tools/local-verify/test',
  'tools/design-check/test',
  'packages/content/test',
  'packages/os-core/test',
  'packages/tokens/test',
  'packages/web/test/terminal/engine',
  'packages/web/test/playground/unit',
  'packages/web/test/terminal/program/unit',
  'packages/web/test/files/unit',
  'packages/web/test/settings/unit',
].map((dir) => `${dir}/**/*.{test,spec}.?(c|m)[jt]s?(x)`);

// Whether a file, given by its path relative to the root, is a test file.
export function isTestFile(file: string): boolean {
  return TEST_INCLUDE_GLOBS.some((glob) => path.posix.matchesGlob(file, glob));
}

// The area of a spec, `specs/<area>.md`, or undefined for any other file. An
// area's name is lower-case letters, digits and hyphens.
export function specArea(file: string): string | undefined {
  return /^specs\/([a-z0-9][a-z0-9-]*)\.md$/.exec(file)?.[1];
}

// JS and TS source. Those that aren't test files are UI source.
const SOURCE_FILE_PATTERN = /\.(?:[cm]?[jt]s|[jt]sx)$/;

// Directory entries sorted by name, without symbolic links. A missing
// directory has no entries. One that can't be read has none either, and is
// noted in `unreadable` with its error code.
function entries(root: string, dir: string, unreadable: Map<string, string>): fs.Dirent[] {
  let found: fs.Dirent[];
  try {
    found = fs.readdirSync(path.join(root, dir), { withFileTypes: true });
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return [];
    unreadable.set(dir === '' ? '.' : dir, code ?? 'unknown error');
    return [];
  }
  return found.filter((entry) => !entry.isSymbolicLink()).sort((a, b) => compare(a.name, b.name));
}

// The specs, test files and UI source under `root`, as relative paths with `/`
// separators, sorted by code unit. Symbolic links are never followed. The
// directories that couldn't be read are listed too, because they could hide
// any of these.
export function listFiles(root: string): {
  specs: { area: string; file: string }[];
  // Other Markdown files there, but README.md and those asf skips, which start
  // with `_`: specs whose names the check can't use.
  misnamedSpecs: string[];
  testFiles: string[];
  uiFiles: string[];
  unreadableDirs: { dir: string; code: string }[];
} {
  const unreadable = new Map<string, string>();
  const specs: { area: string; file: string }[] = [];
  const misnamedSpecs: string[] = [];
  const testFiles: string[] = [];
  const uiFiles: string[] = [];
  const walk = (dir: string) => {
    for (const entry of entries(root, dir, unreadable)) {
      const file = dir === '' ? entry.name : `${dir}/${entry.name}`;
      // One of any kind counts, so one that can't be read is reported.
      const area = specArea(file);
      if (area !== undefined) specs.push({ area, file });
      else if (dir === 'specs' && entry.isFile() && /^[^_.].*\.md$/.test(entry.name) && entry.name !== 'README.md') misnamedSpecs.push(file);
      if (entry.isDirectory()) {
        if (!isExcludedDir(entry.name)) walk(file);
      } else if (entry.isFile() && isTestFile(file)) {
        testFiles.push(file);
      } else if (entry.isFile() && SOURCE_FILE_PATTERN.test(entry.name)) {
        uiFiles.push(file);
      }
    }
  };
  walk('');

  const unreadableDirs = [...unreadable].map(([dir, code]) => ({ dir, code })).sort((a, b) => compare(a.dir, b.dir));
  return {
    specs: specs.sort((a, b) => compare(a.file, b.file)),
    misnamedSpecs: misnamedSpecs.sort(compare),
    testFiles: testFiles.sort(compare),
    uiFiles: uiFiles.sort(compare),
    unreadableDirs,
  };
}
