// The editor (010-files-app US2, FR-015, FR-016, FR-023) at 1440 px on the
// real build: a new file opens empty in it; typing marks the text unsaved in
// words; Save and Cmd+S on a Mac (Ctrl+S elsewhere) write it, say so and
// announce it; Tab leaves; a save past 1 MB is refused and keeps the text;
// every move away from unsaved text asks first, and each answer does what it
// says; a reload shows the saved text only. With the Terminal beside it
// (FR-017), the open file follows what the Terminal writes, moves and deletes,
// as it does a reset, and the folder shown follows `rm -r`.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { filesText } from '../../src/apps/files/files-text.ts';
import { settle, waitForReady } from '../helpers/shell.ts';
import { openTerminal, typeLine } from '../helpers/terminal.ts';
import type { Seed } from '../helpers/files.ts';
import { act, DESKTOP, DIALOG, EDITOR, FILES, FILES_WINDOW, heard, HOME, kept, nameIt, NOTICE, openEntry, openFilesPage, place, PREVIEW, recording, row, seeded } from '../helpers/files.ts';

vi.setConfig({ testTimeout: 120_000 });

const SAVE = `${PREVIEW} .files-save`;
const STATE = `${PREVIEW} .files-save-state`;

async function type(page: Page, text: string): Promise<void> {
  await page.locator(EDITOR).focus();
  await page.locator(EDITOR).evaluate((editor: HTMLTextAreaElement) => editor.setSelectionRange(editor.value.length, editor.value.length));
  await page.keyboard.type(text);
}

// The unsaved question's heading, or null when none shows.
const question = async (page: Page) => ((await page.locator(DIALOG).count()) === 0 ? null : await page.locator(`${DIALOG} h2`).textContent());
const answer = async (page: Page, label: string) => {
  await page.locator(DIALOG).getByRole('button', { name: label, exact: true }).click();
  await settle(page);
};

describe('010-files-app-FR-015: a visitor\'s text file is edited in Files and saved with Save, Cmd+S or Ctrl+S', () => {
  test('a new file opens empty in the editor, which takes focus once it is named', async () => {
    const page = await openFilesPage(DESKTOP);
    await act(page, 'newFile');
    expect(await page.locator(EDITOR).inputValue()).toBe('');
    await nameIt(page, 'todo.txt');
    await expect.poll(() => page.evaluate(() => document.activeElement?.classList.contains('files-editor'))).toBe(true);
    expect(await page.locator(EDITOR).getAttribute('aria-label')).toBe('Text of todo.txt');
  });

  test('typing says "● Unsaved changes"; Save writes the text, shows "Saved todo.txt." and announces it', async () => {
    const page = await openFilesPage(seeded(recording(DESKTOP), [{ path: `${HOME}/todo.txt`, kind: 'file', text: 'Buy bread' }]));
    await openEntry(page, `${HOME}/todo.txt`);
    expect(await page.locator(STATE).textContent()).toBe(filesText.saved);
    await type(page, '\nCall the dentist');
    expect(await page.locator(STATE).textContent()).toBe(`● ${filesText.unsaved}`);
    expect(await page.locator(EDITOR).getAttribute('aria-describedby')).toBe(await page.locator(STATE).getAttribute('id'));
    await page.locator(SAVE).click();
    await settle(page);
    expect(await page.locator(STATE).textContent()).toBe(filesText.saved);
    expect(await page.locator(`${NOTICE} .files-notice-text`).textContent()).toBe('Saved todo.txt.');
    expect((await kept(page))[`${HOME}/todo.txt`]?.text).toBe('Buy bread\nCall the dentist');
    await expect.poll(() => heard(page)).toContain('Saved todo.txt');
  });

  test.each([
    ['macOS', 'Meta+s'],
    ['Windows', 'Control+s'],
  ] as const)('on %s, %s in the editor saves', async (platform, keys) => {
    const page = await openFilesPage(seeded({ ...DESKTOP, platform }, [{ path: `${HOME}/todo.txt`, kind: 'file', text: 'a' }]));
    await openEntry(page, `${HOME}/todo.txt`);
    await type(page, 'b');
    await page.keyboard.press(keys);
    await settle(page);
    expect((await kept(page))[`${HOME}/todo.txt`]?.text).toBe('ab');
    expect(await page.locator(STATE).textContent()).toBe(filesText.saved);
  });

  test('Tab moves focus out of the editor', async () => {
    const page = await openFilesPage(seeded(DESKTOP, [{ path: `${HOME}/todo.txt`, kind: 'file', text: 'a' }]));
    await openEntry(page, `${HOME}/todo.txt`);
    await page.locator(EDITOR).focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.classList.contains('files-editor'))).toBe(false);
    expect(await page.locator(EDITOR).inputValue()).toBe('a');
  });
});

describe('010-files-app-FR-023: a save past 1 MB is refused, the text kept', () => {
  test('D10 shows, the editor keeps its text and the file stays as it was', async () => {
    const big = 'x'.repeat(1_048_576 - 4);
    const page = await openFilesPage(seeded(DESKTOP, [{ path: `${HOME}/big.txt`, kind: 'file', text: big }, { path: `${HOME}/todo.txt`, kind: 'file', text: 'ab' }]));
    await openEntry(page, `${HOME}/todo.txt`);
    await type(page, 'cdef');
    await page.locator(SAVE).click();
    await settle(page);
    expect(await page.locator(`${NOTICE} .files-notice-text`).textContent()).toBe(filesText.notSavedSpace);
    expect(await page.locator(NOTICE).getAttribute('data-req')).toBe('010-files-app-FR-023');
    expect(await page.locator(EDITOR).inputValue()).toBe('abcdef');
    expect(await page.locator(STATE).textContent()).toBe(`● ${filesText.unsaved}`);
    expect((await kept(page))[`${HOME}/todo.txt`]?.text).toBe('ab');
    expect(await page.locator(`${FILES} .files-space-text`).textContent()).toBe('1 MB of 1 MB used');
    expect(await page.locator(`${FILES} .files-space`).getAttribute('data-level')).toBe('high');
  });
});

describe('010-files-app-FR-016: leaving unsaved text asks first; Save, Don\'t save and Cancel each do what they say', () => {
  test('opening another entry, Up, Home, closing the preview and closing the window each ask', async () => {
    const seeds = [
      { path: `${HOME}/notes`, kind: 'folder' as const },
      { path: `${HOME}/notes/todo.txt`, kind: 'file' as const, text: 'old' },
      { path: `${HOME}/notes/other.txt`, kind: 'file' as const, text: 'other' },
    ];
    const page = await openFilesPage(seeded(DESKTOP, seeds));
    const todo = `${HOME}/notes/todo.txt`;
    const edit = async () => {
      await openEntry(page, todo);
      await type(page, '!');
    };
    await openEntry(page, `${HOME}/notes`);

    // Another entry, then Cancel: nothing moves, the draft stays.
    await edit();
    await openEntry(page, `${HOME}/notes/other.txt`);
    expect(await question(page)).toBe('Save changes to todo.txt?');
    expect(await page.evaluate(() => document.activeElement?.textContent)).toBe(filesText.cancel);
    await answer(page, filesText.cancel);
    expect(await page.locator(`${PREVIEW} .files-preview-name`).textContent()).toBe('todo.txt');
    expect(await page.locator(EDITOR).inputValue()).toBe('old!');

    // Up, then Don't save: Files goes up and the file keeps its text.
    await page.locator(`${FILES} .files-up`).click();
    expect(await question(page)).toBe('Save changes to todo.txt?');
    await answer(page, filesText.dontSave);
    expect(await place(page)).toBe('~');
    expect((await kept(page))[todo]?.text).toBe('old');

    // Home, then Save: the text is written, then Files goes home.
    await openEntry(page, `${HOME}/notes`);
    await edit();
    await page.locator(`${FILES} .files-place-level[data-path="${HOME}"]`).click();
    expect(await question(page)).toBe('Save changes to todo.txt?');
    await answer(page, filesText.save);
    expect(await place(page)).toBe('~');
    expect((await kept(page))[todo]?.text).toBe('old!');

    // Closing the preview, then Escape, which is Cancel.
    await openEntry(page, `${HOME}/notes`);
    await edit();
    await page.locator(`${PREVIEW} .files-close-preview`).click();
    expect(await question(page)).toBe('Save changes to todo.txt?');
    await page.keyboard.press('Escape');
    await settle(page);
    expect(await question(page)).toBe(null);
    expect(await page.locator(EDITOR).inputValue()).toBe('old!!');

    // Closing Files' window waits for the answer, then closes.
    await page.locator(`${FILES_WINDOW} .control-close`).click();
    await settle(page);
    expect(await question(page)).toBe('Save changes to todo.txt?');
    expect(await page.locator(FILES_WINDOW).count()).toBe(1);
    await answer(page, filesText.dontSave);
    await expect.poll(() => page.locator(FILES_WINDOW).count()).toBe(0);
    expect((await kept(page))[todo]?.text).toBe('old!');
  });

  test('a reload shows the saved text only', async () => {
    const page = await openFilesPage(seeded(DESKTOP, [{ path: `${HOME}/todo.txt`, kind: 'file', text: 'saved' }]));
    await openEntry(page, `${HOME}/todo.txt`);
    await type(page, ' and not');
    await page.reload();
    await waitForReady(page);
    await page.locator('#os .dock-item[data-app="files"]').click();
    await page.waitForSelector(row(`${HOME}/todo.txt`));
    await openEntry(page, `${HOME}/todo.txt`);
    expect(await page.locator(EDITOR).inputValue()).toBe('saved');
  });
});

// Files and the Terminal open on a desktop, seeded; the Terminal in front.
async function besideTerminal(seeds: readonly Seed[]): Promise<Page> {
  const page = await openFilesPage(seeded(DESKTOP, seeds));
  await openTerminal(page, 'desktop');
  return page;
}

// A line run in the Terminal, then Files brought back to the front.
async function inTerminal(page: Page, line: string): Promise<void> {
  await typeLine(page, line);
  await page.locator('#os .dock-item[data-app="files"]').click();
  await settle(page);
}

const NAME = `${PREVIEW} .files-preview-name`;
const SAVE_AS = `${FILES} .files-save-as[role="dialog"]`;
const noticeText = (page: Page) => page.locator(`${NOTICE} .files-notice-text`).textContent();

describe('010-files-app-FR-017: the open file follows changes made elsewhere', () => {
  test('with nothing unsaved, the editor takes the text `echo` writes in the Terminal, with no notice', async () => {
    const page = await besideTerminal([{ path: `${HOME}/todo.txt`, kind: 'file', text: 'old' }]);
    await page.locator('#os .dock-item[data-app="files"]').click();
    await openEntry(page, `${HOME}/todo.txt`);
    await inTerminal(page, 'echo new > todo.txt');
    await expect.poll(() => page.locator(EDITOR).inputValue()).toBe('new\n');
    expect(await page.locator(STATE).textContent()).toBe(filesText.saved);
    expect(await page.locator(NOTICE).count()).toBe(0);
  });

  test('with unsaved text, the draft stays with D12; Show their version asks D09\'s question, then shows the Terminal\'s text', async () => {
    const page = await besideTerminal([{ path: `${HOME}/todo.txt`, kind: 'file', text: 'old' }]);
    await page.locator('#os .dock-item[data-app="files"]').click();
    await openEntry(page, `${HOME}/todo.txt`);
    await type(page, '!');
    await inTerminal(page, 'echo new > todo.txt');
    await expect.poll(() => noticeText(page)).toBe('todo.txt changed elsewhere. Your text is kept; saving replaces that change.');
    expect(await page.locator(NOTICE).getAttribute('data-req')).toBe('010-files-app-FR-017');
    expect(await page.locator(EDITOR).inputValue()).toBe('old!');
    expect(await page.locator(STATE).textContent()).toBe(`● ${filesText.unsaved}`);
    await page.locator(NOTICE).getByRole('button', { name: 'Show their version' }).click();
    await settle(page);
    expect(await question(page)).toBe('Save changes to todo.txt?');
    await answer(page, filesText.dontSave);
    expect(await page.locator(EDITOR).inputValue()).toBe('new\n');
    expect(await page.locator(STATE).textContent()).toBe(filesText.saved);
    expect(await page.locator(NOTICE).count()).toBe(0);
  });

  test('`mv` in the Terminal renames the preview with the file', async () => {
    const page = await besideTerminal([{ path: `${HOME}/todo.txt`, kind: 'file', text: 'old' }]);
    await page.locator('#os .dock-item[data-app="files"]').click();
    await openEntry(page, `${HOME}/todo.txt`);
    await type(page, '!');
    await inTerminal(page, 'mv todo.txt done.txt');
    await expect.poll(() => page.locator(NAME).textContent()).toBe('done.txt');
    expect(await page.locator(EDITOR).inputValue()).toBe('old!');
    await page.locator(SAVE).click();
    await settle(page);
    expect((await kept(page))[`${HOME}/done.txt`]?.text).toBe('old!');
    expect((await kept(page))[`${HOME}/todo.txt`]).toBe(undefined);
  });

  test('`rm` keeps the text unsaved with no file and D11; Save asks a name and a folder, refusing a taken name and a site folder', async () => {
    const page = await besideTerminal([
      { path: `${HOME}/todo.txt`, kind: 'file', text: 'old' },
      { path: `${HOME}/other.txt`, kind: 'file', text: 'other' },
    ]);
    await page.locator('#os .dock-item[data-app="files"]').click();
    await openEntry(page, `${HOME}/todo.txt`);
    await type(page, '!');
    await inTerminal(page, 'rm todo.txt');
    await expect.poll(() => noticeText(page)).toBe('todo.txt was deleted. Your text is still here, unsaved. Save to make a new file.');
    expect(await page.locator(NOTICE).getAttribute('data-req')).toBe('010-files-app-FR-017');
    expect(await page.locator(NAME).textContent()).toBe('(no name)');
    expect(await page.locator(EDITOR).inputValue()).toBe('old!');
    expect(await page.locator(STATE).textContent()).toBe(`● ${filesText.unsaved}`);

    await page.locator(SAVE).click();
    await settle(page);
    expect(await page.locator(`${SAVE_AS} h2`).textContent()).toBe('Save As');
    expect(await page.locator(`${SAVE_AS} .files-save-as-place`).textContent()).toBe('~');
    const field = page.locator(`${SAVE_AS} .files-name-field`);
    expect(await field.inputValue()).toBe('todo.txt');
    await field.fill('other.txt');
    await field.press('Enter');
    expect(await page.locator(`${SAVE_AS} .files-refusal`).textContent()).toBe('A file named other.txt is already in this folder. Pick another name.');
    await page.locator(`${SAVE_AS} .files-save-as-row`, { hasText: 'work/' }).dispatchEvent('click');
    expect(await page.locator(`${SAVE_AS} .files-refusal`).textContent()).toBe("work is part of the site and can't be changed.");
    expect(await page.locator(`${SAVE_AS} .files-save-as-place`).textContent()).toBe('~');
    expect((await kept(page))[`${HOME}/other.txt`]?.text).toBe('other');

    await field.fill('kept.txt');
    await page.locator(SAVE_AS).getByRole('button', { name: filesText.save, exact: true }).click();
    await settle(page);
    expect(await page.locator(SAVE_AS).count()).toBe(0);
    expect((await kept(page))[`${HOME}/kept.txt`]?.text).toBe('old!');
    expect(await page.locator(NAME).textContent()).toBe('kept.txt');
    expect(await page.locator(STATE).textContent()).toBe(filesText.saved);
  });

  test('Reset my files with a file open does what `rm` does', async () => {
    const page = await openFilesPage(seeded(DESKTOP, [{ path: `${HOME}/todo.txt`, kind: 'file', text: 'old' }]));
    await openEntry(page, `${HOME}/todo.txt`);
    await act(page, 'reset');
    await page.locator(DIALOG).getByRole('button', { name: filesText.reset, exact: true }).click();
    await settle(page);
    expect(await noticeText(page)).toBe('todo.txt was deleted. Your text is still here, unsaved. Save to make a new file.');
    expect(await page.locator(NAME).textContent()).toBe('(no name)');
    expect(await page.locator(EDITOR).inputValue()).toBe('old');
    expect(await page.locator(STATE).textContent()).toBe(`● ${filesText.unsaved}`);
    expect(await kept(page)).toEqual({});
  });

  test('Files showing a folder that `rm -r` deletes goes to the nearest folder above and says so', async () => {
    const page = await besideTerminal([
      { path: `${HOME}/notes`, kind: 'folder' },
      { path: `${HOME}/notes/deep`, kind: 'folder' },
      { path: `${HOME}/notes/deep/a.txt`, kind: 'file', text: 'a' },
    ]);
    await page.locator('#os .dock-item[data-app="files"]').click();
    await openEntry(page, `${HOME}/notes`);
    await openEntry(page, `${HOME}/notes/deep`);
    expect(await place(page)).toBe('~/notes/deep');
    await inTerminal(page, 'rm -r notes');
    await expect.poll(() => place(page)).toBe('~');
    expect(await noticeText(page)).toBe('deep was deleted elsewhere. Files went up to ~.');
    expect(await page.locator(row(`${HOME}/notes`)).count()).toBe(0);
  });
});
