// Reopening (012-settings US2 amended, FR-075 to FR-078, contracts/keeping.md
// The session) on the real build: a reload brings the windows back as they
// were, with no opening animation; with every window closed the desktop is
// empty; a link's app opens in front of them; a phone keeps its open app and
// its history entry; a damaged session or blocked storage gives the first load.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { frontWindow, openShell, openShellHeld, settle } from '../helpers/shell.ts';
import type { ShellOptions } from '../helpers/shell.ts';
import { DESKTOP, PHONE, seeded, seededSession } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

// Records every animation started on a window or a full-screen view.
const RECORD_ANIMATIONS = () => {
  const started: string[] = [];
  Object.assign(window, { windowAnimations: started });
  const real = Element.prototype.animate;
  Element.prototype.animate = function (this: Element, ...args: Parameters<Element['animate']>) {
    if (this.matches('#os .window, #os .full-screen')) started.push(this.getAttribute('data-view') ?? this.className);
    return real.apply(this, args);
  };
};

const recording = <T extends Partial<ShellOptions>>(options: T): T => ({
  ...options,
  beforeGoto: async (page) => {
    await options.beforeGoto?.(page);
    await page.addInitScript(RECORD_ANIMATIONS);
  },
});
const animations = (page: Page) => page.evaluate(() => (window as unknown as { windowAnimations: string[] }).windowAnimations.slice());

// Each window as drawn, by view: its box, stacking, focus and states. The
// DOM's order follows when each was opened, which a reload doesn't repeat.
const windows = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('#os .desktop-area > .window')].sort((a, b) => (a.dataset['view']! < b.dataset['view']! ? -1 : 1)).map((element) => ({
      view: element.getAttribute('data-view'),
      box: [element.style.left, element.style.top, element.style.width, element.style.height],
      z: element.style.zIndex,
      focused: element.getAttribute('aria-current') === 'true',
      minimized: element.hidden,
      maximized: element.hasAttribute('data-maximized'),
    })),
  );

async function reload(page: Page): Promise<void> {
  await page.reload();
  await page.waitForSelector('#os[data-ready]', { state: 'attached' });
}

describe('012-settings-FR-075 012-settings-FR-076: a reload brings the windows back as they were, with no animation', () => {
  test('the Terminal moved and focused, About minimized and the CV maximized come back the same, and nothing animates', async () => {
    const page = await openShell(recording(DESKTOP));
    await page.locator('#os .dock-item[data-app="terminal"]').click();
    await settle(page);
    const title = page.locator('#os .window[data-view="terminal"] .title-bar');
    const at = (await title.boundingBox())!;
    await page.mouse.move(at.x + 200, at.y + 10);
    await page.mouse.down();
    await page.mouse.move(at.x + 260, at.y + 90, { steps: 5 });
    await page.mouse.up();
    await page.getByRole('button', { name: 'Maximize CV' }).click();
    await page.click('#menu-title-site');
    await page.getByRole('menuitem', { name: 'About this site' }).click();
    await settle(page);
    await page.getByRole('button', { name: 'Minimize About this site' }).click();
    await page.locator('#os .dock-item[data-app="terminal"]').click();
    await settle(page);
    const before = await windows(page);
    expect(before.map((window) => window.view).sort()).toEqual(['about', 'cv', 'terminal']);
    await reload(page);
    expect(await animations(page)).toEqual([]);
    expect(await windows(page)).toEqual(before);
    expect(await frontWindow(page)).toBe('terminal');
  });

  test('with every window closed the desktop comes back empty', async () => {
    const page = await openShell(DESKTOP);
    await page.getByRole('button', { name: 'Close CV' }).click();
    await settle(page);
    await reload(page);
    await settle(page);
    expect(await windows(page)).toEqual([]);
  });

  test('a link to the Playground opens in front of the restored windows', async () => {
    const terminal = { id: 'terminal', geometry: { x: 120, y: 40, width: 760, height: 536 }, minimized: false, maximized: null, specs: false };
    const page = await openShell({ ...seededSession(DESKTOP, { layout: { shell: 'desktop', windows: [terminal], focused: 'terminal', open: null } }), path: '/#playground' });
    await page.locator('#os .window[data-view="playground"]').waitFor();
    expect((await windows(page)).map((window) => window.view).sort()).toEqual(['playground', 'terminal']);
    expect(await frontWindow(page)).toBe('playground');
  });
});

// Five overlapping windows, front first: the Terminal focused in front,
// Settings and Files behind it, the CV maximized and the Playground minimized.
const at = (x: number, y: number) => ({ x, y, width: 760, height: 536 });
const STACKED = {
  layout: {
    shell: 'desktop',
    windows: [
      { id: 'terminal', geometry: at(200, 120), minimized: false, maximized: null, specs: false },
      { id: 'settings', geometry: at(160, 90), minimized: false, maximized: null, specs: false },
      { id: 'files', geometry: at(120, 60), minimized: false, maximized: null, specs: false },
      { id: 'cv', geometry: at(80, 30), minimized: false, maximized: at(80, 30), specs: false },
      { id: 'playground', geometry: at(40, 20), minimized: true, maximized: null, specs: false },
    ],
    focused: 'terminal',
    open: null,
  },
};

// The windows front to back, the focused one, and which are minimized and maximized.
const stacking = async (page: Page) => {
  const all = await windows(page);
  const shown = all.filter((window) => !window.minimized).sort((a, b) => Number(b.z) - Number(a.z));
  return {
    order: shown.map((window) => window.view),
    focused: all.filter((window) => window.focused).map((window) => window.view),
    minimized: all.filter((window) => window.minimized).map((window) => window.view),
    maximized: all.filter((window) => window.maximized).map((window) => window.view),
  };
};

// Every app's own content is there: each mounts after the restore.
async function appsLoaded(page: Page): Promise<void> {
  for (const selector of ['.settings nav', '.files [data-focus-home]', '.terminal [data-focus-home]', '.cv-app']) await page.locator(`#os .window ${selector}`).first().waitFor({ state: 'attached' });
  await page.locator('#os .window[data-view="playground"] textarea[data-focus-home]').waitFor({ state: 'attached', timeout: 60_000 });
  await settle(page);
}

describe('012-settings-FR-075: a reload keeps the stacking order and the focused window, whichever apps load after it', () => {
  test('the Terminal in front of Settings, Files, the maximized CV and the minimized Playground stays in front and focused once every app has loaded', async () => {
    const page = await openShell(seededSession(DESKTOP, STACKED));
    await appsLoaded(page);
    const kept = { order: ['terminal', 'settings', 'files', 'cv'], focused: ['terminal'], minimized: ['playground'], maximized: ['cv'] };
    expect(await stacking(page)).toEqual(kept);
    await reload(page);
    await appsLoaded(page);
    expect(await stacking(page)).toEqual(kept);
  });

  test('Files raised through the dock stays in front after a reload', async () => {
    const page = await openShell(seededSession(DESKTOP, STACKED));
    await appsLoaded(page);
    await page.locator('#os .dock-item[data-app="files"]').click();
    await settle(page);
    expect((await stacking(page)).order[0]).toBe('files');
    await reload(page);
    await appsLoaded(page);
    expect(await stacking(page)).toEqual({ order: ['files', 'terminal', 'settings', 'cv'], focused: ['files'], minimized: ['playground'], maximized: ['cv'] });
  });
});

describe('012-settings-FR-076: a phone reload keeps the open app and its history entry', () => {
  test('the Terminal open, reloaded: still open with no animation and no new entry; Back goes home, and the next leaves', async () => {
    const page = await openShell(recording(PHONE));
    const url = page.url();
    await page.goto('about:blank');
    await page.goto(url);
    await page.waitForSelector('#os[data-ready]', { state: 'attached' });
    await page.locator('#os .app-icon[data-view="terminal"]').tap();
    await page.locator('#os .full-screen[data-view="terminal"]').waitFor();
    const length = await page.evaluate(() => history.length);
    await reload(page);
    await page.locator('#os .full-screen[data-view="terminal"]').waitFor();
    expect(await animations(page)).toEqual([]);
    expect(await page.evaluate(() => history.length)).toBe(length);
    await page.goBack();
    await expect.poll(() => page.locator('#os .full-screen').count()).toBe(0);
    expect(new URL(page.url()).pathname).toBe('/');
    await page.goBack();
    expect(page.url()).toBe('about:blank');
  });
});

describe('012-settings-FR-078: a damaged session or blocked storage gives the first load, with no error', () => {
  test.each([
    ['damaged text', (options: Partial<ShellOptions>) => seeded(options, 'cv-session', '{"format":1,"layout":{"shell":"desk')],
    ['a layout of the wrong shape', (options: Partial<ShellOptions>) => seededSession(options, { layout: { shell: 'desktop', windows: 'cv', focused: null, open: null } })],
    [
      'storage that throws',
      (options: Partial<ShellOptions>) => ({
        ...options,
        beforeGoto: async (page: Page) => {
          await page.addInitScript(() => {
            Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError'); } });
          });
        },
      }),
    ],
  ])('%s: the CV window alone, focused', async (_, setUp) => {
    const errors: string[] = [];
    const options = setUp(DESKTOP);
    const page = await openShell({
      ...DESKTOP,
      ...options,
      beforeGoto: async (target) => {
        target.on('pageerror', (error) => errors.push(error.message));
        await options.beforeGoto?.(target);
      },
    } as ShellOptions);
    await settle(page);
    expect((await windows(page)).map(({ view, focused, minimized, maximized }) => ({ view, focused, minimized, maximized }))).toEqual([{ view: 'cv', focused: true, minimized: false, maximized: false }]);
    expect(errors).toEqual([]);
  });
});

const TERMINAL = { id: 'terminal', geometry: { x: 120, y: 40, width: 760, height: 536 }, minimized: false, maximized: null, specs: false };
const KEPT = { layout: { shell: 'desktop', windows: [TERMINAL], focused: 'terminal', open: null } };
const visibility = (page: Page, selector: string) => page.locator(selector).first().evaluate((element) => getComputedStyle(element).visibility);
const restoring = (page: Page) => page.evaluate(() => document.documentElement.hasAttribute('data-restoring'));

describe('012-settings-FR-077: the default layout never shows before the restored one', () => {
  test.each([
    ['desktop', DESKTOP, '#os .desktop-area > .window[data-view="cv"]'],
    ['phone', PHONE, '#os .home .app-grid'],
  ])('%s: with a layout kept, the pre-rendered default waits unseen until the shell restores it', async (_, shell, selector) => {
    const { page, release } = await openShellHeld(seededSession(shell, KEPT));
    expect(await restoring(page)).toBe(true);
    expect(await visibility(page, selector)).toBe('hidden');
    await release();
    expect(await restoring(page)).toBe(false);
    if (shell === DESKTOP) expect((await windows(page)).map((window) => window.view)).toEqual(['terminal']);
    else expect(await visibility(page, selector)).toBe('visible');
  });

  test('a first visit holds nothing back', async () => {
    const { page } = await openShellHeld(DESKTOP);
    expect(await restoring(page)).toBe(false);
    expect(await visibility(page, '#os .desktop-area > .window[data-view="cv"]')).toBe('visible');
  });

  test('with the shell\'s script never running, CSS alone shows the default window after the reveal\'s delay', async () => {
    const { page } = await openShellHeld(seededSession(DESKTOP, KEPT));
    const cv = '#os .desktop-area > .window[data-view="cv"]';
    expect(await visibility(page, cv)).toBe('hidden');
    await expect.poll(() => visibility(page, cv), { timeout: 10_000 }).toBe('visible');
    expect(await restoring(page)).toBe(true);
  });
});
