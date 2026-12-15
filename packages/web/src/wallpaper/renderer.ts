/// <reference types="vgpu/client" />
// The moving wallpaper's drawing (012-settings contracts/wallpaper.md The
// renderer, research R10): the one file that imports vgpu. One full-screen
// effect, the shader of wallpaper.wgsl, drawn every frame into a canvas at a
// quarter of the screen's size. Whatever goes wrong, the GPU missing, `init`
// refused, the device lost, ends as `unavailable`, never as an error thrown
// at the page (FR-040).
import { effect, frameLoop, init as browserInit, surface } from 'vgpu';
import type { FrameLoopHandle, Gpu } from 'vgpu';
import shader from './wallpaper.wgsl';

export type Colour = readonly [number, number, number, number];

export type Renderer = {
  // The canvas's size in its own pixels.
  size(): readonly [number, number];
  // The balls' centres and the glow's radius, in the canvas's pixels.
  setBalls(a: readonly [number, number], b: readonly [number, number], radius: number): void;
  setColours(a: Colour, b: Colour): void;
  pause(): void;
  resume(): void;
  stop(): void;
  // The device was taken away; the wallpaper is unavailable from then on.
  onLost(listener: () => void): void;
};

export type RendererOptions = {
  // vgpu's `init`, or its mock's in a test.
  init?: () => Promise<Gpu>;
  // Called before each frame is drawn with the seconds since the last one,
  // 0 for the first after a start or a resume, so nothing jumps (FR-041).
  tick(seconds: number): void;
};

// Starts drawing into `canvas`, or gives null when the wallpaper can't be drawn.
export async function startRenderer(canvas: HTMLCanvasElement, options: RendererOptions): Promise<Renderer | null> {
  let gpu: Gpu;
  try {
    gpu = await (options.init ?? browserInit)();
  } catch {
    return null;
  }
  const target = surface(gpu, canvas, { dpr: [1, 1], alphaMode: 'premultiplied' });
  const params = { size: [...target.size] as [number, number], a: [0, 0] as [number, number], b: [0, 0] as [number, number], radius: 1, pad: 0, ca: [0, 0, 0, 0] as Colour, cb: [0, 0, 0, 0] as Colour };
  const glow = effect(gpu, shader, { set: { params } });
  const lost = new Set<() => void>();
  let loop: FrameLoopHandle | null = null;
  let last: number | null = null;
  let stopped = false;
  // The device's own `lost`, which the browser settles when it takes the
  // device away, or vgpu's where the device has none.
  void (gpu.gpu.lost ?? gpu.lost).then(() => {
    if (stopped) return;
    loop?.stop();
    loop = null;
    for (const listener of [...lost]) listener();
  });
  const run = () => {
    last = null;
    loop = frameLoop(gpu, (frame) => {
      const now = performance.now();
      options.tick(last === null ? 0 : (now - last) / 1000);
      last = now;
      params.size = [...target.size] as [number, number];
      glow.set({ params });
      frame.pass(target, glow);
    });
  };
  run();
  return {
    size: () => target.size as readonly [number, number],
    setBalls(a, b, radius) {
      params.a = [a[0], a[1]];
      params.b = [b[0], b[1]];
      params.radius = radius;
    },
    setColours(a, b) {
      params.ca = a;
      params.cb = b;
    },
    pause() {
      loop?.stop();
      loop = null;
    },
    resume() {
      if (loop === null && !stopped) run();
    },
    stop() {
      stopped = true;
      loop?.stop();
      loop = null;
      glow.dispose();
      target.dispose();
      gpu.dispose();
    },
    onLost(listener) {
      lost.add(listener);
    },
  };
}
