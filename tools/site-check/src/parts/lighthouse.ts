// The Lighthouse part (research R13, FR-051): each page that answers 200 is
// measured three times on each profile, Lighthouse's default mobile config
// and its desktop config, and each category's score is the median of the
// three. A category under 90 fails. Chromium is Playwright's, started by
// chrome-launcher with the isolation flags, so Lighthouse can reach only
// 127.0.0.1 (research R17). Like Playwright's own launches, it runs without
// Chromium's renderer sandbox, which Linux CI runners and sandbox-exec can't
// provide. Lighthouse clears the page's storage before each run, so a service
// worker never answers a measured load.
import * as chromeLauncher from 'chrome-launcher';
import lighthouse, { startFlow } from 'lighthouse';
import { screenEmulationMetrics } from 'lighthouse/core/config/constants.js';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';
// Lighthouse's own Puppeteer, for its user flows (010-files-app research R17):
// installed with it, no dependency of the site's own.
import puppeteer from 'puppeteer-core';
import { ISOLATION_ARGS, chromiumPath } from '../browser.ts';
import type { Problem } from '../report.ts';
import { FILES, FILES_HOME, SETTINGS, SHELL } from '../shell-states.ts';

export const PROFILES = ['mobile', 'desktop'] as const;

export type Profile = (typeof PROFILES)[number];

export const RUNS = 3;

export const MIN_SCORE = 90;

// One run: every category's score, 0 to 100, in Lighthouse's order, and the
// first contentful paint in milliseconds (SC-003).
export type LighthouseRun = { scores: Record<string, number>; firstContentfulPaint: number };

export type LighthouseResult = { scores: Record<string, { median: number; runs: number[] }>; problems: Problem[] };

// `runs` runs of one page on one profile, in one Chromium.
export async function lighthouseRuns(url: string, profile: Profile, runs = RUNS): Promise<LighthouseRun[]> {
  const chrome = await chromeLauncher.launch({ chromePath: chromiumPath(), chromeFlags: [...ISOLATION_ARGS, '--headless=new', '--no-sandbox'], logLevel: 'silent' });
  try {
    const results: LighthouseRun[] = [];
    for (let run = 0; run < runs; run += 1) {
      const result = await lighthouse(url, { port: chrome.port, output: 'json', logLevel: 'silent' }, profile === 'desktop' ? desktopConfig : undefined);
      if (result === undefined) throw new Error(`Lighthouse returned no result for ${url}`);
      const { lhr } = result;
      if (lhr.runtimeError !== undefined) throw new Error(`Lighthouse could not measure ${url}: ${lhr.runtimeError.code} ${lhr.runtimeError.message}`);
      results.push({
        scores: Object.fromEntries(Object.entries(lhr.categories).map(([id, category]) => [id, Math.round((category.score ?? 0) * 100)])),
        firstContentfulPaint: lhr.audits['first-contentful-paint']?.numericValue ?? Number.POSITIVE_INFINITY,
      });
    }
    return results;
  } finally {
    chrome.kill();
  }
}

export const median = (values: readonly number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle]! : Math.round((sorted[middle - 1]! + sorted[middle]!) / 2);
};

// The medians of a page's runs on one profile, and a problem for each
// category under 90.
export function lighthouseResult(runs: readonly LighthouseRun[], pageLabel: string, profile: Profile): LighthouseResult {
  const categories = Object.keys(runs[0]?.scores ?? {});
  const scores: LighthouseResult['scores'] = {};
  const problems: Problem[] = [];
  for (const category of categories) {
    const values = runs.map((run) => run.scores[category] ?? 0);
    const value = median(values);
    scores[category] = { median: value, runs: values };
    if (value < MIN_SCORE) {
      const listed = [...values].sort((a, b) => a - b).join(', ');
      problems.push({ part: 'lighthouse', page: pageLabel, variant: profile, type: 'low-score', subject: category, detail: `${value} (runs ${listed}); needs ${MIN_SCORE}` });
    }
  }
  return { scores, problems };
}

export async function lighthouseProblems(url: string, pageLabel: string, profile: Profile): Promise<LighthouseResult> {
  return lighthouseResult(await lighthouseRuns(url, profile), pageLabel, profile);
}

// ---- Files (010-files-app FR-071, research R17) -----------------------------
//
// On each profile, one user flow at the root, loaded at the profile's screen
// size, which sets its shell (Lighthouse's own screen emulation is turned off
// for the flow: a flow resets it between steps, and the shell would follow
// the window back to Chromium's default size); a timespan around opening
// Files, `~/specs`, a spec's full text and a text file, whose Total Blocking
// Time, Cumulative Layout Shift and Interaction to Next Paint must each pass
// (a score of 90 or more); and a snapshot with Files open, whose
// Accessibility, Best Practices and SEO must score 90 or more. A snapshot has
// no Performance score, so SC-008's stays the root's navigation runs.

export const FILES_SNAPSHOT_CATEGORIES = ['accessibility', 'best-practices', 'seo'] as const;

export const FILES_TIMESPAN_AUDITS = ['total-blocking-time', 'cumulative-layout-shift', 'interaction-to-next-paint'] as const;

// One flow's results: the snapshot's category scores, 0 to 100, and each
// timespan audit's score, 0 to 100 or null when it measured nothing, with
// Lighthouse's shown value.
export type FilesFlow = { snapshot: Record<string, number>; timespan: Record<string, { score: number | null; shown: string }> };

// How long a step of the flow may take to show.
const FLOW_STEP_MS = 15_000;

export async function filesFlow(url: string, profile: Profile): Promise<FilesFlow> {
  const chrome = await chromeLauncher.launch({ chromePath: chromiumPath(), chromeFlags: [...ISOLATION_ARGS, '--headless=new', '--no-sandbox'], logLevel: 'silent' });
  const browser = await puppeteer.connect({ browserURL: `http://127.0.0.1:${chrome.port}`, defaultViewport: null });
  try {
    const page = await browser.newPage();
    const screen = screenEmulationMetrics[profile]!;
    await page.setViewport({ width: screen.width, height: screen.height, deviceScaleFactor: screen.deviceScaleFactor, isMobile: screen.mobile, hasTouch: screen.mobile });
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForSelector(SHELL.ready, { timeout: FLOW_STEP_MS });
    const flow = await startFlow(page as unknown as Parameters<typeof startFlow>[0], { config: profile === 'desktop' ? desktopConfig : undefined, flags: { logLevel: 'silent', screenEmulation: { disabled: true } } });
    const touch = (await page.evaluate(() => document.documentElement.getAttribute('data-shell'))) === 'mobile';
    const press = (selector: string) => (touch ? page.tap(selector) : page.click(selector));
    const open = (selector: string) => (touch ? page.tap(selector) : page.click(selector, { count: 2 }));
    const shows = (selector: string) => page.waitForSelector(selector, { visible: true, timeout: FLOW_STEP_MS });
    await flow.startTimespan();
    await press(touch ? FILES.icon : FILES.dockItem);
    await shows(FILES.list);
    await open(FILES.row(`${FILES_HOME}/specs`));
    await shows(`${FILES.rows}[data-path^="${FILES_HOME}/specs/"]`);
    const spec = await page.$eval(FILES.rows, (row) => row.getAttribute('data-path') ?? '');
    await open(FILES.row(spec));
    await shows(`${FILES.specText}[aria-busy="false"]`);
    if (touch) await press(FILES.back);
    await press(`${FILES.root} .files-up`);
    await shows(FILES.row(`${FILES_HOME}/readme`));
    await open(FILES.row(`${FILES_HOME}/readme`));
    await shows(`${FILES.preview}[aria-label="readme"] pre`);
    await flow.endTimespan();
    await flow.snapshot();
    const { steps } = await flow.createFlowResult();
    const [timespan, snapshot] = steps.map((step) => step.lhr);
    if (timespan === undefined || snapshot === undefined) throw new Error(`Lighthouse's flow gave ${steps.length} steps, expected 2`);
    for (const lhr of [timespan, snapshot]) if (lhr.runtimeError !== undefined) throw new Error(`Lighthouse could not measure Files at ${url}: ${lhr.runtimeError.code} ${lhr.runtimeError.message}`);
    return {
      snapshot: Object.fromEntries(FILES_SNAPSHOT_CATEGORIES.map((id) => [id, Math.round((snapshot.categories[id]?.score ?? 0) * 100)])),
      timespan: Object.fromEntries(
        FILES_TIMESPAN_AUDITS.map((id) => {
          const audit = timespan.audits[id];
          return [id, { score: audit?.score === null || audit?.score === undefined ? null : Math.round(audit.score * 100), shown: audit?.displayValue ?? '' }];
        }),
      ),
    };
  } finally {
    await browser.disconnect();
    chrome.kill();
  }
}

// `runs` flows of the root on one profile, one Chromium each.
export async function filesFlows(url: string, profile: Profile, runs = RUNS): Promise<FilesFlow[]> {
  const flows: FilesFlow[] = [];
  for (let run = 0; run < runs; run += 1) flows.push(await filesFlow(url, profile));
  return flows;
}

// The median of each snapshot category and each timespan audit over the
// flows, as the navigation runs take theirs, and a problem for each under 90
// or that measured nothing: on `<profile>/files-snapshot` and
// `<profile>/files-timespan`.
export function filesFlowProblems(flows: readonly FilesFlow[], pageLabel: string, profile: Profile): { snapshot: Problem[]; timespan: Problem[] } {
  const problem = (variant: string, type: string, subject: string, detail: string): Problem => ({ part: 'lighthouse', page: pageLabel, variant: `${profile}/${variant}`, type, subject, detail });
  const listed = (values: readonly (number | null)[]) => values.map((value) => (value === null ? '-' : String(value))).join(', ');
  return {
    snapshot: FILES_SNAPSHOT_CATEGORIES.flatMap((id) => {
      const values = flows.map((flow) => flow.snapshot[id] ?? 0);
      const value = median(values);
      return value < MIN_SCORE ? [problem('files-snapshot', 'low-score', id, `${value} with Files open (runs ${listed(values)}); needs ${MIN_SCORE}`)] : [];
    }),
    timespan: FILES_TIMESPAN_AUDITS.flatMap((id) => {
      const values = flows.map((flow) => flow.timespan[id]?.score ?? null);
      const shown = flows.map((flow) => flow.timespan[id]?.shown ?? '').join(', ');
      if (values.some((value) => value === null)) return [problem('files-timespan', 'not-measured', id, `measured nothing in a run while Files opened a folder, a spec and a text file (runs ${listed(values)})`)];
      const value = median(values as number[]);
      return value < MIN_SCORE ? [problem('files-timespan', 'low-score', id, `${value} (runs ${listed(values)}: ${shown}) while Files opened a folder, a spec and a text file; needs ${MIN_SCORE}`)] : [];
    }),
  };
}

// ---- Settings (012-settings FR-073, tasks.md T086) ---------------------------
//
// On each profile, one user flow at the root, as Files' is: Settings opened
// from the dock or its icon, Appearance shown, a preset chosen and its theme
// change run to its end, then a snapshot whose Accessibility, Best Practices
// and SEO must score 90 or more. Its line is `<profile>/settings-snapshot`.

// One flow's snapshot category scores, 0 to 100.
export type SettingsFlow = Record<string, number>;

// How long the theme change may take to end: its 600 ms and some frames.
const THEME_CHANGE_MS = 1_000;

export async function settingsFlow(url: string, profile: Profile): Promise<SettingsFlow> {
  const chrome = await chromeLauncher.launch({ chromePath: chromiumPath(), chromeFlags: [...ISOLATION_ARGS, '--headless=new', '--no-sandbox'], logLevel: 'silent' });
  const browser = await puppeteer.connect({ browserURL: `http://127.0.0.1:${chrome.port}`, defaultViewport: null });
  try {
    const page = await browser.newPage();
    const screen = screenEmulationMetrics[profile]!;
    await page.setViewport({ width: screen.width, height: screen.height, deviceScaleFactor: screen.deviceScaleFactor, isMobile: screen.mobile, hasTouch: screen.mobile });
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForSelector(SHELL.ready, { timeout: FLOW_STEP_MS });
    const flow = await startFlow(page as unknown as Parameters<typeof startFlow>[0], { config: profile === 'desktop' ? desktopConfig : undefined, flags: { logLevel: 'silent', screenEmulation: { disabled: true } } });
    const touch = (await page.evaluate(() => document.documentElement.getAttribute('data-shell'))) === 'mobile';
    const shell = touch ? 'mobile' : 'desktop';
    const press = (selector: string) => (touch ? page.tap(selector) : page.click(selector));
    const shows = (selector: string) => page.waitForSelector(selector, { visible: true, timeout: FLOW_STEP_MS });
    await press(touch ? SETTINGS.icon : SETTINGS.dockItem);
    await shows(touch ? SETTINGS.list : SETTINGS.nav);
    if (touch) await press(SETTINGS.section('appearance', shell));
    await shows(SETTINGS.picker);
    await press(SETTINGS.preset('violet'));
    await page.waitForFunction(() => document.documentElement.dataset['palette'] === 'violet', { timeout: FLOW_STEP_MS });
    await new Promise((resolve) => setTimeout(resolve, THEME_CHANGE_MS));
    await flow.snapshot();
    const { steps } = await flow.createFlowResult();
    const snapshot = steps[0]?.lhr;
    if (snapshot === undefined) throw new Error(`Lighthouse's flow gave ${steps.length} steps, expected 1`);
    if (snapshot.runtimeError !== undefined) throw new Error(`Lighthouse could not measure Settings at ${url}: ${snapshot.runtimeError.code} ${snapshot.runtimeError.message}`);
    return Object.fromEntries(FILES_SNAPSHOT_CATEGORIES.map((id) => [id, Math.round((snapshot.categories[id]?.score ?? 0) * 100)]));
  } finally {
    await browser.disconnect();
    chrome.kill();
  }
}

// `runs` flows of the root on one profile, one Chromium each.
export async function settingsFlows(url: string, profile: Profile, runs = RUNS): Promise<SettingsFlow[]> {
  const flows: SettingsFlow[] = [];
  for (let run = 0; run < runs; run += 1) flows.push(await settingsFlow(url, profile));
  return flows;
}

// The median of each snapshot category over the flows, and a problem for
// each under 90, on `<profile>/settings-snapshot`.
export function settingsFlowProblems(flows: readonly SettingsFlow[], pageLabel: string, profile: Profile): Problem[] {
  return FILES_SNAPSHOT_CATEGORIES.flatMap((id) => {
    const values = flows.map((flow) => flow[id] ?? 0);
    const value = median(values);
    const listed = [...values].sort((a, b) => a - b).join(', ');
    return value < MIN_SCORE ? [{ part: 'lighthouse' as const, page: pageLabel, variant: `${profile}/settings-snapshot`, type: 'low-score', subject: id, detail: `${value} with Settings open (runs ${listed}); needs ${MIN_SCORE}` }] : [];
  });
}
