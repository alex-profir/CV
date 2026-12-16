# Quickstart: Settings

How to see 012 working end to end, and which checks prove it. Run from the repository root with
Node 26 (`nvm use`). Interfaces are in [contracts/](./contracts/), the data in
[data-model.md](./data-model.md).

## Prerequisites

- The design gate has passed: `specs/012-settings/design/review.md` is signed (Constitution II).
- `npm install` has brought in `vgpu` 0.6.0 (exact) and `@webgpu/types`; `npm ls vgpu` shows one copy.
- For the moving wallpaper, a browser with WebGPU (current Chrome, Edge or Safari 26). Headless
  Chromium has none, which is how the fallback is tested.

## Build and serve

```bash
npm run build
npm run serve
```

Open the address `serve` prints. The build must print no error; it fails if the `os` script is over
`OS_BUDGET`, if the wallpaper bundle is over 60 KB gzipped, if either new bundle is not one file,
or if the inline script is over `BOOT_BUDGET` (1.2 KB at most).

## Scenario 1: choose a theme (FR-010 to FR-026, SC-001, SC-002, SC-004, SC-007)

1. Open the site on desktop. The CV window is open, the wallpaper's glows are indigo and teal.
2. Click Settings in the dock. Graphite is selected; five thumbnails show.
3. Choose Ocean. Over about 0.6 seconds the accents and the glows move together to cyan and
   blue. Choose Ember in the middle of it: the colours turn from where they are, with no jump.
4. Reload. The first paint is already Ocean's. Open `/cv`: it looks as it always does.
5. In a browser's DevTools set "Emulate prefers-reduced-motion: reduce" and choose Violet: the
   change is instant.

## Scenario 2: the moving wallpaper (FR-030 to FR-044, SC-005, SC-006, SC-009)

1. With a WebGPU browser, the glows become two balls on opposite sides. They drift and never stop.
2. Move the pointer toward the top-left ball from its left: it glides right, and the other glides
   left. Push it down: the other goes up. Push it to the middle: it slides around, and the pair
   never cross. Push it to an edge: both bounce at opposite edges.
3. Push the balls away from their corners, then turn the switch off in Appearance: they ease to a
   halt within 2 seconds and the still glows take their place in one frame, with no jump and no
   fade. Turn it on: they start from there. Reload: the glows are where they stopped (FR-045).
4. Turn on reduced motion (the system's, or Always reduce) while they move: they stop at once where
   they are, the wallpaper is still, and the switch is disabled with its reason.
5. In a browser without WebGPU (headless Chromium, Firefox without the flag): the still wallpaper
   shows and the switch says the browser can't draw it.
6. On a phone (or the mobile preset), drag a finger on the home screen: the balls react and the
   home screen's own gestures still work. Open an app full screen: the loop pauses.

## Scenario 2b: carrying on after a reload (FR-045, FR-046, FR-075 to FR-079)

1. On desktop, open the Terminal and Files, move and resize them, minimize Files, maximize the
   Terminal, show the CV's specs, and leave the balls moving away from their corners.
2. Reload. The first paint shows the glows where the balls were; the CV window never shows in its
   default place; the windows come back as they were, with no opening animation, and the balls go
   on moving from there with no fade.
3. Close every window and reload: the desktop is empty. Open a link to the Playground: it opens in
   front of the restored windows.
4. On a phone (or the mobile preset), open an app and reload: it is still open, and Back goes home.
5. Settings' Data lists no open windows and has no reset for them.

## Scenario 3: accessibility, data and keeping (FR-050 to FR-066, SC-007, SC-010, SC-013)

1. Set Text size to Largest: both shells and every app grow, and nothing overlaps; `/cv` doesn't.
2. Set Transparency to Solid: the dock and menus are solid.
3. Open Data: it lists the files and the Playground's code with sizes, not the settings. Choose Reset
   settings and confirm: Graphite returns with the smooth change, and the files stay. Choose
   Reset my files: the dialog is Files' own.
4. Open the site in two tabs and change the theme in one: the other follows within 2 seconds.
5. Block site storage in DevTools and change a setting: it works for the visit and Settings says
   it won't be kept.

## The checks

```bash
npm run verify
```

Runs the quick checks and the tests of what changed. The Terminal's bash-parity test needs GNU bash 5
and the GNU tools first on `PATH` (on macOS each `/opt/homebrew/opt/*/libexec/gnubin`, then
`/opt/homebrew/bin`). For this feature it covers:

| Check | Proves |
|-------|--------|
| `settings/unit/physics.test.ts` | the mirror, the zone, the walls and the speed cap over an hour of simulated pushes (SC-005), and the halt from the cap within 2 s |
| `settings/wallpaper-stop.test.ts` | with a stub bundle: the glows sit where the halt ended, or where the balls were under reduced motion, the next start begins there, and a reload starts there too |
| `settings/unit/session.test.ts` | the `cv-session` record's reading: damaged, foreign and out-of-range values (FR-078) |
| `os-core` `restore.test.ts` | the restore action: order, focus, states, specs, fitting, unknown ids, the other shell (FR-075, FR-076) |
| `settings/reopen.test.ts` | a reload in both shells: windows back with no animation, the hold-back, Back after a phone reload (FR-075 to FR-077) |
| `settings/unit/palettes.test.ts` | every preset passes contrast in every pair, the derived CSS matches the token output, every motion and transparency rule has its twin (SC-003) |
| `settings/unit/settings-core.test.ts` | damaged and unknown stored values (FR-066) |
| `settings/unit/renderer.test.ts` | the loop against vgpu's mock adapter: uniforms, pause, off, device lost |
| `npm run token-check` | the `palette` group's five combinations resolve with the same names and types |
| `npm run traceability` | every `012-settings-FR-###` has a test |
| `npm run site-check` | Settings' states in the offline, accessibility, keyboard and Lighthouse parts |

Before the pull request, the one full run (the constitution's merge requirements):

```bash
npm run verify:feature
```

Its description names the commit and the result. Deferred under the interim provision on manual
checks: the running prototype's feel, and a screen-reader pass.
