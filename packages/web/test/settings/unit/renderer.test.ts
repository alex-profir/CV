// The moving wallpaper's drawing loop (012-settings contracts/wallpaper.md The
// renderer) on vgpu's mock adapter, the GPU being the only thing faked: each
// frame writes the mirrored balls the physics gives; a paused loop writes
// nothing and goes on without a jump; stop releases the GPU; a refused init
// or a lost device ends as unavailable, never as an error.
import { afterEach, describe, expect, test } from 'vitest';
import { init } from 'vgpu/mock';
import type { Gpu } from 'vgpu';
import { balls, create, step } from '../../../src/wallpaper/physics.ts';
import { startRenderer } from '../../../src/wallpaper/renderer.ts';

const SIZE = [160, 100] as const;

// The page's animation frames, run by the test.
let frames: FrameRequestCallback[] = [];
const runFrames = (count: number) => {
  for (let at = 0; at < count; at += 1) for (const callback of frames.splice(0)) callback(performance.now());
};
Object.assign(globalThis, { requestAnimationFrame: (callback: FrameRequestCallback) => frames.push(callback), cancelAnimationFrame: () => undefined });
afterEach(() => void (frames = []));

type Started = { gpu: Gpu; writes: Float32Array[]; canvas: HTMLCanvasElement };

// A canvas whose WebGPU context is the mock device's, and every uniform write
// the device's queue takes, as floats.
async function mockGpu(): Promise<Started & { init: () => Promise<Gpu> }> {
  const started = { writes: [] as Float32Array[] } as Started;
  const canvas = {
    width: SIZE[0],
    height: SIZE[1],
    clientWidth: SIZE[0],
    clientHeight: SIZE[1],
    getContext: (kind: string) =>
      kind !== 'webgpu'
        ? null
        : { configure: () => undefined, unconfigure: () => undefined, getCurrentTexture: () => started.gpu.gpu.createTexture({ size: [...SIZE], format: 'bgra8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT }) },
  } as unknown as HTMLCanvasElement;
  started.canvas = canvas;
  return {
    ...started,
    get gpu() {
      return started.gpu;
    },
    writes: started.writes,
    init: async () => {
      started.gpu = await init();
      const queue = started.gpu.gpu.queue;
      const write = queue.writeBuffer.bind(queue);
      queue.writeBuffer = ((buffer: GPUBuffer, offset: number, data: BufferSource, dataOffset = 0, size?: number) => {
        const whole = ArrayBuffer.isView(data) ? data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) : (data as ArrayBuffer);
        const floats = new Float32Array(whole.slice(dataOffset, size === undefined ? undefined : dataOffset + size));
        // The wallpaper's parameters start with the canvas's size.
        const at = floats.findIndex((value, index) => value === SIZE[0] && floats[index + 1] === SIZE[1]);
        if (at !== -1) started.writes.push(floats.slice(at, at + 16));
        return write(buffer, offset, data, dataOffset, size);
      }) as GPUQueue['writeBuffer'];
      return started.gpu;
    },
  };
}

Object.assign(globalThis, { GPUTextureUsage: globalThis.GPUTextureUsage ?? { RENDER_ATTACHMENT: 16 } });

describe('012-settings-FR-031 012-settings-FR-041: each frame draws the mirrored pair; a paused loop draws nothing and resumes without a jump', () => {
  test('three frames write three sets of uniforms whose balls mirror each other about the canvas’s centre', async () => {
    const mock = await mockGpu();
    const body = create({ width: 1440, height: 900 });
    const renderer = (await startRenderer(mock.canvas, {
      init: mock.init,
      tick: (seconds) => {
        step(body, { pointers: [{ id: 1, x: 300, y: 200 }] }, seconds + 0.016);
        const { a, b } = balls(body);
        const k = SIZE[0] / 1440;
        renderer.setBalls([a.x * k, a.y * k], [b.x * k, b.y * k], 900 * k);
        return true;
      },
    }))!;
    runFrames(3);
    expect(mock.writes.length).toBe(3);
    for (const floats of mock.writes) {
      const [width, height, ax, ay, bx, by] = floats;
      expect([width, height]).toEqual([...SIZE]);
      expect(ax! + bx!).toBeCloseTo(SIZE[0], 3);
      expect(ay! + by!).toBeCloseTo(SIZE[1], 3);
    }
    expect(mock.writes[0]![2]).not.toBe(mock.writes[2]![2]);
  });

  test('paused, frames pass with no tick and no write; resumed, the first tick is 0 seconds', async () => {
    const mock = await mockGpu();
    const ticks: number[] = [];
    const renderer = (await startRenderer(mock.canvas, { init: mock.init, tick: (seconds) => ticks.push(seconds) > 0 }))!;
    runFrames(2);
    renderer.pause();
    const written = mock.writes.length;
    runFrames(5);
    expect([ticks.length, mock.writes.length]).toEqual([2, written]);
    renderer.resume();
    runFrames(1);
    expect(ticks).toHaveLength(3);
    expect(ticks[2]).toBe(0);
  });

  test('a tick that says it is the last draws that frame and no more until woken; woken while paused it draws once resumed, from 0 seconds', async () => {
    const mock = await mockGpu();
    const ticks: number[] = [];
    const renderer = (await startRenderer(mock.canvas, { init: mock.init, tick: (seconds) => ticks.push(seconds) < 2 }))!;
    runFrames(5);
    expect([ticks.length, mock.writes.length]).toEqual([2, 2]);
    renderer.wake();
    runFrames(3);
    expect([ticks.length, mock.writes.length, ticks[2]]).toEqual([3, 3, 0]);
    renderer.pause();
    renderer.wake();
    runFrames(3);
    expect(ticks).toHaveLength(3);
    renderer.resume();
    runFrames(3);
    expect([ticks.length, ticks[3]]).toEqual([4, 0]);
  });

  test('stop releases the GPU, and the frames after it tick and write nothing', async () => {
    const mock = await mockGpu();
    let ticks = 0;
    const renderer = (await startRenderer(mock.canvas, { init: mock.init, tick: () => (ticks += 1) > 0 }))!;
    runFrames(1);
    renderer.stop();
    expect(mock.gpu.disposed).toBe(true);
    const [before, written] = [ticks, mock.writes.length];
    runFrames(3);
    expect([ticks, mock.writes.length]).toEqual([before, written]);
  });
});

describe('012-settings-FR-040: a browser that can’t draw it, or loses the device, ends as unavailable with no error', () => {
  test('an init that rejects gives no renderer, and no error', async () => {
    const mock = await mockGpu();
    expect(await startRenderer(mock.canvas, { init: () => Promise.reject(new Error('no adapter')), tick: () => true })).toBe(null);
  });

  test('a lost device calls onLost once and stops the loop', async () => {
    const mock = await mockGpu();
    const ticks: number[] = [];
    // The mock adapter never loses its device, so its loss is the test's.
    let lose: (info: GPUDeviceLostInfo) => void = () => undefined;
    const lostInfo = new Promise<GPUDeviceLostInfo>((resolve) => (lose = resolve));
    const losing = async () => {
      const gpu = await mock.init();
      Object.defineProperty(gpu.gpu, 'lost', { value: lostInfo });
      return gpu;
    };
    const renderer = (await startRenderer(mock.canvas, { init: losing, tick: (seconds) => ticks.push(seconds) > 0 }))!;
    let lost = 0;
    renderer.onLost(() => (lost += 1));
    runFrames(1);
    lose({ reason: 'unknown', message: 'gone' } as GPUDeviceLostInfo);
    await lostInfo;
    await Promise.resolve();
    const before = ticks.length;
    runFrames(3);
    expect([lost, ticks.length]).toEqual([1, before]);
  });
});
