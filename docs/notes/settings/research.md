# Research: Settings

The decisions behind Settings. Each is **Decision**, **Why** and **Instead**. R-numbers are
cited by the contracts and the code.

## R1. Where the code lives, and what the `os` script holds

**Decision**: Settings follows Files' pattern (files research R1). The `os` script gets only what must be
there before anything is opened: Settings' declaration, icon and name, the menu bar's "Settings…"
item, the first child of each shell that hosts the wallpaper (`<div class="wallpaper"
aria-hidden="true">`), and a starter of about 0.4 KB that decides whether to load the wallpaper.
Everything else is two bundles that load on need, each one file with no static import and a
hashed name under `assets/`:

- `settings-<hash>.js` and its style sheet: the Settings window, loaded when it first opens
  (SETTINGS-001). It mounts with the `os` script's React, as Files' bundle does.
- `wallpaper-<hash>.js`: the physics, the shader and vgpu, loaded after the shell is ready when
  the moving wallpaper is on and the browser has WebGPU (SETTINGS-042).

**Why**: the `os` script has 148 bytes of headroom (`OS_BUDGET` 156,700, measured 156,552 at
`da2783a`), and SETTINGS-001 and SETTINGS-042 forbid loading either earlier. The page's own attributes are the
interface between the pieces (R3), so the `os` script needs no settings store of its own.

**Estimate**: the declaration, icon, text, menu item, host element and starter are about 1.5 KB
gzipped. **The owner was asked to raise `OS_BUDGET` by up to 2,048 bytes**, as
Files asked twice.

**Instead**: Settings in the `os` script itself (would cost about 8 KB and break the budget);
loading vgpu with the shell (breaks SETTINGS-042).

## R2. The presets: one theme group, five themes, a small set each

**Decision**: a new theme group `palette` in the token export, with themes `graphite`, `ocean`,
`ember`, `forest` and `violet` (Graphite active), beside the existing group `mode` (the one theme
`light`, which holds the site's palette today). Each theme enables the existing `base` set and
`light` set and then its own small set, `palette-<name>`, which holds only the tokens a preset
swaps, so a later set overrides the earlier one (the token check's set order rule). `palette-graphite` holds
today's values exactly, so the active output is byte-identical to today's and nothing shifts.

The swapped tokens are the shell-side ones only; `/cv` keeps its own (SETTINGS-018). From the token
export today these are: `color.wallpaper-glow`, `color.wallpaper-glow-second`,
`color.shell-accent`, `color.focus-shell`, `color.terminal-selection`,
`color.terminal-selection-text`, `color.code.selection`, `color.playground.primary` and
`color.playground.primary-text`. **Not** swapped, because the CV page uses them: `color.focus`,
`color.selection`, `color.selection-text`, `color.text.accent`, `color.link-underline`. Every
use was audited before the sets were written, and the list is in
[contracts/palettes.md](contracts/palettes.md); `color.pocket-key-accent` is decided there.

**Why**: the token structure already supports a second group (TOKENS-004, TOKENS-023), compares every
combination and keeps the same names and types across them. A preset that misses a token fails
`npm run token-check`.

**Where the values are made**: in Penpot, exported as the tokens README describes; where Penpot
can't be reached the export is written by hand in its own form, as
[the rules](../../rules.md#one-source-of-truth) allow. Either way a single edit at the source.

**Instead**: presets as plain data in the web package (a second source of colour, against IV);
five whole themes that repeat every token (five copies to keep in step).

## R3. Applying a preset before the first paint, and what the page's attributes are

**Decision**: the root page's inline `<head>` script, which today sets `data-shell`
(`ShellPage.tsx`), also reads the one storage key `cv-settings`, checks it with the same rules as
the bundle, and sets five attributes on `<html>` before anything paints:
`data-palette` (`graphite` to `violet`), `data-wallpaper` (`moving` or `still`), `data-motion`
(`system` or `reduce`), `data-transparency` (`system` or `solid`) and `data-text` (`default`,
`larger` or `largest`). Nothing else runs before first paint (SETTINGS-016, SETTINGS-053). The script is built
from one small module, `src/settings/boot.ts`, bundled to a string at build, so the rules exist in
one place and the inline script stays under 0.5 KB (the page already holds one inline script).

The CSS, the wallpaper starter, the Settings bundle and the other tabs all read these attributes
and nothing else; the Settings bundle is the only writer after boot (R7).

**Why**: attributes on the root are the cheapest thing a style sheet can key on before a script
loads, and they keep the `os` script out of the settings logic (R1). A storage read in a script
that runs before paint is the only way to meet SETTINGS-016 without a flash.

**Instead**: applying in the `os` script (runs after first paint: a flash of Graphite); server
rendering the choice (the site is static and has no cookie, SETTINGS-065).

## R4. The preset CSS is derived from the token output, in the web build

**Decision**: a web build step, `packages/web/scripts/palette-css.ts`, reads `tokens.generated.ts`
(which already holds every combination's values, TOKENS-054) and writes, into the site's
stylesheet, for each non-active preset a rule `:root[data-palette="ocean"] { … }` holding only the
tokens that differ from the active preset's, plus one `@property` registration for each swapped
colour (`syntax: '<color>'`, `inherits: true`, `initial-value` Graphite's) and the text-size rules
of R6. The token generator and the token check, and so the token check, don't change. A fast test fails when
the derived CSS and the token output disagree.

**Why**: the token check's CSS output holds only the active combination by contract. Extending it would amend
the token check for something only the web package needs; deriving from the TS output the contract already
promises costs one script and touches no spec.

**Instead**: extending `token-output` to emit every theme (amends the token check and its check); hand-written
CSS for the presets (against IV).

## R5. The smooth theme change: registered colours, transitions, and one shared clock

**Decision**: the swapped colours are registered with `@property` (R4), and the root declares

```css
:root { transition: --token-color-shell-accent var(--token-motion-duration-theme) var(--token-motion-easing-standard), … }
```

for each. A change of `data-palette` then interpolates every use of them at once: browsers
recompute the registered, inherited custom property each frame, so no JavaScript touches the UI
and no element is listed. `motion.duration.theme` is a new motion token, `600ms`, in
`packages/tokens/motion/tokens.json` (SETTINGS-021); the easing is the existing
`standard`.

**The wallpaper follows the same clock**: on `transitionrun` of a glow colour the wallpaper's loop
reads each frame the *computed* value of `--token-color-wallpaper-glow` and
`--token-color-wallpaper-glow-second` from the root and sends it as the shader's colour, until
`transitionend`. The two therefore cannot drift: one clock, one easing, no easing curve copied
into JavaScript (SETTINGS-020). A browser without `@property` support changes instantly, and the loop
sees the instant change.

**Reduced motion** (R8) sets `transition-duration: 0s`. Picking another preset mid-change retargets
from the computed value, which is what CSS does (SETTINGS-023). Reset settings sets the attribute the
same way, so it animates back for free (SETTINGS-022). First load, hydration and the stored choice set
the attribute before the stylesheet's transition can run (R3): the root's `transition` is added
only after first paint, by the `os` script's first effect, as a `data-ready` attribute on `<html>`
(SETTINGS-022).

**Why**: the cheapest way to move many colours in step, with the only precise sync to the canvas.
View Transitions freeze the page behind a snapshot and cannot animate the live canvas.

**Risk and mitigation**: per-frame style recalculation of a registered custom property that most of
the tree inherits. The shell's tree is small (the dock, a few windows); a theme change with
four windows open is to be measured, and the ceiling is no long task over 50 ms. If it fails, the
fallback is to register only the root-level properties and re-declare them per component.

**Instead**: JavaScript interpolating each token per frame (repaints from script, least smooth);
View Transitions (R-above); `transition: all` on elements (animates things that must not).

## R6. Text size by overriding the typography tokens

**Decision**: every font size in the site comes from a typography token (a repo
check already holds literals out), so the step "Larger" and "Largest" are the same generated
rules scaled: `:root[data-text="larger"] { --token-typography-…-font-size: calc(<px> * 1.15); … }`
for every typography token's font size, from the token output, written by the build step of R4.
`/cv` is a separate page with its own stylesheet and isn't given these rules (SETTINGS-052, SETTINGS-018).

**Why**: no component changes. The scale is read at the source and the same the token check output feeds it.

**Risk**: fixed heights, such as the menu bar and dock labels, don't grow with the text. The design
gate shows each shell at each size (SETTINGS-073), and a test scans for overlap at 320 px and at
200% zoom (the shell checks, extended).

**Instead**: CSS `zoom` or a root `font-size` change (affects the shell's window geometry and
everything measured in pixels); the browser's own text size (not ours to set).

## R7. Keeping, and the other tabs

**Decision**: one `localStorage` key, `cv-settings`, holding `{ "format": 1, "palette": …,
"wallpaper": …, "motion": …, "transparency": …, "text": … }`, written whole on each change and
put back if the write throws, as Files keeps a file (files research R4). A key that can't be parsed, a
`format` it doesn't know, or a value it doesn't recognize is ignored field by field and the
default used (SETTINGS-066). Other tabs follow through the `storage` event, and a tab applies the new
attributes the same way a change made in it does (SETTINGS-064). A write that fails sets the "won't be
kept" notice, shown only in Settings (SETTINGS-063).

**Why**: five small values, one key, one write; Files' pattern with none of its machinery.

**Instead**: one key per setting (five writes, torn states); `IndexedDB` (asynchronous: the boot
script must read synchronously).

## R8. Motion and transparency: a site-level choice that CSS and script both see

**Decision**: the system's `prefers-reduced-motion` stays as it is, and `data-motion="reduce"` adds
the visitor's own request. Each place that reads the preference reads both:

- CSS: a Lightning CSS visitor, beside `containerBreakpoints` in `vite.config.ts`, copies every
  `@media (prefers-reduced-motion: reduce)` rule as a second rule with each selector prefixed by
  `:root[data-motion="reduce"]`, and every `@media (prefers-reduced-transparency: reduce)` rule the
  same for `:root[data-transparency="solid"]`. A fast test fails when a site stylesheet holds one
  of these media rules with no twin, so a later change can't forget it. (Today: 5 motion rules
  in `files.css`, `terminal.css`, `pocket.css`, the editor's CSS and the `os` script's own, and 3
  transparency rules.)
- Script: `os/motion.ts` and `inspector/transition.ts` each hold `matchMedia('(prefers-reduced-
  motion: reduce)')`. Both read a shared `reducedMotion()` that adds `data-motion`, so the choice
  applies at the next animation, as the system's does now.
- The system asking and Settings asking are the same to every reader; Settings shows "Reduced by
  your system" when the media query is true (SETTINGS-050).

**Why**: no CSS is written twice by hand, and a missed rule can't ship. The visitor can't allow
more motion than the system (SETTINGS-050), so there is no "allow" attribute.

**Instead**: duplicating the eight rules by hand (the drift that the twin check prevents); one
`data-motion` that also encodes the system's choice (the system's change mid-visit would need
listening).

## R9. The wallpaper's host, and how the moving one replaces the still one without a jump

**Decision**: each shell renders `<div class="wallpaper" aria-hidden="true"></div>` as the first
child of its root, positioned over the shell's own background and under everything else, with
`pointer-events: none`. The still wallpaper stays as it is: the shell's background keeps its glow
gradients, now at the mirrored positions (SETTINGS-032). When the bundle is ready and has drawn its first
frame, which matches the gradients by construction (R10), the starter sets `data-wallpaper-live`
on the host, which fades the canvas in over the glows over `motion.duration.theme` and then hides
the glow layers; turning the wallpaper off reverses it. Nothing moves in the interval.

The glow gradients sit in one custom property per shell so the second one (the CSS the shell
already has) can be hidden without restating the background.

**The host is `display: none` and the loop is paused** while a full-screen app covers the
wallpaper on phones: the mobile shell sets `data-covered` on its root when a full-screen view is
open (SETTINGS-041), a one-line change in `Mobile.tsx`.

**Why**: the first frame equals the still wallpaper, so no transition between them is visible, and
the fallback is simply that the canvas never appears.

**Instead**: replacing the CSS glows with the canvas outright (a blank wallpaper until vgpu loads,
and nothing in browsers that can't run it).

## R10. vgpu: why it is used, how, and what it costs

**Decision**: vgpu `0.6.0`, pinned exactly, in a lazy bundle. The wallpaper is one full-screen
`effect` whose fragment shader draws the two balls and the shared background glow falloff, with
the balls' centres, radius and colours as uniforms; `frameLoop` runs it and `surface` keeps the
canvas size and clamps the pixel ratio. The canvas is drawn at a fraction of the screen
(**quarter resolution**), since the balls are soft, so the cost is small. The shader is a
`.wgsl` file imported through vgpu's own Vite loader (`@vgpu/wgsl/loader-vite`), in the wallpaper
bundle's build only.

The package is the owner's choice, for its reputation (vgpu is published by Vercel Labs, the
site's host, so it is a vendor's own package). It is a young
library: pre-1.0, `0.x` releases, WebGPU only. The mitigations:

- Pinned exact; the seam is a small `Renderer` interface (`start`, `stop`, `setColours`,
  `setPositions`) in `wallpaper/renderer.ts`, the only file that imports vgpu, so replacing it with
  Canvas2D is one file.
- A ceiling on the bundle: **60 KB gzipped**, enforced by a build check. It began at 40 KB (the
  README claims 25 KB for a complete full-screen effect); the prototype measured 53.4 KB and the owner raised it
  to 60 KB on 2026-12-15.
- Where `navigator.gpu` is missing, or `init()` rejects, or the device is lost, the starter marks
  the wallpaper unavailable (SETTINGS-040) and the still wallpaper stays; vgpu is never loaded when the
  browser can't use it.
- **Installing vgpu brings its dependency tree into `node_modules`**: the package's own
  dependencies include a Node renderer, an MCP server, `zod`, `pngjs` and `pixelmatch`, none of
  which the browser entry imports (`sideEffects: false`, tree-shaken). They add install weight,
  not bundle weight; the bundle was checked for all of them and the licence check lists them.
  The peer `three` is optional and isn't installed.
- Tests use `vgpu/mock`, vgpu's deterministic software adapter, for the loop and the shader's
  uniforms, so no test needs a GPU (R12).

**Instead**: Canvas2D radial gradients (identical look, no dependency; the owner's own B, kept as
the escape route); WebGL (more code than a shader library, still no reach beyond WebGPU's);
`three` (far heavier).

## R11. The physics: one body, mirrored, in a pure module

**Decision**: `wallpaper/physics.ts`, pure and framework-free. State is one body: ball A's offset
`p` from the screen's centre in screen-shorter-side units, its velocity `v`; ball B is `-p` by
construction, so SETTINGS-031 can't be violated (the invariant is structural, and the test checks the
sums anyway). Each step with a clamped `dt` (at most 50 ms):

1. **Ambient drift**: a slow wandering force from smooth noise of time, so it never stops (SETTINGS-033).
2. **Pointer**: for each ball, the pointer's distance gives a push away from it with a falloff, fed
   through a low-pass filter so the force arrives with a lag; the push on B is applied to `p` with
   its sign flipped, since B is `-p` (SETTINGS-034).
3. **Keep-out**: a smooth repulsion from the centre inside the zone radius `r_zone`, plus a
   projection if `|p|` falls below it (SETTINGS-035).
4. **Walls**: if either ball's centre would leave the screen (the box `±half-size` of the area on
   each axis, where B's side is the mirror of A's), reflect with a restitution below 1 (SETTINGS-036).
5. **Water**: heavy linear damping, and a hard cap on speed of `0.25` shorter-sides per second
   (SETTINGS-033), applied last.

The constants (damping, gain, falloff, lag, restitution) are tuned by feel in a prototype,
inside the spec's ceilings, and fixed in [contracts/wallpaper.md](contracts/wallpaper.md).

**Where it lives**: `packages/web/src/wallpaper/`, not `os-core`: `os-core` is in the `os` script,
so the physics would count against its budget; it is shared by both shells because the web
package is.

**Why**: one body makes the mirror structural. The pure module is fast to test (R12).

**Instead**: two bodies with a spring between them (the mirror is then only approximate and the
test would need a tolerance); a physics library (a dependency for 30 lines).

## R12. How it is tested

**Decision**, with few, sharp tests (the project's test rules):

- **Fast (no browser)**: `physics.test.ts`: the mirror sums to zero within 1 px, the keep-out and
  wall bounds, and the speed cap over a long random run with pushes from every side (SETTINGS-031, SETTINGS-033, SETTINGS-035, SETTINGS-036);
  `settings-core.test.ts`: parse and defaults, unknown values
  (SETTINGS-066); `palettes.test.ts`: contrast of every pair in every preset including the brightest
  ball over the wallpaper (SETTINGS-013, SETTINGS-044), the derived CSS against the token output
  (R4), and the twin rule check (R8); `renderer.test.ts`: the loop against `vgpu/mock`: uniforms
  written each frame, nothing when paused or off (SETTINGS-041).
- **Browser (Playwright, the slow set)**: the first paint in the stored preset (SETTINGS-016); a theme
  change sampled across 600 ms (SETTINGS-020); reduced motion instant (SETTINGS-024); the fallback in
  headless Chromium, which has no WebGPU, so SETTINGS-040 run for real; tabs (SETTINGS-064);
  keyboard, screen reader names and 44 px targets (SETTINGS-070 to SETTINGS-073); both resets (SETTINGS-061,
  SETTINGS-062); no request carries settings (SETTINGS-065).
- **Site check parts**: Settings' states in `offline`, `accessibility`, `keyboard` and
  `lighthouse`, as Files did (files research R17). Lighthouse runs without WebGPU, so it measures the still
  path; the moving path's cost is to be measured on a real GPU browser.
- **By hand, deferred** to [the manual checks](../../manual-checks.md): the wallpaper's feel
  and a screen-reader pass.

## R13. Opening Settings, and the app's place in the order

**Decision**: `ViewId` in `os-core` gains `settings` (as Files added `files`), `APPS` gains
`settingsApp` after Files (the order is the design's, SHELL-003), and the menu bar's site menu
gets "Settings…" under "About this site" with the same `dispatch({ type: 'open', view:
'settings' })`. The window and the full-screen view mount the bundle through Files' `loadBundle`,
widened to the names `files | picker | settings`. `isView` in `Os.tsx` accepts it.

**Instead**: a second loader (copying Files'); About-style shell view (settings isn't a shell
document).

## R14. What Data lists

**Decision**: from storage directly, in the Settings bundle: the visitor's files from the Files
store (`pageFiles()`, count and size, the figure Files' space meter shows, FILES-023), the
Playground's `cv-playground` key's length, and `cv-settings`'s length, each "nothing saved" when
absent. Sizes are shown as 5 KB steps in site text. Reset my files calls the store's reset that
Files calls (FILES-026), so it has one implementation and the same dialog words come from the
same text; Reset settings clears `cv-settings` and sets the defaults through the same path as a
choice (R5).

## R15. Announcing and focus

**Decision**: `announce()` (the shell's `os/announce.ts`) says "Theme: Ocean" at the start of a change
(SETTINGS-025). The picker is a `role="radiogroup"` of `role="radio"` buttons with a roving tabindex
and arrow keys; the switch is a `role="switch"`; a control that can't be changed gets
`aria-disabled` and `aria-describedby` pointing at the reason (SETTINGS-071). Dialogs reuse the
Files' dialog component, lent to the bundle the same way, so confirmation focus and the return of
focus are the same code (SETTINGS-070).

## R16. Changes to other specs, and the vision

**Decision**: the specs that said nothing but the visitor's files is remembered change in the same
pull request: the shell's (SHELL-003, SHELL-046, SHELL-068), the Terminal's, Files' (FILES-053) and
the inspector's (INSPECT-004). `docs/vision.md`'s Settings row and its "What the site remembers" paragraph are
updated in the same pull request. The token check is not amended (R4).
