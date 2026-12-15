# Contract: the moving wallpaper

## The host and the starter (in the `os` script)

Each shell renders `<div class="wallpaper" aria-hidden="true"></div>` as the first child of its
root (R9). It is `position: absolute; inset: 0; pointer-events: none`, under every window, the dock
and the menu bar, and over the shell's own background. The still wallpaper's glow gradients are in
the shell's background through one custom property, so the starter can hide them.

`src/wallpaper/start.ts`, about 0.4 KB, runs once the shell is ready (the `os` script's first
effect, after `data-ready`):

```ts
const wants = () =>
  html.dataset.wallpaper === 'moving' && !reducedMotion() && !forcedColors() && 'gpu' in navigator;

// Called on start and whenever an attribute it reads changes (a MutationObserver on <html>, the
// `reducedMotion` media query's change event, and the `storage` event, R3).
function update() { wants() ? load() : stop(); }
```

- `load()` imports `#os`'s `data-wallpaper-bundle` once and calls `start(host, options)`. A failure
  of the import, `init()` or the device marks the wallpaper `unavailable` (data-model.md) and
  stays on the still wallpaper; there is no retry within a visit (FR-040).
- Nothing is loaded when the choice is `still`, when motion is reduced, when forced colors are on or
  when there is no `navigator.gpu`: the import is never made (FR-042).
- The starter also sets `html.dataset.wallpaperAvailable = 'false'` when unavailable, which the
  Settings bundle reads to show the reason (FR-040).

## The bundle (`assets/wallpaper-<hash>.js`)

```ts
export function start(host: HTMLElement, options: { signal: AbortSignal }): Promise<Handle>;
type Handle = { stop(): void; pause(): void; resume(): void; colours(): void };
```

- Creates one `<canvas>` in `host`, at **a quarter of the screen's size** in each dimension, scaled
  to fill by CSS; `surface(gpu, canvas, …)` keeps it current on resize and rotation (FR-037).
- Listens, on `window`, for `pointermove`, `pointerdown`, `pointerup`, `pointercancel` and
  `pointerleave`, all passive; a pointer is "down" only for touch and pen contact, and a mouse
  counts whenever it moves over the page (FR-034). The canvas takes no event.
- `visibilitychange` pauses and resumes; the phone shell's `data-covered` on its root pauses and
  resumes through a `MutationObserver` (FR-041). A paused loop schedules nothing.
- `stop()` aborts the loop, disposes the `gpu`, removes the canvas and listeners, and leaves
  nothing behind (FR-041).

## The renderer (the one file that imports vgpu, `renderer.ts`)

```ts
type Renderer = {
  start(canvas: HTMLCanvasElement): Promise<void>;
  setBalls(a: Vec2, b: Vec2, radius: number): void;   // in the quarter-resolution canvas's units
  setColours(a: Colour, b: Colour): void;
  pause(): void; resume(): void; stop(): void;
  onLost(listener: () => void): void;                  // the device was taken away
};
```

Built on vgpu's `init`, `surface`, `effect` and `frameLoop`; the shader is `wallpaper.wgsl`,
imported through vgpu's Vite loader. The loop calls `physics.step(dt)` and then `setBalls` with the
result, and `setColours` with the current colours (below). Tests replace vgpu's `init` with the
`vgpu/mock` adapter and read the uniforms written each frame.

### The shader

A single fragment shader, with uniforms `a`, `b` (the balls' centres), `radius`, `ca`, `cb` (colours,
premultiplied alpha) and the canvas size. For each ball it writes the colour times a radial falloff
**matching the still wallpaper's CSS gradient**, `radial-gradient(<glow size> at <p>, <glow>,
transparent 62%)`, where `<glow size>` is the token `size.wallpaper-glow`, so that at the start
position the canvas and the gradient are the same picture to within rounding (FR-032). The balls
are added, not blended over each other. The output is premultiplied, so the canvas is transparent
where there is no glow.

### Colours follow the theme change (R5)

While a theme change runs, the loop reads each frame, from the root, the computed values of
`--token-color-wallpaper-glow` and `--token-color-wallpaper-glow-second` (registered, so these are
the interpolated colours) and passes them as `ca` and `cb`; when no change is running it reads
them once on each `transitionend` and on a change of `data-palette`. It starts watching on
`transitionrun` and stops on `transitionend` and `transitioncancel` of those properties.

## The physics (`physics.ts`, pure)

```ts
type World = { width: number; height: number };            // the screen, CSS px
type Input = { pointers: { x: number; y: number; down: boolean }[] };

function create(world: World, seed: number): Body;
function step(body: Body, input: Input, dt: number): void;  // dt clamped to 0.05 s
function balls(body: Body): { a: Vec2; b: Vec2 };            // b is the mirror of a: b = centre * 2 - a
function resize(body: Body, world: World): void;             // rescales p (FR-037)
```

The rules (R11), with the constants **fixed here by T001's tuning** and never above the spec's
ceilings:

| Rule | Value | Spec |
|------|-------|------|
| Speed cap | `0.20` shorter sides per second (ceiling `0.25`) | FR-033 |
| Keep-out radius | `0.12` of the shorter side (at least `0.10`) | FR-035 |
| Wall restitution | `0.6` | FR-036 |
| Water damping | linear, time constant `1.6` s | FR-033 |
| Pointer reach and falloff | `0.35` of the shorter side, smooth to zero (a smoothstep of `1 - d / reach`) | FR-034 |
| Pointer push | up to `0.20` shorter sides per second at touching distance | FR-034 |
| Pointer lag | a low-pass of `0.35` s | FR-034 |
| Ambient drift | smooth noise of three sines with unrelated periods, amplitude `0.035` shorter sides per second (at most `0.05`) | FR-033 |
| Walls | a ball's centre stays `0.06` of the shorter side inside the screen | FR-036 |

These are the prototype's defaults (`design/prototype/src/physics.js`), run for an hour of simulated
play with the top speed at 0.176, the idle speed at 0.028 and the nearest approach to the middle at
0.120 of the shorter side. The owner may tune them by feel in the prototype before T011 signs.

A test drives `step` for an hour of simulated time at random `dt`, with pointers pushing from every
side, and asserts after every step: `a + b = centre * 2` within 1 CSS px, both centres inside the
screen, each at least the keep-out radius from the centre, and the speed under the cap (SC-005).

## Reduced motion, hidden, covered, off

| Situation | What happens |
|-----------|--------------|
| Motion reduced (the system or Always reduce) | `update()` stops it; the canvas goes at once; the still wallpaper shows; the switch is disabled with the reason (FR-039) |
| Tab hidden | `pause()`; `resume()` on visible, continuing from the same state with a clamped first `dt` (FR-041) |
| A phone's full-screen app open | `pause()` through `data-covered`; `resume()` when it closes (FR-041) |
| Switch off | fade the canvas out over `motion.duration.theme`, then `stop()` and show the glows again (FR-042) |
| Forced colors | never loaded, nothing drawn (FR-043) |
| Device lost, `init()` rejected, bundle failed | `unavailable`; the still wallpaper; no error shown (FR-040) |
