// The offline part (research R4, R16): one visit online, then the network
// off and the server stopped.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import { runCheck } from '../src/check.ts';
import { TERMINAL_COMMANDS, inspectorOfflineVariants, rootOfflineVariants, terminalOfflineVariants } from '../src/parts/offline.ts';
import { renderProblem } from '../src/report.ts';
import { realSiteProject, replaceIn, seededCopy } from './helpers/root.ts';
import { fixture, siteProject } from './helpers/sites.ts';

const CV_HTML = 'packages/web/dist/site/cv.html';

vi.setConfig({ testTimeout: 300_000 });

const OS_NOT_STORED = (copy: string) =>
  replaceIn(copy, 'packages/web/src/sw/service-worker.ts', 'const entries = PRECACHE.map(precacheEntry);', "const entries = PRECACHE.filter((path) => !/^\\/assets\\/os-[^/]*\\.js$/.test(path)).map(precacheEntry);");

// The shell's worker left out of the precache list (006 FR-041).
const SHELL_NOT_STORED = (copy: string) =>
  replaceIn(copy, 'packages/web/src/sw/service-worker.ts', 'const entries = PRECACHE.map(precacheEntry);', "const entries = PRECACHE.filter((path) => !/^\\/assets\\/shell-[^/]*\\.js$/.test(path)).map(precacheEntry);");
const DATA_NOT_STORED = (copy: string) =>
  replaceIn(copy, 'packages/web/src/sw/service-worker.ts', 'const entries = PRECACHE.map(precacheEntry);', "const entries = PRECACHE.filter((path) => !/^\\/assets\\/requirements-[^/]*\\.json$/.test(path)).map(precacheEntry);");

// The specs' text left out of the precache list (010 FR-070).
const SPEC_TEXT_NOT_STORED = (copy: string) =>
  replaceIn(copy, 'packages/web/src/sw/service-worker.ts', 'const entries = PRECACHE.map(precacheEntry);', "const entries = PRECACHE.filter((path) => !/^\\/assets\\/specs-[^/]*\\.json$/.test(path)).map(precacheEntry);");

const TERMINAL_VARIANTS = [...terminalOfflineVariants('terminal'), ...terminalOfflineVariants('terminal-after-cv')];

const INSPECTOR_VARIANTS = [...inspectorOfflineVariants(''), ...inspectorOfflineVariants('-after-cv')];

describe('004-cv-page-FR-053: offline, /cv, the root and an unknown path show their full content, styled, in the site fonts', () => {
  test('fonts-not-stored/ fails with missing-font, naming each family', async () => {
    const report = await runCheck(fixture('fonts-not-stored'), { parts: ['offline'] });
    const cv = report.problems.filter((problem) => problem.page === '/cv').map(renderProblem);
    expect(cv).toContainEqual(expect.stringMatching(/^offline \/cv 375px missing-font "Space Grotesk": text in h1 was drawn in ".+" with the network off$/));
    expect(cv).toContainEqual(expect.stringMatching(/^offline \/cv 375px missing-font "Schibsted Grotesk": text in \S+ was drawn in ".+" with the network off$/));
    expect(cv).toContainEqual(expect.stringMatching(/^offline \/cv 375px missing-font "JetBrains Mono": /));
    expect(report.problems.every((problem) => problem.type === 'missing-font')).toBe(true);
  });

  test('root-not-offline/ fails with no-redirect /', async () => {
    const report = await runCheck(fixture('root-not-offline'), { parts: ['offline'] });
    expect(report.problems.map(renderProblem)).toEqual(['offline / 375px no-redirect /: did not lead to /cv with the network off (got a browser error page)']);
  });

  test('minimal/ passes for /cv, / and an unknown path', async () => {
    const report = await runCheck(fixture('minimal'), { parts: ['offline'] });
    expect(report.results.map((result) => `${result.page} ${result.variant} ${result.status}`)).toEqual(['/cv 375px pass', '/ 375px pass', '/missing-page 375px pass']);
  });
});

describe('005-os-shell-FR-059: offline, the root opens in both shells after one visit, with the CV app complete', () => {
  test('on the real build the root passes at both widths, after a visit to / and after a visit to /cv only', async () => {
    const report = await runCheck(realSiteProject(), { parts: ['offline'] });
    expect(report.results.map((result) => `${result.page} ${result.variant} ${result.status}`)).toEqual([
      '/cv 375px pass',
      '/ mobile/cv-app/375px pass',
      '/ desktop/cv-app/1440px pass',
      '/ mobile/cv-app-after-cv/375px pass',
      '/ desktop/cv-app-after-cv/1440px pass',
      ...TERMINAL_VARIANTS.map((variant) => `/ ${variant} pass`),
      ...INSPECTOR_VARIANTS.map((variant) => `/ ${variant} pass`),
      '/ mobile/files/375px pass',
      '/ desktop/files/1440px pass',
      '/ mobile/settings/375px pass',
      '/ desktop/settings/1440px pass',
      '/missing-page 375px pass',
      '/ desktop/playground-offline/1440px pass',
    ]);
  });

  test("a copy whose worker doesn't store the os script fails on / at both widths, naming the shell and the width", async () => {
    const root = seededCopy(OS_NOT_STORED);
    const report = await runCheck(root, { parts: ['offline'] });
    const lines = report.problems.map(renderProblem);
    for (const variant of ['mobile/cv-app/375px', 'desktop/cv-app/1440px', 'mobile/cv-app-after-cv/375px', 'desktop/cv-app-after-cv/1440px']) {
      expect(lines).toContain(`offline / ${variant} not-ready #os: the shell did not start with the network off`);
    }
    expect(report.problems.every((problem) => problem.page === '/')).toBe(true);
  });

  test("when the part crashes, every line for / still names the shell, the state and the width", async () => {
    const root = realSiteProject();
    fs.writeFileSync(path.join(root, 'packages/content/resume.json'), '{ not json');
    const report = await runCheck(root, { parts: ['offline'] });
    expect(report.results.map((result) => `${result.page} ${result.variant} ${result.status}`)).toEqual([
      '/cv 375px error',
      '/ mobile/cv-app/375px error',
      '/ desktop/cv-app/1440px error',
      '/ mobile/cv-app-after-cv/375px error',
      '/ desktop/cv-app-after-cv/1440px error',
      ...TERMINAL_VARIANTS.map((variant) => `/ ${variant} error`),
      ...INSPECTOR_VARIANTS.map((variant) => `/ ${variant} error`),
      '/ mobile/files/375px error',
      '/ desktop/files/1440px error',
      '/ mobile/settings/375px error',
      '/ desktop/settings/1440px error',
      '/missing-page 375px error',
      '/ desktop/playground-offline/1440px pass',
    ]);
    const lines = report.problems.filter((problem) => problem.page === '/').map(renderProblem);
    expect(lines).toHaveLength(rootOfflineVariants().length);
    for (const line of lines) expect(line).toMatch(/^offline \/ (?:desktop|mobile)\/[a-z-]+(?:\/[a-z-]+)?\/\d+px error offline: the part crashed: /);
  });
});

describe("006-terminal-FR-041: offline, the Terminal runs every command help lists in both shells, as it does online", () => {
  test('help lists the commands the part runs, exit last', () => {
    expect(TERMINAL_COMMANDS.length).toBeGreaterThan(10);
    expect(TERMINAL_COMMANDS.at(-1)).toBe('exit');
    expect(TERMINAL_COMMANDS).toEqual(expect.arrayContaining(['help', 'work', 'cv', 'specs', 'ls', 'clear']));
  });

  test("a copy whose os script isn't stored fails the Terminal's offline run at both widths, naming the shell, the width and the command", async () => {
    const report = await runCheck(seededCopy(OS_NOT_STORED), { parts: ['offline'] });
    const lines = report.problems.map(renderProblem);
    for (const variant of TERMINAL_VARIANTS) {
      const name = variant.split('/')[2]!;
      expect(lines).toContain(`offline / ${variant} not-available ${name}: the Terminal did not open with the network off`);
    }
  });

  test("a copy whose shell worker isn't precached fails the Terminal's offline run at both widths, naming the shell, the width and the command", async () => {
    const report = await runCheck(seededCopy(SHELL_NOT_STORED), { parts: ['offline'] });
    const lines = report.problems.map(renderProblem);
    for (const variant of TERMINAL_VARIANTS) {
      const name = variant.split('/')[2]!;
      expect(lines).toContain(`offline / ${variant} not-available ${name}: the shell did not load with the network off, so ${name} could not run`);
    }
    // The CV app needs no shell, and still opens.
    expect(report.problems.filter((problem) => problem.variant.includes('/cv-app'))).toEqual([]);
  });
});

describe('007-requirement-inspector-FR-033: offline, every spec view shows in both shells after one visit, as it does online, with the offline note', () => {
  test('the part opens the CV, Terminal and About views at 375 and 1440 px, after a visit to / and after a visit to /cv only', () => {
    expect(INSPECTOR_VARIANTS).toEqual(
      ['', '-after-cv'].flatMap((after) => [...['cv', 'terminal', 'about'].map((view) => `mobile/${view}-specs${after}/375px`), ...['cv', 'terminal', 'about'].map((view) => `desktop/${view}-specs${after}/1440px`)]),
    );
  });

  test("a copy whose worker doesn't store the requirement data fails every spec view offline, naming the view, the shell and the width", async () => {
    const report = await runCheck(seededCopy(DATA_NOT_STORED), { parts: ['offline'] });
    const failed = report.results.filter((result) => result.status === 'fail').map((result) => result.variant);
    expect(failed).toEqual(INSPECTOR_VARIANTS);
    for (const problem of report.problems) {
      expect(INSPECTOR_VARIANTS).toContain(problem.variant);
      expect(problem.variant).toContain(`${problem.subject}-specs`);
    }
  });
});

describe('008-typescript-playground-FR-078: offline, the Playground says why it waits, downloads when it can, then works with no network', () => {
  test('on the real build the sequence passes as its own variant', async () => {
    const report = await runCheck(realSiteProject(), { parts: ['offline'] });
    expect(report.results.filter((result) => result.variant === 'desktop/playground-offline/1440px').map(({ status, problems }) => [status, problems.map(renderProblem)])).toEqual([['pass', []]]);
  });

  test("a copy whose service worker doesn't answer /playground/ fails, naming the state", async () => {
    const root = seededCopy((copy) => replaceIn(copy, 'packages/web/src/sw/service-worker.ts', 'else if (url.pathname.startsWith(ENGINE_PATH)) event.respondWith(engineFile(request));', 'else if (url.pathname.startsWith(ENGINE_PATH)) return;'));
    const report = await runCheck(root, { parts: ['offline'] });
    expect(report.problems.filter((problem) => problem.variant === 'desktop/playground-offline/1440px').map(renderProblem)).toEqual([expect.stringMatching(/^offline \/ desktop\/playground-offline\/1440px not-available stored editor: the editor did not show with the network off after one open$/)]);
  });
});

describe("010-files-app-FR-070: offline, Files opens in both shells after one visit, with a folder, a spec's full text and a CV file, and makes, saves, renames and deletes a visitor's file", () => {
  // The real build passes these steps: 005-os-shell-FR-059's test above
  // expects `/ mobile/files/375px pass` and `/ desktop/files/1440px pass`.
  test("a copy whose worker doesn't store the specs' text fails Files' spec step in both shells, naming the spec, and nothing else", async () => {
    const report = await runCheck(seededCopy(SPEC_TEXT_NOT_STORED), { parts: ['offline'] });
    expect(report.problems.map(renderProblem)).toEqual([
      expect.stringMatching(/^offline \/ mobile\/files\/375px not-available ~\/specs\/[0-9]{3}-[a-z0-9-]+: the spec's full text did not show with the network off$/),
      expect.stringMatching(/^offline \/ desktop\/files\/1440px not-available ~\/specs\/[0-9]{3}-[a-z0-9-]+: the spec's full text did not show with the network off$/),
    ]);
  });
});

describe('011-cv-pdf-FR-041: the offline download step', () => {
  // The real build's /cv passes this step: 005-os-shell-FR-059's test above
  // expects `/cv 375px pass` from the same part.
  test("on a site whose worker doesn't store /cv.pdf, the download link reports offline-pdf", async () => {
    const page = fs.readFileSync(path.join(fixture('minimal'), CV_HTML), 'utf8');
    const linked = page.replace('</main>', '<p><a href="/cv.pdf" download="Ada-Example-CV.pdf">Download PDF</a></p></main>');
    expect(linked).not.toBe(page);
    const root = siteProject({ [CV_HTML]: linked, 'packages/web/dist/site/cv.pdf': '%PDF-1.4\n%%EOF\n' });
    const report = await runCheck(root, { parts: ['offline'] });
    expect(report.problems.map(renderProblem)).toEqual(['offline /cv 375px offline-pdf a[href="/cv.pdf"]: no download with the network off']);
  });
});
