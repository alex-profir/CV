// The Playground's files (010-files-app US4, contracts/playground.md) on the
// built site at 1440 px: Open…, Save and Save As… in its menu with VS Code's
// keys; Save As writes the shared files, which Files, `ls` and `ts-node` see;
// the title names the file and marks unsaved text; a reload keeps the
// unsaved text, which opening the file shows again; Open
// lists code files and folders; the Terminal's `mv` and `rm` are followed;
// anything that would replace unsaved text asks first.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { fill, siteText } from '../../src/site-text.ts';
import { filesText } from '../../src/apps/files/files-text.ts';
import { KEY_COMMANDS, keysFor } from '../../src/apps/playground/keys.ts';
import { examples } from '../../src/apps/playground/examples/index.ts';
import { settle, waitForReady } from '../helpers/shell.ts';
import { act, DIALOG as FILES_DIALOG, HOME, kept, row, seeded } from '../helpers/files.ts';
import type { Seed } from '../helpers/files.ts';
import { chooseExample, editorText, freshProfile, holdEngine, linkFrom, menu, MESSAGE, onMac, openPlayground, openPlaygroundPage, PLAYGROUND, primary, readErrors, setCode, TOOLBAR, waitChecked, waitForCode, waitReady } from '../helpers/playground.ts';
import { openTerminal, runGroup, typeLine } from '../helpers/terminal.ts';

vi.setConfig({ testTimeout: 180_000 });

const WINDOW = '#os .window[data-view="playground"]';
const TITLE = `${WINDOW} .window-title`;
const DIALOG = `${PLAYGROUND} .files-dialog[role="dialog"]`;
const FIELD = `${DIALOG} .files-name-field`;
const REFUSAL = `${DIALOG} .files-refusal`;
// The question over Save As before replacing a file (D23).
const QUESTION = `${PLAYGROUND} .files-dialog:not(.files-save-as)`;
const words = siteText.playground.menu;
const UNSAVED = ` · ${filesText.unsaved}`;

const title = (page: Page) => page.locator(TITLE).innerText();

// The window's menu items, in order, with their keys and whether disabled.
async function menuItems(page: Page) {
  await page.click('#menu-title-app');
  const items = await page.locator('#os .menu[role="menu"]:visible > .menu-item, #os .menu[role="menu"]:visible > .menu-separator').evaluateAll((nodes) =>
    nodes.map((node) => (node.classList.contains('menu-separator') ? '---' : `${node.querySelector('.label')?.textContent ?? ''}|${node.querySelector('.keys')?.textContent ?? ''}|${node.getAttribute('aria-disabled') === 'true' ? 'off' : 'on'}`)),
  );
  await page.keyboard.press('Escape');
  return items;
}

// Save As from the menu, a name typed in the folder it starts at, and Enter.
async function saveAs(page: Page, name: string): Promise<void> {
  await menu(page, words.saveAs);
  await page.waitForSelector(FIELD);
  await page.locator(FIELD).fill(name);
  await page.locator(FIELD).press('Enter');
}

// The Open dialog's rows as they read: a folder with its slash, `locked`
// beside a site folder.
const openRows = (page: Page) =>
  page.locator(`${DIALOG} .files-save-as-row`).evaluateAll((rows) =>
    rows.map((element) => {
      const name = element.querySelector('span:not(.files-open-kind)')?.textContent ?? '';
      return element.querySelector('.files-glyph-lock') === null ? name : `${name} locked`;
    }),
  );

// Opens a file through the Open dialog, from home.
async function openThrough(page: Page, ...steps: string[]): Promise<void> {
  await menu(page, words.open);
  await page.waitForSelector(DIALOG);
  for (const step of steps) await page.locator(`${DIALOG} .files-save-as-row`, { hasText: step }).first().click();
  await page.locator(`${DIALOG} .files-dialog-buttons button`, { hasText: filesText.open }).click();
  await page.waitForSelector(DIALOG, { state: 'detached' });
}

// What a Terminal line prints.
async function output(page: Page, line: string): Promise<string> {
  const run = await runGroup(page, line);
  const out = run.locator('.run-output');
  return (await out.count()) === 0 ? '' : (await out.innerText()).trim();
}

const toFront = async (page: Page, app: string) => {
  await page.locator(`#os .dock-item[data-app="${app}"]`).click();
  await settle(page);
};

const pathFrom = (json: string) => new URL(`http://site${linkFrom('', json)}`).hash;

const unsavedQuestion = (name: string) => fill(filesText.unsavedHeading, { name });

describe('010-files-app-FR-050: Open…, Save and Save As… in the menu, with their keys', () => {
  test('after Stop and before Examples, each with its key, disabled until the engine is ready', async () => {
    const page = await freshProfile();
    const held = await holdEngine(page);
    await openPlayground(page);
    const mac = await onMac(page);
    const key = (id: string) => keysFor(KEY_COMMANDS.find((command) => command.id === id)!, mac)[0];
    const before = await menuItems(page);
    const at = before.indexOf(`${words.open}|${key('playground.open')}|off`);
    expect(before.slice(at - 1, at + 4)).toEqual(['---', `${words.open}|${key('playground.open')}|off`, `${words.save}|${key('playground.save')}|off`, `${words.saveAs}|${key('playground.saveAs')}|off`, '---']);
    expect(before[at + 4]).toMatch(new RegExp(`^${words.examples}`));
    expect(before[at - 2]).toMatch(new RegExp(`^${words.stop}`));
    held.release();
    await waitReady(page);
    const after = await menuItems(page);
    expect(after.slice(at, at + 3).map((item) => item.split('|')[2])).toEqual(['on', 'on', 'on']);
    // With nothing to open at home, Open's focus is on Cancel, so Escape leaves it.
    await menu(page, words.open);
    await expect.poll(() => page.evaluate((dialog) => document.activeElement?.closest(dialog) !== null && document.activeElement?.textContent, DIALOG)).toBe(filesText.cancel);
    await page.keyboard.press('Escape');
    await page.waitForSelector(DIALOG, { state: 'detached' });
  });
});

describe('010-files-app-FR-050: the keys reach the Playground from the editor (research R13\'s probe, in every engine)', () => {
  test('Open, Save with no file and Save As each open their dialog from the editor', async () => {
    const page = await openPlaygroundPage();
    const key = await primary(page);
    const heading = page.locator(`${DIALOG} h2`);
    for (const [keys, shown] of [[`${key}+O`, filesText.open], [`${key}+S`, filesText.saveAs], [`Shift+${key}+S`, filesText.saveAs]] as const) {
      await page.locator(`${PLAYGROUND} .playground-editor textarea.inputarea`).focus();
      await page.keyboard.press(keys);
      await expect.poll(() => heading.innerText().catch(() => ''), { message: keys }).toBe(shown);
      await page.keyboard.press('Escape');
      await page.waitForSelector(DIALOG, { state: 'detached' });
    }
  });
});

describe('010-files-app-FR-051, 010-files-app-FR-052, 010-files-app-FR-053 and 010-files-app-FR-057: code saved in the Playground is a file every app sees', () => {
  test('Save As `fizzbuzz.ts` in ~, the title, Save, a reload that keeps the unsaved text for when the file opens again; Files, `ls` and `ts-node` see the saved text', async () => {
    const page = await openPlaygroundPage();
    const first = 'console.log("fizz");';
    await setCode(page, first);
    await waitForCode(page, first);
    expect(await title(page)).toBe(siteText.os.views.playground);
    await menu(page, words.saveAs);
    await page.waitForSelector(FIELD);
    expect(await page.locator(FIELD).inputValue()).toBe(filesText.untitledCode);
    expect(await page.locator(`${DIALOG} .files-save-as-place`).innerText()).toBe('~');
    await page.locator(FIELD).fill('fizzbuzz.ts');
    await page.locator(FIELD).press('Enter');
    await page.waitForSelector(DIALOG, { state: 'detached' });
    await expect.poll(() => title(page)).toBe('~/fizzbuzz.ts');
    expect((await kept(page))[`${HOME}/fizzbuzz.ts`]?.text).toBe(first);

    // Typing marks it unsaved; Save, by its key, writes it and clears the mark.
    const second = 'console.log("fizz");\nconsole.log("buzz");';
    await setCode(page, second);
    await waitForCode(page, second);
    await expect.poll(() => title(page)).toBe(`~/fizzbuzz.ts${UNSAVED}`);
    await page.keyboard.press(`${await primary(page)}+S`);
    await expect.poll(() => title(page)).toBe('~/fizzbuzz.ts');
    expect((await kept(page))[`${HOME}/fizzbuzz.ts`]?.text).toBe(second);

    // Unsaved text outlives a reload as the file's draft. No window holds the
    // file after it; opening the file shows the text, still marked (FR-053).
    const third = `${second}\n// not saved`;
    await setCode(page, third);
    await waitForCode(page, third);
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cv-playground') ?? '{}') as { drafts?: Record<string, string> })).toEqual(expect.objectContaining({ drafts: { [`${HOME}/fizzbuzz.ts`]: third } }));
    await page.reload();
    await waitForReady(page);
    await openPlayground(page);
    await waitReady(page);
    expect(await title(page)).toBe(siteText.os.views.playground);
    await openThrough(page, 'fizzbuzz.ts');
    await expect.poll(() => title(page)).toBe(`~/fizzbuzz.ts${UNSAVED}`);
    expect(await editorText(page)).toBe(third);

    // Files lists it; the Terminal lists it and runs the saved text.
    await page.locator('#os .dock-item[data-app="files"]').click();
    await page.waitForSelector(row(`${HOME}/fizzbuzz.ts`));
    await openTerminal(page, 'desktop');
    expect((await output(page, 'ls')).split(/\s+/)).toContain('fizzbuzz.ts');
    await typeLine(page, 'ts-node fizzbuzz.ts');
    await expect.poll(() => page.locator('.terminal section.run').last().locator('.run-output').innerText().then((text) => text.trim()).catch(() => ''), { timeout: 90_000 }).toBe('fizz\nbuzz');
  });

  test("Open lists folders and code files only, the site's folders locked, and loads the file chosen", async () => {
    const seeds: Seed[] = [
      { path: `${HOME}/notes`, kind: 'folder' },
      { path: `${HOME}/notes/a.ts`, kind: 'file', text: 'export const a = 1;' },
      { path: `${HOME}/notes/b.txt`, kind: 'file', text: 'plain' },
      { path: `${HOME}/c.mjs`, kind: 'file', text: 'console.log("c");' },
      { path: `${HOME}/d.txt`, kind: 'file', text: 'plain' },
    ];
    const page = await openPlaygroundPage(seeded({}, seeds));
    await menu(page, words.open);
    await page.waitForSelector(DIALOG);
    const home = await openRows(page);
    expect(home).toContain('notes/');
    expect(home).toContain('c.mjs');
    expect(home).not.toContain('d.txt');
    expect(home).not.toContain('cv.json');
    expect(home).toContain('work/ locked');
    for (const name of home) expect(name).toMatch(/\/( locked)?$|\.(ts|mts|cts|js|mjs|cjs)$/);
    await page.locator(`${DIALOG} .files-save-as-row`, { hasText: 'notes/' }).click();
    await expect.poll(() => openRows(page)).toEqual(['..', 'a.ts']);
    await page.locator(`${DIALOG} .files-dialog-buttons button`, { hasText: filesText.cancel }).click();
    await page.waitForSelector(DIALOG, { state: 'detached' });
    await openThrough(page, 'notes/', 'a.ts');
    await waitForCode(page, 'export const a = 1;');
    expect(await title(page)).toBe('~/notes/a.ts');
  });

  // A name taken by a file asks first (D23); Cancel and Escape go back to the
  // name, still typed; Replace writes there and opens it.
  test("Save As asks before replacing a taken file's name, and refuses a folder's name, a refused name and a site folder, saying why", async () => {
    const page = await openPlaygroundPage(seeded({}, [{ path: `${HOME}/notes`, kind: 'folder' }, { path: `${HOME}/notes/taken.ts`, kind: 'file', text: 'theirs' }]));
    await setCode(page, '// mine');
    await waitForCode(page, '// mine');
    await menu(page, words.saveAs);
    await page.waitForSelector(FIELD);
    await page.locator(FIELD).fill('notes');
    await page.locator(FIELD).press('Enter');
    await expect.poll(() => page.locator(REFUSAL).innerText()).toBe(fill(filesText.refusals.taken, { name: 'notes' }));
    await page.locator(`${DIALOG} .files-save-as-row`, { hasText: 'notes/' }).click();
    await page.locator(FIELD).fill('taken.ts');
    await page.locator(FIELD).press('Enter');
    await page.waitForSelector(QUESTION);
    expect(await page.locator(`${QUESTION} h2`).innerText()).toBe('Replace taken.ts?');
    expect(await page.locator(`${QUESTION} p`).innerText()).toBe('A file with that name is already in notes. Replacing it puts your code in its place.');
    expect(await page.evaluate(() => document.activeElement?.textContent)).toBe(filesText.cancel);
    await page.keyboard.press('Enter');
    await page.waitForSelector(QUESTION, { state: 'detached' });
    expect(await page.evaluate(() => document.activeElement?.classList.contains('files-name-field'))).toBe(true);
    expect(await page.locator(FIELD).inputValue()).toBe('taken.ts');
    await page.locator(FIELD).press('Enter');
    await page.waitForSelector(QUESTION);
    await page.keyboard.press('Escape');
    await page.waitForSelector(QUESTION, { state: 'detached' });
    await page.waitForSelector(FIELD);
    expect((await kept(page))[`${HOME}/notes/taken.ts`]?.text).toBe('theirs');
    expect(await title(page)).toBe(siteText.os.views.playground);

    await page.locator(FIELD).fill('..');
    await page.locator(FIELD).press('Enter');
    await expect.poll(() => page.locator(REFUSAL).innerText()).toBe(filesText.refusals.dots);
    await page.locator(`${DIALOG} .files-save-as-row`, { hasText: '..' }).click();
    // A site folder is `aria-disabled`, which Playwright won't click.
    await page.locator(`${DIALOG} .files-save-as-row`, { hasText: 'work/' }).dispatchEvent('click');
    await expect.poll(() => page.locator(REFUSAL).innerText()).toBe(fill(filesText.siteEntry, { name: 'work' }));

    await page.locator(`${DIALOG} .files-save-as-row`, { hasText: 'notes/' }).click();
    await page.locator(FIELD).fill('taken.ts');
    await page.locator(FIELD).press('Enter');
    await page.locator(`${QUESTION} button`, { hasText: filesText.replace }).click();
    await page.waitForSelector(DIALOG, { state: 'detached' });
    await expect.poll(() => title(page)).toBe('~/notes/taken.ts');
    expect((await kept(page))[`${HOME}/notes/taken.ts`]?.text).toBe('// mine');
  });
});

describe('010-files-app-FR-054 and 010-files-app-FR-057: the Terminal\'s changes to the open file are followed, and imports stay unresolved', () => {
  test("`mv` renames the title; `rm` leaves the text unsaved with no file and says so; `import` of another saved file is the Playground's packages error", async () => {
    const page = await openPlaygroundPage(seeded({}, [{ path: `${HOME}/other.ts`, kind: 'file', text: 'export const x = 1;' }]));
    const code = "import { x } from './other';\nconsole.log(x);";
    await setCode(page, code);
    await waitForCode(page, code);
    await saveAs(page, 'fizzbuzz.ts');
    await expect.poll(() => title(page)).toBe('~/fizzbuzz.ts');
    await waitChecked(page);
    // One file of code: the import is 008's error, not the saved file (FR-057).
    expect((await readErrors(page)).some((error) => error.includes(siteText.playground.editor.packages))).toBe(true);

    await openTerminal(page, 'desktop');
    await typeLine(page, 'mv fizzbuzz.ts fb.ts');
    await toFront(page, 'playground');
    await expect.poll(() => title(page)).toBe('~/fb.ts');
    await openTerminal(page, 'desktop');
    await typeLine(page, 'rm fb.ts');
    await toFront(page, 'playground');
    await expect.poll(() => title(page)).toBe(`${siteText.os.views.playground}${UNSAVED}`);
    expect(await editorText(page)).toBe(code);
    expect(await page.locator(MESSAGE).innerText()).toContain(fill(siteText.playground.messages.fileGone, { name: 'fb.ts' }));
  });
});

describe('010-files-app-FR-055 and 010-files-app-FR-056: unsaved text is asked about before it is replaced; a shared link and Reset leave no file', () => {
  test('Open, an example and a shared link ask first; a shared link opens with no file; Reset closes the file without writing it', async () => {
    const page = await openPlaygroundPage();
    await setCode(page, '// saved');
    await waitForCode(page, '// saved');
    await saveAs(page, 'q.ts');
    await expect.poll(() => title(page)).toBe('~/q.ts');
    await setCode(page, '// changed');
    await waitForCode(page, '// changed');
    const question = page.locator(DIALOG).getByRole('heading', { name: unsavedQuestion('q.ts') });

    // Open: Cancel keeps everything.
    await menu(page, words.open);
    await question.waitFor();
    await page.locator(DIALOG).getByRole('button', { name: filesText.cancel }).click();
    await page.waitForSelector(DIALOG, { state: 'detached' });
    expect(await editorText(page)).toBe('// changed');

    // An example asks too.
    const example = examples(await onMac(page))[1]!;
    await chooseExample(page, example.title);
    await question.waitFor();
    await page.locator(DIALOG).getByRole('button', { name: filesText.cancel }).click();
    await page.waitForSelector(DIALOG, { state: 'detached' });
    expect(await editorText(page)).toBe('// changed');
    // The panel stays open for another choice: closed by its button.
    await page.locator(`${TOOLBAR} button.examples`).click();
    await page.waitForSelector(`${PLAYGROUND} section.examples-panel`, { state: 'detached' });

    // A shared link asks; Don't save opens it with no file, q.ts untouched.
    const linked = 'console.log("linked");';
    await page.evaluate((hash) => void (location.hash = hash), pathFrom(JSON.stringify({ c: linked })));
    await question.waitFor();
    await page.locator(DIALOG).getByRole('button', { name: filesText.dontSave }).click();
    await waitForCode(page, linked);
    await expect.poll(() => title(page)).toBe(siteText.os.views.playground);
    expect((await kept(page))[`${HOME}/q.ts`]?.text).toBe('// saved');
    // Don't save also dropped q.ts's kept unsaved text (FR-055).
    await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem('cv-playground') ?? '{}') as { drafts?: Record<string, string> }).drafts ?? null)).toEqual({});

    // Reset asks, then closes the file without writing it.
    await openThrough(page, 'q.ts');
    await waitForCode(page, '// saved');
    await setCode(page, '// changed again');
    await waitForCode(page, '// changed again');
    await menu(page, words.reset);
    await page.locator(`${PLAYGROUND} section.playground-popup`).getByRole('button', { name: siteText.playground.popups.reset.confirm }).click();
    await question.waitFor();
    await page.locator(DIALOG).getByRole('button', { name: filesText.dontSave }).click();
    await expect.poll(() => title(page)).toBe(siteText.os.views.playground);
    expect((await kept(page))[`${HOME}/q.ts`]?.text).toBe('// saved');
  });
});

describe('010-files-app-FR-056: Reset my files keeps the open file\'s text, unsaved with no file, and drops the kept unsaved text of files with no window', () => {
  test('a.ts open with unsaved text and a kept draft of b.ts: after Reset my files the text stays, marked unsaved with no file, and no draft is kept', async () => {
    const seeds: Seed[] = [
      { path: `${HOME}/a.ts`, kind: 'file', text: '// a' },
      { path: `${HOME}/b.ts`, kind: 'file', text: '// b' },
    ];
    const record = JSON.stringify({ format: 2, code: '// plain', options: {}, drafts: { [`${HOME}/b.ts`]: '// b draft' } });
    const page = await openPlaygroundPage(seeded({}, seeds, { 'cv-playground': record }));
    await openThrough(page, 'a.ts');
    await waitForCode(page, '// a');
    await setCode(page, '// a changed');
    await waitForCode(page, '// a changed');
    await expect.poll(() => title(page)).toBe(`~/a.ts${UNSAVED}`);
    const drafts = () => page.evaluate(() => (JSON.parse(localStorage.getItem('cv-playground') ?? '{}') as { drafts?: Record<string, string> }).drafts ?? null);
    await expect.poll(drafts).toEqual({ [`${HOME}/a.ts`]: '// a changed', [`${HOME}/b.ts`]: '// b draft' });

    await page.locator('#os .dock-item[data-app="files"]').click();
    await page.waitForSelector(row(`${HOME}/a.ts`));
    await act(page, 'reset');
    await page.locator(FILES_DIALOG).getByRole('button', { name: filesText.reset, exact: true }).click();
    await settle(page);
    expect(Object.keys(await kept(page))).toEqual([]);

    await expect.poll(() => title(page)).toBe(`${siteText.os.views.playground}${UNSAVED}`);
    expect(await editorText(page)).toBe('// a changed');
    await expect.poll(drafts).toEqual({});
  });
});
