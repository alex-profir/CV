// The dock's lens map (005-os-shell FR-068 as amended by 012-settings
// FR-083, design/dock-glass/glass.js): a rounded-rectangle bevel at the
// dock's own size, red pushing sideways and green up and down, so what is
// behind is drawn from further inside near the edges and the middle is left
// unbent.
import { describe, expect, test } from 'vitest';
import { lensMap } from '../../../src/os/lens.ts';

const pixel = (map: Uint8ClampedArray, width: number, x: number, y: number) => [...map.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];

describe('005-os-shell-FR-068: the lens map bends toward the dock’s edges and not in its middle', () => {
  test('a 100 × 60 dock with 26 px corners and a 26 px bevel', () => {
    const map = lensMap(100, 60, 26, 26);
    expect(map.length).toBe(100 * 60 * 4);
    // The middle: neutral, no bend.
    expect(pixel(map, 100, 50, 30)).toEqual([128, 128, 128, 255]);
    // Half a pixel inside the left edge: (1 − 0.5 / 26)² of the full push, inward.
    expect(pixel(map, 100, 0, 30)).toEqual([250, 128, 128, 255]);
    // The right edge pushes the other way.
    expect(pixel(map, 100, 99, 30)).toEqual([6, 128, 128, 255]);
    // Half a pixel inside the top edge.
    expect(pixel(map, 100, 50, 0)).toEqual([128, 250, 128, 255]);
  });
});
