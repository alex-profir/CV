// The part `files` (012 FR-072, tasks.md T062): on the real build, in the
// desktop shell, the round trip between Files and the Terminal. A file made in
// Files, its text typed and saved, is listed by `ls` and shown by `cat`; a file
// made in the Terminal is listed and shown in Files; both are kept after a
// reload; both are gone after Reset my files, and after a reload then. Each step names itself in its
// problems, so a failure says what failed.
import type { Page } from 'playwright';
import { filesText } from '../../../../packages/web/src/apps/files/files-text.ts';
import { siteText } from '../../../../packages/web/src/site-text.ts';
import { SHELL, openTerminal, settle, stateVariant, waitForShell } from '../shell-states.ts';
import { outputOf, problem, runLine } from './program.ts';
import type { Found } from './program.ts';

export const filesVariant = (width: number) => stateVariant('desktop', 'files-round-trip', width);

const HOME = '/home/guest';
const FROM_FILES = 'round-trip.txt';
const FROM_FILES_TEXT = 'typed in Files';
const FROM_TERMINAL = 'from-shell.txt';
const FROM_TERMINAL_TEXT = 'written in the Terminal';

const FILES = '#os .files';
const DOCK_ITEM = '#os .dock-item[data-app="files"]';
const LIST = `${FILES} .files-list[role="listbox"]`;
const row = (name: string) => `${LIST} [role="option"][data-path="${HOME}/${name}"]`;
const EDITOR = `${FILES} .files-editor`;
const WAIT_MS = 5_000;

// Files opened from the dock, or brought to the front, with its list shown.
async function filesInFront(page: Page): Promise<void> {
  await page.click(DOCK_ITEM);
  await page.waitForSelector(LIST, { timeout: 15_000 });
  await settle(page);
}

// Whether the list shows a row, waiting a little for a change to arrive.
const listed = (page: Page, name: string) =>
  page
    .waitForSelector(row(name), { timeout: WAIT_MS })
    .then(() => true)
    .catch(() => false);

// The names `ls` prints in the home folder.
const lsNames = async (page: Page) => (await outputOf(await runLine(page, 'ls'))).split(/\s+/).map((name) => name.replace(/\/$/, ''));

// The text Files' editor shows for a file, after opening it.
async function shownText(page: Page, name: string): Promise<string | null> {
  if (!(await listed(page, name))) return null;
  await page.dblclick(row(name));
  await page.waitForSelector(EDITOR, { timeout: WAIT_MS }).catch(() => null);
  return (await page.locator(EDITOR).count()) === 0 ? null : page.locator(EDITOR).inputValue();
}

// Both files where they should be, in Files and in the Terminal.
async function bothThere(page: Page, found: Found[], step: string): Promise<void> {
  await filesInFront(page);
  for (const name of [FROM_FILES, FROM_TERMINAL]) if (!(await listed(page, name))) found.push(problem(step, name, 'Files does not list it'));
  await openTerminal(page, 'desktop');
  const names = await lsNames(page);
  for (const name of [FROM_FILES, FROM_TERMINAL]) if (!names.includes(name)) found.push(problem(step, name, `ls does not list it, got ${JSON.stringify(names.join(' ').slice(0, 300))}`));
  const cat = await outputOf(await runLine(page, `cat ${FROM_FILES}`));
  if (cat !== FROM_FILES_TEXT) found.push(problem(step, `cat ${FROM_FILES}`, `expected ${JSON.stringify(FROM_FILES_TEXT)}, got ${JSON.stringify(cat.slice(0, 300))}`));
}

export async function filesProblems(page: Page): Promise<Found[]> {
  const found: Found[] = [];

  // A file made in Files, its text typed and saved.
  await filesInFront(page);
  await page.click(`${FILES} .files-new-file`);
  const field = page.locator(`${FILES} .files-name-field`);
  await field.fill(FROM_FILES);
  await field.press('Enter');
  await settle(page);
  if ((await page.locator(EDITOR).count()) === 0) return [problem('make in Files', FROM_FILES, 'the editor did not open for the new file')];
  await page.locator(EDITOR).focus();
  await page.keyboard.type(FROM_FILES_TEXT);
  await page.click(`${FILES} .files-preview .files-save`);
  await settle(page);
  const state = await page.locator(`${FILES} .files-preview .files-save-state`).textContent();
  if (state !== filesText.saved) found.push(problem('make in Files', FROM_FILES, `after Save the editor says ${JSON.stringify(state)}`));

  // The Terminal lists it and shows its text.
  await openTerminal(page, 'desktop');
  const names = await lsNames(page);
  if (!names.includes(FROM_FILES)) found.push(problem('Files to the Terminal', `ls`, `${FROM_FILES} is not listed, got ${JSON.stringify(names.join(' ').slice(0, 300))}`));
  const cat = await outputOf(await runLine(page, `cat ${FROM_FILES}`));
  if (cat !== FROM_FILES_TEXT) found.push(problem('Files to the Terminal', `cat ${FROM_FILES}`, `expected ${JSON.stringify(FROM_FILES_TEXT)}, got ${JSON.stringify(cat.slice(0, 300))}`));

  // A file made in the Terminal: Files lists it and shows its text.
  await runLine(page, `echo '${FROM_TERMINAL_TEXT}' > ${FROM_TERMINAL}`);
  await filesInFront(page);
  const shown = await shownText(page, FROM_TERMINAL);
  if (shown === null) found.push(problem('the Terminal to Files', FROM_TERMINAL, 'Files does not list it'));
  else if (shown !== `${FROM_TERMINAL_TEXT}\n`) found.push(problem('the Terminal to Files', FROM_TERMINAL, `Files shows ${JSON.stringify(shown.slice(0, 300))}`));

  // Both kept after a reload.
  await page.reload({ waitUntil: 'load' });
  await waitForShell(page);
  await bothThere(page, found, 'after a reload');

  // Both gone after Reset my files.
  await filesInFront(page);
  await page.click(SHELL.appMenuTitle);
  await page.locator('#os .menu[role="menu"]:visible .menu-item', { hasText: siteText.files.menu.reset }).click();
  await page.locator(`${FILES} .files-dialog[role="dialog"]`).getByRole('button', { name: filesText.reset, exact: true }).click();
  await settle(page);
  await openTerminal(page, 'desktop');
  const after = await lsNames(page);
  for (const name of [FROM_FILES, FROM_TERMINAL]) if (after.includes(name)) found.push(problem('after a reset', name, 'ls still lists it'));
  // And not kept: a reload finds neither.
  await page.reload({ waitUntil: 'load' });
  await waitForShell(page);
  await filesInFront(page);
  for (const name of [FROM_FILES, FROM_TERMINAL]) if ((await page.locator(row(name)).count()) !== 0) found.push(problem('after a reset', name, 'Files lists it after a reload'));
  return found;
}
