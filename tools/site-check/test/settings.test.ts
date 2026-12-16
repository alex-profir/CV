// Settings in the site check (012-settings FR-070, FR-073, FR-074, tasks.md
// T082, T086): axe in each of Settings' states, the keyboard flow, a
// Lighthouse snapshot with Settings open on each profile, and the offline
// run, each passing on the real build; a copy with one fault fails the step
// it breaks, saying what failed. That the offline part's Settings lines
// pass on the real build is 005-os-shell-FR-059's test in offline.test.ts.
import fs from 'node:fs';
import path from 'node:path';
import type { Browser } from 'playwright';
import { afterAll, beforeAll, describe, expect, inject, onTestFinished, test, vi } from 'vitest';
import { launchChromium } from '../src/browser.ts';
import { SITE_DIR, readManifest, runCheck } from '../src/check.ts';
import { axeProblems } from '../src/parts/accessibility.ts';
import { settingsKeyboardProblems } from '../src/parts/keyboard.ts';
import { PROFILES, settingsFlowProblems, settingsFlows } from '../src/parts/lighthouse.ts';
import { renderProblem } from '../src/report.ts';
import type { Problem } from '../src/report.ts';
import { startServer } from '../src/server.ts';
import { SETTINGS_SHELL_STATES, reachState, shellContext, stateVariant, waitForShell } from '../src/shell-states.ts';
import type { ShellState } from '../src/shell-states.ts';
import { realSiteProject, replaceIn, seededCopy } from './helpers/root.ts';

vi.setConfig({ testTimeout: 600_000 });

let browser: Browser;

beforeAll(async () => {
  browser = await launchChromium();
});

afterAll(async () => {
  await browser?.close();
});

// A fresh page of `root`'s build at the state's size, the shell ready, given
// to `body`.
async function onRoot<T>(root: string, state: Pick<ShellState, 'shell' | 'width' | 'height'>, body: (page: import('playwright').Page) => Promise<T>): Promise<T> {
  const server = await startServer({ siteDir: path.join(root, SITE_DIR), manifest: readManifest(root) });
  const context = await browser.newContext({ serviceWorkers: 'block', ...shellContext(state) });
  try {
    const page = await context.newPage();
    await page.goto(`${server.url}/`, { waitUntil: 'load' });
    await waitForShell(page);
    return await body(page);
  } finally {
    await context.close();
    await server.close();
  }
}

const DESKTOP = { shell: 'desktop', width: 1440, height: 900 } as const;
const KEYBOARD = stateVariant('desktop', 'settings-keyboard', 1440);

describe('012-settings-FR-073: the accessibility part measures every Settings state in both shells, and axe finds nothing', () => {
  test('the driver lists each section, a preset chosen and both dialogs, and the phone’s list', () => {
    expect(SETTINGS_SHELL_STATES.map(({ shell, state, width }) => stateVariant(shell, state, width))).toEqual([
      ...['appearance', 'preset', 'accessibility', 'data', 'about', 'reset-files', 'reset-settings'].map((state) => `desktop/settings-${state}/1440px`),
      ...['list', 'appearance', 'preset', 'accessibility', 'data', 'about', 'reset-files', 'reset-settings'].map((state) => `mobile/settings-${state}/375px`),
    ]);
  });

  test('on the real build axe finds nothing in any of them', async () => {
    const root = realSiteProject();
    const found: Problem[] = [];
    for (const state of SETTINGS_SHELL_STATES) {
      found.push(
        ...(await onRoot(root, state, async (page) => {
          await reachState(page, state);
          return axeProblems(page, '/', stateVariant(state.shell, state.state, state.width));
        })),
      );
    }
    expect(found.map(renderProblem)).toEqual([]);
  });
});

describe('012-settings-FR-070: the keyboard part runs Settings’ flow on the desktop, checking focus and its indicator at each step', () => {
  test('on the real build the flow passes', async () => {
    expect((await onRoot(realSiteProject(), DESKTOP, (page) => settingsKeyboardProblems(page, '/', KEYBOARD))).map(renderProblem)).toEqual([]);
  });

  test('a copy whose picker ignores the arrow keys fails the step that chooses the next preset, and stops there', async () => {
    const root = seededCopy((copy) => replaceIn(copy, 'packages/web/src/apps/settings/Picker.tsx', ' onKeyDown={(event) => onKeyDown(event, index)}', ''));
    expect((await onRoot(root, DESKTOP, (page) => settingsKeyboardProblems(page, '/', KEYBOARD))).map(renderProblem)).toEqual([`keyboard / ${KEYBOARD} shortcut ArrowRight: the next preset was not chosen`]);
  });
});

describe('012-settings-FR-073: with Settings open and a preset chosen, a Lighthouse snapshot scores 90 or more in Accessibility, Best Practices and SEO on each profile', () => {
  test('on the real build both profiles pass', { timeout: 900_000 }, async () => {
    const out = inject('siteDir');
    const manifest = JSON.parse(fs.readFileSync(path.join(out, 'site-manifest.json'), 'utf8'));
    const server = await startServer({ siteDir: path.join(out, 'site'), manifest });
    onTestFinished(() => server.close());
    for (const profile of PROFILES) {
      const flows = await settingsFlows(`${server.url}/`, profile);
      expect(flows.map((flow) => Object.keys(flow)), profile).toEqual([0, 1, 2].map(() => ['accessibility', 'best-practices', 'seo']));
      expect(settingsFlowProblems(flows, '/', profile), profile).toEqual([]);
    }
  });
});

describe('012-settings-FR-074: offline, Settings works in both shells after one visit, its bundle and the wallpaper’s stored', () => {
  test("a copy whose worker doesn't store the wallpaper's bundle fails Settings' offline run in both shells, naming it, and nothing else", async () => {
    const root = seededCopy((copy) =>
      replaceIn(copy, 'packages/web/src/sw/service-worker.ts', 'const entries = PRECACHE.map(precacheEntry);', "const entries = PRECACHE.filter((path) => !/^\\/assets\\/wallpaper-[^/]*\\.js$/.test(path)).map(precacheEntry);"),
    );
    const report = await runCheck(root, { parts: ['offline'] });
    expect(report.problems.map(renderProblem)).toEqual([
      "offline / mobile/settings/375px not-stored wallpaper-: the wallpaper bundle is not in the worker's cache with the network off",
      "offline / desktop/settings/1440px not-stored wallpaper-: the wallpaper bundle is not in the worker's cache with the network off",
    ]);
  });
});
