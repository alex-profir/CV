// Opening files from Files (010-files-app US1, FR-011; US4, FR-012): in both
// shells, a CV entry's file opens the CV app, or brings it to the front, with
// that entry in view, its heading focused and announced; a section's file at
// its section; `cv.json` at the start. A visitor's code file opens in the
// Playground on a desktop and read only in the preview on a phone.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { resume } from '@cv/content';
import { frontWindow } from '../helpers/shell.ts';
import { DESKTOP, EDITOR, HOME, isPhone, openEntry, openFilesPage, PHONE, PREVIEW, recording, heard, seeded, SHELLS } from '../helpers/files.ts';
import { filesText } from '../../src/apps/files/files-text.ts';
import { PLAYGROUND, playgroundOptions, setCode, viewText, waitForCode, waitReady } from '../helpers/playground.ts';

vi.setConfig({ testTimeout: 120_000 });

// The CV app's content in this shell.
const cvIn = (phone: boolean) => (phone ? '#os .full-screen[data-view="cv"] .cv-app' : '#os .window[data-view="cv"] .cv-app');

// The focused element, and whether it is inside the CV app's scrolled area.
async function focused(page: Page, phone: boolean) {
  return page.evaluate((root) => {
    const element = document.activeElement as HTMLElement | null;
    const app = document.querySelector(root);
    const scroller = app?.closest('.window-content, .view-content') as HTMLElement | null;
    if (element === null || app === null || scroller === null) return null;
    const rect = element.getBoundingClientRect();
    const frame = scroller.getBoundingClientRect();
    return {
      tag: element.tagName,
      text: element.textContent?.trim() ?? '',
      org: element.closest('li')?.querySelector('.org')?.textContent ?? null,
      inside: app.contains(element),
      inView: rect.top >= frame.top - 1 && rect.bottom <= frame.bottom + 1,
      tabindex: element.getAttribute('tabindex'),
      scrollTop: scroller.scrollTop,
    };
  }, cvIn(phone));
}

describe.each(SHELLS)('in the %s shell', (_, shell) => {
  const phone = isPhone(shell);

  describe("010-files-app-FR-011: CV files open the CV app at their entry or section, heading focused and announced; cv.json at its start", () => {
    test("an employer's file in work opens the CV app at that entry, in front, its heading focused and announced", async () => {
      const job = resume.work!.find((entry) => entry.name === 'MoreDevs')!;
      const page = await openFilesPage(recording(shell));
      await openEntry(page, `${HOME}/work`, phone);
      await openEntry(page, `${HOME}/work/moredevs`, phone);
      await expect.poll(async () => (await focused(page, phone))?.tag).toBe('H3');
      const at = (await focused(page, phone))!;
      expect(at).toMatchObject({ text: job.position, inside: true, inView: true, tabindex: '-1' });
      expect(at.org).toContain(job.name);
      if (!phone) expect(await frontWindow(page)).toBe('cv');
      await expect.poll(() => heard(page)).toContain(job.position);
      // The heading keeps no tab stop once it loses focus.
      await page.keyboard.press('Tab');
      expect(await page.locator(`${cvIn(phone)} li h3[tabindex]`).count()).toBe(0);
    });

    test('about opens the CV app at the basics, its heading focused', async () => {
      const page = await openFilesPage(shell);
      await openEntry(page, `${HOME}/about`, phone);
      await expect.poll(async () => (await focused(page, phone))?.tag).toBe('H1');
      expect((await focused(page, phone))!.text).toBe(resume.basics!.name);
    });

    test('skills opens the CV app at its section, its heading focused', async () => {
      const page = await openFilesPage(shell);
      await openEntry(page, `${HOME}/skills`, phone);
      await expect.poll(async () => (await focused(page, phone))?.tag).toBe('H2');
      expect(await page.evaluate(() => document.activeElement?.id)).toBe('section-skills');
      expect((await focused(page, phone))!.inView).toBe(true);
    });

    test('cv.json opens the CV app at its start', async () => {
      const page = await openFilesPage(shell);
      await openEntry(page, `${HOME}/skills`, phone);
      await expect.poll(async () => (await focused(page, phone))?.tag).toBe('H2');
      if (phone) await page.getByRole('button', { name: 'Home' }).tap();
      else await page.locator('#os .dock-item[data-app="files"]').click();
      if (phone) await page.locator('#os .home .app-icon[data-view="files"]').tap();
      await openEntry(page, `${HOME}/cv.json`, phone);
      await expect.poll(async () => (await focused(page, phone))?.tag).toBe('H1');
      expect((await focused(page, phone))!.scrollTop).toBe(0);
    });
  });
});

const CODE: Parameters<typeof seeded>[1] = [
  { path: `${HOME}/fizz.ts`, kind: 'file', text: 'console.log("fizz");' },
  { path: `${HOME}/buzz.mjs`, kind: 'file', text: 'console.log("buzz");' },
];

describe('010-files-app-FR-012: a code file opens where it runs', () => {
  // A file's window's id holds its place, URI-encoded (FR-050).
  test('on a desktop, a `.ts` file opens in a Playground window of its own; a `.mjs` file opens in another, asking nothing, and the first keeps its unsaved text', async () => {
    const page = await openFilesPage(seeded(playgroundOptions(DESKTOP), CODE));
    await openEntry(page, `${HOME}/fizz.ts`);
    await waitReady(page);
    await waitForCode(page, 'console.log("fizz");');
    expect(await frontWindow(page)).toBe('playground:~%2Ffizz.ts');
    await expect.poll(() => page.locator('#os .window[data-view="playground:~%2Ffizz.ts"] .window-title').innerText()).toBe('~/fizz.ts');
    await setCode(page, 'changed');
    await waitForCode(page, 'changed');
    await page.locator('#os .dock-item[data-app="files"]').click();
    await openEntry(page, `${HOME}/buzz.mjs`);
    await expect.poll(() => frontWindow(page)).toBe('playground:~%2Fbuzz.mjs');
    await waitForCode(page, 'console.log("buzz");');
    await expect.poll(() => page.locator('#os .window[data-view="playground:~%2Fbuzz.mjs"] .window-title').innerText()).toBe('~/buzz.mjs');
    expect(await viewText(page, '#os .window[data-view="playground:~%2Fbuzz.mjs"] .playground-editor')).toBe('console.log("buzz");');
    expect(await viewText(page, '#os .window[data-view="playground:~%2Ffizz.ts"] .playground-editor')).toBe('changed');
    expect(await page.locator('#os .window[data-view="playground:~%2Ffizz.ts"] .window-title').innerText()).toBe('~/fizz.ts · Unsaved changes');
    expect(await page.locator(`${PLAYGROUND} .files-dialog`).count()).toBe(0);
  });

  test("on a phone, a code file shows in the preview read only, with no editor, and the line naming where it runs", async () => {
    const page = await openFilesPage(seeded(PHONE, CODE));
    await openEntry(page, `${HOME}/fizz.ts`, true);
    await page.waitForSelector(PREVIEW);
    expect(await page.locator(`${PREVIEW} .files-preview-mark`).textContent()).toBe(filesText.readOnlyHere);
    expect(await page.locator(`${PREVIEW} [data-req="010-files-app-FR-012"]`).innerText()).toBe(filesText.codeOnPhone);
    expect(await page.locator(EDITOR).count()).toBe(0);
    expect(await page.locator(`${PREVIEW} pre.files-text`).innerText()).toBe('console.log("fizz");');
    expect(await page.locator('#os .full-screen[data-view="playground"]').count()).toBe(0);
  });
});
