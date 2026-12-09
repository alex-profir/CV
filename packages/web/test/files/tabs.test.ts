// Other tabs (012-files-app FR-025, research R5) on the built site: two pages
// in one browser context, at 1440 px. What one makes, renames, deletes and
// saves shows in the other's open Files within 2 seconds; both saving one file
// leaves both with the later text; the other's Terminal reads it at its next
// line.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { filesText } from '../../src/apps/files/files-text.ts';
import { settle, waitForReady } from '../helpers/shell.ts';
import { act, DESKTOP, DIALOG, EDITOR, HOME, kept, makeNamed, nameIt, NOTICE, openEntry, openFiles, openFilesPage, PREVIEW, row, seeded } from '../helpers/files.ts';
import { openTerminal, runGroup } from '../helpers/terminal.ts';
import type { Seed } from '../helpers/files.ts';

vi.setConfig({ testTimeout: 120_000 });

const WITHIN = { timeout: 2_000 };
const NAME = `${PREVIEW} .files-preview-name`;

// Two pages of one context, each with Files open.
async function twoTabs(seeds: readonly Seed[] = []): Promise<[Page, Page]> {
  const first = await openFilesPage(seeded(DESKTOP, seeds));
  const second = await first.context().newPage();
  await second.goto(first.url());
  await waitForReady(second);
  await openFiles(second);
  return [first, second];
}

async function type(page: Page, text: string): Promise<void> {
  await page.locator(EDITOR).focus();
  await page.locator(EDITOR).evaluate((editor: HTMLTextAreaElement) => editor.setSelectionRange(editor.value.length, editor.value.length));
  await page.keyboard.type(text);
}

const save = async (page: Page) => {
  await page.locator(`${PREVIEW} .files-save`).click();
  await settle(page);
};

describe('012-files-app-FR-025: a change in one tab shows in another\'s open Files', () => {
  test('making, saving, renaming and deleting in one tab each show in the other within 2 seconds', async () => {
    const [one, other] = await twoTabs();
    await makeNamed(one, 'file', 'shared.txt');
    await expect.poll(() => other.locator(row(`${HOME}/shared.txt`)).count(), WITHIN).toBe(1);
    await openEntry(other, `${HOME}/shared.txt`);

    await type(one, 'from one');
    await save(one);
    await expect.poll(() => other.locator(EDITOR).inputValue(), WITHIN).toBe('from one');

    await one.locator(row(`${HOME}/shared.txt`)).click();
    await act(one, 'rename');
    await nameIt(one, 'moved.txt');
    await expect.poll(() => other.locator(row(`${HOME}/moved.txt`)).count(), WITHIN).toBe(1);
    expect(await other.locator(row(`${HOME}/shared.txt`)).count()).toBe(0);
    await expect.poll(() => other.locator(NAME).textContent(), WITHIN).toBe('moved.txt');

    await one.locator(row(`${HOME}/moved.txt`)).click();
    await act(one, 'delete');
    await one.locator(DIALOG).getByRole('button', { name: filesText.delete, exact: true }).click();
    await settle(one);
    await expect.poll(() => other.locator(row(`${HOME}/moved.txt`)).count(), WITHIN).toBe(0);
    await expect.poll(() => other.locator(`${NOTICE} .files-notice-text`).textContent(), WITHIN).toBe('moved.txt was deleted. Your text is still here, unsaved. Save to make a new file.');
  });

  test('both saving the same file leaves both with the later text', async () => {
    const [one, other] = await twoTabs([{ path: `${HOME}/both.txt`, kind: 'file', text: 'start' }]);
    await openEntry(one, `${HOME}/both.txt`);
    await openEntry(other, `${HOME}/both.txt`);
    await type(one, ' one');
    await type(other, ' other');
    await save(one);
    // The other keeps its draft and says the file changed (D12).
    await expect.poll(() => other.locator(`${NOTICE} .files-notice-text`).textContent(), WITHIN).toBe('both.txt changed elsewhere. Your text is kept; saving replaces that change.');
    await save(other);
    await expect.poll(() => one.locator(EDITOR).inputValue(), WITHIN).toBe('start other');
    expect(await other.locator(EDITOR).inputValue()).toBe('start other');
    expect((await kept(one))[`${HOME}/both.txt`]?.text).toBe('start other');
  });

  test("the other tab's Terminal reads a file saved in one at its next line", async () => {
    const [one, other] = await twoTabs();
    await openTerminal(other, 'desktop');
    await makeNamed(one, 'file', 'note.txt');
    await type(one, 'saved in one');
    await save(one);
    const run = await runGroup(other, 'cat note.txt');
    expect((await run.locator('.run-output').innerText()).trim()).toBe('saved in one');
  });
});
