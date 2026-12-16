// Settings test helpers (012-settings): opening Settings in either shell on
// the real build, choosing as a visitor does, seeding what a later visit
// finds kept, and reading the swapped colours the page computes.
import { fileURLToPath } from 'node:url';
import type { Page } from 'playwright';
import { themeValues } from '@cv/tokens';
import { settingsText } from '../../src/apps/settings/settings-text.ts';
import { KEY } from '../../src/settings/core.ts';
import type { Palette, Settings } from '../../src/settings/core.ts';
import { SESSION_KEY } from '../../src/settings/session.ts';
import { openShell, settle } from './shell.ts';
import type { ShellOptions } from './shell.ts';
import type { Write } from './wallpaper-mock.ts';

export { DESKTOP, PHONE, SHELLS, isPhone } from './files.ts';

export const SETTINGS = '#os .settings';
export const SETTINGS_WINDOW = '#os .window[data-view="settings"]';
export const SETTINGS_VIEW = '#os .full-screen[data-view="settings"]';
export const PICKER = `${SETTINGS} .settings-presets[role="radiogroup"]`;
export const DIALOG = `${SETTINGS} .files-dialog[role="dialog"]`;
export const NOTICE = `${SETTINGS} .files-notice`;
export const DOCK_ITEM = '#os .dock-item[data-app="settings"]';
export const HOME_ICON = '#os .home .app-icon[data-view="settings"]';

// The tokens a preset changes (contracts/palettes.md); the two `-text`
// tokens are audited too but are the same in every preset.
export const SWAPPED = ['color.code.selection', 'color.focus-shell', 'color.playground.primary', 'color.shell-accent', 'color.terminal-selection', 'color.wallpaper-glow', 'color.wallpaper-glow-second'] as const;
export type Swapped = (typeof SWAPPED)[number];

export const property = (token: string) => `--token-${token.replace(/\./g, '-')}`;

// A preset's value of a token, from the token output.
export function presetValue(palette: Palette, token: Swapped): string {
  return (themeValues as unknown as Record<string, Record<string, string>>)[`mode/light + motion/standard + palette/${palette}`]![token]!;
}

export type Rgba = [number, number, number, number];

// `#rrggbb`, `#rrggbbaa`, `rgb()` or `rgba()` as four numbers, the alpha to
// two places, as the browser serializes it.
export function rgba(text: string): Rgba {
  const hex = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})([\da-f]{2})?$/i.exec(text.trim());
  if (hex !== null) return [parseInt(hex[1]!, 16), parseInt(hex[2]!, 16), parseInt(hex[3]!, 16), Math.round((hex[4] === undefined ? 255 : parseInt(hex[4], 16)) / 2.55) / 100];
  const fn = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)$/.exec(text.trim());
  if (fn === null) throw new Error(`not a colour this helper reads: ${JSON.stringify(text)}`);
  return [Math.round(Number(fn[1])), Math.round(Number(fn[2])), Math.round(Number(fn[3])), fn[4] === undefined ? 1 : Math.round(Number(fn[4]) * 100) / 100];
}

export const presetRgba = (palette: Palette, token: Swapped): Rgba => rgba(presetValue(palette, token));

// Every swapped colour as a preset gives it.
export const presetColours = (palette: Palette): Record<Swapped, Rgba> => Object.fromEntries(SWAPPED.map((token) => [token, presetRgba(palette, token)])) as Record<Swapped, Rgba>;

// The swapped colours the root computes now.
export async function rootColours(page: Page): Promise<Record<Swapped, Rgba>> {
  const raw = await page.evaluate((names) => Object.fromEntries(names.map(([token, name]) => [token, getComputedStyle(document.documentElement).getPropertyValue(name)])), SWAPPED.map((token) => [token, property(token)] as const));
  return Object.fromEntries(Object.entries(raw).map(([token, value]) => [token, rgba(value)])) as Record<Swapped, Rgba>;
}

// The five attributes on the root, as the page has them.
export const rootSettings = (page: Page) =>
  page.evaluate(() => {
    const { palette, wallpaper, motion, transparency, text } = document.documentElement.dataset;
    return { palette, wallpaper, motion, transparency, text };
  });

export const DEFAULTS: Settings = { palette: 'graphite', wallpaper: 'moving', motion: 'system', transparency: 'system', text: 'default' };

// The kept record a visitor who chose these would have.
export const record = (settings: Partial<Settings>) => JSON.stringify({ format: 1, ...DEFAULTS, ...settings });

// Options whose page finds `raw` kept under `key` at its first script,
// once: a reload finds what the visit left.
export function seeded<T extends Partial<ShellOptions>>(options: T, key: string, raw: string): T & { beforeGoto: NonNullable<ShellOptions['beforeGoto']> } {
  return {
    ...options,
    beforeGoto: async (page) => {
      await options.beforeGoto?.(page);
      await page.addInitScript(
        ([name, value]) => {
          if (sessionStorage.getItem(`seeded:${name}`) !== null) return;
          sessionStorage.setItem(`seeded:${name}`, '1');
          localStorage.setItem(name, value);
        },
        [key, raw] as const,
      );
    },
  };
}

// The same with `raw` kept as the settings, `cv-settings`.
export const seededSettings = <T extends Partial<ShellOptions>>(options: T, raw: string) => seeded(options, KEY, raw);

// The same with a session (contracts/keeping.md The session), `cv-session`.
export const seededSession = <T extends Partial<ShellOptions>>(options: T, session: Record<string, unknown>) => seeded(options, SESSION_KEY, JSON.stringify({ format: 1, ...session }));

// Options whose page has a stand-in GPU adapter that never gives a device:
// the switch can change, as in a browser drawing the wallpaper, though
// nothing is drawn.
export function ableToDraw<T extends Partial<ShellOptions>>(options: T): T & { beforeGoto: NonNullable<ShellOptions['beforeGoto']> } {
  return {
    ...options,
    beforeGoto: async (page) => {
      await options.beforeGoto?.(page);
      await page.addInitScript(() => {
        if ('gpu' in navigator) Object.defineProperty(GPU.prototype, 'requestAdapter', { value: async () => ({ requestDevice: () => new Promise(() => {}) }) });
      });
    },
  };
}

// The real wallpaper bundle wired to vgpu's mock adapter (T122), for
// `buildWallpaper` to build as the site builds the bundle.
export const WALLPAPER_MOCK = fileURLToPath(new URL('./wallpaper-mock.ts', import.meta.url));

// A canvas's WebGPU context that draws into a texture of the configured
// device, vgpu's mock one here.
const MOCK_CONTEXT = () => {
  const own = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
    if (kind !== 'webgpu') return (own as (...args: unknown[]) => RenderingContext | null).call(this, kind, ...rest);
    const canvas = this;
    let configured: GPUCanvasConfiguration | null = null;
    return {
      canvas,
      configure: (configuration: GPUCanvasConfiguration) => void (configured = configuration),
      unconfigure: () => void (configured = null),
      getConfiguration: () => configured,
      getCurrentTexture: () => configured!.device.createTexture({ size: [canvas.width, canvas.height], format: configured!.format, usage: GPUTextureUsage.RENDER_ATTACHMENT }),
    } as unknown as GPUCanvasContext;
  } as typeof HTMLCanvasElement.prototype.getContext;
};

// A page that can draw, with `bundle()`, WALLPAPER_MOCK built, served for
// `wallpaper-` and no service worker to answer for it.
export function drawnOnMock<T extends Partial<ShellOptions>>(options: T, bundle: () => string): T & { serviceWorkers: 'block'; beforeGoto: NonNullable<ShellOptions['beforeGoto']> } {
  const able = ableToDraw({ ...options, serviceWorkers: 'block' as const });
  return {
    ...able,
    beforeGoto: async (page) => {
      await able.beforeGoto(page);
      await page.addInitScript(MOCK_CONTEXT);
      await page.route(/\/assets\/wallpaper-[\w-]+\.js$/, (route) => route.fulfill({ contentType: 'text/javascript', body: bundle() }));
    },
  };
}

// The wallpaper's parameters writes so far: floats 0-1 the canvas's size,
// 2-3 and 4-5 the balls' centres and 6 the radius, in canvas pixels; 8-11
// and 12-15 the two colours; 16-19 the dock's box and 20-23 its lens's
// corner radius, bevel, push and fringe, the push 0 where nothing is bent
// (012-settings FR-083).
export const wallpaperWrites = (page: Page) => page.evaluate(() => (window as unknown as { wallpaperWrites: Write[] }).wallpaperWrites.slice());

// The visible text the shell cuts off, by its first 30 characters, and
// "the page scrolls sideways" when it does. A box that scrolls its own
// overflow, or clips on purpose, is left out.
export const cutText = (page: Page) =>
  page.evaluate(() => {
    const shown = [...document.querySelectorAll<HTMLElement>('#os *')].filter((part) => part.offsetParent !== null && part.closest('.visually-hidden') === null && [...part.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim() !== ''));
    const clipped = shown.filter((part) => {
      const style = getComputedStyle(part);
      if (style.clipPath !== 'none' || [style.overflowX, style.overflowY].some((overflow) => overflow === 'auto' || overflow === 'scroll')) return false;
      return (style.overflowX !== 'visible' && part.scrollWidth > part.clientWidth + 1) || (style.overflowY !== 'visible' && part.scrollHeight > part.clientHeight + 1);
    });
    return [...clipped.map((part) => part.textContent!.trim().slice(0, 30)), ...(document.scrollingElement!.scrollWidth > innerWidth ? ['the page scrolls sideways'] : [])];
  });

// The shell's and the apps' own text that breaks a word across lines, a
// label that wraps, or text clipped by its box (012-settings FR-073 as
// amended 2026-12-16): each as `broken "<word>"`, `wrapped "<label>"` or
// `clipped "<first 30 characters>"`. Sentences (paragraphs, headings, Data's
// row names) may wrap between words; a box that scrolls its own overflow is
// left out; the CV's prose, code (the editors, `pre`, `code`) and the
// Terminal's screen may wrap, so they are left out too.
export const brokenText = (page: Page) =>
  page.evaluate(() => {
    const FREE = '.cv-app, pre, code, .monaco-editor, .terminal-screen, .visually-hidden';
    const PROSE = 'p, h1, h2, h3, h4, .settings-data-what';
    const found = new Set<string>();
    const shown = (element: Element) => element.closest(FREE) === null && element.checkVisibility({ visibilityProperty: true, opacityProperty: true });
    const walker = document.createTreeWalker(document.querySelector('#os')!, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (parent === null || node.textContent!.trim() === '' || !shown(parent)) continue;
      for (const word of node.textContent!.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const lines = new Set([...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.bottom)));
        if (lines.size > 1) found.add(`broken "${word[0]}"`);
      }
      {
        const range = document.createRange();
        range.selectNodeContents(node);
        const lines = new Set([...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.bottom)));
        if (lines.size > 1 && parent.closest(PROSE) === null) found.add(`wrapped "${node.textContent!.trim().slice(0, 30)}"`);
      }
      const style = getComputedStyle(parent);
      const scrolls = [style.overflowX, style.overflowY].some((overflow) => overflow === 'auto' || overflow === 'scroll');
      const cut = (style.overflowX !== 'visible' && parent.scrollWidth > parent.clientWidth + 1) || (style.overflowY !== 'visible' && parent.scrollHeight > parent.clientHeight + 1);
      if (!scrolls && style.clipPath === 'none' && cut) found.add(`clipped "${parent.textContent!.trim().slice(0, 30)}"`);
    }
    return [...found];
  });

// Opens Settings from the dock or the home screen and waits for its sections.
export async function openSettings(page: Page, phone = false): Promise<void> {
  if (phone) await page.locator(HOME_ICON).tap();
  else await page.locator(DOCK_ITEM).click();
  await page.waitForSelector(`${SETTINGS} nav`);
  await settle(page);
}

// The root opened in a shell, with Settings open.
export async function openSettingsPage(options: Partial<ShellOptions>): Promise<Page> {
  const page = await openShell({ width: 1440, height: 900, ...options });
  await openSettings(page, options.hasTouch === true);
  return page;
}

// Goes to a section: the sidebar's button on desktop, the list's row on a
// phone (from the list; Back first when a section is open).
export async function showSection(page: Page, section: keyof typeof settingsText.sections, phone = false): Promise<void> {
  const name = settingsText.sections[section];
  if (phone) {
    const back = page.locator(`${SETTINGS} .settings-back`);
    if ((await back.count()) > 0) await back.tap();
    await page.locator(`${SETTINGS} .settings-groups`).getByRole('button', { name, exact: true }).tap();
  } else {
    await page.locator(`${SETTINGS} .settings-nav`).getByRole('button', { name, exact: true }).click();
  }
  await page.waitForFunction((heading) => document.querySelector('#os .settings #settings-heading')?.textContent === heading, name);
  await settle(page);
}

// A preset's radio in the picker.
export const presetRadio = (page: Page, palette: Palette) => page.locator(PICKER).getByRole('radio', { name: settingsText.presets[palette], exact: true });

// Chooses a preset by clicking, or tapping on a phone, its thumbnail.
export async function choosePreset(page: Page, palette: Palette, phone = false): Promise<void> {
  if (phone) await presetRadio(page, palette).tap();
  else await presetRadio(page, palette).click();
}

// Waits for the theme change's 600 ms to be over.
export async function themeSettled(page: Page): Promise<void> {
  await page.waitForTimeout(800);
  await settle(page);
}

// The wallpaper bundles the page has asked for.
export const wallpaperRequests = (page: Page) => page.evaluate(() => performance.getEntriesByType('resource').map((entry) => new URL(entry.name).pathname).filter((name) => /\/assets\/wallpaper-/.test(name)));

// The Moving wallpaper switch as a screen reader has it: checked, disabled and its description.
export const switchState = (page: Page) =>
  page.locator(`${SETTINGS} [role="switch"]`).evaluate((control) => ({
    checked: control.getAttribute('aria-checked'),
    disabled: control.getAttribute('aria-disabled'),
    reason: document.getElementById(control.getAttribute('aria-describedby') ?? '')?.textContent ?? null,
  }));
