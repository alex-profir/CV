// The engine's windows (010-files-app plan.md "Playground instances", FR-057)
// on the built site at 1440 px: beside the plain Playground's engine, a second
// one for a file's window, made through the engine's contract as the
// Playground makes one, on the same Monaco and TypeScript worker. Each window's
// code is its own file: the same top-level name in both is no redeclaration,
// and a run and Stop in one window leave the other's run alone.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { editorText, openPlaygroundPage, readErrors, run, running, setCode, stop, waitChecked, waitForCode } from '../helpers/playground.ts';

vi.setConfig({ testTimeout: 120_000 });

// A second engine, for `~/sort.ts`'s window, holding `code`. What it reports
// stays on `window.second`: each check's error codes, the logs and how its
// run ended.
async function openSecond(page: Page, code: string): Promise<void> {
  const entry = await page.evaluate(async () => ((await (await fetch(document.getElementById('os')!.dataset['playground']!)).json()) as { entry: string }).entry);
  // As a string, so the test's own build leaves its `import()` alone.
  await page.evaluate(`import(${JSON.stringify(entry)}).then((loaded) => { window.engineModule = loaded; })`);
  await page.evaluate(async (start) => {
    const engineModule = (window as unknown as { engineModule: { createEngine(init: unknown): Promise<Record<string, (...args: unknown[]) => unknown>> } }).engineModule;
    const state = { checks: [] as number[][], logs: 0, ended: null as string | null, engine: null as unknown, run: null as unknown };
    (window as unknown as { second: typeof state }).second = state;
    const noText = { editorName: '', packages: 'packages', runCommand: '', keysCommand: '', javascriptName: '', declarationsName: '' };
    state.engine = await engineModule.createEngine({
      uri: 'file:///home/guest/sort.ts',
      code: start,
      options: {},
      cvTypes: '',
      globalsTypes: '',
      theme: {},
      text: noText,
      mac: false,
      onChange: () => undefined,
      onCheck: (result: { diagnostics: { code: number; category: string }[] }) => void state.checks.push(result.diagnostics.filter((entry) => entry.category === 'error').map((entry) => entry.code)),
      onCheckLost: () => undefined,
      onCommand: () => undefined,
    });
  }, code);
}

const secondErrors = (page: Page) => page.evaluate(() => (window as unknown as { second: { checks: number[][] } }).second.checks.at(-1) ?? null);
const secondLogs = (page: Page) => page.evaluate(() => (window as unknown as { second: { logs: number } }).second.logs);
const secondEnded = (page: Page) => page.evaluate(() => (window as unknown as { second: { ended: string | null } }).second.ended);

// Runs the second window's code, counting its logs and keeping how it ended.
const runSecond = (page: Page) =>
  page.evaluate(() => {
    const state = (window as unknown as { second: { engine: { run(input: unknown, events: unknown): unknown }; run: unknown; logs: number; ended: string | null } }).second;
    state.ended = null;
    state.run = state.engine.run(
      { cv: null },
      {
        onStarted: () => undefined,
        onLogs: (batch: { entries: unknown[] }) => void (state.logs += batch.entries.length),
        onPending: () => undefined,
        onBlocked: () => undefined,
        onEnded: (outcome: { kind: string }) => void (state.ended = outcome.kind),
      },
    );
  });

const stopSecond = (page: Page) => page.evaluate(() => ((window as unknown as { second: { run: { stop(): void } } }).second.run.stop()));

describe('010-files-app-FR-057: each Playground window compiles and runs its own file', () => {
  test('`const x = 1` in two windows is no error in either', async () => {
    const page = await openPlaygroundPage();
    await setCode(page, 'const x = 1;');
    await waitForCode(page, 'const x = 1;');
    await waitChecked(page);
    // The second window's own code, checked as its own file: its error is
    // its own, and the plain Playground's code is untouched.
    await openSecond(page, 'const x = 1;\nconst y: number = "s";');
    await expect.poll(() => secondErrors(page)).toEqual([2322]);
    expect(await editorText(page)).toBe('const x = 1;');
    // The plain Playground's next check sees the second model, and no clash.
    await setCode(page, 'const x = 1;\nconsole.log(x);');
    await waitForCode(page, 'const x = 1;');
    await waitChecked(page);
    expect(await readErrors(page)).toEqual([]);
  });

  test("a run and Stop in one window leave the other's run alone", async () => {
    const page = await openPlaygroundPage();
    const ticking = 'setInterval(() => console.log("tick"), 50);';
    await setCode(page, ticking);
    await waitForCode(page, ticking);
    await waitChecked(page);
    await openSecond(page, ticking);
    await expect.poll(() => secondErrors(page)).toEqual([]);

    // Both run; Stop in the plain Playground leaves the second running.
    await run(page, { wait: 'start' });
    await runSecond(page);
    await expect.poll(() => secondLogs(page)).toBeGreaterThan(0);
    await stop(page);
    const logged = await secondLogs(page);
    await expect.poll(() => secondLogs(page)).toBeGreaterThan(logged);
    expect(await secondEnded(page)).toBeNull();

    // A run in the plain Playground leaves the second's going; Stop in the
    // second leaves the plain Playground's.
    await run(page, { wait: 'start' });
    expect(await secondEnded(page)).toBeNull();
    await stopSecond(page);
    await expect.poll(() => secondEnded(page)).toBe('stopped');
    expect(await running(page)).toBe(true);
    await stop(page);
  });
});
