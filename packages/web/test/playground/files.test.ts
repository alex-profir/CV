// The Playground's files (010-files-app US4, contracts/playground.md) on the
// built site at 1440 px: Open…, Save and Save As… in its menu with VS Code's
// keys; Save As writes the shared files, which Files, `ls` and `ts-node` see;
// the title names the file and marks unsaved text; a reload keeps the
// unsaved text, which opening the file shows again; Open
// lists code files and folders; the Terminal's `mv` and `rm` are followed;
// anything that would replace unsaved text asks first.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { axeProblems } from '../../../../tools/site-check/src/parts/accessibility.ts';
import { fill, siteText } from '../../src/site-text.ts';
import { filesText } from '../../src/apps/files/files-text.ts';
import { KEY_COMMANDS, keysFor } from '../../src/apps/playground/keys.ts';
import { examples } from '../../src/apps/playground/examples/index.ts';
import { welcome } from '../../src/apps/playground/examples/welcome.ts';
import { frontWindow, settle, waitForReady } from '../helpers/shell.ts';
import { act, DIALOG as FILES_DIALOG, HOME, kept, row, seeded } from '../helpers/files.ts';
import type { Seed } from '../helpers/files.ts';
import { chooseExample, editorText, freshProfile, holdEngine, linkFrom, menu, MESSAGE, onMac, openPlayground, openPlaygroundPage, PLAYGROUND, primary, readErrors, setCode, TOOLBAR, viewText, waitChecked, waitForCode, waitReady } from '../helpers/playground.ts';
import { commandLineFocused, openTerminal, runGroup, typeLine } from '../helpers/terminal.ts';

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

// A file's window: its id holds the file's place, URI-encoded (FR-050).
const fileWindow = (place: string) => `#os .window[data-view="playground:${encodeURIComponent(place)}"]`;
const titleIn = (page: Page, window: string) => page.locator(`${window} .window-title`).innerText();
const codeIn = (page: Page, window: string) => viewText(page, `${window} .playground-editor`);
// The one file's window, when only one is open.
const FILE_WINDOW = '#os .window[data-view^="playground:"]';
const fileTitle = (page: Page) => titleIn(page, FILE_WINDOW);
const playgroundWindows = (page: Page) => page.locator('#os .window[data-view^="playground"]').evaluateAll((windows) => windows.map((window) => window.getAttribute('data-view')).sort());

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
  test('US4 scenarios 1 and 2: Save As `fizzbuzz.ts` in ~ makes the window the file\'s, and the dock then opens a new plain Playground; Save; a reload that brings the file\'s window back with the unsaved text, still marked; Files, `ls` and `ts-node` see the saved text', async () => {
    const page = await openPlaygroundPage();
    const first = 'console.log("fizz");';
    await setCode(page, first);
    await waitForCode(page, first);
    expect(await title(page)).toBe(siteText.os.views.playground);
    // The same window, not a new one, as its id changes.
    await page.locator(WINDOW).evaluate((window) => void (window.dataset['mark'] = 'same'));
    await menu(page, words.saveAs);
    await page.waitForSelector(FIELD);
    expect(await page.locator(FIELD).inputValue()).toBe(filesText.untitledCode);
    expect(await page.locator(`${DIALOG} .files-save-as-place`).innerText()).toBe('~');
    await page.locator(FIELD).fill('fizzbuzz.ts');
    await page.locator(FIELD).press('Enter');
    await page.waitForSelector(DIALOG, { state: 'detached' });
    const fizzbuzz = fileWindow('~/fizzbuzz.ts');
    await expect.poll(() => titleIn(page, fizzbuzz).catch(() => null)).toBe('~/fizzbuzz.ts');
    expect([await page.locator(fizzbuzz).getAttribute('data-mark'), await playgroundWindows(page), await frontWindow(page)]).toEqual(['same', ['playground:~%2Ffizzbuzz.ts'], 'playground:~%2Ffizzbuzz.ts']);
    expect((await kept(page))[`${HOME}/fizzbuzz.ts`]?.text).toBe(first);

    // The dock opens a new plain Playground with the starting code (FR-050).
    await openPlayground(page);
    await page.waitForSelector(`${WINDOW} .playground-editor .monaco-editor`);
    const welcomeLine = welcome(await onMac(page)).code.split('\n')[0];
    await expect.poll(() => codeIn(page, WINDOW).then((code) => code.split('\n')[0])).toBe(welcomeLine);
    expect(await title(page)).toBe(siteText.os.views.playground);
    await page.locator(`${fizzbuzz} .window-title`).focus();
    await settle(page);

    // Typing marks it unsaved; Save, by its key, writes it and clears the mark.
    const second = 'console.log("fizz");\nconsole.log("buzz");';
    await setCode(page, second, fizzbuzz);
    await waitForCode(page, second);
    await expect.poll(() => titleIn(page, fizzbuzz)).toBe(`~/fizzbuzz.ts${UNSAVED}`);
    await page.keyboard.press(`${await primary(page)}+S`);
    await expect.poll(() => titleIn(page, fizzbuzz)).toBe('~/fizzbuzz.ts');
    expect((await kept(page))[`${HOME}/fizzbuzz.ts`]?.text).toBe(second);

    // Unsaved text outlives a reload as the file's draft. The file's window
    // comes back showing it, still marked (FR-053, amended by 012-settings
    // for its FR-075), and opening the file shows that window.
    const third = `${second}\n// not saved`;
    await setCode(page, third, fizzbuzz);
    await waitForCode(page, third);
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cv-playground') ?? '{}') as { drafts?: Record<string, string> })).toEqual(expect.objectContaining({ drafts: { [`${HOME}/fizzbuzz.ts`]: third } }));
    await page.reload();
    await waitForReady(page);
    // Both Playground windows come back (US4 scenario 5, amended).
    await expect.poll(() => playgroundWindows(page)).toEqual(['playground', 'playground:~%2Ffizzbuzz.ts']);
    await expect.poll(() => titleIn(page, fizzbuzz)).toBe(`~/fizzbuzz.ts${UNSAVED}`);
    await expect.poll(() => codeIn(page, fizzbuzz)).toBe(third);
    // The plain Playground's Open brings the file's own window forward.
    await openPlayground(page);
    await waitReady(page);
    expect(await title(page)).toBe(siteText.os.views.playground);
    await openThrough(page, 'fizzbuzz.ts');
    expect(await playgroundWindows(page)).toEqual(['playground', 'playground:~%2Ffizzbuzz.ts']);
    await expect.poll(() => titleIn(page, fizzbuzz)).toBe(`~/fizzbuzz.ts${UNSAVED}`);
    await expect.poll(() => codeIn(page, fizzbuzz)).toBe(third);

    // Files lists it; the Terminal lists it and runs the saved text.
    await page.locator('#os .dock-item[data-app="files"]').click();
    await page.waitForSelector(row(`${HOME}/fizzbuzz.ts`));
    await openTerminal(page, 'desktop');
    expect((await output(page, 'ls')).split(/\s+/)).toContain('fizzbuzz.ts');
    await typeLine(page, 'ts-node fizzbuzz.ts');
    await expect.poll(() => page.locator('.terminal section.run').last().locator('.run-output').innerText().then((text) => text.trim()).catch(() => ''), { timeout: 90_000 }).toBe('fizz\nbuzz');
  });

  test("Open lists folders and code files only, the site's folders locked, and opens the file chosen in its own window", async () => {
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
    const plainCode = await editorText(page);
    await openThrough(page, 'notes/', 'a.ts');
    const a = fileWindow('~/notes/a.ts');
    await expect.poll(() => codeIn(page, a)).toBe('export const a = 1;');
    expect(await titleIn(page, a)).toBe('~/notes/a.ts');
    expect([await title(page), await codeIn(page, WINDOW)]).toEqual([siteText.os.views.playground, plainCode]);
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
    await expect.poll(() => fileTitle(page)).toBe('~/notes/taken.ts');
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
    await expect.poll(() => fileTitle(page).catch(() => null)).toBe('~/fizzbuzz.ts');
    await waitChecked(page);
    // One file of code: the import is 008's error, not the saved file (FR-057).
    expect((await readErrors(page)).some((error) => error.includes(siteText.playground.editor.packages))).toBe(true);

    const toFile = () => page.locator(`${FILE_WINDOW} .window-title`).click();
    await openTerminal(page, 'desktop');
    await typeLine(page, 'mv fizzbuzz.ts fb.ts');
    await toFile();
    await expect.poll(() => fileTitle(page)).toBe('~/fb.ts');
    await openTerminal(page, 'desktop');
    await typeLine(page, 'rm fb.ts');
    await toFile();
    await expect.poll(() => fileTitle(page)).toBe(`${siteText.os.views.playground}${UNSAVED}`);
    expect(await codeIn(page, FILE_WINDOW)).toBe(code);
    expect(await page.locator(`${FILE_WINDOW} .playground-message`).innerText()).toContain(fill(siteText.playground.messages.fileGone, { name: 'fb.ts' }));
  });

  test("the deleted file's notice goes once the text is saved into a new file", async () => {
    const page = await openPlaygroundPage(seeded({}, []));
    await setCode(page, '// mine');
    await waitForCode(page, '// mine');
    await saveAs(page, 'gone.ts');
    await expect.poll(() => fileTitle(page).catch(() => null)).toBe('~/gone.ts');
    await openTerminal(page, 'desktop');
    await typeLine(page, 'rm gone.ts');
    await page.locator(`${FILE_WINDOW} .window-title`).click();
    const notice = page.locator(`${FILE_WINDOW} .playground-message`);
    await expect.poll(() => notice.innerText()).toContain(fill(siteText.playground.messages.fileGone, { name: 'gone.ts' }));
    await saveAs(page, 'kept.ts');
    await expect.poll(() => fileTitle(page)).toBe('~/kept.ts');
    await expect.poll(() => notice.count()).toBe(0);
  });
});

describe('010-files-app-FR-054: each file\'s window follows its own file', () => {
  test('two windows: `mv` moves only its file\'s window to the new name, id and all; a clean window takes a change made elsewhere; `rm` leaves only its window unsaved with no file', async () => {
    const seeds: Seed[] = [
      { path: `${HOME}/a.ts`, kind: 'file', text: '// a' },
      { path: `${HOME}/b.ts`, kind: 'file', text: '// b' },
    ];
    const page = await openPlaygroundPage(seeded({}, seeds));
    await openThrough(page, 'a.ts');
    await expect.poll(() => codeIn(page, fileWindow('~/a.ts')).catch(() => null)).toBe('// a');
    await openPlayground(page);
    await openThrough(page, 'b.ts');
    const b = fileWindow('~/b.ts');
    await expect.poll(() => codeIn(page, b).catch(() => null)).toBe('// b');

    await openTerminal(page, 'desktop');
    await typeLine(page, 'mv a.ts c.ts');
    const c = fileWindow('~/c.ts');
    await expect.poll(() => playgroundWindows(page)).toEqual(['playground', 'playground:~%2Fb.ts', 'playground:~%2Fc.ts']);
    expect([await titleIn(page, c), await codeIn(page, c), await titleIn(page, b)]).toEqual(['~/c.ts', '// a', '~/b.ts']);

    // Opening the new name brings that window forward.
    await typeLine(page, 'open c.ts');
    await expect.poll(() => frontWindow(page)).toBe('playground:~%2Fc.ts');

    await openTerminal(page, 'desktop');
    await typeLine(page, 'echo "// c from the Terminal" > c.ts');
    await expect.poll(() => codeIn(page, c)).toBe('// c from the Terminal\n');
    expect(await titleIn(page, c)).toBe('~/c.ts');

    await typeLine(page, 'rm b.ts');
    // With no file, the window's id names none.
    const gone = '#os .window[data-view="playground:1"]';
    await expect.poll(() => playgroundWindows(page)).toEqual(['playground', 'playground:1', 'playground:~%2Fc.ts']);
    expect([await titleIn(page, gone), await codeIn(page, gone), await titleIn(page, c)]).toEqual([`${siteText.os.views.playground}${UNSAVED}`, '// b', '~/c.ts']);
    expect(await page.locator(`${gone} .playground-message`).innerText()).toContain(fill(siteText.playground.messages.fileGone, { name: 'b.ts' }));
  });
});

describe('010-files-app-FR-055: a file\'s window asks before its unsaved text is replaced or closed', () => {
  test('US4 scenario 4: an example asks first; closing asks Save, Don\'t save or Cancel: Cancel keeps the window with focus in the editor, Don\'t save closes it and drops its kept text, Save writes and closes; the plain Playground closes unasked', async () => {
    const seeds: Seed[] = [
      { path: `${HOME}/a.ts`, kind: 'file', text: '// a' },
      { path: `${HOME}/b.ts`, kind: 'file', text: '// b' },
    ];
    const page = await openPlaygroundPage(seeded({}, seeds));
    await openThrough(page, 'a.ts');
    const a = fileWindow('~/a.ts');
    await expect.poll(() => codeIn(page, a).catch(() => null)).toBe('// a');
    await setCode(page, '// a changed', a);
    await expect.poll(() => titleIn(page, a)).toBe(`~/a.ts${UNSAVED}`);
    const question = (name: string) => page.locator(`${DIALOG}`).getByRole('heading', { name: unsavedQuestion(name) });

    // An example asks; Cancel keeps the text.
    const example = examples(await onMac(page))[1]!;
    await page.locator(`${a} .playground-toolbar button.examples`).click();
    await page.locator(`${a} section.examples-panel button`).filter({ hasText: example.title }).first().click();
    await question('a.ts').waitFor();
    await page.locator(DIALOG).getByRole('button', { name: filesText.cancel }).click();
    await page.waitForSelector(DIALOG, { state: 'detached' });
    expect(await codeIn(page, a)).toBe('// a changed');
    await page.locator(`${a} .playground-toolbar button.examples`).click();

    // Closing asks, Save focused (D26); Cancel leaves it open, focus in the editor.
    await page.locator(`${a} .control-close`).click();
    await question('a.ts').waitFor();
    expect(await page.evaluate(() => document.activeElement?.textContent)).toBe(filesText.save);
    expect(await page.locator(`${a} .files-dialog`).getAttribute('data-req')).toBe('010-files-app-FR-055');
    await page.locator(DIALOG).getByRole('button', { name: filesText.cancel }).click();
    await page.waitForSelector(DIALOG, { state: 'detached' });
    await expect.poll(() => page.evaluate((editor) => document.activeElement?.closest(editor) !== null, `${a} .playground-editor`)).toBe(true);
    expect(await playgroundWindows(page)).toEqual(['playground', 'playground:~%2Fa.ts']);

    // Don't save closes it, the file as it was and its kept text dropped.
    await page.locator(`${a} .control-close`).click();
    await page.locator(DIALOG).getByRole('button', { name: filesText.dontSave }).click();
    await expect.poll(() => playgroundWindows(page)).toEqual(['playground']);
    expect((await kept(page))[`${HOME}/a.ts`]?.text).toBe('// a');
    await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem('cv-playground') ?? '{}') as { drafts?: Record<string, string> }).drafts ?? {})).toEqual({});

    // Save writes, then closes.
    await openThrough(page, 'b.ts');
    const b = fileWindow('~/b.ts');
    await expect.poll(() => codeIn(page, b).catch(() => null)).toBe('// b');
    await setCode(page, '// b changed', b);
    await expect.poll(() => titleIn(page, b)).toBe(`~/b.ts${UNSAVED}`);
    await page.locator(`${b} .control-close`).click();
    await page.locator(DIALOG).getByRole('button', { name: filesText.save, exact: true }).click();
    await expect.poll(() => playgroundWindows(page)).toEqual(['playground']);
    expect((await kept(page))[`${HOME}/b.ts`]?.text).toBe('// b changed');

    // The plain Playground holds no file: it closes unasked.
    await page.locator(`${WINDOW} .control-close`).click();
    await expect.poll(() => playgroundWindows(page)).toEqual([]);
  });

  test("Save As onto a file open in another window closes that window and makes this one the file's; onto one with unsaved changes it is refused, saying so", async () => {
    const seeds: Seed[] = [
      { path: `${HOME}/a.ts`, kind: 'file', text: '// a' },
      { path: `${HOME}/b.ts`, kind: 'file', text: '// b' },
    ];
    const page = await openPlaygroundPage(seeded({}, seeds));
    await openThrough(page, 'a.ts');
    await expect.poll(() => codeIn(page, fileWindow('~/a.ts')).catch(() => null)).toBe('// a');
    await openPlayground(page);
    await openThrough(page, 'b.ts');
    const b = fileWindow('~/b.ts');
    await expect.poll(() => codeIn(page, b).catch(() => null)).toBe('// b');
    await setCode(page, '// b mine', b);
    await expect.poll(() => titleIn(page, b)).toBe(`~/b.ts${UNSAVED}`);

    // The plain Playground onto a.ts, which is open and clean: Replace.
    await openPlayground(page);
    await setCode(page, '// plain', WINDOW);
    await waitForCode(page, '// plain');
    await saveAs(page, 'a.ts');
    await page.locator(`${QUESTION} button`, { hasText: filesText.replace }).click();
    await page.waitForSelector(DIALOG, { state: 'detached' });
    await expect.poll(() => playgroundWindows(page)).toEqual(['playground:~%2Fa.ts', 'playground:~%2Fb.ts']);
    expect([await codeIn(page, fileWindow('~/a.ts')), (await kept(page))[`${HOME}/a.ts`]?.text]).toEqual(['// plain', '// plain']);

    // A new plain Playground onto b.ts, unsaved in its window: refused.
    await openPlayground(page);
    await saveAs(page, 'b.ts');
    await page.locator(`${QUESTION} button`, { hasText: filesText.replace }).click();
    await expect.poll(() => page.locator(REFUSAL).innerText()).toBe('b.ts is open in another window with unsaved changes. Save or close it there first.');
    expect([(await kept(page))[`${HOME}/b.ts`]?.text, await codeIn(page, b)]).toEqual(['// b', '// b mine']);
    expect(await playgroundWindows(page)).toEqual(['playground', 'playground:~%2Fa.ts', 'playground:~%2Fb.ts']);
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
    const a = fileWindow('~/a.ts');
    await expect.poll(() => codeIn(page, a)).toBe('// a');
    await setCode(page, '// a changed', a);
    await waitForCode(page, '// a changed');
    await expect.poll(() => titleIn(page, a)).toBe(`~/a.ts${UNSAVED}`);
    const drafts = () => page.evaluate(() => (JSON.parse(localStorage.getItem('cv-playground') ?? '{}') as { drafts?: Record<string, string> }).drafts ?? null);
    await expect.poll(drafts).toEqual({ [`${HOME}/a.ts`]: '// a changed', [`${HOME}/b.ts`]: '// b draft' });

    await page.locator('#os .dock-item[data-app="files"]').click();
    await page.waitForSelector(row(`${HOME}/a.ts`));
    await act(page, 'reset');
    await page.locator(FILES_DIALOG).getByRole('button', { name: filesText.reset, exact: true }).click();
    await settle(page);
    expect(Object.keys(await kept(page))).toEqual([]);

    // The window holds no file now, and its id names none.
    const gone = '#os .window[data-view="playground:1"]';
    await expect.poll(() => titleIn(page, gone)).toBe(`${siteText.os.views.playground}${UNSAVED}`);
    expect(await codeIn(page, gone)).toBe('// a changed');
    await expect.poll(drafts).toEqual({});

    // A new a.ts opens in a new window with its own text, not the old draft.
    await openTerminal(page, 'desktop');
    await typeLine(page, 'echo x > a.ts');
    await typeLine(page, 'open a.ts');
    await expect.poll(() => codeIn(page, a).catch(() => null)).toBe('x\n');
    expect([await titleIn(page, a), await codeIn(page, gone)]).toEqual(['~/a.ts', '// a changed']);
    expect(await playgroundWindows(page)).toEqual(['playground', 'playground:1', 'playground:~%2Fa.ts']);
  });
});

describe('010-files-app-FR-056: a shared link opens in the plain Playground and leaves the files\' windows as they are', () => {
  test("a.ts's window with unsaved text: a shared link replaces the plain Playground's code, and a.ts's window keeps its text, title and kept draft", async () => {
    const page = await openPlaygroundPage(seeded({}, [{ path: `${HOME}/a.ts`, kind: 'file', text: '// a' }]));
    await setCode(page, '// plain');
    await waitForCode(page, '// plain');
    await openThrough(page, 'a.ts');
    const a = fileWindow('~/a.ts');
    await expect.poll(() => codeIn(page, a).catch(() => null)).toBe('// a');
    await setCode(page, '// a changed', a);
    await expect.poll(() => titleIn(page, a)).toBe(`~/a.ts${UNSAVED}`);

    const linked = 'console.log("linked");';
    await page.evaluate((hash) => void (location.hash = hash), pathFrom(JSON.stringify({ c: linked })));
    await expect.poll(() => codeIn(page, WINDOW)).toBe(linked);
    expect(await page.locator(`${PLAYGROUND} .files-dialog`).count()).toBe(0);
    expect([await title(page), await titleIn(page, a), await codeIn(page, a)]).toEqual([siteText.os.views.playground, `~/a.ts${UNSAVED}`, '// a changed']);
    expect(await playgroundWindows(page)).toEqual(['playground', 'playground:~%2Fa.ts']);
    await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem('cv-playground') ?? '{}') as { drafts?: Record<string, string> }).drafts ?? null)).toEqual({ [`${HOME}/a.ts`]: '// a changed' });
  });
});

describe('010-files-app-FR-056: Reset in a file\'s window resets only the settings', () => {
  test('it asks in the settings\' words, sets the default options, and leaves the text, the file and the unsaved mark; no Undo', async () => {
    const page = await openPlaygroundPage(seeded({}, [{ path: `${HOME}/a.ts`, kind: 'file', text: '// a' }]));
    await openThrough(page, 'a.ts');
    const a = fileWindow('~/a.ts');
    await expect.poll(() => codeIn(page, a).catch(() => null)).toBe('// a');
    await setCode(page, '// a changed', a);
    await expect.poll(() => titleIn(page, a)).toBe(`~/a.ts${UNSAVED}`);
    const foot = `${a} .options-foot`;
    await page.locator(`${a} .playground-toolbar button.options`).click();
    await page.locator(`${a} input[id^="playground-option-removeComments"]`).check();
    expect(await page.locator(foot).textContent()).not.toBe(siteText.playground.options.changedNone);
    await page.keyboard.press('Escape');

    await menu(page, siteText.playground.menu.reset);
    const popup = `${a} section.playground-popup`;
    const reset = siteText.playground.popups.reset;
    await page.waitForSelector(popup);
    expect([await page.locator(`${popup} h2`).textContent(), await page.locator(`${popup} p`).textContent()]).toEqual(['Reset the settings?', 'The default options come back. The code in this window stays as it is.']);
    await page.locator(popup).getByRole('button', { name: reset.confirm }).click();

    const message = page.locator(`${a} .playground-message`);
    await expect.poll(async () => (await message.textContent())?.trim()).toBe('The options were reset to the defaults.');
    expect(await message.getByRole('button').allTextContents()).not.toContain(siteText.playground.messages.actions.undo);
    expect(await codeIn(page, a)).toBe('// a changed');
    expect(await titleIn(page, a)).toBe(`~/a.ts${UNSAVED}`);
    await page.locator(`${a} .playground-toolbar button.options`).click();
    expect(await page.locator(foot).textContent()).toBe(siteText.playground.options.changedNone);
  });
});

describe('010-files-app-FR-050, 010-files-app-FR-051 and 005-os-shell-FR-012: each file opens in a Playground window of its own', () => {
  test('US4 scenario 3: from Files a file opens in its own window, in front and focused, the plain Playground keeping its code; opened again from Files, the Terminal or Open, its window comes forward and no other opens', async () => {
    const seeds: Seed[] = [
      { path: `${HOME}/a.ts`, kind: 'file', text: '// a' },
      { path: `${HOME}/my notes`, kind: 'folder' },
      { path: `${HOME}/my notes/"b".ts`, kind: 'file', text: '// b' },
    ];
    const page = await openPlaygroundPage(seeded({}, seeds));
    await setCode(page, '// plain');
    await waitForCode(page, '// plain');
    const a = fileWindow('~/a.ts');

    await toFront(page, 'files');
    await page.locator(row(`${HOME}/a.ts`)).dblclick();
    await expect.poll(() => codeIn(page, a).catch(() => null)).toBe('// a');
    expect(await frontWindow(page)).toBe('playground:~%2Fa.ts');
    expect(await page.evaluate(() => document.activeElement?.closest('.window')?.getAttribute('data-view'))).toBe('playground:~%2Fa.ts');
    expect(await titleIn(page, a)).toBe('~/a.ts');
    expect([await title(page), await codeIn(page, WINDOW)]).toEqual([siteText.os.views.playground, '// plain']);

    // Again from Files, the Terminal's `open` and Open: its window comes
    // forward, and no other opens. The dock brings the plain one forward.
    await toFront(page, 'files');
    await page.locator(row(`${HOME}/a.ts`)).dblclick();
    await expect.poll(() => frontWindow(page)).toBe('playground:~%2Fa.ts');
    await openTerminal(page, 'desktop');
    await typeLine(page, 'open a.ts');
    await expect.poll(() => frontWindow(page)).toBe('playground:~%2Fa.ts');
    await toFront(page, 'playground');
    expect(await frontWindow(page)).toBe('playground');
    await openThrough(page, 'a.ts');
    await expect.poll(() => frontWindow(page)).toBe('playground:~%2Fa.ts');
    expect(await playgroundWindows(page)).toEqual(['playground', 'playground:~%2Fa.ts']);

    // A name with a space and quotes is named in full: the title, the
    // window's accessible name and its controls' labels.
    await toFront(page, 'playground');
    await openThrough(page, 'my notes/', '"b".ts');
    const b = fileWindow('~/my notes/"b".ts');
    await expect.poll(() => codeIn(page, b).catch(() => null)).toBe('// b');
    expect(await titleIn(page, b)).toBe('~/my notes/"b".ts');
    expect(await page.locator(b).evaluate((window) => document.getElementById(window.getAttribute('aria-labelledby')!)?.textContent)).toBe('~/my notes/"b".ts');
    expect(await page.locator(`${b} .control-close`).getAttribute('aria-label')).toBe('Close ~/my notes/"b".ts');
  });

  test("with 5 Playground windows open, a sixth file opens none: D27 over the front Playground window, and the Terminal's `open` replies with its text", async () => {
    const seeds: Seed[] = [1, 2, 3, 4, 5].map((n) => ({ path: `${HOME}/f${n}.ts`, kind: 'file', text: `// ${n}` }));
    const page = await openPlaygroundPage(seeded({}, seeds));
    await openTerminal(page, 'desktop');
    for (const n of [1, 2, 3, 4]) {
      await typeLine(page, `open f${n}.ts`);
      await expect.poll(() => frontWindow(page)).toBe(`playground:~%2Ff${n}.ts`);
      await openTerminal(page, 'desktop');
    }
    const five = ['playground', 'playground:~%2Ff1.ts', 'playground:~%2Ff2.ts', 'playground:~%2Ff3.ts', 'playground:~%2Ff4.ts'];
    expect(await playgroundWindows(page)).toEqual(five);

    const text = "f5.ts didn't open: 5 Playground windows are open. Close one, then open it again.";
    expect(await output(page, 'open f5.ts')).toBe(text);
    const tooMany = `${fileWindow('~/f4.ts')} .files-dialog[role="dialog"]`;
    await page.waitForSelector(tooMany);
    expect([await page.locator(`${tooMany} h2`).innerText(), await page.locator(`${tooMany} p`).innerText()]).toEqual(['Close a Playground window first', text]);
    expect(await page.evaluate(() => document.activeElement?.textContent)).toBe('OK');
    expect(await page.locator(`${tooMany}[data-req="010-files-app-FR-050"]`).count()).toBe(1);
    await page.keyboard.press('Enter');
    await page.waitForSelector(tooMany, { state: 'detached' });
    expect(await commandLineFocused(page)).toBe(true);
    expect(await playgroundWindows(page)).toEqual(five);

    // From Files the same; once a window closes, the file opens.
    await toFront(page, 'files');
    await page.locator(row(`${HOME}/f5.ts`)).dblclick();
    await page.waitForSelector(tooMany);
    await page.keyboard.press('Escape');
    await page.waitForSelector(tooMany, { state: 'detached' });
    expect(await playgroundWindows(page)).toEqual(five);
    await page.locator(`${fileWindow('~/f1.ts')} .control-close`).click();
    await settle(page);
    await toFront(page, 'files');
    await page.locator(row(`${HOME}/f5.ts`)).dblclick();
    await expect.poll(() => frontWindow(page)).toBe('playground:~%2Ff5.ts');
  });
});

describe('010-files-app-FR-050: two Playground windows repeat no id in the page', () => {
  test("the plain Playground and a file's window, each with its options panel open: no id repeats, and axe finds nothing", async () => {
    const page = await openPlaygroundPage(seeded({}, [{ path: `${HOME}/a.ts`, kind: 'file', text: '// a' }]));
    await menu(page, words.options);
    await openThrough(page, 'a.ts');
    const a = fileWindow('~/a.ts');
    await expect.poll(() => codeIn(page, a).catch(() => null)).toBe('// a');
    await menu(page, words.options);
    await page.waitForSelector(`${a} .options-panel`);
    await page.waitForSelector(`${WINDOW} .options-panel`);
    await settle(page);
    const repeated = await page.evaluate(() => {
      const seen = new Set<string>();
      return [...document.querySelectorAll('[id]')].map((element) => element.id).filter((id) => seen.has(id) || !seen.add(id));
    });
    expect(repeated).toEqual([]);
    expect(await axeProblems(page, '/', 'desktop/playground-two-windows')).toEqual([]);
  });
});

describe('010-files-app-FR-054: a closed file window follows its file no more', () => {
  test("a.ts's window closed, then opened again: the Terminal's change reaches the new window, and nothing throws", async () => {
    const page = await openPlaygroundPage(seeded({}, [{ path: `${HOME}/a.ts`, kind: 'file', text: '// a' }]));
    const thrown: string[] = [];
    page.on('pageerror', (error) => void thrown.push(error.message));
    await openThrough(page, 'a.ts');
    const a = fileWindow('~/a.ts');
    await expect.poll(() => codeIn(page, a).catch(() => null)).toBe('// a');
    await page.locator(`${a} .control-close`).click();
    await page.waitForSelector(a, { state: 'detached' });
    await openTerminal(page, 'desktop');
    await typeLine(page, 'open a.ts');
    await expect.poll(() => codeIn(page, a).catch(() => null)).toBe('// a');
    await openTerminal(page, 'desktop');
    await typeLine(page, 'echo x > a.ts');
    await expect.poll(() => codeIn(page, a)).toBe('x\n');
    expect([await titleIn(page, a), thrown]).toEqual(['~/a.ts', []]);
  });
});
