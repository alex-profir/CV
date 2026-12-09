// Opening CV files from Files (012-files-app US1, FR-011): in both shells, a
// CV entry's file opens the CV app, or brings it to the front, with that
// entry in view, its heading focused and announced; a section's file at its
// section; `cv.json` at the start.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { resume } from '@cv/content';
import { frontWindow } from '../helpers/shell.ts';
import { HOME, isPhone, openEntry, openFilesPage, recording, heard, SHELLS } from '../helpers/files.ts';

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

  describe("012-files-app-FR-011: CV files open the CV app at their entry or section, heading focused and announced; cv.json at its start", () => {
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
