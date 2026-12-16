// The moving wallpaper's real bundle with vgpu's mock adapter for its GPU,
// the GPU being the only thing faked (012-settings T122). transition-
// wallpaper.test.ts builds this file as the site builds the bundle and
// serves it in place of `wallpaper-`. Each parameters write the device's
// queue takes is kept in `window.wallpaperWrites` with the root's two glow
// colours computed as it was written, the same frame the bundle read them.
import { init } from 'vgpu/mock';
import type { Gpu } from 'vgpu';
import { start as startBundle } from '../../src/wallpaper/bundle.ts';
import type { StartOptions } from '../../src/wallpaper/bundle.ts';

export type Write = { floats: number[]; glows: [string, string] };

const writes: Write[] = [];
Object.assign(window, { wallpaperWrites: writes });

async function mockInit(): Promise<Gpu> {
  const gpu = await init();
  const queue = gpu.gpu.queue;
  const write = queue.writeBuffer.bind(queue);
  queue.writeBuffer = ((buffer: GPUBuffer, offset: number, data: BufferSource, ...rest: number[]) => {
    const bytes = ArrayBuffer.isView(data) ? data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) : (data as ArrayBuffer);
    const floats = new Float32Array(bytes.slice(0, bytes.byteLength - (bytes.byteLength % 4)));
    // The wallpaper's parameters start with the canvas's size.
    const canvas = document.querySelector('#os .wallpaper canvas') as HTMLCanvasElement | null;
    const at = canvas === null ? -1 : floats.findIndex((value, index) => value === canvas.width && floats[index + 1] === canvas.height);
    if (at !== -1) {
      const style = getComputedStyle(document.documentElement);
      writes.push({ floats: [...floats.slice(at, at + 16)], glows: [style.getPropertyValue('--token-color-wallpaper-glow').trim(), style.getPropertyValue('--token-color-wallpaper-glow-second').trim()] });
    }
    return (write as (...args: unknown[]) => void)(buffer, offset, data, ...rest);
  }) as GPUQueue['writeBuffer'];
  return gpu;
}

export const start = (host: HTMLElement, options: StartOptions) => startBundle(host, { ...options, init: mockInit });
