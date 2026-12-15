# Prototype: the moving wallpaper and the theme change (throwaway)

**This is a spike, not the product** (012-settings T001, T009). It lives outside the workspace, has
its own `package.json` (only `vgpu` 0.6.0) and Vite config, and is not kept: a new request to keep
it comes back through the owner. It exists so the spec's Design section can be met: the motion and
the theme change are judged by watching them run.

## Run it

```bash
cd specs/012-settings/design/prototype
npm install
../../../../node_modules/.bin/vite          # then open the address it prints
```

Use a browser with WebGPU (Chrome, Edge, Safari 26 or the Claude app's built-in browser). In one
without, the page shows the still wallpaper and the switch says why, as Settings will.

## What to look for

1. **The lights drift on their own** (FR-033). Two soft lights, always opposite each other about the
   middle of the screen. Left alone they wander slowly and never closer than about an eighth of the
   screen's short side to the middle (FR-035), where the windows are.
2. **Your pointer pushes them** (FR-034). Move the mouse toward a light: it eases away, with a little
   lag, and the other light moves the opposite way. Let go and it drifts back to the ambient path.
   Push one into a screen edge: it bounces off softly (FR-036) and both always stay on screen.
3. **The theme change** (FR-015, FR-020, FR-021): choose Ocean, Ember, Forest or Violet. Wallpaper
   and the accent (the selected button's tint, the switch, the focus ring) change together over 600 ms,
   the light's colours blending through the middle. Both the drifting light and the CSS glows
   behind use the same registered properties.
4. **Reduced motion** (FR-039, FR-050): tick "Always reduce motion" (or turn it on in your system).
   The change is instant, the lights return to their start places, and the switch is dimmed and
   says "Turned off because motion is reduced."
5. **The switch off** (FR-042): turn Moving wallpaper off. The canvas fades out over 600 ms and the
   still wallpaper shows, with its glows at 18% 12% and 82% 88%.
6. **No graphics** (FR-040): tick "Pretend this browser can't draw the moving wallpaper". Same as
   above with its own reason.
7. **Same picture**: hold the dashed button. It shows the still wallpaper's own CSS glows in place
   of the canvas: at the start positions the two should be the same picture.
8. **Feel**: open "Tune the physics" and move the sliders. They are clamped to the spec's ceilings
   by their ranges (speed up to 0.25, drift up to 0.05, keep-out from 0.10). Tell me the values you
   like and they go into `contracts/wallpaper.md`.

## Measurements (T001), 2026-12-15, Chrome in the Claude app, 1024 × 768, one GPU

| What | Result |
|------|--------|
| Bundle, gzipped (vgpu 0.6.0, this prototype's ~5 KB of code included) | **53.4 KB**, against the plan's original ceiling of 40 KB, raised to 60 KB by the owner |
| What is in it | vgpu's own renderer and error catalogue, `@vgpu/core` and `@vgpu/wgsl`. None of vgpu's Node adapter, MCP server, `zod`, `pngjs` or `pixelmatch` (their strings are absent); `three` is not installed |
| First frame matches the CSS glows | Yes at the start positions (18% 12%, 82% 88%), compared by eye at 1× with the CSS glows held in place of the canvas |
| First frame | 12 ms after the module ran (`init()` 8 ms) |
| Cost per frame, JavaScript side | 0.3 ms (physics, uniforms, pass); the GPU's work isn't measured by the page |
| Frame rate | 41 to 46 fps in the browser pane (throttled while the pane is in the background) |
| Theme change | The shader's colour followed the computed value of the registered properties every frame, ending exactly on the new colour at 600 ms |
| One hour of simulated play, random steps up to 0.1 s, 0 to 3 pointers jumping about | The balls' offsets summed to 0 px at every step; both stayed on screen (0 steps off); the nearest to the middle was 0.120 of the short side; the top speed was 0.176 (ceiling 0.25); alone, 0.028 (ceiling 0.05) |

## Files

| File | Role |
|------|------|
| `index.html`, `src/prototype.css` | The page: a light window, the controls and a readout; the tokens it uses are copies |
| `src/main.js` | The loop, the pointers, the theme change, the switch's states; the only file importing vgpu |
| `src/physics.js` | The pure physics, with the constants of `contracts/wallpaper.md` |
| `src/wallpaper.wgsl` | The shader: two glows drawn as the CSS gradients are |
