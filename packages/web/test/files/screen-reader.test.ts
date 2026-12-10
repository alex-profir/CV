// Files with a screen reader (012-files-app US5, FR-036; research R16) at
// 1440 px: one list box with one Tab stop and `aria-activedescendant`; each
// option named by its name, kind and "read only"; a folder opening says its
// place and count; making, renaming, deleting, saving and resetting say what
// they did; the editor says whether it is saved; focus lands on the renamed
// entry, and after a delete on the next entry, or the one before when last.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { filesText } from '../../src/apps/files/files-text.ts';
import { fill } from '../../src/site-text.ts';
import { act, DESKTOP, DIALOG, EDITOR, heard, HOME, LIST, lsOf, makeNamed, NAME_FIELD, openEntry, openFilesPage, recording, row, seeded } from '../helpers/files.ts';

vi.setConfig({ testTimeout: 120_000 });

const SEEDS = [
  { path: `${HOME}/a.txt`, kind: 'file' as const, text: 'one' },
  { path: `${HOME}/b.txt`, kind: 'file' as const, text: 'two' },
  { path: `${HOME}/c.txt`, kind: 'file' as const, text: 'three' },
];

// Seeded after recording, so both init scripts run.
const open = () => openFilesPage(seeded(recording(DESKTOP), SEEDS));
const selected = (page: Page) => page.locator(`${LIST} [role="option"][aria-selected="true"]`).getAttribute('data-path');

async function select(page: Page, path: string): Promise<void> {
  await page.locator(LIST).focus();
  await page.keyboard.press('Home');
  for (let step = 0; step < 40 && (await selected(page)) !== path; step += 1) await page.keyboard.press('ArrowDown');
}

// The text the shell's status region showed last.
const last = async (page: Page) => (await page.evaluate(() => (window as unknown as { heard: string[] }).heard.slice())).at(-1);

describe('012-files-app-FR-036: Files is read as one list, and says what it does', () => {
  test('one list box, one Tab stop, its active option named; names with kind and read only', async () => {
    const page = await open();
    const list = page.locator(LIST);
    expect(await list.getAttribute('role')).toBe('listbox');
    expect(await list.getAttribute('tabindex')).toBe('0');
    expect(await page.locator(`${LIST} [role="option"][tabindex]`).count()).toBe(0);
    await select(page, `${HOME}/a.txt`);
    const active = await list.getAttribute('aria-activedescendant');
    expect(await page.locator(`#${active}`).getAttribute('data-path')).toBe(`${HOME}/a.txt`);
    expect(await page.locator(row(`${HOME}/a.txt`)).getAttribute('aria-label')).toBe(`a.txt, ${filesText.kinds.text}`);
    expect(await page.locator(row(`${HOME}/work`)).getAttribute('aria-label')).toBe(`work, ${filesText.kinds.folder}, read only`);
  });

  test('opening work says its place and count; making, renaming, deleting, saving and resetting say what they did', async () => {
    const page = await open();
    const count = (await lsOf(`${HOME}/work`)).length;
    await openEntry(page, `${HOME}/work`);
    await expect.poll(() => last(page)).toBe(fill(filesText.announce.folder[count === 1 ? 'one' : 'other'], { place: '~/work', n: count }));
    await page.keyboard.press('Backspace');

    await makeNamed(page, 'folder', 'mine');
    await expect.poll(() => heard(page)).toContain(fill(filesText.announce.made, { name: 'untitled folder' }));
    await expect.poll(() => heard(page)).toContain(fill(filesText.announce.renamed, { old: 'untitled folder', new: 'mine' }));

    await select(page, `${HOME}/a.txt`);
    await page.keyboard.press('Enter');
    await page.locator(EDITOR).focus();
    await page.locator(EDITOR).evaluate((editor: HTMLTextAreaElement) => editor.setSelectionRange(editor.value.length, editor.value.length));
    await page.keyboard.type('!');
    const state = page.locator(EDITOR);
    const described = async () => page.locator(`#${await state.getAttribute('aria-describedby')}`).innerText();
    await expect.poll(described).toContain(filesText.unsaved);
    await page.keyboard.press((await page.evaluate(() => /Mac/.test(navigator.platform))) ? 'Meta+S' : 'Control+S');
    await expect.poll(() => last(page)).toBe(fill(filesText.announce.saved, { name: 'a.txt' }));
    await expect.poll(described).toBe(filesText.saved);

    await select(page, `${HOME}/b.txt`);
    await page.keyboard.press('Delete');
    await page.locator(DIALOG).getByRole('button', { name: filesText.delete }).click();
    await expect.poll(() => last(page)).toBe(fill(filesText.announce.deleted, { name: 'b.txt' }));

    await act(page, 'reset');
    await page.locator(DIALOG).getByRole('button', { name: filesText.reset }).click();
    await expect.poll(() => last(page)).toBe(filesText.announce.reset);
  });

  test('focus is on the renamed entry after a rename; after a delete on the next entry, or the one before when it was last', async () => {
    const page = await open();
    await select(page, `${HOME}/a.txt`);
    await page.keyboard.press('F2');
    await page.locator(NAME_FIELD).fill('d.txt');
    await page.locator(NAME_FIELD).press('Enter');
    await expect.poll(() => page.evaluate((list) => document.activeElement?.matches(list), LIST)).toBe(true);
    expect(await selected(page)).toBe(`${HOME}/d.txt`);

    await select(page, `${HOME}/b.txt`);
    await page.keyboard.press('Delete');
    await page.locator(DIALOG).getByRole('button', { name: filesText.delete }).click();
    await expect.poll(() => selected(page)).toBe(`${HOME}/c.txt`);
    expect(await page.evaluate((list) => document.activeElement?.matches(list), LIST)).toBe(true);

    await select(page, `${HOME}/d.txt`);
    await page.keyboard.press('Delete');
    await page.locator(DIALOG).getByRole('button', { name: filesText.delete }).click();
    await expect.poll(() => selected(page)).toBe(`${HOME}/c.txt`);
  });
});
