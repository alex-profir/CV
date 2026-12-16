// The dock (FR-011, FR-012): each app's name always shown, its state in a
// mark that doesn't rely on color, and one window per app however it's
// clicked.
import { describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { decodePng } from '../../../../tools/site-check/src/parts/keyboard.ts';
import { openShell, settle } from '../helpers/shell.ts';

vi.setConfig({ testTimeout: 120_000 });

const ITEM = '#os .dock-item[data-app="cv"]';

// The mark's look in grayscale: its luminance at the centre and whether it
// is shown at all.
async function mark(page: Page): Promise<string> {
  const shot = await page.locator(`${ITEM} .open-mark`).screenshot({ animations: 'disabled' }).catch(() => null);
  const style = await page.evaluate((selector) => {
    const element = document.querySelector(selector)!;
    const css = getComputedStyle(element);
    return { visibility: css.visibility, background: css.backgroundColor, border: css.borderTopStyle };
  }, `${ITEM} .open-mark`);
  return JSON.stringify({ ...style, shot: shot === null ? null : shot.length > 0 });
}

describe('005-os-shell-FR-011: each dock item shows its name and its state', () => {
  test('its name is the app plus open or minimized, its label shows without hover, and the three states look different', async () => {
    const page = await openShell({ width: 1440, height: 900 });
    const item = page.locator(ITEM);
    const name = page.locator(`${ITEM} .dock-name`);
    expect(await item.getAttribute('aria-label')).toBe('CV, open');
    expect(await name.isVisible()).toBe(true);
    expect((await name.textContent())?.trim()).toBe('CV');
    const open = await mark(page);
    await page.getByRole('button', { name: 'Minimize CV' }).click();
    await settle(page);
    expect(await item.getAttribute('aria-label')).toBe('CV, minimized');
    const minimized = await mark(page);
    await item.click();
    await page.getByRole('button', { name: 'Close CV' }).click();
    await settle(page);
    expect(await item.getAttribute('aria-label')).toBe('CV');
    const closed = await mark(page);
    expect(new Set([open, minimized, closed]).size).toBe(3);
    // Grayscale: the open mark is filled, the minimized one hollow, so the
    // difference never rests on hue.
    expect(JSON.parse(open).background).not.toBe('rgba(0, 0, 0, 0)');
    expect(JSON.parse(minimized).background).toBe('rgba(0, 0, 0, 0)');
    expect(JSON.parse(minimized).border).toBe('solid');
    expect(JSON.parse(closed).visibility).toBe('hidden');
  });
});

describe('005-os-shell-FR-012: an app has one window, however its dock item is clicked', () => {
  test('a click and a fast triple click give one CV window, in front and focused', async () => {
    const page = await openShell({ width: 1440, height: 900 });
    await page.getByRole('button', { name: 'Close CV' }).click();
    await settle(page);
    await page.locator(ITEM).click();
    expect(await page.locator('#os .window[data-view="cv"]').count()).toBe(1);
    await page.locator(ITEM).click({ clickCount: 3 });
    expect(await page.locator('#os .window[data-view="cv"]').count()).toBe(1);
    expect(await page.locator('#os .window[data-view="cv"]').getAttribute('aria-current')).toBe('true');
  });
});

// A computed `rgb()` or `rgba()` color as its channels and alpha.
function rgba(color: string): [number, number, number, number] {
  const parts = color.match(/[\d.]+/g)!.map(Number);
  return [parts[0]!, parts[1]!, parts[2]!, parts[3] ?? 1];
}

// WCAG 2.2's contrast ratio of two opaque colors.
function contrast(a: readonly number[], b: readonly number[]): number {
  const luminance = (c: readonly number[]) => {
    const [r, g, bl] = c.slice(0, 3).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

const dockStyle = (page: Page) =>
  page.evaluate(() => {
    const dock = document.querySelector<HTMLElement>('#os .dock')!;
    const lens = document.querySelector<HTMLElement>('#os .dock-lens');
    const css = getComputedStyle(dock);
    const rim = getComputedStyle(dock, '::before');
    const box = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return [rect.x, rect.y, rect.width, rect.height].map(Math.round);
    };
    const image = document.querySelector('#dock-lens feImage');
    return {
      background: css.backgroundColor,
      backdrop: css.backdropFilter,
      radius: css.borderTopLeftRadius,
      rim: rim.display === 'none' ? null : rim.backgroundImage,
      lens: lens === null || getComputedStyle(lens).display === 'none' ? null : { box: box(lens), backdrop: getComputedStyle(lens).backdropFilter },
      dock: box(dock),
      size: [dock.offsetWidth, dock.offsetHeight],
      map: image === null ? null : [Number(image.getAttribute('width')), Number(image.getAttribute('height'))],
      scales: [...document.querySelectorAll('#dock-lens feDisplacementMap')].map((map) => map.getAttribute('scale')),
      name: getComputedStyle(dock.querySelector('.dock-name')!).color,
      mark: getComputedStyle(dock.querySelector('.open-mark')!).backgroundColor,
      menuBar: getComputedStyle(document.querySelector('#os .menu-bar')!).backgroundColor,
    };
  });

// A browser that parses an SVG filter as a backdrop filter but draws nothing
// with it, as Firefox and Safari do: no Chromium brand.
const NO_BEND = {
  beforeGoto: async (page: Page) => {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'userAgentData', { get: () => undefined }));
  },
};

describe('005-os-shell-FR-068: the dock is liquid glass, bending what is behind it where the browser can', () => {
  test('a light tint, what is behind lightly blurred, dimmed and its colour lifted, a soft rim, with no SVG filter in the dock’s own list', async () => {
    const page = await openShell({ width: 1440, height: 900 });
    const style = await dockStyle(page);
    const [, , , alpha] = rgba(style.background);
    expect(alpha).toBeCloseTo(0x4d / 255, 2);
    // A browser that can't take `url()` as a backdrop filter would drop a list holding it whole.
    expect(style.backdrop).toBe('blur(2.5px) brightness(0.56) saturate(1.9)');
    expect(style.radius).toBe('26px');
    expect(style.rim).toContain('linear-gradient(168deg');
    // The menu bar keeps its own glass.
    expect(rgba(style.menuBar)[3]).toBeCloseTo(0x8c / 255, 2);
  });

  test('where the browser bends content, the lens is on the dock’s box with a map at the dock’s own size, redrawn when that size changes', async () => {
    const page = await openShell({ width: 1440, height: 900 });
    const style = await dockStyle(page);
    expect(style.lens).toEqual({ box: style.dock, backdrop: 'url("#dock-lens")' });
    expect(style.map).toEqual(style.size);
    // Red pushed furthest and blue least: the colour fringe.
    expect(style.scales).toEqual(['62.72', '56', '49.28']);
    await page.evaluate(() => (document.documentElement.dataset['text'] = 'largest'));
    await settle(page);
    const larger = await dockStyle(page);
    expect(larger.size[0]).toBeGreaterThan(style.size[0]!);
    expect(larger.map).toEqual(larger.size);
    expect(larger.lens).toEqual({ box: larger.dock, backdrop: 'url("#dock-lens")' });
  });

  test('where the browser can’t bend content, there is no lens and the glass is otherwise the same', async () => {
    const page = await openShell({ width: 1440, height: 900, ...NO_BEND });
    const style = await dockStyle(page);
    expect(style.lens).toBeNull();
    expect(style.backdrop).toBe('blur(2.5px) brightness(0.56) saturate(1.9)');
    expect(rgba(style.background)[3]).toBeCloseTo(0x4d / 255, 2);
  });

  test('its names keep 4.5:1 and its open marks 3:1 over a white window behind it, as drawn', async () => {
    const page = await openShell({ width: 1440, height: 900 });
    // A white window behind the whole dock, and the dock's own content hidden, to sample the glass.
    await page.evaluate(() => {
      const white = Object.assign(document.createElement('div'), { className: 'test-white' });
      Object.assign(white.style, { position: 'absolute', inset: '0', zIndex: '1', background: 'white' });
      document.querySelector('#os .desktop')!.append(white);
      for (const part of document.querySelectorAll<HTMLElement>('#os .dock-item > *')) part.style.visibility = 'hidden';
    });
    await settle(page);
    const style = await dockStyle(page);
    const boxes = await page.locator('#os .dock-item .dock-name, #os .dock-item .open-mark').evaluateAll((parts) =>
      parts.map((part) => {
        const rect = part.getBoundingClientRect();
        return { mark: part.classList.contains('open-mark'), x: Math.floor(rect.x), y: Math.floor(rect.y), width: Math.ceil(rect.width), height: Math.ceil(rect.height) };
      }),
    );
    const shot = decodePng(await page.screenshot());
    // The lightest glass under each name and mark: the worst case.
    const lightest = (part: (typeof boxes)[number]) => {
      let best = [0, 0, 0];
      for (let y = part.y; y < part.y + part.height; y += 1)
        for (let x = part.x; x < part.x + part.width; x += 1) {
          const at = (y * shot.width + x) * shot.channels;
          const colour = [shot.data[at]!, shot.data[at + 1]!, shot.data[at + 2]!];
          if (colour[0]! + colour[1]! + colour[2]! > best[0]! + best[1]! + best[2]!) best = colour;
        }
      return best;
    };
    const ratios = boxes.map((part) => ({ mark: part.mark, ratio: contrast(rgba(part.mark ? style.mark : style.name), lightest(part)) }));
    expect(Math.min(...ratios.filter((part) => !part.mark).map((part) => part.ratio))).toBeGreaterThanOrEqual(4.5);
    expect(Math.min(...ratios.filter((part) => part.mark).map((part) => part.ratio))).toBeGreaterThanOrEqual(3);
  });

  test('with reduced transparency the dock is solid, with no lens or rim', async () => {
    const page = await openShell({ width: 1440, height: 900 });
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
    await settle(page);
    const style = await dockStyle(page);
    expect(rgba(style.background)[3]).toBe(1);
    expect(style.backdrop).toBe('none');
    expect(style.lens).toBeNull();
    expect(style.rim).toBeNull();
  });
});
