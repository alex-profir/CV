// Files on a phone (012-files-app US5, FR-037) at 375 × 812 with touch only:
// every action of Stories 1 and 2 is done with taps through the list, Back
// and Actions, and every control and row is at least 44 × 44 CSS px. Taps
// alone get through it all, so nothing needs a swipe, a long press or a drag.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { filesText } from '../../src/apps/files/files-text.ts';
import { act, DIALOG, EDITOR, FILES, HOME, NAME_FIELD, openEntry, openFilesPage, PHONE, place, PREVIEW, row, seeded } from '../helpers/files.ts';

vi.setConfig({ testTimeout: 120_000 });

// Every visible control and row in Files smaller than 44 × 44.
const small = (page: Page) =>
  page.locator(`${FILES} button, ${FILES} [role="option"], ${FILES} [role="menuitem"], ${FILES} input, ${FILES} a`).evaluateAll((elements) =>
    elements.flatMap((element) => {
      const { width, height } = element.getBoundingClientRect();
      const shown = width > 0 && height > 0 && getComputedStyle(element).visibility !== 'hidden';
      return shown && (width < 44 || height < 44) ? [`${element.className || element.tagName} "${(element.textContent ?? '').trim().slice(0, 20)}" ${Math.round(width)}×${Math.round(height)}`] : [];
    }),
  );

const back = async (page: Page) => {
  await page.locator(`${PREVIEW} .files-back`).tap();
  await page.waitForSelector(PREVIEW, { state: 'detached' });
};

describe('012-files-app-FR-037: every action is a tap away on a phone, on 44 × 44 targets', () => {
  test('browse, open, make, edit and save, rename, delete and reset by taps, each state with no small target', async () => {
    const page = await openFilesPage(seeded(PHONE, [{ path: `${HOME}/notes.txt`, kind: 'file', text: 'Buy bread' }]));
    const sizes: Record<string, string[]> = { list: await small(page) };

    await openEntry(page, `${HOME}/work`, true);
    expect(await place(page)).toBe('~/work');
    await page.locator(`${FILES} .files-up`).tap();
    await expect.poll(() => place(page)).toBe('~');

    await openEntry(page, `${HOME}/notes.txt`, true);
    await page.waitForSelector(EDITOR);
    sizes['preview'] = await small(page);
    await page.locator(EDITOR).tap();
    await page.keyboard.type(' and milk');
    await page.locator(`${PREVIEW} .files-save`).tap();
    await expect.poll(() => page.locator(`${PREVIEW} .files-save-state`).innerText()).toBe(filesText.saved);
    await back(page);

    await page.locator(`${FILES} .files-actions-button`).tap();
    sizes['actions'] = await small(page);
    await page.locator(`${FILES} .files-actions-item[data-action="newFolder"]`).tap();
    await page.waitForSelector(NAME_FIELD);
    sizes['naming'] = await small(page);
    await page.locator(NAME_FIELD).fill('mine');
    await page.locator(NAME_FIELD).press('Enter');
    await expect.poll(() => page.locator(row(`${HOME}/mine`)).count()).toBe(1);

    // Rename and Delete in Actions act on the entry just made or renamed.
    await act(page, 'rename', true);
    await page.locator(NAME_FIELD).fill('ours');
    await page.locator(NAME_FIELD).press('Enter');
    await expect.poll(() => page.locator(row(`${HOME}/ours`)).count()).toBe(1);

    await act(page, 'delete', true);
    await page.waitForSelector(DIALOG);
    sizes['dialog'] = await small(page);
    await page.locator(DIALOG).getByRole('button', { name: filesText.delete }).tap();
    await expect.poll(() => page.locator(row(`${HOME}/ours`)).count()).toBe(0);

    await act(page, 'reset', true);
    await page.locator(DIALOG).getByRole('button', { name: filesText.reset }).tap();
    await expect.poll(() => page.locator(row(`${HOME}/notes.txt`)).count()).toBe(0);

    expect(sizes).toEqual({ list: [], preview: [], actions: [], naming: [], dialog: [] });
  });
});
