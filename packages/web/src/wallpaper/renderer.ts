/// <reference types="vgpu/client" />
// The moving wallpaper's drawing (settings contracts/wallpaper.md The
// renderer, settings research R10): the one file that imports vgpu. One full-screen
// effect, the shader of wallpaper.wgsl, drawn each frame into a canvas at a
// quarter of the screen's size while there is something to draw: held still,
// it draws one frame and schedules nothing until woken (settings contracts/wallpaper.md
// Held still, SETTINGS-041). Whatever goes wrong, the GPU missing, `init`
// refused, the device lost, ends as `unavailable`, never as an error thrown
// at the page (SETTINGS-040).
import { effect, frameLoop, init as browserInit, surface } from 'vgpu';
import type { FrameLoopHandle, Gpu } from 'vgpu';
import shader from './wallpaper.wgsl';

export type Colour = readonly [number, number, number, number];

export type Renderer = {
  // The balls' centres and the glow's radius, in the canvas's pixels.
  setBalls(a: readonly [number, number], b: readonly [number, number], radius: number): void;
  setColours(a: Colour, b: Colour): void;
  // The dock's box and its lens (corner radius, bevel, push, fringe), in the
  // canvas's pixels; a push of 0 bends nothing (SETTINGS-083).
  setLens(dock: readonly number[], lens: readonly number[]): void;
  // Hidden or covered: nothing is drawn until resumed.
  pause(): void;
  resume(): void;
  // Draws again after a frame whose tick said there was nothing more to draw,
  // now, or once resumed if paused.
  wake(): void;
  stop(): void;
  // The device was taken away; the wallpaper is unavailable from then on.
  onLost(listener: () => void): void;
};

export type RendererOptions = {
  // vgpu's `init`, or its mock's in a test.
  init?: () => Promise<Gpu>;
  // Called before each frame is drawn with the seconds since the last one,
  // 0 for the first after a start, a resume or a wake, so nothing jumps
  // (SETTINGS-041). False: this frame is the last until `wake()`.
  tick(seconds: number): boolean;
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
  const params = { size: [...target.size] as [number, number], a: [0, 0] as [number, number], b: [0, 0] as [number, number], radius: 1, pad: 0, ca: [0, 0, 0, 0] as Colour, cb: [0, 0, 0, 0] as Colour, dock: [0, 0, 0, 0] as readonly number[], lens: [0, 0, 0, 0] as readonly number[] };
  const glow = effect(gpu, shader, { set: { params } });
  const lost = new Set<() => void>();
  let loop: FrameLoopHandle | null = null;
  let last: number | null = null;
  let stopped = false;
  let paused = false;
  // Nothing more to draw until woken.
  let idle = false;
  // The device's own `lost`, which the browser settles when it takes the
  // device away, or vgpu's where the device has none.
  void (gpu.gpu.lost ?? gpu.lost).then(() => {
    if (stopped) return;
    loop?.stop();
    loop = null;
    for (const listener of [...lost]) listener();
  });
  const run = () => {
    if (loop !== null || stopped || paused || idle) return;
    last = null;
    loop = frameLoop(gpu, (frame) => {
      const now = performance.now();
      const more = options.tick(last === null ? 0 : (now - last) / 1000);
      last = now;
      params.size = [...target.size] as [number, number];
      glow.set({ params });
      frame.pass(target, glow);
      if (more) return;
      idle = true;
      loop?.stop();
      loop = null;
    });
  };
  run();
  return {
    setBalls(a, b, radius) {
      params.a = [a[0], a[1]];
      params.b = [b[0], b[1]];
      params.radius = radius;
    },
    setColours(a, b) {
      params.ca = a;
      params.cb = b;
    },
    setLens(dock, lens) {
      params.dock = dock;
      params.lens = lens;
    },
    pause() {
      paused = true;
      loop?.stop();
      loop = null;
    },
    resume() {
      paused = false;
      run();
    },
    wake() {
      idle = false;
      run();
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
