// The kept preferences on the first paint (012-settings US3, FR-053) on the
// real build: Largest text and Solid transparency are on the root before
// anything is painted, so no frame shows the defaults first.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { openShell } from '../helpers/shell.ts';
import { DESKTOP, record, seededSettings } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

type Frame = { text: string | null; transparency: string | null; size: string };

// Records, at every frame from the first until hydration, the two attributes
// and the computed size of the body's text token.
const RECORD_FRAMES = () => {
  const frames: Frame[] = [];
  Object.assign(window, { frames });
  const frame = () => {
    const root = document.documentElement;
    frames.push({ text: root.getAttribute('data-text'), transparency: root.getAttribute('data-transparency'), size: getComputedStyle(root).getPropertyValue('--token-font-size-body').trim() });
    if (document.querySelector('#os[data-ready]') === null || frames.length < 3) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};

const recorded = (page: Page) => page.evaluate(() => (window as unknown as { frames: Frame[] }).frames.slice());

describe('012-settings-FR-053: each preference applies at once and is on the first paint of a reload', () => {
  test('kept Largest and Solid are on every frame from the first, the text already at its larger size', async () => {
    const plain = await openShell({ ...DESKTOP, beforeGoto: async (target) => void (await target.addInitScript(RECORD_FRAMES)) });
    const plainSize = (await recorded(plain))[0]!.size;
    const seeded = seededSettings(DESKTOP, record({ text: 'largest', transparency: 'solid' }));
    const page = await openShell({ ...DESKTOP, beforeGoto: async (target) => {
      await target.addInitScript(RECORD_FRAMES);
      await seeded.beforeGoto(target);
    } });
    const frames = await recorded(page);
    expect(frames.length).toBeGreaterThan(2);
    expect([...new Set(frames.map((frame) => `${frame.text} ${frame.transparency}`))]).toEqual(['largest solid']);
    expect([...new Set(frames.map((frame) => frame.size))]).toHaveLength(1);
    expect(frames[0]!.size).not.toBe(plainSize);
  });
});
