// The smooth theme change (012-settings US1, FR-020, FR-022 to FR-024,
// SC-004, research R4, R5) on the real build: every swapped colour moves
// from the old preset's to the new one's over 600 ms, all together; a new
// choice halfway turns from what shows; nothing animates on loading, on
// hydration, on a shell switch or for the kept choice; Reset settings
// animates; reduced motion, the system's or the visitor's, makes it instant.
// Times are taken inside the page, by its frames, not by the test's waits.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import type { Palette } from '../../src/settings/core.ts';
import { openShell, settle } from '../helpers/shell.ts';
import { choosePreset, DESKTOP, DIALOG, openSettings, openSettingsPage, presetColours, property, record, rgba, seededSettings, SETTINGS, showSection, SWAPPED } from '../helpers/settings.ts';
import type { Rgba, Swapped } from '../helpers/settings.ts';

vi.setConfig({ testTimeout: 120_000 });

type Sample = { t: number; values: string[] };
type Sampled = { before: string[]; samples: Sample[]; ended: Record<string, number>; retargeted: number | null };

// Starts sampling in the page: from the next change of `data-palette`, at
// every frame for `ms`, the root's computed swapped colours and the time
// since the change; when each colour's transition ended; and, given a
// selector, a click on it `retargetAt` ms in, as a second choice.
const START = ({ names, ms, retarget, retargetAt }: { names: string[]; ms: number; retarget: string | null; retargetAt: number }) => {
  const root = document.documentElement;
  const read = () => names.map((name) => getComputedStyle(root).getPropertyValue(name));
  const result = { before: read(), samples: [] as { t: number; values: string[] }[], ended: {} as Record<string, number>, retargeted: null as number | null };
  let start: number | null = null;
  const watch = new MutationObserver(() => {
    if (start !== null) return;
    start = performance.now();
    result.samples.push({ t: 0, values: read() });
  });
  watch.observe(root, { attributes: true, attributeFilter: ['data-palette'] });
  root.addEventListener('transitionend', (event) => {
    if (event.target === root && start !== null && !(event.propertyName in result.ended)) result.ended[event.propertyName] = performance.now() - start;
  });
  (window as unknown as { sampled: Promise<typeof result> }).sampled = new Promise((resolve) => {
    const frame = () => {
      if (start !== null) {
        const t = performance.now() - start;
        result.samples.push({ t, values: read() });
        if (retarget !== null && result.retargeted === null && t >= retargetAt) {
          result.retargeted = t;
          (document.querySelector(retarget) as HTMLElement).click();
        }
        if (t > ms) {
          watch.disconnect();
          resolve(result);
          return;
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
};

const NAMES = SWAPPED.map(property);

async function sample(page: Page, act: () => Promise<void>, { ms = 1_000, retarget = null as Palette | null, retargetAt = 300 } = {}): Promise<Sampled> {
  const index = (['graphite', 'ocean', 'ember', 'forest', 'violet'] as const).indexOf(retarget ?? 'graphite') + 1;
  await page.evaluate(START, { names: NAMES, ms, retarget: retarget === null ? null : `#os .settings .settings-presets [role="radio"]:nth-child(${index})`, retargetAt });
  await act();
  return page.evaluate(() => (window as unknown as { sampled: Promise<Sampled> }).sampled);
}

const asColours = (values: string[]) => Object.fromEntries(SWAPPED.map((token, at) => [token, rgba(values[at]!)])) as Record<Swapped, Rgba>;

// Whether `value` is between `from` and `to` in every channel, with a
// margin for the interpolation's own colour space and rounding.
const between = (value: Rgba, from: Rgba, to: Rgba) => value.every((channel, at) => {
  const margin = at === 3 ? 0.03 : 6;
  return channel >= Math.min(from[at]!, to[at]!) - margin && channel <= Math.max(from[at]!, to[at]!) + margin;
});

const distance = (a: Rgba, b: Rgba) => Math.max(...a.slice(0, 3).map((channel, at) => Math.abs(channel - b[at]!)));

describe('012-settings-FR-020: the swapped colours move together from the old preset to the new over 600 ms', () => {
  test('choosing Ocean: every frame is between Graphite and Ocean, halfway is neither, all seven end together at 600 ms ± 100, exactly Ocean', async () => {
    const page = await openSettingsPage(DESKTOP);
    const graphite = presetColours('graphite');
    const ocean = presetColours('ocean');
    const { before, samples, ended } = await sample(page, () => choosePreset(page, 'ocean'));
    expect(asColours(before)).toEqual(graphite);
    const outside = samples.flatMap(({ t, values }) => SWAPPED.filter((token, at) => !between(rgba(values[at]!), graphite[token], ocean[token])).map((token) => `${token} at ${Math.round(t)} ms: ${values[SWAPPED.indexOf(token)]}`));
    expect(outside).toEqual([]);
    const halfway = samples.find(({ t }) => t >= 250 && t <= 400);
    expect(halfway, 'a frame 250 to 400 ms in').toBeDefined();
    const glow = rgba(halfway!.values[SWAPPED.indexOf('color.wallpaper-glow')]!);
    expect([distance(glow, graphite['color.wallpaper-glow']) > 10, distance(glow, ocean['color.wallpaper-glow']) > 10]).toEqual([true, true]);
    expect(Object.keys(ended).sort()).toEqual([...NAMES].sort());
    const times = Object.values(ended);
    expect(Math.min(...times)).toBeGreaterThanOrEqual(500);
    expect(Math.max(...times)).toBeLessThanOrEqual(700);
    expect(Math.max(...times) - Math.min(...times)).toBeLessThan(50);
    expect(asColours(samples.at(-1)!.values)).toEqual(ocean);
  });
});

describe('012-settings-FR-023: a new choice while a change runs turns from the colours showing, with no jump', () => {
  test('Ember chosen 300 ms into Graphite to Ocean: the next frame is near the last, and it ends exactly Ember', async () => {
    const page = await openSettingsPage(DESKTOP);
    const { samples, retargeted } = await sample(page, () => choosePreset(page, 'ocean'), { ms: 1_300, retarget: 'ember', retargetAt: 300 });
    expect(retargeted).not.toBeNull();
    const at = samples.findIndex(({ t }) => t === retargeted);
    const last = asColours(samples[at]!.values);
    const next = asColours(samples[at + 1]!.values);
    const jumps = SWAPPED.filter((token) => distance(last[token], next[token]) > 24).map((token) => `${token}: ${JSON.stringify(last[token])} to ${JSON.stringify(next[token])}`);
    expect(jumps).toEqual([]);
    expect(asColours(samples.at(-1)!.values)).toEqual(presetColours('ember'));
  });
});

// Records, from the page's first script, every transition of a swapped
// colour that starts, on the root or anywhere.
const RECORD_RUNS = () => {
  const runs: string[] = [];
  Object.assign(window, { runs });
  document.addEventListener('transitionrun', (event) => void (event.propertyName.startsWith('--token-color') && runs.push(event.propertyName)), true);
};
const runs = (page: Page) => page.evaluate(() => (window as unknown as { runs: string[] }).runs.slice());

describe('012-settings-FR-022: the change is animated when the visitor makes it, and only then', () => {
  test('nothing animates on loading the kept Ocean, on hydration or on a shell switch; Reset settings animates back to Graphite', async () => {
    const seeded = seededSettings(DESKTOP, record({ palette: 'ocean' }));
    const page = await openShell({ ...DESKTOP, beforeGoto: async (target) => {
      await target.addInitScript(RECORD_RUNS);
      await seeded.beforeGoto!(target);
    } });
    await settle(page);
    await page.waitForTimeout(1_000);
    expect(await runs(page)).toEqual([]);
    await page.setViewportSize({ width: 390, height: 844 });
    await settle(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await settle(page);
    await page.waitForTimeout(800);
    expect(await runs(page)).toEqual([]);

    await openSettings(page);
    await showSection(page, 'data');
    await page.locator(`${SETTINGS} .files-button`, { hasText: settingsText.resetSettings.button }).click();
    await page.locator(DIALOG).getByRole('button', { name: settingsText.resetSettings.confirm, exact: true }).click();
    await expect.poll(async () => (await runs(page)).includes(property('color.wallpaper-glow'))).toBe(true);
  });
});

describe('012-settings-FR-024: with motion reduced, the change is instant', () => {
  test.each([
    ['the system asks for reduced motion', { ...DESKTOP, reducedMotion: 'reduce' as const }],
    ['the visitor chose Always reduce', seededSettings(DESKTOP, record({ motion: 'reduce' }))],
  ])('when %s, the first frame after choosing Ocean is already Ocean in every colour', async (_, options) => {
    const page = await openSettingsPage(options);
    const { samples } = await sample(page, () => choosePreset(page, 'ocean'), { ms: 300 });
    const first = samples.find(({ t }) => t > 0);
    expect(asColours(first!.values)).toEqual(presetColours('ocean'));
  });
});
