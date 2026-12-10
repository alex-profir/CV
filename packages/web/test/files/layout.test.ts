// Files' layout (010-files-app US5, FR-038): no horizontal scroll at 320 px
// or at 200% text size; a 255-character name wraps or is shortened with its
// full name kept for screen readers and in `title`; 500 entries scroll inside
// Files with no long task; nothing moves with reduced motion; a desktop window
// under 640 px shows the preview in place of the list, with Back.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { zoomText } from '../../../../tools/site-check/src/parts/layout.ts';
import { act, DESKTOP, DIALOG, EDITOR, FILES, HOME, LIST, openEntry, openFilesPage, optionName, PHONE, PREVIEW, row, seeded } from '../helpers/files.ts';
import type { Seed } from '../helpers/files.ts';
import { resize, settle } from '../helpers/shell.ts';

vi.setConfig({ testTimeout: 120_000 });

const LONG = `${'a'.repeat(251)}.txt`;
const SEEDS: Seed[] = [
  { path: `${HOME}/${LONG}`, kind: 'file', text: 'long' },
  { path: `${HOME}/notes.txt`, kind: 'file', text: 'Buy bread' },
];

// Each of these that scrolls sideways, and the page itself.
const sideways = (page: Page) =>
  page.evaluate(
    (selectors) => [
      ...(document.scrollingElement!.scrollWidth > window.innerWidth + 1 ? ['the page'] : []),
      ...selectors.flatMap((selector) => [...document.querySelectorAll<HTMLElement>(selector)].filter((element) => element.scrollWidth > element.clientWidth + 1).map(() => selector)),
    ],
    [LIST, PREVIEW, EDITOR, DIALOG, `${FILES} .files-text`],
  );

// List, preview with the editor, and a dialog, each checked for sideways scroll.
async function everyState(page: Page, phone: boolean): Promise<string[]> {
  const found = [...(await sideways(page))];
  await openEntry(page, `${HOME}/notes.txt`, phone);
  await page.waitForSelector(EDITOR);
  found.push(...(await sideways(page)));
  if (phone) await page.locator(`${PREVIEW} .files-back`).tap();
  else await page.locator(`${PREVIEW} .files-close-preview`).click();
  await act(page, 'reset', phone);
  await page.waitForSelector(DIALOG);
  found.push(...(await sideways(page)));
  return found;
}

describe('010-files-app-FR-038: Files fits narrow screens and large text', () => {
  test('at 320 px wide, nothing scrolls sideways in the list, the preview, the editor or a dialog', async () => {
    const page = await openFilesPage(seeded({ ...PHONE, width: 320 }, SEEDS));
    expect(await everyState(page, true)).toEqual([]);
  });

  test('at 200% text size on a desktop, nothing scrolls sideways', async () => {
    const page = await openFilesPage(seeded(DESKTOP, SEEDS));
    await zoomText(page, 2);
    await settle(page);
    expect(await everyState(page, false)).toEqual([]);
  });

  test('a 255-character name wraps or is shortened inside its row, its full name kept for screen readers and in its title', async () => {
    const page = await openFilesPage(seeded(DESKTOP, SEEDS));
    const long = page.locator(row(`${HOME}/${LONG}`));
    expect(await long.getAttribute('title')).toBe(LONG);
    expect((await optionName(page, row(`${HOME}/${LONG}`))).startsWith(`${LONG} `)).toBe(true);
    const fits = await long.evaluate((element) => {
      const name = element.querySelector<HTMLElement>('.files-name')!;
      return name.getBoundingClientRect().right <= element.getBoundingClientRect().right + 1 && element.scrollWidth <= element.clientWidth + 1;
    });
    expect(fits).toBe(true);
  });

  test('a folder of 500 entries scrolls inside Files, never the page, with no long task over 50 ms', async () => {
    const many: Seed[] = [{ path: `${HOME}/many`, kind: 'folder' }, ...Array.from({ length: 500 }, (_, index) => ({ path: `${HOME}/many/file-${String(index).padStart(3, '0')}.txt`, kind: 'file' as const, text: 'x' }))];
    const page = await openFilesPage({
      ...seeded(DESKTOP, many),
      beforeGoto: async (opened) => {
        await seeded(DESKTOP, many).beforeGoto!(opened);
        await opened.addInitScript(() => {
          const long: number[] = [];
          (window as unknown as { long: number[] }).long = long;
          new PerformanceObserver((list) => list.getEntries().forEach((entry) => long.push(entry.duration))).observe({ entryTypes: ['longtask'] });
        });
      },
    });
    await page.evaluate(() => ((window as unknown as { long: number[] }).long.length = 0));
    await openEntry(page, `${HOME}/many`);
    await expect.poll(() => page.locator(`${LIST} [role="option"]`).count()).toBe(500);
    await page.locator(LIST).evaluate((list) => (list.scrollTop = list.scrollHeight));
    await settle(page);
    const shown = await page.evaluate((selector) => {
      const list = document.querySelector<HTMLElement>(selector)!;
      return { inside: list.scrollHeight > list.clientHeight && list.scrollTop > 0, page: document.scrollingElement!.scrollHeight <= window.innerHeight + 1 };
    }, LIST);
    expect(shown).toEqual({ inside: true, page: true });
    expect(await page.evaluate(() => (window as unknown as { long: number[] }).long.filter((duration) => duration > 50))).toEqual([]);
  });

  test('with reduced motion, nothing in Files animates or has a transition', async () => {
    const page = await openFilesPage(seeded({ ...DESKTOP, reducedMotion: 'reduce' }, SEEDS));
    await openEntry(page, `${HOME}/notes.txt`);
    await act(page, 'reset');
    await page.waitForSelector(DIALOG);
    const moving = await page.evaluate((root) => {
      const files = document.querySelector(root)!;
      const elements = [files, ...files.querySelectorAll('*')];
      return [
        ...files.getAnimations({ subtree: true }).map((animation) => `animation ${(animation as CSSAnimation).animationName ?? ''}`),
        ...elements.filter((element) => getComputedStyle(element).transitionDuration.split(',').some((duration) => Number.parseFloat(duration) > 0)).map((element) => `transition on ${element.className}`),
      ];
    }, FILES);
    expect(moving).toEqual([]);
  });

  test('a desktop window under 640 px wide shows the preview in place of the list, with Back', async () => {
    const page = await openFilesPage(seeded(DESKTOP, SEEDS));
    // The window fits the narrower area, as a visitor's narrow browser has it.
    await resize(page, 620, 800);
    await settle(page);
    expect(await page.locator(FILES).evaluate((element) => element.getBoundingClientRect().width)).toBeLessThan(640);
    await openEntry(page, `${HOME}/notes.txt`);
    await page.waitForSelector(PREVIEW);
    expect(await page.locator(LIST).isVisible()).toBe(false);
    await page.locator(`${PREVIEW} .files-back`).click();
    await page.waitForSelector(PREVIEW, { state: 'detached' });
    expect(await page.locator(LIST).isVisible()).toBe(true);
  });
});
