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
  stays on the still wallpaper; there is no retry within a visit (SETTINGS-040).
- Nothing is loaded when the choice is `still`, when motion is reduced, when forced colors are on or
  when there is no `navigator.gpu`: the import is never made (SETTINGS-042).
- The starter also sets `html.dataset.wallpaperAvailable = 'false'` when unavailable, which the
  Settings bundle reads to show the reason (SETTINGS-040).

## Held still (amended 2026-12-16; SETTINGS-032, SETTINGS-039, SETTINGS-041, SETTINGS-042, SETTINGS-046)

This section overrides what this contract says elsewhere about removing the canvas on "off" or
reduced motion, and about loading nothing then.

**Why**: the browser dithers the CSS `radial-gradient`; the canvas is 8-bit, a quarter the size and
undithered. Measured on Apple Metal with the balls at one place (headless Chromium, DPR 1 and 2):
32×32 block means differ by at most 0.85 of a level, so no overall brightness change, but up to
60–70% of pixels differ by 1 to 2 levels, smooth dithered gradient against faint contour rings,
clearest between the balls. No shader can reproduce a browser's dither, so one drawing draws both.

- `wants()` no longer asks for the switch or motion: host present, not forced colors, `navigator.gpu`
  and an adapter. `moving` is separate: the switch is on and motion is not reduced.
- Held: after the halt (switch off), at once (motion reduced), or from the start (a visit that begins
  off or reduced), the loop draws the frame at the held place and stops. Physics doesn't step and
  pointers push nothing. The canvas stays and `data-wallpaper-live` stays set.
- While held it draws again only for: a resize (the pair rescaled), a theme change (frames while it
  runs, one for an instant change), and the tab or the covering app going away if a change is due.
- Moving again goes on from the held body: the first moving frame is the held frame.
- The glow variables and the session are still written when the balls stop, for the next first paint
  and the fallback.
- The CSS glows show only before the first frame and where the drawing can't go on (no adapter, a
  failed import, a lost device, forced colors).
- **Geometry**: the canvas is `ceil(width / 4)` × `ceil(height / 4)` pixels, its CSS size that times 4
  (the host clips the overhang), so x, y and the radius all scale by exactly 1/4. Before, the x ratio
  scaled y and the radius, so on a screen that doesn't divide by 4 the glows sat up to 3 px off and
  the last row could stay uncovered.

## The bundle (`assets/wallpaper-<hash>.js`)

```ts
export function start(host: HTMLElement, options: { signal: AbortSignal; from?: Vec2; kept?: Balls }): Promise<Handle>;
// `from`: where ball a starts, as fractions; `kept`: the session's balls (keeping.md), place, velocity and clock
type Handle = { stop(): void; pause(): void; resume(): void; colours(): void;
  settle(): Promise<Vec2>;   // eases to a halt (no drift, no push), resolves with where the balls stopped, as fractions of the screen
  position(): Vec2;          // where ball a is now, as fractions, without waiting
  balls(): Balls;            // place, velocity (shorter sides per second) and clock, for the session (SETTINGS-045)
};
```

- Creates one `<canvas>` in `host`, at **a quarter of the screen's size** in each dimension, scaled
  to fill by CSS; `surface(gpu, canvas, …)` keeps it current on resize and rotation (SETTINGS-037).
- Listens, on `window`, for `pointermove`, `pointerdown`, `pointerup`, `pointercancel` and
  `pointerleave`, all passive; a pointer is "down" only for touch and pen contact, and a mouse
  counts whenever it moves over the page (SETTINGS-034). The canvas takes no event.
- `visibilitychange` pauses and resumes; the phone shell's `data-covered` on its root pauses and
  resumes through a `MutationObserver` (SETTINGS-041). A paused loop schedules nothing.
- `stop()` aborts the loop, disposes the `gpu`, removes the canvas and listeners, and leaves
  nothing behind (SETTINGS-041).

## The renderer (the one file that imports vgpu, `renderer.ts`)

```ts
type Renderer = {
  start(canvas: HTMLCanvasElement): Promise<void>;
  setBalls(a: Vec2, b: Vec2, radius: number): void;   // in the quarter-resolution canvas's units
  setColours(a: Colour, b: Colour): void;
  setLens(dock: number[], lens: number[]): void;     // the dock's lens, under "The dock's lens" below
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
position the canvas and the gradient are the same picture to within rounding (SETTINGS-032). The balls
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
function resize(body: Body, world: World): void;             // rescales p (SETTINGS-037)
```

The rules (R11), with the constants **fixed here by tuning a prototype** and never above the spec's
ceilings:

| Rule | Value | Spec |
|------|-------|------|
| Speed cap | `0.20` shorter sides per second (ceiling `0.25`) | SETTINGS-033 |
| Keep-out radius | `0.12` of the shorter side (at least `0.10`) | SETTINGS-035 |
| Wall restitution | `0.6` | SETTINGS-036 |
| Water damping | linear, time constant `1.6` s | SETTINGS-033 |
| Pointer reach and falloff | `0.35` of the shorter side, smooth to zero (a smoothstep of `1 - d / reach`) | SETTINGS-034 |
| Pointer push | up to `0.20` shorter sides per second at touching distance | SETTINGS-034 |
| Pointer lag | a low-pass of `0.35` s | SETTINGS-034 |
| Ambient drift | smooth noise of three sines with unrelated periods, amplitude `0.035` shorter sides per second (at most `0.05`) | SETTINGS-033 |
| Walls | a ball's centre stays `0.06` of the shorter side inside the screen | SETTINGS-036 |
| The halt (switch off) | the water damping with no drift and no push, its time constant shortened to `0.35` s, until the speed is under `0.002` shorter sides per second or `2` s have passed; at `1.6` s the speed would take 7.4 s to fall that far from the cap (added 2026-12-15) | SETTINGS-042 |

These are the prototype's defaults, run for an hour of simulated
play with the top speed at 0.176, the idle speed at 0.028 and the nearest approach to the middle at
0.120 of the shorter side. The owner tuned them by feel in the prototype before signing the design.

A test drives `step` for an hour of simulated time at random `dt`, with pointers pushing from every
side, and asserts after every step: `a + b = centre * 2` within 1 CSS px, both centres inside the
screen, each at least the keep-out radius from the centre, and the speed under the cap (SETTINGS-031).

## Reduced motion, hidden, covered, off

| Situation | What happens |
|-----------|--------------|
| Motion reduced (the system or Always reduce) | `update()` reads `position()`, writes it to the glow variables below and stops it; the canvas goes at once; the still wallpaper shows with its glows where the balls were; the switch is disabled with the reason (SETTINGS-039) |
| Tab hidden | `pause()`; `resume()` on visible, continuing from the same state with a clamped first `dt` (SETTINGS-041) |
| A phone's full-screen app open | `pause()` through `data-covered`; `resume()` when it closes (SETTINGS-041) |
| Switch off | `settle()` (water damping with no drift and no push, until the speed is under `0.002` shorter sides per second or `2` s have passed, whichever is first), write the result to the glow variables below and to the session, and in the same frame show the glows there and remove the canvas: `stop()` (SETTINGS-042, SETTINGS-046) |
| Switch on, or the reduction lifted | pass the place last written to the glow variables as `from` (the session's place before the first stop, SETTINGS-045); the first frame equals the still wallpaper, and the canvas replaces the glows in one frame once it is drawn, so there is no jump and no fade (SETTINGS-032, SETTINGS-046) |
| Forced colors | never loaded, nothing drawn (SETTINGS-043) |
| Device lost, `init()` rejected, bundle failed | `unavailable`; the still wallpaper; no error shown (SETTINGS-040) |

## Where the balls stop (SETTINGS-032, SETTINGS-039, SETTINGS-042; added 2026-12-15)

The still wallpaper's glow positions are two custom properties on the root, `--wallpaper-glow-x` and
`--wallpaper-glow-y`, defaulting to `18%` and `12%`; the second glow sits at their mirror,
`calc(100% - var(--wallpaper-glow-x))` and `calc(100% - var(--wallpaper-glow-y))` (the defaults give
`82% 88%`). `desktop.css` and `mobile.css` read them. The starter writes them from `settle()` or
`position()` when the movement stops and passes the same place as `from` when it starts, so a stop and a
start are the same picture. They are kept in the session (keeping.md, SETTINGS-045; amended 2026-12-15, it
said "They are not stored: a reload starts from the defaults"). The physics gains
`create(world, from)` and `settle(body, c)`; `settle` runs `calm` (`step` with no drift, no pointers and the halt's time constant) until
the speed is under `0.002` shorter sides per second or `2` s of simulated time have passed.

## Carrying on and no fade (SETTINGS-045, SETTINGS-046; added 2026-12-15)

- **The kept place**: the inline script sets `--wallpaper-glow-x` and `-y` from the session's balls
  before the first paint, so the still glows are already at the kept place. The starter passes the
  session's balls as `kept` on its first start: `create(world, from, clock, velocity)` puts ball a at
  the place with the kept velocity (shorter sides per second, scaled to this screen) and the drift's
  clock, then applies the walls and the zone, and the balls go on from there. The kept place applies
  to the still wallpaper and under reduced motion too, through the same two properties.
- **Kept when**: on `pagehide`, on `visibilitychange` to hidden (the bundle's `balls()`, or the
  place where they stopped with no velocity when the canvas isn't running), and when the balls stop
  (SETTINGS-078).
- **No fade**: the host has no opacity transition and the glows no delayed removal. The canvas
  draws its first frame unseen; `data-wallpaper-live` then shows it and hides the glows in one style
  change, and removing it shows the glows and hides the canvas in one style change, the canvas
  removed with it (SETTINGS-046). The halt stays: it is movement (SETTINGS-042).

## The dock's lens (SETTINGS-083, SHELL-068 as amended; added 2026-12-16)

The dock's liquid glass (`design/settings/dock-glass/`) bends what is behind it toward its edges. Who bends:

- **The browser**, where it bends content with an SVG filter as a backdrop filter: Chromium's
  engine. Firefox and Safari take `backdrop-filter: url(#…)` and draw nothing, and `CSS.supports`
  says yes in all three, so `bendsContent()` (`src/os/lens.ts`) asks for the Chromium brand in
  `navigator.userAgentData`. There the dock adds `.dock-lens` (anchored to the dock, with
  `backdrop-filter: url(#dock-lens)`), whose filter displaces red, green and blue by a map drawn at
  the dock's own size (`lensMap()`, a rounded-rectangle bevel), red `1 + fringe` and blue
  `1 − fringe` times the push, and screens them together. The map is drawn again only when the
  dock's size changes (a ResizeObserver). It bends windows too.
- **The wallpaper's drawing**, where the browser can't and the wallpaper is drawn: the same shader
  draws the glows bent inside the dock's box, by the same bevel, as one drawing, moving or held. It
  is drawn under the windows, so it is never painted over one, and the bundle draws nothing bent
  while a window's box meets the dock's, under reduced transparency or Solid, and in a shell with no
  dock. Forced colors stop the drawing altogether, as before. Only the glows are bent: the dots and
  the base gradient are the shell's own CSS background and stay put, and the dock's blur hides them.
- **Nobody** elsewhere: the dock's blur, dimming and lifted colour stay, which are in the dock's own
  `backdrop-filter` without `url()`, so no browser drops them with it.

The renderer gains `setLens(dock, lens)`: `dock` is the box (x, y, width, height) and `lens` the
corner radius, the bevel's depth, the push and the fringe, all but the fringe in canvas pixels
(CSS px ÷ 4), read from `radius.dock`, `size.dock-bevel`, `size.dock-lens` and `scale.dock-fringe`.
A push of 0 draws exactly the unbent glows. The parameters follow the colours in the uniform:
`dock` at floats 16–19, `lens` at 20–23. Held, the drawing is woken by the dock's size changing
(the text size), a window being moved, opened, closed, minimized or maximized, and the transparency
changing; moving, every frame reads them.
