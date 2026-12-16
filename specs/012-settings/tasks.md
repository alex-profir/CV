---

description: "Task list for Settings"
---

# Tasks: Settings

**Input**: Design documents from `/specs/012-settings/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md) (Approved 2026-12-15, amended the same
day by Session 2026-12-15), [research.md](./research.md), [data-model.md](./data-model.md),
[contracts/settings-app.md](./contracts/settings-app.md), [contracts/palettes.md](./contracts/palettes.md),
[contracts/keeping.md](./contracts/keeping.md), [contracts/wallpaper.md](./contracts/wallpaper.md),
[quickstart.md](./quickstart.md), and the design in `design/` (made by T006 to T011; **no UI task
starts before T012 confirms it**).

**Tests**: REQUIRED. The constitution (Principle III) maps every requirement to at least one automated
test. Each test task names the `012-settings-FR-###` IDs it covers, and every FR in spec.md (FR-001 to
FR-081, 53 requirements) is covered by at least one test task (see Requirement Coverage at the end). A
test's name carries the full ID. Few, sharp tests: one behavior per test, no near-duplicates, exact
expected values written out (the project's test rules).

**Organization**: Tasks are grouped by user story. The settings' rules, the tokens for the presets, the
inline script, the derived CSS, the motion twins and the two bundles are foundational, because every
story reads them. US1 is the app and the themes with their smooth change and their keeping; US2 the
moving wallpaper; US3 the accessibility preferences; US4 Data and the resets; US5 keyboard, screen reader,
touch and offline. The amendments of 005 and 006 (FR-080, FR-081) have their own phase after the stories.

**Test locations** (a refinement of plan.md's Requirement Traceability table):

- `packages/web/test/settings/unit/`: no browser, Vitest's `fast` project once T002 adds it, so CI runs
  them. `amendments.test.ts` is here too: it reads Markdown and needs no browser.
- `packages/web/test/settings/*.test.ts`: real browser against the built site, the `slow` project.
- `tools/site-check/test/`: the site check's parts.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1 to US5)
- Exact file paths are in each description
- Test tasks name the full IDs they cover, e.g. "covers 012-settings-FR-031"
- Abbreviations: `settings/` means `packages/web/src/apps/settings/`; `src/settings/` means
  `packages/web/src/settings/`; `wallpaper/` means `packages/web/src/wallpaper/`; `test/settings/` means
  `packages/web/test/settings/`

## Not in this feature

As the spec's Assumptions and FR-003 set: a light theme; export of files; dock options; contrast beyond the
system's; per-app font sizes; an analytics opt-out; an install control; search for Settings (Spotlight);
a Canvas2D fallback for the moving wallpaper; any setting for the Terminal or the Playground; any change
to `/cv`. Don't widen this.

## Rules for every task

- Run `nvm use` first (Node 26).
- The `os` script has **148 bytes gzipped left** at `da2783a` (`OS_BUDGET` 156,700). The owner allowed up to
  **2,048 bytes more**, to at most **158,748** (spec Session 2026-12-15; plan "Decided by the owner"). Only
  Settings' declaration, icon and loader, the menu item, the wallpaper host element, the starter, the
  `reducedMotion()` reader and their words go in it (research R1). Everything Settings shows is in its bundle;
  the wallpaper is in its own. T019 measures, T034's budget task raises the constant. Past 158,748, mark the
  task `BLOCKED:` for the owner.
- Nothing of Settings or the wallpaper loads before it is needed: no `settings-` request before the window
  opens, no `wallpaper-` request unless the switch is on, motion is not reduced, forced colors are off, the
  browser has WebGPU and the shell is ready (FR-001, FR-042). The inline script is the only code that runs
  before first paint, at most 0.6 KB.
- The wallpaper bundle is at most **60 KB gzipped**; `renderer.ts` is the only file that imports vgpu;
  vgpu is pinned exactly (research R10).
- All visible words come from `siteText.settings` and `settings-text.ts`, written by T004 from
  contracts/settings-app.md's Words and the signed design's Site text, verbatim. A word the signed design
  doesn't hold goes into the design and its `review.md` before the code (Constitution II), never only into
  the code. Settings hasn't shipped, so small adjustments don't apply yet.
- No literal design values: colours, sizes and durations come from the tokens (T013) and the shell's
  existing ones. No literal colour for a preset anywhere outside the token sources (FR-012).
- Browser storage, the clock, other tabs and the GPU (through vgpu's mock adapter) are the only things a fast
  test fakes. Never mock the physics, `parseSettings`, the store or the derived CSS.
- No AI or Claude attribution in commits or the pull request (CLAUDE.md).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: A throwaway spike for the two risks, where the fast tests run, the dependency and the words

- [X] T001 Done 2026-12-15: the spike's numbers are in plan.md (vgpu 0.6.0 is 53.4 KB gzipped) and the owner raised the ceiling to 60 KB, so the go decision is made. Throwaway spike, labelled as such, in `specs/012-settings/design/prototype/` (a static page and a one-off Vite config outside the product code): in a WebGPU browser (the in-app browser or Chrome), run the mirrored body and the two-ball shader at quarter resolution on vgpu 0.6.0, with the theme change driven by a registered colour property (research R5, R10, R11). Record in plan.md's Technical Context: the gzipped size of the bundle (ceiling **40 KB**), whether any of vgpu's Node adapter, MCP server, `zod`, `pngjs` or `pixelmatch` is in it, whether the first frame matches the CSS glow at `18% 12%` and `88% 86%`, and the frame cost. Tune the physics constants by feel inside the spec's ceilings (speed at most 0.25 shorter sides per second, keep-out radius at least 0.10 of the shorter side, drift covering at most 5% of the shorter side per second) and write them into contracts/wallpaper.md's table, replacing its ranges. The spike is not kept in the product (a new request to keep it comes back through the owner). If vgpu can't be bundled under 40 KB or pulls a Node dependency into the browser, mark `BLOCKED:` for the owner with the numbers (the Canvas2D escape route, plan Complexity Tracking).
- [X] T002 [P] Add `packages/web/test/settings/unit` to `FAST_TEST_GLOBS` in `tools/traceability/src/files.ts`, after the last existing entry, and update any test in `tools/traceability/test/` that lists those globs. CI runs only the `fast` project and the site check, so without this the physics, parsing and contrast tests would never run on a pull request.
- [X] T003 Add `vgpu` at exactly `0.6.0` and `@webgpu/types` to `packages/web/package.json` (the wallpaper bundle's build only uses vgpu's Vite loader `@vgpu/wgsl/loader-vite`), run `npm install`, and confirm `npm ls vgpu` shows one copy and `npm ls three` shows none (its peer is optional). Add whatever the site's licence check (`packages/web/scripts/shell-licenses.ts` and its test) needs so vgpu's licence and its dependencies' are listed. Run `npm run typecheck`. Needs T001's go decision.
  Note: Done 2026-12-15: vgpu 0.6.0 and @webgpu/types 0.1.74 pinned in packages/web; npm ls shows one vgpu and no three; typecheck passes. The licence listing for the wallpaper bundle comes with its build in T019 (shell-licenses.ts is the worker's plugin and is reused there).
- [X] T004 [P] Add this feature's words. To `packages/web/src/site-text.ts` (the `os` script): `os.views.settings` "Settings", the menu bar's `siteMenuItems.settings` "Settings…". To a new `packages/web/src/apps/settings/settings-text.ts` (the bundle only): every other word of contracts/settings-app.md's Words: the sections Appearance, Accessibility, Data and About; the presets' names Graphite, Ocean, Ember, Forest and Violet; the control labels and values ("Moving wallpaper", "Follow system", "Always reduce", "Reduced by your system", "Solid", "Default", "Larger", "Largest"); the reasons "Turned off because motion is reduced." and "This browser can't draw the moving wallpaper."; the Data lines, "nothing saved" and the line that none of it leaves the device; both dialogs; the not-kept notice; "Settings couldn't load." and its Try again; the announcement `Theme: {name}`. Update `packages/web/test/shell/site-text.test.ts` and `packages/web/test/site-text.test.ts` if they list the words. Words the signed design changes are updated by T012.
  Note: Done 2026-12-15 from the signed Site text table (wireframes.md). The loader's failure line is siteText.settings.failed in the os script, as Files' is, and its Try again reuses siteText.files.tryAgain.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The audited token list, the design gate, then what every story reads

**⚠️ CRITICAL**: No user story work can begin until T012 has confirmed the design gate and T013 to T019 are done.

- [X] T005 Audit the shell-side accent tokens (research R2, contracts/palettes.md): for each of `color.wallpaper-glow`, `color.wallpaper-glow-second`, `color.shell-accent`, `color.focus-shell`, `color.terminal-selection`, `color.terminal-selection-text`, `color.code.selection`, `color.playground.primary`, `color.playground.primary-text`, and for `color.focus`, `color.selection`, `color.selection-text`, `color.text.accent`, `color.link-underline` and `color.pocket-key-accent`, read every use in `packages/web/src` (styles, `data` attributes, inline styles, the CV page and print styles) and decide: swapped by a preset, or kept because `/cv`, the CV app's print view or a light surface uses it (FR-011, FR-018). Write the result as the table in contracts/palettes.md, one row each with its uses. A token used by the dark shell as an accent and missing from the list is added to the table.
  Note: Done 2026-12-15: the audited table is in contracts/palettes.md. color.selection, color.selection-text and color.pocket-key-accent are dark-shell accents but have no signed per-preset value, so they stay Graphite's in every preset until the owner signs four colours for them.
- [X] T006 [P] Wireframes in `specs/012-settings/design/wireframes.md`, per shell, with a Site text table (Constitution II): each section of Settings (desktop sidebar, phone grouped list with its Back control); the picker with one preset selected; the Moving wallpaper switch on, off, and disabled with each reason (reduced motion, no graphics); Motion "Reduced by your system"; the Reset my files and Reset settings dialogs; the not-kept notice; the loader's failure line; the menu bar's site menu with "Settings…"; Settings' icon in the dock and on the home screen. Covers the spec's Design section.
- [X] T007 Interim local mockup in `specs/012-settings/design/mockup/` (the constitution's interim provision): a static HTML and CSS page, reading the site's tokens, that shows both shells in each of the five presets with Settings open, including the picker's thumbnails. The mockup proposes the four non-Graphite presets' glow and accent colours (Ocean cyan and deep blue, Ember orange and rose, Forest green and lime, Violet purple and magenta), which T013's token values follow. Run the contrast pairs of contracts/palettes.md by hand against the proposals before showing them.
- [X] T008 [P] Render PNG exports of the mockup into `specs/012-settings/design/exports/` at every width the gate needs (desktop 1440 and a narrow desktop, phone 390): each shell in each preset, the picker, each state of T006, and the icon, named as 010's exports are (`desktop-NN-…-1440.png`, `phone-NN-…-390.png`). Write `design/README.md` with the table of boards, the `data-req` it covers, and the design's own tokens (T010).
- [X] T009 The spike's prototype, tidied for the owner to run in `specs/012-settings/design/prototype/README.md` (still throwaway and still outside the product code): both the ball motion (drift, pointer push, mirror, keep-out zone, bouncing walls) and the theme change between all five presets, with the physics constants of T001 and the 600 ms duration, in a WebGPU browser. Say in the README how to run it and what to look for (FR-020, FR-031 to FR-036), as the spec's Design section asks the owner to review the motion running.
- [X] T010 [P] Settings' icon: the site's own, distinct from the other icons in shape and colour (Constitution IX), at the dock's and the home screen's sizes, in `specs/012-settings/design/exports/` and as `packages/web/src/apps/settings/SettingsIcon.tsx` once T012 passes. List the design's new tokens in `design/README.md` as 010's did: the icon's colours, the window's width, height, margin and offset, the sidebar's width, the picker's thumbnail size, the dialog's width, the touch row.
- [X] T011 **OWNER**: review the wireframes, the exports and the running prototype, and sign `specs/012-settings/design/review.md`, naming the mockup version and the date (Constitution II). It states that the mockup is an interim local one (the interim provision) and records the five presets' colours as signed. Under the interim provision on deferred manual checks the prototype's feel may be the owner's by-hand check, but the sign-off needs it. Mark `BLOCKED:` until signed.
- [X] T012 Confirm the design gate: `specs/012-settings/design/` has `wireframes.md`, the exports, `review.md` signed, and the prototype's README (Constitution II; the Penpot link is not needed for an interim local mockup until the provision ends). Update `settings-text.ts` and `site-text.ts` (T004) to the signed Site text, verbatim, and plan.md's Design line to link `review.md`. **No UI task starts before this.** Then change plan.md's Constitution Check row II from Pending to Pass.
- [X] T013 Token export (research R2, contracts/palettes.md): in Penpot (start it as the project notes say) or, if it can't be reached, by hand in Penpot's own form as the interim provision allows, add the theme group `palette` with themes `graphite`, `ocean`, `ember`, `forest` and `violet`, and the sets `palette-graphite` to `palette-violet` after `light` in `tokenSetOrder`, each defining exactly the audited tokens of T005 and nothing else, with the colours the owner signed in T011; `palette-graphite` holds today's values byte for byte. `activeThemes` becomes `mode/light` and `palette/graphite`. Add the design's own tokens of T010 and `motion.duration.theme` = `"600ms"` to `packages/tokens/motion/tokens.json`. Run `npm run token-output` and confirm `git diff packages/tokens/src/tokens.generated.css` shows no change to today's active values (only the design's new tokens), then `npm run token-check` exits 0. Update `packages/tokens/test/` if a test counts tokens.
  Note: Done 2026-12-15 by hand in Penpot's form (interim provision): the 9 audited tokens moved from light into palette-graphite byte for byte; four preset sets with the signed colours; the design's sizes and icon colours (base pewter, iron); motion.duration.theme 600ms. tokens.generated.css changes only by the new tokens; token-check passes. The site's build keeps only the active combination in the scripts (scripts/active-tokens.ts), or the os script would carry the other four presets' every value.
- [X] T014 [P] `packages/web/src/settings/core.ts` (research R7, contracts/keeping.md, data-model.md Settings): the names and defaults, `parseSettings(raw: string | null): Settings` that never throws: returns the defaults for `null`, unparseable text, a non-object, or a `format` other than `1`; otherwise each field alone, a value outside its list becoming that field's default. The fields and defaults are exactly: `palette` in `graphite` | `ocean` | `ember` | `forest` | `violet`, default `graphite`; `wallpaper` in `moving` | `still`, default `moving`; `motion` in `system` | `reduce`, default `system`; `transparency` in `system` | `solid`, default `system`; `text` in `default` | `larger` | `largest`, default `default`; `format` `1`. Fast test `packages/web/test/settings/unit/settings-core.test.ts`, covers 012-settings-FR-066: damaged text, a wrong `format`, one unknown field with the others kept, and a missing key each give exactly the expected object.
- [X] T015 [P] os-core (research R13): `settings` in `ViewId` (`packages/os-core/src/`), the reducer's window placement for it as Files' is placed with the design's size, margin and offset as metrics, `OpenView` in `packages/web/src/apps/index.ts` and `isView` in `packages/web/src/os/Os.tsx`. Extend `packages/os-core/test/reducer.test.ts`: Settings opens, comes to the front and closes as another app's window, one window only.
- [X] T016 The inline script (research R3, contracts/keeping.md): `packages/web/src/settings/boot.ts` reads `cv-settings` inside `try`, calls `parseSettings`, and sets `data-palette`, `data-wallpaper`, `data-motion`, `data-transparency` and `data-text` on `<html>`, all five always. Bundle `core.ts` and `boot.ts` into one IIFE string at build, and have `packages/web/src/pages/ShellPage.tsx` put it in the root's `<head>` beside the `data-shell` script. Not on `/cv`, `/404` or other pages. Add a build check in `packages/web/scripts/build-site.ts`: the inline script is at most **0.6 KB** and `index.html` still holds the `data-shell` script (extend `checkShellPage`).
  Note: Done 2026-12-15: the inline script is 591 bytes (BOOT_BUDGET 600), in the same <script> as the data-shell picker, on / only.
- [X] T017 Derived CSS (research R4, R6, contracts/palettes.md): `packages/web/scripts/palette-css.ts` reads `packages/tokens/src/tokens.generated.ts` and writes into the site's stylesheet one `@property` per swapped colour (`syntax: '<color>'`, `inherits: true`, `initial-value` Graphite's), `:root[data-ready] { transition: … }` for them with `var(--token-motion-duration-theme)` and `var(--token-motion-easing-standard)`, `:root[data-palette="ocean"|"ember"|"forest"|"violet"] { … }` holding only the tokens that differ from Graphite's, and `:root[data-text="larger"|"largest"]` scaling every typography token's font size by 1.15 and 1.30 with `calc`. Wire it into `packages/web/vite.config.ts` and `build-site.ts` for the shells' stylesheet only: `/cv`'s stylesheet doesn't get these rules. Fast test `packages/web/test/settings/unit/derived-css.test.ts`, covers 012-settings-FR-012 and FR-052: regenerating from `tokens.generated.ts` equals the committed output, and each of the five combinations' values appear under their attribute.
  Note: Done 2026-12-15: the CSS is committed as packages/web/src/styles/palettes.generated.css (node packages/web/scripts/palette-css.ts writes it), imported by os.css only; the build fails when it is stale. Text sizes scale every font.size token and every typography font size, since the shells read --token-font-size-* directly too. The FR-052 half of the test is text-rules.test.ts (T066).
- [X] T018 Motion and transparency twins (research R8): a Lightning CSS visitor `packages/web/scripts/motion-twins.ts`, beside `containerBreakpoints` in `vite.config.ts`, that copies each `@media (prefers-reduced-motion: reduce)` rule with every selector prefixed by `:root[data-motion="reduce"]` and each `@media (prefers-reduced-transparency: reduce)` rule with `:root[data-transparency="solid"]`; a shared `reducedMotion()` in `packages/web/src/os/motion.ts` that is true for the media query or `data-motion="reduce"`, read by `os/motion.ts` and `inspector/transition.ts` in place of their own `matchMedia`; the Playground's editor and Monaco's own checks audited and, where they read the media query, pointed at `reducedMotion()` too. Fast test `packages/web/test/settings/unit/twins.test.ts`, covers 012-settings-FR-050 and FR-051: every `prefers-reduced-motion` and `prefers-reduced-transparency` rule in the built site's stylesheets has its twin (the 5 and 3 rules found today, and any added later), and `reducedMotion()` is true under either source.
  Note: Done 2026-12-15: no-preference rules (the Terminal's cursor, the pocket's keys) are scoped to :root:not([data-motion=reduce]) rather than twinned. Monaco and the Playground hold no matchMedia of their own; editor.css's reduce rule and its twin cover Monaco's animations.
- [X] T019 Build wiring (research R1, R9, plan Constraints) in `packages/web/scripts/build-site.ts`: two more bundles, `settings-<hash>.js` (entry `src/apps/settings/bundle.tsx`) and `wallpaper-<hash>.js` (entry `src/wallpaper/bundle.ts`, with vgpu's Vite loader for `.wgsl`), each one ES module file with no static import, their style sheet, `BUNDLE_SCRIPT` and the checks widened to the new names, `#os`'s `data-settings`, `data-settings-style` and `data-wallpaper-bundle`, both listed for the service worker's precache (004), and a check that the wallpaper bundle is at most **40,000 bytes** gzipped and holds none of vgpu's Node adapter, MCP server, `zod`, `pngjs` or `pixelmatch`. Add placeholder entries so the build passes before US1 and US2 fill them; `packages/web/test/build.test.ts` covers the checks.
  Note: Done 2026-12-15 with the wallpaper ceiling at 60,000 B (the owner's raise, not 40,000). OS_BUDGET provisionally at the owner's cap 158,748 (measured 156,889 after Phase 2); T034 sets the final value. The wallpaper bundle has its own license file, as the program bundle does.

**Checkpoint**: The design is signed, the five presets resolve, the page carries the settings as attributes before first paint, the CSS and the twins exist, and the bundles build.

---

## Phase 3: User Story 1 - Choose a theme and watch the site change (Priority: P1) 🎯 MVP

**Goal**: Settings opens from the dock, the home screen and the menu bar; the five presets, chosen in a picker, change the whole site smoothly; the choice is kept, applied before the first paint and followed by other tabs.

**Independent Test**: Open Settings, choose each preset and confirm the accents and glows change together and smoothly; reload and confirm the first paint is in the chosen preset; with reduced motion, confirm the change is instant; open `/cv` and confirm it is unchanged.

### Tests for User Story 1 (REQUIRED) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T020 [P] [US1] Fast test `packages/web/test/settings/unit/presets.test.ts`, covers 012-settings-FR-010 and FR-011: reading `tokens.generated.ts`, there are exactly the five presets in the order Graphite, Ocean, Ember, Forest, Violet, Graphite is active, and each `palette-<name>` set defines exactly the audited tokens of T005 (no more, no fewer); `packages/tokens/test/` or `test/tokens.test.ts` covers FR-021: `motion.duration.theme` exists as `600ms` and the derived CSS reads it, with no literal duration.
- [X] T021 [P] [US1] Fast test `packages/web/test/settings/unit/palettes.test.ts`, covers 012-settings-FR-013 and FR-044: for every preset, every pair of contracts/palettes.md's contrast table at its ratio (4.5:1 text, 3:1 controls, focus and graphics), with the pair's colours read from `tokens.generated.ts`, including the menu bar and dock text over the brightest part of the wallpaper (the glow at its highest alpha over `color.wallpaper`); a failing pair fails the test naming the preset, the pair and the ratio, shown by a deliberately failing fixture.
- [X] T022 [P] [US1] Browser test `packages/web/test/settings/first-paint.test.ts`, covers 012-settings-FR-016 and FR-053 (the preset part): with `cv-settings` seeded to `ocean`, the root's `data-palette` is `ocean` when the first body is painted and the computed `--token-color-wallpaper-glow` is Ocean's, with no frame in Graphite's (a MutationObserver from an init script records the attribute at each paint); a throwing `localStorage` and a damaged value give Graphite and no error.
- [X] T023 [P] [US1] Browser test `packages/web/test/settings/transition.test.ts`, covers 012-settings-FR-020, FR-022, FR-023 and FR-024: choosing Ocean samples the computed colour of every swapped token every frame, each between its old and new value and ending exactly new after 600 ms give or take 100 (SC-004); a second choice made halfway turns from the shown colours with no jump; no animation runs on first load, hydration, a shell switch or the stored apply; Reset settings animates; under the system's reduced-motion emulation and under `data-motion="reduce"` the change ends in one frame (SC-004).
- [X] T024 [P] [US1] Browser test `packages/web/test/settings/theme.test.ts`, covers 012-settings-FR-015, FR-017, FR-025 and FR-026 and `picker.test.ts` covers FR-014: choosing a preset changes the shell, an open CV window, an open Terminal and the Playground's editor without a reload or lost state, in both shells; the still wallpaper's glows are the preset's colours; focus stays on the radio and "Theme: Ocean" is announced once; the picker shows five thumbnails at the start positions, selected by more than colour, with no motion in them.
  Note: Done 2026-12-15. The Terminal's selection is read through `::selection`; the editor's through Monaco's `--vscode-` variables. Settings' window and its sections, picker and switch pass in both shells.
- [X] T025 [P] [US1] Browser test `packages/web/test/settings/cv-page.test.ts`, covers 012-settings-FR-018: `/cv`'s computed colours are the same for all five presets and it reads in full with JavaScript off.
- [X] T026 [P] [US1] Browser tests `packages/web/test/settings/app.test.ts` (covers 012-settings-FR-001: dock and home-screen order, opens, front, minimize, close, one window on desktop, full screen on phones; `first-load.test.ts`: no `settings-` request before it is opened, by resource timing), `menu.test.ts` (FR-002: "Settings…" beside "About this site", opens it or brings it forward), `sections.test.ts` (FR-003: the four sections in order, the sidebar on desktop, the grouped list with Back on phones, none of the left-out controls) and `about.test.ts` (FR-004: the name, `/cv` and repository links, the build, Show specs).
- [X] T027 [P] [US1] Browser tests `packages/web/test/settings/keeping.test.ts`, covers 012-settings-FR-016, FR-063 and FR-066: the choice survives a reload and a new context, a throwing storage keeps the choice for the visit and shows the not-kept notice in Settings only, and shows it only then; `tabs.test.ts` covers FR-064: a change in one tab is seen in the other within 2 s, last write wins; `requests.test.ts` covers FR-065: with every setting changed, no request's URL, headers or body holds a setting value (SC-010).
- [X] T028 [P] [US1] Fast test `packages/web/test/settings/unit/store.test.ts`, covers 012-settings-FR-016, FR-063 and FR-064, with only the storage and its events faked: `set` writes the whole record to `cv-settings` and applies the five attributes, a throwing write puts the old value back, keeps the choice in memory, applies it for the visit and makes `kept()` false; `reset` removes the key and applies the defaults; a `storage` event for `cv-settings` from another tab applies and notifies subscribers, and a damaged event value gives the defaults.

### Implementation for User Story 1

- [X] T029 [US1] Settings' declaration `packages/web/src/apps/settings/app.tsx`, `SettingsIcon.tsx` (T010's icon), `loader.tsx` and the starter's place in the list `packages/web/src/apps/index.ts` (`APPS` gains `settingsApp` after Files); widen `loadBundle` in `packages/web/src/apps/files/loader.tsx` to `'files' | 'picker' | 'settings'` (research R13) and share, not copy; the menu bar's "Settings…" in `packages/web/src/shells/desktop/MenuBar.tsx` dispatching `{ type: 'open', view: 'settings' }` below "About this site". `data-req` per contracts/settings-app.md. Covers 012-settings-FR-001 and FR-002; measure the `os` script and record it in T034.
  Note: Done 2026-12-15: APPS gains settingsApp after Files; loadBundle widened to 'settings' and the host is Files' (SettingsHost = FilesHost); the menu item dispatches open settings. packages/web/test/playground/app.test.ts still lists four dock names and needs Settings added.
- [X] T030 [US1] The bundle `packages/web/src/apps/settings/bundle.tsx` (`mount(host)` per contracts/settings-app.md) and the window `Settings.tsx` with the section list, `settings.css` (tokens only): a sidebar on desktop, the grouped list with a Back control on phones, the failure line "Settings couldn't load." with Try again. Covers 012-settings-FR-003.
  Note: Done 2026-12-15: the window reuses Files' look (root class 'files settings', files.css compiled into the bundle, Files' Frame dialog). All four sections are built: Accessibility (T067) and Data with both resets (T074 to T076) are in place but not yet ticked, as their stories' tests aren't written.
- [X] T031 [US1] The store `packages/web/src/apps/settings/store.ts` (contracts/keeping.md): `get`, `set(patch)` writing the whole record to `cv-settings` and putting the old value back if the write throws, `reset()` removing the key, `subscribe`, `kept()`; `set` and `reset` apply the five attributes after the write attempt; a `storage` listener applies another tab's change within 2 s; the same applying is done, for a tab where Settings was never opened, by a small `storage` listener in the starter in the `os` script using the shared `parseSettings`. Covers 012-settings-FR-016, FR-063, FR-064 and FR-065 (no request: it makes none).
- [X] T032 [US1] `data-ready` after first paint: in `packages/web/src/os/Os.tsx`'s first effect set `document.documentElement.dataset.ready = ''`, so the root's `transition` (T017) applies only to later changes (FR-022). Announce "Theme: {name}" through `packages/web/src/os/announce.ts` when the picker changes the preset (FR-025).
- [X] T033 [US1] The Appearance section's picker `packages/web/src/apps/settings/Picker.tsx` and `Appearance.tsx`: a `role="radiogroup"` named "Theme" of five `role="radio"` buttons, roving tabindex, Arrow keys move and select, Home and End go to the first and last, each with its name, a thumbnail (the preset's glows at their start positions and a small window in its accent, drawn from the tokens under `data-palette` scoped to the thumbnail, not animated) and a ring and a check when selected. Covers 012-settings-FR-010, FR-014 and FR-015.
- [X] T034 [US1] Measure the `os` script after T029 to T032 (`npm run build`) and set `OS_BUDGET` in `packages/web/scripts/build-site.ts` to the measurement plus the headroom the owner has given before, **never above 158,748**, with a comment naming spec Session 2026-12-15, the size measured and why, as 010's did. Past 158,748, mark `BLOCKED:` for the owner and move logic into the Settings bundle first.
  Note: Measured 2026-12-15: 157,848 B after US1, 900 under the owner's cap. The wallpaper's host and starter (T053) still go in the os script, so OS_BUDGET stays at the cap, 158,748, with the measurement in its comment; T053 measures again and sets the final value, never above the cap.
- [X] T035 [US1] The still wallpaper uses the preset (FR-017): both shells' glow gradients (`packages/web/src/shells/desktop/desktop.css`, `packages/web/src/shells/mobile/mobile.css`) read `--token-color-wallpaper-glow` and `--token-color-wallpaper-glow-second`, as they do, and now sit in one custom property so the wallpaper starter can hide them (research R9); no literal colour.
  Note: Done 2026-12-15: both shells hold the two glows in `--shell-glows`, read by the background, so the starter can hide them.
- [X] T036 [US1] The shells take the accent tokens without change to their rules (FR-015, FR-026): check that the Terminal's selection, the code selection, the Playground's primary button, the shell accent and the focus ring all read the audited tokens through `var(--token-…)` and fix any literal or hard-coded copy T005 found.
  Note: Done 2026-12-15: the shells, the Terminal and the Playground's CSS read the audited tokens already. Monaco's theme took literal values in script, so editor.css now points Monaco's variables for the selection and focus colours at the tokens: the editor follows a preset and its 600 ms change with no new theme in script, and no byte in the os script.
- [X] T037 [US1] The About section `packages/web/src/apps/settings/About.tsx` (FR-004): the site name from `siteName(resume)`, links to `/cv` and the repository from `siteData`, the build the site is running, and "Show specs" as every app has it (007 FR-001); nothing hardcoded (Constitution IV).
- [X] T038 [US1] Make T020 to T027 pass; run `npm run verify` and fix what it reports. Under `/cv`, confirm by `git diff` that no `/cv` stylesheet, page or print rule changed.
  Note: Done 2026-12-15: T020 to T028 pass; typecheck, content-check and token-check pass. `npm run verify` stops at traceability on the 16 FRs of US2 to US5 that have no test yet (expected until T093). It also found a bug fixed here: Accessibility's Motion choice rendered nothing when the system didn't reduce motion (`false ?? …`). `git diff main` shows no change to a /cv stylesheet, page or print rule (Document.tsx only widens PageAssets' type; os.css and palettes.generated.css are the shells' only).
- [ ] T039 [US1] Measure a theme change with four windows open (CV, Terminal, Files, Playground) in a real Chromium on this machine and in the in-app browser: the long-task API reports no task over 50 ms during the 600 ms, and the frame rate holds (plan Performance Goals, research R5 risk). If it fails, apply R5's fallback (register and re-declare only the root-level properties per component) and record the measurement in plan.md's Technical Context.
  BLOCKED: the measurement asks for the in-app browser and a by-hand run with four windows open; an unattended run can't do it. Deferred to the final multi-spec testing phase under the interim provision on deferred manual checks, with T100.
- [ ] T040 [US1] Record the US1 result: the quickstart's Scenario 1 run by hand in both shells, in this task's note.
  BLOCKED: quickstart Scenario 1 by hand in both shells: a manual check, deferred under the interim provision on deferred manual checks to the final testing phase (T100).

**Checkpoint**: User Story 1 is functional on its own: Settings opens, the themes change smoothly, are kept, applied before first paint and followed by other tabs, and `/cv` is untouched.

---

## Phase 4: User Story 2 - A moving wallpaper that feels like water (Priority: P2)

**Goal**: The switch turns the two glows into two mirrored balls that drift, are pushed by the pointer, stay apart and on screen, and follow the theme change, with the still wallpaper whenever motion is reduced or the browser can't draw them.

**Independent Test**: Turn the switch on and move the pointer around a ball; sample the two balls' positions over a minute and confirm they stay mirrored, apart and on screen; turn on reduced motion and confirm nothing moves; in a browser without WebGPU confirm the still wallpaper and the reason.

### Tests for User Story 2 (REQUIRED) ⚠️

- [X] T041 [P] [US2] Fast test `packages/web/test/settings/unit/physics.test.ts`, covers 012-settings-FR-031, FR-033, FR-035, FR-036 and FR-037 (SC-005): `create` and `step` for one simulated hour at random `dt` up to 0.05 s with pointers pushing from the four sides and the corners; after every step the two balls' offsets from the centre sum to zero within 1 CSS px, both centres are inside the screen, each is at least the keep-out radius from the centre, and the speed is under 0.25 shorter sides per second; a push to the right moves ball B left by the same amount, and a push down moves it up; with no pointer the speed is never exactly zero for 10 s and never changes by more than the damping allows in one step; `resize` rescales the pair and neither ends off screen.
  Note: Done 2026-12-15: an hour at random dt in two screens, a mirrored push, idle drift within the damping, a capped late frame, resizes; passing.
- [X] T042 [P] [US2] Fast test `packages/web/test/settings/unit/renderer.test.ts`, covers 012-settings-FR-031, FR-040, FR-041 and FR-044 (the loop): with vgpu's mock adapter, `renderer.ts` writes the mirrored uniforms every frame, writes nothing while paused (hidden or covered) and resumes without a jump (the first `dt` clamped), releases everything on `stop()`, and a lost device calls `onLost` and leaves `unavailable`.
  Note: Done 2026-12-15 on vgpu/mock with a stand-in WebGPU canvas context and a manual frame queue; the mock never loses its device, so the test settles the device's `lost` itself. vitest.config.ts loads vgpu's wgsl plugin for it.
- [ ] T043 [P] [US2] Browser test `packages/web/test/settings/wallpaper.test.ts`, covers 012-settings-FR-030, FR-032, FR-037, FR-038 and FR-039: the still glows are mirrored about the centre and the first moving frame equals the still one (pixel-sampled at the glow centres); the switch on shows the canvas and off hides it and shows the glows; rotation keeps the mirror; nothing outside the wallpaper changes with the balls; under reduced motion (the system's or Always reduce) the wallpaper is still, the switch is off, disabled and says why, and the visitor's choice is kept so lifting the reduction brings the movement back (SC-006).
  BLOCKED: the pixel part (first moving frame equals the still one, switch on shows the canvas, rotation) needs a WebGPU adapter, which headless Chromium lacks; wallpaper.test.ts covers the mirrored still glows, the switch's place and default, the host's place, and FR-039. The rest is the owner's by-hand check with T100.
  Update (T125): on vgpu's mock adapter, wallpaper.test.ts now also checks that the first moving frame's centres are the still glows' (with nothing kept and at a kept session place), that the switch on makes the host live with one canvas and off removes both, and that a resize keeps the mirror on screen. Left by hand (T100): the pixel part, the shader's falloff against the CSS, and a real phone's rotation.
- [X] T044 [P] [US2] Browser test `packages/web/test/settings/fallback.test.ts`, covers 012-settings-FR-040 (SC-009): in headless Chromium, which has no WebGPU, the still wallpaper shows, the switch is disabled with "This browser can't draw the moving wallpaper.", no error appears anywhere, nothing else changes and no `wallpaper-` request is made.
- [X] T045 [P] [US2] Browser test `packages/web/test/settings/pointer.test.ts`, covers 012-settings-FR-034: the canvas takes no pointer or touch event (clicks, drags and scrolls reach the elements under it as without it); a finger drag on the phone shell reacts as a pointer and the home screen's own gestures still work. Under headless Chromium with no WebGPU this runs against the host and the physics' inputs, so it asserts the listeners and `pointer-events: none`.
- [X] T046 [P] [US2] Browser test `packages/web/test/settings/first-load-wallpaper.test.ts`, covers 012-settings-FR-042 (SC-008): no `wallpaper-` request before the shell is ready, none when the choice is `still`, when motion is reduced, when forced colors are on or when there is no `navigator.gpu`; `build.test.ts` fails a wallpaper bundle over 40,000 B gzipped.
  Note: Done 2026-12-15: a stand-in adapter shows the allowed request after the shell is ready; none when still, reduced (either way), forced colors or no adapter. build.test.ts checks the 60,000 B ceiling (the owner's raise) and now counts four computed imports in the os script.
- [X] T047 [P] [US2] Browser test `packages/web/test/settings/forced-colors.test.ts`, covers 012-settings-FR-043: with forced colors emulated no wallpaper is drawn and nothing is loaded; `packages/web/test/accessibility.test.ts` (extended): the host is `aria-hidden` and not focusable.
- [X] T048 [P] [US2] Browser test `packages/web/test/settings/transition-wallpaper.test.ts`, covers 012-settings-FR-020 (the wallpaper's part) with the mock adapter injected: during a theme change the uniforms' colours equal the root's computed `--token-color-wallpaper-glow` and `-second` each frame and end exactly on the new preset's.
  Done by T122 (the earlier blocker, kept for the record: injecting vgpu's mock adapter into the built page needs a test hook in the bundle, which the plan doesn't have; the colour following is in bundle.ts (read each frame between transitionrun and transitionend) and is checked by hand with T100.)

### Implementation for User Story 2

- [X] T049 [P] [US2] `packages/web/src/wallpaper/physics.ts` (contracts/wallpaper.md): the pure mirrored body: `create`, `step`, `balls` (B is `centre * 2 - A`, so FR-031 can't be violated), `resize`; ambient drift from smooth noise of time, a lagged low-pass pointer push with a falloff, a keep-out repulsion plus projection, wall reflection with restitution below 1, heavy linear damping and the speed cap of 0.25 shorter sides per second applied last, with `dt` clamped to 0.05 s and the constants T001 fixed. No framework, no DOM, no vgpu import. Covers 012-settings-FR-031, FR-033, FR-035, FR-036 and FR-037.
  Note: Done 2026-12-15: the prototype's physics in TypeScript, with a maxStep of 0.05 s and the signed constants.
- [X] T050 [P] [US2] `packages/web/src/wallpaper/wallpaper.wgsl`: one fragment shader with uniforms for the two centres, radius, two premultiplied colours and the canvas size, whose falloff matches the CSS `radial-gradient(<size.wallpaper-glow> at <p>, <glow>, transparent 62%)` at the start positions; the balls are added; the output is premultiplied so the canvas is transparent where there is no glow (FR-032).
- [X] T051 [US2] `packages/web/src/wallpaper/renderer.ts`, the only file that imports vgpu (contracts/wallpaper.md): `start(canvas)` with `init`, `surface` at a quarter of the screen (the pixel ratio clamped), `effect` and `frameLoop`; `setBalls`, `setColours`, `pause`, `resume`, `stop`, `onLost`; a rejected `init`, a missing adapter or a lost device is `unavailable`, never a thrown error to the page. Covers 012-settings-FR-040 and FR-041.
  Note: Done 2026-12-15: renderer.ts, the only vgpu import; a refused init gives null, a lost device stops the loop and calls onLost.
- [X] T052 [US2] `packages/web/src/wallpaper/bundle.ts` (the lazy entry): `start(host, { signal })` creates the canvas in the host, wires the physics, the renderer and the pointer listeners (passive `pointermove`, `pointerdown`, `pointerup`, `pointercancel`, `pointerleave` on `window`; a mouse counts whenever it moves, touch and pen while in contact), `visibilitychange` pause and resume, a `MutationObserver` for the phone's `data-covered`, a resize and rotation handler calling `resize`, and the theme-change colour reading: on `transitionrun` of a glow colour read each frame the root's computed `--token-color-wallpaper-glow` and `-second` as the shader's colours until `transitionend` or `transitioncancel` (research R5). Covers 012-settings-FR-034, FR-037, FR-041 and FR-020's wallpaper part.
  Note: Done 2026-12-15: bundle.ts; wallpaper bundle 52,161 B gzipped (ceiling 60,000).
- [X] T053 [US2] The host element and the starter in the `os` script (research R1, R9): `<div class="wallpaper" aria-hidden="true">` as the first child of each shell root in `packages/web/src/shells/desktop/Desktop.tsx` and `packages/web/src/shells/mobile/Mobile.tsx`, positioned over the shell's background and under everything else with `pointer-events: none` (CSS in the shells' sheets); `packages/web/src/wallpaper/start.ts` (about 0.4 KB) decides after `data-ready`: `data-wallpaper="moving"` and not `reducedMotion()` and not forced colors and `'gpu' in navigator`, then imports `#os`'s `data-wallpaper-bundle` once; re-evaluated by a `MutationObserver` on `<html>`, the media queries' change events and the `storage` listener of T031; a failure marks `data-wallpaper-available="false"` and there is no retry within the visit. Covers 012-settings-FR-040, FR-042 and FR-043.
  Note: Done 2026-12-15: the host is the first child of `.desktop` and of `.home` (the element that holds the phone's glows), z-index -1 in their stacking context; start.ts asks navigator.gpu.requestAdapter() before importing, so a browser with WebGPU but no adapter (headless Chromium) loads nothing. os script 158,291 B; OS_BUDGET 158,463 (that plus 172), under the cap; 005's twelve-apps grid fixture was not re-run at this value (run it).
- [X] T054 [US2] The still wallpaper's mirrored glows (FR-032): move the two glows in `desktop.css` and `mobile.css` from `18% 12%` and `88% 86%` to positions opposite each other about the centre (the first stays at `18% 12%`, the second becomes `82% 88%`), and set the same start positions in the shader's start state; the design's mockup shows the shift. A small adjustment would be recorded in `docs/backlog.md`, but Settings hasn't shipped, so the design's mockup (T007) already shows it.
- [X] T055 [US2] The cross-fade (research R9): when the bundle has drawn its first frame the starter sets `data-wallpaper-live` on the host, which fades the canvas in over `motion.duration.theme` and then hides the glow layers; turning the wallpaper off reverses it, then `stop()`; both are instant under reduced motion. The first moving frame equals the still one (FR-032, FR-042).
  Note: Done 2026-12-15: data-wallpaper-live fades the host in over the glows, which go after the theme duration (`--shell-glows` with allow-discrete); off brings them back at once under the fading canvas. Untested in a browser with an adapter (T100).
- [X] T056 [US2] The phone shell's `data-covered` (FR-041): `packages/web/src/shells/mobile/Mobile.tsx` sets it on its root while a full-screen app is open; the wallpaper pauses and resumes through it.
- [X] T057 [US2] The Moving wallpaper switch in `packages/web/src/apps/settings/Appearance.tsx`: a `role="switch"`, on by default, below the picker; when it can't be on it is `aria-disabled="true"` with `aria-describedby` naming the reason: "Turned off because motion is reduced." (the system's or Always reduce) or "This browser can't draw the moving wallpaper." (`data-wallpaper-available="false"`); its stored value is kept either way (FR-030, FR-039, FR-040).
  Note: Done 2026-12-15 (built in T030's pass): the switch with aria-disabled and the reason.
- [X] T058 [US2] Contrast over the balls (FR-044): confirm T021's pairs hold for the menu bar, the dock, the windows' title bars and the home screen's labels over the brightest ball in every preset; where a pair fails, adjust the glow's alpha in the preset's set or the bar's own surface (tokens only) and re-run T021.
  Note: Done 2026-12-15: the balls are drawn in the glows' own colours and alpha, so their brightest point is the still glow's, which T021 already checks under the menu bar and dock in every preset; nothing to adjust.
- [X] T059 [US2] Make T041 to T048 pass; run `npm run verify`.
  Note: Done 2026-12-15: T041, T042, T044 to T047 and the part of T043 headless Chromium can run pass (43 browser tests with build.test.ts, shell/home and shell/dock); typecheck and token-check pass; verify stops at traceability on the FRs of US3 to US5, as expected until T093.
- [ ] T060 [US2] Measure the moving wallpaper in a real WebGPU browser on this machine: the frame rate on desktop, the cost at quarter resolution, the wallpaper bundle's gzipped size (at most 40,000 B) and that the root's first load makes no `wallpaper-` request before the shell is ready. Record it in plan.md's Technical Context. Lighthouse runs without WebGPU, so it measures the still path (research R12).
  BLOCKED: a real WebGPU browser on this machine, by hand: deferred to the final testing phase under the interim provision on deferred manual checks. Measured so far: wallpaper bundle 52,161 B gzipped.
- [ ] T061 [US2] Record the US2 result: the quickstart's Scenario 2 run by hand, including on a phone or the mobile preset, in this task's note (the by-hand feel check is deferred under the interim provision on manual checks, with the owner's prototype review in T011).
  BLOCKED: by-hand quickstart Scenario 2: deferred under the interim provision on deferred manual checks (T100).

**Checkpoint**: User Stories 1 and 2 both work: the balls move as the spec says, follow the theme change, and fall back to the still wallpaper without a trace.

---

## Phase 5: User Story 3 - Accessibility preferences (Priority: P3)

**Goal**: Motion, transparency and text size can be set for this site only, apply at once everywhere, and are kept.

**Independent Test**: Set each preference, confirm it changes the site at once and after a reload, and check every state at each text size with the site's accessibility checks.

### Tests for User Story 3 (REQUIRED) ⚠️

- [X] T062 [P] [US3] Browser test `packages/web/test/settings/motion.test.ts`, covers 012-settings-FR-050: Always reduce gives the shells, an app and the wallpaper the behaviour 005 FR-046 sets (window open and close fade only, no scale; the wallpaper off; the theme change instant); with the system's request emulated the control reads "Reduced by your system" and cannot be changed to allow more; `twins.test.ts` (T018) covers the twin rules.
- [X] T063 [P] [US3] Browser test `packages/web/test/settings/transparency.test.ts`, covers 012-settings-FR-051: Solid makes the dock, menus and glass surfaces solid as 005 FR-068 sets for reduced transparency, and "Follow system" follows the emulated system setting.
- [X] T064 [P] [US3] Browser test `packages/web/test/settings/text-size.test.ts`, covers 012-settings-FR-052: Larger and Largest scale the shells' and every app's text to 115% and 130% of the Default's computed sizes; at each size, at 320 CSS px and at 200% zoom nothing overlaps, is cut off or hides a control in the menu bar, the dock, the home screen, the Terminal, the Playground, Files and Settings; `/cv`'s text is unchanged.
- [X] T065 [P] [US3] Browser test `packages/web/test/settings/preferences-paint.test.ts`, covers 012-settings-FR-053: each of the three applies at once and is on the first paint of a reload (text size and transparency as T022 does for the preset).
- [X] T066 [P] [US3] Test `packages/web/test/settings/unit/text-rules.test.ts`, covers 012-settings-FR-052: the derived `:root[data-text]` rules scale every typography token with a font size and no other property.

### Implementation for User Story 3

- [X] T067 [US3] The Accessibility section `packages/web/src/apps/settings/Accessibility.tsx`: Motion ("Follow system", "Always reduce"; "Reduced by your system" and fixed when `matchMedia('(prefers-reduced-motion: reduce)')` is true, kept in step when it changes during the visit), Transparency ("Follow system", "Solid") and Text size ("Default", "Larger", "Largest"), each a labelled group of radios with the design's layout; each change goes through the store (T031) and applies at once (FR-050 to FR-053).
- [X] T068 [US3] Fix what the larger sizes break in the shells, app by app, with tokens only: fixed heights of the menu bar, dock labels, the phone's home screen labels and the apps' bars, so nothing overlaps or is cut at Largest, 320 px and 200% zoom (FR-052), using the signed design's rules for each shell at each size from T008.
  Done 2026-12-15: probed the built site at Largest against Default: desktop 1024, 1280 and 1440 px with Terminal, Files, Playground and Settings open (no overlap in the menu bar, the dock, Settings' sidebar or the apps' bars), and each app opened in each shell (1440 px desktop, 320 px phone) with the text then zoomed to 200% by the site check's `zoomText`: no text newly cut, no sideways scroll. Nothing needed fixing. text-size.test.ts keeps both in check: the 320 px home screen, and every app in both shells at Largest with 200% text zoom.
- [X] T069 [US3] Make T062 to T066 pass; run `npm run verify`.
  Done 2026-12-15: T062 to T066 pass (transparency.test.ts now picks Follow system inside the Transparency group, as Motion has one too). `npm run verify` stops at traceability until T093, so typecheck, content-check and token-check were run directly and pass.
- [ ] T070 [US3] Record the US3 result: the quickstart's Scenario 3, steps 1 and 2, by hand.
  BLOCKED: quickstart Scenario 3 steps 1 and 2 by hand: a manual check, deferred under the interim provision on deferred manual checks to the final testing phase (T100).

**Checkpoint**: User Stories 1 to 3 work: the preferences apply to the whole site and are kept.

---

## Phase 6: User Story 4 - See what the site remembers and reset it (Priority: P4)

**Goal**: Data lists what the site keeps on the device, and offers Reset my files and Reset settings, each after a confirmation.

**Independent Test**: Save a file and change a setting, open Data and confirm both are listed; reset the settings and confirm the file is still there; reset the files and confirm they are gone.

### Tests for User Story 4 (REQUIRED) ⚠️

- [X] T071 [P] [US4] Browser test `packages/web/test/settings/data.test.ts`, covers 012-settings-FR-060: with files made, Playground code saved and a preset chosen, Data lists the files with their count and size, the Playground's saved code and the settings with sizes, says "nothing saved" for each that is empty, and says none of it leaves the device.
- [X] T072 [P] [US4] Browser test `packages/web/test/settings/reset.test.ts`, covers 012-settings-FR-061 and FR-062 (SC-013): Reset my files shows Files' own dialog and does what Files' Reset my files does (every app sees the same files, the settings kept); Reset settings shows its dialog saying what returns, returns Graphite (animated), the moving wallpaper on, motion and transparency "Follow system" and Default text, and leaves the files and the Playground's code and options; cancelling either changes nothing.
- [X] T073 [P] [US4] Browser test `packages/web/test/settings/storage-off.test.ts`, covers 012-settings-FR-063 from the Data side: with storage refusing writes, Reset settings still returns the defaults for the visit and the not-kept notice shows.

### Implementation for User Story 4

- [X] T074 [US4] The Data section `packages/web/src/apps/settings/Data.tsx` (research R14): the visitor's files from the Files store (`pageFiles()`: count and the size Files' space meter shows, 010 FR-023), the Playground's `cv-playground` key's length and `cv-settings`'s length, each "nothing saved" when absent, sizes in 5 KB steps in site text, and the line that none of it leaves the device (FR-060).
  Done: sizes are Files' own `sizeText` (whole KB, the figure Files' space meter shows, 010 FR-023), as the signed design D12 shows them ("38 KB", "12 KB") rather than research R14's 5 KB steps; Settings shows its count ("5 settings"), as D12 does.
- [X] T075 [US4] Reset my files calls the Files store's reset that Files calls (010 FR-026) through `SettingsHost.files.reset`, with Files' confirmation dialog lent to the bundle (`SettingsHost.dialog`), so there is one implementation and the same words come from the same text; the settings are left alone (FR-061).
- [X] T076 [US4] Reset settings (FR-062): a dialog saying what returns; on confirm `store.reset()` removes `cv-settings` and sets the defaults' attributes through the same path as a choice, so the theme change animates back; it never touches the files or the Playground's code and options (their Reset is the Playground's own, 008 FR-080); the not-kept notice shows if the write is refused.
- [X] T077 [US4] Make T071 to T073 pass; run `npm run verify`.
  Done 2026-12-15: data, reset and storage-off tests pass; typecheck, content-check and token-check pass (`npm run verify` stops at traceability until T093).
- [ ] T078 [US4] Record the US4 result: the quickstart's Scenario 3, steps 3 to 5, by hand.
  BLOCKED: quickstart Scenario 3 steps 3 to 5 by hand: a manual check, deferred under the interim provision on deferred manual checks to the final testing phase (T100).

**Checkpoint**: User Stories 1 to 4 work: the visitor can see what the site keeps and reset it.

---

## Phase 7: User Story 5 - Use Settings with a keyboard, a screen reader or touch, offline (Priority: P5)

**Goal**: Every action in Settings can be done by keyboard, with a screen reader, by touch on a phone, and offline; everything says what it is and what it is set to.

**Independent Test**: Do every action of Settings with the keyboard alone, with a screen reader, and with touch; then turn the network off and repeat.

### Tests for User Story 5 (REQUIRED) ⚠️

- [X] T079 [P] [US5] Browser test `packages/web/test/settings/keyboard.test.ts`, covers 012-settings-FR-070: every action by keyboard alone on desktop: the sections, the picker with the arrow keys, every switch and choice, both resets and their dialogs, with focus visible throughout and returned to the control that opened a dialog.
  Done 2026-12-15: also opening by keys on the first load (focus on the heading, which the shell had left on the title: fixed in `Settings.tsx` as Files does), and the chosen preset's and a choice's focus ring measured (the preset's ring moved outside the selection ring; a choice's inset ring made a pixel thicker to keep the outline's area).
- [X] T080 [P] [US5] Browser test `packages/web/test/settings/accessibility.test.ts`, covers 012-settings-FR-071 and FR-073 (SC-011): axe finds no violation in each section in both shells, in every preset, at every text size, with the moving wallpaper on and off; roles, names and states of the radio group, the switch, the choices and the reasons are exposed (`aria-disabled`, `aria-describedby`); the page reads without horizontal scrolling from 320 CSS px and at 200% text zoom.
  Done 2026-12-15: axe clean in every section, both shells, five presets by three text sizes, switch on and off, unable with each reason, and both dialogs; Appearance and Accessibility read as aria snapshots; the switch's description is its reason. 200% text zoom on the desktop overflowed the sidebar and then the picker: the sidebar now grows with its words and the picker wraps below three columns.
- [X] T081 [P] [US5] Browser test `packages/web/test/settings/touch.test.ts`, covers 012-settings-FR-072: every action in Settings on the phone shell works with single taps on targets of at least 44 by 44 CSS pixels.
  Done 2026-12-15: found the phone switch 30 px tall and About's two links 16 px; the switch is now a 48 px target with its track drawn inside, and About's links are 48 px rows.
- [X] T082 [P] [US5] Site-check test `tools/site-check/test/settings.test.ts`, covers 012-settings-FR-073 and FR-074: the `offline` part opens Settings, chooses each preset, sets every control and runs both resets with the network off after one online visit, and finds `settings-` and `wallpaper-` cached; the `accessibility`, `keyboard` and `lighthouse` parts include Settings' states (Lighthouse's snapshot with Settings open scores 90 or more in Accessibility, Best Practices and SEO; the root's navigation runs hold 90 or more in every category on both profiles, and no more than 2 points below `main`'s, as 010's check reads it).
  Done 2026-12-15: `tools/site-check/test/settings.test.ts`: the 15 Settings states pass axe, the keyboard flow passes and a copy whose picker ignores arrows fails at its step, both profiles' snapshot pass, and a copy without the wallpaper bundle stored fails only Settings' offline lines. offline.test.ts and shell-states.test.ts list the new variants and states. The 2-points-below-`main` comparison is T098's measurement.

### Implementation for User Story 5

- [X] T083 [US5] Keyboard and focus (FR-070, research R15): the sidebar as buttons with `aria-current`, roving tabindex in the picker, a visible focus ring from the shell's token, focus returning to the opener when a dialog closes (Files' dialog component reused through the host).
  Done: the sidebar buttons, roving tabindex and dialogs were built in US1/US4; this phase fixed the focus on first open, the preset's and choices' rings, and the disabled switch's dimming, which dimmed its ring (now undimmed while focused).
- [X] T084 [US5] Names, roles and states (FR-071): the picker's radios named by the preset, the switch's `role="switch"` with its state, the disabled reasons exposed by `aria-describedby`, headings per section, and "Theme: {name}" through the announcer once.
  Done: built in US1 to US4; T080 confirms the names, roles, states and the reason's description.
- [X] T085 [US5] Touch and layout (FR-072, FR-073): the phone's rows at least 44 by 44 CSS pixels using the design's `size.settings.row-touch`, no horizontal scroll from 320 px and at 200% text zoom, in both shells.
  Done: the phone's switch and About links (T081) and the 200% zoom layout (T080).
- [X] T086 [US5] Add Settings' states to the site check: `tools/site-check/src/` parts `offline`, `accessibility`, `keyboard` and `lighthouse` open Settings, choose a preset and take the readings as Files' states do (010 R17); extend the offline part to cache and exercise `settings-` and `wallpaper-`.
  Done 2026-12-15: `shell-states.ts` gains Settings' states and driver (so the accessibility and inspector parts measure them), `keyboard.ts` `settingsKeyboardProblems` on the desktop, `lighthouse.ts` `settingsFlow` snapshots on both profiles, `offline.ts` `settingsOffline` in both shells after the visit to the root (both bundles in the worker's cache, each preset, every choice, both resets).
- [X] T087 [US5] Make T079 to T082 pass; run `npm run verify` and `npm run site-check`.
  Note: Done 2026-12-15: `npm run verify` passes on 1876642 with its `--failed` reruns (GNU bash 5 and each gnubin first on PATH), after three test fixes in 4daaff1: tokens.test.ts follows references in every preset's set, counts the shell's tokens once each and knows `motion.duration.theme`; cli.test.ts knows Settings' variants. `npm run site-check` on 4daaff1: 18 of 18 parts, no problems. The reduced-motion tests outside test/settings and test/terminal (files/layout, inspector/motion, modes, playground/motion, shell/motion) pass after the twins' `:where()` change.
- [ ] T088 [US5] Record the US5 result: the quickstart run through once with the network off after one online visit.
  BLOCKED: the quickstart run through by hand with the network off: a manual check, deferred under the interim provision on deferred manual checks to the final testing phase (T100). The site check's offline part runs Settings offline in both shells automatically (T086).

**Checkpoint**: All five user stories work.

---

## Phase 8: The amendments of 005 and 006, and the vision

**Purpose**: Constitution XI: a new feature that amends older specs records each change in them, with this feature named, in this pull request.

- [X] T089 [P] Amend `specs/005-os-shell/spec.md` (FR-080), as 010 did (a dated Session naming 012-settings): the assumption "No window, position or scroll position is remembered between visits" so the visitor's settings of this feature are kept too; the assumption "Theme and wallpaper: one theme and one wallpaper" so there are five presets and a still or moving wallpaper chosen in Settings; FR-003 so Settings is among the apps in the dock and on the home screen; FR-046 and FR-068 so a visitor "asks" for reduced motion or transparency by the system or by Settings (012 FR-050, FR-051); and the out-of-scope line "Themes, wallpapers and preferences". Each marked `Amended 2026-12-15 (012-settings)` with its old words kept, and a header line for the feature.
- [X] T090 [P] Amend `specs/006-terminal/spec.md` (FR-081): the assumption "What is remembered between visits" so the visitor's settings are kept between visits beside their files, marked `Amended 2026-12-15 (012-settings)` with its old words, and a Session answer.
- [X] T091 [P] Update `docs/vision.md`: the Settings row of the first release's table (themes as presets with accents, a moving wallpaper, motion, transparency, text size, Data) and the "What the site remembers" paragraph (the settings are kept on the device and can be reset; it said the feature that adds settings amends 005 and 006, which it now has).
- [X] T092 Test `packages/web/test/settings/unit/amendments.test.ts`, covers 012-settings-FR-080 and FR-081: 005's and 006's specs hold the amended lines marked `Amended 2026-12-15 (012-settings)` with the old words, and their Session names 012-settings; fails if a mark is missing.

---

## Phase 8b: Where the balls stop (added 2026-12-15 by the owner; amends FR-032, FR-039, FR-042)

**Purpose**: If the balls are moving and the movement is turned off, they ease to a halt and stay where they stopped; turning it on again starts from there. Contract: contracts/wallpaper.md "Where the balls stop".

- [X] T103 [P] [US2] Unit test in `packages/web/test/settings/unit/` (the physics file's test), covers 012-settings-FR-032, FR-033 and FR-042: `settle` from the speed cap, with no drift and no pointers, reaches a speed under `0.002` shorter sides per second within 2 s of simulated time, its speed never rises, the pair keeps its mirror and its keep-out zone and stays on screen throughout, and `create(world, from)` starts ball a exactly at `from` with the mirror for ball b.
  Note: Done 2026-12-15: two halts from the cap, one into the keep-out zone and one into the left wall (each bounces once), halt in 1.45 s; physics.test.ts's existing seeds now go through `create(world, START, seed)`.
- [X] T104 [P] [US2] Browser test `packages/web/test/settings/wallpaper-stop.test.ts`, covers 012-settings-FR-032, FR-039 and FR-042 with the wallpaper bundle's module replaced by a stub that reports a position (the headless browser has no WebGPU adapter): turning the switch off writes the stub's `settle()` result to `--wallpaper-glow-x` and `-y`, and the still glows' computed positions equal it and its mirror; reduced motion writes `position()` at once; turning the switch on passes the same place as `from`; with nothing written the glows are at `18% 12%` and `82% 88%`; after a reload they are back at those.
  Note: Done 2026-12-15 with ableToDraw and the bundle routed to a stub (service workers blocked): desktop and phone, reduced motion, and on again then a reload; four tests pass.
- [X] T105 [US2] Implement `settle` and `create(world, from)` in `packages/web/src/wallpaper/physics.ts`, expose `settle()` and `position()` on the bundle's handle and `from` in its `start` options (`bundle.ts`), and make `renderer.ts` keep drawing until `settle` resolves. The speed and zone rules of FR-033 and FR-035 hold throughout. Needs T103.
  Note: Done 2026-12-15: `calm`, `halted`, `settle` and `position` in physics.ts. FR-033's damping (1.6 s) would take 7.4 s to fall from the cap to 0.002, so the halt has its own time constant, `halt: 0.35` s (in contracts/wallpaper.md's table), not yet felt by the owner (T100). renderer.ts needed no change: it draws every frame until stopped; the bundle steps the halt each frame and then keeps the balls still, and a paused tab, a lost device or a stop ends a halt where it is.
- [X] T106 [US2] The starter and the stylesheets: make the two glows' positions in `desktop.css` and `mobile.css` read `--wallpaper-glow-x` and `-y` (defaults `18%` and `12%`, the second at the mirror), and in `start.ts` on switch off wait for `settle()`, write the variables, then fade as now; on reduced motion write `position()` and stop at once; on start read the variables and pass `from`. Add the new custom properties to the tokens or style sources wherever the tokens check requires. Needs T104 and T105.
  Note: Done 2026-12-15: the starter keeps the last place and passes it as `from` (the contract now says so) rather than reading the variables back; a start waits for a halt under way. No token is needed (token-check passes). The os script is 158,457 B, so OS_BUDGET is 158,629 (that plus 172), under the cap; design.test.ts's twelve-apps grid passes at that value.
- [X] T107 [P] Update `specs/012-settings/design/wireframes.md` ("The still wallpaper" row of the design values) to say the glows sit where the balls stopped after a stop, and add a by-hand step to T100's list: move the balls, switch the wallpaper off and watch them ease to a halt and the glows stay there, switch it on and watch them start from there, and the same with Always reduce (instant, no jump).
  Note: Done 2026-12-15: wireframes.md's still-wallpaper row and T100's list.

---

## Phase 9: Polish & Constitution Verification

**Purpose**: Cross-cutting checks the constitution requires before merge

- [X] T093 Run `npm run traceability` and confirm every `012-settings-FR-###` (FR-001 to FR-081, 53 requirements) has a passing test that references it (Constitution III), and every UI element carries its `data-req` target from contracts/settings-app.md.
  Note: Done 2026-12-15: `npm run traceability` passes, 631 of 631 active requirements in 12 specs, FR-001 to FR-081 of 012 among them; the data-req targets of contracts/settings-app.md are on the elements (checked in 8086245 and 161ab25).
- [X] T094 [P] Verify no hardcoded CV data or literal token values in changed files: the About text reads the CV document; every colour, size and duration is a token; the five presets' colours exist only in the token sources (Constitution IV, FR-012).
  Note: Done 2026-12-15: token-check and content-check pass; the branch's source diff against main adds no literal colour, size or duration (only `0s` in the glows' discrete transition); About reads the site name from the CV document; the five presets' colours are only in packages/tokens.
- [X] T095 [P] Verify offline behaviour matches the spec's Offline Behavior: everything in it with the network off after one online visit, the wallpaper bundle included (Constitution VI, FR-074).
  Note: Done 2026-12-15 by the site check's offline part (T086), which passes on 4daaff1: in both shells, after the visit to the root, with the network off, Settings opens from the worker's cache with the `settings-` and `wallpaper-` bundles, each preset, every choice and both resets work. Drawing the moving wallpaper offline needs a WebGPU browser: by hand with T100.
- [X] T096 [P] Verify the CV is still one click (desktop) and one tap (mobile) from first load, nothing was added in front of it, the moving wallpaper doesn't delay the first paint or the CV (SC-001, SC-008), and `/cv` renders without JavaScript and is unchanged (Constitution VII, FR-018).
  Note: Done 2026-12-15: shell/first-load.test.ts (005 SC-001: one tap at 375 × 812, one click at 1440 × 900, nothing overlays) passes; settings/first-load-wallpaper.test.ts (the bundle asked for only after the shell is ready) and settings/first-paint.test.ts pass; settings/cv-page.test.ts and the site check's no-script part show /cv the same in every preset and whole without JavaScript; Lighthouse at / is level with main's (T098).
- [X] T097 [P] Audit WCAG 2.2 AA, desktop keyboard operation and `prefers-reduced-motion` with Settings open in every preset and at every text size (Constitution VIII, SC-011).
  Note: Done 2026-12-15 for what a machine can check: the site check's accessibility part (axe, every Settings state in both shells), its keyboard part (`desktop/settings-keyboard`) and modes part pass on 4daaff1; accessibility.test.ts (AA in every preset and text size, 320 px and 200% zoom), keyboard.test.ts and motion.test.ts pass. A screen-reader pass and forced colors in each browser are the owner's with T100.
- [X] T098 [P] Run Lighthouse on the mobile and desktop profiles: every category 90 or more at `/` (Constitution VIII, SC-008) and with Settings open (snapshot), no more than 2 points below `main`'s Performance score.
  Note: Done 2026-12-15: the site check's lighthouse part passes on 4daaff1 (/ mobile: performance 96, accessibility, best practices and SEO 100; both `settings-snapshot` lines pass). Interleaved against main 25c3563 (built in its own worktree with its own node_modules and its 156,700 budget on, since removed), three runs each at /: mobile performance median 96 and 96 (LCP 2,558 and 2,554 ms, TBT 0 and 1 ms), desktop 100 and 100 (LCP 561 and 561 ms, TBT 0 and 0 ms); every other category 100 in all twelve runs.
- [ ] T099 Run quickstart.md's three scenarios and its checks; update the quickstart where the build differs from it.
  BLOCKED: the three scenarios are by-hand runs in a WebGPU browser and on a phone: deferred under the interim provision on deferred manual checks (T100). Done here: the quickstart now follows the build (Scenario 2's halt and where the balls stop, the GNU PATH the bash-parity test needs, wallpaper-stop.test.ts in the checks) and its checks pass (T087).
- [ ] T100 Owner action, by hand: the checks only a person can do, deferred under the interim provision on deferred manual checks to the final testing phase: the running prototype's and the built wallpaper's feel (water, push, mirror), the theme change's smoothness, a screen-reader pass of the picker, the switch and the dialogs, forced colors and text-only zoom in each browser, printing is not designed, the built pages against the design exports, and where the balls stop: move the balls, switch the wallpaper off and watch them ease to a halt and the glows stay there, switch it on and watch them start from there, and the same with Always reduce (instant, no jump). Record each result here and in the PR; a feel the owner doesn't like is a defect fixed by tuning T001's constants (`fix:`), not a spec change.
  BLOCKED: the owner's by-hand checks (a WebGPU browser, a screen reader, forced colors, a phone); an unattended run can't do them. Deferred to the final multi-spec testing phase under the interim provision on deferred manual checks.
- [X] T101 Open the pull request from `012-settings` linking `spec.md` and `tasks.md`, and the amended `specs/005-os-shell/spec.md` and `specs/006-terminal/spec.md`, with Conventional Commits and no attribution (CLAUDE.md, Constitution XI). Its description names the new dependency (vgpu, pinned, with its reasons from plan.md's Complexity Tracking), the raised `OS_BUDGET`, the design sign-off and the deferred checks.
  Note: Done 2026-12-15: draft PR #72 (https://github.com/alex-profir/CV/pull/72), its description naming vgpu with its reasons, OS_BUDGET 158,629, the design sign-off, the halt's unsigned time constant and the deferred checks.
- [X] T102 New feature only: run `npm run verify:feature` once on any commit of the PR (GNU bash 5 first on PATH), use `--failed` after a fix, and name the commit and the result in the PR description (Constitution, Merge requirements).
  Note: Done 2026-12-15: `npm run verify:feature` passes on 33c2beb (with `--failed` after fixes in 4daaff1, 1b8b16a and 33c2beb; GNU bash 5 and each gnubin first on PATH): typecheck, traceability, content, tokens, test (4,053 tests in 348 files) and engines. Named in PR #72's description; not signed off (the owner's `npm run signoff`).

---

## Phase 10: Seamless reload (added 2026-12-15 by the owner)

**Purpose**: A reload or return visit carries on where the visitor left, with no fade. Design:
`docs/superpowers/specs/2026-12-15-seamless-reload-design.md`. Liquid glass and morphing are out.
The owner approved spec and design changes in advance and reviews them afterwards: where something
is open, make the reasonable call, note it under the task and go on. The budgets here replace those
in "Rules for every task": the `os` script at most 160,796, the inline script at most 1,200 bytes.
Write each test first, with the FR it covers, and follow what `npm run traceability` asks for amended
requirements.

- [X] T108 Amend for FR-082 and the changed contracts: `specs/005-os-shell/spec.md`'s "No window, position or scroll position is remembered between visits" (marked `Amended 2026-12-15 (012-settings)`, old words kept), `docs/vision.md` "What the site remembers", `contracts/keeping.md` (the `cv-session` record), `contracts/wallpaper.md` (kept place, no fade), `data-model.md`, `quickstart.md`; extend `amendments.test.ts`. Covers 012-settings-FR-082.
  Note: Done 2026-12-15: 005's assumption, header and session; vision.md; keeping.md's `cv-session` section (the record, its reading, the hold-back, the restore); wallpaper.md (the kept place, no fade); data-model.md's Session; quickstart's Scenario 2b and checks; amendments.test.ts covers FR-082. Decided: the CSS-only reveal waits for a new token, `motion.duration.reveal` (3000ms), since none of the existing durations means it; a document window always opens on restore and 010 FR-054 handles a deleted file, because the `os` script can't see the site's files before Files' bundle.
- [X] T109 The `cv-session` record: a small module with a parser that never throws (balls: place, velocity, clock; layout: windows, focus, phone's app), unit tests for damaged, foreign and out-of-range values. Covers 012-settings-FR-078.
  Note: Done 2026-12-15: `src/settings/session.ts` (`readSession`, with `keptRecord` and `keptBalls` for the inline script, and `loadSession`), the `KeptLayout` types in os-core; `settings/unit/session.test.ts`. Decided: velocity in shorter sides per second, at most 0.25 on each axis; a damaged window drops only itself, a damaged shell, list, focus or open app the whole layout.
- [X] T110 Balls carry on: `physics.ts` `create` takes a kept place, velocity and clock; the bundle reports them; write them on `pagehide` and `visibilitychange` and when the balls stop; the inline script sets `--wallpaper-glow-x`/`-y` before first paint. Update `wallpaper-stop.test.ts`, which expects the corners after a reload. Covers 012-settings-FR-045 and FR-032.
  Note: Done 2026-12-15: `create(world, from, clock, velocity)` and `kept(body)` in physics.ts (physics.test.ts); the bundle takes `kept` and reports `balls()`; `src/os/session.ts` writes the whole record from the shell's and the wallpaper's parts on `pagehide`, `visibilitychange` to hidden and when the balls stop; the inline script places the glows from the kept balls (1,126 bytes so far). wallpaper-stop.test.ts: a reload starts from the halt's place, leaving keeps the balls, the first paint shows the kept place in both shells and the first start gets the kept velocity and clock, balls off the screen give the defaults. `OS_BUDGET` is the cap, 160,796, until T116 measures (159,065 after this task).
- [X] T111 No fade: remove the canvas's opacity transition and the glows' delayed removal in `desktop.css` and `mobile.css` and the delayed `fade()` in `start.ts`; the swap is one frame both ways, so the glows never show doubled or missing. Test it. Covers 012-settings-FR-046 and FR-042.
  Note: Done 2026-12-15: the host's opacity transition, the glows' delayed removal and their reduced-motion twins are gone from both shells' CSS; the starter's `swap()` removes `data-wallpaper-live` and the canvas at once. wallpaper-stop.test.ts records every frame in both shells: the glows, then the canvas, then the glows, and no frame with both or neither.
- [X] T112 [P] A restore action in `packages/os-core` (reducer and tests): the kept windows with their order, focus, states and specs; fitted to the area; unknown views and ids dropped; the other shell's record as `shellChanged` does; an empty layout stays empty. Covers 012-settings-FR-075 and FR-076.
  Note: Done 2026-12-15: `restore` in os-core's reducer with the `KeptLayout` types; `packages/os-core/test/restore.test.ts`. Decided: a kept focus on a dropped or minimized window focuses nothing; a phone's open app keeps no specs flag (the record holds specs per window, as FR-075 lists them).
- [X] T113 Keep and restore in `Os.tsx`: write the layout on `pagehide`/`visibilitychange`, apply it after hydration with no animation; deleted-file windows as FR-076 says; a link's app on top; a phone reload with an app open keeps its history entry (the mount effect's `history.back()` must not run then). Browser tests in both shells, including Back after a restore. Needs T109 and T112. Covers 012-settings-FR-075, FR-076 and FR-078.
  Note: Done 2026-12-15: `Os.tsx` dispatches `hydrated` and `restore` together in its hydration layout effect, sets `data-restoring` while the restored windows mount (no opening, minimize or maximize animation in `Window.tsx`, none for the phone's full-screen view) and removes it once they are drawn; the shell's layout is one part of the session (`layoutOf`), written on `pagehide` and `visibilitychange`; a phone reload whose restored app finds the `full-screen` history entry keeps it, so the mount effect no longer goes back over it. settings/reopen.test.ts: the round trip with a moved Terminal, a minimized About and a maximized CV, the empty desktop, a link's Playground in front, the phone's reload with Back home and then out, and a damaged record, a wrong shape and throwing storage giving the first load with no error. Decided: a deleted file's window opens and 010 FR-054 applies (see T108).
- [X] T114 Hold back the default layout: the inline script marks the root only when a layout is kept; CSS hides the pre-rendered window or home screen until restored, and reveals it after a delay by CSS alone. Browser tests: no default window before restore, first visit untouched, and the reveal with the shell's script blocked. Covers 012-settings-FR-077.
  Note: Done 2026-12-15: the inline script sets `data-restoring` when the session holds a layout (1,176 bytes in all); shell.css hides the pre-rendered windows and the home screen (not its wallpaper) under it and shows them after `motion.duration.reveal` with a `visibility` animation, which no reduced-motion rule touches; the shell removes the mark once the layout is drawn, whether it restored anything or not. reopen.test.ts: held in both shells until restored, a first visit holds nothing back, and with the shell's script held for good the CV window shows after the delay.
- [X] T115 Data's row for the kept layout, with its words in `settings-text.ts` and the row added to `design/wireframes.md`; test. Covers 012-settings-FR-060 and FR-079.
  Note: Done 2026-12-16: Data's last row, "Open windows", counts `keptWindows()` (session.ts: the desktop's windows, or 1 for a phone's open app), which the loader lends the bundle with `subscribeOsState` to follow it; "nothing saved" at none, no control in the row. data.test.ts: the rows on a seeded and a first visit, closing the CV leaves 1 window and Reset settings leaves `cv-session` alone, the phone's 1 window; reset.test.ts reads the Settings row by place. Decided: the row counts the live layout, which is what a reload would bring back, rather than the record written when the page was last left; wireframes D12, the Site text table, contracts/settings-app.md and an owner line in review.md's addendum.
- [X] T116 Budgets: measure and set `OS_BUDGET` (measurement plus the usual headroom, at most 160,796) and `BOOT_BUDGET` (at most 1,200), with the reason in `build-site.ts`; update the Requirement Coverage table below. Past either cap, mark `BLOCKED:`.
  Note: Done 2026-12-16 on 6048421: the os script measures 159,590 (the twelve-apps grid build 159,630), so `OS_BUDGET` is 159,762 with the usual 172 bytes; the inline script measures 1,176, so `BOOT_BUDGET` stays at the cap, 1,200. Coverage rows added for FR-045, FR-046, FR-075 to FR-079 and FR-082, and T110, T111 and T115 added to FR-032, FR-042 and FR-060. build.test.ts read the inline script up to its first `<`, which the session's range checks now hold; it reads up to `</script>` now.
- [X] T117 Run `npm run typecheck`, `npm run verify`, `npm run traceability` and `npm run site-check`, and fix what they find.
  Note: Done 2026-12-16: typecheck and traceability (639 of 639) pass; `verify` passes on d67384d with two `--failed` reruns; `site-check` passes on d67384d, 18 of 18. Fixed: share.test.ts expected no Playground window after a reload, which FR-075 now restores (it checks the link is gone instead, a89ac87); FR-079's `data-req` went through a prop, which the build's static reader can't see, so Data's row carries it itself; the offline part's tabs share one context, so each restored the windows the tab before it kept, and a phone opened into the CV instead of its home screen: each tab now drops `cv-session` before the page's scripts run (d67384d).
- [X] T118 Run `npm run verify:feature` (GNU bash 5 first on PATH; `--failed` after a fix), push `012-settings` and update PR #72's description: the seamless reload, the new budgets with measurements, what was approved in advance, and drop "A reload starts from the corners again". Do not sign off and do not merge.
  Note: Done 2026-12-16; PR #72's body names the commit `verify:feature` passed on. Its first run stopped on playground/files.test.ts, and that showed `--failed` was unsound: a `--bail` run lists the files it never started as passed with no tests, and `readReport` counted them as passed, so a `--failed` rerun skipped about 200 files (72ee59b fixes it, with a regression test). Earlier "passes" on this branch, the PR's included, had not run those files; CI's `test` job runs only the fast set. Running them all found 17 failures in 11 files, fixed: (1) Settings since US1: shell/apps, about, menus and mobile and fonts.test.ts still expected 010's four apps, three site-menu items and two bundle sheets (42e16be); (2) the seamless reload: 010 FR-053, its User Story 4 scenario 5 and a session question said no Playground window comes back after a reload, and 007 FR-004 that an app always opens showing the app and nothing of the inspector is remembered. FR-075 contradicts both, so FR-082 now amends them too, marked as 005 was, with amendments.test.ts extended (04c8c9e). Decided: a restored desktop window keeps showing its specs, a phone's open app shows the app, and the inspector still stores nothing of its own. playground/files, inspector/state and files/requests check the restored windows; inspector/offline and terminal/offline open each page as a first visit with the site check's `firstVisitTab`. files/preview.test.ts failed only because 010's spec changed during that run, and passes.
- [ ] T119 By hand, for the owner: in a WebGPU browser, the still glows and the first moving frame match at a kept place, a reload looks seamless, and windows come back.
  BLOCKED: needs a WebGPU browser and the owner's eye; the test browser has no adapter.

---

## Phase 16: The dock's liquid glass (added 2026-12-16 by the owner)

**Purpose**: The desktop dock looks like current macOS's glass, as `design/dock-glass/` shows (FR-083,
005 FR-068 as amended). The values in `glass.css` and `glass.js` are the design; they become tokens.
The `os` script stays at most 160,796 and the wallpaper bundle at most 60,000 B gzipped: past either,
move code to a lazily loaded bundle, and only then mark the task blocked. Write tests first.

- [ ] T138 [P] The design record: tokens for the glass's tint, blur, brightness, saturation, radius, rim and lens; PNG exports of the new dock at 1440 px over the wallpaper and over a white window; `wireframes.md`'s dock. Covers 012-settings-FR-083.
- [ ] T139 The glass in every browser and the bend where any content can be bent: the lens map at the dock's own size (rounded-rectangle bevel, redrawn only when the dock's size changes), the color fringe, the soft rim; where `url()` is not accepted in `backdrop-filter` the blur, brightness and saturation must still apply (a list holding it is dropped whole). Keep the contrast tests over a white window passing, reduced transparency solid and forced colors as before. Covers 005-os-shell-FR-068.
- [ ] T140 Where the browser can't bend content but has WebGPU: draw the wallpaper bent under the dock from the wallpaper bundle (`renderer.ts` stays the only file importing vgpu), moving or held, following the dock's size and the theme change; draw nothing there while a window is behind the dock, under reduced transparency or forced colors. Test on the mock GPU as `wallpaper.test.ts` does. Covers 012-settings-FR-083.
- [ ] T141 Docs and checks: `contracts/wallpaper.md`, 005's and 012's amendment tests, `npm run traceability`, `npm run verify`, `npm run site-check`; measure the budgets. Covers 012-settings-FR-083.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 first (the spike decides vgpu); T002 and T004 can run at once; T003 needs T001's go.
- **Foundational (Phase 2)**: T005 to T012 (the design gate) come first. T011 is the owner's sign-off, so mark `BLOCKED:` until signed; T012 confirms it. T013 to T019 need T012 (the signed colours, sizes and words).
- **Design gate**: every task that creates or changes UI depends on T012: T029 and after, T033, T035, T053 to T057, T067, T068, T074 to T076, T083 to T085.
- **User Stories (Phase 3 to 7)**: all depend on Phase 2. US1 first. US2 needs US1's store (T031) and host wiring only for the switch (T057); its physics, shader and renderer (T049 to T052) need only T001 and T003. US3, US4 and US5 can follow in priority order.
- **Amendments (Phase 8)**: independent of the code; T089 to T091 may start after the spec's approval, but are merged in this PR.
- **Polish (Phase 9)**: depends on all stories and the amendments.

### Within Each User Story

- Tests MUST be written and FAIL before implementation.
- Tokens and the audited list before the derived CSS; the derived CSS before the picker; the store before the picker's writes.
- The physics and the shader before the renderer; the renderer before the bundle; the bundle before the starter.
- Story complete before the next priority.

### Parallel Opportunities

- T002 and T004; T006, T008 and T010; T014 to T018 (different files); the test tasks of each story; T049 and T050; T089 to T091.
- US2's physics, shader and renderer (T049 to T052) can be built while US1's UI is built, since they share no file.

---

## Parallel Example: User Story 2

```text
# The tests, together:
T041 physics.test.ts   T042 renderer.test.ts   T043 wallpaper.test.ts   T044 fallback.test.ts
T045 pointer.test.ts   T046 first-load-wallpaper.test.ts   T047 forced-colors.test.ts   T048 transition-wallpaper.test.ts

# The pure parts, together:
T049 wallpaper/physics.ts   T050 wallpaper/wallpaper.wgsl
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 and the design gate (T001 to T012): the spike, the dependency, the signed design.
2. Phase 2's T013 to T019: tokens, rules, inline script, derived CSS, twins and the bundles.
3. Phase 3 (US1): Settings opens, the five themes change smoothly, are kept and applied before first paint.
4. **STOP and VALIDATE**: US1's independent test and the quickstart's Scenario 1. This is already a shippable Settings.

### Incremental Delivery

1. US1: the themes and the app.
2. US2: the moving wallpaper (the showpiece; the site is complete without it, so it follows the themes).
3. US3: the accessibility preferences.
4. US4: Data and the resets.
5. US5: keyboard, screen reader, touch and offline, with the site-check parts.
6. Phase 8's amendments and Phase 9's checks, then the one pull request.

---

## Requirement Coverage

Every requirement in spec.md and the tasks that implement and test it.

| Requirement | Tasks |
|-------------|-------|
| 012-settings-FR-001 | T026, T029 |
| 012-settings-FR-002 | T026, T029 |
| 012-settings-FR-003 | T026, T030 |
| 012-settings-FR-004 | T026, T037 |
| 012-settings-FR-010 | T020, T033 |
| 012-settings-FR-011 | T005, T013, T020 |
| 012-settings-FR-012 | T013, T017, T094 |
| 012-settings-FR-013 | T021 |
| 012-settings-FR-014 | T024, T033 |
| 012-settings-FR-015 | T024, T033, T036 |
| 012-settings-FR-016 | T016, T022, T027, T031 |
| 012-settings-FR-017 | T024, T035 |
| 012-settings-FR-018 | T025, T038 |
| 012-settings-FR-020 | T023, T048, T052 |
| 012-settings-FR-021 | T013, T020 |
| 012-settings-FR-022 | T023, T032 |
| 012-settings-FR-023 | T023 |
| 012-settings-FR-024 | T023 |
| 012-settings-FR-025 | T024, T032 |
| 012-settings-FR-026 | T024, T036 |
| 012-settings-FR-030 | T043, T057 |
| 012-settings-FR-031 | T041, T042, T049 |
| 012-settings-FR-032 | T043, T050, T054, T055, T103, T104, T106, T110, T127, T128, T132, T134 |
| 012-settings-FR-033 | T041, T049 |
| 012-settings-FR-034 | T045, T052 |
| 012-settings-FR-035 | T041, T049 |
| 012-settings-FR-036 | T041, T049 |
| 012-settings-FR-037 | T041, T043, T052 |
| 012-settings-FR-038 | T043 |
| 012-settings-FR-039 | T043, T057, T104, T106, T127, T134 |
| 012-settings-FR-040 | T042, T044, T051, T053, T057 |
| 012-settings-FR-041 | T042, T051, T052, T056, T127, T134 |
| 012-settings-FR-042 | T046, T053, T055, T103, T104, T106, T111, T127, T134 |
| 012-settings-FR-043 | T047, T053 |
| 012-settings-FR-044 | T021, T042, T058, T124 |
| 012-settings-FR-045 | T110, T132 |
| 012-settings-FR-046 | T111, T127, T134 |
| 012-settings-FR-050 | T018, T062, T067 |
| 012-settings-FR-051 | T018, T063, T067 |
| 012-settings-FR-052 | T017, T064, T066, T067, T068, T131 |
| 012-settings-FR-053 | T022, T065, T067 |
| 012-settings-FR-060 | T071, T074, T115, T126 |
| 012-settings-FR-061 | T072, T075 |
| 012-settings-FR-062 | T072, T076 |
| 012-settings-FR-063 | T027, T073, T031 |
| 012-settings-FR-064 | T027, T031 |
| 012-settings-FR-065 | T027, T031 |
| 012-settings-FR-066 | T014, T027 |
| 012-settings-FR-070 | T079, T083 |
| 012-settings-FR-071 | T080, T084 |
| 012-settings-FR-072 | T081, T085 |
| 012-settings-FR-073 | T080, T082, T085, T086, T131 |
| 012-settings-FR-074 | T082, T086, T095 |
| 012-settings-FR-075 | T112, T113, T129 |
| 012-settings-FR-076 | T112, T113 |
| 012-settings-FR-077 | T114 |
| 012-settings-FR-078 | T109, T113 |
| 012-settings-FR-079 | T115, T126 |
| 012-settings-FR-080 | T089, T092 |
| 012-settings-FR-081 | T090, T092 |
| 012-settings-FR-082 | T108, T118 |

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- [Story] label maps a task to its user story for traceability
- Requirement IDs in task descriptions map tasks to spec.md requirements
- Verify tests fail before implementing
- Commit after each task or logical group, using Conventional Commits
- Stop at any checkpoint to validate a story on its own
- Avoid: vague tasks, same-file conflicts, cross-story dependencies that break independence

---

## Phase 11: Convergence

- [X] T120 Announce the theme when Reset settings changes it: in `packages/web/src/apps/settings/Data.tsx`'s Reset settings confirm, when the preset was not Graphite, announce `Theme: Graphite` once through `host().announce` (the same `settingsText.announceTheme` the picker uses), and nothing when it already was; extend `packages/web/test/settings/reset.test.ts` to hear "Theme: Graphite" once after a reset from Ocean, per FR-025 (partial)
- [X] T121 Make the Moving wallpaper switch say it can't be turned on in a browser that has `navigator.gpu` but no adapter while the stored choice is `still`: today `start.ts` asks for an adapter only when the switch is wanted on, so the switch shows enabled until the visitor turns it on and the start fails. After the shell is ready, ask `navigator.gpu.requestAdapter()` once whatever the choice (no bundle loaded) and set `data-wallpaper-available="false"` when it gives none; measure the `os` script against `OS_BUDGET` (at most 160,796); extend `packages/web/test/settings/fallback.test.ts` with `cv-settings` seeded to `still`: the switch is `aria-disabled` with "This browser can't draw the moving wallpaper." before any click, and no `wallpaper-` request, per FR-040 (partial)
  Done: the os script measures 159,616 B, under `OS_BUDGET` 159,762 (no raise). first-load-wallpaper.test.ts's `wallpaper > ready` became `>=`: with the adapter asked for up front the import starts in the same task as `data-ready`, and the two fell on one tick of the page's coarsened clock in 2 of 4 runs.
- [X] T122 Test the wallpaper bundle's theme-change colour following, which nothing tests today although `start()` in `packages/web/src/wallpaper/bundle.ts` takes vgpu's mock `init` for a test (T048's blocker named no such hook): a browser test `packages/web/test/settings/transition-wallpaper.test.ts` that serves a test build of the real bundle wired to vgpu's mock `init` in place of `wallpaper-` (routed as `wallpaper-stop.test.ts` routes its stub, with a stand-in WebGPU canvas context from an init script, the GPU being the only thing faked), chooses Ocean, and checks the colours written each frame equal the root's computed `--token-color-wallpaper-glow` and `-second` and end exactly on Ocean's; if a test build of the bundle can't be served, mark this task blocked with the reason and remove the unused `init` option from `StartOptions`, per FR-020 (partial)
  Done: test/helpers/wallpaper-mock.ts wraps the real `start()` with vgpu's mock `init` and records each parameters write with the root's computed glows; the test builds it with `buildWallpaper` (54,413 B gzipped, under the 60,000 ceiling) and serves it for `wallpaper-`. Turning off the bundle's per-frame read (`if (changing > 0) readColours()`) fails it.
- [X] T123 After T120 to T122, run `npm run verify:feature` on the new head (GNU bash 5 first on PATH), push `012-settings` and update PR #72's description with the new head, result and budgets. Do not sign off and do not merge.
  Done: `npm run verify:feature` passes on 47a052a in one full run: typecheck, traceability, content, tokens, test (Vitest: 6,041 passed and 2 skipped in 352 files; the check's line says 6,029 tests in 351 files) and engines. The first run, on f0245b6, stopped at `playground/download.test.ts` ("a stored worker cut short … is given up"). That test also fails alone at 64c76ea and with the reload made a first visit, so it isn't from T120 to T122, but it passed in the full run on 47a052a and in the run with no `--bail` on f0245b6. It isn't flaky: it fails every time alone, on `origin/main` (07c1a00) too, and passes in most full runs, so it depends on test order. Not fixed. A full run with no bail found two failures in `tools/site-check/test`, which verify leaves out: shell.test.ts still listed the keyboard flows without Settings' (fixed in 47a052a), and a shell-states.test.ts case timed out at 180 s under load and passes alone. The os script measures 159,616 B under `OS_BUDGET` 159,762.

---

## Phase 12: Convergence

- [X] T124 Dim Forest, then make the contrast check's "brightest wallpaper" the brightest point the balls can make (decided by the owner 2026-12-16; before that it waited on them at 4.41:1). In `packages/tokens/penpot/tokens.json` set `palette-forest`'s `color.wallpaper-glow` to `#4ade805e` (was `#4ade8061`; the second glow is unchanged), regenerate with `npm run token-output` and the palette CSS script, and update design/README.md's Forest row. In `packages/web/test/settings/unit/palettes.test.ts` use contracts/palettes.md's "brightest wallpaper" (`color.wallpaper-top`, the second glow at alpha × 0.881, then the first at full alpha) for the bar-and-dock and focus pairs, and add the pair for the phone home screen's labels (`color.shell-text`). Forest's worst pair is then 4.52:1. Check the test fails on the old Forest value, per FR-044, SC-003 (partial)
  Done: palettes.test.ts stacks the brightest wallpaper as the contract sets it (`color.wallpaper-top`, the second glow faded to 1 − 64 / (0.6 × `size.wallpaper-glow`), the first at full alpha) for the bar-and-dock text, the phone home screen's labels and the focus indicator. On the old Forest (`#4ade8061`) it failed with both text pairs at 4.41:1; a test keeps that case. Forest's worst pair is now 4.52:1. Token output, palettes.generated.css and design/README.md's Forest row regenerated or updated; token-check passes; the mockups keep the signed-off value as records.
- [X] T125 Test the moving wallpaper's first frame, switch and resize with the mock GPU that T122 made available, which T043's blocker predates. Add the tests to `packages/web/test/settings/wallpaper.test.ts`, serving `test/helpers/wallpaper-mock.ts`'s build for `wallpaper-` as `transition-wallpaper.test.ts` does; its recorded parameters hold the canvas size, both centres and the radius. Check four things. The first write's centres, scaled to CSS px, equal the still glows' computed positions within 1 CSS px: at `18% 12%` and its mirror with nothing kept, and at a seeded `cv-session` place. Turning the switch on sets `data-wallpaper-live` on the host with one canvas in it, and off removes both. A viewport resize keeps the next write's centres mirrored about the new centre, within 1 CSS px, both on screen. Only the shader's falloff against the CSS, pixel for pixel, stays the owner's check with T100. Then update T043's note, per FR-030, FR-032, FR-037, FR-045 (partial)
  Done: the mock-GPU page helpers (`drawnOnMock`, `wallpaperWrites`, `WALLPAPER_MOCK`) moved from transition-wallpaper.test.ts to test/helpers/settings.ts, and wallpaper.test.ts uses them. A write of radius 1, the renderer's placeholder before its first frame, is skipped. The resize test stays in the desktop shell (1440×900 to 1200×700). Writing it found a bug: a resize across the desktop breakpoint (900×700) left the moving wallpaper on the old shell's detached host, because the starter checked on `data-shell` before React mounted the phone's host. The fix: `startWallpaper()` returns its check, Os.tsx calls it after each shell change, and `data-shell` is no longer observed. A regression test (fails without the fix) resizes to 900×700, goes Home and finds the home screen's host live with one canvas.
  Verified: `npm run verify:feature` passes on e20457e (the check's line: 6,034 tests in 351 files). The full run stopped at download.test.ts's order-dependent case. The first `--failed` rerun passed it but stopped at a timing race in `terminal/program/scroll.test.ts` (009, which 012 doesn't touch), and the second rerun passed everything left. The os script measures 159,634 B under `OS_BUDGET` 159,762.

---

## Phase 13: The owner's review of PR #72 (added 2026-12-16)

These override the "Rules for every task" above where they differ: the `wallpaper-` bundle is now
loaded whenever the browser can draw it and forced colors are off (spec FR-042 as amended), and
`OS_BUDGET` may rise by what is measured plus the usual headroom, to at most 160,796. The runner's
browsers have no WebGPU: use vgpu's mock adapter (`test/helpers/settings.ts`). Run
`test/settings` and the affected tests, not only the new ones.

- [X] T126 Remove Data's "Settings" row ("5 settings") and "Open windows" row (`packages/web/src/apps/settings/Data.tsx`), keeping the other two rows, the line that none of it leaves the device and both resets. Remove what only those rows used: `useKeptWindows`, `keptWindows()` in `os/session.ts`, the loader's `windows`/`follow` lending and `SettingsLayout`, and the words `settingsCount`, `windowCount` and `layout`. Keep the layout's keeping and restoring. Update `test/settings/data.test.ts` to the two rows (its title names 012-settings-FR-079: Data lists no kept layout) and move the `012-settings-FR-079` tag to the list, per FR-060, FR-079
  Done: Data lists "Your files" and "Playground code and options", the line and both resets; the list carries `012-settings-FR-060 012-settings-FR-079`. `useKeptWindows`, `keptWindows()`, `SettingsLayout`, the loader's lending and the words `settings`, `settingsCount`, `layout` and `windowCount` are gone; the loader's own `more` argument and `subscribeOsState` stay as on `main`. data.test.ts checks the two rows and that Reset settings leaves the session alone; reset.test.ts no longer reads the settings row.
- [X] T127 Draw the still wallpaper with the moving one's drawing, as contracts/wallpaper.md "Held still" sets, in `packages/web/src/wallpaper/start.ts`, `bundle.ts` and `renderer.ts` (and the CSS only if needed): off, reduced motion and a visit starting that way hold one frame with the canvas live, no loop running; on again goes on from the same body with no swap; a theme change, a resize and a shell switch redraw; forced colors, no adapter, a failed import and a lost device fall back to the CSS glows at the held place. Update the settings tests that expect no canvas or no `wallpaper-` request when off or reduced. New browser tests on the mock adapter in `test/settings/wallpaper.test.ts`: off keeps the one canvas live and after the halt writes no more frames, with the last write equal to the glow variables; on again, the first write equals it; a theme change while held ends on the new colours and stops writing; a visit starting `still` draws the kept place. Keep `OS_BUDGET` honest (measure), per FR-032, FR-039, FR-041, FR-042, FR-046
  Done: `start.ts` loads the bundle wherever it can draw (host, an adapter, no forced colors) and tells it `held` from the start; off halts and holds (`settle()`), reduced motion holds at once (`hold()`), on again `move()`s the same body; only a hard stop (forced colors, no adapter, a failed import, a lost device, a shell switch) removes the canvas and brings the CSS glows back at the held place. The renderer's tick says whether more frames are due and `wake()` restarts it (a resize, a theme change's transition, an instant palette change, `move()`); held, it draws one frame and schedules nothing. New tests in wallpaper.test.ts on the mock adapter: off keeps one live canvas, writes nothing after the halt and ends at the glow variables, and on again its first write is the held one; a visit starting `still` draws the kept place and writes no more; a theme change while held ends on Ocean's colours and stops. renderer.test.ts covers the idle and wake. wallpaper-stop.test.ts's stub has `hold()`/`move()` and checks the glow variables with the canvas kept; first-load-wallpaper.test.ts now expects the bundle after ready with the switch off and with motion reduced. The os script measures 159,612 B (no raise); the wallpaper bundle 52,591 B gzipped. `test/settings` and build.test.ts pass (182 tests).
- [X] T128 Fix the wallpaper canvas's geometry in `packages/web/src/wallpaper/bundle.ts`: `ceil(innerWidth / 4)` × `ceil(innerHeight / 4)` canvas pixels, CSS size exactly four times smaller than the screen it covers once scaled (the host gets `overflow: hidden` in desktop.css and mobile.css), and x, y and the radius all scaled by 1/4 (today `size()[0] / innerWidth` scales y and the radius too, so at 390 × 844 the glows sit up to 3 px off and ellipse-shaped, and at 1511 × 857 the last row is uncovered). Regression test on the mock adapter at 390 × 844: the written centres × 4 equal the still glows' CSS positions within 0.5 px in both axes. Do it together with T127 if that is simpler, per FR-032
  Done: the canvas's CSS size is `ceil(innerWidth / 4)` × `ceil(innerHeight / 4)` whole px, scaled 4 times, and x, y and the radius all scale by 1/4; the host's existing `overflow: clip` clips the overhang, so no CSS change. `renderer.size()` went with the old ratio. The test helper's own ratio (`width / canvas width`) hid the bug, so it now scales by 4. Regression test at 390 × 844: the canvas is 98 × 211, the centres × 4 are the still glows' within 0.5 px and the radius is 900; it fails on the old bundle (0.52 px off).
- [X] T129 A reload must keep the stacking order and the focused window. Today an app that mounts after the restore focuses itself when `document.activeElement` is the body (`apps/settings/Settings.tsx` and `apps/files/Files.tsx` mount effects), and the window's `onFocus` then raises it: with CV in front of Settings, a reload puts Settings in front; with Terminal in front of Files, Files. An app must take focus on mount only when its window is the focused one (the window carries `aria-current="true"`; a phone's full screen has no window) — check the Terminal, the Playground's editor, Files' preview and the CV too. Regression test in `test/settings/reopen.test.ts`: seed four or more overlapping windows with a focused front one, Settings and Files behind it, one minimised and one maximised, wait until every app has loaded, and expect the same z order, focused window, minimised and maximised states; see it fail first. Also check raising windows through the dock and then reloading, per FR-075
  Done: `mayTakeFocus()` (src/os/mount-focus.ts) lets an app that has just mounted take focus only in the focused window (`aria-current="true"`) or a phone's full-screen view, and only when focus is nowhere or in its frame; Settings' and Files' mount effects use it (both bundles, so the os script doesn't grow). Checked the rest: the Terminal takes focus only from the pointer or after vim closes, and its state isn't kept across a reload, so its vim view can't mount behind; the Playground's editor focuses only when its window already holds focus; Files' preview effect skips its first run; the CV takes none. reopen.test.ts seeds the Terminal focused in front of Settings, Files, the maximized CV and the minimized Playground, waits for every app (the Playground's editor too), and expects the same order, focus and states before and after a reload; a second test raises Files through the dock and reloads. Both failed first (Settings came to the front and took focus; then Settings above the Terminal). `test/settings`, `test/files`, `test/shell` and focus.test.ts pass (478 tests).
- [X] T130 In the Playground, the "{name} was deleted. Your text is still here, unsaved." alert must go once the text is saved into a new file. `saved()` in `apps/files/picker.tsx` never clears it: let the picker withdraw the `fileGone` message (the controller has `withdraw()` in `apps/playground/controller.ts`), for Save, Save As and Replace. Regression test beside the existing deleted-file test: delete the open file, save as a new one, the alert is gone; see it fail first, per 010-files-app FR-054
  Done: the picker's `saved()`, which Save, Save As and Replace all reach, withdraws `fileGone` through the link's new `w` (the controller's `withdraw`). Regression test in test/playground/files.test.ts beside the `rm` test: save `gone.ts`, `rm` it from the Terminal, see the notice, Save As `kept.ts`, the notice is gone; it failed first. The os script measures 159,614 B. test/playground and test/files: 734 passed; performance.test.ts's SC-002 and announce.test.ts's error-count timing failed in the full run under load and pass alone.
- [X] T131 No word breaks across lines and no text is clipped or overlaps at any text size on any screen (FR-073 as amended). Seen on the built site at Largest: "Playground" breaks in the desktop dock and under the home screen's icon (667 × 375, 800 × 600); the Terminal's phone key "projects" breaks at 320 px; Files' "11 items" and "0 B of 1 MB used" wrap at 320 px; Files' "read only" wraps at 667 × 375. Fix in the CSS with tokens (wider cells that grow with the text, fewer columns), not by shrinking the text. Then look, with screenshots, at default, Larger and Largest on 320 × 640, 667 × 375, 812 × 375, the narrowest desktop-shell size and 1280 × 800: dock, home screen, menu bar and its menus, a narrow window's title bar, Settings' four sections (and each on a phone), the dialogs, Files (list, preview, Actions menu), the Playground (toolbar, panes, popups, status bar, the phone screen) and the Terminal. Add one browser test in `test/settings/text-size.test.ts` whose detector finds a word broken across lines or text clipped by its box (`scrollWidth > clientWidth` with no scroller, or an ellipsis in a label) over those sizes; see it fail first. The CV's prose, code and the Terminal's output may wrap, per FR-073, FR-052
  Done: the dock's names stay on one line and the item grows with its name; the home grid's column is `max(icon + space-3, font-size-small × 5.85)`, 76 px at Default as before, so Larger and Largest give fewer columns; the pocket keys fill as many columns as hold `projects` at the chosen size (four at 375 px, three at 320 px at Largest; the Tab key's strip column is the last); Files' count and space each stay on one line and the space moves under the count when there's no room; Files' mark column holds `read only` on one line. Names and keys keep `overflow-wrap: anywhere` only for a browser's own 200% text zoom, past the site's sizes, which the 005 and 006 zoom tests check. New test in text-size.test.ts, with `brokenText()` in test/helpers/settings.ts (a word on two lines, a label that wraps, text clipped by a box that doesn't scroll; paragraphs, headings and Data's row names may wrap; the CV, code and the Terminal's screen are left out): the dock or home screen, each app and each Settings section at Default, Larger and Largest on 320 × 640, 667 × 375, 812 × 375, 1024 × 640 (the narrowest desktop) and 1280 × 800. It failed first on `Playground` in the dock and the home screen, the `projects` key and Files' status and mark. Looked at with screenshots (by a one-off script, not kept): those, plus the menu bar's three menus, Reset settings' dialog, Files' Actions menu and the Playground at 1024, 1280, 320 and 667: nothing broken or clipped; at 1024 Largest the Playground's pane tabs take two rows. The affected suites (settings, files, shell, terminal, playground/app, layout, design) pass after the zoom fix.
   Follow-up (2026-12-16, after review): the earlier "nothing broken or clipped" missed one: on a phone, Data's two dialogs opened at the top of the scrolled section, not over the visible part: at Largest on 320 × 640 Reset settings' heading sat at −128 px, under the title bar (and at Default on 667 × 375 the dialog began 2 px above the panel). The phone's Settings scrolled its root, which is the dialog layer's containing block. Now the list or section scrolls in `.settings-scroll` inside the root, so the layer covers the visible panel; a dialog taller than it scrolls on its own (Reset settings at Largest on 667 × 375). New test in text-size.test.ts (Data's dialogs inside the visible panel at Largest on 320 × 640 and 667 × 375), failing first on three of the four. The new scroller also showed what the old root hid from accessibility.test.ts's sideways check: at 200% browser zoom on 320 px, Data's "nothing saved" ran 32 px past the panel; a row's size now goes under its name when the name's longest word and the size don't fit. A one-off pass (deleted after) with `brokenText()` and screenshots over Files' preview and its Reset dialog, a desktop window at its narrowest, the Playground's Examples and Options popups (1024 × 640) and the dialogs at 812 × 375, at the three sizes: nothing else; the only broken word was a seeded 44-character file name (the visitor's own text), and the popups' descriptions wrap between words as sentences. The phone's Playground is the best-on-desktop card, which the sweep covers. Open, for the owner (not changed here): at 200% browser zoom on a 320 px phone the full-screen title bar's Home, app name and Specs overlap. It is 005's header (`.app-header`, a `1fr auto 1fr` grid), past the site's own text sizes but under FR-073's WCAG 2.2 AA clause (1.4.4) on Settings' screen; the three can't share one line there, so the fix is a design change to 005's header (a second row for the name, say), for the owner to decide. 005's 200% test covers the desktop and the home screen, not an open app. `test/settings` passes (171 tests).

---

## Phase 14: Convergence

- [X] T132 CRITICAL: bring the design record up to the 2026-12-16 review before the feature ships (Constitution II: until a feature ships, a change to its approved design updates the PNGs and `review.md`). In `specs/012-settings/design/mockup/build.mjs` drop Data's "Settings · 5 settings" row, rebuild the mockup from the current tokens (so Forest's boards show `#4ade805e`, as the Data boards show the removed row: one rule for both; T124's "the mockups keep the signed-off value" is superseded), and re-export `desktop-04-forest`, `desktop-12-data`, `desktop-13-data-empty`, `desktop-14-reset-files`, `desktop-15-reset-settings`, `phone-08-data`, `phone-09-reset-settings` and `phone-10-reset-files` (and any other board showing Forest or Data). In `design/wireframes.md` fix "The still wallpaper" row (line 44 says "a reload puts them back at `18% 12%` and `82% 88%`": a reload starts from the kept place, FR-045, and where it can be drawn the still wallpaper is the moving one's drawing held still, FR-032 as amended) and add T131's text-size layout rules to the "Text size" row (dock items grow with their names, the home grid's column is `max(icon + space-3, font-size-small × 5.85)` so Larger and Largest give fewer columns, the pocket keys' columns hold `projects`, Files' space line goes under the count when there's no room). Update `design/README.md`'s boards, and in `design/review.md` name the new mockup version and date, mark the 2026-12-15 addendum's unchecked "Open windows" owner line as superseded by the 2026-12-16 review, and add an owner sign-off line for the 2026-12-16 addendum (mark it `BLOCKED:` for the owner's tick), per Constitution II, FR-060, FR-079, FR-032, FR-045, FR-073 (contradicts)
  Done: `mockup/build.mjs` reads the five presets from `tokens.generated.ts` (Forest's first glow `#4ade805e`) and Data lists two rows. Against today's site, which has Settings itself, the script made a second Settings dock item and lost the icon's tile (mockup.css forced the mockup's own gradient id): it now marks the site's own dock item open and adds the dock item, home-screen icon and "Settings…" menu item only when the site lacks them, and mockup.css leaves the icon to the site's own style sheet. Every board rebuilt and pixel-compared with the previous exports: D12 to D16 and P08 to P11 lose the Settings row; the Forest step is below a visible difference (38% to 37% alpha); every other board differs by at most 11 antialiased pixels (the cog's stroke). The copied style sheets in `mockup/assets/` are the current ones. `wireframes.md`: the still wallpaper's row says a reload starts from the kept place and the still wallpaper is the moving one's drawing held still where it can be drawn (FR-032, FR-045, FR-046); the Text size row has T131's rules. `README.md` and `mockup/README.md` describe the 2026-12-16 rebuild; `review.md` names the 2026-12-16 version, marks the 2026-12-15 "Open windows" line superseded and adds the owner's line for the 2026-12-16 addendum.
  BLOCKED (owner): the 2026-12-16 addendum's sign-off line in review.md is the owner's tick.
- [X] T133 Make the docs say what Data lists now. `docs/vision.md` "What the site remembers": "Settings' Data lists all of it and resets the files or the settings" becomes that Data lists the visitor's files and the Playground's code and resets the files or the settings, and drop "; Data lists them too" after the open windows (check `packages/web/test/settings/unit/amendments.test.ts`'s FR-082 vision assertions still pass, and add one that the vision doesn't say Data lists the open windows). `specs/012-settings/quickstart.md`: Scenario 2b step 5 becomes "Settings' Data lists no open windows and has no reset for them", Scenario 3 step 3 lists the files and the Playground's code with sizes, not the settings, per FR-060, FR-079, FR-082 (contradicts)
  Done: `docs/vision.md` says Settings' Data lists the visitor's files and the Playground's code and resets the files or the settings, and no longer that Data lists the open windows. `quickstart.md`: Scenario 2b step 5 says Data lists no open windows and has no reset for them; Scenario 3 step 3 lists the files and the Playground's code with sizes, not the settings. amendments.test.ts gains a test that the vision says what Data lists and not "Data lists them too" or "Data lists all of it" (it fails on the old vision); its FR-082 vision assertions still pass (9 tests).
- [ ] T134 Owner action, by hand, deferred under the interim provision on deferred manual checks with T100 and T119: in a WebGPU browser, with the balls at one place, screenshot the wallpaper moving, then switched off after the halt, then with Always reduce, then on again, and confirm the held drawing changes no pixel between them (no CSS dither appearing); then a theme change while held ends on the new colours with no swap; then force colors and confirm the CSS glows return at the held place. Record the result here and in the PR. Mark `BLOCKED:` for the owner in an unattended run, per FR-032, FR-039, FR-046 as amended 2026-12-16 (missing)
  BLOCKED: the owner's by-hand check in a WebGPU browser (screenshots of the held drawing through off, Always reduce, on, a theme change and forced colors); an unattended run has no WebGPU adapter or owner's eye. Deferred with T100 and T119 to the final testing phase.
- [X] T135 Update the Requirement Coverage table for Phase 13 (as T116 did for Phase 10): FR-044 gains T124; FR-060 and FR-079 gain T126 (FR-079 now points only at T115, whose row T126 removed); FR-032, FR-039, FR-041, FR-042 and FR-046 gain T127 and T134, FR-032 also T128; FR-075 gains T129; FR-052 and FR-073 gain T131; FR-032 and FR-045 gain T132, per Constitution III (partial)
  Done: the twelve rows gain Phase 13's tasks as listed (FR-079 now T115 and T126).
- [X] T136 After T132 to T135, run `npm run verify:feature` on the new head (GNU bash 5 and each gnubin first on PATH; `--failed` after a fix), push `012-settings` and update PR #72's description: the head and the result (it names `e64408a`, and `7da21e0` followed it), the measured `os` script against `OS_BUDGET` 159,762, the re-exported boards and review.md's new sign-off line, and drop the stale line that "the design addendum's new row and words … await the owner's signature line" (the row is gone). Do not sign off and do not merge, per Constitution (Merge requirements), XI (partial)
  Done: `npm run verify:feature` passes on `6eb332b`: typecheck, traceability, content, tokens and test passed in the first full run (6,061 tests passed and 2 skipped in 352 files; local-verify's line 6,049 in 351, as `line-keys.test.ts` has two skipped); engines failed twice under load (load average 8 to 11) on WebKit Playground timing in `limits.test.ts` (SC-005's keys at 130 ms, a closed port at 1,229 ms), then passed in a `--failed` run at load 1.7. CI on `6eb332b` is green, `site` included. The `os` script measures 159,614 B under `OS_BUDGET` 159,762. Pushed; PR #72's description names the head, the result, the rebuilt boards and review.md's new sign-off line, and no longer says the dropped row awaits a signature. Not signed off, not merged.

---

## Phase 15: Convergence

- [ ] T137 CRITICAL: at 200% browser text zoom on a 320 × 640 phone, the full-screen title bar (005's `.app-header` in `packages/web/src/shells/mobile/mobile.css`, a `1fr auto 1fr` grid) overlaps its Home button, app name and Specs button on Settings' screen and the other apps' screens (found in T131's follow-up, not yet tracked). That fails WCAG 2.2 AA 1.4.4 there and FR-073's "no text clipped or overlapping … the title bars". The three can't share one line at that size, so this is a design change to 005's header (for example the app name on its own second row when the three don't fit). Layout (2026-12-16, assumed: the owner was asked and hasn't answered): when the three don't fit on one line, the app name goes on its own second row, with Home and Specs on the first. It is recorded in `design/review.md` as assumed and unsigned. Under Constitution II, first add the header at 200% zoom on 320 px to `design/wireframes.md` and the phone board that shows it, and only then change the CSS, with tokens, keeping 005's 44 px targets and the header's look at the site's own text sizes. Add a test to `packages/web/test/settings/accessibility.test.ts`: open Settings, and one other app, full screen at 320 × 640 at Default and at Largest, zoom the text to 200% (`zoomText`), and expect the Home button's, the app name's and the Specs button's boxes not to intersect and none clipped. See it fail first. Then run `test/settings`, `test/shell` and the inspector's tests, `npm run verify:feature` on the new head, push `012-settings` and update PR #72's description. Do not sign off and do not merge. The layout choice above stands for an unattended run, so this task is not blocked. Per Constitution VIII, FR-073, FR-052 (partial)
