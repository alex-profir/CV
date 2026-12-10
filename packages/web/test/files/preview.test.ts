// The preview (010-files-app US1, FR-013, FR-014): `readme` shows what `cat`
// prints, as selectable text with no editor; a spec shows the heading `cat`
// shows for it, then its spec.md byte for byte, its comments as text; after
// one online visit the same spec reads offline.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { siteData } from '@cv/content';
import { readSpecList } from '../../scripts/spec-list.ts';
import { settled, until } from '../helpers/offline.ts';
import { settle, waitForReady } from '../helpers/shell.ts';
import { catOf, DESKTOP, HOME, openEntry, openFiles, openFilesPage, PREVIEW } from '../helpers/files.ts';

vi.setConfig({ testTimeout: 180_000 });

const SPEC = '010-files-app';
const specFile = () => fs.readFileSync(path.resolve(import.meta.dirname, `../../../../specs/${SPEC}/spec.md`), 'utf8');

const textOf = (page: Page) => page.locator(`${PREVIEW} pre.files-text`).evaluate((pre) => pre.textContent ?? '');

async function openSpec(page: Page): Promise<void> {
  await openEntry(page, `${HOME}/specs`);
  await openEntry(page, `${HOME}/specs/${SPEC}`);
  await expect.poll(async () => (await textOf(page)).length).toBeGreaterThan(1_000);
}

describe('010-files-app-FR-013: other files open in the preview as `cat` shows them, as text and read only', () => {
  test('readme reads as `cat readme` prints it, selectable, with no editor and "Read only" in words', async () => {
    const page = await openFilesPage(DESKTOP);
    await openEntry(page, `${HOME}/readme`);
    expect(await textOf(page)).toBe(await catOf('~/readme'));
    const pre = page.locator(`${PREVIEW} pre.files-text`);
    expect(await pre.evaluate((element) => getComputedStyle(element).userSelect)).not.toBe('none');
    expect(await page.locator(`${PREVIEW} :is(textarea, input, [contenteditable="true"])`).count()).toBe(0);
    expect((await page.locator(`${PREVIEW} .files-preview-mark`).textContent())?.trim()).toBe('Read only');
  });
});

describe("010-files-app-FR-014: a spec's file shows the heading `cat` shows, then its full text as written", () => {
  test("the heading holds what `cat` prints for the spec and its repository link; the text is spec.md byte for byte, comments as text", async () => {
    const page = await openFilesPage(DESKTOP);
    await openSpec(page);
    const entry = readSpecList().find((spec) => spec.folder === SPEC)!;
    const printed = await catOf(`~/specs/${SPEC}`);
    const heading = page.locator(`${PREVIEW} .files-spec-heading`);
    const parts = {
      number: await heading.locator('.files-spec-number').textContent(),
      name: await heading.locator('.files-spec-name').textContent(),
      status: await heading.locator('.files-spec-status').textContent(),
      count: await heading.locator('.files-spec-count').textContent(),
    };
    expect(parts.number).toBe(entry.number);
    expect(parts.name).toBe(entry.name);
    for (const part of Object.values(parts)) expect(printed, part!).toContain(part!);
    expect(await heading.locator('a.files-spec-link').getAttribute('href')).toBe(`${siteData.repository}/blob/main/specs/${SPEC}/spec.md`);

    const text = specFile();
    expect(await textOf(page)).toBe(text);
    expect(text).toContain('<!--');
    expect(await page.locator(`${PREVIEW} pre.files-text`).evaluate((pre) => pre.children.length)).toBe(0);
  });

  test('after one online visit, with the network off, the same spec shows the same', async () => {
    const page = await openFilesPage({ ...DESKTOP, serviceWorkers: 'allow' });
    expect(await until(() => settled(page))).toBe(true);
    await page.context().setOffline(true);
    await page.reload();
    await waitForReady(page);
    await settle(page);
    await openFiles(page);
    await openSpec(page);
    expect(await textOf(page)).toBe(specFile());
  });
});
