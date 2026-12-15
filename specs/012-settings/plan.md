# Implementation Plan: Settings

**Branch**: `012-settings` | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/012-settings/spec.md`

**Design**: [design/review.md](./design/review.md), signed by the owner on 2026-12-15 (Constitution
II): an interim local mockup (the constitution's interim provision) with its wireframes
([design/wireframes.md](./design/wireframes.md)), its exports for both shells in all five presets
(`design/exports/`), the running prototype of the ball motion and the theme change
([design/prototype/README.md](./design/prototype/README.md)) and the five presets' colours
([design/README.md](./design/README.md#the-presets)). Confirmed by T012.

## Summary

Settings is a new app in both shells with a window of its own, kept in a bundle that loads when it
first opens, as Files' does. Five presets are a new theme group in the token export: each preset's
small set swaps the shell's accent colours and the two wallpaper glows, and a web build step derives
the CSS for them, with `@property` registrations so one transition moves every colour at once. One
`localStorage` key holds the five settings; an inline script, extending the one that already sets
`data-shell`, applies them as attributes on `<html>` before the first paint, and the CSS, the
wallpaper and the other tabs read those attributes. The moving wallpaper is a second lazy bundle:
a pure physics module of one mirrored body, drawn by a single vgpu full-screen effect at quarter
resolution, which follows the theme change by reading the same animated colours the page shows.
Without WebGPU the still wallpaper stays.

Details in [research.md](./research.md): delivery R1, presets R2, first paint R3, derived CSS R4,
the theme change R5, text size R6, keeping R7, motion and transparency R8, the wallpaper's host
R9, vgpu R10, physics R11, tests R12, opening R13, Data R14, announcing R15, amendments R16.
Interfaces are in [contracts/](./contracts/).

## Technical Context

**Language/Version**: TypeScript with erasable syntax and TSX on Node.js 26, as 001 to 011. Browser
code bundled by Vite 8; WGSL for the one shader.

**Primary Dependencies**: **new: `vgpu` 0.6.0** (exact), with its WGSL loader `@vgpu/wgsl`'s Vite
plugin and `@webgpu/types` for the compiler, for the wallpaper bundle only (R10; Complexity
Tracking). Reused: React 19 (the `os` script's, lent to the Settings bundle), Files' dialogs and
`loadBundle`, 005's `announce` and motion helpers, 003's token output and the motion token source,
Lightning CSS (already the CSS transformer), 004's service worker, Playwright and `vgpu/mock` for
tests.

**Storage**: `localStorage` key `cv-settings` (R7). Nothing else is written. Reads
`cv-files:*` and `cv-playground` for Data (R14).

**Testing**: Vitest fast tests in `packages/web/test/settings/unit/`; Playwright browser tests in
the slow set under `packages/web/test/settings/`; Settings' states in the site check's `offline`,
`accessibility`, `keyboard` and `lighthouse` parts (R12). The contrast and derived-CSS checks run in
the fast set, so they fail every pull request.

**Target Platform**: current main browsers, desktop and phone. The moving wallpaper needs WebGPU
(Chrome and Edge, Safari 26 and later; not yet everywhere); elsewhere the still wallpaper shows.

**Project Type**: web, a new app with amendments to 005 and 006.

**Shells**: Both, matching the spec's Shell Scope; the wallpaper in both, paused under a full-screen
app on phones.

**Offline Approach**: both bundles, their style sheet and the shader are files under `assets/`,
precached by the service worker's install on the first visit (004), so the window and the wallpaper
work offline (FR-074). The service worker installs after load, so the download doesn't delay first
paint; the wallpaper bundle's *execution*, not its download, waits for "on, supported, shell ready"
(FR-042, Open for the owner, item 2).

**Performance Goals**: nothing at first load beyond the inline script (about 0.5 KB, one storage
read); the `os` script grows by about 1.5 KB gzipped (Constraints); the wallpaper never delays first
paint, the shell's first interactive moment or the CV (SC-008, checked as in 010: the root's
requests are `main`'s, plus none for `settings-` or `wallpaper-` unless on and supported, and the
median of three Lighthouse runs no more than 2 points below `main`'s). The moving wallpaper holds a
steady frame rate at quarter resolution, and a theme change with four windows open causes no long
task over 50 ms (R5, T039).

**Constraints**: the `os` script's budget, **156,552 of 156,700 bytes at `da2783a`, 148 left** (R1);
the wallpaper bundle at most **60 KB gzipped** (R10, raised from 40 KB by the owner on 2026-12-15 after T001); one file per bundle with no static import
(build-site's existing check, extended to the two new names); no literal colour or duration outside
the token sources (IV); `/cv` and its stylesheet untouched (FR-018).

**Spike results (T001, 2026-12-15, `design/prototype/`)**: vgpu 0.6.0 bundled with Vite and its WGSL loader
comes to **53.4 KB gzipped, over the original 40 KB ceiling** (the prototype's own code is about 5 KB of that),
because vgpu's entry point carries its whole renderer and error catalogue and its package has no
smaller browser entry (`sideEffects: false`, but `init` reaches nearly all of it). None of vgpu's Node
adapter, MCP server, `zod`, `pngjs` or `pixelmatch` is in the bundle and `three` is not installed. The
first frame matches the CSS glow at `18% 12%` and `82% 88%` by eye; the first frame is 12 ms after the
module runs; the JavaScript side costs 0.3 ms per frame. The owner decided on 2026-12-15 to raise the
ceiling to 60 KB (the bundle is lazy and only loaded when the moving wallpaper is on and supported),
so T001 is done and T003 may go ahead; raw WebGPU and the Canvas2D escape route stay open if vgpu
disappoints.

**Scale/Scope**: 53 requirements, 2 amended specs, about 70 to 90 tasks; the Settings window's four
sections and the wallpaper are the largest parts.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design: unchanged.*

| # | Principle | Check | Status | Evidence |
|---|-----------|-------|--------|----------|
| I | Spec First | spec.md `Status: Approved`; this plan holds the "how", the spec holds none | Pass | Approved by the owner 2026-12-15; vgpu, the storage key, attributes and bundles are named only here |
| II | Design Gate | design/ has wireframe, PNGs, Penpot link, signed review.md; or an interim local mockup with PNGs and signed review.md | Pass | Interim local mockup: `wireframes.md`, 36 PNG exports, the prototype's README and `review.md` signed 2026-12-15 (T011); confirmed by T012. No Penpot link while the interim provision holds |
| III | Traceable Requirements | Every FR has a planned test and, if UI, a `data-req` target | Pass | Requirement Traceability below; targets in [contracts/settings-app.md](contracts/settings-app.md) |
| IV | One Source of Truth | CV data from `packages/content`; styles use tokens only | Pass | Presets are token sets (R2); the theme duration a motion token (R5); no literal colour in components; the About text reads the CV document |
| V | Shared Core, Per-Shell Scope | Apps declare shells; shared logic in `os-core`; matches spec Shell Scope | Pass, with a note | `settingsApp` declares both shells; `os-core` gains `settings` in `ViewId` and its metrics. The physics is in the web package, not `os-core`, because `os-core` is in the `os` script and the budget (R11) |
| VI | Offline by Default | Offline Approach delivers everything the spec lists as offline | Pass | R1, precache; FR-074's steps in the `offline` part |
| VII | Recruiter First | No added steps before the CV; `/cv` stays server-rendered | Pass | An icon only; nothing loads or shows until opened; the wallpaper starts after the shell is ready; `/cv` is not touched (FR-018) |
| VIII | Accessible and Fast | WCAG 2.2 AA, desktop keyboard operation, reduced motion, Lighthouse 90+ | Pass | R5, R8, R15; contrast checked per preset in CI (FR-013); states in the accessibility, keyboard and Lighthouse parts |
| IX | Original Design | No Apple icons, fonts, wallpapers or other Apple assets | Pass | The presets, the balls and Settings' icon are the site's own, signed in `review.md` |
| X | Simple and Vetted | Every new dependency, skill and abstraction listed below with a reason | Pass, with one exception | vgpu, in Complexity Tracking |
| XI | Features and Amendments in Pull Requests | New feature in one PR, with the amendments it makes | Pass | One PR, amending 005 and 006 (FR-080, FR-081, R16), linking each spec |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| A new dependency, `vgpu` 0.6.0, for two soft balls (X: a dependency needs a reason, and something simpler must have been insufficient) | The owner chose it for its reputation and for a renderer that moves to the GPU, which is also vendor-maintained (Vercel Labs). Contained: lazy bundle, 60 KB ceiling (measured at 53.4 KB in T001), exact pin, one importing file, and never loaded where WebGPU is missing (R10) | Canvas2D draws the same balls with no dependency and works everywhere, and is the escape route the seam keeps. Rejected by the owner's decision of 2026-12-15 (option A over B and C) |
| An abstraction, the `Renderer` interface in `wallpaper/renderer.ts` (X) | It is the single file importing vgpu, so the dependency can be dropped in one place if it disappoints or breaks (it is `0.x`) | Calling vgpu from the loop directly would spread it through the physics and the starter |
| Two lazy bundles and an inline script, beyond one (X) | The `os` script has 148 bytes left and FR-001 and FR-042 forbid earlier loading; the inline script is the only way to meet FR-016 | Putting everything in the `os` script breaks its budget by about 8 KB |

## Decided by the owner (2026-12-15)

Both are recorded in the spec's Session 2026-12-15.

1. **`OS_BUDGET` goes up by at most 2,048 bytes**, to at most 158,748 (R1; 010 asked twice for the
   same reason). The plan's estimate is 1.5 KB; the task that raises the constant sets it to the
   measurement plus the headroom the owner has given before, never above 158,748, and its comment
   in `build-site.ts` says why, as 010's did.
2. **FR-042 reads "loaded", not "fetched"** (R1, Offline Approach; spec amended): the wallpaper
   bundle is precached by the service worker like every asset, so it is downloaded in the
   background after load on every browser, but it is executed only when the switch is on and
   WebGPU is there.

## Requirement Traceability

Fast tests are under `packages/web/test/settings/unit/`, browser tests under
`packages/web/test/settings/` unless a path says otherwise, site-check tests under
`tools/site-check/test/`. Each test's name carries `012-settings-FR-###`.

| Requirement | Test(s) | UI target (`data-req`) |
|-------------|---------|------------------------|
| 012-settings-FR-001 | `app.test.ts`: dock and home-screen order, opens, front, minimize, close; `first-load.test.ts`: no request for `settings-` before opening | Settings' root |
| 012-settings-FR-002 | `menu.test.ts`: "Settings…" beside "About this site", opens or brings forward | The menu item |
| 012-settings-FR-003 | `sections.test.ts`: the four sections, the sidebar on desktop, the grouped list on phones, no export or dock control | Section list |
| 012-settings-FR-004 | `about.test.ts`: name, `/cv` and repository links, the build, Show specs | About |
| 012-settings-FR-010 | `presets.test.ts` (fast): five, the order, Graphite active, all dark | The picker |
| 012-settings-FR-011 | `presets.test.ts` (fast): each set holds exactly the swapped tokens and no other | Non-UI |
| 012-settings-FR-012 | `tokens.test.ts` (existing check, extended): every combination resolves; `palettes.test.ts` (fast): no literal colour of a preset outside the sources | Non-UI |
| 012-settings-FR-013 | `palettes.test.ts` (fast): every pair in every preset at AA, and a failing preset fails the test naming it (SC-003) | Non-UI |
| 012-settings-FR-014 | `picker.test.ts`: names, thumbnails at the start positions, selected by more than colour, no motion | Each preset |
| 012-settings-FR-015 | `theme.test.ts`: shell, windows and wallpaper change; both shells | The picker |
| 012-settings-FR-016 | `first-paint.test.ts`: the stored preset, size, transparency on the first paint, no other preset first (SC-007) | Non-UI |
| 012-settings-FR-017 | `theme.test.ts`: the still wallpaper's glows are the preset's | Non-UI |
| 012-settings-FR-018 | `cv-page.test.ts`: `/cv`'s computed colours equal for all presets; reads in full without scripts | Non-UI |
| 012-settings-FR-020 | `transition.test.ts`: colours sampled over the change lie between old and new and end exactly new at 600 ms ± 100 (SC-004) | Non-UI |
| 012-settings-FR-021 | `tokens.test.ts`: `motion.duration.theme` exists and the CSS reads it; no literal duration | Non-UI |
| 012-settings-FR-022 | `transition.test.ts`: animated on a choice and Reset settings, not on load, hydration, shell switch or stored apply | Non-UI |
| 012-settings-FR-023 | `transition.test.ts`: a second choice mid-change turns from the shown colours, no jump | Non-UI |
| 012-settings-FR-024 | `transition.test.ts`: instant under the system's request and under Always reduce | Non-UI |
| 012-settings-FR-025 | `theme.test.ts`: focus stays, the site stays usable, "Theme: Ocean" announced once | The announcer |
| 012-settings-FR-026 | `theme.test.ts`: the Terminal and the Playground's editor take the accents without reload or lost state | Non-UI |
| 012-settings-FR-030 | `wallpaper.test.ts`: the switch, default on, on shows the host and off hides it | Moving wallpaper switch |
| 012-settings-FR-031 | `physics.test.ts` (fast): sums to zero within 1 px over a long run; `renderer.test.ts` (fast, mock): the uniforms are mirrored | Non-UI |
| 012-settings-FR-032 | `wallpaper.test.ts`: the still glows are mirrored; the first moving frame equals the still one | Non-UI |
| 012-settings-FR-033 | `physics.test.ts` (fast): drift never stops, speed never passes the cap, no step changes speed at once | Non-UI |
| 012-settings-FR-034 | `physics.test.ts` (fast): pushes from each side, lag and falloff; `pointer.test.ts`: the canvas takes no events, clicks and drags pass, a finger pushes | Non-UI |
| 012-settings-FR-035 | `physics.test.ts` (fast): never inside the zone, never crossing | Non-UI |
| 012-settings-FR-036 | `physics.test.ts` (fast): both stay on the screen, bounce with loss | Non-UI |
| 012-settings-FR-037 | `physics.test.ts` (fast): scaled on resize; `wallpaper.test.ts`: rotation | Non-UI |
| 012-settings-FR-038 | `wallpaper.test.ts`: nothing outside the wallpaper changes with the balls | Non-UI |
| 012-settings-FR-039 | `wallpaper.test.ts`: off and disabled with the reason under reduced motion; the choice kept | The switch and its note |
| 012-settings-FR-040 | `fallback.test.ts`: headless has no WebGPU, so the still wallpaper, the reason, no error; `renderer.test.ts` (fast, mock): a lost device returns it | The switch and its note |
| 012-settings-FR-041 | `renderer.test.ts` (fast, mock): paused when hidden or covered, resumed with no jump, nothing used when off | Non-UI |
| 012-settings-FR-042 | `first-load.test.ts`: no `wallpaper-` request before the shell is ready or when off or unsupported; `build.test.ts`: the bundle size ceiling | Non-UI |
| 012-settings-FR-043 | `forced-colors.test.ts`: no wallpaper drawn; `accessibility.test.ts`: not focusable, not announced | Non-UI |
| 012-settings-FR-044 | `palettes.test.ts` (fast): the shell's text and controls over the brightest ball, every preset | Non-UI |
| 012-settings-FR-050 | `motion.test.ts`: Follow system and Always reduce reach CSS and script; "Reduced by your system"; `twins.test.ts` (fast): every motion media rule has its twin | Motion control |
| 012-settings-FR-051 | `transparency.test.ts`: Solid; `twins.test.ts` (fast) | Transparency control |
| 012-settings-FR-052 | `text-size.test.ts`: 100, 115 and 130%, nothing overlaps at 320 px and 200% zoom, `/cv` unchanged | Text size control |
| 012-settings-FR-053 | `first-paint.test.ts`: each preference applies at once and on the first paint | Non-UI |
| 012-settings-FR-060 | `data.test.ts`: the list and its sizes, "nothing saved", none leaves the device | Data |
| 012-settings-FR-061 | `reset.test.ts`: the same dialog and result as Files' reset, the settings kept | Reset my files |
| 012-settings-FR-062 | `reset.test.ts`: the dialog, every default, files and Playground kept (SC-013) | Reset settings |
| 012-settings-FR-063 | `keeping.test.ts`: a throwing storage, the notice only then | The not-kept notice |
| 012-settings-FR-064 | `tabs.test.ts`: two tabs within 2 s | Non-UI |
| 012-settings-FR-065 | `requests.test.ts`: no request carries a setting (SC-010) | Non-UI |
| 012-settings-FR-066 | `settings-core.test.ts` (fast): damaged, unknown and missing values, field by field | Non-UI |
| 012-settings-FR-070 | `keyboard.test.ts`: every action by keyboard, focus visible and returned | Every control |
| 012-settings-FR-071 | `accessibility.test.ts`: roles, names, states and reasons | Every control |
| 012-settings-FR-072 | `touch.test.ts`: single taps, 44 px targets on the phone shell | Every control |
| 012-settings-FR-073 | `accessibility.test.ts`: 320 px, 200% zoom, AA in every preset and size, wallpaper on and off; site-check `lighthouse` part | Settings' root |
| 012-settings-FR-074 | site-check `offline` part: every action, the wallpaper bundle cached | Non-UI |
| 012-settings-FR-080 | `spec-amendments.test.ts`: 005 records each change with this feature named | Non-UI |
| 012-settings-FR-081 | `spec-amendments.test.ts`: 006 records the change | Non-UI |

## Project Structure

### Documentation (this feature)

```text
specs/012-settings/
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   ├── settings-app.md  # The app, its bundle, sections and data-req targets
│   ├── palettes.md      # The preset sets, the derived CSS, the contrast pairs
│   ├── keeping.md       # The key, the attributes, the boot script, tabs
│   └── wallpaper.md     # The physics, the renderer, the starter and the host
├── checklists/
├── design/              # Phase: design gate (T006 to T012)
└── tasks.md             # /speckit-tasks, not this command
```

### Source Code (repository root)

```text
packages/
├── tokens/
│   ├── penpot/tokens.json                 # the `palette` group, five themes, five sets (R2)
│   └── motion/tokens.json                 # motion.duration.theme = 600ms (R5)
├── os-core/src/                           # `settings` in ViewId and its metrics (R13)
└── web/
    ├── scripts/
    │   ├── palette-css.ts                 # derived preset CSS, @property, text sizes (R4, R6)
    │   ├── motion-twins.ts                # the Lightning CSS visitor (R8)
    │   └── build-site.ts                  # two more bundles, the inline script, the ceiling
    ├── vite.config.ts                     # the visitor
    └── src/
        ├── settings/                      # in the os script and the inline script
        │   ├── core.ts                    # names, defaults, parse (FR-066)
        │   └── boot.ts                    # the inline script's source (R3)
        ├── wallpaper/
        │   ├── start.ts                   # in the os script: decides whether to load (R1)
        │   ├── physics.ts                 # the pure mirrored body (R11)
        │   ├── renderer.ts                # the only file importing vgpu (R10)
        │   ├── wallpaper.wgsl             # the two balls
        │   └── bundle.ts                  # the lazy entry
        ├── apps/settings/
        │   ├── app.tsx                    # the declaration (R13)
        │   ├── SettingsIcon.tsx
        │   ├── loader.tsx                 # Files' loadBundle, widened
        │   ├── bundle.tsx                 # the lazy entry, mounts Settings
        │   ├── Settings.tsx, Appearance.tsx, Accessibility.tsx, Data.tsx, About.tsx
        │   ├── Picker.tsx                 # the radio group of presets
        │   ├── store.ts                   # read, write, subscribe, apply (R7)
        │   └── settings.css
        ├── os/motion.ts, inspector/transition.ts   # read reducedMotion() (R8)
        └── shells/                        # the host element; data-covered on phones (R9)
    └── test/settings/                     # unit/ and browser tests
specs/005-os-shell/spec.md, specs/006-terminal/spec.md   # amendments (FR-080, FR-081)
docs/vision.md                                           # the Settings row and what is remembered
```

**Structure Decision**: Settings is a lazy app bundle like Files; the wallpaper is a second lazy
bundle; the presets are a token theme group with web-side derived CSS; the five settings live in
one key and reach the page as attributes on `<html>`. Only the declaration, the host element, a
small starter and the menu item enter the `os` script.

## Seamless reload (added 2026-12-15)

Spec FR-045, FR-046, FR-075 to FR-079, FR-082; design
`docs/superpowers/specs/2026-12-15-seamless-reload-design.md`; tasks Phase 10. A separate record
(`cv-session`) holds the layout and the balls. The inline script places the glows and marks the page
for holding back the default layout; the reducer applies the record after hydration.
