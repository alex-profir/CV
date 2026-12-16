// The dock's lens (005-os-shell FR-068 as amended by 012-settings FR-083,
// design/dock-glass/): where it bends and the map it bends by.

// Whether the browser bends what is behind an element with an SVG filter as a
// backdrop filter. Chromium's engine does; Firefox and Safari take the value
// and draw nothing with it, and `CSS.supports` says yes in all three, so the
// engine's brand is the test. Where it can't, the wallpaper's own drawing
// bends the wallpaper under the dock (012-settings FR-083).
export const bendsContent = (): boolean => (navigator as { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands.some((entry) => entry.brand === 'Chromium') === true;

// The displacement map at the dock's own size, as RGBA: a rounded-rectangle
// bevel `bevel` px deep along the edges, red pushing sideways and green up
// and down, so what is behind is drawn from further inside the nearer the
// edge, as a thick lens does; 128 is no push, so the middle is unbent.
export function lensMap(width: number, height: number, radius: number, bevel: number): Uint8ClampedArray<ArrayBuffer> {
  const map = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const px = x + 0.5 - width / 2;
      const py = y + 0.5 - height / 2;
      const qx = Math.abs(px) - (width / 2 - radius);
      const qy = Math.abs(py) - (height / 2 - radius);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const length = Math.hypot(ox, oy);
      // How far inside the rounded rectangle, and the way out of it.
      const depth = radius - length - Math.min(Math.max(qx, qy), 0);
      let nx = 0;
      let ny = 0;
      if (length > 0) {
        nx = (ox / length) * Math.sign(px);
        ny = (oy / length) * Math.sign(py);
      } else if (qx > qy) nx = Math.sign(px);
      else ny = Math.sign(py);
      const bend = Math.max(0, 1 - Math.max(depth, 0) / bevel) ** 2;
      const at = (y * width + x) * 4;
      map[at] = 128 - nx * bend * 127;
      map[at + 1] = 128 - ny * bend * 127;
      map[at + 2] = 128;
      map[at + 3] = 255;
    }
  return map;
}
