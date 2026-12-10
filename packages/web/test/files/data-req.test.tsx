// Every target in contracts/files-app.md's `data-req` table carries exactly
// its 012 IDs in the rendered app (012-files-app tasks.md T094), modeled on
// the Terminal's: Files on the desktop and a phone, its notices and dialogs,
// and the Playground's file items, dialogs and title; and every 012 ID in a
// `data-req`, in the source and the page, names a requirement of the spec.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { filesText } from '../../src/apps/files/files-text.ts';
import { siteText } from '../../src/site-text.ts';
import { REPO_ROOT } from '../helpers/copy.ts';
import { settle, waitForReady } from '../helpers/shell.ts';
import { act, DESKTOP, DIALOG, EDITOR, FILES, HOME, LIST, makeNamed, NOTICE, openEntry, openFiles, openFilesPage, PHONE, PREVIEW, row, seeded } from '../helpers/files.ts';
import { menu, openPlaygroundPage, PLAYGROUND } from '../helpers/playground.ts';

vi.setConfig({ testTimeout: 180_000 });

const ids = (...numbers: number[]) =>
  numbers
    .map((number) => `012-files-app-FR-${String(number).padStart(3, '0')}`)
    .sort()
    .join(' ');

// Each matching element's 012 IDs, sorted.
const idsOf = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((list) => list.map((element) => (element.getAttribute('data-req') ?? '').split(/\s+/).filter((id) => id.startsWith('012-')).sort().join(' ')));

async function expectRows(page: Page, rows: [string, string][], label: string): Promise<void> {
  for (const [selector, expected] of rows) {
    const found = await idsOf(page, selector);
    expect(found.length, `${label}: ${selector}`).toBeGreaterThan(0);
    for (const value of found) expect(value, `${label}: ${selector}`).toBe(expected);
  }
}

// The open menu's 012 items, in order.
async function menuIds(page: Page): Promise<string[]> {
  await page.click('#menu-title-app');
  const found = await idsOf(page, '#menu-app [role="menuitem"][data-req*="012-"]');
  await page.keyboard.press('Escape');
  return found;
}

const SEEDS = [
  { path: `${HOME}/a.txt`, kind: 'file' as const, text: 'one' },
  { path: `${HOME}/notes`, kind: 'folder' as const },
  { path: `${HOME}/x.ts`, kind: 'file' as const, text: 'console.log(1)' },
];

const spec = fs.readFileSync(path.join(REPO_ROOT, 'specs/012-files-app/spec.md'), 'utf8');
const REQUIREMENTS = new Set([...spec.matchAll(/^- \*\*(FR-\d{3})\*\*/gm)].map((match) => `012-files-app-${match[1]}`));

describe('012-files-app-FR-001, 012-files-app-FR-002, 012-files-app-FR-003, 012-files-app-FR-004, 012-files-app-FR-012, 012-files-app-FR-013, 012-files-app-FR-014, 012-files-app-FR-015, 012-files-app-FR-016, 012-files-app-FR-017, 012-files-app-FR-022, 012-files-app-FR-023, 012-files-app-FR-026, 012-files-app-FR-027, 012-files-app-FR-028, 012-files-app-FR-030, 012-files-app-FR-031, 012-files-app-FR-032, 012-files-app-FR-033, 012-files-app-FR-034, 012-files-app-FR-035, 012-files-app-FR-036, 012-files-app-FR-037, 012-files-app-FR-050, 012-files-app-FR-051, 012-files-app-FR-052 and 012-files-app-FR-053: every target of the data-req table carries exactly its IDs', () => {
  test('desktop: the root, the list, each row, the place, the tools, the space meter, the menu, a spec, the editor, the name field, the dialogs and the site entry message', async () => {
    const page = await openFilesPage(seeded(DESKTOP, SEEDS));
    await expectRows(
      page,
      [
        [`#os .window[data-view="files"] .files`, ids(1, 3)],
        [LIST, ids(2, 35, 36)],
        [`${LIST} .files-kind`, ids(4)],
        [`${LIST} .files-mark[data-req]`, ids(4)],
        [`${FILES} .files-place`, ids(3)],
        [`${FILES} :is(.files-new-folder, .files-new-file)`, ids(30)],
        [`${FILES} .files-space`, ids(23)],
      ],
      'home',
    );
    // A visitor's entries' rows carry no read-only mark.
    expect(await idsOf(page, `${row(`${HOME}/a.txt`)} .files-mark`)).toEqual(['']);
    // New Folder, New File, Rename, Delete and Reset my files in the menu.
    expect(await menuIds(page)).toEqual([ids(30), ids(30), ids(31, 33), ids(32), ids(26)]);

    await openEntry(page, `${HOME}/specs`);
    await openEntry(page, (await page.locator(`${LIST} [role="option"]`).first().getAttribute('data-path'))!);
    await page.waitForSelector(`${PREVIEW} pre.files-code[aria-busy="false"]`);
    await expectRows(page, [[PREVIEW, ids(13)], [`${PREVIEW} .files-spec-heading`, ids(14)], [`${PREVIEW} pre.files-code`, ids(14)]], 'a spec');

    await page.locator(`${FILES} .files-up`).click();
    await settle(page);
    await openEntry(page, `${HOME}/a.txt`);
    await expectRows(page, [[EDITOR, ids(15, 16)], [`${PREVIEW} .files-save`, ids(15, 16)]], 'the editor');

    await page.locator(row(`${HOME}/a.txt`)).click();
    await page.locator(LIST).focus();
    await page.keyboard.press('F2');
    await page.waitForSelector(`${FILES} .files-name-field`);
    await expectRows(page, [[`${FILES} .files-name-field`, ids(31, 33)]], 'the name field');
    await page.keyboard.press('Escape');
    await settle(page);

    await page.locator(LIST).focus();
    await page.keyboard.press('Delete');
    await page.waitForSelector(DIALOG);
    await expectRows(page, [[DIALOG, ids(32)]], 'the delete dialog');
    await page.keyboard.press('Escape');
    await settle(page);

    await act(page, 'reset');
    await page.waitForSelector(DIALOG);
    await expectRows(page, [[DIALOG, ids(26)]], 'the reset dialog');
    await page.keyboard.press('Escape');
    await settle(page);

    // Renaming a site entry says it can't be changed (FR-034).
    await page.locator(row(`${HOME}/readme`)).click();
    await page.locator(LIST).focus();
    await page.keyboard.press('F2');
    await page.waitForSelector(`${NOTICE}[data-kind="site"]`);
    await expectRows(page, [[`${NOTICE}[data-kind="site"]`, ids(34)]], 'the site entry message');
  });

  test('the notices: changed and gone, not kept, names changed, unreadable with its Reset my files', async () => {
    const first = await openFilesPage(seeded(DESKTOP, [{ path: `${HOME}/both.txt`, kind: 'file', text: 'start' }]));
    const second = await first.context().newPage();
    await second.goto(first.url());
    await waitForReady(second);
    await openFiles(second);
    await openEntry(first, `${HOME}/both.txt`);
    await openEntry(second, `${HOME}/both.txt`);
    for (const page of [first, second]) {
      await page.locator(EDITOR).focus();
      await page.keyboard.press('End');
      await page.keyboard.type(page === first ? ' one' : ' two');
    }
    await first.locator(`${PREVIEW} .files-save`).click();
    await second.waitForSelector(`${NOTICE}[data-kind="changed"]`);
    await expectRows(second, [[`${NOTICE}[data-kind="changed"]`, ids(17)]], 'changed');
    await first.evaluate((key) => localStorage.removeItem(key), `cv-files:${HOME}/both.txt`);
    await second.waitForSelector(`${NOTICE}[data-kind="gone"]`);
    await expectRows(second, [[`${NOTICE}[data-kind="gone"]`, ids(17)]], 'gone');

    const full = await openFilesPage({
      ...DESKTOP,
      beforeGoto: async (target) =>
        void (await target.addInitScript(() => {
          const set = Storage.prototype.setItem;
          Storage.prototype.setItem = function (key: string, value: string) {
            if (key.startsWith('cv-files')) throw new DOMException('full', 'QuotaExceededError');
            return set.call(this, key, value);
          };
        })),
    });
    await makeNamed(full, 'folder', 'kept');
    await full.waitForSelector(`${NOTICE}[data-kind="notKept"]`);
    await expectRows(full, [[`${NOTICE}[data-kind="notKept"]`, ids(22)]], 'not kept');

    const moved = await openFilesPage(seeded(DESKTOP, [{ path: `${HOME}/Work`, kind: 'folder' }]));
    await expectRows(moved, [[`${NOTICE}[data-kind="renamed"]`, ids(27)]], 'names changed');

    const broken = await openFilesPage(seeded(DESKTOP, [], { [`cv-files:${HOME}/broken`]: '{not json' }));
    await expectRows(broken, [[`${NOTICE}[data-kind="unreadable"]`, ids(28)], [`${NOTICE}[data-kind="unreadable"] button[data-req]`, ids(26)]], 'unreadable');
    expect(await broken.locator(`${NOTICE}[data-kind="unreadable"] button[data-req]`).innerText()).toBe(filesText.resetAction);
  });

  test("a phone: the full-screen view, Actions and its items, and a code file's line", async () => {
    const page = await openFilesPage(seeded(PHONE, SEEDS));
    await expectRows(
      page,
      [
        [`#os .full-screen[data-view="files"] .files`, ids(1, 3)],
        [LIST, ids(2, 35, 36)],
        [`${FILES} .files-actions-button`, ids(37)],
      ],
      'phone',
    );
    await page.locator(`${FILES} .files-actions-button`).tap();
    expect(await idsOf(page, `${FILES} .files-actions-item`)).toEqual([ids(30), ids(30), ids(31, 33), ids(32), ids(26)]);
    await page.locator(`${FILES} .files-actions-cancel`).tap();
    await settle(page);
    await openEntry(page, `${HOME}/x.ts`, true);
    await expectRows(page, [[`${PREVIEW} .files-notice`, ids(12)]], "the code file's line");
  });

  test("the Playground: Open…, Save and Save As… in its menu, their dialogs, and its title", async () => {
    const page = await openPlaygroundPage(DESKTOP);
    await page.click('#menu-title-app');
    expect(await idsOf(page, '#menu-app [role="menuitem"][data-req*="012-"]')).toEqual([ids(50, 51), ids(50, 52), ids(50, 52)]);
    await page.keyboard.press('Escape');
    await expectRows(page, [['#os .window[data-view="playground"] .window-title span[data-req]', ids(51, 53)]], 'the title');
    const dialog = `${PLAYGROUND} .files-dialog[role="dialog"]`;
    await menu(page, siteText.playground.menu.open);
    await page.waitForSelector(dialog);
    await expectRows(page, [[dialog, ids(50, 51)]], 'Open');
    await page.keyboard.press('Escape');
    await page.waitForSelector(dialog, { state: 'detached' });
    await menu(page, siteText.playground.menu.saveAs);
    await page.waitForSelector(dialog);
    await expectRows(page, [[dialog, ids(50, 52)]], 'Save As');
  });

  test('every 012 ID in a data-req, in the source and the rendered root, names a requirement of the spec', async () => {
    expect(REQUIREMENTS.size).toBe(50);
    const source: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(file);
        else if (/\.tsx?$/.test(entry.name)) source.push(...[...fs.readFileSync(file, 'utf8').matchAll(/012-files-app-FR-\d{3}/g)].map((match) => match[0]));
      }
    };
    walk(path.join(REPO_ROOT, 'packages/web/src'));
    expect(source.length).toBeGreaterThan(30);
    const page = await openFilesPage(seeded(DESKTOP, SEEDS));
    const rendered = await page.evaluate(() => [...document.querySelectorAll('[data-req*="012-files-app-"]')].flatMap((element) => (element.getAttribute('data-req') ?? '').split(/\s+/).filter((id) => id.startsWith('012-'))));
    expect(rendered.length).toBeGreaterThan(10);
    expect([...new Set([...source, ...rendered])].filter((id) => !REQUIREMENTS.has(id))).toEqual([]);
  });
});
