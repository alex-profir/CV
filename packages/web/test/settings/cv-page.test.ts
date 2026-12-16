// `/cv` is untouched by the settings (012-settings US1, FR-018,
// Constitution VII) on the real build: its page carries no settings script,
// and even with a preset's attribute forced onto its root, every colour it
// computes is the same in all five; it reads in full without JavaScript.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { CHOICES } from '../../src/settings/core.ts';
import { openPage } from '../helpers/browser.ts';
import { serveBuilt } from '../helpers/site.ts';
import { DESKTOP, record, seededSettings } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

// /cv opened as a visitor does, with the shell's options.
async function openCv(options: { width: number; height: number; javaScriptEnabled?: boolean; beforeGoto?: (page: Page) => Promise<void> }): Promise<Page> {
  return openPage(`${(await serveBuilt()).url}/cv`, options);
}

// Every colour every element of the page computes, with its index.
const colours = (page: Page) =>
  page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll('body, body *')]
      .map((element, at) => {
        const style = getComputedStyle(element);
        return `${at} ${style.color} ${style.backgroundColor} ${style.backgroundImage} ${style.borderTopColor} ${style.outlineColor} ${style.textDecorationColor}`;
      })
      .join('\n'),
  );

describe('012-settings-FR-018: /cv does not change with any setting and reads in full without JavaScript', () => {
  test('with Violet and the other settings kept, /cv has none of the attributes, and forcing each preset onto its root changes no colour', async () => {
    const page = await openCv(seededSettings(DESKTOP, record({ palette: 'violet', text: 'largest', transparency: 'solid', motion: 'reduce' })));
    expect(await page.evaluate(() => Object.keys(document.documentElement.dataset).filter((name) => ['palette', 'wallpaper', 'motion', 'transparency', 'text'].includes(name)))).toEqual([]);
    const plain = await colours(page);
    for (const preset of CHOICES.palette) {
      await page.evaluate((value) => document.documentElement.setAttribute('data-palette', value), preset);
      expect(await colours(page), preset).toBe(plain);
    }
  });

  test('without JavaScript, /cv shows the same text as with it', async () => {
    const withScript = await openCv(DESKTOP);
    const without = await openCv({ ...DESKTOP, javaScriptEnabled: false });
    const text = (page: Page) => page.locator('main').innerText();
    expect((await text(without)).length).toBeGreaterThan(500);
    expect(await text(without)).toBe(await text(withScript));
  });
});
