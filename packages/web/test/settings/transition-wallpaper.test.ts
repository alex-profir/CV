// The moving wallpaper during a theme change (012-settings US1, FR-020, the
// wallpaper's part) on the real build, with the real wallpaper bundle drawn
// on vgpu's mock adapter: headless Chromium has no WebGPU adapter, so the
// page has a stand-in one and a stand-in WebGPU canvas context, and the
// bundle served for `wallpaper-` is test/helpers/wallpaper-mock.ts, built as
// the site builds the bundle, the GPU being the only thing faked. Each frame
// of the change the balls' colours written are the root's computed glow
// colours of that frame, and they end exactly on the new preset's.
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import type { Page } from 'playwright';
import { buildWallpaper } from '../../scripts/build-site.ts';
import { openShell } from '../helpers/shell.ts';
import type { ShellOptions } from '../helpers/shell.ts';
import { ableToDraw, DESKTOP, openSettings, presetRgba, presetRadio, themeSettled } from '../helpers/settings.ts';
import type { Rgba } from '../helpers/settings.ts';
import type { Write } from '../helpers/wallpaper-mock.ts';

vi.setConfig({ testTimeout: 180_000 });

const ENTRY = fileURLToPath(new URL('../helpers/wallpaper-mock.ts', import.meta.url));
let bundle = '';
beforeAll(async () => void ({ code: bundle } = await buildWallpaper(ENTRY)), 180_000);

// A canvas's WebGPU context that draws into a texture of the configured
// device, vgpu's mock one here.
const CONTEXT = () => {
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

// A page that can draw, with the mock-wired bundle for `wallpaper-` and no
// service worker to answer for it.
function mocked<T extends Partial<ShellOptions>>(options: T): T & { serviceWorkers: 'block'; beforeGoto: NonNullable<ShellOptions['beforeGoto']> } {
  const able = ableToDraw({ ...options, serviceWorkers: 'block' as const });
  return {
    ...able,
    beforeGoto: async (page) => {
      await able.beforeGoto(page);
      await page.addInitScript(CONTEXT);
      await page.route(/\/assets\/wallpaper-[\w-]+\.js$/, (route) => route.fulfill({ contentType: 'text/javascript', body: bundle }));
    },
  };
}

const writes = (page: Page) => page.evaluate(() => (window as unknown as { wallpaperWrites: Write[] }).wallpaperWrites.slice());

// A computed colour, `rgb()` or `rgba()`, as channels from 0 to 1.
function channels(text: string): number[] {
  const n = /^rgba?\(([^)]*)\)$/.exec(text)![1]!.split(/[,/\s]+/).filter(Boolean).map(Number);
  return [n[0]! / 255, n[1]! / 255, n[2]! / 255, n[3] ?? 1];
}

// The parameters' two colours, `ca` and `cb`, as a preset's tokens read them.
const written = (floats: number[]): [Rgba, Rgba] =>
  [floats.slice(8, 12), floats.slice(12, 16)].map(([r, g, b, a]) => [Math.round(r! * 255), Math.round(g! * 255), Math.round(b! * 255), Math.round(a! * 100) / 100]) as [Rgba, Rgba];

const ocean = (): [Rgba, Rgba] => [presetRgba('ocean', 'color.wallpaper-glow'), presetRgba('ocean', 'color.wallpaper-glow-second')];
const graphite = (): [Rgba, Rgba] => [presetRgba('graphite', 'color.wallpaper-glow'), presetRgba('graphite', 'color.wallpaper-glow-second')];

describe('012-settings-FR-020: during a theme change the moving wallpaper takes the root’s glow colours each frame and ends on the new preset’s', () => {
  test('Ocean from Graphite: every frame’s written colours are the root’s computed ones of that frame, several between the presets, the last exactly Ocean’s', async () => {
    const page = await openShell(mocked(DESKTOP));
    await page.locator('#os .wallpaper[data-wallpaper-live]').waitFor({ state: 'attached' });
    await openSettings(page);
    expect(written((await writes(page)).at(-1)!.floats)).toEqual(graphite());

    const from = (await writes(page)).length;
    await presetRadio(page, 'ocean').click();
    await themeSettled(page);
    await expect.poll(async () => written((await writes(page)).at(-1)!.floats)).toEqual(ocean());

    const change = (await writes(page)).slice(from);
    for (const { floats, glows } of change) {
      const [a, b] = glows.map(channels);
      for (const [got, want] of [
        [floats.slice(8, 12), a!],
        [floats.slice(12, 16), b!],
      ] as const)
        got.forEach((value, index) => expect(value).toBeCloseTo(want[index]!, 5));
    }
    const between = new Set(change.map(({ floats }) => JSON.stringify(written(floats))).filter((text) => text !== JSON.stringify(graphite()) && text !== JSON.stringify(ocean())));
    expect(between.size).toBeGreaterThan(5);
  });
});
