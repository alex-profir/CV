// About (012-settings US1, FR-004): the site's name from the CV document,
// links to /cv and to the repository from the site's data, the build the
// page runs, and Show specs at the window's top as every app has it.
import { describe, expect, test, vi } from 'vitest';
import { resume, siteData } from '@cv/content';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { siteName } from '../../src/format/meta.ts';
import { DESKTOP, openSettingsPage, SETTINGS, SETTINGS_WINDOW, showSection } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

describe('012-settings-FR-004: About shows the site, its links and the build, and Settings has Show specs', () => {
  test('the name, /cv, the repository and the build of #os, and a Show specs button in the title bar', async () => {
    const page = await openSettingsPage(DESKTOP);
    await showSection(page, 'about');
    const about = page.locator(`${SETTINGS} .settings-about`);
    expect((await about.locator('.settings-about-site').textContent())?.trim()).toBe(siteName(resume));
    expect(await about.getByRole('link', { name: settingsText.about.openCv }).getAttribute('href')).toBe('/cv');
    expect(await about.getByRole('link', { name: settingsText.about.source }).getAttribute('href')).toBe(siteData.repository);
    const [hash, day] = (await page.locator('#os').getAttribute('data-build'))!.split(' ');
    expect(hash).toMatch(/^[\da-f]{7,}$/);
    expect((await about.locator('code').textContent())?.trim()).toBe(`${hash} · ${DAY.format(new Date(day!))}`);
    expect(await page.locator(`${SETTINGS_WINDOW} .title-bar .show-specs`).count()).toBe(1);
  });
});
